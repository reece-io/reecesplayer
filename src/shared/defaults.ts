import {
  AppSettings,
  ControllerMapping,
  HardwareProfileId,
  HardwareProfilePreset,
  VirtualCursorSettings,
} from './types';

export const DEFAULT_HARDWARE_PROFILE: HardwareProfileId = 'balanced-1030';

export const HARDWARE_PROFILES: Record<HardwareProfileId, HardwareProfilePreset> = {
  'low-spec': {
    id: 'low-spec',
    label: 'Low-Spec / iGPU',
    targetHardware: 'Integrated Graphics · 4–8 GB RAM',
    summary:
      'Prioritizes frame pacing and low memory overhead: 1x native Xbox scaling, fastest FFmpeg preset, and reduced UI motion.',
    xemuSurfaceScale: 1,
    xemuVsync: true,
    ffmpegPreset: 'ultrafast',
    ffmpegCrf: 24,
    preferHardwareEncode: true,
    recommendedAnimationIntensity: 'reduced',
    recommendedBlur: 8,
  },
  'balanced-1030': {
    id: 'balanced-1030',
    label: 'Balanced Living-Room',
    targetHardware: 'Ryzen 5 1600 + GT 1030 (2 GB VRAM)',
    summary:
      'Tuned for entry discrete GPUs with 2 GB VRAM: 1x xemu scale to avoid VRAM spills, smooth CPU transcode (ultrafast CRF 20), and moderate glass blur.',
    xemuSurfaceScale: 1,
    xemuVsync: true,
    ffmpegPreset: 'ultrafast',
    ffmpegCrf: 20,
    preferHardwareEncode: true,
    recommendedAnimationIntensity: 'full',
    recommendedBlur: 14,
  },
  'high-end': {
    id: 'high-end',
    label: 'High-End 4K',
    targetHardware: 'Modern dGPU (6 GB+ VRAM) · 16 GB+ RAM',
    summary:
      'Maximum fidelity: 2x xemu internal scaling, higher-quality FFmpeg transcoding (veryfast CRF 18), and full glass & motion effects.',
    xemuSurfaceScale: 2,
    xemuVsync: true,
    ffmpegPreset: 'veryfast',
    ffmpegCrf: 18,
    preferHardwareEncode: true,
    recommendedAnimationIntensity: 'full',
    recommendedBlur: 18,
  },
};

export const DEFAULT_CONTROLLER_MAPPING: ControllerMapping = {
  confirm: 'A / Cross',
  back: 'B / Circle',
  prevTab: 'LB / L1',
  nextTab: 'RB / R1',
  quickSearch: 'Y / Triangle',
  quickMenu: 'Start / Options',
  virtualCursorToggle: 'Start + Select / R3',
  deadzone: 0.25,
};

export const DEFAULT_VIRTUAL_CURSOR_SETTINGS: VirtualCursorSettings = {
  size: 'large',
  glow: 'balanced',
  style: 'console-ring',
};

export function createBaseAppSettings(overrides?: Partial<AppSettings>): AppSettings {
  const defaultProfile = HARDWARE_PROFILES[DEFAULT_HARDWARE_PROFILE];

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
    themeAccent: overrides?.themeAccent ?? 'cyan',
    adBlockEnabled: overrides?.adBlockEnabled ?? true,
    fullscreenOnLaunch: overrides?.fullscreenOnLaunch ?? true,
    autoConfigureControllers: overrides?.autoConfigureControllers ?? true,
    preferExternalMpv: overrides?.preferExternalMpv ?? false,
    backgroundPreset: overrides?.backgroundPreset ?? 'ps-wave',
    customWallpaperPath: overrides?.customWallpaperPath ?? null,
    customWallpaperType: overrides?.customWallpaperType ?? null,
    backgroundBlur: overrides?.backgroundBlur ?? defaultProfile.recommendedBlur,
    backgroundGlow: overrides?.backgroundGlow ?? 65,
    animationIntensity:
      overrides?.animationIntensity ?? defaultProfile.recommendedAnimationIntensity,
    uiSoundsEnabled: overrides?.uiSoundsEnabled ?? true,
    ambientAudioEnabled: overrides?.ambientAudioEnabled ?? false,
    audioVolume: overrides?.audioVolume ?? 0.45,
    classicUiMode: overrides?.classicUiMode ?? false,
    controllerMapping: {
      ...DEFAULT_CONTROLLER_MAPPING,
      ...(overrides?.controllerMapping ?? {}),
    },
    virtualCursor: {
      ...DEFAULT_VIRTUAL_CURSOR_SETTINGS,
      ...(overrides?.virtualCursor ?? {}),
    },
    xboxMcpxPath: overrides?.xboxMcpxPath ?? '',
    xboxBiosPath: overrides?.xboxBiosPath ?? '',
    xboxHddPath: overrides?.xboxHddPath ?? '',
  };
}
