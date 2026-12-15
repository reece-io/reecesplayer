import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Clock,
  Cpu,
  Disc,
  Film,
  Gamepad2,
  Globe,
  Sparkles,
  Tv,
  Wrench,
} from 'lucide-react';
import {
  ConsolePlatform,
  EmulatorInfo,
  GameRom,
  MediaFile,
  NavTab,
  StreamBookmark,
  SystemTelemetry,
} from '@shared/types';
import { GameCard } from '../components/GameCard';
import { HeroItem, HeroStage, HeroTone } from '../components/HeroStage';
import { ContentRail, RailTileItem } from '../components/ContentRail';
import { getCoverImageUrl } from '../utils/coverArt';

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
  onAmbientColorChange?: (color: string | null) => void;
}

const PLATFORM_META: Record<
  ConsolePlatform,
  { label: string; short: string; tone: HeroTone; accent: string }
> = {
  ps2: { label: 'PlayStation 2', short: 'PS2', tone: 'cyan', accent: '#38bdf8' },
  ps1: { label: 'PlayStation 1', short: 'PS1', tone: 'violet', accent: '#a855f7' },
  gamecube: { label: 'GameCube / Wii', short: 'GC / WII', tone: 'violet', accent: '#818cf8' },
  atari: { label: 'Atari 2600', short: 'ATARI 2600', tone: 'amber', accent: '#f59e0b' },
  xbox: { label: 'Original Xbox', short: 'XBOX', tone: 'emerald', accent: '#22c55e' },
};

function formatDuration(sec: number): string {
  if (!sec || sec <= 0) return '0:00';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function formatSize(bytes: number): string {
  if (!bytes) return '';
  const mb = bytes / (1024 * 1024);
  if (mb >= 1024) return `${(mb / 1024).toFixed(1)} GB`;
  return `${mb.toFixed(0)} MB`;
}

function BrandTileGlyph({ iconKey, name }: { iconKey?: StreamBookmark['iconKey']; name: string }) {
  switch (iconKey) {
    case 'netflix':
      return (
        <svg viewBox="0 0 36 36" className="h-6 w-6">
          <path fill="#e50914" d="M8 4h6l8 20V4h6v28h-6l-8-20v20H8z" />
        </svg>
      );
    case 'youtube':
      return (
        <svg viewBox="0 0 36 36" className="h-6 w-6">
          <rect x="3" y="8" width="30" height="20" rx="6" fill="#ef4444" />
          <polygon points="15,13 24,18 15,23" fill="#ffffff" />
        </svg>
      );
    case 'prime':
      return (
        <svg viewBox="0 0 36 36" className="h-6 w-6">
          <circle
            cx="18"
            cy="18"
            r="14"
            fill="#00a8e1"
            fillOpacity="0.22"
            stroke="#00a8e1"
            strokeWidth="2"
          />
          <path
            d="M10 21c5 4 11 4 16 0"
            stroke="#38bdf8"
            strokeWidth="2.5"
            fill="none"
            strokeLinecap="round"
          />
          <polygon points="15,11 23,16 15,20" fill="#ffffff" />
        </svg>
      );
    case 'disney':
      return (
        <svg viewBox="0 0 36 36" className="h-6 w-6">
          <path
            d="M6 21c6-9 18-9 24 0"
            fill="none"
            stroke="#60a5fa"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <text
            x="18"
            y="25"
            textAnchor="middle"
            fill="#e0f2fe"
            fontSize="13"
            fontWeight="800"
            fontFamily="Segoe UI, sans-serif"
          >
            D+
          </text>
        </svg>
      );
    case 'twitch':
      return (
        <svg viewBox="0 0 36 36" className="h-6 w-6">
          <path fill="#a855f7" d="M6 5h24v16l-6 6h-5l-4 4v-4H6z" />
          <rect x="14" y="11" width="3" height="8" fill="#ffffff" />
          <rect x="21" y="11" width="3" height="8" fill="#ffffff" />
        </svg>
      );
    default:
      return (
        <span className="text-xs font-extrabold text-cyan-200">
          {name.slice(0, 2).toUpperCase()}
        </span>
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
  onAmbientColorChange,
}) => {
  const skipMotion = classicUiMode || reduceMotion;

  const recentGames = useMemo(
    () =>
      [...games]
        .sort((a, b) => {
          if (a.lastPlayed && b.lastPlayed) return b.lastPlayed.localeCompare(a.lastPlayed);
          if (a.lastPlayed) return -1;
          if (b.lastPlayed) return 1;
          return a.title.localeCompare(b.title);
        })
        .slice(0, 10),
    [games]
  );

  const recentMedia = useMemo(
    () =>
      [...media]
        .filter((m) => m.lastWatched || m.resumePositionSeconds > 0)
        .sort((a, b) => (b.lastWatched || '').localeCompare(a.lastWatched || ''))
        .slice(0, 8),
    [media]
  );

  const installedEmulators = emulators.filter((e) => e.installed).length;
  const homeStreamTiles = useMemo(
    () => bookmarks.filter((b) => b.showOnHome !== false),
    [bookmarks]
  );

  // Build HeroItem lookup map so focusing any tile across any rail smoothly updates HeroStage
  const {
    defaultHero,
    heroMap,
    continueRailItems,
    retroRailItems,
    mediaRailItems,
    portalRailItems,
    actionMap,
  } = useMemo(() => {
    const heroes = new Map<string, HeroItem>();
    const actions = new Map<string, () => void>();

    const makeGameHero = (game: GameRom, idPrefix: string): HeroItem => {
      const pm = PLATFORM_META[game.platform];
      const cover = getCoverImageUrl(game.coverPath, game.title, game.platform);
      const pills = [
        game.extension.replace('.', '').toUpperCase(),
        ...(game.playTimeMinutes > 0
          ? [`${game.playTimeMinutes}m played`]
          : game.sizeBytes > 0
          ? [formatSize(game.sizeBytes)]
          : []),
        ...(game.playCount > 0 ? [`${game.playCount} launches`] : ['Ready']),
      ];
      return {
        id: `${idPrefix}:${game.id}`,
        title: game.title,
        badge: pm.label,
        badgeTone: pm.tone,
        metaPills: pills,
        description: `Launch ${game.title} in ${pm.label} with portable controller profiles and fullscreen living-room output.`,
        artworkUrl: cover,
        artworkAspect: game.platform === 'atari' ? 'wide' : 'poster',
        accentColor: pm.accent,
        primaryLabel: game.lastPlayed ? 'Resume Game' : 'Play Now',
        onPrimaryAction: () => onLaunchGame(game),
        secondaryLabel: 'Retro Vault',
        onSecondaryAction: () => onNavigate('vault'),
      };
    };

    const makeMediaHero = (item: MediaFile, idPrefix: string): HeroItem => {
      const resumeText =
        item.resumePositionSeconds > 3
          ? `Resume at ${formatDuration(item.resumePositionSeconds)}`
          : 'Start from beginning';
      const pills = [
        item.extension.replace('.', '').toUpperCase(),
        ...(item.durationSeconds > 0 ? [formatDuration(item.durationSeconds)] : []),
        ...(item.sizeBytes > 0 ? [formatSize(item.sizeBytes)] : []),
      ];
      return {
        id: `${idPrefix}:${item.id}`,
        title: item.title,
        badge: '4K Local Media',
        badgeTone: 'violet',
        metaPills: pills,
        description: `${resumeText}. Plays locally with FFmpeg/hardware transcoding, ASS/SRT/VTT subtitles, and optional native mpv HDR.`,
        artworkUrl: null,
        accentColor: '#a855f7',
        primaryLabel: item.resumePositionSeconds > 3 ? 'Resume Playback' : 'Play Video',
        onPrimaryAction: () => onOpenMedia(item),
        secondaryLabel: '4K Media Library',
        onSecondaryAction: () => onNavigate('media'),
      };
    };

    // 1. Continue Playing & Watching Rail (16:9 widescreen)
    const continueItems: RailTileItem[] = [];
    for (const m of recentMedia) {
      const id = `cont-media:${m.id}`;
      const pct =
        m.durationSeconds > 0
          ? Math.min(100, Math.round((m.resumePositionSeconds / m.durationSeconds) * 100))
          : 0;
      heroes.set(id, makeMediaHero(m, 'cont-media'));
      actions.set(id, () => onOpenMedia(m));
      continueItems.push({
        id,
        title: m.title,
        subtitle:
          m.resumePositionSeconds > 3
            ? `Resume ${formatDuration(m.resumePositionSeconds)}`
            : 'Recently watched',
        badge: '4K MEDIA',
        badgeTone: 'violet',
        accentColor: '#a855f7',
        progressPercent: pct,
        footerRight: m.extension.replace('.', '').toUpperCase(),
      });
    }

    for (const g of recentGames.filter((x) => Boolean(x.lastPlayed)).slice(0, 6)) {
      const id = `cont-game:${g.id}`;
      const pm = PLATFORM_META[g.platform];
      heroes.set(id, makeGameHero(g, 'cont-game'));
      actions.set(id, () => onLaunchGame(g));
      continueItems.push({
        id,
        title: g.title,
        subtitle: g.playTimeMinutes > 0 ? `${g.playTimeMinutes}m played` : `${g.playCount} launches`,
        badge: pm.short,
        badgeTone: pm.tone,
        artworkUrl: getCoverImageUrl(g.coverPath, g.title, g.platform),
        accentColor: pm.accent,
        footerRight: g.extension.replace('.', '').toUpperCase(),
        isGameCover: true,
      });
    }

    // Fallback quick-start tiles if nothing has been played/watched yet
    if (continueItems.length === 0) {
      const quickStart: Array<{ tile: RailTileItem; hero: HeroItem; run: () => void }> = [
        {
          tile: {
            id: 'quick:vault',
            title: 'Scan Retro Vault',
            subtitle: `${games.length} indexed across 5 consoles`,
            badge: 'RETRO VAULT',
            badgeTone: 'emerald',
            glyph: <Gamepad2 className="h-5 w-5 text-slate-200" />,
            accentColor: '#10b981',
          },
          hero: {
            id: 'quick:vault',
            title: 'Retro Vault',
            badge: '5 Consoles Ready',
            badgeTone: 'emerald',
            metaPills: [`${games.length} Titles`, `${installedEmulators}/${emulators.length || 5} Engines`],
            description:
              'Launch upscaled PS2, PS1, GameCube/Wii, Atari 2600, and Original Xbox classics with automatic portable controller bindings.',
            accentColor: '#10b981',
            primaryLabel: 'Open Retro Vault',
            onPrimaryAction: () => onNavigate('vault'),
            secondaryLabel: 'Engine Setup',
            onSecondaryAction: () => onNavigate('setup'),
          },
          run: () => onNavigate('vault'),
        },
        {
          tile: {
            id: 'quick:media',
            title: '4K Local Cinema',
            subtitle: `${media.length} local video files`,
            badge: '4K MEDIA',
            badgeTone: 'cyan',
            glyph: <Film className="h-5 w-5 text-slate-200" />,
            accentColor: '#22d3ee',
          },
          hero: {
            id: 'quick:media',
            title: '4K Media Player',
            badge: 'Universal Local Engine',
            badgeTone: 'cyan',
            metaPills: [`${media.length} Videos`, 'MKV · MP4 · ASS/SRT', 'FFmpeg + mpv'],
            description:
              'Stream local 4K movies and shows with seek previews, multi-track audio, ASS/SRT/VTT subtitles, and optional native mpv HDR.',
            accentColor: '#22d3ee',
            primaryLabel: 'Open Media Player',
            onPrimaryAction: () => onNavigate('media'),
          },
          run: () => onNavigate('media'),
        },
        {
          tile: {
            id: 'quick:setup',
            title: 'Engine Setup & BIOS',
            subtitle: `${installedEmulators} / ${emulators.length || 5} emulators ready`,
            badge: 'SYSTEM',
            badgeTone: 'amber',
            glyph: <Wrench className="h-5 w-5 text-slate-200" />,
            accentColor: '#f59e0b',
          },
          hero: {
            id: 'quick:setup',
            title: 'Engine Setup & Dependencies',
            badge: 'Portable Runtimes',
            badgeTone: 'amber',
            metaPills: [`${installedEmulators}/${emulators.length || 5} Installed`, 'SDL GameControllerDB'],
            description:
              'Install and update PCSX2, DuckStation, Dolphin, Stella, xemu, FFmpeg, mpv, and Xbox/PlayStation BIOS paths in one place.',
            accentColor: '#f59e0b',
            primaryLabel: 'Open Engine Setup',
            onPrimaryAction: () => onNavigate('setup'),
          },
          run: () => onNavigate('setup'),
        },
      ];

      for (const entry of quickStart) {
        heroes.set(entry.tile.id, entry.hero);
        actions.set(entry.tile.id, entry.run);
        continueItems.push(entry.tile);
      }
    }

    // 2. Retro Consoles & Games Rail (2:3 poster tiles)
    const retroItems: RailTileItem[] = [];
    for (const g of recentGames) {
      const id = `retro:${g.id}`;
      const pm = PLATFORM_META[g.platform];
      heroes.set(id, makeGameHero(g, 'retro'));
      actions.set(id, () => onLaunchGame(g));
      retroItems.push({
        id,
        title: g.title,
        subtitle: pm.label,
        badge: pm.short,
        badgeTone: pm.tone,
        artworkUrl: getCoverImageUrl(g.coverPath, g.title, g.platform),
        accentColor: pm.accent,
        footerRight: g.extension.replace('.', '').toUpperCase(),
        isGameCover: true,
      });
    }

    if (retroItems.length === 0) {
      for (const emu of emulators) {
        const id = `console:${emu.id}`;
        const pm = PLATFORM_META[emu.id];
        heroes.set(id, {
          id,
          title: emu.name,
          badge: emu.installed ? 'Engine Installed' : 'Setup Required',
          badgeTone: emu.installed ? 'emerald' : 'amber',
          metaPills: [emu.emulatorName, ...emu.supportedExtensions.slice(0, 3)],
          description: emu.description,
          accentColor: pm.accent,
          primaryLabel: emu.installed ? 'Scan ROMs' : 'Install Engine',
          onPrimaryAction: () => onNavigate(emu.installed ? 'vault' : 'setup'),
        });
        actions.set(id, () => onNavigate(emu.installed ? 'vault' : 'setup'));
        retroItems.push({
          id,
          title: emu.name,
          subtitle: emu.emulatorName,
          badge: emu.installed ? 'READY' : 'SETUP',
          badgeTone: emu.installed ? 'emerald' : 'amber',
          accentColor: pm.accent,
          glyph: <Gamepad2 className="h-5 w-5 text-slate-200" />,
        });
      }
    }

    // 3. 4K Local Media Rail (16:9 widescreen tiles)
    const mediaItems: RailTileItem[] = [];
    for (const m of media.slice(0, 12)) {
      const id = `media:${m.id}`;
      const pct =
        m.durationSeconds > 0
          ? Math.min(100, Math.round((m.resumePositionSeconds / m.durationSeconds) * 100))
          : 0;
      heroes.set(id, makeMediaHero(m, 'media'));
      actions.set(id, () => onOpenMedia(m));
      mediaItems.push({
        id,
        title: m.title,
        subtitle:
          m.resumePositionSeconds > 3
            ? `Resume ${formatDuration(m.resumePositionSeconds)}`
            : formatSize(m.sizeBytes) || 'Local video',
        badge: m.extension.replace('.', '').toUpperCase(),
        badgeTone: 'violet',
        accentColor: '#a855f7',
        progressPercent: pct,
        footerRight: m.durationSeconds > 0 ? formatDuration(m.durationSeconds) : undefined,
      });
    }

    // 4. Streaming Portals & Core Hub Apps Rail (1:1 square tiles)
    const portalItems: RailTileItem[] = [];
    for (const bm of homeStreamTiles) {
      const id = `portal:${bm.id}`;
      heroes.set(id, {
        id,
        title: bm.name,
        badge: bm.preferTvUserAgent ? 'Smart TV Portal' : bm.category,
        badgeTone: bm.preferTvUserAgent ? 'rose' : 'cyan',
        metaPills: [bm.category, bm.preferTvUserAgent ? 'TV User-Agent' : 'Ad-Shield Browser'],
        description: `Open ${bm.name} inside the borderless Stream Portal with Ad Shield, OAuth popup handling, and gamepad virtual cursor.`,
        accentColor: bm.accentColor,
        primaryLabel: `Open ${bm.name}`,
        onPrimaryAction: () => onOpenStreamUrl(bm.url),
        secondaryLabel: 'All Portals',
        onSecondaryAction: () => onNavigate('stream'),
      });
      actions.set(id, () => onOpenStreamUrl(bm.url));
      portalItems.push({
        id,
        title: bm.name,
        subtitle: bm.category,
        glyph: <BrandTileGlyph iconKey={bm.iconKey} name={bm.name} />,
        accentColor: bm.accentColor,
      });
    }

    // Add Stream Portal & Media Player quick hub app tiles at end of app rail
    const coreHubApps: Array<{ tile: RailTileItem; hero: HeroItem; run: () => void }> = [
      {
        tile: {
          id: 'app:stream',
          title: 'Stream Portal',
          subtitle: 'Web & Ad Shield',
          glyph: <Globe className="h-5 w-5 text-slate-200" />,
          accentColor: '#a855f7',
        },
        hero: {
          id: 'app:stream',
          title: 'Stream Portal',
          badge: 'Living-Room Browser',
          badgeTone: 'violet',
          metaPills: ['Ad Shield', 'Smart TV UA', 'Virtual Cursor (R3)'],
          description:
            'Browse YouTube TV, Twitch, Pluto TV, Tubi, Plex, and custom web portals in borderless fullscreen with built-in ad & popup protection.',
          accentColor: '#a855f7',
          primaryLabel: 'Open Stream Portal',
          onPrimaryAction: () => onNavigate('stream'),
        },
        run: () => onNavigate('stream'),
      },
      {
        tile: {
          id: 'app:setup',
          title: 'Engine Setup',
          subtitle: `${installedEmulators}/${emulators.length || 5} Ready`,
          glyph: <Wrench className="h-5 w-5 text-slate-200" />,
          accentColor: '#10b981',
        },
        hero: {
          id: 'app:setup',
          title: 'Engine Setup & BIOS',
          badge: 'Portable Manager',
          badgeTone: 'emerald',
          metaPills: [`${installedEmulators}/${emulators.length || 5} Engines`, 'FFmpeg & mpv'],
          description:
            'Manage portable console emulators, Xbox & PlayStation BIOS files, Visual C++ runtime, and SDL controller profiles.',
          accentColor: '#10b981',
          primaryLabel: 'Open Engine Setup',
          onPrimaryAction: () => onNavigate('setup'),
        },
        run: () => onNavigate('setup'),
      },
    ];

    for (const appTile of coreHubApps) {
      heroes.set(appTile.tile.id, appTile.hero);
      actions.set(appTile.tile.id, appTile.run);
      portalItems.push(appTile.tile);
    }

    // Default Hero selection: newest Continue Watching / Played item, else first retro game, else welcome spotlight
    const firstId = continueItems[0]?.id ?? retroItems[0]?.id ?? portalItems[0]?.id;
    const fallbackHero: HeroItem = {
      id: 'welcome',
      title: "Reece's Player",
      badge: '4K Living-Room Hub',
      badgeTone: 'cyan',
      metaPills: [`${games.length} Games`, `${media.length} Videos`, `${installedEmulators}/${emulators.length || 5} Engines`],
      description:
        'Launch upscaled PS2, PS1, GameCube, Atari 2600, and Original Xbox games, play local 4K movies, or jump straight into fullscreen streaming portals.',
      accentColor: '#22d3ee',
      primaryLabel: 'Open Retro Vault',
      onPrimaryAction: () => onNavigate('vault'),
      secondaryLabel: 'Engine Setup',
      onSecondaryAction: () => onNavigate('setup'),
    };

    return {
      defaultHero: (firstId ? heroes.get(firstId) : null) ?? fallbackHero,
      heroMap: heroes,
      continueRailItems: continueItems,
      retroRailItems: retroItems,
      mediaRailItems: mediaItems,
      portalRailItems: portalItems,
      actionMap: actions,
    };
  }, [
    emulators,
    games,
    homeStreamTiles,
    installedEmulators,
    media,
    onLaunchGame,
    onNavigate,
    onOpenMedia,
    onOpenStreamUrl,
    recentGames,
    recentMedia,
  ]);

  const [focusedHeroId, setFocusedHeroId] = useState<string | null>(null);
  const activeHero = (focusedHeroId ? heroMap.get(focusedHeroId) : null) ?? defaultHero;

  useEffect(() => {
    onAmbientColorChange?.(classicUiMode ? null : activeHero.accentColor ?? null);
  }, [activeHero.accentColor, classicUiMode, onAmbientColorChange]);

  // Classic Dashboard Mode Revert Toggle (preserved cleanly)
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

  // v0.0.4 PS5 / Netflix TV Console Home: Full-Bleed Hero Stage + Dense Spatial Rails
  const handleTileSelect = (tile: RailTileItem) => {
    actionMap.get(tile.id)?.();
  };

  return (
    <div className="space-y-8 pb-10">
      <HeroStage item={activeHero} reduceMotion={skipMotion} />

      <ContentRail
        id="continue"
        title="Continue Playing & Watching"
        subtitle={recentMedia.length > 0 ? `${recentMedia.length} resumable videos` : undefined}
        icon={<Clock className="h-4.5 w-4.5 text-slate-300" />}
        aspect="16:9"
        items={continueRailItems}
        activeId={activeHero.id}
        reduceMotion={skipMotion}
        onFocusItem={(tile) => setFocusedHeroId(tile.id)}
        onSelectItem={handleTileSelect}
      />

      <ContentRail
        id="retro"
        title="Retro Consoles & Games"
        subtitle={`${games.length} titles · ${installedEmulators}/${emulators.length || 5} engines`}
        icon={<Gamepad2 className="h-4.5 w-4.5 text-slate-300" />}
        aspect="2:3"
        actionLabel="Explore Vault"
        onAction={() => onNavigate('vault')}
        items={retroRailItems}
        activeId={activeHero.id}
        reduceMotion={skipMotion}
        onFocusItem={(tile) => setFocusedHeroId(tile.id)}
        onSelectItem={handleTileSelect}
      />

      <ContentRail
        id="media"
        title="4K Local Media"
        subtitle={`${media.length} local files`}
        icon={<Film className="h-4.5 w-4.5 text-slate-300" />}
        aspect="16:9"
        actionLabel="Open 4K Player"
        onAction={() => onNavigate('media')}
        items={mediaRailItems}
        activeId={activeHero.id}
        reduceMotion={skipMotion}
        onFocusItem={(tile) => setFocusedHeroId(tile.id)}
        onSelectItem={handleTileSelect}
      />

      <ContentRail
        id="portals"
        title="Streaming Portals & Hub Apps"
        subtitle="Ad-Shield & Smart TV Mode"
        icon={<Tv className="h-4.5 w-4.5 text-slate-300" />}
        aspect="1:1"
        actionLabel="Customize Tiles"
        onAction={() => onNavigate('settings')}
        items={portalRailItems}
        activeId={activeHero.id}
        reduceMotion={skipMotion}
        onFocusItem={(tile) => setFocusedHeroId(tile.id)}
        onSelectItem={handleTileSelect}
      />
    </div>
  );
};
