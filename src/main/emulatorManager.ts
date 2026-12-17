import fs from 'fs';
import path from 'path';
import https from 'https';
import http from 'http';
import { app } from 'electron';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { path7za } from '7zip-bin';
import {
  ConsoleBiosStatus,
  ConsolePlatform,
  ControllerDbStatus,
  EmulatorInfo,
  EmulatorInstallProgress,
  MediaRuntimeId,
  MediaRuntimeInfo,
  VcRedistStatus,
  XboxSystemFileKind,
  XboxSystemFileState,
  XboxSystemStatus,
} from '../shared/types';
import { ConfigStore, getBiosRootDir, getRuntimesDir } from './configStore';
import { DEFAULT_HARDWARE_TIER, HARDWARE_PROFILES } from '../shared/defaults';

const execFileAsync = promisify(execFile);

const LEGACY_PORTABLE_MARKER = "Portable mode managed by Reece's Player";

function isValidWindowsExecutable(filePath: string, minimumBytes = 256 * 1024): boolean {
  try {
    const stat = fs.statSync(filePath);
    if (!stat.isFile() || stat.size < minimumBytes) return false;

    const fd = fs.openSync(filePath, 'r');
    try {
      const dosHeader = Buffer.alloc(64);
      if (fs.readSync(fd, dosHeader, 0, 64, 0) < 64) return false;
      if (dosHeader.toString('ascii', 0, 2) !== 'MZ') return false;

      const peOffset = dosHeader.readUInt32LE(0x3c);
      if (peOffset < 64 || peOffset + 4 > stat.size) return false;

      const peHeader = Buffer.alloc(4);
      if (fs.readSync(fd, peHeader, 0, 4, peOffset) < 4) return false;
      return peHeader.readUInt32LE(0) === 0x00004550; // "PE\0\0"
    } finally {
      fs.closeSync(fd);
    }
  } catch {
    return false;
  }
}

function quotePowerShellLiteral(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

function deriveSdlGuid(connectedIds?: string[]): string | null {
  for (const id of connectedIds ?? []) {
    const match = /[0-9a-f]{32}/i.exec(id);
    if (match) return match[0].toLowerCase();
  }
  return null;
}

function deriveSdlDeviceName(connectedIds?: string[]): string | null {
  const first = connectedIds?.find((id) => id.trim().length > 0);
  if (!first) return null;
  const name = first
    .replace(/\s*\([^)]*\)\s*$/, '')
    .replace(/[:`]/g, '')
    .trim();
  if (!name || /keyboard|mouse/i.test(name)) return null;
  return name;
}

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
    name: 'Atari 2600',
    emulatorName: 'Stella',
    description:
      'Cycle-accurate Atari 2600 (VCS) emulator with CRT phosphor simulation. Atari 5200/7800 (.a52/.a78) are not supported by Stella.',
    supportedExtensions: ['.a26', '.bin', '.rom', '.zip'],
    folderName: 'stella',
    exePatterns: [/^Stella\.exe$/i],
    sourceRepo: 'stella-emu/stella',
    createPortableTxt: false,
  },
  xbox: {
    id: 'xbox',
    name: 'Original Xbox',
    emulatorName: 'xemu',
    description:
      'Open-source Original Xbox emulator with OpenGL rendering, widescreen scaling and full disc support.',
    supportedExtensions: ['.iso', '.xiso.iso', '.xiso', '.cso', '.cci'],
    folderName: 'xemu',
    exePatterns: [/^xemu\.exe$/i],
    sourceRepo: 'xemu-project/xemu',
    createPortableTxt: false,
  },
};

const XBOX_BIOS_SUBDIR = 'bios';
const XBOX_FILE_NAMES: Record<XboxSystemFileKind, string> = {
  mcpx: 'mcpx_1.0.bin',
  bios: 'Complex_4627.bin',
  hdd: 'xbox_hdd.qcow2',
};

function toTomlString(value: string): string {
  // TOML basic string: forward slashes avoid escape problems on Windows, and
  // double quotes plus backslashes are escaped for paths such as Reece's Player.
  const normalized = value.replace(/\\/g, '/');
  return `"${normalized.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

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

const BIOS_FILE_EXTS = new Set(['.bin', '.rom', '.mec', '.nvm', '.erom']);

function dirHasBiosFiles(dir: string, rootFilterPlatform?: 'ps1' | 'ps2'): boolean {
  if (!dir || !fs.existsSync(dir)) return false;
  try {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isFile()) continue;
      const ext = path.extname(entry.name).toLowerCase();
      if (!BIOS_FILE_EXTS.has(ext)) continue;
      const stat = fs.statSync(path.join(dir, entry.name));
      if (stat.size <= 0) continue;
      if (rootFilterPlatform === 'ps1' && stat.size > 1024 * 1024) continue;
      if (rootFilterPlatform === 'ps2' && stat.size < 2 * 1024 * 1024) continue;
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

function toPortableIniPath(baseDir: string, targetDir: string): string {
  const absBase = path.resolve(baseDir);
  const absTarget = path.resolve(targetDir);
  if (path.parse(absBase).root.toLowerCase() === path.parse(absTarget).root.toLowerCase()) {
    return path.relative(absBase, absTarget) || '.';
  }
  return absTarget;
}

function readIniValue(iniContent: string, sectionName: string, keyName: string): string | null {
  const lines = iniContent.replace(/\r\n/g, '\n').split('\n');
  const targetSection = `[${sectionName}]`.toLowerCase();
  let inSection = false;
  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith(';')) continue;
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      inSection = trimmed.toLowerCase() === targetSection;
      continue;
    }
    if (!inSection) continue;
    const eqIdx = rawLine.indexOf('=');
    if (eqIdx === -1) continue;
    const key = rawLine.slice(0, eqIdx).trim().toLowerCase();
    if (key === keyName.toLowerCase()) {
      return rawLine.slice(eqIdx + 1).trim();
    }
  }
  return null;
}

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
  private configStore: ConfigStore | null;
  private cachedVcRedist: { value: VcRedistStatus; checkedAt: number } | null = null;
  private inFlightVcRedist: Promise<VcRedistStatus> | null = null;
  private cachedControllerDb: { mtimeMs: number; size: number; value: ControllerDbStatus } | null = null;
  private static readonly VCREDIST_CACHE_TTL_MS = 60_000;

  constructor(configStore?: ConfigStore) {
    this.runtimesDir = getRuntimesDir();
    this.downloadsDir = path.join(this.runtimesDir, '_downloads');
    this.controllerDbPath = path.join(this.runtimesDir, 'gamecontrollerdb.txt');
    this.configStore = configStore ?? null;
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

  /**
   * PCSX2 treats the contents of portable.txt as a custom data directory. The file
   * must be empty for normal portable mode. Older builds of this app wrote a
   * sentence into it, which made PCSX2 create a folder named after that sentence.
   */
  private resolvePcsx2DataDir(exeDir: string): string {
    const portableTxt = path.join(exeDir, 'portable.txt');
    const portableIni = path.join(exeDir, 'portable.ini');

    if (fs.existsSync(portableTxt)) {
      let raw = '';
      try {
        raw = fs.readFileSync(portableTxt, 'utf-8').trim();
      } catch {
        raw = '';
      }

      if (raw.startsWith(LEGACY_PORTABLE_MARKER)) {
        // Migrate data that PCSX2 wrote into the accidental folder, then make
        // portable.txt empty so future launches use the executable folder.
        const legacyDir = path.isAbsolute(raw) ? raw : path.resolve(exeDir, raw);
        try {
          if (legacyDir !== exeDir && fs.existsSync(legacyDir)) {
            for (const entry of fs.readdirSync(legacyDir, { withFileTypes: true })) {
              const source = path.join(legacyDir, entry.name);
              const target = path.join(exeDir, entry.name);
              if (!fs.existsSync(target)) {
                fs.cpSync(source, target, { recursive: true });
              }
            }
          }
          fs.writeFileSync(portableTxt, '', 'utf-8');
        } catch {
          // non-fatal
        }
        return exeDir;
      }

      if (raw.length > 0) {
        return path.isAbsolute(raw) ? raw : path.resolve(exeDir, raw);
      }
      return exeDir;
    }

    if (fs.existsSync(portableIni)) return exeDir;
    if (fs.existsSync(path.join(exeDir, 'inis', 'PCSX2.ini'))) return exeDir;

    return path.join(app.getPath('documents'), 'PCSX2');
  }

  private resolveDuckStationSettingsPath(exeDir: string): string {
    const rootIni = path.join(exeDir, 'settings.ini');
    const portableIni = path.join(exeDir, 'portable', 'settings.ini');

    if (fs.existsSync(rootIni)) return rootIni;
    if (fs.existsSync(portableIni)) return portableIni;
    if (fs.existsSync(path.join(exeDir, 'portable.txt'))) return rootIni;

    const documentsIni = path.join(app.getPath('documents'), 'DuckStation', 'settings.ini');
    if (fs.existsSync(documentsIni)) return documentsIni;
    return rootIni;
  }

  private getXboxInstallDir(): string {
    return path.join(this.runtimesDir, 'xemu');
  }

  private getXboxBiosDir(): string {
    return path.join(this.getXboxInstallDir(), XBOX_BIOS_SUBDIR);
  }

  getXboxConfigPath(): string {
    return path.join(this.getXboxInstallDir(), 'xemu.toml');
  }

  /**
   * Resolves the three files xemu needs. A configured path wins when it still
   * exists; otherwise the portable copy in runtimes/xemu/bios is used.
   */
  getXboxSystemFilePaths(): Record<XboxSystemFileKind, string | null> {
    const settings = this.configStore?.getSettings();
    const configured: Record<XboxSystemFileKind, string> = {
      mcpx: settings?.xboxMcpxPath ?? '',
      bios: settings?.xboxBiosPath ?? '',
      hdd: settings?.xboxHddPath ?? '',
    };

    const resolve = (kind: XboxSystemFileKind): string | null => {
      const custom = configured[kind];
      if (custom && fs.existsSync(custom)) return custom;

      const biosDir = this.getXboxBiosDir();
      const portable = path.join(biosDir, XBOX_FILE_NAMES[kind]);
      if (fs.existsSync(portable)) return portable;

      // Flash BIOS files come in several 1.0 names (Complex_4627.bin,
      // Complex_4627v1.03.bin, ...). Accept any of them as the portable copy.
      if (kind === 'bios') {
        try {
          const match = fs
            .readdirSync(biosDir)
            .find((name) => /^complex_4627.*\.bin$/i.test(name));
          if (match) return path.join(biosDir, match);
        } catch {
          // bios folder may not exist yet
        }
      }

      return custom || null;
    };

    return { mcpx: resolve('mcpx'), bios: resolve('bios'), hdd: resolve('hdd') };
  }

  private isReadyFile(filePath: string | null): boolean {
    if (!filePath) return false;
    try {
      return fs.statSync(filePath).size > 0;
    } catch {
      return false;
    }
  }

  getXboxSystemStatus(): XboxSystemStatus {
    const emulator = this.getEmulatorStatus('xbox');
    const files = this.getXboxSystemFilePaths();
    const toState = (filePath: string | null): XboxSystemFileState => ({
      path: filePath,
      ready: this.isReadyFile(filePath),
    });
    const mcpx = toState(files.mcpx);
    const bios = toState(files.bios);
    const hdd = toState(files.hdd);

    return {
      executableReady: emulator.installed,
      configPath: this.getXboxConfigPath(),
      mcpx,
      bios,
      hdd,
      ready: emulator.installed && mcpx.ready && bios.ready && hdd.ready,
    };
  }

  /**
   * Writes runtimes/xemu/xemu.toml so portable mode always points at the
   * configured boot ROM, flash BIOS and HDD image. xemu reads this file when it
   * is passed with -config_path.
   */
  writeXemuConfig(connectedIds?: string[]): string {
    const installDir = this.getXboxInstallDir();
    const biosDir = this.getXboxBiosDir();
    fs.mkdirSync(biosDir, { recursive: true });

    if (!fs.existsSync(this.controllerDbPath)) {
      fs.writeFileSync(this.controllerDbPath, FALLBACK_CONTROLLER_DB, 'utf-8');
    }
    try {
      fs.copyFileSync(this.controllerDbPath, path.join(installDir, 'gamecontrollerdb.txt'));
    } catch {
      // non-fatal
    }

    const files = this.getXboxSystemFilePaths();
    const eepromPath = path.join(biosDir, 'eeprom.bin');
    // xemu's port1 value must be an SDL GUID. When the browser only gives us a
    // device name, leave port1 out and let xemu auto-bind the first controller.
    const sdlGuid = deriveSdlGuid(connectedIds);
    const tierId = this.configStore?.getEffectiveHardwareTier() ?? DEFAULT_HARDWARE_TIER;
    const profile = HARDWARE_PROFILES[tierId] ?? HARDWARE_PROFILES[DEFAULT_HARDWARE_TIER];

    const lines = [
      '# Managed by Reece\'s Player. Edits are safe: the file is rewritten on launch.',
      '[general]',
      'show_welcome = false',
      'skip_boot_anim = true',
      '',
      '[general.updates]',
      'check = false',
      '',
      '[display]',
      "renderer = 'OPENGL'",
      '',
      '[display.quality]',
      `surface_scale = ${profile.xemuSurfaceScale}`,
      '',
      '[display.window]',
      'fullscreen_on_startup = true',
      `vsync = ${profile.xemuVsync ? 'true' : 'false'}`,
      '',
      '[display.ui]',
      'show_menubar = false',
      "fit = 'stretch'",
      "aspect_ratio = '16x9'",
      '',
      '[sys]',
      "mem_limit = '128'",
      '',
      '[sys.files]',
      `bootrom_path = ${toTomlString(files.mcpx ?? path.join(biosDir, XBOX_FILE_NAMES.mcpx))}`,
      `flashrom_path = ${toTomlString(files.bios ?? path.join(biosDir, XBOX_FILE_NAMES.bios))}`,
      `eeprom_path = ${toTomlString(eepromPath)}`,
      `hdd_path = ${toTomlString(files.hdd ?? path.join(biosDir, XBOX_FILE_NAMES.hdd))}`,
      '',
      '[input]',
      `gamecontrollerdb_path = ${toTomlString(path.join(installDir, 'gamecontrollerdb.txt'))}`,
      'auto_bind = true',
      'background_input_capture = true',
      '',
      '[input.bindings]',
      ...(sdlGuid
        ? [`port1 = ${toTomlString(sdlGuid)}`]
        : [
            '# xemu auto-binds the first SDL controller from gamecontrollerdb.txt.',
            "# Set port1 to a controller GUID here to lock the player 1 pad.",
          ]),
      '',
    ];

    const configPath = this.getXboxConfigPath();
    fs.writeFileSync(configPath, lines.join('\n'), 'utf-8');
    return configPath;
  }

  /**
   * Copies a user-selected MCPX / flash BIOS / HDD image into
   * runtimes/xemu/bios and returns the portable path. The caller saves that
   * path into AppSettings.
   */
  installXboxSystemFile(
    kind: XboxSystemFileKind,
    sourcePath: string
  ): { success: boolean; message: string; path?: string } {
    try {
      if (!fs.existsSync(sourcePath)) {
        return { success: false, message: `Selected file does not exist: ${sourcePath}` };
      }
      const stat = fs.statSync(sourcePath);
      if (!stat.isFile() || stat.size === 0) {
        return { success: false, message: 'Selected file is empty or not a file.' };
      }

      const biosDir = this.getXboxBiosDir();
      fs.mkdirSync(biosDir, { recursive: true });
      const ext = path.extname(sourcePath).toLowerCase();
      const targetName =
        kind === 'bios' && ext === '.bin'
          ? path.basename(sourcePath)
          : XBOX_FILE_NAMES[kind];
      const targetPath = path.join(biosDir, targetName);

      if (path.resolve(sourcePath) !== path.resolve(targetPath)) {
        fs.copyFileSync(sourcePath, targetPath);
      }

      const labels: Record<XboxSystemFileKind, string> = {
        mcpx: 'MCPX Boot ROM',
        bios: 'Flash BIOS',
        hdd: 'Xbox HDD image',
      };

      return {
        success: true,
        message: `${labels[kind]} copied to ${targetPath}`,
        path: targetPath,
      };
    } catch (err) {
      return {
        success: false,
        message: err instanceof Error ? err.message : String(err),
      };
    }
  }

  async checkVcRedist(forceRefresh = false): Promise<VcRedistStatus> {
    if (
      !forceRefresh &&
      this.cachedVcRedist &&
      Date.now() - this.cachedVcRedist.checkedAt < EmulatorManager.VCREDIST_CACHE_TTL_MS
    ) {
      return this.cachedVcRedist.value;
    }
    if (this.inFlightVcRedist) {
      return this.inFlightVcRedist;
    }

    this.inFlightVcRedist = (async (): Promise<VcRedistStatus> => {
      const downloadUrl = 'https://aka.ms/vs/17/release/vc_redist.x64.exe';
      const sys32 = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32');
      const requiredDlls = ['vcruntime140.dll', 'vcruntime140_1.dll', 'msvcp140.dll'];
      const presentDlls = requiredDlls.filter((dll) => fs.existsSync(path.join(sys32, dll)));

      let regVersion: string | null = null;
      let regInstalled = false;
      const registryKeys = [
        'HKLM\\SOFTWARE\\Microsoft\\VisualStudio\\14.0\\VC\\Runtimes\\x64',
        'HKLM\\SOFTWARE\\WOW6432Node\\Microsoft\\VisualStudio\\14.0\\VC\\Runtimes\\x64',
      ];

      for (const key of registryKeys) {
        try {
          const { stdout } = await execFileAsync('reg', ['query', key]);
          if (/Installed\s+REG_DWORD\s+0x1/i.test(stdout)) {
            regInstalled = true;
          }
          const versionMatch = stdout.match(/Version\s+REG_SZ\s+([^\r\n]+)/i);
          if (!regVersion && versionMatch?.[1]) {
            regVersion = versionMatch[1].trim();
          }
          const buildMatch = stdout.match(/Bld\s+REG_SZ\s+([^\r\n]+)/i);
          if (!regVersion && buildMatch?.[1]) {
            regVersion = `v14.${buildMatch[1].trim()}`;
          }
          if (regInstalled && regVersion) break;
        } catch {
          // The key is absent when the runtime is not installed.
        }
      }

      const installed = regInstalled || presentDlls.length >= 2;
      const version = regVersion || (installed ? '14.x (x64)' : null);

      const status: VcRedistStatus = {
        installed,
        version,
        details: installed
          ? `Already installed${version ? ` (${version})` : ''}. ${presentDlls.length}/${
              requiredDlls.length
            } runtime DLLs present in System32.`
          : 'Missing Visual C++ 2015–2022 x64 runtime libraries required by PCSX2, DuckStation & Dolphin',
        downloadUrl,
      };
      this.cachedVcRedist = { value: status, checkedAt: Date.now() };
      return status;
    })().finally(() => {
      this.inFlightVcRedist = null;
    });

    return this.inFlightVcRedist;
  }

  getControllerDbStatus(): ControllerDbStatus {
    if (!fs.existsSync(this.controllerDbPath)) {
      this.cachedControllerDb = null;
      return {
        installed: false,
        mappingCount: 0,
        path: this.controllerDbPath,
        lastUpdated: null,
      };
    }
    try {
      const stat = fs.statSync(this.controllerDbPath);
      if (
        this.cachedControllerDb &&
        this.cachedControllerDb.mtimeMs === stat.mtimeMs &&
        this.cachedControllerDb.size === stat.size
      ) {
        return this.cachedControllerDb.value;
      }
      const content = fs.readFileSync(this.controllerDbPath, 'utf-8');
      const mappingCount = content
        .split('\n')
        .filter((l) => l.trim() && !l.trim().startsWith('#')).length;
      const status: ControllerDbStatus = {
        installed: true,
        mappingCount,
        path: this.controllerDbPath,
        lastUpdated: stat.mtime.toISOString(),
      };
      this.cachedControllerDb = {
        mtimeMs: stat.mtimeMs,
        size: stat.size,
        value: status,
      };
      return status;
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
        controllerConfigured = fs.existsSync(
          path.join(this.resolvePcsx2DataDir(exeDir), 'inis', 'PCSX2.ini')
        );
      } else if (platform === 'ps1') {
        controllerConfigured = fs.existsSync(this.resolveDuckStationSettingsPath(exeDir));
      } else if (platform === 'gamecube') {
        controllerConfigured = fs.existsSync(path.join(exeDir, 'User', 'Config', 'GCPadNew.ini'));
      } else if (platform === 'xbox') {
        controllerConfigured = fs.existsSync(this.getXboxConfigPath());
      } else if (platform === 'atari') {
        controllerConfigured =
          fs.existsSync(path.join(exeDir, 'gamecontrollerdb.txt')) &&
          fs.existsSync(path.join(exeDir, 'controller-profile.json'));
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
    xbox: XboxSystemStatus;
    bios: ConsoleBiosStatus;
  }> {
    const platforms: ConsolePlatform[] = ['ps2', 'ps1', 'gamecube', 'atari', 'xbox'];
    const emulators = platforms.map((p) => this.getEmulatorStatus(p));
    const mediaRuntimes: MediaRuntimeInfo[] = [
      this.getMediaRuntimeStatus('ffmpeg'),
      this.getMediaRuntimeStatus('mpv'),
    ];
    const vcRedist = await this.checkVcRedist();
    const controllerDb = this.getControllerDbStatus();
    const xbox = this.getXboxSystemStatus();
    const ps1Dir = this.resolveConsoleBiosDir(
      'ps1',
      path.join(this.runtimesDir, 'duckstation'),
      null,
      false
    );
    const ps2Dir = this.resolveConsoleBiosDir(
      'ps2',
      path.join(this.runtimesDir, 'pcsx2'),
      null,
      false
    );
    const bios: ConsoleBiosStatus = {
      ps1Ready: Boolean(ps1Dir && dirHasBiosFiles(ps1Dir)),
      ps2Ready: Boolean(ps2Dir && dirHasBiosFiles(ps2Dir)),
      ps1Dir,
      ps2Dir,
    };
    return { emulators, mediaRuntimes, vcRedist, controllerDb, xbox, bios };
  }

  private fetchText(url: string, redirects = 0): Promise<string> {
    return new Promise((resolve, reject) => {
      if (redirects > 5) return reject(new Error('Too many redirects'));
      const lib = url.startsWith('https') ? https : http;
      const req = lib.get(
        url,
        {
          headers: {
            'User-Agent': 'ReecesPlayer-Hub/0.1.2',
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
        { headers: { 'User-Agent': 'ReecesPlayer-Hub/0.1.2' } },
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

  private sortDolphinReleaseTags(tags: string[]): string[] {
    const seen = new Set<string>();
    return tags
      .map((tag) => {
        const cleaned = tag.trim();
        const match = /^(\d{4})([a-z]?)$/i.exec(cleaned);
        if (!match) return null;
        const key = cleaned.toLowerCase();
        if (seen.has(key)) return null;
        seen.add(key);
        return {
          tag: cleaned,
          release: Number(match[1]),
          hotfix: match[2] ? match[2].toLowerCase().charCodeAt(0) : 0,
        };
      })
      .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry))
      .sort((a, b) => b.release - a.release || b.hotfix - a.hotfix)
      .map((entry) => entry.tag);
  }

  private probeUrlExists(url: string, redirects = 0): Promise<boolean> {
    return new Promise((resolve) => {
      if (redirects > 5) return resolve(false);
      const lib = url.startsWith('https') ? https : http;
      const req = lib.request(
        url,
        {
          method: 'HEAD',
          headers: { 'User-Agent': 'ReecesPlayer-Hub/0.1.2' },
        },
        (res) => {
          res.resume();
          const status = res.statusCode ?? 0;
          if (status >= 300 && status < 400 && res.headers.location) {
            const nextUrl = new URL(res.headers.location, url).toString();
            return resolve(this.probeUrlExists(nextUrl, redirects + 1));
          }
          resolve(status >= 200 && status < 300);
        }
      );
      req.on('error', () => resolve(false));
      req.setTimeout(8000, () => {
        req.destroy();
        resolve(false);
      });
      req.end();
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
      // dolphin-emu.org/download sits behind an anti-bot challenge, so resolve official
      // YYMM[a-z] release tags via GitHub API and verify the direct dl.dolphin-emu.org archive.
      // Documented emergency fallback tags are only tried if GitHub API lookup fails.
      const fallbackTags = ['2509', '2506a', '2506', '2503a', '2503', '2412', '2409'];
      const liveTags: string[] = [];

      try {
        const relJson = await this.fetchText(
          'https://api.github.com/repos/dolphin-emu/dolphin/releases?per_page=10'
        );
        const releases = JSON.parse(relJson) as Array<{ tag_name?: string }>;
        for (const rel of releases) {
          if (rel.tag_name) liveTags.push(rel.tag_name);
        }
      } catch {
        // Fall through to tags endpoint
      }

      if (liveTags.length === 0) {
        try {
          const tagJson = await this.fetchText(
            'https://api.github.com/repos/dolphin-emu/dolphin/tags?per_page=50'
          );
          const tags = JSON.parse(tagJson) as Array<{ name?: string }>;
          for (const t of tags) {
            if (t.name) liveTags.push(t.name);
          }
        } catch {
          // GitHub API unavailable; fall through to documented fallback list
        }
      }

      const sortedLive = this.sortDolphinReleaseTags(liveTags);
      const candidates =
        sortedLive.length > 0
          ? [...sortedLive.slice(0, 4), ...fallbackTags.filter((t) => !sortedLive.includes(t))]
          : fallbackTags;

      for (const version of candidates) {
        const fileName = `dolphin-${version}-x64.7z`;
        const url = `https://dl.dolphin-emu.org/releases/${version}/${fileName}`;
        if (await this.probeUrlExists(url)) {
          return { url, fileName, version };
        }
      }

      // If HEAD probes were blocked by a proxy/CDN, return the newest live or fallback candidate.
      const version = candidates[0] ?? '2509';
      const fileName = `dolphin-${version}-x64.7z`;
      return {
        url: `https://dl.dolphin-emu.org/releases/${version}/${fileName}`,
        fileName,
        version,
      };
    }

    if (platform === 'xbox') {
      const json = await this.fetchText(
        'https://api.github.com/repos/xemu-project/xemu/releases/latest'
      );
      const release = JSON.parse(json) as {
        tag_name: string;
        assets: Array<{ name: string; browser_download_url: string }>;
      };
      const asset = (release.assets ?? []).find(
        (a) => /windows-x86_64\.zip$/i.test(a.name) && !/dbg|pdb|arm64/i.test(a.name)
      );
      if (asset) {
        return {
          url: asset.browser_download_url,
          fileName: asset.name,
          version: release.tag_name,
        };
      }
      throw new Error('Could not locate the xemu Windows x86_64 release zip');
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
        message: 'Patching PCSX2, DuckStation, Dolphin, Stella, and xemu controller configs...',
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
  configureEmulatorControllers(platform: ConsolePlatform, connectedIds?: string[]): void {
    if (!fs.existsSync(this.controllerDbPath)) {
      fs.writeFileSync(this.controllerDbPath, FALLBACK_CONTROLLER_DB, 'utf-8');
    }

    // xemu reads TOML, not INI, and rewrites the config even before install.
    if (platform === 'xbox') {
      this.writeXemuConfig(connectedIds);
      return;
    }

    const status = this.getEmulatorStatus(platform);
    if (!status.installed || !status.executablePath) return;
    const exeDir = path.dirname(status.executablePath);
    const sdlDeviceName = deriveSdlDeviceName(connectedIds);

    if (platform === 'ps2') {
      const dataDir = this.resolvePcsx2DataDir(exeDir);
      const inisDir = path.join(dataDir, 'inis');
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
        SDLPS5PlayerLED: 'true',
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

      const iniPath = this.resolveDuckStationSettingsPath(exeDir);
      if (
        iniPath === path.join(exeDir, 'settings.ini') &&
        !fs.existsSync(path.join(exeDir, 'portable.txt'))
      ) {
        fs.writeFileSync(path.join(exeDir, 'portable.txt'), '', 'utf-8');
      }
      fs.mkdirSync(path.dirname(iniPath), { recursive: true });
      let content = fs.existsSync(iniPath) ? fs.readFileSync(iniPath, 'utf-8') : '';

      content = upsertIniSection(content, 'InputSources', {
        SDL: 'true',
        XInput: 'false',
        DInput: 'false',
        SDLControllerEnhancedMode: 'false',
      });

      // Current DuckStation reads bindings from [Pad1]. Keep [Controller1]
      // bindings too so older builds and the requested [Controller1] format work.
      content = upsertIniSection(content, 'Controller1', {
        Type: 'AnalogController',
        AnalogDeadzone: '0.15',
        AnalogSensitivity: '1',
        ForceAnalogOnReset: 'true',
        ButtonUp: 'Controller0/Button11',
        ButtonDown: 'Controller0/Button12',
        ButtonLeft: 'Controller0/Button13',
        ButtonRight: 'Controller0/Button14',
        ButtonSelect: 'Controller0/Button4',
        ButtonStart: 'Controller0/Button6',
        ButtonTriangle: 'Controller0/Button3',
        ButtonCross: 'Controller0/Button0',
        ButtonCircle: 'Controller0/Button1',
        ButtonSquare: 'Controller0/Button2',
        ButtonL1: 'Controller0/Button9',
        ButtonL2: 'Controller0/+Axis4',
        ButtonR1: 'Controller0/Button10',
        ButtonR2: 'Controller0/+Axis5',
        ButtonL3: 'Controller0/Button7',
        ButtonR3: 'Controller0/Button8',
        AxisLeftX: 'Controller0/Axis0',
        AxisLeftY: 'Controller0/Axis1',
        AxisRightX: 'Controller0/Axis2',
        AxisRightY: 'Controller0/Axis3',
      });

      content = upsertIniSection(content, 'Pad1', {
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
      const profilesDir = path.join(cfgDir, 'Profiles', 'GCPad');
      if (!fs.existsSync(path.join(exeDir, 'portable.txt'))) {
        fs.writeFileSync(path.join(exeDir, 'portable.txt'), '', 'utf-8');
      }
      fs.mkdirSync(profilesDir, { recursive: true });

      try {
        fs.copyFileSync(this.controllerDbPath, path.join(exeDir, 'gamecontrollerdb.txt'));
        fs.copyFileSync(this.controllerDbPath, path.join(cfgDir, 'gamecontrollerdb.txt'));
      } catch {
        // ignore
      }

      const gcBindings: Record<string, string> = {
        'Buttons/A': '`Button A`',
        'Buttons/B': '`Button B`',
        'Buttons/X': '`Button X`',
        'Buttons/Y': '`Button Y`',
        'Buttons/Z': '`Shoulder R`',
        'Buttons/Start': '`Start`',
        'Main Stick/Up': '`Left Y+`',
        'Main Stick/Down': '`Left Y-`',
        'Main Stick/Left': '`Left X-`',
        'Main Stick/Right': '`Left X+`',
        'Main Stick/Modifier': '`Thumb L`',
        'Main Stick/Modifier/Range': '50.0',
        'C-Stick/Up': '`Right Y+`',
        'C-Stick/Down': '`Right Y-`',
        'C-Stick/Left': '`Right X-`',
        'C-Stick/Right': '`Right X+`',
        'C-Stick/Modifier': '`Thumb R`',
        'C-Stick/Modifier/Range': '50.0',
        'Triggers/L': '`Trigger L`',
        'Triggers/R': '`Trigger R`',
        'Triggers/L-Analog': '`Trigger L`',
        'Triggers/R-Analog': '`Trigger R`',
        'D-Pad/Up': '`Pad N`',
        'D-Pad/Down': '`Pad S`',
        'D-Pad/Left': '`Pad W`',
        'D-Pad/Right': '`Pad E`',
        'Rumble/Motor': '`Motor L` | `Motor R`',
        'Options/Always Connected': 'True',
      };

      // Prefer the connected controller's SDL name. Fall back to XInput, which
      // works for standard Xbox pads and most third-party pads in XInput mode.
      const device = sdlDeviceName ? `SDL/0/${sdlDeviceName}` : 'XInput/0/Gamepad';
      const gcPadPath = path.join(cfgDir, 'GCPadNew.ini');
      let gcContent = fs.existsSync(gcPadPath) ? fs.readFileSync(gcPadPath, 'utf-8') : '';
      gcContent = upsertIniSection(gcContent, 'GCPad1', {
        Device: device,
        ...gcBindings,
      });
      fs.writeFileSync(gcPadPath, gcContent, 'utf-8');

      const profilePath = path.join(profilesDir, 'XboxPad.ini');
      fs.writeFileSync(profilePath, upsertIniSection('', 'Profile', gcBindings), 'utf-8');

      const dolphinIni = path.join(cfgDir, 'Dolphin.ini');
      let dolphinContent = fs.existsSync(dolphinIni)
        ? fs.readFileSync(dolphinIni, 'utf-8')
        : '';
      dolphinContent = upsertIniSection(dolphinContent, 'Core', { SIDevice0: '6' });
      fs.writeFileSync(dolphinIni, dolphinContent, 'utf-8');
    } else if (platform === 'atari') {
      // Stella 7.x uses SDL2 (gamecontrollerdb.txt) plus CLI joystick deadzone flags
      // and stores portable user data in the executable dir via -baseinappdir.
      const stellaControllerDb = path.join(exeDir, 'gamecontrollerdb.txt');
      try {
        fs.copyFileSync(this.controllerDbPath, stellaControllerDb);
      } catch {
        // non-fatal
      }

      const deadzone = this.configStore?.getSettings().controllerMapping.deadzone ?? 0.25;
      const clampedDeadzone = Math.max(0.1, Math.min(0.5, deadzone));
      // Stella -joydeadzone: 3200 + value * 1000 (range 0..29); -adeadzone: value * 565 (range 0..29)
      const joyDeadzone = Math.max(0, Math.min(29, Math.round((clampedDeadzone * 32767 - 3200) / 1000)));
      const analogDeadzone = Math.max(0, Math.min(29, Math.round((clampedDeadzone * 32767) / 565)));

      const profilePath = path.join(exeDir, 'controller-profile.json');
      const profile = {
        emulator: 'stella',
        joyDeadzone,
        analogDeadzone,
        joyAllow4: 0,
        gameControllerDbPath: stellaControllerDb,
        detectedDevice: sdlDeviceName,
        updatedAt: new Date().toISOString(),
      };
      fs.writeFileSync(profilePath, JSON.stringify(profile, null, 2), 'utf-8');
    }
  }

  private resolveConsoleBiosDir(
    platform: 'ps1' | 'ps2',
    dataDir: string,
    existingIniValue: string | null,
    forceConfigured: boolean
  ): string | null {
    const settings = this.configStore?.getSettings();
    const configured = (platform === 'ps1' ? settings?.ps1BiosDir : settings?.ps2BiosDir)?.trim() || '';

    if (forceConfigured && configured && fs.existsSync(configured)) {
      return configured;
    }

    if (configured && dirHasBiosFiles(configured)) {
      return configured;
    }

    const biosRoot = getBiosRootDir();
    const projectCandidates =
      platform === 'ps2'
        ? [path.join(biosRoot, 'ps2_bios'), path.join(biosRoot, 'ps2')]
        : [path.join(biosRoot, 'ps1'), path.join(biosRoot, 'ps1_bios')];

    for (const candidate of projectCandidates) {
      if (dirHasBiosFiles(candidate)) {
        return candidate;
      }
    }

    if (dirHasBiosFiles(biosRoot, platform)) {
      return biosRoot;
    }

    // Preserve an existing working portable or custom BIOS path if it already has BIOS files.
    if (existingIniValue) {
      const resolvedExisting = path.isAbsolute(existingIniValue)
        ? existingIniValue
        : path.resolve(dataDir, existingIniValue);
      if (dirHasBiosFiles(resolvedExisting)) {
        return null;
      }
    }

    const portableBiosDir = path.join(dataDir, 'bios');
    if (dirHasBiosFiles(portableBiosDir)) {
      return null;
    }

    if (configured && fs.existsSync(configured)) {
      return configured;
    }

    return null;
  }

  /**
   * Wires PS1 (DuckStation) or PS2 (PCSX2) to the project's bios/ folder without
   * clobbering an existing portable setup that already contains BIOS files.
   */
  configureEmulatorBios(platform: 'ps1' | 'ps2', forceConfigured = false): void {
    const status = this.getEmulatorStatus(platform);
    if (!status.installed || !status.executablePath) return;
    const exeDir = path.dirname(status.executablePath);

    if (platform === 'ps2') {
      const dataDir = this.resolvePcsx2DataDir(exeDir);
      const inisDir = path.join(dataDir, 'inis');
      fs.mkdirSync(inisDir, { recursive: true });
      const iniPath = path.join(inisDir, 'PCSX2.ini');
      const existingContent = fs.existsSync(iniPath) ? fs.readFileSync(iniPath, 'utf-8') : '';
      const existingBios = readIniValue(existingContent, 'Folders', 'Bios');

      const targetDir = this.resolveConsoleBiosDir('ps2', dataDir, existingBios, forceConfigured);
      if (!targetDir) return;

      const biosIniValue = toPortableIniPath(dataDir, targetDir);
      if (existingBios && existingBios.toLowerCase() === biosIniValue.toLowerCase()) return;

      const updated = upsertIniSection(existingContent, 'Folders', { Bios: biosIniValue });
      fs.writeFileSync(iniPath, updated, 'utf-8');
      return;
    }

    const iniPath = this.resolveDuckStationSettingsPath(exeDir);
    const dataDir = path.dirname(iniPath);
    if (
      iniPath === path.join(exeDir, 'settings.ini') &&
      !fs.existsSync(path.join(exeDir, 'portable.txt'))
    ) {
      fs.writeFileSync(path.join(exeDir, 'portable.txt'), '', 'utf-8');
    }
    fs.mkdirSync(dataDir, { recursive: true });
    const existingContent = fs.existsSync(iniPath) ? fs.readFileSync(iniPath, 'utf-8') : '';
    const existingSearchDir = readIniValue(existingContent, 'BIOS', 'SearchDirectory');

    const targetDir = this.resolveConsoleBiosDir('ps1', dataDir, existingSearchDir, forceConfigured);
    if (!targetDir) return;

    const biosIniValue = toPortableIniPath(dataDir, targetDir);
    if (existingSearchDir && existingSearchDir.toLowerCase() === biosIniValue.toLowerCase()) return;

    const updated = upsertIniSection(existingContent, 'BIOS', { SearchDirectory: biosIniValue });
    fs.writeFileSync(iniPath, updated, 'utf-8');
  }

  configureAllInstalledEmulators(connectedIds?: string[]): void {
    (['ps2', 'ps1', 'gamecube', 'atari', 'xbox'] as ConsolePlatform[]).forEach((p) => {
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
        let existingPortable = '';
        if (fs.existsSync(portablePath)) {
          try {
            existingPortable = fs.readFileSync(portablePath, 'utf-8').trim();
          } catch {
            existingPortable = '';
          }
        }

        const isLegacyMarker = existingPortable.startsWith(LEGACY_PORTABLE_MARKER);
        if (!fs.existsSync(portablePath) || isLegacyMarker) {
          // Keep portable.txt empty (PCSX2 interprets non-empty text as a custom folder name).
          fs.writeFileSync(portablePath, '', 'utf-8');
        }
      }

      this.writeManifest(installDir, {
        version: release.version,
        installedAt: new Date().toISOString(),
        executableRelPath: path.relative(installDir, executablePath),
      });

      this.configureEmulatorControllers(platform);
      if (platform === 'ps1' || platform === 'ps2') {
        this.configureEmulatorBios(platform);
      }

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
    const platforms: ConsolePlatform[] = ['ps2', 'ps1', 'gamecube', 'atari', 'xbox'];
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

  private async downloadVcRedistInstaller(
    dest: string,
    emit: (progress: EmulatorInstallProgress) => void
  ): Promise<void> {
    const url = 'https://aka.ms/vs/17/release/vc_redist.x64.exe';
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
  }

  private async runVcRedistInstaller(
    installerPath: string
  ): Promise<{ code: number; output: string }> {
    const scriptPath = path.join(this.downloadsDir, `install-vc-redist-${Date.now()}.ps1`);
    const script = [
      '$ErrorActionPreference = "Stop"',
      'try {',
      `  $process = Start-Process -FilePath ${quotePowerShellLiteral(
        installerPath
      )} -ArgumentList @("/install", "/passive", "/norestart") -Verb RunAs -Wait -PassThru`,
      '  exit $process.ExitCode',
      '} catch {',
      '  Write-Output $_.Exception.Message',
      '  exit 1',
      '}',
    ].join('\r\n');

    fs.writeFileSync(scriptPath, script, 'utf-8');
    try {
      const { stdout } = await execFileAsync(
        'powershell.exe',
        ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', scriptPath],
        { windowsHide: true, timeout: 10 * 60 * 1000 }
      );
      return { code: 0, output: stdout.trim() };
    } catch (err) {
      const execError = err as {
        code?: unknown;
        stdout?: string;
        stderr?: string;
        message?: string;
      };
      const numericCode = typeof execError.code === 'number' ? execError.code : 1;
      return {
        code: numericCode,
        output: (execError.stderr || execError.stdout || execError.message || '').trim(),
      };
    } finally {
      try {
        fs.unlinkSync(scriptPath);
      } catch {
        // ignore
      }
    }
  }

  async installVcRedist(
    emit: (progress: EmulatorInstallProgress) => void
  ): Promise<{ success: boolean; message: string }> {
    const dest = path.join(this.downloadsDir, 'vc_redist.x64.exe');

    try {
      emit({
        target: 'vcredist',
        stage: 'checking',
        percent: 5,
        message: 'Checking installed Visual C++ runtime…',
      });

      const before = await this.checkVcRedist();
      if (before.installed) {
        emit({
          target: 'vcredist',
          stage: 'complete',
          percent: 100,
          message: `Visual C++ 2015–2022 (x64) already installed${
            before.version ? ` (${before.version})` : ''
          }.`,
        });
        return {
          success: true,
          message: `Already installed${
            before.version ? ` (${before.version})` : ''
          }. No download was needed.`,
        };
      }

      let validInstaller = false;
      for (let attempt = 1; attempt <= 2; attempt++) {
        await this.downloadVcRedistInstaller(dest, emit);
        if (isValidWindowsExecutable(dest, 512 * 1024)) {
          validInstaller = true;
          break;
        }

        try {
          fs.unlinkSync(dest);
        } catch {
          // ignore
        }
        emit({
          target: 'vcredist',
          stage: 'downloading',
          percent: 12,
          message:
            attempt === 1
              ? 'Downloaded file was invalid. Re-downloading…'
              : 'Download failed validation.',
        });
      }

      if (!validInstaller) {
        throw new Error('vc_redist.x64.exe failed size/PE-header validation after two downloads.');
      }

      emit({
        target: 'vcredist',
        stage: 'configuring',
        percent: 88,
        message: 'Running Visual C++ x64 installer (approve the UAC prompt if shown)…',
      });

      const result = await this.runVcRedistInstaller(dest);
      const successCodes = new Set([0, 1638, 3010]);

      if (!successCodes.has(result.code)) {
        const cancelled = /cancel|denied|elevation/i.test(result.output);
        throw new Error(
          cancelled
            ? 'Windows UAC was cancelled. Approve the prompt to install Visual C++.'
            : `VC++ installer exited with code ${result.code}${
                result.output ? `: ${result.output}` : ''
              }`
        );
      }

      const rebootRequired = result.code === 3010;
      const alreadyNewer = result.code === 1638;
      this.cachedVcRedist = null;
      const status = await this.checkVcRedist(true);

      emit({
        target: 'vcredist',
        stage: 'complete',
        percent: 100,
        message: rebootRequired
          ? 'Visual C++ installed. Restart Windows to finish the update.'
          : alreadyNewer
          ? 'A newer or same Visual C++ version is already installed.'
          : `Visual C++ 2015–2022 (x64) installed${
              status.version ? ` (${status.version})` : ''
            }.`,
      });

      try {
        fs.unlinkSync(dest);
      } catch {
        // ignore
      }

      return {
        success: true,
        message: rebootRequired
          ? 'Visual C++ Redistributable installed. Restart Windows to finish.'
          : alreadyNewer
          ? 'A newer or same Visual C++ Redistributable was already installed.'
          : 'Visual C++ Redistributable installed.',
      };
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
    fullscreen: boolean,
    connectedIds?: string[]
  ): { executable: string; args: string[]; env?: Record<string, string> } | null {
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
      case 'atari': {
        const exeDir = path.dirname(status.executablePath);
        const stellaDb = path.join(exeDir, 'gamecontrollerdb.txt');
        const profilePath = path.join(exeDir, 'controller-profile.json');
        let joyDeadzone = 5;
        let analogDeadzone = 14;
        try {
          if (fs.existsSync(profilePath)) {
            const parsed = JSON.parse(fs.readFileSync(profilePath, 'utf-8')) as {
              joyDeadzone?: number;
              analogDeadzone?: number;
            };
            if (typeof parsed.joyDeadzone === 'number') joyDeadzone = parsed.joyDeadzone;
            if (typeof parsed.analogDeadzone === 'number') analogDeadzone = parsed.analogDeadzone;
          }
        } catch {
          // use defaults
        }

        return {
          executable: status.executablePath,
          args: [
            '-baseinappdir',
            ...(fullscreen ? ['-fullscreen', '1'] : []),
            '-joydeadzone',
            String(joyDeadzone),
            '-adeadzone',
            String(analogDeadzone),
            '-joyallow4',
            '0',
            romPath,
          ],
          env: fs.existsSync(stellaDb) ? { SDL_GAMECONTROLLERCONFIG_FILE: stellaDb } : undefined,
        };
      }
      case 'xbox': {
        const files = this.getXboxSystemFilePaths();
        if (
          !this.isReadyFile(files.mcpx) ||
          !this.isReadyFile(files.bios) ||
          !this.isReadyFile(files.hdd)
        ) {
          return null;
        }
        // Always refresh xemu.toml so paths and bindings are current.
        const configPath = this.writeXemuConfig(connectedIds);
        return {
          executable: status.executablePath,
          args: [
            '-config_path',
            configPath,
            ...(fullscreen ? ['-full-screen'] : []),
            '-dvd_path',
            romPath,
          ],
        };
      }
    }
  }
}
