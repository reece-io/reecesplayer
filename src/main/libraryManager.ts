import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { spawn } from 'child_process';
import { BrowserWindow } from 'electron';
import {
  ConsolePlatform,
  FlushMissingRomsResult,
  GameLaunchResult,
  GameRom,
  MediaFile,
} from '../shared/types';
import { ConfigStore } from './configStore';
import { EmulatorManager } from './emulatorManager';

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

function findLocalCover(filePath: string): string | null {
  const dir = path.dirname(filePath);
  const base = path.basename(filePath, path.extname(filePath));

  const candidates = [
    ...COVER_EXTENSIONS.map((ext) => path.join(dir, `${base}${ext}`)),
    ...COVER_EXTENSIONS.map((ext) => path.join(dir, 'covers', `${base}${ext}`)),
    ...COVER_EXTENSIONS.map((ext) => path.join(dir, `cover${ext}`)),
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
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

export class LibraryManager {
  constructor(
    private configStore: ConfigStore,
    private emulatorManager: EmulatorManager
  ) {}

  scanRoms(targetPlatform?: ConsolePlatform): GameRom[] {
    const settings = this.configStore.getSettings();
    const existingByPath = new Map(
      this.configStore.getGames().map((g) => [g.filePath.toLowerCase(), g])
    );

    const platforms: ConsolePlatform[] = targetPlatform
      ? [targetPlatform]
      : ['ps2', 'ps1', 'gamecube', 'atari', 'xbox'];

    const untouchedGames = targetPlatform
      ? this.configStore.getGames().filter((g) => g.platform !== targetPlatform)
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
        scanned.push({
          id: prev?.id ?? hashId(`${platform}:${filePath}`),
          title: cleanTitle(path.basename(filePath)),
          platform,
          filePath,
          fileName: path.basename(filePath),
          extension: ext,
          sizeBytes,
          coverPath: findLocalCover(filePath),
          lastPlayed: prev?.lastPlayed ?? null,
          playCount: prev?.playCount ?? 0,
          playTimeMinutes: prev?.playTimeMinutes ?? 0,
        });
      }
    }

    const merged = [...untouchedGames, ...scanned].sort((a, b) =>
      a.title.localeCompare(b.title)
    );
    this.configStore.setGames(merged);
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

    this.configStore.setMedia(results);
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

      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.minimize();
      }

      let settled = false;
      const restoreWindowAndNotify = (code: number | null) => {
        if (settled) return;
        settled = true;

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

        if (mainWindow && !mainWindow.isDestroyed()) {
          if (mainWindow.isMinimized()) mainWindow.restore();
          mainWindow.show();
          mainWindow.focus();
          mainWindow.webContents.send('game:exited', { gameId: game.id, code });
        }
      };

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
}
