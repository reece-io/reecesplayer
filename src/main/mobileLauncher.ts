import fs from 'fs';
import path from 'path';
import { execFile, spawn } from 'child_process';
import { BrowserWindow, shell } from 'electron';
import {
  DetectedMobileLauncher,
  MobileGameEntry,
  MobileGamesSettings,
  MobileLauncherId,
} from '../shared/types';

function firstExistingPath(candidates: Array<string | null | undefined>): string | null {
  for (const raw of candidates) {
    if (!raw || typeof raw !== 'string') continue;
    const trimmed = raw.trim();
    if (!trimmed) continue;
    try {
      if (fs.existsSync(trimmed)) {
        return trimmed;
      }
    } catch {
      // Ignore permission errors on restricted dirs
    }
  }
  return null;
}

function getCandidatePaths(
  id: MobileLauncherId,
  customPath?: string | null
): string[] {
  const pf = process.env.ProgramFiles || 'C:\\Program Files';
  const pfx86 = process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';
  const localApp = process.env.LOCALAPPDATA || '';
  const programData = process.env.ProgramData || 'C:\\ProgramData';
  const userProfile = process.env.USERPROFILE || '';

  const list: string[] = [];
  if (customPath && customPath.trim()) {
    list.push(customPath.trim());
  }

  switch (id) {
    case 'google-play-games':
      list.push(
        path.join(pf, 'Google', 'Play Games', 'Bootstrapper.exe'),
        path.join(pf, 'Google', 'Play Games', 'current', 'client', 'GooglePlayGames.exe'),
        path.join(localApp, 'Google', 'Play Games', 'Bootstrapper.exe'),
        path.join(programData, 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Google Play Games.lnk')
      );
      break;
    case 'bluestacks':
      list.push(
        path.join(pf, 'BlueStacks_nxt', 'HD-Player.exe'),
        path.join(pf, 'BlueStacks_nxt', 'BlueStacksX.exe'),
        path.join(pf, 'BlueStacks', 'Bluestacks.exe'),
        path.join(pfx86, 'BlueStacks_nxt', 'HD-Player.exe'),
        path.join(programData, 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'BlueStacks X.lnk')
      );
      break;
    case 'ldplayer':
      list.push(
        'C:\\LDPlayer\\LDPlayer9\\dnplayer.exe',
        'C:\\LDPlayer\\LDPlayer4.0\\dnplayer.exe',
        path.join(pf, 'LDPlayer', 'LDPlayer9', 'dnplayer.exe'),
        path.join(pfx86, 'LDPlayer', 'LDPlayer9', 'dnplayer.exe')
      );
      break;
    case 'adb':
      list.push(
        path.join(localApp, 'Android', 'Sdk', 'platform-tools', 'adb.exe'),
        'C:\\platform-tools\\adb.exe',
        path.join(userProfile, 'scoop', 'apps', 'adb', 'current', 'platform-tools', 'adb.exe')
      );
      break;
  }
  return list;
}

export function detectMobileLaunchers(settings?: MobileGamesSettings): DetectedMobileLauncher[] {
  const custom = settings?.customLauncherPaths ?? {};
  const specs: Array<{ id: MobileLauncherId; name: string }> = [
    { id: 'google-play-games', name: 'Google Play Games on PC' },
    { id: 'bluestacks', name: 'BlueStacks PC' },
    { id: 'ldplayer', name: 'LDPlayer Android' },
    { id: 'adb', name: 'Android Debug Bridge (ADB)' },
  ];

  return specs.map((spec) => {
    const exePath = firstExistingPath(getCandidatePaths(spec.id, custom[spec.id]));
    return {
      id: spec.id,
      name: spec.name,
      installed: Boolean(exePath),
      executablePath: exePath,
    };
  });
}

function restoreMainWindowFocus(getMainWindow: () => BrowserWindow | null): void {
  const win = getMainWindow();
  if (!win || win.isDestroyed()) return;
  try {
    if (win.isMinimized()) win.restore();
    win.show();
    win.focus();
  } catch {
    // Ignore transient focus race
  }
}

export async function launchMobileLauncherById(
  launcherId: MobileLauncherId,
  settings: MobileGamesSettings,
  getMainWindow: () => BrowserWindow | null
): Promise<{ success: boolean; message: string }> {
  const detected = detectMobileLaunchers(settings).find((l) => l.id === launcherId);
  const exePath = detected?.executablePath;

  if (!exePath) {
    if (launcherId === 'google-play-games') {
      try {
        await shell.openExternal('googleplaygames://');
        return { success: true, message: 'Opening Google Play Games on PC…' };
      } catch {
        // Fall through to missing error
      }
    }
    return {
      success: false,
      message: `${detected?.name || launcherId} was not found. Configure its .exe path in Settings → Mobile Games.`,
    };
  }

  return spawnMobileTargetPath(
    launcherId,
    detected?.name || launcherId,
    exePath,
    [],
    getMainWindow
  );
}

export async function launchMobileGameEntry(
  entry: MobileGameEntry,
  settings: MobileGamesSettings,
  getMainWindow: () => BrowserWindow | null
): Promise<{ success: boolean; message: string }> {
  const target = entry.target.trim();
  if (!target) {
    return { success: false, message: `No launch target set for "${entry.title}".` };
  }

  if (entry.kind === 'web' || /^https?:\/\//i.test(target)) {
    try {
      const parsed = new URL(target);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        return { success: false, message: 'Only https:// or http:// links are allowed for web games.' };
      }
      await shell.openExternal(parsed.toString());
      return { success: true, message: `Opened ${entry.title}.` };
    } catch {
      return { success: false, message: `Invalid URL for "${entry.title}".` };
    }
  }

  if (/^googleplaygames:\/\//i.test(target)) {
    await shell.openExternal(target);
    return { success: true, message: `Launching ${entry.title} in Google Play Games…` };
  }

  if (entry.kind === 'adb') {
    const adbInfo = detectMobileLaunchers(settings).find((l) => l.id === 'adb');
    const adbExe = adbInfo?.executablePath;
    if (!adbExe) {
      return {
        success: false,
        message: 'ADB (adb.exe) not found. Configure adb.exe in Settings → Mobile Games.',
      };
    }
    const cleanPkg = target.trim();
    if (!/^[a-zA-Z0-9_.]+$/.test(cleanPkg)) {
      return {
        success: false,
        message: 'ADB target must be a valid Android package ID (e.g. com.example.game).',
      };
    }
    return new Promise((resolve) => {
      execFile(
        adbExe,
        ['shell', 'monkey', '-p', cleanPkg, '-c', 'android.intent.category.LAUNCHER', '1'],
        { timeout: 12000, windowsHide: true },
        (err) => {
          if (err) {
            resolve({
              success: false,
              message: `ADB failed to launch ${cleanPkg}. Make sure your Android device or emulator is connected.`,
            });
            return;
          }
          resolve({ success: true, message: `Launched ${entry.title} via ADB.` });
        }
      );
    });
  }

  if (fs.existsSync(target)) {
    return spawnMobileTargetPath(entry.id, entry.title, target, [], getMainWindow);
  }

  if (entry.kind === 'google-play-games' || entry.kind === 'bluestacks' || entry.kind === 'ldplayer') {
    const launcher = detectMobileLaunchers(settings).find((l) => l.id === entry.kind);
    if (launcher?.executablePath) {
      return spawnMobileTargetPath(
        entry.id,
        entry.title,
        launcher.executablePath,
        [],
        getMainWindow
      );
    }
  }

  return {
    success: false,
    message: `Target not found on disk: ${target}`,
  };
}

async function spawnMobileTargetPath(
  entryId: string,
  title: string,
  targetPath: string,
  args: string[],
  getMainWindow: () => BrowserWindow | null
): Promise<{ success: boolean; message: string }> {
  const ext = path.extname(targetPath).toLowerCase();
  if (ext === '.lnk' || ext === '.url') {
    const errText = await shell.openPath(targetPath);
    if (errText) {
      return { success: false, message: `Could not open ${title}: ${errText}` };
    }
    return { success: true, message: `Launched ${title}.` };
  }

  try {
    const child = spawn(targetPath, args, {
      cwd: path.dirname(targetPath),
      detached: true,
      shell: false,
      windowsHide: false,
    });
    child.unref();
    child.once('exit', (code) => {
      restoreMainWindowFocus(getMainWindow);
      const win = getMainWindow();
      if (win && !win.isDestroyed()) {
        win.webContents.send('mobileGames:exited', { entryId, code });
      }
    });
    child.once('error', () => {
      const win = getMainWindow();
      if (win && !win.isDestroyed()) {
        win.webContents.send('mobileGames:exited', { entryId, code: -1 });
      }
    });
    return { success: true, message: `Launching ${title}…` };
  } catch (err) {
    return {
      success: false,
      message: `Failed to launch ${title}: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}
