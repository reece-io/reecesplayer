import React from 'react';
import {
  CloudSun,
  FolderOpen,
  Gamepad2,
  Palette,
  Plus,
  Settings,
  Trash2,
} from 'lucide-react';
import { AppSettings, ConsolePlatform, ThemeAccent } from '@shared/types';
import { GamepadLiveState } from '../hooks/useGamepadNavigation';

interface SettingsPageProps {
  settings: AppSettings;
  gamepadState: GamepadLiveState;
  onUpdateSettings: (partial: Partial<AppSettings>) => Promise<void>;
}

const ACCENTS: Array<{ id: ThemeAccent; label: string; color: string }> = [
  { id: 'cyan', label: 'Neon Cyan', color: '#22d3ee' },
  { id: 'violet', label: 'Cyber Violet', color: '#a855f7' },
  { id: 'emerald', label: 'Matrix Emerald', color: '#10b981' },
  { id: 'amber', label: 'Solar Amber', color: '#f59e0b' },
  { id: 'rose', label: 'Arcade Rose', color: '#fb7185' },
];

const CONSOLE_LABELS: Record<ConsolePlatform, string> = {
  ps2: 'PlayStation 2 ROMs',
  ps1: 'PlayStation 1 ROMs',
  gamecube: 'GameCube / Wii ROMs',
  atari: 'Atari ROMs',
};

const XINPUT_BUTTON_NAMES = [
  'A',
  'B',
  'X',
  'Y',
  'LB',
  'RB',
  'LT',
  'RT',
  'Back',
  'Start',
  'L3',
  'R3',
  'Up',
  'Down',
  'Left',
  'Right',
];

export const SettingsPage: React.FC<SettingsPageProps> = ({
  settings,
  gamepadState,
  onUpdateSettings,
}) => {
  const handlePickRomDir = async (platform: ConsolePlatform) => {
    const picked = await window.electronAPI.library.pickFolder(
      `Select ${CONSOLE_LABELS[platform]} Directory`
    );
    if (!picked) return;
    await onUpdateSettings({
      romDirectories: {
        ...settings.romDirectories,
        [platform]: picked,
      },
    });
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

  return (
    <div className="space-y-5 pb-8">
      <div className="glass-panel rounded-3xl p-6">
        <h1 className="text-2xl font-extrabold text-white flex items-center gap-2.5">
          <Settings className="h-6 w-6 text-cyan-400" />
          <span>System Settings</span>
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Configure ROM scan paths, 4K media folders, Open-Meteo weather location, accent glow,
          and XInput controller mapping.
        </p>
      </div>

      {/* ROM Directories */}
      <section className="glass-panel rounded-3xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-white">Console ROM Directories</h2>
          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.fullscreenOnLaunch}
              onChange={(e) => onUpdateSettings({ fullscreenOnLaunch: e.target.checked })}
              className="accent-cyan-400"
            />
            <span>Launch emulators in Fullscreen mode</span>
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {(Object.keys(CONSOLE_LABELS) as ConsolePlatform[]).map((platform) => (
            <div
              key={platform}
              className="rounded-2xl bg-black/25 border border-white/10 p-3 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white">{CONSOLE_LABELS[platform]}</div>
                <div
                  className="text-[11px] font-mono text-slate-400 truncate mt-0.5"
                  title={settings.romDirectories[platform]}
                >
                  {settings.romDirectories[platform]}
                </div>
              </div>
              <button
                type="button"
                data-nav-item
                onClick={() => handlePickRomDir(platform)}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white flex items-center gap-1.5 shrink-0"
              >
                <FolderOpen className="h-3.5 w-3.5 text-cyan-300" />
                <span>Browse</span>
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Media Directories */}
      <section className="glass-panel rounded-3xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-white">4K Media Directories</h2>
          <button
            type="button"
            data-nav-item
            onClick={handleAddMediaDir}
            className="px-3 py-1.5 rounded-xl bg-cyan-400 text-slate-950 text-xs font-bold flex items-center gap-1"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Folder</span>
          </button>
        </div>
        <div className="space-y-2">
          {settings.mediaDirectories.map((dir) => (
            <div
              key={dir}
              className="rounded-xl bg-black/25 border border-white/10 px-3 py-2 flex items-center justify-between gap-2"
            >
              <span className="text-xs font-mono text-slate-300 truncate">{dir}</span>
              <button
                type="button"
                onClick={() => handleRemoveMediaDir(dir)}
                className="text-slate-400 hover:text-rose-400 transition"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Weather & Theme Accents */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="glass-panel rounded-3xl p-5 space-y-4">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <CloudSun className="h-4 w-4 text-amber-300" />
            <span>Weather Location (Open-Meteo)</span>
          </h2>

          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.weatherAutoDetect}
              onChange={(e) => onUpdateSettings({ weatherAutoDetect: e.target.checked })}
              className="accent-cyan-400"
            />
            <span>Auto-detect city via IP geolocation</span>
          </label>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={settings.weatherCity}
              disabled={settings.weatherAutoDetect}
              onChange={(e) => onUpdateSettings({ weatherCity: e.target.value })}
              placeholder="City name (e.g. Tokyo, London)"
              className="flex-1 px-3 py-2 rounded-xl bg-slate-950/70 border border-white/10 text-xs text-white disabled:opacity-50 focus:outline-none focus:border-cyan-400"
            />
            <div className="flex rounded-xl overflow-hidden border border-white/10">
              {(['C', 'F'] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => onUpdateSettings({ weatherUnit: u })}
                  className={`px-3 py-2 text-xs font-bold ${
                    settings.weatherUnit === u
                      ? 'bg-cyan-400 text-slate-950'
                      : 'bg-white/5 text-slate-300'
                  }`}
                >
                  °{u}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="glass-panel rounded-3xl p-5 space-y-4">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Palette className="h-4 w-4 text-violet-300" />
            <span>Ambient Glass Theme Accent</span>
          </h2>
          <div className="flex flex-wrap gap-2.5">
            {ACCENTS.map((acc) => (
              <button
                key={acc.id}
                type="button"
                data-nav-item
                onClick={() => onUpdateSettings({ themeAccent: acc.id })}
                className={`px-3.5 py-2 rounded-2xl text-xs font-semibold border flex items-center gap-2 transition ${
                  settings.themeAccent === acc.id
                    ? 'border-white/50 bg-white/15 text-white'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/25'
                }`}
              >
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: acc.color }}
                />
                <span>{acc.label}</span>
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Controller Mapping & Live XInput Diagnostics */}
      <section className="glass-panel rounded-3xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Gamepad2 className="h-4 w-4 text-emerald-400" />
            <span>Controller Mapping &amp; Live XInput Test</span>
          </h2>
          <span
            className={`text-xs px-2.5 py-1 rounded-full border ${
              gamepadState.connected
                ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                : 'bg-white/5 border-white/10 text-slate-400'
            }`}
          >
            {gamepadState.connected
              ? `Connected: ${gamepadState.name}`
              : 'No controller detected — connect via USB/Bluetooth & press any button'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5 text-xs">
          {[
            ['Confirm / Launch', settings.controllerMapping.confirm],
            ['Back / Cancel', settings.controllerMapping.back],
            ['Previous Tab', settings.controllerMapping.prevTab],
            ['Next Tab', settings.controllerMapping.nextTab],
            ['Virtual Cursor', settings.controllerMapping.virtualCursorToggle],
            ['Stick Deadzone', `${Math.round(settings.controllerMapping.deadzone * 100)}%`],
          ].map(([label, val]) => (
            <div key={label} className="rounded-xl bg-black/25 border border-white/10 p-2.5">
              <div className="text-[10px] text-slate-400">{label}</div>
              <div className="font-mono font-semibold text-cyan-200 mt-0.5">{val}</div>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-4 pt-1">
          <span className="text-xs text-slate-300">Analog Stick Deadzone:</span>
          <input
            type="range"
            min={0.1}
            max={0.5}
            step={0.05}
            value={settings.controllerMapping.deadzone}
            onChange={(e) =>
              onUpdateSettings({
                controllerMapping: {
                  ...settings.controllerMapping,
                  deadzone: Number(e.target.value),
                },
              })
            }
            className="w-40 accent-cyan-400"
          />
          <span className="text-xs font-mono text-slate-300">
            {settings.controllerMapping.deadzone.toFixed(2)}
          </span>
        </div>

        {gamepadState.connected && (
          <div className="pt-2 border-t border-white/10 space-y-2">
            <div className="text-[11px] text-slate-400">Live Button Monitor:</div>
            <div className="flex flex-wrap gap-1.5">
              {XINPUT_BUTTON_NAMES.map((btn, idx) => {
                const active = gamepadState.activeButtons.includes(idx);
                return (
                  <span
                    key={btn}
                    className={`px-2 py-1 rounded-lg text-[11px] font-mono border transition ${
                      active
                        ? 'bg-cyan-400 text-slate-950 border-cyan-300 font-bold'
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
    </div>
  );
};
