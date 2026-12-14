import { contextBridge, ipcRenderer } from 'electron';
import {
  AppSettings,
  ConsolePlatform,
  ElectronAPI,
  EmulatorInstallProgress,
  StreamBookmark,
  SystemTelemetry,
} from '../shared/types';

const api: ElectronAPI = {
  window: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    maximizeToggle: () => ipcRenderer.invoke('window:maximizeToggle'),
    close: () => ipcRenderer.invoke('window:close'),
    isMaximized: () => ipcRenderer.invoke('window:isMaximized'),
    setFullscreen: (flag: boolean) => ipcRenderer.invoke('window:setFullscreen', flag),
    onMaximizedChange: (cb) => {
      const listener = (_e: Electron.IpcRendererEvent, val: boolean) => cb(val);
      ipcRenderer.on('window:maximized', listener);
      return () => ipcRenderer.removeListener('window:maximized', listener);
    },
  },
  system: {
    getTelemetry: () => ipcRenderer.invoke('system:getTelemetry'),
    subscribeTelemetry: (cb) => {
      const listener = (_e: Electron.IpcRendererEvent, data: SystemTelemetry) => cb(data);
      ipcRenderer.on('system:telemetry', listener);
      return () => ipcRenderer.removeListener('system:telemetry', listener);
    },
  },
  emulators: {
    getStatuses: () => ipcRenderer.invoke('emulators:getStatuses'),
    installOne: (platform: ConsolePlatform) => ipcRenderer.invoke('emulators:installOne', platform),
    installAll: () => ipcRenderer.invoke('emulators:installAll'),
    installVcRedist: () => ipcRenderer.invoke('emulators:installVcRedist'),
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
    launchGame: (gameId: string) => ipcRenderer.invoke('library:launchGame', gameId),
    onGameExited: (cb) => {
      const listener = (
        _e: Electron.IpcRendererEvent,
        info: { gameId: string; code: number | null }
      ) => cb(info);
      ipcRenderer.on('game:exited', listener);
      return () => ipcRenderer.removeListener('game:exited', listener);
    },
    pickFolder: (title?: string) => ipcRenderer.invoke('library:pickFolder', title),
    pickMediaFile: () => ipcRenderer.invoke('library:pickMediaFile'),
    pickSubtitleFile: () => ipcRenderer.invoke('library:pickSubtitleFile'),
    scanMedia: () => ipcRenderer.invoke('library:scanMedia'),
    updateMediaProgress: (mediaId: string, pos: number, dur: number) =>
      ipcRenderer.invoke('library:updateMediaProgress', mediaId, pos, dur),
    saveSettings: (partial: Partial<AppSettings>) => ipcRenderer.invoke('library:saveSettings', partial),
    saveBookmarks: (bookmarks: StreamBookmark[]) =>
      ipcRenderer.invoke('library:saveBookmarks', bookmarks),
  },
  stream: {
    setAdBlockEnabled: (enabled: boolean) => ipcRenderer.invoke('stream:setAdBlockEnabled', enabled),
    getBlockedCount: () => ipcRenderer.invoke('stream:getBlockedCount'),
    onBlockedCount: (cb) => {
      const listener = (_e: Electron.IpcRendererEvent, count: number) => cb(count);
      ipcRenderer.on('stream:blockedCount', listener);
      return () => ipcRenderer.removeListener('stream:blockedCount', listener);
    },
  },
  app: {
    getVersion: () => ipcRenderer.invoke('app:getVersion'),
    getPaths: () => ipcRenderer.invoke('app:getPaths'),
  },
};

contextBridge.exposeInMainWorld('electronAPI', api);
