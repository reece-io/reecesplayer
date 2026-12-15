import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FolderSearch,
  Gamepad2,
  RefreshCw,
  Search,
  Wrench,
} from 'lucide-react';
import { ConsolePlatform, EmulatorInfo, GameRom, NavTab, XboxSystemStatus } from '@shared/types';
import { GameCard } from '../components/GameCard';
import { XboxIcon } from '../components/XboxIcon';
import { getMissingXboxFiles } from '../components/XboxSystemFilesCard';

interface RetroVaultPageProps {
  games: GameRom[];
  emulators: EmulatorInfo[];
  xboxStatus: XboxSystemStatus | null;
  scanning: boolean;
  reduceMotion?: boolean;
  onScanRoms: (platform?: ConsolePlatform) => void;
  onLaunchGame: (game: GameRom) => void;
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
  onScanRoms,
  onLaunchGame,
  onNavigate,
  romDirectories,
}) => {
  const [selectedPlatform, setSelectedPlatform] = useState<'all' | ConsolePlatform>('all');
  const [searchQuery, setSearchQuery] = useState('');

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

  const activeEmulator =
    selectedPlatform === 'all'
      ? null
      : emulators.find((e) => e.id === selectedPlatform) ?? null;

  return (
    <div className="space-y-5 pb-8">
      {/* Header & Controls */}
      <div className="glass-panel rounded-3xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-white flex items-center gap-2.5">
            <Gamepad2 className="h-7 w-7 text-cyan-400" />
            <span>Retro Vault</span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            {games.length} titles indexed across PS2, PS1, GameCube, Atari 2600, and Original Xbox
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              data-nav-item
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter games..."
              className="pl-9 pr-4 py-2 rounded-xl bg-slate-950/60 border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/60 w-56"
            />
          </div>

          <button
            type="button"
            data-nav-item
            disabled={scanning}
            onClick={() =>
              onScanRoms(selectedPlatform === 'all' ? undefined : selectedPlatform)
            }
            className="px-4 py-2 rounded-xl font-semibold text-sm text-slate-950 flex items-center gap-2 transition hover:brightness-110 disabled:opacity-60"
            style={{
              background:
                'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
            }}
          >
            <RefreshCw className={`h-4 w-4 ${scanning ? 'animate-spin' : ''}`} />
            <span>{scanning ? 'Scanning...' : 'Scan ROMs'}</span>
          </button>
        </div>
      </div>

      {/* Dense Continue Playing Row */}
      {recentGames.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
            <Clock className="h-4 w-4 text-cyan-400" />
            <span>Continue Playing</span>
          </h2>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {recentGames.map((game) => (
              <div key={game.id} className="w-48 shrink-0">
                <GameCard game={game} onLaunch={onLaunchGame} compact reduceMotion={reduceMotion} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {CATEGORIES.map((cat) => {
          const isActive = selectedPlatform === cat.id;
          const count =
            cat.id === 'all'
              ? games.length
              : games.filter((g) => g.platform === cat.id).length;

          return (
            <button
              key={cat.id}
              type="button"
              data-nav-item
              onClick={() => setSelectedPlatform(cat.id)}
              className={`relative px-4 py-2 rounded-2xl text-sm font-semibold flex items-center gap-2 transition border ${
                cat.icon === 'xbox'
                  ? isActive
                    ? 'text-white border-emerald-400/60 bg-emerald-500/25 shadow-[0_0_18px_rgba(16,124,16,0.35)]'
                    : 'text-emerald-200/80 border-emerald-400/25 bg-emerald-500/10 hover:text-white'
                  : isActive
                  ? 'text-white border-cyan-400/50 bg-cyan-500/20'
                  : 'text-slate-400 border-white/10 bg-white/5 hover:text-white'
              }`}
            >
              {cat.icon === 'xbox' && <XboxIcon className="h-4 w-4 text-emerald-300" />}
              <span>{cat.label}</span>
              <span className="px-1.5 py-0.5 rounded-full bg-black/30 text-[11px] font-mono">
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Emulator Engine Status Banner when viewing a specific console */}
      {activeEmulator && (() => {
        const isXboxMissingFiles = activeEmulator.id === 'xbox' && !xboxStatus?.ready;
        const missingXboxFiles = isXboxMissingFiles ? getMissingXboxFiles(xboxStatus) : [];
        const isReady = activeEmulator.installed && !isXboxMissingFiles;

        return (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={reduceMotion ? { duration: 0 } : undefined}
            className={`rounded-2xl px-4 py-3 border flex flex-wrap items-center justify-between gap-3 ${
              isReady
                ? 'bg-emerald-500/10 border-emerald-400/25 text-emerald-200'
                : 'bg-amber-500/10 border-amber-400/30 text-amber-200'
            }`}
          >
            <div className="flex items-center gap-2.5 text-sm">
              {isReady ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
              )}
              <div>
                <span className="font-semibold">{activeEmulator.emulatorName}</span>
                {isReady ? (
                  <span className="text-emerald-300/80 ml-2">
                    Ready ({activeEmulator.version}) · Folder:{' '}
                    <code className="font-mono text-[11px]">{romDirectories[activeEmulator.id]}</code>
                  </span>
                ) : activeEmulator.installed && isXboxMissingFiles ? (
                  <span className="text-amber-200/85 ml-2">
                    Installed, but missing required Xbox system files:{' '}
                    <code className="font-mono text-[11px]">{missingXboxFiles.join(', ')}</code>.
                  </span>
                ) : (
                  <span className="text-amber-200/85 ml-2">
                    Not installed yet. Install via Engine Setup to launch {activeEmulator.name} games.
                  </span>
                )}
              </div>
            </div>

            {!isReady && (
              <button
                type="button"
                data-nav-item
                onClick={() => onNavigate('setup')}
                className="px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5 hover:brightness-110 transition"
              >
                <Wrench className="h-3.5 w-3.5" />
                <span>{activeEmulator.installed ? 'Configure Xbox Files' : 'Install Emulator'}</span>
              </button>
            )}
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
        <div className="glass-panel rounded-3xl p-10 text-center space-y-3">
          <div className="h-14 w-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mx-auto text-slate-400">
            <FolderSearch className="h-7 w-7" />
          </div>
          <h3 className="text-lg font-bold text-white">No ROMs found in this view</h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
            Drop game files (
            <code className="text-slate-300">
              {selectedPlatform === 'all'
                ? '.iso, .chd, .bin/.cue, .rvz, .gcz, .a26, .xiso, .cso, .cci'
                : CATEGORIES.find((c) => c.id === selectedPlatform)?.extHint}
            </code>
            ) into your configured ROM folder and click <strong>Scan ROMs</strong>.
          </p>
          <div className="pt-2 flex items-center justify-center gap-3">
            <button
              type="button"
              data-nav-item
              onClick={() => onScanRoms()}
              className="px-4 py-2 rounded-xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-xs font-semibold hover:bg-cyan-500/30 transition"
            >
              Rescan All Folders
            </button>
            <button
              type="button"
              data-nav-item
              onClick={() => onNavigate('settings')}
              className="px-4 py-2 rounded-xl bg-white/10 text-slate-200 text-xs font-semibold hover:bg-white/15 transition"
            >
              Configure Folders
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
