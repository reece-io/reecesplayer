import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Clock,
  CloudSun,
  Compass,
  Cpu,
  Download,
  EyeOff,
  Film,
  FolderOpen,
  Gamepad2,
  Gauge,
  Gem,
  GitBranch,
  Globe,
  HardDrive,
  Headphones,
  Home,
  Image,
  Info,
  Keyboard,
  Layers,
  LayoutGrid,
  Loader2,
  Maximize2,
  Minimize2,
  Minus,
  Monitor,
  Moon,
  MousePointerClick,
  Music,
  Palette,
  Pencil,
  Pin,
  Play,
  Plus,
  Power,
  RefreshCw,
  Repeat,
  RotateCcw,
  Settings,
  Shield,
  ShieldOff,
  Shuffle,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Square,
  Sun,
  Terminal,
  Trash2,
  Tv,
  Volume2,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {
  AnimationIntensity,
  AppSettings,
  BuiltInMusicTrackId,
  ClockFormat,
  ConsoleBiosStatus,
  ConsolePlatform,
  CornerRadiusStyle,
  DetectedMobileLauncher,
  EmulatorInfo,
  EmulatorInstallProgress,
  FlushMissingRomsResult,
  FocusGlowIntensity,
  FocusScalePop,
  FullscreenSettings,
  GameRom,
  GitUpdateProgress,
  GitUpdateStatus,
  GlassReflectionStyle,
  HardwareProfileId,
  HardwareTierId,
  MinimalUiTheme,
  MobileGameEntry,
  MobileGamesSettings,
  MobileLauncherId,
  MobileLauncherKind,
  MusicLibrarySettings,
  NavTab,
  OnScreenKeyboardLayout,
  OnScreenKeyboardSize,
  OnScreenKeyboardStyleMode,
  ShadowDepthIntensity,
  StreamBookmark,
  SurfaceMaterial,
  ThemeAccent,
  TileBorderStyle,
  TileDensity,
  TileTitlesMode,
  TopBarStyle,
  UiProfilePreset,
  UiScaleMode,
  VirtualCursorGlow,
  VirtualCursorSize,
  VirtualCursorStyle,
  WindowMode,
  XboxSystemStatus,
} from '@shared/types';
import {
  DEFAULT_APPEARANCE_SETTINGS,
  DEFAULT_MOBILE_GAMES_SETTINGS,
  DEFAULT_MUSIC_LIBRARY_SETTINGS,
  DEFAULT_ON_SCREEN_KEYBOARD_SETTINGS,
  HARDWARE_PROFILES,
  HARDWARE_TIER_ORDER,
  UI_PROFILE_PRESETS,
} from '@shared/defaults';
import {
  focusFirstNavItemInContainer,
  GamepadLiveState,
  getConnectedControllerIds,
} from '../hooks/useGamepadNavigation';
import { useSystemStats } from '../hooks/useSystemStats';
import { AmbientMood, BUILT_IN_MUSIC_TRACKS, uiAudio } from '../utils/uiAudio';
import { CYBER_WALLPAPERS } from '../utils/cyberWallpapers';
import { SOLAR_SYSTEM_CATALOG } from '../components/SolarSystemBackground';
import { AnimatedHeading } from '../components/AnimatedHeading';
import { ConsoleSlider } from '../components/ConsoleSlider';
import { CrossfadeIcon } from '../components/CrossfadeIcon';
import { HoldConfirmButton } from '../components/HoldConfirmButton';
import { XboxButtonGlyph, XboxGlyphCombo, XboxGlyphType } from '../components/XboxButtonGlyph';
import { XboxSystemFilesCard } from '../components/XboxSystemFilesCard';
import { ControllerProfileSyncButton } from '../components/ControllerProfileSyncButton';

export type SettingsSectionId =
  | 'appearance'
  | 'audio'
  | 'quick-setup'
  | 'controller'
  | 'fullscreen'
  | 'libraries'
  | 'streaming'
  | 'mobile-games'
  | 'hardware'
  | 'system';

export type SettingsTargetId =
  | 'mobile-games-launchers'
  | 'mobile-games-entries'
  | 'minimal-ui'
  | 'ui-profiles'
  | 'accent-theme'
  | 'xbox-one-ui'
  | 'surface-material'
  | 'panel-opacity'
  | 'glass-reflection'
  | 'surface-depth'
  | 'background-engine'
  | 'solar-systems'
  | 'cyber-wallpapers'
  | 'ps3-glass'
  | 'glass-surface'
  | 'focus-glow'
  | 'tile-corners'
  | 'tile-density'
  | 'focus-scale'
  | 'tile-titles'
  | 'topbar-style'
  | 'ui-scale'
  | 'animation-intensity'
  | 'topbar-widgets'
  | 'reset-appearance'
  | 'quick-setup-wizard'
  | 'fullscreen-mode'
  | 'fullscreen-launch'
  | 'fullscreen-cursor'
  | 'fullscreen-bars'
  | 'fullscreen-awake'
  | 'detected-hardware'
  | 'hardware-profile'
  | 'performance-expectations'
  | 'ambient-synth'
  | 'music-soundtracks'
  | 'open-source-music'
  | 'ui-feedback-sounds'
  | 'master-volume'
  | 'music-fade-duration'
  | 'synth-mood-preview'
  | 'foley-audition'
  | 'virtual-cursor'
  | 'on-screen-keyboard'
  | 'stick-deadzone'
  | 'controller-profiles'
  | 'button-reference'
  | 'web-media-site'
  | 'local-media-dirs'
  | 'rom-directories'
  | 'playstation-bios'
  | 'xbox-system-files'
  | 'ad-shield'
  | 'streaming-sites'
  | 'classic-ui'
  | 'external-mpv'
  | 'weather-location'
  | 'about-app'
  | 'git-update'
  | 'power-window';

interface SettingsPageProps {
  settings: AppSettings;
  bookmarks: StreamBookmark[];
  effectiveHardwareTier: HardwareTierId;
  gamepadState: GamepadLiveState;
  xboxStatus: XboxSystemStatus | null;
  biosStatus?: ConsoleBiosStatus | null;
  emulators?: EmulatorInfo[];
  games?: GameRom[];
  installProgress?: EmulatorInstallProgress | null;
  scanningRoms?: boolean;
  indexedGamesCount: number;
  isFullscreen?: boolean;
  windowMode?: WindowMode;
  appVersion: string;
  reduceMotion?: boolean;
  initialSection?: SettingsSectionId | null;
  targetSettingId?: SettingsTargetId | null;
  embeddedSection?: SettingsSectionId | null;
  onConsumeInitialSection?: () => void;
  onConsumeTargetSetting?: () => void;
  onUpdateSettings: (partial: Partial<AppSettings>) => Promise<void>;
  onSaveBookmarks: (bookmarks: StreamBookmark[]) => Promise<void>;
  onToggleAdBlock: (enabled: boolean) => Promise<void>;
  onToggleFullscreen?: () => Promise<void> | void;
  onSetWindowMode?: (mode: WindowMode) => Promise<void> | void;
  onOpenTestKeyboard?: () => void;
  onFlushMissingRoms: () => Promise<FlushMissingRomsResult>;
  onScanRoms?: (platform?: ConsolePlatform) => Promise<void> | void;
  onRefreshStatuses: () => Promise<void>;
  onShowToast?: (type: 'info' | 'error', text: string) => void;
  registerBackHandler?: (handler: (() => boolean) | null) => void;
  onMinimizeWindow?: () => void;
  onExitApp?: () => void;
}

const STATIC_ACCENTS: Array<{ id: ThemeAccent; label: string; color: string; secondary: string }> =
  [
    { id: 'console-ice', label: 'Console Ice', color: '#38bdf8', secondary: '#e2e8f0' },
    { id: 'ps-cobalt', label: 'PlayStation Cobalt', color: '#3b82f6', secondary: '#818cf8' },
    { id: 'xbox-emerald', label: 'Xbox Emerald', color: '#22c55e', secondary: '#34d399' },
    { id: 'crimson-cinema', label: 'Crimson Cinema', color: '#f43f5e', secondary: '#fb7185' },
    { id: 'amber-gold', label: 'Amber Gold', color: '#f59e0b', secondary: '#fcd34d' },
    { id: 'violet-pulse', label: 'Violet Pulse', color: '#a855f7', secondary: '#818cf8' },
    { id: 'rose-quartz', label: 'Rose Quartz', color: '#fb7185', secondary: '#f472b6' },
    { id: 'arctic-mint', label: 'Arctic Mint', color: '#2dd4bf', secondary: '#67e8f9' },
  ];

const DYNAMIC_ACCENTS: Array<{
  id: ThemeAccent;
  label: string;
  desc: string;
  gradient: string;
}> = [
  {
    id: 'dynamic-aurora',
    label: 'Dynamic Aurora',
    desc: 'Drifts smoothly between emerald, ice cyan & soft violet',
    gradient: 'linear-gradient(135deg, #34d399 0%, #38bdf8 50%, #a78bfa 100%)',
  },
  {
    id: 'dynamic-prism',
    label: 'Dynamic Prism',
    desc: 'Cycles gently through sky blue, lavender & rose',
    gradient: 'linear-gradient(135deg, #38bdf8 0%, #c084fc 50%, #fb7185 100%)',
  },
  {
    id: 'dynamic-sunset',
    label: 'Dynamic Sunset',
    desc: 'Shifts warmly from amber gold to crimson & orchid',
    gradient: 'linear-gradient(135deg, #f59e0b 0%, #f43f5e 50%, #e879f9 100%)',
  },
];

const BG_PRESETS: Array<{
  id:
    | 'solar-system'
    | 'silk-ribbons'
    | 'space-starfield'
    | 'synthwave-grid'
    | 'aurora-borealis'
    | 'floating-bokeh'
    | 'constellations'
    | 'obsidian-minimal';
  label: string;
  desc: string;
  preview: string;
}> = [
  {
    id: 'solar-system',
    label: 'Real Solar Systems',
    desc: '4 real astronomical worlds with glowy stars & orbiting planets',
    preview:
      'radial-gradient(circle at 18% 50%, rgba(251,191,36,0.9) 0%, rgba(249,115,22,0.45) 18%, transparent 38%), radial-gradient(circle at 64% 44%, #38bdf8 0%, #1d4ed8 7%, transparent 11%), radial-gradient(circle at 82% 58%, #fde68a 0%, #b45309 6%, transparent 11%), linear-gradient(155deg, #020512 0%, #07142b 58%, #02040a 100%)',
  },
  {
    id: 'silk-ribbons',
    label: 'Silk Ribbons',
    desc: 'Flowing console light waves that react to your selection',
    preview:
      'linear-gradient(135deg, #070a14 0%, rgba(56,189,248,0.42) 48%, rgba(99,102,241,0.34) 76%, #07090e 100%)',
  },
  {
    id: 'space-starfield',
    label: 'Deep Space Starfield',
    desc: 'Layered stars and soft cosmic nebula drifting gently',
    preview:
      'radial-gradient(circle at 24% 35%, #f8fafc 1px, transparent 2px), radial-gradient(circle at 72% 62%, #38bdf8 1.5px, transparent 2.5px), radial-gradient(circle at 52% 22%, #ffffff 1px, transparent 2px), linear-gradient(160deg, #050710 0%, #10162d 100%)',
  },
  {
    id: 'synthwave-grid',
    label: 'Retro Synthwave Grid',
    desc: 'Classic arcade horizon grid gliding forward',
    preview:
      'linear-gradient(180deg, #0d081d 0%, rgba(236,72,153,0.4) 50%, rgba(56,189,248,0.32) 56%, #070914 100%)',
  },
  {
    id: 'aurora-borealis',
    label: 'Aurora Borealis',
    desc: 'Slow northern-lights curtains shimmering across the screen',
    preview:
      'linear-gradient(125deg, #060912 0%, rgba(52,211,153,0.42) 38%, rgba(56,189,248,0.3) 68%, rgba(167,139,250,0.3) 100%)',
  },
  {
    id: 'floating-bokeh',
    label: 'Floating Bokeh',
    desc: 'Soft out-of-focus cinema light orbs drifting slowly',
    preview:
      'radial-gradient(circle at 30% 42%, rgba(251,191,36,0.42), transparent 46%), radial-gradient(circle at 74% 62%, rgba(56,189,248,0.4), transparent 50%), #080b14',
  },
  {
    id: 'constellations',
    label: 'Geometric Mesh',
    desc: 'Subtle glowing constellation lines moving at 60 FPS',
    preview:
      'radial-gradient(circle at 28% 34%, rgba(248,250,252,0.75) 2px, transparent 3px), radial-gradient(circle at 70% 56%, rgba(56,189,248,0.75) 2px, transparent 3px), linear-gradient(135deg, #070b15 0%, #131d35 100%)',
  },
  {
    id: 'obsidian-minimal',
    label: 'Obsidian Minimal',
    desc: 'Clean matte dark backdrop for maximum speed',
    preview: 'radial-gradient(ellipse at 50% 0%, rgba(51,65,85,0.45), #06080d 75%)',
  },
];

const FOCUS_GLOW_OPTIONS: Array<{
  id: FocusGlowIntensity;
  label: string;
  hint: string;
  strength: number;
}> = [
  { id: 'subtle', label: 'Subtle', hint: '25% crisp rim', strength: 25 },
  { id: 'balanced', label: 'Balanced', hint: '60% default halo', strength: 60 },
  { id: 'vivid', label: 'Vivid', hint: '100% bright aura', strength: 100 },
];

const TILE_DENSITY_OPTIONS: Array<{ id: TileDensity; label: string; hint: string }> = [
  { id: 'cozy', label: 'Cozy', hint: 'Fit more tiles on screen' },
  { id: 'balanced', label: 'Balanced', hint: 'Default console spacing' },
  { id: 'spacious', label: 'Spacious', hint: 'Extra breathing room' },
];

const FOCUS_SCALE_OPTIONS: Array<{ id: FocusScalePop; label: string; hint: string }> = [
  { id: 'none', label: 'No Pop', hint: 'Stay flat on focus' },
  { id: 'subtle', label: 'Subtle', hint: 'Gentle 1.02x lift' },
  { id: 'console', label: 'Console', hint: 'Crisp 1.05x Z-pop' },
];

const TILE_TITLES_OPTIONS: Array<{ id: TileTitlesMode; label: string; hint: string }> = [
  { id: 'always', label: 'Always Visible', hint: 'Titles & status badges' },
  { id: 'on-focus', label: 'Reveal on Focus', hint: 'Pure cover art when idle' },
  { id: 'minimal', label: 'Minimal Titles', hint: 'Clean title, hide extra pills' },
];

const TOPBAR_STYLE_OPTIONS: Array<{ id: TopBarStyle; label: string; hint: string }> = [
  { id: 'full-width', label: 'Full-Width Bar', hint: 'Docked edge-to-edge header' },
  { id: 'floating', label: 'Floating Dock', hint: 'Rounded suspended glass pill' },
  { id: 'minimal', label: 'Minimal Ribbon', hint: 'Clean tabs, clock & window only' },
];

const QUICK_SETUP_CONSOLES: Array<{
  id: ConsolePlatform;
  label: string;
  short: string;
  emulatorTitle: string;
  biosMode: 'ps2' | 'ps1' | 'xbox' | 'none';
  romsHint: string;
}> = [
  {
    id: 'ps2',
    label: 'PlayStation 2',
    short: 'PS2',
    emulatorTitle: 'PCSX2',
    biosMode: 'ps2',
    romsHint: '.iso, .chd, .cso',
  },
  {
    id: 'ps1',
    label: 'PlayStation 1',
    short: 'PS1',
    emulatorTitle: 'DuckStation',
    biosMode: 'ps1',
    romsHint: '.chd, .cue/.bin, .pbp',
  },
  {
    id: 'gamecube',
    label: 'GameCube / Wii',
    short: 'GC / WII',
    emulatorTitle: 'Dolphin',
    biosMode: 'none',
    romsHint: '.rvz, .iso, .gcm, .wbfs',
  },
  {
    id: 'atari',
    label: 'Atari 2600',
    short: 'ATARI',
    emulatorTitle: 'Stella',
    biosMode: 'none',
    romsHint: '.a26, .bin, .rom, .zip',
  },
  {
    id: 'xbox',
    label: 'Original Xbox',
    short: 'XBOX',
    emulatorTitle: 'xemu',
    biosMode: 'xbox',
    romsHint: '.iso, .xiso, .cso, .cci',
  },
];

const CORNER_RADIUS_OPTIONS: Array<{
  id: CornerRadiusStyle;
  tileCorner: 'sharp' | 'rounded' | 'pill-soft';
  label: string;
  hint: string;
}> = [
  { id: 'sharp', tileCorner: 'sharp', label: 'Sharp', hint: 'Crisp 8–10px edges' },
  { id: 'console', tileCorner: 'rounded', label: 'Console', hint: 'Balanced studio curves' },
  { id: 'soft', tileCorner: 'pill-soft', label: 'Soft', hint: 'Extra-round curves' },
];

const GLASS_REFLECTION_OPTIONS: Array<{
  id: GlassReflectionStyle;
  label: string;
  hint: string;
}> = [
  { id: 'off', label: 'Off', hint: 'Clean zero-sheen panels' },
  { id: 'subtle', label: 'Subtle', hint: 'Soft top highlight' },
  { id: 'crisp', label: 'Crisp', hint: 'Sharp crystal reflection' },
];

const SURFACE_MATERIALS: Array<{
  id: SurfaceMaterial;
  label: string;
  badge: string;
  desc: string;
  swatch: string;
}> = [
  {
    id: 'matte-obsidian',
    label: 'Matte Obsidian',
    badge: 'Non-Glass',
    desc: 'Velvety matte dark anodized console finish with zero blur and crisp depth',
    swatch: 'linear-gradient(155deg, #1b2230 0%, #0b0e16 100%)',
  },
  {
    id: 'brushed-carbon',
    label: 'Brushed Carbon',
    badge: 'Non-Glass',
    desc: 'Micro-textured carbon weave with sharp machined metallic bevel edges',
    swatch:
      'repeating-linear-gradient(135deg, rgba(255,255,255,0.08) 0 1px, transparent 1px 5px), linear-gradient(160deg, #1d2536 0%, #0b0f18 100%)',
  },
  {
    id: 'ceramic-slate',
    label: 'Ceramic Slate',
    badge: 'Non-Glass',
    desc: 'Sculpted satin-ceramic dark panels with soft top-lit architectural rim',
    swatch: 'radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.16), transparent 65%), linear-gradient(165deg, #212b3d 0%, #0f1420 100%)',
  },
  {
    id: 'oled-contrast',
    label: 'Pure OLED Contrast',
    badge: 'OLED Black',
    desc: 'True pitch-black #000000 surfaces with razor-sharp high-contrast rims',
    swatch: 'linear-gradient(150deg, #000000 0%, #05070c 100%)',
  },
  {
    id: 'ps3-clear-glass',
    label: 'PS3 Clear Glass',
    badge: 'Reflective',
    desc: 'Crystal-clear architectural glass with sharp diagonal reflections and etched headers',
    swatch:
      'linear-gradient(126deg, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0.06) 28%, rgba(12,18,34,0.65) 100%)',
  },
  {
    id: 'smoked-glass',
    label: 'Smoked Studio Glass',
    badge: 'Classic',
    desc: 'Balanced dark translucent console surfaces tinted subtly by your accent color',
    swatch: 'linear-gradient(155deg, rgba(56,189,248,0.22) 0%, rgba(14,19,32,0.92) 75%)',
  },
];

const SHADOW_DEPTH_OPTIONS: Array<{ id: ShadowDepthIntensity; label: string; hint: string }> = [
  { id: 'subtle', label: 'Subtle', hint: 'Light elevation' },
  { id: 'console', label: 'Console Depth', hint: 'Layered shadows' },
  { id: 'dramatic', label: 'Dramatic', hint: 'Deep floating lift' },
];

const TILE_BORDER_OPTIONS: Array<{ id: TileBorderStyle; label: string; hint: string }> = [
  { id: 'clean', label: 'Clean', hint: 'Minimal hairline' },
  { id: 'luminous', label: 'Luminous', hint: 'Accent rim glow' },
  { id: 'beveled', label: 'Beveled', hint: 'Top-lit edge' },
];

const UI_SCALE_OPTIONS: Array<{ id: UiScaleMode; label: string; hint: string }> = [
  { id: 'compact', label: 'Compact', hint: 'Desk Monitor' },
  { id: 'tv-10ft', label: '10-Foot TV', hint: 'Living Room' },
  { id: 'tv-xl', label: 'Extra Large', hint: 'Across Room' },
];

const ANIMATION_OPTIONS: Array<{ id: AnimationIntensity; label: string; hint: string }> = [
  { id: 'full', label: 'Full 60 FPS', hint: 'All effects' },
  { id: 'reduced', label: 'Reduced', hint: 'Gentle fades' },
  { id: 'instant', label: 'Instant', hint: 'No delay' },
];

const CURSOR_SIZES: Array<{ id: VirtualCursorSize; label: string; hint: string }> = [
  { id: 'small', label: 'Small', hint: '24px' },
  { id: 'medium', label: 'Medium', hint: '32px' },
  { id: 'large', label: 'Large', hint: '42px · TV' },
  { id: 'tv-xl', label: 'TV XL', hint: '54px' },
];

const CURSOR_GLOWS: Array<{ id: VirtualCursorGlow; label: string; hint: string }> = [
  { id: 'subtle', label: 'Subtle', hint: 'Soft rim' },
  { id: 'balanced', label: 'Balanced', hint: 'Console halo' },
  { id: 'vivid', label: 'Vivid', hint: 'Easy to spot' },
];

const CURSOR_STYLES: Array<{ id: VirtualCursorStyle; label: string; desc: string }> = [
  { id: 'console-ring', label: 'Console Ring', desc: 'Frosted glass ring with a crisp center dot' },
  { id: 'modern-pointer', label: 'Modern Pointer', desc: 'High-contrast arrow with a luminous rim' },
  { id: 'precision-dot', label: 'Precision Dot', desc: 'Minimal reticle ring with bright core' },
  { id: 'luminous-halo', label: 'Luminous Halo', desc: 'Soft glowing aura made for 4K TVs' },
];

const CONSOLE_LABELS: Record<ConsolePlatform, string> = {
  ps2: 'PlayStation 2 Games',
  ps1: 'PlayStation 1 Games',
  gamecube: 'GameCube / Wii Games',
  atari: 'Atari 2600 Games',
  xbox: 'Original Xbox Games',
};

const SITE_CATEGORIES: StreamBookmark['category'][] = [
  'Movies & TV',
  'Streams',
  'Live Sports',
  'Custom',
];

const SITE_ACCENT_SWATCHES = ['#38bdf8', '#ef4444', '#a855f7', '#22c55e', '#f59e0b', '#fb7185'];

const XINPUT_BUTTON_NAMES = [
  'A',
  'B',
  'X',
  'Y',
  'LB',
  'RB',
  'LT',
  'RT',
  'View',
  'Menu',
  'L3',
  'R3',
  'Up',
  'Down',
  'Left',
  'Right',
  'Guide',
];

function normalizeSiteUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

interface SectionPanelProps {
  settingId: SettingsTargetId;
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  highlightedId: SettingsTargetId | null;
  action?: React.ReactNode;
  children: React.ReactNode;
}

const SectionPanel: React.FC<SectionPanelProps> = ({
  settingId,
  title,
  subtitle,
  icon,
  highlightedId,
  action,
  children,
}) => {
  const isHighlighted = highlightedId === settingId;
  return (
    <section
      data-setting-id={settingId}
      className={`glass-panel p-6 lg:p-7 space-y-5 ${isHighlighted ? 'settings-deep-link-burst' : ''}`}
    >
      <div className="settings-panel-header flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4 min-w-0 flex-1">
          <div className="settings-icon-badge h-12 w-12 rounded-xl flex items-center justify-center shrink-0 mt-0.5">
            {icon}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-xl lg:text-2xl font-extrabold tracking-tight text-[#F8FAFC] leading-snug whitespace-normal break-words">
              {title}
            </h3>
            {subtitle && (
              <p className="text-sm lg:text-[15px] text-slate-300/90 mt-1 leading-relaxed whitespace-normal break-words">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      {children}
    </section>
  );
};

export const SettingsPage: React.FC<SettingsPageProps> = ({
  settings,
  bookmarks,
  effectiveHardwareTier,
  gamepadState,
  xboxStatus,
  biosStatus = null,
  emulators = [],
  games = [],
  installProgress = null,
  scanningRoms = false,
  indexedGamesCount,
  isFullscreen = false,
  windowMode = 'fullscreen',
  appVersion,
  reduceMotion = false,
  initialSection,
  targetSettingId,
  embeddedSection = null,
  onConsumeInitialSection,
  onConsumeTargetSetting,
  onUpdateSettings,
  onSaveBookmarks,
  onToggleAdBlock,
  onToggleFullscreen,
  onSetWindowMode,
  onOpenTestKeyboard,
  onFlushMissingRoms,
  onScanRoms,
  onRefreshStatuses,
  onShowToast,
  registerBackHandler,
  onMinimizeWindow,
  onExitApp,
}) => {
  const telemetry = useSystemStats(true);
  const [internalSection, setInternalSection] = useState<SettingsSectionId>(
    embeddedSection ?? initialSection ?? 'appearance'
  );
  const activeSection: SettingsSectionId = embeddedSection ?? internalSection;
  const setActiveSection = setInternalSection;
  const [highlightedSettingId, setHighlightedSettingId] = useState<SettingsTargetId | null>(null);
  const categoryListRef = useRef<HTMLDivElement | null>(null);
  const contentPaneRef = useRef<HTMLDivElement | null>(null);
  const burstTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!initialSection) return;
    setActiveSection(initialSection);
    onConsumeInitialSection?.();
  }, [initialSection, onConsumeInitialSection]);

  // Deep-link target panel: scroll into view, focus its primary control, and fire burst-glow highlight
  useEffect(() => {
    if (!targetSettingId) return;
    const targetId = targetSettingId;
    onConsumeTargetSetting?.();

    const focusTimer = window.setTimeout(() => {
      const panel = contentPaneRef.current?.querySelector<HTMLElement>(
        `[data-setting-id="${targetId}"]`
      );
      if (!panel) return;
      panel.scrollIntoView({
        behavior: reduceMotion ? 'auto' : 'smooth',
        block: 'center',
      });
      const firstControl = panel.querySelector<HTMLElement>('[data-nav-item]');
      if (firstControl) {
        firstControl.focus({ preventScroll: true });
      }
      setHighlightedSettingId(targetId);
      if (burstTimerRef.current) window.clearTimeout(burstTimerRef.current);
      burstTimerRef.current = window.setTimeout(() => {
        setHighlightedSettingId((prev) => (prev === targetId ? null : prev));
      }, 1550);
    }, 240);

    return () => window.clearTimeout(focusTimer);
  }, [targetSettingId, activeSection, onConsumeTargetSetting, reduceMotion]);

  useEffect(() => {
    return () => {
      if (burstTimerRef.current) window.clearTimeout(burstTimerRef.current);
    };
  }, []);

  const [controllerPatch, setControllerPatch] = useState<{
    message: string | null;
    ok: boolean;
  }>({ message: null, ok: true });
  const [appearanceNotice, setAppearanceNotice] = useState<string | null>(null);
  const [activeMoodPreview, setActiveMoodPreview] = useState<AmbientMood>(() =>
    uiAudio.getActiveMood()
  );
  const [playingCustomTrackId, setPlayingCustomTrackId] = useState<string | null>(() =>
    uiAudio.getActiveCustomTrackId()
  );
  const [playingBuiltInTrackId, setPlayingBuiltInTrackId] = useState<BuiltInMusicTrackId>(() =>
    uiAudio.getActiveBuiltInTrackId()
  );

  useEffect(() => {
    const unsubCustom = uiAudio.subscribeCustomTrackChange(setPlayingCustomTrackId);
    const unsubBuiltIn = uiAudio.subscribeBuiltInTrackChange(setPlayingBuiltInTrackId);
    return () => {
      unsubCustom();
      unsubBuiltIn();
    };
  }, []);

  const [detectedMobileLaunchers, setDetectedMobileLaunchers] = useState<DetectedMobileLauncher[]>([]);
  const [newMobileTitle, setNewMobileTitle] = useState('');
  const [newMobileKind, setNewMobileKind] = useState<MobileLauncherKind>('web');
  const [newMobileTarget, setNewMobileTarget] = useState('');

  const mobileSettings: MobileGamesSettings = {
    ...DEFAULT_MOBILE_GAMES_SETTINGS,
    ...(settings.mobileGames ?? {}),
    customLauncherPaths: {
      ...DEFAULT_MOBILE_GAMES_SETTINGS.customLauncherPaths,
      ...(settings.mobileGames?.customLauncherPaths ?? {}),
    },
    entries: Array.isArray(settings.mobileGames?.entries) ? settings.mobileGames.entries : [],
  };

  useEffect(() => {
    if (activeSection !== 'mobile-games') return;
    window.electronAPI?.mobileGames
      ?.detectLaunchers()
      .then(setDetectedMobileLaunchers)
      .catch(() => undefined);
  }, [activeSection, settings.mobileGames?.customLauncherPaths]);

  const updateMobileGames = async (next: MobileGamesSettings) => {
    await onUpdateSettings({ mobileGames: next });
  };

  const oskSettings = {
    ...DEFAULT_ON_SCREEN_KEYBOARD_SETTINGS,
    ...(settings.onScreenKeyboard ?? {}),
  };
  const updateOskSettings = (patch: Partial<typeof oskSettings>) => {
    void onUpdateSettings({
      onScreenKeyboard: {
        ...oskSettings,
        ...patch,
      },
    });
  };

  const musicLib: MusicLibrarySettings = {
    ...DEFAULT_MUSIC_LIBRARY_SETTINGS,
    ...(settings.musicLibrary ?? {}),
    tracks: Array.isArray(settings.musicLibrary?.tracks) ? settings.musicLibrary.tracks : [],
  };

  const updateMusicLibrary = async (
    patch: Partial<MusicLibrarySettings>,
    alsoEnableMusic = false
  ) => {
    await onUpdateSettings({
      ...(alsoEnableMusic ? { ambientAudioEnabled: true } : {}),
      musicLibrary: {
        ...musicLib,
        ...patch,
      },
    });
  };

  const handleSelectBuiltInSong = async (trackId: BuiltInMusicTrackId) => {
    uiAudio.previewBuiltInTrack(trackId);
    await updateMusicLibrary({ sourceMode: 'built-in', builtInTrack: trackId }, true);
  };

  const handlePickMusicFiles = async () => {
    const picked = await window.electronAPI.library.pickMusicFiles();
    if (!picked || picked.length === 0) return;
    const existingPaths = new Set(musicLib.tracks.map((t) => t.filePath.toLowerCase()));
    const merged = [
      ...musicLib.tracks,
      ...picked.filter((t) => !existingPaths.has(t.filePath.toLowerCase())),
    ];
    const firstId = musicLib.activeCustomTrackId ?? picked[0].id;
    uiAudio.playConfirm();
    await updateMusicLibrary(
      {
        sourceMode: 'custom-library',
        tracks: merged,
        activeCustomTrackId: firstId,
      },
      true
    );
  };

  const handlePickMusicFolder = async () => {
    const res = await window.electronAPI.library.pickMusicFolder();
    if (!res) return;
    uiAudio.playConfirm();
    await updateMusicLibrary(
      {
        sourceMode: res.tracks.length > 0 ? 'custom-library' : musicLib.sourceMode,
        folderPath: res.folderPath,
        tracks: res.tracks,
        activeCustomTrackId: res.tracks[0]?.id ?? null,
      },
      res.tracks.length > 0
    );
  };

  const handleRemoveMusicTrack = async (trackId: string) => {
    const remaining = musicLib.tracks.filter((t) => t.id !== trackId);
    const nextActive =
      musicLib.activeCustomTrackId === trackId
        ? remaining[0]?.id ?? null
        : musicLib.activeCustomTrackId;
    await updateMusicLibrary({
      tracks: remaining,
      activeCustomTrackId: nextActive,
      sourceMode: remaining.length === 0 ? 'built-in' : musicLib.sourceMode,
    });
  };

  // Connected Streaming Sites manager state
  const [showAddSiteForm, setShowAddSiteForm] = useState(false);
  const [newSiteName, setNewSiteName] = useState('');
  const [newSiteUrl, setNewSiteUrl] = useState('');
  const [newSiteCategory, setNewSiteCategory] = useState<StreamBookmark['category']>('Custom');
  const [newSiteAccent, setNewSiteAccent] = useState('#38bdf8');
  const [newSiteTvUa, setNewSiteTvUa] = useState(false);
  const [newSiteShowHome, setNewSiteShowHome] = useState(true);

  const [editingSiteId, setEditingSiteId] = useState<string | null>(null);
  const [editSiteName, setEditSiteName] = useState('');
  const [editSiteUrl, setEditSiteUrl] = useState('');
  const [editSiteCategory, setEditSiteCategory] = useState<StreamBookmark['category']>('Custom');
  const [editSiteAccent, setEditSiteAccent] = useState('#38bdf8');

  // Flush Missing ROMs feedback state
  const [flushingRoms, setFlushingRoms] = useState(false);
  const [flushResultMsg, setFlushResultMsg] = useState<string | null>(null);

  // Quick Setup Console Wizard state
  const [quickConsole, setQuickConsole] = useState<ConsolePlatform>('ps2');
  const [quickBusy, setQuickBusy] = useState<'install' | 'controller' | 'scan' | null>(null);
  const [quickNotice, setQuickNotice] = useState<{ ok: boolean; text: string } | null>(null);

  // Update from Git state (System & About)
  const [gitStatus, setGitStatus] = useState<GitUpdateStatus | null>(null);
  const [gitChecking, setGitChecking] = useState(false);
  const [gitUpdating, setGitUpdating] = useState(false);
  const [gitProgress, setGitProgress] = useState<GitUpdateProgress | null>(null);
  const [gitLogs, setGitLogs] = useState<string[]>([]);
  const [gitShowLogs, setGitShowLogs] = useState(false);
  const [gitInstallDeps, setGitInstallDeps] = useState(true);
  const [gitRelaunch, setGitRelaunch] = useState(false);
  const [gitForceUpdate, setGitForceUpdate] = useState(false);
  const [gitSuccessPulse, setGitSuccessPulse] = useState(false);

  useEffect(() => {
    const api = window.electronAPI?.gitUpdate;
    if (!api) return;
    const unsub = api.onProgress((prog) => {
      setGitProgress(prog);
      if (prog.logLine) {
        setGitLogs((prev) => [...prev.slice(-160), prog.logLine!]);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (activeSection !== 'system') return;
    const api = window.electronAPI?.gitUpdate;
    if (!api) return;
    api.getStatus().then(setGitStatus).catch(() => undefined);
  }, [activeSection]);

  const handleBrowseGitRepo = async () => {
    const api = window.electronAPI?.gitUpdate;
    if (!api) return;
    uiAudio.playConfirm();
    const chosen = await api.selectRepoFolder();
    if (!chosen) return;
    await onUpdateSettings({ gitRepoPath: chosen });
    const nextStatus = await api.getStatus(chosen);
    setGitStatus(nextStatus);
    onShowToast?.('info', `Repository path set to ${chosen}`);
  };

  const handleCheckGitUpdates = async () => {
    const api = window.electronAPI?.gitUpdate;
    if (!api || gitChecking || gitUpdating) return;
    uiAudio.playConfirm();
    setGitChecking(true);
    setGitSuccessPulse(false);
    setGitLogs([]);
    try {
      const nextStatus = await api.checkForUpdates();
      setGitStatus(nextStatus);
      if (nextStatus.error) {
        onShowToast?.('error', nextStatus.error);
      } else {
        uiAudio.playSuccess();
        onShowToast?.(
          'info',
          nextStatus.behindCount > 0
            ? `${nextStatus.behindCount} update${nextStatus.behindCount === 1 ? '' : 's'} available on ${nextStatus.branch || 'upstream'}.`
            : `Already up to date (${nextStatus.currentCommit || 'HEAD'}).`
        );
      }
    } finally {
      setGitChecking(false);
    }
  };

  const handlePullAndBuildGit = async () => {
    const api = window.electronAPI?.gitUpdate;
    if (!api || gitUpdating || gitChecking) return;
    uiAudio.playConfirm();
    setGitUpdating(true);
    setGitSuccessPulse(false);
    setGitLogs([]);
    setGitShowLogs(true);
    try {
      const res = await api.pullAndBuild(undefined, {
        installDeps: gitInstallDeps,
        rebuild: true,
        relaunch: gitRelaunch,
      });
      setGitStatus(res.status);
      if (res.success) {
        uiAudio.playSuccess();
        setGitSuccessPulse(true);
        onShowToast?.('info', res.message);
        window.setTimeout(() => setGitSuccessPulse(false), 1800);
      } else {
        onShowToast?.('error', res.message);
      }
    } finally {
      setGitUpdating(false);
    }
  };

  // Console-native B navigation: if inside right sub-page pane, B steps cleanly back to category list
  useEffect(() => {
    if (!registerBackHandler || embeddedSection) return;
    registerBackHandler(() => {
      const activeEl = document.activeElement as HTMLElement | null;
      if (activeEl && contentPaneRef.current?.contains(activeEl)) {
        const activeCatBtn = categoryListRef.current?.querySelector<HTMLElement>(
          `[data-settings-cat="${activeSection}"]`
        );
        if (activeCatBtn) {
          activeCatBtn.focus({ preventScroll: true });
          return true;
        }
      }
      return false;
    });
    return () => registerBackHandler(null);
  }, [activeSection, embeddedSection, registerBackHandler]);

  const effectivePreset =
    HARDWARE_PROFILES[effectiveHardwareTier] ?? HARDWARE_PROFILES['balanced-1030'];
  const hwReport = telemetry.hardwareReport;

  const activeMaterial: SurfaceMaterial =
    settings.surfaceMaterial || (settings.ps3GlassMode ? 'ps3-clear-glass' : 'smoked-glass');
  const activeMaterialLabel =
    SURFACE_MATERIALS.find((m) => m.id === activeMaterial)?.label ?? 'Smoked Studio Glass';
  const fsSettings: FullscreenSettings = settings.fullscreenSettings ?? {
    windowMode: 'fullscreen',
    launchInFullscreen: true,
    autoHideCursor: true,
    hideBarsInFullscreen: false,
    keepScreenAwake: true,
  };
  const activeWindowMode: WindowMode =
    windowMode ?? fsSettings.windowMode ?? (isFullscreen ? 'fullscreen' : 'borderless');
  const updateFullscreenSetting = <K extends keyof FullscreenSettings>(
    key: K,
    value: FullscreenSettings[K]
  ) => {
    uiAudio.playConfirm();
    void onUpdateSettings({
      fullscreenSettings: {
        ...fsSettings,
        [key]: value,
      },
    });
  };

  // Strictly ordered from Most Important → Least Important
  const categories: Array<{
    id: SettingsSectionId;
    label: string;
    subtitle: string;
    icon: React.FC<{ className?: string }>;
  }> = [
    {
      id: 'appearance',
      label: 'Appearance & Display',
      subtitle: `${activeMaterialLabel} · ${settings.uiScale === 'tv-xl' ? 'Extra Large' : settings.uiScale === 'compact' ? 'Compact' : '10-Foot'}`,
      icon: Palette,
    },
    {
      id: 'audio',
      label: 'Audio & Feedback',
      subtitle: settings.classicUiMode
        ? 'Muted in Classic Mode'
        : `${settings.ambientAudioEnabled ? 'Music ON' : 'Music OFF'} · ${Math.round(settings.audioVolume * 100)}%`,
      icon: Volume2,
    },
    {
      id: 'quick-setup',
      label: 'Quick Setup',
      subtitle: `${emulators.filter((e) => e.installed).length}/5 Consoles · Step-by-step wizard`,
      icon: Wrench,
    },
    {
      id: 'controller',
      label: 'Controller & Virtual Cursor',
      subtitle: `${gamepadState.connected ? 'Controller Ready' : 'Keyboard / Mouse'} · ${settings.virtualCursor.size.toUpperCase()}`,
      icon: Gamepad2,
    },
    {
      id: 'fullscreen',
      label: 'Fullscreen & Window',
      subtitle: `${
        activeWindowMode === 'fullscreen'
          ? 'Fullscreen (Default)'
          : activeWindowMode === 'borderless'
          ? 'Borderless Window'
          : 'Windowed Frame'
      } · ${fsSettings.keepScreenAwake ? 'Keep Awake ON' : 'Sleep Default'}`,
      icon: Maximize2,
    },
    {
      id: 'libraries',
      label: 'Media, ROMs & BIOS',
      subtitle: `${indexedGamesCount} Games · ${settings.mediaWebSite.url ? 'Web Media Ready' : `${settings.mediaDirectories.length} Video Folders`}`,
      icon: HardDrive,
    },
    {
      id: 'streaming',
      label: 'Connected Streaming Sites',
      subtitle: `${bookmarks.length} Sites · Ad Shield ${settings.adBlockEnabled ? 'ON' : 'OFF'}`,
      icon: Globe,
    },
    {
      id: 'mobile-games',
      label: 'Mobile Games & Android',
      subtitle: `${mobileSettings.entries.length} Custom · ${
        mobileSettings.preferMobileViewport ? 'Mobile UA ON' : 'Desktop UA'
      }`,
      icon: Smartphone,
    },
    {
      id: 'hardware',
      label: 'Hardware & Performance',
      subtitle:
        settings.hardwareProfile === 'auto'
          ? `Auto · ${effectivePreset.shortLabel}`
          : effectivePreset.label,
      icon: Cpu,
    },
    {
      id: 'system',
      label: 'System & About',
      subtitle: `v${appVersion} · ${settings.classicUiMode ? 'Classic Layout' : 'Console Mode'}`,
      icon: Info,
    },
  ];

  // Action helpers
  const handlePickRomDir = async (platform: ConsolePlatform) => {
    const picked = await window.electronAPI.library.pickFolder(
      `Select ${CONSOLE_LABELS[platform]} Folder`
    );
    if (!picked) return;
    await onUpdateSettings({
      romDirectories: { ...settings.romDirectories, [platform]: picked },
    });
  };

  const handlePickBiosDir = async (platform: 'ps1' | 'ps2') => {
    const picked = await window.electronAPI.library.pickFolder(
      `Select ${platform === 'ps2' ? 'PlayStation 2 (PCSX2)' : 'PlayStation 1 (DuckStation)'} BIOS Folder`
    );
    if (!picked) return;
    await onUpdateSettings(platform === 'ps2' ? { ps2BiosDir: picked } : { ps1BiosDir: picked });
  };

  const handleSelectHardwareProfile = async (
    profileId: HardwareProfileId,
    applyUiPreset = false
  ) => {
    const resolvedTier: HardwareTierId =
      profileId === 'auto'
        ? hwReport?.recommendedTier ?? effectiveHardwareTier
        : profileId;
    const preset = HARDWARE_PROFILES[resolvedTier];
    await onUpdateSettings(
      applyUiPreset
        ? {
            hardwareProfile: profileId,
            animationIntensity: preset.recommendedAnimationIntensity,
            backgroundBlur: preset.recommendedBlur,
          }
        : { hardwareProfile: profileId }
    );
  };

  const handleAddMediaDir = async () => {
    const picked = await window.electronAPI.library.pickFolder('Add 4K Video Folder');
    if (!picked) return;
    if (!settings.mediaDirectories.includes(picked)) {
      await onUpdateSettings({
        mediaDirectories: [...settings.mediaDirectories, picked],
      });
    }
  };

  const handleRemoveMediaDir = async (dir: string) => {
    await onUpdateSettings({
      mediaDirectories: settings.mediaDirectories.filter((d) => d !== dir),
    });
  };

  const handlePickWallpaper = async () => {
    const picked = await window.electronAPI.library.pickWallpaperFile();
    if (!picked) return;
    await onUpdateSettings({
      backgroundPreset: 'custom',
      customWallpaperPath: picked.path,
      customWallpaperType: picked.type,
    });
  };

  const handleResetAppearance = async () => {
    uiAudio.playSuccess();
    await onUpdateSettings({
      ...DEFAULT_APPEARANCE_SETTINGS,
      onScreenKeyboard: { ...DEFAULT_ON_SCREEN_KEYBOARD_SETTINGS },
      xboxOneUiMode: false,
    });
    onShowToast?.('info', 'Appearance settings restored to console defaults.');
    setAppearanceNotice('Appearance settings restored to console defaults.');
    window.setTimeout(() => setAppearanceNotice(null), 4000);
  };

  const isUiProfileMatched = (preset: UiProfilePreset): boolean => {
    const entries = Object.entries(preset.settings) as Array<[keyof AppSettings, unknown]>;
    return entries.every(([k, expected]) => {
      if (k === 'animationIntensity' && reduceMotion && settings.animationIntensity === 'reduced') {
        return true;
      }
      if (k === 'onScreenKeyboard' && expected && typeof expected === 'object') {
        const expOsk = expected as AppSettings['onScreenKeyboard'];
        const curOsk = oskSettings;
        return (
          curOsk.styleMode === expOsk.styleMode &&
          curOsk.size === expOsk.size &&
          curOsk.layout === expOsk.layout &&
          curOsk.opacity === expOsk.opacity &&
          curOsk.showQuickHints === expOsk.showQuickHints
        );
      }
      if (k === 'fullscreenSettings' && expected && typeof expected === 'object') {
        const expFs = expected as AppSettings['fullscreenSettings'];
        const curFs = fsSettings;
        return (
          curFs.autoHideCursor === expFs.autoHideCursor &&
          curFs.hideBarsInFullscreen === expFs.hideBarsInFullscreen &&
          curFs.keepScreenAwake === expFs.keepScreenAwake
        );
      }
      return settings[k] === expected;
    });
  };

  const handleApplyUiProfile = async (preset: UiProfilePreset) => {
    uiAudio.playSuccess();
    const curWinMode = fsSettings.windowMode ?? (isFullscreen ? 'fullscreen' : 'borderless');
    const nextPatch: Partial<AppSettings> = {
      ...preset.settings,
      ...(preset.settings.fullscreenSettings
        ? {
            fullscreenSettings: {
              ...preset.settings.fullscreenSettings,
              windowMode: curWinMode,
              launchInFullscreen: curWinMode === 'fullscreen',
            },
          }
        : {}),
      ...(settings.animationIntensity === 'reduced' ? { animationIntensity: 'reduced' } : {}),
    };
    await onUpdateSettings(nextPatch);
    onShowToast?.('info', `${preset.name} profile applied.`);
    setAppearanceNotice(`${preset.name} UI Profile applied.`);
    window.setTimeout(() => setAppearanceNotice(null), 4000);
  };

  const toggleHomeTile = async (bookmarkId: string) => {
    const updated = bookmarks.map((b) =>
      b.id === bookmarkId ? { ...b, showOnHome: b.showOnHome === false } : b
    );
    await onSaveBookmarks(updated);
  };

  const toggleSiteTvUa = async (bookmarkId: string) => {
    const updated = bookmarks.map((b) =>
      b.id === bookmarkId ? { ...b, preferTvUserAgent: !b.preferTvUserAgent } : b
    );
    await onSaveBookmarks(updated);
  };

  const moveSite = async (index: number, targetIndex: number) => {
    if (targetIndex < 0 || targetIndex >= bookmarks.length || index === targetIndex) return;
    const next = [...bookmarks];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);
    await onSaveBookmarks(next);
  };

  const handleAddSite = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newSiteName.trim();
    const url = normalizeSiteUrl(newSiteUrl);
    if (!name || !url) return;
    const next: StreamBookmark[] = [
      ...bookmarks,
      {
        id: `bm-${Date.now()}`,
        name,
        url,
        category: newSiteCategory,
        accentColor: newSiteAccent,
        iconKey: 'custom',
        showOnHome: newSiteShowHome,
        preferTvUserAgent: newSiteTvUa,
      },
    ];
    await onSaveBookmarks(next);
    setNewSiteName('');
    setNewSiteUrl('');
    setNewSiteCategory('Custom');
    setNewSiteAccent('#38bdf8');
    setNewSiteTvUa(false);
    setNewSiteShowHome(true);
    setShowAddSiteForm(false);
  };

  const startEditSite = (bm: StreamBookmark) => {
    setEditingSiteId(bm.id);
    setEditSiteName(bm.name);
    setEditSiteUrl(bm.url);
    setEditSiteCategory(bm.category);
    setEditSiteAccent(bm.accentColor);
  };

  const handleSaveEditSite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSiteId) return;
    const name = editSiteName.trim();
    const url = normalizeSiteUrl(editSiteUrl);
    if (!name || !url) return;
    const next = bookmarks.map((bm) =>
      bm.id === editingSiteId
        ? { ...bm, name, url, category: editSiteCategory, accentColor: editSiteAccent }
        : bm
    );
    await onSaveBookmarks(next);
    setEditingSiteId(null);
  };

  const handleRemoveSite = async (bookmarkId: string) => {
    if (editingSiteId === bookmarkId) setEditingSiteId(null);
    await onSaveBookmarks(bookmarks.filter((b) => b.id !== bookmarkId));
  };

  const handleConfirmFlushRoms = async () => {
    setFlushingRoms(true);
    setFlushResultMsg(null);
    try {
      const res = await onFlushMissingRoms();
      setFlushResultMsg(
        res.removedCount > 0
          ? `Cleared ${res.removedCount} missing game${res.removedCount === 1 ? '' : 's'} from Home and Retro Vault (${res.remainingCount} remaining).`
          : `All ${res.remainingCount} saved game${res.remainingCount === 1 ? '' : 's'} are present on disk.`
      );
    } finally {
      setFlushingRoms(false);
    }
  };

  const vramDisplay = hwReport
    ? hwReport.gpuVramMB >= 1024
      ? `${(hwReport.gpuVramMB / 1024).toFixed(hwReport.gpuVramMB % 1024 === 0 ? 0 : 1)} GB Video Memory`
      : hwReport.gpuVramMB > 0
      ? `${hwReport.gpuVramMB} MB Video Memory`
      : 'Shared System Memory'
    : 'Checking...';

  return (
    <div
      data-scroll-center="true"
      className={
        embeddedSection
          ? 'min-h-full pb-[24vh] settings-scroll-clearance'
          : 'flex flex-col lg:flex-row gap-6 pb-[42vh] min-h-full settings-scroll-clearance'
      }
    >
      {/* Sticky Console Category Navigation Rail (hidden when embedded inside Xbox Guide Menu) */}
      {!embeddedSection && (
        <aside
          ref={categoryListRef}
          aria-label="Settings Categories"
          className="lg:w-[19.5rem] xl:w-[21.5rem] shrink-0 space-y-4 lg:sticky lg:top-4 lg:self-start lg:max-h-[calc(100vh-9.5rem)] lg:overflow-y-auto console-rail-scroll px-3.5 pt-3 pb-[36vh] -mx-3.5 settings-scroll-clearance"
        >
          <div className="glass-panel p-5">
            <AnimatedHeading
              as="h1"
              size="section"
              title="Settings"
              icon={<Settings className="h-5 w-5 text-slate-200" />}
              subtitle="Choose a category to customize"
              reduceMotion={reduceMotion}
            />
          </div>

          <nav data-nav-sequential="strict" className="space-y-2">
          {categories.map((cat) => {
            const Icon = cat.icon;
            const isActive = activeSection === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                data-nav-item
                data-settings-cat={cat.id}
                onClick={() => {
                  uiAudio.playNavVertical();
                  setActiveSection(cat.id);
                  focusFirstNavItemInContainer(contentPaneRef.current);
                }}
                className={`console-btn relative w-full text-left px-4 py-3.5 rounded-2xl border flex items-center gap-3.5 ${
                  isActive
                    ? 'bg-white/[0.15] border-white/35 text-[#F8FAFC]'
                    : 'glass-panel border-white/[0.09] text-slate-300 hover:border-white/25 hover:text-white'
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-1.5 top-3 bottom-3 w-1 rounded-full"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  />
                )}
                <div
                  className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${
                    isActive ? 'bg-[#F8FAFC] text-slate-950' : 'settings-icon-badge'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm lg:text-[15px] font-extrabold leading-tight truncate">
                    {cat.label}
                  </div>
                  <div className="text-xs text-slate-400 truncate mt-0.5">{cat.subtitle}</div>
                </div>
              </button>
            );
          })}
        </nav>

          <div className="hidden lg:flex items-center justify-between px-3 py-2 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <XboxButtonGlyph button="DPAD" size="xs" />
              <span>Switch Category</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <XboxButtonGlyph button="B" size="xs" />
              <span>Back</span>
            </span>
          </div>
        </aside>
      )}

      {/* Right Dedicated Sub-Page Pane — Every Heading Isolated in Its Own Glass Panel */}
      <div ref={contentPaneRef} data-nav-sequential="true" className="flex-1 min-w-0">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeSection}
            initial={
              reduceMotion ? false : { opacity: 0, transform: 'translate3d(10px, 0, 0)' }
            }
            animate={{ opacity: 1, transform: 'translate3d(0, 0, 0)' }}
            exit={reduceMotion ? undefined : { opacity: 0, transform: 'translate3d(-6px, 0, 0)' }}
            transition={
              reduceMotion ? { duration: 0 } : { duration: 0.17, ease: [0.23, 1, 0.32, 1] }
            }
            className="space-y-6"
          >
            {/* ============================================================
                SUB-PAGE 1: APPEARANCE & DISPLAY (Strictly Sorted by Importance)
               ============================================================ */}
            {activeSection === 'appearance' && (
              <>
                <div className="glass-panel p-6 flex flex-wrap items-center justify-between gap-4">
                  <AnimatedHeading
                    as="h2"
                    size="app"
                    title="Appearance & Display"
                    icon={<Palette className="h-6 w-6 text-slate-200" />}
                    subtitle="Sorted by importance: Window Mode, UI Profiles, Themes & Surface Materials, Background Worlds, Readability, and Fine-Tuning."
                    reduceMotion={reduceMotion}
                  />
                </div>

                {appearanceNotice && (
                  <div className="console-success-pulse rounded-2xl px-4 py-3 bg-emerald-500/12 border border-emerald-400/35 text-sm text-emerald-100 flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                    <span>{appearanceNotice}</span>
                  </div>
                )}

                {/* 1. Window & Display Mode (Most Impactful Display Setting) */}
                <SectionPanel
                  settingId="fullscreen-mode"
                  title="Window & Display Mode"
                  subtitle="Launches in complete Fullscreen by default. Switch to non-exclusive Borderless (frameless) or a standard resizable Windowed frame anytime."
                  icon={<Monitor className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {(
                      [
                        {
                          id: 'fullscreen',
                          label: 'Fullscreen',
                          badge: 'Default',
                          hint: 'Complete OS-level fullscreen for TV & living-room immersion',
                        },
                        {
                          id: 'borderless',
                          label: 'Borderless',
                          badge: 'Frameless',
                          hint: 'Removes window title-bar chrome without exclusive fullscreen',
                        },
                        {
                          id: 'windowed',
                          label: 'Windowed',
                          badge: 'Resizable',
                          hint: 'Standard resizable desktop window with native title-bar frame',
                        },
                      ] as Array<{ id: WindowMode; label: string; badge: string; hint: string }>
                    ).map((opt) => {
                      const active = activeWindowMode === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          data-nav-item
                          onClick={() => {
                            uiAudio.playConfirm();
                            if (onSetWindowMode) {
                              void onSetWindowMode(opt.id);
                            } else {
                              updateFullscreenSetting('windowMode', opt.id);
                            }
                          }}
                          className={`console-btn text-left px-4 py-3.5 rounded-2xl border ${
                            active
                              ? 'bg-[#F8FAFC] border-white text-slate-950'
                              : 'bg-[#07090e]/55 border-white/12 text-[#F8FAFC] hover:border-white/30'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm lg:text-base font-extrabold">{opt.label}</span>
                            <span
                              className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-md ${
                                active
                                  ? 'bg-slate-900/15 text-slate-950 font-bold'
                                  : 'bg-white/10 text-slate-300'
                              }`}
                            >
                              {opt.badge}
                            </span>
                          </div>
                          <div className="text-xs opacity-80 mt-1 leading-relaxed">{opt.hint}</div>
                        </button>
                      );
                    })}
                  </div>
                </SectionPanel>

                {/* 2. Simple Minimal UI Mode (Light & Dark) */}
                <SectionPanel
                  settingId="minimal-ui"
                  title="Simple Minimal UI Mode"
                  subtitle="Strip decorative glass blur, glow shadows, and animated backgrounds for a calm, high-clarity Light or Dark layout."
                  icon={
                    settings.minimalUiTheme === 'light' ? (
                      <Sun className="h-5 w-5" />
                    ) : (
                      <Moon className="h-5 w-5" />
                    )
                  }
                  highlightedId={highlightedSettingId}
                  action={
                    <button
                      type="button"
                      data-nav-item
                      onClick={() => {
                        uiAudio.playConfirm();
                        const nextEnabled = !settings.minimalUiMode;
                        void onUpdateSettings({
                          minimalUiMode: nextEnabled,
                          classicUiMode: nextEnabled ? false : settings.classicUiMode,
                        });
                      }}
                      className={`console-btn console-toggle-squash px-5 py-2 rounded-2xl text-sm font-extrabold border ${
                        settings.minimalUiMode && !settings.classicUiMode
                          ? 'bg-[#F8FAFC] border-white text-slate-950'
                          : 'glass-pill border-white/15 text-slate-200 hover:border-white/30'
                      }`}
                    >
                      {settings.minimalUiMode && !settings.classicUiMode ? 'ON' : 'OFF'}
                    </button>
                  }
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(
                      [
                        {
                          id: 'dark',
                          label: 'Minimal Dark',
                          badge: '#0D0F14',
                          hint: 'Crisp matte charcoal panels, subtle borders, soft contrast, zero heavy blur.',
                          swatchBg: 'bg-[#0d0f14] border-white/25 text-[#f4f6fa]',
                        },
                        {
                          id: 'light',
                          label: 'Minimal Light',
                          badge: '#F3F5F8',
                          hint: 'Clean daylight alabaster surfaces, sharp dark ink typography, ideal for bright rooms.',
                          swatchBg: 'bg-[#f3f5f8] border-slate-300 text-[#111622]',
                        },
                      ] as Array<{
                        id: MinimalUiTheme;
                        label: string;
                        badge: string;
                        hint: string;
                        swatchBg: string;
                      }>
                    ).map((opt) => {
                      const active =
                        Boolean(settings.minimalUiMode) &&
                        !settings.classicUiMode &&
                        (settings.minimalUiTheme || 'dark') === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          data-nav-item
                          onClick={() => {
                            uiAudio.playConfirm();
                            void onUpdateSettings({
                              minimalUiMode: true,
                              classicUiMode: false,
                              minimalUiTheme: opt.id,
                            });
                          }}
                          className={`console-btn text-left px-4 py-3.5 rounded-2xl border flex items-center gap-3.5 ${
                            active
                              ? 'bg-[#F8FAFC] border-white text-slate-950'
                              : 'bg-[#07090e]/55 border-white/12 text-[#F8FAFC] hover:border-white/30'
                          }`}
                        >
                          <div
                            className={`h-11 w-11 rounded-xl border flex items-center justify-center shrink-0 ${opt.swatchBg}`}
                          >
                            {opt.id === 'light' ? (
                              <Sun className="h-5 w-5" />
                            ) : (
                              <Moon className="h-5 w-5" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm lg:text-base font-extrabold">
                                {opt.label}
                              </span>
                              <span
                                className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-md ${
                                  active
                                    ? 'bg-slate-900/15 text-slate-950 font-bold'
                                    : 'bg-white/10 text-slate-300'
                                }`}
                              >
                                {opt.badge}
                              </span>
                            </div>
                            <div className="text-xs opacity-80 mt-1 leading-relaxed">{opt.hint}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </SectionPanel>

                {/* 3. One-Click UI Profiles */}
                <SectionPanel
                  settingId="ui-profiles"
                  title="One-Click UI Profiles"
                  subtitle="Apply a curated living-room look in one press, then tweak any individual finish or slider afterward."
                  icon={<Layers className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
                    {UI_PROFILE_PRESETS.map((preset) => {
                      const matched = isUiProfileMatched(preset);
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          data-nav-item
                          onClick={() => void handleApplyUiProfile(preset)}
                          className={`console-tile text-left rounded-2xl overflow-hidden border ${
                            matched
                              ? 'bg-white/[0.16] border-white/45 text-[#F8FAFC]'
                              : 'bg-[#07090e]/60 border-white/12 text-slate-300 hover:border-white/30'
                          }`}
                        >
                          <div
                            className="h-16 w-full relative border-b border-white/12"
                            style={{ background: preset.preview }}
                          >
                            <span className="absolute top-2 left-2.5 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-black/60 border border-white/15 text-[10px] font-mono uppercase text-slate-100">
                              <span
                                className="h-2 w-2 rounded-full shrink-0"
                                style={{ backgroundColor: preset.accentDot }}
                              />
                              <span>{preset.badge}</span>
                            </span>
                            {matched && (
                              <span className="absolute top-2 right-2.5 px-2 py-0.5 rounded-full bg-[#F8FAFC] text-slate-950 text-[10px] font-extrabold uppercase shadow">
                                Active Match
                              </span>
                            )}
                          </div>
                          <div className="p-3.5 space-y-2">
                            <div className="text-sm font-extrabold text-[#F8FAFC] whitespace-normal break-words">
                              {preset.name}
                            </div>
                            <p className="text-xs text-slate-400 leading-relaxed whitespace-normal break-words">
                              {preset.description}
                            </p>
                            <div className="flex flex-wrap gap-1 pt-0.5 text-[10px] font-mono text-slate-300">
                              {preset.settings.topBarStyle && (
                                <span className="px-1.5 py-0.5 rounded bg-white/[0.06] border border-white/10">
                                  Bar: {preset.settings.topBarStyle}
                                </span>
                              )}
                              {preset.settings.uiScale && (
                                <span className="px-1.5 py-0.5 rounded bg-white/[0.06] border border-white/10">
                                  Scale: {preset.settings.uiScale}
                                </span>
                              )}
                              {preset.settings.onScreenKeyboard && (
                                <span className="px-1.5 py-0.5 rounded bg-white/[0.06] border border-white/10">
                                  OSK: {preset.settings.onScreenKeyboard.styleMode}
                                </span>
                              )}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </SectionPanel>

                {/* 3. Accent & Dynamic Themes */}
                <SectionPanel
                  settingId="accent-theme"
                  title="Color & Dynamic Themes"
                  subtitle="Tints glass panels, subtle borders, slider tracks, and focus highlights across the entire app."
                  icon={<Palette className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                >
                  <div className="space-y-3">
                    <div className="text-xs font-mono uppercase tracking-[0.12em] text-slate-400">
                      Curated Static Themes
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {STATIC_ACCENTS.map((acc) => {
                        const active = settings.themeAccent === acc.id;
                        return (
                          <button
                            key={acc.id}
                            type="button"
                            data-nav-item
                            onClick={() => {
                              uiAudio.playNavHorizontal();
                              void onUpdateSettings({ themeAccent: acc.id });
                            }}
                            className={`console-btn px-3.5 py-3 rounded-2xl border flex items-center gap-3 text-left ${
                              active
                                ? 'bg-white/[0.16] border-white/45 text-[#F8FAFC]'
                                : 'bg-[#07090e]/52 border-white/10 text-slate-300 hover:border-white/28'
                            }`}
                          >
                            <span
                              className="h-5 w-5 rounded-full shrink-0 border border-white/30"
                              style={{
                                background: `linear-gradient(135deg, ${acc.color}, ${acc.secondary})`,
                              }}
                            />
                            <span className="text-sm font-bold truncate">{acc.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="text-xs font-mono uppercase tracking-[0.12em] text-slate-400 pt-2">
                      Dynamic Cycling Gradient Themes
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {DYNAMIC_ACCENTS.map((dyn) => {
                        const active = settings.themeAccent === dyn.id;
                        return (
                          <button
                            key={dyn.id}
                            type="button"
                            data-nav-item
                            onClick={() => {
                              uiAudio.playConfirm();
                              void onUpdateSettings({ themeAccent: dyn.id });
                            }}
                            className={`console-tile text-left rounded-2xl overflow-hidden border ${
                              active
                                ? 'bg-white/[0.16] border-white/45 text-[#F8FAFC]'
                                : 'bg-[#07090e]/55 border-white/10 text-slate-300 hover:border-white/28'
                            }`}
                          >
                            <div
                              className="h-8 w-full relative border-b border-white/10"
                              style={{ background: dyn.gradient }}
                            >
                              {active && (
                                <span className="absolute top-1.5 right-2 px-2 py-0.5 rounded-full bg-[#F8FAFC] text-slate-950 text-[10px] font-extrabold uppercase">
                                  Live
                                </span>
                              )}
                            </div>
                            <div className="p-3">
                              <div className="text-sm font-bold text-[#F8FAFC]">{dyn.label}</div>
                              <div className="text-xs text-slate-400 mt-0.5">{dyn.desc}</div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#F8FAFC]">
                        On-Screen Shortcut Guide Strip
                      </div>
                      <div className="text-xs text-slate-400">
                        Shows LS Move · RS Scroll · A Click · X Right-Click · LB/RB Precision Speed · Y Keyboard · L3+R3 Exit while active.
                      </div>
                    </div>
                    <button
                      type="button"
                      data-nav-item
                      onClick={() => {
                        uiAudio.playConfirm();
                        void onUpdateSettings({
                          virtualCursor: {
                            ...settings.virtualCursor,
                            showShortcutGuide:
                              settings.virtualCursor.showShortcutGuide === false ? true : false,
                          },
                        });
                      }}
                      className={`console-btn console-toggle-squash px-5 py-2 rounded-2xl text-sm font-extrabold border shrink-0 ${
                        settings.virtualCursor.showShortcutGuide !== false
                          ? 'bg-[#F8FAFC] border-white text-slate-950'
                          : 'glass-pill border-white/15 text-slate-300 hover:border-white/30'
                      }`}
                    >
                      {settings.virtualCursor.showShortcutGuide !== false ? 'Guide ON' : 'Guide OFF'}
                    </button>
                  </div>
                </SectionPanel>

                {/* 4. Console Surface Material */}
                <SectionPanel
                  settingId="surface-material"
                  title="Console Surface Material"
                  subtitle="Switch between matte, carbon, ceramic, pitch-black OLED, clear reflective PS3 glass, or smoked studio panels."
                  icon={<Gem className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
                    {SURFACE_MATERIALS.map((mat) => {
                      const active = activeMaterial === mat.id;
                      return (
                        <button
                          key={mat.id}
                          type="button"
                          data-nav-item
                          onClick={() => {
                            uiAudio.playConfirm();
                            void onUpdateSettings({
                              surfaceMaterial: mat.id,
                              ps3GlassMode: mat.id === 'ps3-clear-glass',
                            });
                          }}
                          className={`console-tile text-left rounded-2xl overflow-hidden border ${
                            active
                              ? 'bg-white/[0.16] border-white/45 text-[#F8FAFC]'
                              : 'bg-[#07090e]/60 border-white/12 text-slate-300 hover:border-white/30'
                          }`}
                        >
                          <div
                            className="h-14 w-full relative border-b border-white/12"
                            style={{ background: mat.swatch }}
                          >
                            <span className="absolute top-2 left-2.5 px-2 py-0.5 rounded-md bg-black/60 border border-white/15 text-[10px] font-mono uppercase text-slate-200">
                              {mat.badge}
                            </span>
                            {active && (
                              <span className="absolute top-2 right-2.5 px-2 py-0.5 rounded-full bg-[#F8FAFC] text-slate-950 text-[10px] font-extrabold uppercase">
                                Active
                              </span>
                            )}
                          </div>
                          <div className="p-3.5">
                            <div className="text-sm font-extrabold text-[#F8FAFC]">{mat.label}</div>
                            <div className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                              {mat.desc}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </SectionPanel>

                {/* 5. 1-to-1 Xbox One UI Mode */}
                <SectionPanel
                  settingId="xbox-one-ui"
                  title="Xbox One UI Mode"
                  subtitle="Switch to an authentic 1-to-1 Xbox One Dashboard with sharp 2px corners, active Hero + 2x2 quick tile grid, emerald/accent focus rims, and Xbox One Guide."
                  icon={<LayoutGrid className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                  action={
                    <button
                      type="button"
                      data-nav-item
                      onClick={() => {
                        const next = !settings.xboxOneUiMode;
                        if (next) uiAudio.playConfirm();
                        else uiAudio.playBack();
                        void onUpdateSettings({
                          xboxOneUiMode: next,
                          ...(next ? { classicUiMode: false } : {}),
                        });
                      }}
                      className={`console-btn px-5 py-2.5 rounded-2xl text-xs lg:text-sm font-extrabold border ${
                        settings.xboxOneUiMode && !settings.classicUiMode
                          ? 'bg-[#F8FAFC] border-white text-slate-950'
                          : 'glass-pill text-[#F8FAFC] hover:border-white/30'
                      }`}
                    >
                      {settings.xboxOneUiMode && !settings.classicUiMode
                        ? 'Xbox One UI ON'
                        : 'Enable Xbox One UI'}
                    </button>
                  }
                >
                  <div className="text-xs lg:text-sm text-slate-300">
                    {settings.xboxOneUiMode && !settings.classicUiMode
                      ? '1-to-1 Xbox One Dashboard, flat Metro header, sharp 2px tiles, and tabbed Xbox One Guide are active. You can switch back anytime.'
                      : 'Currently using the modern PS5 / Studio Console interface. Enable to transform every screen into an Xbox One experience.'}
                  </div>
                </SectionPanel>

                {/* 6. Animated Background Engine */}
                <SectionPanel
                  settingId="background-engine"
                  title="Animated Background Engine"
                  subtitle={`Choose your living-room backdrop. Detail automatically scales to your PC (${Math.round(effectivePreset.particleBudget * 100)}% budget).`}
                  icon={<Sparkles className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                  action={
                    <button
                      type="button"
                      data-nav-item
                      onClick={() => {
                        uiAudio.playConfirm();
                        void handlePickWallpaper();
                      }}
                      className="console-btn glass-pill px-4 py-2 rounded-xl text-xs lg:text-sm font-bold text-[#F8FAFC] flex items-center gap-2"
                    >
                      <Image className="h-4 w-4 text-slate-200" />
                      <span>Custom Image / Video</span>
                    </button>
                  }
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                    {BG_PRESETS.map((bg) => {
                      const active = settings.backgroundPreset === bg.id;
                      return (
                        <button
                          key={bg.id}
                          type="button"
                          data-nav-item
                          onClick={() => {
                            uiAudio.playConfirm();
                            void onUpdateSettings({ backgroundPreset: bg.id });
                          }}
                          className={`console-tile text-left rounded-2xl overflow-hidden border ${
                            active
                              ? 'bg-white/[0.15] border-white/40 text-[#F8FAFC]'
                              : 'bg-[#07090e]/55 border-white/10 text-slate-300 hover:border-white/28'
                          }`}
                        >
                          <div
                            className="h-16 w-full relative border-b border-white/10"
                            style={{ background: bg.preview }}
                          >
                            {active && (
                              <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-[#F8FAFC] text-slate-950 text-[10px] font-extrabold uppercase">
                                Active
                              </span>
                            )}
                          </div>
                          <div className="p-3">
                            <div className="text-sm font-bold text-[#F8FAFC] truncate">
                              {bg.label}
                            </div>
                            <div className="text-[11px] text-slate-400 mt-0.5 whitespace-normal break-words">
                              {bg.desc}
                            </div>
                          </div>
                        </button>
                      );
                    })}

                    {settings.customWallpaperPath && (
                      <button
                        type="button"
                        data-nav-item
                        onClick={() => {
                          uiAudio.playConfirm();
                          void onUpdateSettings({ backgroundPreset: 'custom' });
                        }}
                        className={`console-tile text-left rounded-2xl overflow-hidden border ${
                          settings.backgroundPreset === 'custom'
                            ? 'bg-white/[0.15] border-white/40 text-[#F8FAFC]'
                            : 'bg-[#07090e]/55 border-white/10 text-slate-300 hover:border-white/28'
                        }`}
                      >
                        <div className="h-16 w-full bg-gradient-to-br from-slate-800 to-slate-950 flex items-center justify-center border-b border-white/10">
                          <Image className="h-6 w-6 text-slate-300" />
                        </div>
                        <div className="p-3">
                          <div className="text-sm font-bold text-[#F8FAFC] truncate">
                            Custom ({settings.customWallpaperType})
                          </div>
                          <div className="text-[11px] text-slate-400 truncate mt-0.5">
                            {settings.customWallpaperPath}
                          </div>
                        </div>
                      </button>
                    )}
                  </div>
                </SectionPanel>

                {/* 7. Real Astronomical Solar Systems */}
                <SectionPanel
                  settingId="solar-systems"
                  title="Real Solar Systems — Deep Space Worlds"
                  subtitle="High-resolution moving space engine with glowy stars, atmospheric planet shading, rings, and 4 real astronomical systems."
                  icon={<Globe className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {SOLAR_SYSTEM_CATALOG.map((sys) => {
                      const active =
                        settings.backgroundPreset === 'solar-system' &&
                        (settings.solarSystemId || 'sol') === sys.id;
                      return (
                        <button
                          key={sys.id}
                          type="button"
                          data-nav-item
                          onClick={() => {
                            uiAudio.playConfirm();
                            void onUpdateSettings({
                              backgroundPreset: 'solar-system',
                              solarSystemId: sys.id,
                            });
                          }}
                          className={`console-tile text-left rounded-2xl overflow-hidden border ${
                            active
                              ? 'bg-white/[0.16] border-white/45 text-[#F8FAFC]'
                              : 'bg-[#07090e]/60 border-white/12 text-slate-300 hover:border-white/30'
                          }`}
                        >
                          <div
                            className="h-24 w-full relative overflow-hidden border-b border-white/12"
                            style={{ background: sys.preview }}
                          >
                            <span className="absolute top-2.5 left-3 px-2.5 py-0.5 rounded-full bg-black/60 border border-white/18 text-[10px] font-mono uppercase tracking-wider text-slate-100">
                              {sys.starLabel}
                            </span>
                            {active && (
                              <span className="absolute top-2.5 right-3 px-2.5 py-0.5 rounded-full bg-[#F8FAFC] text-slate-950 text-[10px] font-extrabold uppercase shadow-lg">
                                Active
                              </span>
                            )}
                            <div className="absolute bottom-2 left-3 right-3 text-[11px] font-mono text-slate-200/90 truncate drop-shadow">
                              {sys.planetsSummary}
                            </div>
                          </div>
                          <div className="p-3.5 space-y-1">
                            <div className="flex items-center gap-2">
                              <span
                                className="h-2.5 w-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: sys.accent }}
                              />
                              <span className="text-sm lg:text-[15px] font-extrabold text-[#F8FAFC] truncate">
                                {sys.name}
                              </span>
                            </div>
                            <p className="text-xs text-slate-400 leading-relaxed">
                              {sys.description}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-4 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="text-sm font-bold text-[#F8FAFC]">
                        Scale &amp; Orbit Trackers
                      </div>
                      <p className="text-xs text-slate-400">
                        Display orbital paths, live AU planet positions, degree reticles, and the
                        scale telemetry bar over Real Solar Systems.
                      </p>
                    </div>
                    <button
                      type="button"
                      data-nav-item
                      onClick={() => {
                        uiAudio.playConfirm();
                        void onUpdateSettings({
                          showSolarOrbitTrackers: !(settings.showSolarOrbitTrackers !== false),
                        });
                      }}
                      className={`console-btn px-5 py-2.5 rounded-xl text-xs font-extrabold border ${
                        settings.showSolarOrbitTrackers !== false
                          ? 'bg-[#F8FAFC] text-slate-950 border-white'
                          : 'bg-[#07090e]/60 text-slate-300 border-white/15'
                      }`}
                    >
                      {settings.showSolarOrbitTrackers !== false ? 'Trackers On' : 'Trackers Off'}
                    </button>
                  </div>
                </SectionPanel>

                {/* 8. Cyber & Sci-Fi Wallpapers */}
                <SectionPanel
                  settingId="cyber-wallpapers"
                  title="Cyber & Sci-Fi Wallpapers"
                  subtitle="Curated high-resolution cyber and sci-fi scenes rendered razor-sharp at 4K — instant offline loading and stunning behind Clear Glass."
                  icon={<Sparkles className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
                    {CYBER_WALLPAPERS.map((wp) => {
                      const active = settings.backgroundPreset === wp.id;
                      return (
                        <button
                          key={wp.id}
                          type="button"
                          data-nav-item
                          onClick={() => {
                            uiAudio.playConfirm();
                            void onUpdateSettings({ backgroundPreset: wp.id });
                          }}
                          className={`console-tile text-left rounded-2xl overflow-hidden border ${
                            active
                              ? 'bg-white/[0.16] border-white/45 text-[#F8FAFC]'
                              : 'bg-[#07090e]/60 border-white/12 text-slate-300 hover:border-white/30'
                          }`}
                        >
                          <div className="h-28 w-full relative overflow-hidden border-b border-white/12 bg-[#050811]">
                            <img
                              src={wp.imageUri}
                              alt={wp.label}
                              className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-[#050811]/65 via-transparent to-transparent" />
                            {active && (
                              <span className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full bg-[#F8FAFC] text-slate-950 text-[10px] font-extrabold uppercase shadow-lg">
                                Active
                              </span>
                            )}
                          </div>
                          <div className="p-3.5">
                            <div className="flex items-center gap-2">
                              <span
                                className="h-2.5 w-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: wp.accent }}
                              />
                              <span className="text-sm font-extrabold text-[#F8FAFC] truncate">
                                {wp.label}
                              </span>
                            </div>
                            <div className="text-xs text-slate-400 mt-1 whitespace-normal break-words">
                              {wp.tagline}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </SectionPanel>

                {/* 9. UI Scale & Readability */}
                <SectionPanel
                  settingId="ui-scale"
                  title="Text & TV Viewing Scale"
                  subtitle="Scale buttons and text to fit a desk monitor or a living-room 4K TV across the room."
                  icon={<Maximize2 className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {UI_SCALE_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        data-nav-item
                        onClick={() => {
                          uiAudio.playNavHorizontal();
                          void onUpdateSettings({ uiScale: opt.id });
                        }}
                        className={`console-btn text-left px-4 py-3 rounded-2xl border ${
                          settings.uiScale === opt.id
                            ? 'bg-white/[0.15] border-white/40 text-[#F8FAFC]'
                            : 'bg-[#07090e]/50 border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <div className="text-sm font-bold">{opt.label}</div>
                        <div className="text-xs text-slate-400">{opt.hint}</div>
                      </button>
                    ))}
                  </div>
                </SectionPanel>

                {/* 10. Animation Speed & Motion */}
                <SectionPanel
                  settingId="animation-intensity"
                  title="Animation Speed & Motion"
                  subtitle="Choose full 60 FPS console motion, gentle fades, or instant zero-delay transitions."
                  icon={<Zap className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {ANIMATION_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        data-nav-item
                        onClick={() => {
                          uiAudio.playNavHorizontal();
                          void onUpdateSettings({ animationIntensity: opt.id });
                        }}
                        className={`console-btn text-left px-4 py-3 rounded-2xl border ${
                          settings.animationIntensity === opt.id
                            ? 'bg-white/[0.15] border-white/40 text-[#F8FAFC]'
                            : 'bg-[#07090e]/50 border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <div className="text-sm font-bold">{opt.label}</div>
                        <div className="text-xs text-slate-400">{opt.hint}</div>
                      </button>
                    ))}
                  </div>
                </SectionPanel>

                {/* 11. Focus & Layout Behavior */}
                <SectionPanel
                  settingId="focus-glow"
                  title="Focus Glow Intensity"
                  subtitle="Control how bright the outer highlight halo glows around your currently selected button, menu row, or game cover."
                  icon={<Sun className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {FOCUS_GLOW_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        data-nav-item
                        onClick={() => {
                          uiAudio.playNavHorizontal();
                          void onUpdateSettings({
                            focusGlow: opt.id,
                            focusGlowStrength: opt.strength,
                          });
                        }}
                        className={`console-btn text-left px-4 py-3 rounded-2xl border ${
                          settings.focusGlow === opt.id
                            ? 'bg-white/[0.15] border-white/40 text-[#F8FAFC]'
                            : 'bg-[#07090e]/50 border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <div className="text-sm font-bold">{opt.label}</div>
                        <div className="text-xs text-slate-400">{opt.hint}</div>
                      </button>
                    ))}
                  </div>
                </SectionPanel>

                <SectionPanel
                  settingId="focus-scale"
                  title="Focus Scale Pop"
                  subtitle="Control how noticeably focused tiles and buttons zoom forward toward you on highlight."
                  icon={<Maximize2 className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {FOCUS_SCALE_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        data-nav-item
                        onClick={() => {
                          uiAudio.playNavHorizontal();
                          void onUpdateSettings({ focusScalePop: opt.id });
                        }}
                        className={`console-btn text-left px-4 py-3 rounded-2xl border ${
                          (settings.focusScalePop || 'console') === opt.id
                            ? 'bg-white/[0.15] border-white/40 text-[#F8FAFC]'
                            : 'bg-[#07090e]/50 border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <div className="text-sm font-bold">{opt.label}</div>
                        <div className="text-xs text-slate-400">{opt.hint}</div>
                      </button>
                    ))}
                  </div>
                </SectionPanel>

                <SectionPanel
                  settingId="tile-density"
                  title="Tile Density & Spacing"
                  subtitle="Choose how tightly or spaciously game covers and media tiles sit inside horizontal Home shelves."
                  icon={<LayoutGrid className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {TILE_DENSITY_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        data-nav-item
                        onClick={() => {
                          uiAudio.playNavHorizontal();
                          void onUpdateSettings({ tileDensity: opt.id });
                        }}
                        className={`console-btn text-left px-4 py-3 rounded-2xl border ${
                          (settings.tileDensity || 'balanced') === opt.id
                            ? 'bg-white/[0.15] border-white/40 text-[#F8FAFC]'
                            : 'bg-[#07090e]/50 border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <div className="text-sm font-bold">{opt.label}</div>
                        <div className="text-xs text-slate-400">{opt.hint}</div>
                      </button>
                    ))}
                  </div>
                </SectionPanel>

                <SectionPanel
                  settingId="tile-titles"
                  title="Show Tile Titles & Badges"
                  subtitle="Show full titles and status badges at all times, reveal titles only on focus for pure cover art, or keep badges minimal."
                  icon={<Tv className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {TILE_TITLES_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        data-nav-item
                        onClick={() => {
                          uiAudio.playNavHorizontal();
                          void onUpdateSettings({ tileTitlesMode: opt.id });
                        }}
                        className={`console-btn text-left px-4 py-3 rounded-2xl border ${
                          (settings.tileTitlesMode || 'always') === opt.id
                            ? 'bg-white/[0.15] border-white/40 text-[#F8FAFC]'
                            : 'bg-[#07090e]/50 border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <div className="text-sm font-bold">{opt.label}</div>
                        <div className="text-xs text-slate-400">{opt.hint}</div>
                      </button>
                    ))}
                  </div>
                </SectionPanel>

                <SectionPanel
                  settingId="topbar-style"
                  title="Top Bar Style"
                  subtitle="Switch between a full-width console header, a floating suspended glass bar, or a stripped-down minimal navigation ribbon."
                  icon={<Monitor className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {TOPBAR_STYLE_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        data-nav-item
                        onClick={() => {
                          uiAudio.playNavHorizontal();
                          void onUpdateSettings({ topBarStyle: opt.id });
                        }}
                        className={`console-btn text-left px-4 py-3 rounded-2xl border ${
                          (settings.topBarStyle || 'full-width') === opt.id
                            ? 'bg-white/[0.15] border-white/40 text-[#F8FAFC]'
                            : 'bg-[#07090e]/50 border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <div className="text-sm font-bold">{opt.label}</div>
                        <div className="text-xs text-slate-400">{opt.hint}</div>
                      </button>
                    ))}
                  </div>
                </SectionPanel>

                <SectionPanel
                  settingId="tile-corners"
                  title="Corner Roundness"
                  subtitle={
                    settings.xboxOneUiMode && !settings.classicUiMode
                      ? 'Xbox One UI Mode is active (locked to sharp 2px Metro corners until disabled).'
                      : 'Adjust panel, tile, and button roundness globally across the entire console shell.'
                  }
                  icon={<Square className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {CORNER_RADIUS_OPTIONS.map((opt) => {
                      const activeCorner =
                        settings.cornerRadius ||
                        (settings.tileCorners === 'sharp'
                          ? 'sharp'
                          : settings.tileCorners === 'pill-soft'
                          ? 'soft'
                          : 'console');
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          data-nav-item
                          onClick={() => {
                            uiAudio.playNavHorizontal();
                            void onUpdateSettings({
                              cornerRadius: opt.id,
                              tileCorners: opt.tileCorner,
                            });
                          }}
                          className={`console-btn text-left px-4 py-3 rounded-2xl border ${
                            activeCorner === opt.id
                              ? 'bg-white/[0.15] border-white/40 text-[#F8FAFC]'
                              : 'bg-[#07090e]/50 border-white/10 text-slate-300 hover:border-white/25'
                          }`}
                        >
                          <div className="text-sm font-bold">{opt.label}</div>
                          <div className="text-xs text-slate-400">{opt.hint}</div>
                        </button>
                      );
                    })}
                  </div>
                </SectionPanel>

                {/* 12. Secondary Fine-Tuning Sliders & Surface Details */}
                <SectionPanel
                  settingId="panel-opacity"
                  title="Visual Fine-Tuning Sliders & Glass Sheen"
                  subtitle="Dial in exact panel opacity, focus halo strength, background blur/brightness, and diagonal glass reflections."
                  icon={<SlidersHorizontal className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                >
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
                      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[#07090e]/55 border border-white/12">
                        <div>
                          <div className="text-sm font-bold text-[#F8FAFC]">
                            Panel Transparency / Opacity
                          </div>
                          <div className="text-xs text-slate-400">
                            Let wallpapers &amp; stars shine through panels
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <ConsoleSlider
                            ariaLabel="Panel Transparency Opacity"
                            min={25}
                            max={95}
                            step={1}
                            value={settings.panelOpacity ?? 62}
                            onChange={(val) => void onUpdateSettings({ panelOpacity: val })}
                            className="w-36 sm:w-44"
                          />
                          <span className="glass-pill px-2.5 py-1 rounded-xl text-xs font-mono font-extrabold text-[#F8FAFC] w-14 text-center">
                            {settings.panelOpacity ?? 62}%
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[#07090e]/55 border border-white/12">
                        <div>
                          <div className="text-sm font-bold text-[#F8FAFC]">
                            Focus Glow Strength
                          </div>
                          <div className="text-xs text-slate-400">
                            Fine-tune outer halo spread &amp; brightness
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <ConsoleSlider
                            ariaLabel="Focus Glow Strength"
                            min={0}
                            max={100}
                            step={5}
                            value={
                              typeof settings.focusGlowStrength === 'number'
                                ? settings.focusGlowStrength
                                : settings.focusGlow === 'subtle'
                                ? 25
                                : settings.focusGlow === 'vivid'
                                ? 100
                                : 60
                            }
                            onChange={(val) =>
                              void onUpdateSettings({ focusGlowStrength: val })
                            }
                            className="w-36 sm:w-44"
                          />
                          <span className="glass-pill px-2.5 py-1 rounded-xl text-xs font-mono font-extrabold text-[#F8FAFC] w-14 text-center">
                            {typeof settings.focusGlowStrength === 'number'
                              ? settings.focusGlowStrength
                              : settings.focusGlow === 'subtle'
                              ? 25
                              : settings.focusGlow === 'vivid'
                              ? 100
                              : 60}
                            %
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[#07090e]/55 border border-white/12">
                        <span className="text-sm font-bold text-[#F8FAFC]">Background Soft Blur</span>
                        <div className="flex items-center gap-3">
                          <ConsoleSlider
                            ariaLabel="Background Soft Blur"
                            min={0}
                            max={40}
                            step={2}
                            value={settings.backgroundBlur}
                            onChange={(val) => void onUpdateSettings({ backgroundBlur: val })}
                            className="w-36 sm:w-44"
                          />
                          <span className="glass-pill px-2.5 py-1 rounded-xl text-xs font-mono font-extrabold text-[#F8FAFC] w-14 text-center">
                            {settings.backgroundBlur}px
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[#07090e]/55 border border-white/12">
                        <span className="text-sm font-bold text-[#F8FAFC]">Background Brightness</span>
                        <div className="flex items-center gap-3">
                          <ConsoleSlider
                            ariaLabel="Background Brightness"
                            min={10}
                            max={100}
                            step={5}
                            value={settings.backgroundGlow}
                            onChange={(val) => void onUpdateSettings({ backgroundGlow: val })}
                            className="w-36 sm:w-44"
                          />
                          <span className="glass-pill px-2.5 py-1 rounded-xl text-xs font-mono font-extrabold text-[#F8FAFC] w-14 text-center">
                            {settings.backgroundGlow}%
                          </span>
                        </div>
                      </div>
                    </div>

                    <div
                      data-setting-id="glass-reflection"
                      className="space-y-2"
                    >
                      <div className="text-xs font-mono uppercase tracking-[0.12em] text-slate-400">
                        Glass Reflection Sheen
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        {GLASS_REFLECTION_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            data-nav-item
                            onClick={() => {
                              uiAudio.playNavHorizontal();
                              void onUpdateSettings({ glassReflection: opt.id });
                            }}
                            className={`console-btn text-left px-4 py-3 rounded-2xl border ${
                              (settings.glassReflection || 'subtle') === opt.id
                                ? 'bg-white/[0.15] border-white/40 text-[#F8FAFC]'
                                : 'bg-[#07090e]/50 border-white/10 text-slate-300 hover:border-white/25'
                            }`}
                          >
                            <div className="text-sm font-bold">{opt.label}</div>
                            <div className="text-xs text-slate-400">{opt.hint}</div>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </SectionPanel>

                {/* 13. Depth, Shadows & Borders */}
                <SectionPanel
                  settingId="surface-depth"
                  title="Depth, Shadows & Tile Borders"
                  subtitle="Dial in how boldly panels and tiles float off the background."
                  icon={<Layers className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                >
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <div className="text-xs font-mono uppercase tracking-[0.12em] text-slate-400">
                        Shadow &amp; Depth Intensity
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        {SHADOW_DEPTH_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            data-nav-item
                            onClick={() => {
                              uiAudio.playNavHorizontal();
                              void onUpdateSettings({ shadowDepth: opt.id });
                            }}
                            className={`console-btn text-left px-4 py-3 rounded-2xl border ${
                              (settings.shadowDepth || 'console') === opt.id
                                ? 'bg-white/[0.15] border-white/40 text-[#F8FAFC]'
                                : 'bg-[#07090e]/50 border-white/10 text-slate-300 hover:border-white/25'
                            }`}
                          >
                            <div className="text-sm font-bold">{opt.label}</div>
                            <div className="text-xs text-slate-400">{opt.hint}</div>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="text-xs font-mono uppercase tracking-[0.12em] text-slate-400">
                        Tile Border Style
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        {TILE_BORDER_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            data-nav-item
                            onClick={() => {
                              uiAudio.playNavHorizontal();
                              void onUpdateSettings({ tileBorderStyle: opt.id });
                            }}
                            className={`console-btn text-left px-4 py-3 rounded-2xl border ${
                              (settings.tileBorderStyle || 'beveled') === opt.id
                                ? 'bg-white/[0.15] border-white/40 text-[#F8FAFC]'
                                : 'bg-[#07090e]/50 border-white/10 text-slate-300 hover:border-white/25'
                            }`}
                          >
                            <div className="text-sm font-bold">{opt.label}</div>
                            <div className="text-xs text-slate-400">{opt.hint}</div>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </SectionPanel>

                {/* 14. Top Bar Widgets & Startup Screen */}
                <SectionPanel
                  settingId="topbar-widgets"
                  title="Top Bar Widgets & Startup Screen"
                  subtitle="Toggle live weather in the top bar, choose 12-hour or 24-hour clock format, and control the launch animation."
                  icon={<Clock className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                >
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <label className="console-btn flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#07090e]/55 border border-white/12 cursor-pointer">
                      <input
                        type="checkbox"
                        data-nav-item
                        checked={settings.showWeatherWidget !== false}
                        onChange={(e) =>
                          void onUpdateSettings({ showWeatherWidget: e.target.checked })
                        }
                        className="accent-slate-100 h-4.5 w-4.5"
                      />
                      <div>
                        <div className="text-sm font-bold text-[#F8FAFC]">Weather Widget</div>
                        <div className="text-xs text-slate-400">Show local temperature</div>
                      </div>
                    </label>

                    <label className="console-btn flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#07090e]/55 border border-white/12 cursor-pointer">
                      <input
                        type="checkbox"
                        data-nav-item
                        checked={settings.showSplashScreen !== false}
                        onChange={(e) =>
                          void onUpdateSettings({ showSplashScreen: e.target.checked })
                        }
                        className="accent-slate-100 h-4.5 w-4.5"
                      />
                      <div>
                        <div className="text-sm font-bold text-[#F8FAFC]">Startup Splash</div>
                        <div className="text-xs text-slate-400">Animated intro on launch</div>
                      </div>
                    </label>

                    <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-[#07090e]/55 border border-white/12">
                      <div>
                        <div className="text-sm font-bold text-[#F8FAFC]">Clock Format</div>
                        <div className="text-xs text-slate-400">Top bar &amp; Guide</div>
                      </div>
                      <div className="flex rounded-xl overflow-hidden border border-white/15">
                        {(['12h', '24h'] as ClockFormat[]).map((fmt) => (
                          <button
                            key={fmt}
                            type="button"
                            data-nav-item
                            onClick={() => {
                              uiAudio.playNavHorizontal();
                              void onUpdateSettings({ clockFormat: fmt });
                            }}
                            className={`px-3 py-1.5 text-xs font-extrabold ${
                              (settings.clockFormat || '12h') === fmt
                                ? 'bg-[#F8FAFC] text-slate-950'
                                : 'bg-white/[0.05] text-slate-300'
                            }`}
                          >
                            {fmt.toUpperCase()}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </SectionPanel>

                {/* Bottom Reset Appearance Panel */}
                <SectionPanel
                  settingId="reset-appearance"
                  title="Reset Appearance"
                  subtitle="Restore default themes, surface material, background preset, focus glow, scaling, and On-Screen Keyboard look without touching games, media, or profiles."
                  icon={<RotateCcw className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                  action={
                    <HoldConfirmButton
                      label="Reset Appearance"
                      holdLabel="Hold to Reset Appearance"
                      variant="amber"
                      reduceMotion={reduceMotion}
                      icon={<RotateCcw className="h-4 w-4 text-amber-200" />}
                      onConfirm={handleResetAppearance}
                    />
                  }
                >
                  <p className="text-xs text-slate-400">
                    Your installed games, ROM directories, bookmarks, saves, and hardware tier remain untouched.
                  </p>
                </SectionPanel>
              </>
            )}

            {/* ============================================================
                SUB-PAGE 4: FULLSCREEN & WINDOW
               ============================================================ */}
            {activeSection === 'fullscreen' && (
              <>
                <div className="glass-panel p-6 flex flex-wrap items-center justify-between gap-4">
                  <AnimatedHeading
                    as="h2"
                    size="app"
                    title="Fullscreen & Window"
                    icon={<Maximize2 className="h-6 w-6 text-slate-200" />}
                    subtitle="Choose Fullscreen (Default), Borderless, or Windowed mode, plus display sleep protection and cursor auto-hide."
                    reduceMotion={reduceMotion}
                  />
                  {onToggleFullscreen && (
                    <button
                      type="button"
                      data-nav-item
                      onClick={() => {
                        uiAudio.playConfirm();
                        void onToggleFullscreen();
                      }}
                      className={`console-btn px-5 py-3 rounded-2xl text-sm font-extrabold border flex items-center gap-2 ${
                        isFullscreen
                          ? 'bg-[#F8FAFC] border-white text-slate-950'
                          : 'glass-pill text-[#F8FAFC] hover:border-white/30'
                      }`}
                    >
                      {isFullscreen ? (
                        <Minimize2 className="h-4 w-4" />
                      ) : (
                        <Maximize2 className="h-4 w-4" />
                      )}
                      <span>{isFullscreen ? 'Exit Fullscreen Now' : 'Enter Fullscreen Now'}</span>
                    </button>
                  )}
                </div>

                <SectionPanel
                  settingId="fullscreen-launch"
                  title="Window & Startup Display Mode"
                  subtitle="Reece's Player launches in complete Fullscreen by default. Switch to non-exclusive Borderless or standard resizable Windowed anytime."
                  icon={<Monitor className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {(
                      [
                        {
                          id: 'fullscreen',
                          label: 'Fullscreen (Default)',
                          hint: 'Complete OS-level fullscreen on launch',
                        },
                        {
                          id: 'borderless',
                          label: 'Borderless',
                          hint: 'Frameless borderless display, non-exclusive',
                        },
                        {
                          id: 'windowed',
                          label: 'Windowed',
                          hint: 'Standard resizable desktop window frame',
                        },
                      ] as Array<{ id: WindowMode; label: string; hint: string }>
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        data-nav-item
                        onClick={() => {
                          uiAudio.playConfirm();
                          if (onSetWindowMode) {
                            void onSetWindowMode(opt.id);
                          } else {
                            updateFullscreenSetting('windowMode', opt.id);
                          }
                        }}
                        className={`console-btn text-left px-4 py-3 rounded-2xl border ${
                          activeWindowMode === opt.id
                            ? 'bg-[#F8FAFC] border-white text-slate-950'
                            : 'bg-[#07090e]/55 border-white/12 text-[#F8FAFC] hover:border-white/30'
                        }`}
                      >
                        <div className="text-sm font-extrabold">{opt.label}</div>
                        <div className="text-xs opacity-80 mt-0.5">{opt.hint}</div>
                      </button>
                    ))}
                  </div>
                </SectionPanel>

                <SectionPanel
                  settingId="fullscreen-cursor"
                  title="Auto-Hide Mouse Cursor After Inactivity"
                  subtitle="Hides the Windows pointer after 10 seconds without mouse movement (reappears immediately on move)."
                  icon={<MousePointerClick className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                  action={
                    <button
                      type="button"
                      data-nav-item
                      onClick={() =>
                        updateFullscreenSetting('autoHideCursor', !fsSettings.autoHideCursor)
                      }
                      className={`console-btn console-toggle-squash px-5 py-2.5 rounded-2xl text-xs lg:text-sm font-extrabold border ${
                        fsSettings.autoHideCursor
                          ? 'bg-[#F8FAFC] border-white text-slate-950'
                          : 'glass-pill text-[#F8FAFC] hover:border-white/30'
                      }`}
                    >
                      {fsSettings.autoHideCursor ? 'Auto-Hide ON' : 'Auto-Hide OFF'}
                    </button>
                  }
                >
                  <div className="text-xs lg:text-sm text-slate-300">
                    Pointer reappears instantly as soon as you move your mouse.
                  </div>
                </SectionPanel>

                <SectionPanel
                  settingId="fullscreen-bars"
                  title="Hide Top & Bottom Bars in Fullscreen"
                  subtitle="Ultra-clean borderless console view; press Xbox Guide or move to the top edge anytime."
                  icon={<EyeOff className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                  action={
                    <button
                      type="button"
                      data-nav-item
                      onClick={() =>
                        updateFullscreenSetting(
                          'hideBarsInFullscreen',
                          !fsSettings.hideBarsInFullscreen
                        )
                      }
                      className={`console-btn console-toggle-squash px-5 py-2.5 rounded-2xl text-xs lg:text-sm font-extrabold border ${
                        fsSettings.hideBarsInFullscreen
                          ? 'bg-[#F8FAFC] border-white text-slate-950'
                          : 'glass-pill text-[#F8FAFC] hover:border-white/30'
                      }`}
                    >
                      {fsSettings.hideBarsInFullscreen ? 'Hide Bars ON' : 'Hide Bars OFF'}
                    </button>
                  }
                >
                  <div className="text-xs lg:text-sm text-slate-300">
                    Keep your 4K TV edge-to-edge while keeping all apps one Guide press away.
                  </div>
                </SectionPanel>

                <SectionPanel
                  settingId="fullscreen-awake"
                  title="Keep Screen Awake in Fullscreen"
                  subtitle="Prevents Windows from dimming or sleeping your TV during movies, streams, or games."
                  icon={<Sun className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                  action={
                    <button
                      type="button"
                      data-nav-item
                      onClick={() =>
                        updateFullscreenSetting('keepScreenAwake', !fsSettings.keepScreenAwake)
                      }
                      className={`console-btn console-toggle-squash px-5 py-2.5 rounded-2xl text-xs lg:text-sm font-extrabold border ${
                        fsSettings.keepScreenAwake
                          ? 'bg-[#F8FAFC] border-white text-slate-950'
                          : 'glass-pill text-[#F8FAFC] hover:border-white/30'
                      }`}
                    >
                      {fsSettings.keepScreenAwake ? 'Keep Awake ON' : 'Keep Awake OFF'}
                    </button>
                  }
                >
                  <div className="text-xs lg:text-sm text-slate-300">
                    Automatically releases sleep lock as soon as you exit fullscreen or close the app.
                  </div>
                </SectionPanel>
              </>
            )}

            {/* ============================================================
                SUB-PAGE 2: HARDWARE & PERFORMANCE
               ============================================================ */}
            {activeSection === 'hardware' && (
              <>
                <div className="glass-panel p-6 flex flex-wrap items-center justify-between gap-4">
                  <AnimatedHeading
                    as="h2"
                    size="app"
                    title="Hardware & Performance"
                    icon={<Cpu className="h-6 w-6 text-slate-200" />}
                    subtitle="See what is inside your PC, how Reece's Player tunes itself for smooth speed, and what performance to expect."
                    reduceMotion={reduceMotion}
                  />
                  <button
                    type="button"
                    data-nav-item
                    onClick={() => {
                      uiAudio.playConfirm();
                      void handleSelectHardwareProfile(settings.hardwareProfile, true);
                    }}
                    className="console-btn glass-pill px-4 py-2.5 rounded-2xl text-xs lg:text-sm font-bold text-[#F8FAFC] hover:border-white/30"
                  >
                    Apply Recommended Visuals
                  </button>
                </div>

                {/* 1. Detected System Hardware */}
                <SectionPanel
                  settingId="detected-hardware"
                  title="Your PC Hardware"
                  subtitle="Detected automatically on startup so performance settings always match your machine."
                  icon={<Monitor className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                  action={
                    hwReport && (
                      <span className="glass-pill rounded-full px-3.5 py-1.5 text-xs font-mono text-slate-200">
                        Score: {hwReport.score}/100 · Recommended:{' '}
                        <strong className="text-[#F8FAFC]">
                          {HARDWARE_PROFILES[hwReport.recommendedTier].label}
                        </strong>
                      </span>
                    )
                  }
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                    <div className="rounded-2xl bg-[#07090e]/60 border border-white/10 p-4">
                      <div className="text-[11px] font-mono uppercase text-slate-400">Processor</div>
                      <div className="text-sm font-extrabold text-[#F8FAFC] mt-1 line-clamp-2">
                        {hwReport?.cpuBrand || telemetry.cpuModel}
                      </div>
                      <div className="text-xs font-mono text-slate-400 mt-1">
                        {hwReport
                          ? `${hwReport.cpuPhysicalCores} Cores / ${hwReport.cpuLogicalCores} Threads · ${hwReport.cpuSpeedGHz} GHz`
                          : `${telemetry.cpuCores} Threads`}
                      </div>
                    </div>

                    <div className="rounded-2xl bg-[#07090e]/60 border border-white/10 p-4">
                      <div className="text-[11px] font-mono uppercase text-slate-400">Graphics</div>
                      <div className="text-sm font-extrabold text-[#F8FAFC] mt-1 line-clamp-2">
                        {hwReport?.gpuModel || telemetry.gpuName}
                      </div>
                      <div className="text-xs font-mono text-slate-400 mt-1">
                        {vramDisplay}
                        {hwReport ? (hwReport.gpuIsIntegrated ? ' · Built-in' : ' · Dedicated') : ''}
                      </div>
                    </div>

                    <div className="rounded-2xl bg-[#07090e]/60 border border-white/10 p-4">
                      <div className="text-[11px] font-mono uppercase text-slate-400">Memory</div>
                      <div className="text-sm font-extrabold text-[#F8FAFC] mt-1">
                        {telemetry.ramTotalGB.toFixed(1)} GB RAM
                      </div>
                      <div className="text-xs font-mono text-slate-400 mt-1">
                        {telemetry.ramUsedGB.toFixed(1)} GB in use ({telemetry.ramPercent.toFixed(0)}%)
                      </div>
                    </div>

                    <div className="rounded-2xl bg-[#07090e]/60 border border-white/10 p-4">
                      <div className="text-[11px] font-mono uppercase text-slate-400">System</div>
                      <div className="text-sm font-extrabold text-[#F8FAFC] mt-1 line-clamp-2">
                        {telemetry.osName}
                      </div>
                      <div className="text-xs font-mono text-slate-400 mt-1">
                        Video Engine: {hwReport?.recommendedHwEncoder || 'Auto'}
                      </div>
                    </div>
                  </div>
                </SectionPanel>

                {/* 2. Automatic Performance Tuning */}
                <SectionPanel
                  settingId="hardware-profile"
                  title="Automatic Performance Tuning"
                  subtitle="Keep Auto-Optimization on for hassle-free tuning, or pick a manual profile below."
                  icon={<SlidersHorizontal className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                  action={
                    <div className="flex flex-wrap gap-2 text-xs font-mono text-slate-200">
                      <span className="px-2.5 py-1 rounded-lg bg-white/[0.07] border border-white/10">
                        Xbox {effectivePreset.xemuSurfaceScale}x
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-white/[0.07] border border-white/10">
                        Video Quality {effectivePreset.ffmpegCrf}
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-white/[0.07] border border-white/10">
                        Effects {Math.round(effectivePreset.particleBudget * 100)}%
                      </span>
                    </div>
                  }
                >
                  <button
                    type="button"
                    data-nav-item
                    onClick={() => {
                      uiAudio.playConfirm();
                      void handleSelectHardwareProfile('auto', true);
                    }}
                    className={`console-tile w-full text-left rounded-2xl p-5 border flex flex-wrap items-center justify-between gap-4 ${
                      settings.hardwareProfile === 'auto'
                        ? 'bg-white/[0.15] border-white/40 text-[#F8FAFC]'
                        : 'bg-[#07090e]/52 border-white/12 text-slate-200 hover:border-white/28'
                    }`}
                  >
                    <div className="space-y-1 max-w-2xl">
                      <div className="flex items-center gap-2.5">
                        <span className="text-base font-extrabold text-[#F8FAFC]">
                          Automatic Optimization (Recommended)
                        </span>
                        {settings.hardwareProfile === 'auto' && (
                          <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                            Active
                          </span>
                        )}
                      </div>
                      <p className="text-xs lg:text-sm text-slate-300">
                        Automatically selected{' '}
                        <strong className="text-[#F8FAFC]">
                          {HARDWARE_PROFILES[hwReport?.recommendedTier ?? effectiveHardwareTier].label}
                        </strong>{' '}
                        based on your PC&apos;s processor, graphics card, and memory.
                      </p>
                    </div>
                    <span className="text-xs font-mono px-3 py-1.5 rounded-xl bg-white/[0.08] border border-white/14 text-slate-200 shrink-0">
                      Auto → {HARDWARE_PROFILES[hwReport?.recommendedTier ?? effectiveHardwareTier].shortLabel}
                    </span>
                  </button>

                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
                    {HARDWARE_TIER_ORDER.map((id) => {
                      const preset = HARDWARE_PROFILES[id];
                      const isManualActive = settings.hardwareProfile === id;
                      const isAutoSelected =
                        settings.hardwareProfile === 'auto' && effectiveHardwareTier === id;

                      return (
                        <button
                          key={id}
                          type="button"
                          data-nav-item
                          onClick={() => {
                            uiAudio.playConfirm();
                            void handleSelectHardwareProfile(id);
                          }}
                          className={`console-tile text-left rounded-2xl p-4 border flex flex-col justify-between gap-3 ${
                            isManualActive
                              ? 'bg-white/[0.15] border-white/40 text-[#F8FAFC]'
                              : isAutoSelected
                              ? 'bg-white/[0.08] border-emerald-400/35 text-slate-100'
                              : 'bg-[#07090e]/50 border-white/10 text-slate-300 hover:border-white/25'
                          }`}
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-extrabold text-[#F8FAFC]">
                                {preset.label}
                              </span>
                              {isManualActive && (
                                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-white/15 border border-white/25 text-[#F8FAFC]">
                                  Manual
                                </span>
                              )}
                              {isAutoSelected && (
                                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/35 text-emerald-200">
                                  Auto
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-mono text-slate-400">
                              {preset.targetHardware}
                            </div>
                            <p className="text-xs text-slate-400 leading-relaxed">
                              {preset.summary}
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-1.5 text-[10px] font-mono text-slate-300 pt-2 border-t border-white/10">
                            <span className="px-2 py-0.5 rounded bg-white/[0.06]">
                              Xbox {preset.xemuSurfaceScale}x
                            </span>
                            <span className="px-2 py-0.5 rounded bg-white/[0.06]">
                              {Math.round(preset.particleBudget * 100)}% FX
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </SectionPanel>

                {/* 3. Performance Expectations for this PC */}
                {hwReport && (
                  <SectionPanel
                    settingId="performance-expectations"
                    title="Performance Expectations for this PC"
                    subtitle="Here is what you can expect when navigating menus, watching 4K movies, and playing classic consoles on this computer."
                    icon={<Gauge className="h-5 w-5" />}
                    highlightedId={highlightedSettingId}
                  >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      <div className="rounded-2xl bg-[#07090e]/55 border border-white/10 p-4 space-y-1">
                        <div className="text-xs font-mono uppercase tracking-wider text-slate-400">
                          Menus &amp; Living-Room Animations
                        </div>
                        <p className="text-sm text-slate-200 leading-relaxed">
                          {hwReport.expectations.uiAndAnimations}
                        </p>
                      </div>

                      <div className="rounded-2xl bg-[#07090e]/55 border border-white/10 p-4 space-y-1">
                        <div className="text-xs font-mono uppercase tracking-wider text-slate-400">
                          4K Local Movies &amp; HDR
                        </div>
                        <p className="text-sm text-slate-200 leading-relaxed">
                          {hwReport.expectations.media4kAndHdr}
                        </p>
                      </div>

                      <div className="rounded-2xl bg-[#07090e]/55 border border-white/10 p-4 space-y-1">
                        <div className="text-xs font-mono uppercase tracking-wider text-slate-400">
                          Atari 2600 &amp; PlayStation 1
                        </div>
                        <p className="text-sm text-slate-200 leading-relaxed">
                          {hwReport.expectations.retroAtariPs1}
                        </p>
                      </div>

                      <div className="rounded-2xl bg-[#07090e]/55 border border-white/10 p-4 space-y-1">
                        <div className="text-xs font-mono uppercase tracking-wider text-slate-400">
                          GameCube / Wii &amp; PlayStation 2
                        </div>
                        <p className="text-sm text-slate-200 leading-relaxed">
                          {hwReport.expectations.retroGcPs2}
                        </p>
                      </div>

                      <div className="md:col-span-2 rounded-2xl bg-[#07090e]/55 border border-white/10 p-4 space-y-1">
                        <div className="text-xs font-mono uppercase tracking-wider text-slate-400">
                          Original Xbox
                        </div>
                        <p className="text-sm text-slate-200 leading-relaxed">
                          {hwReport.expectations.retroXbox}
                        </p>
                      </div>
                    </div>
                  </SectionPanel>
                )}
              </>
            )}

            {/* ============================================================
                SUB-PAGE 3: AUDIO & FEEDBACK
               ============================================================ */}
            {activeSection === 'audio' && (
              <>
                <div className="glass-panel p-6 flex flex-wrap items-center justify-between gap-4">
                  <AnimatedHeading
                    as="h2"
                    size="app"
                    title="Audio & Feedback"
                    icon={<Volume2 className="h-6 w-6 text-slate-200" />}
                    subtitle="Control the calming 432Hz background synth, modern console click sounds, and master volume."
                    reduceMotion={reduceMotion}
                  />
                  <span
                    className={`text-xs font-mono uppercase tracking-wider px-3.5 py-1.5 rounded-full border shrink-0 ${
                      settings.classicUiMode
                        ? 'bg-amber-500/15 border-amber-400/35 text-amber-200'
                        : settings.ambientAudioEnabled
                        ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                        : 'bg-white/[0.06] border-white/15 text-slate-300'
                    }`}
                  >
                    {settings.classicUiMode
                      ? 'Muted in Classic Mode'
                      : settings.ambientAudioEnabled
                      ? 'Pure 432Hz Active'
                      : 'Ambient Off'}
                  </span>
                </div>

                {settings.classicUiMode && (
                  <div className="rounded-2xl px-5 py-3.5 bg-amber-500/12 border border-amber-400/35 text-sm text-amber-100 flex flex-wrap items-center justify-between gap-3">
                    <span>
                      Classic Layout Mode is currently turned on, which mutes menu clicks and the
                      432Hz background synth.
                    </span>
                    <button
                      type="button"
                      data-nav-item
                      onClick={() => {
                        void onUpdateSettings({ classicUiMode: false });
                        uiAudio.playConfirm();
                      }}
                      className="console-btn px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold"
                    >
                      Enable Console Audio
                    </button>
                  </div>
                )}

                {/* 1. Background Console Music Toggle */}
                <SectionPanel
                  settingId="ambient-synth"
                  title="Calm Console Soundtrack"
                  subtitle="Play uplifting, peaceful multi-instrument songs or your own open-source music while browsing. Automatically fades to 0% whenever games, movies, or streams start."
                  icon={<Music className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                  action={
                    <button
                      type="button"
                      data-nav-item
                      onClick={() => {
                        const next = !settings.ambientAudioEnabled;
                        void onUpdateSettings({ ambientAudioEnabled: next });
                        if (next) uiAudio.playConfirm();
                        else uiAudio.playBack();
                      }}
                      className={`console-btn px-5 py-2.5 rounded-2xl text-xs lg:text-sm font-extrabold border ${
                        settings.ambientAudioEnabled && !settings.classicUiMode
                          ? 'bg-[#F8FAFC] border-white text-slate-950'
                          : 'glass-pill text-[#F8FAFC] hover:border-white/30'
                      }`}
                    >
                      {settings.ambientAudioEnabled ? 'Music ON' : 'Turn Music ON'}
                    </button>
                  }
                >
                  <div className="space-y-3">
                    <div className="text-xs lg:text-sm text-slate-300">
                      {settings.ambientAudioEnabled
                        ? musicLib.sourceMode === 'custom-library' && musicLib.tracks.length > 0
                          ? `Playing your open-source / local music library (${musicLib.tracks.length} track${musicLib.tracks.length === 1 ? '' : 's'}) with smooth fade-in.`
                          : `Playing built-in soundtrack: ${
                              BUILT_IN_MUSIC_TRACKS.find(
                                (t) =>
                                  t.id ===
                                  (musicLib.cycleMenuMusic
                                    ? playingBuiltInTrackId
                                    : musicLib.builtInTrack)
                              )?.title ?? 'Morning Horizon'
                            }${musicLib.cycleMenuMusic ? ' · Auto-cycling every ~2.5 min' : ''}.`
                        : 'Background console music is currently off. Turn it on to enjoy calm, cheerful multi-instrument songs, Minecraft-inspired felt piano, or your own tracks.'}
                    </div>

                    {/* Cycle Through All Menu Music Toggle + Next Song Skip */}
                    <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#07090e]/55 border border-white/12">
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-sm font-extrabold text-[#F8FAFC] flex items-center gap-2">
                          <Repeat className="h-4 w-4 text-sky-300 shrink-0" />
                          <span>Cycle Through All Menu Music</span>
                        </div>
                        <div className="text-xs text-slate-400">
                          Automatically crossfades seamlessly every ~2.5 minutes across all 10 musical
                          built-in soundtracks{musicLib.tracks.length > 0 ? ` + ${musicLib.tracks.length} local tracks` : ''} through a warm reverb bus.
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {musicLib.cycleMenuMusic && settings.ambientAudioEnabled && !settings.classicUiMode && (
                          <button
                            type="button"
                            data-nav-item
                            onClick={() => {
                              uiAudio.playTabSwitch();
                              uiAudio.advanceCycleTrack();
                            }}
                            className="console-btn glass-pill px-3.5 py-2 rounded-xl text-xs font-bold text-[#F8FAFC] flex items-center gap-1.5"
                          >
                            <SkipForward className="h-3.5 w-3.5" />
                            <span>Next Song</span>
                          </button>
                        )}
                        <button
                          type="button"
                          data-nav-item
                          onClick={() => {
                            const nextCycle = !musicLib.cycleMenuMusic;
                            if (nextCycle) uiAudio.playConfirm();
                            else uiAudio.playBack();
                            void updateMusicLibrary({ cycleMenuMusic: nextCycle }, nextCycle);
                          }}
                          className={`console-btn px-4 py-2 rounded-xl text-xs lg:text-sm font-extrabold border ${
                            musicLib.cycleMenuMusic
                              ? 'bg-[#F8FAFC] border-white text-slate-950'
                              : 'glass-pill text-[#F8FAFC] hover:border-white/30'
                          }`}
                        >
                          {musicLib.cycleMenuMusic ? 'Cycle ON' : 'Cycle OFF'}
                        </button>
                      </div>
                    </div>
                  </div>
                </SectionPanel>

                {/* 1b. Built-In Calm & Happy Multi-Instrument Songs */}
                <SectionPanel
                  settingId="music-soundtracks"
                  title="Built-In Console Soundtracks"
                  subtitle="10 peaceful, uplifting 432Hz multi-instrument & Minecraft-style felt piano themes — blended smoothly through warm studio reverb — plus Pure 432Hz Sanctuary."
                  icon={<Sparkles className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {BUILT_IN_MUSIC_TRACKS.map((track) => {
                      const effectiveBuiltInId = musicLib.cycleMenuMusic
                        ? playingBuiltInTrackId
                        : musicLib.builtInTrack;
                      const isSelected =
                        musicLib.sourceMode === 'built-in' && effectiveBuiltInId === track.id;
                      const isPlaying =
                        isSelected && settings.ambientAudioEnabled && !settings.classicUiMode;
                      return (
                        <button
                          key={track.id}
                          type="button"
                          data-nav-item
                          onClick={() => void handleSelectBuiltInSong(track.id)}
                          className={`console-tile text-left rounded-2xl p-4 border space-y-1.5 ${
                            isSelected
                              ? 'bg-white/[0.15] border-white/40 text-[#F8FAFC]'
                              : 'bg-[#07090e]/55 border-white/10 text-slate-200 hover:border-white/28'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-2 text-sm lg:text-[15px] font-extrabold text-[#F8FAFC]">
                              <Play className="h-3.5 w-3.5 fill-current shrink-0" />
                              <span>{track.title}</span>
                            </span>
                            <span
                              className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-full ${
                                isPlaying
                                  ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/35'
                                  : isSelected
                                  ? 'bg-white/15 text-slate-100'
                                  : 'bg-white/[0.06] text-slate-400'
                              }`}
                            >
                              {isPlaying ? 'Playing' : track.bpm > 0 ? `${track.bpm} BPM` : 'Ambient'}
                            </span>
                          </div>
                          <p className="text-xs text-slate-300/90 leading-relaxed">
                            {track.subtitle}
                          </p>
                          <div className="text-[11px] font-mono text-slate-400 pt-1">
                            {track.instruments}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </SectionPanel>

                {/* 1c. Open-Source / Custom Music Library */}
                <SectionPanel
                  settingId="open-source-music"
                  title="Open-Source & Local Music Library"
                  subtitle="Load royalty-free, Creative Commons, or local MP3, OGG, WAV, or FLAC songs to play as your living-room console soundtrack with automatic ducking."
                  icon={<FolderOpen className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                  action={
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        data-nav-item
                        onClick={() => void handlePickMusicFiles()}
                        className="console-btn glass-pill px-3.5 py-2 rounded-xl text-xs font-bold text-[#F8FAFC] flex items-center gap-1.5"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add Tracks</span>
                      </button>
                      <button
                        type="button"
                        data-nav-item
                        onClick={() => void handlePickMusicFolder()}
                        className="console-btn glass-pill px-3.5 py-2 rounded-xl text-xs font-bold text-[#F8FAFC] flex items-center gap-1.5"
                      >
                        <FolderOpen className="h-3.5 w-3.5" />
                        <span>Choose Folder</span>
                      </button>
                    </div>
                  }
                >
                  {musicLib.folderPath && (
                    <div className="text-xs font-mono text-slate-400 truncate">
                      Folder: {musicLib.folderPath}
                    </div>
                  )}

                  {musicLib.tracks.length > 0 ? (
                    <div className="space-y-3">
                      {/* Playback Transport & Shuffle/Loop Controls */}
                      <div className="flex flex-wrap items-center justify-between gap-2.5 p-3 rounded-2xl bg-[#07090e]/55 border border-white/10">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            data-nav-item
                            onClick={() => {
                              const prev = uiAudio.stepCustomTrack(-1);
                              if (prev) {
                                void updateMusicLibrary(
                                  { sourceMode: 'custom-library', activeCustomTrackId: prev.id },
                                  true
                                );
                              }
                            }}
                            aria-label="Previous Track"
                            className="console-btn glass-pill h-10 w-10 rounded-xl flex items-center justify-center text-[#F8FAFC]"
                          >
                            <SkipBack className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            data-nav-item
                            onClick={() => {
                              const next = uiAudio.stepCustomTrack(1);
                              if (next) {
                                void updateMusicLibrary(
                                  { sourceMode: 'custom-library', activeCustomTrackId: next.id },
                                  true
                                );
                              }
                            }}
                            aria-label="Next Track"
                            className="console-btn glass-pill h-10 w-10 rounded-xl flex items-center justify-center text-[#F8FAFC]"
                          >
                            <SkipForward className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            data-nav-item
                            onClick={() => {
                              uiAudio.playConfirm();
                              void updateMusicLibrary({ shuffle: !musicLib.shuffle });
                            }}
                            className={`console-btn px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 ${
                              musicLib.shuffle
                                ? 'bg-[#F8FAFC] text-slate-950 border-white'
                                : 'glass-pill text-slate-200 border-white/15'
                            }`}
                          >
                            <Shuffle className="h-3.5 w-3.5" />
                            <span>Shuffle {musicLib.shuffle ? 'ON' : 'OFF'}</span>
                          </button>
                          <button
                            type="button"
                            data-nav-item
                            onClick={() => {
                              uiAudio.playConfirm();
                              void updateMusicLibrary({ loop: !musicLib.loop });
                            }}
                            className={`console-btn px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 ${
                              musicLib.loop
                                ? 'bg-[#F8FAFC] text-slate-950 border-white'
                                : 'glass-pill text-slate-200 border-white/15'
                            }`}
                          >
                            <Repeat className="h-3.5 w-3.5" />
                            <span>Loop {musicLib.loop ? 'ON' : 'OFF'}</span>
                          </button>
                        </div>

                        <HoldConfirmButton
                          label="Clear Library"
                          holdLabel="Hold to Clear Music"
                          variant="danger"
                          compact
                          reduceMotion={reduceMotion}
                          icon={<Trash2 className="h-3.5 w-3.5" />}
                          onConfirm={() =>
                            updateMusicLibrary({
                              sourceMode: 'built-in',
                              folderPath: null,
                              tracks: [],
                              activeCustomTrackId: null,
                            })
                          }
                        />
                      </div>

                      {/* Selectable Track List */}
                      <div className="space-y-1.5 max-h-56 overflow-y-auto console-rail-scroll px-2.5 py-2 -mx-2">
                        {musicLib.tracks.map((track) => {
                          const activeId = playingCustomTrackId ?? musicLib.activeCustomTrackId;
                          const isCurrent =
                            musicLib.sourceMode === 'custom-library' && activeId === track.id;
                          return (
                            <div
                              key={track.id}
                              className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 ${
                                isCurrent
                                  ? 'bg-white/[0.14] border-white/35 text-[#F8FAFC]'
                                  : 'bg-[#07090e]/50 border-white/10 text-slate-300'
                              }`}
                            >
                              <button
                                type="button"
                                data-nav-item
                                onClick={() => {
                                  uiAudio.playConfirm();
                                  void updateMusicLibrary(
                                    {
                                      sourceMode: 'custom-library',
                                      activeCustomTrackId: track.id,
                                    },
                                    true
                                  );
                                }}
                                className="flex-1 min-w-0 text-left flex items-center gap-2.5 py-1"
                              >
                                <Play className="h-3.5 w-3.5 shrink-0 fill-current" />
                                <span className="text-xs lg:text-sm font-bold truncate">
                                  {track.title}
                                </span>
                                {isCurrent && settings.ambientAudioEnabled && (
                                  <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/35 shrink-0">
                                    Now Playing
                                  </span>
                                )}
                              </button>
                              <button
                                type="button"
                                data-nav-item
                                aria-label={`Remove ${track.title}`}
                                onClick={() => void handleRemoveMusicTrack(track.id)}
                                className="h-8 w-8 rounded-lg bg-white/[0.06] hover:bg-rose-500/25 text-slate-300 hover:text-rose-200 flex items-center justify-center shrink-0"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-2xl bg-[#07090e]/45 border border-white/10 p-4 text-xs lg:text-sm text-slate-300">
                      No local tracks added yet. Use <strong>Add Tracks</strong> or{' '}
                      <strong>Choose Folder</strong> above to load royalty-free or open-source
                      music (MP3, OGG, WAV, FLAC, M4A) — or enjoy the 10 built-in multi-instrument
                      songs above.
                    </div>
                  )}
                </SectionPanel>

                {/* 2. Console Click & Navigation Sounds */}
                <SectionPanel
                  settingId="ui-feedback-sounds"
                  title="Console Click & Navigation Sounds"
                  subtitle="Refined woody-glass ticks, warm confirmation chimes, soft back whooshes, and gentle menu swells."
                  icon={<Volume2 className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                  action={
                    <button
                      type="button"
                      data-nav-item
                      onClick={() => {
                        const next = !settings.uiSoundsEnabled;
                        void onUpdateSettings({ uiSoundsEnabled: next });
                        if (next) uiAudio.playConfirm();
                      }}
                      className={`console-btn px-5 py-2.5 rounded-2xl text-xs lg:text-sm font-extrabold border ${
                        settings.uiSoundsEnabled && !settings.classicUiMode
                          ? 'bg-[#F8FAFC] border-white text-slate-950'
                          : 'glass-pill text-[#F8FAFC] hover:border-white/30'
                      }`}
                    >
                      {settings.uiSoundsEnabled ? 'Sounds ON' : 'Turn Sounds ON'}
                    </button>
                  }
                >
                  <div className="text-xs lg:text-sm text-slate-300">
                    {settings.uiSoundsEnabled
                      ? 'Subtle feedback sounds play as you move across tiles, press confirm, or open menus.'
                      : 'Menu click and navigation sounds are currently muted.'}
                  </div>
                </SectionPanel>

                {/* 3. Master Menu & Synth Volume */}
                <SectionPanel
                  settingId="master-volume"
                  title="Master Menu & Synth Volume"
                  subtitle="Adjust smoothly with your mouse or D-Pad Left / Right. Stays synced with the Guide and Quick Panel."
                  icon={<SlidersHorizontal className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-[#07090e]/55 border border-white/12">
                    <span className="text-sm font-bold text-[#F8FAFC]">Volume Level</span>
                    <div className="flex items-center gap-4">
                      <ConsoleSlider
                        ariaLabel="Master Menu and Synth Volume"
                        min={0}
                        max={1}
                        step={0.05}
                        value={settings.audioVolume}
                        onChange={(val) => void onUpdateSettings({ audioVolume: val })}
                        className="w-52 sm:w-64"
                      />
                      <span className="glass-pill px-3 py-1 rounded-xl text-sm font-mono font-extrabold text-[#F8FAFC] w-16 text-center">
                        {Math.round(settings.audioVolume * 100)}%
                      </span>
                    </div>
                  </div>
                </SectionPanel>

                {/* 3b. Music Fade & Crossfade Duration */}
                <SectionPanel
                  settingId="music-fade-duration"
                  title="Music Fade & Crossfade Duration"
                  subtitle="Control how slowly console music fades in, blends between songs during cycling, and recovers after games or movies."
                  icon={<Repeat className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-[#07090e]/55 border border-white/12">
                    <span className="text-sm font-bold text-[#F8FAFC]">
                      Fade &amp; Blend Time
                    </span>
                    <div className="flex items-center gap-4">
                      <ConsoleSlider
                        ariaLabel="Music Fade and Crossfade Duration"
                        min={1}
                        max={6}
                        step={0.5}
                        value={settings.musicFadeDurationSec ?? 3.5}
                        onChange={(val) =>
                          void onUpdateSettings({ musicFadeDurationSec: val })
                        }
                        className="w-52 sm:w-64"
                      />
                      <span className="glass-pill px-3 py-1 rounded-xl text-sm font-mono font-extrabold text-[#F8FAFC] w-16 text-center">
                        {(settings.musicFadeDurationSec ?? 3.5).toFixed(1)}s
                      </span>
                    </div>
                  </div>
                </SectionPanel>

                {/* 4. Try 432Hz Synth Moods */}
                <SectionPanel
                  settingId="synth-mood-preview"
                  title="Try 432Hz Moods"
                  subtitle="Each hub gently shifts the 432Hz harmony. Press any mood below to listen right away."
                  icon={<Sparkles className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                >
                  <div className="flex flex-wrap gap-2.5">
                    {(
                      [
                        ['home', 'Home (Bright)'],
                        ['vault', 'Retro Vault (Warm)'],
                        ['media', '4K Cinema (Deep)'],
                        ['settings', 'Settings (Calm)'],
                      ] as Array<[NavTab, string]>
                    ).map(([moodTab, label]) => {
                      const isCurrent =
                        settings.ambientAudioEnabled &&
                        !settings.classicUiMode &&
                        activeMoodPreview === moodTab;
                      return (
                        <button
                          key={moodTab}
                          type="button"
                          data-nav-item
                          onClick={() => {
                            if (!settings.ambientAudioEnabled) {
                              void onUpdateSettings({ ambientAudioEnabled: true });
                            }
                            const nextMood = uiAudio.previewMood(moodTab);
                            setActiveMoodPreview(nextMood);
                          }}
                          className={`console-btn px-4 py-2.5 rounded-xl text-xs lg:text-sm font-bold border ${
                            isCurrent
                              ? 'bg-[#F8FAFC] text-slate-950 border-white'
                              : 'glass-pill text-[#F8FAFC] border-white/15 hover:border-white/30'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </SectionPanel>

                {/* 5. Test Button Sounds */}
                <SectionPanel
                  settingId="foley-audition"
                  title="Test Button Sounds"
                  subtitle="Preview each navigation and menu sound effect at your current volume."
                  icon={<Headphones className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                >
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      data-nav-item
                      onClick={() => uiAudio.playNavHorizontal()}
                      className="console-btn glass-pill px-4 py-2 rounded-xl text-xs lg:text-sm font-bold text-[#F8FAFC]"
                    >
                      Side Tick
                    </button>
                    <button
                      type="button"
                      data-nav-item
                      onClick={() => uiAudio.playNavVertical()}
                      className="console-btn glass-pill px-4 py-2 rounded-xl text-xs lg:text-sm font-bold text-[#F8FAFC]"
                    >
                      Row Tick
                    </button>
                    <button
                      type="button"
                      data-nav-item
                      onClick={() => uiAudio.playConfirm()}
                      className="console-btn glass-pill px-4 py-2 rounded-xl text-xs lg:text-sm font-bold text-[#F8FAFC]"
                    >
                      Confirm Chime
                    </button>
                    <button
                      type="button"
                      data-nav-item
                      onClick={() => uiAudio.playBack()}
                      className="console-btn glass-pill px-4 py-2 rounded-xl text-xs lg:text-sm font-bold text-[#F8FAFC]"
                    >
                      Back Whoosh
                    </button>
                    <button
                      type="button"
                      data-nav-item
                      onClick={() => uiAudio.playMenuOpen()}
                      className="console-btn glass-pill px-4 py-2 rounded-xl text-xs lg:text-sm font-bold text-[#F8FAFC]"
                    >
                      Menu Swell
                    </button>
                  </div>
                </SectionPanel>
              </>
            )}

            {/* ============================================================
                SUB-PAGE: CONSOLE QUICK SETUP WIZARD
               ============================================================ */}
            {activeSection === 'quick-setup' &&
              (() => {
                const consoleMeta =
                  QUICK_SETUP_CONSOLES.find((c) => c.id === quickConsole) ??
                  QUICK_SETUP_CONSOLES[0];
                const activeEmu = emulators.find((e) => e.id === quickConsole) ?? null;
                const consoleGamesCount = games.filter((g) => g.platform === quickConsole).length;
                const romDir = settings.romDirectories[quickConsole] || 'Default roms folder';

                const isEmuReady = Boolean(activeEmu?.installed);
                const isBiosReady =
                  consoleMeta.biosMode === 'none'
                    ? true
                    : consoleMeta.biosMode === 'xbox'
                    ? Boolean(
                        xboxStatus?.mcpx.ready && xboxStatus?.bios.ready && xboxStatus?.hdd.ready
                      )
                    : consoleMeta.biosMode === 'ps1'
                    ? Boolean(biosStatus?.ps1Ready)
                    : Boolean(biosStatus?.ps2Ready);
                const isControllerReady = Boolean(activeEmu?.controllerConfigured);
                const isRomsReady = consoleGamesCount > 0;

                const readyChecks = [isEmuReady, isBiosReady, isControllerReady, isRomsReady];
                const remainingCount = readyChecks.filter((ok) => !ok).length;
                const allReady = remainingCount === 0;

                const checkConsoleReadiness = (platformId: ConsolePlatform): boolean => {
                  const m = QUICK_SETUP_CONSOLES.find((c) => c.id === platformId);
                  const e = emulators.find((em) => em.id === platformId);
                  if (!m || !e?.installed || !e.controllerConfigured) return false;
                  if (m.biosMode === 'ps1' && !biosStatus?.ps1Ready) return false;
                  if (m.biosMode === 'ps2' && !biosStatus?.ps2Ready) return false;
                  if (
                    m.biosMode === 'xbox' &&
                    (!xboxStatus?.mcpx.ready || !xboxStatus?.bios.ready || !xboxStatus?.hdd.ready)
                  ) {
                    return false;
                  }
                  return games.some((g) => g.platform === platformId);
                };

                const runQuickInstallEmulator = async () => {
                  setQuickBusy('install');
                  setQuickNotice(null);
                  try {
                    const res = await window.electronAPI.emulators.installOne(quickConsole);
                    setQuickNotice({ ok: res.success, text: res.message });
                    await onRefreshStatuses();
                  } catch (err) {
                    setQuickNotice({
                      ok: false,
                      text: `Failed to install ${consoleMeta.emulatorTitle}: ${String(err)}`,
                    });
                  } finally {
                    setQuickBusy(null);
                  }
                };

                const runQuickSyncController = async () => {
                  setQuickBusy('controller');
                  setQuickNotice(null);
                  try {
                    const res = await window.electronAPI.emulators.syncControllerDb(
                      getConnectedControllerIds()
                    );
                    setQuickNotice({ ok: res.success, text: res.message });
                    await onRefreshStatuses();
                  } catch (err) {
                    setQuickNotice({
                      ok: false,
                      text: `Failed to sync controller profiles: ${String(err)}`,
                    });
                  } finally {
                    setQuickBusy(null);
                  }
                };

                const runQuickScanRoms = async () => {
                  setQuickBusy('scan');
                  setQuickNotice(null);
                  try {
                    if (onScanRoms) {
                      await onScanRoms(quickConsole);
                    } else {
                      await window.electronAPI.library.scanRoms(quickConsole);
                    }
                    await onRefreshStatuses();
                    setQuickNotice({
                      ok: true,
                      text: `Scanned ${consoleMeta.label} ROM folder.`,
                    });
                  } catch (err) {
                    setQuickNotice({
                      ok: false,
                      text: `Failed to scan ROMs: ${String(err)}`,
                    });
                  } finally {
                    setQuickBusy(null);
                  }
                };

                const activeBiosPath =
                  consoleMeta.biosMode === 'ps1'
                    ? biosStatus?.ps1Dir || settings.ps1BiosDir || 'Not configured'
                    : biosStatus?.ps2Dir || settings.ps2BiosDir || 'Not configured';

                return (
                  <>
                    <div className="glass-panel p-6 lg:p-7 flex flex-wrap items-center justify-between gap-4">
                      <AnimatedHeading
                        as="h2"
                        size="app"
                        title="Console Quick Setup"
                        icon={<Wrench className="h-7 w-7 text-slate-200" />}
                        subtitle="Pick any console below and walk through its live 4-step readiness checklist to get playing fast."
                        reduceMotion={reduceMotion}
                      />
                    </div>

                    {/* 1. Console Selector Strip */}
                    <SectionPanel
                      settingId="quick-setup-wizard"
                      title="Choose a Console Station"
                      subtitle="Select which console you want to inspect and prepare right now."
                      icon={<Gamepad2 className="h-5 w-5" />}
                      highlightedId={highlightedSettingId}
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-3 xl:grid-cols-5 gap-2.5">
                        {QUICK_SETUP_CONSOLES.map((c) => {
                          const isSelected = quickConsole === c.id;
                          const ready = checkConsoleReadiness(c.id);
                          return (
                            <button
                              key={c.id}
                              type="button"
                              data-nav-item
                              onClick={() => {
                                uiAudio.playNavHorizontal();
                                setQuickConsole(c.id);
                                setQuickNotice(null);
                              }}
                              className={`console-btn text-left px-4 py-3 rounded-2xl border flex items-center justify-between gap-2 ${
                                isSelected
                                  ? 'bg-white/[0.16] border-white/45 text-[#F8FAFC]'
                                  : 'bg-[#07090e]/55 border-white/10 text-slate-300 hover:border-white/28'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="text-sm font-extrabold truncate">{c.short}</div>
                                <div className="text-xs text-slate-400 truncate">{c.label}</div>
                              </div>
                              <span
                                className={`h-2.5 w-2.5 rounded-full shrink-0 ${
                                  ready ? 'bg-emerald-400' : 'bg-amber-400'
                                }`}
                              />
                            </button>
                          );
                        })}
                      </div>

                      {/* Overall Console Readiness Banner */}
                      <div
                        className={`rounded-2xl px-5 py-4 border flex flex-wrap items-center justify-between gap-3 ${
                          allReady
                            ? 'bg-emerald-500/14 border-emerald-400/40 text-emerald-100'
                            : 'bg-amber-500/12 border-amber-400/35 text-amber-100'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {allReady ? (
                            <CheckCircle2 className="h-6 w-6 text-emerald-400 shrink-0" />
                          ) : (
                            <AlertCircle className="h-6 w-6 text-amber-400 shrink-0" />
                          )}
                          <div>
                            <div className="text-base lg:text-lg font-extrabold">
                              {allReady
                                ? `Ready to Play — ${consoleMeta.label} is 100% set up!`
                                : `${remainingCount} step${remainingCount === 1 ? '' : 's'} remaining for ${consoleMeta.label}`}
                            </div>
                            <div className="text-xs lg:text-sm opacity-90">
                              {allReady
                                ? `${consoleMeta.emulatorTitle}, BIOS, controller profile, and ${consoleGamesCount} game${consoleGamesCount === 1 ? '' : 's'} are ready.`
                                : 'Use the one-click actions below to complete each missing check.'}
                            </div>
                          </div>
                        </div>
                        <span className="text-xs font-mono uppercase px-3 py-1 rounded-full bg-black/30 border border-white/15 shrink-0">
                          {4 - remainingCount} / 4 Ready
                        </span>
                      </div>

                      {quickNotice && (
                        <div
                          className={`rounded-2xl px-4 py-3 border text-sm flex items-center gap-2.5 ${
                            quickNotice.ok
                              ? 'bg-emerald-500/12 border-emerald-400/35 text-emerald-100'
                              : 'bg-rose-500/12 border-rose-400/35 text-rose-200'
                          }`}
                        >
                          {quickNotice.ok ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                          ) : (
                            <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
                          )}
                          <span>{quickNotice.text}</span>
                        </div>
                      )}
                    </SectionPanel>

                    {/* Step 1: Emulator Engine */}
                    <SectionPanel
                      settingId="quick-setup-wizard"
                      title={`1 · Emulator Engine (${consoleMeta.emulatorTitle})`}
                      subtitle={`Portable Windows runtime for ${consoleMeta.label} — downloaded & configured automatically inside runtimes/.`}
                      icon={<Download className="h-5 w-5" />}
                      highlightedId={null}
                      action={
                        <button
                          type="button"
                          data-nav-item
                          disabled={quickBusy !== null}
                          onClick={() => void runQuickInstallEmulator()}
                          className={`console-btn px-5 py-2.5 rounded-2xl text-xs lg:text-sm font-extrabold border flex items-center gap-2 ${
                            isEmuReady
                              ? 'glass-pill text-[#F8FAFC] hover:border-white/30'
                              : 'bg-[#F8FAFC] border-white text-slate-950'
                          }`}
                        >
                          {quickBusy === 'install' ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Download className="h-4 w-4" />
                          )}
                          <span>
                            {quickBusy === 'install'
                              ? 'Installing...'
                              : isEmuReady
                              ? `Reinstall / Update ${consoleMeta.emulatorTitle}`
                              : `Install ${consoleMeta.emulatorTitle}`}
                          </span>
                        </button>
                      }
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[#07090e]/55 border border-white/10">
                        <div className="flex items-center gap-2.5 text-sm">
                          {isEmuReady ? (
                            <CheckCircle2 className="h-4.5 w-4.5 text-emerald-400 shrink-0" />
                          ) : (
                            <AlertCircle className="h-4.5 w-4.5 text-amber-400 shrink-0" />
                          )}
                          <span className="font-semibold text-[#F8FAFC]">
                            {isEmuReady
                              ? `Installed (${activeEmu?.version || 'Portable'})`
                              : `${consoleMeta.emulatorTitle} is not installed yet`}
                          </span>
                        </div>
                        {quickBusy === 'install' && installProgress?.target === quickConsole && (
                          <span className="text-xs font-mono text-sky-200">
                            {installProgress.message} ({installProgress.percent}%)
                          </span>
                        )}
                      </div>
                    </SectionPanel>

                    {/* Step 2: BIOS / System Files */}
                    <SectionPanel
                      settingId="quick-setup-wizard"
                      title="2 · BIOS & System Files"
                      subtitle={
                        consoleMeta.biosMode === 'none'
                          ? `${consoleMeta.label} runs great out of the box — no external BIOS files are needed.`
                          : consoleMeta.biosMode === 'xbox'
                          ? 'Original Xbox (xemu) needs MCPX Boot ROM, Flash BIOS (.bin), and xbox_hdd.qcow2.'
                          : `Point ${consoleMeta.emulatorTitle} to your legal ${consoleMeta.label} BIOS dump folder.`
                      }
                      icon={<HardDrive className="h-5 w-5" />}
                      highlightedId={null}
                      action={
                        consoleMeta.biosMode === 'ps1' || consoleMeta.biosMode === 'ps2' ? (
                          <button
                            type="button"
                            data-nav-item
                            onClick={async () => {
                              await handlePickBiosDir(
                                consoleMeta.biosMode as 'ps1' | 'ps2'
                              );
                              await onRefreshStatuses();
                            }}
                            className="console-btn glass-pill px-4 py-2.5 rounded-2xl text-xs lg:text-sm font-bold text-[#F8FAFC] flex items-center gap-2"
                          >
                            <FolderOpen className="h-4 w-4" />
                            <span>Browse BIOS Folder</span>
                          </button>
                        ) : undefined
                      }
                    >
                      {consoleMeta.biosMode === 'none' ? (
                        <div className="flex items-center gap-2.5 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-400/25 text-sm text-emerald-100">
                          <CheckCircle2 className="h-4.5 w-4.5 text-emerald-400 shrink-0" />
                          <span>No BIOS required — ready automatically!</span>
                        </div>
                      ) : consoleMeta.biosMode === 'xbox' ? (
                        <XboxSystemFilesCard
                          xboxStatus={xboxStatus}
                          configuredPaths={{
                            mcpx: settings.xboxMcpxPath,
                            bios: settings.xboxBiosPath,
                            hdd: settings.xboxHddPath,
                          }}
                          variant="compact"
                          onRefreshStatuses={onRefreshStatuses}
                        />
                      ) : (
                        <div className="p-4 rounded-2xl bg-[#07090e]/55 border border-white/10 space-y-1.5">
                          <div className="flex items-center gap-2.5 text-sm">
                            {isBiosReady ? (
                              <CheckCircle2 className="h-4.5 w-4.5 text-emerald-400 shrink-0" />
                            ) : (
                              <AlertCircle className="h-4.5 w-4.5 text-amber-400 shrink-0" />
                            )}
                            <span className="font-semibold text-[#F8FAFC]">
                              {isBiosReady
                                ? 'BIOS files detected and linked cleanly'
                                : 'No .bin / .rom BIOS files found in the configured folder yet'}
                            </span>
                          </div>
                          <div className="text-xs font-mono text-slate-400 truncate pl-7">
                            {activeBiosPath}
                          </div>
                        </div>
                      )}
                    </SectionPanel>

                    {/* Step 3: Controller Profile Sync */}
                    <SectionPanel
                      settingId="quick-setup-wizard"
                      title="3 · Controller Profile & Mappings"
                      subtitle="Sync SDL GameControllerDB mappings and Xbox pad bindings directly into your installed emulator configs."
                      icon={<Gamepad2 className="h-5 w-5" />}
                      highlightedId={null}
                      action={
                        <button
                          type="button"
                          data-nav-item
                          disabled={quickBusy !== null}
                          onClick={() => void runQuickSyncController()}
                          className={`console-btn px-5 py-2.5 rounded-2xl text-xs lg:text-sm font-extrabold border flex items-center gap-2 ${
                            isControllerReady
                              ? 'glass-pill text-[#F8FAFC] hover:border-white/30'
                              : 'bg-[#F8FAFC] border-white text-slate-950'
                          }`}
                        >
                          {quickBusy === 'controller' ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Gamepad2 className="h-4 w-4" />
                          )}
                          <span>Apply Controller Profile</span>
                        </button>
                      }
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[#07090e]/55 border border-white/10 text-sm">
                        <div className="flex items-center gap-2.5">
                          {isControllerReady ? (
                            <CheckCircle2 className="h-4.5 w-4.5 text-emerald-400 shrink-0" />
                          ) : (
                            <AlertCircle className="h-4.5 w-4.5 text-amber-400 shrink-0" />
                          )}
                          <span className="font-semibold text-[#F8FAFC]">
                            {isControllerReady
                              ? `${consoleMeta.emulatorTitle} controller config active`
                              : `Controller profile not generated for ${consoleMeta.emulatorTitle} yet`}
                          </span>
                        </div>
                        <span className="text-xs font-mono text-slate-400">
                          {gamepadState.connected
                            ? `Pad: ${gamepadState.name}`
                            : 'Default XInput mapping'}
                        </span>
                      </div>
                    </SectionPanel>

                    {/* Step 4: ROMs Folder & Indexed Games */}
                    <SectionPanel
                      settingId="quick-setup-wizard"
                      title="4 · ROMs Folder & Indexed Games"
                      subtitle={`Supported files: ${consoleMeta.romsHint}. Browse to your games folder or scan now to populate Home and Retro Vault.`}
                      icon={<FolderOpen className="h-5 w-5" />}
                      highlightedId={null}
                      action={
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            data-nav-item
                            onClick={() => void handlePickRomDir(quickConsole)}
                            className="console-btn glass-pill px-4 py-2.5 rounded-2xl text-xs lg:text-sm font-bold text-[#F8FAFC] flex items-center gap-2"
                          >
                            <FolderOpen className="h-4 w-4" />
                            <span>Browse Folder</span>
                          </button>
                          <button
                            type="button"
                            data-nav-item
                            disabled={quickBusy !== null || scanningRoms}
                            onClick={() => void runQuickScanRoms()}
                            className={`console-btn px-5 py-2.5 rounded-2xl text-xs lg:text-sm font-extrabold border flex items-center gap-2 ${
                              isRomsReady
                                ? 'glass-pill text-[#F8FAFC] hover:border-white/30'
                                : 'bg-[#F8FAFC] border-white text-slate-950'
                            }`}
                          >
                            {quickBusy === 'scan' || scanningRoms ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Zap className="h-4 w-4" />
                            )}
                            <span>Scan ROMs</span>
                          </button>
                        </div>
                      }
                    >
                      <div className="p-4 rounded-2xl bg-[#07090e]/55 border border-white/10 space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-sm">
                          <span className="flex items-center gap-2.5 font-semibold text-[#F8FAFC]">
                            {isRomsReady ? (
                              <CheckCircle2 className="h-4.5 w-4.5 text-emerald-400 shrink-0" />
                            ) : (
                              <AlertCircle className="h-4.5 w-4.5 text-amber-400 shrink-0" />
                            )}
                            <span>
                              {consoleGamesCount} {consoleMeta.label} game
                              {consoleGamesCount === 1 ? '' : 's'} indexed
                            </span>
                          </span>
                        </div>
                        <div className="text-xs font-mono text-slate-400 truncate pl-7">
                          Folder: {romDir}
                        </div>
                      </div>
                    </SectionPanel>
                  </>
                );
              })()}

            {/* ============================================================
                SUB-PAGE 4: CONTROLLER & VIRTUAL CURSOR
               ============================================================ */}
            {activeSection === 'controller' && (
              <>
                <div className="glass-panel p-6 flex flex-wrap items-center justify-between gap-4">
                  <AnimatedHeading
                    as="h2"
                    size="app"
                    title="Controller & Virtual Cursor"
                    icon={<Gamepad2 className="h-6 w-6 text-slate-200" />}
                    subtitle="Customize your stick pointer, analog stick deadzone, and automatic controller setup for emulators."
                    reduceMotion={reduceMotion}
                  />
                  <span
                    className={`text-xs lg:text-sm font-semibold px-3.5 py-1.5 rounded-full border ${
                      gamepadState.connected
                        ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                        : 'bg-white/5 border-white/10 text-slate-400'
                    }`}
                  >
                    {gamepadState.connected
                      ? `Connected: ${gamepadState.name}`
                      : 'No controller detected — press any button'}
                  </span>
                </div>

                {/* 1. Controller Virtual Cursor */}
                <SectionPanel
                  settingId="virtual-cursor"
                  title="Controller Virtual Cursor"
                  subtitle="Click both thumbsticks together anytime to control a smooth on-screen pointer with your Left Stick."
                  icon={<MousePointerClick className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                  action={
                    <span className="glass-pill px-3 py-1.5 rounded-xl inline-flex items-center gap-2 text-xs text-slate-200">
                      <XboxGlyphCombo buttons={['L3', 'R3']} size="xs" forceGamepad />
                      <span>Toggle Cursor</span>
                    </span>
                  }
                >
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                    <div className="space-y-2">
                      <div className="text-xs font-mono uppercase tracking-[0.12em] text-slate-400">
                        Cursor Size
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {CURSOR_SIZES.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            data-nav-item
                            onClick={() => {
                              uiAudio.playNavHorizontal();
                              void onUpdateSettings({
                                virtualCursor: { ...settings.virtualCursor, size: opt.id },
                              });
                            }}
                            className={`console-btn text-left rounded-2xl px-3.5 py-2.5 border ${
                              settings.virtualCursor.size === opt.id
                                ? 'bg-white/[0.15] border-white/40 text-[#F8FAFC]'
                                : 'bg-[#07090e]/50 border-white/10 text-slate-300 hover:border-white/25'
                            }`}
                          >
                            <div className="text-sm font-bold">{opt.label}</div>
                            <div className="text-[11px] text-slate-400">{opt.hint}</div>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="text-xs font-mono uppercase tracking-[0.12em] text-slate-400">
                        Cursor Glow
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {CURSOR_GLOWS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            data-nav-item
                            onClick={() => {
                              uiAudio.playNavHorizontal();
                              void onUpdateSettings({
                                virtualCursor: { ...settings.virtualCursor, glow: opt.id },
                              });
                            }}
                            className={`console-btn text-left rounded-2xl px-3.5 py-2.5 border ${
                              settings.virtualCursor.glow === opt.id
                                ? 'bg-white/[0.15] border-white/40 text-[#F8FAFC]'
                                : 'bg-[#07090e]/50 border-white/10 text-slate-300 hover:border-white/25'
                            }`}
                          >
                            <div className="text-sm font-bold">{opt.label}</div>
                            <div className="text-[11px] text-slate-400">{opt.hint}</div>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-mono uppercase tracking-[0.12em] text-slate-400">
                      Cursor Style
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                      {CURSOR_STYLES.map((opt) => {
                        const active = settings.virtualCursor.style === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            data-nav-item
                            onClick={() => {
                              uiAudio.playConfirm();
                              void onUpdateSettings({
                                virtualCursor: { ...settings.virtualCursor, style: opt.id },
                              });
                            }}
                            className={`console-tile text-left rounded-2xl p-4 border flex items-center gap-3.5 ${
                              active
                                ? 'bg-white/[0.15] border-white/40 text-[#F8FAFC]'
                                : 'bg-[#07090e]/50 border-white/10 text-slate-300 hover:border-white/25'
                            }`}
                          >
                            <div className="h-11 w-11 rounded-xl bg-[#05070c]/85 border border-white/12 flex items-center justify-center shrink-0">
                              {opt.id === 'console-ring' && (
                                <span className="h-6 w-6 rounded-full border-2 border-[#f8fafc] bg-white/15 flex items-center justify-center">
                                  <span className="h-1.5 w-1.5 rounded-full bg-[#f8fafc]" />
                                </span>
                              )}
                              {opt.id === 'modern-pointer' && (
                                <svg width="20" height="20" viewBox="0 0 36 36">
                                  <path
                                    d="M6 4.5 L6 28.5 L12.6 22.8 L17.3 31.5 L21.1 29.4 L16.4 20.8 L26.2 20.8 Z"
                                    fill="#0b101b"
                                    stroke="#f8fafc"
                                    strokeWidth="2.5"
                                    strokeLinejoin="round"
                                  />
                                </svg>
                              )}
                              {opt.id === 'precision-dot' && (
                                <span className="h-6 w-6 rounded-full border border-white/70 flex items-center justify-center">
                                  <span className="h-2.5 w-2.5 rounded-full bg-[#f8fafc]" />
                                </span>
                              )}
                              {opt.id === 'luminous-halo' && (
                                <span
                                  className="h-6 w-6 rounded-full border-2 border-white flex items-center justify-center"
                                  style={{
                                    background:
                                      'radial-gradient(circle, rgba(248,250,252,0.45) 0%, rgba(56,189,248,0.22) 60%, transparent 100%)',
                                  }}
                                >
                                  <span className="h-2.5 w-2.5 rounded-full bg-[#f8fafc]" />
                                </span>
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="text-sm font-bold text-[#F8FAFC] truncate">
                                {opt.label}
                              </div>
                              <div className="text-xs text-slate-400 line-clamp-2 mt-0.5">
                                {opt.desc}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#F8FAFC]">
                        On-Screen Shortcut Guide Strip
                      </div>
                      <div className="text-xs text-slate-400">
                        Shows LS Move · RS Scroll · A Click · X Right-Click · LB/RB Precision Speed · Y Keyboard · L3+R3 Exit while active.
                      </div>
                    </div>
                    <button
                      type="button"
                      data-nav-item
                      onClick={() => {
                        uiAudio.playConfirm();
                        void onUpdateSettings({
                          virtualCursor: {
                            ...settings.virtualCursor,
                            showShortcutGuide:
                              settings.virtualCursor.showShortcutGuide === false ? true : false,
                          },
                        });
                      }}
                      className={`console-btn console-toggle-squash px-5 py-2 rounded-2xl text-sm font-extrabold border shrink-0 ${
                        settings.virtualCursor.showShortcutGuide !== false
                          ? 'bg-[#F8FAFC] border-white text-slate-950'
                          : 'glass-pill border-white/15 text-slate-300 hover:border-white/30'
                      }`}
                    >
                      {settings.virtualCursor.showShortcutGuide !== false ? 'Guide ON' : 'Guide OFF'}
                    </button>
                  </div>
                </SectionPanel>

                {/* 2. On-Screen Xbox Keyboard Customization */}
                <SectionPanel
                  settingId="on-screen-keyboard"
                  title="On-Screen Xbox Keyboard"
                  subtitle="Full console keyboard for all textboxes and embedded websites in Stream Portal, Browser Games, and Web Media."
                  icon={<Keyboard className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                  action={
                    onOpenTestKeyboard && (
                      <button
                        type="button"
                        data-nav-item
                        onClick={() => {
                          uiAudio.playMenuOpen();
                          onOpenTestKeyboard();
                        }}
                        className="console-btn glass-pill px-4 py-2 rounded-xl text-xs lg:text-sm font-bold text-[#F8FAFC] hover:border-white/35 flex items-center gap-2"
                      >
                        <Keyboard className="h-4 w-4 text-slate-200" />
                        <span>Preview Keyboard</span>
                      </button>
                    )
                  }
                >
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <button
                      type="button"
                      data-nav-item
                      onClick={() => {
                        uiAudio.playConfirm();
                        updateOskSettings({ enabled: !oskSettings.enabled });
                      }}
                      className={`console-btn text-left px-4 py-3 rounded-2xl border ${
                        oskSettings.enabled
                          ? 'bg-[#F8FAFC] border-white text-slate-950'
                          : 'bg-[#07090e]/55 border-white/12 text-slate-300'
                      }`}
                    >
                      <div className="text-sm font-extrabold">
                        {oskSettings.enabled ? 'Keyboard Enabled' : 'Keyboard Disabled'}
                      </div>
                      <div className="text-xs opacity-80 mt-0.5">
                        Allow on-screen typing overlay
                      </div>
                    </button>

                    <button
                      type="button"
                      data-nav-item
                      onClick={() => {
                        uiAudio.playConfirm();
                        updateOskSettings({
                          autoOpenOnControllerInput: !oskSettings.autoOpenOnControllerInput,
                        });
                      }}
                      className={`console-btn text-left px-4 py-3 rounded-2xl border ${
                        oskSettings.autoOpenOnControllerInput
                          ? 'bg-white/[0.16] border-white/40 text-[#F8FAFC]'
                          : 'bg-[#07090e]/55 border-white/12 text-slate-300'
                      }`}
                    >
                      <div className="text-sm font-extrabold">
                        {oskSettings.autoOpenOnControllerInput
                          ? 'Auto-Open on Pad Input ON'
                          : 'Auto-Open on Pad Input OFF'}
                      </div>
                      <div className="text-xs opacity-80 mt-0.5">
                        Popup when selecting textboxes with controller
                      </div>
                    </button>

                    <button
                      type="button"
                      data-nav-item
                      onClick={() => {
                        uiAudio.playConfirm();
                        updateOskSettings({ showQuickHints: !oskSettings.showQuickHints });
                      }}
                      className={`console-btn text-left px-4 py-3 rounded-2xl border ${
                        oskSettings.showQuickHints
                          ? 'bg-white/[0.16] border-white/40 text-[#F8FAFC]'
                          : 'bg-[#07090e]/55 border-white/12 text-slate-300'
                      }`}
                    >
                      <div className="text-sm font-extrabold">
                        {oskSettings.showQuickHints ? 'Shortcut Bar ON' : 'Shortcut Bar OFF'}
                      </div>
                      <div className="text-xs opacity-80 mt-0.5">
                        Show X/Y/LB/RB/RT typing hints
                      </div>
                    </button>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-mono uppercase tracking-[0.12em] text-slate-400">
                      Keyboard Theme &amp; Material Style
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-2.5">
                      {(
                        [
                          {
                            id: 'ui-default',
                            label: 'Follow UI Default',
                            hint: 'Matches app theme & glass',
                          },
                          {
                            id: 'xbox-dark',
                            label: 'Xbox Dark',
                            hint: 'Matte console slate',
                          },
                          {
                            id: 'crystal-glass',
                            label: 'Crystal Glass',
                            hint: 'PS3-style frost sheen',
                          },
                          {
                            id: 'oled-black',
                            label: 'OLED Black',
                            hint: 'Pure pitch black',
                          },
                          {
                            id: 'high-contrast',
                            label: 'High Contrast',
                            hint: 'Maximum 4K TV clarity',
                          },
                        ] as Array<{
                          id: OnScreenKeyboardStyleMode;
                          label: string;
                          hint: string;
                        }>
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          data-nav-item
                          onClick={() => {
                            uiAudio.playNavHorizontal();
                            updateOskSettings({ styleMode: opt.id });
                          }}
                          className={`console-btn text-left px-3.5 py-2.5 rounded-2xl border ${
                            oskSettings.styleMode === opt.id
                              ? 'bg-[#F8FAFC] border-white text-slate-950'
                              : 'bg-[#07090e]/50 border-white/10 text-slate-200 hover:border-white/25'
                          }`}
                        >
                          <div className="text-xs font-extrabold">{opt.label}</div>
                          <div className="text-[11px] opacity-80 mt-0.5">{opt.hint}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <div className="text-xs font-mono uppercase tracking-[0.12em] text-slate-400">
                        Keyboard Size
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {(
                          [
                            { id: 'compact', label: 'Compact', hint: 'Smaller overlay' },
                            { id: 'standard', label: 'Standard', hint: 'Balanced 10-ft' },
                            { id: 'large', label: 'Large', hint: 'Big 4K TV keys' },
                          ] as Array<{ id: OnScreenKeyboardSize; label: string; hint: string }>
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            data-nav-item
                            onClick={() => {
                              uiAudio.playNavHorizontal();
                              updateOskSettings({ size: opt.id });
                            }}
                            className={`console-btn text-left px-3 py-2.5 rounded-2xl border ${
                              oskSettings.size === opt.id
                                ? 'bg-white/[0.15] border-white/40 text-[#F8FAFC]'
                                : 'bg-[#07090e]/50 border-white/10 text-slate-300 hover:border-white/25'
                            }`}
                          >
                            <div className="text-xs font-bold">{opt.label}</div>
                            <div className="text-[11px] text-slate-400">{opt.hint}</div>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="text-xs font-mono uppercase tracking-[0.12em] text-slate-400">
                        Key Layout
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {(
                          [
                            {
                              id: 'qwerty-console',
                              label: 'QWERTY + Numbers',
                              hint: 'Full 4-row Xbox pad',
                            },
                            {
                              id: 'compact-grid',
                              label: 'Compact 3-Row',
                              hint: 'Fast thumbstick reach',
                            },
                          ] as Array<{ id: OnScreenKeyboardLayout; label: string; hint: string }>
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            data-nav-item
                            onClick={() => {
                              uiAudio.playNavHorizontal();
                              updateOskSettings({ layout: opt.id });
                            }}
                            className={`console-btn text-left px-3 py-2.5 rounded-2xl border ${
                              oskSettings.layout === opt.id
                                ? 'bg-white/[0.15] border-white/40 text-[#F8FAFC]'
                                : 'bg-[#07090e]/50 border-white/10 text-slate-300 hover:border-white/25'
                            }`}
                          >
                            <div className="text-xs font-bold">{opt.label}</div>
                            <div className="text-[11px] text-slate-400">{opt.hint}</div>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-[#07090e]/55 border border-white/12">
                    <span className="text-sm font-bold text-[#F8FAFC]">Keyboard Panel Opacity</span>
                    <div className="flex items-center gap-4">
                      <ConsoleSlider
                        ariaLabel="On-Screen Keyboard Opacity"
                        min={50}
                        max={98}
                        step={2}
                        value={oskSettings.opacity}
                        onChange={(val) => updateOskSettings({ opacity: val })}
                        className="w-48 sm:w-56"
                      />
                      <span className="glass-pill px-3 py-1 rounded-xl text-sm font-mono font-extrabold text-[#F8FAFC] w-16 text-center">
                        {oskSettings.opacity}%
                      </span>
                    </div>
                  </div>
                </SectionPanel>

                {/* 3. Analog Stick Deadzone */}
                <SectionPanel
                  settingId="stick-deadzone"
                  title="Analog Stick Deadzone"
                  subtitle="Increase slightly if your controller sticks drift on their own; lower it for quicker light-touch response."
                  icon={<Compass className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-[#07090e]/55 border border-white/12">
                    <span className="text-sm font-bold text-[#F8FAFC]">Stick Sensitivity Cutoff</span>
                    <div className="flex items-center gap-4">
                      <ConsoleSlider
                        ariaLabel="Analog Stick Deadzone"
                        min={0.1}
                        max={0.5}
                        step={0.02}
                        value={settings.controllerMapping.deadzone}
                        onChange={(val) =>
                          void onUpdateSettings({
                            controllerMapping: {
                              ...settings.controllerMapping,
                              deadzone: val,
                            },
                          })
                        }
                        className="w-48 sm:w-60"
                      />
                      <span className="glass-pill px-3 py-1 rounded-xl text-sm font-mono font-extrabold text-[#F8FAFC] w-16 text-center">
                        {settings.controllerMapping.deadzone.toFixed(2)}
                      </span>
                    </div>
                  </div>
                </SectionPanel>

                {/* 3. Automatic Emulator Controller Setup */}
                <SectionPanel
                  settingId="controller-profiles"
                  title="Automatic Emulator Controller Setup"
                  subtitle="Automatically configure Xbox, PlayStation, and USB controllers for every retro console before a game launches."
                  icon={<Gamepad2 className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                  action={
                    <ControllerProfileSyncButton
                      variant="primary"
                      onRefreshStatuses={onRefreshStatuses}
                      onResult={(res) =>
                        setControllerPatch({ message: res.message, ok: res.success })
                      }
                    />
                  }
                >
                  {controllerPatch.message && (
                    <div
                      className={`rounded-xl px-4 py-2.5 border text-xs lg:text-sm flex items-center gap-2 ${
                        controllerPatch.ok
                          ? 'bg-emerald-500/10 border-emerald-400/30 text-emerald-200'
                          : 'bg-rose-500/10 border-rose-400/30 text-rose-200'
                      }`}
                    >
                      {controllerPatch.ok ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                      ) : (
                        <AlertCircle className="h-4 w-4 shrink-0" />
                      )}
                      <span>{controllerPatch.message}</span>
                    </div>
                  )}

                  <label className="flex items-center gap-3 text-sm text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      data-nav-item
                      checked={settings.autoConfigureControllers}
                      onChange={(e) =>
                        void onUpdateSettings({ autoConfigureControllers: e.target.checked })
                      }
                      className="accent-slate-100 h-4.5 w-4.5"
                    />
                    <span>
                      Keep controller layouts automatically synced for PlayStation 1, PlayStation 2,
                      GameCube, Atari 2600, and Original Xbox
                    </span>
                  </label>
                </SectionPanel>

                {/* 4. Controller Button Guide & Live Tester */}
                <SectionPanel
                  settingId="button-reference"
                  title="Controller Button Guide"
                  subtitle="One unified layout works across every hub, menu, movie player, and streaming portal."
                  icon={<LayoutGrid className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                >
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                    {(
                      [
                        { label: 'Select / Launch', glyphs: ['A'] as XboxGlyphType[] },
                        { label: 'Back / Exit', glyphs: ['B'] as XboxGlyphType[] },
                        {
                          label: 'Switch Hubs',
                          glyphs: ['LB', 'RB'] as XboxGlyphType[],
                          sep: '/' as const,
                        },
                        { label: 'Quick Search', glyphs: ['Y'] as XboxGlyphType[] },
                        { label: 'Main Guide Menu', glyphs: ['GUIDE'] as XboxGlyphType[] },
                        { label: 'Quick Panel', glyphs: ['MENU'] as XboxGlyphType[] },
                        {
                          label: 'Virtual Cursor',
                          glyphs: ['L3', 'R3'] as XboxGlyphType[],
                          sep: '+' as const,
                        },
                        { label: 'Page Scroll (R-Stick)', glyphs: ['R3'] as XboxGlyphType[] },
                        { label: 'Exit Fullscreen (Guide Only)', glyphs: ['GUIDE'] as XboxGlyphType[] },
                      ]
                    ).map((item) => (
                      <div
                        key={item.label}
                        className="rounded-xl bg-black/25 border border-white/10 p-3 flex items-center justify-between gap-2"
                      >
                        <span className="text-xs font-medium text-slate-200">{item.label}</span>
                        <XboxGlyphCombo
                          buttons={item.glyphs}
                          size="xs"
                          separator={item.sep ?? '+'}
                          forceGamepad
                        />
                      </div>
                    ))}
                  </div>

                  {gamepadState.connected && (
                    <div className="pt-3 border-t border-white/10 space-y-2">
                      <div className="text-xs text-slate-400">Live Button Tester:</div>
                      <div className="flex flex-wrap gap-1.5">
                        {XINPUT_BUTTON_NAMES.map((btn, idx) => {
                          const active = gamepadState.activeButtons.includes(idx);
                          return (
                            <span
                              key={btn}
                              className={`px-2.5 py-1 rounded-lg text-xs font-mono border ${
                                active
                                  ? 'bg-[#F8FAFC] text-slate-950 border-white font-bold'
                                  : 'bg-white/5 text-slate-400 border-white/10'
                              }`}
                            >
                              {btn}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </SectionPanel>
              </>
            )}

            {/* ============================================================
                SUB-PAGE 5: MEDIA, ROMS & BIOS
               ============================================================ */}
            {activeSection === 'libraries' && (
              <>
                <div className="glass-panel p-6 flex flex-wrap items-center justify-between gap-4">
                  <AnimatedHeading
                    as="h2"
                    size="app"
                    title="Media, ROMs & BIOS"
                    icon={<HardDrive className="h-6 w-6 text-slate-200" />}
                    subtitle="Manage your Dedicated Web Media site, movie folders, retro game folders, and console system files."
                    reduceMotion={reduceMotion}
                  />
                </div>

                {/* 1. Dedicated Web Media Site */}
                <SectionPanel
                  settingId="web-media-site"
                  title="Dedicated Web Media Site"
                  subtitle="Link a personal movie or media website (like Jellyfin, Plex Web, or Emby) so it opens full-screen inside 4K Media with zero browser clutter."
                  icon={<Globe className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                  action={
                    <label className="glass-pill px-4 py-2 rounded-xl flex items-center gap-2.5 text-xs lg:text-sm font-bold text-[#F8FAFC] cursor-pointer">
                      <input
                        type="checkbox"
                        data-nav-item
                        checked={settings.mediaWebSite.enabled !== false}
                        onChange={(e) =>
                          void onUpdateSettings({
                            mediaWebSite: {
                              ...settings.mediaWebSite,
                              enabled: e.target.checked,
                            },
                          })
                        }
                        className="accent-slate-100 h-4 w-4"
                      />
                      <span>Enabled</span>
                    </label>
                  }
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-xs font-mono uppercase text-slate-400">
                        Tab Name
                      </label>
                      <input
                        type="text"
                        data-nav-item
                        value={settings.mediaWebSite.title}
                        onChange={(e) =>
                          void onUpdateSettings({
                            mediaWebSite: {
                              ...settings.mediaWebSite,
                              title: e.target.value,
                            },
                          })
                        }
                        placeholder="Web Media (e.g. Jellyfin, My Cinema)"
                        className="console-btn w-full px-3.5 py-2.5 rounded-xl bg-[#05070c]/85 border border-white/14 text-sm text-[#F8FAFC] placeholder:text-slate-500 focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-mono uppercase text-slate-400">
                        Website Address (URL)
                      </label>
                      <input
                        type="text"
                        data-nav-item
                        value={settings.mediaWebSite.url}
                        onChange={(e) =>
                          void onUpdateSettings({
                            mediaWebSite: {
                              ...settings.mediaWebSite,
                              url: e.target.value,
                            },
                          })
                        }
                        placeholder="https://your-media-site.example"
                        className="console-btn w-full px-3.5 py-2.5 rounded-xl bg-[#05070c]/85 border border-white/14 text-sm font-mono text-[#F8FAFC] placeholder:text-slate-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <label className="flex items-center gap-2.5 text-xs lg:text-sm text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      data-nav-item
                      checked={Boolean(settings.mediaWebSite.preferTvUserAgent)}
                      onChange={(e) =>
                        void onUpdateSettings({
                          mediaWebSite: {
                            ...settings.mediaWebSite,
                            preferTvUserAgent: e.target.checked,
                          },
                        })
                      }
                      className="accent-slate-100 h-4 w-4"
                    />
                    <span>Request Smart TV layout when supported by the site</span>
                  </label>
                </SectionPanel>

                {/* 2. 4K Local Movie & Video Folders */}
                <SectionPanel
                  settingId="local-media-dirs"
                  title="4K Local Movie & Video Folders"
                  subtitle="Choose the folders Reece's Player scans when building your local 4K library."
                  icon={<Film className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                  action={
                    <button
                      type="button"
                      data-nav-item
                      onClick={() => void handleAddMediaDir()}
                      className="console-btn px-4 py-2 rounded-xl bg-[#F8FAFC] hover:bg-white text-slate-950 text-xs lg:text-sm font-extrabold flex items-center gap-1.5"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Add Folder</span>
                    </button>
                  }
                >
                  <div className="space-y-2">
                    {settings.mediaDirectories.map((dir) => (
                      <div
                        key={dir}
                        className="rounded-xl bg-[#07090e]/55 border border-white/10 px-4 py-2.5 flex items-center justify-between gap-2"
                      >
                        <span className="text-xs lg:text-sm font-mono text-slate-200 truncate">
                          {dir}
                        </span>
                        <HoldConfirmButton
                          label="Remove"
                          holdLabel={`Hold to remove ${dir}`}
                          ariaLabel={`Remove media directory ${dir}`}
                          variant="danger"
                          compact
                          reduceMotion={reduceMotion}
                          icon={<Trash2 className="h-3.5 w-3.5" />}
                          onConfirm={() => handleRemoveMediaDir(dir)}
                        />
                      </div>
                    ))}
                  </div>
                </SectionPanel>

                {/* 3. Retro Game Folders & Cleanup */}
                <SectionPanel
                  settingId="rom-directories"
                  title={`Retro Game Folders (${indexedGamesCount} games found)`}
                  subtitle="Point each classic console to where its game files are stored, or flush games that were deleted from disk."
                  icon={<FolderOpen className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                  action={
                    <HoldConfirmButton
                      label={flushingRoms ? 'Flushing…' : 'Flush Missing ROMs'}
                      holdLabel="Hold to Flush Missing ROMs"
                      variant="amber"
                      disabled={flushingRoms}
                      reduceMotion={reduceMotion}
                      icon={
                        flushingRoms ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4 text-amber-300" />
                        )
                      }
                      onConfirm={handleConfirmFlushRoms}
                    />
                  }
                >
                  {flushResultMsg && (
                    <div className="console-success-pulse rounded-2xl px-4 py-3 bg-white/[0.06] border border-white/16 text-sm text-slate-100 flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                      <span>{flushResultMsg}</span>
                    </div>
                  )}

                  <label className="flex items-center gap-2.5 text-xs lg:text-sm text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      data-nav-item
                      checked={settings.fullscreenOnLaunch}
                      onChange={(e) =>
                        void onUpdateSettings({ fullscreenOnLaunch: e.target.checked })
                      }
                      className="accent-slate-100 h-4 w-4"
                    />
                    <span>Start retro games directly in fullscreen</span>
                  </label>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {(Object.keys(CONSOLE_LABELS) as ConsolePlatform[]).map((platform) => (
                      <div
                        key={platform}
                        className="rounded-2xl bg-[#07090e]/55 border border-white/10 p-3.5 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-[#F8FAFC]">
                            {CONSOLE_LABELS[platform]}
                          </div>
                          <div
                            className="text-xs font-mono text-slate-400 truncate mt-0.5"
                            title={settings.romDirectories[platform]}
                          >
                            {settings.romDirectories[platform]}
                          </div>
                        </div>
                        <button
                          type="button"
                          data-nav-item
                          onClick={() => void handlePickRomDir(platform)}
                          className="console-btn px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-[#F8FAFC] flex items-center gap-1.5 shrink-0"
                        >
                          <FolderOpen className="h-3.5 w-3.5 text-slate-200" />
                          <span>Browse</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </SectionPanel>

                {/* 4. PlayStation 1 & 2 BIOS Folders */}
                <SectionPanel
                  settingId="playstation-bios"
                  title="PlayStation 1 & 2 BIOS Folders"
                  subtitle="Select where your PlayStation BIOS files live so DuckStation and PCSX2 load them automatically."
                  icon={<HardDrive className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {(
                      [
                        ['ps2', 'PlayStation 2 BIOS (PCSX2)', settings.ps2BiosDir],
                        ['ps1', 'PlayStation 1 BIOS (DuckStation)', settings.ps1BiosDir],
                      ] as Array<['ps1' | 'ps2', string, string]>
                    ).map(([platform, label, dirPath]) => (
                      <div
                        key={platform}
                        className="rounded-2xl bg-[#07090e]/55 border border-white/10 p-3.5 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-[#F8FAFC]">{label}</div>
                          <div
                            className="text-xs font-mono text-slate-400 truncate mt-0.5"
                            title={dirPath || 'Default portable bios folder'}
                          >
                            {dirPath || 'Default portable bios folder'}
                          </div>
                        </div>
                        <button
                          type="button"
                          data-nav-item
                          onClick={() => void handlePickBiosDir(platform)}
                          className="console-btn px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-[#F8FAFC] flex items-center gap-1.5 shrink-0"
                        >
                          <FolderOpen className="h-3.5 w-3.5 text-slate-200" />
                          <span>Browse</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </SectionPanel>

                {/* 5. Original Xbox System Files */}
                <div
                  data-setting-id="xbox-system-files"
                  className={
                    highlightedSettingId === 'xbox-system-files'
                      ? 'rounded-[var(--radius-panel)] settings-deep-link-burst'
                      : ''
                  }
                >
                  <XboxSystemFilesCard
                    xboxStatus={xboxStatus}
                    configuredPaths={{
                      mcpx: settings.xboxMcpxPath,
                      bios: settings.xboxBiosPath,
                      hdd: settings.xboxHddPath,
                    }}
                    variant="panel"
                    onRefreshStatuses={onRefreshStatuses}
                  />
                </div>
              </>
            )}

            {/* ============================================================
                SUB-PAGE 6: CONNECTED STREAMING SITES
               ============================================================ */}
            {activeSection === 'streaming' && (
              <>
                <div className="glass-panel p-6 flex flex-wrap items-center justify-between gap-4">
                  <AnimatedHeading
                    as="h2"
                    size="app"
                    title="Connected Streaming Sites"
                    icon={<Globe className="h-6 w-6 text-slate-200" />}
                    subtitle="Choose which streaming sites appear in your Stream Portal top bar and on your Home screen."
                    reduceMotion={reduceMotion}
                  />
                </div>

                {/* 1. Ad & Popup Protection */}
                <SectionPanel
                  settingId="ad-shield"
                  title="Ad & Popup Shield"
                  subtitle="Blocks annoying ad trackers and popups in Stream Portal and Web Media while keeping account sign-in windows working."
                  icon={<Shield className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                  action={
                    <button
                      type="button"
                      data-nav-item
                      onClick={() => {
                        uiAudio.playConfirm();
                        void onToggleAdBlock(!settings.adBlockEnabled);
                      }}
                      className={`console-btn px-5 py-2.5 rounded-2xl text-xs lg:text-sm font-extrabold border flex items-center gap-2 ${
                        settings.adBlockEnabled
                          ? 'bg-[#F8FAFC] border-white text-slate-950'
                          : 'glass-pill text-slate-300'
                      }`}
                    >
                      {settings.adBlockEnabled ? (
                        <Shield className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <ShieldOff className="h-4 w-4 text-rose-400" />
                      )}
                      <span>Ad Shield {settings.adBlockEnabled ? 'ON' : 'OFF'}</span>
                    </button>
                  }
                >
                  <div className="text-xs lg:text-sm text-slate-300">
                    {settings.adBlockEnabled
                      ? 'Active protection is filtering intrusive ad networks and unwanted popups.'
                      : 'Ad Shield is turned off. Turn it back on anytime for cleaner streaming.'}
                  </div>
                </SectionPanel>

                {/* 2. Your Saved Streaming Sites */}
                <SectionPanel
                  settingId="streaming-sites"
                  title={`Your Saved Streaming Sites (${bookmarks.length})`}
                  subtitle="Your top 5 sites sit directly in Stream Portal's top bar. Extra sites open neatly from the More button."
                  icon={<Tv className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                  action={
                    <button
                      type="button"
                      data-nav-item
                      onClick={() => {
                        uiAudio.playConfirm();
                        setShowAddSiteForm((v) => !v);
                      }}
                      className="console-btn px-5 py-2.5 rounded-2xl bg-[#F8FAFC] hover:bg-white text-slate-950 text-xs lg:text-sm font-extrabold flex items-center gap-1.5"
                    >
                      <Plus className="h-4 w-4" />
                      <span>{showAddSiteForm ? 'Close Form' : 'Add Site'}</span>
                    </button>
                  }
                >
                  {showAddSiteForm && (
                    <form
                      onSubmit={handleAddSite}
                      className="rounded-2xl bg-[#07090e]/65 border border-white/14 p-4 space-y-3"
                    >
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <input
                          type="text"
                          data-nav-item
                          placeholder="Site Name (e.g. Jellyfin, ESPN)"
                          value={newSiteName}
                          onChange={(e) => setNewSiteName(e.target.value)}
                          className="console-btn px-3.5 py-2 rounded-xl bg-[#05070c]/85 border border-white/14 text-sm text-[#F8FAFC] placeholder:text-slate-500 focus:outline-none"
                        />
                        <input
                          type="text"
                          data-nav-item
                          placeholder="https://example.com"
                          value={newSiteUrl}
                          onChange={(e) => setNewSiteUrl(e.target.value)}
                          className="console-btn px-3.5 py-2 rounded-xl bg-[#05070c]/85 border border-white/14 text-sm text-[#F8FAFC] font-mono placeholder:text-slate-500 focus:outline-none"
                        />
                        <select
                          data-nav-item
                          value={newSiteCategory}
                          onChange={(e) =>
                            setNewSiteCategory(e.target.value as StreamBookmark['category'])
                          }
                          className="console-btn px-3.5 py-2 rounded-xl bg-[#05070c]/85 border border-white/14 text-sm text-[#F8FAFC] focus:outline-none"
                        >
                          {SITE_CATEGORIES.map((cat) => (
                            <option key={cat} value={cat} className="bg-slate-950">
                              {cat}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <div className="flex flex-wrap items-center gap-4">
                          <label className="flex items-center gap-2 text-xs lg:text-sm text-slate-200 cursor-pointer">
                            <input
                              type="checkbox"
                              data-nav-item
                              checked={newSiteTvUa}
                              onChange={(e) => setNewSiteTvUa(e.target.checked)}
                              className="accent-slate-100 h-4 w-4"
                            />
                            <span>Smart TV Layout</span>
                          </label>
                          <label className="flex items-center gap-2 text-xs lg:text-sm text-slate-200 cursor-pointer">
                            <input
                              type="checkbox"
                              data-nav-item
                              checked={newSiteShowHome}
                              onChange={(e) => setNewSiteShowHome(e.target.checked)}
                              className="accent-slate-100 h-4 w-4"
                            />
                            <span>Show on Home</span>
                          </label>
                          <div className="flex items-center gap-1.5">
                            {SITE_ACCENT_SWATCHES.map((hex) => (
                              <button
                                key={hex}
                                type="button"
                                data-nav-item
                                aria-label={`Select accent color ${hex}`}
                                onClick={() => setNewSiteAccent(hex)}
                                className={`h-7 w-7 rounded-full border-2 flex items-center justify-center ${
                                  newSiteAccent === hex ? 'border-white scale-110' : 'border-white/20'
                                }`}
                                style={{ backgroundColor: hex }}
                              >
                                {newSiteAccent === hex && (
                                  <Check className="h-3.5 w-3.5 text-slate-950" />
                                )}
                              </button>
                            ))}
                          </div>
                        </div>
                        <button
                          type="submit"
                          data-nav-item
                          className="console-btn px-5 py-2 rounded-xl bg-[#F8FAFC] hover:bg-white text-slate-950 text-sm font-extrabold"
                        >
                          Save Site
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="space-y-2.5">
                    {bookmarks.map((bm, index) => {
                      const inTopbar = index < 5;
                      const visibleOnHome = bm.showOnHome !== false;
                      const isEditing = editingSiteId === bm.id;

                      return (
                        <div
                          key={bm.id}
                          className="rounded-2xl bg-[#07090e]/52 border border-white/10 p-3.5 space-y-3"
                        >
                          {isEditing ? (
                            <form onSubmit={handleSaveEditSite} className="space-y-3">
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                                <input
                                  type="text"
                                  data-nav-item
                                  value={editSiteName}
                                  onChange={(e) => setEditSiteName(e.target.value)}
                                  placeholder="Site Name"
                                  className="console-btn px-3 py-2 rounded-xl bg-[#05070c]/85 border border-white/15 text-sm text-[#F8FAFC] focus:outline-none"
                                />
                                <input
                                  type="text"
                                  data-nav-item
                                  value={editSiteUrl}
                                  onChange={(e) => setEditSiteUrl(e.target.value)}
                                  placeholder="https://..."
                                  className="console-btn px-3 py-2 rounded-xl bg-[#05070c]/85 border border-white/15 text-sm text-[#F8FAFC] font-mono focus:outline-none"
                                />
                                <select
                                  data-nav-item
                                  value={editSiteCategory}
                                  onChange={(e) =>
                                    setEditSiteCategory(
                                      e.target.value as StreamBookmark['category']
                                    )
                                  }
                                  className="console-btn px-3 py-2 rounded-xl bg-[#05070c]/85 border border-white/15 text-sm text-[#F8FAFC] focus:outline-none"
                                >
                                  {SITE_CATEGORIES.map((cat) => (
                                    <option key={cat} value={cat} className="bg-slate-950">
                                      {cat}
                                    </option>
                                  ))}
                                </select>
                              </div>
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5">
                                  {SITE_ACCENT_SWATCHES.map((hex) => (
                                    <button
                                      key={hex}
                                      type="button"
                                      data-nav-item
                                      aria-label={`Select accent color ${hex}`}
                                      onClick={() => setEditSiteAccent(hex)}
                                      className={`h-7 w-7 rounded-full border-2 flex items-center justify-center ${
                                        editSiteAccent === hex
                                          ? 'border-white scale-110'
                                          : 'border-white/20'
                                      }`}
                                      style={{ backgroundColor: hex }}
                                    >
                                      {editSiteAccent === hex && (
                                        <Check className="h-3.5 w-3.5 text-slate-950" />
                                      )}
                                    </button>
                                  ))}
                                </div>
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    data-nav-item
                                    onClick={() => setEditingSiteId(null)}
                                    className="console-btn glass-pill px-4 py-2 rounded-xl text-xs font-bold text-slate-200 flex items-center gap-1.5"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                    <span>Cancel</span>
                                  </button>
                                  <button
                                    type="submit"
                                    data-nav-item
                                    className="console-btn px-4 py-2 rounded-xl bg-[#F8FAFC] hover:bg-white text-slate-950 text-xs font-extrabold flex items-center gap-1.5"
                                  >
                                    <Check className="h-3.5 w-3.5" />
                                    <span>Save</span>
                                  </button>
                                </div>
                              </div>
                            </form>
                          ) : (
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div className="flex items-center gap-3 min-w-0 flex-1">
                                <span
                                  className="h-3.5 w-3.5 rounded-full shrink-0"
                                  style={{ backgroundColor: bm.accentColor }}
                                />
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-sm lg:text-base font-bold text-[#F8FAFC] truncate">
                                      {bm.name}
                                    </span>
                                    <span
                                      className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-full border ${
                                        inTopbar
                                          ? 'bg-white/[0.12] border-white/25 text-[#F8FAFC]'
                                          : 'bg-white/[0.04] border-white/10 text-slate-400'
                                      }`}
                                    >
                                      {inTopbar ? `Top Bar #${index + 1}` : 'More Menu'}
                                    </span>
                                  </div>
                                  <div
                                    className="text-xs font-mono text-slate-400 truncate mt-0.5"
                                    title={bm.url}
                                  >
                                    {bm.url}
                                  </div>
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                                {index > 0 && (
                                  <button
                                    type="button"
                                    data-nav-item
                                    title="Pin to #1 (Top Bar)"
                                    aria-label={`Pin ${bm.name} to top`}
                                    onClick={() => {
                                      uiAudio.playNavHorizontal();
                                      void moveSite(index, 0);
                                    }}
                                    className="glass-pill h-9 px-2.5 rounded-xl text-xs text-slate-200 hover:text-white flex items-center"
                                  >
                                    <Pin className="h-3.5 w-3.5" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  data-nav-item
                                  disabled={index === 0}
                                  title="Move Up"
                                  aria-label={`Move ${bm.name} up`}
                                  onClick={() => {
                                    uiAudio.playNavHorizontal();
                                    void moveSite(index, index - 1);
                                  }}
                                  className="glass-pill h-9 w-9 rounded-xl flex items-center justify-center text-slate-200 hover:text-white disabled:opacity-35"
                                >
                                  <ArrowUp className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  data-nav-item
                                  disabled={index === bookmarks.length - 1}
                                  title="Move Down"
                                  aria-label={`Move ${bm.name} down`}
                                  onClick={() => {
                                    uiAudio.playNavHorizontal();
                                    void moveSite(index, index + 1);
                                  }}
                                  className="glass-pill h-9 w-9 rounded-xl flex items-center justify-center text-slate-200 hover:text-white disabled:opacity-35"
                                >
                                  <ArrowDown className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  data-nav-item
                                  onClick={() => {
                                    uiAudio.playNavHorizontal();
                                    void toggleSiteTvUa(bm.id);
                                  }}
                                  className={`h-9 px-3 rounded-xl text-xs font-bold border flex items-center gap-1.5 ${
                                    bm.preferTvUserAgent
                                      ? 'bg-white/[0.15] border-white/35 text-[#F8FAFC]'
                                      : 'bg-white/[0.04] border-white/10 text-slate-400'
                                  }`}
                                >
                                  <Tv className="h-3.5 w-3.5" />
                                  <span>TV Layout</span>
                                </button>
                                <button
                                  type="button"
                                  data-nav-item
                                  onClick={() => {
                                    uiAudio.playNavHorizontal();
                                    void toggleHomeTile(bm.id);
                                  }}
                                  className={`h-9 px-3 rounded-xl text-xs font-bold border flex items-center gap-1.5 ${
                                    visibleOnHome
                                      ? 'bg-white/[0.15] border-white/35 text-[#F8FAFC]'
                                      : 'bg-white/[0.04] border-white/10 text-slate-400'
                                  }`}
                                >
                                  <Home className="h-3.5 w-3.5" />
                                  <span>Home</span>
                                </button>
                                <button
                                  type="button"
                                  data-nav-item
                                  aria-label={`Edit ${bm.name}`}
                                  onClick={() => {
                                    uiAudio.playConfirm();
                                    startEditSite(bm);
                                  }}
                                  className="glass-pill h-9 w-9 rounded-xl flex items-center justify-center text-slate-200 hover:text-white"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <HoldConfirmButton
                                  label="Remove"
                                  holdLabel={`Hold to remove ${bm.name}`}
                                  ariaLabel={`Remove ${bm.name}`}
                                  variant="danger"
                                  compact
                                  reduceMotion={reduceMotion}
                                  icon={<Trash2 className="h-3.5 w-3.5" />}
                                  onConfirm={() => handleRemoveSite(bm.id)}
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </SectionPanel>
              </>
            )}

            {/* ============================================================
                SUB-PAGE: MOBILE GAMES & ANDROID LAUNCHERS
               ============================================================ */}
            {activeSection === 'mobile-games' && (
              <>
                <div className="glass-panel p-6">
                  <AnimatedHeading
                    as="h2"
                    size="app"
                    title="Mobile Games & Android"
                    icon={<Smartphone className="h-6 w-6 text-slate-200" />}
                    subtitle="Configure touch-friendly browser gameplay, PC Android emulators/launchers, and per-profile custom mobile shortcuts."
                    reduceMotion={reduceMotion}
                  />
                </div>

                <SectionPanel
                  settingId="mobile-games-launchers"
                  title="Mobile Web Viewport & PC Android Launchers"
                  subtitle="Auto-detect Google Play Games on PC, BlueStacks, LDPlayer, or ADB, or browse directly to any launcher executable."
                  icon={<Smartphone className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                  action={
                    <button
                      type="button"
                      data-nav-item
                      onClick={() => {
                        uiAudio.playConfirm();
                        window.electronAPI?.mobileGames
                          ?.detectLaunchers()
                          .then(setDetectedMobileLaunchers)
                          .catch(() => undefined);
                      }}
                      className="console-btn glass-pill px-4 py-2 rounded-2xl text-xs font-bold text-slate-200 hover:border-white/30 flex items-center gap-1.5"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Rescan</span>
                    </button>
                  }
                >
                  <div className="rounded-2xl bg-[#07090e]/55 border border-white/10 p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#F8FAFC]">
                        Prefer Mobile Touch User-Agent
                      </div>
                      <div className="text-xs text-slate-400">
                        Opens mobile web portals with an Android Pixel mobile viewport &amp; touch-ready layout.
                      </div>
                    </div>
                    <button
                      type="button"
                      data-nav-item
                      onClick={() => {
                        uiAudio.playConfirm();
                        void updateMobileGames({
                          ...mobileSettings,
                          preferMobileViewport: !mobileSettings.preferMobileViewport,
                        });
                      }}
                      className={`console-btn console-toggle-squash px-5 py-2 rounded-2xl text-sm font-extrabold border shrink-0 ${
                        mobileSettings.preferMobileViewport
                          ? 'bg-[#F8FAFC] border-white text-slate-950'
                          : 'glass-pill border-white/15 text-slate-300'
                      }`}
                    >
                      {mobileSettings.preferMobileViewport ? 'Mobile UA ON' : 'Desktop UA'}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {(detectedMobileLaunchers.length > 0
                      ? detectedMobileLaunchers
                      : (
                          [
                            { id: 'google-play-games', name: 'Google Play Games on PC', installed: false, executablePath: null },
                            { id: 'bluestacks', name: 'BlueStacks PC', installed: false, executablePath: null },
                            { id: 'ldplayer', name: 'LDPlayer Android', installed: false, executablePath: null },
                            { id: 'adb', name: 'Android Debug Bridge (ADB)', installed: false, executablePath: null },
                          ] as DetectedMobileLauncher[]
                        )
                    ).map((launcher) => {
                      const customPath = mobileSettings.customLauncherPaths[launcher.id];
                      return (
                        <div
                          key={launcher.id}
                          className="rounded-2xl bg-[#07090e]/55 border border-white/10 p-4 space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-extrabold text-[#F8FAFC]">
                              {launcher.name}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-mono uppercase ${
                                launcher.installed
                                  ? 'bg-emerald-400/20 text-emerald-200 border border-emerald-400/35'
                                  : 'bg-white/10 text-slate-400'
                              }`}
                            >
                              {launcher.installed ? 'Detected' : 'Not Found'}
                            </span>
                          </div>
                          <div className="text-xs font-mono text-slate-400 truncate">
                            {customPath || launcher.executablePath || 'No executable path configured'}
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              data-nav-item
                              onClick={() => {
                                void (async () => {
                                  const picked =
                                    await window.electronAPI?.mobileGames?.pickExecutable(
                                      `Select ${launcher.name} Executable`
                                    );
                                  if (!picked) return;
                                  uiAudio.playSuccess();
                                  await updateMobileGames({
                                    ...mobileSettings,
                                    customLauncherPaths: {
                                      ...mobileSettings.customLauncherPaths,
                                      [launcher.id]: picked,
                                    },
                                  });
                                })();
                              }}
                              className="console-btn px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-[#F8FAFC] flex items-center gap-1.5"
                            >
                              <FolderOpen className="h-3.5 w-3.5" />
                              <span>Browse .EXE</span>
                            </button>
                            {customPath && (
                              <HoldConfirmButton
                                label="Clear"
                                holdLabel="Hold"
                                variant="danger"
                                compact
                                reduceMotion={reduceMotion}
                                icon={<Trash2 className="h-3.5 w-3.5" />}
                                onConfirm={() => {
                                  const nextCustom = { ...mobileSettings.customLauncherPaths };
                                  delete nextCustom[launcher.id as MobileLauncherId];
                                  void updateMobileGames({
                                    ...mobileSettings,
                                    customLauncherPaths: nextCustom,
                                  });
                                }}
                              />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </SectionPanel>

                <SectionPanel
                  settingId="mobile-games-entries"
                  title={`Custom Mobile Game Shortcuts (${mobileSettings.entries.length})`}
                  subtitle="Add mobile web URLs, Windows PC Android games, shortcuts (.lnk), or ADB package IDs for this profile."
                  icon={<Gamepad2 className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                >
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const title = newMobileTitle.trim();
                      const target = newMobileTarget.trim();
                      if (!title || !target) return;
                      const normalized =
                        newMobileKind === 'web' && !/^https?:\/\//i.test(target)
                          ? `https://${target}`
                          : target;
                      const created: MobileGameEntry = {
                        id: `mg-${Date.now()}`,
                        title,
                        target: normalized,
                        kind: newMobileKind,
                        category: 'Mobile',
                        accentColor: newMobileKind === 'web' ? '#14b8a6' : '#22c55e',
                        useMobileViewport: mobileSettings.preferMobileViewport,
                        showOnHome: true,
                      };
                      uiAudio.playSuccess();
                      void updateMobileGames({
                        ...mobileSettings,
                        entries: [...mobileSettings.entries, created],
                      });
                      setNewMobileTitle('');
                      setNewMobileTarget('');
                    }}
                    className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end rounded-2xl bg-[#07090e]/55 border border-white/10 p-4"
                  >
                    <label className="md:col-span-3 space-y-1 text-xs font-semibold text-slate-300">
                      <span>Game Title</span>
                      <input
                        type="text"
                        data-nav-item
                        value={newMobileTitle}
                        onChange={(e) => setNewMobileTitle(e.target.value)}
                        placeholder="Title"
                        className="w-full px-3 py-2 rounded-xl bg-[#07090e]/85 border border-white/15 text-sm text-white"
                      />
                    </label>
                    <label className="md:col-span-3 space-y-1 text-xs font-semibold text-slate-300">
                      <span>Type</span>
                      <select
                        data-nav-item
                        value={newMobileKind}
                        onChange={(e) => setNewMobileKind(e.target.value as MobileLauncherKind)}
                        className="w-full px-3 py-2 rounded-xl bg-[#07090e]/90 border border-white/15 text-sm text-white"
                      >
                        <option value="web">Mobile Web URL</option>
                        <option value="google-play-games">Google Play Games</option>
                        <option value="bluestacks">BlueStacks EXE / App</option>
                        <option value="ldplayer">LDPlayer EXE / App</option>
                        <option value="adb">ADB Package ID</option>
                        <option value="custom-exe">Custom EXE / .lnk</option>
                      </select>
                    </label>
                    <div className="md:col-span-4 space-y-1 text-xs font-semibold text-slate-300">
                      <span>Target URL / Path / Package</span>
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          data-nav-item
                          value={newMobileTarget}
                          onChange={(e) => setNewMobileTarget(e.target.value)}
                          placeholder={
                            newMobileKind === 'web'
                              ? 'https://...'
                              : newMobileKind === 'adb'
                              ? 'com.example.game'
                              : 'C:\\Path\\Game.exe'
                          }
                          className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-[#07090e]/85 border border-white/15 text-sm text-white"
                        />
                        {newMobileKind !== 'web' && newMobileKind !== 'adb' && (
                          <button
                            type="button"
                            data-nav-item
                            onClick={() => {
                              void window.electronAPI?.mobileGames
                                ?.pickExecutable('Select Mobile Game Target')
                                .then((picked) => {
                                  if (picked) setNewMobileTarget(picked);
                                });
                            }}
                            className="console-btn glass-pill px-2.5 py-2 rounded-xl text-xs font-bold text-slate-100"
                            title="Browse executable"
                          >
                            <FolderOpen className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="md:col-span-2 flex gap-2">
                      <button
                        type="submit"
                        data-nav-item
                        className="console-btn w-full px-4 py-2 rounded-xl bg-[#F8FAFC] hover:bg-white text-slate-950 text-xs font-extrabold"
                      >
                        Add
                      </button>
                    </div>
                  </form>

                  <div className="space-y-2">
                    {mobileSettings.entries.map((entry) => (
                      <div
                        key={entry.id}
                        className="rounded-2xl bg-[#07090e]/55 border border-white/10 p-3.5 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-bold text-[#F8FAFC] truncate">
                            {entry.title}
                          </div>
                          <div className="text-xs font-mono text-slate-400 truncate">
                            {entry.kind} · {entry.target}
                          </div>
                        </div>
                        <HoldConfirmButton
                          label="Remove"
                          holdLabel={`Hold to remove ${entry.title}`}
                          variant="danger"
                          compact
                          reduceMotion={reduceMotion}
                          icon={<Trash2 className="h-3.5 w-3.5" />}
                          onConfirm={() => {
                            void updateMobileGames({
                              ...mobileSettings,
                              entries: mobileSettings.entries.filter((x) => x.id !== entry.id),
                            });
                          }}
                        />
                      </div>
                    ))}
                  </div>
                </SectionPanel>
              </>
            )}

            {/* ============================================================
                SUB-PAGE 7: SYSTEM & ABOUT
               ============================================================ */}
            {activeSection === 'system' && (
              <>
                <div className="glass-panel p-6">
                  <AnimatedHeading
                    as="h2"
                    size="app"
                    title="System & About"
                    icon={<Info className="h-6 w-6 text-slate-200" />}
                    subtitle="Layout preferences, external 4K HDR playback, local weather settings, and app version info."
                    reduceMotion={reduceMotion}
                  />
                </div>

                {/* 1. Classic Layout Mode */}
                <SectionPanel
                  settingId="classic-ui"
                  title="Classic Layout Mode"
                  subtitle="Switch to the lightweight sidebar layout with animations, menu sounds, and dynamic backgrounds turned off."
                  icon={<LayoutGrid className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                  action={
                    <button
                      type="button"
                      data-nav-item
                      onClick={() => {
                        const next = !settings.classicUiMode;
                        void onUpdateSettings({
                          classicUiMode: next,
                          ...(next ? { xboxOneUiMode: false } : {}),
                        });
                        if (!next) uiAudio.playConfirm();
                      }}
                      className={`console-btn px-5 py-2.5 rounded-2xl text-xs lg:text-sm font-extrabold border ${
                        settings.classicUiMode
                          ? 'bg-[#F8FAFC] border-white text-slate-950'
                          : 'glass-pill text-[#F8FAFC] hover:border-white/30'
                      }`}
                    >
                      {settings.classicUiMode ? 'Classic Mode ON' : 'Use Classic Layout'}
                    </button>
                  }
                >
                  <div className="text-xs lg:text-sm text-slate-300">
                    {settings.classicUiMode
                      ? 'Lightweight Classic Layout is active.'
                      : 'Modern 10-foot living-room console layout is active.'}
                  </div>
                </SectionPanel>

                {/* 2. External 4K HDR Player (mpv) */}
                <SectionPanel
                  settingId="external-mpv"
                  title="External 4K HDR Player (mpv)"
                  subtitle="Open local 4K & HDR movies directly in portable mpv for maximum HDR quality, with automatic fallback to the built-in player."
                  icon={<Film className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                  action={
                    <button
                      type="button"
                      data-nav-item
                      onClick={() => {
                        const next = !settings.preferExternalMpv;
                        void onUpdateSettings({ preferExternalMpv: next });
                        uiAudio.playConfirm();
                      }}
                      className={`console-btn px-5 py-2.5 rounded-2xl text-xs lg:text-sm font-extrabold border ${
                        settings.preferExternalMpv
                          ? 'bg-[#F8FAFC] border-white text-slate-950'
                          : 'glass-pill text-[#F8FAFC] hover:border-white/30'
                      }`}
                    >
                      {settings.preferExternalMpv ? 'External mpv ON' : 'Enable External mpv'}
                    </button>
                  }
                >
                  <div className="text-xs lg:text-sm text-slate-300">
                    {settings.preferExternalMpv
                      ? 'Local 4K videos will launch in mpv when installed under Engine & BIOS Setup.'
                      : 'Local 4K videos play directly inside the built-in cinema player.'}
                  </div>
                </SectionPanel>

                {/* 3. Weather Location & Units */}
                <SectionPanel
                  settingId="weather-location"
                  title="Weather Location & Units"
                  subtitle="Customize the live weather pill shown in your top console bar."
                  icon={<CloudSun className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                >
                  <label className="flex items-center gap-2.5 text-xs lg:text-sm text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      data-nav-item
                      checked={settings.weatherAutoDetect}
                      onChange={(e) =>
                        void onUpdateSettings({ weatherAutoDetect: e.target.checked })
                      }
                      className="accent-slate-100 h-4 w-4"
                    />
                    <span>Automatically detect my city</span>
                  </label>
                  <div className="flex items-center gap-2.5">
                    <input
                      type="text"
                      data-nav-item
                      value={settings.weatherCity}
                      disabled={settings.weatherAutoDetect}
                      onChange={(e) => void onUpdateSettings({ weatherCity: e.target.value })}
                      placeholder="City name (e.g. Tokyo, London)"
                      className="console-btn flex-1 px-3.5 py-2 rounded-xl bg-[#05070c]/85 border border-white/14 text-sm text-[#F8FAFC] disabled:opacity-50 focus:outline-none"
                    />
                    <div className="flex rounded-xl overflow-hidden border border-white/15">
                      {(['C', 'F'] as const).map((u) => (
                        <button
                          key={u}
                          type="button"
                          data-nav-item
                          onClick={() => void onUpdateSettings({ weatherUnit: u })}
                          className={`console-btn px-4 py-2 text-xs lg:text-sm font-extrabold ${
                            settings.weatherUnit === u
                              ? 'bg-[#F8FAFC] text-slate-950'
                              : 'bg-white/[0.05] text-slate-300'
                          }`}
                        >
                          °{u}
                        </button>
                      ))}
                    </div>
                  </div>
                </SectionPanel>

                {/* 4. About Reece's Player */}
                <SectionPanel
                  settingId="about-app"
                  title="About Reece's Player"
                  subtitle="Your living-room retro gaming, 4K movie, and Smart TV entertainment hub."
                  icon={<Info className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                  action={
                    <HoldConfirmButton
                      label="Reset Appearance"
                      holdLabel="Hold to Reset Appearance"
                      variant="amber"
                      reduceMotion={reduceMotion}
                      icon={<RotateCcw className="h-4 w-4 text-amber-200" />}
                      onConfirm={handleResetAppearance}
                    />
                  }
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="text-2xl font-extrabold text-[#F8FAFC]">
                      Version v{appVersion}
                    </div>
                    <div className="text-xs font-mono text-slate-400">
                      Windows 10 / 11 Living-Room Console Edition
                    </div>
                  </div>
                </SectionPanel>

                {/* 5. Update from Git */}
                <SectionPanel
                  settingId="git-update"
                  title="Update from Git"
                  subtitle="Inspect your local Git repository, fetch upstream commits, pull fast-forward updates, and rebuild Reece's Player cleanly."
                  icon={<GitBranch className="h-5 w-5" />}
                  highlightedId={highlightedSettingId}
                  action={
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        data-nav-item
                        disabled={gitUpdating || gitChecking}
                        onClick={() => void handleBrowseGitRepo()}
                        className="console-btn glass-pill px-4 py-2 rounded-xl text-xs lg:text-sm font-bold text-slate-100 hover:border-white/30 flex items-center gap-2 disabled:opacity-50"
                      >
                        <FolderOpen className="h-4 w-4 text-slate-300" />
                        <span>Browse Repo</span>
                      </button>

                      <button
                        type="button"
                        data-nav-item
                        disabled={gitChecking || gitUpdating}
                        onClick={() => void handleCheckGitUpdates()}
                        className="console-btn glass-pill px-4 py-2 rounded-xl text-xs lg:text-sm font-bold text-[#F8FAFC] hover:border-white/35 flex items-center gap-2 disabled:opacity-55"
                      >
                        <CrossfadeIcon iconKey={gitChecking ? 'checking' : 'idle'} reduceMotion={reduceMotion}>
                          {gitChecking ? (
                            <Loader2 className="h-4 w-4 animate-spin text-sky-300" />
                          ) : (
                            <RefreshCw className="h-4 w-4 text-slate-200" />
                          )}
                        </CrossfadeIcon>
                        <span>{gitChecking ? 'Checking…' : 'Check for Updates'}</span>
                      </button>
                    </div>
                  }
                >
                  {/* Repository Status Summary Grid */}
                  <div className="rounded-2xl bg-[#07090e]/60 border border-white/12 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-mono font-bold ${
                            !gitStatus?.gitAvailable
                              ? 'bg-rose-500/15 border-rose-400/35 text-rose-200'
                              : !gitStatus?.isGitRepo
                              ? 'bg-amber-500/15 border-amber-400/35 text-amber-200'
                              : gitStatus.hasLocalChanges
                              ? 'bg-amber-500/18 border-amber-400/40 text-amber-100'
                              : gitStatus.behindCount > 0
                              ? 'bg-sky-500/20 border-sky-400/45 text-sky-100'
                              : 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                          }`}
                        >
                          {!gitStatus?.gitAvailable
                            ? 'Git Unavailable'
                            : !gitStatus?.isGitRepo
                            ? 'Not a Git Repo'
                            : gitStatus.hasLocalChanges
                            ? 'Local Changes Detected'
                            : gitStatus.behindCount > 0
                            ? `${gitStatus.behindCount} Commit${gitStatus.behindCount === 1 ? '' : 's'} Behind`
                            : 'Up to Date'}
                        </span>

                        {gitStatus?.branch && (
                          <span className="px-2.5 py-1 rounded-full bg-white/[0.08] border border-white/14 text-[11px] font-mono text-slate-200">
                            Branch: {gitStatus.branch}
                          </span>
                        )}

                        {gitStatus?.currentCommit && (
                          <span className="px-2.5 py-1 rounded-full bg-white/[0.06] border border-white/12 text-[11px] font-mono text-slate-300">
                            Commit: {gitStatus.currentCommit}
                          </span>
                        )}

                        {gitStatus && gitStatus.aheadCount > 0 && (
                          <span className="px-2.5 py-1 rounded-full bg-white/[0.06] border border-white/12 text-[11px] font-mono text-slate-300">
                            +{gitStatus.aheadCount} ahead
                          </span>
                        )}
                      </div>

                      {gitStatus?.lastCheckedAt && (
                        <span className="text-[11px] font-mono text-slate-400">
                          Checked: {new Date(gitStatus.lastCheckedAt).toLocaleTimeString()}
                        </span>
                      )}
                    </div>

                    <div className="space-y-1 text-xs">
                      <div className="flex flex-wrap items-baseline gap-2 text-slate-300">
                        <span className="font-mono uppercase text-[10px] tracking-wider text-slate-500">
                          Repo
                        </span>
                        <span className="font-mono text-slate-200 break-all">
                          {gitStatus?.repoPath || settings.gitRepoPath || 'No local repository found'}
                        </span>
                      </div>

                      {gitStatus?.currentCommitMessage && (
                        <div className="flex flex-wrap items-baseline gap-2 text-slate-300">
                          <span className="font-mono uppercase text-[10px] tracking-wider text-slate-500">
                            HEAD
                          </span>
                          <span className="text-slate-200 break-words">
                            {gitStatus.currentCommitMessage}
                          </span>
                        </div>
                      )}

                      {gitStatus?.remoteUrl && (
                        <div className="flex flex-wrap items-baseline gap-2 text-slate-400">
                          <span className="font-mono uppercase text-[10px] tracking-wider text-slate-500">
                            Remote
                          </span>
                          <span className="font-mono break-all">{gitStatus.remoteUrl}</span>
                        </div>
                      )}
                    </div>

                    {gitStatus?.hasLocalChanges && (
                      <div className="rounded-xl px-3.5 py-2.5 bg-amber-500/12 border border-amber-400/35 text-xs text-amber-100 flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 text-amber-300 shrink-0" />
                        <span>
                          Working tree has uncommitted local changes. Commit or stash them before pulling updates.
                        </span>
                      </div>
                    )}

                    {gitStatus?.error && (
                      <div className="rounded-xl px-3.5 py-2.5 bg-rose-500/12 border border-rose-400/35 text-xs text-rose-100 flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 text-rose-300 shrink-0" />
                        <span>{gitStatus.error}</span>
                      </div>
                    )}
                  </div>

                  {/* Update Options Toggles */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <button
                      type="button"
                      data-nav-item
                      onClick={() => {
                        uiAudio.playNavHorizontal();
                        setGitInstallDeps((v) => !v);
                      }}
                      className={`console-btn console-toggle-squash px-4 py-2.5 rounded-2xl border text-xs font-bold flex items-center justify-between gap-2 ${
                        gitInstallDeps
                          ? 'bg-white/[0.14] border-white/35 text-[#F8FAFC]'
                          : 'bg-[#07090e]/55 border-white/12 text-slate-300'
                      }`}
                    >
                      <span>Auto-install deps if changed</span>
                      <span className="font-mono text-[11px]">{gitInstallDeps ? 'ON' : 'OFF'}</span>
                    </button>

                    <button
                      type="button"
                      data-nav-item
                      onClick={() => {
                        uiAudio.playNavHorizontal();
                        setGitRelaunch((v) => !v);
                      }}
                      className={`console-btn console-toggle-squash px-4 py-2.5 rounded-2xl border text-xs font-bold flex items-center justify-between gap-2 ${
                        gitRelaunch
                          ? 'bg-white/[0.14] border-white/35 text-[#F8FAFC]'
                          : 'bg-[#07090e]/55 border-white/12 text-slate-300'
                      }`}
                    >
                      <span>Relaunch after build</span>
                      <span className="font-mono text-[11px]">{gitRelaunch ? 'ON' : 'OFF'}</span>
                    </button>

                    <button
                      type="button"
                      data-nav-item
                      onClick={() => {
                        uiAudio.playNavHorizontal();
                        setGitForceUpdate((v) => !v);
                      }}
                      className={`console-btn console-toggle-squash px-4 py-2.5 rounded-2xl border text-xs font-bold flex items-center justify-between gap-2 ${
                        gitForceUpdate
                          ? 'bg-white/[0.14] border-white/35 text-[#F8FAFC]'
                          : 'bg-[#07090e]/55 border-white/12 text-slate-300'
                      }`}
                    >
                      <span>Allow rebuild if up to date</span>
                      <span className="font-mono text-[11px]">{gitForceUpdate ? 'ON' : 'OFF'}</span>
                    </button>
                  </div>

                  {/* Primary Action Row + Collapsible Live Log Drawer */}
                  {(() => {
                    const canPullUpdate =
                      Boolean(gitStatus?.gitAvailable) &&
                      Boolean(gitStatus?.isGitRepo) &&
                      !gitStatus?.hasLocalChanges &&
                      !gitUpdating &&
                      !gitChecking &&
                      ((gitStatus?.behindCount ?? 0) > 0 || gitForceUpdate);
                    const disabledReason = !gitStatus?.gitAvailable
                      ? 'Git CLI not installed'
                      : !gitStatus?.isGitRepo
                      ? 'Select a Git repository folder first'
                      : gitStatus.hasLocalChanges
                      ? 'Blocked: local uncommitted changes exist'
                      : (gitStatus?.behindCount ?? 0) === 0 && !gitForceUpdate
                      ? 'Already up to date (enable rebuild toggle to force)'
                      : 'Pull fast-forward updates and rebuild';

                    return (
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <button
                          type="button"
                          data-nav-item
                          disabled={!canPullUpdate}
                          title={disabledReason}
                          onClick={() => void handlePullAndBuildGit()}
                          className={`console-btn px-6 py-2.5 rounded-2xl text-xs lg:text-sm font-extrabold flex items-center gap-2 disabled:opacity-45 ${
                            gitSuccessPulse ? 'console-success-pulse' : ''
                          } ${
                            canPullUpdate
                              ? 'bg-[#F8FAFC] hover:bg-white text-slate-950'
                              : 'glass-pill text-slate-300 border border-white/14'
                          }`}
                        >
                          {gitUpdating ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Download className="h-4 w-4" />
                          )}
                          <span>
                            {gitUpdating
                              ? gitProgress?.stage === 'installing'
                                ? 'Installing Deps…'
                                : gitProgress?.stage === 'building'
                                ? 'Building App…'
                                : 'Pulling Updates…'
                              : (gitStatus?.behindCount ?? 0) > 0
                              ? `Update from Git (${gitStatus!.behindCount})`
                              : gitForceUpdate
                              ? 'Pull & Rebuild Now'
                              : 'Update from Git'}
                          </span>
                        </button>

                        <div className="flex items-center gap-3">
                          {gitProgress && (
                            <span
                              className={`text-xs font-mono ${
                                gitProgress.stage === 'error'
                                  ? 'text-rose-300'
                                  : gitProgress.stage === 'done'
                                  ? 'text-emerald-300'
                                  : 'text-sky-200'
                              }`}
                            >
                              {gitProgress.message}
                            </span>
                          )}

                          <button
                            type="button"
                            data-nav-item
                            onClick={() => {
                              uiAudio.playNavHorizontal();
                              setGitShowLogs((v) => !v);
                            }}
                            className="console-btn glass-pill px-3.5 py-2 rounded-xl text-xs font-bold text-slate-200 hover:border-white/30 flex items-center gap-1.5"
                          >
                            <Terminal className="h-3.5 w-3.5" />
                            <span>{gitShowLogs ? 'Hide Logs' : `Logs (${gitLogs.length})`}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })()}

                  {gitShowLogs && (
                    <div className="rounded-2xl bg-[#04060b]/90 border border-white/12 p-3.5 max-h-48 overflow-y-auto font-mono text-[11px] leading-relaxed text-slate-300 space-y-0.5">
                      {gitLogs.length === 0 ? (
                        <div className="text-slate-500">
                          No Git or build output captured yet. Click Check for Updates or Update from Git.
                        </div>
                      ) : (
                        gitLogs.map((line, i) => (
                          <div key={i} className="break-all">
                            {line}
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </SectionPanel>

                {/* 6. Power & Window Controls */}
                {(onMinimizeWindow || onExitApp) && (
                  <SectionPanel
                    settingId="power-window"
                    title="Power & Window"
                    subtitle="Minimize Reece's Player to the Windows desktop or close the app cleanly."
                    icon={<Power className="h-5 w-5" />}
                    highlightedId={highlightedSettingId}
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {onMinimizeWindow && (
                        <button
                          type="button"
                          data-nav-item
                          onClick={onMinimizeWindow}
                          className="console-btn px-4 py-3 rounded-2xl bg-white/[0.06] border border-white/14 hover:bg-white/[0.12] text-[#F8FAFC] text-sm font-bold flex items-center justify-center gap-2"
                        >
                          <Minus className="h-4 w-4 text-slate-200" />
                          <span>Minimize Window</span>
                        </button>
                      )}
                      {onExitApp && (
                        <button
                          type="button"
                          data-nav-item
                          onClick={onExitApp}
                          className="console-btn px-4 py-3 rounded-2xl bg-rose-500/18 border border-rose-400/35 hover:bg-rose-500/30 text-rose-100 text-sm font-extrabold flex items-center justify-center gap-2"
                        >
                          <Power className="h-4 w-4 text-rose-300" />
                          <span>Exit Reece&apos;s Player</span>
                        </button>
                      )}
                    </div>
                  </SectionPanel>
                )}
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};
