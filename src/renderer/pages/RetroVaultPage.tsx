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
import { AnimatedHeading } from '../components/AnimatedHeading';
import { XboxIcon } from '../components/XboxIcon';
import { getMissingXboxFiles } from '../components/XboxSystemFilesCard';
import { uiAudio } from '../utils/uiAudio';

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
              className="console-btn pl-11 pr-4 py-2.5 rounded-2xl bg-[#07090e]/68 border border-white/14 text-base text-[#F4F7FB] placeholder:text-slate-500 focus:outline-none w-64"
            />
          </div>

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

      {/* Category Filter Pills */}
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
            initial={reduceMotion ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={reduceMotion ? { duration: 0 } : { duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
            className={`rounded-2xl px-4 py-3 border flex flex-wrap items-center justify-between gap-3 bg-[#090c14]/68 ${
              isReady
                ? 'border-emerald-400/25 text-slate-200'
                : 'border-amber-400/30 text-amber-100'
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
              className="px-4 py-2 rounded-xl bg-[#F4F7FB] text-slate-950 text-xs font-extrabold hover:bg-white transition"
            >
              Rescan All Folders
            </button>
            <button
              type="button"
              data-nav-item
              onClick={() => onNavigate('settings')}
              className="px-4 py-2 rounded-xl bg-white/[0.08] border border-white/15 text-slate-100 text-xs font-semibold hover:bg-white/[0.14] transition"
            >
              Configure Folders
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
