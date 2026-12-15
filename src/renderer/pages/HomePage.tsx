import React from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  Cpu,
  Disc,
  Film,
  Gamepad2,
  Globe,
  Play,
  Sparkles,
  Tv,
  Wrench,
} from 'lucide-react';
import {
  EmulatorInfo,
  GameRom,
  MediaFile,
  NavTab,
  StreamBookmark,
  SystemTelemetry,
} from '@shared/types';
import { GameCard } from '../components/GameCard';
import { getCoverImageUrl } from '../utils/coverArt';
import { uiAudio } from '../utils/uiAudio';

interface HomePageProps {
  games: GameRom[];
  media: MediaFile[];
  emulators: EmulatorInfo[];
  bookmarks: StreamBookmark[];
  telemetry: SystemTelemetry;
  classicUiMode: boolean;
  reduceMotion?: boolean;
  onLaunchGame: (game: GameRom) => void;
  onOpenMedia: (item: MediaFile) => void;
  onOpenStreamUrl: (url: string) => void;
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

function BrandTileGlyph({ iconKey, name }: { iconKey?: StreamBookmark['iconKey']; name: string }) {
  switch (iconKey) {
    case 'netflix':
      return (
        <svg viewBox="0 0 36 36" className="h-7 w-7">
          <path fill="#e50914" d="M8 4h6l8 20V4h6v28h-6l-8-20v20H8z" />
        </svg>
      );
    case 'youtube':
      return (
        <svg viewBox="0 0 36 36" className="h-7 w-7">
          <rect x="3" y="8" width="30" height="20" rx="6" fill="#ef4444" />
          <polygon points="15,13 24,18 15,23" fill="#ffffff" />
        </svg>
      );
    case 'prime':
      return (
        <svg viewBox="0 0 36 36" className="h-7 w-7">
          <circle cx="18" cy="18" r="14" fill="#00a8e1" fillOpacity="0.22" stroke="#00a8e1" strokeWidth="2" />
          <path d="M10 21c5 4 11 4 16 0" stroke="#38bdf8" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <polygon points="15,11 23,16 15,20" fill="#ffffff" />
        </svg>
      );
    case 'disney':
      return (
        <svg viewBox="0 0 36 36" className="h-7 w-7">
          <path d="M6 21c6-9 18-9 24 0" fill="none" stroke="#60a5fa" strokeWidth="2.5" strokeLinecap="round" />
          <text x="18" y="25" textAnchor="middle" fill="#e0f2fe" fontSize="13" fontWeight="800" fontFamily="Segoe UI, sans-serif">
            D+
          </text>
        </svg>
      );
    case 'twitch':
      return (
        <svg viewBox="0 0 36 36" className="h-7 w-7">
          <path fill="#a855f7" d="M6 5h24v16l-6 6h-5l-4 4v-4H6z" />
          <rect x="14" y="11" width="3" height="8" fill="#ffffff" />
          <rect x="21" y="11" width="3" height="8" fill="#ffffff" />
        </svg>
      );
    default:
      return (
        <div className="h-7 w-7 rounded-xl bg-white/10 flex items-center justify-center text-xs font-extrabold text-cyan-200">
          {name.slice(0, 2).toUpperCase()}
        </div>
      );
  }
}

export const HomePage: React.FC<HomePageProps> = ({
  games,
  media,
  emulators,
  bookmarks,
  telemetry,
  classicUiMode,
  reduceMotion = false,
  onLaunchGame,
  onOpenMedia,
  onOpenStreamUrl,
  onNavigate,
}) => {
  const skipMotion = classicUiMode || reduceMotion;
  const recentGames = [...games]
    .sort((a, b) => {
      if (a.lastPlayed && b.lastPlayed) return b.lastPlayed.localeCompare(a.lastPlayed);
      if (a.lastPlayed) return -1;
      if (b.lastPlayed) return 1;
      return a.title.localeCompare(b.title);
    })
    .slice(0, 6);

  const recentMedia = [...media]
    .filter((m) => m.lastWatched || m.resumePositionSeconds > 0)
    .sort((a, b) => (b.lastWatched || '').localeCompare(a.lastWatched || ''))
    .slice(0, 4);

  const installedEmulators = emulators.filter((e) => e.installed).length;
  const homeStreamTiles = bookmarks.filter((b) => b.showOnHome !== false);
  const libraryHighlights = [...games]
    .sort((a, b) => a.title.localeCompare(b.title))
    .slice(0, 8);

  // Classic Dashboard Layout Toggle
  if (classicUiMode) {
    return (
      <div className="space-y-6 pb-8">
        <section className="glass-panel rounded-3xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs text-cyan-300 font-medium">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Classic Dashboard Mode</span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white">
              Welcome back to Reece&apos;s Player
            </h1>
            <p className="text-sm text-slate-300/90 leading-relaxed">
              Launch upscaled PS2, PS1, GameCube, Atari 2600, and Original Xbox classics, stream
              live portals, or play local 4K media.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              data-nav-item
              onClick={() => onNavigate('vault')}
              className="px-5 py-3 rounded-2xl font-semibold text-sm text-slate-950 flex items-center gap-2"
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
              onClick={() => onNavigate('media')}
              className="glass-pill px-5 py-3 rounded-2xl font-semibold text-sm text-white flex items-center gap-2"
            >
              <Film className="h-4 w-4 text-violet-300" />
              <span>Media Player</span>
            </button>
          </div>
        </section>

        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="glass-panel rounded-2xl p-4 flex items-center gap-3.5">
            <Disc className="h-6 w-6 text-cyan-300" />
            <div>
              <div className="text-xs text-slate-400">Indexed ROMs</div>
              <div className="text-xl font-bold text-white">{games.length}</div>
            </div>
          </div>
          <button
            type="button"
            data-nav-item
            onClick={() => onNavigate('setup')}
            className="glass-panel rounded-2xl p-4 flex items-center justify-between text-left"
          >
            <div className="flex items-center gap-3.5">
              <Wrench className="h-6 w-6 text-emerald-300" />
              <div>
                <div className="text-xs text-slate-400">Emulator Engines</div>
                <div className="text-xl font-bold text-white">
                  {installedEmulators} / {emulators.length || 5} Ready
                </div>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-slate-500" />
          </button>
          <div className="glass-panel rounded-2xl p-4 flex items-center gap-3.5">
            <Cpu className="h-6 w-6 text-violet-300" />
            <div className="min-w-0">
              <div className="text-xs text-slate-400">Processor</div>
              <div className="text-sm font-semibold text-white truncate">{telemetry.cpuModel}</div>
            </div>
          </div>
          <div className="glass-panel rounded-2xl p-4 flex items-center gap-3.5">
            <Activity className="h-6 w-6 text-amber-300" />
            <div className="min-w-0">
              <div className="text-xs text-slate-400">OS</div>
              <div className="text-sm font-semibold text-white truncate">{telemetry.osName}</div>
            </div>
          </div>
        </section>

        {recentGames.length > 0 && (
          <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {recentGames.slice(0, 4).map((game) => (
              <GameCard
                key={game.id}
                game={game}
                onLaunch={onLaunchGame}
                compact
                reduceMotion
              />
            ))}
          </section>
        )}
      </div>
    );
  }

  // v0.0.3 Xbox-Style TV-Optimized Glassy Dashboard
  const heroGame = recentGames[0] || null;
  const heroMedia = !heroGame && recentMedia[0] ? recentMedia[0] : recentMedia[0] || null;
  const showHeroAsMedia = Boolean(
    heroMedia &&
      (!heroGame?.lastPlayed ||
        (heroMedia.lastWatched && heroMedia.lastWatched > (heroGame?.lastPlayed || '')))
  );

  return (
    <div className="space-y-6 pb-8">
      {/* Row 1: Xbox-Style Hero Spotlight + Quick Summary */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <motion.div
          whileHover={skipMotion ? undefined : { y: -2 }}
          transition={skipMotion ? { duration: 0 } : { type: 'spring', stiffness: 320, damping: 24 }}
          className="xl:col-span-8 glass-panel rounded-3xl p-6 relative overflow-hidden flex flex-col justify-between min-h-[220px]"
        >
          <div
            className="absolute -right-20 -top-20 h-72 w-72 rounded-full blur-3xl opacity-30 pointer-events-none"
            style={{ background: 'var(--accent-primary)' }}
          />

          {showHeroAsMedia && heroMedia ? (
            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6 h-full">
              <div className="space-y-2 max-w-xl">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-500/20 border border-violet-400/35 text-xs font-semibold text-violet-200">
                  <Film className="h-3.5 w-3.5" />
                  <span>Continue Watching</span>
                </span>
                <h1 className="text-3xl font-extrabold text-white tracking-tight truncate">
                  {heroMedia.title}
                </h1>
                <p className="text-xs text-slate-300 font-mono">
                  Resume at {formatDuration(heroMedia.resumePositionSeconds)}
                  {heroMedia.durationSeconds > 0
                    ? ` / ${formatDuration(heroMedia.durationSeconds)}`
                    : ''}
                </p>
              </div>
              <button
                type="button"
                data-nav-item
                onClick={() => {
                  uiAudio.playSelectChord();
                  onOpenMedia(heroMedia);
                }}
                className="px-6 py-3.5 rounded-2xl font-bold text-sm text-slate-950 flex items-center gap-2 shadow-glow shrink-0 hover:brightness-110 transition"
                style={{
                  background:
                    'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
                }}
              >
                <Play className="h-4.5 w-4.5 fill-current" />
                <span>Resume Playback</span>
              </button>
            </div>
          ) : heroGame ? (
            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6 h-full">
              <div className="flex items-center gap-5 min-w-0">
                <img
                  src={getCoverImageUrl(heroGame.coverPath, heroGame.title, heroGame.platform)}
                  alt={heroGame.title}
                  className="h-36 w-28 rounded-2xl object-cover border border-white/15 shadow-xl shrink-0"
                />
                <div className="space-y-2 min-w-0">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/20 border border-cyan-400/35 text-xs font-semibold text-cyan-200">
                    <Gamepad2 className="h-3.5 w-3.5" />
                    <span>
                      {heroGame.lastPlayed ? 'Jump Back In' : 'Featured in Vault'} ·{' '}
                      {heroGame.platform === 'xbox'
                        ? 'ORIGINAL XBOX'
                        : heroGame.platform.toUpperCase()}
                    </span>
                  </span>
                  <h1 className="text-2xl lg:text-3xl font-extrabold text-white tracking-tight truncate">
                    {heroGame.title}
                  </h1>
                  <p className="text-xs text-slate-300">
                    Full XInput &amp; 3rd-Party Controller Ready · {heroGame.playCount} launches
                  </p>
                </div>
              </div>
              <button
                type="button"
                data-nav-item
                onClick={() => {
                  uiAudio.playSelectChord();
                  onLaunchGame(heroGame);
                }}
                className="px-6 py-3.5 rounded-2xl font-bold text-sm text-slate-950 flex items-center gap-2 shadow-glow shrink-0 hover:brightness-110 transition"
                style={{
                  background:
                    'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
                }}
              >
                <Play className="h-4.5 w-4.5 fill-current" />
                <span>Play Now</span>
              </button>
            </div>
          ) : (
            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6 h-full">
              <div className="space-y-2 max-w-xl">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-cyan-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>4K Living-Room Console Hub</span>
                </span>
                <h1 className="text-3xl font-extrabold text-white tracking-tight">
                  Reece&apos;s Player
                </h1>
                <p className="text-sm text-slate-300/90 leading-relaxed">
                  Scan your PS2, PS1, GameCube, Atari 2600, or Original Xbox ROMs, launch any 4K
                  MKV/MP4 video, or jump straight into fullscreen streaming portals below.
                </p>
              </div>
              <button
                type="button"
                data-nav-item
                onClick={() => onNavigate('setup')}
                className="px-5 py-3 rounded-2xl font-bold text-sm text-slate-950 flex items-center gap-2 shadow-glow shrink-0"
                style={{
                  background:
                    'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
                }}
              >
                <Wrench className="h-4 w-4" />
                <span>Setup Engines</span>
              </button>
            </div>
          )}
        </motion.div>

        {/* Right Spotlight Stats Tiles */}
        <div className="xl:col-span-4 grid grid-cols-2 xl:grid-cols-1 gap-4">
          <button
            type="button"
            data-nav-item
            onClick={() => onNavigate('vault')}
            className="glass-panel rounded-3xl p-5 flex items-center justify-between text-left hover:border-cyan-400/50 transition group"
          >
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-2xl bg-cyan-500/20 border border-cyan-400/35 flex items-center justify-center text-cyan-300">
                <Gamepad2 className="h-6 w-6" />
              </div>
              <div>
                <div className="text-xs text-slate-400">Retro Vault Library</div>
                <div className="text-xl font-extrabold text-white">{games.length} Titles</div>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-slate-500 group-hover:text-cyan-300 transition" />
          </button>

          <button
            type="button"
            data-nav-item
            onClick={() => onNavigate('setup')}
            className="glass-panel rounded-3xl p-5 flex items-center justify-between text-left hover:border-emerald-400/50 transition group"
          >
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/35 flex items-center justify-center text-emerald-300">
                <Wrench className="h-6 w-6" />
              </div>
              <div>
                <div className="text-xs text-slate-400">Engines &amp; Pad Config</div>
                <div className="text-xl font-extrabold text-white">
                  {installedEmulators} / {emulators.length || 5} Ready
                </div>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-slate-500 group-hover:text-emerald-300 transition" />
          </button>
        </div>
      </section>

      {/* Row 2: Quick-Launch Apps & Streaming Tiles (TV Grid) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
            <Tv className="h-4 w-4 text-cyan-400" />
            <span>Apps &amp; Streaming Portals</span>
          </h2>
          <button
            type="button"
            data-nav-item
            onClick={() => onNavigate('settings')}
            className="text-sm text-slate-400 hover:text-cyan-300 transition"
          >
            Customize Tiles
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 2xl:grid-cols-7 gap-3.5">
          {/* Core App Tile: Media Player */}
          <motion.button
            type="button"
            data-nav-item
            whileHover={skipMotion ? undefined : { y: -4, scale: 1.03 }}
            whileTap={skipMotion ? undefined : { scale: 0.97 }}
            onClick={() => {
              uiAudio.playSelectChord();
              onNavigate('media');
            }}
            className="glass-panel rounded-2xl p-4 text-left border border-white/10 hover:border-cyan-400/60 transition flex flex-col justify-between h-32 relative overflow-hidden group"
          >
            <div className="h-10 w-10 rounded-xl bg-cyan-500/20 border border-cyan-400/35 flex items-center justify-center text-cyan-300">
              <Film className="h-5 w-5" />
            </div>
            <div>
              <div className="text-base font-bold text-white">Media Player</div>
              <div className="text-xs text-slate-400">4K Local MKV/MP4</div>
            </div>
          </motion.button>

          {/* Core App Tile: Stream Portal */}
          <motion.button
            type="button"
            data-nav-item
            whileHover={skipMotion ? undefined : { y: -4, scale: 1.03 }}
            whileTap={skipMotion ? undefined : { scale: 0.97 }}
            onClick={() => {
              uiAudio.playSelectChord();
              onNavigate('stream');
            }}
            className="glass-panel rounded-2xl p-4 text-left border border-white/10 hover:border-violet-400/60 transition flex flex-col justify-between h-32 relative overflow-hidden"
          >
            <div className="h-10 w-10 rounded-xl bg-violet-500/20 border border-violet-400/35 flex items-center justify-center text-violet-300">
              <Globe className="h-5 w-5" />
            </div>
            <div>
              <div className="text-base font-bold text-white">Stream Portal</div>
              <div className="text-xs text-slate-400">Ad-Shield Browser</div>
            </div>
          </motion.button>

          {/* Core App Tile: Retro Vault */}
          <motion.button
            type="button"
            data-nav-item
            whileHover={skipMotion ? undefined : { y: -4, scale: 1.03 }}
            whileTap={skipMotion ? undefined : { scale: 0.97 }}
            onClick={() => {
              uiAudio.playSelectChord();
              onNavigate('vault');
            }}
            className="glass-panel rounded-2xl p-4 text-left border border-white/10 hover:border-emerald-400/60 transition flex flex-col justify-between h-32 relative overflow-hidden"
          >
            <div className="h-10 w-10 rounded-xl bg-emerald-500/20 border border-emerald-400/35 flex items-center justify-center text-emerald-300">
              <Gamepad2 className="h-5 w-5" />
            </div>
            <div>
              <div className="text-base font-bold text-white">Retro Vault</div>
              <div className="text-xs text-slate-400">PS2 · PS1 · GC · XBOX · Atari</div>
            </div>
          </motion.button>

          {/* Streaming Tiles (Netflix, YouTube, Prime Video, Disney+, Twitch, Custom) */}
          {homeStreamTiles.map((tile) => (
            <motion.button
              key={tile.id}
              type="button"
              data-nav-item
              whileHover={skipMotion ? undefined : { y: -4, scale: 1.03 }}
              whileTap={skipMotion ? undefined : { scale: 0.97 }}
              onClick={() => {
                uiAudio.playSelectChord();
                onOpenStreamUrl(tile.url);
              }}
              className="glass-panel rounded-2xl p-4 text-left border border-white/10 hover:border-white/40 transition flex flex-col justify-between h-32 relative overflow-hidden group"
            >
              <div
                className="absolute -right-6 -top-6 h-20 w-20 rounded-full blur-2xl opacity-20 group-hover:opacity-45 transition-opacity pointer-events-none"
                style={{ backgroundColor: tile.accentColor }}
              />
              <BrandTileGlyph iconKey={tile.iconKey} name={tile.name} />
              <div>
                <div className="text-base font-bold text-white truncate">{tile.name}</div>
                <div className="text-xs text-slate-400 truncate">{tile.category}</div>
              </div>
            </motion.button>
          ))}
        </div>
      </section>

      {/* Row 3: Recent Games & Recent Local Videos */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
            <Disc className="h-4 w-4 text-violet-400" />
            <span>Recent Games &amp; Local Videos</span>
          </h2>
          {games.length > 0 && (
            <button
              type="button"
              data-nav-item
              onClick={() => onNavigate('vault')}
              className="text-sm text-cyan-300 hover:text-cyan-200 transition flex items-center gap-1"
            >
              <span>Explore All {games.length} Titles</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {recentGames.length === 0 && recentMedia.length === 0 ? (
          <div className="glass-panel rounded-2xl p-5 flex items-center justify-between gap-4">
            <div className="text-xs text-slate-400">
              Your recent games and local 4K videos will appear here once you scan your ROM or
              Media folders.
            </div>
            <button
              type="button"
              data-nav-item
              onClick={() => onNavigate('vault')}
              className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white shrink-0"
            >
              Scan Retro Vault
            </button>
          </div>
        ) : (
          <div className="flex gap-4 overflow-x-auto pb-2">
            {recentGames.map((game) => (
              <div key={game.id} className="w-52 shrink-0">
                <GameCard game={game} onLaunch={onLaunchGame} compact reduceMotion={skipMotion} />
              </div>
            ))}

            {recentMedia.map((item) => {
              const pct =
                item.durationSeconds > 0
                  ? Math.min(100, Math.round((item.resumePositionSeconds / item.durationSeconds) * 100))
                  : 0;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  data-nav-item
                  whileHover={skipMotion ? undefined : { y: -4, scale: 1.02 }}
                  onClick={() => {
                    uiAudio.playSelectChord();
                    onOpenMedia(item);
                  }}
                  className="w-64 shrink-0 glass-panel rounded-2xl p-4 text-left border border-white/10 hover:border-violet-400/50 transition flex flex-col justify-between"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="h-9 w-9 rounded-xl bg-violet-500/20 text-violet-300 flex items-center justify-center shrink-0">
                      <Film className="h-4.5 w-4.5" />
                    </div>
                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-white/5 text-slate-300">
                      {item.extension.replace('.', '')}
                    </span>
                  </div>
                  <div className="mt-3">
                    <div className="text-xs font-bold text-white truncate">{item.title}</div>
                    <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                      {formatDuration(item.resumePositionSeconds)}
                      {item.durationSeconds > 0 ? ` / ${formatDuration(item.durationSeconds)}` : ''}
                    </div>
                    <div className="mt-2 h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-violet-400 to-cyan-400"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </div>
        )}
      </section>

      {/* Row 4: Dense collection row */}
      {libraryHighlights.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
              <Gamepad2 className="h-4 w-4 text-emerald-400" />
              <span>Your Collection</span>
            </h2>
            <span className="text-sm text-slate-400">{games.length} titles ready</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 xl:grid-cols-8 gap-3">
            {libraryHighlights.map((game) => (
              <GameCard key={game.id} game={game} onLaunch={onLaunchGame} compact reduceMotion={skipMotion} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
