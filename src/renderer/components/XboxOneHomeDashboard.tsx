import React, { useMemo, useState } from 'react';
import {
  Disc,
  Film,
  FolderOpen,
  Gamepad2,
  Globe,
  Joystick,
  LayoutGrid,
  Orbit,
  Play,
  RefreshCw,
  Settings,
  Smartphone,
  Tv,
  Wrench,
} from 'lucide-react';
import {
  ConsolePlatform,
  EmulatorInfo,
  GameRom,
  HardwareProfileId,
  HardwareTierId,
  MediaFile,
  NavTab,
  SolarSystemId,
  StreamBookmark,
  SystemTelemetry,
  XboxSystemStatus,
} from '@shared/types';
import { HARDWARE_PROFILES } from '@shared/defaults';
import { SOLAR_SYSTEM_DATASETS } from '../data/solarSystemFacts';
import { uiAudio } from '../utils/uiAudio';
import { getCoverImageUrl } from '../utils/coverArt';
import {
  getConsoleArtworkVariant,
  getStreamPortalArtworkVariant,
  TileArtwork,
  TileArtworkVariant,
} from './TileArtwork';
import { XboxButtonGlyph } from './XboxButtonGlyph';
import type { SettingsSectionId, SettingsTargetId } from '../pages/SettingsPage';

interface XboxOneHomeDashboardProps {
  games: GameRom[];
  media: MediaFile[];
  emulators: EmulatorInfo[];
  bookmarks: StreamBookmark[];
  telemetry: SystemTelemetry;
  hardwareProfile: HardwareProfileId;
  effectiveHardwareTier: HardwareTierId;
  xboxStatus: XboxSystemStatus | null;
  connectedGamepad: string | null;
  adBlockEnabled: boolean;
  reduceMotion?: boolean;
  solarSystemId?: SolarSystemId;
  onInspectSolarSystem?: () => void;
  onLaunchGame: (game: GameRom) => void;
  onOpenMedia: (item: MediaFile) => void;
  onOpenStreamUrl: (url: string) => void;
  onOpenVaultConsole: (platform: ConsolePlatform) => void;
  onOpenEngineSetup: (focusPlatform?: ConsolePlatform) => void;
  onOpenSettingsTarget?: (section: SettingsSectionId, targetId?: SettingsTargetId) => void;
  onScanRoms: () => void;
  onPickMediaFile: () => void;
  onScanMedia: () => void;
  onNavigate: (tab: NavTab) => void;
  onAmbientColorChange?: (color: string | null) => void;
}

interface Xb1HeroEntry {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  meta: string;
  accentColor: string;
  artworkUrl?: string | null;
  artworkVariant?: TileArtworkVariant;
  actionLabel: string;
  onAction: () => void;
}

const PLATFORM_LABELS: Record<ConsolePlatform, { name: string; short: string; accent: string }> = {
  ps2: { name: 'PlayStation 2', short: 'PS2', accent: '#38bdf8' },
  ps1: { name: 'PlayStation 1', short: 'PS1', accent: '#a855f7' },
  gamecube: { name: 'GameCube / Wii', short: 'GC / WII', accent: '#818cf8' },
  atari: { name: 'Atari 2600', short: 'ATARI', accent: '#f59e0b' },
  xbox: { name: 'Original Xbox', short: 'XBOX', accent: '#22c55e' },
};

const PLATFORM_ORDER: ConsolePlatform[] = ['xbox', 'ps2', 'ps1', 'gamecube', 'atari'];

function formatDuration(sec: number): string {
  if (!sec || sec <= 0) return '0:00';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const XboxOneHomeDashboard: React.FC<XboxOneHomeDashboardProps> = ({
  games,
  media,
  emulators,
  bookmarks,
  hardwareProfile,
  effectiveHardwareTier,
  xboxStatus,
  connectedGamepad,
  adBlockEnabled,
  reduceMotion = false,
  solarSystemId = 'sol',
  onInspectSolarSystem,
  onLaunchGame,
  onOpenMedia,
  onOpenStreamUrl,
  onOpenVaultConsole,
  onOpenEngineSetup,
  onOpenSettingsTarget,
  onScanRoms,
  onPickMediaFile,
  onScanMedia,
  onNavigate,
  onAmbientColorChange,
}) => {
  const recentGames = useMemo(
    () =>
      [...games]
        .sort((a, b) => {
          if (a.lastPlayed && b.lastPlayed) return b.lastPlayed.localeCompare(a.lastPlayed);
          if (a.lastPlayed) return -1;
          if (b.lastPlayed) return 1;
          return a.title.localeCompare(b.title);
        })
        .slice(0, 12),
    [games]
  );

  const recentMedia = useMemo(
    () =>
      [...media]
        .sort((a, b) => (b.lastWatched || '').localeCompare(a.lastWatched || ''))
        .slice(0, 8),
    [media]
  );

  const installedEmulators = emulators.filter((e) => e.installed).length;
  const activeProfilePreset =
    HARDWARE_PROFILES[effectiveHardwareTier] ?? HARDWARE_PROFILES['balanced-1030'];
  const activeProfileDisplay =
    hardwareProfile === 'auto'
      ? `Auto (${activeProfilePreset.shortLabel})`
      : activeProfilePreset.label;

  const pinnedPortals = useMemo(() => {
    const pinned = bookmarks.filter((b) => b.showOnHome !== false);
    return pinned.length > 0 ? pinned : bookmarks.slice(0, 8);
  }, [bookmarks]);

  const defaultHero = useMemo<Xb1HeroEntry>(() => {
    const latestGame = recentGames[0];
    if (latestGame) {
      const pm = PLATFORM_LABELS[latestGame.platform];
      return {
        id: `hero-game:${latestGame.id}`,
        title: latestGame.title,
        subtitle: `${pm.name} · ${latestGame.lastPlayed ? 'Continue Playing' : 'Ready to Launch'}`,
        badge: latestGame.lastPlayed ? 'RECENT GAME' : pm.short,
        meta:
          latestGame.playTimeMinutes > 0
            ? `${latestGame.playTimeMinutes}m played`
            : latestGame.extension.replace('.', '').toUpperCase(),
        accentColor: pm.accent,
        artworkUrl: getCoverImageUrl(latestGame.coverPath, latestGame.title, latestGame.platform),
        actionLabel: latestGame.lastPlayed ? 'Resume Game' : 'Play Now',
        onAction: () => onLaunchGame(latestGame),
      };
    }
    const latestMedia = recentMedia[0];
    if (latestMedia) {
      return {
        id: `hero-media:${latestMedia.id}`,
        title: latestMedia.title,
        subtitle:
          latestMedia.resumePositionSeconds > 3
            ? `4K Cinema · Resume from ${formatDuration(latestMedia.resumePositionSeconds)}`
            : '4K Cinema · Local Movie & Video Library',
        badge: '4K MEDIA',
        meta: latestMedia.extension.replace('.', '').toUpperCase(),
        accentColor: '#a855f7',
        artworkVariant: 'hub-media',
        actionLabel: latestMedia.resumePositionSeconds > 3 ? 'Resume Movie' : 'Watch Now',
        onAction: () => onOpenMedia(latestMedia),
      };
    }
    return {
      id: 'hero-vault',
      title: 'Retro Vault',
      subtitle: `${installedEmulators}/${emulators.length || 5} Console Engines Ready · Add ROMs or launch your favorite portals`,
      badge: 'RECENT HUB',
      meta: connectedGamepad ? 'Controller Connected' : 'Keyboard & Mouse',
      accentColor: '#22c55e',
      artworkVariant: 'hub-vault',
      actionLabel: 'Open Retro Vault',
      onAction: () => onNavigate('vault'),
    };
  }, [
    connectedGamepad,
    emulators.length,
    installedEmulators,
    onLaunchGame,
    onNavigate,
    onOpenMedia,
    recentGames,
    recentMedia,
  ]);

  const [focusedHero, setFocusedHero] = useState<Xb1HeroEntry | null>(null);
  const activeHero = focusedHero ?? defaultHero;

  const setHeroFocus = (entry: Xb1HeroEntry) => {
    setFocusedHero(entry);
    onAmbientColorChange?.(entry.accentColor);
  };

  const quickGridTiles: Array<{
    id: string;
    title: string;
    subtitle: string;
    badge: string;
    bgColor: string;
    accentColor: string;
    icon: React.ReactNode;
    artworkVariant: TileArtworkVariant;
    onAction: () => void;
  }> = [
    {
      id: 'xb1-grid:vault',
      title: 'Retro Vault',
      subtitle: `${games.length} Games · ${installedEmulators}/5 Engines`,
      badge: `${installedEmulators}/5`,
      bgColor: '#107c10',
      accentColor: '#22c55e',
      icon: <Gamepad2 className="h-6 w-6 text-white" />,
      artworkVariant: 'hub-vault',
      onAction: () => onNavigate('vault'),
    },
    {
      id: 'xb1-grid:media',
      title: '4K Media',
      subtitle: `${media.length} Local Video${media.length === 1 ? '' : 's'}`,
      badge: '4K HDR',
      bgColor: '#4c1d95',
      accentColor: '#a78bfa',
      icon: <Film className="h-6 w-6 text-white" />,
      artworkVariant: 'hub-media',
      onAction: () => onNavigate('media'),
    },
    {
      id: 'xb1-grid:stream',
      title: 'Stream Portal',
      subtitle: `${bookmarks.length} Sites · ${adBlockEnabled ? 'Shield ON' : 'Shield OFF'}`,
      badge: 'TV HUB',
      bgColor: '#0369a1',
      accentColor: '#38bdf8',
      icon: <Globe className="h-6 w-6 text-white" />,
      artworkVariant: 'hub-stream',
      onAction: () => onNavigate('stream'),
    },
    {
      id: 'xb1-grid:games',
      title: 'Browser Games',
      subtitle: 'Top 5 Instant Web Game Sites',
      badge: 'PLAY',
      bgColor: '#9d174d',
      accentColor: '#f472b6',
      icon: <Joystick className="h-6 w-6 text-white" />,
      artworkVariant: 'hub-games',
      onAction: () => onNavigate('games'),
    },
  ];

  const solarDataset = SOLAR_SYSTEM_DATASETS[solarSystemId] ?? SOLAR_SYSTEM_DATASETS.sol;

  return (
    <div className="space-y-6 pb-20">
      {/* ===================================================================
          SIGNATURE XBOX ONE MAIN HERO ROW: Large Primary Hero + 2x2 Tile Grid
         =================================================================== */}
      <section aria-label="Featured Activity & Quick Apps" className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        {/* Left: Primary Active / Last-Played Hero Tile */}
        <button
          type="button"
          data-nav-item
          onClick={() => {
            uiAudio.playConfirm();
            activeHero.onAction();
          }}
          className="xb1-tile lg:col-span-7 relative min-h-[296px] lg:min-h-[348px] overflow-hidden text-left group bg-[#171717] flex flex-col justify-end"
        >
          {/* Full-bleed background artwork */}
          <div className="absolute inset-0 pointer-events-none">
            {activeHero.artworkUrl ? (
              <img
                src={activeHero.artworkUrl}
                alt=""
                aria-hidden="true"
                className="w-full h-full object-cover object-center"
              />
            ) : activeHero.artworkVariant ? (
              <TileArtwork
                variant={activeHero.artworkVariant}
                accentColor={activeHero.accentColor}
                bannerMode
                reduceMotion={reduceMotion}
              />
            ) : null}
            <div className="absolute inset-0 bg-gradient-to-t from-[#0d0d0d] via-[#0d0d0d]/55 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0d0d0d]/85 via-transparent to-transparent" />
          </div>

          {/* Top-left Xbox One status badge */}
          <div className="absolute top-4 left-4 z-10 flex items-center gap-2">
            <span
              className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white bg-black/75 border-l-[3px]"
              style={{ borderLeftColor: activeHero.accentColor }}
            >
              {activeHero.badge}
            </span>
            <span className="px-2.5 py-1 text-[11px] font-mono text-slate-200 bg-black/60">
              {activeHero.meta}
            </span>
          </div>

          {/* Bold Bottom-Left Xbox One Title Bar */}
          <div className="relative z-10 p-5 lg:p-6 bg-gradient-to-t from-[#0b0b0b]/95 via-[#0b0b0b]/75 to-transparent flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0 space-y-1">
              <h1 className="text-2xl lg:text-4xl font-bold tracking-tight text-white truncate drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
                {activeHero.title}
              </h1>
              <p className="text-sm lg:text-base text-slate-200/90 truncate">
                {activeHero.subtitle}
              </p>
            </div>
            <span className="inline-flex items-center gap-2 px-4 py-2 bg-white text-[#101010] font-bold text-xs lg:text-sm uppercase tracking-wide shrink-0">
              <Play className="h-4 w-4 fill-current" />
              <span>{activeHero.actionLabel}</span>
            </span>
          </div>
        </button>

        {/* Right: Tight 2x2 Quick-Launch App Tiles Grid */}
        <div className="lg:col-span-5 grid grid-cols-2 grid-rows-2 gap-3.5 min-h-[296px] lg:min-h-[348px]">
          {quickGridTiles.map((tile) => (
            <button
              key={tile.id}
              type="button"
              data-nav-item
              onFocus={() =>
                setHeroFocus({
                  id: tile.id,
                  title: tile.title,
                  subtitle: tile.subtitle,
                  badge: 'CONSOLE APP',
                  meta: tile.badge,
                  accentColor: tile.accentColor,
                  artworkVariant: tile.artworkVariant,
                  actionLabel: `Open ${tile.title}`,
                  onAction: tile.onAction,
                })
              }
              onMouseEnter={() =>
                setHeroFocus({
                  id: tile.id,
                  title: tile.title,
                  subtitle: tile.subtitle,
                  badge: 'CONSOLE APP',
                  meta: tile.badge,
                  accentColor: tile.accentColor,
                  artworkVariant: tile.artworkVariant,
                  actionLabel: `Open ${tile.title}`,
                  onAction: tile.onAction,
                })
              }
              onClick={() => {
                uiAudio.playConfirm();
                tile.onAction();
              }}
              className="xb1-tile relative overflow-hidden p-4 text-left flex flex-col justify-between bg-[#1c1c1c]"
            >
              {/* Subtle colored Metro accent top wash */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-24"
                style={{
                  background: `linear-gradient(155deg, ${tile.bgColor} 0%, transparent 72%)`,
                }}
              />
              <div className="relative z-10 flex items-start justify-between gap-2">
                <div
                  className="h-11 w-11 flex items-center justify-center shrink-0"
                  style={{ backgroundColor: tile.bgColor }}
                >
                  {tile.icon}
                </div>
                <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 bg-black/55 text-slate-200 border border-white/15">
                  {tile.badge}
                </span>
              </div>
              <div className="relative z-10 min-w-0 pt-3">
                <div className="text-base lg:text-lg font-bold text-white truncate">
                  {tile.title}
                </div>
                <div className="text-xs text-slate-300/85 truncate mt-0.5">{tile.subtitle}</div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* ===================================================================
          STRIP 1: MY GAMES & APPS (Sharp Square Tiles)
         =================================================================== */}
      <section aria-label="My Games and Apps" className="space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Gamepad2 className="h-4.5 w-4.5 text-slate-200" />
            <h2 className="text-lg lg:text-xl font-bold tracking-tight text-white">
              My Games &amp; Apps
            </h2>
            <span className="text-xs font-mono text-slate-400">
              {games.length} Indexed · 5 Consoles
            </span>
          </div>
          <button
            type="button"
            data-nav-item
            onClick={() => {
              uiAudio.playConfirm();
              onNavigate('vault');
            }}
            className="xb1-tile px-3.5 py-1.5 text-xs font-bold text-white bg-[#1f1f1f] hover:bg-[#2a2a2a]"
          >
            See all in Retro Vault
          </button>
        </div>

        <div className="flex items-stretch gap-3 overflow-x-auto console-rail-scroll pb-2 pt-1 px-0.5">
          {/* Indexed Retro Game Square Tiles */}
          {recentGames.map((game) => {
            const pm = PLATFORM_LABELS[game.platform];
            const cover = getCoverImageUrl(game.coverPath, game.title, game.platform);
            return (
              <button
                key={game.id}
                type="button"
                data-nav-item
                onFocus={() =>
                  setHeroFocus({
                    id: `xb1-game:${game.id}`,
                    title: game.title,
                    subtitle: `${pm.name} · ${game.playTimeMinutes > 0 ? `${game.playTimeMinutes}m played` : 'Ready to launch'}`,
                    badge: pm.short,
                    meta: game.extension.replace('.', '').toUpperCase(),
                    accentColor: pm.accent,
                    artworkUrl: cover,
                    actionLabel: game.lastPlayed ? 'Resume Game' : 'Play Game',
                    onAction: () => onLaunchGame(game),
                  })
                }
                onMouseEnter={() =>
                  setHeroFocus({
                    id: `xb1-game:${game.id}`,
                    title: game.title,
                    subtitle: `${pm.name} · ${game.playTimeMinutes > 0 ? `${game.playTimeMinutes}m played` : 'Ready to launch'}`,
                    badge: pm.short,
                    meta: game.extension.replace('.', '').toUpperCase(),
                    accentColor: pm.accent,
                    artworkUrl: cover,
                    actionLabel: game.lastPlayed ? 'Resume Game' : 'Play Game',
                    onAction: () => onLaunchGame(game),
                  })
                }
                onClick={() => {
                  uiAudio.playConfirm();
                  onLaunchGame(game);
                }}
                className="xb1-tile w-40 lg:w-44 aspect-square shrink-0 relative overflow-hidden text-left flex flex-col justify-end bg-[#181818]"
              >
                <img
                  src={cover}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <span
                  className="absolute top-2 left-2 px-1.5 py-0.5 text-[10px] font-bold uppercase bg-black/75 text-white border-l-2"
                  style={{ borderLeftColor: pm.accent }}
                >
                  {pm.short}
                </span>
                <div className="relative z-10 bg-[#121212]/92 px-3 py-2 border-t border-white/10">
                  <div className="text-xs lg:text-sm font-bold text-white truncate">
                    {game.title}
                  </div>
                </div>
              </button>
            );
          })}

          {/* 5 Retro Console Station Square Tiles */}
          {PLATFORM_ORDER.map((platform) => {
            const pm = PLATFORM_LABELS[platform];
            const emu = emulators.find((e) => e.id === platform);
            const count = games.filter((g) => g.platform === platform).length;
            const xboxMissing =
              platform === 'xbox' &&
              Boolean(xboxStatus) &&
              !xboxStatus?.ready;
            const needsSetup = !emu?.installed || xboxMissing;
            const variant = getConsoleArtworkVariant(platform);
            const handleOpenStation = () => {
              if (needsSetup) onOpenEngineSetup(platform);
              else onOpenVaultConsole(platform);
            };
            return (
              <button
                key={platform}
                type="button"
                data-nav-item
                onFocus={() =>
                  setHeroFocus({
                    id: `xb1-console:${platform}`,
                    title: pm.name,
                    subtitle: `${count} Game${count === 1 ? '' : 's'} · ${needsSetup ? 'Setup Required' : `${emu?.emulatorName ?? 'Emulator'} Ready`}`,
                    badge: pm.short,
                    meta: needsSetup ? 'SETUP' : 'READY',
                    accentColor: pm.accent,
                    artworkVariant: variant,
                    actionLabel: needsSetup ? 'Open Setup' : `Browse ${pm.short}`,
                    onAction: handleOpenStation,
                  })
                }
                onMouseEnter={() =>
                  setHeroFocus({
                    id: `xb1-console:${platform}`,
                    title: pm.name,
                    subtitle: `${count} Game${count === 1 ? '' : 's'} · ${needsSetup ? 'Setup Required' : `${emu?.emulatorName ?? 'Emulator'} Ready`}`,
                    badge: pm.short,
                    meta: needsSetup ? 'SETUP' : 'READY',
                    accentColor: pm.accent,
                    artworkVariant: variant,
                    actionLabel: needsSetup ? 'Open Setup' : `Browse ${pm.short}`,
                    onAction: handleOpenStation,
                  })
                }
                onClick={() => {
                  uiAudio.playConfirm();
                  handleOpenStation();
                }}
                className="xb1-tile w-40 lg:w-44 aspect-square shrink-0 relative overflow-hidden text-left flex flex-col justify-end bg-[#181818]"
              >
                <div className="absolute inset-0 pointer-events-none">
                  <TileArtwork variant={variant} accentColor={pm.accent} reduceMotion={reduceMotion} />
                </div>
                <span
                  className={`absolute top-2 right-2 px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                    needsSetup
                      ? 'bg-amber-500/90 text-slate-950'
                      : 'bg-[#107c10] text-white'
                  }`}
                >
                  {needsSetup ? 'Setup' : 'Ready'}
                </span>
                <div className="relative z-10 bg-[#121212]/92 px-3 py-2 border-t border-white/10">
                  <div className="text-xs lg:text-sm font-bold text-white truncate">{pm.name}</div>
                  <div className="text-[11px] text-slate-300 truncate">{count} games</div>
                </div>
              </button>
            );
          })}

          {/* Quick Scan ROMs & System Settings Tiles */}
          <button
            type="button"
            data-nav-item
            onClick={() => {
              uiAudio.playConfirm();
              onScanRoms();
            }}
            className="xb1-tile w-40 lg:w-44 aspect-square shrink-0 p-4 text-left flex flex-col justify-between bg-[#1c1c1c]"
          >
            <div className="h-10 w-10 bg-white/10 flex items-center justify-center text-white">
              <RefreshCw className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-white">Scan ROMs</div>
              <div className="text-xs text-slate-400">Refresh game library</div>
            </div>
          </button>

          <button
            type="button"
            data-nav-item
            onClick={() => {
              uiAudio.playConfirm();
              onOpenEngineSetup();
            }}
            className="xb1-tile w-40 lg:w-44 aspect-square shrink-0 p-4 text-left flex flex-col justify-between bg-[#1c1c1c]"
          >
            <div className="h-10 w-10 bg-white/10 flex items-center justify-center text-white">
              <Wrench className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-white">Engines &amp; BIOS</div>
              <div className="text-xs text-slate-400">Emulators &amp; Xbox setup</div>
            </div>
          </button>

          <button
            type="button"
            data-nav-item
            onClick={() => {
              uiAudio.playConfirm();
              onNavigate('mobile');
            }}
            className="xb1-tile w-40 lg:w-44 aspect-square shrink-0 p-4 text-left flex flex-col justify-between bg-[#1c1c1c]"
          >
            <div className="h-10 w-10 bg-teal-600/35 flex items-center justify-center text-teal-200">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-white">Mobile Games</div>
              <div className="text-xs text-slate-400">Touch web &amp; Android PC</div>
            </div>
          </button>
        </div>
      </section>

      {/* ===================================================================
          STRIP 2: 4K CINEMA & LOCAL MEDIA (Wide 16:9 Tiles)
         =================================================================== */}
      <section aria-label="4K Cinema and Local Media" className="space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Film className="h-4.5 w-4.5 text-slate-200" />
            <h2 className="text-lg lg:text-xl font-bold tracking-tight text-white">
              4K Cinema &amp; Local Media
            </h2>
            <span className="text-xs font-mono text-slate-400">
              {media.length} Video{media.length === 1 ? '' : 's'}
            </span>
          </div>
          <button
            type="button"
            data-nav-item
            onClick={() => {
              uiAudio.playConfirm();
              onNavigate('media');
            }}
            className="xb1-tile px-3.5 py-1.5 text-xs font-bold text-white bg-[#1f1f1f] hover:bg-[#2a2a2a]"
          >
            Open 4K Player
          </button>
        </div>

        <div className="flex items-stretch gap-3 overflow-x-auto console-rail-scroll pb-2 pt-1 px-0.5">
          {recentMedia.map((item) => {
            const pct =
              item.durationSeconds > 0 && item.resumePositionSeconds > 3
                ? Math.min(98, Math.round((item.resumePositionSeconds / item.durationSeconds) * 100))
                : 0;
            return (
              <button
                key={item.id}
                type="button"
                data-nav-item
                onFocus={() =>
                  setHeroFocus({
                    id: `xb1-media:${item.id}`,
                    title: item.title,
                    subtitle:
                      pct > 0
                        ? `Resume at ${formatDuration(item.resumePositionSeconds)} (${pct}%)`
                        : '4K Local Cinema · FFmpeg & mpv HDR Ready',
                    badge: '4K VIDEO',
                    meta: item.extension.replace('.', '').toUpperCase(),
                    accentColor: '#a855f7',
                    artworkVariant: 'hub-media',
                    actionLabel: pct > 0 ? 'Resume Movie' : 'Play Video',
                    onAction: () => onOpenMedia(item),
                  })
                }
                onMouseEnter={() =>
                  setHeroFocus({
                    id: `xb1-media:${item.id}`,
                    title: item.title,
                    subtitle:
                      pct > 0
                        ? `Resume at ${formatDuration(item.resumePositionSeconds)} (${pct}%)`
                        : '4K Local Cinema · FFmpeg & mpv HDR Ready',
                    badge: '4K VIDEO',
                    meta: item.extension.replace('.', '').toUpperCase(),
                    accentColor: '#a855f7',
                    artworkVariant: 'hub-media',
                    actionLabel: pct > 0 ? 'Resume Movie' : 'Play Video',
                    onAction: () => onOpenMedia(item),
                  })
                }
                onClick={() => {
                  uiAudio.playConfirm();
                  onOpenMedia(item);
                }}
                className="xb1-tile w-64 lg:w-72 aspect-video shrink-0 relative overflow-hidden text-left flex flex-col justify-end bg-[#181818]"
              >
                <div className="absolute inset-0 pointer-events-none">
                  <TileArtwork
                    variant="hub-media"
                    accentColor="#a78bfa"
                    reduceMotion={reduceMotion}
                  />
                </div>
                <span className="absolute top-2 left-2 px-1.5 py-0.5 text-[10px] font-bold uppercase bg-black/75 text-white">
                  {item.extension.replace('.', '').toUpperCase()}
                </span>
                <div className="relative z-10 bg-[#121212]/92 px-3 py-2.5 border-t border-white/10">
                  <div className="text-xs lg:text-sm font-bold text-white truncate">
                    {item.title}
                  </div>
                  <div className="text-[11px] text-slate-300 truncate">
                    {pct > 0
                      ? `Resume ${formatDuration(item.resumePositionSeconds)}`
                      : item.durationSeconds > 0
                      ? formatDuration(item.durationSeconds)
                      : 'Local Video'}
                  </div>
                </div>
                {pct > 0 && (
                  <div className="absolute bottom-0 inset-x-0 h-1 bg-white/15 z-20">
                    <div
                      className="h-full bg-[var(--accent-primary)]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                )}
              </button>
            );
          })}

          <button
            type="button"
            data-nav-item
            onClick={() => {
              uiAudio.playConfirm();
              onPickMediaFile();
            }}
            className="xb1-tile w-56 lg:w-64 aspect-video shrink-0 p-4 text-left flex flex-col justify-between bg-[#1c1c1c]"
          >
            <div className="h-10 w-10 bg-[#4c1d95] flex items-center justify-center text-white">
              <FolderOpen className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-white">Open 4K Video File</div>
              <div className="text-xs text-slate-400">MKV, MP4, MOV · Subtitles</div>
            </div>
          </button>

          <button
            type="button"
            data-nav-item
            onClick={() => {
              uiAudio.playConfirm();
              onScanMedia();
            }}
            className="xb1-tile w-56 lg:w-64 aspect-video shrink-0 p-4 text-left flex flex-col justify-between bg-[#1c1c1c]"
          >
            <div className="h-10 w-10 bg-white/10 flex items-center justify-center text-white">
              <Disc className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-white">Scan Video Folders</div>
              <div className="text-xs text-slate-400">Refresh local 4K library</div>
            </div>
          </button>
        </div>
      </section>

      {/* ===================================================================
          STRIP 3: PINNED STREAMING PORTALS & SYSTEM SETTINGS
         =================================================================== */}
      <section aria-label="Pinned Streaming Portals" className="space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Tv className="h-4.5 w-4.5 text-slate-200" />
            <h2 className="text-lg lg:text-xl font-bold tracking-tight text-white">
              Pinned Streaming Portals
            </h2>
            <span className="text-xs font-mono text-slate-400">
              {adBlockEnabled ? 'Ad Shield Active' : 'Smart TV Mode'}
            </span>
          </div>
          <button
            type="button"
            data-nav-item
            onClick={() => {
              uiAudio.playConfirm();
              if (onOpenSettingsTarget) {
                onOpenSettingsTarget('streaming', 'streaming-sites');
              } else {
                onNavigate('settings');
              }
            }}
            className="xb1-tile px-3.5 py-1.5 text-xs font-bold text-white bg-[#1f1f1f] hover:bg-[#2a2a2a]"
          >
            Manage Sites
          </button>
        </div>

        <div className="flex items-stretch gap-3 overflow-x-auto console-rail-scroll pb-2 pt-1 px-0.5">
          {pinnedPortals.map((bm) => {
            const variant = getStreamPortalArtworkVariant(bm);
            return (
              <button
                key={bm.id}
                type="button"
                data-nav-item
                onFocus={() =>
                  setHeroFocus({
                    id: `xb1-stream:${bm.id}`,
                    title: bm.name,
                    subtitle: `${bm.category} · ${bm.preferTvUserAgent ? 'Smart TV Layout' : 'Desktop Web'}`,
                    badge: 'STREAM PORTAL',
                    meta: adBlockEnabled ? 'AD SHIELD ON' : 'WEB',
                    accentColor: bm.accentColor || '#38bdf8',
                    artworkVariant: variant,
                    actionLabel: `Launch ${bm.name}`,
                    onAction: () => onOpenStreamUrl(bm.url),
                  })
                }
                onMouseEnter={() =>
                  setHeroFocus({
                    id: `xb1-stream:${bm.id}`,
                    title: bm.name,
                    subtitle: `${bm.category} · ${bm.preferTvUserAgent ? 'Smart TV Layout' : 'Desktop Web'}`,
                    badge: 'STREAM PORTAL',
                    meta: adBlockEnabled ? 'AD SHIELD ON' : 'WEB',
                    accentColor: bm.accentColor || '#38bdf8',
                    artworkVariant: variant,
                    actionLabel: `Launch ${bm.name}`,
                    onAction: () => onOpenStreamUrl(bm.url),
                  })
                }
                onClick={() => {
                  uiAudio.playConfirm();
                  onOpenStreamUrl(bm.url);
                }}
                className="xb1-tile w-36 lg:w-40 aspect-square shrink-0 relative overflow-hidden text-left flex flex-col justify-end bg-[#181818]"
              >
                <div className="absolute inset-0 pointer-events-none">
                  <TileArtwork
                    variant={variant}
                    accentColor={bm.accentColor}
                    reduceMotion={reduceMotion}
                  />
                </div>
                <div className="relative z-10 bg-[#121212]/92 px-3 py-2 border-t border-white/10">
                  <div className="text-xs lg:text-sm font-bold text-white truncate">{bm.name}</div>
                  <div className="text-[10px] text-slate-400 truncate">{bm.category}</div>
                </div>
              </button>
            );
          })}

          <button
            type="button"
            data-nav-item
            onClick={() => {
              uiAudio.playConfirm();
              onNavigate('settings');
            }}
            className="xb1-tile w-36 lg:w-40 aspect-square shrink-0 p-3.5 text-left flex flex-col justify-between bg-[#1c1c1c]"
          >
            <div className="h-9 w-9 bg-white/10 flex items-center justify-center text-white">
              <Settings className="h-4.5 w-4.5" />
            </div>
            <div>
              <div className="text-xs lg:text-sm font-bold text-white">Settings</div>
              <div className="text-[10px] text-slate-400 truncate">{activeProfileDisplay}</div>
            </div>
          </button>

          <button
            type="button"
            data-nav-item
            onClick={() => {
              uiAudio.playConfirm();
              if (onOpenSettingsTarget) {
                onOpenSettingsTarget('appearance', 'xbox-one-ui');
              } else {
                onNavigate('settings');
              }
            }}
            className="xb1-tile w-36 lg:w-40 aspect-square shrink-0 p-3.5 text-left flex flex-col justify-between bg-[#1c1c1c]"
          >
            <div className="h-9 w-9 bg-[#107c10] flex items-center justify-center text-white">
              <LayoutGrid className="h-4.5 w-4.5" />
            </div>
            <div>
              <div className="text-xs lg:text-sm font-bold text-white">Xbox One UI</div>
              <div className="text-[10px] text-slate-400">Switch theme anytime</div>
            </div>
          </button>
        </div>
      </section>

      {/* Subtle Xbox One Bottom Hint */}
      <div className="flex items-center gap-4 text-xs text-slate-400 pt-1">
        <span className="inline-flex items-center gap-1.5">
          <XboxButtonGlyph button="A" size="xs" />
          <span>Select / Launch</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <XboxButtonGlyph button="GUIDE" size="xs" />
          <span>Xbox Guide</span>
        </span>
      </div>

      {onInspectSolarSystem && (
        <div className="fixed bottom-[4.35rem] right-8 z-20">
          <button
            type="button"
            data-nav-item
            aria-label={`Inspect ${solarDataset.shortName} in 3D`}
            onClick={() => {
              uiAudio.playConfirm();
              onInspectSolarSystem();
            }}
            className="glass-pill rounded-full px-3.5 py-2 inline-flex items-center gap-2 text-xs font-semibold text-slate-100 border border-white/15 hover:border-white/30 shadow-lg transition-[transform,border-color,background-color] duration-150"
          >
            <Orbit className="h-3.5 w-3.5 text-sky-300 shrink-0" />
            <span>Inspect {solarDataset.shortName}</span>
          </button>
        </div>
      )}
    </div>
  );
};
