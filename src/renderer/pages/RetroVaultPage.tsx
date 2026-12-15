import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FolderSearch,
  Gamepad2,
  HardDrive,
  RefreshCw,
  Search,
  Wrench,
} from 'lucide-react';
import { ConsolePlatform, EmulatorInfo, GameRom, NavTab, XboxSystemStatus } from '@shared/types';
import { GameCard } from '../components/GameCard';
import { AnimatedHeading } from '../components/AnimatedHeading';
import { XboxIcon } from '../components/XboxIcon';
import { XboxButtonGlyph } from '../components/XboxButtonGlyph';
import { getConsoleArtworkVariant, TileArtwork } from '../components/TileArtwork';
import { getMissingXboxFiles } from '../components/XboxSystemFilesCard';
import { uiAudio } from '../utils/uiAudio';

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
  romDirectories: Record<ConsolePlatform, string>;
}

const CATEGORIES: Array<{
  id: 'all' | ConsolePlatform;
  label: string;
  extHint: string;
  icon?: 'xbox';
}> = [
  { id: 'all', label: 'All Consoles', extHint: 'All Supported' },
  { id: 'ps2', label: 'PlayStation 2', extHint: '.iso .chd .bin/.cue' },
  { id: 'ps1', label: 'PlayStation 1', extHint: '.chd .cue .bin .pbp' },
  { id: 'gamecube', label: 'GameCube / Wii', extHint: '.rvz .gcz .iso' },
  { id: 'atari', label: 'Atari 2600', extHint: '.a26 .bin .rom .zip' },
  { id: 'xbox', label: 'Original Xbox', extHint: '.iso .xiso .cso .cci', icon: 'xbox' },
];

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
  romDirectories,
}) => {
  const [selectedPlatform, setSelectedPlatform] = useState<'all' | ConsolePlatform>(
    initialPlatform ?? 'all'
  );
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!initialPlatform) return;
    setSelectedPlatform(initialPlatform);
    onConsumeInitialPlatform?.();
  }, [initialPlatform, onConsumeInitialPlatform]);

  const recentGames = useMemo(
    () =>
      [...games]
        .filter((game) => Boolean(game.lastPlayed))
        .sort((a, b) => (b.lastPlayed || '').localeCompare(a.lastPlayed || ''))
        .slice(0, 8),
    [games]
  );

  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return games.filter((g) => {
      if (selectedPlatform !== 'all' && g.platform !== selectedPlatform) return false;
      if (q && !g.title.toLowerCase().includes(q) && !g.fileName.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [games, selectedPlatform, searchQuery]);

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

  return (
    <div className="space-y-6 pb-10">
      {/* Header & Controls */}
      <div className="glass-panel rounded-[26px] px-6 py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <AnimatedHeading
          as="h1"
          size="app"
          title="Retro Vault"
          icon={<Gamepad2 className="h-7 w-7 text-slate-200" />}
          subtitle={`${games.length} titles indexed across PS2, PS1, GameCube, Atari 2600, and Original Xbox`}
          reduceMotion={reduceMotion}
        />

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="h-4.5 w-4.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              data-nav-item
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter games..."
              className="console-btn pl-11 pr-4 py-2.5 rounded-2xl bg-[#07090e]/68 border border-white/14 text-base text-[#F4F7FB] placeholder:text-slate-500 focus:outline-none w-56 xl:w-64"
            />
          </div>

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
            className="flex gap-4 overflow-x-auto console-rail-scroll py-3 px-2 -mx-2"
          >
            {recentGames.map((game) => (
              <div key={game.id} className="w-60 shrink-0">
                <GameCard game={game} onLaunch={onLaunchGame} compact reduceMotion={reduceMotion} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Category Filter Pills (with Setup Status Indicators) */}
      <div
        data-console-rail="true"
        className="flex items-center gap-2.5 overflow-x-auto console-rail-scroll py-2 px-1 -mx-1"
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
              className={`console-btn relative px-5 py-2.5 rounded-full text-sm lg:text-base font-bold flex items-center gap-2.5 border shrink-0 ${
                isActive
                  ? 'text-[#F4F7FB] border-white/35 bg-white/[0.16]'
                  : 'glass-pill text-slate-300 hover:text-white'
              }`}
            >
              {cat.icon === 'xbox' && <XboxIcon className="h-4 w-4 text-emerald-400" />}
              <span>{cat.label}</span>
              <span className="px-2 py-0.5 rounded-full bg-black/30 text-xs font-mono">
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

      {/* Console Station Status / Unconfigured Setup Callout Panel */}
      {activeEmulator && (() => {
        const isXboxMissingFiles = activeEmulator.id === 'xbox' && !xboxStatus?.ready;
        const missingXboxFiles = isXboxMissingFiles ? getMissingXboxFiles(xboxStatus) : [];
        const needsBiosHint = activeEmulator.id === 'ps1' || activeEmulator.id === 'ps2';
        const biosPath = activeEmulator.id === 'ps2' ? ps2BiosDir : ps1BiosDir;
        const biosUnset = needsBiosHint && !biosPath;
        const isReady = activeEmulator.installed && !isXboxMissingFiles && !biosUnset;

        if (isReady) {
          return (
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, transform: 'translate3d(0, 4px, 0)' }}
              animate={{ opacity: 1, transform: 'translate3d(0, 0, 0)' }}
              transition={reduceMotion ? { duration: 0 } : { duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
              className="rounded-2xl px-5 py-3.5 border border-emerald-400/25 bg-[#090c14]/68 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-200"
            >
              <div className="flex items-center gap-3 min-w-0">
                <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
                <div className="min-w-0">
                  <span className="font-bold text-[#F8FAFC]">{activeEmulator.emulatorName}</span>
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

        // High-contrast 10-foot Unconfigured Console Guidance Panel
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
              reduceMotion ? false : { opacity: 0, transform: 'translate3d(0, 8px, 0) scale(0.99)' }
            }
            animate={{ opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' }}
            transition={reduceMotion ? { duration: 0 } : { duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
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
                <strong>{activeEmulator.name}</strong> games with automatic controller profiles and
                fullscreen living-room output:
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

      {/* Game Grid */}
      {filteredGames.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6 gap-4">
          {filteredGames.map((game) => (
            <GameCard key={game.id} game={game} onLaunch={onLaunchGame} reduceMotion={reduceMotion} />
          ))}
        </div>
      ) : (
        <div className="glass-panel rounded-[26px] p-10 text-center space-y-4">
          <div className="h-14 w-14 rounded-2xl bg-white/[0.06] border border-white/12 flex items-center justify-center mx-auto text-slate-300">
            <FolderSearch className="h-7 w-7" />
          </div>
          <h3 className="text-xl font-extrabold text-[#F8FAFC]">No ROMs found in this view</h3>
          <p className="text-sm text-slate-400 max-w-lg mx-auto leading-relaxed">
            Drop game files (
            <code className="text-slate-200 font-mono">
              {selectedPlatform === 'all'
                ? '.iso, .chd, .bin/.cue, .rvz, .gcz, .a26, .xiso, .cso, .cci'
                : CATEGORIES.find((c) => c.id === selectedPlatform)?.extHint}
            </code>
            ) into your configured ROM folder and click <strong>Scan ROMs</strong>.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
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
    </div>
  );
};
