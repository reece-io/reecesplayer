import fs from 'fs';
import path from 'path';
import os from 'os';
import {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  net,
  protocol,
  session,
  shell,
} from 'electron';
import { pathToFileURL } from 'url';
import { ConfigStore, getAppRootDir } from './configStore';
import { SystemMonitor } from './systemMonitor';
import { EmulatorManager } from './emulatorManager';
import { LibraryManager } from './libraryManager';
import { MediaEngine } from './mediaEngine';
import {
  AppSettings,
  ConsolePlatform,
  MediaRuntimeId,
  StreamBookmark,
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
  'juicyads.com',
  'trafficjunky.',
  'scorecardresearch.com',
  'quantserve.com',
  'criteo.com',
  'rubiconproject.com',
  'pubmatic.com',
  'openx.net',
  'casalemedia.com',
  'amazon-adsystem.com',
  'moatads.com',
  '/pagead/',
  '/adserver/',
];

let mainWindow: BrowserWindow | null = null;
let telemetryTimer: NodeJS.Timeout | null = null;
let adBlockEnabled = true;
let blockedAdsCount = 0;

const configStore = new ConfigStore();
const systemMonitor = new SystemMonitor();
const emulatorManager = new EmulatorManager();
const mediaEngine = new MediaEngine(emulatorManager);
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
  };
  return map[ext] || 'application/octet-stream';
}

function registerLocalMediaProtocol(): void {
  protocol.handle('local-media', async (request) => {
    try {
      const reqUrl = new URL(request.url);
      const rawPath = reqUrl.searchParams.get('path');
      if (!rawPath) {
        return new Response('Missing file path', { status: 400 });
      }
      const filePath = path.normalize(rawPath);
      if (!fs.existsSync(filePath)) {
        return new Response('File not found', { status: 404 });
      }

      const stat = fs.statSync(filePath);
      const mimeType = getMimeType(filePath);

      if (mimeType.startsWith('image/')) {
        return net.fetch(pathToFileURL(filePath).toString());
      }

      const fileSize = stat.size;
      const rangeHeader = request.headers.get('range');

      if (rangeHeader) {
        const match = rangeHeader.match(/bytes=(\d+)-(\d*)/);
        if (match) {
          const start = parseInt(match[1], 10);
          const end = match[2]
            ? Math.min(parseInt(match[2], 10), fileSize - 1)
            : Math.min(start + 4 * 1024 * 1024 - 1, fileSize - 1);

          if (start >= fileSize) {
            return new Response(null, {
              status: 416,
              headers: { 'Content-Range': `bytes */${fileSize}` },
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
        },
      });
    } catch (err) {
      console.error('local-media protocol error:', err);
      return new Response('Internal media read error', { status: 500 });
    }
  });
}

function setupStreamPortalSession(): void {
  const streamSession = session.fromPartition('persist:streamportal');
  streamSession.webRequest.onBeforeRequest((details, callback) => {
    if (!adBlockEnabled) {
      return callback({ cancel: false });
    }
    const lowerUrl = details.url.toLowerCase();
    const isAd = AD_BLOCK_PATTERNS.some((pattern) => lowerUrl.includes(pattern));
    if (isAd) {
      blockedAdsCount += 1;
      mainWindow?.webContents.send('stream:blockedCount', blockedAdsCount);
      return callback({ cancel: true });
    }
    return callback({ cancel: false });
  });
}

function createMainWindow(): void {
  const isWin11 =
    process.platform === 'win32' && parseInt(os.release().split('.')[2] || '0', 10) >= 22000;

  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1120,
    minHeight: 700,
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
    mainWindow?.webContents.send('window:fullscreen', true);
  });
  mainWindow.on('leave-full-screen', () => {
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
    mainWindow?.show();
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

  // Library & Settings
  ipcMain.handle('library:getSnapshot', () => {
    return configStore.getSnapshot();
  });

  ipcMain.handle('library:scanRoms', (_event, platform?: ConsolePlatform) => {
    return libraryManager.scanRoms(platform);
  });

  ipcMain.handle(
    'library:launchGame',
    (_event, gameId: string, connectedControllerIds?: string[]) => {
      return libraryManager.launchGame(gameId, mainWindow, connectedControllerIds);
    }
  );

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
    const ext = path.extname(filePath).toLowerCase();
    const isVideo = ['.mp4', '.webm', '.mov'].includes(ext);
    return { path: filePath, type: isVideo ? ('video' as const) : ('image' as const) };
  });

  ipcMain.handle('library:scanMedia', () => {
    return libraryManager.scanMedia();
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
      return mediaEngine.extractSubtitleVtt(filePath, subtitleStreamIndex);
    }
  );

  ipcMain.handle('mediaEngine:getThumbnailAt', async (_event, filePath: string, seconds: number) => {
    return mediaEngine.getThumbnailAt(filePath, seconds);
  });

  ipcMain.handle(
    'mediaEngine:launchMpvExternal',
    (_event, filePath: string, startSeconds?: number) => {
      return mediaEngine.launchMpvExternal(filePath, startSeconds);
    }
  );

  // Stream Portal AdBlock
  ipcMain.handle('stream:setAdBlockEnabled', (_event, enabled: boolean) => {
    adBlockEnabled = enabled;
    configStore.updateSettings({ adBlockEnabled: enabled });
    return adBlockEnabled;
  });

  ipcMain.handle('stream:getBlockedCount', () => {
    return blockedAdsCount;
  });

  // App Info
  ipcMain.handle('app:getVersion', () => app.getVersion());
  ipcMain.handle('app:getPaths', () => ({
    runtimesDir: emulatorManager.getRuntimesDir(),
    userDataDir: app.getPath('userData'),
    appDir: getAppRootDir(),
  }));
}

app.on('web-contents-created', (_event, contents) => {
  if (contents.getType() === 'webview') {
    contents.setWindowOpenHandler(({ url }) => {
      if (adBlockEnabled) {
        blockedAdsCount += 1;
        mainWindow?.webContents.send('stream:blockedCount', blockedAdsCount);
        return { action: 'deny' };
      }
      if (url.startsWith('http://') || url.startsWith('https://')) {
        contents.loadURL(url);
      }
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
  adBlockEnabled = configStore.getSettings().adBlockEnabled;

  registerLocalMediaProtocol();
  setupStreamPortalSession();
  registerIpcHandlers();
  await systemMonitor.initStaticInfo();
  createMainWindow();

  telemetryTimer = setInterval(async () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      const stats = await systemMonitor.getTelemetry();
      mainWindow.webContents.send('system:telemetry', stats);
    }
  }, 2000);
});

app.on('window-all-closed', () => {
  mediaEngine.shutdown();
  if (telemetryTimer) {
    clearInterval(telemetryTimer);
    telemetryTimer = null;
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
