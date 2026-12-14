import fs from 'fs';
import path from 'path';
import https from 'https';
import http from 'http';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { path7za } from '7zip-bin';
import {
  ConsolePlatform,
  ControllerDbStatus,
  EmulatorInfo,
  EmulatorInstallProgress,
  MediaRuntimeId,
  MediaRuntimeInfo,
  VcRedistStatus,
} from '../shared/types';
import { getAppRootDir } from './configStore';

const execFileAsync = promisify(execFile);

interface EmulatorDefinition {
  id: ConsolePlatform;
  name: string;
  emulatorName: string;
  description: string;
  supportedExtensions: string[];
  folderName: string;
  exePatterns: RegExp[];
  sourceRepo: string;
  createPortableTxt: boolean;
}

interface MediaRuntimeDefinition {
  id: MediaRuntimeId;
  name: string;
  description: string;
  folderName: string;
  exePatterns: RegExp[];
  sourceRepo: string;
}

interface RuntimeManifest {
  version: string;
  installedAt: string;
  executableRelPath: string;
}

const EMULATOR_DEFS: Record<ConsolePlatform, EmulatorDefinition> = {
  ps2: {
    id: 'ps2',
    name: 'PlayStation 2',
    emulatorName: 'PCSX2 (Qt Portable)',
    description: 'High-accuracy PS2 emulator with 4K internal upscaling & Vulkan/D3D12.',
    supportedExtensions: ['.iso', '.chd', '.bin', '.cue', '.cso', '.gz'],
    folderName: 'pcsx2',
    exePatterns: [/^pcsx2-qt\.exe$/i, /^pcsx2.*\.exe$/i],
    sourceRepo: 'PCSX2/pcsx2',
    createPortableTxt: true,
  },
  ps1: {
    id: 'ps1',
    name: 'PlayStation 1',
    emulatorName: 'DuckStation',
    description: 'Fast, accurate PS1 emulator with PGXP perspective correction & 4K shaders.',
    supportedExtensions: ['.chd', '.cue', '.bin', '.iso', '.pbp', '.m3u'],
    folderName: 'duckstation',
    exePatterns: [/^duckstation-qt-x64.*\.exe$/i, /^duckstation.*\.exe$/i],
    sourceRepo: 'stenzek/duckstation',
    createPortableTxt: true,
  },
  gamecube: {
    id: 'gamecube',
    name: 'GameCube / Wii',
    emulatorName: 'Dolphin Emulator',
    description: 'Flagship GameCube & Wii emulator supporting RVZ, GCZ, and ISO at 4K+.',
    supportedExtensions: ['.rvz', '.gcz', '.iso', '.ciso', '.wia', '.wbfs', '.dol'],
    folderName: 'dolphin',
    exePatterns: [/^Dolphin\.exe$/i],
    sourceRepo: 'dolphin-emu/dolphin',
    createPortableTxt: true,
  },
  atari: {
    id: 'atari',
    name: 'Atari (2600/5200/7800)',
    emulatorName: 'Stella',
    description: 'Cycle-accurate Atari VCS emulator with CRT phosphor simulation.',
    supportedExtensions: ['.a26', '.bin', '.rom', '.zip', '.a52', '.a78'],
    folderName: 'stella',
    exePatterns: [/^Stella\.exe$/i],
    sourceRepo: 'stella-emu/stella',
    createPortableTxt: false,
  },
};

const MEDIA_RUNTIME_DEFS: Record<MediaRuntimeId, MediaRuntimeDefinition> = {
  ffmpeg: {
    id: 'ffmpeg',
    name: 'FFmpeg + FFprobe Universal Media Engine',
    description:
      'Enables in-viewport playback for MKV, AVI, WMV, FLV, TS, HEVC, DTS/AC3 audio, embedded subtitles, and seek thumbnails.',
    folderName: 'ffmpeg',
    exePatterns: [/^ffmpeg\.exe$/i],
    sourceRepo: 'BtbN/FFmpeg-Builds',
  },
  mpv: {
    id: 'mpv',
    name: 'mpv Hardware 4K HDR Player',
    description:
      'Portable mpv runtime (hwdec=auto) for direct 4K HDR passthrough playback alongside the integrated Media Player.',
    folderName: 'mpv',
    exePatterns: [/^mpv\.exe$/i],
    sourceRepo: 'zhongfly/mpv-winbuild',
  },
};

const FALLBACK_CONTROLLER_DB = `# Fallback SDL GameControllerDB entries for standard & third-party Xbox controllers
030000005e0400008e02000000007200,Xbox 360 Controller,a:b0,b:b1,back:b6,dpdown:h0.4,dpleft:h0.8,dpright:h0.2,dpup:h0.1,guide:b10,leftshoulder:b4,leftstick:b8,lefttrigger:a2,leftx:a0,lefty:a1,rightshoulder:b5,rightstick:b9,righttrigger:a5,rightx:a3,righty:a4,start:b7,x:b2,y:b3,platform:Windows,
030000005e040000ff02000000007200,Xbox One Controller,a:b0,b:b1,back:b6,dpdown:h0.4,dpleft:h0.8,dpright:h0.2,dpup:h0.1,guide:b10,leftshoulder:b4,leftstick:b8,lefttrigger:a2,leftx:a0,lefty:a1,rightshoulder:b5,rightstick:b9,righttrigger:a5,rightx:a3,righty:a4,start:b7,x:b2,y:b3,platform:Windows,
030000006f0e00008401000000007200,PDP Xbox Controller,a:b0,b:b1,back:b6,dpdown:h0.4,dpleft:h0.8,dpright:h0.2,dpup:h0.1,leftshoulder:b4,leftstick:b8,lefttrigger:a2,leftx:a0,lefty:a1,rightshoulder:b5,rightstick:b9,righttrigger:a5,rightx:a3,righty:a4,start:b7,x:b2,y:b3,platform:Windows,
03000000d62000001320000000007200,PowerA Xbox Controller,a:b0,b:b1,back:b6,dpdown:h0.4,dpleft:h0.8,dpright:h0.2,dpup:h0.1,leftshoulder:b4,leftstick:b8,lefttrigger:a2,leftx:a0,lefty:a1,rightshoulder:b5,rightstick:b9,righttrigger:a5,rightx:a3,righty:a4,start:b7,x:b2,y:b3,platform:Windows,
03000000c82d00000090000000007200,8BitDo Controller,a:b0,b:b1,back:b6,dpdown:h0.4,dpleft:h0.8,dpright:h0.2,dpup:h0.1,leftshoulder:b4,leftstick:b8,lefttrigger:a2,leftx:a0,lefty:a1,rightshoulder:b5,rightstick:b9,righttrigger:a5,rightx:a3,righty:a4,start:b7,x:b2,y:b3,platform:Windows,
`;

/**
 * Safely updates or creates key/value pairs inside a specific INI [Section]
 * while preserving all unrelated sections and existing comments.
 */
function upsertIniSection(iniContent: string, sectionName: string, values: Record<string, string>): string {
  const lines = iniContent.replace(/\r\n/g, '\n').split('\n');
  const sectionHeader = `[${sectionName}]`;
  let startIdx = lines.findIndex((l) => l.trim().toLowerCase() === sectionHeader.toLowerCase());

  if (startIdx === -1) {
    const appended = [
      ...lines.filter((l, i) => !(i === lines.length - 1 && l === '')),
      '',
      sectionHeader,
      ...Object.entries(values).map(([k, v]) => `${k} = ${v}`),
      '',
    ];
    return appended.join('\r\n');
  }

  let endIdx = lines.length;
  for (let i = startIdx + 1; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      endIdx = i;
      break;
    }
  }

  const remaining = new Map(Object.entries(values));
  for (let i = startIdx + 1; i < endIdx; i++) {
    const line = lines[i];
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    for (const [targetKey, targetVal] of remaining.entries()) {
      if (key.toLowerCase() === targetKey.toLowerCase()) {
        lines[i] = `${targetKey} = ${targetVal}`;
        remaining.delete(targetKey);
        break;
      }
    }
  }

  if (remaining.size > 0) {
    const inserts = Array.from(remaining.entries()).map(([k, v]) => `${k} = ${v}`);
    lines.splice(endIdx, 0, ...inserts);
  }

  return lines.join('\r\n');
}

export class EmulatorManager {
  private runtimesDir: string;
  private downloadsDir: string;
  private controllerDbPath: string;

  constructor() {
    this.runtimesDir = path.join(getAppRootDir(), 'runtimes');
    this.downloadsDir = path.join(this.runtimesDir, '_downloads');
    this.controllerDbPath = path.join(this.runtimesDir, 'gamecontrollerdb.txt');
    fs.mkdirSync(this.runtimesDir, { recursive: true });
  }

  getRuntimesDir(): string {
    return this.runtimesDir;
  }

  getControllerDbPath(): string {
    return this.controllerDbPath;
  }

  private findExecutableRecursive(dir: string, patterns: RegExp[], depth = 0): string | null {
    if (!fs.existsSync(dir) || depth > 4) return null;
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isFile()) {
        for (const pat of patterns) {
          if (pat.test(entry.name)) {
            return path.join(dir, entry.name);
          }
        }
      }
    }
    for (const entry of entries) {
      if (entry.isDirectory()) {
        const found = this.findExecutableRecursive(path.join(dir, entry.name), patterns, depth + 1);
        if (found) return found;
      }
    }
    return null;
  }

  getFfmpegPaths(): { ffmpeg: string | null; ffprobe: string | null } {
    const dir = path.join(this.runtimesDir, 'ffmpeg');
    return {
      ffmpeg: this.findExecutableRecursive(dir, [/^ffmpeg\.exe$/i]),
      ffprobe: this.findExecutableRecursive(dir, [/^ffprobe\.exe$/i]),
    };
  }

  getMpvExecutable(): string | null {
    const dir = path.join(this.runtimesDir, 'mpv');
    return this.findExecutableRecursive(dir, [/^mpv\.exe$/i]);
  }

  private readManifest(installDir: string): RuntimeManifest | null {
    const manifestPath = path.join(installDir, '.manifest.json');
    try {
      if (fs.existsSync(manifestPath)) {
        return JSON.parse(fs.readFileSync(manifestPath, 'utf-8')) as RuntimeManifest;
      }
    } catch {
      // ignore corrupted manifest
    }
    return null;
  }

  private writeManifest(installDir: string, manifest: RuntimeManifest): void {
    const manifestPath = path.join(installDir, '.manifest.json');
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf-8');
  }

  async checkVcRedist(): Promise<VcRedistStatus> {
    const downloadUrl = 'https://aka.ms/vs/17/release/vc_redist.x64.exe';
    const sys32 = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32');
    const hasDll1 = fs.existsSync(path.join(sys32, 'vcruntime140.dll'));
    const hasDll2 = fs.existsSync(path.join(sys32, 'vcruntime140_1.dll'));

    let regVersion: string | null = null;
    try {
      const { stdout } = await execFileAsync('reg', [
        'query',
        'HKLM\\SOFTWARE\\Microsoft\\VisualStudio\\14.0\\VC\\Runtimes\\x64',
        '/v',
        'Version',
      ]);
      const match = stdout.match(/Version\s+REG_SZ\s+([^\r\n]+)/i);
      if (match?.[1]) {
        regVersion = match[1].trim();
      }
    } catch {
      // Registry key may not exist if not installed
    }

    const installed = hasDll1 && hasDll2;
    return {
      installed,
      version: regVersion || (installed ? '14.x (x64)' : null),
      details: installed
        ? 'vcruntime140.dll & vcruntime140_1.dll present in System32'
        : 'Missing Visual C++ 2015–2022 x64 runtime libraries required by PCSX2, DuckStation & Dolphin',
      downloadUrl,
    };
  }

  getControllerDbStatus(): ControllerDbStatus {
    if (!fs.existsSync(this.controllerDbPath)) {
      return {
        installed: false,
        mappingCount: 0,
        path: this.controllerDbPath,
        lastUpdated: null,
      };
    }
    try {
      const content = fs.readFileSync(this.controllerDbPath, 'utf-8');
      const mappingCount = content
        .split('\n')
        .filter((l) => l.trim() && !l.trim().startsWith('#')).length;
      const stat = fs.statSync(this.controllerDbPath);
      return {
        installed: true,
        mappingCount,
        path: this.controllerDbPath,
        lastUpdated: stat.mtime.toISOString(),
      };
    } catch {
      return {
        installed: false,
        mappingCount: 0,
        path: this.controllerDbPath,
        lastUpdated: null,
      };
    }
  }

  getEmulatorStatus(platform: ConsolePlatform): EmulatorInfo {
    const def = EMULATOR_DEFS[platform];
    const installDir = path.join(this.runtimesDir, def.folderName);
    const manifest = this.readManifest(installDir);
    const executablePath = this.findExecutableRecursive(installDir, def.exePatterns);

    let controllerConfigured = false;
    if (executablePath) {
      const exeDir = path.dirname(executablePath);
      if (platform === 'ps2') {
        controllerConfigured = fs.existsSync(path.join(exeDir, 'inis', 'PCSX2.ini'));
      } else if (platform === 'ps1') {
        controllerConfigured =
          fs.existsSync(path.join(exeDir, 'settings.ini')) ||
          fs.existsSync(path.join(exeDir, 'portable', 'settings.ini'));
      } else if (platform === 'gamecube') {
        controllerConfigured = fs.existsSync(path.join(exeDir, 'User', 'Config', 'GCPadNew.ini'));
      } else {
        controllerConfigured = true;
      }
    }

    return {
      id: def.id,
      name: def.name,
      emulatorName: def.emulatorName,
      description: def.description,
      supportedExtensions: def.supportedExtensions,
      installed: Boolean(executablePath),
      version: executablePath ? (manifest?.version ?? 'Installed (Portable)') : null,
      executablePath,
      installDir,
      sourceRepo: def.sourceRepo,
      lastChecked: manifest?.installedAt ?? null,
      controllerConfigured,
    };
  }

  getMediaRuntimeStatus(id: MediaRuntimeId): MediaRuntimeInfo {
    const def = MEDIA_RUNTIME_DEFS[id];
    const installDir = path.join(this.runtimesDir, def.folderName);
    const manifest = this.readManifest(installDir);
    const executablePath = this.findExecutableRecursive(installDir, def.exePatterns);

    return {
      id: def.id,
      name: def.name,
      description: def.description,
      installed: Boolean(executablePath),
      version: executablePath ? (manifest?.version ?? 'Installed (Portable)') : null,
      executablePath,
      installDir,
      sourceRepo: def.sourceRepo,
    };
  }

  async getAllStatuses(): Promise<{
    emulators: EmulatorInfo[];
    mediaRuntimes: MediaRuntimeInfo[];
    vcRedist: VcRedistStatus;
    controllerDb: ControllerDbStatus;
  }> {
    const platforms: ConsolePlatform[] = ['ps2', 'ps1', 'gamecube', 'atari'];
    const emulators = platforms.map((p) => this.getEmulatorStatus(p));
    const mediaRuntimes: MediaRuntimeInfo[] = [
      this.getMediaRuntimeStatus('ffmpeg'),
      this.getMediaRuntimeStatus('mpv'),
    ];
    const vcRedist = await this.checkVcRedist();
    const controllerDb = this.getControllerDbStatus();
    return { emulators, mediaRuntimes, vcRedist, controllerDb };
  }

  private fetchText(url: string, redirects = 0): Promise<string> {
    return new Promise((resolve, reject) => {
      if (redirects > 5) return reject(new Error('Too many redirects'));
      const lib = url.startsWith('https') ? https : http;
      const req = lib.get(
        url,
        {
          headers: {
            'User-Agent': 'ReecesPlayer-Hub/0.0.2',
            Accept: 'application/vnd.github+json, text/html, */*',
          },
        },
        (res) => {
          if (
            res.statusCode &&
            res.statusCode >= 300 &&
            res.statusCode < 400 &&
            res.headers.location
          ) {
            const nextUrl = new URL(res.headers.location, url).toString();
            res.resume();
            return resolve(this.fetchText(nextUrl, redirects + 1));
          }
          if (res.statusCode && res.statusCode >= 400) {
            res.resume();
            return reject(new Error(`HTTP ${res.statusCode} fetching ${url}`));
          }
          const chunks: Buffer[] = [];
          res.on('data', (c) => chunks.push(Buffer.from(c)));
          res.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')));
        }
      );
      req.on('error', reject);
      req.setTimeout(20000, () => {
        req.destroy(new Error(`Request timeout: ${url}`));
      });
    });
  }

  private downloadFile(
    url: string,
    destPath: string,
    onProgress: (downloadedBytes: number, totalBytes: number) => void,
    redirects = 0
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      if (redirects > 6) return reject(new Error('Too many download redirects'));
      fs.mkdirSync(path.dirname(destPath), { recursive: true });
      const lib = url.startsWith('https') ? https : http;
      const req = lib.get(
        url,
        { headers: { 'User-Agent': 'ReecesPlayer-Hub/0.0.2' } },
        (res) => {
          if (
            res.statusCode &&
            res.statusCode >= 300 &&
            res.statusCode < 400 &&
            res.headers.location
          ) {
            const nextUrl = new URL(res.headers.location, url).toString();
            res.resume();
            return resolve(this.downloadFile(nextUrl, destPath, onProgress, redirects + 1));
          }
          if (res.statusCode && res.statusCode >= 400) {
            res.resume();
            return reject(new Error(`Download failed with HTTP ${res.statusCode}`));
          }

          const totalBytes = parseInt(res.headers['content-length'] || '0', 10) || 0;
          let downloadedBytes = 0;
          const fileStream = fs.createWriteStream(destPath);

          res.on('data', (chunk: Buffer) => {
            downloadedBytes += chunk.length;
            onProgress(downloadedBytes, totalBytes);
          });

          res.pipe(fileStream);
          fileStream.on('finish', () => {
            fileStream.close(() => resolve());
          });
          fileStream.on('error', (err) => {
            fs.unlink(destPath, () => undefined);
            reject(err);
          });
        }
      );
      req.on('error', (err) => {
        fs.unlink(destPath, () => undefined);
        reject(err);
      });
      req.setTimeout(180000, () => {
        req.destroy(new Error('Download timed out'));
      });
    });
  }

  private async resolveReleaseAsset(
    platform: ConsolePlatform
  ): Promise<{ url: string; fileName: string; version: string }> {
    if (platform === 'ps2') {
      const json = await this.fetchText(
        'https://api.github.com/repos/PCSX2/pcsx2/releases?per_page=10'
      );
      const releases = JSON.parse(json) as Array<{
        tag_name: string;
        assets: Array<{ name: string; browser_download_url: string }>;
      }>;
      for (const rel of releases) {
        const asset = rel.assets.find(
          (a) => /windows-x64-Qt\.(7z|zip)$/i.test(a.name) && !/symbols/i.test(a.name)
        );
        if (asset) {
          return { url: asset.browser_download_url, fileName: asset.name, version: rel.tag_name };
        }
      }
      throw new Error('Could not locate PCSX2 Windows x64 Qt release asset');
    }

    if (platform === 'ps1') {
      const json = await this.fetchText(
        'https://api.github.com/repos/stenzek/duckstation/releases?per_page=10'
      );
      const releases = JSON.parse(json) as Array<{
        tag_name: string;
        assets: Array<{ name: string; browser_download_url: string }>;
      }>;
      for (const rel of releases) {
        const asset = rel.assets.find(
          (a) =>
            /duckstation-windows-x64.*\.(zip|7z)$/i.test(a.name) && !/symbols/i.test(a.name)
        );
        if (asset) {
          return { url: asset.browser_download_url, fileName: asset.name, version: rel.tag_name };
        }
      }
      throw new Error('Could not locate DuckStation Windows x64 release asset');
    }

    if (platform === 'gamecube') {
      const html = await this.fetchText('https://dolphin-emu.org/download/');
      const match = html.match(
        /https:\/\/dl\.dolphin-emu\.org\/(?:releases|builds)\/[^"'\s<>]*dolphin-[^"'\s<>]*x64\.7z/i
      );
      if (match?.[0]) {
        const url = match[0];
        const fileName = path.basename(new URL(url).pathname);
        const verMatch = fileName.match(/dolphin-(?:master-)?([^-]+(?:-[^-]+)?)-x64/i);
        return { url, fileName, version: verMatch?.[1] ?? 'Latest x64' };
      }
      throw new Error('Could not resolve Dolphin x64 portable build URL');
    }

    const json = await this.fetchText(
      'https://api.github.com/repos/stella-emu/stella/releases?per_page=10'
    );
    const releases = JSON.parse(json) as Array<{
      tag_name: string;
      assets: Array<{ name: string; browser_download_url: string }>;
    }>;
    for (const rel of releases) {
      const asset = rel.assets.find(
        (a) =>
          /(windows|win64).*\.zip$/i.test(a.name) &&
          !/arm64/i.test(a.name) &&
          !/installer/i.test(a.name)
      );
      if (asset) {
        return { url: asset.browser_download_url, fileName: asset.name, version: rel.tag_name };
      }
    }
    throw new Error('Could not locate Stella Windows x64 portable zip');
  }

  private async resolveMediaRuntimeAsset(
    id: MediaRuntimeId
  ): Promise<{ url: string; fileName: string; version: string }> {
    if (id === 'ffmpeg') {
      const json = await this.fetchText(
        'https://api.github.com/repos/BtbN/FFmpeg-Builds/releases?per_page=5'
      );
      const releases = JSON.parse(json) as Array<{
        tag_name: string;
        assets: Array<{ name: string; browser_download_url: string }>;
      }>;
      for (const rel of releases) {
        const asset = rel.assets.find((a) =>
          /ffmpeg-master-latest-win64-gpl\.zip$/i.test(a.name)
        );
        if (asset) {
          return {
            url: asset.browser_download_url,
            fileName: asset.name,
            version: rel.tag_name || 'Latest Win64 GPL',
          };
        }
      }
      return {
        url: 'https://www.gyan.dev/ffmpeg/builds/ffmpeg-release-essentials.zip',
        fileName: 'ffmpeg-release-essentials.zip',
        version: 'Release Essentials',
      };
    }

    // mpv portable
    const json = await this.fetchText(
      'https://api.github.com/repos/zhongfly/mpv-winbuild/releases?per_page=5'
    );
    const releases = JSON.parse(json) as Array<{
      tag_name: string;
      assets: Array<{ name: string; browser_download_url: string }>;
    }>;
    for (const rel of releases) {
      const asset = rel.assets.find(
        (a) => /^mpv-x86_64-.*\.7z$/i.test(a.name) && !/dev|v3/i.test(a.name)
      );
      if (asset) {
        return {
          url: asset.browser_download_url,
          fileName: asset.name,
          version: rel.tag_name,
        };
      }
    }
    throw new Error('Could not locate portable mpv Windows x64 release');
  }

  private get7zaPath(): string {
    return path7za.replace('app.asar', 'app.asar.unpacked');
  }

  async syncControllerDatabase(
    emit?: (progress: EmulatorInstallProgress) => void,
    connectedIds?: string[]
  ): Promise<{ success: boolean; message: string }> {
    try {
      emit?.({
        target: 'controllerdb',
        stage: 'downloading',
        percent: 25,
        message: 'Downloading latest SDL GameControllerDB community mappings...',
      });

      let dbContent = '';
      try {
        dbContent = await this.fetchText(
          'https://raw.githubusercontent.com/mdqinc/SDL_GameControllerDB/master/gamecontrollerdb.txt'
        );
      } catch {
        dbContent = FALLBACK_CONTROLLER_DB;
      }

      if (!dbContent.includes('SDL_GameControllerDB') && dbContent.length < 200) {
        dbContent = FALLBACK_CONTROLLER_DB;
      }

      fs.writeFileSync(this.controllerDbPath, dbContent, 'utf-8');

      emit?.({
        target: 'controllerdb',
        stage: 'configuring',
        percent: 70,
        message: 'Patching PCSX2, DuckStation, and Dolphin controller configs...',
      });

      this.configureAllInstalledEmulators(connectedIds);

      const status = this.getControllerDbStatus();
      emit?.({
        target: 'controllerdb',
        stage: 'complete',
        percent: 100,
        message: `Synced ${status.mappingCount} SDL controller mappings & patched emulators.`,
      });

      return {
        success: true,
        message: `Controller DB synced (${status.mappingCount} mappings) & emulator configs updated.`,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      emit?.({
        target: 'controllerdb',
        stage: 'error',
        percent: 0,
        message: `Controller sync error: ${msg}`,
      });
      return { success: false, message: msg };
    }
  }

  /**
   * Ensures SDL gamecontrollerdb.txt exists locally (writing fallback offline if needed),
   * copies it into emulator directories, and writes/patches PCSX2.ini, DuckStation settings.ini,
   * and Dolphin GCPadNew.ini so standard & third-party Xbox/DirectInput controllers work immediately.
   */
  configureEmulatorControllers(platform: ConsolePlatform, _connectedIds?: string[]): void {
    if (!fs.existsSync(this.controllerDbPath)) {
      fs.writeFileSync(this.controllerDbPath, FALLBACK_CONTROLLER_DB, 'utf-8');
    }

    const status = this.getEmulatorStatus(platform);
    if (!status.installed || !status.executablePath) return;
    const exeDir = path.dirname(status.executablePath);

    if (platform === 'ps2') {
      const inisDir = path.join(exeDir, 'inis');
      const resourcesDir = path.join(exeDir, 'resources');
      fs.mkdirSync(inisDir, { recursive: true });
      fs.mkdirSync(resourcesDir, { recursive: true });

      try {
        fs.copyFileSync(this.controllerDbPath, path.join(exeDir, 'gamecontrollerdb.txt'));
        fs.copyFileSync(this.controllerDbPath, path.join(resourcesDir, 'gamecontrollerdb.txt'));
      } catch {
        // non-fatal copy error
      }

      const iniPath = path.join(inisDir, 'PCSX2.ini');
      let content = fs.existsSync(iniPath) ? fs.readFileSync(iniPath, 'utf-8') : '';

      content = upsertIniSection(content, 'InputSources', {
        Keyboard: 'true',
        Mouse: 'true',
        SDL: 'true',
        XInput: 'true',
        DInput: 'true',
        SDLControllerEnhancedMode: 'true',
      });

      content = upsertIniSection(content, 'Pad1', {
        Type: 'DualShock2',
        InvertL: '0',
        InvertR: '0',
        Deadzone: '0.15',
        AxisScale: '1.33',
        LargeMotorScale: '1',
        SmallMotorScale: '1',
        Up: 'SDL-0/DPadUp',
        Right: 'SDL-0/DPadRight',
        Down: 'SDL-0/DPadDown',
        Left: 'SDL-0/DPadLeft',
        Triangle: 'SDL-0/FaceNorth',
        Circle: 'SDL-0/FaceEast',
        Cross: 'SDL-0/FaceSouth',
        Square: 'SDL-0/FaceWest',
        Select: 'SDL-0/Back',
        Start: 'SDL-0/Start',
        L1: 'SDL-0/LeftShoulder',
        L2: 'SDL-0/+LeftTrigger',
        R1: 'SDL-0/RightShoulder',
        R2: 'SDL-0/+RightTrigger',
        L3: 'SDL-0/LeftStick',
        R3: 'SDL-0/RightStick',
        Analog: 'SDL-0/Guide',
        LUp: 'SDL-0/-LeftY',
        LRight: 'SDL-0/+LeftX',
        LDown: 'SDL-0/+LeftY',
        LLeft: 'SDL-0/-LeftX',
        RUp: 'SDL-0/-RightY',
        RRight: 'SDL-0/+RightX',
        RDown: 'SDL-0/+RightY',
        RLeft: 'SDL-0/-RightX',
        LargeMotor: 'SDL-0/LargeMotor',
        SmallMotor: 'SDL-0/SmallMotor',
      });

      fs.writeFileSync(iniPath, content, 'utf-8');
    } else if (platform === 'ps1') {
      try {
        fs.copyFileSync(this.controllerDbPath, path.join(exeDir, 'gamecontrollerdb.txt'));
      } catch {
        // ignore
      }

      const portableIni = path.join(exeDir, 'portable', 'settings.ini');
      const rootIni = path.join(exeDir, 'settings.ini');
      const iniPath = fs.existsSync(path.join(exeDir, 'portable')) ? portableIni : rootIni;
      fs.mkdirSync(path.dirname(iniPath), { recursive: true });
      let content = fs.existsSync(iniPath) ? fs.readFileSync(iniPath, 'utf-8') : '';

      content = upsertIniSection(content, 'InputSources', {
        SDL: 'true',
        XInput: 'true',
        DInput: 'true',
        SDLControllerEnhancedMode: 'true',
      });

      content = upsertIniSection(content, 'Controller1', {
        Type: 'AnalogController',
        Up: 'SDL-0/DPadUp',
        Right: 'SDL-0/DPadRight',
        Down: 'SDL-0/DPadDown',
        Left: 'SDL-0/DPadLeft',
        Triangle: 'SDL-0/FaceNorth',
        Circle: 'SDL-0/FaceEast',
        Cross: 'SDL-0/FaceSouth',
        Square: 'SDL-0/FaceWest',
        Select: 'SDL-0/Back',
        Start: 'SDL-0/Start',
        L1: 'SDL-0/LeftShoulder',
        L2: 'SDL-0/+LeftTrigger',
        R1: 'SDL-0/RightShoulder',
        R2: 'SDL-0/+RightTrigger',
        L3: 'SDL-0/LeftStick',
        R3: 'SDL-0/RightStick',
        Analog: 'SDL-0/Guide',
        LUp: 'SDL-0/-LeftY',
        LRight: 'SDL-0/+LeftX',
        LDown: 'SDL-0/+LeftY',
        LLeft: 'SDL-0/-LeftX',
        RUp: 'SDL-0/-RightY',
        RRight: 'SDL-0/+RightX',
        RDown: 'SDL-0/+RightY',
        RLeft: 'SDL-0/-RightX',
      });

      fs.writeFileSync(iniPath, content, 'utf-8');
    } else if (platform === 'gamecube') {
      const cfgDir = path.join(exeDir, 'User', 'Config');
      fs.mkdirSync(cfgDir, { recursive: true });
      const gcPadPath = path.join(cfgDir, 'GCPadNew.ini');
      if (!fs.existsSync(gcPadPath)) {
        const gcIni = upsertIniSection('', 'GCPad1', {
          Device: 'SDL/0/Gamepad',
          'Buttons/A': '`Button S`',
          'Buttons/B': '`Button W`',
          'Buttons/X': '`Button E`',
          'Buttons/Y': '`Button N`',
          'Buttons/Z': '`Shoulder R`',
          'Buttons/Start': 'Start',
          'Main Stick/Up': '`Left Y+`',
          'Main Stick/Down': '`Left Y-`',
          'Main Stick/Left': '`Left X-`',
          'Main Stick/Right': '`Left X+`',
          'C-Stick/Up': '`Right Y+`',
          'C-Stick/Down': '`Right Y-`',
          'C-Stick/Left': '`Right X-`',
          'C-Stick/Right': '`Right X+`',
          'Triggers/L': '`Trigger L`',
          'Triggers/R': '`Trigger R`',
          'D-Pad/Up': '`Pad N`',
          'D-Pad/Down': '`Pad S`',
          'D-Pad/Left': '`Pad W`',
          'D-Pad/Right': '`Pad E`',
        });
        fs.writeFileSync(gcPadPath, gcIni, 'utf-8');
      }
    }
  }

  configureAllInstalledEmulators(connectedIds?: string[]): void {
    (['ps2', 'ps1', 'gamecube', 'atari'] as ConsolePlatform[]).forEach((p) => {
      this.configureEmulatorControllers(p, connectedIds);
    });
  }

  async installEmulator(
    platform: ConsolePlatform,
    emit: (progress: EmulatorInstallProgress) => void
  ): Promise<{ success: boolean; message: string }> {
    const def = EMULATOR_DEFS[platform];
    const installDir = path.join(this.runtimesDir, def.folderName);

    try {
      emit({
        target: platform,
        stage: 'checking',
        percent: 5,
        message: `Querying latest ${def.emulatorName} release...`,
      });

      const release = await this.resolveReleaseAsset(platform);
      const archivePath = path.join(this.downloadsDir, release.fileName);

      emit({
        target: platform,
        stage: 'downloading',
        percent: 10,
        message: `Downloading ${release.fileName} (${release.version})...`,
      });

      await this.downloadFile(release.url, archivePath, (downloaded, total) => {
        const ratio = total > 0 ? downloaded / total : 0.3;
        const percent = Math.min(78, Math.round(10 + ratio * 68));
        emit({
          target: platform,
          stage: 'downloading',
          percent,
          message: `Downloading ${def.emulatorName} (${release.version})...`,
          downloadedMB: Math.round((downloaded / 1048576) * 10) / 10,
          totalMB: total > 0 ? Math.round((total / 1048576) * 10) / 10 : undefined,
        });
      });

      emit({
        target: platform,
        stage: 'extracting',
        percent: 82,
        message: `Extracting ${release.fileName} to ./runtimes/${def.folderName}...`,
      });

      fs.mkdirSync(installDir, { recursive: true });
      const sevenZa = this.get7zaPath();
      await execFileAsync(sevenZa, ['x', archivePath, `-o${installDir}`, '-y']);

      emit({
        target: platform,
        stage: 'configuring',
        percent: 94,
        message: `Configuring portable environment & controller mappings for ${def.emulatorName}...`,
      });

      const executablePath = this.findExecutableRecursive(installDir, def.exePatterns);
      if (!executablePath) {
        throw new Error(`Extracted archive, but executable was not found in ${installDir}`);
      }

      if (def.createPortableTxt) {
        const portablePath = path.join(path.dirname(executablePath), 'portable.txt');
        if (!fs.existsSync(portablePath)) {
          fs.writeFileSync(portablePath, "Portable mode managed by Reece's Player\n", 'utf-8');
        }
      }

      this.writeManifest(installDir, {
        version: release.version,
        installedAt: new Date().toISOString(),
        executableRelPath: path.relative(installDir, executablePath),
      });

      this.configureEmulatorControllers(platform);

      try {
        fs.unlinkSync(archivePath);
      } catch {
        // Non-fatal cleanup error
      }

      emit({
        target: platform,
        stage: 'complete',
        percent: 100,
        message: `${def.emulatorName} ${release.version} installed and ready.`,
      });

      return {
        success: true,
        message: `${def.emulatorName} (${release.version}) ready at ${executablePath}`,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      emit({
        target: platform,
        stage: 'error',
        percent: 0,
        message: `Failed to install ${def.emulatorName}: ${message}`,
      });
      return { success: false, message };
    }
  }

  async installMediaRuntime(
    id: MediaRuntimeId,
    emit: (progress: EmulatorInstallProgress) => void
  ): Promise<{ success: boolean; message: string }> {
    const def = MEDIA_RUNTIME_DEFS[id];
    const installDir = path.join(this.runtimesDir, def.folderName);

    try {
      emit({
        target: id,
        stage: 'checking',
        percent: 6,
        message: `Querying latest ${def.name}...`,
      });

      const release = await this.resolveMediaRuntimeAsset(id);
      const archivePath = path.join(this.downloadsDir, release.fileName);

      emit({
        target: id,
        stage: 'downloading',
        percent: 12,
        message: `Downloading ${release.fileName}...`,
      });

      await this.downloadFile(release.url, archivePath, (downloaded, total) => {
        const ratio = total > 0 ? downloaded / total : 0.35;
        const percent = Math.min(80, Math.round(12 + ratio * 68));
        emit({
          target: id,
          stage: 'downloading',
          percent,
          message: `Downloading ${def.name} (${release.version})...`,
          downloadedMB: Math.round((downloaded / 1048576) * 10) / 10,
          totalMB: total > 0 ? Math.round((total / 1048576) * 10) / 10 : undefined,
        });
      });

      emit({
        target: id,
        stage: 'extracting',
        percent: 84,
        message: `Extracting ${release.fileName} to ./runtimes/${def.folderName}...`,
      });

      fs.mkdirSync(installDir, { recursive: true });
      await execFileAsync(this.get7zaPath(), ['x', archivePath, `-o${installDir}`, '-y']);

      const executablePath = this.findExecutableRecursive(installDir, def.exePatterns);
      if (!executablePath) {
        throw new Error(`Extracted archive, but ${id}.exe was not found in ${installDir}`);
      }

      this.writeManifest(installDir, {
        version: release.version,
        installedAt: new Date().toISOString(),
        executableRelPath: path.relative(installDir, executablePath),
      });

      try {
        fs.unlinkSync(archivePath);
      } catch {
        // ignore
      }

      emit({
        target: id,
        stage: 'complete',
        percent: 100,
        message: `${def.name} (${release.version}) installed.`,
      });

      return { success: true, message: `${def.name} installed at ${executablePath}` };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      emit({
        target: id,
        stage: 'error',
        percent: 0,
        message: `Failed to install ${def.name}: ${message}`,
      });
      return { success: false, message };
    }
  }

  async installAll(
    emit: (progress: EmulatorInstallProgress) => void
  ): Promise<{ success: boolean; message: string }> {
    const platforms: ConsolePlatform[] = ['ps2', 'ps1', 'gamecube', 'atari'];
    const totalSteps = platforms.length + 2; // + ffmpeg + controllerdb
    const failures: string[] = [];

    for (let i = 0; i < platforms.length; i++) {
      const p = platforms[i];
      const res = await this.installEmulator(p, (sub) => {
        const overall = Math.round(((i + sub.percent / 100) / totalSteps) * 100);
        emit({
          ...sub,
          target: 'all',
          percent: overall,
          message: `[${i + 1}/${totalSteps}] ${sub.message}`,
        });
      });
      if (!res.success) failures.push(`${p.toUpperCase()}: ${res.message}`);
    }

    const ffmpegRes = await this.installMediaRuntime('ffmpeg', (sub) => {
      const overall = Math.round(((platforms.length + sub.percent / 100) / totalSteps) * 100);
      emit({
        ...sub,
        target: 'all',
        percent: overall,
        message: `[${platforms.length + 1}/${totalSteps}] ${sub.message}`,
      });
    });
    if (!ffmpegRes.success) failures.push(`FFmpeg: ${ffmpegRes.message}`);

    await this.syncControllerDatabase((sub) => {
      const overall = Math.round(((platforms.length + 1 + sub.percent / 100) / totalSteps) * 100);
      emit({
        ...sub,
        target: 'all',
        percent: overall,
        message: `[${totalSteps}/${totalSteps}] ${sub.message}`,
      });
    });

    if (failures.length > 0) {
      return { success: false, message: `Completed with errors: ${failures.join('; ')}` };
    }
    return {
      success: true,
      message: 'All emulators, FFmpeg media engine, and SDL controller DB installed in ./runtimes/.',
    };
  }

  async installVcRedist(
    emit: (progress: EmulatorInstallProgress) => void
  ): Promise<{ success: boolean; message: string }> {
    const url = 'https://aka.ms/vs/17/release/vc_redist.x64.exe';
    const dest = path.join(this.downloadsDir, 'vc_redist.x64.exe');
    try {
      emit({
        target: 'vcredist',
        stage: 'downloading',
        percent: 15,
        message: 'Downloading Microsoft Visual C++ Redistributable (x64)...',
      });
      await this.downloadFile(url, dest, (downloaded, total) => {
        const ratio = total > 0 ? downloaded / total : 0.5;
        emit({
          target: 'vcredist',
          stage: 'downloading',
          percent: Math.round(15 + ratio * 65),
          message: 'Downloading vc_redist.x64.exe...',
          downloadedMB: Math.round((downloaded / 1048576) * 10) / 10,
          totalMB: total > 0 ? Math.round((total / 1048576) * 10) / 10 : undefined,
        });
      });

      emit({
        target: 'vcredist',
        stage: 'configuring',
        percent: 88,
        message: 'Running Visual C++ x64 installer (approve UAC prompt if shown)...',
      });

      await execFileAsync(dest, ['/install', '/passive', '/norestart']);

      emit({
        target: 'vcredist',
        stage: 'complete',
        percent: 100,
        message: 'Visual C++ 2015–2022 Redistributable (x64) installed.',
      });
      return { success: true, message: 'Visual C++ Redistributable installed.' };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      emit({
        target: 'vcredist',
        stage: 'error',
        percent: 0,
        message: `VC++ installer error: ${msg}`,
      });
      return { success: false, message: msg };
    }
  }

  getLaunchCommand(
    platform: ConsolePlatform,
    romPath: string,
    fullscreen: boolean
  ): { executable: string; args: string[] } | null {
    const status = this.getEmulatorStatus(platform);
    if (!status.installed || !status.executablePath) return null;

    switch (platform) {
      case 'ps2':
        return {
          executable: status.executablePath,
          args: [...(fullscreen ? ['-fullscreen'] : []), '-batch', '--', romPath],
        };
      case 'ps1':
        return {
          executable: status.executablePath,
          args: [...(fullscreen ? ['-fullscreen'] : []), '-batch', '--', romPath],
        };
      case 'gamecube':
        return {
          executable: status.executablePath,
          args: [
            '-b',
            ...(fullscreen ? ['-C', 'Dolphin.Display.Fullscreen=True'] : []),
            '-e',
            romPath,
          ],
        };
      case 'atari':
        return {
          executable: status.executablePath,
          args: [...(fullscreen ? ['-fullscreen', '1'] : []), romPath],
        };
    }
  }
}
