import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  CloudSun,
  Cpu,
  Film,
  FolderOpen,
  Gamepad2,
  Globe,
  HardDrive,
  Home,
  Image,
  Info,
  Loader2,
  Monitor,
  MousePointerClick,
  Music,
  Palette,
  Pencil,
  Pin,
  Plus,
  RotateCcw,
  Settings,
  Shield,
  ShieldOff,
  Sparkles,
  Trash2,
  Tv,
  Volume2,
  X,
} from 'lucide-react';
import {
  AnimationIntensity,
  AppSettings,
  BackgroundPreset,
  ClockFormat,
  ConsolePlatform,
  FlushMissingRomsResult,
  FocusGlowIntensity,
  GlassSurfaceStyle,
  HardwareProfileId,
  HardwareTierId,
  NavTab,
  StreamBookmark,
  SystemTelemetry,
  ThemeAccent,
  TileCornerStyle,
  UiScaleMode,
  VirtualCursorGlow,
  VirtualCursorSize,
  VirtualCursorStyle,
  XboxSystemStatus,
} from '@shared/types';
import {
  DEFAULT_APPEARANCE_SETTINGS,
  HARDWARE_PROFILES,
  HARDWARE_TIER_ORDER,
} from '@shared/defaults';
import { GamepadLiveState } from '../hooks/useGamepadNavigation';
import { uiAudio } from '../utils/uiAudio';
import { AnimatedHeading } from '../components/AnimatedHeading';
import { XboxButtonGlyph, XboxGlyphCombo, XboxGlyphType } from '../components/XboxButtonGlyph';
import { XboxSystemFilesCard } from '../components/XboxSystemFilesCard';
import { ControllerProfileSyncButton } from '../components/ControllerProfileSyncButton';

export type SettingsSectionId =
  | 'appearance'
  | 'hardware'
  | 'audio'
  | 'controller'
  | 'libraries'
  | 'streaming'
  | 'system';

interface SettingsPageProps {
  settings: AppSettings;
  bookmarks: StreamBookmark[];
  telemetry: SystemTelemetry;
  effectiveHardwareTier: HardwareTierId;
  gamepadState: GamepadLiveState;
  xboxStatus: XboxSystemStatus | null;
  indexedGamesCount: number;
  appVersion: string;
  reduceMotion?: boolean;
  initialSection?: SettingsSectionId | null;
  onConsumeInitialSection?: () => void;
  onUpdateSettings: (partial: Partial<AppSettings>) => Promise<void>;
  onSaveBookmarks: (bookmarks: StreamBookmark[]) => Promise<void>;
  onToggleAdBlock: (enabled: boolean) => Promise<void>;
  onFlushMissingRoms: () => Promise<FlushMissingRomsResult>;
  onRefreshStatuses: () => Promise<void>;
  registerBackHandler?: (handler: (() => boolean) | null) => void;
}

const ACCENTS: Array<{ id: ThemeAccent; label: string; color: string; secondary: string }> = [
  { id: 'console-ice', label: 'Console Ice', color: '#38bdf8', secondary: '#e2e8f0' },
  { id: 'ps-cobalt', label: 'PlayStation Cobalt', color: '#3b82f6', secondary: '#6366f1' },
  { id: 'xbox-emerald', label: 'Xbox Emerald', color: '#22c55e', secondary: '#10b981' },
  { id: 'crimson-cinema', label: 'Crimson Cinema', color: '#f43f5e', secondary: '#e11d48' },
  { id: 'amber-gold', label: 'Amber Gold', color: '#f59e0b', secondary: '#fbbf24' },
  { id: 'violet-pulse', label: 'Violet Pulse', color: '#a855f7', secondary: '#6366f1' },
];

const BG_PRESETS: Array<{
  id: Exclude<BackgroundPreset, 'custom'>;
  label: string;
  desc: string;
  preview: string;
}> = [
  {
    id: 'silk-ribbons',
    label: 'Silk Ribbons',
    desc: 'PS5-style flowing light waves reactive to focus',
    preview:
      'linear-gradient(135deg, #070a14 0%, rgba(56,189,248,0.42) 48%, rgba(99,102,241,0.34) 76%, #07090e 100%)',
  },
  {
    id: 'space-starfield',
    label: 'Deep Space Starfield',
    desc: 'Multi-layer parallax drifting stars & nebula',
    preview:
      'radial-gradient(circle at 24% 35%, #f8fafc 1px, transparent 2px), radial-gradient(circle at 72% 62%, #38bdf8 1.5px, transparent 2.5px), radial-gradient(circle at 52% 22%, #ffffff 1px, transparent 2px), linear-gradient(160deg, #050710 0%, #10162d 100%)',
  },
  {
    id: 'synthwave-grid',
    label: 'Retro Synthwave Grid',
    desc: 'Perspective horizon grid with forward drift',
    preview:
      'linear-gradient(180deg, #0d081d 0%, rgba(236,72,153,0.4) 50%, rgba(56,189,248,0.32) 56%, #070914 100%)',
  },
  {
    id: 'aurora-borealis',
    label: 'Aurora Borealis',
    desc: 'Flowing vertical northern-lights curtains',
    preview:
      'linear-gradient(125deg, #060912 0%, rgba(52,211,153,0.42) 38%, rgba(56,189,248,0.3) 68%, rgba(167,139,250,0.3) 100%)',
  },
  {
    id: 'floating-bokeh',
    label: 'Floating Bokeh',
    desc: 'Soft cinematic warm & cool drifting light orbs',
    preview:
      'radial-gradient(circle at 30% 42%, rgba(251,191,36,0.42), transparent 46%), radial-gradient(circle at 74% 62%, rgba(56,189,248,0.4), transparent 50%), #080b14',
  },
  {
    id: 'constellations',
    label: 'Geometric Mesh',
    desc: 'Animated low-poly node constellations (60 FPS)',
    preview:
      'radial-gradient(circle at 28% 34%, rgba(248,250,252,0.75) 2px, transparent 3px), radial-gradient(circle at 70% 56%, rgba(56,189,248,0.75) 2px, transparent 3px), linear-gradient(135deg, #070b15 0%, #131d35 100%)',
  },
  {
    id: 'obsidian-minimal',
    label: 'Obsidian Minimal',
    desc: 'Clean matte studio gradient for peak speed',
    preview: 'radial-gradient(ellipse at 50% 0%, rgba(51,65,85,0.45), #06080d 75%)',
  },
];

const FOCUS_GLOW_OPTIONS: Array<{ id: FocusGlowIntensity; label: string; hint: string }> = [
  { id: 'subtle', label: 'Subtle', hint: 'Crisp rim' },
  { id: 'balanced', label: 'Balanced', hint: 'Default halo' },
  { id: 'vivid', label: 'Vivid', hint: 'Accent aura' },
];

const TILE_CORNER_OPTIONS: Array<{ id: TileCornerStyle; label: string; hint: string }> = [
  { id: 'sharp', label: 'Sharp Console', hint: '8–10px' },
  { id: 'rounded', label: 'Rounded Modern', hint: '16–24px' },
  { id: 'pill-soft', label: 'Pill-Soft', hint: '24–32px' },
];

const GLASS_STYLE_OPTIONS: Array<{ id: GlassSurfaceStyle; label: string; hint: string }> = [
  { id: 'minimal', label: 'Minimal', hint: 'Dark matte' },
  { id: 'smoked', label: 'Smoked Glass', hint: 'Balanced' },
  { id: 'deep-frost', label: 'Deep Frost', hint: 'Lush blur' },
];

const UI_SCALE_OPTIONS: Array<{ id: UiScaleMode; label: string; hint: string }> = [
  { id: 'compact', label: 'Compact', hint: 'Desk Monitor' },
  { id: 'tv-10ft', label: '10-Foot TV', hint: 'Living Room' },
  { id: 'tv-xl', label: 'Extra Large', hint: 'Across Room' },
];

const ANIMATION_OPTIONS: Array<{ id: AnimationIntensity; label: string; hint: string }> = [
  { id: 'full', label: 'Full 60 FPS', hint: 'All motion' },
  { id: 'reduced', label: 'Reduced', hint: 'Gentle fades' },
  { id: 'instant', label: 'Instant', hint: '0ms snappy' },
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
  { id: 'vivid', label: 'Vivid', hint: 'High visibility' },
];

const CURSOR_STYLES: Array<{ id: VirtualCursorStyle; label: string; desc: string }> = [
  { id: 'console-ring', label: 'Console Ring', desc: 'Frosted PS5/Xbox glass ring & center dot' },
  { id: 'modern-pointer', label: 'Modern Pointer', desc: 'High-contrast precision arrow with rim' },
  { id: 'precision-dot', label: 'Precision Dot', desc: 'Minimal reticle ring with crisp core' },
  { id: 'luminous-halo', label: 'Luminous Halo', desc: 'Soft radial aura for 4K living-room TVs' },
];

const CONSOLE_LABELS: Record<ConsolePlatform, string> = {
  ps2: 'PlayStation 2 ROMs',
  ps1: 'PlayStation 1 ROMs',
  gamecube: 'GameCube / Wii ROMs',
  atari: 'Atari 2600 ROMs',
  xbox: 'Original Xbox ROMs',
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

export const SettingsPage: React.FC<SettingsPageProps> = ({
  settings,
  bookmarks,
  telemetry,
  effectiveHardwareTier,
  gamepadState,
  xboxStatus,
  indexedGamesCount,
  appVersion,
  reduceMotion = false,
  initialSection,
  onConsumeInitialSection,
  onUpdateSettings,
  onSaveBookmarks,
  onToggleAdBlock,
  onFlushMissingRoms,
  onRefreshStatuses,
  registerBackHandler,
}) => {
  const [activeSection, setActiveSection] = useState<SettingsSectionId>(
    initialSection ?? 'appearance'
  );
  const categoryListRef = useRef<HTMLDivElement | null>(null);
  const contentPaneRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!initialSection) return;
    setActiveSection(initialSection);
    onConsumeInitialSection?.();
  }, [initialSection, onConsumeInitialSection]);

  const [controllerPatch, setControllerPatch] = useState<{
    message: string | null;
    ok: boolean;
  }>({ message: null, ok: true });
  const [appearanceNotice, setAppearanceNotice] = useState<string | null>(null);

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

  // Flush Missing ROMs confirmation & feedback state
  const [confirmFlush, setConfirmFlush] = useState(false);
  const [flushingRoms, setFlushingRoms] = useState(false);
  const [flushResultMsg, setFlushResultMsg] = useState<string | null>(null);

  // Console-native B navigation: if inside right sub-page pane, B steps cleanly back to category list
  useEffect(() => {
    if (!registerBackHandler) return;
    registerBackHandler(() => {
      const activeEl = document.activeElement as HTMLElement | null;
      if (activeEl && contentPaneRef.current?.contains(activeEl)) {
        const activeCatBtn = categoryListRef.current?.querySelector<HTMLElement>(
          `[data-settings-cat="${activeSection}"]`
        );
        if (activeCatBtn) {
          activeCatBtn.focus();
          return true;
        }
      }
      return false;
    });
    return () => registerBackHandler(null);
  }, [activeSection, registerBackHandler]);

  const effectivePreset =
    HARDWARE_PROFILES[effectiveHardwareTier] ?? HARDWARE_PROFILES['balanced-1030'];
  const hwReport = telemetry.hardwareReport;

  const categories: Array<{
    id: SettingsSectionId;
    label: string;
    subtitle: string;
    icon: React.FC<{ className?: string }>;
  }> = [
    {
      id: 'appearance',
      label: 'Appearance & Themes',
      subtitle: `${BG_PRESETS.find((b) => b.id === settings.backgroundPreset)?.label ?? 'Custom'} · ${settings.uiScale === 'tv-xl' ? 'TV XL' : settings.uiScale === 'compact' ? 'Compact' : '10-Foot'}`,
      icon: Palette,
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
      id: 'audio',
      label: 'Audio & Ambient Synth',
      subtitle: `${settings.ambientAudioEnabled ? 'Synth ON' : 'Synth OFF'} · ${Math.round(settings.audioVolume * 100)}%`,
      icon: Volume2,
    },
    {
      id: 'controller',
      label: 'Controller & Cursor',
      subtitle: `${gamepadState.connected ? 'Pad Connected' : 'KB / Mouse'} · ${settings.virtualCursor.size.toUpperCase()}`,
      icon: Gamepad2,
    },
    {
      id: 'libraries',
      label: 'Media, ROMs & BIOS',
      subtitle: `${indexedGamesCount} ROMs · ${settings.mediaWebSite.url ? 'Web Media Set' : `${settings.mediaDirectories.length} Media Dirs`}`,
      icon: HardDrive,
    },
    {
      id: 'streaming',
      label: 'Connected Streaming Sites',
      subtitle: `${bookmarks.length} Sites · Shield ${settings.adBlockEnabled ? 'ON' : 'OFF'}`,
      icon: Globe,
    },
    {
      id: 'system',
      label: 'System & About',
      subtitle: `v${appVersion} · ${settings.classicUiMode ? 'Classic UI' : 'Console OS'}`,
      icon: Info,
    },
  ];

  // Action helpers
  const handlePickRomDir = async (platform: ConsolePlatform) => {
    const picked = await window.electronAPI.library.pickFolder(
      `Select ${CONSOLE_LABELS[platform]} Directory`
    );
    if (!picked) return;
    await onUpdateSettings({
      romDirectories: { ...settings.romDirectories, [platform]: picked },
    });
  };

  const handlePickBiosDir = async (platform: 'ps1' | 'ps2') => {
    const picked = await window.electronAPI.library.pickFolder(
      `Select ${platform === 'ps2' ? 'PlayStation 2 (PCSX2)' : 'PlayStation 1 (DuckStation)'} BIOS Directory`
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
    const picked = await window.electronAPI.library.pickFolder('Add 4K Video Directory');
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
    uiAudio.playConfirm();
    await onUpdateSettings({ ...DEFAULT_APPEARANCE_SETTINGS });
    setAppearanceNotice('Appearance & customization restored to console defaults.');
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
          ? `Cleared ${res.removedCount} missing ROM${res.removedCount === 1 ? '' : 's'} from Home and Retro Vault (${res.remainingCount} remaining).`
          : `All ${res.remainingCount} indexed ROM${res.remainingCount === 1 ? '' : 's'} exist on disk.`
      );
    } finally {
      setFlushingRoms(false);
      setConfirmFlush(false);
    }
  };

  const vramDisplay = hwReport
    ? hwReport.gpuVramMB >= 1024
      ? `${(hwReport.gpuVramMB / 1024).toFixed(hwReport.gpuVramMB % 1024 === 0 ? 0 : 1)} GB VRAM`
      : hwReport.gpuVramMB > 0
      ? `${hwReport.gpuVramMB} MB VRAM`
      : 'Shared System RAM'
    : 'Detecting...';

  return (
    <div className="flex flex-col lg:flex-row gap-6 pb-10 min-h-full">
      {/* Left Console Category Navigation Rail */}
      <aside
        ref={categoryListRef}
        aria-label="Settings Categories"
        className="lg:w-72 xl:w-80 shrink-0 space-y-4"
      >
        <div className="glass-panel p-5">
          <AnimatedHeading
            as="h1"
            size="section"
            title="System Settings"
            icon={<Settings className="h-5 w-5 text-slate-200" />}
            subtitle="Select a console category"
            reduceMotion={reduceMotion}
          />
        </div>

        <nav className="space-y-2">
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
                    isActive ? 'bg-[#F8FAFC] text-slate-950' : 'bg-white/[0.07] text-slate-200'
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

      {/* Right Dedicated Sub-Page Pane */}
      <div ref={contentPaneRef} className="flex-1 min-w-0">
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
            className="space-y-5"
          >
            {/* ============================================================
                SUB-PAGE 1: APPEARANCE & CUSTOMIZATION
               ============================================================ */}
            {activeSection === 'appearance' && (
              <>
                <div className="glass-panel p-6 flex flex-wrap items-center justify-between gap-4">
                  <AnimatedHeading
                    as="h2"
                    size="app"
                    title="Appearance & Customization"
                    icon={<Palette className="h-6 w-6 text-slate-200" />}
                    subtitle="Personalize console themes, 8 GPU background engines, glass translucency, tile geometry, and TV scale."
                    reduceMotion={reduceMotion}
                  />
                  <button
                    type="button"
                    data-nav-item
                    onClick={handleResetAppearance}
                    className="console-btn glass-pill px-4 py-2.5 rounded-2xl text-xs lg:text-sm font-bold text-slate-100 hover:border-white/30 flex items-center gap-2 shrink-0"
                  >
                    <RotateCcw className="h-4 w-4 text-slate-300" />
                    <span>Reset Appearance</span>
                  </button>
                </div>

                {appearanceNotice && (
                  <div className="rounded-2xl px-4 py-3 bg-emerald-500/12 border border-emerald-400/35 text-sm text-emerald-100 flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                    <span>{appearanceNotice}</span>
                  </div>
                )}

                {/* Accent Theme Palette */}
                <section className="glass-panel p-6 space-y-3.5">
                  <h3 className="text-sm lg:text-base font-bold text-[#F8FAFC]">
                    Accent Theme Palette
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {ACCENTS.map((acc) => {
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
                          className={`console-btn px-4 py-3 rounded-2xl border flex items-center gap-3 text-left ${
                            active
                              ? 'bg-white/[0.15] border-white/40 text-[#F8FAFC]'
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
                </section>

                {/* Expanded 8-Mode Animated Background Engine */}
                <section className="glass-panel p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm lg:text-base font-bold text-[#F8FAFC] flex items-center gap-2">
                        <Sparkles className="h-4.5 w-4.5 text-slate-200" />
                        <span>Animated Background Engine</span>
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Particle &amp; shader density automatically scales to your active hardware tier ({Math.round(effectivePreset.particleBudget * 100)}% budget).
                      </p>
                    </div>
                    <button
                      type="button"
                      data-nav-item
                      onClick={() => {
                        uiAudio.playConfirm();
                        void handlePickWallpaper();
                      }}
                      className="console-btn glass-pill px-4 py-2 rounded-xl text-xs lg:text-sm font-bold text-[#F8FAFC] flex items-center gap-2"
                    >
                      <Image className="h-4 w-4 text-slate-300" />
                      <span>Custom Image / Video</span>
                    </button>
                  </div>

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
                              ? 'bg-white/[0.14] border-white/40 text-[#F8FAFC]'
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
                            <div className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">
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
                            ? 'bg-white/[0.14] border-white/40 text-[#F8FAFC]'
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

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <label className="flex items-center justify-between gap-3 text-xs lg:text-sm text-slate-200 bg-black/25 rounded-2xl px-4 py-3 border border-white/[0.08]">
                      <span>Background Blur ({settings.backgroundBlur}px)</span>
                      <input
                        type="range"
                        data-nav-item
                        min={0}
                        max={40}
                        step={2}
                        value={settings.backgroundBlur}
                        onChange={(e) =>
                          void onUpdateSettings({ backgroundBlur: Number(e.target.value) })
                        }
                        className="w-36 accent-slate-100"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-3 text-xs lg:text-sm text-slate-200 bg-black/25 rounded-2xl px-4 py-3 border border-white/[0.08]">
                      <span>Ambient Intensity ({settings.backgroundGlow}%)</span>
                      <input
                        type="range"
                        data-nav-item
                        min={10}
                        max={100}
                        step={5}
                        value={settings.backgroundGlow}
                        onChange={(e) =>
                          void onUpdateSettings({ backgroundGlow: Number(e.target.value) })
                        }
                        className="w-36 accent-slate-100"
                      />
                    </label>
                  </div>
                </section>

                {/* Focus Glow, Tile Corners, Glass Surface, UI Scale & Motion */}
                <section className="glass-panel p-6 space-y-5">
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                    {/* Focus Glow */}
                    <div className="space-y-2">
                      <div className="text-xs font-mono uppercase tracking-[0.12em] text-slate-400">
                        Focus Glow Intensity
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {FOCUS_GLOW_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            data-nav-item
                            onClick={() => {
                              uiAudio.playNavHorizontal();
                              void onUpdateSettings({ focusGlow: opt.id });
                            }}
                            className={`console-btn text-left px-3.5 py-2.5 rounded-2xl border ${
                              settings.focusGlow === opt.id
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

                    {/* Tile Corner Style */}
                    <div className="space-y-2">
                      <div className="text-xs font-mono uppercase tracking-[0.12em] text-slate-400">
                        Tile Corner Style
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {TILE_CORNER_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            data-nav-item
                            onClick={() => {
                              uiAudio.playNavHorizontal();
                              void onUpdateSettings({ tileCorners: opt.id });
                            }}
                            className={`console-btn text-left px-3.5 py-2.5 rounded-2xl border ${
                              settings.tileCorners === opt.id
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

                    {/* Glass Surface */}
                    <div className="space-y-2">
                      <div className="text-xs font-mono uppercase tracking-[0.12em] text-slate-400">
                        Glass Surface Opacity &amp; Blur
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {GLASS_STYLE_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            data-nav-item
                            onClick={() => {
                              uiAudio.playNavHorizontal();
                              void onUpdateSettings({ glassStyle: opt.id });
                            }}
                            className={`console-btn text-left px-3.5 py-2.5 rounded-2xl border ${
                              settings.glassStyle === opt.id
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

                    {/* UI Scale / TV Distance */}
                    <div className="space-y-2">
                      <div className="text-xs font-mono uppercase tracking-[0.12em] text-slate-400">
                        UI Scale / TV Distance
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {UI_SCALE_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            data-nav-item
                            onClick={() => {
                              uiAudio.playNavHorizontal();
                              void onUpdateSettings({ uiScale: opt.id });
                            }}
                            className={`console-btn text-left px-3.5 py-2.5 rounded-2xl border ${
                              settings.uiScale === opt.id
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

                  {/* Animation Intensity */}
                  <div className="space-y-2">
                    <div className="text-xs font-mono uppercase tracking-[0.12em] text-slate-400">
                      Animation Intensity
                    </div>
                    <div className="grid grid-cols-3 gap-2.5">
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
                          <div className="text-[11px] text-slate-400">{opt.hint}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Top Bar Widgets & Startup Splash */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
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
                        <div className="text-xs text-slate-400">Show live temp in top bar</div>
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
                </section>
              </>
            )}

            {/* ============================================================
                SUB-PAGE 2: HARDWARE & DYNAMIC AUTO-OPTIMIZATION
               ============================================================ */}
            {activeSection === 'hardware' && (
              <>
                <div className="glass-panel p-6 flex flex-wrap items-center justify-between gap-4">
                  <AnimatedHeading
                    as="h2"
                    size="app"
                    title="Hardware & Performance"
                    icon={<Cpu className="h-6 w-6 text-slate-200" />}
                    subtitle="Live hardware detection, automatic living-room tuning, and plain-English performance expectations."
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
                    Apply Recommended UI Blur &amp; Motion
                  </button>
                </div>

                {/* Detected System Hardware Card */}
                <section className="glass-panel p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-[#F8FAFC] flex items-center gap-2">
                      <Monitor className="h-4.5 w-4.5 text-slate-300" />
                      <span>Detected System Hardware</span>
                    </h3>
                    {hwReport && (
                      <span className="glass-pill rounded-full px-3 py-1 text-xs font-mono text-slate-200">
                        Composite Score: {hwReport.score}/100 · Auto Tier:{' '}
                        <strong className="text-[#F8FAFC]">
                          {HARDWARE_PROFILES[hwReport.recommendedTier].label}
                        </strong>
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                    <div className="rounded-2xl bg-[#07090e]/60 border border-white/10 p-4">
                      <div className="text-[11px] font-mono uppercase text-slate-400">Processor</div>
                      <div className="text-sm font-extrabold text-[#F8FAFC] mt-1 line-clamp-2">
                        {hwReport?.cpuBrand || telemetry.cpuModel}
                      </div>
                      <div className="text-xs font-mono text-slate-400 mt-1">
                        {hwReport
                          ? `${hwReport.cpuPhysicalCores}C / ${hwReport.cpuLogicalCores}T · ${hwReport.cpuSpeedGHz} GHz`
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
                        {hwReport ? (hwReport.gpuIsIntegrated ? ' · iGPU' : ' · Discrete') : ''}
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
                      <div className="text-[11px] font-mono uppercase text-slate-400">
                        Operating System
                      </div>
                      <div className="text-sm font-extrabold text-[#F8FAFC] mt-1 line-clamp-2">
                        {telemetry.osName}
                      </div>
                      <div className="text-xs font-mono text-slate-400 mt-1">
                        Encoder: {hwReport?.recommendedHwEncoder || 'Auto-Detect'}
                      </div>
                    </div>
                  </div>
                </section>

                {/* Auto-Optimization & Manual Override Selector */}
                <section className="glass-panel p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-[#F8FAFC]">
                      Optimization Profile &amp; Active Tuning
                    </h3>
                    <div className="flex flex-wrap gap-2 text-xs font-mono text-slate-200">
                      <span className="px-2.5 py-1 rounded-lg bg-white/[0.07] border border-white/10">
                        xemu {effectivePreset.xemuSurfaceScale}x
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-white/[0.07] border border-white/10">
                        FFmpeg {effectivePreset.ffmpegPreset} · CRF {effectivePreset.ffmpegCrf}
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-white/[0.07] border border-white/10">
                        Blur {effectivePreset.recommendedBlur}px · Particles{' '}
                        {Math.round(effectivePreset.particleBudget * 100)}%
                      </span>
                    </div>
                  </div>

                  {/* Primary Auto Mode Card */}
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
                          Dynamic Auto-Optimization (Recommended)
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
                        based on your detected CPU, GPU/VRAM, and system memory.
                      </p>
                    </div>
                    <span className="text-xs font-mono px-3 py-1.5 rounded-xl bg-white/[0.08] border border-white/14 text-slate-200 shrink-0">
                      Auto → {HARDWARE_PROFILES[hwReport?.recommendedTier ?? effectiveHardwareTier].shortLabel}
                    </span>
                  </button>

                  {/* Manual Tier Overrides */}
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
                              xemu {preset.xemuSurfaceScale}x
                            </span>
                            <span className="px-2 py-0.5 rounded bg-white/[0.06]">
                              CRF {preset.ffmpegCrf}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-white/[0.06]">
                              {Math.round(preset.particleBudget * 100)}% FX
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Plain-English Expected Performance Report */}
                {hwReport && (
                  <section className="glass-panel p-6 space-y-4">
                    <h3 className="text-base font-bold text-[#F8FAFC]">
                      Plain-English Performance Expectations for This PC
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      <div className="rounded-2xl bg-[#07090e]/55 border border-white/10 p-4 space-y-1">
                        <div className="text-xs font-mono uppercase tracking-wider text-slate-400">
                          UI &amp; 10-Foot Animations
                        </div>
                        <p className="text-sm text-slate-200 leading-relaxed">
                          {hwReport.expectations.uiAndAnimations}
                        </p>
                      </div>

                      <div className="rounded-2xl bg-[#07090e]/55 border border-white/10 p-4 space-y-1">
                        <div className="text-xs font-mono uppercase tracking-wider text-slate-400">
                          4K Local Media &amp; HDR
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
                          Original Xbox (xemu)
                        </div>
                        <p className="text-sm text-slate-200 leading-relaxed">
                          {hwReport.expectations.retroXbox}
                        </p>
                      </div>
                    </div>
                  </section>
                )}
              </>
            )}

            {/* ============================================================
                SUB-PAGE 3: AUDIO & AMBIENT SYNTH
               ============================================================ */}
            {activeSection === 'audio' && (
              <>
                <div className="glass-panel p-6">
                  <AnimatedHeading
                    as="h2"
                    size="app"
                    title="Audio & PS5 Ambient Synth"
                    icon={<Volume2 className="h-6 w-6 text-slate-200" />}
                    subtitle="Multi-voice generative living-room synthesizer with automatic ducking during videos, games, and streaming."
                    reduceMotion={reduceMotion}
                  />
                </div>

                <section className="glass-panel p-6 space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    <label className="console-btn flex items-center gap-3.5 p-4 rounded-2xl bg-[#07090e]/55 border border-white/12 cursor-pointer">
                      <input
                        type="checkbox"
                        data-nav-item
                        checked={settings.ambientAudioEnabled}
                        onChange={(e) =>
                          void onUpdateSettings({ ambientAudioEnabled: e.target.checked })
                        }
                        className="accent-slate-100 h-5 w-5"
                      />
                      <div>
                        <div className="text-sm lg:text-base font-bold text-[#F8FAFC] flex items-center gap-2">
                          <Music className="h-4 w-4 text-slate-300" />
                          <span>PS5-Style Generative Ambient Synth</span>
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5">
                          Evolving chord progressions, stereo space, crystalline shimmer &amp; auto-ducking
                        </div>
                      </div>
                    </label>

                    <label className="console-btn flex items-center gap-3.5 p-4 rounded-2xl bg-[#07090e]/55 border border-white/12 cursor-pointer">
                      <input
                        type="checkbox"
                        data-nav-item
                        checked={settings.uiSoundsEnabled}
                        onChange={(e) =>
                          void onUpdateSettings({ uiSoundsEnabled: e.target.checked })
                        }
                        className="accent-slate-100 h-5 w-5"
                      />
                      <div>
                        <div className="text-sm lg:text-base font-bold text-[#F8FAFC]">
                          Layered Console Foley Sounds
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5">
                          Directional ticks/thuds, airy tab sweeps, and warm harmonic chimes
                        </div>
                      </div>
                    </label>
                  </div>

                  <label className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-[#07090e]/55 border border-white/12 text-sm font-bold text-[#F8FAFC]">
                    <span>Master UI &amp; Synth Volume ({Math.round(settings.audioVolume * 100)}%)</span>
                    <input
                      type="range"
                      data-nav-item
                      min={0}
                      max={1}
                      step={0.05}
                      value={settings.audioVolume}
                      onChange={(e) =>
                        void onUpdateSettings({ audioVolume: Number(e.target.value) })
                      }
                      className="w-52 accent-slate-100"
                    />
                  </label>

                  {/* Mood Preview & Foley Audition */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2 border-t border-white/10">
                    <div className="space-y-2.5">
                      <div className="text-xs font-mono uppercase tracking-[0.12em] text-slate-400">
                        Preview Synth Mood Voicings
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {(
                          [
                            ['home', 'Home (Lydian)'],
                            ['vault', 'Vault (Warm)'],
                            ['media', 'Cinema (Deep)'],
                            ['settings', 'Studio (Crisp)'],
                          ] as Array<[NavTab, string]>
                        ).map(([moodTab, label]) => (
                          <button
                            key={moodTab}
                            type="button"
                            data-nav-item
                            onClick={() => {
                              if (!settings.ambientAudioEnabled) {
                                void onUpdateSettings({ ambientAudioEnabled: true });
                              }
                              uiAudio.setMood(moodTab);
                              uiAudio.playTabSwitch();
                            }}
                            className="console-btn glass-pill px-4 py-2 rounded-xl text-xs lg:text-sm font-bold text-[#F8FAFC] hover:border-white/30"
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <div className="text-xs font-mono uppercase tracking-[0.12em] text-slate-400">
                        Audition Foley Cues
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          data-nav-item
                          onClick={() => uiAudio.playNavHorizontal()}
                          className="console-btn glass-pill px-4 py-2 rounded-xl text-xs lg:text-sm font-bold text-[#F8FAFC]"
                        >
                          Nav Tick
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
                          onClick={() => uiAudio.playTabSwitch()}
                          className="console-btn glass-pill px-4 py-2 rounded-xl text-xs lg:text-sm font-bold text-[#F8FAFC]"
                        >
                          Tab Sweep
                        </button>
                      </div>
                    </div>
                  </div>
                </section>
              </>
            )}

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
                    subtitle="Customize damped stick-cursor appearance, stick deadzone, and automatic SDL emulator profiles."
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
                      : 'No pad detected — press any button'}
                  </span>
                </div>

                {/* Virtual Cursor Customization */}
                <section className="glass-panel p-6 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-[#F8FAFC] flex items-center gap-2">
                        <MousePointerClick className="h-5 w-5 text-slate-200" />
                        <span>Controller Virtual Cursor</span>
                      </h3>
                      <p className="text-xs lg:text-sm text-slate-400 mt-1 flex flex-wrap items-center gap-1.5">
                        <span>Press</span>
                        <XboxGlyphCombo buttons={['VIEW', 'MENU']} size="xs" />
                        <span>or</span>
                        <XboxButtonGlyph button="R3" size="xs" />
                        <span>anytime to toggle smooth, velocity-damped stick aiming.</span>
                      </p>
                    </div>
                  </div>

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
                        Cursor Shading &amp; Glow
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
                </section>

                {/* Emulator Controller Profiles & Button Reference */}
                <section className="glass-panel p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-base font-bold text-[#F8FAFC]">
                      Universal Controller Mapping &amp; SDL Profiles
                    </h3>
                    <ControllerProfileSyncButton
                      variant="primary"
                      onRefreshStatuses={onRefreshStatuses}
                      onResult={(res) =>
                        setControllerPatch({ message: res.message, ok: res.success })
                      }
                    />
                  </div>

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
                      Automatically inject SDL GameControllerDB &amp; bind PCSX2 / DuckStation /
                      Dolphin / Stella / xemu on game launch
                    </span>
                  </label>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                    {(
                      [
                        { label: 'Confirm / Launch', glyphs: ['A'] as XboxGlyphType[] },
                        { label: 'Back / Exit', glyphs: ['B'] as XboxGlyphType[] },
                        {
                          label: 'Switch Views',
                          glyphs: ['LB', 'RB'] as XboxGlyphType[],
                          sep: '/' as const,
                        },
                        { label: 'Quick Search', glyphs: ['Y'] as XboxGlyphType[] },
                        { label: 'Main Guide Menu', glyphs: ['GUIDE'] as XboxGlyphType[] },
                        { label: 'Quick Panel', glyphs: ['MENU'] as XboxGlyphType[] },
                        {
                          label: 'Virtual Cursor',
                          glyphs: ['VIEW', 'MENU'] as XboxGlyphType[],
                          sep: '+' as const,
                        },
                        { label: 'Fullscreen', glyphs: ['VIEW'] as XboxGlyphType[] },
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
                        />
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center gap-4 pt-1">
                    <span className="text-sm font-semibold text-slate-200">
                      Analog Stick Deadzone:
                    </span>
                    <input
                      type="range"
                      data-nav-item
                      min={0.1}
                      max={0.5}
                      step={0.05}
                      value={settings.controllerMapping.deadzone}
                      onChange={(e) =>
                        void onUpdateSettings({
                          controllerMapping: {
                            ...settings.controllerMapping,
                            deadzone: Number(e.target.value),
                          },
                        })
                      }
                      className="w-44 accent-slate-100"
                    />
                    <span className="text-sm font-mono text-slate-300">
                      {settings.controllerMapping.deadzone.toFixed(2)}
                    </span>
                  </div>

                  {gamepadState.connected && (
                    <div className="pt-3 border-t border-white/10 space-y-2">
                      <div className="text-xs text-slate-400">Live Button Monitor:</div>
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
                </section>
              </>
            )}

            {/* ============================================================
                SUB-PAGE 5: LIBRARIES, ROMS & BIOS
               ============================================================ */}
            {activeSection === 'libraries' && (
              <>
                <div className="glass-panel p-6 flex flex-wrap items-center justify-between gap-4">
                  <AnimatedHeading
                    as="h2"
                    size="app"
                    title="Media, ROMs & BIOS"
                    icon={<HardDrive className="h-6 w-6 text-slate-200" />}
                    subtitle="Configure your Dedicated Web Media site, console ROM folders, PlayStation/Xbox BIOS, and 4K local media directories."
                    reduceMotion={reduceMotion}
                  />

                  {confirmFlush ? (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        data-nav-item
                        disabled={flushingRoms}
                        onClick={() => {
                          uiAudio.playConfirm();
                          void handleConfirmFlushRoms();
                        }}
                        className="console-btn px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs lg:text-sm font-extrabold flex items-center gap-1.5 disabled:opacity-60"
                      >
                        {flushingRoms ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                        <span>Confirm Flush</span>
                      </button>
                      <button
                        type="button"
                        data-nav-item
                        disabled={flushingRoms}
                        onClick={() => {
                          uiAudio.playBack();
                          setConfirmFlush(false);
                        }}
                        className="console-btn glass-pill px-4 py-2.5 rounded-xl text-xs lg:text-sm font-bold text-slate-200"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      data-nav-item
                      disabled={flushingRoms}
                      onClick={() => {
                        uiAudio.playConfirm();
                        setConfirmFlush(true);
                      }}
                      className="console-btn glass-pill px-4 py-2.5 rounded-2xl text-xs lg:text-sm font-bold text-[#F8FAFC] hover:border-white/30 flex items-center gap-2 shrink-0"
                    >
                      <Trash2 className="h-4 w-4 text-amber-300" />
                      <span>Flush Missing ROMs</span>
                    </button>
                  )}
                </div>

                {flushResultMsg && (
                  <div className="rounded-2xl px-4 py-3 bg-white/[0.06] border border-white/16 text-sm text-slate-100 flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                    <span>{flushResultMsg}</span>
                  </div>
                )}

                {/* Console ROM Directories */}
                <section className="glass-panel p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-base font-bold text-[#F8FAFC]">
                      Console ROM Directories ({indexedGamesCount} indexed)
                    </h3>
                    <label className="flex items-center gap-2 text-xs lg:text-sm text-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        data-nav-item
                        checked={settings.fullscreenOnLaunch}
                        onChange={(e) =>
                          void onUpdateSettings({ fullscreenOnLaunch: e.target.checked })
                        }
                        className="accent-slate-100 h-4 w-4"
                      />
                      <span>Launch emulators in Fullscreen</span>
                    </label>
                  </div>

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
                </section>

                {/* PS1 & PS2 BIOS */}
                <section className="glass-panel p-6 space-y-4">
                  <div>
                    <h3 className="text-base font-bold text-[#F8FAFC]">
                      PlayStation BIOS Directories (DuckStation &amp; PCSX2)
                    </h3>
                    <p className="text-xs lg:text-sm text-slate-400 mt-0.5">
                      Points DuckStation and PCSX2 to your <code className="font-mono text-slate-300">bios/</code>{' '}
                      folders automatically on launch.
                    </p>
                  </div>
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
                </section>

                {/* Original Xbox System Files */}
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

                {/* 4K Player — Dedicated Web Media Site */}
                <section className="glass-panel p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-[#F8FAFC] flex items-center gap-2">
                        <Globe className="h-4.5 w-4.5 text-slate-200" />
                        <span>4K Player — Dedicated Web Media Site</span>
                      </h3>
                      <p className="text-xs lg:text-sm text-slate-400 mt-0.5">
                        Configure a single browser-free website (e.g. Jellyfin, Plex Web, Emby, or
                        a personal cinema portal) that launches like a built-in app inside 4K Media
                        Player.
                      </p>
                    </div>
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
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-xs font-mono uppercase text-slate-400">
                        Site Name / Tab Title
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
                        Site URL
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
                    <span>Use Smart TV User-Agent (10-foot TV layout where supported)</span>
                  </label>
                </section>

                {/* 4K Media Directories */}
                <section className="glass-panel p-6 space-y-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-base font-bold text-[#F8FAFC] flex items-center gap-2">
                      <Film className="h-4.5 w-4.5 text-slate-300" />
                      <span>4K Local Media Directories</span>
                    </h3>
                    <button
                      type="button"
                      data-nav-item
                      onClick={() => void handleAddMediaDir()}
                      className="console-btn px-4 py-2 rounded-xl bg-[#F8FAFC] hover:bg-white text-slate-950 text-xs lg:text-sm font-extrabold flex items-center gap-1.5"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Add Folder</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    {settings.mediaDirectories.map((dir) => (
                      <div
                        key={dir}
                        className="rounded-xl bg-[#07090e]/55 border border-white/10 px-4 py-2.5 flex items-center justify-between gap-2"
                      >
                        <span className="text-xs lg:text-sm font-mono text-slate-200 truncate">
                          {dir}
                        </span>
                        <button
                          type="button"
                          data-nav-item
                          onClick={() => void handleRemoveMediaDir(dir)}
                          aria-label={`Remove media directory ${dir}`}
                          className="p-2 rounded-lg text-slate-400 hover:text-rose-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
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
                    subtitle="The top 5 sites appear directly in Stream Portal's console topbar; extras open via the More tile."
                    reduceMotion={reduceMotion}
                  />
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      data-nav-item
                      onClick={() => {
                        uiAudio.playConfirm();
                        void onToggleAdBlock(!settings.adBlockEnabled);
                      }}
                      className={`console-btn px-4 py-2.5 rounded-2xl text-xs lg:text-sm font-bold border flex items-center gap-2 ${
                        settings.adBlockEnabled
                          ? 'bg-white/[0.12] border-white/25 text-[#F8FAFC]'
                          : 'bg-white/[0.04] border-white/12 text-slate-400'
                      }`}
                    >
                      {settings.adBlockEnabled ? (
                        <Shield className="h-4 w-4 text-emerald-400" />
                      ) : (
                        <ShieldOff className="h-4 w-4 text-rose-400" />
                      )}
                      <span>Ad Shield {settings.adBlockEnabled ? 'ON' : 'OFF'}</span>
                    </button>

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
                  </div>
                </div>

                <section className="glass-panel p-6 space-y-4">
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
                            <span>Smart TV UA</span>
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
                                      {inTopbar ? `Topbar #${index + 1}` : 'More Drawer'}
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
                                    title="Pin to #1 (Topbar)"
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
                                  <span>TV UA</span>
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
                                <button
                                  type="button"
                                  data-nav-item
                                  aria-label={`Remove ${bm.name}`}
                                  onClick={() => {
                                    uiAudio.playBack();
                                    void handleRemoveSite(bm.id);
                                  }}
                                  className="glass-pill h-9 w-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-400"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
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
                    subtitle="Shell preferences, native external mpv playback, weather geolocation, and build details."
                    reduceMotion={reduceMotion}
                  />
                </div>

                <section className="glass-panel p-6 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    <label className="console-btn flex items-start gap-3.5 p-4 rounded-2xl bg-[#07090e]/55 border border-white/12 cursor-pointer">
                      <input
                        type="checkbox"
                        data-nav-item
                        checked={settings.classicUiMode}
                        onChange={(e) =>
                          void onUpdateSettings({ classicUiMode: e.target.checked })
                        }
                        className="accent-slate-100 h-5 w-5 mt-0.5"
                      />
                      <div>
                        <div className="text-sm lg:text-base font-bold text-[#F8FAFC]">
                          Classic UI Mode
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5">
                          Restore lightweight sidebar navigation and disable animations, Foley, and dynamic backgrounds.
                        </div>
                      </div>
                    </label>

                    <label className="console-btn flex items-start gap-3.5 p-4 rounded-2xl bg-[#07090e]/55 border border-white/12 cursor-pointer">
                      <input
                        type="checkbox"
                        data-nav-item
                        checked={settings.preferExternalMpv}
                        onChange={(e) =>
                          void onUpdateSettings({ preferExternalMpv: e.target.checked })
                        }
                        className="accent-slate-100 h-5 w-5 mt-0.5"
                      />
                      <div>
                        <div className="text-sm lg:text-base font-bold text-[#F8FAFC]">
                          Prefer External Native mpv HDR
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5">
                          Launches local 4K/HDR files directly in portable mpv (hwdec=auto) with automatic built-in fallback.
                        </div>
                      </div>
                    </label>
                  </div>

                  {/* Weather Location */}
                  <div className="rounded-2xl bg-[#07090e]/55 border border-white/10 p-4 space-y-3">
                    <div className="text-sm font-bold text-[#F8FAFC] flex items-center gap-2">
                      <CloudSun className="h-4.5 w-4.5 text-slate-300" />
                      <span>Weather Location (Open-Meteo)</span>
                    </div>
                    <label className="flex items-center gap-2 text-xs lg:text-sm text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        data-nav-item
                        checked={settings.weatherAutoDetect}
                        onChange={(e) =>
                          void onUpdateSettings({ weatherAutoDetect: e.target.checked })
                        }
                        className="accent-slate-100 h-4 w-4"
                      />
                      <span>Auto-detect city via IP geolocation</span>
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
                  </div>
                </section>

                {/* About Card & Reset Defaults */}
                <section className="glass-panel p-6 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-xs font-mono uppercase tracking-[0.16em] text-slate-400">
                      Reece&apos;s Player Console OS
                    </div>
                    <div className="text-2xl font-extrabold text-[#F8FAFC]">
                      Version v{appVersion}
                    </div>
                    <p className="text-xs lg:text-sm text-slate-400">
                      10-Foot Living-Room Gaming, 4K Cinema &amp; Smart TV Hub · Electron + React + TypeScript
                    </p>
                  </div>

                  <button
                    type="button"
                    data-nav-item
                    onClick={handleResetAppearance}
                    className="console-btn glass-pill px-5 py-2.5 rounded-2xl text-sm font-bold text-[#F8FAFC] hover:border-white/30 flex items-center gap-2"
                  >
                    <RotateCcw className="h-4 w-4 text-slate-300" />
                    <span>Reset Customization Defaults</span>
                  </button>
                </section>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};
