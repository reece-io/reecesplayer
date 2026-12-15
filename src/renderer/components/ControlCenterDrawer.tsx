import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Cpu,
  Film,
  Gamepad2,
  Maximize2,
  Minimize2,
  MousePointerClick,
  Music,
  Play,
  Settings as SettingsIcon,
  SlidersHorizontal,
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
  SystemTelemetry,
} from '@shared/types';
import { HARDWARE_PROFILES } from '@shared/defaults';
import { uiAudio } from '../utils/uiAudio';

interface ControlCenterDrawerProps {
  open: boolean;
  activeTab: NavTab;
  settings: AppSettings;
  telemetry: SystemTelemetry;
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
  onToggleVirtualCursor: () => void;
}

const TAB_LABELS: Record<NavTab, string> = {
  home: 'Home Hub',
  vault: 'Retro Vault',
  media: '4K Media Player',
  stream: 'Stream Portal',
  setup: 'Engine Setup',
  settings: 'System Settings',
};

const PROFILE_CYCLE: HardwareProfileId[] = ['low-spec', 'balanced-1030', 'high-end'];

export const ControlCenterDrawer: React.FC<ControlCenterDrawerProps> = ({
  open,
  activeTab,
  settings,
  telemetry,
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
  onToggleVirtualCursor,
}) => {
  const activeProfile =
    HARDWARE_PROFILES[settings.hardwareProfile] ?? HARDWARE_PROFILES['balanced-1030'];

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
          className="fixed inset-0 z-[80] flex justify-end bg-[#04060b]/72 backdrop-blur-md"
          onClick={handleClose}
        >
          <motion.aside
            initial={reduceMotion ? false : { x: 40, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={reduceMotion ? undefined : { x: 40, opacity: 0 }}
            transition={
              reduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 32 }
            }
            onClick={(event) => event.stopPropagation()}
            className="glass-panel h-full w-full max-w-md border-l border-white/[0.12] rounded-l-[28px] p-6 flex flex-col justify-between gap-5 overflow-y-auto shadow-[-24px_0_60px_rgba(0,0,0,0.75)]"
          >
            <div className="space-y-5">
              {/* Header */}
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-widest text-cyan-300 flex items-center gap-1.5">
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    <span>Control Center</span>
                  </div>
                  <h2 className="text-2xl font-extrabold text-[#F1F5F9] mt-0.5">
                    Living-Room Quick Menu
                  </h2>
                </div>
                <button
                  type="button"
                  data-nav-item
                  onClick={handleClose}
                  className="p-2.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/10 text-slate-200 transition"
                  aria-label="Close Control Center"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Active Session Context Card */}
              <div className="rounded-2xl bg-[#080a0f]/75 border border-white/[0.09] p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-slate-400 font-medium">Active View</span>
                  <span className="font-bold text-cyan-300">{TAB_LABELS[activeTab]}</span>
                </div>

                {activeMedia && (
                  <div className="flex items-center justify-between gap-2 text-xs pt-1.5 border-t border-white/[0.06]">
                    <span className="text-slate-400 flex items-center gap-1.5 shrink-0">
                      <Film className="h-3.5 w-3.5 text-violet-300" />
                      <span>Media</span>
                    </span>
                    <span className="text-[#F1F5F9] font-semibold truncate">{activeMedia.title}</span>
                  </div>
                )}

                {lastPlayedGame && (
                  <div className="flex items-center justify-between gap-2 text-xs pt-1.5 border-t border-white/[0.06]">
                    <span className="text-slate-400 flex items-center gap-1.5 shrink-0">
                      <Gamepad2 className="h-3.5 w-3.5 text-emerald-300" />
                      <span>Last Played</span>
                    </span>
                    <span className="text-[#F1F5F9] font-semibold truncate">
                      {lastPlayedGame.title}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-300 pt-2 border-t border-white/[0.06]">
                  <span>CPU {telemetry.cpuUsage.toFixed(0)}%</span>
                  <span>
                    RAM {telemetry.ramUsedGB.toFixed(1)}/{telemetry.ramTotalGB.toFixed(0)} GB
                  </span>
                  <span className={connectedGamepad ? 'text-emerald-300' : 'text-slate-400'}>
                    {connectedGamepad ? 'Pad Connected' : 'KB / Mouse'}
                  </span>
                </div>
              </div>

              {/* Sound, Ambient & Hardware Profile Quick Controls */}
              <div className="space-y-2.5">
                <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  Audio &amp; Performance
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    data-nav-item
                    onClick={() => {
                      uiAudio.playConfirm();
                      void onUpdateSettings({ uiSoundsEnabled: !settings.uiSoundsEnabled });
                    }}
                    className={`px-3.5 py-3 rounded-2xl border text-left transition flex items-center gap-2.5 ${
                      settings.uiSoundsEnabled && !settings.classicUiMode
                        ? 'bg-cyan-500/15 border-cyan-400/45 text-white'
                        : 'bg-white/[0.05] border-white/10 text-slate-400'
                    }`}
                  >
                    {settings.uiSoundsEnabled && !settings.classicUiMode ? (
                      <Volume2 className="h-4 w-4 text-cyan-300 shrink-0" />
                    ) : (
                      <VolumeX className="h-4 w-4 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">UI Foley</div>
                      <div className="text-[10px] font-mono opacity-80">
                        {settings.classicUiMode
                          ? 'Classic Off'
                          : settings.uiSoundsEnabled
                          ? 'ON'
                          : 'MUTED'}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    data-nav-item
                    onClick={() => {
                      uiAudio.playConfirm();
                      void onUpdateSettings({
                        ambientAudioEnabled: !settings.ambientAudioEnabled,
                      });
                    }}
                    className={`px-3.5 py-3 rounded-2xl border text-left transition flex items-center gap-2.5 ${
                      settings.ambientAudioEnabled && !settings.classicUiMode
                        ? 'bg-violet-500/15 border-violet-400/45 text-white'
                        : 'bg-white/[0.05] border-white/10 text-slate-400'
                    }`}
                  >
                    <Music
                      className={`h-4 w-4 shrink-0 ${
                        settings.ambientAudioEnabled && !settings.classicUiMode
                          ? 'text-violet-300'
                          : ''
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">Ambient Pad</div>
                      <div className="text-[10px] font-mono opacity-80">
                        {settings.classicUiMode
                          ? 'Classic Off'
                          : settings.ambientAudioEnabled
                          ? 'ON'
                          : 'OFF'}
                      </div>
                    </div>
                  </button>
                </div>

                {/* Volume Slider */}
                <label className="rounded-2xl bg-[#080a0f]/70 border border-white/[0.08] px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs text-slate-200">
                  <span className="font-semibold">
                    UI Volume ({Math.round(settings.audioVolume * 100)}%)
                  </span>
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
                    className="w-36 accent-cyan-400 cursor-pointer"
                  />
                </label>

                {/* Quick Hardware Profile Switcher */}
                <button
                  type="button"
                  data-nav-item
                  onClick={handleCycleProfile}
                  className="w-full px-3.5 py-3 rounded-2xl bg-emerald-500/10 border border-emerald-400/30 hover:bg-emerald-500/15 text-left flex items-center justify-between gap-3 transition"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Cpu className="h-4 w-4 text-emerald-300 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#F1F5F9] truncate">
                        Profile: {activeProfile.label}
                      </div>
                      <div className="text-[10px] font-mono text-emerald-200/80 truncate">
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
              <div className="space-y-2">
                <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  Quick Actions
                </div>

                <button
                  type="button"
                  data-nav-item
                  onClick={handleClose}
                  className="w-full px-4 py-3 rounded-2xl bg-[#F1F5F9] hover:bg-white text-slate-950 font-extrabold text-sm flex items-center gap-3 text-left transition"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>Resume</span>
                  <span className="ml-auto text-[10px] font-mono opacity-70">START / B</span>
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    data-nav-item
                    onClick={() => {
                      uiAudio.playConfirm();
                      onClose();
                      void onToggleFullscreen();
                    }}
                    className="px-3.5 py-3 rounded-2xl bg-white/[0.06] border border-white/10 hover:bg-white/[0.12] text-[#F1F5F9] font-semibold text-xs flex items-center gap-2 text-left transition"
                  >
                    {isFullscreen ? (
                      <Minimize2 className="h-4 w-4 text-violet-300 shrink-0" />
                    ) : (
                      <Maximize2 className="h-4 w-4 text-violet-300 shrink-0" />
                    )}
                    <span className="truncate">
                      {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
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
                    className="px-3.5 py-3 rounded-2xl bg-white/[0.06] border border-white/10 hover:bg-white/[0.12] text-[#F1F5F9] font-semibold text-xs flex items-center gap-2 text-left transition"
                  >
                    <MousePointerClick className="h-4 w-4 text-amber-300 shrink-0" />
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
                    className="px-3.5 py-3 rounded-2xl bg-white/[0.06] border border-white/10 hover:bg-white/[0.12] text-[#F1F5F9] font-semibold text-xs flex items-center justify-between gap-2 text-left transition"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Wrench className="h-4 w-4 text-emerald-300 shrink-0" />
                      <span className="truncate">Engine Setup</span>
                    </span>
                    {missingEmulatorsCount > 0 && (
                      <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-amber-500/25 text-amber-300 border border-amber-400/40 leading-none">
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
                    className="px-3.5 py-3 rounded-2xl bg-white/[0.06] border border-white/10 hover:bg-white/[0.12] text-[#F1F5F9] font-semibold text-xs flex items-center gap-2 text-left transition"
                  >
                    <SettingsIcon className="h-4 w-4 text-cyan-300 shrink-0" />
                    <span className="truncate">System Settings</span>
                  </button>
                </div>
              </div>
            </div>

            <p className="text-[11px] text-slate-400 text-center pt-2 border-t border-white/[0.07]">
              D-Pad / Stick move · ←/→ adjust volume · A select · B or Start close
            </p>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
