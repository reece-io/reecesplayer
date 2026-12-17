import { contextBridge, ipcRenderer } from 'electron';
import {
  AppSettings,
  ConsolePlatform,
  CoverUpdateProgress,
  ElectronAPI,
  EmulatorInstallProgress,
  GitUpdateProgress,
  MediaRuntimeId,
  MobileLauncherId,
  ProfileAvatarId,
  RomDownloadProgress,
  RunningGameSession,
  StreamBookmark,
  SystemTelemetry,
  WindowMode,
  XboxSystemFileKind,
} from '../shared/types';

let telemetrySubscriberCount = 0;

const api: ElectronAPI = {
  window: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    maximizeToggle: () => ipcRenderer.invoke('window:maximizeToggle'),
    close: () => ipcRenderer.invoke('window:close'),
    isMaximized: () => ipcRenderer.invoke('window:isMaximized'),
    isFullscreen: () => ipcRenderer.invoke('window:isFullscreen'),
    setFullscreen: (flag: boolean) => ipcRenderer.invoke('window:setFullscreen', flag),
    toggleFullscreen: () => ipcRenderer.invoke('window:toggleFullscreen'),
    getWindowMode: () => ipcRenderer.invoke('window:getWindowMode'),
    setWindowMode: (mode: WindowMode, resumeContext) =>
      ipcRenderer.invoke('window:setWindowMode', mode, resumeContext),
    consumeResumeState: () => ipcRenderer.invoke('window:consumeResumeState'),
    getCursorPosition: () => ipcRenderer.invoke('window:getCursorPosition'),
    setVirtualCursorActive: (active: boolean) =>
      ipcRenderer.invoke('window:setVirtualCursorActive', active),
    setCursorAutoHidden: (hidden: boolean) =>
      ipcRenderer.invoke('window:setCursorAutoHidden', hidden),
    onPhysicalMouseActivity: (cb) => {
      const listener = (_e: Electron.IpcRendererEvent, pos: { x: number; y: number }) => cb(pos);
      ipcRenderer.on('window:physicalMouseActivity', listener);
      return () => ipcRenderer.removeListener('window:physicalMouseActivity', listener);
    },
    onWindowModeChange: (cb) => {
      const listener = (_e: Electron.IpcRendererEvent, mode: WindowMode) => cb(mode);
      ipcRenderer.on('window:modeChanged', listener);
      return () => ipcRenderer.removeListener('window:modeChanged', listener);
    },
    onMaximizedChange: (cb) => {
      const listener = (_e: Electron.IpcRendererEvent, val: boolean) => cb(val);
      ipcRenderer.on('window:maximized', listener);
      return () => ipcRenderer.removeListener('window:maximized', listener);
    },
    onFullscreenChange: (cb) => {
      const listener = (_e: Electron.IpcRendererEvent, val: boolean) => cb(val);
      ipcRenderer.on('window:fullscreen', listener);
      return () => ipcRenderer.removeListener('window:fullscreen', listener);
    },
    onExitFullscreenShortcut: (cb) => {
      const listener = () => cb();
      ipcRenderer.on('window:exitFullscreenShortcut', listener);
      return () => ipcRenderer.removeListener('window:exitFullscreenShortcut', listener);
    },
  },
  system: {
    getTelemetry: () => ipcRenderer.invoke('system:getTelemetry'),
    subscribeTelemetry: (cb) => {
      let subscribed = true;
      const listener = (_e: Electron.IpcRendererEvent, data: SystemTelemetry) => cb(data);
      ipcRenderer.on('system:telemetry', listener);
      telemetrySubscriberCount += 1;
      ipcRenderer.send('system:setTelemetrySubscribers', telemetrySubscriberCount);
      return () => {
        ipcRenderer.removeListener('system:telemetry', listener);
        if (!subscribed) return;
        subscribed = false;
        telemetrySubscriberCount = Math.max(0, telemetrySubscriberCount - 1);
        ipcRenderer.send('system:setTelemetrySubscribers', telemetrySubscriberCount);
      };
    },
  },
  emulators: {
    getStatuses: () => ipcRenderer.invoke('emulators:getStatuses'),
    installOne: (platform: ConsolePlatform) => ipcRenderer.invoke('emulators:installOne', platform),
    importXboxSystemFile: (kind: XboxSystemFileKind) =>
      ipcRenderer.invoke('emulators:importXboxSystemFile', kind),
    applyXboxConfig: (connectedIds?: string[]) =>
      ipcRenderer.invoke('emulators:applyXboxConfig', connectedIds),
    installMediaRuntime: (runtime: MediaRuntimeId) =>
      ipcRenderer.invoke('emulators:installMediaRuntime', runtime),
    installAll: () => ipcRenderer.invoke('emulators:installAll'),
    installVcRedist: () => ipcRenderer.invoke('emulators:installVcRedist'),
    syncControllerDb: (connectedIds?: string[]) =>
      ipcRenderer.invoke('emulators:syncControllerDb', connectedIds),
    openRuntimesFolder: () => ipcRenderer.invoke('emulators:openRuntimesFolder'),
    onProgress: (cb) => {
      const listener = (_e: Electron.IpcRendererEvent, prog: EmulatorInstallProgress) => cb(prog);
      ipcRenderer.on('emulators:progress', listener);
      return () => ipcRenderer.removeListener('emulators:progress', listener);
    },
  },
  library: {
    getSnapshot: () => ipcRenderer.invoke('library:getSnapshot'),
    scanRoms: (platform?: ConsolePlatform) => ipcRenderer.invoke('library:scanRoms', platform),
    flushMissingRoms: () => ipcRenderer.invoke('library:flushMissingRoms'),
    launchGame: (gameId: string, connectedControllerIds?: string[]) =>
      ipcRenderer.invoke('library:launchGame', gameId, connectedControllerIds),
    onGameExited: (cb) => {
      const listener = (
        _e: Electron.IpcRendererEvent,
        info: { gameId: string; code: number | null }
      ) => cb(info);
      ipcRenderer.on('game:exited', listener);
      return () => ipcRenderer.removeListener('game:exited', listener);
    },
    onGameStarted: (cb) => {
      const listener = (_e: Electron.IpcRendererEvent, session: RunningGameSession) => cb(session);
      ipcRenderer.on('game:started', listener);
      return () => ipcRenderer.removeListener('game:started', listener);
    },
    onGlobalGuideTrigger: (cb) => {
      const listener = () => cb();
      ipcRenderer.on('game:globalGuideTrigger', listener);
      return () => ipcRenderer.removeListener('game:globalGuideTrigger', listener);
    },
    getRunningGame: () => ipcRenderer.invoke('game:getRunning'),
    resumeRunningGame: () => ipcRenderer.invoke('game:resumeRunning'),
    minimizeRunningGame: () => ipcRenderer.invoke('game:minimizeRunning'),
    closeRunningGame: () => ipcRenderer.invoke('game:closeRunning'),
    focusAppForGuide: () => ipcRenderer.invoke('game:focusAppForGuide'),
    clearGuideTopmost: () => ipcRenderer.invoke('game:clearGuideTopmost'),
    downloadRom: (platform: ConsolePlatform, url: string) =>
      ipcRenderer.invoke('library:downloadRom', platform, url),
    cancelRomDownload: () => ipcRenderer.invoke('library:cancelRomDownload'),
    onRomDownloadProgress: (cb) => {
      const listener = (_e: Electron.IpcRendererEvent, progress: RomDownloadProgress) => cb(progress);
      ipcRenderer.on('library:romDownloadProgress', listener);
      return () => ipcRenderer.removeListener('library:romDownloadProgress', listener);
    },
    updateGameCovers: () => ipcRenderer.invoke('library:updateGameCovers'),
    onCoverUpdateProgress: (cb) => {
      const listener = (_e: Electron.IpcRendererEvent, progress: CoverUpdateProgress) => cb(progress);
      ipcRenderer.on('library:coverUpdateProgress', listener);
      return () => ipcRenderer.removeListener('library:coverUpdateProgress', listener);
    },
    pickFolder: (title?: string) => ipcRenderer.invoke('library:pickFolder', title),
    pickMediaFile: () => ipcRenderer.invoke('library:pickMediaFile'),
    pickSubtitleFile: () => ipcRenderer.invoke('library:pickSubtitleFile'),
    pickWallpaperFile: () => ipcRenderer.invoke('library:pickWallpaperFile'),
    pickMusicFiles: () => ipcRenderer.invoke('library:pickMusicFiles'),
    pickMusicFolder: () => ipcRenderer.invoke('library:pickMusicFolder'),
    scanMedia: () => ipcRenderer.invoke('library:scanMedia'),
    clearMedia: () => ipcRenderer.invoke('library:clearMedia'),
    updateMediaProgress: (mediaId: string, pos: number, dur: number) =>
      ipcRenderer.invoke('library:updateMediaProgress', mediaId, pos, dur),
    saveSettings: (partial: Partial<AppSettings>) => ipcRenderer.invoke('library:saveSettings', partial),
    saveBookmarks: (bookmarks: StreamBookmark[]) =>
      ipcRenderer.invoke('library:saveBookmarks', bookmarks),
  },
  mediaEngine: {
    probe: (filePath: string) => ipcRenderer.invoke('mediaEngine:probe', filePath),
    getStreamUrl: (filePath: string, audioStreamIndex: number, startSeconds?: number) =>
      ipcRenderer.invoke('mediaEngine:getStreamUrl', filePath, audioStreamIndex, startSeconds),
    extractSubtitleVtt: (filePath: string, subtitleStreamIndex: number) =>
      ipcRenderer.invoke('mediaEngine:extractSubtitleVtt', filePath, subtitleStreamIndex),
    getThumbnailAt: (filePath: string, seconds: number) =>
      ipcRenderer.invoke('mediaEngine:getThumbnailAt', filePath, seconds),
    launchMpvExternal: (filePath: string, startSeconds?: number) =>
      ipcRenderer.invoke('mediaEngine:launchMpvExternal', filePath, startSeconds),
  },
  stream: {
    setAdBlockEnabled: (enabled: boolean) => ipcRenderer.invoke('stream:setAdBlockEnabled', enabled),
    getBlockedCount: () => ipcRenderer.invoke('stream:getBlockedCount'),
    onBlockedCount: (cb) => {
      const listener = (_e: Electron.IpcRendererEvent, count: number) => cb(count);
      ipcRenderer.on('stream:blockedCount', listener);
      return () => ipcRenderer.removeListener('stream:blockedCount', listener);
    },
    openExternalUrl: (url: string) => ipcRenderer.invoke('stream:openExternalUrl', url),
  },
  app: {
    getVersion: () => ipcRenderer.invoke('app:getVersion'),
    getPaths: () => ipcRenderer.invoke('app:getPaths'),
  },
  profiles: {
    list: () => ipcRenderer.invoke('profiles:list'),
    select: (profileId: string) => ipcRenderer.invoke('profiles:select', profileId),
    create: (input: { name: string; avatarId: ProfileAvatarId }) =>
      ipcRenderer.invoke('profiles:create', input),
    update: (
      profileId: string,
      patch: { name?: string; avatarId?: ProfileAvatarId; customAvatarPath?: string | null }
    ) => ipcRenderer.invoke('profiles:update', profileId, patch),
    delete: (profileId: string) => ipcRenderer.invoke('profiles:delete', profileId),
    pickAvatar: (profileId: string) => ipcRenderer.invoke('profiles:pickAvatar', profileId),
  },
  gitUpdate: {
    getStatus: (repoPath?: string) => ipcRenderer.invoke('gitUpdate:getStatus', repoPath),
    checkForUpdates: (repoPath?: string) => ipcRenderer.invoke('gitUpdate:checkForUpdates', repoPath),
    pullAndBuild: (
      repoPath?: string,
      options?: { installDeps?: boolean; rebuild?: boolean; relaunch?: boolean }
    ) => ipcRenderer.invoke('gitUpdate:pullAndBuild', repoPath, options),
    selectRepoFolder: () => ipcRenderer.invoke('gitUpdate:selectRepoFolder'),
    onProgress: (cb) => {
      const listener = (_e: Electron.IpcRendererEvent, progress: GitUpdateProgress) => cb(progress);
      ipcRenderer.on('gitUpdate:progress', listener);
      return () => ipcRenderer.removeListener('gitUpdate:progress', listener);
    },
  },
  mobileGames: {
    detectLaunchers: () => ipcRenderer.invoke('mobileGames:detectLaunchers'),
    pickExecutable: (title?: string) => ipcRenderer.invoke('mobileGames:pickExecutable', title),
    launchEntry: (entryId: string) => ipcRenderer.invoke('mobileGames:launchEntry', entryId),
    launchPortalLauncher: (launcherId: MobileLauncherId) =>
      ipcRenderer.invoke('mobileGames:launchPortalLauncher', launcherId),
    onLauncherExited: (cb) => {
      const listener = (
        _e: Electron.IpcRendererEvent,
        info: { entryId: string; code: number | null }
      ) => cb(info);
      ipcRenderer.on('mobileGames:exited', listener);
      return () => ipcRenderer.removeListener('mobileGames:exited', listener);
    },
  },
};

contextBridge.exposeInMainWorld('electronAPI', api);
