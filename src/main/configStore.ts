import fs from 'fs';
import path from 'path';
import { app } from 'electron';
import {
  AppDataSnapshot,
  AppSettings,
  BackgroundPreset,
  ConsolePlatform,
  CornerRadiusStyle,
  FocusScalePop,
  GameRom,
  GlassReflectionStyle,
  HardwareProfileId,
  HardwareTierId,
  MediaFile,
  OnScreenKeyboardLayout,
  OnScreenKeyboardSize,
  OnScreenKeyboardStyleMode,
  ShadowDepthIntensity,
  SolarSystemId,
  StreamBookmark,
  SurfaceMaterial,
  ThemeAccent,
  TileBorderStyle,
  TileCornerStyle,
  TileDensity,
  TileTitlesMode,
  TopBarStyle,
  WindowMode,
} from '../shared/types';
import {
  createBaseAppSettings,
  DEFAULT_APPEARANCE_SETTINGS,
  DEFAULT_HARDWARE_PROFILE,
  DEFAULT_HARDWARE_TIER,
  HARDWARE_PROFILES,
  resolveEffectiveHardwareTier,
} from '../shared/defaults';

export function getAppRootDir(): string {
  if (app.isPackaged) {
    return path.dirname(app.getPath('exe'));
  }
  return process.cwd();
}

export function getRuntimesDir(): string {
  if (app.isPackaged) {
    return path.join(app.getPath('userData'), 'runtimes');
  }
  return path.join(process.cwd(), 'runtimes');
}

export function getBiosRootDir(): string {
  return path.join(getAppRootDir(), 'bios');
}

export function resolveDefaultConsoleBiosDir(platform: 'ps1' | 'ps2'): string {
  const biosRoot = getBiosRootDir();
  const candidates =
    platform === 'ps2'
      ? [path.join(biosRoot, 'ps2_bios'), path.join(biosRoot, 'ps2')]
      : [path.join(biosRoot, 'ps1_bios'), path.join(biosRoot, 'ps1')];

  for (const dir of candidates) {
    if (fs.existsSync(dir)) return dir;
  }
  return path.join(biosRoot, platform);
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
    preferTvUserAgent: true,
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
  return createBaseAppSettings({
    romDirectories: {
      ps2: path.join(romsBase, 'ps2'),
      ps1: path.join(romsBase, 'ps1'),
      gamecube: path.join(romsBase, 'gamecube'),
      atari: path.join(romsBase, 'atari'),
      xbox: path.join(romsBase, 'xbox'),
    },
    mediaDirectories: [app.getPath('videos')],
    ps1BiosDir: resolveDefaultConsoleBiosDir('ps1'),
    ps2BiosDir: resolveDefaultConsoleBiosDir('ps2'),
  });
}

export class ConfigStore {
  private filePath: string;
  private activeSavesDir: string;
  private data: AppDataSnapshot;
  private detectedHardwareTier: HardwareTierId = DEFAULT_HARDWARE_TIER;

  constructor(initialDataFile?: string, initialSavesDir?: string) {
    const userData = app.getPath('userData');
    fs.mkdirSync(userData, { recursive: true });
    this.filePath = initialDataFile || path.join(userData, 'reeces-player-data.json');
    this.activeSavesDir = initialSavesDir || path.join(userData, 'saves');
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    fs.mkdirSync(this.activeSavesDir, { recursive: true });
    this.data = this.load();
  }

  switchProfileStorage(nextDataFile: string, nextSavesDir: string): AppDataSnapshot {
    fs.mkdirSync(path.dirname(nextDataFile), { recursive: true });
    fs.mkdirSync(nextSavesDir, { recursive: true });
    this.filePath = nextDataFile;
    this.activeSavesDir = nextSavesDir;
    this.data = this.load();
    this.ensureDefaultRomDirs();
    return this.getSnapshot();
  }

  getActiveSavesDir(): string {
    return this.activeSavesDir;
  }

  getCoversDir(): string {
    const dir = path.join(path.dirname(this.filePath), 'covers');
    try {
      fs.mkdirSync(dir, { recursive: true });
    } catch {
      // ignore
    }
    return dir;
  }

  setDetectedHardwareTier(tier: HardwareTierId): void {
    this.detectedHardwareTier = tier;
  }

  getDetectedHardwareTier(): HardwareTierId {
    return this.detectedHardwareTier;
  }

  getEffectiveHardwareTier(): HardwareTierId {
    return resolveEffectiveHardwareTier(this.data.settings.hardwareProfile, this.detectedHardwareTier);
  }

  private normalizeBookmarks(existing: StreamBookmark[]): StreamBookmark[] {
    const defaultsById = new Map(DEFAULT_BOOKMARKS.map((b) => [b.id, b]));
    return existing.map((item) => {
      const def = defaultsById.get(item.id);
      if (def) {
        return { ...def, ...item };
      }
      return { showOnHome: true, iconKey: 'custom', ...item };
    });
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
        const savedProfile = parsed.settings?.hardwareProfile;
        const validHardwareProfile: HardwareProfileId =
          savedProfile === 'auto' || (savedProfile && savedProfile in HARDWARE_PROFILES)
            ? savedProfile
            : DEFAULT_HARDWARE_PROFILE;

        // Migrate legacy v0.0.1–0.0.5 theme accent ids cleanly to v0.0.6+ palettes
        const accentMap: Record<string, ThemeAccent> = {
          cyan: 'console-ice',
          violet: 'violet-pulse',
          emerald: 'xbox-emerald',
          amber: 'amber-gold',
          rose: 'crimson-cinema',
          'console-ice': 'console-ice',
          'ps-cobalt': 'ps-cobalt',
          'xbox-emerald': 'xbox-emerald',
          'crimson-cinema': 'crimson-cinema',
          'amber-gold': 'amber-gold',
          'violet-pulse': 'violet-pulse',
          'rose-quartz': 'rose-quartz',
          'arctic-mint': 'arctic-mint',
          'dynamic-aurora': 'dynamic-aurora',
          'dynamic-prism': 'dynamic-prism',
          'dynamic-sunset': 'dynamic-sunset',
        };
        const rawAccent = parsed.settings?.themeAccent as string | undefined;
        const migratedAccent: ThemeAccent =
          (rawAccent && accentMap[rawAccent]) || defaultSettings.themeAccent;

        // Migrate legacy v0.0.1–0.0.5 background presets cleanly to v0.0.6 engines
        const bgMap: Record<string, BackgroundPreset> = {
          'ps-wave': 'silk-ribbons',
          'midnight-aurora': 'aurora-borealis',
          'obsidian-grid': 'synthwave-grid',
          'emerald-nebula': 'floating-bokeh',
          'minimal-dark': 'obsidian-minimal',
          'silk-ribbons': 'silk-ribbons',
          'solar-system': 'solar-system',
          'space-starfield': 'space-starfield',
          'synthwave-grid': 'synthwave-grid',
          'aurora-borealis': 'aurora-borealis',
          'floating-bokeh': 'floating-bokeh',
          constellations: 'constellations',
          'obsidian-minimal': 'obsidian-minimal',
          'cyber-neon-citadel': 'cyber-neon-citadel',
          'cyber-orbital-station': 'cyber-orbital-station',
          'cyber-horizon': 'cyber-horizon',
          'cyber-nebula-spire': 'cyber-nebula-spire',
          'cyber-holo-skyline': 'cyber-holo-skyline',
          'cyber-quantum-monolith': 'cyber-quantum-monolith',
          custom: 'custom',
        };
        const rawBg = parsed.settings?.backgroundPreset as string | undefined;
        const migratedBg: BackgroundPreset =
          (rawBg && bgMap[rawBg]) || defaultSettings.backgroundPreset;

        const mergedControllerMapping = {
          ...defaultSettings.controllerMapping,
          ...(parsed.settings?.controllerMapping ?? {}),
        };
        // Migrate earlier builds where quickMenu was mislabeled as Y / Triangle (Y is Quick Search).
        if (mergedControllerMapping.quickMenu === 'Y / Triangle') {
          mergedControllerMapping.quickMenu = defaultSettings.controllerMapping.quickMenu;
        }
        // Migrate earlier virtual cursor labels to L3 + R3 simultaneous stick-click toggle.
        if (
          mergedControllerMapping.virtualCursorToggle === 'RS Click / R3' ||
          mergedControllerMapping.virtualCursorToggle === 'View + Menu / R3' ||
          mergedControllerMapping.virtualCursorToggle === 'Start + Select / R3'
        ) {
          mergedControllerMapping.virtualCursorToggle =
            defaultSettings.controllerMapping.virtualCursorToggle;
        }

        const savedCursor = parsed.settings?.virtualCursor;
        const validSizes = ['small', 'medium', 'large', 'tv-xl'];
        const validGlows = ['subtle', 'balanced', 'vivid'];
        const validStyles = ['console-ring', 'modern-pointer', 'precision-dot', 'luminous-halo'];
        const mergedVirtualCursor = {
          size:
            savedCursor?.size && validSizes.includes(savedCursor.size)
              ? savedCursor.size
              : defaultSettings.virtualCursor.size,
          glow:
            savedCursor?.glow && validGlows.includes(savedCursor.glow)
              ? savedCursor.glow
              : defaultSettings.virtualCursor.glow,
          style:
            savedCursor?.style && validStyles.includes(savedCursor.style)
              ? savedCursor.style
              : defaultSettings.virtualCursor.style,
          showShortcutGuide:
            savedCursor?.showShortcutGuide !== undefined
              ? Boolean(savedCursor.showShortcutGuide)
              : defaultSettings.virtualCursor.showShortcutGuide,
          hasSeenCursorDrawerHint:
            savedCursor?.hasSeenCursorDrawerHint !== undefined
              ? Boolean(savedCursor.hasSeenCursorDrawerHint)
              : defaultSettings.virtualCursor.hasSeenCursorDrawerHint,
        };

        const validMaterials: SurfaceMaterial[] = [
          'matte-obsidian',
          'brushed-carbon',
          'ceramic-slate',
          'oled-contrast',
          'ps3-clear-glass',
          'smoked-glass',
        ];
        const savedMaterial = parsed.settings?.surfaceMaterial as SurfaceMaterial | undefined;
        const resolvedMaterial: SurfaceMaterial =
          savedMaterial && validMaterials.includes(savedMaterial)
            ? savedMaterial
            : parsed.settings?.ps3GlassMode
            ? 'ps3-clear-glass'
            : defaultSettings.surfaceMaterial;

        const validDepths: ShadowDepthIntensity[] = ['subtle', 'console', 'dramatic'];
        const savedDepth = parsed.settings?.shadowDepth as ShadowDepthIntensity | undefined;
        const resolvedDepth: ShadowDepthIntensity =
          savedDepth && validDepths.includes(savedDepth)
            ? savedDepth
            : defaultSettings.shadowDepth;

        const validBorders: TileBorderStyle[] = ['clean', 'luminous', 'beveled'];
        const savedBorder = parsed.settings?.tileBorderStyle as TileBorderStyle | undefined;
        const resolvedBorder: TileBorderStyle =
          savedBorder && validBorders.includes(savedBorder)
            ? savedBorder
            : defaultSettings.tileBorderStyle;

        const validSolarSystems: SolarSystemId[] = [
          'sol',
          'trappist-1',
          'alpha-centauri',
          'kepler-186',
        ];
        const savedSolar = parsed.settings?.solarSystemId as SolarSystemId | undefined;
        const resolvedSolarSystem: SolarSystemId =
          savedSolar && validSolarSystems.includes(savedSolar)
            ? savedSolar
            : defaultSettings.solarSystemId;

        const resolvedClassic = Boolean(parsed.settings?.classicUiMode);
        const resolvedXboxOne = resolvedClassic
          ? false
          : Boolean(parsed.settings?.xboxOneUiMode);
        const resolvedMinimalUi = resolvedClassic
          ? false
          : parsed.settings?.minimalUiMode !== undefined
          ? Boolean(parsed.settings.minimalUiMode)
          : DEFAULT_APPEARANCE_SETTINGS.minimalUiMode;
        const resolvedMinimalTheme =
          parsed.settings?.minimalUiTheme === 'light' ? 'light' : 'dark';

        const validDensities: TileDensity[] = ['cozy', 'balanced', 'spacious'];
        const savedDensity = parsed.settings?.tileDensity as TileDensity | undefined;
        const resolvedDensity: TileDensity =
          savedDensity && validDensities.includes(savedDensity)
            ? savedDensity
            : defaultSettings.tileDensity;

        const validScales: FocusScalePop[] = ['none', 'subtle', 'console'];
        const savedScale = parsed.settings?.focusScalePop as FocusScalePop | undefined;
        const resolvedFocusScale: FocusScalePop =
          savedScale && validScales.includes(savedScale)
            ? savedScale
            : defaultSettings.focusScalePop;

        const validTitleModes: TileTitlesMode[] = ['always', 'on-focus', 'minimal'];
        const savedTitleMode = parsed.settings?.tileTitlesMode as TileTitlesMode | undefined;
        const resolvedTitleMode: TileTitlesMode =
          savedTitleMode && validTitleModes.includes(savedTitleMode)
            ? savedTitleMode
            : defaultSettings.tileTitlesMode;

        const validTopBars: TopBarStyle[] = ['floating', 'full-width', 'minimal'];
        const savedTopBar = parsed.settings?.topBarStyle as TopBarStyle | undefined;
        const resolvedTopBar: TopBarStyle =
          savedTopBar && validTopBars.includes(savedTopBar)
            ? savedTopBar
            : defaultSettings.topBarStyle;

        const savedGlowPreset = parsed.settings?.focusGlow ?? defaultSettings.focusGlow;
        const rawGlowStrength = parsed.settings?.focusGlowStrength;
        const resolvedGlowStrength =
          typeof rawGlowStrength === 'number' && Number.isFinite(rawGlowStrength)
            ? Math.max(0, Math.min(100, Math.round(rawGlowStrength)))
            : savedGlowPreset === 'subtle'
            ? 25
            : savedGlowPreset === 'vivid'
            ? 100
            : 60;

        const validCornerRadii: CornerRadiusStyle[] = ['sharp', 'console', 'soft'];
        const rawCornerRadius = parsed.settings?.cornerRadius as CornerRadiusStyle | undefined;
        const resolvedCornerRadius: CornerRadiusStyle =
          rawCornerRadius && validCornerRadii.includes(rawCornerRadius)
            ? rawCornerRadius
            : parsed.settings?.tileCorners === 'sharp'
            ? 'sharp'
            : parsed.settings?.tileCorners === 'pill-soft'
            ? 'soft'
            : defaultSettings.cornerRadius;
        const resolvedTileCorners: TileCornerStyle =
          resolvedCornerRadius === 'sharp'
            ? 'sharp'
            : resolvedCornerRadius === 'soft'
            ? 'pill-soft'
            : 'rounded';

        const rawPanelOpacity = parsed.settings?.panelOpacity;
        const resolvedPanelOpacity =
          typeof rawPanelOpacity === 'number' && Number.isFinite(rawPanelOpacity)
            ? Math.max(25, Math.min(95, Math.round(rawPanelOpacity)))
            : defaultSettings.panelOpacity;

        const validReflections: GlassReflectionStyle[] = ['off', 'subtle', 'crisp'];
        const rawReflection = parsed.settings?.glassReflection as GlassReflectionStyle | undefined;
        const resolvedGlassReflection: GlassReflectionStyle =
          rawReflection && validReflections.includes(rawReflection)
            ? rawReflection
            : defaultSettings.glassReflection;

        return {
          settings: {
            ...defaultSettings,
            ...(parsed.settings ?? {}),
            classicUiMode: resolvedClassic,
            xboxOneUiMode: resolvedXboxOne,
            minimalUiMode: resolvedMinimalUi,
            minimalUiTheme: resolvedMinimalTheme,
            focusGlowStrength: resolvedGlowStrength,
            tileCorners: resolvedTileCorners,
            cornerRadius: resolvedCornerRadius,
            panelOpacity: resolvedPanelOpacity,
            glassReflection: resolvedGlassReflection,
            tileDensity: resolvedDensity,
            focusScalePop: resolvedFocusScale,
            tileTitlesMode: resolvedTitleMode,
            topBarStyle: resolvedTopBar,
            hardwareProfile: validHardwareProfile,
            themeAccent: migratedAccent,
            backgroundPreset: migratedBg,
            solarSystemId: resolvedSolarSystem,
            showSolarOrbitTrackers:
              parsed.settings?.showSolarOrbitTrackers !== undefined
                ? Boolean(parsed.settings.showSolarOrbitTrackers)
                : defaultSettings.showSolarOrbitTrackers,
            surfaceMaterial: resolvedMaterial,
            ps3GlassMode: resolvedMaterial === 'ps3-clear-glass',
            shadowDepth: resolvedDepth,
            tileBorderStyle: resolvedBorder,
            ps1BiosDir: parsed.settings?.ps1BiosDir || defaultSettings.ps1BiosDir,
            ps2BiosDir: parsed.settings?.ps2BiosDir || defaultSettings.ps2BiosDir,
            romDirectories: {
              ...defaultSettings.romDirectories,
              ...(parsed.settings?.romDirectories ?? {}),
            },
            controllerMapping: mergedControllerMapping,
            virtualCursor: mergedVirtualCursor,
            onScreenKeyboard: (() => {
              const rawOsk = parsed.settings?.onScreenKeyboard;
              const validStyleModes: OnScreenKeyboardStyleMode[] = [
                'ui-default',
                'xbox-dark',
                'crystal-glass',
                'oled-black',
                'high-contrast',
              ];
              const validOskSizes: OnScreenKeyboardSize[] = ['compact', 'standard', 'large'];
              const validOskLayouts: OnScreenKeyboardLayout[] = ['qwerty-console', 'compact-grid'];
              const rawOpacity = rawOsk?.opacity;
              return {
                enabled:
                  rawOsk?.enabled !== undefined
                    ? Boolean(rawOsk.enabled)
                    : defaultSettings.onScreenKeyboard.enabled,
                autoOpenOnControllerInput:
                  rawOsk?.autoOpenOnControllerInput !== undefined
                    ? Boolean(rawOsk.autoOpenOnControllerInput)
                    : defaultSettings.onScreenKeyboard.autoOpenOnControllerInput,
                styleMode:
                  rawOsk?.styleMode && validStyleModes.includes(rawOsk.styleMode)
                    ? rawOsk.styleMode
                    : defaultSettings.onScreenKeyboard.styleMode,
                size:
                  rawOsk?.size && validOskSizes.includes(rawOsk.size)
                    ? rawOsk.size
                    : defaultSettings.onScreenKeyboard.size,
                layout:
                  rawOsk?.layout && validOskLayouts.includes(rawOsk.layout)
                    ? rawOsk.layout
                    : defaultSettings.onScreenKeyboard.layout,
                opacity:
                  typeof rawOpacity === 'number' && Number.isFinite(rawOpacity)
                    ? Math.max(50, Math.min(98, Math.round(rawOpacity)))
                    : defaultSettings.onScreenKeyboard.opacity,
                showQuickHints:
                  rawOsk?.showQuickHints !== undefined
                    ? Boolean(rawOsk.showQuickHints)
                    : defaultSettings.onScreenKeyboard.showQuickHints,
              };
            })(),
            mediaWebSite: {
              ...defaultSettings.mediaWebSite,
              ...(parsed.settings?.mediaWebSite ?? {}),
            },
            fullscreenSettings: (() => {
              const rawFs = parsed.settings?.fullscreenSettings;
              const validModes: WindowMode[] = ['fullscreen', 'borderless', 'windowed'];
              const resolvedMode: WindowMode =
                rawFs?.windowMode && validModes.includes(rawFs.windowMode)
                  ? rawFs.windowMode
                  : 'fullscreen';
              return {
                ...defaultSettings.fullscreenSettings,
                ...(rawFs ?? {}),
                windowMode: resolvedMode,
                launchInFullscreen: resolvedMode === 'fullscreen',
              };
            })(),
            musicLibrary: {
              ...defaultSettings.musicLibrary,
              ...(parsed.settings?.musicLibrary ?? {}),
              tracks: Array.isArray(parsed.settings?.musicLibrary?.tracks)
                ? parsed.settings!.musicLibrary!.tracks
                : defaultSettings.musicLibrary.tracks,
            },
            mobileGames: {
              ...defaultSettings.mobileGames,
              ...(parsed.settings?.mobileGames ?? {}),
              customLauncherPaths: {
                ...defaultSettings.mobileGames.customLauncherPaths,
                ...(parsed.settings?.mobileGames?.customLauncherPaths ?? {}),
              },
              entries: Array.isArray(parsed.settings?.mobileGames?.entries)
                ? parsed.settings!.mobileGames!.entries
                : defaultSettings.mobileGames.entries,
            },
            musicFadeDurationSec:
              typeof parsed.settings?.musicFadeDurationSec === 'number' &&
              Number.isFinite(parsed.settings.musicFadeDurationSec)
                ? Math.max(1.0, Math.min(6.0, Math.round(parsed.settings.musicFadeDurationSec * 10) / 10))
                : defaultSettings.musicFadeDurationSec,
            gitRepoPath:
              typeof parsed.settings?.gitRepoPath === 'string'
                ? parsed.settings.gitRepoPath
                : defaultSettings.gitRepoPath,
          },
          games: Array.isArray(parsed.games) ? parsed.games : [],
          media: Array.isArray(parsed.media) ? parsed.media : [],
          bookmarks: Array.isArray(parsed.bookmarks)
            ? this.normalizeBookmarks(parsed.bookmarks)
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
    // Keep surfaceMaterial and ps3GlassMode cleanly synchronized
    const syncedPatch: Partial<AppSettings> = { ...partial };
    if (partial.surfaceMaterial !== undefined && partial.ps3GlassMode === undefined) {
      syncedPatch.ps3GlassMode = partial.surfaceMaterial === 'ps3-clear-glass';
    } else if (partial.ps3GlassMode !== undefined && partial.surfaceMaterial === undefined) {
      syncedPatch.surfaceMaterial = partial.ps3GlassMode ? 'ps3-clear-glass' : 'smoked-glass';
    }
    // Keep xboxOneUiMode and classicUiMode mutually exclusive cleanly
    if (partial.xboxOneUiMode === true && partial.classicUiMode === undefined) {
      syncedPatch.classicUiMode = false;
    } else if (partial.classicUiMode === true && partial.xboxOneUiMode === undefined) {
      syncedPatch.xboxOneUiMode = false;
      if (partial.minimalUiMode === undefined) {
        syncedPatch.minimalUiMode = false;
      }
    }
    if (partial.minimalUiMode === true && partial.classicUiMode === undefined) {
      syncedPatch.classicUiMode = false;
    }
    // Keep focusGlow preset and fine-grained focusGlowStrength slider synchronized
    if (partial.focusGlowStrength !== undefined && partial.focusGlow === undefined) {
      const clamped = Math.max(0, Math.min(100, Math.round(partial.focusGlowStrength)));
      syncedPatch.focusGlowStrength = clamped;
      syncedPatch.focusGlow = clamped <= 35 ? 'subtle' : clamped >= 75 ? 'vivid' : 'balanced';
    } else if (partial.focusGlow !== undefined && partial.focusGlowStrength === undefined) {
      syncedPatch.focusGlowStrength =
        partial.focusGlow === 'subtle' ? 25 : partial.focusGlow === 'vivid' ? 100 : 60;
    }
    // Clamp panelOpacity and keep cornerRadius <-> tileCorners cleanly synchronized
    if (partial.panelOpacity !== undefined) {
      syncedPatch.panelOpacity = Math.max(25, Math.min(95, Math.round(partial.panelOpacity)));
    }
    if (partial.cornerRadius !== undefined && partial.tileCorners === undefined) {
      syncedPatch.tileCorners =
        partial.cornerRadius === 'sharp'
          ? 'sharp'
          : partial.cornerRadius === 'soft'
          ? 'pill-soft'
          : 'rounded';
    } else if (partial.tileCorners !== undefined && partial.cornerRadius === undefined) {
      syncedPatch.cornerRadius =
        partial.tileCorners === 'sharp'
          ? 'sharp'
          : partial.tileCorners === 'pill-soft'
          ? 'soft'
          : 'console';
    }
    this.data.settings = {
      ...current,
      ...syncedPatch,
      romDirectories: {
        ...current.romDirectories,
        ...(partial.romDirectories ?? {}),
      },
      controllerMapping: {
        ...current.controllerMapping,
        ...(partial.controllerMapping ?? {}),
      },
      virtualCursor: {
        ...current.virtualCursor,
        ...(partial.virtualCursor ?? {}),
      },
      onScreenKeyboard: {
        ...current.onScreenKeyboard,
        ...(partial.onScreenKeyboard ?? {}),
        opacity:
          partial.onScreenKeyboard?.opacity !== undefined
            ? Math.max(50, Math.min(98, Math.round(partial.onScreenKeyboard.opacity)))
            : current.onScreenKeyboard.opacity,
      },
      mediaWebSite: {
        ...current.mediaWebSite,
        ...(partial.mediaWebSite ?? {}),
      },
      fullscreenSettings: (() => {
        const mergedFs = {
          ...current.fullscreenSettings,
          ...(partial.fullscreenSettings ?? {}),
        };
        if (partial.fullscreenSettings?.windowMode !== undefined) {
          mergedFs.launchInFullscreen = partial.fullscreenSettings.windowMode === 'fullscreen';
        } else if (partial.fullscreenSettings?.launchInFullscreen !== undefined) {
          mergedFs.windowMode = partial.fullscreenSettings.launchInFullscreen
            ? 'fullscreen'
            : current.fullscreenSettings.windowMode === 'windowed'
            ? 'windowed'
            : 'borderless';
        }
        return mergedFs;
      })(),
      musicLibrary: {
        ...current.musicLibrary,
        ...(partial.musicLibrary ?? {}),
        tracks:
          partial.musicLibrary?.tracks !== undefined
            ? partial.musicLibrary.tracks
            : current.musicLibrary.tracks,
      },
      mobileGames: {
        ...current.mobileGames,
        ...(partial.mobileGames ?? {}),
        customLauncherPaths: {
          ...current.mobileGames.customLauncherPaths,
          ...(partial.mobileGames?.customLauncherPaths ?? {}),
        },
        entries:
          partial.mobileGames?.entries !== undefined
            ? partial.mobileGames.entries
            : current.mobileGames.entries,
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

    for (const biosDir of [this.data.settings.ps1BiosDir, this.data.settings.ps2BiosDir]) {
      if (!biosDir) continue;
      try {
        fs.mkdirSync(biosDir, { recursive: true });
      } catch {
        // Ignore directory creation failures for custom unmounted drives
      }
    }
  }
}
