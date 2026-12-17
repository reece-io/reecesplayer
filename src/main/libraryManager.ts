import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import http from 'http';
import https from 'https';
import { ChildProcess, execFile, spawn } from 'child_process';
import { promisify } from 'util';
import { BrowserWindow } from 'electron';
import {
  ConsolePlatform,
  CoverUpdateProgress,
  FlushMissingRomsResult,
  GameLaunchResult,
  GameRom,
  MediaFile,
  RomDownloadProgress,
  RunningGameSession,
} from '../shared/types';
import { ConfigStore } from './configStore';
import { EmulatorManager } from './emulatorManager';
import { authorizeSessionFile } from './pathSecurity';

const execFileAsync = promisify(execFile);

const EMULATOR_DISPLAY_NAMES: Record<ConsolePlatform, string> = {
  ps2: 'PCSX2',
  ps1: 'DuckStation',
  gamecube: 'Dolphin',
  atari: 'Stella',
  xbox: 'xemu',
};

const PLATFORM_DEFAULT_EXT: Record<ConsolePlatform, string> = {
  ps2: '.iso',
  ps1: '.chd',
  gamecube: '.rvz',
  atari: '.a26',
  xbox: '.iso',
};

const LIBRETRO_SYSTEM_FOLDERS: Record<ConsolePlatform, string[]> = {
  ps2: ['Sony_-_PlayStation_2'],
  ps1: ['Sony_-_PlayStation'],
  gamecube: ['Nintendo_-_GameCube', 'Nintendo_-_Wii'],
  atari: ['Atari_-_2600'],
  xbox: ['Microsoft_-_Xbox'],
};

const DOWNLOAD_USER_AGENT = "ReecesPlayer-Hub/0.1.3 (Windows NT 10.0; Win64; x64)";

const PLATFORM_EXTENSIONS: Record<ConsolePlatform, Set<string>> = {
  ps2: new Set(['.iso', '.chd', '.bin', '.cue', '.cso', '.gz']),
  ps1: new Set(['.chd', '.cue', '.bin', '.iso', '.pbp', '.m3u']),
  gamecube: new Set(['.rvz', '.gcz', '.iso', '.ciso', '.wia', '.wbfs', '.dol']),
  // Stella natively supports Atari 2600 ROMs; 5200/7800 (.a52/.a78) require separate emulators.
  atari: new Set(['.a26', '.bin', '.rom', '.zip']),
  xbox: new Set(['.iso', '.xiso', '.cso', '.cci']),
};

const MEDIA_EXTENSIONS = new Set([
  '.mkv',
  '.mp4',
  '.webm',
  '.avi',
  '.mov',
  '.wmv',
  '.flv',
  '.ts',
  '.m2ts',
  '.m4v',
  '.m3u8',
]);
const COVER_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp'];
const COVER_EXTENSION_SET = new Set(COVER_EXTENSIONS);

/**
 * Caches image filenames inside each scanned directory and its `covers/` subfolder
 * so scanning N ROMs inspects each directory at most once instead of 12 fs.existsSync calls per ROM.
 */
class CoverDirectoryLookup {
  private dirImages = new Map<string, Map<string, string>>();

  private getDirectoryImages(dirPath: string): Map<string, string> {
    const key = path.resolve(dirPath).toLowerCase();
    const cached = this.dirImages.get(key);
    if (cached) return cached;

    const map = new Map<string, string>();
    try {
      const entries = fs.readdirSync(dirPath, { withFileTypes: true });
      for (const entry of entries) {
        if (!entry.isFile()) continue;
        const ext = path.extname(entry.name).toLowerCase();
        if (!COVER_EXTENSION_SET.has(ext)) continue;
        map.set(entry.name.toLowerCase(), path.join(dirPath, entry.name));
      }
    } catch {
      // Directory unreadable or absent
    }
    this.dirImages.set(key, map);
    return map;
  }

  findForRom(filePath: string): string | null {
    const dir = path.dirname(filePath);
    const baseLower = path.basename(filePath, path.extname(filePath)).toLowerCase();
    const rootImages = this.getDirectoryImages(dir);
    for (const ext of COVER_EXTENSIONS) {
      const hit = rootImages.get(`${baseLower}${ext}`);
      if (hit) return hit;
    }

    const subCovers = this.getDirectoryImages(path.join(dir, 'covers'));
    for (const ext of COVER_EXTENSIONS) {
      const hit = subCovers.get(`${baseLower}${ext}`);
      if (hit) return hit;
    }

    for (const ext of COVER_EXTENSIONS) {
      const hit = rootImages.get(`cover${ext}`);
      if (hit) return hit;
    }
    return null;
  }

  findExistingByGameId(coversDir: string, gameId: string): string | null {
    const cachedCovers = this.getDirectoryImages(coversDir);
    const idLower = gameId.toLowerCase();
    for (const ext of COVER_EXTENSIONS) {
      const hit = cachedCovers.get(`${idLower}${ext}`);
      if (hit) return hit;
    }
    return null;
  }
}

function hashId(input: string): string {
  return crypto.createHash('sha1').update(input.toLowerCase()).digest('hex').slice(0, 14);
}

function cleanTitle(fileName: string): string {
  const base = path.basename(fileName, path.extname(fileName));
  return base
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/\s*\[[^\]]*\]/g, '')
    .replace(/[._]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim() || base;
}

function gamesEqual(a: GameRom[], b: GameRom[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const x = a[i];
    const y = b[i];
    if (
      x.id !== y.id ||
      x.title !== y.title ||
      x.platform !== y.platform ||
      x.filePath !== y.filePath ||
      x.sizeBytes !== y.sizeBytes ||
      x.coverPath !== y.coverPath ||
      x.lastPlayed !== y.lastPlayed ||
      x.playCount !== y.playCount ||
      x.playTimeMinutes !== y.playTimeMinutes
    ) {
      return false;
    }
  }
  return true;
}

function mediaEqual(a: MediaFile[], b: MediaFile[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const x = a[i];
    const y = b[i];
    if (
      x.id !== y.id ||
      x.title !== y.title ||
      x.filePath !== y.filePath ||
      x.sizeBytes !== y.sizeBytes ||
      x.lastWatched !== y.lastWatched ||
      x.resumePositionSeconds !== y.resumePositionSeconds ||
      x.durationSeconds !== y.durationSeconds
    ) {
      return false;
    }
  }
  return true;
}

function walkFiles(dir: string, allowedExts: Set<string>, depth = 0): string[] {
  if (!dir || !fs.existsSync(dir) || depth > 4) return [];
  const results: string[] = [];
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return results;
  }

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(fullPath, allowedExts, depth + 1));
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (allowedExts.has(ext)) {
        results.push(fullPath);
      }
    }
  }
  return results;
}

function sanitizeLibretroName(name: string): string {
  return name.replace(/[&*/:`<>?\\|]/g, '_').replace(/\s+/g, ' ').trim();
}

function isValidImageBuffer(buf: Buffer): '.png' | '.jpg' | null {
  if (!buf || buf.length < 256) return null;
  // PNG signature: 89 50 4E 47
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return '.png';
  }
  // JPEG signature: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return '.jpg';
  }
  return null;
}

function validateSafeRemoteUrl(rawUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error('Enter a valid http:// or https:// download URL.');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http:// and https:// download URLs are permitted.');
  }
  const host = parsed.hostname.toLowerCase();
  if (host === '169.254.169.254' || host === 'metadata.google.internal') {
    throw new Error('Blocked unsafe metadata host.');
  }
  return parsed;
}

function parseContentDispositionFilename(header: string | string[] | undefined): string | null {
  if (!header) return null;
  const raw = Array.isArray(header) ? header.join('; ') : header;
  const utf8Match = /filename\*\s*=\s*(?:UTF-8''|utf-8'')([^;]+)/i.exec(raw);
  if (utf8Match && utf8Match[1]) {
    try {
      return decodeURIComponent(utf8Match[1].trim().replace(/^["']|["']$/g, ''));
    } catch {
      return utf8Match[1].trim().replace(/^["']|["']$/g, '');
    }
  }
  const plainMatch = /filename\s*=\s*"([^"]+)"|filename\s*=\s*([^;\s]+)/i.exec(raw);
  return (plainMatch?.[1] || plainMatch?.[2] || '').trim() || null;
}

function sanitizeRomFilename(rawName: string, platform: ConsolePlatform): string {
  const withoutDirs = path.basename(rawName || '').split(/[\\/]/).pop() || '';
  const cleaned = withoutDirs
    // eslint-disable-next-line no-control-regex
    .replace(/[\x00-\x1f<>:"/\\|?*]/g, '_')
    .replace(/^\.+/, '')
    .trim();

  const fallbackExt = PLATFORM_DEFAULT_EXT[platform];
  let safeName = cleaned || `game-${Date.now()}${fallbackExt}`;
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(safeName)) {
    safeName = `rom-${safeName}`;
  }
  if (!path.extname(safeName)) {
    safeName += fallbackExt;
  }
  return safeName;
}

export class LibraryManager {
  private activeDownloadReq: http.ClientRequest | null = null;
  private downloadCancelled = false;
  private activeProcess: {
    session: RunningGameSession;
    child: ChildProcess;
    settleExit: (code: number | null) => void;
  } | null = null;
  private lifecycleCallbacks: {
    onStarted?: (session: RunningGameSession) => void;
    onExited?: (info: { gameId: string; code: number | null }) => void;
  } = {};

  constructor(
    private configStore: ConfigStore,
    private emulatorManager: EmulatorManager
  ) {}

  setLifecycleCallbacks(callbacks: {
    onStarted?: (session: RunningGameSession) => void;
    onExited?: (info: { gameId: string; code: number | null }) => void;
  }): void {
    this.lifecycleCallbacks = callbacks;
  }

  getRunningGame(): RunningGameSession | null {
    return this.activeProcess ? { ...this.activeProcess.session } : null;
  }

  scanRoms(targetPlatform?: ConsolePlatform): GameRom[] {
    const settings = this.configStore.getSettings();
    const currentGames = this.configStore.getGames();
    const existingByPath = new Map(currentGames.map((g) => [g.filePath.toLowerCase(), g]));
    const coverLookup = new CoverDirectoryLookup();
    const appCoversDir = this.configStore.getCoversDir();

    const platforms: ConsolePlatform[] = targetPlatform
      ? [targetPlatform]
      : ['ps2', 'ps1', 'gamecube', 'atari', 'xbox'];

    const untouchedGames = targetPlatform
      ? currentGames.filter((g) => g.platform !== targetPlatform)
      : [];

    const scanned: GameRom[] = [];

    for (const platform of platforms) {
      const folder = settings.romDirectories[platform];
      const files = walkFiles(folder, PLATFORM_EXTENSIONS[platform]);

      // Deduplicate .bin files when a .cue with the same base or in the same dir exists
      const cueDirsAndStems = new Set<string>();
      for (const f of files) {
        if (path.extname(f).toLowerCase() === '.cue') {
          cueDirsAndStems.add(
            path.join(path.dirname(f), path.basename(f, '.cue')).toLowerCase()
          );
          cueDirsAndStems.add(path.dirname(f).toLowerCase() + '::hascue');
        }
      }

      for (const filePath of files) {
        const ext = path.extname(filePath).toLowerCase();
        if (ext === '.bin' && (platform === 'ps1' || platform === 'ps2')) {
          const stem = path
            .join(path.dirname(filePath), path.basename(filePath, ext))
            .toLowerCase();
          const hasDirCue = cueDirsAndStems.has(path.dirname(filePath).toLowerCase() + '::hascue');
          if (cueDirsAndStems.has(stem) || (hasDirCue && /\(track\s*\d+\)/i.test(filePath))) {
            continue;
          }
        }

        let sizeBytes = 0;
        try {
          sizeBytes = fs.statSync(filePath).size;
        } catch {
          // ignore
        }

        const prev = existingByPath.get(filePath.toLowerCase());
        const romId = prev?.id ?? hashId(`${platform}:${filePath}`);
        const preservedCachedCover =
          prev?.coverPath && fs.existsSync(prev.coverPath)
            ? prev.coverPath
            : coverLookup.findExistingByGameId(appCoversDir, romId);
        scanned.push({
          id: romId,
          title: cleanTitle(path.basename(filePath)),
          platform,
          filePath,
          fileName: path.basename(filePath),
          extension: ext,
          sizeBytes,
          coverPath: coverLookup.findForRom(filePath) ?? preservedCachedCover,
          lastPlayed: prev?.lastPlayed ?? null,
          playCount: prev?.playCount ?? 0,
          playTimeMinutes: prev?.playTimeMinutes ?? 0,
        });
      }
    }

    const merged = [...untouchedGames, ...scanned].sort((a, b) =>
      a.title.localeCompare(b.title)
    );
    if (!gamesEqual(currentGames, merged)) {
      this.configStore.setGames(merged);
    }
    return merged;
  }

  flushMissingRoms(): FlushMissingRomsResult {
    const existing = this.configStore.getGames();
    const kept = existing.filter((game) => Boolean(game.filePath && fs.existsSync(game.filePath)));
    const removedCount = existing.length - kept.length;
    if (removedCount > 0) {
      this.configStore.setGames(kept);
    }
    return {
      removedCount,
      remainingCount: kept.length,
      games: kept,
    };
  }

  clearMediaLibrary(): MediaFile[] {
    this.configStore.setMedia([]);
    return [];
  }

  scanMedia(): MediaFile[] {
    const settings = this.configStore.getSettings();
    const existingByPath = new Map(
      this.configStore.getMedia().map((m) => [m.filePath.toLowerCase(), m])
    );

    const seen = new Set<string>();
    const results: MediaFile[] = [];

    for (const dir of settings.mediaDirectories) {
      const files = walkFiles(dir, MEDIA_EXTENSIONS);
      for (const filePath of files) {
        const key = filePath.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);

        let sizeBytes = 0;
        try {
          sizeBytes = fs.statSync(filePath).size;
        } catch {
          // ignore
        }

        const prev = existingByPath.get(key);
        results.push({
          id: prev?.id ?? hashId(`media:${filePath}`),
          title: cleanTitle(path.basename(filePath)),
          filePath,
          fileName: path.basename(filePath),
          extension: path.extname(filePath).toLowerCase(),
          sizeBytes,
          lastWatched: prev?.lastWatched ?? null,
          resumePositionSeconds: prev?.resumePositionSeconds ?? 0,
          durationSeconds: prev?.durationSeconds ?? 0,
        });
      }
    }

    // Also keep manually picked files that still exist outside scanned dirs
    for (const prev of existingByPath.values()) {
      if (!seen.has(prev.filePath.toLowerCase()) && fs.existsSync(prev.filePath)) {
        results.push(prev);
      }
    }

    const currentMedia = this.configStore.getMedia();
    if (!mediaEqual(currentMedia, results)) {
      this.configStore.setMedia(results);
    }
    return results;
  }

  createMediaRecord(filePath: string): MediaFile {
    const existing = this.configStore
      .getMedia()
      .find((m) => m.filePath.toLowerCase() === filePath.toLowerCase());
    if (existing) return existing;

    let sizeBytes = 0;
    try {
      sizeBytes = fs.statSync(filePath).size;
    } catch {
      // ignore
    }

    const record: MediaFile = {
      id: hashId(`media:${filePath}`),
      title: cleanTitle(path.basename(filePath)),
      filePath,
      fileName: path.basename(filePath),
      extension: path.extname(filePath).toLowerCase(),
      sizeBytes,
      lastWatched: null,
      resumePositionSeconds: 0,
      durationSeconds: 0,
    };
    this.configStore.upsertMediaFile(record);
    return record;
  }

  launchGame(
    gameId: string,
    mainWindow: BrowserWindow | null,
    connectedControllerIds?: string[]
  ): GameLaunchResult {
    const game = this.configStore.getGames().find((g) => g.id === gameId);
    if (!game) {
      return { success: false, message: 'Game entry not found in library.' };
    }
    if (!fs.existsSync(game.filePath)) {
      return { success: false, message: `ROM file missing: ${game.filePath}` };
    }

    if (game.platform === 'ps1' || game.platform === 'ps2') {
      try {
        this.emulatorManager.configureEmulatorBios(game.platform);
      } catch (err) {
        console.warn('BIOS auto-config warning:', err);
      }
    }

    const settings = this.configStore.getSettings();
    if (settings.autoConfigureControllers) {
      try {
        this.emulatorManager.configureEmulatorControllers(game.platform, connectedControllerIds);
      } catch (err) {
        console.warn('Controller auto-config warning:', err);
      }
    }

    const cmd = this.emulatorManager.getLaunchCommand(
      game.platform,
      game.filePath,
      settings.fullscreenOnLaunch,
      connectedControllerIds
    );
    if (!cmd) {
      return {
        success: false,
        message:
          game.platform === 'xbox'
            ? 'xemu is not ready. Install xemu and select the MCPX Boot ROM, Flash BIOS and xbox_hdd.qcow2 in Engine Setup.'
            : `Emulator for ${game.platform.toUpperCase()} is not installed. Open Engine Setup & Dependencies to install it.`,
      };
    }

    const startedAt = Date.now();
    this.configStore.recordGameLaunch(game.id);

    try {
      const profileSavesDir = this.configStore.getActiveSavesDir();
      const childEnv: NodeJS.ProcessEnv = {
        ...process.env,
        ...(cmd.env ?? {}),
        REECES_PLAYER_SAVES_DIR: profileSavesDir,
      };
      const child = spawn(cmd.executable, cmd.args, {
        cwd: path.dirname(cmd.executable),
        env: childEnv,
        detached: false,
        stdio: 'ignore',
      });

      const emulatorName = EMULATOR_DISPLAY_NAMES[game.platform] || game.platform.toUpperCase();
      const session: RunningGameSession = {
        gameId: game.id,
        pid: child.pid ?? 0,
        gameTitle: game.title,
        platform: game.platform,
        emulatorName,
        startedAt,
        minimized: false,
      };

      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.minimize();
      }

      let settled = false;
      const restoreWindowAndNotify = (code: number | null) => {
        if (settled) return;
        settled = true;
        if (this.activeProcess?.child === child) {
          this.activeProcess = null;
        }

        const elapsedMinutes = Math.max(0, Math.round((Date.now() - startedAt) / 60000));
        if (elapsedMinutes > 0) {
          const games = this.configStore.getGames();
          const idx = games.findIndex((g) => g.id === game.id);
          if (idx !== -1) {
            games[idx] = {
              ...games[idx],
              playTimeMinutes: (games[idx].playTimeMinutes || 0) + elapsedMinutes,
            };
            this.configStore.setGames(games);
          }
        }

        this.lifecycleCallbacks.onExited?.({ gameId: game.id, code });
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.setAlwaysOnTop(false);
          if (mainWindow.isMinimized()) mainWindow.restore();
          mainWindow.show();
          mainWindow.focus();
          mainWindow.webContents.send('game:exited', { gameId: game.id, code });
        }
      };

      this.activeProcess = {
        session,
        child,
        settleExit: restoreWindowAndNotify,
      };
      this.lifecycleCallbacks.onStarted?.(session);
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('game:started', session);
      }

      child.on('exit', (code) => {
        restoreWindowAndNotify(code);
      });

      child.on('error', (err) => {
        console.error('Failed to spawn emulator process:', err);
        restoreWindowAndNotify(-1);
      });

      return {
        success: true,
        message: `Launching ${game.title}...`,
        gameId: game.id,
      };
    } catch (err) {
      return {
        success: false,
        message: err instanceof Error ? err.message : String(err),
      };
    }
  }

  private async controlProcessWindows(pid: number, action: 'minimize' | 'restore'): Promise<void> {
    if (process.platform !== 'win32' || !Number.isFinite(pid) || pid <= 0) return;
    const swCmd = action === 'minimize' ? 6 : 9; // SW_MINIMIZE = 6, SW_RESTORE = 9
    const focusLine = action === 'restore' ? '[Win32Helper]::SetForegroundWindow($h) | Out-Null' : '';
    const script = `
$rootPid = ${Math.floor(pid)}
$pids = New-Object System.Collections.Generic.HashSet[int]
[void]$pids.Add($rootPid)
try {
  $children = Get-CimInstance Win32_Process -Filter "ParentProcessId = $rootPid" -ErrorAction SilentlyContinue
  foreach ($c in $children) { [void]$pids.Add([int]$c.ProcessId) }
} catch {}
Add-Type -TypeDefinition @"
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
public static class Win32Helper {
  public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool ShowWindowAsync(IntPtr hWnd, int nCmdShow);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
  public static List<IntPtr> FindForPids(HashSet<int> targets) {
    var list = new List<IntPtr>();
    EnumWindows((hWnd, lParam) => {
      uint winPid = 0;
      GetWindowThreadProcessId(hWnd, out winPid);
      if (targets.Contains((int)winPid) && IsWindowVisible(hWnd)) list.Add(hWnd);
      return true;
    }, IntPtr.Zero);
    return list;
  }
}
"@ -ErrorAction SilentlyContinue
$targets = New-Object 'System.Collections.Generic.HashSet[int]'
foreach ($p in $pids) { [void]$targets.Add($p) }
$handles = [Win32Helper]::FindForPids($targets)
foreach ($h in $handles) {
  [Win32Helper]::ShowWindowAsync($h, ${swCmd}) | Out-Null
  ${focusLine}
}
`;
    try {
      await execFileAsync(
        'powershell.exe',
        ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-Command', script],
        { timeout: 3500 }
      );
    } catch (err) {
      console.warn(`Window control (${action}) warning:`, err);
    }
  }

  async resumeRunningGame(mainWindow: BrowserWindow | null): Promise<{ success: boolean; message: string }> {
    if (!this.activeProcess) {
      return { success: false, message: 'No emulator is currently running.' };
    }
    const { session } = this.activeProcess;
    session.minimized = false;
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.setAlwaysOnTop(false);
      mainWindow.minimize();
    }
    await this.controlProcessWindows(session.pid, 'restore');
    return { success: true, message: `Resumed ${session.gameTitle}.` };
  }

  async minimizeRunningGame(mainWindow: BrowserWindow | null): Promise<{ success: boolean; message: string }> {
    if (!this.activeProcess) {
      return { success: false, message: 'No emulator is currently running.' };
    }
    const { session } = this.activeProcess;
    await this.controlProcessWindows(session.pid, 'minimize');
    session.minimized = true;
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.setAlwaysOnTop(false);
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
    return { success: true, message: `${session.gameTitle} minimized to background.` };
  }

  async closeRunningGame(mainWindow: BrowserWindow | null): Promise<{ success: boolean; message: string }> {
    if (!this.activeProcess) {
      return { success: false, message: 'No emulator is currently running.' };
    }
    const { session, child, settleExit } = this.activeProcess;
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.setAlwaysOnTop(false);
    }
    try {
      if (process.platform === 'win32' && session.pid > 0) {
        await execFileAsync('taskkill', ['/PID', String(session.pid), '/T', '/F'], {
          timeout: 4000,
        }).catch(() => undefined);
      }
      if (!child.killed) {
        child.kill('SIGKILL');
      }
    } catch {
      // ignore if process already terminated
    }
    settleExit(0);
    return { success: true, message: `Closed ${session.gameTitle}.` };
  }

  cancelRomDownload(): boolean {
    if (!this.activeDownloadReq) return false;
    this.downloadCancelled = true;
    try {
      this.activeDownloadReq.destroy();
    } catch {
      // ignore
    }
    return true;
  }

  async downloadRom(
    platform: ConsolePlatform,
    rawUrl: string,
    onProgress: (progress: RomDownloadProgress) => void
  ): Promise<{ success: boolean; message: string; savedPath?: string; games?: GameRom[] }> {
    if (this.activeDownloadReq) {
      return { success: false, message: 'Another ROM download is already in progress.' };
    }

    let initialUrl: URL;
    try {
      initialUrl = validateSafeRemoteUrl(rawUrl);
    } catch (err) {
      return { success: false, message: err instanceof Error ? err.message : String(err) };
    }

    const settings = this.configStore.getSettings();
    const destDir = path.resolve(settings.romDirectories[platform]);
    try {
      fs.mkdirSync(destDir, { recursive: true });
    } catch (err) {
      return {
        success: false,
        message: `Unable to create ROM directory (${destDir}): ${
          err instanceof Error ? err.message : String(err)
        }`,
      };
    }

    const downloadId = `romdl-${Date.now()}`;
    const fallbackName = sanitizeRomFilename(
      decodeURIComponent(path.basename(initialUrl.pathname || '')),
      platform
    );
    this.downloadCancelled = false;

    onProgress({
      downloadId,
      platform,
      fileName: fallbackName,
      status: 'starting',
      percent: 0,
      downloadedBytes: 0,
      totalBytes: 0,
      message: `Connecting to ${initialUrl.hostname}...`,
    });

    const performRequest = (
      targetUrl: URL,
      redirectsLeft: number
    ): Promise<{ savedPath: string; fileName: string; bytes: number }> => {
      return new Promise((resolve, reject) => {
        const client = targetUrl.protocol === 'https:' ? https : http;
        const req = client.get(
          targetUrl,
          { headers: { 'User-Agent': DOWNLOAD_USER_AGENT } },
          (res) => {
            const status = res.statusCode ?? 0;

            if ([301, 302, 303, 307, 308].includes(status) && res.headers.location) {
              res.resume();
              if (redirectsLeft <= 0) {
                reject(new Error('Too many redirects while downloading ROM.'));
                return;
              }
              try {
                const resolvedNext = new URL(res.headers.location, targetUrl);
                validateSafeRemoteUrl(resolvedNext.toString());
                performRequest(resolvedNext, redirectsLeft - 1).then(resolve, reject);
              } catch (redirectErr) {
                reject(redirectErr);
              }
              return;
            }

            if (status < 200 || status >= 300) {
              res.resume();
              reject(new Error(`Server responded with HTTP ${status}.`));
              return;
            }

            const contentType = String(res.headers['content-type'] || '').toLowerCase();
            if (contentType.includes('text/html')) {
              res.resume();
              reject(
                new Error(
                  'The URL returned an HTML webpage instead of a direct ROM file. Use a direct file download link.'
                )
              );
              return;
            }

            const dispName = parseContentDispositionFilename(res.headers['content-disposition']);
            const urlBaseName = (() => {
              try {
                return decodeURIComponent(path.basename(targetUrl.pathname || ''));
              } catch {
                return path.basename(targetUrl.pathname || '');
              }
            })();
            const fileName = sanitizeRomFilename(dispName || urlBaseName || fallbackName, platform);
            const destPath = path.resolve(destDir, fileName);
            const normalizedRoot = destDir.endsWith(path.sep) ? destDir : `${destDir}${path.sep}`;
            if (!destPath.toLowerCase().startsWith(normalizedRoot.toLowerCase())) {
              res.resume();
              reject(new Error('Unsafe destination filename rejected.'));
              return;
            }

            const partPath = `${destPath}.part-${Date.now()}`;
            const totalBytes = Number(res.headers['content-length'] || 0) || 0;
            let downloadedBytes = 0;
            let lastEmitAt = 0;
            const stream = fs.createWriteStream(partPath);
            let finished = false;

            const cleanupPart = () => {
              try {
                stream.destroy();
              } catch {
                // ignore
              }
              try {
                if (fs.existsSync(partPath)) fs.unlinkSync(partPath);
              } catch {
                // ignore
              }
            };

            res.on('data', (chunk: Buffer) => {
              downloadedBytes += chunk.length;
              const now = Date.now();
              if (now - lastEmitAt >= 120) {
                lastEmitAt = now;
                const percent =
                  totalBytes > 0 ? Math.min(99, Math.round((downloadedBytes / totalBytes) * 100)) : 0;
                onProgress({
                  downloadId,
                  platform,
                  fileName,
                  status: 'downloading',
                  percent,
                  downloadedBytes,
                  totalBytes,
                  message:
                    totalBytes > 0
                      ? `Downloading ${fileName} (${percent}%)`
                      : `Downloading ${fileName}...`,
                });
              }
            });

            res.on('error', (err) => {
              if (finished) return;
              finished = true;
              cleanupPart();
              reject(err);
            });

            stream.on('error', (err) => {
              if (finished) return;
              finished = true;
              res.destroy();
              cleanupPart();
              reject(err);
            });

            stream.on('finish', () => {
              if (finished) return;
              finished = true;
              if (this.downloadCancelled) {
                cleanupPart();
                reject(new Error('DOWNLOAD_CANCELLED'));
                return;
              }
              try {
                if (fs.existsSync(destPath)) {
                  fs.unlinkSync(destPath);
                }
                fs.renameSync(partPath, destPath);
                resolve({ savedPath: destPath, fileName, bytes: downloadedBytes });
              } catch (fsErr) {
                cleanupPart();
                reject(fsErr);
              }
            });

            res.pipe(stream);
          }
        );

        this.activeDownloadReq = req;
        req.on('close', () => {
          if (this.activeDownloadReq === req) {
            this.activeDownloadReq = null;
          }
        });
        req.on('error', (err) => {
          if (this.downloadCancelled) {
            reject(new Error('DOWNLOAD_CANCELLED'));
          } else {
            reject(err);
          }
        });
        req.setTimeout(30000, () => {
          req.destroy(new Error('Download timed out while waiting for server data.'));
        });
      });
    };

    try {
      const result = await performRequest(initialUrl, 6);
      const games = this.scanRoms(platform);
      onProgress({
        downloadId,
        platform,
        fileName: result.fileName,
        status: 'complete',
        percent: 100,
        downloadedBytes: result.bytes,
        totalBytes: result.bytes,
        message: `${result.fileName} installed and added to ${platform.toUpperCase()} Catalogue.`,
        savedPath: result.savedPath,
      });
      return {
        success: true,
        message: `Downloaded ${result.fileName} into ${destDir}.`,
        savedPath: result.savedPath,
        games,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const cancelled = this.downloadCancelled || msg === 'DOWNLOAD_CANCELLED';
      onProgress({
        downloadId,
        platform,
        fileName: fallbackName,
        status: cancelled ? 'cancelled' : 'error',
        percent: 0,
        downloadedBytes: 0,
        totalBytes: 0,
        message: cancelled ? 'Download cancelled.' : msg,
      });
      return {
        success: false,
        message: cancelled ? 'Download cancelled.' : msg,
      };
    } finally {
      this.activeDownloadReq = null;
      this.downloadCancelled = false;
    }
  }

  private fetchRemoteBytes(url: string, redirectsLeft = 3): Promise<Buffer | null> {
    return new Promise((resolve) => {
      let parsed: URL;
      try {
        parsed = new URL(url);
      } catch {
        resolve(null);
        return;
      }
      const client = parsed.protocol === 'https:' ? https : http;
      const req = client.get(
        parsed,
        { headers: { 'User-Agent': DOWNLOAD_USER_AGENT } },
        (res) => {
          const status = res.statusCode ?? 0;
          if ([301, 302, 307, 308].includes(status) && res.headers.location && redirectsLeft > 0) {
            res.resume();
            try {
              const nextUrl = new URL(res.headers.location, parsed).toString();
              this.fetchRemoteBytes(nextUrl, redirectsLeft - 1).then(resolve);
            } catch {
              resolve(null);
            }
            return;
          }
          if (status !== 200) {
            res.resume();
            resolve(null);
            return;
          }
          const chunks: Buffer[] = [];
          let total = 0;
          res.on('data', (chunk: Buffer) => {
            total += chunk.length;
            if (total > 8 * 1024 * 1024) {
              req.destroy();
              resolve(null);
              return;
            }
            chunks.push(chunk);
          });
          res.on('end', () => resolve(Buffer.concat(chunks)));
          res.on('error', () => resolve(null));
        }
      );
      req.on('error', () => resolve(null));
      req.setTimeout(7000, () => {
        req.destroy();
        resolve(null);
      });
    });
  }

  async updateGameCovers(
    onProgress: (progress: CoverUpdateProgress) => void
  ): Promise<{
    success: boolean;
    updatedCount: number;
    total: number;
    games: GameRom[];
    message: string;
  }> {
    const games = [...this.configStore.getGames()];
    const total = games.length;
    if (total === 0) {
      onProgress({
        status: 'complete',
        current: 0,
        total: 0,
        updatedCount: 0,
        message: 'No installed games found to update covers for.',
      });
      return {
        success: true,
        updatedCount: 0,
        total: 0,
        games,
        message: 'No games in Catalogue yet.',
      };
    }

    const coversDir = this.configStore.getCoversDir();
    const coverLookup = new CoverDirectoryLookup();
    let updatedCount = 0;

    for (let i = 0; i < games.length; i++) {
      const game = games[i];
      onProgress({
        status: 'running',
        current: i + 1,
        total,
        updatedCount,
        currentTitle: game.title,
        message: `Updating covers ${i + 1} / ${total} — ${game.title}`,
      });

      // Keep existing verified local or previously fetched box art intact
      if (game.coverPath && fs.existsSync(game.coverPath)) {
        authorizeSessionFile(game.coverPath);
        continue;
      }

      // Check local cover next to ROM or cached cover under coversDir before hitting network
      const cachedDiskCover =
        coverLookup.findForRom(game.filePath) ??
        coverLookup.findExistingByGameId(coversDir, game.id);
      if (cachedDiskCover) {
        authorizeSessionFile(cachedDiskCover);
        games[i] = { ...game, coverPath: cachedDiskCover };
        updatedCount += 1;
        continue;
      }

      const rawStem = path.basename(game.fileName, path.extname(game.fileName)).trim();
      const baseTitle = game.title.trim();
      const rawCandidates = [
        rawStem,
        baseTitle,
        `${baseTitle} (USA)`,
        `${baseTitle} (World)`,
        `${baseTitle} (Europe)`,
        `${baseTitle} (USA, Europe)`,
      ];
      const candidates: string[] = [];
      const seenNames = new Set<string>();
      for (const c of rawCandidates) {
        const clean = sanitizeLibretroName(c);
        if (!clean) continue;
        const key = clean.toLowerCase();
        if (!seenNames.has(key)) {
          seenNames.add(key);
          candidates.push(clean);
        }
      }

      const systemFolders = LIBRETRO_SYSTEM_FOLDERS[game.platform] || [];
      let savedCoverPath: string | null = null;

      outer: for (const systemFolder of systemFolders) {
        for (const candidate of candidates) {
          const encoded = encodeURIComponent(candidate);
          const url = `https://thumbnails.libretro.com/${systemFolder}/Named_Boxarts/${encoded}.png`;
          const data = await this.fetchRemoteBytes(url);
          const ext = data ? isValidImageBuffer(data) : null;
          if (data && ext) {
            const outPath = path.join(coversDir, `${game.id}${ext}`);
            fs.writeFileSync(outPath, data);
            authorizeSessionFile(outPath);
            savedCoverPath = outPath;
            break outer;
          }
        }
      }

      if (savedCoverPath) {
        games[i] = { ...game, coverPath: savedCoverPath };
        updatedCount += 1;
      }

      // Yield cleanly between titles so UI IPC remains responsive on low-core CPUs
      if (i + 1 < games.length) {
        await new Promise<void>((resolve) => setImmediate(resolve));
      }
    }

    if (updatedCount > 0) {
      this.configStore.setGames(games);
    }

    const summary =
      updatedCount > 0
        ? `Updated ${updatedCount} cover${updatedCount === 1 ? '' : 's'} across ${total} title${
            total === 1 ? '' : 's'
          }.`
        : `Checked ${total} title${total === 1 ? '' : 's'} — all available covers up to date.`;

    onProgress({
      status: 'complete',
      current: total,
      total,
      updatedCount,
      message: summary,
    });

    return {
      success: true,
      updatedCount,
      total,
      games,
      message: summary,
    };
  }
}
