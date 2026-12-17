import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowUpDown,
  CheckCircle2,
  Clock,
  Download,
  FolderOpen,
  FolderSearch,
  Gamepad2,
  HardDrive,
  ImagePlus,
  Library,
  Link2,
  RefreshCw,
  Search,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import {
  ConsolePlatform,
  CoverUpdateProgress,
  EmulatorInfo,
  GameRom,
  NavTab,
  RomDownloadProgress,
  XboxSystemStatus,
} from '@shared/types';
import { GameCard } from '../components/GameCard';
import { AnimatedHeading } from '../components/AnimatedHeading';
import { XboxIcon } from '../components/XboxIcon';
import { XboxButtonGlyph } from '../components/XboxButtonGlyph';
import { getConsoleArtworkVariant, TileArtwork } from '../components/TileArtwork';
import { getMissingXboxFiles } from '../components/XboxSystemFilesCard';
import { uiAudio } from '../utils/uiAudio';

type CatalogueSortMode = 'az' | 'recent' | 'platform';

interface RetroVaultPageProps {
  games: GameRom[];
  emulators: EmulatorInfo[];
  xboxStatus: XboxSystemStatus | null;
  scanning: boolean;
  reduceMotion?: boolean;
  initialPlatform?: ConsolePlatform | null;
  onConsumeInitialPlatform?: () => void;
  ps1BiosDir?: string;
  ps2BiosDir?: string;
  onScanRoms: (platform?: ConsolePlatform) => void;
  onLaunchGame: (game: GameRom) => void;
  onOpenEngineSetup: (focusPlatform?: ConsolePlatform) => void;
  onNavigate: (tab: NavTab) => void;
  onGamesUpdated?: (games: GameRom[]) => void;
  onShowToast?: (type: 'info' | 'error', message: string) => void;
  onOverlayChange?: (open: boolean) => void;
  registerBackHandler?: (handler: (() => boolean) | null) => void;
  romDirectories: Record<ConsolePlatform, string>;
}

const CATEGORIES: Array<{
  id: 'all' | ConsolePlatform;
  label: string;
  shortLabel: string;
  extHint: string;
  icon?: 'xbox';
}> = [
  { id: 'all', label: 'All', shortLabel: 'All', extHint: 'All Supported' },
  { id: 'ps2', label: 'PS2', shortLabel: 'PS2', extHint: '.iso .chd .bin/.cue' },
  { id: 'ps1', label: 'PS1', shortLabel: 'PS1', extHint: '.chd .cue .bin .pbp' },
  { id: 'gamecube', label: 'GameCube', shortLabel: 'GameCube', extHint: '.rvz .gcz .iso' },
  { id: 'atari', label: 'Atari 2600', shortLabel: 'Atari 2600', extHint: '.a26 .bin .rom .zip' },
  {
    id: 'xbox',
    label: 'Original Xbox',
    shortLabel: 'Original Xbox',
    extHint: '.iso .xiso .cso .cci',
    icon: 'xbox',
  },
];

const DOWNLOAD_PLATFORMS: Array<{
  id: ConsolePlatform;
  label: string;
  extHint: string;
}> = [
  { id: 'ps2', label: 'PS2', extHint: '.iso / .chd / .bin' },
  { id: 'ps1', label: 'PS1', extHint: '.chd / .cue / .pbp' },
  { id: 'gamecube', label: 'GameCube / Wii', extHint: '.rvz / .gcz / .iso' },
  { id: 'atari', label: 'Atari 2600', extHint: '.a26 / .bin / .rom' },
  { id: 'xbox', label: 'Original Xbox', extHint: '.iso / .xiso / .cso' },
];

const SORT_OPTIONS: Array<{ id: CatalogueSortMode; label: string }> = [
  { id: 'az', label: 'A–Z' },
  { id: 'recent', label: 'Recently Played' },
  { id: 'platform', label: 'Platform' },
];

function formatMb(bytes: number): string {
  if (!bytes || bytes <= 0) return '0.0 MB';
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const RetroVaultPage: React.FC<RetroVaultPageProps> = ({
  games,
  emulators,
  xboxStatus,
  scanning,
  reduceMotion = false,
  initialPlatform,
  onConsumeInitialPlatform,
  ps1BiosDir,
  ps2BiosDir,
  onScanRoms,
  onLaunchGame,
  onOpenEngineSetup,
  onNavigate,
  onGamesUpdated,
  onShowToast,
  onOverlayChange,
  registerBackHandler,
  romDirectories,
}) => {
  const [selectedPlatform, setSelectedPlatform] = useState<'all' | ConsolePlatform>(
    initialPlatform ?? 'all'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<CatalogueSortMode>('az');

  // Get Games Modal state
  const [getGamesOpen, setGetGamesOpen] = useState(false);
  const [downloadPlatform, setDownloadPlatform] = useState<ConsolePlatform>('ps2');
  const [downloadUrl, setDownloadUrl] = useState('');
  const [downloadingRom, setDownloadingRom] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState<RomDownloadProgress | null>(null);

  // Update Titles Cover-Art Fetcher state
  const [updatingCovers, setUpdatingCovers] = useState(false);
  const [coverProgress, setCoverProgress] = useState<CoverUpdateProgress | null>(null);

  useEffect(() => {
    if (!initialPlatform) return;
    setSelectedPlatform(initialPlatform);
    setDownloadPlatform(initialPlatform);
    onConsumeInitialPlatform?.();
  }, [initialPlatform, onConsumeInitialPlatform]);

  // Subscribe to download & cover progress events
  useEffect(() => {
    if (!window.electronAPI?.library) return;
    const unsubDl = window.electronAPI.library.onRomDownloadProgress((prog) => {
      setDownloadProgress(prog);
    });
    const unsubCovers = window.electronAPI.library.onCoverUpdateProgress((prog) => {
      setCoverProgress(prog);
    });
    return () => {
      unsubDl();
      unsubCovers();
    };
  }, []);

  // Notify shell when modal overlay owns navigation and close cleanly with B
  useEffect(() => {
    onOverlayChange?.(getGamesOpen);
    return () => onOverlayChange?.(false);
  }, [getGamesOpen, onOverlayChange]);

  useEffect(() => {
    if (!registerBackHandler) return;
    registerBackHandler(() => {
      if (getGamesOpen) {
        uiAudio.playBack();
        setGetGamesOpen(false);
        return true;
      }
      return false;
    });
    return () => registerBackHandler(null);
  }, [getGamesOpen, registerBackHandler]);

  const recentGames = useMemo(
    () =>
      [...games]
        .filter((game) => Boolean(game.lastPlayed))
        .sort((a, b) => (b.lastPlayed || '').localeCompare(a.lastPlayed || ''))
        .slice(0, 8),
    [games]
  );

  const catalogueGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = games.filter((g) => {
      if (selectedPlatform !== 'all' && g.platform !== selectedPlatform) return false;
      if (q && !g.title.toLowerCase().includes(q) && !g.fileName.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortMode === 'recent') {
      sorted.sort((a, b) => {
        const cmp = (b.lastPlayed || '').localeCompare(a.lastPlayed || '');
        return cmp !== 0 ? cmp : a.title.localeCompare(b.title);
      });
    } else if (sortMode === 'platform') {
      sorted.sort((a, b) => {
        const cmp = a.platform.localeCompare(b.platform);
        return cmp !== 0 ? cmp : a.title.localeCompare(b.title);
      });
    } else {
      sorted.sort((a, b) => a.title.localeCompare(b.title));
    }
    return sorted;
  }, [games, selectedPlatform, searchQuery, sortMode]);

  const isConsoleReady = (platform: ConsolePlatform): boolean => {
    const emu = emulators.find((e) => e.id === platform);
    if (!emu || !emu.installed) return false;
    if (platform === 'xbox' && !xboxStatus?.ready) return false;
    return true;
  };

  const unconfiguredCount = useMemo(() => {
    return emulators.filter((e) => {
      if (!e.installed) return true;
      if (e.id === 'xbox' && !xboxStatus?.ready) return true;
      return false;
    }).length;
  }, [emulators, xboxStatus]);

  const activeEmulator =
    selectedPlatform === 'all'
      ? null
      : emulators.find((e) => e.id === selectedPlatform) ?? null;

  const handleOpenGetGamesModal = () => {
    uiAudio.playMenuOpen();
    if (selectedPlatform !== 'all') {
      setDownloadPlatform(selectedPlatform);
    }
    setDownloadProgress(null);
    setGetGamesOpen(true);
  };

  const handleStartRomDownload = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = downloadUrl.trim();
    if (!trimmed) {
      onShowToast?.('error', 'Paste a direct http:// or https:// ROM link first.');
      return;
    }
    if (!window.electronAPI?.library) return;

    setDownloadingRom(true);
    try {
      const res = await window.electronAPI.library.downloadRom(downloadPlatform, trimmed);
      if (res.success) {
        uiAudio.playConfirm();
        if (res.games) {
          onGamesUpdated?.(res.games);
        }
        onShowToast?.('info', res.message);
        setDownloadUrl('');
      } else {
        onShowToast?.('error', res.message);
      }
    } finally {
      setDownloadingRom(false);
    }
  };

  const handleCancelRomDownload = async () => {
    uiAudio.playBack();
    await window.electronAPI?.library.cancelRomDownload();
  };

  const handleUpdateTitles = async () => {
    if (updatingCovers || !window.electronAPI?.library) return;
    uiAudio.playConfirm();
    setUpdatingCovers(true);
    setCoverProgress({
      status: 'running',
      current: 0,
      total: games.length,
      updatedCount: 0,
      message: `Updating covers 0 / ${games.length}...`,
    });
    try {
      const res = await window.electronAPI.library.updateGameCovers();
      onGamesUpdated?.(res.games);
      onShowToast?.(
        'info',
        res.updatedCount > 0 ? `Updated ${res.updatedCount} covers.` : res.message
      );
    } catch (err) {
      onShowToast?.(
        'error',
        err instanceof Error ? err.message : 'Failed while updating game cover art.'
      );
    } finally {
      setUpdatingCovers(false);
    }
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Sticky Primary Retro Vault Action & Platform Bar */}
      <div className="console-sticky-bar rounded-[26px] px-6 py-4 space-y-3">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <AnimatedHeading
            as="h1"
            size="app"
            title="Retro Vault"
            icon={<Gamepad2 className="h-7 w-7 text-slate-200" />}
            subtitle={`${games.length} titles indexed across PS2, PS1, GameCube, Atari 2600, and Original Xbox`}
            reduceMotion={reduceMotion}
          />

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex items-center">
              <Search className="h-4.5 w-4.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
              <input
                type="text"
                data-nav-item
                data-search-expanded={searchQuery.trim().length > 0 ? 'true' : 'false'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter games..."
                className="console-btn console-search-input pl-11 pr-9 py-2.5 rounded-2xl bg-[#07090e]/68 border border-white/14 text-base text-[#F4F7FB] placeholder:text-slate-500 focus:outline-none"
              />
              {searchQuery.length > 0 && (
                <button
                  type="button"
                  data-nav-item
                  aria-label="Clear search filter"
                  title="Clear search"
                  onClick={() => {
                    uiAudio.playBack();
                    setSearchQuery('');
                  }}
                  className="console-btn absolute right-1.5 h-8 w-8 min-h-0 rounded-xl flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/12 z-10"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Glowing Get Games Direct-to-ROM CTA */}
            <button
              type="button"
              data-nav-item
              onClick={handleOpenGetGamesModal}
              className="console-btn retro-get-games-btn px-5 py-2.5 rounded-2xl text-sm lg:text-base font-extrabold flex items-center gap-2.5"
            >
              <Download className="h-4.5 w-4.5 text-white shrink-0" />
              <span>Get Games</span>
            </button>

            {/* Automatic Box Art / Cover Fetcher */}
            <button
              type="button"
              data-nav-item
              disabled={updatingCovers}
              onClick={() => void handleUpdateTitles()}
              className="console-btn glass-pill px-5 py-2.5 rounded-2xl text-sm lg:text-base font-bold text-[#F8FAFC] hover:border-white/30 flex items-center gap-2.5 disabled:opacity-60"
            >
              <ImagePlus
                className={`h-4 w-4 text-slate-200 ${updatingCovers ? 'animate-pulse' : ''}`}
              />
              <span>
                {updatingCovers && coverProgress && coverProgress.total > 0
                  ? `Updating ${coverProgress.current}/${coverProgress.total}`
                  : 'Update Titles'}
              </span>
            </button>

            <button
              type="button"
              data-nav-item
              onClick={() => {
                uiAudio.playTabSwitch();
                onOpenEngineSetup(selectedPlatform === 'all' ? undefined : selectedPlatform);
              }}
              className="console-btn glass-pill px-5 py-2.5 rounded-2xl text-sm lg:text-base font-bold text-[#F8FAFC] hover:border-white/30 flex items-center gap-2.5"
            >
              <Wrench className="h-4 w-4 text-slate-200" />
              <span>Engine &amp; BIOS Setup</span>
              {unconfiguredCount > 0 && (
                <span className="h-5 min-w-[20px] px-1.5 text-[11px] font-extrabold rounded-full bg-amber-400/22 text-amber-200 border border-amber-300/40 inline-flex items-center justify-center leading-none">
                  {unconfiguredCount}
                </span>
              )}
            </button>

            <button
              type="button"
              data-nav-item
              disabled={scanning}
              onClick={() => {
                uiAudio.playConfirm();
                onScanRoms(selectedPlatform === 'all' ? undefined : selectedPlatform);
              }}
              className="console-btn px-6 py-2.5 rounded-2xl bg-[#F4F7FB] hover:bg-white font-extrabold text-sm lg:text-base text-slate-950 flex items-center gap-2 disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${scanning ? 'animate-spin' : ''}`} />
              <span>{scanning ? 'Scanning...' : 'Scan ROMs'}</span>
            </button>
          </div>
        </div>

        {/* Platform Filter Pills Inside Sticky Bar for Continuous Access */}
        <div
          data-console-rail="true"
          className="flex items-center gap-2.5 overflow-x-auto console-rail-scroll pt-1 pb-1 px-1 -mx-1"
        >
          {CATEGORIES.map((cat) => {
            const isActive = selectedPlatform === cat.id;
            const count =
              cat.id === 'all'
                ? games.length
                : games.filter((g) => g.platform === cat.id).length;
            const needsSetup = cat.id !== 'all' && emulators.length > 0 && !isConsoleReady(cat.id);

            return (
              <button
                key={cat.id}
                type="button"
                data-nav-item
                onClick={() => {
                  uiAudio.playNavHorizontal();
                  setSelectedPlatform(cat.id);
                }}
                className={`console-btn relative px-4 py-2 rounded-full text-xs lg:text-sm font-bold flex items-center gap-2 border shrink-0 ${
                  isActive
                    ? 'text-[#F4F7FB] border-white/35 bg-white/[0.16]'
                    : 'glass-pill text-slate-300 hover:text-white'
                }`}
              >
                {cat.icon === 'xbox' && <XboxIcon className="h-4 w-4 text-emerald-400" />}
                <span>{cat.label}</span>
                <span className="px-2 py-0.5 rounded-full bg-black/30 text-[11px] font-mono">
                  {count}
                </span>
                {needsSetup && (
                  <span
                    className="h-2 w-2 rounded-full bg-amber-400 shrink-0"
                    title="Setup required"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Cover Update Progress Banner */}
      {updatingCovers && coverProgress && (
        <div className="glass-panel rounded-2xl px-5 py-3.5 border border-white/16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Sparkles className="h-4.5 w-4.5 text-sky-300 shrink-0 animate-pulse" />
            <span className="text-sm font-bold text-[#F8FAFC] truncate">
              {coverProgress.message}
            </span>
          </div>
          <span className="text-xs font-mono text-slate-300 shrink-0">
            {coverProgress.current} / {coverProgress.total} ({coverProgress.updatedCount} updated)
          </span>
        </div>
      )}

      {/* Dense Continue Playing Spatial Rail */}
      {recentGames.length > 0 && (
        <section className="space-y-3">
          <AnimatedHeading
            as="h2"
            size="section"
            title="Continue Playing"
            icon={<Clock className="h-5 w-5 text-slate-300" />}
            reduceMotion={reduceMotion}
          />
          <div
            data-console-rail="true"
            className="flex gap-4 overflow-x-auto console-rail-scroll py-5 px-5 -mx-5"
          >
            {recentGames.map((game) => (
              <div key={game.id} className="w-60 shrink-0">
                <GameCard game={game} onLaunch={onLaunchGame} compact reduceMotion={reduceMotion} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Dedicated Installed Games Catalogue Section */}
      <section className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <AnimatedHeading
              as="h2"
              size="section"
              title="Catalogue"
              icon={<Library className="h-5 w-5 text-slate-200" />}
              subtitle={`${catalogueGames.length} of ${games.length} installed game${
                games.length === 1 ? '' : 's'
              }`}
              reduceMotion={reduceMotion}
            />
          </div>

          {/* Sort Mode Selector */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-slate-400 mr-1">
              <ArrowUpDown className="h-3.5 w-3.5" />
              <span>Sort</span>
            </span>
            {SORT_OPTIONS.map((opt) => {
              const active = sortMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-nav-item
                  onClick={() => {
                    uiAudio.playNavHorizontal();
                    setSortMode(opt.id);
                  }}
                  className={`console-btn px-3.5 py-2 rounded-xl text-xs lg:text-sm font-bold border ${
                    active
                      ? 'bg-[#F8FAFC] text-slate-950 border-white'
                      : 'glass-pill text-slate-300 border-white/12 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Sort Mode Row */}

        {/* Console Station Status / Unconfigured Setup Callout Panel */}
        {activeEmulator &&
          (() => {
            const isXboxMissingFiles = activeEmulator.id === 'xbox' && !xboxStatus?.ready;
            const missingXboxFiles = isXboxMissingFiles ? getMissingXboxFiles(xboxStatus) : [];
            const needsBiosHint = activeEmulator.id === 'ps1' || activeEmulator.id === 'ps2';
            const biosPath = activeEmulator.id === 'ps2' ? ps2BiosDir : ps1BiosDir;
            const biosUnset = needsBiosHint && !biosPath;
            const isReady = activeEmulator.installed && !isXboxMissingFiles && !biosUnset;

            if (isReady) {
              return (
                <motion.div
                  initial={
                    reduceMotion ? false : { opacity: 0, transform: 'translate3d(0, 4px, 0)' }
                  }
                  animate={{ opacity: 1, transform: 'translate3d(0, 0, 0)' }}
                  transition={
                    reduceMotion ? { duration: 0 } : { duration: 0.16, ease: [0.23, 1, 0.32, 1] }
                  }
                  className="rounded-2xl px-5 py-3.5 border border-emerald-400/25 bg-[#090c14]/68 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-200"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
                    <div className="min-w-0">
                      <span className="font-bold text-[#F8FAFC]">
                        {activeEmulator.emulatorName}
                      </span>
                      <span className="text-emerald-300/85 ml-2">
                        Ready ({activeEmulator.version || 'Portable'})
                      </span>
                      <span className="text-slate-400 ml-2.5 font-mono text-xs truncate">
                        ROMs: {romDirectories[activeEmulator.id]}
                        {needsBiosHint && biosPath ? ` · BIOS: ${biosPath}` : ''}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    data-nav-item
                    onClick={() => {
                      uiAudio.playTabSwitch();
                      onOpenEngineSetup(activeEmulator.id);
                    }}
                    className="console-btn glass-pill px-4 py-1.5 rounded-xl text-xs font-bold text-slate-200 hover:text-white flex items-center gap-2 shrink-0"
                  >
                    <Wrench className="h-3.5 w-3.5" />
                    <span>Manage Engine</span>
                  </button>
                </motion.div>
              );
            }

            const missingItems: string[] = [];
            if (!activeEmulator.installed) {
              missingItems.push(`${activeEmulator.emulatorName} portable emulator binary`);
            }
            if (isXboxMissingFiles) {
              missingItems.push(...missingXboxFiles.map((f) => `Xbox system file: ${f}`));
            }
            if (biosUnset) {
              missingItems.push(`${activeEmulator.name} BIOS directory path`);
            }

            return (
              <motion.div
                initial={
                  reduceMotion
                    ? false
                    : { opacity: 0, transform: 'translate3d(0, 8px, 0) scale(0.99)' }
                }
                animate={{ opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' }}
                transition={
                  reduceMotion ? { duration: 0 } : { duration: 0.2, ease: [0.23, 1, 0.32, 1] }
                }
                className="glass-panel relative overflow-hidden rounded-[26px] p-6 lg:p-7 border border-amber-400/35 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
              >
                <TileArtwork
                  variant={getConsoleArtworkVariant(activeEmulator.id)}
                  reduceMotion={reduceMotion}
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#06080e]/92 via-[#06080e]/78 to-[#06080e]/55 pointer-events-none" />
                <div className="relative z-10 space-y-2.5 max-w-2xl">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-300/35 text-xs font-bold uppercase tracking-[0.12em] text-amber-200">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    <span>{activeEmulator.name} Setup Required</span>
                  </div>

                  <h3 className="text-xl lg:text-2xl font-extrabold tracking-tight text-[#F8FAFC]">
                    {!activeEmulator.installed
                      ? `${activeEmulator.emulatorName} is not installed yet`
                      : isXboxMissingFiles
                      ? 'Original Xbox system files are missing'
                      : `${activeEmulator.name} BIOS path needs configuration`}
                  </h3>

                  <p className="text-sm lg:text-base text-slate-300 leading-relaxed">
                    Complete the missing item{missingItems.length === 1 ? '' : 's'} below to boot{' '}
                    <strong>{activeEmulator.name}</strong> games with automatic controller profiles
                    and fullscreen living-room output:
                  </p>

                  <ul className="flex flex-wrap gap-2 pt-1">
                    {missingItems.map((item) => (
                      <li
                        key={item}
                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-black/35 border border-white/12 text-xs lg:text-sm font-mono text-amber-100"
                      >
                        <HardDrive className="h-3.5 w-3.5 text-amber-300 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="relative z-10 flex flex-wrap items-center gap-3 shrink-0">
                  <button
                    type="button"
                    data-nav-item
                    onClick={() => {
                      uiAudio.playConfirm();
                      onOpenEngineSetup(activeEmulator.id);
                    }}
                    className="console-btn px-6 py-3 rounded-2xl bg-[#F8FAFC] hover:bg-white text-slate-950 font-extrabold text-sm lg:text-base flex items-center gap-2.5"
                  >
                    <XboxButtonGlyph button="A" size="sm" />
                    <Wrench className="h-4.5 w-4.5" />
                    <span>Open Engine Setup</span>
                  </button>

                  {needsBiosHint && (
                    <button
                      type="button"
                      data-nav-item
                      onClick={() => {
                        uiAudio.playTabSwitch();
                        onNavigate('settings');
                      }}
                      className="console-btn glass-pill px-5 py-3 rounded-2xl text-sm lg:text-base font-bold text-[#F8FAFC] hover:border-white/30"
                    >
                      BIOS Settings
                    </button>
                  )}
                </div>
              </motion.div>
            );
          })()}

        {/* Installed Catalogue Grid */}
        {catalogueGames.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6 gap-4 p-2 -m-2">
            {catalogueGames.map((game) => (
              <GameCard
                key={game.id}
                game={game}
                onLaunch={onLaunchGame}
                reduceMotion={reduceMotion}
              />
            ))}
          </div>
        ) : (
          <div className="glass-panel rounded-[26px] p-10 text-center space-y-4">
            <div className="h-14 w-14 rounded-2xl bg-white/[0.06] border border-white/12 flex items-center justify-center mx-auto text-slate-300">
              <FolderSearch className="h-7 w-7" />
            </div>
            <h3 className="text-xl font-extrabold text-[#F8FAFC]">
              No ROMs found in Catalogue
            </h3>
            <p className="text-sm text-slate-400 max-w-lg mx-auto leading-relaxed">
              Use <strong>Get Games</strong> to download a direct ROM file straight into your
              console folder, or place game files (
              <code className="text-slate-200 font-mono">
                {selectedPlatform === 'all'
                  ? '.iso, .chd, .bin/.cue, .rvz, .gcz, .a26, .xiso, .cso, .cci'
                  : CATEGORIES.find((c) => c.id === selectedPlatform)?.extHint}
              </code>
              ) inside your ROM folder and press <strong>Scan ROMs</strong>.
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                data-nav-item
                onClick={handleOpenGetGamesModal}
                className="console-btn retro-get-games-btn px-5 py-2.5 rounded-2xl text-sm font-extrabold flex items-center gap-2"
              >
                <Download className="h-4 w-4" />
                <span>Get Games</span>
              </button>
              <button
                type="button"
                data-nav-item
                onClick={() => {
                  uiAudio.playConfirm();
                  onScanRoms(selectedPlatform === 'all' ? undefined : selectedPlatform);
                }}
                className="console-btn px-5 py-2.5 rounded-2xl bg-[#F8FAFC] text-slate-950 text-sm font-extrabold hover:bg-white"
              >
                Rescan ROM Folders
              </button>
              <button
                type="button"
                data-nav-item
                onClick={() => {
                  uiAudio.playTabSwitch();
                  onOpenEngineSetup(selectedPlatform === 'all' ? undefined : selectedPlatform);
                }}
                className="console-btn glass-pill px-5 py-2.5 rounded-2xl text-slate-100 text-sm font-bold hover:border-white/30"
              >
                Engine &amp; BIOS Setup
              </button>
              <button
                type="button"
                data-nav-item
                onClick={() => {
                  uiAudio.playTabSwitch();
                  onNavigate('settings');
                }}
                className="console-btn glass-pill px-5 py-2.5 rounded-2xl text-slate-100 text-sm font-bold hover:border-white/30"
              >
                Configure Folders
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Get Games Direct-to-ROM Downloader Modal */}
      <AnimatePresence>
        {getGamesOpen && (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0 }}
            transition={reduceMotion ? { duration: 0 } : { duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
            className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 sm:p-8"
          >
            <motion.div
              data-nav-overlay="true"
              data-nav-menu-key="retro-get-games"
              data-nav-sequential="true"
              initial={reduceMotion ? false : { opacity: 0, transform: 'scale(0.96) translate3d(0, 8px, 0)' }}
              animate={{ opacity: 1, transform: 'scale(1) translate3d(0, 0, 0)' }}
              exit={reduceMotion ? undefined : { opacity: 0, transform: 'scale(0.97) translate3d(0, 4px, 0)' }}
              transition={reduceMotion ? { duration: 0 } : { duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
              className="glass-panel w-full max-w-2xl rounded-[28px] border border-white/20 p-6 sm:p-7 space-y-5 shadow-[0_32px_90px_rgba(0,0,0,0.92)]"
            >
              {/* Modal Header */}
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.14em] text-sky-300">
                    <Download className="h-4 w-4" />
                    <span>Direct-to-ROM Downloader</span>
                  </div>
                  <h2 className="text-2xl font-extrabold tracking-tight text-[#F8FAFC]">
                    Get Games Into Your Vault
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-400">
                    Choose a console, paste a direct{' '}
                    <code className="text-slate-200">http://</code> or{' '}
                    <code className="text-slate-200">https://</code> file link, and Reece&apos;s
                    Player saves and indexes it automatically.
                  </p>
                </div>

                <button
                  type="button"
                  data-nav-item
                  data-nav-close="true"
                  onClick={() => {
                    uiAudio.playBack();
                    setGetGamesOpen(false);
                  }}
                  aria-label="Close Get Games modal"
                  className="console-btn glass-pill h-11 w-11 rounded-xl flex items-center justify-center text-slate-200 hover:text-white shrink-0"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* 1. Target Console Selector */}
              <div data-nav-menu-body="true" className="space-y-2.5">
                <div className="text-xs font-mono uppercase tracking-[0.12em] text-slate-400">
                  1 · Target Console
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {DOWNLOAD_PLATFORMS.map((p) => {
                    const active = downloadPlatform === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        data-nav-item
                        disabled={downloadingRom}
                        onClick={() => {
                          uiAudio.playNavHorizontal();
                          setDownloadPlatform(p.id);
                        }}
                        className={`console-btn px-3 py-2.5 rounded-2xl border text-left disabled:opacity-60 ${
                          active
                            ? 'bg-white/[0.18] border-white/45 text-[#F8FAFC]'
                            : 'bg-[#07090e]/60 border-white/12 text-slate-300 hover:border-white/30'
                        }`}
                      >
                        <div className="text-xs font-extrabold truncate">{p.label}</div>
                        <div className="text-[10px] font-mono text-slate-400 truncate mt-0.5">
                          {p.extHint}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Live Destination ROM Folder Display */}
                <div className="rounded-xl bg-[#07090e]/75 border border-white/10 px-3.5 py-2.5 flex items-center gap-2.5 text-xs">
                  <FolderOpen className="h-4 w-4 text-sky-300 shrink-0" />
                  <span className="text-slate-400 shrink-0">Destination:</span>
                  <span className="font-mono text-slate-200 truncate">
                    {romDirectories[downloadPlatform]}
                  </span>
                </div>
              </div>

              {/* 2. Direct Download Link Input */}
              <form onSubmit={(e) => void handleStartRomDownload(e)} className="space-y-4">
                <div className="space-y-2">
                  <label
                    htmlFor="retro-direct-rom-url"
                    className="block text-xs font-mono uppercase tracking-[0.12em] text-slate-400"
                  >
                    2 · Direct ROM File URL
                  </label>
                  <div className="relative">
                    <Link2 className="h-4.5 w-4.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="retro-direct-rom-url"
                      type="url"
                      data-nav-item
                      disabled={downloadingRom}
                      value={downloadUrl}
                      onChange={(e) => setDownloadUrl(e.target.value)}
                      placeholder="https://example.org/roms/game-title.chd"
                      className="console-btn w-full pl-11 pr-4 py-3 rounded-2xl bg-[#07090e]/75 border border-white/16 text-sm sm:text-base text-[#F8FAFC] placeholder:text-slate-500 focus:outline-none disabled:opacity-60"
                    />
                  </div>
                </div>

                {/* 3. Live Download Progress */}
                {downloadProgress && (
                  <div className="rounded-2xl bg-[#07090e]/80 border border-white/12 p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <span className="font-bold text-[#F8FAFC] truncate">
                        {downloadProgress.fileName}
                      </span>
                      <span className="font-mono text-sky-300 shrink-0">
                        {downloadProgress.totalBytes > 0
                          ? `${downloadProgress.percent}% · ${formatMb(
                              downloadProgress.downloadedBytes
                            )} / ${formatMb(downloadProgress.totalBytes)}`
                          : downloadProgress.downloadedBytes > 0
                          ? formatMb(downloadProgress.downloadedBytes)
                          : downloadProgress.status.toUpperCase()}
                      </span>
                    </div>

                    <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-150 ${
                          downloadProgress.status === 'error'
                            ? 'bg-rose-400'
                            : downloadProgress.status === 'complete'
                            ? 'bg-emerald-400'
                            : 'bg-sky-400'
                        }`}
                        style={{
                          width: `${
                            downloadProgress.status === 'downloading' &&
                            downloadProgress.totalBytes <= 0
                              ? 100
                              : Math.max(4, downloadProgress.percent)
                          }%`,
                        }}
                      />
                    </div>

                    <div className="text-xs text-slate-300">{downloadProgress.message}</div>
                  </div>
                )}

                {/* Modal Actions */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <span className="inline-flex items-center gap-2 text-xs text-slate-400">
                    <XboxButtonGlyph button="B" size="sm" />
                    <span>Close</span>
                  </span>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {downloadingRom ? (
                      <button
                        type="button"
                        data-nav-item
                        onClick={() => void handleCancelRomDownload()}
                        className="console-btn px-5 py-3 rounded-2xl bg-rose-500/20 border border-rose-400/40 hover:bg-rose-500/30 text-rose-100 text-sm font-extrabold"
                      >
                        Cancel Download
                      </button>
                    ) : (
                      <button
                        type="submit"
                        data-nav-item
                        className="console-btn px-6 py-3 rounded-2xl bg-[#F8FAFC] hover:bg-white text-slate-950 text-sm font-extrabold flex items-center gap-2.5"
                      >
                        <XboxButtonGlyph button="A" size="sm" />
                        <Download className="h-4 w-4" />
                        <span>Download &amp; Index ROM</span>
                      </button>
                    )}
                  </div>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
