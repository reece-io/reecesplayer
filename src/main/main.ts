import fs from 'fs';
import path from 'path';
import os from 'os';
import {
  app,
  BrowserWindow,
  dialog,
  globalShortcut,
  ipcMain,
  net,
  powerSaveBlocker,
  protocol,
  session,
  shell,
} from 'electron';
import { pathToFileURL } from 'url';
import { ConfigStore, getAppRootDir } from './configStore';
import { ProfileManager } from './profileManager';
import { SystemMonitor } from './systemMonitor';
import { EmulatorManager } from './emulatorManager';
import { LibraryManager } from './libraryManager';
import { MediaEngine } from './mediaEngine';
import { authorizeSessionFile, resolveAuthorizedMediaPath } from './pathSecurity';
import {
  AppSettings,
  ConsolePlatform,
  MediaRuntimeId,
  ProfileAvatarId,
  StreamBookmark,
  XboxSystemFileKind,
} from '../shared/types';

// Enable hardware 4K video decoding & audioTracks API in Chromium
app.commandLine.appendSwitch('enable-experimental-web-platform-features');
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('enable-zero-copy');
app.commandLine.appendSwitch('ignore-gpu-blocklist');

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'local-media',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      stream: true,
      corsEnabled: true,
    },
  },
]);

const AD_BLOCK_PATTERNS = [
  'doubleclick.net',
  'googlesyndication.com',
  'googleadservices.com',
  'adservice.google.',
  'adsafeprotected.com',
  'adnxs.com',
  'advertising.com',
  'outbrain.com',
  'taboola.com',
  'popads.net',
  'popcash.net',
  'propellerads.',
  'exoclick.com',
  'exosrv.com',
  'juicyads.com',
  'trafficjunky.',
  'trafficstars.com',
  'scorecardresearch.com',
  'quantserve.com',
  'criteo.com',
  'rubiconproject.com',
  'pubmatic.com',
  'openx.net',
  'casalemedia.com',
  'amazon-adsystem.com',
  'moatads.com',
  'adsterra.',
  'hilltopads.',
  'clickadu.',
  'adcash.com',
  'revcontent.com',
  'mgid.com',
  'doubleverify.com',
  '/pagead/',
  '/adserver/',
];

const AUTH_HOST_EXACT = new Set([
  'accounts.google.com',
  'accounts.youtube.com',
  'appleid.apple.com',
  'login.microsoftonline.com',
  'login.live.com',
  'id.twitch.tv',
  'passport.twitch.tv',
  'auth.plex.tv',
  'auth.disneyplus.com',
  'auth.max.com',
]);

const AUTH_HOST_PREFIXES = ['auth.', 'login.', 'signin.', 'accounts.', 'sso.', 'oauth.', 'id.'];
const AUTH_PATH_RE = /\/(oauth|oauth2|authorize|signin|sign-in|login|sso|auth|ap\/signin)(\/|$|\?)/i;

function isAdOrTrackerUrl(rawUrl: string): boolean {
  const lowerUrl = rawUrl.toLowerCase();
  return AD_BLOCK_PATTERNS.some((pattern) => lowerUrl.includes(pattern));
}

function isAuthOrSignInUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (AUTH_HOST_EXACT.has(host)) return true;
    if (AUTH_HOST_PREFIXES.some((prefix) => host.startsWith(prefix))) return true;
    if (AUTH_PATH_RE.test(parsed.pathname)) return true;
    return false;
  } catch {
    return false;
  }
}

function getBaseDomain(host: string): string {
  const parts = host.toLowerCase().split('.').filter(Boolean);
  if (parts.length <= 2) return parts.join('.');
  // Handle common 2-part public suffixes (co.uk, com.au, etc.)
  const lastTwo = parts.slice(-2).join('.');
  if (/^(co|com|org|net)\.[a-z]{2}$/.test(lastTwo) && parts.length >= 3) {
    return parts.slice(-3).join('.');
  }
  return lastTwo;
}

function isSameSiteUrl(targetUrl: string, currentUrl: string): boolean {
  try {
    const target = new URL(targetUrl);
    const current = new URL(currentUrl);
    if (target.protocol !== 'http:' && target.protocol !== 'https:') return false;
    return getBaseDomain(target.hostname) === getBaseDomain(current.hostname);
  } catch {
    return false;
  }
}

function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

let mainWindow: BrowserWindow | null = null;
let telemetryTimer: NodeJS.Timeout | null = null;
let displaySleepBlockerId: number | null = null;
let adBlockEnabled = true;
let blockedAdsCount = 0;
const configuredPartitions = new Set<string>();

let gameplayShortcutsRegistered = false;

function bringUpGuideForRunningGame(): void {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (mainWindow.isMinimized()) {
    mainWindow.restore();
  }
  mainWindow.show();
  mainWindow.setAlwaysOnTop(true, 'screen-saver');
  mainWindow.focus();
  mainWindow.webContents.send('game:globalGuideTrigger');
}

function registerGameplayShortcuts(): void {
  if (gameplayShortcutsRegistered) return;
  gameplayShortcutsRegistered = true;
  for (const accel of ['Shift+Tab', 'Alt+Home']) {
    try {
      globalShortcut.register(accel, () => {
        if (libraryManager.getRunningGame()) {
          bringUpGuideForRunningGame();
        }
      });
    } catch {
      // Shortcut may already be bound by another overlay
    }
  }
}

function unregisterGameplayShortcuts(): void {
  if (!gameplayShortcutsRegistered) return;
  gameplayShortcutsRegistered = false;
  for (const accel of ['Shift+Tab', 'Alt+Home']) {
    try {
      globalShortcut.unregister(accel);
    } catch {
      // ignore
    }
  }
}

function releaseDisplaySleepBlocker(): void {
  if (displaySleepBlockerId !== null) {
    try {
      if (powerSaveBlocker.isStarted(displaySleepBlockerId)) {
        powerSaveBlocker.stop(displaySleepBlockerId);
      }
    } catch {
      // Ignore already-stopped blocker
    }
    displaySleepBlockerId = null;
  }
}

function syncFullscreenPowerSave(): void {
  const isFs = Boolean(mainWindow && !mainWindow.isDestroyed() && mainWindow.isFullScreen());
  const keepAwake = configStore.getSettings().fullscreenSettings?.keepScreenAwake !== false;
  if (isFs && keepAwake) {
    if (displaySleepBlockerId === null || !powerSaveBlocker.isStarted(displaySleepBlockerId)) {
      displaySleepBlockerId = powerSaveBlocker.start('prevent-display-sleep');
    }
  } else {
    releaseDisplaySleepBlocker();
  }
}

const profileManager = new ProfileManager();
const configStore = new ConfigStore(
  profileManager.getActiveDataFile(),
  profileManager.getActiveSavesDir()
);
const systemMonitor = new SystemMonitor();
const emulatorManager = new EmulatorManager(configStore);
const mediaEngine = new MediaEngine(emulatorManager, configStore);
const libraryManager = new LibraryManager(configStore, emulatorManager);

function getMimeType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  const map: Record<string, string> = {
    '.mp4': 'video/mp4',
    '.m4v': 'video/mp4',
    '.webm': 'video/webm',
    '.mkv': 'video/x-matroska',
    '.avi': 'video/x-msvideo',
    '.mov': 'video/quicktime',
    '.wmv': 'video/x-ms-wmv',
    '.flv': 'video/x-flv',
    '.ts': 'video/mp2t',
    '.m2ts': 'video/mp2t',
    '.m3u8': 'application/vnd.apple.mpegurl',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml',
    '.mp3': 'audio/mpeg',
    '.ogg': 'audio/ogg',
    '.wav': 'audio/wav',
    '.flac': 'audio/flac',
    '.m4a': 'audio/mp4',
    '.opus': 'audio/opus',
  };
  return map[ext] || 'application/octet-stream';
}

function registerLocalMediaProtocol(): void {
  protocol.handle('local-media', async (request) => {
    try {
      const reqUrl = new URL(request.url);
      const rawPath = reqUrl.searchParams.get('path');
      const auth = resolveAuthorizedMediaPath(rawPath, configStore, 'local-media');
      if (!auth.ok) {
        return new Response(auth.reason, {
          status: auth.status,
          headers: { 'X-Content-Type-Options': 'nosniff' },
        });
      }

      const { filePath, stat } = auth;
      const mimeType = getMimeType(filePath);

      if (mimeType.startsWith('image/')) {
        const imgResp = await net.fetch(pathToFileURL(filePath).toString());
        const headers = new Headers(imgResp.headers);
        headers.set('Content-Type', mimeType);
        headers.set('X-Content-Type-Options', 'nosniff');
        return new Response(imgResp.body, {
          status: imgResp.status,
          headers,
        });
      }

      const fileSize = stat.size;
      const rangeHeader = request.headers.get('range');

      if (rangeHeader) {
        const match = rangeHeader.match(/^bytes=(\d+)-(\d*)$/);
        if (match) {
          const start = parseInt(match[1], 10);
          const requestedEnd = match[2] ? parseInt(match[2], 10) : NaN;
          const end = Number.isFinite(requestedEnd)
            ? Math.min(requestedEnd, fileSize - 1)
            : Math.min(start + 4 * 1024 * 1024 - 1, fileSize - 1);

          if (!Number.isFinite(start) || start < 0 || start >= fileSize || end < start) {
            return new Response(null, {
              status: 416,
              headers: {
                'Content-Range': `bytes */${fileSize}`,
                'X-Content-Type-Options': 'nosniff',
              },
            });
          }

          const chunkSize = end - start + 1;
          const nodeStream = fs.createReadStream(filePath, { start, end });
          const webStream = new ReadableStream({
            start(controller) {
              nodeStream.on('data', (chunk) => controller.enqueue(chunk));
              nodeStream.on('end', () => controller.close());
              nodeStream.on('error', (err) => controller.error(err));
            },
            cancel() {
              nodeStream.destroy();
            },
          });

          return new Response(webStream, {
            status: 206,
            headers: {
              'Content-Range': `bytes ${start}-${end}/${fileSize}`,
              'Accept-Ranges': 'bytes',
              'Content-Length': String(chunkSize),
              'Content-Type': mimeType,
              'X-Content-Type-Options': 'nosniff',
            },
          });
        }
      }

      const nodeStream = fs.createReadStream(filePath);
      const webStream = new ReadableStream({
        start(controller) {
          nodeStream.on('data', (chunk) => controller.enqueue(chunk));
          nodeStream.on('end', () => controller.close());
          nodeStream.on('error', (err) => controller.error(err));
        },
        cancel() {
          nodeStream.destroy();
        },
      });

      return new Response(webStream, {
        status: 200,
        headers: {
          'Accept-Ranges': 'bytes',
          'Content-Length': String(fileSize),
          'Content-Type': mimeType,
          'X-Content-Type-Options': 'nosniff',
        },
      });
    } catch (err) {
      console.error('local-media protocol error:', err);
      return new Response('Internal media read error', { status: 500 });
    }
  });
}

const ALLOWED_WEBVIEW_PERMISSIONS = new Set(['fullscreen', 'pointerLock']);

function setupWebviewPartitionSecurity(partitionName: string): void {
  if (!partitionName || configuredPartitions.has(partitionName)) return;
  configuredPartitions.add(partitionName);

  const partSession = session.fromPartition(partitionName);

  // Deny camera, microphone, geolocation, notifications, MIDI, USB, HID, serial, etc. by default
  partSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    callback(ALLOWED_WEBVIEW_PERMISSIONS.has(permission));
  });
  partSession.setPermissionCheckHandler((_webContents, permission) => {
    return ALLOWED_WEBVIEW_PERMISSIONS.has(permission);
  });

  // Ad & tracker request shield per profile partition
  partSession.webRequest.onBeforeRequest((details, callback) => {
    if (!adBlockEnabled) {
      return callback({ cancel: false });
    }
    if (isAdOrTrackerUrl(details.url)) {
      blockedAdsCount += 1;
      mainWindow?.webContents.send('stream:blockedCount', blockedAdsCount);
      return callback({ cancel: true });
    }
    return callback({ cancel: false });
  });
}

function setupStreamPortalSession(): void {
  // Harden default session permission prompts too
  session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    callback(ALLOWED_WEBVIEW_PERMISSIONS.has(permission));
  });
  session.defaultSession.setPermissionCheckHandler((_webContents, permission) => {
    return ALLOWED_WEBVIEW_PERMISSIONS.has(permission);
  });

  // Configure legacy fallback partition + every registered user profile partition
  setupWebviewPartitionSecurity('persist:streamportal');
  for (const profile of profileManager.getSnapshot().profiles) {
    setupWebviewPartitionSecurity(profileManager.getProfilePartition(profile.id));
  }
}

function resolveAppIconPath(): string | undefined {
  const candidates = [
    path.join(app.getAppPath(), 'build', 'icon.ico'),
    path.join(app.getAppPath(), 'build', 'icon.png'),
    path.join(process.cwd(), 'build', 'icon.ico'),
    path.join(process.cwd(), 'build', 'icon.png'),
  ];
  return candidates.find((p) => fs.existsSync(p));
}

function createMainWindow(): void {
  const isWin11 =
    process.platform === 'win32' && parseInt(os.release().split('.')[2] || '0', 10) >= 22000;
  const windowIcon = resolveAppIconPath();

  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1120,
    minHeight: 700,
    icon: windowIcon,
    frame: false,
    show: false,
    backgroundColor: '#00000000',
    backgroundMaterial: isWin11 ? 'mica' : 'acrylic',
    titleBarStyle: 'hidden',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webviewTag: true,
      sandbox: false,
    },
  });

  if (process.platform === 'win32') {
    try {
      mainWindow.setBackgroundMaterial(isWin11 ? 'mica' : 'acrylic');
    } catch {
      try {
        mainWindow.setBackgroundMaterial('acrylic');
      } catch {
        // CSS backdrop handles older builds
      }
    }
  }

  mainWindow.on('maximize', () => {
    mainWindow?.webContents.send('window:maximized', true);
  });
  mainWindow.on('unmaximize', () => {
    mainWindow?.webContents.send('window:maximized', false);
  });

  mainWindow.on('enter-full-screen', () => {
    syncFullscreenPowerSave();
    mainWindow?.webContents.send('window:fullscreen', true);
  });
  mainWindow.on('leave-full-screen', () => {
    syncFullscreenPowerSave();
    mainWindow?.webContents.send('window:fullscreen', false);
  });

  // Intercept F11 and Escape at window level so fullscreen never traps focus
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11') {
      event.preventDefault();
      if (mainWindow) {
        const next = !mainWindow.isFullScreen();
        mainWindow.setFullScreen(next);
      }
    } else if (input.key === 'Escape' && mainWindow?.isFullScreen()) {
      mainWindow.setFullScreen(false);
      mainWindow.webContents.send('window:exitFullscreenShortcut');
    }
  });

  mainWindow.once('ready-to-show', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    mainWindow.show();
    if (configStore.getSettings().fullscreenSettings?.launchInFullscreen) {
      mainWindow.setFullScreen(true);
      syncFullscreenPowerSave();
    }
  });

  // Strictly lock main window top-level navigation and deny all popups from the app shell
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.webContents.on('will-navigate', (event, targetUrl) => {
    const allowedDev =
      process.env.NODE_ENV === 'development' && targetUrl.startsWith('http://localhost:5173');
    const distFileUrl = pathToFileURL(path.join(__dirname, '../../dist/index.html')).toString();
    const allowedProd = targetUrl.startsWith(distFileUrl);
    if (!allowedDev && !allowedProd) {
      event.preventDefault();
    }
  });

  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '../../dist/index.html'));
  }
}

function registerIpcHandlers(): void {
  // Window controls
  ipcMain.handle('window:minimize', () => {
    mainWindow?.minimize();
  });

  ipcMain.handle('window:maximizeToggle', () => {
    if (!mainWindow) return false;
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
      return false;
    } else {
      mainWindow.maximize();
      return true;
    }
  });

  ipcMain.handle('window:close', () => {
    mainWindow?.close();
  });

  ipcMain.handle('window:isMaximized', () => {
    return mainWindow?.isMaximized() ?? false;
  });

  ipcMain.handle('window:isFullscreen', () => {
    return mainWindow?.isFullScreen() ?? false;
  });

  ipcMain.handle('window:setFullscreen', (_event, flag: boolean) => {
    if (!mainWindow) return false;
    mainWindow.setFullScreen(flag);
    return mainWindow.isFullScreen();
  });

  ipcMain.handle('window:toggleFullscreen', () => {
    if (!mainWindow) return false;
    const next = !mainWindow.isFullScreen();
    mainWindow.setFullScreen(next);
    return mainWindow.isFullScreen();
  });

  // System telemetry
  ipcMain.handle('system:getTelemetry', async () => {
    return systemMonitor.getTelemetry();
  });

  // Emulator & Runtime Manager
  ipcMain.handle('emulators:getStatuses', async () => {
    return emulatorManager.getAllStatuses();
  });

  ipcMain.handle('emulators:installOne', async (_event, platform: ConsolePlatform) => {
    return emulatorManager.installEmulator(platform, (progress) => {
      mainWindow?.webContents.send('emulators:progress', progress);
    });
  });

  ipcMain.handle('emulators:installMediaRuntime', async (_event, runtime: MediaRuntimeId) => {
    return emulatorManager.installMediaRuntime(runtime, (progress) => {
      mainWindow?.webContents.send('emulators:progress', progress);
    });
  });

  ipcMain.handle('emulators:installAll', async () => {
    return emulatorManager.installAll((progress) => {
      mainWindow?.webContents.send('emulators:progress', progress);
    });
  });

  ipcMain.handle('emulators:installVcRedist', async () => {
    return emulatorManager.installVcRedist((progress) => {
      mainWindow?.webContents.send('emulators:progress', progress);
    });
  });

  ipcMain.handle('emulators:syncControllerDb', async (_event, connectedIds?: string[]) => {
    return emulatorManager.syncControllerDatabase((progress) => {
      mainWindow?.webContents.send('emulators:progress', progress);
    }, connectedIds);
  });

  ipcMain.handle('emulators:openRuntimesFolder', async () => {
    await shell.openPath(emulatorManager.getRuntimesDir());
  });

  ipcMain.handle('emulators:importXboxSystemFile', async (_event, kind: XboxSystemFileKind) => {
    if (!mainWindow) return { success: false, message: 'Main window is not ready.' };

    const fileFilters: Record<XboxSystemFileKind, { name: string; extensions: string[] }[]> = {
      mcpx: [{ name: 'MCPX Boot ROM', extensions: ['bin'] }],
      bios: [{ name: 'Xbox Flash BIOS', extensions: ['bin'] }],
      hdd: [{ name: 'Xbox HDD Image', extensions: ['qcow2', 'img'] }],
    };
    const titles: Record<XboxSystemFileKind, string> = {
      mcpx: 'Select mcpx_1.0.bin (MCPX Boot ROM)',
      bios: 'Select Xbox Flash BIOS (Complex_4627.bin)',
      hdd: 'Select xbox_hdd.qcow2 (pre-formatted HDD)',
    };

    const res = await dialog.showOpenDialog(mainWindow, {
      title: titles[kind],
      properties: ['openFile'],
      filters: [...fileFilters[kind], { name: 'All Files', extensions: ['*'] }],
    });
    if (res.canceled || !res.filePaths[0]) {
      return { success: false, message: 'No file selected.' };
    }

    const result = emulatorManager.installXboxSystemFile(kind, res.filePaths[0]);
    if (result.success && result.path) {
      const patch: Partial<AppSettings> =
        kind === 'mcpx'
          ? { xboxMcpxPath: result.path }
          : kind === 'bios'
          ? { xboxBiosPath: result.path }
          : { xboxHddPath: result.path };
      configStore.updateSettings(patch);
      emulatorManager.writeXemuConfig();
    }
    return { success: result.success, message: result.message };
  });

  ipcMain.handle('emulators:applyXboxConfig', (_event, connectedIds?: string[]) => {
    try {
      const configPath = emulatorManager.writeXemuConfig(connectedIds);
      const status = emulatorManager.getXboxSystemStatus();
      const missing: string[] = [];
      if (!status.mcpx.ready) missing.push('mcpx_1.0.bin');
      if (!status.bios.ready) missing.push('Flash BIOS (.bin)');
      if (!status.hdd.ready) missing.push('xbox_hdd.qcow2');

      if (!status.executableReady) {
        return {
          success: false,
          message: `xemu.toml written to ${configPath}, but xemu.exe is not installed yet.${
            missing.length > 0 ? ` Missing system files: ${missing.join(', ')}.` : ''
          }`,
        };
      }
      if (missing.length > 0) {
        return {
          success: false,
          message: `xemu.toml updated, but Xbox cannot boot until you import: ${missing.join(', ')}.`,
        };
      }
      return {
        success: true,
        message: `xemu configuration applied (${configPath}) — Original Xbox is ready to boot.`,
      };
    } catch (err) {
      return {
        success: false,
        message: err instanceof Error ? err.message : String(err),
      };
    }
  });

  // Library & Settings
  ipcMain.handle('library:getSnapshot', () => {
    return configStore.getSnapshot();
  });

  ipcMain.handle('library:scanRoms', (_event, platform?: ConsolePlatform) => {
    return libraryManager.scanRoms(platform);
  });

  ipcMain.handle('library:flushMissingRoms', () => {
    return libraryManager.flushMissingRoms();
  });

  ipcMain.handle(
    'library:launchGame',
    (_event, gameId: string, connectedControllerIds?: string[]) => {
      return libraryManager.launchGame(gameId, mainWindow, connectedControllerIds);
    }
  );

  ipcMain.handle('game:getRunning', () => {
    return libraryManager.getRunningGame();
  });

  ipcMain.handle('game:resumeRunning', async () => {
    return libraryManager.resumeRunningGame(mainWindow);
  });

  ipcMain.handle('game:minimizeRunning', async () => {
    return libraryManager.minimizeRunningGame(mainWindow);
  });

  ipcMain.handle('game:closeRunning', async () => {
    return libraryManager.closeRunningGame(mainWindow);
  });

  ipcMain.handle('game:focusAppForGuide', () => {
    bringUpGuideForRunningGame();
    return true;
  });

  ipcMain.handle('game:clearGuideTopmost', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.setAlwaysOnTop(false);
    }
  });

  ipcMain.handle(
    'library:downloadRom',
    async (_event, platform: ConsolePlatform, url: string) => {
      return libraryManager.downloadRom(platform, url, (progress) => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('library:romDownloadProgress', progress);
        }
      });
    }
  );

  ipcMain.handle('library:cancelRomDownload', () => {
    return libraryManager.cancelRomDownload();
  });

  ipcMain.handle('library:updateGameCovers', async () => {
    return libraryManager.updateGameCovers((progress) => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('library:coverUpdateProgress', progress);
      }
    });
  });

  ipcMain.handle('library:pickFolder', async (_event, title?: string) => {
    if (!mainWindow) return null;
    const res = await dialog.showOpenDialog(mainWindow, {
      title: title || 'Select Folder',
      properties: ['openDirectory'],
    });
    return res.canceled ? null : res.filePaths[0] ?? null;
  });

  ipcMain.handle('library:pickMediaFile', async () => {
    if (!mainWindow) return null;
    const res = await dialog.showOpenDialog(mainWindow, {
      title: 'Open Video File',
      properties: ['openFile'],
      filters: [
        {
          name: 'All Video Files',
          extensions: [
            'mp4',
            'mkv',
            'avi',
            'mov',
            'wmv',
            'flv',
            'webm',
            'ts',
            'm2ts',
            'm4v',
            'm3u8',
          ],
        },
        { name: 'All Files', extensions: ['*'] },
      ],
    });
    if (res.canceled || !res.filePaths[0]) return null;
    authorizeSessionFile(res.filePaths[0]);
    return libraryManager.createMediaRecord(res.filePaths[0]);
  });

  ipcMain.handle('library:pickSubtitleFile', async () => {
    if (!mainWindow) return null;
    const res = await dialog.showOpenDialog(mainWindow, {
      title: 'Load Subtitle Track',
      properties: ['openFile'],
      filters: [{ name: 'Subtitles', extensions: ['srt', 'vtt', 'ass'] }],
    });
    if (res.canceled || !res.filePaths[0]) return null;
    const filePath = res.filePaths[0];
    const content = fs.readFileSync(filePath, 'utf-8');
    return { fileName: path.basename(filePath), content };
  });

  ipcMain.handle('library:pickWallpaperFile', async () => {
    if (!mainWindow) return null;
    const res = await dialog.showOpenDialog(mainWindow, {
      title: 'Choose Custom Background Image or Video',
      properties: ['openFile'],
      filters: [
        {
          name: 'Images & Videos',
          extensions: ['png', 'jpg', 'jpeg', 'webp', 'mp4', 'webm', 'mov'],
        },
      ],
    });
    if (res.canceled || !res.filePaths[0]) return null;
    const filePath = res.filePaths[0];
    authorizeSessionFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    const isVideo = ['.mp4', '.webm', '.mov'].includes(ext);
    return { path: filePath, type: isVideo ? ('video' as const) : ('image' as const) };
  });

  ipcMain.handle('library:pickMusicFiles', async () => {
    if (!mainWindow) return [];
    const res = await dialog.showOpenDialog(mainWindow, {
      title: 'Choose Open-Source / Royalty-Free Music Tracks',
      properties: ['openFile', 'multiSelections'],
      filters: [
        {
          name: 'Audio Files',
          extensions: ['mp3', 'ogg', 'wav', 'flac', 'm4a', 'opus'],
        },
      ],
    });
    if (res.canceled || res.filePaths.length === 0) return [];
    return res.filePaths.map((fp, idx) => {
      authorizeSessionFile(fp);
      const base = path.basename(fp, path.extname(fp)).replace(/[_-]+/g, ' ').trim();
      return {
        id: `trk-${Date.now()}-${idx}`,
        title: base || path.basename(fp),
        filePath: fp,
      };
    });
  });

  ipcMain.handle('library:pickMusicFolder', async () => {
    if (!mainWindow) return null;
    const res = await dialog.showOpenDialog(mainWindow, {
      title: 'Select Open-Source / Local Music Folder',
      properties: ['openDirectory'],
    });
    if (res.canceled || !res.filePaths[0]) return null;
    const folderPath = res.filePaths[0];
    const audioExts = new Set(['.mp3', '.ogg', '.wav', '.flac', '.m4a', '.opus']);
    const tracks: Array<{ id: string; title: string; filePath: string }> = [];
    try {
      const entries = fs.readdirSync(folderPath, { withFileTypes: true });
      for (const entry of entries) {
        if (!entry.isFile()) continue;
        const ext = path.extname(entry.name).toLowerCase();
        if (!audioExts.has(ext)) continue;
        const fullPath = path.join(folderPath, entry.name);
        authorizeSessionFile(fullPath);
        const title = path.basename(entry.name, ext).replace(/[_-]+/g, ' ').trim();
        tracks.push({
          id: `trk-${Buffer.from(fullPath).toString('base64').slice(0, 14)}-${tracks.length}`,
          title: title || entry.name,
          filePath: fullPath,
        });
        if (tracks.length >= 120) break;
      }
    } catch {
      // Return empty list if folder cannot be read
    }
    tracks.sort((a, b) => a.title.localeCompare(b.title));
    return { folderPath, tracks };
  });

  ipcMain.handle('library:scanMedia', () => {
    return libraryManager.scanMedia();
  });

  ipcMain.handle('library:clearMedia', () => {
    return libraryManager.clearMediaLibrary();
  });

  ipcMain.handle(
    'library:updateMediaProgress',
    (_event, mediaId: string, positionSeconds: number, durationSeconds: number) => {
      configStore.updateMediaProgress(mediaId, positionSeconds, durationSeconds);
    }
  );

  ipcMain.handle('library:saveSettings', (_event, partial: Partial<AppSettings>) => {
    const updated = configStore.updateSettings(partial);
    adBlockEnabled = updated.adBlockEnabled;

    if (partial.ps1BiosDir !== undefined) {
      try {
        emulatorManager.configureEmulatorBios('ps1', true);
      } catch (err) {
        console.warn('Failed to apply PS1 BIOS directory:', err);
      }
    }
    if (partial.ps2BiosDir !== undefined) {
      try {
        emulatorManager.configureEmulatorBios('ps2', true);
      } catch (err) {
        console.warn('Failed to apply PS2 BIOS directory:', err);
      }
    }
    if (partial.hardwareProfile !== undefined) {
      try {
        if (emulatorManager.getEmulatorStatus('xbox').installed) {
          emulatorManager.writeXemuConfig();
        }
      } catch (err) {
        console.warn('Failed to apply hardware profile to xemu:', err);
      }
    }

    if (partial.fullscreenSettings !== undefined) {
      syncFullscreenPowerSave();
    }

    return updated;
  });

  ipcMain.handle('library:saveBookmarks', (_event, bookmarks: StreamBookmark[]) => {
    return configStore.setBookmarks(bookmarks);
  });

  // Universal Media Engine (FFmpeg + FFprobe + mpv)
  ipcMain.handle('mediaEngine:probe', async (_event, filePath: string) => {
    return mediaEngine.probe(filePath);
  });

  ipcMain.handle(
    'mediaEngine:getStreamUrl',
    async (_event, filePath: string, audioStreamIndex: number, startSeconds?: number) => {
      return mediaEngine.getStreamUrl(filePath, audioStreamIndex, startSeconds);
    }
  );

  ipcMain.handle(
    'mediaEngine:extractSubtitleVtt',
    async (_event, filePath: string, subtitleStreamIndex: number) => {
      if (typeof filePath !== 'string' || !filePath.trim()) return null;
      const idx =
        Number.isFinite(subtitleStreamIndex) && subtitleStreamIndex >= 0 && subtitleStreamIndex <= 64
          ? Math.floor(subtitleStreamIndex)
          : 0;
      return mediaEngine.extractSubtitleVtt(filePath, idx);
    }
  );

  ipcMain.handle('mediaEngine:getThumbnailAt', async (_event, filePath: string, seconds: number) => {
    if (typeof filePath !== 'string' || !filePath.trim()) return null;
    const safeSec = Number.isFinite(seconds) && seconds >= 0 ? Math.min(seconds, 7 * 86400) : 0;
    return mediaEngine.getThumbnailAt(filePath, safeSec);
  });

  ipcMain.handle(
    'mediaEngine:launchMpvExternal',
    (_event, filePath: string, startSeconds?: number) => {
      if (typeof filePath !== 'string' || !filePath.trim()) {
        return { success: false, message: 'Invalid media file path.' };
      }
      const safeStart =
        typeof startSeconds === 'number' && Number.isFinite(startSeconds) && startSeconds >= 0
          ? Math.min(startSeconds, 7 * 86400)
          : 0;
      return mediaEngine.launchMpvExternal(filePath, safeStart);
    }
  );

  // Stream Portal AdBlock
  ipcMain.handle('stream:setAdBlockEnabled', (_event, enabled: boolean) => {
    const safeEnabled = Boolean(enabled);
    adBlockEnabled = safeEnabled;
    configStore.updateSettings({ adBlockEnabled: safeEnabled });
    return adBlockEnabled;
  });

  ipcMain.handle('stream:getBlockedCount', () => {
    return blockedAdsCount;
  });

  ipcMain.handle('stream:openExternalUrl', async (_event, rawUrl: string) => {
    if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
    try {
      const parsed = new URL(rawUrl.trim());
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
      await shell.openExternal(parsed.toString());
      return true;
    } catch {
      return false;
    }
  });

  // App Info
  ipcMain.handle('app:getVersion', () => app.getVersion());
  ipcMain.handle('app:getPaths', () => ({
    runtimesDir: emulatorManager.getRuntimesDir(),
    userDataDir: app.getPath('userData'),
    appDir: getAppRootDir(),
    activeProfileSavesDir: profileManager.getActiveSavesDir(),
  }));

  // Multi-Profile Management (max 3 isolated profiles)
  ipcMain.handle('profiles:list', () => {
    for (const p of profileManager.getAllProfileAvatarPaths()) {
      authorizeSessionFile(p);
    }
    return profileManager.getSnapshot();
  });

  ipcMain.handle('profiles:select', (_event, profileId: string) => {
    if (typeof profileId !== 'string') {
      throw new Error('Invalid profile ID.');
    }
    const profiles = profileManager.selectProfile(profileId);
    setupWebviewPartitionSecurity(profiles.activePartition);
    const snapshot = configStore.switchProfileStorage(
      profileManager.getActiveDataFile(),
      profileManager.getActiveSavesDir()
    );
    adBlockEnabled = snapshot.settings.adBlockEnabled;
    syncFullscreenPowerSave();
    try {
      emulatorManager.configureEmulatorBios('ps1');
      emulatorManager.configureEmulatorBios('ps2');
    } catch {
      // non-fatal
    }
    for (const p of profileManager.getAllProfileAvatarPaths()) {
      authorizeSessionFile(p);
    }
    return { profiles, snapshot };
  });

  ipcMain.handle(
    'profiles:create',
    (_event, input: { name: string; avatarId: ProfileAvatarId }) => {
      const profiles = profileManager.createProfile({
        name: typeof input?.name === 'string' ? input.name : 'Player',
        avatarId: input?.avatarId ?? 'nebula-prism',
      });
      for (const p of profiles.profiles) {
        setupWebviewPartitionSecurity(profileManager.getProfilePartition(p.id));
      }
      return profiles;
    }
  );

  ipcMain.handle(
    'profiles:update',
    (
      _event,
      profileId: string,
      patch: { name?: string; avatarId?: ProfileAvatarId; customAvatarPath?: string | null }
    ) => {
      if (typeof profileId !== 'string') {
        throw new Error('Invalid profile ID.');
      }
      const profiles = profileManager.updateProfile(profileId, {
        name: typeof patch?.name === 'string' ? patch.name : undefined,
        avatarId: patch?.avatarId,
        customAvatarPath: patch?.customAvatarPath === null ? null : undefined,
      });
      return profiles;
    }
  );

  ipcMain.handle('profiles:pickAvatar', async (_event, profileId: string) => {
    if (!mainWindow || typeof profileId !== 'string') {
      return profileManager.getSnapshot();
    }
    const res = await dialog.showOpenDialog(mainWindow, {
      title: 'Choose Profile Avatar Image',
      properties: ['openFile'],
      filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp'] }],
    });
    if (res.canceled || !res.filePaths[0]) {
      return profileManager.getSnapshot();
    }
    const profiles = profileManager.importCustomAvatar(profileId, res.filePaths[0]);
    for (const p of profileManager.getAllProfileAvatarPaths()) {
      authorizeSessionFile(p);
    }
    return profiles;
  });

  ipcMain.handle('profiles:delete', async (_event, profileId: string) => {
    if (typeof profileId !== 'string') {
      throw new Error('Invalid profile ID.');
    }
    const wasActive = profileManager.getActiveProfileId() === profileId;
    const { snapshot: profiles, deletedPartition } = profileManager.deleteProfile(profileId);
    try {
      const deadSess = session.fromPartition(deletedPartition);
      await deadSess.clearStorageData();
    } catch {
      // non-fatal
    }
    if (wasActive) {
      setupWebviewPartitionSecurity(profiles.activePartition);
      const nextSnap = configStore.switchProfileStorage(
        profileManager.getActiveDataFile(),
        profileManager.getActiveSavesDir()
      );
      adBlockEnabled = nextSnap.settings.adBlockEnabled;
    }
    return profiles;
  });
}

app.on('web-contents-created', (_event, contents) => {
  if (contents.getType() === 'webview') {
    // Strictly block unsafe protocols (javascript:, file://, chrome://, etc.) inside webviews
    contents.on('will-navigate', (event, targetUrl) => {
      if (targetUrl === 'about:blank') return;
      if (!isSafeHttpUrl(targetUrl)) {
        event.preventDefault();
      }
    });

    contents.setWindowOpenHandler(({ url }) => {
      if (!isSafeHttpUrl(url)) {
        // Deny javascript:/file:/about:blank popunders without miscounting internal blank auth shims.
        return { action: 'deny' };
      }

      // 1. Always block known ad/tracker popup URLs when Ad Shield is enabled.
      if (adBlockEnabled && isAdOrTrackerUrl(url)) {
        blockedAdsCount += 1;
        mainWindow?.webContents.send('stream:blockedCount', blockedAdsCount);
        return { action: 'deny' };
      }

      // 2. Allow genuine OAuth / SSO sign-in popups in a constrained per-profile session window
      //    so window.opener callbacks complete cleanly while staying isolated per user profile.
      if (isAuthOrSignInUrl(url)) {
        const activePartition = profileManager.getActivePartition();
        setupWebviewPartitionSecurity(activePartition);
        return {
          action: 'allow',
          overrideBrowserWindowOptions: {
            parent: mainWindow ?? undefined,
            width: 560,
            height: 700,
            autoHideMenuBar: true,
            backgroundColor: '#0b1020',
            webPreferences: {
              partition: activePartition,
              contextIsolation: true,
              nodeIntegration: false,
            },
          },
        };
      }

      // 3. Same-site links (e.g. target="_blank" episode/channel links) navigate in-place
      //    inside the existing portal webview without incrementing blocked ad count.
      const currentUrl = contents.getURL();
      if (!adBlockEnabled || isSameSiteUrl(url, currentUrl)) {
        contents.loadURL(url).catch(() => undefined);
        return { action: 'deny' };
      }

      // 4. Third-party unsolicited popups are blocked by Ad Shield.
      blockedAdsCount += 1;
      mainWindow?.webContents.send('stream:blockedCount', blockedAdsCount);
      return { action: 'deny' };
    });

    // Ensure F11 / Esc inside <webview> cleanly controls Electron window fullscreen
    contents.on('before-input-event', (event, input) => {
      if (input.type !== 'keyDown') return;
      if (input.key === 'F11') {
        event.preventDefault();
        if (mainWindow) {
          mainWindow.setFullScreen(!mainWindow.isFullScreen());
        }
      } else if (input.key === 'Escape' && mainWindow?.isFullScreen()) {
        mainWindow.setFullScreen(false);
        mainWindow.webContents.send('window:exitFullscreenShortcut');
      }
    });

    // Sync HTML5 video fullscreen requests inside <webview> with Electron window fullscreen
    contents.on('enter-html-full-screen', () => {
      mainWindow?.setFullScreen(true);
    });
    contents.on('leave-html-full-screen', () => {
      if (mainWindow?.isFullScreen()) {
        mainWindow.setFullScreen(false);
      }
    });
  }
});

app.whenReady().then(async () => {
  configStore.ensureDefaultRomDirs();
  try {
    emulatorManager.configureEmulatorBios('ps1');
    emulatorManager.configureEmulatorBios('ps2');
  } catch (err) {
    console.warn('Startup BIOS path sync warning:', err);
  }
  adBlockEnabled = configStore.getSettings().adBlockEnabled;

  libraryManager.setLifecycleCallbacks({
    onStarted: () => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.setBackgroundThrottling(false);
      }
      registerGameplayShortcuts();
    },
    onExited: () => {
      unregisterGameplayShortcuts();
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.setBackgroundThrottling(true);
      }
    },
  });

  registerLocalMediaProtocol();
  setupStreamPortalSession();
  registerIpcHandlers();
  await systemMonitor.initStaticInfo();
  const hwReport = systemMonitor.getHardwareReport();
  if (hwReport) {
    configStore.setDetectedHardwareTier(hwReport.recommendedTier);
  }
  createMainWindow();

  telemetryTimer = setInterval(async () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      const stats = await systemMonitor.getTelemetry();
      mainWindow.webContents.send('system:telemetry', stats);
    }
  }, 2000);
});

app.on('will-quit', () => {
  unregisterGameplayShortcuts();
  try {
    globalShortcut.unregisterAll();
  } catch {
    // ignore
  }
});

app.on('before-quit', () => {
  unregisterGameplayShortcuts();
  releaseDisplaySleepBlocker();
});

app.on('window-all-closed', () => {
  releaseDisplaySleepBlocker();
  mediaEngine.shutdown();
  if (telemetryTimer) {
    clearInterval(telemetryTimer);
    telemetryTimer = null;
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
