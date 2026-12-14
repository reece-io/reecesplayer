export type NavTab = 'home' | 'vault' | 'cinema' | 'setup' | 'settings';

export type ConsolePlatform = 'ps2' | 'ps1' | 'gamecube' | 'atari';

export type ThemeAccent = 'cyan' | 'violet' | 'emerald' | 'amber' | 'rose';

export interface SystemTelemetry {
  cpuUsage: number;
  cpuModel: string;
  cpuCores: number;
  ramUsedGB: number;
  ramTotalGB: number;
  ramPercent: number;
  gpuName: string;
  osName: string;
  hostname: string;
  uptimeSeconds: number;
}

export interface EmulatorInfo {
  id: ConsolePlatform;
  name: string;
  emulatorName: string;
  description: string;
  supportedExtensions: string[];
  installed: boolean;
  version: string | null;
  executablePath: string | null;
  installDir: string;
  sourceRepo: string;
  lastChecked: string | null;
}

export interface VcRedistStatus {
  installed: boolean;
  version: string | null;
  details: string;
  downloadUrl: string;
}

export interface EmulatorInstallProgress {
  target: ConsolePlatform | 'vcredist' | 'all';
  stage: 'checking' | 'downloading' | 'extracting' | 'configuring' | 'complete' | 'error';
  percent: number;
  message: string;
  downloadedMB?: number;
  totalMB?: number;
}

export interface GameRom {
  id: string;
  title: string;
  platform: ConsolePlatform;
  filePath: string;
  fileName: string;
  extension: string;
  sizeBytes: number;
  coverPath: string | null;
  lastPlayed: string | null;
  playCount: number;
  playTimeMinutes: number;
}

export interface MediaFile {
  id: string;
  title: string;
  filePath: string;
  fileName: string;
  extension: string;
  sizeBytes: number;
  lastWatched: string | null;
  resumePositionSeconds: number;
  durationSeconds: number;
}

export interface StreamBookmark {
  id: string;
  name: string;
  url: string;
  category: 'Movies & TV' | 'Live Sports' | 'Streams' | 'Custom';
  accentColor: string;
}

export interface ControllerMapping {
  confirm: string;
  back: string;
  prevTab: string;
  nextTab: string;
  quickMenu: string;
  virtualCursorToggle: string;
  deadzone: number;
}

export interface AppSettings {
  romDirectories: Record<ConsolePlatform, string>;
  mediaDirectories: string[];
  weatherAutoDetect: boolean;
  weatherCity: string;
  weatherUnit: 'C' | 'F';
  themeAccent: ThemeAccent;
  adBlockEnabled: boolean;
  fullscreenOnLaunch: boolean;
  controllerMapping: ControllerMapping;
}

export interface AppDataSnapshot {
  settings: AppSettings;
  games: GameRom[];
  media: MediaFile[];
  bookmarks: StreamBookmark[];
}

export interface GameLaunchResult {
  success: boolean;
  message: string;
  gameId?: string;
}

export interface ElectronAPI {
  window: {
    minimize: () => Promise<void>;
    maximizeToggle: () => Promise<boolean>;
    close: () => Promise<void>;
    isMaximized: () => Promise<boolean>;
    setFullscreen: (flag: boolean) => Promise<boolean>;
    onMaximizedChange: (cb: (isMaximized: boolean) => void) => () => void;
  };
  system: {
    getTelemetry: () => Promise<SystemTelemetry>;
    subscribeTelemetry: (cb: (data: SystemTelemetry) => void) => () => void;
  };
  emulators: {
    getStatuses: () => Promise<{ emulators: EmulatorInfo[]; vcRedist: VcRedistStatus }>;
    installOne: (platform: ConsolePlatform) => Promise<{ success: boolean; message: string }>;
    installAll: () => Promise<{ success: boolean; message: string }>;
    installVcRedist: () => Promise<{ success: boolean; message: string }>;
    openRuntimesFolder: () => Promise<void>;
    onProgress: (cb: (progress: EmulatorInstallProgress) => void) => () => void;
  };
  library: {
    getSnapshot: () => Promise<AppDataSnapshot>;
    scanRoms: (platform?: ConsolePlatform) => Promise<GameRom[]>;
    launchGame: (gameId: string) => Promise<GameLaunchResult>;
    onGameExited: (cb: (info: { gameId: string; code: number | null }) => void) => () => void;
    pickFolder: (title?: string) => Promise<string | null>;
    pickMediaFile: () => Promise<MediaFile | null>;
    pickSubtitleFile: () => Promise<{ fileName: string; content: string } | null>;
    scanMedia: () => Promise<MediaFile[]>;
    updateMediaProgress: (mediaId: string, positionSeconds: number, durationSeconds: number) => Promise<void>;
    saveSettings: (partial: Partial<AppSettings>) => Promise<AppSettings>;
    saveBookmarks: (bookmarks: StreamBookmark[]) => Promise<StreamBookmark[]>;
  };
  stream: {
    setAdBlockEnabled: (enabled: boolean) => Promise<boolean>;
    getBlockedCount: () => Promise<number>;
    onBlockedCount: (cb: (count: number) => void) => () => void;
  };
  app: {
    getVersion: () => Promise<string>;
    getPaths: () => Promise<{ runtimesDir: string; userDataDir: string; appDir: string }>;
  };
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}
