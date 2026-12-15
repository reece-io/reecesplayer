import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  Gamepad2,
  Maximize2,
  MousePointerClick,
  Play,
  Settings as SettingsIcon,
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

  const cycleTab = useCallback((delta: number) => {
    setActiveTab((cur) => {
      const idx = TAB_ORDER.indexOf(cur);
      const nextIdx = (idx + delta + TAB_ORDER.length) % TAB_ORDER.length;
      return TAB_ORDER[nextIdx];
    });
  }, []);

  const handleQuickSearch = useCallback(() => {
    setActiveTab('vault');
    window.setTimeout(() => {
      const input = document.querySelector<HTMLInputElement>('input[placeholder*="Filter"]');
      input?.focus();
    }, 150);
  }, []);

  const gamepad = useGamepadNavigation({
    deadzone: settings.controllerMapping.deadzone,
    onPrevTab: () => cycleTab(-1),
    onNextTab: () => cycleTab(1),
    onBack: () => {
      if (quickMenuOpen) {
        setQuickMenuOpen(false);
      } else if (isFullscreen) {
        handleToggleFullscreen(false);
      } else {
        setActiveTab('home');
      }
    },
    onQuickAction: handleQuickSearch,
    onToggleFullscreen: () => handleToggleFullscreen(),
    onVirtualClick: (x, y) => webviewActionsRef.current?.onVirtualClick(x, y),
    onVirtualScroll: (dy) => webviewActionsRef.current?.onVirtualScroll(dy),
    onStartMenu: () => setQuickMenuOpen((open) => !open),
    focusKey: `${activeTab}:${quickMenuOpen}:${focusRevision}`,
    enableDiagnostics: activeTab === 'settings',
  });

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
    setActiveTab('media');
  };

  const handleOpenStreamUrl = (url: string) => {
    setStreamLaunchUrl(url);
    setActiveTab('stream');
  };

  const handleScanMedia = async () => {
    const updated = await window.electronAPI.library.scanMedia();
    setMedia(updated);
    showToast('info', `Found ${updated.length} local video files.`);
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

  return (
    <div
      data-accent={settings.themeAccent}
      className="h-screen w-screen flex flex-col overflow-hidden text-slate-100 relative"
    >
      <DynamicBackground
        preset={settings.backgroundPreset}
        customWallpaperPath={settings.customWallpaperPath}
        customWallpaperType={settings.customWallpaperType}
        blur={settings.backgroundBlur}
        glow={settings.backgroundGlow}
        animationIntensity={settings.animationIntensity}
        classicUiMode={settings.classicUiMode}
      />

      {!immersiveFullscreen && (
        <>
          <TitleBar
            connectedGamepad={gamepad.connectedName}
            virtualCursorEnabled={gamepad.virtualCursorEnabled}
            onToggleVirtualCursor={() => gamepad.setVirtualCursorEnabled((v) => !v)}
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
      )}

      <div className="flex flex-1 min-h-0 overflow-hidden z-10">
        {!immersiveFullscreen && (
          <SidebarDock
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            missingEmulatorsCount={missingEmulatorsCount}
            classicUiMode={settings.classicUiMode}
            reduceMotion={reduceMotion}
          />
        )}

        <main
          className={
            immersiveFullscreen
              ? 'flex-1 w-screen h-screen overflow-hidden p-0 z-30'
              : 'flex-1 min-w-0 overflow-y-auto px-6 pt-3 pb-4 z-10'
          }
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
              transition={reduceMotion ? { duration: 0 } : { duration: 0.16, ease: 'easeOut' }}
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
                  onLaunchGame={handleLaunchGame}
                  onOpenMedia={handleOpenMedia}
                  onOpenStreamUrl={handleOpenStreamUrl}
                  onNavigate={setActiveTab}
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
                  onNavigate={setActiveTab}
                  romDirectories={settings.romDirectories}
                />
              )}

              {activeTab === 'media' && (
                <MediaPlayerPage
                  media={media}
                  activeMedia={activeMedia}
                  isFullscreen={isFullscreen}
                  preferExternalMpv={settings.preferExternalMpv}
                  onSelectMedia={setActiveMedia}
                  onScanMedia={handleScanMedia}
                  onPickMediaFile={handlePickMediaFile}
                  onToggleFullscreen={handleToggleFullscreen}
                  onNavigate={setActiveTab}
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
                  onSaveBookmarks={handleSaveBookmarks}
                  onToggleAdBlock={handleToggleAdBlock}
                  onToggleVirtualCursor={() => gamepad.setVirtualCursorEnabled((v) => !v)}
                  onToggleFullscreen={handleToggleFullscreen}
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
                  onUpdateSettings={handleUpdateSettings}
                  onSaveBookmarks={handleSaveBookmarks}
                  onRefreshStatuses={refreshEmulatorStatuses}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Start / Quick Menu — one layout for controller, keyboard and mouse */}
      <AnimatePresence>
        {quickMenuOpen && (
          <motion.div
            data-nav-overlay="true"
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0 }}
            transition={reduceMotion ? { duration: 0 } : undefined}
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/65 backdrop-blur-md p-6"
            onClick={() => setQuickMenuOpen(false)}
          >
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: 10, scale: 0.98 }}
              transition={reduceMotion ? { duration: 0 } : { duration: 0.16, ease: 'easeOut' }}
              className="glass-panel w-full max-w-md rounded-3xl p-5 space-y-4"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-wider text-cyan-300">
                    Start Menu
                  </div>
                  <h2 className="text-xl font-extrabold text-white">Quick Controls</h2>
                </div>
                <button
                  type="button"
                  data-nav-item
                  onClick={() => setQuickMenuOpen(false)}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200"
                  aria-label="Close menu"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  data-nav-item
                  onClick={() => setQuickMenuOpen(false)}
                  className="w-full px-4 py-3 rounded-2xl bg-cyan-400 text-slate-950 font-bold text-sm flex items-center gap-3 text-left"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>Resume</span>
                  <span className="ml-auto text-[10px] font-mono opacity-70">START / B</span>
                </button>

                <button
                  type="button"
                  data-nav-item
                  onClick={() => {
                    setQuickMenuOpen(false);
                    setActiveTab('settings');
                  }}
                  className="w-full px-4 py-3 rounded-2xl bg-white/10 border border-white/10 hover:bg-white/15 text-white font-semibold text-sm flex items-center gap-3 text-left"
                >
                  <SettingsIcon className="h-4 w-4 text-cyan-300" />
                  <span>System Settings</span>
                </button>

                <button
                  type="button"
                  data-nav-item
                  onClick={() => {
                    setQuickMenuOpen(false);
                    setActiveTab('vault');
                  }}
                  className="w-full px-4 py-3 rounded-2xl bg-white/10 border border-white/10 hover:bg-white/15 text-white font-semibold text-sm flex items-center gap-3 text-left"
                >
                  <Gamepad2 className="h-4 w-4 text-emerald-300" />
                  <span>Retro Vault</span>
                </button>

                <button
                  type="button"
                  data-nav-item
                  onClick={() => {
                    setQuickMenuOpen(false);
                    handleToggleFullscreen();
                  }}
                  className="w-full px-4 py-3 rounded-2xl bg-white/10 border border-white/10 hover:bg-white/15 text-white font-semibold text-sm flex items-center gap-3 text-left"
                >
                  <Maximize2 className="h-4 w-4 text-violet-300" />
                  <span>{isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}</span>
                </button>

                <button
                  type="button"
                  data-nav-item
                  onClick={() => {
                    setQuickMenuOpen(false);
                    gamepad.setVirtualCursorEnabled((value) => !value);
                  }}
                  className="w-full px-4 py-3 rounded-2xl bg-white/10 border border-white/10 hover:bg-white/15 text-white font-semibold text-sm flex items-center gap-3 text-left"
                >
                  <MousePointerClick className="h-4 w-4 text-amber-300" />
                  <span>
                    {gamepad.virtualCursorEnabled ? 'Disable Virtual Cursor' : 'Enable Virtual Cursor'}
                  </span>
                </button>
              </div>

              <p className="text-[11px] text-slate-400 text-center">
                D-Pad / Stick to move · A to select · B or Start to close
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Global Toast */}
      <AnimatePresence>
        {toast && !immersiveFullscreen && (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: 18 }}
            transition={reduceMotion ? { duration: 0 } : undefined}
            className={`fixed bottom-5 right-6 z-50 glass-panel rounded-2xl px-4 py-3 flex items-center gap-3 border shadow-2xl max-w-md ${
              toast.type === 'error'
                ? 'border-rose-400/50 text-rose-200'
                : 'border-cyan-400/40 text-cyan-100'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-cyan-400 shrink-0" />
            )}
            <span className="text-xs font-medium">{toast.message}</span>
            <button
              type="button"
              data-nav-item
              onClick={() => setToast(null)}
              className="text-slate-400 hover:text-white ml-1"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <VirtualCursorOverlay
        visible={gamepad.virtualCursorEnabled && !quickMenuOpen}
        x={gamepad.cursorPos.x}
        y={gamepad.cursorPos.y}
      />
    </div>
  );
}
