import {
  AppSettings,
  ControllerMapping,
  FullscreenSettings,
  HardwareProfileId,
  HardwareProfilePreset,
  HardwareTierId,
  MediaWebSiteSettings,
  MusicLibrarySettings,
  VirtualCursorSettings,
} from './types';

export const DEFAULT_HARDWARE_TIER: HardwareTierId = 'balanced-1030';
export const DEFAULT_HARDWARE_PROFILE: HardwareProfileId = 'auto';

export const HARDWARE_PROFILES: Record<HardwareTierId, HardwareProfilePreset> = {
  'low-spec': {
    id: 'low-spec',
    label: 'Entry / Integrated',
    shortLabel: 'Entry',
    targetHardware: 'Integrated Graphics · 4–8 GB RAM',
    summary:
      'Prioritizes locked frame pacing and minimal VRAM/CPU load: 1x native Xbox scaling, fastest FFmpeg preset, reduced UI blur, and low particle density.',
    xemuSurfaceScale: 1,
    xemuVsync: true,
    ffmpegPreset: 'ultrafast',
    ffmpegCrf: 24,
    preferHardwareEncode: true,
    recommendedAnimationIntensity: 'reduced',
    recommendedBlur: 6,
    particleBudget: 0.35,
  },
  'balanced-1030': {
    id: 'balanced-1030',
    label: 'Balanced Living-Room',
    shortLabel: 'Balanced',
    targetHardware: 'Entry Discrete GPU (2–4 GB VRAM) · 8–16 GB RAM',
    summary:
      'Balanced 60 FPS console experience: 1x xemu scale to protect 2–4 GB VRAM, smooth ultrafast CRF 20 FFmpeg transcoding, smoked glass, and medium canvas density.',
    xemuSurfaceScale: 1,
    xemuVsync: true,
    ffmpegPreset: 'ultrafast',
    ffmpegCrf: 20,
    preferHardwareEncode: true,
    recommendedAnimationIntensity: 'full',
    recommendedBlur: 14,
    particleBudget: 0.65,
  },
  'mid-range': {
    id: 'mid-range',
    label: 'Mid-Range Gaming',
    shortLabel: 'Mid-Range',
    targetHardware: 'Mid-Range dGPU (4–6 GB VRAM) · 16 GB RAM',
    summary:
      'Crisp upscaled visuals: 2x xemu internal resolution, veryfast CRF 19 FFmpeg transcoding, deep glass translucency, and rich 60 FPS background effects.',
    xemuSurfaceScale: 2,
    xemuVsync: true,
    ffmpegPreset: 'veryfast',
    ffmpegCrf: 19,
    preferHardwareEncode: true,
    recommendedAnimationIntensity: 'full',
    recommendedBlur: 18,
    particleBudget: 0.85,
  },
  'high-end': {
    id: 'high-end',
    label: 'High-End 4K',
    shortLabel: 'High-End 4K',
    targetHardware: 'High-End dGPU (8 GB+ VRAM) · 16 GB+ RAM',
    summary:
      'Maximum 4K fidelity: 2x xemu scaling, high-quality FFmpeg CRF 18 hardware/software encoding, full frost blur, and 100% particle & shader richness.',
    xemuSurfaceScale: 2,
    xemuVsync: true,
    ffmpegPreset: 'veryfast',
    ffmpegCrf: 18,
    preferHardwareEncode: true,
    recommendedAnimationIntensity: 'full',
    recommendedBlur: 22,
    particleBudget: 1,
  },
};

export const HARDWARE_TIER_ORDER: HardwareTierId[] = [
  'low-spec',
  'balanced-1030',
  'mid-range',
  'high-end',
];

export function resolveEffectiveHardwareTier(
  profileId: HardwareProfileId | undefined,
  detectedTier?: HardwareTierId | null
): HardwareTierId {
  if (!profileId || profileId === 'auto') {
    return detectedTier && detectedTier in HARDWARE_PROFILES
      ? detectedTier
      : DEFAULT_HARDWARE_TIER;
  }
  return profileId in HARDWARE_PROFILES ? profileId : DEFAULT_HARDWARE_TIER;
}

export const DEFAULT_CONTROLLER_MAPPING: ControllerMapping = {
  confirm: 'A / Cross',
  back: 'B / Circle',
  prevTab: 'LB / L1',
  nextTab: 'RB / R1',
  quickSearch: 'Y / Triangle',
  quickMenu: 'Menu / Start',
  virtualCursorToggle: 'L3 + R3',
  deadzone: 0.25,
};

export const DEFAULT_VIRTUAL_CURSOR_SETTINGS: VirtualCursorSettings = {
  size: 'large',
  glow: 'balanced',
  style: 'console-ring',
};

export const DEFAULT_MEDIA_WEB_SITE: MediaWebSiteSettings = {
  enabled: true,
  title: 'Web Media',
  url: '',
  preferTvUserAgent: false,
};

export const DEFAULT_FULLSCREEN_SETTINGS: FullscreenSettings = {
  launchInFullscreen: false,
  autoHideCursor: true,
  hideBarsInFullscreen: false,
  keepScreenAwake: true,
};

export const DEFAULT_MUSIC_LIBRARY_SETTINGS: MusicLibrarySettings = {
  sourceMode: 'built-in',
  builtInTrack: 'morning-horizon',
  cycleMenuMusic: false,
  folderPath: null,
  tracks: [],
  activeCustomTrackId: null,
  shuffle: false,
  loop: true,
};

export const DEFAULT_APPEARANCE_SETTINGS: Pick<
  AppSettings,
  | 'themeAccent'
  | 'focusGlow'
  | 'focusGlowStrength'
  | 'tileCorners'
  | 'tileDensity'
  | 'focusScalePop'
  | 'tileTitlesMode'
  | 'topBarStyle'
  | 'glassStyle'
  | 'surfaceMaterial'
  | 'shadowDepth'
  | 'tileBorderStyle'
  | 'ps3GlassMode'
  | 'uiScale'
  | 'showWeatherWidget'
  | 'clockFormat'
  | 'showSplashScreen'
  | 'backgroundPreset'
  | 'solarSystemId'
  | 'showSolarOrbitTrackers'
  | 'customWallpaperPath'
  | 'customWallpaperType'
  | 'backgroundBlur'
  | 'backgroundGlow'
  | 'animationIntensity'
> = {
  themeAccent: 'console-ice',
  focusGlow: 'balanced',
  focusGlowStrength: 60,
  tileCorners: 'rounded',
  tileDensity: 'balanced',
  focusScalePop: 'console',
  tileTitlesMode: 'always',
  topBarStyle: 'full-width',
  glassStyle: 'smoked',
  surfaceMaterial: 'smoked-glass',
  shadowDepth: 'console',
  tileBorderStyle: 'beveled',
  ps3GlassMode: false,
  uiScale: 'tv-10ft',
  showWeatherWidget: true,
  clockFormat: '12h',
  showSplashScreen: true,
  backgroundPreset: 'silk-ribbons',
  solarSystemId: 'sol',
  showSolarOrbitTrackers: true,
  customWallpaperPath: null,
  customWallpaperType: null,
  backgroundBlur: HARDWARE_PROFILES[DEFAULT_HARDWARE_TIER].recommendedBlur,
  backgroundGlow: 65,
  animationIntensity: HARDWARE_PROFILES[DEFAULT_HARDWARE_TIER].recommendedAnimationIntensity,
};

export function createBaseAppSettings(overrides?: Partial<AppSettings>): AppSettings {
  return {
    romDirectories: {
      ps2: '',
      ps1: '',
      gamecube: '',
      atari: '',
      xbox: '',
      ...(overrides?.romDirectories ?? {}),
    },
    mediaDirectories: overrides?.mediaDirectories ?? [],
    ps1BiosDir: overrides?.ps1BiosDir ?? '',
    ps2BiosDir: overrides?.ps2BiosDir ?? '',
    hardwareProfile: overrides?.hardwareProfile ?? DEFAULT_HARDWARE_PROFILE,
    weatherAutoDetect: overrides?.weatherAutoDetect ?? true,
    weatherCity: overrides?.weatherCity ?? 'New York',
    weatherUnit: overrides?.weatherUnit ?? 'C',
    themeAccent: overrides?.themeAccent ?? DEFAULT_APPEARANCE_SETTINGS.themeAccent,
    focusGlow: overrides?.focusGlow ?? DEFAULT_APPEARANCE_SETTINGS.focusGlow,
    focusGlowStrength:
      overrides?.focusGlowStrength ?? DEFAULT_APPEARANCE_SETTINGS.focusGlowStrength,
    tileCorners: overrides?.tileCorners ?? DEFAULT_APPEARANCE_SETTINGS.tileCorners,
    tileDensity: overrides?.tileDensity ?? DEFAULT_APPEARANCE_SETTINGS.tileDensity,
    focusScalePop: overrides?.focusScalePop ?? DEFAULT_APPEARANCE_SETTINGS.focusScalePop,
    tileTitlesMode: overrides?.tileTitlesMode ?? DEFAULT_APPEARANCE_SETTINGS.tileTitlesMode,
    topBarStyle: overrides?.topBarStyle ?? DEFAULT_APPEARANCE_SETTINGS.topBarStyle,
    glassStyle: overrides?.glassStyle ?? DEFAULT_APPEARANCE_SETTINGS.glassStyle,
    surfaceMaterial: overrides?.surfaceMaterial ?? DEFAULT_APPEARANCE_SETTINGS.surfaceMaterial,
    shadowDepth: overrides?.shadowDepth ?? DEFAULT_APPEARANCE_SETTINGS.shadowDepth,
    tileBorderStyle: overrides?.tileBorderStyle ?? DEFAULT_APPEARANCE_SETTINGS.tileBorderStyle,
    ps3GlassMode: overrides?.ps3GlassMode ?? DEFAULT_APPEARANCE_SETTINGS.ps3GlassMode,
    uiScale: overrides?.uiScale ?? DEFAULT_APPEARANCE_SETTINGS.uiScale,
    showWeatherWidget:
      overrides?.showWeatherWidget ?? DEFAULT_APPEARANCE_SETTINGS.showWeatherWidget,
    clockFormat: overrides?.clockFormat ?? DEFAULT_APPEARANCE_SETTINGS.clockFormat,
    adBlockEnabled: overrides?.adBlockEnabled ?? true,
    fullscreenOnLaunch: overrides?.fullscreenOnLaunch ?? true,
    autoConfigureControllers: overrides?.autoConfigureControllers ?? true,
    preferExternalMpv: overrides?.preferExternalMpv ?? false,
    backgroundPreset: overrides?.backgroundPreset ?? DEFAULT_APPEARANCE_SETTINGS.backgroundPreset,
    solarSystemId: overrides?.solarSystemId ?? DEFAULT_APPEARANCE_SETTINGS.solarSystemId,
    showSolarOrbitTrackers:
      overrides?.showSolarOrbitTrackers ?? DEFAULT_APPEARANCE_SETTINGS.showSolarOrbitTrackers,
    customWallpaperPath:
      overrides?.customWallpaperPath ?? DEFAULT_APPEARANCE_SETTINGS.customWallpaperPath,
    customWallpaperType:
      overrides?.customWallpaperType ?? DEFAULT_APPEARANCE_SETTINGS.customWallpaperType,
    backgroundBlur: overrides?.backgroundBlur ?? DEFAULT_APPEARANCE_SETTINGS.backgroundBlur,
    backgroundGlow: overrides?.backgroundGlow ?? DEFAULT_APPEARANCE_SETTINGS.backgroundGlow,
    animationIntensity:
      overrides?.animationIntensity ?? DEFAULT_APPEARANCE_SETTINGS.animationIntensity,
    uiSoundsEnabled: overrides?.uiSoundsEnabled ?? true,
    ambientAudioEnabled: overrides?.ambientAudioEnabled ?? false,
    audioVolume: overrides?.audioVolume ?? 0.45,
    showSplashScreen: overrides?.showSplashScreen ?? DEFAULT_APPEARANCE_SETTINGS.showSplashScreen,
    classicUiMode: overrides?.classicUiMode ?? false,
    xboxOneUiMode:
      overrides?.classicUiMode === true ? false : overrides?.xboxOneUiMode ?? false,
    controllerMapping: {
      ...DEFAULT_CONTROLLER_MAPPING,
      ...(overrides?.controllerMapping ?? {}),
    },
    virtualCursor: {
      ...DEFAULT_VIRTUAL_CURSOR_SETTINGS,
      ...(overrides?.virtualCursor ?? {}),
    },
    mediaWebSite: {
      ...DEFAULT_MEDIA_WEB_SITE,
      ...(overrides?.mediaWebSite ?? {}),
    },
    fullscreenSettings: {
      ...DEFAULT_FULLSCREEN_SETTINGS,
      ...(overrides?.fullscreenSettings ?? {}),
    },
    musicLibrary: {
      ...DEFAULT_MUSIC_LIBRARY_SETTINGS,
      ...(overrides?.musicLibrary ?? {}),
      tracks: overrides?.musicLibrary?.tracks ?? DEFAULT_MUSIC_LIBRARY_SETTINGS.tracks,
    },
    xboxMcpxPath: overrides?.xboxMcpxPath ?? '',
    xboxBiosPath: overrides?.xboxBiosPath ?? '',
    xboxHddPath: overrides?.xboxHddPath ?? '',
  };
}
