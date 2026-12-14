import React from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  Cpu,
  Disc,
  Film,
  Gamepad2,
  Play,
  Sparkles,
  Wrench,
} from 'lucide-react';
import {
  EmulatorInfo,
  GameRom,
  MediaFile,
  NavTab,
  SystemTelemetry,
} from '@shared/types';
import { GameCard } from '../components/GameCard';

interface HomePageProps {
  games: GameRom[];
  media: MediaFile[];
  emulators: EmulatorInfo[];
  telemetry: SystemTelemetry;
  onLaunchGame: (game: GameRom) => void;
  onOpenMedia: (item: MediaFile) => void;
  onNavigate: (tab: NavTab) => void;
}

function formatDuration(sec: number): string {
  if (!sec || sec <= 0) return '0:00';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const HomePage: React.FC<HomePageProps> = ({
  games,
  media,
  emulators,
  telemetry,
  onLaunchGame,
  onOpenMedia,
  onNavigate,
}) => {
  const recentGames = [...games]
    .sort((a, b) => {
      if (a.lastPlayed && b.lastPlayed) return b.lastPlayed.localeCompare(a.lastPlayed);
      if (a.lastPlayed) return -1;
      if (b.lastPlayed) return 1;
      return a.title.localeCompare(b.title);
    })
    .slice(0, 4);

  const continueMedia = [...media]
    .filter((m) => m.lastWatched || m.resumePositionSeconds > 0)
    .sort((a, b) => (b.lastWatched || '').localeCompare(a.lastWatched || ''))
    .slice(0, 3);

  const installedEmulators = emulators.filter((e) => e.installed).length;

  return (
    <div className="space-y-6 pb-8">
      {/* Hero Banner */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-panel rounded-3xl p-6 relative overflow-hidden"
      >
        <div
          className="absolute -right-24 -top-24 h-72 w-72 rounded-full blur-3xl opacity-30 pointer-events-none"
          style={{ background: 'var(--accent-primary)' }}
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs text-cyan-300 font-medium">
              <Sparkles className="h-3.5 w-3.5" />
              <span>4K Console &amp; Cinema Command Center</span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white">
              Welcome back to Reece&apos;s Player
            </h1>
            <p className="text-sm text-slate-300/90 leading-relaxed">
              Launch upscaled PS2, PS1, GameCube, and Atari classics, stream live portals with
              built-in ad shielding, or play local 4K HDR media with controller-first navigation.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              data-nav-item
              onClick={() => onNavigate('vault')}
              className="px-5 py-3 rounded-2xl font-semibold text-sm text-slate-950 flex items-center gap-2 shadow-glow transition hover:brightness-110"
              style={{
                background:
                  'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
              }}
            >
              <Gamepad2 className="h-4 w-4" />
              <span>Open Retro Vault</span>
            </button>
            <button
              type="button"
              data-nav-item
              onClick={() => onNavigate('cinema')}
              className="glass-pill px-5 py-3 rounded-2xl font-semibold text-sm text-white hover:border-cyan-400/50 flex items-center gap-2 transition"
            >
              <Film className="h-4 w-4 text-violet-300" />
              <span>4K Cinema &amp; Live</span>
            </button>
          </div>
        </div>
      </motion.section>

      {/* System Overview Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="glass-panel rounded-2xl p-4 flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-2xl bg-cyan-500/15 border border-cyan-400/25 flex items-center justify-center text-cyan-300">
            <Disc className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs text-slate-400">Indexed ROMs</div>
            <div className="text-xl font-bold text-white">{games.length}</div>
          </div>
        </div>

        <button
          type="button"
          data-nav-item
          onClick={() => onNavigate('setup')}
          className="glass-panel rounded-2xl p-4 flex items-center justify-between text-left hover:border-cyan-400/40 transition"
        >
          <div className="flex items-center gap-3.5">
            <div className="h-11 w-11 rounded-2xl bg-emerald-500/15 border border-emerald-400/25 flex items-center justify-center text-emerald-300">
              <Wrench className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs text-slate-400">Emulator Engines</div>
              <div className="text-xl font-bold text-white">
                {installedEmulators} / {emulators.length || 4} Ready
              </div>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-slate-500" />
        </button>

        <div className="glass-panel rounded-2xl p-4 flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-2xl bg-violet-500/15 border border-violet-400/25 flex items-center justify-center text-violet-300">
            <Cpu className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs text-slate-400">Processor ({telemetry.cpuCores} Threads)</div>
            <div className="text-sm font-semibold text-white truncate" title={telemetry.cpuModel}>
              {telemetry.cpuModel}
            </div>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-4 flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-2xl bg-amber-500/15 border border-amber-400/25 flex items-center justify-center text-amber-300">
            <Activity className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs text-slate-400">Host Environment</div>
            <div className="text-sm font-semibold text-white truncate" title={telemetry.osName}>
              {telemetry.osName}
            </div>
          </div>
        </div>
      </section>

      {/* Quick-Launch Recent Games */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Gamepad2 className="h-5 w-5 text-cyan-400" />
            <span>Quick-Launch Games</span>
          </h2>
          <button
            type="button"
            data-nav-item
            onClick={() => onNavigate('vault')}
            className="text-xs font-medium text-cyan-300 hover:text-cyan-200 flex items-center gap-1"
          >
            <span>Browse Vault</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {recentGames.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {recentGames.map((game) => (
              <GameCard key={game.id} game={game} onLaunch={onLaunchGame} compact />
            ))}
          </div>
        ) : (
          <div className="glass-panel rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <div className="text-sm font-semibold text-white">No ROMs scanned yet</div>
              <p className="text-xs text-slate-400 mt-1">
                Add your PS2, PS1, GameCube, or Atari ROMs into ./roms/ or configure custom
                folders in Settings, then scan your Retro Vault.
              </p>
            </div>
            <button
              type="button"
              data-nav-item
              onClick={() => onNavigate('vault')}
              className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white shrink-0 transition"
            >
              Go to Retro Vault
            </button>
          </div>
        )}
      </section>

      {/* Continue Watching Media */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Film className="h-5 w-5 text-violet-400" />
            <span>Continue Watching</span>
          </h2>
          <button
            type="button"
            data-nav-item
            onClick={() => onNavigate('cinema')}
            className="text-xs font-medium text-violet-300 hover:text-violet-200 flex items-center gap-1"
          >
            <span>Open 4K Cinema</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {continueMedia.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {continueMedia.map((item) => {
              const pct =
                item.durationSeconds > 0
                  ? Math.min(100, Math.round((item.resumePositionSeconds / item.durationSeconds) * 100))
                  : 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-nav-item
                  onClick={() => onOpenMedia(item)}
                  className="glass-panel rounded-2xl p-4 text-left hover:border-violet-400/50 transition group"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white truncate">{item.title}</div>
                      <div className="text-xs text-slate-400 mt-0.5 font-mono">
                        Resume at {formatDuration(item.resumePositionSeconds)}
                        {item.durationSeconds > 0 ? ` / ${formatDuration(item.durationSeconds)}` : ''}
                      </div>
                    </div>
                    <div className="h-9 w-9 rounded-full bg-violet-500/20 text-violet-300 flex items-center justify-center shrink-0 group-hover:bg-violet-500 group-hover:text-white transition">
                      <Play className="h-4 w-4 fill-current ml-0.5" />
                    </div>
                  </div>
                  <div className="mt-3 h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-violet-400 to-cyan-400"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="glass-panel rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <div className="text-sm font-semibold text-white">Your 4K Cinema queue is empty</div>
              <p className="text-xs text-slate-400 mt-1">
                Open local .mkv, .mp4, or .webm 4K videos or browse live streaming portals in 4K
                Cinema &amp; Live.
              </p>
            </div>
            <button
              type="button"
              data-nav-item
              onClick={() => onNavigate('cinema')}
              className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white shrink-0 transition"
            >
              Launch Cinema
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
