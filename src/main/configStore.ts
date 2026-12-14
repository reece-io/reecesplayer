import fs from 'fs';
import path from 'path';
import { app } from 'electron';
import {
  AppDataSnapshot,
  AppSettings,
  ConsolePlatform,
  GameRom,
  MediaFile,
  StreamBookmark,
} from '../shared/types';

export function getAppRootDir(): string {
  if (app.isPackaged) {
    return path.dirname(app.getPath('exe'));
  }
  return process.cwd();
}

const DEFAULT_BOOKMARKS: StreamBookmark[] = [
  {
    id: 'netflix',
    name: 'Netflix',
    url: 'https://www.netflix.com',
    category: 'Movies & TV',
    accentColor: '#e50914',
    iconKey: 'netflix',
    showOnHome: true,
  },
  {
    id: 'yt',
    name: 'YouTube',
    url: 'https://www.youtube.com/tv',
    category: 'Streams',
    accentColor: '#ef4444',
    iconKey: 'youtube',
    showOnHome: true,
  },
  {
    id: 'prime',
    name: 'Prime Video',
    url: 'https://www.amazon.com/gp/video/storefront',
    category: 'Movies & TV',
    accentColor: '#00a8e1',
    iconKey: 'prime',
    showOnHome: true,
  },
  {
    id: 'disney',
    name: 'Disney+',
    url: 'https://www.disneyplus.com',
    category: 'Movies & TV',
    accentColor: '#113ccf',
    iconKey: 'disney',
    showOnHome: true,
  },
  {
    id: 'twitch',
    name: 'Twitch',
    url: 'https://www.twitch.tv',
    category: 'Streams',
    accentColor: '#a855f7',
    iconKey: 'twitch',
    showOnHome: true,
  },
  {
    id: 'pluto',
    name: 'Pluto TV',
    url: 'https://pluto.tv',
    category: 'Live Sports',
    accentColor: '#f59e0b',
    iconKey: 'pluto',
    showOnHome: false,
  },
  {
    id: 'tubi',
    name: 'Tubi Free Movies',
    url: 'https://tubitv.com',
    category: 'Movies & TV',
    accentColor: '#f97316',
    iconKey: 'tubi',
    showOnHome: false,
  },
  {
    id: 'plex',
    name: 'Plex Free Live',
    url: 'https://watch.plex.tv',
    category: 'Movies & TV',
    accentColor: '#eab308',
    iconKey: 'plex',
    showOnHome: false,
  },
];

export function createDefaultSettings(): AppSettings {
  const root = getAppRootDir();
  const romsBase = path.join(root, 'roms');
  return {
    romDirectories: {
      ps2: path.join(romsBase, 'ps2'),
      ps1: path.join(romsBase, 'ps1'),
      gamecube: path.join(romsBase, 'gamecube'),
      atari: path.join(romsBase, 'atari'),
    },
    mediaDirectories: [app.getPath('videos')],
    weatherAutoDetect: true,
    weatherCity: 'New York',
    weatherUnit: 'C',
    themeAccent: 'cyan',
    adBlockEnabled: true,
    fullscreenOnLaunch: true,
    autoConfigureControllers: true,
    preferExternalMpv: false,
    backgroundPreset: 'ps-wave',
    customWallpaperPath: null,
    customWallpaperType: null,
    backgroundBlur: 18,
    backgroundGlow: 65,
    animationIntensity: 'full',
    uiSoundsEnabled: true,
    ambientAudioEnabled: false,
    audioVolume: 0.45,
    classicUiMode: false,
    controllerMapping: {
      confirm: 'A / Cross',
      back: 'B / Circle',
      prevTab: 'LB / L1',
      nextTab: 'RB / R1',
      quickMenu: 'Y / Triangle',
      virtualCursorToggle: 'RS Click / R3',
      deadzone: 0.25,
    },
  };
}

export class ConfigStore {
  private filePath: string;
  private data: AppDataSnapshot;

  constructor() {
    const userData = app.getPath('userData');
    fs.mkdirSync(userData, { recursive: true });
    this.filePath = path.join(userData, 'reeces-player-data.json');
    this.data = this.load();
  }

  private mergeBookmarks(existing: StreamBookmark[]): StreamBookmark[] {
    const byId = new Map(existing.map((b) => [b.id, b]));
    const merged: StreamBookmark[] = [];
    for (const def of DEFAULT_BOOKMARKS) {
      const prev = byId.get(def.id);
      if (prev) {
        merged.push({ ...def, ...prev });
        byId.delete(def.id);
      } else {
        merged.push(def);
      }
    }
    for (const custom of byId.values()) {
      merged.push({ showOnHome: true, iconKey: 'custom', ...custom });
    }
    return merged;
  }

  private load(): AppDataSnapshot {
    const defaults: AppDataSnapshot = {
      settings: createDefaultSettings(),
      games: [],
      media: [],
      bookmarks: DEFAULT_BOOKMARKS,
    };

    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf-8');
        const parsed = JSON.parse(raw) as Partial<AppDataSnapshot>;
        const defaultSettings = createDefaultSettings();
        return {
          settings: {
            ...defaultSettings,
            ...(parsed.settings ?? {}),
            romDirectories: {
              ...defaultSettings.romDirectories,
              ...(parsed.settings?.romDirectories ?? {}),
            },
            controllerMapping: {
              ...defaultSettings.controllerMapping,
              ...(parsed.settings?.controllerMapping ?? {}),
            },
          },
          games: Array.isArray(parsed.games) ? parsed.games : [],
          media: Array.isArray(parsed.media) ? parsed.media : [],
          bookmarks:
            Array.isArray(parsed.bookmarks) && parsed.bookmarks.length > 0
              ? this.mergeBookmarks(parsed.bookmarks)
              : DEFAULT_BOOKMARKS,
        };
      }
    } catch (err) {
      console.error('Failed to read config store, using defaults:', err);
    }

    this.saveData(defaults);
    return defaults;
  }

  private saveData(next: AppDataSnapshot): void {
    try {
      fs.writeFileSync(this.filePath, JSON.stringify(next, null, 2), 'utf-8');
    } catch (err) {
      console.error('Failed to write config store:', err);
    }
  }

  getSnapshot(): AppDataSnapshot {
    return this.data;
  }

  getSettings(): AppSettings {
    return this.data.settings;
  }

  updateSettings(partial: Partial<AppSettings>): AppSettings {
    const current = this.data.settings;
    this.data.settings = {
      ...current,
      ...partial,
      romDirectories: {
        ...current.romDirectories,
        ...(partial.romDirectories ?? {}),
      },
      controllerMapping: {
        ...current.controllerMapping,
        ...(partial.controllerMapping ?? {}),
      },
    };
    this.saveData(this.data);
    return this.data.settings;
  }

  getGames(): GameRom[] {
    return this.data.games;
  }

  setGames(games: GameRom[]): void {
    this.data.games = games;
    this.saveData(this.data);
  }

  recordGameLaunch(gameId: string): void {
    const idx = this.data.games.findIndex((g) => g.id === gameId);
    if (idx !== -1) {
      this.data.games[idx] = {
        ...this.data.games[idx],
        lastPlayed: new Date().toISOString(),
        playCount: (this.data.games[idx].playCount || 0) + 1,
      };
      this.saveData(this.data);
    }
  }

  getMedia(): MediaFile[] {
    return this.data.media;
  }

  setMedia(media: MediaFile[]): void {
    this.data.media = media;
    this.saveData(this.data);
  }

  upsertMediaFile(file: MediaFile): void {
    const idx = this.data.media.findIndex((m) => m.filePath === file.filePath);
    if (idx === -1) {
      this.data.media.unshift(file);
    } else {
      this.data.media[idx] = { ...this.data.media[idx], ...file };
    }
    this.saveData(this.data);
  }

  updateMediaProgress(mediaId: string, positionSeconds: number, durationSeconds: number): void {
    const idx = this.data.media.findIndex((m) => m.id === mediaId);
    if (idx !== -1) {
      this.data.media[idx] = {
        ...this.data.media[idx],
        lastWatched: new Date().toISOString(),
        resumePositionSeconds: Math.max(0, Math.floor(positionSeconds)),
        durationSeconds: Math.max(0, Math.floor(durationSeconds)),
      };
      this.saveData(this.data);
    }
  }

  setBookmarks(bookmarks: StreamBookmark[]): StreamBookmark[] {
    this.data.bookmarks = bookmarks;
    this.saveData(this.data);
    return this.data.bookmarks;
  }

  ensureDefaultRomDirs(): void {
    const dirs = this.data.settings.romDirectories;
    (Object.keys(dirs) as ConsolePlatform[]).forEach((platform) => {
      try {
        fs.mkdirSync(dirs[platform], { recursive: true });
      } catch {
        // Ignore directory creation failures for custom unmounted drives
      }
    });
  }
}
