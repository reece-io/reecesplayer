import fs from 'fs';
import path from 'path';
import https from 'https';
import http from 'http';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { path7za } from '7zip-bin';
import {
  ConsolePlatform,
  EmulatorInfo,
  EmulatorInstallProgress,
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

export class EmulatorManager {
  private runtimesDir: string;
  private downloadsDir: string;

  constructor() {
    this.runtimesDir = path.join(getAppRootDir(), 'runtimes');
    this.downloadsDir = path.join(this.runtimesDir, '_downloads');
    fs.mkdirSync(this.runtimesDir, { recursive: true });
  }

  getRuntimesDir(): string {
    return this.runtimesDir;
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

  getEmulatorStatus(platform: ConsolePlatform): EmulatorInfo {
    const def = EMULATOR_DEFS[platform];
    const installDir = path.join(this.runtimesDir, def.folderName);
    const manifest = this.readManifest(installDir);
    const executablePath = this.findExecutableRecursive(installDir, def.exePatterns);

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
    };
  }

  async getAllStatuses(): Promise<{ emulators: EmulatorInfo[]; vcRedist: VcRedistStatus }> {
    const platforms: ConsolePlatform[] = ['ps2', 'ps1', 'gamecube', 'atari'];
    const emulators = platforms.map((p) => this.getEmulatorStatus(p));
    const vcRedist = await this.checkVcRedist();
    return { emulators, vcRedist };
  }

  private fetchText(url: string, redirects = 0): Promise<string> {
    return new Promise((resolve, reject) => {
      if (redirects > 5) return reject(new Error('Too many redirects'));
      const lib = url.startsWith('https') ? https : http;
      const req = lib.get(
        url,
        {
          headers: {
            'User-Agent': 'ReecesPlayer-Hub/0.0.1',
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
        { headers: { 'User-Agent': 'ReecesPlayer-Hub/0.0.1' } },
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
      req.setTimeout(120000, () => {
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
          (a) =>
            /windows-x64-Qt\.(7z|zip)$/i.test(a.name) && !/symbols/i.test(a.name)
        );
        if (asset) {
          return {
            url: asset.browser_download_url,
            fileName: asset.name,
            version: rel.tag_name,
          };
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
            /duckstation-windows-x64.*\.(zip|7z)$/i.test(a.name) &&
            !/symbols/i.test(a.name)
        );
        if (asset) {
          return {
            url: asset.browser_download_url,
            fileName: asset.name,
            version: rel.tag_name,
          };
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
        return {
          url,
          fileName,
          version: verMatch?.[1] ?? 'Latest x64',
        };
      }
      throw new Error('Could not resolve Dolphin x64 portable build URL');
    }

    // Atari / Stella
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
        return {
          url: asset.browser_download_url,
          fileName: asset.name,
          version: rel.tag_name,
        };
      }
    }
    throw new Error('Could not locate Stella Windows x64 portable zip');
  }

  private get7zaPath(): string {
    // Handle asar unpacked path in production Electron builds
    return path7za.replace('app.asar', 'app.asar.unpacked');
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
        message: `Configuring portable environment for ${def.emulatorName}...`,
      });

      const executablePath = this.findExecutableRecursive(installDir, def.exePatterns);
      if (!executablePath) {
        throw new Error(`Extracted archive, but executable was not found in ${installDir}`);
      }

      if (def.createPortableTxt) {
        const portablePath = path.join(path.dirname(executablePath), 'portable.txt');
        if (!fs.existsSync(portablePath)) {
          fs.writeFileSync(portablePath, 'Portable mode managed by Reece\'s Player\n', 'utf-8');
        }
      }

      this.writeManifest(installDir, {
        version: release.version,
        installedAt: new Date().toISOString(),
        executableRelPath: path.relative(installDir, executablePath),
      });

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

  async installAll(
    emit: (progress: EmulatorInstallProgress) => void
  ): Promise<{ success: boolean; message: string }> {
    const platforms: ConsolePlatform[] = ['ps2', 'ps1', 'gamecube', 'atari'];
    const failures: string[] = [];

    for (let i = 0; i < platforms.length; i++) {
      const p = platforms[i];
      const res = await this.installEmulator(p, (sub) => {
        const overall = Math.round(((i + sub.percent / 100) / platforms.length) * 100);
        emit({
          ...sub,
          target: 'all',
          percent: sub.stage === 'error' ? overall : overall,
          message: `[${i + 1}/${platforms.length}] ${sub.message}`,
        });
      });
      if (!res.success) {
        failures.push(`${p.toUpperCase()}: ${res.message}`);
      }
    }

    if (failures.length > 0) {
      return {
        success: false,
        message: `Completed with errors: ${failures.join('; ')}`,
      };
    }
    return {
      success: true,
      message: 'All 4 emulators downloaded, extracted, and configured in ./runtimes/.',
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
