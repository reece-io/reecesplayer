import {
  AppSettings,
  ControllerMapping,
  FullscreenSettings,
  HardwareProfileId,
  HardwareProfilePreset,
  HardwareTierId,
  MediaWebSiteSettings,
  MusicLibrarySettings,
  UiProfilePreset,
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
  | 'cornerRadius'
  | 'panelOpacity'
  | 'glassReflection'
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
  cornerRadius: 'console',
  panelOpacity: 62,
  glassReflection: 'subtle',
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
    cornerRadius: overrides?.cornerRadius ?? DEFAULT_APPEARANCE_SETTINGS.cornerRadius,
    panelOpacity: overrides?.panelOpacity ?? DEFAULT_APPEARANCE_SETTINGS.panelOpacity,
    glassReflection:
      overrides?.glassReflection ?? DEFAULT_APPEARANCE_SETTINGS.glassReflection,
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
    musicFadeDurationSec: overrides?.musicFadeDurationSec ?? 3.5,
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

export const UI_PROFILE_PRESETS: UiProfilePreset[] = [
  {
    id: 'ps3-crystal-glass',
    name: 'PS3 Crystal Glass',
    badge: 'Clear Glass',
    description:
      'Translucent architectural glass with crisp diagonal reflections over the Sol solar system.',
    preview:
      'linear-gradient(128deg, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0.06) 28%, rgba(56,189,248,0.22) 60%, #050a18 100%)',
    accentDot: '#38bdf8',
    settings: {
      surfaceMaterial: 'ps3-clear-glass',
      ps3GlassMode: true,
      themeAccent: 'console-ice',
      backgroundPreset: 'solar-system',
      solarSystemId: 'sol',
      glassReflection: 'crisp',
      shadowDepth: 'console',
      panelOpacity: 44,
      cornerRadius: 'console',
      tileCorners: 'rounded',
      tileBorderStyle: 'beveled',
      focusGlow: 'balanced',
      focusGlowStrength: 65,
      xboxOneUiMode: false,
      classicUiMode: false,
    },
  },
  {
    id: 'cosmic-observatory',
    name: 'Cosmic Observatory',
    badge: 'Space & Aurora',
    description:
      'Smoked dark glass, Dynamic Aurora theme, vivid focus halos, and TRAPPIST-1 with live orbit trackers.',
    preview:
      'radial-gradient(circle at 22% 52%, rgba(248,113,113,0.75) 0%, transparent 36%), linear-gradient(135deg, #06141a 0%, rgba(52,211,153,0.34) 48%, rgba(56,189,248,0.28) 100%)',
    accentDot: '#34d399',
    settings: {
      surfaceMaterial: 'smoked-glass',
      ps3GlassMode: false,
      themeAccent: 'dynamic-aurora',
      backgroundPreset: 'solar-system',
      solarSystemId: 'trappist-1',
      showSolarOrbitTrackers: true,
      focusGlow: 'vivid',
      focusGlowStrength: 95,
      shadowDepth: 'dramatic',
      panelOpacity: 52,
      glassReflection: 'subtle',
      cornerRadius: 'console',
      tileCorners: 'rounded',
      xboxOneUiMode: false,
      classicUiMode: false,
    },
  },
  {
    id: 'oled-pure-cinema',
    name: 'OLED Pure Cinema',
    badge: 'OLED Black',
    description:
      'True pitch-black OLED panels, Crimson Cinema accent, subtle halos, and focus-only titles.',
    preview:
      'radial-gradient(circle at 80% 30%, rgba(244,63,94,0.34) 0%, transparent 45%), linear-gradient(160deg, #000000 0%, #050508 100%)',
    accentDot: '#f43f5e',
    settings: {
      surfaceMaterial: 'oled-contrast',
      ps3GlassMode: false,
      themeAccent: 'crimson-cinema',
      backgroundPreset: 'obsidian-minimal',
      tileBorderStyle: 'luminous',
      focusGlow: 'subtle',
      focusGlowStrength: 30,
      tileTitlesMode: 'on-focus',
      shadowDepth: 'subtle',
      panelOpacity: 92,
      glassReflection: 'off',
      cornerRadius: 'console',
      tileCorners: 'rounded',
      xboxOneUiMode: false,
      classicUiMode: false,
    },
  },
  {
    id: 'xbox-one-dashboard',
    name: 'Xbox One Dashboard',
    badge: '1-to-1 Metro',
    description:
      'Authentic 1-to-1 Xbox One shell with sharp 2px charcoal tiles, Hero + 2x2 grid, and emerald rims.',
    preview:
      'linear-gradient(135deg, #107c10 0%, #171717 34%, #101010 100%)',
    accentDot: '#22c55e',
    settings: {
      xboxOneUiMode: true,
      classicUiMode: false,
      themeAccent: 'xbox-emerald',
      cornerRadius: 'sharp',
      tileCorners: 'sharp',
      surfaceMaterial: 'matte-obsidian',
      ps3GlassMode: false,
      tileBorderStyle: 'clean',
      shadowDepth: 'console',
      panelOpacity: 86,
      glassReflection: 'off',
      focusGlow: 'balanced',
      focusGlowStrength: 70,
    },
  },
  {
    id: 'brushed-studio-matte',
    name: 'Brushed Studio Matte',
    badge: 'Non-Glass',
    description:
      'Tactile brushed carbon hardware finish, Amber Gold highlights, beveled rims, and Cyber Citadel.',
    preview:
      'repeating-linear-gradient(135deg, rgba(255,255,255,0.08) 0 1px, transparent 1px 5px), linear-gradient(145deg, rgba(245,158,11,0.3) 0%, #141923 48%, #090c14 100%)',
    accentDot: '#f59e0b',
    settings: {
      surfaceMaterial: 'brushed-carbon',
      ps3GlassMode: false,
      themeAccent: 'amber-gold',
      backgroundPreset: 'cyber-neon-citadel',
      tileBorderStyle: 'beveled',
      shadowDepth: 'console',
      panelOpacity: 84,
      glassReflection: 'subtle',
      cornerRadius: 'console',
      tileCorners: 'rounded',
      xboxOneUiMode: false,
      classicUiMode: false,
    },
  },
  {
    id: 'neon-prism-arcade',
    name: 'Neon Prism Arcade',
    badge: 'Synthwave',
    description:
      'Dynamic Prism gradient theme, Synthwave grid horizon, crisp glass sheen, and spacious rails.',
    preview:
      'linear-gradient(145deg, rgba(56,189,248,0.45) 0%, rgba(168,85,247,0.45) 52%, rgba(251,113,133,0.4) 100%)',
    accentDot: '#c084fc',
    settings: {
      surfaceMaterial: 'smoked-glass',
      ps3GlassMode: false,
      themeAccent: 'dynamic-prism',
      backgroundPreset: 'synthwave-grid',
      focusGlow: 'vivid',
      focusGlowStrength: 95,
      tileDensity: 'spacious',
      panelOpacity: 56,
      glassReflection: 'crisp',
      cornerRadius: 'soft',
      tileCorners: 'pill-soft',
      xboxOneUiMode: false,
      classicUiMode: false,
    },
  },
];
