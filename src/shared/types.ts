export type NavTab =
  | 'home'
  | 'vault'
  | 'media'
  | 'stream'
  | 'games'
  | 'mobile'
  | 'setup'
  | 'settings';

export type ConsolePlatform = 'ps2' | 'ps1' | 'gamecube' | 'atari' | 'xbox';

export type MediaRuntimeId = 'ffmpeg' | 'mpv';

export type XboxSystemFileKind = 'mcpx' | 'bios' | 'hdd';

export interface XboxSystemFileState {
  path: string | null;
  ready: boolean;
}

export interface XboxSystemStatus {
  executableReady: boolean;
  configPath: string;
  mcpx: XboxSystemFileState;
  bios: XboxSystemFileState;
  hdd: XboxSystemFileState;
  ready: boolean;
}

export interface ConsoleBiosStatus {
  ps1Ready: boolean;
  ps2Ready: boolean;
  ps1Dir: string | null;
  ps2Dir: string | null;
}

export type InstallTarget = ConsolePlatform | MediaRuntimeId | 'vcredist' | 'controllerdb' | 'all';

export type ThemeAccent =
  | 'console-ice'
  | 'ps-cobalt'
  | 'xbox-emerald'
  | 'crimson-cinema'
  | 'amber-gold'
  | 'violet-pulse'
  | 'rose-quartz'
  | 'arctic-mint'
  | 'dynamic-aurora'
  | 'dynamic-prism'
  | 'dynamic-sunset';

export type FocusGlowIntensity = 'subtle' | 'balanced' | 'vivid';

export type TileDensity = 'cozy' | 'balanced' | 'spacious';

export type FocusScalePop = 'none' | 'subtle' | 'console';

export type TileTitlesMode = 'always' | 'on-focus' | 'minimal';

export type TopBarStyle = 'floating' | 'full-width' | 'minimal';

export type TileCornerStyle = 'sharp' | 'rounded' | 'pill-soft';

export type CornerRadiusStyle = 'sharp' | 'console' | 'soft';

export type GlassReflectionStyle = 'off' | 'subtle' | 'crisp';

export type UiProfileId =
  | 'ps3-crystal-glass'
  | 'cosmic-observatory'
  | 'oled-pure-cinema'
  | 'xbox-one-dashboard'
  | 'brushed-studio-matte'
  | 'neon-prism-arcade';

export type GlassSurfaceStyle = 'minimal' | 'smoked' | 'deep-frost';

export type SurfaceMaterial =
  | 'matte-obsidian'
  | 'brushed-carbon'
  | 'ceramic-slate'
  | 'oled-contrast'
  | 'ps3-clear-glass'
  | 'smoked-glass';

export type ShadowDepthIntensity = 'subtle' | 'console' | 'dramatic';

export type TileBorderStyle = 'clean' | 'luminous' | 'beveled';

export type UiScaleMode = 'compact' | 'tv-10ft' | 'tv-xl';

export type AnimationIntensity = 'full' | 'reduced' | 'instant';

export type ClockFormat = '12h' | '24h';

export type HardwareTierId = 'low-spec' | 'balanced-1030' | 'mid-range' | 'high-end';

export type HardwareProfileId = 'auto' | HardwareTierId;

export interface HardwareProfilePreset {
  id: HardwareTierId;
  label: string;
  shortLabel: string;
  targetHardware: string;
  summary: string;
  xemuSurfaceScale: number;
  xemuVsync: boolean;
  ffmpegPreset: 'ultrafast' | 'veryfast' | 'fast';
  ffmpegCrf: number;
  preferHardwareEncode: boolean;
  recommendedAnimationIntensity: AnimationIntensity;
  recommendedBlur: number;
  particleBudget: number;
}

export interface DetectedHardwareReport {
  cpuBrand: string;
  cpuPhysicalCores: number;
  cpuLogicalCores: number;
  cpuSpeedGHz: number;
  gpuModel: string;
  gpuVendor: 'nvidia' | 'amd' | 'intel' | 'unknown';
  gpuVramMB: number;
  gpuIsIntegrated: boolean;
  ramTotalGB: number;
  recommendedTier: HardwareTierId;
  recommendedHwEncoder: string;
  score: number;
  expectations: {
    uiAndAnimations: string;
    media4kAndHdr: string;
    retroAtariPs1: string;
    retroGcPs2: string;
    retroXbox: string;
  };
}

export type MobileLauncherKind =
  | 'web'
  | 'google-play-games'
  | 'bluestacks'
  | 'ldplayer'
  | 'adb'
  | 'custom-exe';

export type MobileLauncherId = 'google-play-games' | 'bluestacks' | 'ldplayer' | 'adb';

export interface MobileGameEntry {
  id: string;
  title: string;
  target: string;
  kind: MobileLauncherKind;
  category: string;
  accentColor: string;
  notes?: string;
  useMobileViewport?: boolean;
  showOnHome?: boolean;
  lastPlayed?: string;
}

export interface DetectedMobileLauncher {
  id: MobileLauncherId;
  name: string;
  installed: boolean;
  executablePath: string | null;
}

export interface MobileGamesSettings {
  preferMobileViewport: boolean;
  defaultLauncherKind: MobileLauncherKind;
  customLauncherPaths: Partial<Record<MobileLauncherId, string>>;
  entries: MobileGameEntry[];
}

export type CyberWallpaperId =
  | 'cyber-neon-citadel'
  | 'cyber-orbital-station'
  | 'cyber-horizon'
  | 'cyber-nebula-spire'
  | 'cyber-holo-skyline'
  | 'cyber-quantum-monolith';

export type SolarSystemId = 'sol' | 'trappist-1' | 'alpha-centauri' | 'kepler-186';

export type BackgroundPreset =
  | 'solar-system'
  | 'silk-ribbons'
  | 'space-starfield'
  | 'synthwave-grid'
  | 'aurora-borealis'
  | 'floating-bokeh'
  | 'constellations'
  | 'obsidian-minimal'
  | CyberWallpaperId
  | 'custom';

export type BuiltInMusicTrackId =
  | 'morning-horizon'
  | 'starlight-lounge'
  | 'sunny-courtyard'
  | 'blockworld-dawn'
  | 'quiet-meadow'
  | 'pixel-hearth'
  | 'cloudy-overworld'
  | 'lantern-valley'
  | 'nebula-drift'
  | 'velvet-horizon'
  | 'pure-432-sanctuary';

export type MusicSourceMode = 'built-in' | 'custom-library';

export interface MusicTrackItem {
  id: string;
  title: string;
  filePath: string;
}

export interface MusicLibrarySettings {
  sourceMode: MusicSourceMode;
  builtInTrack: BuiltInMusicTrackId;
  cycleMenuMusic: boolean;
  folderPath: string | null;
  tracks: MusicTrackItem[];
  activeCustomTrackId: string | null;
  shuffle: boolean;
  loop: boolean;
}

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
  hardwareReport?: DetectedHardwareReport;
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
  controllerConfigured?: boolean;
}

export interface MediaRuntimeInfo {
  id: MediaRuntimeId;
  name: string;
  description: string;
  installed: boolean;
  version: string | null;
  executablePath: string | null;
  installDir: string;
  sourceRepo: string;
}

export interface VcRedistStatus {
  installed: boolean;
  version: string | null;
  details: string;
  downloadUrl: string;
}

export interface ControllerDbStatus {
  installed: boolean;
  mappingCount: number;
  path: string;
  lastUpdated: string | null;
}

export interface EmulatorInstallProgress {
  target: InstallTarget;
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

export interface MediaAudioTrack {
  index: number;
  streamIndex: number;
  codec: string;
  language: string;
  title: string;
  channels: number;
}

export interface MediaSubtitleTrack {
  index: number;
  streamIndex: number;
  codec: string;
  language: string;
  title: string;
}

export interface MediaProbeInfo {
  filePath: string;
  durationSeconds: number;
  width: number;
  height: number;
  videoCodec: string;
  needsTranscode: boolean;
  hasFfmpeg: boolean;
  hasMpv: boolean;
  hwVideoEncoder?: string | null;
  streamServerPort: number | null;
  audioTracks: MediaAudioTrack[];
  subtitleTracks: MediaSubtitleTrack[];
}

export interface StreamBookmark {
  id: string;
  name: string;
  url: string;
  category: 'Movies & TV' | 'Live Sports' | 'Streams' | 'Custom';
  accentColor: string;
  iconKey?: 'netflix' | 'youtube' | 'prime' | 'disney' | 'twitch' | 'pluto' | 'tubi' | 'plex' | 'custom';
  showOnHome?: boolean;
  preferTvUserAgent?: boolean;
}

export type VirtualCursorSize = 'small' | 'medium' | 'large' | 'tv-xl';

export type VirtualCursorGlow = 'subtle' | 'balanced' | 'vivid';

export type VirtualCursorStyle =
  | 'console-ring'
  | 'modern-pointer'
  | 'precision-dot'
  | 'luminous-halo';

export interface VirtualCursorSettings {
  size: VirtualCursorSize;
  glow: VirtualCursorGlow;
  style: VirtualCursorStyle;
  showShortcutGuide?: boolean;
  hasSeenCursorDrawerHint?: boolean;
}

export type MinimalUiTheme = 'dark' | 'light';

export interface MediaWebSiteSettings {
  enabled: boolean;
  title: string;
  url: string;
  preferTvUserAgent: boolean;
}

export type ActiveInputDevice = 'gamepad' | 'keyboard' | 'mouse';

export type WindowMode = 'fullscreen' | 'borderless' | 'windowed';

export type OnScreenKeyboardStyleMode =
  | 'ui-default'
  | 'xbox-dark'
  | 'crystal-glass'
  | 'oled-black'
  | 'high-contrast';

export type OnScreenKeyboardSize = 'compact' | 'standard' | 'large';

export type OnScreenKeyboardLayout = 'qwerty-console' | 'compact-grid';

export interface OnScreenKeyboardSettings {
  enabled: boolean;
  autoOpenOnControllerInput: boolean;
  styleMode: OnScreenKeyboardStyleMode;
  size: OnScreenKeyboardSize;
  layout: OnScreenKeyboardLayout;
  opacity: number;
  showQuickHints: boolean;
}

export interface FullscreenSettings {
  windowMode: WindowMode;
  launchInFullscreen: boolean;
  autoHideCursor: boolean;
  hideBarsInFullscreen: boolean;
  keepScreenAwake: boolean;
}

export interface ControllerMapping {
  confirm: string;
  back: string;
  prevTab: string;
  nextTab: string;
  quickSearch: string;
  quickMenu: string;
  virtualCursorToggle: string;
  deadzone: number;
}

export interface AppSettings {
  romDirectories: Record<ConsolePlatform, string>;
  mediaDirectories: string[];
  ps1BiosDir: string;
  ps2BiosDir: string;
  hardwareProfile: HardwareProfileId;
  weatherAutoDetect: boolean;
  weatherCity: string;
  weatherUnit: 'C' | 'F';
  themeAccent: ThemeAccent;
  focusGlow: FocusGlowIntensity;
  focusGlowStrength: number;
  tileCorners: TileCornerStyle;
  cornerRadius: CornerRadiusStyle;
  panelOpacity: number;
  glassReflection: GlassReflectionStyle;
  tileDensity: TileDensity;
  focusScalePop: FocusScalePop;
  tileTitlesMode: TileTitlesMode;
  topBarStyle: TopBarStyle;
  glassStyle: GlassSurfaceStyle;
  surfaceMaterial: SurfaceMaterial;
  shadowDepth: ShadowDepthIntensity;
  tileBorderStyle: TileBorderStyle;
  ps3GlassMode: boolean;
  uiScale: UiScaleMode;
  showWeatherWidget: boolean;
  clockFormat: ClockFormat;
  adBlockEnabled: boolean;
  fullscreenOnLaunch: boolean;
  autoConfigureControllers: boolean;
  preferExternalMpv: boolean;
  backgroundPreset: BackgroundPreset;
  solarSystemId: SolarSystemId;
  showSolarOrbitTrackers: boolean;
  customWallpaperPath: string | null;
  customWallpaperType: 'image' | 'video' | null;
  backgroundBlur: number;
  backgroundGlow: number;
  animationIntensity: AnimationIntensity;
  uiSoundsEnabled: boolean;
  ambientAudioEnabled: boolean;
  audioVolume: number;
  musicFadeDurationSec: number;
  showSplashScreen: boolean;
  classicUiMode: boolean;
  xboxOneUiMode: boolean;
  minimalUiMode: boolean;
  minimalUiTheme: MinimalUiTheme;
  controllerMapping: ControllerMapping;
  virtualCursor: VirtualCursorSettings;
  onScreenKeyboard: OnScreenKeyboardSettings;
  mediaWebSite: MediaWebSiteSettings;
  fullscreenSettings: FullscreenSettings;
  musicLibrary: MusicLibrarySettings;
  mobileGames: MobileGamesSettings;
  xboxMcpxPath: string;
  xboxBiosPath: string;
  xboxHddPath: string;
  gitRepoPath?: string;
}

export type ProfileAvatarId =
  | 'nebula-prism'
  | 'emerald-crest'
  | 'crimson-visor'
  | 'amber-spark'
  | 'violet-orbit'
  | 'arctic-wave';

export interface UserProfile {
  id: string;
  name: string;
  avatarId: ProfileAvatarId;
  customAvatarPath?: string | null;
  createdAt: string;
  lastUsedAt: string;
}

export interface ProfilesSnapshot {
  profiles: UserProfile[];
  activeProfileId: string;
  activePartition: string;
  activeSavesDir: string;
  maxProfiles: number;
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

export interface FlushMissingRomsResult {
  removedCount: number;
  remainingCount: number;
  games: GameRom[];
}

export interface RomDownloadProgress {
  downloadId: string;
  platform: ConsolePlatform;
  fileName: string;
  status: 'starting' | 'downloading' | 'complete' | 'cancelled' | 'error';
  percent: number;
  downloadedBytes: number;
  totalBytes: number;
  message: string;
  savedPath?: string;
}

export interface CoverUpdateProgress {
  status: 'running' | 'complete' | 'error';
  current: number;
  total: number;
  updatedCount: number;
  currentTitle?: string;
  message: string;
}

export interface RunningGameSession {
  gameId: string;
  pid: number;
  gameTitle: string;
  platform: ConsolePlatform;
  emulatorName: string;
  startedAt: number;
  minimized: boolean;
}

export type GitUpdateStage =
  | 'checking'
  | 'fetching'
  | 'pulling'
  | 'installing'
  | 'building'
  | 'done'
  | 'error';

export interface GitUpdateStatus {
  isGitRepo: boolean;
  repoPath: string | null;
  branch: string | null;
  currentCommit: string | null;
  currentCommitMessage: string | null;
  remoteUrl: string | null;
  behindCount: number;
  aheadCount: number;
  hasLocalChanges: boolean;
  gitAvailable: boolean;
  lastCheckedAt: string | null;
  error?: string;
}

export interface GitUpdateProgress {
  stage: GitUpdateStage;
  message: string;
  logLine?: string;
}

export interface UiProfilePreset {
  id: UiProfileId;
  name: string;
  badge: string;
  description: string;
  preview: string;
  accentDot: string;
  settings: Partial<AppSettings>;
}

export interface ElectronAPI {
  window: {
    minimize: () => Promise<void>;
    maximizeToggle: () => Promise<boolean>;
    close: () => Promise<void>;
    isMaximized: () => Promise<boolean>;
    isFullscreen: () => Promise<boolean>;
    setFullscreen: (flag: boolean) => Promise<boolean>;
    toggleFullscreen: () => Promise<boolean>;
    getWindowMode: () => Promise<WindowMode>;
    setWindowMode: (
      mode: WindowMode,
      resumeContext?: { activeTab?: NavTab; guideMenuOpen?: boolean }
    ) => Promise<WindowMode>;
    consumeResumeState: () => Promise<{ activeTab?: NavTab; guideMenuOpen?: boolean } | null>;
    getCursorPosition: () => Promise<{ x: number; y: number; inside: boolean }>;
    setVirtualCursorActive: (active: boolean) => Promise<void>;
    setCursorAutoHidden: (hidden: boolean) => Promise<void>;
    onPhysicalMouseActivity: (cb: (pos: { x: number; y: number }) => void) => () => void;
    onWindowModeChange: (cb: (mode: WindowMode) => void) => () => void;
    onMaximizedChange: (cb: (isMaximized: boolean) => void) => () => void;
    onFullscreenChange: (cb: (isFullscreen: boolean) => void) => () => void;
    onExitFullscreenShortcut: (cb: () => void) => () => void;
  };
  system: {
    getTelemetry: () => Promise<SystemTelemetry>;
    subscribeTelemetry: (cb: (data: SystemTelemetry) => void) => () => void;
  };
  emulators: {
    getStatuses: () => Promise<{
      emulators: EmulatorInfo[];
      mediaRuntimes: MediaRuntimeInfo[];
      vcRedist: VcRedistStatus;
      controllerDb: ControllerDbStatus;
      xbox: XboxSystemStatus;
      bios?: ConsoleBiosStatus;
    }>;
    installOne: (platform: ConsolePlatform) => Promise<{ success: boolean; message: string }>;
    importXboxSystemFile: (
      kind: XboxSystemFileKind
    ) => Promise<{ success: boolean; message: string }>;
    applyXboxConfig: (connectedIds?: string[]) => Promise<{ success: boolean; message: string }>;
    installMediaRuntime: (runtime: MediaRuntimeId) => Promise<{ success: boolean; message: string }>;
    installAll: () => Promise<{ success: boolean; message: string }>;
    installVcRedist: () => Promise<{ success: boolean; message: string }>;
    syncControllerDb: (connectedIds?: string[]) => Promise<{ success: boolean; message: string }>;
    openRuntimesFolder: () => Promise<void>;
    onProgress: (cb: (progress: EmulatorInstallProgress) => void) => () => void;
  };
  library: {
    getSnapshot: () => Promise<AppDataSnapshot>;
    scanRoms: (platform?: ConsolePlatform) => Promise<GameRom[]>;
    flushMissingRoms: () => Promise<FlushMissingRomsResult>;
    launchGame: (gameId: string, connectedControllerIds?: string[]) => Promise<GameLaunchResult>;
    onGameExited: (cb: (info: { gameId: string; code: number | null }) => void) => () => void;
    onGameStarted: (cb: (session: RunningGameSession) => void) => () => void;
    onGlobalGuideTrigger: (cb: () => void) => () => void;
    getRunningGame: () => Promise<RunningGameSession | null>;
    resumeRunningGame: () => Promise<{ success: boolean; message: string }>;
    minimizeRunningGame: () => Promise<{ success: boolean; message: string }>;
    closeRunningGame: () => Promise<{ success: boolean; message: string }>;
    focusAppForGuide: () => Promise<boolean>;
    clearGuideTopmost: () => Promise<void>;
    downloadRom: (
      platform: ConsolePlatform,
      url: string
    ) => Promise<{ success: boolean; message: string; savedPath?: string; games?: GameRom[] }>;
    cancelRomDownload: () => Promise<boolean>;
    onRomDownloadProgress: (cb: (progress: RomDownloadProgress) => void) => () => void;
    updateGameCovers: () => Promise<{
      success: boolean;
      updatedCount: number;
      total: number;
      games: GameRom[];
      message: string;
    }>;
    onCoverUpdateProgress: (cb: (progress: CoverUpdateProgress) => void) => () => void;
    pickFolder: (title?: string) => Promise<string | null>;
    pickMediaFile: () => Promise<MediaFile | null>;
    pickSubtitleFile: () => Promise<{ fileName: string; content: string } | null>;
    pickWallpaperFile: () => Promise<{ path: string; type: 'image' | 'video' } | null>;
    pickMusicFiles: () => Promise<MusicTrackItem[]>;
    pickMusicFolder: () => Promise<{ folderPath: string; tracks: MusicTrackItem[] } | null>;
    scanMedia: () => Promise<MediaFile[]>;
    clearMedia: () => Promise<MediaFile[]>;
    updateMediaProgress: (mediaId: string, positionSeconds: number, durationSeconds: number) => Promise<void>;
    saveSettings: (partial: Partial<AppSettings>) => Promise<AppSettings>;
    saveBookmarks: (bookmarks: StreamBookmark[]) => Promise<StreamBookmark[]>;
  };
  mediaEngine: {
    probe: (filePath: string) => Promise<MediaProbeInfo>;
    getStreamUrl: (
      filePath: string,
      audioStreamIndex: number,
      startSeconds?: number
    ) => Promise<string>;
    extractSubtitleVtt: (filePath: string, subtitleStreamIndex: number) => Promise<string | null>;
    getThumbnailAt: (filePath: string, seconds: number) => Promise<string | null>;
    launchMpvExternal: (filePath: string, startSeconds?: number) => Promise<{ success: boolean; message: string }>;
  };
  stream: {
    setAdBlockEnabled: (enabled: boolean) => Promise<boolean>;
    getBlockedCount: () => Promise<number>;
    onBlockedCount: (cb: (count: number) => void) => () => void;
    openExternalUrl: (url: string) => Promise<boolean>;
  };
  app: {
    getVersion: () => Promise<string>;
    getPaths: () => Promise<{
      runtimesDir: string;
      userDataDir: string;
      appDir: string;
      activeProfileSavesDir?: string;
    }>;
  };
  profiles: {
    list: () => Promise<ProfilesSnapshot>;
    select: (
      profileId: string
    ) => Promise<{ profiles: ProfilesSnapshot; snapshot: AppDataSnapshot }>;
    create: (input: { name: string; avatarId: ProfileAvatarId }) => Promise<ProfilesSnapshot>;
    update: (
      profileId: string,
      patch: { name?: string; avatarId?: ProfileAvatarId; customAvatarPath?: string | null }
    ) => Promise<ProfilesSnapshot>;
    delete: (profileId: string) => Promise<ProfilesSnapshot>;
    pickAvatar: (profileId: string) => Promise<ProfilesSnapshot>;
  };
  gitUpdate: {
    getStatus: (repoPath?: string) => Promise<GitUpdateStatus>;
    checkForUpdates: (repoPath?: string) => Promise<GitUpdateStatus>;
    pullAndBuild: (
      repoPath?: string,
      options?: { installDeps?: boolean; rebuild?: boolean; relaunch?: boolean }
    ) => Promise<{ success: boolean; message: string; status: GitUpdateStatus }>;
    selectRepoFolder: () => Promise<string | null>;
    onProgress: (cb: (progress: GitUpdateProgress) => void) => () => void;
  };
  mobileGames: {
    detectLaunchers: () => Promise<DetectedMobileLauncher[]>;
    pickExecutable: (title?: string) => Promise<string | null>;
    launchEntry: (entryId: string) => Promise<{ success: boolean; message: string }>;
    launchPortalLauncher: (launcherId: MobileLauncherId) => Promise<{ success: boolean; message: string }>;
    onLauncherExited: (cb: (info: { entryId: string; code: number | null }) => void) => () => void;
  };
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}
