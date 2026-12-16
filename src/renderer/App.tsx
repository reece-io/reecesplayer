import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  MousePointerClick,
  X,
} from 'lucide-react';
import { createBaseAppSettings, resolveEffectiveHardwareTier } from '@shared/defaults';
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
  XboxSystemStatus,
} from '@shared/types';
import { TitleBar } from './components/TitleBar';
import { TopStatusBar } from './components/TopStatusBar';
import { SidebarDock } from './components/SidebarDock';
import { ConsoleTopBar } from './components/ConsoleTopBar';
import { CONSOLE_APP_META } from './components/ConsoleAppChrome';
import { ConsoleActionBar } from './components/ConsoleActionBar';
import { ControlCenterDrawer } from './components/ControlCenterDrawer';
import { GuideSubView, XboxGuideOverlay } from './components/XboxGuideOverlay';
import { SplashScreen } from './components/SplashScreen';
import { ProfileSelectScreen } from './components/ProfileSelectScreen';
import { WelcomeScreen } from './components/WelcomeScreen';
import { XboxButtonGlyph, XboxGlyphCombo } from './components/XboxButtonGlyph';
import { DynamicBackground } from './components/DynamicBackground';
import { SolarSystemExplorer } from './components/SolarSystemExplorer';
import { VirtualCursorOverlay } from './components/VirtualCursorOverlay';
import { HomePage } from './pages/HomePage';
import { RetroVaultPage } from './pages/RetroVaultPage';
import { MediaPlayerPage } from './pages/MediaPlayerPage';
import { StreamPortalPage } from './pages/StreamPortalPage';
import { BrowserGamesPage } from './pages/BrowserGamesPage';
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

const TAB_ORDER: Array<'home' | 'vault' | 'media' | 'stream' | 'games' | 'settings'> = [
  'home',
  'vault',
  'media',
  'stream',
  'games',
  'settings',
];

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [appVersion, setAppVersion] = useState('0.1.1');
  const [runtimesDir, setRuntimesDir] = useState('./runtimes/');
  const [isFullscreen, setIsFullscreen] = useState(false);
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
  const [streamFullscreen, setStreamFullscreen] = useState(false);
  const [mediaFullscreen, setMediaFullscreen] = useState(false);
  const [gameFullscreen, setGameFullscreen] = useState(false);
  const [runningGame, setRunningGame] = useState<RunningGameSession | null>(null);
  const streamEnteredOsFsRef = useRef(false);
  const mediaEnteredOsFsRef = useRef(false);
  const gameEnteredOsFsRef = useRef(false);
  const launchSplashTimerRef = useRef<number | null>(null);
  const pageBackHandlerRef = useRef<(() => boolean) | null>(null);
  const guideBackHandlerRef = useRef<(() => boolean) | null>(null);
  const profileBackHandlerRef = useRef<(() => boolean) | null>(null);
  const pageQuickActionHandlerRef = useRef<(() => boolean) | null>(null);
  const pageMenuActionHandlerRef = useRef<(() => boolean) | null>(null);
  const openBrowserGamesMenuRef = useRef<(() => void) | null>(null);
  const openStreamMenuRef = useRef<(() => void) | null>(null);
  const settingsSaveSeqRef = useRef(0);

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
  const [toast, setToast] = useState<{ type: 'info' | 'error'; message: string } | null>(null);

  const webviewActionsRef = useRef<WebviewMouseActions | null>(null);

  const registerWebviewActions = useCallback((actions: WebviewMouseActions | null) => {
    webviewActionsRef.current = actions;
  }, []);

  const showToast = useCallback((type: 'info' | 'error', message: string) => {
    if (type === 'error') {
      uiAudio.playError();
    } else {
      uiAudio.playToast();
    }
    setToast({ type, message });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4500);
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

  useEffect(() => {
    setStreamFullscreen(false);
    setMediaFullscreen(false);
    setGameFullscreen(false);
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
  }, [activeTab, handleToggleFullscreen]);

  useEffect(() => {
    if (!window.electronAPI) return;

    window.electronAPI.app.getVersion().then(setAppVersion).catch(() => undefined);
    window.electronAPI.app
      .getPaths()
      .then((p) => setRuntimesDir(p.runtimesDir))
      .catch(() => undefined);

    window.electronAPI.window.isFullscreen().then(setIsFullscreen).catch(() => undefined);

    window.electronAPI.profiles
      ?.list()
      .then((pSnap) => {
        setProfilesState(pSnap);
      })
      .catch(() => undefined);

    window.electronAPI.library.getSnapshot().then((snap) => {
      setSettings(snap.settings);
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
    const unsubExitFsShortcut = window.electronAPI.window.onExitFullscreenShortcut(() => {
      setIsFullscreen(false);
    });
    window.electronAPI.library
      .getRunningGame()
      .then((active) => setRunningGame(active))
      .catch(() => undefined);

    const unsubGameStarted = window.electronAPI.library.onGameStarted((session) => {
      setRunningGame(session);
    });
    const unsubGlobalGuide = window.electronAPI.library.onGlobalGuideTrigger(() => {
      setQuickMenuOpen(false);
      setGuideMenuOpen(true);
      setFocusRevision((rev) => rev + 1);
      uiAudio.playMenuOpen();
    });
    const unsubGameExit = window.electronAPI.library.onGameExited((info) => {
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

    return () => {
      unsubProgress();
      unsubBlocked();
      unsubFs();
      unsubExitFsShortcut();
      unsubGameStarted();
      unsubGlobalGuide();
      unsubGameExit();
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
    if (activeTab !== 'media') {
      uiAudio.setDuckReason('media', false);
      uiAudio.setDuckReason('media-web', false);
    }
  }, [activeTab, browserGameActive]);

  // Hold background menu music softly muted during the Splash boot chime, then fade in smoothly (~2.0s)
  useEffect(() => {
    uiAudio.setDuckReason('splash', bootStage === 'splash');
  }, [bootStage]);

  // Keep UI Audio & Multi-Instrument Music Engine synced with settings
  useEffect(() => {
    uiAudio.configure({
      uiSoundsEnabled: settings.uiSoundsEnabled,
      ambientAudioEnabled: settings.ambientAudioEnabled,
      audioVolume: settings.audioVolume,
      musicFadeDurationSec: settings.musicFadeDurationSec,
      classicUiMode: settings.classicUiMode,
      musicLibrary: settings.musicLibrary,
    });
  }, [
    settings.uiSoundsEnabled,
    settings.ambientAudioEnabled,
    settings.audioVolume,
    settings.musicFadeDurationSec,
    settings.classicUiMode,
    settings.musicLibrary,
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
    (nextTab: NavTab) => {
      if (nextTab !== 'home') {
        setSolarExplorerOpen(false);
      }
      setActiveTab((prev) => {
        if (prev === nextTab) return prev;
        if (nextTab !== 'home' && !settings.classicUiMode && settings.animationIntensity !== 'reduced') {
          setLaunchingApp(nextTab);
          if (launchSplashTimerRef.current) window.clearTimeout(launchSplashTimerRef.current);
          launchSplashTimerRef.current = window.setTimeout(() => {
            setLaunchingApp(null);
          }, 230);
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

  const handleBackAction = useCallback(() => {
    if (bootStage === 'profile-select' || profileSwitcherOpen) {
      if (profileBackHandlerRef.current?.()) {
        return;
      }
      if (profileSwitcherOpen) {
        setProfileSwitcherOpen(false);
      }
      return;
    }
    if (guideMenuOpen) {
      if (guideBackHandlerRef.current?.()) {
        return;
      }
      setGuideMenuOpen(false);
    } else if (quickMenuOpen) {
      setQuickMenuOpen(false);
    } else if (solarExplorerOpen) {
      setSolarExplorerOpen(false);
    } else if (pageBackHandlerRef.current?.()) {
      // Consumed by active in-app overlay or sub-player fullscreen (never exits OS Fullscreen)
    } else if (activeTab === 'setup') {
      navigateToTab('vault');
    } else if (activeTab !== 'home') {
      navigateToTab('home');
    }
  }, [
    activeTab,
    bootStage,
    guideMenuOpen,
    navigateToTab,
    profileSwitcherOpen,
    quickMenuOpen,
    solarExplorerOpen,
  ]);

  const handleVirtualCursorChange = useCallback(
    (enabled: boolean, source: 'l3r3' | 'back' | 'manual') => {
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
      if (!next && runningGame) {
        void window.electronAPI?.library.clearGuideTopmost();
      }
      return next;
    });
  }, [runningGame]);

  const handleToggleControlCenter = useCallback(() => {
    if (pageMenuActionHandlerRef.current?.()) {
      return;
    }
    setGuideMenuOpen(false);
    setQuickMenuOpen((open) => !open);
  }, []);

  const strictFullscreenGame = gameFullscreen && activeTab === 'games' && browserGameActive;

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
      guideMenuOpen ||
      quickMenuOpen ||
      solarExplorerOpen ||
      pageOverlayOpen ||
      bootStage === 'profile-select' ||
      profileSwitcherOpen,
    analogCameraMode:
      solarExplorerOpen && !guideMenuOpen && !quickMenuOpen && !profileSwitcherOpen,
    gamePassthrough: activeTab === 'games' && browserGameActive,
    strictGameIsolation: strictFullscreenGame,
    keepVirtualCursorOnBack:
      activeTab === 'stream' &&
      !guideMenuOpen &&
      !quickMenuOpen &&
      !pageOverlayOpen &&
      !profileSwitcherOpen,
    externalEmulatorRunning: Boolean(runningGame),
    onBackgroundGuideTrigger: () => {
      void window.electronAPI?.library.focusAppForGuide();
    },
    focusKey: `${bootStage}:${profileSwitcherOpen}:${guideMenuOpen}:${guideActiveSubView}:${solarExplorerOpen}:${focusRevision}`,
    enableDiagnostics:
      activeTab === 'settings' || (guideMenuOpen && guideActiveSubView === 'controller'),
  });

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
    const res = await window.electronAPI.library.launchGame(
      game.id,
      getConnectedControllerIds()
    );
    if (res.success) {
      showToast('info', res.message);
      const snap = await window.electronAPI.library.getSnapshot();
      setGames(snap.games);
    } else {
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
      navigateToTab('setup');
    },
    [navigateToTab]
  );

  const handleOpenSettingsSection = useCallback(
    (section: SettingsSectionId, targetId?: SettingsTargetId) => {
      setGuideMenuOpen(false);
      setQuickMenuOpen(false);
      setSettingsInitialSection(section);
      setSettingsTargetId(targetId ?? null);
      navigateToTab('settings');
    },
    [navigateToTab]
  );

  const handleOpenMedia = (item: MediaFile) => {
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

  // Auto-Hide System Mouse Cursor in Fullscreen after 2.5s of inactivity (when Virtual Cursor is off)
  const shouldAutoHideCursor =
    isFullscreen &&
    settings.fullscreenSettings?.autoHideCursor !== false &&
    !gamepad.virtualCursorEnabled &&
    !guideMenuOpen &&
    !quickMenuOpen &&
    !profileSwitcherOpen &&
    bootStage === 'ready';

  useEffect(() => {
    if (!shouldAutoHideCursor) {
      setCursorAutoHidden(false);
      return;
    }

    let hideTimer = window.setTimeout(() => setCursorAutoHidden(true), 2500);
    const handlePointerActivity = () => {
      setCursorAutoHidden(false);
      window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(() => setCursorAutoHidden(true), 2500);
    };

    window.addEventListener('mousemove', handlePointerActivity, { passive: true });
    window.addEventListener('mousedown', handlePointerActivity, { passive: true });
    return () => {
      window.clearTimeout(hideTimer);
      window.removeEventListener('mousemove', handlePointerActivity);
      window.removeEventListener('mousedown', handlePointerActivity);
    };
  }, [shouldAutoHideCursor]);

  useEffect(() => {
    if (!isFullscreen) {
      setFsBarPeek(false);
    }
  }, [isFullscreen]);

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
    (activeTab === 'media' && mediaFullscreen) ||
    (activeTab === 'stream' && streamFullscreen);
  const hideBarsInFullscreen =
    isFullscreen &&
    !settings.classicUiMode &&
    Boolean(settings.fullscreenSettings?.hideBarsInFullscreen);
  const hideShellChrome = immersiveFullscreen || (hideBarsInFullscreen && !fsBarPeek);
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
    immersiveFullscreen || activeTab === 'media' || activeTab === 'stream' || activeTab === 'games';

  return (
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
      className={`h-screen w-screen flex flex-col overflow-hidden text-[#F1F5F9] console-canvas relative ${
        cursorAutoHidden ? 'cursor-none' : ''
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
        hardwareTier={effectiveHardwareTier}
        activeTab={activeTab}
        ambientColor={ambientColor}
        paused={
          immersiveFullscreen ||
          (activeTab === 'games' && browserGameActive) ||
          bootStage !== 'ready' ||
          profileSwitcherOpen
        }
      />

      {/* Top-edge hover reveal zone when Hide Top & Bottom Bars in Fullscreen is active */}
      {hideBarsInFullscreen && !immersiveFullscreen && !fsBarPeek && (
        <div
          aria-hidden="true"
          onMouseEnter={() => setFsBarPeek(true)}
          className="fixed top-0 inset-x-0 h-3 z-50"
        />
      )}

      {!hideShellChrome &&
        (settings.classicUiMode ? (
          <>
            <TitleBar
              connectedGamepad={gamepad.connectedName}
              virtualCursorEnabled={gamepad.virtualCursorEnabled}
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
          <div
            onMouseLeave={() => {
              if (hideBarsInFullscreen) setFsBarPeek(false);
            }}
            className="shrink-0 z-40"
          >
            <ConsoleTopBar
              activeTab={activeTab}
              onCycleTab={cycleTab}
              missingEmulatorsCount={missingEmulatorsCount}
              connectedGamepad={gamepad.connectedName}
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
                setQuickMenuOpen(false);
                setGuideMenuOpen(true);
              }}
            />
          </div>
        ))}

      <div className="flex flex-1 min-h-0 overflow-hidden z-10 relative">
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
                reduceMotion
                  ? false
                  : activeTab === 'home'
                  ? { opacity: 0, transform: 'scale(1.018) translate3d(0, 0, 0)' }
                  : { opacity: 0, transform: 'scale(0.958) translate3d(0, 12px, 0)' }
              }
              animate={{ opacity: 1, transform: 'scale(1) translate3d(0, 0, 0)' }}
              exit={
                reduceMotion
                  ? undefined
                  : { opacity: 0, transform: 'scale(0.985) translate3d(0, -4px, 0)' }
              }
              transition={
                reduceMotion ? { duration: 0 } : { duration: 0.2, ease: [0.23, 1, 0.32, 1] }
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
                  onToggleAdBlock={handleToggleAdBlock}
                  onToggleVirtualCursor={handleManualToggleVirtualCursor}
                  onSetVirtualCursor={(enabled) => gamepad.setVirtualCursorEnabled(enabled)}
                  onToggleFullscreen={handleToggleStreamFullscreen}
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
                  onOverlayChange={setPageOverlayOpen}
                  onGameSessionChange={setBrowserGameActive}
                  registerBackHandler={registerPageBackHandler}
                  registerQuickActionHandler={registerPageQuickActionHandler}
                  registerOpenMenuHandler={registerOpenBrowserGamesMenu}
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

      {!hideShellChrome && !settings.classicUiMode && (
        <ConsoleActionBar
          activeTab={activeTab}
          virtualCursorEnabled={gamepad.virtualCursorEnabled}
          overlayOpen={guideMenuOpen || quickMenuOpen || pageOverlayOpen}
          onQuickSearch={handleQuickSearch}
          onOpenGuideMenu={() => {
            setQuickMenuOpen(false);
            setGuideMenuOpen(true);
          }}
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
        inFullscreenGame={strictFullscreenGame}
        inFullscreenStream={activeTab === 'stream' && streamFullscreen}
        runningGame={runningGame}
        reduceMotion={reduceMotion}
        xboxOneUiMode={xboxOneUiMode}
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
        onExitGameFullscreen={() => void handleToggleGameFullscreen(false)}
        onOpenGamesControls={() => openBrowserGamesMenuRef.current?.()}
        onExitStreamFullscreen={() => void handleToggleStreamFullscreen(false)}
        onOpenStreamControls={() => openStreamMenuRef.current?.()}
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
        onToggleVirtualCursor={handleManualToggleVirtualCursor}
      />

      {/* Active Virtual Cursor HUD Pill */}
      {gamepad.virtualCursorEnabled && !quickMenuOpen && !guideMenuOpen && (
        <div className="pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 z-[60] glass-pill rounded-full px-4 py-2 flex items-center gap-3 border border-white/25 text-xs lg:text-sm font-semibold text-[#F8FAFC] shadow-2xl">
          <MousePointerClick className="h-4 w-4 text-slate-200" />
          <span>Virtual Cursor Active</span>
          <span className="inline-flex items-center gap-2 text-slate-300 text-xs">
            <span className="inline-flex items-center gap-1">
              <XboxButtonGlyph button="A" size="xs" />
              <span>Click / Drag</span>
            </span>
            <span className="opacity-40">·</span>
            <span className="inline-flex items-center gap-1">
              <XboxButtonGlyph button="X" size="xs" />
              <span>Right-Click</span>
            </span>
            <span className="opacity-40">·</span>
            <span className="inline-flex items-center gap-1">
              <XboxGlyphCombo buttons={['L3', 'R3']} size="xs" />
              <span>Exit</span>
            </span>
          </span>
        </div>
      )}

      {/* Global Toast */}
      <AnimatePresence>
        {toast && !immersiveFullscreen && bootStage === 'ready' && (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, transform: 'translate3d(0, 14px, 0)' }}
            animate={{ opacity: 1, transform: 'translate3d(0, 0, 0)' }}
            exit={reduceMotion ? undefined : { opacity: 0, transform: 'translate3d(0, 14px, 0)' }}
            transition={
              reduceMotion ? { duration: 0 } : { duration: 0.18, ease: [0.23, 1, 0.32, 1] }
            }
            className={`fixed ${
              settings.classicUiMode ? 'bottom-5' : 'bottom-16'
            } right-6 lg:right-12 z-50 glass-panel rounded-2xl px-4 py-3 flex items-center gap-3 border shadow-2xl max-w-md ${
              toast.type === 'error'
                ? 'border-rose-400/50 text-rose-200'
                : 'border-white/25 text-[#F4F7FB]'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
            )}
            <span className="text-sm font-medium">{toast.message}</span>
            <button
              type="button"
              data-nav-item
              onClick={() => setToast(null)}
              className="text-slate-300 hover:text-white ml-1 p-1 rounded-lg"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <VirtualCursorOverlay
        visible={
          gamepad.virtualCursorEnabled &&
          !quickMenuOpen &&
          !guideMenuOpen &&
          bootStage === 'ready' &&
          !profileSwitcherOpen
        }
        subscribeCursorMove={gamepad.subscribeCursorMove}
        cursorSettings={settings.virtualCursor}
        reduceMotion={reduceMotion}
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
    </div>
  );
}
