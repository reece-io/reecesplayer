import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Cpu,
  Film,
  Gamepad2,
  Globe,
  Home,
  Joystick,
  Maximize2,
  Minimize2,
  Minus,
  MousePointerClick,
  Music,
  Power,
  Settings as SettingsIcon,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  AppSettings,
  HardwareProfileId,
  NavTab,
  SystemTelemetry,
} from '@shared/types';
import { HARDWARE_PROFILES, resolveEffectiveHardwareTier } from '@shared/defaults';
import { uiAudio } from '../utils/uiAudio';
import { ConsoleSlider } from './ConsoleSlider';
import { XboxButtonGlyph, XboxGlyphCombo } from './XboxButtonGlyph';

interface XboxGuideOverlayProps {
  open: boolean;
  activeTab: NavTab;
  settings: AppSettings;
  telemetry: SystemTelemetry;
  connectedGamepad: string | null;
  virtualCursorEnabled: boolean;
  isFullscreen: boolean;
  reduceMotion: boolean;
  appVersion: string;
  onClose: () => void;
  onNavigate: (tab: NavTab) => void;
  onUpdateSettings: (partial: Partial<AppSettings>) => Promise<void>;
  onToggleFullscreen: () => Promise<void> | void;
  onToggleVirtualCursor: () => void;
}

const GUIDE_APPS: Array<{
  id: Exclude<NavTab, 'setup'>;
  label: string;
  subtitle: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'home', label: 'Home', subtitle: 'Console Dashboard', icon: Home },
  { id: 'vault', label: 'Retro Vault', subtitle: '5 Console Emulators', icon: Gamepad2 },
  { id: 'media', label: '4K Media', subtitle: 'Local Cinema & mpv', icon: Film },
  { id: 'stream', label: 'Stream Portal', subtitle: 'Smart TV & Ad Shield', icon: Globe },
  { id: 'games', label: 'Browser Games (Beta)', subtitle: 'Top 5 Free Web Portals', icon: Joystick },
  { id: 'settings', label: 'Settings', subtitle: 'Themes, Hardware & Sites', icon: SettingsIcon },
];

const PROFILE_CYCLE: HardwareProfileId[] = [
  'auto',
  'low-spec',
  'balanced-1030',
  'mid-range',
  'high-end',
];

export const XboxGuideOverlay: React.FC<XboxGuideOverlayProps> = ({
  open,
  activeTab,
  settings,
  telemetry,
  connectedGamepad,
  virtualCursorEnabled,
  isFullscreen,
  reduceMotion,
  appVersion,
  onClose,
  onNavigate,
  onUpdateSettings,
  onToggleFullscreen,
  onToggleVirtualCursor,
}) => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    if (!open) return;
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, [open]);

  const effectiveTier = resolveEffectiveHardwareTier(
    settings.hardwareProfile,
    telemetry.hardwareReport?.recommendedTier
  );
  const activeProfile = HARDWARE_PROFILES[effectiveTier] ?? HARDWARE_PROFILES['balanced-1030'];
  const timeString = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: settings.clockFormat !== '24h',
  });

  const handleClose = () => {
    uiAudio.playBack();
    onClose();
  };

  const handleCycleProfile = () => {
    uiAudio.playConfirm();
    const idx = PROFILE_CYCLE.indexOf(settings.hardwareProfile);
    const next = PROFILE_CYCLE[(idx + 1) % PROFILE_CYCLE.length];
    void onUpdateSettings({ hardwareProfile: next });
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          data-nav-overlay="true"
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduceMotion ? undefined : { opacity: 0 }}
          transition={reduceMotion ? { duration: 0 } : { duration: 0.16 }}
          className="fixed inset-0 z-[90] flex justify-start bg-[#04060b]/74 backdrop-blur-md"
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
            className="glass-panel h-full w-full max-w-[440px] border-r border-white/[0.14] rounded-r-[28px] p-6 lg:p-7 flex flex-col justify-between gap-5 overflow-y-auto shadow-[24px_0_72px_rgba(0,0,0,0.86)]"
          >
            <div className="space-y-5">
              {/* Guide Header */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <XboxButtonGlyph button="GUIDE" size="lg" />
                  <div className="min-w-0">
                    <div className="text-[11px] font-mono uppercase tracking-[0.16em] text-slate-400">
                      Main Guide · v{appVersion}
                    </div>
                    <h2 className="text-2xl font-extrabold tracking-tight text-[#F8FAFC] leading-tight truncate">
                      Reece&apos;s Player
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

              {/* Quick App Switcher */}
              <div className="space-y-2">
                <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-slate-400">
                  Quick App Switcher
                </div>
                <div className="space-y-1.5">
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
                        className={`console-btn w-full px-4 py-3 rounded-2xl border flex items-center justify-between gap-3 text-left ${
                          isActive
                            ? 'bg-white/[0.15] border-white/35 text-[#F8FAFC]'
                            : 'bg-[#07090e]/55 border-white/[0.09] text-slate-200 hover:border-white/25 hover:text-white'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
                              isActive
                                ? 'bg-[#F8FAFC] text-slate-950'
                                : 'bg-white/[0.07] text-slate-200'
                            }`}
                          >
                            <Icon className="h-4.5 w-4.5" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm lg:text-[15px] font-extrabold leading-tight truncate">
                              {app.label}
                            </div>
                            <div className="text-xs text-slate-400 truncate mt-0.5">
                              {app.subtitle}
                            </div>
                          </div>
                        </div>

                        {isActive && (
                          <span className="h-2 w-2 rounded-full bg-emerald-400 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Live Audio & Feedback Controls */}
              <div className="space-y-2.5">
                <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-slate-400">
                  Audio &amp; Feedback
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    data-nav-item
                    onClick={() => {
                      const nextEnabled = !settings.ambientAudioEnabled;
                      void onUpdateSettings({ ambientAudioEnabled: nextEnabled });
                      if (nextEnabled) {
                        uiAudio.playConfirm();
                      } else {
                        uiAudio.playBack();
                      }
                    }}
                    className={`console-btn px-3.5 py-3 rounded-2xl border text-left flex items-center gap-2.5 ${
                      settings.ambientAudioEnabled && !settings.classicUiMode
                        ? 'bg-white/[0.14] border-white/30 text-[#F8FAFC]'
                        : 'bg-[#07090e]/55 border-white/[0.09] text-slate-400'
                    }`}
                  >
                    <Music className="h-4.5 w-4.5 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">432Hz Synth</div>
                      <div className="text-[11px] font-mono opacity-80">
                        {settings.classicUiMode
                          ? 'Classic Off'
                          : settings.ambientAudioEnabled
                          ? 'Playing'
                          : 'Muted'}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    data-nav-item
                    onClick={() => {
                      const nextEnabled = !settings.uiSoundsEnabled;
                      void onUpdateSettings({ uiSoundsEnabled: nextEnabled });
                      if (nextEnabled) {
                        uiAudio.playConfirm();
                      }
                    }}
                    className={`console-btn px-3.5 py-3 rounded-2xl border text-left flex items-center gap-2.5 ${
                      settings.uiSoundsEnabled && !settings.classicUiMode
                        ? 'bg-white/[0.14] border-white/30 text-[#F8FAFC]'
                        : 'bg-[#07090e]/55 border-white/[0.09] text-slate-400'
                    }`}
                  >
                    {settings.uiSoundsEnabled && !settings.classicUiMode ? (
                      <Volume2 className="h-4.5 w-4.5 shrink-0" />
                    ) : (
                      <VolumeX className="h-4.5 w-4.5 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">UI Clicks</div>
                      <div className="text-[11px] font-mono opacity-80">
                        {settings.classicUiMode
                          ? 'Classic Off'
                          : settings.uiSoundsEnabled
                          ? 'Active'
                          : 'Muted'}
                      </div>
                    </div>
                  </button>
                </div>

                <div className="rounded-2xl bg-[#07090e]/60 border border-white/[0.1] px-4 py-3 flex items-center justify-between gap-3 text-xs lg:text-sm text-slate-200">
                  <span className="font-bold whitespace-nowrap">
                    Master Volume
                  </span>
                  <div className="flex items-center gap-3">
                    <ConsoleSlider
                      ariaLabel="Master Volume"
                      min={0}
                      max={1}
                      step={0.05}
                      value={settings.audioVolume}
                      onChange={(val) => void onUpdateSettings({ audioVolume: val })}
                      className="w-32"
                    />
                    <span className="text-xs font-mono font-bold text-[#F8FAFC] w-10 text-right">
                      {Math.round(settings.audioVolume * 100)}%
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick Toggles & Hardware Profile */}
              <div className="space-y-2.5">
                <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-slate-400">
                  Quick Toggles &amp; System
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    data-nav-item
                    onClick={() => {
                      uiAudio.playConfirm();
                      onClose();
                      onToggleVirtualCursor();
                    }}
                    className={`console-btn px-3.5 py-3 rounded-2xl border text-left flex items-center gap-2.5 ${
                      virtualCursorEnabled
                        ? 'bg-[#F8FAFC] border-white text-slate-950'
                        : 'bg-[#07090e]/55 border-white/[0.1] text-[#F8FAFC] hover:border-white/25'
                    }`}
                  >
                    <MousePointerClick className="h-4.5 w-4.5 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold truncate">Virtual Cursor</div>
                      <div className="text-[10px] font-mono opacity-80">
                        {virtualCursorEnabled ? 'Active' : 'Off'}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    data-nav-item
                    onClick={() => {
                      uiAudio.playConfirm();
                      onClose();
                      void onToggleFullscreen();
                    }}
                    className="console-btn px-3.5 py-3 rounded-2xl bg-[#07090e]/55 border border-white/[0.1] hover:border-white/25 text-[#F8FAFC] text-left flex items-center gap-2.5"
                  >
                    {isFullscreen ? (
                      <Minimize2 className="h-4.5 w-4.5 text-slate-200 shrink-0" />
                    ) : (
                      <Maximize2 className="h-4.5 w-4.5 text-slate-200 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold truncate">
                        {isFullscreen ? 'Windowed' : 'Fullscreen'}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400">
                        {isFullscreen ? 'Exit FS' : 'Borderless'}
                      </div>
                    </div>
                  </button>
                </div>

                <button
                  type="button"
                  data-nav-item
                  onClick={handleCycleProfile}
                  className="console-btn w-full px-4 py-3 rounded-2xl bg-[#07090e]/60 border border-white/[0.1] hover:border-white/28 text-left flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Cpu className="h-4.5 w-4.5 text-slate-200 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs lg:text-sm font-bold text-[#F8FAFC] truncate">
                        {settings.hardwareProfile === 'auto'
                          ? `Auto (${activeProfile.shortLabel})`
                          : activeProfile.label}
                      </div>
                      <div className="text-[11px] font-mono text-slate-400 truncate">
                        CPU {telemetry.cpuUsage.toFixed(0)}% · RAM {telemetry.ramUsedGB.toFixed(1)}/
                        {telemetry.ramTotalGB.toFixed(0)} GB ·{' '}
                        {connectedGamepad ? 'Pad Ready' : 'KB/M'}
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono uppercase px-2.5 py-1 rounded-lg bg-white/10 text-slate-200 shrink-0">
                    Cycle
                  </span>
                </button>
              </div>

              {/* Power / Window Actions */}
              <div className="space-y-2">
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
              </div>
            </div>

            {/* Footer Hints using Monochrome Xbox Glyphs */}
            <div className="pt-3 border-t border-white/[0.09] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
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
                <span>Close</span>
              </span>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
