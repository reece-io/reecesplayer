import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  CloudSun,
  Cpu,
  HardDrive,
  FolderOpen,
  Gamepad2,
  Image,
  LayoutGrid,
  Palette,
  Plus,
  Settings,
  Sparkles,
  Trash2,
  Volume2,
} from 'lucide-react';
import {
  AppSettings,
  BackgroundPreset,
  ConsolePlatform,
  HardwareProfileId,
  StreamBookmark,
  ThemeAccent,
  XboxSystemStatus,
} from '@shared/types';
import { HARDWARE_PROFILES } from '@shared/defaults';
import { GamepadLiveState } from '../hooks/useGamepadNavigation';
import { uiAudio } from '../utils/uiAudio';
import { XboxSystemFilesCard } from '../components/XboxSystemFilesCard';
import { ControllerProfileSyncButton } from '../components/ControllerProfileSyncButton';

interface SettingsPageProps {
  settings: AppSettings;
  bookmarks: StreamBookmark[];
  gamepadState: GamepadLiveState;
  xboxStatus: XboxSystemStatus | null;
  onUpdateSettings: (partial: Partial<AppSettings>) => Promise<void>;
  onSaveBookmarks: (bookmarks: StreamBookmark[]) => Promise<void>;
  onRefreshStatuses: () => Promise<void>;
}

const ACCENTS: Array<{ id: ThemeAccent; label: string; color: string }> = [
  { id: 'cyan', label: 'Neon Cyan', color: '#22d3ee' },
  { id: 'violet', label: 'Cyber Violet', color: '#a855f7' },
  { id: 'emerald', label: 'Matrix Emerald', color: '#10b981' },
  { id: 'amber', label: 'Solar Amber', color: '#f59e0b' },
  { id: 'rose', label: 'Arcade Rose', color: '#fb7185' },
];

const BG_PRESETS: Array<{ id: BackgroundPreset; label: string; desc: string }> = [
  { id: 'ps-wave', label: 'PlayStation Wave Silk', desc: 'Flowing translucent waves' },
  { id: 'midnight-aurora', label: 'Midnight Glass Aurora', desc: 'Soft bioluminescent glow' },
  { id: 'obsidian-grid', label: 'Deep Obsidian Grid', desc: 'Crisp cyber perspective' },
  { id: 'emerald-nebula', label: 'Emerald Nebula', desc: 'Cosmic teal ambience' },
  { id: 'minimal-dark', label: 'Minimal Matte Dark', desc: 'Clean distraction-free dark' },
];

const HARDWARE_PROFILE_ORDER: HardwareProfileId[] = ['low-spec', 'balanced-1030', 'high-end'];

const CONSOLE_LABELS: Record<ConsolePlatform, string> = {
  ps2: 'PlayStation 2 ROMs',
  ps1: 'PlayStation 1 ROMs',
  gamecube: 'GameCube / Wii ROMs',
  atari: 'Atari 2600 ROMs',
  xbox: 'Original Xbox ROMs',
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
  bookmarks,
  gamepadState,
  xboxStatus,
  onUpdateSettings,
  onSaveBookmarks,
  onRefreshStatuses,
}) => {
  const [controllerPatch, setControllerPatch] = useState<{
    message: string | null;
    ok: boolean;
  }>({ message: null, ok: true });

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

  const handlePickBiosDir = async (platform: 'ps1' | 'ps2') => {
    const picked = await window.electronAPI.library.pickFolder(
      `Select ${platform === 'ps2' ? 'PlayStation 2 (PCSX2)' : 'PlayStation 1 (DuckStation)'} BIOS Directory`
    );
    if (!picked) return;
    await onUpdateSettings(platform === 'ps2' ? { ps2BiosDir: picked } : { ps1BiosDir: picked });
  };

  const handleSelectHardwareProfile = async (profileId: HardwareProfileId, applyUiPreset = false) => {
    const preset = HARDWARE_PROFILES[profileId];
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

  const toggleHomeTile = async (bookmarkId: string) => {
    const updated = bookmarks.map((b) =>
      b.id === bookmarkId ? { ...b, showOnHome: b.showOnHome === false } : b
    );
    await onSaveBookmarks(updated);
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="glass-panel rounded-[26px] p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[#F1F5F9] flex items-center gap-3">
            <Settings className="h-7 w-7 text-cyan-400" />
            <span>System Settings</span>
          </h1>
          <p className="text-xs lg:text-sm text-slate-400 mt-1">
            Customize hardware performance profiles, animated backgrounds, Console Foley audio,
            Classic UI mode, ROM/BIOS/media paths, and universal controller mapping.
          </p>
        </div>

        {/* Classic UI Mode Revert Toggle */}
        <label className="glass-pill rounded-2xl px-4 py-2.5 flex items-center gap-3 cursor-pointer border border-white/15">
          <input
            type="checkbox"
            data-nav-item
            checked={settings.classicUiMode}
            onChange={(e) => onUpdateSettings({ classicUiMode: e.target.checked })}
            className="accent-cyan-400 h-4 w-4"
          />
          <div>
            <div className="text-xs font-bold text-[#F1F5F9]">Classic UI Mode</div>
            <div className="text-[10px] text-slate-400">
              Restore sidebar layout and disable animations, Foley &amp; dynamic BG
            </div>
          </div>
        </label>
      </div>

      {/* Hardware & Performance Profile */}
      <section className="glass-panel rounded-[26px] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#F1F5F9] flex items-center gap-2">
              <Cpu className="h-4 w-4 text-emerald-300" />
              <span>Hardware &amp; Performance Profile</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Tunes xemu internal scale, glass backdrop blur, and FFmpeg live transcoding for your
              living-room hardware.
            </p>
          </div>
          <button
            type="button"
            data-nav-item
            onClick={() => {
              uiAudio.playConfirm();
              void handleSelectHardwareProfile(settings.hardwareProfile, true);
            }}
            className="glass-pill px-3.5 py-2 rounded-xl hover:border-white/25 text-xs font-semibold text-[#F1F5F9] transition"
          >
            Apply Recommended UI Blur &amp; Motion
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {HARDWARE_PROFILE_ORDER.map((id) => {
            const preset = HARDWARE_PROFILES[id];
            const active = settings.hardwareProfile === id;
            return (
              <button
                key={id}
                type="button"
                data-nav-item
                onClick={() => {
                  uiAudio.playConfirm();
                  void handleSelectHardwareProfile(id);
                }}
                className={`console-tile text-left rounded-2xl p-4 border transition flex flex-col justify-between gap-3 ${
                  active
                    ? 'bg-emerald-500/15 border-emerald-400/55 text-[#F1F5F9] shadow-glow'
                    : 'bg-[#080a0f]/60 border-white/10 text-slate-300 hover:border-white/25'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white">{preset.label}</span>
                    {active && (
                      <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-400/40 text-emerald-200">
                        Active
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-mono text-cyan-300/90">
                    {preset.targetHardware}
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">{preset.summary}</p>
                </div>
                <div className="flex flex-wrap gap-1.5 text-[10px] font-mono text-slate-300 pt-2 border-t border-white/10">
                  <span className="px-2 py-0.5 rounded-md bg-white/5">
                    xemu {preset.xemuSurfaceScale}x
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-white/5">
                    FFmpeg {preset.ffmpegPreset} · CRF {preset.ffmpegCrf}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-white/5">
                    UI {preset.recommendedAnimationIntensity}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Dynamic Animated Backgrounds & Custom Wallpaper */}
      <section className="glass-panel rounded-3xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-cyan-300" />
            <span>Dynamic Animated Backgrounds</span>
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-nav-item
              onClick={handlePickWallpaper}
              className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white flex items-center gap-1.5"
            >
              <Image className="h-3.5 w-3.5 text-cyan-300" />
              <span>Custom Image / Video</span>
            </button>
            <select
              data-nav-item
              value={settings.animationIntensity}
              onChange={(e) =>
                onUpdateSettings({
                  animationIntensity: e.target.value as 'full' | 'reduced',
                })
              }
              className="bg-slate-950/70 border border-white/10 rounded-xl px-2.5 py-1.5 text-xs text-slate-200"
            >
              <option value="full">Animations: Full 60fps</option>
              <option value="reduced">Animations: Reduced</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {BG_PRESETS.map((bg) => (
            <button
              key={bg.id}
              type="button"
              data-nav-item
              onClick={() => onUpdateSettings({ backgroundPreset: bg.id })}
              className={`text-left p-3 rounded-2xl border transition ${
                settings.backgroundPreset === bg.id
                  ? 'bg-cyan-500/20 border-cyan-400/50 text-white'
                  : 'bg-white/5 border-white/10 text-slate-300 hover:border-white/25'
              }`}
            >
              <div className="text-xs font-bold">{bg.label}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">{bg.desc}</div>
            </button>
          ))}

          {settings.customWallpaperPath && (
            <button
              type="button"
              data-nav-item
              onClick={() => onUpdateSettings({ backgroundPreset: 'custom' })}
              className={`text-left p-3 rounded-2xl border transition ${
                settings.backgroundPreset === 'custom'
                  ? 'bg-violet-500/20 border-violet-400/50 text-white'
                  : 'bg-white/5 border-white/10 text-slate-300'
              }`}
            >
              <div className="text-xs font-bold">Custom Wallpaper ({settings.customWallpaperType})</div>
              <div className="text-[11px] text-slate-400 truncate mt-0.5">
                {settings.customWallpaperPath}
              </div>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <label className="flex items-center justify-between gap-3 text-xs text-slate-300 bg-black/20 rounded-xl px-3.5 py-2.5 border border-white/5">
            <span>Background Blur ({settings.backgroundBlur}px)</span>
            <input
              type="range"
              data-nav-item
              min={0}
              max={40}
              step={2}
              value={settings.backgroundBlur}
              onChange={(e) => onUpdateSettings({ backgroundBlur: Number(e.target.value) })}
              className="w-36 accent-cyan-400"
            />
          </label>
          <label className="flex items-center justify-between gap-3 text-xs text-slate-300 bg-black/20 rounded-xl px-3.5 py-2.5 border border-white/5">
            <span>Glow Intensity ({settings.backgroundGlow}%)</span>
            <input
              type="range"
              data-nav-item
              min={10}
              max={100}
              step={5}
              value={settings.backgroundGlow}
              onChange={(e) => onUpdateSettings({ backgroundGlow: Number(e.target.value) })}
              className="w-36 accent-cyan-400"
            />
          </label>
        </div>
      </section>

      {/* PlayStation-Style UI Audio & Ambient Synths */}
      <section className="glass-panel rounded-3xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Volume2 className="h-4 w-4 text-violet-300" />
            <span>PlayStation-Inspired UI Audio &amp; Ambient Synths</span>
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-nav-item
              onClick={() => uiAudio.playFocusChime()}
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white"
            >
              Test Chime
            </button>
            <button
              type="button"
              data-nav-item
              onClick={() => uiAudio.playSelectChord()}
              className="px-3 py-1.5 rounded-xl bg-violet-500/20 border border-violet-400/35 text-xs font-semibold text-violet-200"
            >
              Test Chord
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <label className="flex items-center gap-2.5 text-xs text-slate-200 bg-black/25 rounded-2xl p-3 border border-white/10 cursor-pointer">
            <input
              type="checkbox"
              data-nav-item
              checked={settings.uiSoundsEnabled}
              onChange={(e) => onUpdateSettings({ uiSoundsEnabled: e.target.checked })}
              className="accent-cyan-400"
            />
            <span>Soft Focus Chimes &amp; Swooshes</span>
          </label>

          <label className="flex items-center gap-2.5 text-xs text-slate-200 bg-black/25 rounded-2xl p-3 border border-white/10 cursor-pointer">
            <input
              type="checkbox"
              data-nav-item
              checked={settings.ambientAudioEnabled}
              onChange={(e) => onUpdateSettings({ ambientAudioEnabled: e.target.checked })}
              className="accent-violet-400"
            />
            <span>Soothing Ambient Synth Pad</span>
          </label>

          <label className="flex items-center justify-between gap-3 text-xs text-slate-200 bg-black/25 rounded-2xl p-3 border border-white/10">
            <span>Volume ({Math.round(settings.audioVolume * 100)}%)</span>
            <input
              type="range"
              data-nav-item
              min={0}
              max={1}
              step={0.05}
              value={settings.audioVolume}
              onChange={(e) => onUpdateSettings({ audioVolume: Number(e.target.value) })}
              className="w-28 accent-cyan-400"
            />
          </label>
        </div>
      </section>

      {/* Home Streaming Tiles Customizer */}
      <section className="glass-panel rounded-3xl p-5 space-y-3">
        <h2 className="text-sm font-bold text-white flex items-center gap-2">
          <LayoutGrid className="h-4 w-4 text-cyan-300" />
          <span>Home Dashboard Streaming Tiles</span>
        </h2>
        <div className="flex flex-wrap gap-2">
          {bookmarks.map((bm) => {
            const visible = bm.showOnHome !== false;
            return (
              <button
                key={bm.id}
                type="button"
                data-nav-item
                onClick={() => toggleHomeTile(bm.id)}
                className={`px-3.5 py-2 rounded-2xl text-xs font-semibold border flex items-center gap-2 transition ${
                  visible
                    ? 'bg-cyan-500/20 border-cyan-400/50 text-white'
                    : 'bg-white/5 border-white/10 text-slate-400'
                }`}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: bm.accentColor }}
                />
                <span>{bm.name}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* ROM Directories */}
      <section className="glass-panel rounded-3xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-white">Console ROM Directories</h2>
          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              data-nav-item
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

      {/* PS1 & PS2 BIOS Directories */}
      <section className="glass-panel rounded-3xl p-5 space-y-4">
        <div>
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <HardDrive className="h-4 w-4 text-cyan-300" />
            <span>PlayStation BIOS Directories (DuckStation &amp; PCSX2)</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
            Points DuckStation and PCSX2 to your project{' '}
            <code className="font-mono text-slate-300">bios/</code> folders on launch while
            preserving existing portable setups.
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
              className="rounded-2xl bg-black/25 border border-white/10 p-3 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white">{label}</div>
                <div
                  className="text-[11px] font-mono text-slate-400 truncate mt-0.5"
                  title={dirPath || 'Default portable bios folder'}
                >
                  {dirPath || 'Default portable bios folder'}
                </div>
              </div>
              <button
                type="button"
                data-nav-item
                onClick={() => handlePickBiosDir(platform)}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white flex items-center gap-1.5 shrink-0"
              >
                <FolderOpen className="h-3.5 w-3.5 text-cyan-300" />
                <span>Browse</span>
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Original Xbox (xemu) System Files */}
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

      {/* Media Directories & External Player */}
      <section className="glass-panel rounded-3xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-white">4K Media Playback &amp; Directories</h2>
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

        <label className="flex items-start gap-2.5 text-xs text-slate-200 bg-black/25 rounded-2xl p-3 border border-white/10 cursor-pointer">
          <input
            type="checkbox"
            data-nav-item
            checked={settings.preferExternalMpv}
            onChange={(e) => onUpdateSettings({ preferExternalMpv: e.target.checked })}
            className="accent-cyan-400 mt-0.5"
          />
          <div>
            <div className="font-semibold text-white">
              Prefer external portable mpv player for local videos
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Automatically launches local 4K/HDR files in native <code className="font-mono text-slate-300">mpv</code>{' '}
              (hwdec=auto) when installed. Falls back to the built-in player if mpv is unavailable.
            </div>
          </div>
        </label>

        <div className="space-y-2">
          {settings.mediaDirectories.map((dir) => (
            <div
              key={dir}
              className="rounded-xl bg-black/25 border border-white/10 px-3 py-2 flex items-center justify-between gap-2"
            >
              <span className="text-xs font-mono text-slate-300 truncate">{dir}</span>
              <button
                type="button"
                data-nav-item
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
              data-nav-item
              checked={settings.weatherAutoDetect}
              onChange={(e) => onUpdateSettings({ weatherAutoDetect: e.target.checked })}
              className="accent-cyan-400"
            />
            <span>Auto-detect city via IP geolocation</span>
          </label>

          <div className="flex items-center gap-2">
            <input
              type="text"
              data-nav-item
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
                  data-nav-item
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
                <span className="h-3 w-3 rounded-full" style={{ backgroundColor: acc.color }} />
                <span>{acc.label}</span>
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Universal Controller Mapping & PCSX2 Auto-Config */}
      <section className="glass-panel rounded-3xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Gamepad2 className="h-4 w-4 text-emerald-400" />
            <span>Universal Xbox / 3rd-Party Controller &amp; Emulator Mapping</span>
          </h2>
          <div className="flex items-center gap-2">
            <ControllerProfileSyncButton
              variant="secondary"
              onRefreshStatuses={onRefreshStatuses}
              onResult={(res) => setControllerPatch({ message: res.message, ok: res.success })}
            />
            <span
              className={`text-xs px-2.5 py-1 rounded-full border ${
                gamepadState.connected
                  ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                  : 'bg-white/5 border-white/10 text-slate-400'
              }`}
            >
              {gamepadState.connected
                ? `Connected: ${gamepadState.name}`
                : 'No pad detected — press any button'}
            </span>
          </div>
        </div>

        {controllerPatch.message && (
          <div
            className={`rounded-xl px-3 py-2 border text-[11px] flex items-center gap-2 ${
              controllerPatch.ok
                ? 'bg-emerald-500/10 border-emerald-400/30 text-emerald-200'
                : 'bg-rose-500/10 border-rose-400/30 text-rose-200'
            }`}
          >
            {controllerPatch.ok ? (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            )}
            <span>{controllerPatch.message}</span>
          </div>
        )}

        <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
          <input
            type="checkbox"
            data-nav-item
            checked={settings.autoConfigureControllers}
            onChange={(e) => onUpdateSettings({ autoConfigureControllers: e.target.checked })}
            className="accent-cyan-400"
          />
          <span>
            Automatically inject SDL GameControllerDB &amp; bind PCSX2/DuckStation/Dolphin/Stella/xemu
            on game launch
          </span>
        </label>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          {[
            ['Confirm / Launch', settings.controllerMapping.confirm],
            ['Back / Cancel', settings.controllerMapping.back],
            ['Previous Tab', settings.controllerMapping.prevTab],
            ['Next Tab', settings.controllerMapping.nextTab],
            ['Quick Search', settings.controllerMapping.quickSearch],
            ['Quick Menu', settings.controllerMapping.quickMenu],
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
            data-nav-item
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
