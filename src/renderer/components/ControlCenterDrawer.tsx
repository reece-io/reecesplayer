import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Cpu,
  Film,
  Gamepad2,
  Home,
  Maximize2,
  Minimize2,
  MousePointerClick,
  Music,
  Play,
  Settings as SettingsIcon,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import {
  AppSettings,
  GameRom,
  HardwareProfileId,
  MediaFile,
  NavTab,
} from '@shared/types';
import { HARDWARE_PROFILES, resolveEffectiveHardwareTier } from '@shared/defaults';
import { useSystemStats } from '../hooks/useSystemStats';
import { uiAudio } from '../utils/uiAudio';
import { ConsoleSlider } from './ConsoleSlider';
import { XboxButtonGlyph, XboxGlyphCombo } from './XboxButtonGlyph';

interface ControlCenterDrawerProps {
  open: boolean;
  activeTab: NavTab;
  settings: AppSettings;
  activeMedia: MediaFile | null;
  lastPlayedGame: GameRom | null;
  connectedGamepad: string | null;
  virtualCursorEnabled: boolean;
  isFullscreen: boolean;
  missingEmulatorsCount: number;
  reduceMotion: boolean;
  onClose: () => void;
  onNavigate: (tab: NavTab) => void;
  onUpdateSettings: (partial: Partial<AppSettings>) => Promise<void>;
  onToggleFullscreen: () => Promise<void> | void;
  onOpenGuideMenu: () => void;
  onToggleVirtualCursor: () => void;
}

const TAB_LABELS: Record<NavTab, string> = {
  home: 'Home',
  vault: 'Retro Vault',
  media: '4K Media',
  stream: 'Stream Portal',
  games: 'Browser Games',
  mobile: 'Mobile Games',
  setup: 'Engine Setup',
  settings: 'Settings',
};

const PROFILE_CYCLE: HardwareProfileId[] = [
  'auto',
  'low-spec',
  'balanced-1030',
  'mid-range',
  'high-end',
];

export const ControlCenterDrawer: React.FC<ControlCenterDrawerProps> = ({
  open,
  activeTab,
  settings,
  activeMedia,
  lastPlayedGame,
  connectedGamepad,
  virtualCursorEnabled,
  isFullscreen,
  missingEmulatorsCount,
  reduceMotion,
  onClose,
  onNavigate,
  onUpdateSettings,
  onToggleFullscreen,
  onOpenGuideMenu,
  onToggleVirtualCursor,
}) => {
  const telemetry = useSystemStats(open);
  const effectiveTier = resolveEffectiveHardwareTier(
    settings.hardwareProfile,
    telemetry.hardwareReport?.recommendedTier
  );
  const activeProfile = HARDWARE_PROFILES[effectiveTier] ?? HARDWARE_PROFILES['balanced-1030'];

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
          data-nav-menu-key="control-center"
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduceMotion ? undefined : { opacity: 0 }}
          transition={reduceMotion ? { duration: 0 } : { duration: 0.14 }}
          className="fixed inset-0 z-[80] flex justify-end bg-[#04060b]/68 backdrop-blur-sm"
          onClick={handleClose}
        >
          <motion.aside
            initial={reduceMotion ? false : { x: 28, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={reduceMotion ? undefined : { x: 24, opacity: 0 }}
            transition={
              reduceMotion ? { duration: 0 } : { duration: 0.18, ease: [0.22, 1, 0.36, 1] }
            }
            onClick={(event) => event.stopPropagation()}
            data-nav-sequential="true"
            className="glass-panel h-full w-full max-w-md border-l border-white/[0.12] rounded-l-[24px] p-6 flex flex-col justify-between gap-5 overflow-y-auto shadow-[-24px_0_60px_rgba(0,0,0,0.8)]"
          >
            <div className="space-y-5">
              {/* Header */}
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-slate-400">
                    Control Center
                  </div>
                  <h2 className="text-2xl font-extrabold text-[#F4F7FB] mt-0.5">
                    {TAB_LABELS[activeTab]}
                  </h2>
                </div>
                <button
                  type="button"
                  data-nav-item
                  data-nav-close="true"
                  onClick={handleClose}
                  className="p-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/10 text-slate-200 transition-colors"
                  aria-label="Close Control Center"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Active Session Context */}
              <div className="rounded-2xl bg-[#07090e]/60 border border-white/[0.09] p-4 space-y-2">
                {activeMedia && (
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-400 flex items-center gap-1.5 shrink-0">
                      <Film className="h-3.5 w-3.5" />
                      <span>Media</span>
                    </span>
                    <span className="text-[#F4F7FB] font-semibold truncate">{activeMedia.title}</span>
                  </div>
                )}

                {lastPlayedGame && (
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-400 flex items-center gap-1.5 shrink-0">
                      <Gamepad2 className="h-3.5 w-3.5" />
                      <span>Last Game</span>
                    </span>
                    <span className="text-[#F4F7FB] font-semibold truncate">
                      {lastPlayedGame.title}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-300 pt-1.5 border-t border-white/[0.07]">
                  <span>CPU {telemetry.cpuUsage.toFixed(0)}%</span>
                  <span>
                    RAM {telemetry.ramUsedGB.toFixed(1)}/{telemetry.ramTotalGB.toFixed(0)} GB
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        connectedGamepad ? 'bg-emerald-400' : 'bg-slate-500'
                      }`}
                    />
                    <span>{connectedGamepad ? 'Pad' : 'KB/M'}</span>
                  </span>
                </div>
              </div>

              {/* Sound & Hardware Profile */}
              <div className="space-y-2.5">
                <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-slate-400">
                  Audio &amp; Feedback
                </div>

                <div className="grid grid-cols-2 gap-2.5">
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
                    className={`px-3.5 py-3 rounded-xl border text-left transition-colors flex items-center gap-2.5 ${
                      settings.uiSoundsEnabled && !settings.classicUiMode
                        ? 'bg-white/[0.13] border-white/25 text-[#F4F7FB]'
                        : 'bg-white/[0.04] border-white/[0.08] text-slate-400'
                    }`}
                  >
                    {settings.uiSoundsEnabled && !settings.classicUiMode ? (
                      <Volume2 className="h-4 w-4 shrink-0" />
                    ) : (
                      <VolumeX className="h-4 w-4 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">UI Clicks</div>
                      <div className="text-[10px] font-mono opacity-80">
                        {settings.classicUiMode
                          ? 'Classic Off'
                          : settings.uiSoundsEnabled
                          ? 'On'
                          : 'Muted'}
                      </div>
                    </div>
                  </button>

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
                    className={`px-3.5 py-3 rounded-xl border text-left transition-colors flex items-center gap-2.5 ${
                      settings.ambientAudioEnabled && !settings.classicUiMode
                        ? 'bg-white/[0.13] border-white/25 text-[#F4F7FB]'
                        : 'bg-white/[0.04] border-white/[0.08] text-slate-400'
                    }`}
                  >
                    <Music className="h-4 w-4 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">432Hz Synth</div>
                      <div className="text-[10px] font-mono opacity-80">
                        {settings.classicUiMode
                          ? 'Classic Off'
                          : settings.ambientAudioEnabled
                          ? 'On'
                          : 'Off'}
                      </div>
                    </div>
                  </button>
                </div>

                <div className="rounded-xl bg-[#07090e]/60 border border-white/[0.09] px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs text-slate-200">
                  <span className="font-semibold whitespace-nowrap">Volume</span>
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
                    <span className="font-mono font-bold text-[#F8FAFC] w-9 text-right">
                      {Math.round(settings.audioVolume * 100)}%
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  data-nav-item
                  onClick={handleCycleProfile}
                  className="w-full px-3.5 py-3 rounded-xl bg-white/[0.06] border border-white/[0.1] hover:bg-white/[0.11] text-left flex items-center justify-between gap-3 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Cpu className="h-4 w-4 text-slate-200 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#F4F7FB] truncate">
                        {settings.hardwareProfile === 'auto'
                          ? `Auto (${activeProfile.shortLabel})`
                          : activeProfile.label}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 truncate">
                        {activeProfile.targetHardware} · xemu {activeProfile.xemuSurfaceScale}x
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-md bg-white/10 text-slate-200 shrink-0">
                    Cycle
                  </span>
                </button>
              </div>

              {/* Navigation & Display Shortcuts */}
              <div data-nav-menu-body="true" className="space-y-2">
                <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-slate-400">
                  Quick Actions
                </div>

                <button
                  type="button"
                  data-nav-item
                  onClick={handleClose}
                  className="console-btn w-full px-4 py-3 rounded-xl bg-[#F4F7FB] hover:bg-white text-slate-950 font-extrabold text-sm lg:text-base flex items-center gap-3 text-left"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>Resume</span>
                  <span className="ml-auto inline-flex items-center">
                    <XboxGlyphCombo buttons={['MENU', 'B']} size="xs" separator="/" />
                  </span>
                </button>

                {activeTab !== 'home' && (
                  <button
                    type="button"
                    data-nav-item
                    onClick={() => {
                      uiAudio.playBack();
                      onClose();
                      onNavigate('home');
                    }}
                    className="console-btn w-full px-4 py-3 rounded-xl bg-white/[0.08] border border-white/15 hover:bg-white/[0.14] text-[#F4F7FB] font-bold text-sm lg:text-base flex items-center gap-3 text-left"
                  >
                    <Home className="h-4 w-4 text-slate-200" />
                    <span>Exit App to Home</span>
                    <span className="ml-auto inline-flex items-center">
                      <XboxButtonGlyph button="B" size="xs" />
                    </span>
                  </button>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    data-nav-item
                    onClick={() => {
                      uiAudio.playConfirm();
                      onClose();
                      if (isFullscreen) {
                        onOpenGuideMenu();
                      } else {
                        void onToggleFullscreen();
                      }
                    }}
                    className="px-3.5 py-2.5 rounded-xl bg-white/[0.06] border border-white/10 hover:bg-white/[0.12] text-[#F4F7FB] font-semibold text-xs flex items-center gap-2 text-left transition-colors"
                  >
                    {isFullscreen ? (
                      <Minimize2 className="h-4 w-4 text-slate-300 shrink-0" />
                    ) : (
                      <Maximize2 className="h-4 w-4 text-slate-300 shrink-0" />
                    )}
                    <span className="truncate">
                      {isFullscreen ? 'Guide (Exit FS)' : 'Fullscreen'}
                    </span>
                  </button>

                  <button
                    type="button"
                    data-nav-item
                    onClick={() => {
                      uiAudio.playConfirm();
                      onClose();
                      onToggleVirtualCursor();
                    }}
                    className="px-3.5 py-2.5 rounded-xl bg-white/[0.06] border border-white/10 hover:bg-white/[0.12] text-[#F4F7FB] font-semibold text-xs flex items-center gap-2 text-left transition-colors"
                  >
                    <MousePointerClick className="h-4 w-4 text-slate-300 shrink-0" />
                    <span className="truncate">
                      {virtualCursorEnabled ? 'Hide Cursor' : 'Virtual Cursor'}
                    </span>
                  </button>

                  <button
                    type="button"
                    data-nav-item
                    onClick={() => {
                      uiAudio.playConfirm();
                      onClose();
                      onNavigate('setup');
                    }}
                    className="px-3.5 py-2.5 rounded-xl bg-white/[0.06] border border-white/10 hover:bg-white/[0.12] text-[#F4F7FB] font-semibold text-xs flex items-center justify-between gap-2 text-left transition-colors"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Wrench className="h-4 w-4 text-slate-300 shrink-0" />
                      <span className="truncate">Engine Setup</span>
                    </span>
                    {missingEmulatorsCount > 0 && (
                      <span className="h-4 min-w-[16px] px-1 text-[10px] font-bold rounded-full bg-amber-400/20 text-amber-200 border border-amber-300/35 inline-flex items-center justify-center leading-none">
                        {missingEmulatorsCount}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    data-nav-item
                    onClick={() => {
                      uiAudio.playConfirm();
                      onClose();
                      onNavigate('settings');
                    }}
                    className="px-3.5 py-2.5 rounded-xl bg-white/[0.06] border border-white/10 hover:bg-white/[0.12] text-[#F4F7FB] font-semibold text-xs flex items-center gap-2 text-left transition-colors"
                  >
                    <SettingsIcon className="h-4 w-4 text-slate-300 shrink-0" />
                    <span className="truncate">Guide &amp; Settings</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-2.5 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <XboxButtonGlyph button="DPAD" size="xs" />
                <span>Move / Adjust</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <XboxButtonGlyph button="A" size="xs" />
                <span>Select</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <XboxGlyphCombo buttons={['B', 'MENU']} size="xs" separator="/" />
                <span>Close</span>
              </span>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
