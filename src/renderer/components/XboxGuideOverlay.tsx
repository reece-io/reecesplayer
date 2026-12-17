import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ChevronRight,
  Cpu,
  EyeOff,
  Film,
  Gamepad2,
  Globe,
  HardDrive,
  Home,
  Info,
  Joystick,
  Maximize2,
  Minimize2,
  Minus,
  Monitor,
  MousePointerClick,
  Music,
  Palette,
  Play,
  Power,
  Repeat,
  Settings as SettingsIcon,
  SlidersHorizontal,
  Smartphone,
  Sun,
  Tv,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  AppSettings,
  BuiltInMusicTrackId,
  ConsoleBiosStatus,
  EmulatorInfo,
  EmulatorInstallProgress,
  FlushMissingRomsResult,
  FullscreenSettings,
  GameRom,
  HardwareTierId,
  NavTab,
  RunningGameSession,
  StreamBookmark,
  UserProfile,
  WindowMode,
  XboxSystemStatus,
} from '@shared/types';
import { DEFAULT_MUSIC_LIBRARY_SETTINGS, HARDWARE_PROFILES } from '@shared/defaults';
import { GamepadLiveState } from '../hooks/useGamepadNavigation';
import { useSystemStats } from '../hooks/useSystemStats';
import { SettingsPage, SettingsSectionId, SettingsTargetId } from '../pages/SettingsPage';
import { BUILT_IN_MUSIC_TRACKS, uiAudio } from '../utils/uiAudio';
import { AnimatedHeading } from './AnimatedHeading';
import { AppLogo } from './AppLogo';
import { ConsoleSlider } from './ConsoleSlider';
import { ProfileAvatar } from './ProfileAvatar';
import { XboxButtonGlyph, XboxGlyphCombo } from './XboxButtonGlyph';

export type GuideSubView = 'main' | 'fullscreen' | SettingsSectionId;

interface XboxGuideOverlayProps {
  open: boolean;
  activeTab: NavTab;
  activeProfile: UserProfile | null;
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
  connectedGamepad: string | null;
  virtualCursorEnabled: boolean;
  isFullscreen: boolean;
  windowMode?: WindowMode;
  inFullscreenGame?: boolean;
  inFullscreenStream?: boolean;
  inFullscreenMedia?: boolean;
  runningGame?: RunningGameSession | null;
  reduceMotion: boolean;
  xboxOneUiMode?: boolean;
  originAnchor?: { side: 'left' | 'right' | 'center'; xPct: number; yPct: number } | null;
  appVersion: string;
  initialSubView?: GuideSubView | null;
  targetSettingId?: SettingsTargetId | null;
  onConsumeDeepLink?: () => void;
  onSubViewChange?: (subView: GuideSubView) => void;
  registerBackHandler?: (handler: (() => boolean) | null) => void;
  onClose: () => void;
  onResumeRunningGame?: () => void;
  onMinimizeRunningGame?: () => void;
  onCloseRunningGame?: () => void;
  onExitGameFullscreen?: () => void;
  onOpenGamesControls?: () => void;
  onExitStreamFullscreen?: () => void;
  onOpenStreamControls?: () => void;
  onExitMediaFullscreen?: () => void;
  onSwitchProfile: () => void;
  onNavigate: (tab: NavTab) => void;
  onUpdateSettings: (partial: Partial<AppSettings>) => Promise<void>;
  onSaveBookmarks: (bookmarks: StreamBookmark[]) => Promise<void>;
  onToggleAdBlock: (enabled: boolean) => Promise<void>;
  onFlushMissingRoms: () => Promise<FlushMissingRomsResult>;
  onScanRoms?: (platform?: GameRom['platform']) => Promise<void> | void;
  onRefreshStatuses: () => Promise<void>;
  onShowToast?: (type: 'info' | 'error', text: string) => void;
  onToggleFullscreen: () => Promise<void> | void;
  onSetWindowMode?: (mode: WindowMode) => Promise<void> | void;
  onOpenTestKeyboard?: () => void;
  onToggleVirtualCursor: () => void;
}

const GUIDE_APPS: Array<{
  id: 'home' | 'vault' | 'media' | 'stream' | 'games' | 'mobile' | 'settings';
  label: string;
  badge?: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'vault', label: 'Retro Vault', icon: Gamepad2 },
  { id: 'media', label: '4K Media', icon: Film },
  { id: 'stream', label: 'Stream Portal', icon: Globe },
  { id: 'games', label: 'Browser Games', icon: Joystick },
  { id: 'mobile', label: 'Mobile Games', icon: Smartphone },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
];

const RUNNING_CONSOLE_NAMES: Record<RunningGameSession['platform'], string> = {
  ps2: 'PlayStation 2',
  ps1: 'PlayStation 1',
  gamecube: 'GameCube / Wii',
  atari: 'Atari 2600',
  xbox: 'Original Xbox',
};

const SUB_VIEW_TITLES: Record<Exclude<GuideSubView, 'main'>, string> = {
  fullscreen: 'Fullscreen & Display Mode',
  audio: 'Audio & Feedback',
  'quick-setup': 'Console Quick Setup',
  appearance: 'Appearance & Display',
  controller: 'Controller & Virtual Cursor',
  libraries: 'Media, ROMs & BIOS',
  streaming: 'Connected Streaming Sites',
  'mobile-games': 'Mobile Games & Android',
  hardware: 'Hardware & Performance',
  system: 'System, Power & About',
};

export const XboxGuideOverlay: React.FC<XboxGuideOverlayProps> = ({
  open,
  activeTab,
  activeProfile,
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
  connectedGamepad,
  virtualCursorEnabled,
  isFullscreen,
  windowMode = 'fullscreen',
  inFullscreenGame = false,
  inFullscreenStream = false,
  inFullscreenMedia = false,
  runningGame = null,
  reduceMotion,
  xboxOneUiMode = false,
  originAnchor,
  appVersion,
  initialSubView,
  targetSettingId,
  onConsumeDeepLink,
  onSubViewChange,
  registerBackHandler,
  onClose,
  onResumeRunningGame,
  onMinimizeRunningGame,
  onCloseRunningGame,
  onExitGameFullscreen,
  onOpenGamesControls,
  onExitStreamFullscreen,
  onOpenStreamControls,
  onExitMediaFullscreen,
  onSwitchProfile,
  onNavigate,
  onUpdateSettings,
  onSaveBookmarks,
  onToggleAdBlock,
  onFlushMissingRoms,
  onScanRoms,
  onRefreshStatuses,
  onShowToast,
  onToggleFullscreen,
  onSetWindowMode,
  onOpenTestKeyboard,
  onToggleVirtualCursor,
}) => {
  const telemetry = useSystemStats(open);
  const [guideView, setGuideView] = useState<GuideSubView>('main');
  const [xb1Tab, setXb1Tab] = useState<'home' | 'audio' | 'display' | 'profile' | 'system'>('home');
  const [pendingTargetId, setPendingTargetId] = useState<SettingsTargetId | null>(null);
  const [now, setNow] = useState(() => new Date());
  const scrollPaneRef = useRef<HTMLDivElement | null>(null);

  // Sync deep-link requests whenever Guide opens or receives a new target section
  useEffect(() => {
    if (!open) {
      setGuideView('main');
      setXb1Tab('home');
      setPendingTargetId(null);
      return;
    }
    if (initialSubView) {
      setGuideView(initialSubView);
      setPendingTargetId(targetSettingId ?? null);
      onConsumeDeepLink?.();
    }
  }, [open, initialSubView, targetSettingId, onConsumeDeepLink]);

  useEffect(() => {
    onSubViewChange?.(guideView);
    if (scrollPaneRef.current) {
      scrollPaneRef.current.scrollTop = 0;
    }
  }, [guideView, onSubViewChange]);

  // Register B-button handler: inside a Settings sub-view, B returns cleanly to the main Guide hub
  useEffect(() => {
    if (!open || !registerBackHandler) return;
    registerBackHandler(() => {
      if (guideView !== 'main') {
        uiAudio.playBack();
        setGuideView('main');
        return true;
      }
      return false;
    });
    return () => registerBackHandler(null);
  }, [guideView, open, registerBackHandler]);

  useEffect(() => {
    if (!open) return;
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(timer);
  }, [open]);

  const [liveBuiltInTrack, setLiveBuiltInTrack] = useState<BuiltInMusicTrackId>(() =>
    uiAudio.getActiveBuiltInTrackId()
  );

  useEffect(() => {
    if (!open) return;
    setLiveBuiltInTrack(uiAudio.getActiveBuiltInTrackId());
    return uiAudio.subscribeBuiltInTrackChange(setLiveBuiltInTrack);
  }, [open]);

  const activeHardwarePreset =
    HARDWARE_PROFILES[effectiveHardwareTier] ?? HARDWARE_PROFILES['balanced-1030'];
  const timeString = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: settings.clockFormat !== '24h',
  });

  const fsSettings: FullscreenSettings = settings.fullscreenSettings ?? {
    windowMode: 'fullscreen',
    launchInFullscreen: true,
    autoHideCursor: true,
    hideBarsInFullscreen: false,
    keepScreenAwake: true,
  };
  const activeWindowMode: WindowMode =
    windowMode ?? fsSettings.windowMode ?? (isFullscreen ? 'fullscreen' : 'borderless');

  const handleExitFullscreenFromGuide = () => {
    if (inFullscreenGame) onExitGameFullscreen?.();
    if (inFullscreenStream) onExitStreamFullscreen?.();
    if (inFullscreenMedia) onExitMediaFullscreen?.();
    if (isFullscreen) {
      void onToggleFullscreen();
    }
  };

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

  const handleClose = () => {
    uiAudio.playBack();
    onClose();
  };

  const handleBackToMain = () => {
    uiAudio.playBack();
    setGuideView('main');
  };

  const isInSubView = guideView !== 'main';

  const musicLib = {
    ...DEFAULT_MUSIC_LIBRARY_SETTINGS,
    ...(settings.musicLibrary ?? {}),
    tracks: Array.isArray(settings.musicLibrary?.tracks) ? settings.musicLibrary.tracks : [],
  };

  const activeTrackLabel =
    musicLib.sourceMode === 'custom-library' && musicLib.tracks.length > 0
      ? 'Custom Library'
      : BUILT_IN_MUSIC_TRACKS.find(
          (t) => t.id === (musicLib.cycleMenuMusic ? liveBuiltInTrack : musicLib.builtInTrack)
        )?.title ?? 'Morning Horizon';

  // Strictly ordered from Most Important → Least Important (matching full-screen Settings tab)
  const orderedSettingsCategories: Array<{
    id: SettingsSectionId;
    label: string;
    subtitle: string;
    icon: React.FC<{ className?: string }>;
  }> = [
    {
      id: 'appearance',
      label: 'Appearance & Display',
      subtitle: `${settings.surfaceMaterial === 'ps3-clear-glass' ? 'PS3 Clear Glass' : settings.surfaceMaterial === 'oled-contrast' ? 'OLED Black' : settings.surfaceMaterial === 'matte-obsidian' ? 'Matte Obsidian' : settings.surfaceMaterial === 'brushed-carbon' ? 'Brushed Carbon' : settings.surfaceMaterial === 'ceramic-slate' ? 'Ceramic Slate' : 'Smoked Glass'} · Themes & Cyber Art`,
      icon: Palette,
    },
    {
      id: 'audio',
      label: 'Audio & Feedback',
      subtitle: settings.classicUiMode
        ? 'Muted in Classic Mode'
        : `${settings.ambientAudioEnabled ? activeTrackLabel : 'Music OFF'} · Clicks ${settings.uiSoundsEnabled ? 'ON' : 'OFF'} · ${Math.round(settings.audioVolume * 100)}%`,
      icon: Volume2,
    },
    {
      id: 'quick-setup',
      label: 'Console Quick Setup',
      subtitle: `${emulators.filter((e) => e.installed).length}/5 Emulators Ready · Step-by-step checklist`,
      icon: SlidersHorizontal,
    },
    {
      id: 'controller',
      label: 'Controller & Virtual Cursor',
      subtitle: `${connectedGamepad ? 'Controller Connected' : 'Keyboard & Mouse'} · Cursor ${settings.virtualCursor.size.toUpperCase()}`,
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
      } · Auto-hide cursor & awake`,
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
      subtitle: `${bookmarks.length} Saved Sites · Ad Shield ${settings.adBlockEnabled ? 'ON' : 'OFF'}`,
      icon: Globe,
    },
    {
      id: 'hardware',
      label: 'Hardware & Performance',
      subtitle: `${
        settings.hardwareProfile === 'auto'
          ? `Auto (${activeHardwarePreset.shortLabel})`
          : activeHardwarePreset.label
      } · CPU ${telemetry.cpuUsage.toFixed(0)}% · RAM ${telemetry.ramUsedGB.toFixed(1)}/${telemetry.ramTotalGB.toFixed(0)} GB`,
      icon: Cpu,
    },
    {
      id: 'system',
      label: 'System & About',
      subtitle: `v${appVersion} · ${settings.preferExternalMpv ? 'External mpv ON' : 'Built-in 4K Player'} · ${settings.classicUiMode ? 'Classic Layout' : 'Console Mode'}`,
      icon: Info,
    },
  ];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          data-nav-overlay="true"
          data-nav-menu-key={
            guideView === 'main'
              ? xboxOneUiMode
                ? `guide:xb1:${xb1Tab}`
                : 'guide:main'
              : `guide:sub:${guideView}`
          }
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduceMotion ? undefined : { opacity: 0 }}
          transition={reduceMotion ? { duration: 0 } : { duration: 0.16 }}
          className="fixed inset-0 z-[90] flex justify-start bg-[#04060b]/76 backdrop-blur-[8px]"
          onClick={handleClose}
        >
          <motion.aside
            style={{
              transformOrigin: originAnchor ? `0% ${originAnchor.yPct}%` : '0% 24%',
            }}
            initial={
              reduceMotion ? false : { opacity: 0, transform: 'translate3d(-32px, 0, 0) scale(0.985)' }
            }
            animate={{ opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' }}
            exit={
              reduceMotion ? undefined : { opacity: 0, transform: 'translate3d(-26px, 0, 0) scale(0.985)' }
            }
            transition={
              reduceMotion ? { duration: 0 } : { duration: 0.21, ease: [0.32, 0.72, 0, 1] }
            }
            onClick={(e) => e.stopPropagation()}
            className={`glass-panel h-full w-full ${
              isInSubView ? 'max-w-[960px]' : xboxOneUiMode ? 'max-w-[440px]' : 'max-w-[540px]'
            } border-r border-white/[0.14] ${
              xboxOneUiMode ? 'rounded-none bg-[#171717]' : 'rounded-r-[28px]'
            } p-6 lg:p-7 flex flex-col justify-between gap-4 shadow-[24px_0_72px_rgba(0,0,0,0.88)]`}
          >
            {/* Sticky Guide Header */}
            <div className="flex items-center justify-between gap-3 shrink-0 pb-3 border-b border-white/[0.09]">
              <div className="flex items-center gap-3 min-w-0">
                {isInSubView ? (
                  <button
                    type="button"
                    data-nav-item
                    data-nav-close="true"
                    onClick={handleBackToMain}
                    className="console-btn glass-pill h-11 px-3.5 rounded-2xl inline-flex items-center gap-2 text-sm font-bold text-[#F8FAFC] hover:bg-white/[0.14] shrink-0"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Guide</span>
                  </button>
                ) : xboxOneUiMode && activeProfile ? (
                  <ProfileAvatar
                    avatarId={activeProfile.avatarId}
                    name={activeProfile.name}
                    customAvatarPath={activeProfile.customAvatarPath}
                    size="sm"
                    reduceMotion={reduceMotion}
                  />
                ) : (
                  <AppLogo size={38} />
                )}

                <div className="min-w-0">
                  <div className="text-[11px] font-mono uppercase tracking-[0.16em] text-slate-400">
                    {isInSubView
                      ? 'Xbox Guide · Settings'
                      : xboxOneUiMode
                      ? 'Xbox One Guide'
                      : `Xbox Guide & Settings · v${appVersion}`}
                  </div>
                  <h2 className="text-xl lg:text-2xl font-extrabold tracking-tight text-[#F8FAFC] leading-tight truncate">
                    {isInSubView
                      ? SUB_VIEW_TITLES[guideView]
                      : xboxOneUiMode && activeProfile
                      ? activeProfile.name
                      : "Reece's Player"}
                  </h2>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="text-sm font-mono font-bold text-slate-200">{timeString}</span>
                <button
                  type="button"
                  data-nav-item
                  data-nav-close="true"
                  onClick={handleClose}
                  aria-label="Close Xbox Guide"
                  className="console-btn glass-pill h-11 w-11 rounded-xl flex items-center justify-center text-slate-200 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Tight Xbox One Guide Top Icon-Tab Strip */}
            {xboxOneUiMode && guideView === 'main' && (
              <div
                role="tablist"
                aria-label="Xbox One Guide Tabs"
                className="grid grid-cols-5 gap-1 border-b border-white/12 pb-2 shrink-0"
              >
                {(
                  [
                    { id: 'home', label: 'Home & Apps', icon: Home },
                    { id: 'audio', label: 'Audio & Music', icon: Music },
                    { id: 'display', label: 'Display & FS', icon: Monitor },
                    { id: 'profile', label: 'Profile', icon: Users },
                    { id: 'system', label: 'System & Power', icon: SettingsIcon },
                  ] as const
                ).map((tab) => {
                  const TabIcon = tab.icon;
                  const active = xb1Tab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-label={tab.label}
                      title={tab.label}
                      data-nav-item
                      onClick={() => {
                        uiAudio.playNavHorizontal();
                        setXb1Tab(tab.id);
                      }}
                      className={`console-btn relative h-11 flex items-center justify-center border ${
                        active
                          ? 'bg-[#2a2a2a] border-white/25 text-white'
                          : 'bg-[#1b1b1b] border-white/10 text-slate-400 hover:text-white'
                      }`}
                    >
                      <TabIcon className="h-4.5 w-4.5" />
                      {active && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-1 -bottom-[1px] h-[3px] bg-[var(--accent-primary)]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Scrollable Body with Strict Sequential Vertical Navigation */}
            <div
              ref={scrollPaneRef}
              data-nav-sequential="true"
              data-nav-menu-body="true"
              className="flex-1 min-h-0 overflow-y-auto console-rail-scroll px-3.5 py-2.5 -mx-2 space-y-5"
            >
              {/* ================================================================
                  XBOX ONE AUTHENTIC GUIDE TABS (Flat Stacked Rows + Left Accent)
                 ================================================================ */}
              {xboxOneUiMode && guideView === 'main' && (
                <div className="space-y-2.5">
                  {runningGame && (
                    <div className="p-3 bg-emerald-500/14 border border-emerald-400/45 space-y-2.5">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-200 flex items-center justify-between gap-2">
                        <span>Now Playing</span>
                        <span>{RUNNING_CONSOLE_NAMES[runningGame.platform]}</span>
                      </div>
                      <div className="text-sm font-extrabold text-white truncate">
                        {runningGame.gameTitle}
                      </div>
                      <div className="grid grid-cols-1 gap-1.5">
                        {onResumeRunningGame && (
                          <button
                            type="button"
                            data-nav-item
                            onClick={() => {
                              uiAudio.playConfirm();
                              onClose();
                              onResumeRunningGame();
                            }}
                            className="xb1-guide-row px-3 py-2.5 text-left text-xs font-bold text-white flex items-center gap-2"
                          >
                            <Play className="h-3.5 w-3.5 text-emerald-300 fill-current shrink-0" />
                            <span>Resume Game</span>
                          </button>
                        )}
                        {onMinimizeRunningGame && (
                          <button
                            type="button"
                            data-nav-item
                            onClick={() => {
                              uiAudio.playTabSwitch();
                              onClose();
                              onMinimizeRunningGame();
                            }}
                            className="xb1-guide-row px-3 py-2.5 text-left text-xs font-bold text-slate-200 flex items-center gap-2"
                          >
                            <Minus className="h-3.5 w-3.5 shrink-0" />
                            <span>Minimize Game</span>
                          </button>
                        )}
                        {onCloseRunningGame && (
                          <button
                            type="button"
                            data-nav-item
                            onClick={() => {
                              uiAudio.playBack();
                              onClose();
                              onCloseRunningGame();
                            }}
                            className="xb1-guide-row px-3 py-2.5 text-left text-xs font-bold text-rose-200 flex items-center gap-2"
                          >
                            <Power className="h-3.5 w-3.5 text-rose-300 shrink-0" />
                            <span>Close Game Entirely</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {inFullscreenGame && (
                    <div className="p-3 bg-emerald-500/12 border border-emerald-400/35 space-y-2">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-200 flex items-center justify-between">
                        <span>Fullscreen Game Active</span>
                        <span>Inputs Isolated</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {onOpenGamesControls && (
                          <button
                            type="button"
                            data-nav-item
                            onClick={() => {
                              uiAudio.playConfirm();
                              onClose();
                              onOpenGamesControls();
                            }}
                            className="xb1-guide-row px-3 py-2.5 text-left text-xs font-bold text-white flex items-center gap-2"
                          >
                            <Gamepad2 className="h-4 w-4 shrink-0" />
                            <span>Games &amp; Controls</span>
                          </button>
                        )}
                        {onExitGameFullscreen && (
                          <button
                            type="button"
                            data-nav-item
                            onClick={() => {
                              uiAudio.playBack();
                              onClose();
                              onExitGameFullscreen();
                            }}
                            className="xb1-guide-row px-3 py-2.5 text-left text-xs font-bold text-rose-200 flex items-center gap-2"
                          >
                            <Minimize2 className="h-4 w-4 shrink-0" />
                            <span>Exit Game FS</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {inFullscreenStream && (
                    <div className="p-3 bg-sky-500/12 border border-sky-400/35 space-y-2">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-sky-200 flex items-center justify-between">
                        <span>Fullscreen Stream Active</span>
                        <span>B = Browser Back</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {onOpenStreamControls && (
                          <button
                            type="button"
                            data-nav-item
                            onClick={() => {
                              uiAudio.playConfirm();
                              onClose();
                              onOpenStreamControls();
                            }}
                            className="xb1-guide-row px-3 py-2.5 text-left text-xs font-bold text-white flex items-center gap-2"
                          >
                            <Tv className="h-4 w-4 shrink-0" />
                            <span>Sites &amp; Controls</span>
                          </button>
                        )}
                        {onExitStreamFullscreen && (
                          <button
                            type="button"
                            data-nav-item
                            onClick={() => {
                              uiAudio.playBack();
                              onClose();
                              onExitStreamFullscreen();
                            }}
                            className="xb1-guide-row px-3 py-2.5 text-left text-xs font-bold text-rose-200 flex items-center gap-2"
                          >
                            <Minimize2 className="h-4 w-4 shrink-0" />
                            <span>Exit Stream FS</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {inFullscreenMedia && onExitMediaFullscreen && (
                    <div className="p-3 bg-violet-500/12 border border-violet-400/35 space-y-2">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-violet-200 flex items-center justify-between">
                        <span>Fullscreen Media Active</span>
                        <span>Guide-Locked</span>
                      </div>
                      <button
                        type="button"
                        data-nav-item
                        onClick={() => {
                          uiAudio.playBack();
                          onClose();
                          onExitMediaFullscreen();
                        }}
                        className="xb1-guide-row w-full px-3 py-2.5 text-left text-xs font-bold text-rose-200 flex items-center gap-2"
                      >
                        <Minimize2 className="h-4 w-4 shrink-0" />
                        <span>Exit Media Fullscreen</span>
                      </button>
                    </div>
                  )}

                  {xb1Tab === 'home' && (
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 px-1 pb-1">
                        Home &amp; Apps
                      </div>
                      <button
                        type="button"
                        data-nav-item
                        onClick={() => {
                          uiAudio.playConfirm();
                          onClose();
                          onNavigate('home');
                        }}
                        className="xb1-guide-row w-full px-4 py-3 text-left flex items-center justify-between gap-3"
                      >
                        <span className="flex items-center gap-3 text-sm font-bold text-white">
                          <Home className="h-4.5 w-4.5" />
                          <span>Home</span>
                        </span>
                        <span className="text-xs font-mono text-slate-400">Dashboard</span>
                      </button>

                      {GUIDE_APPS.filter((a) => a.id !== 'home').map((app) => {
                        const Icon = app.icon;
                        const active =
                          activeTab === app.id || (activeTab === 'setup' && app.id === 'vault');
                        return (
                          <button
                            key={app.id}
                            type="button"
                            data-nav-item
                            onClick={() => {
                              uiAudio.playConfirm();
                              onClose();
                              onNavigate(app.id);
                            }}
                            className="xb1-guide-row w-full px-4 py-3 text-left flex items-center justify-between gap-3"
                          >
                            <span className="flex items-center gap-3 text-sm font-bold text-white">
                              <Icon className="h-4.5 w-4.5" />
                              <span>{app.label}</span>
                            </span>
                            {active && (
                              <span className="text-[10px] font-mono uppercase px-2 py-0.5 bg-white text-[#101010] font-extrabold">
                                Active
                              </span>
                            )}
                          </button>
                        );
                      })}

                      <button
                        type="button"
                        data-nav-item
                        onClick={() => {
                          uiAudio.playConfirm();
                          onClose();
                          onToggleVirtualCursor();
                        }}
                        className="xb1-guide-row w-full px-4 py-3 text-left flex items-center justify-between gap-3"
                      >
                        <span className="flex items-center gap-3 text-sm font-bold text-white">
                          <MousePointerClick className="h-4.5 w-4.5" />
                          <span>Virtual Cursor (L3 + R3)</span>
                        </span>
                        <span className="text-xs font-mono text-slate-300">
                          {virtualCursorEnabled ? 'ON' : 'OFF'}
                        </span>
                      </button>
                    </div>
                  )}

                  {xb1Tab === 'audio' && (
                    <div className="space-y-2">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 px-1">
                        Audio &amp; Console Music
                      </div>
                      <button
                        type="button"
                        data-nav-item
                        onClick={() => {
                          const nextEnabled = !settings.ambientAudioEnabled;
                          void onUpdateSettings({ ambientAudioEnabled: nextEnabled });
                          if (nextEnabled) uiAudio.playConfirm();
                          else uiAudio.playBack();
                        }}
                        className="xb1-guide-row w-full px-4 py-3 text-left flex items-center justify-between gap-3"
                      >
                        <span className="flex items-center gap-3 text-sm font-bold text-white">
                          <Music className="h-4.5 w-4.5" />
                          <span>Console Soundtrack</span>
                        </span>
                        <span className="text-xs font-mono text-slate-300">
                          {settings.ambientAudioEnabled ? activeTrackLabel : 'Muted'}
                        </span>
                      </button>

                      <button
                        type="button"
                        data-nav-item
                        onClick={() => {
                          const nextCycle = !musicLib.cycleMenuMusic;
                          if (nextCycle) uiAudio.playConfirm();
                          else uiAudio.playBack();
                          void onUpdateSettings({
                            ...(nextCycle ? { ambientAudioEnabled: true } : {}),
                            musicLibrary: {
                              ...musicLib,
                              cycleMenuMusic: nextCycle,
                            },
                          });
                        }}
                        className="xb1-guide-row w-full px-4 py-3 text-left flex items-center justify-between gap-3"
                      >
                        <span className="flex items-center gap-3 text-sm font-bold text-white">
                          <Repeat className="h-4.5 w-4.5" />
                          <span>Cycle All Menu Music</span>
                        </span>
                        <span className="text-xs font-mono text-slate-300">
                          {musicLib.cycleMenuMusic ? 'Auto · ~2.5m' : 'Single Track'}
                        </span>
                      </button>

                      <button
                        type="button"
                        data-nav-item
                        onClick={() => {
                          const nextEnabled = !settings.uiSoundsEnabled;
                          void onUpdateSettings({ uiSoundsEnabled: nextEnabled });
                          if (nextEnabled) uiAudio.playConfirm();
                        }}
                        className="xb1-guide-row w-full px-4 py-3 text-left flex items-center justify-between gap-3"
                      >
                        <span className="flex items-center gap-3 text-sm font-bold text-white">
                          {settings.uiSoundsEnabled ? (
                            <Volume2 className="h-4.5 w-4.5" />
                          ) : (
                            <VolumeX className="h-4.5 w-4.5" />
                          )}
                          <span>Navigation Click Sounds</span>
                        </span>
                        <span className="text-xs font-mono text-slate-300">
                          {settings.uiSoundsEnabled ? 'ON' : 'Muted'}
                        </span>
                      </button>

                      <div className="xb1-guide-row px-4 py-3 flex items-center justify-between gap-3">
                        <span className="text-xs font-bold text-white">Master Volume</span>
                        <div className="flex items-center gap-2.5">
                          <ConsoleSlider
                            ariaLabel="Master Volume"
                            min={0}
                            max={1}
                            step={0.05}
                            value={settings.audioVolume}
                            onChange={(val) => void onUpdateSettings({ audioVolume: val })}
                            className="w-32"
                          />
                          <span className="text-xs font-mono text-slate-200 w-9 text-right">
                            {Math.round(settings.audioVolume * 100)}%
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        data-nav-item
                        onClick={() => {
                          uiAudio.playConfirm();
                          setGuideView('audio');
                        }}
                        className="xb1-guide-row w-full px-4 py-3 text-left flex items-center justify-between gap-3"
                      >
                        <span className="text-sm font-bold text-white">
                          Open All Soundtracks &amp; Feedback
                        </span>
                        <ChevronRight className="h-4 w-4 text-slate-400" />
                      </button>
                    </div>
                  )}

                  {xb1Tab === 'display' && (
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 px-1 pb-1">
                        Display &amp; Fullscreen
                      </div>
                      <button
                        type="button"
                        data-nav-item
                        onClick={() => {
                          uiAudio.playConfirm();
                          if (isFullscreen || inFullscreenGame || inFullscreenStream || inFullscreenMedia) {
                            handleExitFullscreenFromGuide();
                          } else {
                            void onToggleFullscreen();
                          }
                        }}
                        className="xb1-guide-row w-full px-4 py-3 text-left flex items-center justify-between gap-3"
                      >
                        <span className="flex items-center gap-3 text-sm font-bold text-white">
                          {isFullscreen ? (
                            <Minimize2 className="h-4.5 w-4.5" />
                          ) : (
                            <Maximize2 className="h-4.5 w-4.5" />
                          )}
                          <span>{isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}</span>
                        </span>
                        <span className="text-xs font-mono text-slate-300">
                          {isFullscreen ? 'Active' : 'F11'}
                        </span>
                      </button>

                      {onSetWindowMode && (
                        <div className="grid grid-cols-3 gap-1.5 pt-1">
                          {(['fullscreen', 'borderless', 'windowed'] as WindowMode[]).map((m) => (
                            <button
                              key={m}
                              type="button"
                              data-nav-item
                              onClick={() => {
                                uiAudio.playConfirm();
                                void onSetWindowMode(m);
                              }}
                              className={`xb1-guide-row px-2.5 py-2 text-center text-xs font-bold capitalize ${
                                activeWindowMode === m ? 'border-white/50 text-white' : 'text-slate-300'
                              }`}
                            >
                              {m}
                            </button>
                          ))}
                        </div>
                      )}

                      <button
                        type="button"
                        data-nav-item
                        onClick={() => {
                          uiAudio.playConfirm();
                          setGuideView('fullscreen');
                        }}
                        className="xb1-guide-row w-full px-4 py-3 text-left flex items-center justify-between gap-3"
                      >
                        <span className="flex items-center gap-3 text-sm font-bold text-white">
                          <SlidersHorizontal className="h-4.5 w-4.5" />
                          <span>Fullscreen Options</span>
                        </span>
                        <ChevronRight className="h-4 w-4 text-slate-400" />
                      </button>

                      <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                        {(
                          [
                            { id: 'off', label: 'Rich UI' },
                            { id: 'dark', label: 'Minimal Dark' },
                            { id: 'light', label: 'Minimal Light' },
                          ] as const
                        ).map((opt) => {
                          const isSelected =
                            opt.id === 'off'
                              ? !settings.minimalUiMode
                              : Boolean(settings.minimalUiMode) &&
                                !settings.classicUiMode &&
                                (settings.minimalUiTheme || 'dark') === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              data-nav-item
                              onClick={() => {
                                uiAudio.playConfirm();
                                if (opt.id === 'off') {
                                  void onUpdateSettings({ minimalUiMode: false });
                                } else {
                                  void onUpdateSettings({
                                    minimalUiMode: true,
                                    classicUiMode: false,
                                    minimalUiTheme: opt.id,
                                  });
                                }
                              }}
                              className={`xb1-guide-row px-2 py-2 text-center text-[11px] font-bold ${
                                isSelected ? 'border-white/50 text-white' : 'text-slate-300'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        data-nav-item
                        onClick={() => {
                          uiAudio.playConfirm();
                          setGuideView('appearance');
                        }}
                        className="xb1-guide-row w-full px-4 py-3 text-left flex items-center justify-between gap-3"
                      >
                        <span className="flex items-center gap-3 text-sm font-bold text-white">
                          <Palette className="h-4.5 w-4.5" />
                          <span>Appearance, Solar Systems &amp; UI Mode</span>
                        </span>
                        <ChevronRight className="h-4 w-4 text-slate-400" />
                      </button>
                    </div>
                  )}

                  {xb1Tab === 'profile' && (
                    <div className="space-y-2">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 px-1">
                        Profile &amp; Account
                      </div>
                      {activeProfile && (
                        <button
                          type="button"
                          data-nav-item
                          onClick={() => {
                            uiAudio.playTabSwitch();
                            onClose();
                            onSwitchProfile();
                          }}
                          className="xb1-guide-row w-full px-4 py-3 text-left flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <ProfileAvatar
                              avatarId={activeProfile.avatarId}
                              name={activeProfile.name}
                              customAvatarPath={activeProfile.customAvatarPath}
                              size="sm"
                              reduceMotion={reduceMotion}
                            />
                            <div className="min-w-0">
                              <div className="text-sm font-bold text-white truncate">
                                {activeProfile.name}
                              </div>
                              <div className="text-xs text-slate-400">
                                Switch Profile · Isolated saves &amp; logins
                              </div>
                            </div>
                          </div>
                          <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
                        </button>
                      )}

                      <div className="xb1-guide-row px-4 py-3 space-y-1">
                        <div className="text-xs font-bold text-white">Active Hardware Tier</div>
                        <div className="text-xs text-slate-300">
                          {activeHardwarePreset.label} · CPU {telemetry.cpuUsage.toFixed(0)}% · RAM{' '}
                          {telemetry.ramUsedGB.toFixed(1)}/{telemetry.ramTotalGB.toFixed(0)} GB
                        </div>
                      </div>
                    </div>
                  )}

                  {xb1Tab === 'system' && (
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 px-1 pb-1">
                        System Settings &amp; Power
                      </div>
                      {orderedSettingsCategories.map((cat) => {
                        const Icon = cat.icon;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            data-nav-item
                            onClick={() => {
                              uiAudio.playConfirm();
                              setGuideView(cat.id);
                            }}
                            className="xb1-guide-row w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-3"
                          >
                            <span className="flex items-center gap-3 min-w-0">
                              <Icon className="h-4.5 w-4.5 text-slate-200 shrink-0" />
                              <span className="text-sm font-bold text-white truncate">
                                {cat.label}
                              </span>
                            </span>
                            <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
                          </button>
                        );
                      })}

                      <div className="grid grid-cols-2 gap-2 pt-2">
                        <button
                          type="button"
                          data-nav-item
                          onClick={() => {
                            uiAudio.playBack();
                            onClose();
                            void window.electronAPI?.window.minimize();
                          }}
                          className="xb1-guide-row px-3.5 py-3 text-xs font-bold text-white flex items-center justify-center gap-2"
                        >
                          <Minus className="h-4 w-4" />
                          <span>Minimize</span>
                        </button>
                        <button
                          type="button"
                          data-nav-item
                          onClick={() => {
                            uiAudio.playBack();
                            void window.electronAPI?.window.close();
                          }}
                          className="xb1-guide-row px-3.5 py-3 text-xs font-bold text-rose-200 flex items-center justify-center gap-2"
                        >
                          <Power className="h-4 w-4 text-rose-300" />
                          <span>Exit App</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ================================================================
                  MAIN GUIDE HUB (Ordered Most → Least Important)
                 ================================================================ */}
              {!xboxOneUiMode && guideView === 'main' && (
                <>
                  {/* ACTIVE EMULATOR SESSION CONTROLS (Global Xbox Guide during gameplay) */}
                  {runningGame && (
                    <section className="rounded-2xl bg-emerald-500/14 border border-emerald-400/45 p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.14em] text-emerald-200">
                          <Gamepad2 className="h-4 w-4 text-emerald-300" />
                          <span>Now Playing</span>
                        </div>
                        <span className="text-[11px] font-mono text-emerald-200/85">
                          {RUNNING_CONSOLE_NAMES[runningGame.platform]} · {runningGame.emulatorName}
                        </span>
                      </div>

                      <div className="text-base font-extrabold text-[#F8FAFC] truncate">
                        {runningGame.gameTitle} ({RUNNING_CONSOLE_NAMES[runningGame.platform]})
                      </div>

                      <div className="grid grid-cols-1 gap-2">
                        {onResumeRunningGame && (
                          <button
                            type="button"
                            data-nav-item
                            onClick={() => {
                              uiAudio.playConfirm();
                              onClose();
                              onResumeRunningGame();
                            }}
                            className="console-btn px-4 py-3 rounded-xl bg-[#F8FAFC] hover:bg-white text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2"
                          >
                            <Play className="h-4 w-4 fill-current shrink-0" />
                            <span>Resume Game</span>
                          </button>
                        )}
                        <div className="grid grid-cols-2 gap-2">
                          {onMinimizeRunningGame && (
                            <button
                              type="button"
                              data-nav-item
                              onClick={() => {
                                uiAudio.playTabSwitch();
                                onClose();
                                onMinimizeRunningGame();
                              }}
                              className="console-btn glass-pill px-3.5 py-2.5 rounded-xl text-slate-100 font-bold text-xs sm:text-sm flex items-center justify-center gap-2"
                            >
                              <Minus className="h-4 w-4 shrink-0" />
                              <span>Minimize Game</span>
                            </button>
                          )}
                          {onCloseRunningGame && (
                            <button
                              type="button"
                              data-nav-item
                              onClick={() => {
                                uiAudio.playBack();
                                onClose();
                                onCloseRunningGame();
                              }}
                              className="console-btn px-3.5 py-2.5 rounded-xl bg-rose-500/20 border border-rose-400/40 hover:bg-rose-500/30 text-rose-100 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2"
                            >
                              <Power className="h-4 w-4 shrink-0" />
                              <span>Close Game Entirely</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </section>
                  )}

                  {/* ACTIVE FULLSCREEN GAME SHORTCUTS (Surfaced at top when opened over an isolated fullscreen game) */}
                  {inFullscreenGame && (
                    <section className="rounded-2xl bg-emerald-500/12 border border-emerald-400/35 p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.14em] text-emerald-200">
                          <Joystick className="h-4 w-4 text-emerald-300" />
                          <span>Fullscreen Game Active</span>
                        </div>
                        <span className="text-[10px] font-mono text-emerald-200/80">
                          Inputs Isolated
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {onOpenGamesControls && (
                          <button
                            type="button"
                            data-nav-item
                            onClick={() => {
                              uiAudio.playConfirm();
                              onClose();
                              onOpenGamesControls();
                            }}
                            className="console-btn px-4 py-3 rounded-xl bg-[#F8FAFC] hover:bg-white text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2"
                          >
                            <Gamepad2 className="h-4 w-4 shrink-0" />
                            <span>Games &amp; Controls</span>
                          </button>
                        )}
                        {onExitGameFullscreen && (
                          <button
                            type="button"
                            data-nav-item
                            onClick={() => {
                              uiAudio.playBack();
                              onClose();
                              onExitGameFullscreen();
                            }}
                            className="console-btn px-4 py-3 rounded-xl bg-rose-500/20 border border-rose-400/40 hover:bg-rose-500/30 text-rose-100 font-extrabold text-sm flex items-center justify-center gap-2"
                          >
                            <Minimize2 className="h-4 w-4 shrink-0" />
                            <span>Exit Game Fullscreen</span>
                          </button>
                        )}
                      </div>
                    </section>
                  )}

                  {/* ACTIVE FULLSCREEN STREAM SHORTCUTS (Since B stays bound to Browser Back in Stream Portal) */}
                  {inFullscreenStream && (
                    <section className="rounded-2xl bg-sky-500/12 border border-sky-400/35 p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.14em] text-sky-200">
                          <Tv className="h-4 w-4 text-sky-300" />
                          <span>Fullscreen Stream Active</span>
                        </div>
                        <span className="text-[10px] font-mono text-sky-200/80">
                          B = Browser Back
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {onOpenStreamControls && (
                          <button
                            type="button"
                            data-nav-item
                            onClick={() => {
                              uiAudio.playConfirm();
                              onClose();
                              onOpenStreamControls();
                            }}
                            className="console-btn px-4 py-3 rounded-xl bg-[#F8FAFC] hover:bg-white text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2"
                          >
                            <Tv className="h-4 w-4 shrink-0" />
                            <span>Sites &amp; Controls</span>
                          </button>
                        )}
                        {onExitStreamFullscreen && (
                          <button
                            type="button"
                            data-nav-item
                            onClick={() => {
                              uiAudio.playBack();
                              onClose();
                              onExitStreamFullscreen();
                            }}
                            className="console-btn px-4 py-3 rounded-xl bg-rose-500/20 border border-rose-400/40 hover:bg-rose-500/30 text-rose-100 font-extrabold text-sm flex items-center justify-center gap-2"
                          >
                            <Minimize2 className="h-4 w-4 shrink-0" />
                            <span>Exit Stream Fullscreen</span>
                          </button>
                        )}
                      </div>
                    </section>
                  )}

                  {/* ACTIVE FULLSCREEN MEDIA SHORTCUTS */}
                  {inFullscreenMedia && onExitMediaFullscreen && (
                    <section className="rounded-2xl bg-violet-500/12 border border-violet-400/35 p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.14em] text-violet-200">
                          <Film className="h-4 w-4 text-violet-300" />
                          <span>Fullscreen Media Active</span>
                        </div>
                        <span className="text-[10px] font-mono text-violet-200/80">
                          Guide-Only Exit
                        </span>
                      </div>
                      <button
                        type="button"
                        data-nav-item
                        onClick={() => {
                          uiAudio.playBack();
                          onClose();
                          onExitMediaFullscreen();
                        }}
                        className="console-btn w-full px-4 py-3 rounded-xl bg-rose-500/20 border border-rose-400/40 hover:bg-rose-500/30 text-rose-100 font-extrabold text-sm flex items-center justify-center gap-2"
                      >
                        <Minimize2 className="h-4 w-4 shrink-0" />
                        <span>Exit Media Fullscreen</span>
                      </button>
                    </section>
                  )}

                  {/* 1. QUICK CONTROLS & FULLSCREEN */}
                  <section className="space-y-2.5">
                    <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.14em] text-slate-400">
                      <span>1 · Quick Controls &amp; Fullscreen</span>
                      <span className={isFullscreen ? 'text-emerald-300 font-bold' : ''}>
                        {isFullscreen ? 'Fullscreen Active' : 'Windowed'}
                      </span>
                    </div>

                    {/* Active Profile + Switch Profile */}
                    {activeProfile && (
                      <button
                        type="button"
                        data-nav-item
                        onClick={() => {
                          uiAudio.playTabSwitch();
                          onClose();
                          onSwitchProfile();
                        }}
                        className="console-btn w-full px-4 py-3 rounded-2xl bg-[#07090e]/65 border border-white/[0.12] hover:border-white/30 flex items-center justify-between gap-3 text-left"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <ProfileAvatar
                            avatarId={activeProfile.avatarId}
                            name={activeProfile.name}
                            customAvatarPath={activeProfile.customAvatarPath}
                            size="sm"
                            reduceMotion={reduceMotion}
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-extrabold text-[#F8FAFC] truncate">
                              {activeProfile.name}
                            </div>
                            <div className="text-xs text-slate-400 truncate">
                              Switch Profile · Isolated settings, logins &amp; saves
                            </div>
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl bg-white/10 text-slate-100 shrink-0">
                          <Users className="h-3.5 w-3.5" />
                          <span>Switch</span>
                        </span>
                      </button>
                    )}

                    {/* Real Fullscreen Mode Toggle + Fullscreen Settings */}
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        data-nav-item
                        onClick={() => {
                          uiAudio.playConfirm();
                          if (isFullscreen || inFullscreenGame || inFullscreenStream || inFullscreenMedia) {
                            handleExitFullscreenFromGuide();
                          } else {
                            void onToggleFullscreen();
                          }
                        }}
                        className={`console-btn px-4 py-3 rounded-2xl border text-left flex items-center gap-3 ${
                          isFullscreen
                            ? 'bg-[#F8FAFC] border-white text-slate-950'
                            : 'bg-[#07090e]/65 border-white/[0.12] text-[#F8FAFC] hover:border-white/30'
                        }`}
                      >
                        {isFullscreen ? (
                          <Minimize2 className="h-5 w-5 shrink-0" />
                        ) : (
                          <Maximize2 className="h-5 w-5 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div className="text-sm font-extrabold truncate">
                            {isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
                          </div>
                          <div className="text-[11px] font-mono opacity-80 truncate">
                            {isFullscreen ? 'Guide-Only Exit · F11' : 'Optimized TV Mode'}
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        data-nav-item
                        onClick={() => {
                          uiAudio.playConfirm();
                          setGuideView('fullscreen');
                        }}
                        className="console-btn px-4 py-3 rounded-2xl bg-[#07090e]/65 border border-white/[0.12] hover:border-white/30 text-[#F8FAFC] text-left flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <SlidersHorizontal className="h-4.5 w-4.5 text-slate-200 shrink-0" />
                          <div className="min-w-0">
                            <div className="text-sm font-extrabold truncate">Fullscreen Options</div>
                            <div className="text-[11px] text-slate-400 truncate">
                              Auto-launch, cursor &amp; bars
                            </div>
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
                      </button>
                    </div>

                    {/* Virtual Cursor + Console Music + Cycle Music + UI Clicks Quick Toggles */}
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        data-nav-item
                        onClick={() => {
                          uiAudio.playConfirm();
                          onClose();
                          onToggleVirtualCursor();
                        }}
                        className={`console-btn px-3 py-3 rounded-2xl border text-left flex items-center gap-2 ${
                          virtualCursorEnabled
                            ? 'bg-[#F8FAFC] border-white text-slate-950'
                            : 'bg-[#07090e]/65 border-white/[0.12] text-[#F8FAFC] hover:border-white/30'
                        }`}
                      >
                        <MousePointerClick className="h-4.5 w-4.5 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold truncate">Cursor</div>
                          <div className="text-[10px] font-mono opacity-80 truncate">
                            {virtualCursorEnabled ? 'Active' : 'L3 + R3'}
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        data-nav-item
                        onClick={() => {
                          const nextEnabled = !settings.ambientAudioEnabled;
                          void onUpdateSettings({ ambientAudioEnabled: nextEnabled });
                          if (nextEnabled) uiAudio.playConfirm();
                          else uiAudio.playBack();
                        }}
                        className={`console-btn px-3 py-3 rounded-2xl border text-left flex items-center gap-2 ${
                          settings.ambientAudioEnabled && !settings.classicUiMode
                            ? 'bg-white/[0.14] border-white/30 text-[#F8FAFC]'
                            : 'bg-[#07090e]/65 border-white/[0.12] text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <Music className="h-4.5 w-4.5 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold truncate">Music</div>
                          <div className="text-[10px] font-mono opacity-80 truncate">
                            {settings.classicUiMode
                              ? 'Off'
                              : settings.ambientAudioEnabled
                              ? activeTrackLabel
                              : 'Muted'}
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        data-nav-item
                        onClick={() => {
                          const nextCycle = !musicLib.cycleMenuMusic;
                          if (nextCycle) uiAudio.playConfirm();
                          else uiAudio.playBack();
                          void onUpdateSettings({
                            ...(nextCycle ? { ambientAudioEnabled: true } : {}),
                            musicLibrary: {
                              ...musicLib,
                              cycleMenuMusic: nextCycle,
                            },
                          });
                        }}
                        className={`console-btn px-3 py-3 rounded-2xl border text-left flex items-center gap-2 ${
                          musicLib.cycleMenuMusic &&
                          settings.ambientAudioEnabled &&
                          !settings.classicUiMode
                            ? 'bg-white/[0.14] border-white/30 text-[#F8FAFC]'
                            : 'bg-[#07090e]/65 border-white/[0.12] text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <Repeat className="h-4.5 w-4.5 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold truncate">Cycle Music</div>
                          <div className="text-[10px] font-mono opacity-80 truncate">
                            {musicLib.cycleMenuMusic ? 'Auto · ~2.5m' : 'Single Track'}
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        data-nav-item
                        onClick={() => {
                          const nextEnabled = !settings.uiSoundsEnabled;
                          void onUpdateSettings({ uiSoundsEnabled: nextEnabled });
                          if (nextEnabled) uiAudio.playConfirm();
                        }}
                        className={`console-btn px-3 py-3 rounded-2xl border text-left flex items-center gap-2 ${
                          settings.uiSoundsEnabled && !settings.classicUiMode
                            ? 'bg-white/[0.14] border-white/30 text-[#F8FAFC]'
                            : 'bg-[#07090e]/65 border-white/[0.12] text-slate-300 hover:border-white/25'
                        }`}
                      >
                        {settings.uiSoundsEnabled && !settings.classicUiMode ? (
                          <Volume2 className="h-4.5 w-4.5 shrink-0" />
                        ) : (
                          <VolumeX className="h-4.5 w-4.5 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold truncate">UI Clicks</div>
                          <div className="text-[10px] font-mono opacity-80 truncate">
                            {settings.classicUiMode
                              ? 'Off'
                              : settings.uiSoundsEnabled
                              ? 'Active'
                              : 'Muted'}
                          </div>
                        </div>
                      </button>
                    </div>

                    {/* Minimal UI Mode Quick Switcher (Rich / Minimal Dark / Minimal Light) */}
                    <div className="rounded-2xl bg-[#07090e]/60 border border-white/[0.1] p-2.5 flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-[11px] font-mono uppercase tracking-[0.12em] text-slate-400 px-1">
                        Minimal UI
                      </span>
                      <div className="grid grid-cols-3 gap-1.5 flex-1 min-w-[200px]">
                        {(
                          [
                            { id: 'off', label: 'Off' },
                            { id: 'dark', label: 'Dark' },
                            { id: 'light', label: 'Light' },
                          ] as const
                        ).map((opt) => {
                          const isSelected =
                            opt.id === 'off'
                              ? !settings.minimalUiMode
                              : Boolean(settings.minimalUiMode) &&
                                !settings.classicUiMode &&
                                (settings.minimalUiTheme || 'dark') === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              data-nav-item
                              onClick={() => {
                                uiAudio.playConfirm();
                                if (opt.id === 'off') {
                                  void onUpdateSettings({ minimalUiMode: false });
                                } else {
                                  void onUpdateSettings({
                                    minimalUiMode: true,
                                    classicUiMode: false,
                                    minimalUiTheme: opt.id,
                                  });
                                }
                              }}
                              className={`console-btn px-2.5 py-1.5 rounded-xl text-xs font-extrabold border ${
                                isSelected
                                  ? 'bg-[#F8FAFC] border-white text-slate-950'
                                  : 'bg-[#07090e]/70 border-white/12 text-slate-300 hover:border-white/30'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Quick App Switcher (5 Apps) */}
                    <div className="rounded-2xl bg-[#07090e]/60 border border-white/[0.1] p-3 space-y-2">
                      <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-slate-400 px-1">
                        Quick App Switcher
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {GUIDE_APPS.map((app) => {
                          const Icon = app.icon;
                          const isActive =
                            activeTab === app.id || (activeTab === 'setup' && app.id === 'vault');
                          return (
                            <button
                              key={app.id}
                              type="button"
                              data-nav-item
                              onClick={() => {
                                uiAudio.playConfirm();
                                onClose();
                                onNavigate(app.id);
                              }}
                              className={`console-btn px-3 py-2.5 rounded-xl border flex items-center gap-2 text-left ${
                                isActive
                                  ? 'bg-white/[0.16] border-white/35 text-[#F8FAFC]'
                                  : 'bg-white/[0.04] border-white/[0.08] text-slate-200 hover:border-white/25 hover:text-white'
                              }`}
                            >
                              <Icon className="h-4 w-4 shrink-0" />
                              <span className="text-xs font-bold truncate">{app.label}</span>
                              {app.badge && (
                                <span className="ml-auto text-[9px] font-mono px-1 py-0.5 rounded bg-white/15 text-slate-100 leading-none">
                                  {app.badge}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Instant Master Volume Bar */}
                    <div className="rounded-2xl bg-[#07090e]/65 border border-white/[0.1] px-4 py-3 flex items-center justify-between gap-3 text-xs lg:text-sm text-slate-200">
                      <span className="inline-flex items-center gap-2 font-bold whitespace-nowrap">
                        {settings.uiSoundsEnabled && !settings.classicUiMode ? (
                          <Volume2 className="h-4 w-4 text-slate-200" />
                        ) : (
                          <VolumeX className="h-4 w-4 text-slate-400" />
                        )}
                        <span>Master Volume</span>
                      </span>
                      <div className="flex items-center gap-3">
                        <ConsoleSlider
                          ariaLabel="Master Volume"
                          min={0}
                          max={1}
                          step={0.05}
                          value={settings.audioVolume}
                          onChange={(val) => void onUpdateSettings({ audioVolume: val })}
                          className="w-36"
                        />
                        <span className="text-xs font-mono font-bold text-[#F8FAFC] w-10 text-right">
                          {Math.round(settings.audioVolume * 100)}%
                        </span>
                      </div>
                    </div>
                  </section>

                  {/* 2–8. ALL SETTINGS SECTIONS (Ordered Most → Least Important) */}
                  <section className="space-y-2">
                    <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-slate-400">
                      2–8 · All Console Settings
                    </div>

                    <div className="space-y-2">
                      {orderedSettingsCategories.map((cat) => {
                        const Icon = cat.icon;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            data-nav-item
                            onClick={() => {
                              uiAudio.playConfirm();
                              setGuideView(cat.id);
                            }}
                            className="console-btn w-full px-4 py-3.5 rounded-2xl bg-[#07090e]/65 border border-white/[0.1] hover:border-white/30 text-left flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3.5 min-w-0">
                              <div className="settings-icon-badge h-10 w-10 rounded-xl flex items-center justify-center shrink-0">
                                <Icon className="h-5 w-5" />
                              </div>
                              <div className="min-w-0">
                                <div className="text-sm lg:text-[15px] font-extrabold text-[#F8FAFC] leading-tight truncate">
                                  {cat.label}
                                </div>
                                <div className="text-xs text-slate-400 truncate mt-0.5">
                                  {cat.subtitle}
                                </div>
                              </div>
                            </div>
                            <ChevronRight className="h-5 w-5 text-slate-400 shrink-0" />
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* Quick Power Actions */}
                  <section className="space-y-2 pt-1">
                    <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-slate-400">
                      Power &amp; Window
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        data-nav-item
                        onClick={() => {
                          uiAudio.playBack();
                          onClose();
                          void window.electronAPI?.window.minimize();
                        }}
                        className="console-btn px-4 py-3 rounded-2xl bg-white/[0.06] border border-white/12 hover:bg-white/[0.12] text-[#F8FAFC] text-xs lg:text-sm font-bold flex items-center justify-center gap-2"
                      >
                        <Minus className="h-4 w-4 text-slate-200" />
                        <span>Minimize</span>
                      </button>

                      <button
                        type="button"
                        data-nav-item
                        onClick={() => {
                          uiAudio.playBack();
                          void window.electronAPI?.window.close();
                        }}
                        className="console-btn px-4 py-3 rounded-2xl bg-rose-500/18 border border-rose-400/35 hover:bg-rose-500/30 text-rose-100 text-xs lg:text-sm font-extrabold flex items-center justify-center gap-2"
                      >
                        <Power className="h-4 w-4 text-rose-300" />
                        <span>Exit App</span>
                      </button>
                    </div>
                  </section>
                </>
              )}

              {/* ================================================================
                  DEDICATED FULLSCREEN SETTINGS SUB-VIEW
                 ================================================================ */}
              {guideView === 'fullscreen' && (
                <div className="space-y-5 pb-4">
                  <div className="glass-panel p-6 flex flex-wrap items-center justify-between gap-4">
                    <AnimatedHeading
                      as="h2"
                      size="app"
                      title="Fullscreen & Display Mode"
                      icon={<Maximize2 className="h-6 w-6 text-slate-200" />}
                      subtitle="Choose Fullscreen (Default), Borderless, or Windowed mode, plus display sleep protection and cursor auto-hide."
                      reduceMotion={reduceMotion}
                    />
                    <button
                      type="button"
                      data-nav-item
                      onClick={() => {
                        uiAudio.playConfirm();
                        if (isFullscreen || inFullscreenGame || inFullscreenStream || inFullscreenMedia) {
                          handleExitFullscreenFromGuide();
                        } else {
                          void onToggleFullscreen();
                        }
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
                  </div>

                  {/* 0. Window Mode Selector (Fullscreen / Borderless / Windowed) */}
                  {onSetWindowMode && (
                    <section className="glass-panel p-6 space-y-3">
                      <div className="settings-panel-header flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-start gap-3.5 min-w-0">
                          <div className="settings-icon-badge h-11 w-11 rounded-xl flex items-center justify-center shrink-0 mt-0.5">
                            <Monitor className="h-5 w-5" />
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-base lg:text-lg font-extrabold text-[#F8FAFC]">
                              Window &amp; Display Mode
                            </h3>
                            <p className="text-xs lg:text-sm text-slate-300/85 mt-0.5">
                              Launches in complete Fullscreen by default. Switch to non-exclusive
                              Borderless or standard resizable Windowed anytime.
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        {(
                          [
                            { id: 'fullscreen', label: 'Fullscreen', hint: 'Default · True OS FS' },
                            { id: 'borderless', label: 'Borderless', hint: 'Frameless · Non-exclusive' },
                            { id: 'windowed', label: 'Windowed', hint: 'Resizable native frame' },
                          ] as Array<{ id: WindowMode; label: string; hint: string }>
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            data-nav-item
                            onClick={() => {
                              uiAudio.playConfirm();
                              void onSetWindowMode(opt.id);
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
                    </section>
                  )}

                  {/* 1. Launch in Fullscreen automatically */}
                  <section className="glass-panel p-6 space-y-3">
                    <div className="settings-panel-header flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-start gap-3.5 min-w-0">
                        <div className="settings-icon-badge h-11 w-11 rounded-xl flex items-center justify-center shrink-0 mt-0.5">
                          <Monitor className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-base lg:text-lg font-extrabold text-[#F8FAFC]">
                            Launch in Fullscreen Automatically
                          </h3>
                          <p className="text-xs lg:text-sm text-slate-300/85 mt-0.5">
                            Open Reece&apos;s Player straight into true OS-level fullscreen whenever
                            you start the app.
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        data-nav-item
                        onClick={() =>
                          updateFullscreenSetting(
                            'launchInFullscreen',
                            !fsSettings.launchInFullscreen
                          )
                        }
                        className={`console-btn console-toggle-squash px-5 py-2.5 rounded-2xl text-xs lg:text-sm font-extrabold border ${
                          fsSettings.launchInFullscreen
                            ? 'bg-[#F8FAFC] border-white text-slate-950'
                            : 'glass-pill text-[#F8FAFC] hover:border-white/30'
                        }`}
                      >
                        {fsSettings.launchInFullscreen ? 'Auto-Launch ON' : 'Auto-Launch OFF'}
                      </button>
                    </div>
                  </section>

                  {/* 2. Auto-Hide Mouse Cursor in Fullscreen */}
                  <section className="glass-panel p-6 space-y-3">
                    <div className="settings-panel-header flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-start gap-3.5 min-w-0">
                        <div className="settings-icon-badge h-11 w-11 rounded-xl flex items-center justify-center shrink-0 mt-0.5">
                          <MousePointerClick className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-base lg:text-lg font-extrabold text-[#F8FAFC]">
                            Auto-Hide Mouse Cursor in Fullscreen
                          </h3>
                          <p className="text-xs lg:text-sm text-slate-300/85 mt-0.5">
                            Automatically hides the Windows mouse pointer after 2.5 seconds of
                            inactivity while in fullscreen (reappears instantly when moved).
                          </p>
                        </div>
                      </div>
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
                    </div>
                  </section>

                  {/* 3. Hide Top & Bottom Bars in Fullscreen */}
                  <section className="glass-panel p-6 space-y-3">
                    <div className="settings-panel-header flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-start gap-3.5 min-w-0">
                        <div className="settings-icon-badge h-11 w-11 rounded-xl flex items-center justify-center shrink-0 mt-0.5">
                          <EyeOff className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-base lg:text-lg font-extrabold text-[#F8FAFC]">
                            Hide Top &amp; Bottom Bars in Fullscreen
                          </h3>
                          <p className="text-xs lg:text-sm text-slate-300/85 mt-0.5">
                            Turns fullscreen into an ultra-clean borderless console view. Press the
                            Xbox Guide button or move your pointer to the top edge anytime to access
                            controls.
                          </p>
                        </div>
                      </div>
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
                    </div>
                  </section>

                  {/* 4. Keep Screen Awake in Fullscreen */}
                  <section className="glass-panel p-6 space-y-3">
                    <div className="settings-panel-header flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-start gap-3.5 min-w-0">
                        <div className="settings-icon-badge h-11 w-11 rounded-xl flex items-center justify-center shrink-0 mt-0.5">
                          <Sun className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-base lg:text-lg font-extrabold text-[#F8FAFC]">
                            Keep Screen Awake in Fullscreen
                          </h3>
                          <p className="text-xs lg:text-sm text-slate-300/85 mt-0.5">
                            Uses Windows power-save protection so your TV or monitor never dims or
                            sleeps during movies, streams, or long gaming sessions.
                          </p>
                        </div>
                      </div>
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
                    </div>
                  </section>
                </div>
              )}

              {/* ================================================================
                  EMBEDDED FULL SETTINGS SUB-PAGES (2 through 8)
                 ================================================================ */}
              {guideView !== 'main' && guideView !== 'fullscreen' && (
                <SettingsPage
                  settings={settings}
                  bookmarks={bookmarks}
                  effectiveHardwareTier={effectiveHardwareTier}
                  gamepadState={gamepadState}
                  xboxStatus={xboxStatus}
                  biosStatus={biosStatus}
                  emulators={emulators}
                  games={games}
                  installProgress={installProgress}
                  scanningRoms={scanningRoms}
                  indexedGamesCount={indexedGamesCount}
                  isFullscreen={isFullscreen}
                  windowMode={activeWindowMode}
                  appVersion={appVersion}
                  reduceMotion={reduceMotion}
                  embeddedSection={guideView}
                  targetSettingId={pendingTargetId}
                  onConsumeTargetSetting={() => setPendingTargetId(null)}
                  onUpdateSettings={onUpdateSettings}
                  onSaveBookmarks={onSaveBookmarks}
                  onToggleAdBlock={onToggleAdBlock}
                  onToggleFullscreen={onToggleFullscreen}
                  onSetWindowMode={onSetWindowMode}
                  onOpenTestKeyboard={onOpenTestKeyboard}
                  onFlushMissingRoms={onFlushMissingRoms}
                  onScanRoms={onScanRoms}
                  onRefreshStatuses={onRefreshStatuses}
                  onShowToast={onShowToast}
                  onMinimizeWindow={() => {
                    uiAudio.playBack();
                    onClose();
                    void window.electronAPI?.window.minimize();
                  }}
                  onExitApp={() => {
                    uiAudio.playBack();
                    void window.electronAPI?.window.close();
                  }}
                />
              )}
            </div>

            {/* Footer Hints using Monochrome Xbox Glyphs */}
            <div className="pt-3 border-t border-white/[0.09] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300 shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <XboxButtonGlyph button="DPAD" size="xs" />
                <span>Step Settings</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <XboxButtonGlyph button="A" size="xs" />
                <span>Select</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <XboxGlyphCombo buttons={['L3', 'R3']} size="xs" />
                <span>Cursor</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <XboxButtonGlyph button="B" size="xs" />
                <span>{isInSubView ? 'Back to Guide' : 'Close'}</span>
              </span>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
