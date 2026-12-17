import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  X,
} from 'lucide-react';
import {
  createBaseAppSettings,
  DEFAULT_ON_SCREEN_KEYBOARD_SETTINGS,
  resolveEffectiveHardwareTier,
} from '@shared/defaults';
import {
  AppSettings,
  ConsoleBiosStatus,
  ConsolePlatform,
  ControllerDbStatus,
  EmulatorInfo,
  EmulatorInstallProgress,
  GameRom,
  MediaFile,
  MediaRuntimeInfo,
  NavTab,
  ProfileAvatarId,
  ProfilesSnapshot,
  RunningGameSession,
  StreamBookmark,
  UserProfile,
  VcRedistStatus,
  WindowMode,
  XboxSystemStatus,
} from '@shared/types';
import { TitleBar } from './components/TitleBar';
import { TopStatusBar } from './components/TopStatusBar';
import { SidebarDock } from './components/SidebarDock';
import { ConsoleTopBar } from './components/ConsoleTopBar';
import { CONSOLE_APP_META } from './components/ConsoleAppChrome';
import { ConsoleActionBar } from './components/ConsoleActionBar';
import { ControlCenterDrawer } from './components/ControlCenterDrawer';
import { CrossfadeIcon } from './components/CrossfadeIcon';
import { EmulatorLaunchOverlay, EmulatorLaunchState } from './components/EmulatorLaunchOverlay';
import { GuideSubView, XboxGuideOverlay } from './components/XboxGuideOverlay';
import { SplashScreen } from './components/SplashScreen';
import { ProfileSelectScreen } from './components/ProfileSelectScreen';
import { WelcomeScreen } from './components/WelcomeScreen';
import {
  InputDeviceProvider,
} from './components/XboxButtonGlyph';
import { DynamicBackground } from './components/DynamicBackground';
import { OnScreenKeyboard, OskShortcutAction } from './components/OnScreenKeyboard';
import { SolarSystemExplorer } from './components/SolarSystemExplorer';
import { VirtualCursorOverlay } from './components/VirtualCursorOverlay';
import { HomePage } from './pages/HomePage';
import { RetroVaultPage } from './pages/RetroVaultPage';
import { MediaPlayerPage } from './pages/MediaPlayerPage';
import { StreamPortalPage, WebviewElement } from './pages/StreamPortalPage';
import { BrowserGamesPage } from './pages/BrowserGamesPage';
import { MobileGamesPage } from './pages/MobileGamesPage';
import { EngineSetupPage } from './pages/EngineSetupPage';
import { SettingsPage, SettingsSectionId, SettingsTargetId } from './pages/SettingsPage';
import { useStaticHardwareStats } from './hooks/useSystemStats';
import { useWeather } from './hooks/useWeather';
import {
  getConnectedControllerIds,
  useGamepadNavigation,
} from './hooks/useGamepadNavigation';
import { uiAudio } from './utils/uiAudio';
import { WebviewMouseActions } from './utils/webviewMouse';
import {
  inspectFocusedWebviewInput,
  submitWebviewInput,
  syncValueToWebviewInput,
} from './utils/webviewKeyboard';

type OskTarget =
  | { kind: 'dom'; el: HTMLInputElement | HTMLTextAreaElement }
  | { kind: 'webview'; webview: WebviewElement }
  | { kind: 'preview' };

interface OskState {
  open: boolean;
  target: OskTarget | null;
  label: string;
  value: string;
  caret: number;
  isPassword: boolean;
}

function writeValueToDomInput(
  el: HTMLInputElement | HTMLTextAreaElement,
  nextValue: string,
  caret: number
): void {
  if (!el.isConnected) return;
  const tag = el.tagName.toLowerCase();
  const proto =
    tag === 'textarea' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
  const nativeSetter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
  if (nativeSetter) {
    nativeSetter.call(el, nextValue);
  } else {
    el.value = nextValue;
  }
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
  if (typeof el.setSelectionRange === 'function') {
    try {
      el.setSelectionRange(caret, caret);
    } catch {
      // Some input types (e.g. email/url/number) may disallow setSelectionRange
    }
  }
}

const TAB_ORDER: Array<'home' | 'vault' | 'media' | 'stream' | 'games' | 'mobile' | 'settings'> = [
  'home',
  'vault',
  'media',
  'stream',
  'games',
  'mobile',
  'settings',
];

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [appVersion, setAppVersion] = useState('0.1.3');
  const [runtimesDir, setRuntimesDir] = useState('./runtimes/');
  const [isFullscreen, setIsFullscreen] = useState(true);
  const [windowMode, setWindowMode] = useState<WindowMode>('fullscreen');
  const [streamLaunchUrl, setStreamLaunchUrl] = useState<string | null>(null);
  const [quickMenuOpen, setQuickMenuOpen] = useState(false);
  const [guideMenuOpen, setGuideMenuOpen] = useState(false);
  const [guideInitialSubView, setGuideInitialSubView] = useState<GuideSubView | null>(null);
  const [guideTargetSettingId, setGuideTargetSettingId] = useState<SettingsTargetId | null>(null);
  const [guideActiveSubView, setGuideActiveSubView] = useState<GuideSubView>('main');
  const [cursorAutoHidden, setCursorAutoHidden] = useState(false);
  const [fsBarPeek, setFsBarPeek] = useState(false);
  const [bootStage, setBootStage] = useState<'splash' | 'profile-select' | 'welcome' | 'ready'>(
    'splash'
  );
  const [profileSwitcherOpen, setProfileSwitcherOpen] = useState(false);
  const [profilesState, setProfilesState] = useState<ProfilesSnapshot>({
    profiles: [
      {
        id: 'player-1',
        name: 'Player 1',
        avatarId: 'nebula-prism',
        customAvatarPath: null,
        createdAt: '',
        lastUsedAt: '',
      },
    ],
    activeProfileId: 'player-1',
    activePartition: 'persist:profile_player-1',
    activeSavesDir: '',
    maxProfiles: 3,
  });
  const [welcomeProfile, setWelcomeProfile] = useState<UserProfile | null>(null);
  const [focusRevision, setFocusRevision] = useState(0);
  const [ambientColor, setAmbientColor] = useState<string | null>(null);
  const [launchingApp, setLaunchingApp] = useState<Exclude<NavTab, 'home'> | null>(null);
  const [vaultInitialPlatform, setVaultInitialPlatform] = useState<ConsolePlatform | null>(null);
  const [setupFocusPlatform, setSetupFocusPlatform] = useState<ConsolePlatform | null>(null);
  const [settingsInitialSection, setSettingsInitialSection] = useState<SettingsSectionId | null>(
    null
  );
  const [settingsTargetId, setSettingsTargetId] = useState<SettingsTargetId | null>(null);
  const [pageOverlayOpen, setPageOverlayOpen] = useState(false);
  const [solarExplorerOpen, setSolarExplorerOpen] = useState(false);
  const [browserGameActive, setBrowserGameActive] = useState(false);
  const [mobileGameActive, setMobileGameActive] = useState(false);
  const [streamFullscreen, setStreamFullscreen] = useState(false);
  const [mediaFullscreen, setMediaFullscreen] = useState(false);
  const [gameFullscreen, setGameFullscreen] = useState(false);
  const [mobileFullscreen, setMobileFullscreen] = useState(false);
  const [runningGame, setRunningGame] = useState<RunningGameSession | null>(null);
  const [emulatorLaunchState, setEmulatorLaunchState] = useState<EmulatorLaunchState | null>(null);
  const streamEnteredOsFsRef = useRef(false);
  const mediaEnteredOsFsRef = useRef(false);
  const gameEnteredOsFsRef = useRef(false);
  const mobileEnteredOsFsRef = useRef(false);
  const mainScrollRef = useRef<HTMLElement | null>(null);
  const launchSplashTimerRef = useRef<number | null>(null);
  const emulatorOverlayTimerRef = useRef<number | null>(null);
  const pageBackHandlerRef = useRef<(() => boolean) | null>(null);
  const guideBackHandlerRef = useRef<(() => boolean) | null>(null);
  const profileBackHandlerRef = useRef<(() => boolean) | null>(null);
  const pageQuickActionHandlerRef = useRef<(() => boolean) | null>(null);
  const pageMenuActionHandlerRef = useRef<(() => boolean) | null>(null);
  const openBrowserGamesMenuRef = useRef<(() => void) | null>(null);
  const openMobileGamesMenuRef = useRef<(() => void) | null>(null);
  const openStreamMenuRef = useRef<(() => void) | null>(null);
  const settingsSaveSeqRef = useRef(0);
  const tabOriginRef = useRef<NavTab | null>(null);
  const [guideOriginAnchor, setGuideOriginAnchor] = useState<{
    side: 'left' | 'right' | 'center';
    xPct: number;
    yPct: number;
  } | null>(null);
  const guideOriginGetterRef = useRef<
    () => { side: 'left' | 'right' | 'center'; xPct: number; yPct: number }
  >(() => ({ side: 'left', xPct: 8, yPct: 12 }));

  const registerPageBackHandler = useCallback((handler: (() => boolean) | null) => {
    pageBackHandlerRef.current = handler;
  }, []);

  const registerGuideBackHandler = useCallback((handler: (() => boolean) | null) => {
    guideBackHandlerRef.current = handler;
  }, []);

  const registerProfileBackHandler = useCallback((handler: (() => boolean) | null) => {
    profileBackHandlerRef.current = handler;
  }, []);

  const registerOpenBrowserGamesMenu = useCallback((handler: (() => void) | null) => {
    openBrowserGamesMenuRef.current = handler;
  }, []);

  const registerOpenMobileGamesMenu = useCallback((handler: (() => void) | null) => {
    openMobileGamesMenuRef.current = handler;
  }, []);

  const registerOpenStreamMenu = useCallback((handler: (() => void) | null) => {
    openStreamMenuRef.current = handler;
  }, []);

  const registerPageQuickActionHandler = useCallback((handler: (() => boolean) | null) => {
    pageQuickActionHandlerRef.current = handler;
  }, []);

  const registerPageMenuActionHandler = useCallback((handler: (() => boolean) | null) => {
    pageMenuActionHandlerRef.current = handler;
  }, []);

  const [settings, setSettings] = useState<AppSettings>(() => createBaseAppSettings());
  const [games, setGames] = useState<GameRom[]>([]);
  const [media, setMedia] = useState<MediaFile[]>([]);
  const [activeMedia, setActiveMedia] = useState<MediaFile | null>(null);
  const [bookmarks, setBookmarks] = useState<StreamBookmark[]>([]);
  const [emulators, setEmulators] = useState<EmulatorInfo[]>([]);
  const [mediaRuntimes, setMediaRuntimes] = useState<MediaRuntimeInfo[]>([]);
  const [vcRedist, setVcRedist] = useState<VcRedistStatus | null>(null);
  const [controllerDb, setControllerDb] = useState<ControllerDbStatus | null>(null);
  const [xboxStatus, setXboxStatus] = useState<XboxSystemStatus | null>(null);
  const [biosStatus, setBiosStatus] = useState<ConsoleBiosStatus | null>(null);
  const [installProgress, setInstallProgress] = useState<EmulatorInstallProgress | null>(null);
  const [scanningRoms, setScanningRoms] = useState(false);
  const [blockedAdsCount, setBlockedAdsCount] = useState(0);
  const [toast, setToast] = useState<{ id: number; type: 'info' | 'error'; message: string } | null>(
    null
  );
  const toastTimerRef = useRef<number | null>(null);
  const toastSeqRef = useRef(0);

  const webviewActionsRef = useRef<WebviewMouseActions | null>(null);
  const activeWebviewGetterRef = useRef<(() => WebviewElement | null) | null>(null);
  const oskShortcutHandlerRef = useRef<((action: OskShortcutAction) => boolean) | null>(null);
  const webviewClickInspectTimerRef = useRef<number | null>(null);

  const [oskState, setOskState] = useState<OskState>({
    open: false,
    target: null,
    label: '',
    value: '',
    caret: 0,
    isPassword: false,
  });

  const registerWebviewActions = useCallback((actions: WebviewMouseActions | null) => {
    webviewActionsRef.current = actions;
  }, []);

  const registerWebviewElement = useCallback((getter: (() => WebviewElement | null) | null) => {
    activeWebviewGetterRef.current = getter;
  }, []);

  const registerOskShortcutHandler = useCallback(
    (handler: ((action: OskShortcutAction) => boolean) | null) => {
      oskShortcutHandlerRef.current = handler;
    },
    []
  );

  const showToast = useCallback((type: 'info' | 'error', message: string) => {
    if (type === 'error') {
      uiAudio.playError();
    } else {
      uiAudio.playToast();
    }
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    toastSeqRef.current += 1;
    const id = toastSeqRef.current;
    setToast({ id, type, message });
    toastTimerRef.current = window.setTimeout(() => {
      toastTimerRef.current = null;
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 4500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = null;
      }
    };
  }, []);

  const refreshEmulatorStatuses = useCallback(async () => {
    if (!window.electronAPI) return;
    const res = await window.electronAPI.emulators.getStatuses();
    setEmulators(res.emulators);
    setMediaRuntimes(res.mediaRuntimes);
    setVcRedist(res.vcRedist);
    setControllerDb(res.controllerDb);
    setXboxStatus(res.xbox);
    setBiosStatus(res.bios ?? null);
  }, []);

  const handleToggleFullscreen = useCallback(async (force?: boolean) => {
    if (!window.electronAPI) return;
    const next =
      typeof force === 'boolean'
        ? await window.electronAPI.window.setFullscreen(force)
        : await window.electronAPI.window.toggleFullscreen();
    setIsFullscreen(next);
  }, []);

  const handleSetWindowMode = useCallback(
    async (mode: WindowMode) => {
      setWindowMode(mode);
      setSettings((prev) => ({
        ...prev,
        fullscreenSettings: {
          ...prev.fullscreenSettings,
          windowMode: mode,
          launchInFullscreen: mode === 'fullscreen',
        },
      }));
      if (!window.electronAPI) return;
      const applied = await window.electronAPI.window.setWindowMode(mode, {
        activeTab,
        guideMenuOpen,
      });
      setWindowMode(applied);
      const fsNow = await window.electronAPI.window.isFullscreen();
      setIsFullscreen(fsNow);
    },
    [activeTab, guideMenuOpen]
  );

  const handleToggleStreamFullscreen = useCallback(
    async (force?: boolean) => {
      const next = typeof force === 'boolean' ? force : !streamFullscreen;
      setStreamFullscreen(next);
      if (next) {
        if (!isFullscreen) {
          streamEnteredOsFsRef.current = true;
          await handleToggleFullscreen(true);
        }
      } else if (streamEnteredOsFsRef.current) {
        streamEnteredOsFsRef.current = false;
        await handleToggleFullscreen(false);
      }
    },
    [handleToggleFullscreen, isFullscreen, streamFullscreen]
  );

  // Stream Portal & 4K Media ALWAYS open in windowed mode (never auto-fullscreen on launch, Home open, or tab switch)
  const handleToggleMediaFullscreen = useCallback(
    async (force?: boolean) => {
      const next = typeof force === 'boolean' ? force : !mediaFullscreen;
      setMediaFullscreen(next);
      if (next) {
        if (!isFullscreen) {
          mediaEnteredOsFsRef.current = true;
          await handleToggleFullscreen(true);
        }
      } else if (mediaEnteredOsFsRef.current) {
        mediaEnteredOsFsRef.current = false;
        await handleToggleFullscreen(false);
      }
    },
    [handleToggleFullscreen, isFullscreen, mediaFullscreen]
  );

  const handleToggleGameFullscreen = useCallback(
    async (force?: boolean) => {
      const next = typeof force === 'boolean' ? force : !gameFullscreen;
      setGameFullscreen(next);
      if (next) {
        if (!isFullscreen) {
          gameEnteredOsFsRef.current = true;
          await handleToggleFullscreen(true);
        }
      } else if (gameEnteredOsFsRef.current) {
        gameEnteredOsFsRef.current = false;
        await handleToggleFullscreen(false);
      }
    },
    [gameFullscreen, handleToggleFullscreen, isFullscreen]
  );

  const handleToggleMobileFullscreen = useCallback(
    async (force?: boolean) => {
      const next = typeof force === 'boolean' ? force : !mobileFullscreen;
      setMobileFullscreen(next);
      if (next) {
        if (!isFullscreen) {
          mobileEnteredOsFsRef.current = true;
          await handleToggleFullscreen(true);
        }
      } else if (mobileEnteredOsFsRef.current) {
        mobileEnteredOsFsRef.current = false;
        await handleToggleFullscreen(false);
      }
    },
    [handleToggleFullscreen, isFullscreen, mobileFullscreen]
  );

  useEffect(() => {
    setStreamFullscreen(false);
    setMediaFullscreen(false);
    setGameFullscreen(false);
    setMobileFullscreen(false);
    setFsBarPeek(false);
    if (mainScrollRef.current) {
      mainScrollRef.current.scrollTop = 0;
    }
    if (typeof document !== 'undefined') {
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    }
    if (activeTab !== 'stream' && streamEnteredOsFsRef.current) {
      streamEnteredOsFsRef.current = false;
      void handleToggleFullscreen(false);
    }
    if (activeTab !== 'media' && mediaEnteredOsFsRef.current) {
      mediaEnteredOsFsRef.current = false;
      void handleToggleFullscreen(false);
    }
    if (activeTab !== 'games' && gameEnteredOsFsRef.current) {
      gameEnteredOsFsRef.current = false;
      void handleToggleFullscreen(false);
    }
    if (activeTab !== 'mobile' && mobileEnteredOsFsRef.current) {
      mobileEnteredOsFsRef.current = false;
      void handleToggleFullscreen(false);
    }
  }, [activeTab, handleToggleFullscreen]);

  useEffect(() => {
    if (!window.electronAPI) return;

    window.electronAPI.app.getVersion().then(setAppVersion).catch(() => undefined);
    window.electronAPI.app
      .getPaths()
      .then((p) => setRuntimesDir(p.runtimesDir))
      .catch(() => undefined);

    window.electronAPI.window.isFullscreen().then(setIsFullscreen).catch(() => undefined);
    window.electronAPI.window.getWindowMode?.().then(setWindowMode).catch(() => undefined);
    window.electronAPI.window
      .consumeResumeState?.()
      .then((resume) => {
        if (!resume) return;
        setBootStage('ready');
        if (resume.activeTab) setActiveTab(resume.activeTab);
        if (resume.guideMenuOpen) setGuideMenuOpen(true);
      })
      .catch(() => undefined);

    window.electronAPI.profiles
      ?.list()
      .then((pSnap) => {
        setProfilesState(pSnap);
      })
      .catch(() => undefined);

    window.electronAPI.library.getSnapshot().then((snap) => {
      setSettings(snap.settings);
      if (snap.settings.fullscreenSettings?.windowMode) {
        setWindowMode(snap.settings.fullscreenSettings.windowMode);
      }
      if (snap.settings.showSplashScreen === false) {
        setBootStage((prev) => (prev === 'splash' ? 'profile-select' : prev));
      }
      setGames(snap.games);
      setMedia(snap.media);
      setBookmarks(snap.bookmarks);
    });

    refreshEmulatorStatuses();
    window.electronAPI.stream.getBlockedCount().then(setBlockedAdsCount).catch(() => undefined);

    const unsubProgress = window.electronAPI.emulators.onProgress((prog) => {
      setInstallProgress(prog);
    });
    const unsubBlocked = window.electronAPI.stream.onBlockedCount(setBlockedAdsCount);
    const unsubFs = window.electronAPI.window.onFullscreenChange((fsState) => {
      setIsFullscreen(fsState);
      if (!fsState && document.fullscreenElement) {
        document.exitFullscreen().catch(() => undefined);
      }
    });
    const unsubWinMode = window.electronAPI.window.onWindowModeChange?.((mode) => {
      setWindowMode(mode);
    });
    const unsubExitFsShortcut = window.electronAPI.window.onExitFullscreenShortcut(() => {
      setIsFullscreen(false);
    });
    window.electronAPI.library
      .getRunningGame()
      .then((active) => setRunningGame(active))
      .catch(() => undefined);

    const unsubGameStarted = window.electronAPI.library.onGameStarted((session) => {
      setRunningGame(session);
      setEmulatorLaunchState((prev) =>
        prev
          ? {
              ...prev,
              stage: 'active',
              statusText: `${session.emulatorName} running — Enjoy ${session.gameTitle}!`,
            }
          : null
      );
      if (emulatorOverlayTimerRef.current) window.clearTimeout(emulatorOverlayTimerRef.current);
      emulatorOverlayTimerRef.current = window.setTimeout(() => {
        setEmulatorLaunchState(null);
      }, 900);
    });
    const unsubGlobalGuide = window.electronAPI.library.onGlobalGuideTrigger(() => {
      setQuickMenuOpen(false);
      setGuideMenuOpen(true);
      setFocusRevision((rev) => rev + 1);
      uiAudio.playMenuOpen();
    });
    const unsubGameExit = window.electronAPI.library.onGameExited((info) => {
      if (emulatorOverlayTimerRef.current) window.clearTimeout(emulatorOverlayTimerRef.current);
      setEmulatorLaunchState(null);
      setRunningGame(null);
      uiAudio.setDuckReason('game', false);
      setFocusRevision((rev) => rev + 1);
      window.electronAPI.library.getSnapshot().then((snap) => setGames(snap.games));
      showToast(
        info.code === -1 ? 'error' : 'info',
        info.code === -1
          ? 'Emulator failed to start or exited unexpectedly.'
          : 'Welcome back! Emulator session closed.'
      );
    });

    const unsubMobileExit = window.electronAPI.mobileGames?.onLauncherExited((info) => {
      setMobileGameActive(false);
      uiAudio.setDuckReason('mobile-games', false);
      setFocusRevision((rev) => rev + 1);
      showToast(
        info.code === -1 ? 'error' : 'info',
        info.code === -1
          ? 'Mobile launcher failed to start or exited unexpectedly.'
          : 'Welcome back! Mobile launcher session closed.'
      );
    });

    return () => {
      unsubProgress();
      unsubBlocked();
      unsubFs();
      unsubWinMode?.();
      unsubExitFsShortcut();
      unsubGameStarted();
      unsubGlobalGuide();
      unsubGameExit();
      unsubMobileExit?.();
    };
  }, [refreshEmulatorStatuses, showToast]);

  useEffect(() => {
    if (activeTab !== 'home') {
      setAmbientColor(null);
    }
    // Sync 432Hz ambient synth mood; active playback inside Stream Portal, Browser Games & 4K Media handles ducking directly.
    uiAudio.setMood(activeTab);
    if (activeTab !== 'stream') {
      uiAudio.setDuckReason('stream', false);
    }
    if (activeTab !== 'games') {
      setBrowserGameActive(false);
      uiAudio.setDuckReason('browser-games', false);
    } else {
      uiAudio.setDuckReason('browser-games', browserGameActive);
    }
    if (activeTab !== 'mobile') {
      setMobileGameActive(false);
      uiAudio.setDuckReason('mobile-games', false);
    } else {
      uiAudio.setDuckReason('mobile-games', mobileGameActive);
    }
    if (activeTab !== 'media') {
      uiAudio.setDuckReason('media', false);
      uiAudio.setDuckReason('media-web', false);
    }
  }, [activeTab, browserGameActive, mobileGameActive]);

  // Hold background menu music softly muted during the Splash boot chime, then fade in smoothly (~2.0s)
  useEffect(() => {
    uiAudio.setDuckReason('splash', bootStage === 'splash');
  }, [bootStage]);

  // Keep UI Audio & Multi-Instrument Music Engine synced strictly with primitive audio dependencies
  // so changing unrelated UI, cursor, or display settings never interrupts or restarts playback.
  const musicTracksSig = settings.musicLibrary.tracks
    .map((t) => `${t.id}:${t.filePath}`)
    .join('|');
  useEffect(() => {
    uiAudio.configure({
      uiSoundsEnabled: settings.uiSoundsEnabled,
      ambientAudioEnabled: settings.ambientAudioEnabled,
      audioVolume: settings.audioVolume,
      musicFadeDurationSec: settings.musicFadeDurationSec,
      classicUiMode: settings.classicUiMode,
      musicLibrary: {
        folderPath: settings.musicLibrary.folderPath,
        sourceMode: settings.musicLibrary.sourceMode,
        builtInTrack: settings.musicLibrary.builtInTrack,
        activeCustomTrackId: settings.musicLibrary.activeCustomTrackId,
        loop: settings.musicLibrary.loop,
        shuffle: settings.musicLibrary.shuffle,
        cycleMenuMusic: settings.musicLibrary.cycleMenuMusic,
        tracks: settings.musicLibrary.tracks,
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    settings.uiSoundsEnabled,
    settings.ambientAudioEnabled,
    settings.audioVolume,
    settings.musicFadeDurationSec,
    settings.classicUiMode,
    settings.musicLibrary.folderPath,
    settings.musicLibrary.sourceMode,
    settings.musicLibrary.builtInTrack,
    settings.musicLibrary.activeCustomTrackId,
    settings.musicLibrary.loop,
    settings.musicLibrary.shuffle,
    settings.musicLibrary.cycleMenuMusic,
    musicTracksSig,
  ]);

  // Static hardware telemetry at root — live 2s CPU/RAM ticks are isolated inside leaf overlays/Settings for 60 FPS!
  const telemetry = useStaticHardwareStats();
  const weather = useWeather(
    settings.weatherAutoDetect,
    settings.weatherCity,
    settings.weatherUnit
  );

  const activeProfile =
    profilesState.profiles.find((p) => p.id === profilesState.activeProfileId) ??
    profilesState.profiles[0] ??
    null;

  const handleSelectProfile = useCallback(
    async (profile: UserProfile) => {
      setProfileSwitcherOpen(false);
      if (window.electronAPI?.profiles) {
        const res = await window.electronAPI.profiles.select(profile.id);
        setProfilesState(res.profiles);
        setSettings(res.snapshot.settings);
        setGames(res.snapshot.games);
        setMedia(res.snapshot.media);
        setBookmarks(res.snapshot.bookmarks);
        setActiveMedia(null);
      }
      setWelcomeProfile(profile);
      setBootStage('welcome');
      setActiveTab('home');
      setFocusRevision((rev) => rev + 1);
    },
    []
  );

  const handleCreateProfile = useCallback(
    async (input: { name: string; avatarId: ProfileAvatarId }) => {
      if (!window.electronAPI?.profiles) return;
      const updated = await window.electronAPI.profiles.create(input);
      setProfilesState(updated);
      showToast('info', `Profile "${input.name}" created.`);
    },
    [showToast]
  );

  const handleUpdateProfile = useCallback(
    async (
      profileId: string,
      patch: { name?: string; avatarId?: ProfileAvatarId; customAvatarPath?: string | null }
    ) => {
      if (!window.electronAPI?.profiles) return;
      const updated = await window.electronAPI.profiles.update(profileId, patch);
      setProfilesState(updated);
    },
    []
  );

  const handlePickProfileAvatar = useCallback(async (profileId: string) => {
    if (!window.electronAPI?.profiles) return;
    const updated = await window.electronAPI.profiles.pickAvatar(profileId);
    setProfilesState(updated);
  }, []);

  const handleDeleteProfile = useCallback(
    async (profileId: string) => {
      if (!window.electronAPI?.profiles) return;
      const updated = await window.electronAPI.profiles.delete(profileId);
      setProfilesState(updated);
      const snap = await window.electronAPI.library.getSnapshot();
      setSettings(snap.settings);
      setGames(snap.games);
      setMedia(snap.media);
      setBookmarks(snap.bookmarks);
      showToast('info', 'Profile removed.');
    },
    [showToast]
  );

  const navigateToTab = useCallback(
    (nextTab: NavTab, originTab?: NavTab | null) => {
      if (nextTab !== 'home') {
        setSolarExplorerOpen(false);
      }
      if (originTab !== undefined) {
        tabOriginRef.current = originTab;
      } else {
        tabOriginRef.current = null;
      }
      setActiveTab((prev) => {
        if (prev === nextTab) return prev;
        if (nextTab !== 'home' && !settings.classicUiMode && settings.animationIntensity !== 'reduced') {
          setLaunchingApp(nextTab);
          if (launchSplashTimerRef.current) window.clearTimeout(launchSplashTimerRef.current);
          launchSplashTimerRef.current = window.setTimeout(() => {
            setLaunchingApp(null);
          }, 175);
        } else {
          setLaunchingApp(null);
        }
        return nextTab;
      });
    },
    [settings.animationIntensity, settings.classicUiMode]
  );

  useEffect(() => {
    return () => {
      if (launchSplashTimerRef.current) window.clearTimeout(launchSplashTimerRef.current);
      if (emulatorOverlayTimerRef.current) window.clearTimeout(emulatorOverlayTimerRef.current);
    };
  }, []);

  const cycleTab = useCallback(
    (delta: number) => {
      const effectiveTab: (typeof TAB_ORDER)[number] = activeTab === 'setup' ? 'vault' : activeTab;
      const idx = TAB_ORDER.indexOf(effectiveTab);
      const nextIdx = (idx + delta + TAB_ORDER.length) % TAB_ORDER.length;
      navigateToTab(TAB_ORDER[nextIdx]);
    },
    [activeTab, navigateToTab]
  );

  const handleQuickSearch = useCallback(() => {
    if (pageQuickActionHandlerRef.current?.()) {
      return;
    }
    navigateToTab('vault');
    window.setTimeout(() => {
      const input = document.querySelector<HTMLInputElement>('input[placeholder*="Filter"]');
      input?.focus();
    }, 180);
  }, [navigateToTab]);

  const handleBackAction = useCallback((): boolean => {
    if (oskState.open) {
      setOskState((prev) => ({ ...prev, open: false, target: null }));
      return true;
    }
    if (bootStage === 'profile-select' || profileSwitcherOpen) {
      if (profileBackHandlerRef.current?.()) {
        return true;
      }
      if (profileSwitcherOpen) {
        setProfileSwitcherOpen(false);
        return true;
      }
      return false;
    }
    if (guideMenuOpen) {
      if (guideBackHandlerRef.current?.()) {
        return true;
      }
      setGuideMenuOpen(false);
      return true;
    }
    if (quickMenuOpen) {
      setQuickMenuOpen(false);
      return true;
    }
    if (solarExplorerOpen) {
      setSolarExplorerOpen(false);
      return true;
    }
    if (pageBackHandlerRef.current?.()) {
      // Consumed by active in-app overlay or sub-player fullscreen (never exits OS Fullscreen)
      return true;
    }
    if (tabOriginRef.current && tabOriginRef.current !== activeTab && tabOriginRef.current !== 'home') {
      const origin = tabOriginRef.current;
      tabOriginRef.current = null;
      navigateToTab(origin);
      return true;
    }
    if (activeTab === 'setup') {
      navigateToTab('vault');
      return true;
    }
    // No back target remains: B stays on the active app instead of auto-returning to Home
    return false;
  }, [
    activeTab,
    bootStage,
    guideMenuOpen,
    navigateToTab,
    oskState.open,
    profileSwitcherOpen,
    quickMenuOpen,
    solarExplorerOpen,
  ]);

  const handleVirtualCursorChange = useCallback(
    (enabled: boolean, source: 'l3r3' | 'back' | 'manual' | 'mouse') => {
      if (source === 'mouse') {
        // Seamless automatic handover to physical mouse — keep silent with zero toast spam
        return;
      }
      if (enabled) {
        const triggerHint = source === 'l3r3' ? 'L3 + R3' : 'Toggle';
        showToast(
          'info',
          `Virtual Cursor ON (${triggerHint}) — Left Stick to move, A to click/drag, X to right-click, Right Stick to scroll, L3 + R3 to exit.`
        );
      } else {
        showToast('info', 'Virtual Cursor OFF — D-Pad & Left Stick navigation active.');
      }
    },
    [showToast]
  );

  const handleToggleGuideMenu = useCallback(() => {
    setQuickMenuOpen(false);
    setGuideMenuOpen((open) => {
      const next = !open;
      if (next) {
        setGuideOriginAnchor({ ...guideOriginGetterRef.current() });
      }
      if (!next && runningGame) {
        void window.electronAPI?.library.clearGuideTopmost();
      }
      return next;
    });
  }, [runningGame]);

  const handleOpenGuideFromTrigger = useCallback(() => {
    setQuickMenuOpen(false);
    setGuideOriginAnchor({ ...guideOriginGetterRef.current() });
    setGuideMenuOpen(true);
  }, []);

  const handleToggleControlCenter = useCallback(() => {
    if (pageMenuActionHandlerRef.current?.()) {
      return;
    }
    setGuideMenuOpen(false);
    setQuickMenuOpen((open) => !open);
  }, []);

  const oskSettings = {
    ...DEFAULT_ON_SCREEN_KEYBOARD_SETTINGS,
    ...(settings.onScreenKeyboard ?? {}),
  };

  const openOskForDomInput = useCallback((el: HTMLInputElement | HTMLTextAreaElement) => {
    const val = el.value ?? '';
    const caret =
      typeof el.selectionStart === 'number' && Number.isFinite(el.selectionStart)
        ? el.selectionStart
        : val.length;
    const label =
      el.getAttribute('aria-label') ||
      el.placeholder ||
      el.name ||
      el.id ||
      'Text Input';
    const isPassword = (el.type || '').toLowerCase() === 'password';
    setOskState({
      open: true,
      target: { kind: 'dom', el },
      label,
      value: val,
      caret,
      isPassword,
    });
  }, []);

  const openOskForWebview = useCallback(
    async (wv: WebviewElement | null, fallbackLabel = 'Website Text Input') => {
      if (!wv) return;
      const info = await inspectFocusedWebviewInput(wv);
      setOskState({
        open: true,
        target: { kind: 'webview', webview: wv },
        label: info.found ? info.label : fallbackLabel,
        value: info.value,
        caret: info.caret,
        isPassword: info.isPassword,
      });
    },
    []
  );

  const openOskPreview = useCallback(() => {
    setOskState({
      open: true,
      target: { kind: 'preview' },
      label: 'On-Screen Keyboard Preview',
      value: "Reece's Player 4K",
      caret: 16,
      isPassword: false,
    });
  }, []);

  const handleOskChange = useCallback((nextValue: string, nextCaret: number) => {
    setOskState((prev) => {
      if (prev.target?.kind === 'dom') {
        writeValueToDomInput(prev.target.el, nextValue, nextCaret);
      } else if (prev.target?.kind === 'webview') {
        void syncValueToWebviewInput(prev.target.webview, nextValue, nextCaret);
      }
      return { ...prev, value: nextValue, caret: nextCaret };
    });
  }, []);

  const handleOskSubmit = useCallback((finalValue: string) => {
    setOskState((prev) => {
      if (prev.target?.kind === 'dom') {
        writeValueToDomInput(prev.target.el, finalValue, finalValue.length);
      } else if (prev.target?.kind === 'webview') {
        void submitWebviewInput(prev.target.webview, finalValue);
      }
      return { ...prev, open: false, target: null };
    });
  }, []);

  const handleOskClose = useCallback(() => {
    setOskState((prev) => ({ ...prev, open: false, target: null }));
  }, []);

  const handleWebviewCursorClick = useCallback(() => {
    if (!oskSettings.enabled || !oskSettings.autoOpenOnControllerInput) return;
    if (webviewClickInspectTimerRef.current) {
      window.clearTimeout(webviewClickInspectTimerRef.current);
    }
    webviewClickInspectTimerRef.current = window.setTimeout(() => {
      const wv = activeWebviewGetterRef.current?.();
      if (!wv) return;
      void inspectFocusedWebviewInput(wv).then((info) => {
        if (info.found) {
          setOskState({
            open: true,
            target: { kind: 'webview', webview: wv },
            label: info.label,
            value: info.value,
            caret: info.caret,
            isPassword: info.isPassword,
          });
        }
      });
    }, 150);
  }, [oskSettings.autoOpenOnControllerInput, oskSettings.enabled]);

  useEffect(() => {
    return () => {
      if (webviewClickInspectTimerRef.current) {
        window.clearTimeout(webviewClickInspectTimerRef.current);
      }
    };
  }, []);

  const strictFullscreenGame =
    (gameFullscreen && activeTab === 'games' && browserGameActive) ||
    (mobileFullscreen && activeTab === 'mobile' && mobileGameActive);
  const anyAppFullscreen =
    (activeTab === 'games' && gameFullscreen) ||
    (activeTab === 'mobile' && mobileFullscreen) ||
    (activeTab === 'media' && mediaFullscreen) ||
    (activeTab === 'stream' && streamFullscreen);

  const gamepad = useGamepadNavigation({
    deadzone: settings.controllerMapping.deadzone,
    suspended: bootStage === 'splash' || bootStage === 'welcome',
    onPrevTab: () => cycleTab(-1),
    onNextTab: () => cycleTab(1),
    onBack: handleBackAction,
    onQuickAction: handleQuickSearch,
    onToggleFullscreen: () =>
      activeTab === 'stream'
        ? handleToggleStreamFullscreen()
        : activeTab === 'media'
        ? handleToggleMediaFullscreen()
        : activeTab === 'games'
        ? handleToggleGameFullscreen()
        : activeTab === 'mobile'
        ? handleToggleMobileFullscreen()
        : handleToggleFullscreen(),
    onVirtualMouseMove: (x, y, held) => webviewActionsRef.current?.onMouseMove(x, y, held),
    onVirtualMouseButton: (x, y, button, down) =>
      webviewActionsRef.current?.onMouseButton(x, y, button, down),
    onVirtualMouseWheel: (x, y, dx, dy) =>
      webviewActionsRef.current?.onMouseWheel(x, y, dx, dy),
    onVirtualCursorChange: handleVirtualCursorChange,
    onStartMenu: handleToggleControlCenter,
    onGuideMenu: handleToggleGuideMenu,
    pageKey: activeTab,
    overlayOpen:
      oskState.open ||
      guideMenuOpen ||
      quickMenuOpen ||
      solarExplorerOpen ||
      pageOverlayOpen ||
      bootStage === 'profile-select' ||
      profileSwitcherOpen,
    analogCameraMode:
      solarExplorerOpen && !guideMenuOpen && !quickMenuOpen && !profileSwitcherOpen && !oskState.open,
    oskOpen: oskState.open,
    autoOpenOskOnInput: oskSettings.enabled && oskSettings.autoOpenOnControllerInput,
    onOpenInputKeyboard: oskSettings.enabled ? openOskForDomInput : undefined,
    onWebviewCursorClick: handleWebviewCursorClick,
    onVirtualCursorKeyboard: () => {
      if (!oskSettings.enabled) return false;
      const wv = activeWebviewGetterRef.current?.();
      if (wv && activeTab === 'media') {
        void openOskForWebview(wv, 'Web Media Input');
        return true;
      }
      return false;
    },
    onOskShortcut: (action) => oskShortcutHandlerRef.current?.(action) ?? false,
    gamePassthrough:
      (activeTab === 'games' && browserGameActive) ||
      (activeTab === 'mobile' && mobileGameActive),
    strictGameIsolation: strictFullscreenGame,
    lockTabsInFullscreen: anyAppFullscreen,
    keepVirtualCursorOnBack:
      activeTab === 'stream' &&
      !oskState.open &&
      !guideMenuOpen &&
      !quickMenuOpen &&
      !pageOverlayOpen &&
      !profileSwitcherOpen,
    externalEmulatorRunning: Boolean(runningGame),
    onBackgroundGuideTrigger: () => {
      void window.electronAPI?.library.focusAppForGuide();
    },
    focusKey: `${bootStage}:${profileSwitcherOpen}:${guideMenuOpen}:${guideActiveSubView}:${solarExplorerOpen}:${oskState.open}:${focusRevision}`,
    enableDiagnostics:
      activeTab === 'settings' || (guideMenuOpen && guideActiveSubView === 'controller'),
  });
  guideOriginGetterRef.current = () => gamepad.lastOriginAnchorRef.current;

  const handleManualToggleVirtualCursor = useCallback(() => {
    const next = !gamepad.virtualCursorEnabled;
    gamepad.setVirtualCursorEnabled(next);
    handleVirtualCursorChange(next, 'manual');
  }, [gamepad, handleVirtualCursorChange]);

  const handleScanRoms = async (platform?: ConsolePlatform) => {
    setScanningRoms(true);
    try {
      const updated = await window.electronAPI.library.scanRoms(platform);
      setGames(updated);
      showToast('info', `Scan complete: ${updated.length} ROMs indexed.`);
    } finally {
      setScanningRoms(false);
    }
  };

  const handleFlushMissingRoms = async () => {
    const res = await window.electronAPI.library.flushMissingRoms();
    setGames(res.games);
    showToast(
      'info',
      res.removedCount > 0
        ? `Flushed ${res.removedCount} missing ROM${res.removedCount === 1 ? '' : 's'} from Home and Retro Vault.`
        : `No missing ROMs found (${res.remainingCount} verified on disk).`
    );
    return res;
  };

  const handleLaunchGame = async (game: GameRom) => {
    uiAudio.setDuckReason('game', true);
    if (emulatorOverlayTimerRef.current) window.clearTimeout(emulatorOverlayTimerRef.current);
    setEmulatorLaunchState({
      game,
      stage: 'preparing',
      statusText: 'Preparing Emulator, BIOS & Controller Bindings…',
    });
    const res = await window.electronAPI.library.launchGame(
      game.id,
      getConnectedControllerIds()
    );
    if (res.success) {
      uiAudio.playSuccess();
      setEmulatorLaunchState({
        game,
        stage: 'launching',
        statusText: res.message || `Launching ${game.title}…`,
      });
      emulatorOverlayTimerRef.current = window.setTimeout(() => {
        setEmulatorLaunchState(null);
      }, 1250);
      showToast('info', res.message);
      const snap = await window.electronAPI.library.getSnapshot();
      setGames(snap.games);
    } else {
      setEmulatorLaunchState(null);
      uiAudio.setDuckReason('game', false);
      showToast('error', res.message);
    }
  };

  const handleResumeRunningGame = async () => {
    const res = await window.electronAPI?.library.resumeRunningGame();
    if (res?.success) {
      setRunningGame((prev) => (prev ? { ...prev, minimized: false } : prev));
    } else if (res?.message) {
      showToast('error', res.message);
    }
  };

  const handleMinimizeRunningGame = async () => {
    const res = await window.electronAPI?.library.minimizeRunningGame();
    if (res?.success) {
      setRunningGame((prev) => (prev ? { ...prev, minimized: true } : prev));
      showToast('info', res.message);
    } else if (res?.message) {
      showToast('error', res.message);
    }
  };

  const handleCloseRunningGame = async () => {
    const res = await window.electronAPI?.library.closeRunningGame();
    if (res && !res.success) {
      showToast('error', res.message);
    }
  };

  const handleOpenVaultConsole = useCallback(
    (platform: ConsolePlatform) => {
      setVaultInitialPlatform(platform);
      navigateToTab('vault');
    },
    [navigateToTab]
  );

  const handleOpenEngineSetup = useCallback(
    (focusPlatform?: ConsolePlatform) => {
      setSetupFocusPlatform(focusPlatform ?? null);
      navigateToTab('setup', activeTab !== 'setup' ? activeTab : null);
    },
    [activeTab, navigateToTab]
  );

  const handleOpenSettingsSection = useCallback(
    (section: SettingsSectionId, targetId?: SettingsTargetId) => {
      setGuideMenuOpen(false);
      setQuickMenuOpen(false);
      setSettingsInitialSection(section);
      setSettingsTargetId(targetId ?? null);
      navigateToTab('settings', activeTab !== 'settings' ? activeTab : null);
    },
    [activeTab, navigateToTab]
  );

  const handleOpenMedia = (item: MediaFile) => {
    uiAudio.setDuckReason('media', true);
    setMediaFullscreen(false);
    setActiveMedia(item);
    navigateToTab('media');
  };

  const handleOpenStreamUrl = (url: string) => {
    setStreamLaunchUrl(url);
    navigateToTab('stream');
  };

  const handleScanMedia = async () => {
    const updated = await window.electronAPI.library.scanMedia();
    setMedia(updated);
    showToast('info', `Found ${updated.length} local video files.`);
  };

  const handleClearMedia = async () => {
    await window.electronAPI.library.clearMedia();
    setActiveMedia(null);
    setMedia([]);
    uiAudio.setDuckReason('media', false);
    showToast('info', 'Media queue cleaned.');
  };

  const handlePickMediaFile = async () => {
    const picked = await window.electronAPI.library.pickMediaFile();
    if (!picked) return;
    setMedia((prev) => [picked, ...prev.filter((m) => m.id !== picked.id)]);
    setActiveMedia(picked);
  };

  const handleUpdateSettings = useCallback(async (partial: Partial<AppSettings>) => {
    // Apply optimistically right away so sliders, audio toggles, and themes respond with 0ms lag
    const syncedPartial: Partial<AppSettings> = { ...partial };
    if (partial.surfaceMaterial !== undefined && partial.ps3GlassMode === undefined) {
      syncedPartial.ps3GlassMode = partial.surfaceMaterial === 'ps3-clear-glass';
    } else if (partial.ps3GlassMode !== undefined && partial.surfaceMaterial === undefined) {
      syncedPartial.surfaceMaterial = partial.ps3GlassMode ? 'ps3-clear-glass' : 'smoked-glass';
    }
    if (partial.xboxOneUiMode === true && partial.classicUiMode === undefined) {
      syncedPartial.classicUiMode = false;
    } else if (partial.classicUiMode === true && partial.xboxOneUiMode === undefined) {
      syncedPartial.xboxOneUiMode = false;
    }
    if (partial.focusGlowStrength !== undefined && partial.focusGlow === undefined) {
      const clamped = Math.max(0, Math.min(100, Math.round(partial.focusGlowStrength)));
      syncedPartial.focusGlowStrength = clamped;
      syncedPartial.focusGlow = clamped <= 35 ? 'subtle' : clamped >= 75 ? 'vivid' : 'balanced';
    } else if (partial.focusGlow !== undefined && partial.focusGlowStrength === undefined) {
      syncedPartial.focusGlowStrength =
        partial.focusGlow === 'subtle' ? 25 : partial.focusGlow === 'vivid' ? 100 : 60;
    }
    if (partial.panelOpacity !== undefined) {
      syncedPartial.panelOpacity = Math.max(25, Math.min(95, Math.round(partial.panelOpacity)));
    }
    if (partial.cornerRadius !== undefined && partial.tileCorners === undefined) {
      syncedPartial.tileCorners =
        partial.cornerRadius === 'sharp'
          ? 'sharp'
          : partial.cornerRadius === 'soft'
          ? 'pill-soft'
          : 'rounded';
    } else if (partial.tileCorners !== undefined && partial.cornerRadius === undefined) {
      syncedPartial.cornerRadius =
        partial.tileCorners === 'sharp'
          ? 'sharp'
          : partial.tileCorners === 'pill-soft'
          ? 'soft'
          : 'console';
    }
    let optimisticNext: AppSettings | null = null;
    setSettings((prev) => {
      optimisticNext = {
        ...prev,
        ...syncedPartial,
        romDirectories: partial.romDirectories
          ? { ...prev.romDirectories, ...partial.romDirectories }
          : prev.romDirectories,
        controllerMapping: partial.controllerMapping
          ? { ...prev.controllerMapping, ...partial.controllerMapping }
          : prev.controllerMapping,
        virtualCursor: partial.virtualCursor
          ? { ...prev.virtualCursor, ...partial.virtualCursor }
          : prev.virtualCursor,
        mediaWebSite: partial.mediaWebSite
          ? { ...prev.mediaWebSite, ...partial.mediaWebSite }
          : prev.mediaWebSite,
        fullscreenSettings: partial.fullscreenSettings
          ? { ...prev.fullscreenSettings, ...partial.fullscreenSettings }
          : prev.fullscreenSettings,
        musicLibrary: partial.musicLibrary
          ? {
              ...prev.musicLibrary,
              ...partial.musicLibrary,
              tracks:
                partial.musicLibrary.tracks !== undefined
                  ? partial.musicLibrary.tracks
                  : prev.musicLibrary.tracks,
            }
          : prev.musicLibrary,
      };
      return optimisticNext;
    });

    // Apply audio changes synchronously so Web Audio unlocks & updates immediately inside the click/slider event
    if (
      optimisticNext &&
      ('uiSoundsEnabled' in partial ||
        'ambientAudioEnabled' in partial ||
        'audioVolume' in partial ||
        'musicFadeDurationSec' in partial ||
        'classicUiMode' in partial ||
        'musicLibrary' in partial)
    ) {
      const nextAudio = optimisticNext as AppSettings;
      uiAudio.configure({
        uiSoundsEnabled: nextAudio.uiSoundsEnabled,
        ambientAudioEnabled: nextAudio.ambientAudioEnabled,
        audioVolume: nextAudio.audioVolume,
        musicFadeDurationSec: nextAudio.musicFadeDurationSec,
        classicUiMode: nextAudio.classicUiMode,
        musicLibrary: nextAudio.musicLibrary,
      });
    }

    if (!window.electronAPI) return;
    const seq = ++settingsSaveSeqRef.current;
    const saved = await window.electronAPI.library.saveSettings(partial);
    // Only commit IPC response if no newer local update happened while in-flight
    if (seq === settingsSaveSeqRef.current) {
      setSettings(saved);
    }
  }, []);

  const handleSaveBookmarks = async (next: StreamBookmark[]) => {
    const saved = await window.electronAPI.library.saveBookmarks(next);
    setBookmarks(saved);
  };

  const handleToggleAdBlock = async (enabled: boolean) => {
    const next = await window.electronAPI.stream.setAdBlockEnabled(enabled);
    setSettings((s) => ({ ...s, adBlockEnabled: next }));
  };

  // Keep document root UI scale synced live for across-the-room 4K TV readability
  useEffect(() => {
    document.documentElement.setAttribute(
      'data-ui-scale',
      settings.classicUiMode ? 'tv-10ft' : settings.uiScale || 'tv-10ft'
    );
  }, [settings.classicUiMode, settings.uiScale]);

  // Auto-Hide Desktop Mouse Cursor after 10 seconds of inactivity (when Virtual Cursor is off)
  const shouldAutoHideCursor =
    settings.fullscreenSettings?.autoHideCursor !== false &&
    !gamepad.virtualCursorEnabled &&
    !guideMenuOpen &&
    !quickMenuOpen &&
    !profileSwitcherOpen &&
    !oskState.open &&
    bootStage === 'ready';

  useEffect(() => {
    if (!shouldAutoHideCursor) {
      setCursorAutoHidden(false);
      return;
    }

    const DESKTOP_CURSOR_IDLE_MS = 10000;
    let hideTimer = window.setTimeout(() => setCursorAutoHidden(true), DESKTOP_CURSOR_IDLE_MS);
    const resetIdleTimer = () => {
      setCursorAutoHidden(false);
      window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(() => setCursorAutoHidden(true), DESKTOP_CURSOR_IDLE_MS);
    };
    const handlePointerActivity = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      resetIdleTimer();
    };

    window.addEventListener('mousemove', resetIdleTimer, { passive: true });
    window.addEventListener('mousedown', resetIdleTimer, { passive: true });
    window.addEventListener('pointermove', handlePointerActivity, { passive: true });
    window.addEventListener('pointerdown', handlePointerActivity, { passive: true });
    window.addEventListener('wheel', resetIdleTimer, { passive: true });
    const unsubMainMouse = window.electronAPI?.window.onPhysicalMouseActivity?.(() => {
      resetIdleTimer();
    });

    return () => {
      window.clearTimeout(hideTimer);
      unsubMainMouse?.();
      window.removeEventListener('mousemove', resetIdleTimer);
      window.removeEventListener('mousedown', resetIdleTimer);
      window.removeEventListener('pointermove', handlePointerActivity);
      window.removeEventListener('pointerdown', handlePointerActivity);
      window.removeEventListener('wheel', resetIdleTimer);
    };
  }, [shouldAutoHideCursor]);

  useEffect(() => {
    if (!isFullscreen) {
      setFsBarPeek(false);
    }
  }, [isFullscreen]);

  // Unified Single-Cursor OS Suppression & Window Mode CSS tokens on <html>
  const osCursorSuppressed =
    gamepad.virtualCursorEnabled && bootStage === 'ready' && !profileSwitcherOpen;
  const virtualCursorVisuallyActive =
    osCursorSuppressed && !quickMenuOpen && !guideMenuOpen;
  const effectiveDesktopCursorHidden = cursorAutoHidden && !osCursorSuppressed;

  useEffect(() => {
    document.documentElement.setAttribute(
      'data-virtual-cursor',
      osCursorSuppressed ? 'true' : 'false'
    );
    void window.electronAPI?.window.setVirtualCursorActive?.(osCursorSuppressed);
    return () => {
      document.documentElement.setAttribute('data-virtual-cursor', 'false');
    };
  }, [osCursorSuppressed]);

  useEffect(() => {
    document.documentElement.setAttribute(
      'data-cursor-hidden',
      effectiveDesktopCursorHidden ? 'true' : 'false'
    );
    void window.electronAPI?.window.setCursorAutoHidden?.(effectiveDesktopCursorHidden);
    return () => {
      document.documentElement.setAttribute('data-cursor-hidden', 'false');
      void window.electronAPI?.window.setCursorAutoHidden?.(false);
    };
  }, [effectiveDesktopCursorHidden]);

  useEffect(() => {
    document.documentElement.setAttribute('data-window-mode', windowMode);
  }, [windowMode]);

  const minimalUiMode = !settings.classicUiMode && Boolean(settings.minimalUiMode);
  const minimalUiTheme = settings.minimalUiTheme === 'light' ? 'light' : 'dark';

  useEffect(() => {
    document.documentElement.setAttribute('data-minimal-ui', minimalUiMode ? 'true' : 'false');
    document.documentElement.setAttribute('data-minimal-theme', minimalUiTheme);
  }, [minimalUiMode, minimalUiTheme]);

  const missingEmulatorsCount = emulators.filter((e) => !e.installed).length;
  const reduceMotion =
    settings.classicUiMode ||
    settings.animationIntensity === 'reduced' ||
    settings.animationIntensity === 'instant';
  const xboxOneUiMode = !settings.classicUiMode && Boolean(settings.xboxOneUiMode);
  const instantMotion = !settings.classicUiMode && settings.animationIntensity === 'instant';
  const effectiveHardwareTier = resolveEffectiveHardwareTier(
    settings.hardwareProfile,
    telemetry.hardwareReport?.recommendedTier
  );
  const immersiveFullscreen =
    (activeTab === 'games' && gameFullscreen) ||
    (activeTab === 'mobile' && mobileFullscreen) ||
    (activeTab === 'media' && mediaFullscreen) ||
    (activeTab === 'stream' && streamFullscreen);
  const inStandardHub =
    activeTab === 'home' ||
    activeTab === 'vault' ||
    activeTab === 'setup' ||
    activeTab === 'settings';
  const hideBarsInFullscreen =
    isFullscreen &&
    !settings.classicUiMode &&
    !inStandardHub &&
    Boolean(settings.fullscreenSettings?.hideBarsInFullscreen);
  // Keep top nav bar reliably visible across 4K Player, Stream Portal, Browser Games & Mobile Games in OS Fullscreen;
  // only explicit in-page immersive game/media/webview fullscreen hides ConsoleTopBar.
  const hideTopBarChrome = immersiveFullscreen;
  const hideBottomBarChrome = immersiveFullscreen || (hideBarsInFullscreen && !fsBarPeek);
  const lastPlayedGame =
    [...games]
      .filter((g) => Boolean(g.lastPlayed))
      .sort((a, b) => (b.lastPlayed || '').localeCompare(a.lastPlayed || ''))[0] ?? null;
  const glowStrength =
    typeof settings.focusGlowStrength === 'number'
      ? Math.max(0, Math.min(100, settings.focusGlowStrength))
      : settings.focusGlow === 'subtle'
      ? 25
      : settings.focusGlow === 'vivid'
      ? 100
      : 60;
  const gs = glowStrength / 100;
  const panelOpacityPct =
    typeof settings.panelOpacity === 'number'
      ? Math.max(25, Math.min(95, settings.panelOpacity))
      : 62;
  const rootFocusStyle: React.CSSProperties = xboxOneUiMode
    ? ({
        '--console-panel-opacity': (panelOpacityPct / 100).toFixed(2),
      } as React.CSSProperties)
    : ({
        '--console-panel-opacity': (panelOpacityPct / 100).toFixed(2),
        '--console-focus-blur': `${Math.round(4 + gs * 54)}px`,
        '--console-focus-spread': `${Math.round(2 + gs * 8)}px`,
        '--console-focus-glow-spread': `${Math.round(gs * 5)}px`,
        '--console-focus-halo': `rgba(248, 250, 252, ${(0.06 + gs * 0.34).toFixed(2)})`,
      } as React.CSSProperties);
  const resolvedCornerRadius = xboxOneUiMode ? 'sharp' : settings.cornerRadius || 'console';
  const resolvedGlassReflection =
    settings.classicUiMode || xboxOneUiMode ? 'off' : settings.glassReflection || 'subtle';
  const needsFixedHeightWrapper =
    immersiveFullscreen ||
    activeTab === 'media' ||
    activeTab === 'stream' ||
    activeTab === 'games' ||
    activeTab === 'mobile';

  return (
    <InputDeviceProvider value={gamepad.activeInputDevice}>
      <div
        style={rootFocusStyle}
      data-accent={settings.themeAccent}
      data-focus-glow={settings.focusGlow || 'balanced'}
      data-tile-corners={settings.tileCorners || 'rounded'}
      data-corner-radius={resolvedCornerRadius}
      data-glass-reflection={resolvedGlassReflection}
      data-tile-density={settings.tileDensity || 'balanced'}
      data-focus-scale={settings.focusScalePop || 'console'}
      data-tile-titles={settings.tileTitlesMode || 'always'}
      data-topbar-style={settings.topBarStyle || 'full-width'}
      data-glass-style={settings.glassStyle || 'smoked'}
      data-surface-material={
        settings.classicUiMode
          ? 'smoked-glass'
          : settings.surfaceMaterial || (settings.ps3GlassMode ? 'ps3-clear-glass' : 'smoked-glass')
      }
      data-shadow-depth={settings.classicUiMode ? 'subtle' : settings.shadowDepth || 'console'}
      data-tile-border={settings.classicUiMode ? 'clean' : settings.tileBorderStyle || 'beveled'}
      data-ps3-glass={
        !settings.classicUiMode &&
        (settings.surfaceMaterial === 'ps3-clear-glass' ||
          (!settings.surfaceMaterial && settings.ps3GlassMode))
          ? 'true'
          : 'false'
      }
      data-hw-profile={effectiveHardwareTier}
      data-reduce-motion={reduceMotion ? 'true' : 'false'}
      data-instant-motion={instantMotion ? 'true' : 'false'}
      data-classic-ui={settings.classicUiMode ? 'true' : 'false'}
      data-xbox-one-ui={xboxOneUiMode ? 'true' : 'false'}
      data-minimal-ui={minimalUiMode ? 'true' : 'false'}
      data-minimal-theme={minimalUiTheme}
      className={`h-screen w-screen flex flex-col overflow-clip text-[#F1F5F9] console-canvas relative ${
        effectiveDesktopCursorHidden ? 'cursor-none' : ''
      }`}
    >
      <DynamicBackground
        preset={settings.backgroundPreset}
        solarSystemId={settings.solarSystemId}
        showSolarOrbitTrackers={settings.showSolarOrbitTrackers !== false}
        customWallpaperPath={settings.customWallpaperPath}
        customWallpaperType={settings.customWallpaperType}
        blur={settings.backgroundBlur}
        glow={settings.backgroundGlow}
        animationIntensity={settings.animationIntensity}
        classicUiMode={settings.classicUiMode}
        minimalUiMode={minimalUiMode}
        minimalUiTheme={minimalUiTheme}
        hardwareTier={effectiveHardwareTier}
        activeTab={activeTab}
        ambientColor={ambientColor}
        paused={
          immersiveFullscreen ||
          (activeTab === 'media' && Boolean(activeMedia)) ||
          (activeTab === 'games' && browserGameActive) ||
          (activeTab === 'mobile' && mobileGameActive) ||
          bootStage !== 'ready' ||
          profileSwitcherOpen
        }
      />

      {/* Bottom-bar peek reset zone when bottom bar auto-hide is enabled */}
      {!hideTopBarChrome &&
        (settings.classicUiMode ? (
          <>
            <TitleBar
              connectedGamepad={gamepad.connectedName}
              virtualCursorEnabled={gamepad.virtualCursorEnabled}
              isFullscreen={isFullscreen}
              onToggleVirtualCursor={handleManualToggleVirtualCursor}
              appVersion={appVersion}
            />

            <TopStatusBar
              activeTab={activeTab}
              telemetry={telemetry}
              weather={weather}
              classicUiMode={settings.classicUiMode}
              onQuickSearch={handleQuickSearch}
              onToggleFullscreen={() => handleToggleFullscreen()}
              onCycleTab={cycleTab}
            />
          </>
        ) : (
          <div className="relative shrink-0 z-[55]">
            <ConsoleTopBar
              activeTab={activeTab}
              onCycleTab={cycleTab}
              missingEmulatorsCount={missingEmulatorsCount}
              connectedGamepad={gamepad.connectedName}
              activeInputDevice={gamepad.activeInputDevice}
              isFullscreen={isFullscreen}
              windowMode={windowMode}
              virtualCursorEnabled={gamepad.virtualCursorEnabled}
              onToggleVirtualCursor={handleManualToggleVirtualCursor}
              hardwareProfile={settings.hardwareProfile}
              effectiveHardwareTier={effectiveHardwareTier}
              showWeatherWidget={settings.showWeatherWidget !== false}
              clockFormat={settings.clockFormat || '12h'}
              weather={weather}
              reduceMotion={reduceMotion}
              xboxOneUiMode={xboxOneUiMode}
              topBarStyle={settings.topBarStyle || 'full-width'}
              activeProfile={activeProfile}
              appVersion={appVersion}
              onOpenHardwareSettings={() =>
                handleOpenSettingsSection('hardware', 'hardware-profile')
              }
              onOpenGuideMenu={() => {
                uiAudio.playMenuOpen();
                handleOpenGuideFromTrigger();
              }}
            />
          </div>
        ))}

      <div className="flex flex-1 min-h-0 overflow-clip isolate z-10 relative">
        {!immersiveFullscreen && settings.classicUiMode && (
          <SidebarDock
            activeTab={activeTab}
            onSelectTab={navigateToTab}
            missingEmulatorsCount={missingEmulatorsCount}
            classicUiMode={settings.classicUiMode}
            reduceMotion={reduceMotion}
          />
        )}

        <main
          ref={mainScrollRef}
          className={
            immersiveFullscreen
              ? 'flex-1 w-screen h-screen overflow-hidden p-0 z-30'
              : settings.classicUiMode
              ? 'flex-1 min-w-0 overflow-y-auto px-6 pt-3 pb-4 z-10'
              : 'flex-1 min-w-0 overflow-y-auto console-safe-x py-6 lg:py-8 z-10'
          }
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={
                settings.classicUiMode
                  ? false
                  : reduceMotion
                  ? { opacity: 0 }
                  : activeTab === 'home'
                  ? { opacity: 0, transform: 'scale(1.014) translate3d(0, 0, 0)' }
                  : { opacity: 0, transform: 'scale(0.968) translate3d(0, 10px, 0)' }
              }
              animate={{ opacity: 1, transform: 'scale(1) translate3d(0, 0, 0)' }}
              exit={
                settings.classicUiMode
                  ? undefined
                  : reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, transform: 'scale(0.988) translate3d(0, -3px, 0)' }
              }
              transition={
                settings.classicUiMode
                  ? { duration: 0 }
                  : reduceMotion
                  ? { duration: 0.11, ease: 'easeOut' }
                  : { duration: 0.19, ease: [0.23, 1, 0.32, 1] }
              }
              className={needsFixedHeightWrapper ? 'h-full' : 'min-h-full'}
            >
              {activeTab === 'home' && (
                <HomePage
                  games={games}
                  media={media}
                  emulators={emulators}
                  bookmarks={bookmarks}
                  telemetry={telemetry}
                  hardwareProfile={settings.hardwareProfile}
                  effectiveHardwareTier={effectiveHardwareTier}
                  xboxStatus={xboxStatus}
                  connectedGamepad={gamepad.connectedName}
                  adBlockEnabled={settings.adBlockEnabled}
                  classicUiMode={settings.classicUiMode}
                  xboxOneUiMode={xboxOneUiMode}
                  reduceMotion={reduceMotion}
                  solarSystemId={settings.solarSystemId}
                  onInspectSolarSystem={() => setSolarExplorerOpen(true)}
                  onAmbientColorChange={setAmbientColor}
                  onLaunchGame={handleLaunchGame}
                  onOpenMedia={handleOpenMedia}
                  onOpenStreamUrl={handleOpenStreamUrl}
                  onOpenVaultConsole={handleOpenVaultConsole}
                  onOpenEngineSetup={handleOpenEngineSetup}
                  onOpenSettingsTarget={handleOpenSettingsSection}
                  onScanRoms={() => void handleScanRoms()}
                  onPickMediaFile={() => void handlePickMediaFile()}
                  onScanMedia={() => void handleScanMedia()}
                  onNavigate={navigateToTab}
                />
              )}

              {activeTab === 'vault' && (
                <RetroVaultPage
                  games={games}
                  emulators={emulators}
                  xboxStatus={xboxStatus}
                  scanning={scanningRoms}
                  reduceMotion={reduceMotion}
                  initialPlatform={vaultInitialPlatform}
                  onConsumeInitialPlatform={() => setVaultInitialPlatform(null)}
                  ps1BiosDir={settings.ps1BiosDir}
                  ps2BiosDir={settings.ps2BiosDir}
                  onScanRoms={handleScanRoms}
                  onLaunchGame={handleLaunchGame}
                  onOpenEngineSetup={handleOpenEngineSetup}
                  onNavigate={navigateToTab}
                  onGamesUpdated={setGames}
                  onShowToast={showToast}
                  onOverlayChange={setPageOverlayOpen}
                  registerBackHandler={registerPageBackHandler}
                  romDirectories={settings.romDirectories}
                />
              )}

              {activeTab === 'media' && (
                <MediaPlayerPage
                  media={media}
                  activeMedia={activeMedia}
                  mediaWebSite={settings.mediaWebSite}
                  webviewPartition={profilesState.activePartition}
                  isFullscreen={mediaFullscreen}
                  preferExternalMpv={settings.preferExternalMpv}
                  virtualCursorEnabled={gamepad.virtualCursorEnabled}
                  reduceMotion={reduceMotion}
                  onSelectMedia={setActiveMedia}
                  onScanMedia={handleScanMedia}
                  onPickMediaFile={handlePickMediaFile}
                  onClearMedia={handleClearMedia}
                  onToggleFullscreen={handleToggleMediaFullscreen}
                  onOpenGuideMenu={() => {
                    setQuickMenuOpen(false);
                    setGuideMenuOpen(true);
                  }}
                  onOpenWebviewKeyboard={(wv, label) => void openOskForWebview(wv, label)}
                  registerWebviewElement={registerWebviewElement}
                  onToggleVirtualCursor={handleManualToggleVirtualCursor}
                  onOpenMediaSettings={() =>
                    handleOpenSettingsSection('libraries', 'web-media-site')
                  }
                  onNavigate={navigateToTab}
                  onPlayingStateChange={(playing) => uiAudio.setDuckReason('media', playing)}
                  onWebMediaActiveChange={(active) => uiAudio.setDuckReason('media-web', active)}
                  registerBackHandler={registerPageBackHandler}
                  registerWebviewActions={registerWebviewActions}
                  onShowToast={showToast}
                />
              )}

              {activeTab === 'stream' && (
                <StreamPortalPage
                  bookmarks={bookmarks}
                  webviewPartition={profilesState.activePartition}
                  initialUrl={streamLaunchUrl}
                  onConsumeInitialUrl={() => setStreamLaunchUrl(null)}
                  adBlockEnabled={settings.adBlockEnabled}
                  blockedAdsCount={blockedAdsCount}
                  virtualCursorEnabled={gamepad.virtualCursorEnabled}
                  isFullscreen={streamFullscreen}
                  reduceMotion={reduceMotion}
                  activeInputDevice={gamepad.activeInputDevice}
                  oskAutoOpen={oskSettings.enabled && oskSettings.autoOpenOnControllerInput}
                  onToggleAdBlock={handleToggleAdBlock}
                  onToggleVirtualCursor={handleManualToggleVirtualCursor}
                  onSetVirtualCursor={(enabled) => gamepad.setVirtualCursorEnabled(enabled)}
                  onToggleFullscreen={handleToggleStreamFullscreen}
                  onOpenGuideMenu={() => {
                    setQuickMenuOpen(false);
                    setGuideMenuOpen(true);
                  }}
                  onOpenWebviewKeyboard={(wv, label) => void openOskForWebview(wv, label)}
                  registerWebviewElement={registerWebviewElement}
                  onNavigate={navigateToTab}
                  onMediaPlaybackChange={(playing) => uiAudio.setDuckReason('stream', playing)}
                  onOpenStreamingSettings={() =>
                    handleOpenSettingsSection('streaming', 'streaming-sites')
                  }
                  onShowToast={showToast}
                  onOverlayChange={setPageOverlayOpen}
                  registerBackHandler={registerPageBackHandler}
                  registerQuickActionHandler={registerPageQuickActionHandler}
                  registerMenuActionHandler={registerPageMenuActionHandler}
                  registerOpenMenuHandler={registerOpenStreamMenu}
                  registerWebviewActions={registerWebviewActions}
                />
              )}

              {activeTab === 'games' && (
                <BrowserGamesPage
                  webviewPartition={profilesState.activePartition}
                  adBlockEnabled={settings.adBlockEnabled}
                  blockedAdsCount={blockedAdsCount}
                  virtualCursorEnabled={gamepad.virtualCursorEnabled}
                  isFullscreen={gameFullscreen}
                  overlayBlocked={guideMenuOpen || quickMenuOpen || profileSwitcherOpen}
                  deadzone={settings.controllerMapping.deadzone}
                  reduceMotion={reduceMotion}
                  onToggleAdBlock={handleToggleAdBlock}
                  onToggleVirtualCursor={handleManualToggleVirtualCursor}
                  onToggleFullscreen={handleToggleGameFullscreen}
                  onOpenGuideMenu={() => {
                    setQuickMenuOpen(false);
                    setGuideMenuOpen(true);
                  }}
                  onOpenWebviewKeyboard={(wv, label) => void openOskForWebview(wv, label)}
                  registerWebviewElement={registerWebviewElement}
                  onOverlayChange={setPageOverlayOpen}
                  onGameSessionChange={setBrowserGameActive}
                  registerBackHandler={registerPageBackHandler}
                  registerQuickActionHandler={registerPageQuickActionHandler}
                  registerOpenMenuHandler={registerOpenBrowserGamesMenu}
                  registerWebviewActions={registerWebviewActions}
                />
              )}

              {activeTab === 'mobile' && (
                <MobileGamesPage
                  mobileSettings={settings.mobileGames}
                  webviewPartition={profilesState.activePartition}
                  adBlockEnabled={settings.adBlockEnabled}
                  blockedAdsCount={blockedAdsCount}
                  virtualCursorEnabled={gamepad.virtualCursorEnabled}
                  isFullscreen={mobileFullscreen}
                  overlayBlocked={guideMenuOpen || quickMenuOpen || profileSwitcherOpen}
                  deadzone={settings.controllerMapping.deadzone}
                  reduceMotion={reduceMotion}
                  onUpdateMobileSettings={(next) =>
                    handleUpdateSettings({ mobileGames: next })
                  }
                  onToggleAdBlock={handleToggleAdBlock}
                  onToggleVirtualCursor={handleManualToggleVirtualCursor}
                  onToggleFullscreen={handleToggleMobileFullscreen}
                  onOpenGuideMenu={() => {
                    setQuickMenuOpen(false);
                    setGuideMenuOpen(true);
                  }}
                  onOpenMobileSettings={() =>
                    handleOpenSettingsSection('mobile-games', 'mobile-games-launchers')
                  }
                  onOpenWebviewKeyboard={(wv, label) => void openOskForWebview(wv, label)}
                  registerWebviewElement={registerWebviewElement}
                  onOverlayChange={setPageOverlayOpen}
                  onMobileSessionChange={setMobileGameActive}
                  onShowToast={showToast}
                  registerBackHandler={registerPageBackHandler}
                  registerQuickActionHandler={registerPageQuickActionHandler}
                  registerOpenMenuHandler={registerOpenMobileGamesMenu}
                  registerWebviewActions={registerWebviewActions}
                />
              )}

              {activeTab === 'setup' && (
                <EngineSetupPage
                  emulators={emulators}
                  mediaRuntimes={mediaRuntimes}
                  vcRedist={vcRedist}
                  controllerDb={controllerDb}
                  progress={installProgress}
                  runtimesDir={runtimesDir}
                  xboxStatus={xboxStatus}
                  reduceMotion={reduceMotion}
                  focusPlatform={setupFocusPlatform}
                  onConsumeFocusPlatform={() => setSetupFocusPlatform(null)}
                  onBackToVault={() => navigateToTab('vault')}
                  onRefreshStatuses={refreshEmulatorStatuses}
                />
              )}

              {activeTab === 'settings' && (
                <SettingsPage
                  settings={settings}
                  bookmarks={bookmarks}
                  effectiveHardwareTier={effectiveHardwareTier}
                  gamepadState={gamepad.diagnostics}
                  xboxStatus={xboxStatus}
                  biosStatus={biosStatus}
                  emulators={emulators}
                  games={games}
                  installProgress={installProgress}
                  scanningRoms={scanningRoms}
                  indexedGamesCount={games.length}
                  isFullscreen={isFullscreen}
                  windowMode={windowMode}
                  appVersion={appVersion}
                  reduceMotion={reduceMotion}
                  initialSection={settingsInitialSection}
                  targetSettingId={settingsTargetId}
                  onConsumeInitialSection={() => setSettingsInitialSection(null)}
                  onConsumeTargetSetting={() => setSettingsTargetId(null)}
                  onUpdateSettings={handleUpdateSettings}
                  onSaveBookmarks={handleSaveBookmarks}
                  onToggleAdBlock={handleToggleAdBlock}
                  onToggleFullscreen={() => handleToggleFullscreen()}
                  onSetWindowMode={handleSetWindowMode}
                  onOpenTestKeyboard={openOskPreview}
                  onFlushMissingRoms={handleFlushMissingRoms}
                  onScanRoms={handleScanRoms}
                  onRefreshStatuses={refreshEmulatorStatuses}
                  onShowToast={showToast}
                  registerBackHandler={registerPageBackHandler}
                  onMinimizeWindow={() => void window.electronAPI?.window.minimize()}
                  onExitApp={() => void window.electronAPI?.window.close()}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Brief GPU-composited Console App Launch Splash Overlay (~220ms, skipped in reduceMotion) */}
        <AnimatePresence>
          {launchingApp && !reduceMotion && !immersiveFullscreen && (() => {
            const appMeta = CONSOLE_APP_META[launchingApp];
            const SplashIcon = appMeta.icon;
            return (
              <motion.div
                key={`splash-${launchingApp}`}
                initial={{ opacity: 0.92, transform: 'scale(0.96)' }}
                animate={{ opacity: 0, transform: 'scale(1.03)' }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
                className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-[#06080e]/75 backdrop-blur-md"
              >
                <div className="flex flex-col items-center gap-3">
                  <div className="h-16 w-16 rounded-2xl bg-white/[0.1] border border-white/25 flex items-center justify-center shadow-2xl">
                    <SplashIcon className="h-8 w-8 text-[#F4F7FB]" />
                  </div>
                  <div className="text-2xl font-extrabold tracking-tight text-[#F4F7FB]">
                    {appMeta.name}
                  </div>
                </div>
              </motion.div>
            );
          })()}
        </AnimatePresence>
      </div>

      {!hideBottomBarChrome && !settings.classicUiMode && (
        <ConsoleActionBar
          activeTab={activeTab}
          activeInputDevice={gamepad.activeInputDevice}
          virtualCursorEnabled={gamepad.virtualCursorEnabled}
          overlayOpen={guideMenuOpen || quickMenuOpen || pageOverlayOpen}
          onQuickSearch={handleQuickSearch}
          onOpenGuideMenu={handleOpenGuideFromTrigger}
          onOpenControlCenter={() => {
            setGuideMenuOpen(false);
            setQuickMenuOpen(true);
          }}
          onToggleVirtualCursor={handleManualToggleVirtualCursor}
          onToggleFullscreen={() => handleToggleFullscreen()}
          onBack={handleBackAction}
        />
      )}

      {/* Global Xbox Guide / Unified Settings & Controls Hub */}
      <XboxGuideOverlay
        open={guideMenuOpen}
        activeTab={activeTab}
        activeProfile={activeProfile}
        settings={settings}
        bookmarks={bookmarks}
        effectiveHardwareTier={effectiveHardwareTier}
        gamepadState={gamepad.diagnostics}
        xboxStatus={xboxStatus}
        biosStatus={biosStatus}
        emulators={emulators}
        games={games}
        installProgress={installProgress}
        scanningRoms={scanningRoms}
        indexedGamesCount={games.length}
        connectedGamepad={gamepad.connectedName}
        virtualCursorEnabled={gamepad.virtualCursorEnabled}
        isFullscreen={isFullscreen}
        windowMode={windowMode}
        inFullscreenGame={strictFullscreenGame}
        inFullscreenStream={activeTab === 'stream' && streamFullscreen}
        inFullscreenMedia={activeTab === 'media' && mediaFullscreen}
        runningGame={runningGame}
        reduceMotion={reduceMotion}
        xboxOneUiMode={xboxOneUiMode}
        originAnchor={guideOriginAnchor}
        appVersion={appVersion}
        initialSubView={guideInitialSubView}
        targetSettingId={guideTargetSettingId}
        onConsumeDeepLink={() => {
          setGuideInitialSubView(null);
          setGuideTargetSettingId(null);
        }}
        onSubViewChange={setGuideActiveSubView}
        registerBackHandler={registerGuideBackHandler}
        onClose={() => {
          setGuideMenuOpen(false);
          if (runningGame) {
            void window.electronAPI?.library.clearGuideTopmost();
          }
        }}
        onResumeRunningGame={() => void handleResumeRunningGame()}
        onMinimizeRunningGame={() => void handleMinimizeRunningGame()}
        onCloseRunningGame={() => void handleCloseRunningGame()}
        onExitGameFullscreen={() =>
          void (activeTab === 'mobile'
            ? handleToggleMobileFullscreen(false)
            : handleToggleGameFullscreen(false))
        }
        onOpenGamesControls={() =>
          activeTab === 'mobile'
            ? openMobileGamesMenuRef.current?.()
            : openBrowserGamesMenuRef.current?.()
        }
        onExitStreamFullscreen={() => void handleToggleStreamFullscreen(false)}
        onOpenStreamControls={() => openStreamMenuRef.current?.()}
        onExitMediaFullscreen={() => void handleToggleMediaFullscreen(false)}
        onSwitchProfile={() => setProfileSwitcherOpen(true)}
        onNavigate={navigateToTab}
        onUpdateSettings={handleUpdateSettings}
        onSaveBookmarks={handleSaveBookmarks}
        onToggleAdBlock={handleToggleAdBlock}
        onFlushMissingRoms={handleFlushMissingRoms}
        onScanRoms={handleScanRoms}
        onRefreshStatuses={refreshEmulatorStatuses}
        onShowToast={showToast}
        onToggleFullscreen={() => handleToggleFullscreen()}
        onSetWindowMode={handleSetWindowMode}
        onOpenTestKeyboard={openOskPreview}
        onToggleVirtualCursor={handleManualToggleVirtualCursor}
      />

      {/* PS5-Style Control Center Quick Overlay */}
      <ControlCenterDrawer
        open={quickMenuOpen}
        activeTab={activeTab}
        settings={settings}
        activeMedia={activeMedia}
        lastPlayedGame={lastPlayedGame}
        connectedGamepad={gamepad.connectedName}
        virtualCursorEnabled={gamepad.virtualCursorEnabled}
        isFullscreen={isFullscreen}
        missingEmulatorsCount={missingEmulatorsCount}
        reduceMotion={reduceMotion}
        onClose={() => setQuickMenuOpen(false)}
        onNavigate={navigateToTab}
        onUpdateSettings={handleUpdateSettings}
        onToggleFullscreen={() => handleToggleFullscreen()}
        onOpenGuideMenu={handleOpenGuideFromTrigger}
        onToggleVirtualCursor={handleManualToggleVirtualCursor}
      />

      {/* Global Toast (clamped safely inside viewport on 1080p, 4K, scaled & windowed layouts) */}
      <div
        className={`fixed inset-x-4 sm:inset-x-6 lg:inset-x-10 ${
          hideBottomBarChrome || settings.classicUiMode ? 'bottom-5' : 'bottom-[4.5rem]'
        } z-[85] pointer-events-none flex justify-end`}
      >
        <AnimatePresence mode="wait">
          {toast && !immersiveFullscreen && bootStage === 'ready' && (
            <motion.div
              key={toast.id}
              role="status"
              aria-live="polite"
              initial={
                settings.classicUiMode
                  ? false
                  : reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, transform: 'translate3d(0, 10px, 0) scale(0.98)' }
              }
              animate={{ opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' }}
              exit={
                settings.classicUiMode
                  ? undefined
                  : reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, transform: 'translate3d(0, 8px, 0) scale(0.985)' }
              }
              transition={
                settings.classicUiMode
                  ? { duration: 0 }
                  : reduceMotion
                  ? { duration: 0.12, ease: 'easeOut' }
                  : { duration: 0.18, ease: [0.23, 1, 0.32, 1] }
              }
              className={`pointer-events-auto console-toast-card w-auto max-w-[min(32rem,calc(100vw-2rem))] min-w-0 rounded-2xl px-4 py-3 flex items-center gap-3 border ${
                toast.type === 'error'
                  ? 'border-rose-400/55 text-rose-100'
                  : 'border-white/25 text-[#F8FAFC] console-success-pulse'
              }`}
            >
              <span
                className={`h-7 w-7 rounded-xl flex items-center justify-center shrink-0 border ${
                  toast.type === 'error'
                    ? 'bg-rose-500/20 border-rose-400/40'
                    : 'bg-emerald-500/20 border-emerald-400/35'
                }`}
              >
                <CrossfadeIcon iconKey={toast.type} reduceMotion={reduceMotion}>
                  {toast.type === 'error' ? (
                    <AlertCircle className="h-4 w-4 text-rose-300" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                  )}
                </CrossfadeIcon>
              </span>
              <span className="min-w-0 flex-1 text-sm lg:text-[15px] font-semibold leading-snug break-words">
                {toast.message}
              </span>
              <button
                type="button"
                data-nav-item
                onClick={() => setToast(null)}
                className="console-btn text-slate-300 hover:text-white hover:bg-white/10 ml-1 h-8 w-8 min-h-0 flex items-center justify-center rounded-xl shrink-0"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <VirtualCursorOverlay
        visible={virtualCursorVisuallyActive}
        initialPos={gamepad.cursorPosRef.current}
        subscribeCursorMove={gamepad.subscribeCursorMove}
        cursorSettings={settings.virtualCursor}
        speedMode={gamepad.virtualCursorSpeed}
        showGuide={!oskState.open && settings.virtualCursor.showShortcutGuide !== false}
        classicUiMode={settings.classicUiMode}
        reduceMotion={reduceMotion}
        actionBarVisible={!hideBottomBarChrome && !settings.classicUiMode}
        onSelectSpeed={gamepad.setVirtualCursorSpeed}
        onOpenGuideMenu={() => {
          setQuickMenuOpen(false);
          handleOpenGuideFromTrigger();
        }}
        onOpenKeyboard={() => {
          const wv = activeWebviewGetterRef.current?.();
          if (wv && (activeTab === 'media' || activeTab === 'stream' || activeTab === 'games' || activeTab === 'mobile')) {
            void openOskForWebview(wv, 'Web Input');
          } else {
            handleQuickSearch();
          }
        }}
        onExitCursor={() => gamepad.setVirtualCursorEnabled(false)}
        onMarkDrawerHintSeen={() => {
          void handleUpdateSettings({
            virtualCursor: {
              ...settings.virtualCursor,
              hasSeenCursorDrawerHint: true,
            },
          });
        }}
      />

      <EmulatorLaunchOverlay
        state={emulatorLaunchState}
        reduceMotion={reduceMotion}
        classicUiMode={settings.classicUiMode}
      />

      {/* Stage 1: Upgraded Flashy Startup Splash Screen */}
      <SplashScreen
        visible={bootStage === 'splash'}
        reduceMotion={reduceMotion}
        onComplete={() => {
          setBootStage('profile-select');
          setFocusRevision((rev) => rev + 1);
        }}
      />

      {/* Stage 2 (or Guide Switcher): Netflix-Style Multi-Profile Selector (Max 3 Isolated Profiles) */}
      <AnimatePresence>
        {(bootStage === 'profile-select' || profileSwitcherOpen) && (
          <ProfileSelectScreen
            visible={true}
            profilesState={profilesState}
            reduceMotion={reduceMotion}
            allowCancel={profileSwitcherOpen && bootStage === 'ready'}
            onSelectProfile={handleSelectProfile}
            onCreateProfile={handleCreateProfile}
            onUpdateProfile={handleUpdateProfile}
            onPickAvatar={handlePickProfileAvatar}
            onDeleteProfile={handleDeleteProfile}
            onCancel={() => setProfileSwitcherOpen(false)}
            registerBackHandler={registerProfileBackHandler}
          />
        )}
      </AnimatePresence>

      {/* Interactive 3D Solar System Explorer */}
      <AnimatePresence>
        {solarExplorerOpen && (
          <SolarSystemExplorer
            initialSystemId={settings.solarSystemId || 'sol'}
            activeBackgroundPreset={settings.backgroundPreset}
            activeBackgroundSystemId={settings.solarSystemId || 'sol'}
            deadzone={settings.controllerMapping.deadzone}
            reduceMotion={reduceMotion}
            onSetBackgroundSolarSystem={(sysId) =>
              void handleUpdateSettings({
                backgroundPreset: 'solar-system',
                solarSystemId: sysId,
              })
            }
            onClose={() => setSolarExplorerOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Stage 3: Sleek Fade-In Welcome Screen ("Welcome back, <ProfileName>") */}
      <WelcomeScreen
        visible={bootStage === 'welcome'}
        profile={welcomeProfile ?? activeProfile}
        reduceMotion={reduceMotion}
        onComplete={() => {
          setBootStage('ready');
          setFocusRevision((rev) => rev + 1);
        }}
      />

      {/* Universal On-Screen Xbox Keyboard (Works across all shell inputs & embedded webviews) */}
      <OnScreenKeyboard
        open={oskState.open}
        targetLabel={oskState.label}
        value={oskState.value}
        caret={oskState.caret}
        isPassword={oskState.isPassword}
        settings={oskSettings}
        reduceMotion={reduceMotion}
        xboxOneUiMode={xboxOneUiMode}
        onChange={handleOskChange}
        onSubmit={handleOskSubmit}
        onClose={handleOskClose}
        registerShortcutHandler={registerOskShortcutHandler}
      />
      </div>
    </InputDeviceProvider>
  );
}
