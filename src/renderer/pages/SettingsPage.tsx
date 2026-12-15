import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  CloudSun,
  Cpu,
  FolderOpen,
  Gamepad2,
  Globe,
  HardDrive,
  Home,
  Image,
  Loader2,
  MousePointerClick,
  Palette,
  Pencil,
  Pin,
  Plus,
  Settings,
  Trash2,
  Tv,
  Volume2,
  X,
} from 'lucide-react';
import {
  AppSettings,
  BackgroundPreset,
  ConsolePlatform,
  FlushMissingRomsResult,
  HardwareProfileId,
  StreamBookmark,
  ThemeAccent,
  VirtualCursorGlow,
  VirtualCursorSize,
  VirtualCursorStyle,
  XboxSystemStatus,
} from '@shared/types';
import { HARDWARE_PROFILES } from '@shared/defaults';
import { GamepadLiveState } from '../hooks/useGamepadNavigation';
import { uiAudio } from '../utils/uiAudio';
import { AnimatedHeading } from '../components/AnimatedHeading';
import { XboxSystemFilesCard } from '../components/XboxSystemFilesCard';
import { ControllerProfileSyncButton } from '../components/ControllerProfileSyncButton';

interface SettingsPageProps {
  settings: AppSettings;
  bookmarks: StreamBookmark[];
  gamepadState: GamepadLiveState;
  xboxStatus: XboxSystemStatus | null;
  indexedGamesCount: number;
  reduceMotion?: boolean;
  onUpdateSettings: (partial: Partial<AppSettings>) => Promise<void>;
  onSaveBookmarks: (bookmarks: StreamBookmark[]) => Promise<void>;
  onFlushMissingRoms: () => Promise<FlushMissingRomsResult>;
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

const CURSOR_SIZES: Array<{ id: VirtualCursorSize; label: string; hint: string }> = [
  { id: 'small', label: 'Small', hint: '24px · Monitor' },
  { id: 'medium', label: 'Medium', hint: '32px · Desk' },
  { id: 'large', label: 'Large', hint: '42px · 10-Foot TV' },
  { id: 'tv-xl', label: 'TV XL', hint: '54px · Across Room' },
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

const SITE_CATEGORIES: StreamBookmark['category'][] = [
  'Movies & TV',
  'Streams',
  'Live Sports',
  'Custom',
];

const SITE_ACCENT_SWATCHES = ['#38bdf8', '#ef4444', '#a855f7', '#22c55e', '#f59e0b', '#fb7185'];

function normalizeSiteUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  settings,
  bookmarks,
  gamepadState,
  xboxStatus,
  indexedGamesCount,
  reduceMotion = false,
  onUpdateSettings,
  onSaveBookmarks,
  onFlushMissingRoms,
  onRefreshStatuses,
}) => {
  const [controllerPatch, setControllerPatch] = useState<{
    message: string | null;
    ok: boolean;
  }>({ message: null, ok: true });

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
        ? {
            ...bm,
            name,
            url,
            category: editSiteCategory,
            accentColor: editSiteAccent,
          }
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

  return (
    <div className="space-y-6 pb-10">
      <div className="glass-panel rounded-[26px] px-6 py-5 flex flex-wrap items-center justify-between gap-4">
        <AnimatedHeading
          as="h1"
          size="app"
          title="System Settings"
          icon={<Settings className="h-7 w-7 text-slate-200" />}
          subtitle="Customize hardware profiles, animated backgrounds, Virtual Cursor, Console Foley audio, Classic UI mode, and ROM/BIOS paths."
          reduceMotion={reduceMotion}
        />

        {/* Classic UI Mode Revert Toggle */}
        <label className="glass-pill rounded-2xl px-4 py-3 flex items-center gap-3 cursor-pointer border border-white/14">
          <input
            type="checkbox"
            data-nav-item
            checked={settings.classicUiMode}
            onChange={(e) => onUpdateSettings({ classicUiMode: e.target.checked })}
            className="accent-slate-100 h-4.5 w-4.5"
          />
          <div>
            <div className="text-sm font-bold text-[#F4F7FB]">Classic UI Mode</div>
            <div className="text-xs text-slate-400">
              Restore sidebar layout and disable animations, Foley &amp; dynamic BG
            </div>
          </div>
        </label>
      </div>

      {/* Hardware & Performance Profile */}
      <section className="glass-panel rounded-[24px] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#F4F7FB] flex items-center gap-2">
              <Cpu className="h-4 w-4 text-slate-300" />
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
            className="glass-pill px-3.5 py-2 rounded-xl hover:border-white/25 text-xs font-semibold text-[#F4F7FB] transition"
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
                    ? 'bg-white/[0.13] border-white/35 text-[#F4F7FB]'
                    : 'bg-[#07090e]/52 border-white/10 text-slate-300 hover:border-white/24'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#F4F7FB]">{preset.label}</span>
                    {active && (
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-white/[0.12] border border-white/25 text-[#F4F7FB]">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                        Active
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-mono text-slate-300">
                    {preset.targetHardware}
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">{preset.summary}</p>
                </div>
                <div className="flex flex-wrap gap-1.5 text-[10px] font-mono text-slate-300 pt-2 border-t border-white/10">
                  <span className="px-2 py-0.5 rounded-md bg-white/[0.06]">
                    xemu {preset.xemuSurfaceScale}x
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-white/[0.06]">
                    FFmpeg {preset.ffmpegPreset} · CRF {preset.ffmpegCrf}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-white/[0.06]">
                    UI {preset.recommendedAnimationIntensity}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Dynamic Animated Backgrounds & Custom Wallpaper */}
      <section className="glass-panel rounded-[24px] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-[#F4F7FB] flex items-center gap-2">
            <Image className="h-4 w-4 text-slate-300" />
            <span>Dynamic Animated Backgrounds</span>
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-nav-item
              onClick={handlePickWallpaper}
              className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-[#F4F7FB] flex items-center gap-1.5 transition"
            >
              <Image className="h-3.5 w-3.5 text-slate-300" />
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
              className="bg-[#07090e]/75 border border-white/14 rounded-xl px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none"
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
                  ? 'bg-white/[0.14] border-white/35 text-[#F4F7FB]'
                  : 'bg-[#07090e]/45 border-white/10 text-slate-300 hover:border-white/24'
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
                  ? 'bg-white/[0.14] border-white/35 text-[#F4F7FB]'
                  : 'bg-[#07090e]/45 border-white/10 text-slate-300'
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
          <label className="flex items-center justify-between gap-3 text-xs text-slate-300 bg-black/20 rounded-xl px-3.5 py-2.5 border border-white/[0.07]">
            <span>Background Blur ({settings.backgroundBlur}px)</span>
            <input
              type="range"
              data-nav-item
              min={0}
              max={40}
              step={2}
              value={settings.backgroundBlur}
              onChange={(e) => onUpdateSettings({ backgroundBlur: Number(e.target.value) })}
              className="w-36 accent-slate-100"
            />
          </label>
          <label className="flex items-center justify-between gap-3 text-xs text-slate-300 bg-black/20 rounded-xl px-3.5 py-2.5 border border-white/[0.07]">
            <span>Glow Intensity ({settings.backgroundGlow}%)</span>
            <input
              type="range"
              data-nav-item
              min={10}
              max={100}
              step={5}
              value={settings.backgroundGlow}
              onChange={(e) => onUpdateSettings({ backgroundGlow: Number(e.target.value) })}
              className="w-36 accent-slate-100"
            />
          </label>
        </div>
      </section>

      {/* PlayStation-Style UI Audio & Ambient Synths */}
      <section className="glass-panel rounded-[24px] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-[#F4F7FB] flex items-center gap-2">
            <Volume2 className="h-4 w-4 text-slate-300" />
            <span>PlayStation-Inspired UI Audio &amp; Ambient Synths</span>
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-nav-item
              onClick={() => uiAudio.playFocusChime()}
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-[#F4F7FB]"
            >
              Test Chime
            </button>
            <button
              type="button"
              data-nav-item
              onClick={() => uiAudio.playSelectChord()}
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/14 text-xs font-semibold text-[#F4F7FB]"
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
              className="accent-slate-100"
            />
            <span>Soft Focus Chimes &amp; Swooshes</span>
          </label>

          <label className="flex items-center gap-2.5 text-xs text-slate-200 bg-black/25 rounded-2xl p-3 border border-white/10 cursor-pointer">
            <input
              type="checkbox"
              data-nav-item
              checked={settings.ambientAudioEnabled}
              onChange={(e) => onUpdateSettings({ ambientAudioEnabled: e.target.checked })}
              className="accent-slate-100"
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
              className="w-28 accent-slate-100"
            />
          </label>
        </div>
      </section>

      {/* Connected Streaming Sites (Stream Portal Topbar & Home Tiles) */}
      <section className="glass-panel rounded-[26px] p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base lg:text-lg font-bold text-[#F4F7FB] flex items-center gap-2.5">
              <Globe className="h-5 w-5 text-slate-200" />
              <span>Connected Streaming Sites</span>
            </h2>
            <p className="text-xs lg:text-sm text-slate-400 mt-0.5">
              Manage Stream Portal URLs here. The first <strong>5 sites</strong> appear directly in
              the Stream Portal topbar; additional sites open via the <strong>More</strong> tile.
            </p>
          </div>
          <button
            type="button"
            data-nav-item
            onClick={() => {
              uiAudio.playConfirm();
              setShowAddSiteForm((v) => !v);
            }}
            className="console-btn px-4 py-2 rounded-xl bg-[#F4F7FB] hover:bg-white text-slate-950 text-xs lg:text-sm font-extrabold flex items-center gap-1.5"
          >
            <Plus className="h-4 w-4" />
            <span>{showAddSiteForm ? 'Close Form' : 'Add Site'}</span>
          </button>
        </div>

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
                className="console-btn px-3.5 py-2 rounded-xl bg-[#05070c]/85 border border-white/14 text-sm text-[#F4F7FB] placeholder:text-slate-500 focus:outline-none"
              />
              <input
                type="text"
                data-nav-item
                placeholder="https://example.com"
                value={newSiteUrl}
                onChange={(e) => setNewSiteUrl(e.target.value)}
                className="console-btn px-3.5 py-2 rounded-xl bg-[#05070c]/85 border border-white/14 text-sm text-[#F4F7FB] font-mono placeholder:text-slate-500 focus:outline-none"
              />
              <select
                data-nav-item
                value={newSiteCategory}
                onChange={(e) =>
                  setNewSiteCategory(e.target.value as StreamBookmark['category'])
                }
                className="console-btn px-3.5 py-2 rounded-xl bg-[#05070c]/85 border border-white/14 text-sm text-[#F4F7FB] focus:outline-none"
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
                  <span>Smart TV User-Agent</span>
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
                      {newSiteAccent === hex && <Check className="h-3.5 w-3.5 text-slate-950" />}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                data-nav-item
                className="console-btn px-5 py-2 rounded-xl bg-[#F4F7FB] hover:bg-white text-slate-950 text-sm font-extrabold"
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
                        className="console-btn px-3 py-2 rounded-xl bg-[#05070c]/85 border border-white/15 text-sm text-[#F4F7FB] focus:outline-none"
                      />
                      <input
                        type="text"
                        data-nav-item
                        value={editSiteUrl}
                        onChange={(e) => setEditSiteUrl(e.target.value)}
                        placeholder="https://..."
                        className="console-btn px-3 py-2 rounded-xl bg-[#05070c]/85 border border-white/15 text-sm text-[#F4F7FB] font-mono focus:outline-none"
                      />
                      <select
                        data-nav-item
                        value={editSiteCategory}
                        onChange={(e) =>
                          setEditSiteCategory(e.target.value as StreamBookmark['category'])
                        }
                        className="console-btn px-3 py-2 rounded-xl bg-[#05070c]/85 border border-white/15 text-sm text-[#F4F7FB] focus:outline-none"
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
                              editSiteAccent === hex ? 'border-white scale-110' : 'border-white/20'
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
                          className="console-btn px-4 py-2 rounded-xl bg-[#F4F7FB] hover:bg-white text-slate-950 text-xs font-extrabold flex items-center gap-1.5"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>Save Changes</span>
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
                          <span className="text-sm lg:text-base font-bold text-[#F4F7FB] truncate">
                            {bm.name}
                          </span>
                          <span
                            className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-full border ${
                              inTopbar
                                ? 'bg-white/[0.12] border-white/25 text-[#F4F7FB]'
                                : 'bg-white/[0.04] border-white/10 text-slate-400'
                            }`}
                          >
                            {inTopbar ? `Topbar #${index + 1}` : 'More Drawer'}
                          </span>
                          <span className="text-[11px] text-slate-400">{bm.category}</span>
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
                          className="glass-pill h-9 px-2.5 rounded-xl text-xs font-semibold text-slate-200 hover:text-white flex items-center gap-1"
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
                        title="Toggle Smart TV User-Agent"
                        className={`h-9 px-3 rounded-xl text-xs font-bold border flex items-center gap-1.5 ${
                          bm.preferTvUserAgent
                            ? 'bg-white/[0.15] border-white/35 text-[#F4F7FB]'
                            : 'bg-white/[0.04] border-white/10 text-slate-400 hover:text-slate-200'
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
                        title="Toggle visibility on Home rail"
                        className={`h-9 px-3 rounded-xl text-xs font-bold border flex items-center gap-1.5 ${
                          visibleOnHome
                            ? 'bg-white/[0.15] border-white/35 text-[#F4F7FB]'
                            : 'bg-white/[0.04] border-white/10 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <Home className="h-3.5 w-3.5" />
                        <span>Home</span>
                      </button>
                      <button
                        type="button"
                        data-nav-item
                        title="Edit site"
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
                        title="Remove site"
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

          {bookmarks.length === 0 && (
            <div className="rounded-2xl bg-[#07090e]/45 border border-white/10 p-5 text-center text-sm text-slate-400">
              No streaming sites saved yet. Click <strong>Add Site</strong> above to add portals to
              Stream Portal.
            </div>
          )}
        </div>
      </section>

      {/* ROM Directories & Missing ROM Flush */}
      <section className="glass-panel rounded-[26px] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base lg:text-lg font-bold text-[#F4F7FB]">
              Console ROM Directories
            </h2>
            <p className="text-xs lg:text-sm text-slate-400 mt-0.5">
              {indexedGamesCount} indexed ROM{indexedGamesCount === 1 ? '' : 's'} across 5 consoles.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-xs lg:text-sm text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                data-nav-item
                checked={settings.fullscreenOnLaunch}
                onChange={(e) => onUpdateSettings({ fullscreenOnLaunch: e.target.checked })}
                className="accent-slate-100 h-4 w-4"
              />
              <span>Launch emulators in Fullscreen mode</span>
            </label>

            {confirmFlush ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-nav-item
                  disabled={flushingRoms}
                  onClick={() => {
                    uiAudio.playConfirm();
                    void handleConfirmFlushRoms();
                  }}
                  className="console-btn px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs lg:text-sm font-extrabold flex items-center gap-1.5 disabled:opacity-60"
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
                  className="console-btn glass-pill px-3.5 py-2 rounded-xl text-xs lg:text-sm font-bold text-slate-200"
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
                className="console-btn glass-pill px-4 py-2 rounded-xl text-xs lg:text-sm font-bold text-[#F4F7FB] hover:border-white/30 flex items-center gap-2 disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4 text-amber-300" />
                <span>Flush Missing ROMs</span>
              </button>
            )}
          </div>
        </div>

        {flushResultMsg && (
          <div className="rounded-xl px-4 py-2.5 bg-white/[0.06] border border-white/14 text-xs lg:text-sm text-slate-200 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
            <span>{flushResultMsg}</span>
          </div>
        )}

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
                <FolderOpen className="h-3.5 w-3.5 text-slate-300" />
                <span>Browse</span>
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* PS1 & PS2 BIOS Directories */}
      <section className="glass-panel rounded-3xl p-5 space-y-4">
        <div>
          <h2 className="text-sm font-bold text-[#F4F7FB] flex items-center gap-2">
            <HardDrive className="h-4 w-4 text-slate-300" />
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
                <FolderOpen className="h-3.5 w-3.5 text-slate-300" />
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
            className="px-3.5 py-1.5 rounded-xl bg-[#F4F7FB] hover:bg-white text-slate-950 text-xs font-extrabold flex items-center gap-1 transition"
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
            className="accent-slate-100 mt-0.5"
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
        <section className="glass-panel rounded-[24px] p-5 space-y-4">
          <h2 className="text-sm font-bold text-[#F4F7FB] flex items-center gap-2">
            <CloudSun className="h-4 w-4 text-slate-300" />
            <span>Weather Location (Open-Meteo)</span>
          </h2>

          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              data-nav-item
              checked={settings.weatherAutoDetect}
              onChange={(e) => onUpdateSettings({ weatherAutoDetect: e.target.checked })}
              className="accent-slate-100"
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
              className="flex-1 px-3 py-2 rounded-xl bg-[#07090e]/70 border border-white/14 text-xs text-[#F4F7FB] disabled:opacity-50 focus:outline-none"
            />
            <div className="flex rounded-xl overflow-hidden border border-white/14">
              {(['C', 'F'] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  data-nav-item
                  onClick={() => onUpdateSettings({ weatherUnit: u })}
                  className={`px-3 py-2 text-xs font-bold transition ${
                    settings.weatherUnit === u
                      ? 'bg-[#F4F7FB] text-slate-950'
                      : 'bg-white/[0.05] text-slate-300'
                  }`}
                >
                  °{u}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="glass-panel rounded-[24px] p-5 space-y-4">
          <h2 className="text-sm font-bold text-[#F4F7FB] flex items-center gap-2">
            <Palette className="h-4 w-4 text-slate-300" />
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

      {/* Virtual Cursor Customization */}
      <section className="glass-panel rounded-[26px] p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base lg:text-lg font-bold text-[#F4F7FB] flex items-center gap-2.5">
              <MousePointerClick className="h-5 w-5 text-slate-200" />
              <span>Controller Virtual Cursor</span>
            </h2>
            <p className="text-xs lg:text-sm text-slate-400 mt-0.5">
              Press <strong className="text-slate-200 font-mono">Start + Select</strong> (or{' '}
              <strong className="text-slate-200 font-mono">R3</strong>) anytime to toggle smooth,
              damped stick-aiming for web portals and desktop dialogs.
            </p>
          </div>
          <span className="glass-pill rounded-full px-3.5 py-1.5 text-xs font-mono text-slate-200">
            Chord: Start + Select
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Cursor Size */}
          <div className="space-y-2.5">
            <div className="text-xs font-mono uppercase tracking-[0.12em] text-slate-400">
              Cursor Size
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {CURSOR_SIZES.map((opt) => {
                const active = settings.virtualCursor.size === opt.id;
                return (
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
                    className={`console-btn text-left rounded-2xl px-3.5 py-3 border ${
                      active
                        ? 'bg-white/[0.15] border-white/35 text-[#F4F7FB]'
                        : 'bg-[#07090e]/50 border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <div className="text-sm font-bold">{opt.label}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{opt.hint}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cursor Shading & Glow */}
          <div className="space-y-2.5">
            <div className="text-xs font-mono uppercase tracking-[0.12em] text-slate-400">
              Shading &amp; Glow Intensity
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {CURSOR_GLOWS.map((opt) => {
                const active = settings.virtualCursor.glow === opt.id;
                return (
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
                    className={`console-btn text-left rounded-2xl px-3.5 py-3 border ${
                      active
                        ? 'bg-white/[0.15] border-white/35 text-[#F4F7FB]'
                        : 'bg-[#07090e]/50 border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <div className="text-sm font-bold">{opt.label}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{opt.hint}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Cursor Style */}
        <div className="space-y-2.5">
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
                      ? 'bg-white/[0.14] border-white/35 text-[#F4F7FB]'
                      : 'bg-[#07090e]/50 border-white/10 text-slate-300 hover:border-white/25'
                  }`}
                >
                  {/* Miniature live style swatch */}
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
                    <div className="text-sm font-bold text-[#F4F7FB] truncate">{opt.label}</div>
                    <div className="text-xs text-slate-400 leading-snug mt-0.5 line-clamp-2">
                      {opt.desc}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Universal Controller Mapping & PCSX2 Auto-Config */}
      <section className="glass-panel rounded-[24px] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[#F4F7FB] flex items-center gap-2">
            <Gamepad2 className="h-4 w-4 text-slate-300" />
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
            className="accent-slate-100"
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
              <div className="font-mono font-semibold text-[#F4F7FB] mt-0.5">{val}</div>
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
            className="w-40 accent-slate-100"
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
                        ? 'bg-[#F4F7FB] text-slate-950 border-white font-bold'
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
