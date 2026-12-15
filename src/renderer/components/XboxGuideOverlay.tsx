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
  Power,
  SlidersHorizontal,
  Sun,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  AppSettings,
  FlushMissingRomsResult,
  FullscreenSettings,
  HardwareTierId,
  NavTab,
  StreamBookmark,
  UserProfile,
  XboxSystemStatus,
} from '@shared/types';
import { HARDWARE_PROFILES } from '@shared/defaults';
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
  indexedGamesCount: number;
  connectedGamepad: string | null;
  virtualCursorEnabled: boolean;
  isFullscreen: boolean;
  reduceMotion: boolean;
  appVersion: string;
  initialSubView?: GuideSubView | null;
  targetSettingId?: SettingsTargetId | null;
  onConsumeDeepLink?: () => void;
  onSubViewChange?: (subView: GuideSubView) => void;
  registerBackHandler?: (handler: (() => boolean) | null) => void;
  onClose: () => void;
  onSwitchProfile: () => void;
  onNavigate: (tab: NavTab) => void;
  onUpdateSettings: (partial: Partial<AppSettings>) => Promise<void>;
  onSaveBookmarks: (bookmarks: StreamBookmark[]) => Promise<void>;
  onToggleAdBlock: (enabled: boolean) => Promise<void>;
  onFlushMissingRoms: () => Promise<FlushMissingRomsResult>;
  onRefreshStatuses: () => Promise<void>;
  onToggleFullscreen: () => Promise<void> | void;
  onToggleVirtualCursor: () => void;
}

const GUIDE_APPS: Array<{
  id: 'home' | 'vault' | 'media' | 'stream' | 'games';
  label: string;
  badge?: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'vault', label: 'Retro Vault', icon: Gamepad2 },
  { id: 'media', label: '4K Media', icon: Film },
  { id: 'stream', label: 'Stream Portal', icon: Globe },
  { id: 'games', label: 'Browser Games', icon: Joystick },
];

const SUB_VIEW_TITLES: Record<Exclude<GuideSubView, 'main'>, string> = {
  fullscreen: 'Fullscreen & Display Mode',
  audio: 'Audio & Feedback',
  appearance: 'Appearance & Display',
  controller: 'Controller & Virtual Cursor',
  libraries: 'Media, ROMs & BIOS',
  streaming: 'Connected Streaming Sites',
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
  indexedGamesCount,
  connectedGamepad,
  virtualCursorEnabled,
  isFullscreen,
  reduceMotion,
  appVersion,
  initialSubView = null,
  targetSettingId = null,
  onConsumeDeepLink,
  onSubViewChange,
  registerBackHandler,
  onClose,
  onSwitchProfile,
  onNavigate,
  onUpdateSettings,
  onSaveBookmarks,
  onToggleAdBlock,
  onFlushMissingRoms,
  onRefreshStatuses,
  onToggleFullscreen,
  onToggleVirtualCursor,
}) => {
  const telemetry = useSystemStats(open);
  const [guideView, setGuideView] = useState<GuideSubView>('main');
  const [pendingTargetId, setPendingTargetId] = useState<SettingsTargetId | null>(null);
  const [now, setNow] = useState(() => new Date());
  const scrollPaneRef = useRef<HTMLDivElement | null>(null);

  // Sync deep-link requests whenever Guide opens or receives a new target section
  useEffect(() => {
    if (!open) {
      setGuideView('main');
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

  const activeHardwarePreset =
    HARDWARE_PROFILES[effectiveHardwareTier] ?? HARDWARE_PROFILES['balanced-1030'];
  const timeString = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: settings.clockFormat !== '24h',
  });

  const fsSettings: FullscreenSettings = settings.fullscreenSettings ?? {
    launchInFullscreen: false,
    autoHideCursor: true,
    hideBarsInFullscreen: false,
    keepScreenAwake: true,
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

  const activeTrackLabel =
    settings.musicLibrary?.sourceMode === 'custom-library' &&
    (settings.musicLibrary?.tracks?.length ?? 0) > 0
      ? 'Custom Library'
      : BUILT_IN_MUSIC_TRACKS.find((t) => t.id === settings.musicLibrary?.builtInTrack)?.title ??
        'Morning Horizon';

  // Strictly ordered from Most Important → Least Important
  const orderedSettingsCategories: Array<{
    id: SettingsSectionId;
    order: number;
    label: string;
    subtitle: string;
    icon: React.FC<{ className?: string }>;
  }> = [
    {
      id: 'audio',
      order: 2,
      label: 'Audio & Feedback',
      subtitle: settings.classicUiMode
        ? 'Muted in Classic Mode'
        : `${settings.ambientAudioEnabled ? activeTrackLabel : 'Music OFF'} · Clicks ${settings.uiSoundsEnabled ? 'ON' : 'OFF'} · ${Math.round(settings.audioVolume * 100)}%`,
      icon: Volume2,
    },
    {
      id: 'appearance',
      order: 3,
      label: 'Appearance & Display',
      subtitle: `${settings.ps3GlassMode ? 'Clear PS3 Glass' : 'Studio Glass'} · ${settings.uiScale === 'tv-xl' ? 'Extra Large TV' : settings.uiScale === 'compact' ? 'Compact' : '10-Foot TV'} · Cyber & Themes`,
      icon: Palette,
    },
    {
      id: 'controller',
      order: 4,
      label: 'Controller & Virtual Cursor',
      subtitle: `${connectedGamepad ? 'Controller Connected' : 'Keyboard & Mouse'} · Cursor ${settings.virtualCursor.size.toUpperCase()} · Deadzone ${settings.controllerMapping.deadzone.toFixed(2)}`,
      icon: Gamepad2,
    },
    {
      id: 'libraries',
      order: 5,
      label: 'Media, ROMs & BIOS',
      subtitle: `${indexedGamesCount} Games · ${settings.mediaWebSite.url ? 'Web Media Ready' : `${settings.mediaDirectories.length} Video Folders`} · BIOS & Xbox Files`,
      icon: HardDrive,
    },
    {
      id: 'streaming',
      order: 6,
      label: 'Connected Streaming Sites',
      subtitle: `${bookmarks.length} Saved Sites · Ad Shield ${settings.adBlockEnabled ? 'ON' : 'OFF'}`,
      icon: Globe,
    },
    {
      id: 'hardware',
      order: 7,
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
      order: 8,
      label: 'System, Power & About',
      subtitle: `v${appVersion} · ${settings.preferExternalMpv ? 'External mpv ON' : 'Built-in 4K Player'} · ${settings.classicUiMode ? 'Classic Layout' : 'Console Mode'}`,
      icon: Info,
    },
  ];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          data-nav-overlay="true"
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduceMotion ? undefined : { opacity: 0 }}
          transition={reduceMotion ? { duration: 0 } : { duration: 0.16 }}
          className="fixed inset-0 z-[90] flex justify-start bg-[#04060b]/76 backdrop-blur-[8px]"
          onClick={handleClose}
        >
          <motion.aside
            initial={
              reduceMotion ? false : { opacity: 0, transform: 'translate3d(-32px, 0, 0)' }
            }
            animate={{ opacity: 1, transform: 'translate3d(0, 0, 0)' }}
            exit={
              reduceMotion ? undefined : { opacity: 0, transform: 'translate3d(-26px, 0, 0)' }
            }
            transition={
              reduceMotion ? { duration: 0 } : { duration: 0.21, ease: [0.32, 0.72, 0, 1] }
            }
            onClick={(e) => e.stopPropagation()}
            className={`glass-panel h-full w-full ${
              isInSubView ? 'max-w-[960px]' : 'max-w-[540px]'
            } border-r border-white/[0.14] rounded-r-[28px] p-6 lg:p-7 flex flex-col justify-between gap-4 shadow-[24px_0_72px_rgba(0,0,0,0.88)]`}
          >
            {/* Sticky Guide Header */}
            <div className="flex items-center justify-between gap-3 shrink-0 pb-3 border-b border-white/[0.09]">
              <div className="flex items-center gap-3 min-w-0">
                {isInSubView ? (
                  <button
                    type="button"
                    data-nav-item
                    onClick={handleBackToMain}
                    className="console-btn glass-pill h-11 px-3.5 rounded-2xl inline-flex items-center gap-2 text-sm font-bold text-[#F8FAFC] hover:bg-white/[0.14] shrink-0"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Guide</span>
                  </button>
                ) : (
                  <AppLogo size={38} />
                )}

                <div className="min-w-0">
                  <div className="text-[11px] font-mono uppercase tracking-[0.16em] text-slate-400">
                    {isInSubView ? 'Xbox Guide · Settings' : `Xbox Guide & Settings · v${appVersion}`}
                  </div>
                  <h2 className="text-xl lg:text-2xl font-extrabold tracking-tight text-[#F8FAFC] leading-tight truncate">
                    {isInSubView ? SUB_VIEW_TITLES[guideView] : "Reece's Player"}
                  </h2>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="text-sm font-mono font-bold text-slate-200">{timeString}</span>
                <button
                  type="button"
                  data-nav-item
                  onClick={handleClose}
                  aria-label="Close Xbox Guide"
                  className="console-btn glass-pill h-11 w-11 rounded-xl flex items-center justify-center text-slate-200 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Scrollable Body with Strict Sequential Vertical Navigation */}
            <div
              ref={scrollPaneRef}
              data-nav-sequential="true"
              className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-5"
            >
              {/* ================================================================
                  MAIN GUIDE HUB (Ordered Most → Least Important)
                 ================================================================ */}
              {guideView === 'main' && (
                <>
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
                          void onToggleFullscreen();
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
                            {isFullscreen ? 'True OS FS · F11' : 'Optimized TV Mode'}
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

                    {/* Virtual Cursor Toggle + Quick Volume / Audio Strip */}
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        data-nav-item
                        onClick={() => {
                          uiAudio.playConfirm();
                          onClose();
                          onToggleVirtualCursor();
                        }}
                        className={`console-btn px-4 py-3 rounded-2xl border text-left flex items-center gap-3 ${
                          virtualCursorEnabled
                            ? 'bg-[#F8FAFC] border-white text-slate-950'
                            : 'bg-[#07090e]/65 border-white/[0.12] text-[#F8FAFC] hover:border-white/30'
                        }`}
                      >
                        <MousePointerClick className="h-5 w-5 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-sm font-extrabold truncate">Virtual Cursor</div>
                          <div className="text-[11px] font-mono opacity-80 truncate">
                            {virtualCursorEnabled ? 'Active (L3 + R3)' : 'Off (L3 + R3)'}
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
                        className={`console-btn px-4 py-3 rounded-2xl border text-left flex items-center gap-3 ${
                          settings.ambientAudioEnabled && !settings.classicUiMode
                            ? 'bg-white/[0.14] border-white/30 text-[#F8FAFC]'
                            : 'bg-[#07090e]/65 border-white/[0.12] text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <Music className="h-5 w-5 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-sm font-extrabold truncate">Console Music</div>
                          <div className="text-[11px] font-mono opacity-80 truncate">
                            {settings.classicUiMode
                              ? 'Classic Off'
                              : settings.ambientAudioEnabled
                              ? activeTrackLabel
                              : 'Muted'}
                          </div>
                        </div>
                      </button>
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
                      subtitle="Control true OS fullscreen, display sleep protection, cursor auto-hide, and borderless console mode."
                      reduceMotion={reduceMotion}
                    />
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
                  </div>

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
                        className={`console-btn px-5 py-2.5 rounded-2xl text-xs lg:text-sm font-extrabold border ${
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
                        className={`console-btn px-5 py-2.5 rounded-2xl text-xs lg:text-sm font-extrabold border ${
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
                        className={`console-btn px-5 py-2.5 rounded-2xl text-xs lg:text-sm font-extrabold border ${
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
                        className={`console-btn px-5 py-2.5 rounded-2xl text-xs lg:text-sm font-extrabold border ${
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
                  indexedGamesCount={indexedGamesCount}
                  appVersion={appVersion}
                  reduceMotion={reduceMotion}
                  embeddedSection={guideView}
                  targetSettingId={pendingTargetId}
                  onConsumeTargetSetting={() => setPendingTargetId(null)}
                  onUpdateSettings={onUpdateSettings}
                  onSaveBookmarks={onSaveBookmarks}
                  onToggleAdBlock={onToggleAdBlock}
                  onFlushMissingRoms={onFlushMissingRoms}
                  onRefreshStatuses={onRefreshStatuses}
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
