import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Clock,
  Cpu,
  Disc,
  Film,
  FolderOpen,
  Gamepad2,
  Globe,
  Joystick,
  LayoutGrid,
  Orbit,
  RefreshCw,
  Settings,
  Smartphone,
  Sparkles,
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
import { GameCard } from '../components/GameCard';
import { XboxIcon } from '../components/XboxIcon';
import { HeroItem, HeroStage, HeroTone } from '../components/HeroStage';
import { ContentRail, RailTileItem } from '../components/ContentRail';
import { XboxOneHomeDashboard } from '../components/XboxOneHomeDashboard';
import {
  getConsoleArtworkVariant,
  getStreamPortalArtworkVariant,
} from '../components/TileArtwork';
import { SettingsSectionId, SettingsTargetId } from './SettingsPage';
import { getCoverImageUrl } from '../utils/coverArt';

interface HomePageProps {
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
  classicUiMode: boolean;
  xboxOneUiMode?: boolean;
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

const PLATFORM_META: Record<
  ConsolePlatform,
  { label: string; short: string; tone: HeroTone; accent: string }
> = {
  ps2: { label: 'PlayStation 2', short: 'PS2', tone: 'cyan', accent: '#38bdf8' },
  ps1: { label: 'PlayStation 1', short: 'PS1', tone: 'violet', accent: '#a855f7' },
  gamecube: { label: 'GameCube / Wii', short: 'GC / WII', tone: 'violet', accent: '#818cf8' },
  atari: { label: 'Atari 2600', short: 'ATARI', tone: 'amber', accent: '#f59e0b' },
  xbox: { label: 'Original Xbox', short: 'XBOX', tone: 'emerald', accent: '#22c55e' },
};

const PLATFORM_ORDER: ConsolePlatform[] = ['ps2', 'ps1', 'gamecube', 'atari', 'xbox'];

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
        <span className="text-xs font-extrabold text-slate-100">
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
  hardwareProfile,
  effectiveHardwareTier,
  xboxStatus,
  connectedGamepad,
  adBlockEnabled,
  classicUiMode,
  xboxOneUiMode = false,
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
  const activeProfile =
    HARDWARE_PROFILES[effectiveHardwareTier] ?? HARDWARE_PROFILES['balanced-1030'];
  const activeProfileDisplay =
    hardwareProfile === 'auto' ? `Auto · ${activeProfile.shortLabel}` : activeProfile.label;

  const homeStreamTiles = useMemo(() => {
    const pinned = bookmarks.filter((b) => b.showOnHome !== false);
    return pinned.length > 0 ? pinned : bookmarks.slice(0, 6);
  }, [bookmarks]);

  const {
    defaultHero,
    heroMap,
    hubRailItems,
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
        onSecondaryAction: () => onOpenVaultConsole(game.platform),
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
        badge: '4K Local Cinema',
        badgeTone: 'violet',
        metaPills: pills,
        description: `${resumeText}. Plays locally with FFmpeg hardware/software transcoding, ASS/SRT/VTT subtitles, and optional native mpv HDR.`,
        artworkUrl: null,
        artworkVariant: 'hub-media',
        accentColor: '#a855f7',
        primaryLabel: item.resumePositionSeconds > 3 ? 'Resume Playback' : 'Play Video',
        onPrimaryAction: () => onOpenMedia(item),
        secondaryLabel: '4K Media Library',
        onSecondaryAction: () => onNavigate('media'),
      };
    };

    // 1. Quick Apps & Hubs Rail (4 core living-room destinations with live counts)
    const hubItems: RailTileItem[] = [];
    const coreHubEntries: Array<{ tile: RailTileItem; hero: HeroItem; run: () => void }> = [
      {
        tile: {
          id: 'hub:vault',
          title: 'Retro Vault',
          subtitle: `${games.length} titles · ${installedEmulators}/${emulators.length || 5} engines`,
          artworkVariant: 'hub-vault',
          glyph: <Gamepad2 className="h-5 w-5 text-slate-100" />,
          accentColor: '#34d399',
          statusLabel: installedEmulators >= 5 ? '5 READY' : `${installedEmulators}/5`,
          statusTone: installedEmulators >= 5 ? 'ready' : 'setup',
        },
        hero: {
          id: 'hub:vault',
          title: 'Retro Vault',
          badge: '5 Classic Consoles',
          badgeTone: 'emerald',
          metaPills: [
            `${games.length} Games`,
            `${installedEmulators}/${emulators.length || 5} Engines Ready`,
            'Auto Controller Profiles',
          ],
          description:
            'Launch upscaled PlayStation 2, PlayStation 1, GameCube/Wii, Atari 2600, and Original Xbox games with portable emulators and automatic BIOS & gamepad setup.',
          artworkVariant: 'hub-vault',
          accentColor: '#34d399',
          primaryLabel: 'Open Retro Vault',
          onPrimaryAction: () => onNavigate('vault'),
          secondaryLabel: 'Engine & BIOS Setup',
          onSecondaryAction: () => onOpenEngineSetup(),
        },
        run: () => onNavigate('vault'),
      },
      {
        tile: {
          id: 'hub:media',
          title: '4K Local Cinema',
          subtitle: `${media.length} local video${media.length === 1 ? '' : 's'}`,
          artworkVariant: 'hub-media',
          glyph: <Film className="h-5 w-5 text-slate-100" />,
          accentColor: '#a78bfa',
          statusLabel: '4K HDR',
          statusTone: 'neutral',
        },
        hero: {
          id: 'hub:media',
          title: '4K Local Cinema',
          badge: 'Universal Media Engine',
          badgeTone: 'violet',
          metaPills: [`${media.length} Videos`, 'MKV · MP4 · ASS/SRT', 'FFmpeg + mpv'],
          description:
            'Stream local 4K movies and shows with byte-range seeking, hover seek previews, multi-track audio, ASS/SRT/VTT subtitles, and optional native mpv HDR.',
          artworkVariant: 'hub-media',
          accentColor: '#a78bfa',
          primaryLabel: 'Open 4K Media',
          onPrimaryAction: () => onNavigate('media'),
          secondaryLabel: 'Open Video File',
          onSecondaryAction: onPickMediaFile,
        },
        run: () => onNavigate('media'),
      },
      {
        tile: {
          id: 'hub:stream',
          title: 'Stream Portal',
          subtitle: `${bookmarks.length} connected site${bookmarks.length === 1 ? '' : 's'}`,
          artworkVariant: 'hub-stream',
          glyph: <Globe className="h-5 w-5 text-slate-100" />,
          accentColor: '#38bdf8',
          statusLabel: adBlockEnabled ? 'SHIELD ON' : 'SHIELD OFF',
          statusTone: adBlockEnabled ? 'ready' : 'neutral',
        },
        hero: {
          id: 'hub:stream',
          title: 'Stream Portal',
          badge: 'Smart TV Web Hub',
          badgeTone: 'cyan',
          metaPills: [
            `${bookmarks.length} Saved Sites`,
            adBlockEnabled ? 'Ad Shield ON' : 'Ad Shield OFF',
            'Smart TV Layout',
          ],
          description:
            'Watch YouTube TV, Twitch, Pluto TV, Tubi, Plex, and your own favorite streaming sites in a clean TV-style hub with built-in popup protection.',
          artworkVariant: 'hub-stream',
          accentColor: '#38bdf8',
          primaryLabel: 'Open Stream Portal',
          onPrimaryAction: () => onNavigate('stream'),
          secondaryLabel: 'Manage Sites',
          onSecondaryAction: () =>
            onOpenSettingsTarget
              ? onOpenSettingsTarget('streaming', 'streaming-sites')
              : onNavigate('settings'),
        },
        run: () => onNavigate('stream'),
      },
      {
        tile: {
          id: 'hub:games',
          title: 'Browser Games',
          subtitle: 'Top 5 free instant-play web sites',
          artworkVariant: 'hub-games',
          glyph: <Joystick className="h-5 w-5 text-slate-100" />,
          accentColor: '#f472b6',
          statusLabel: '5 SITES',
          statusTone: 'ready',
        },
        hero: {
          id: 'hub:games',
          title: 'Browser Games',
          badge: 'Instant Free Web Games',
          badgeTone: 'violet',
          metaPills: ['Poki · CrazyGames · itch.io', 'Controller Bridge + Native Pad', 'L3 + R3 Cursor'],
          description:
            'Play thousands of free arcade, 3D WebGL, indie, strategy, and puzzle browser games right from the couch with Native Gamepad, Arrows/WASD Controller Bridge, Ad Shield, and Virtual Cursor.',
          artworkVariant: 'hub-games',
          accentColor: '#f472b6',
          primaryLabel: 'Open Browser Games',
          onPrimaryAction: () => onNavigate('games'),
        },
        run: () => onNavigate('games'),
      },
      {
        tile: {
          id: 'hub:mobile',
          title: 'Mobile Games',
          subtitle: 'Touch Web · Google Play · BlueStacks',
          artworkVariant: 'hub-mobile',
          glyph: <Smartphone className="h-5 w-5 text-slate-100" />,
          accentColor: '#14b8a6',
          statusLabel: 'ANDROID / WEB',
          statusTone: 'ready',
        },
        hero: {
          id: 'hub:mobile',
          title: 'Mobile Games',
          badge: 'Touch Portals & Android PC',
          badgeTone: 'emerald',
          metaPills: ['Mobile Touch UA', 'Google Play Games · BlueStacks · LDPlayer', 'L3 + R3 Cursor'],
          description:
            'Launch touchscreen-ready mobile web games (Poki Touch, CrazyGames, itch.io Mobile) or installed PC Android launchers and custom mobile shortcuts cleanly from one hub.',
          artworkVariant: 'hub-mobile',
          accentColor: '#14b8a6',
          primaryLabel: 'Open Mobile Games',
          onPrimaryAction: () => onNavigate('mobile'),
        },
        run: () => onNavigate('mobile'),
      },
      {
        tile: {
          id: 'hub:settings',
          title: 'Settings',
          subtitle: `${activeProfileDisplay} · ${connectedGamepad ? 'Controller Ready' : 'KB / Mouse'}`,
          artworkVariant: 'hub-settings',
          glyph: <Settings className="h-5 w-5 text-slate-100" />,
          accentColor: '#94a3b8',
          statusLabel: activeProfile.shortLabel.toUpperCase(),
          statusTone: 'neutral',
        },
        hero: {
          id: 'hub:settings',
          title: 'Settings',
          badge: activeProfileDisplay,
          badgeTone: 'cyan',
          metaPills: [
            telemetry.hardwareReport
              ? `${telemetry.hardwareReport.gpuModel}`
              : activeProfile.targetHardware,
            connectedGamepad ? 'Controller Connected' : 'Keyboard & Mouse',
          ],
          description:
            'Customize console materials, shadow depth, color themes, 432Hz console music, controller cursor, fullscreen options, streaming sites, and game libraries.',
          artworkVariant: 'hub-settings',
          accentColor: '#94a3b8',
          primaryLabel: 'Open Settings',
          onPrimaryAction: () => onNavigate('settings'),
        },
        run: () => onNavigate('settings'),
      },
    ];

    for (const entry of coreHubEntries) {
      heroes.set(entry.tile.id, entry.hero);
      actions.set(entry.tile.id, entry.run);
      hubItems.push(entry.tile);
    }

    // 2. Continue Playing & Watching Rail (Resumable Media + Recent Games + Smart Quick Actions so never empty)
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
        artworkVariant: 'hub-media',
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

    // Fill with smart quick-action tiles if fewer than 3 recent items exist
    if (continueItems.length < 3) {
      const ytUrl =
        bookmarks.find((b) => b.iconKey === 'youtube')?.url ?? 'https://www.youtube.com/tv';
      const quickActions: Array<{ tile: RailTileItem; hero: HeroItem; run: () => void }> = [
        {
          tile: {
            id: 'quick:scan-roms',
            title: 'Scan Retro ROMs',
            subtitle: `${games.length} indexed across 5 consoles`,
            artworkVariant: 'action-scan-roms',
            glyph: <RefreshCw className="h-5 w-5 text-slate-100" />,
            accentColor: '#34d399',
            statusLabel: 'ACTION',
            statusTone: 'neutral',
          },
          hero: {
            id: 'quick:scan-roms',
            title: 'Scan Retro ROM Folders',
            badge: 'Retro Vault Quick Action',
            badgeTone: 'emerald',
            metaPills: [`${games.length} Games`, `${installedEmulators}/${emulators.length || 5} Engines`],
            description:
              'Index newly added PS2, PS1, GameCube/Wii, Atari 2600, and Original Xbox ROMs from your configured folders.',
            accentColor: '#34d399',
            artworkVariant: 'action-scan-roms',
            primaryLabel: 'Scan All ROMs',
            onPrimaryAction: onScanRoms,
            secondaryLabel: 'Open Retro Vault',
            onSecondaryAction: () => onNavigate('vault'),
          },
          run: onScanRoms,
        },
        {
          tile: {
            id: 'quick:open-video',
            title: 'Open 4K Video',
            subtitle: 'Play MKV, MP4, AVI, MOV or HDR',
            artworkVariant: 'action-open-video',
            glyph: <FolderOpen className="h-5 w-5 text-slate-100" />,
            accentColor: '#a78bfa',
            statusLabel: 'CINEMA',
            statusTone: 'neutral',
          },
          hero: {
            id: 'quick:open-video',
            title: 'Play Local 4K Video',
            badge: '4K Cinema Quick Action',
            badgeTone: 'violet',
            metaPills: ['Direct Play', 'FFmpeg HW Transcode', 'ASS / SRT / VTT'],
            description:
              'Pick any movie or show from disk to start borderless 4K playback immediately with subtitle and multi-audio track support.',
            artworkVariant: 'action-open-video',
            accentColor: '#a78bfa',
            primaryLabel: 'Browse Video File',
            onPrimaryAction: () => {
              onNavigate('media');
              onPickMediaFile();
            },
          },
          run: () => {
            onNavigate('media');
            onPickMediaFile();
          },
        },
        {
          tile: {
            id: 'quick:youtube-tv',
            title: 'Launch YouTube TV',
            subtitle: '10-foot Smart TV interface',
            artworkVariant: 'portal-youtube',
            glyph: <BrandTileGlyph iconKey="youtube" name="YouTube" />,
            accentColor: '#ef4444',
            statusLabel: 'TV MODE',
            statusTone: 'ready',
          },
          hero: {
            id: 'quick:youtube-tv',
            title: 'YouTube TV',
            badge: 'Smart TV Portal',
            badgeTone: 'rose',
            metaPills: ['Smart TV UA', 'Ad Shield Ready', 'Fullscreen'],
            description:
              'Jump straight into the living-room YouTube TV experience inside Stream Portal with automatic Smart TV User-Agent switching.',
            artworkVariant: 'portal-youtube',
            accentColor: '#ef4444',
            primaryLabel: 'Launch YouTube TV',
            onPrimaryAction: () => onOpenStreamUrl(ytUrl),
          },
          run: () => onOpenStreamUrl(ytUrl),
        },
      ];

      for (const qa of quickActions) {
        if (continueItems.length >= 4) break;
        heroes.set(qa.tile.id, qa.hero);
        actions.set(qa.tile.id, qa.run);
        continueItems.push(qa.tile);
      }
    }

    // 3. Retro Consoles & Games Rail (Indexed Modern Covers + Visual Console Station Tiles)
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

    // Always include visual Console Station tiles (5 consoles) showing live Ready / Setup status
    for (const platform of PLATFORM_ORDER) {
      const emu = emulators.find((e) => e.id === platform);
      const pm = PLATFORM_META[platform];
      const count = games.filter((g) => g.platform === platform).length;
      const ready = Boolean(emu?.installed && (platform !== 'xbox' || xboxStatus?.ready));
      const id = `station:${platform}`;
      const emuName = emu?.emulatorName ?? pm.short;

      heroes.set(id, {
        id,
        title: pm.label,
        badge: ready ? `${emuName} Ready` : `${emuName} Setup Needed`,
        badgeTone: ready ? 'emerald' : 'amber',
        metaPills: [
          `${count} ROM${count === 1 ? '' : 's'}`,
          emuName,
          ...(emu?.supportedExtensions.slice(0, 2) ?? []),
        ],
        description: ready
          ? `Open ${pm.label} inside Retro Vault (${count} indexed title${count === 1 ? '' : 's'}) with automatic controller mapping.`
          : `${pm.label} needs ${
              !emu?.installed ? `${emuName} installed` : 'Xbox system files configured'
            } in Engine Setup before booting games.`,
        artworkVariant: getConsoleArtworkVariant(platform),
        accentColor: pm.accent,
        primaryLabel: ready ? `Browse ${pm.short}` : `Setup ${pm.short}`,
        onPrimaryAction: () =>
          ready ? onOpenVaultConsole(platform) : onOpenEngineSetup(platform),
        secondaryLabel: ready ? 'Engine Setup' : 'Open Vault',
        onSecondaryAction: () =>
          ready ? onOpenEngineSetup(platform) : onOpenVaultConsole(platform),
      });
      actions.set(id, () => onOpenVaultConsole(platform));
      retroItems.push({
        id,
        title: pm.label,
        subtitle: `${count} game${count === 1 ? '' : 's'} · ${emuName}`,
        artworkVariant: getConsoleArtworkVariant(platform),
        glyph:
          platform === 'xbox' ? (
            <XboxIcon className="h-5 w-5 text-emerald-400" />
          ) : (
            <Gamepad2 className="h-5 w-5 text-slate-100" />
          ),
        accentColor: pm.accent,
        statusLabel: ready ? 'READY' : 'SETUP',
        statusTone: ready ? 'ready' : 'setup',
      });
    }

    // 4. 4K Cinema & Local Media Rail (Indexed Local Media or Actionable Cinema Quick Tiles)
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
        artworkVariant: 'hub-media',
        accentColor: '#a855f7',
        progressPercent: pct,
        footerRight: m.durationSeconds > 0 ? formatDuration(m.durationSeconds) : undefined,
      });
    }

    if (mediaItems.length === 0) {
      const cinemaQuickTiles: Array<{ tile: RailTileItem; hero: HeroItem; run: () => void }> = [
        {
          tile: {
            id: 'cinema:open',
            title: 'Open Local 4K Video',
            subtitle: 'MKV · MP4 · AVI · MOV · TS',
            artworkVariant: 'action-open-video',
            glyph: <FolderOpen className="h-5 w-5 text-slate-100" />,
            accentColor: '#a78bfa',
            statusLabel: 'BROWSE',
            statusTone: 'neutral',
          },
          hero: {
            id: 'cinema:open',
            title: 'Open Local 4K Video',
            badge: '4K Local Cinema',
            badgeTone: 'violet',
            metaPills: ['FFmpeg HW Transcode', 'ASS / SRT / VTT', 'Native mpv HDR'],
            description:
              'Open any video file directly from your drives or network shares with instant subtitle conversion and seek preview thumbnails.',
            artworkVariant: 'action-open-video',
            accentColor: '#a78bfa',
            primaryLabel: 'Open Video File',
            onPrimaryAction: () => {
              onNavigate('media');
              onPickMediaFile();
            },
          },
          run: () => {
            onNavigate('media');
            onPickMediaFile();
          },
        },
        {
          tile: {
            id: 'cinema:scan',
            title: 'Scan Videos Library',
            subtitle: 'Index configured media folders',
            artworkVariant: 'action-scan-media',
            glyph: <RefreshCw className="h-5 w-5 text-slate-100" />,
            accentColor: '#38bdf8',
            statusLabel: 'INDEX',
            statusTone: 'neutral',
          },
          hero: {
            id: 'cinema:scan',
            title: 'Scan Local Media Folders',
            badge: '4K Cinema Library',
            badgeTone: 'cyan',
            metaPills: ['Auto-Detect Formats', 'Resume Tracking'],
            description:
              'Scan your Windows Videos and custom media folders to populate the 4K Local Cinema rail with resume progress.',
            artworkVariant: 'action-scan-media',
            accentColor: '#38bdf8',
            primaryLabel: 'Scan Media Now',
            onPrimaryAction: onScanMedia,
            secondaryLabel: 'Configure Folders',
            onSecondaryAction: () => onNavigate('settings'),
          },
          run: onScanMedia,
        },
        {
          tile: {
            id: 'cinema:engines',
            title: 'FFmpeg & mpv HDR Setup',
            subtitle: 'Hardware transcode & native HDR',
            artworkVariant: 'action-engines',
            glyph: <Wrench className="h-5 w-5 text-slate-100" />,
            accentColor: '#f59e0b',
            statusLabel: 'RUNTIMES',
            statusTone: 'neutral',
          },
          hero: {
            id: 'cinema:engines',
            title: 'Universal Media Engines',
            badge: 'FFmpeg & mpv',
            badgeTone: 'amber',
            metaPills: ['Hardware Video Speed', '4K HDR Ready'],
            description:
              'Install FFmpeg for smooth MKV and multi-audio movie playback, plus optional mpv for direct 4K HDR viewing.',
            artworkVariant: 'action-engines',
            accentColor: '#f59e0b',
            primaryLabel: 'Open Engine Setup',
            onPrimaryAction: () => onOpenEngineSetup(),
          },
          run: () => onOpenEngineSetup(),
        },
      ];

      for (const ct of cinemaQuickTiles) {
        heroes.set(ct.tile.id, ct.hero);
        actions.set(ct.tile.id, ct.run);
        mediaItems.push(ct.tile);
      }
    }

    // 5. Connected Streaming Portals Rail (1:1 square tiles for 1-click launch)
    const portalItems: RailTileItem[] = [];
    for (const bm of homeStreamTiles) {
      const id = `portal:${bm.id}`;
      heroes.set(id, {
        id,
        title: bm.name,
        badge: bm.preferTvUserAgent ? 'Smart TV Portal' : bm.category,
        badgeTone: bm.preferTvUserAgent ? 'rose' : 'cyan',
        metaPills: [bm.category, bm.preferTvUserAgent ? 'Smart TV Layout' : 'Ad-Protected'],
        description: `Open ${bm.name} right inside Stream Portal with built-in popup protection, easy account sign-ins, and smooth controller navigation.`,
        artworkVariant: getStreamPortalArtworkVariant(bm),
        accentColor: bm.accentColor,
        primaryLabel: `Open ${bm.name}`,
        onPrimaryAction: () => onOpenStreamUrl(bm.url),
        secondaryLabel: 'Manage Connected Sites',
        onSecondaryAction: () =>
          onOpenSettingsTarget
            ? onOpenSettingsTarget('streaming', 'streaming-sites')
            : onNavigate('settings'),
      });
      actions.set(id, () => onOpenStreamUrl(bm.url));
      portalItems.push({
        id,
        title: bm.name,
        subtitle: bm.preferTvUserAgent ? 'Smart TV' : bm.category,
        artworkVariant: getStreamPortalArtworkVariant(bm),
        glyph: <BrandTileGlyph iconKey={bm.iconKey} name={bm.name} />,
        accentColor: bm.accentColor,
      });
    }

    // Default Hero: newest Continue item if real media/game exists, else Retro Vault hub spotlight
    const firstRealContinue = continueItems.find(
      (i) => i.id.startsWith('cont-media:') || i.id.startsWith('cont-game:')
    );
    const firstId = firstRealContinue?.id ?? hubItems[0]?.id ?? retroItems[0]?.id;
    const fallbackHero: HeroItem = {
      id: 'welcome',
      title: "Reece's Player",
      badge: '4K Living-Room Console OS',
      badgeTone: 'cyan',
      metaPills: [
        `${games.length} Games`,
        `${media.length} Videos`,
        `${installedEmulators}/${emulators.length || 5} Engines`,
      ],
      description:
        'Launch upscaled PS2, PS1, GameCube, Atari 2600, and Original Xbox games, play local 4K movies, or jump straight into Smart TV streaming portals.',
      accentColor: '#38bdf8',
      primaryLabel: 'Open Retro Vault',
      onPrimaryAction: () => onNavigate('vault'),
      secondaryLabel: 'Engine & BIOS Setup',
      onSecondaryAction: () => onOpenEngineSetup(),
    };

    return {
      defaultHero: (firstId ? heroes.get(firstId) : null) ?? fallbackHero,
      heroMap: heroes,
      hubRailItems: hubItems,
      continueRailItems: continueItems,
      retroRailItems: retroItems,
      mediaRailItems: mediaItems,
      portalRailItems: portalItems,
      actionMap: actions,
    };
  }, [
    activeProfile.shortLabel,
    activeProfile.targetHardware,
    activeProfileDisplay,
    adBlockEnabled,
    bookmarks,
    connectedGamepad,
    emulators,
    games,
    homeStreamTiles,
    installedEmulators,
    media,
    onLaunchGame,
    onNavigate,
    onOpenEngineSetup,
    onOpenMedia,
    onOpenStreamUrl,
    onOpenVaultConsole,
    onPickMediaFile,
    onScanMedia,
    onScanRoms,
    recentGames,
    recentMedia,
    telemetry.hardwareReport,
    xboxStatus?.ready,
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
            onClick={() => onOpenEngineSetup()}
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

  // 1-to-1 Xbox One Dashboard Experience
  if (xboxOneUiMode && !classicUiMode) {
    return (
      <XboxOneHomeDashboard
        games={games}
        media={media}
        emulators={emulators}
        bookmarks={bookmarks}
        telemetry={telemetry}
        hardwareProfile={hardwareProfile}
        effectiveHardwareTier={effectiveHardwareTier}
        xboxStatus={xboxStatus}
        connectedGamepad={connectedGamepad}
        adBlockEnabled={adBlockEnabled}
        reduceMotion={reduceMotion}
        solarSystemId={solarSystemId}
        onInspectSolarSystem={onInspectSolarSystem}
        onLaunchGame={onLaunchGame}
        onOpenMedia={onOpenMedia}
        onOpenStreamUrl={onOpenStreamUrl}
        onOpenVaultConsole={onOpenVaultConsole}
        onOpenEngineSetup={onOpenEngineSetup}
        onOpenSettingsTarget={onOpenSettingsTarget}
        onScanRoms={onScanRoms}
        onPickMediaFile={onPickMediaFile}
        onScanMedia={onScanMedia}
        onNavigate={onNavigate}
        onAmbientColorChange={onAmbientColorChange}
      />
    );
  }

  // Full-App Animated Living-Room Console Home Hub (v0.1.3)
  const handleTileSelect = (tile: RailTileItem) => {
    actionMap.get(tile.id)?.();
  };

  const solarDataset = SOLAR_SYSTEM_DATASETS[solarSystemId] ?? SOLAR_SYSTEM_DATASETS.sol;

  return (
    <div className="space-y-8 pb-20">
      <HeroStage item={activeHero} reduceMotion={skipMotion} />

      <ContentRail
        id="hubs"
        title="Quick Apps & Hubs"
        subtitle={`${activeProfile.label} · ${installedEmulators}/${emulators.length || 5} engines`}
        icon={<LayoutGrid className="h-5 w-5 text-slate-300" />}
        aspect="16:9"
        items={hubRailItems}
        activeId={activeHero.id}
        staggerIndex={0}
        reduceMotion={skipMotion}
        onFocusItem={(tile) => setFocusedHeroId(tile.id)}
        onSelectItem={handleTileSelect}
      />

      <ContentRail
        id="continue"
        title="Continue Playing & Watching"
        subtitle={
          recentMedia.length > 0
            ? `${recentMedia.length} resumable video${recentMedia.length === 1 ? '' : 's'}`
            : 'Quick start & recent activity'
        }
        icon={<Clock className="h-5 w-5 text-slate-300" />}
        aspect="16:9"
        items={continueRailItems}
        activeId={activeHero.id}
        staggerIndex={1}
        reduceMotion={skipMotion}
        onFocusItem={(tile) => setFocusedHeroId(tile.id)}
        onSelectItem={handleTileSelect}
      />

      <ContentRail
        id="retro"
        title="Retro Consoles & Games"
        subtitle={`${games.length} titles · 5 console stations`}
        icon={<Gamepad2 className="h-5 w-5 text-slate-300" />}
        aspect="2:3"
        actionLabel="Explore Vault"
        onAction={() => onNavigate('vault')}
        items={retroRailItems}
        activeId={activeHero.id}
        staggerIndex={2}
        reduceMotion={skipMotion}
        onFocusItem={(tile) => setFocusedHeroId(tile.id)}
        onSelectItem={handleTileSelect}
      />

      <ContentRail
        id="media"
        title="4K Cinema & Local Media"
        subtitle={
          media.length > 0
            ? `${media.length} local video${media.length === 1 ? '' : 's'}`
            : 'FFmpeg & native mpv HDR ready'
        }
        icon={<Film className="h-5 w-5 text-slate-300" />}
        aspect="16:9"
        actionLabel="Open 4K Player"
        onAction={() => onNavigate('media')}
        items={mediaRailItems}
        activeId={activeHero.id}
        staggerIndex={3}
        reduceMotion={skipMotion}
        onFocusItem={(tile) => setFocusedHeroId(tile.id)}
        onSelectItem={handleTileSelect}
      />

      <ContentRail
        id="portals"
        title="Connected Streaming Portals"
        subtitle={`${bookmarks.length} saved · Smart TV & Ad Shield`}
        icon={<Tv className="h-5 w-5 text-slate-300" />}
        aspect="1:1"
        actionLabel="Manage Sites"
        onAction={() => onNavigate('settings')}
        items={portalRailItems}
        activeId={activeHero.id}
        staggerIndex={4}
        reduceMotion={skipMotion}
        onFocusItem={(tile) => setFocusedHeroId(tile.id)}
        onSelectItem={handleTileSelect}
      />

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
