import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  MousePointerClick,
  X,
} from 'lucide-react';
import { createBaseAppSettings } from '@shared/defaults';
import {
  AppSettings,
  ConsolePlatform,
  ControllerDbStatus,
  EmulatorInfo,
  EmulatorInstallProgress,
  GameRom,
  MediaFile,
  MediaRuntimeInfo,
  NavTab,
  StreamBookmark,
  VcRedistStatus,
  XboxSystemStatus,
} from '@shared/types';
import { TitleBar } from './components/TitleBar';
import { TopStatusBar } from './components/TopStatusBar';
import { SidebarDock } from './components/SidebarDock';
import { ConsoleTopBar } from './components/ConsoleTopBar';
import { CONSOLE_APP_META, ConsoleAppChrome } from './components/ConsoleAppChrome';
import { ConsoleActionBar } from './components/ConsoleActionBar';
import { ControlCenterDrawer } from './components/ControlCenterDrawer';
import { DynamicBackground } from './components/DynamicBackground';
import { VirtualCursorOverlay } from './components/VirtualCursorOverlay';
import { HomePage } from './pages/HomePage';
import { RetroVaultPage } from './pages/RetroVaultPage';
import { MediaPlayerPage } from './pages/MediaPlayerPage';
import { StreamPortalPage } from './pages/StreamPortalPage';
import { EngineSetupPage } from './pages/EngineSetupPage';
import { SettingsPage } from './pages/SettingsPage';
import { useSystemStats } from './hooks/useSystemStats';
import { useWeather } from './hooks/useWeather';
import {
  getConnectedControllerIds,
  useGamepadNavigation,
} from './hooks/useGamepadNavigation';
import { uiAudio } from './utils/uiAudio';

const TAB_ORDER: NavTab[] = ['home', 'vault', 'media', 'stream', 'setup', 'settings'];

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [appVersion, setAppVersion] = useState('0.0.3');
  const [runtimesDir, setRuntimesDir] = useState('./runtimes/');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [streamLaunchUrl, setStreamLaunchUrl] = useState<string | null>(null);
  const [quickMenuOpen, setQuickMenuOpen] = useState(false);
  const [focusRevision, setFocusRevision] = useState(0);
  const [ambientColor, setAmbientColor] = useState<string | null>(null);
  const [launchingApp, setLaunchingApp] = useState<Exclude<NavTab, 'home'> | null>(null);
  const [pageOverlayOpen, setPageOverlayOpen] = useState(false);
  const launchSplashTimerRef = useRef<number | null>(null);
  const pageBackHandlerRef = useRef<(() => boolean) | null>(null);

  const registerPageBackHandler = useCallback((handler: (() => boolean) | null) => {
    pageBackHandlerRef.current = handler;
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
  const [installProgress, setInstallProgress] = useState<EmulatorInstallProgress | null>(null);
  const [scanningRoms, setScanningRoms] = useState(false);
  const [blockedAdsCount, setBlockedAdsCount] = useState(0);
  const [toast, setToast] = useState<{ type: 'info' | 'error'; message: string } | null>(null);

  const webviewActionsRef = useRef<{
    onVirtualClick: (x: number, y: number) => void;
    onVirtualScroll: (deltaY: number) => void;
  } | null>(null);

  const registerWebviewActions = useCallback(
    (
      actions: {
        onVirtualClick: (x: number, y: number) => void;
        onVirtualScroll: (deltaY: number) => void;
      } | null
    ) => {
      webviewActionsRef.current = actions;
    },
    []
  );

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
  }, []);

  const handleToggleFullscreen = useCallback(async (force?: boolean) => {
    if (!window.electronAPI) return;
    const next =
      typeof force === 'boolean'
        ? await window.electronAPI.window.setFullscreen(force)
        : await window.electronAPI.window.toggleFullscreen();
    setIsFullscreen(next);
  }, []);

  useEffect(() => {
    if (!window.electronAPI) return;

    window.electronAPI.app.getVersion().then(setAppVersion).catch(() => undefined);
    window.electronAPI.app
      .getPaths()
      .then((p) => setRuntimesDir(p.runtimesDir))
      .catch(() => undefined);

    window.electronAPI.window.isFullscreen().then(setIsFullscreen).catch(() => undefined);

    window.electronAPI.library.getSnapshot().then((snap) => {
      setSettings(snap.settings);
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
    const unsubGameExit = window.electronAPI.library.onGameExited((info) => {
      uiAudio.setDucked(false);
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
      unsubGameExit();
    };
  }, [refreshEmulatorStatuses, showToast]);

  useEffect(() => {
    if (activeTab !== 'home') {
      setAmbientColor(null);
    }
  }, [activeTab]);

  // Keep UI Audio Synth Engine synced with settings
  useEffect(() => {
    uiAudio.configure({
      uiSoundsEnabled: settings.uiSoundsEnabled,
      ambientAudioEnabled: settings.ambientAudioEnabled,
      audioVolume: settings.audioVolume,
      classicUiMode: settings.classicUiMode,
    });
  }, [
    settings.uiSoundsEnabled,
    settings.ambientAudioEnabled,
    settings.audioVolume,
    settings.classicUiMode,
  ]);

  const telemetry = useSystemStats();
  const weather = useWeather(
    settings.weatherAutoDetect,
    settings.weatherCity,
    settings.weatherUnit
  );

  const navigateToTab = useCallback(
    (nextTab: NavTab) => {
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
      const idx = TAB_ORDER.indexOf(activeTab);
      const nextIdx = (idx + delta + TAB_ORDER.length) % TAB_ORDER.length;
      navigateToTab(TAB_ORDER[nextIdx]);
    },
    [activeTab, navigateToTab]
  );

  const handleQuickSearch = useCallback(() => {
    navigateToTab('vault');
    window.setTimeout(() => {
      const input = document.querySelector<HTMLInputElement>('input[placeholder*="Filter"]');
      input?.focus();
    }, 180);
  }, [navigateToTab]);

  const handleBackAction = useCallback(() => {
    if (quickMenuOpen) {
      setQuickMenuOpen(false);
    } else if (pageBackHandlerRef.current?.()) {
      // Consumed by active in-app overlay (e.g. Stream Portal More drawer)
    } else if (isFullscreen) {
      void handleToggleFullscreen(false);
    } else {
      navigateToTab('home');
    }
  }, [handleToggleFullscreen, isFullscreen, navigateToTab, quickMenuOpen]);

  const handleVirtualCursorChange = useCallback(
    (enabled: boolean, source: 'chord' | 'r3' | 'back' | 'manual') => {
      if (enabled) {
        const triggerHint = source === 'chord' ? 'Start + Select' : source === 'r3' ? 'R3' : 'Toggle';
        showToast(
          'info',
          `Virtual Cursor ON (${triggerHint}) — Stick to aim, A to click, Start+Select or B to exit.`
        );
      } else {
        showToast('info', 'Virtual Cursor OFF — D-Pad focus navigation active.');
      }
    },
    [showToast]
  );

  const gamepad = useGamepadNavigation({
    deadzone: settings.controllerMapping.deadzone,
    onPrevTab: () => cycleTab(-1),
    onNextTab: () => cycleTab(1),
    onBack: handleBackAction,
    onQuickAction: handleQuickSearch,
    onToggleFullscreen: () => handleToggleFullscreen(),
    onVirtualClick: (x, y) => webviewActionsRef.current?.onVirtualClick(x, y),
    onVirtualScroll: (dy) => webviewActionsRef.current?.onVirtualScroll(dy),
    onVirtualCursorChange: handleVirtualCursorChange,
    onStartMenu: () => setQuickMenuOpen((open) => !open),
    focusKey: `${activeTab}:${quickMenuOpen}:${pageOverlayOpen}:${focusRevision}`,
    enableDiagnostics: activeTab === 'settings',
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
    uiAudio.setDucked(true);
    const res = await window.electronAPI.library.launchGame(
      game.id,
      getConnectedControllerIds()
    );
    if (res.success) {
      showToast('info', res.message);
      const snap = await window.electronAPI.library.getSnapshot();
      setGames(snap.games);
    } else {
      uiAudio.setDucked(false);
      showToast('error', res.message);
    }
  };

  const handleOpenMedia = (item: MediaFile) => {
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
    uiAudio.setDucked(false);
    showToast('info', 'Media queue cleaned.');
  };

  const handlePickMediaFile = async () => {
    const picked = await window.electronAPI.library.pickMediaFile();
    if (!picked) return;
    setMedia((prev) => [picked, ...prev.filter((m) => m.id !== picked.id)]);
    setActiveMedia(picked);
  };

  const handleUpdateSettings = async (partial: Partial<AppSettings>) => {
    const saved = await window.electronAPI.library.saveSettings(partial);
    setSettings(saved);
  };

  const handleSaveBookmarks = async (next: StreamBookmark[]) => {
    const saved = await window.electronAPI.library.saveBookmarks(next);
    setBookmarks(saved);
  };

  const handleToggleAdBlock = async (enabled: boolean) => {
    const next = await window.electronAPI.stream.setAdBlockEnabled(enabled);
    setSettings((s) => ({ ...s, adBlockEnabled: next }));
  };

  const missingEmulatorsCount = emulators.filter((e) => !e.installed).length;
  const reduceMotion = settings.classicUiMode || settings.animationIntensity === 'reduced';
  const immersiveFullscreen = isFullscreen && (activeTab === 'media' || activeTab === 'stream');
  const lastPlayedGame =
    [...games]
      .filter((g) => Boolean(g.lastPlayed))
      .sort((a, b) => (b.lastPlayed || '').localeCompare(a.lastPlayed || ''))[0] ?? null;

  return (
    <div
      data-accent={settings.themeAccent}
      data-hw-profile={settings.hardwareProfile}
      data-reduce-motion={reduceMotion ? 'true' : 'false'}
      data-classic-ui={settings.classicUiMode ? 'true' : 'false'}
      className="h-screen w-screen flex flex-col overflow-hidden text-[#F1F5F9] console-canvas relative"
    >
      <DynamicBackground
        preset={settings.backgroundPreset}
        customWallpaperPath={settings.customWallpaperPath}
        customWallpaperType={settings.customWallpaperType}
        blur={settings.backgroundBlur}
        glow={settings.backgroundGlow}
        animationIntensity={settings.animationIntensity}
        classicUiMode={settings.classicUiMode}
        hardwareProfile={settings.hardwareProfile}
        activeTab={activeTab}
        ambientColor={ambientColor}
      />

      {!immersiveFullscreen &&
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
        ) : activeTab === 'home' ? (
          <ConsoleTopBar
            activeTab={activeTab}
            onSelectTab={navigateToTab}
            onCycleTab={cycleTab}
            missingEmulatorsCount={missingEmulatorsCount}
            connectedGamepad={gamepad.connectedName}
            virtualCursorEnabled={gamepad.virtualCursorEnabled}
            onToggleVirtualCursor={handleManualToggleVirtualCursor}
            hardwareProfile={settings.hardwareProfile}
            weather={weather}
            reduceMotion={reduceMotion}
            appVersion={appVersion}
            onOpenControlCenter={() => setQuickMenuOpen(true)}
          />
        ) : (
          <ConsoleAppChrome
            activeApp={activeTab}
            connectedGamepad={gamepad.connectedName}
            virtualCursorEnabled={gamepad.virtualCursorEnabled}
            onExitToHome={() => navigateToTab('home')}
            onToggleVirtualCursor={handleManualToggleVirtualCursor}
            onOpenControlCenter={() => setQuickMenuOpen(true)}
          />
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
              className="h-full"
            >
              {activeTab === 'home' && (
                <HomePage
                  games={games}
                  media={media}
                  emulators={emulators}
                  bookmarks={bookmarks}
                  telemetry={telemetry}
                  classicUiMode={settings.classicUiMode}
                  reduceMotion={reduceMotion}
                  onAmbientColorChange={setAmbientColor}
                  onLaunchGame={handleLaunchGame}
                  onOpenMedia={handleOpenMedia}
                  onOpenStreamUrl={handleOpenStreamUrl}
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
                  onScanRoms={handleScanRoms}
                  onLaunchGame={handleLaunchGame}
                  onNavigate={navigateToTab}
                  romDirectories={settings.romDirectories}
                />
              )}

              {activeTab === 'media' && (
                <MediaPlayerPage
                  media={media}
                  activeMedia={activeMedia}
                  isFullscreen={isFullscreen}
                  preferExternalMpv={settings.preferExternalMpv}
                  reduceMotion={reduceMotion}
                  onSelectMedia={setActiveMedia}
                  onScanMedia={handleScanMedia}
                  onPickMediaFile={handlePickMediaFile}
                  onClearMedia={handleClearMedia}
                  onToggleFullscreen={handleToggleFullscreen}
                  onNavigate={navigateToTab}
                  onPlayingStateChange={(playing) => uiAudio.setDucked(playing)}
                  onShowToast={showToast}
                />
              )}

              {activeTab === 'stream' && (
                <StreamPortalPage
                  bookmarks={bookmarks}
                  initialUrl={streamLaunchUrl}
                  onConsumeInitialUrl={() => setStreamLaunchUrl(null)}
                  adBlockEnabled={settings.adBlockEnabled}
                  blockedAdsCount={blockedAdsCount}
                  virtualCursorEnabled={gamepad.virtualCursorEnabled}
                  isFullscreen={isFullscreen}
                  reduceMotion={reduceMotion}
                  onToggleAdBlock={handleToggleAdBlock}
                  onToggleVirtualCursor={handleManualToggleVirtualCursor}
                  onToggleFullscreen={handleToggleFullscreen}
                  onNavigate={navigateToTab}
                  onOverlayChange={setPageOverlayOpen}
                  registerBackHandler={registerPageBackHandler}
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
                  onRefreshStatuses={refreshEmulatorStatuses}
                />
              )}

              {activeTab === 'settings' && (
                <SettingsPage
                  settings={settings}
                  bookmarks={bookmarks}
                  gamepadState={gamepad.diagnostics}
                  xboxStatus={xboxStatus}
                  indexedGamesCount={games.length}
                  reduceMotion={reduceMotion}
                  onUpdateSettings={handleUpdateSettings}
                  onSaveBookmarks={handleSaveBookmarks}
                  onFlushMissingRoms={handleFlushMissingRoms}
                  onRefreshStatuses={refreshEmulatorStatuses}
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

      {!immersiveFullscreen && !settings.classicUiMode && (
        <ConsoleActionBar
          activeTab={activeTab}
          virtualCursorEnabled={gamepad.virtualCursorEnabled}
          onQuickSearch={handleQuickSearch}
          onOpenControlCenter={() => setQuickMenuOpen(true)}
          onCycleTab={cycleTab}
          onToggleFullscreen={() => handleToggleFullscreen()}
          onBack={handleBackAction}
        />
      )}

      {/* PS5-Style Control Center Quick Overlay */}
      <ControlCenterDrawer
        open={quickMenuOpen}
        activeTab={activeTab}
        settings={settings}
        telemetry={telemetry}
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
      {gamepad.virtualCursorEnabled && !quickMenuOpen && (
        <div className="pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 z-[60] glass-pill rounded-full px-4 py-1.5 flex items-center gap-2.5 border border-white/25 text-xs lg:text-sm font-semibold text-[#F4F7FB] shadow-2xl">
          <MousePointerClick className="h-4 w-4 text-slate-200" />
          <span>Virtual Cursor Active</span>
          <span className="text-slate-400 font-mono text-[11px]">
            Stick Aim · A Click · Start+Select / B Exit
          </span>
        </div>
      )}

      {/* Global Toast */}
      <AnimatePresence>
        {toast && !immersiveFullscreen && (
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
        visible={gamepad.virtualCursorEnabled && !quickMenuOpen}
        x={gamepad.cursorPos.x}
        y={gamepad.cursorPos.y}
        cursorSettings={settings.virtualCursor}
        reduceMotion={reduceMotion}
      />
    </div>
  );
}
