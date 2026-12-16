import fs from 'fs';
import path from 'path';
import { ConfigStore } from './configStore';

export const ALLOWED_VIDEO_EXTS = new Set([
  '.mp4',
  '.m4v',
  '.webm',
  '.mkv',
  '.avi',
  '.mov',
  '.wmv',
  '.flv',
  '.ts',
  '.m2ts',
  '.m3u8',
]);

export const ALLOWED_IMAGE_EXTS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.svg',
]);

export const ALLOWED_AUDIO_EXTS = new Set([
  '.mp3',
  '.ogg',
  '.wav',
  '.flac',
  '.m4a',
  '.opus',
]);

export const ALLOWED_LOCAL_MEDIA_EXTS = new Set([
  ...ALLOWED_VIDEO_EXTS,
  ...ALLOWED_IMAGE_EXTS,
  ...ALLOWED_AUDIO_EXTS,
]);

export type MediaAccessScope = 'local-media' | 'video';

// Session-scoped allowlist for files explicitly chosen via native OS file dialogs.
const sessionAuthorizedFiles = new Set<string>();

function canonicalizePath(targetPath: string): string {
  const resolved = path.resolve(targetPath);
  try {
    return fs.realpathSync(resolved);
  } catch {
    return resolved;
  }
}

function normalizeKey(targetPath: string): string {
  return canonicalizePath(targetPath).toLowerCase();
}

function isPathInsideDir(candidateRealPath: string, rootDir: string): boolean {
  if (!rootDir) return false;
  const candidate = candidateRealPath.toLowerCase();
  const root = canonicalizePath(rootDir).toLowerCase();
  const normalizedRoot = root.endsWith(path.sep) ? root.slice(0, -1) : root;
  return candidate === normalizedRoot || candidate.startsWith(`${normalizedRoot}${path.sep}`);
}

export function authorizeSessionFile(filePath: string): void {
  if (!filePath || filePath.includes('\0')) return;
  sessionAuthorizedFiles.add(normalizeKey(filePath));
}

/**
 * Validates and resolves a local file path against configured media/ROM directories,
 * indexed library items, custom wallpaper, and session file-dialog picks.
 * Prevents arbitrary filesystem reads or non-media file exfiltration.
 */
export function resolveAuthorizedMediaPath(
  rawPath: string | null | undefined,
  configStore: ConfigStore | undefined,
  scope: MediaAccessScope
): { ok: true; filePath: string; stat: fs.Stats } | { ok: false; status: number; reason: string } {
  if (!rawPath || typeof rawPath !== 'string') {
    return { ok: false, status: 400, reason: 'Missing file path' };
  }

  if (rawPath.includes('\0')) {
    return { ok: false, status: 400, reason: 'Invalid file path' };
  }

  // Block Windows device namespaces (\\.\, \\?\)
  if (/^\\\\[.?]\\/.test(rawPath)) {
    return { ok: false, status: 403, reason: 'Device paths are not permitted' };
  }

  if (!path.isAbsolute(rawPath)) {
    return { ok: false, status: 400, reason: 'Absolute file path required' };
  }

  const normalized = path.normalize(rawPath);
  if (!fs.existsSync(normalized)) {
    return { ok: false, status: 404, reason: 'File not found' };
  }

  let realPath: string;
  let stat: fs.Stats;
  try {
    realPath = canonicalizePath(normalized);
    stat = fs.statSync(realPath);
  } catch {
    return { ok: false, status: 404, reason: 'File not accessible' };
  }

  if (!stat.isFile()) {
    return { ok: false, status: 403, reason: 'Requested path is not a regular file' };
  }

  const ext = path.extname(realPath).toLowerCase();
  const allowedExts = scope === 'video' ? ALLOWED_VIDEO_EXTS : ALLOWED_LOCAL_MEDIA_EXTS;
  if (!allowedExts.has(ext)) {
    return { ok: false, status: 403, reason: `Unsupported file extension: ${ext || '(none)'}` };
  }

  const key = realPath.toLowerCase();
  if (sessionAuthorizedFiles.has(key)) {
    return { ok: true, filePath: realPath, stat };
  }

  if (!configStore) {
    return { ok: false, status: 403, reason: 'Media path authorization store unavailable' };
  }

  const settings = configStore.getSettings();

  // 1. Files inside configured media directories
  if (settings.mediaDirectories.some((dir) => isPathInsideDir(realPath, dir))) {
    return { ok: true, filePath: realPath, stat };
  }

  // 2. Indexed media items (including previously picked files stored in config)
  if (configStore.getMedia().some((m) => normalizeKey(m.filePath) === key)) {
    return { ok: true, filePath: realPath, stat };
  }

  // 3. Local-media scope also permits configured custom wallpaper and game cover images
  if (scope === 'local-media') {
    if (settings.customWallpaperPath && normalizeKey(settings.customWallpaperPath) === key) {
      return { ok: true, filePath: realPath, stat };
    }

    if (ALLOWED_IMAGE_EXTS.has(ext)) {
      const romDirs = Object.values(settings.romDirectories);
      if (romDirs.some((dir) => isPathInsideDir(realPath, dir))) {
        return { ok: true, filePath: realPath, stat };
      }
      if (isPathInsideDir(realPath, configStore.getCoversDir())) {
        return { ok: true, filePath: realPath, stat };
      }
      if (configStore.getGames().some((g) => g.coverPath && normalizeKey(g.coverPath) === key)) {
        return { ok: true, filePath: realPath, stat };
      }
    }

    if (ALLOWED_AUDIO_EXTS.has(ext)) {
      if (
        settings.musicLibrary?.folderPath &&
        isPathInsideDir(realPath, settings.musicLibrary.folderPath)
      ) {
        return { ok: true, filePath: realPath, stat };
      }
      if (
        settings.musicLibrary?.tracks?.some((t) => t.filePath && normalizeKey(t.filePath) === key)
      ) {
        return { ok: true, filePath: realPath, stat };
      }
    }
  }

  return { ok: false, status: 403, reason: 'Path is outside authorized media directories' };
}
