import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import {
  AppSettings,
  ConsolePlatform,
  EmulatorInfo,
  EmulatorInstallProgress,
  GameRom,
  MediaFile,
  NavTab,
  StreamBookmark,
  VcRedistStatus,
} from '@shared/types';
import { TitleBar } from './components/TitleBar';
import { TopStatusBar } from './components/TopStatusBar';
import { SidebarDock } from './components/SidebarDock';
import { VirtualCursorOverlay } from './components/VirtualCursorOverlay';
import { HomePage } from './pages/HomePage';
import { RetroVaultPage } from './pages/RetroVaultPage';
import { CinemaPage } from './pages/CinemaPage';
import { EngineSetupPage } from './pages/EngineSetupPage';
import { SettingsPage } from './pages/SettingsPage';
import { useSystemStats } from './hooks/useSystemStats';
import { useWeather } from './hooks/useWeather';
import { useGamepadNavigation } from './hooks/useGamepadNavigation';

const TAB_ORDER: NavTab[] = ['home', 'vault', 'cinema', 'setup', 'settings'];

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [appVersion, setAppVersion] = useState('0.0.1');
  const [runtimesDir, setRuntimesDir] = useState('./runtimes/');
  const [settings, setSettings] = useState<AppSettings>({
    romDirectories: { ps2: '', ps1: '', gamecube: '', atari: '' },
    mediaDirectories: [],
    weatherAutoDetect: true,
    weatherCity: 'New York',
    weatherUnit: 'C',
    themeAccent: 'cyan',
    adBlockEnabled: true,
    fullscreenOnLaunch: true,
    controllerMapping: {
      confirm: 'A / Cross',
      back: 'B / Circle',
      prevTab: 'LB / L1',
      nextTab: 'RB / R1',
      quickMenu: 'Y / Triangle',
      virtualCursorToggle: 'RS Click / R3',
      deadzone: 0.25,
    },
  });
  const [games, setGames] = useState<GameRom[]>([]);
  const [media, setMedia] = useState<MediaFile[]>([]);
  const [activeMedia, setActiveMedia] = useState<MediaFile | null>(null);
  const [bookmarks, setBookmarks] = useState<StreamBookmark[]>([]);
  const [emulators, setEmulators] = useState<EmulatorInfo[]>([]);
  const [vcRedist, setVcRedist] = useState<VcRedistStatus | null>(null);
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
    setVcRedist(res.vcRedist);
  }, []);

  useEffect(() => {
    if (!window.electronAPI) return;

    window.electronAPI.app.getVersion().then(setAppVersion).catch(() => undefined);
    window.electronAPI.app
      .getPaths()
      .then((p) => setRuntimesDir(p.runtimesDir))
      .catch(() => undefined);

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
    const unsubGameExit = window.electronAPI.library.onGameExited(() => {
      window.electronAPI.library.getSnapshot().then((snap) => setGames(snap.games));
      showToast('info', 'Welcome back! Emulator session closed.');
    });

    return () => {
      unsubProgress();
      unsubBlocked();
      unsubGameExit();
    };
  }, [refreshEmulatorStatuses, showToast]);

  const telemetry = useSystemStats();
  const weather = useWeather(
    settings.weatherAutoDetect,
    settings.weatherCity,
    settings.weatherUnit
  );

  const cycleTab = useCallback(
    (delta: number) => {
      setActiveTab((cur) => {
        const idx = TAB_ORDER.indexOf(cur);
        const nextIdx = (idx + delta + TAB_ORDER.length) % TAB_ORDER.length;
        return TAB_ORDER[nextIdx];
      });
    },
    []
  );

  const gamepad = useGamepadNavigation({
    deadzone: settings.controllerMapping.deadzone,
    onPrevTab: () => cycleTab(-1),
    onNextTab: () => cycleTab(1),
    onBack: () => setActiveTab('home'),
    onVirtualClick: (x, y) => webviewActionsRef.current?.onVirtualClick(x, y),
    onVirtualScroll: (dy) => webviewActionsRef.current?.onVirtualScroll(dy),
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
    const res = await window.electronAPI.library.launchGame(game.id);
    if (res.success) {
      showToast('info', res.message);
      const snap = await window.electronAPI.library.getSnapshot();
      setGames(snap.games);
    } else {
      showToast('error', res.message);
    }
  };

  const handleOpenMedia = (item: MediaFile) => {
    setActiveMedia(item);
    setActiveTab('cinema');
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

  return (
    <div
      data-accent={settings.themeAccent}
      className="h-screen w-screen flex flex-col overflow-hidden bg-[#060913]/85 text-slate-100 relative"
    >
      {/* Ambient Neon Radial Glows */}
      <div
        className="pointer-events-none fixed -top-40 -left-32 h-[480px] w-[480px] rounded-full blur-[130px] opacity-25"
        style={{ background: 'var(--accent-primary)' }}
      />
      <div
        className="pointer-events-none fixed -bottom-48 -right-32 h-[520px] w-[520px] rounded-full blur-[140px] opacity-20"
        style={{ background: 'var(--accent-secondary)' }}
      />

      <TitleBar
        connectedGamepad={gamepad.connectedName}
        virtualCursorEnabled={gamepad.virtualCursorEnabled}
        onToggleVirtualCursor={() => gamepad.setVirtualCursorEnabled((v) => !v)}
        appVersion={appVersion}
      />

      <TopStatusBar telemetry={telemetry} weather={weather} />

      <div className="flex flex-1 min-h-0 overflow-hidden">
        <SidebarDock
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          missingEmulatorsCount={missingEmulatorsCount}
        />

        <main className="flex-1 min-w-0 overflow-y-auto px-6 pt-3 pb-4 z-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className="h-full"
            >
              {activeTab === 'home' && (
                <HomePage
                  games={games}
                  media={media}
                  emulators={emulators}
                  telemetry={telemetry}
                  onLaunchGame={handleLaunchGame}
                  onOpenMedia={handleOpenMedia}
                  onNavigate={setActiveTab}
                />
              )}

              {activeTab === 'vault' && (
                <RetroVaultPage
                  games={games}
                  emulators={emulators}
                  scanning={scanningRoms}
                  onScanRoms={handleScanRoms}
                  onLaunchGame={handleLaunchGame}
                  onNavigate={setActiveTab}
                  romDirectories={settings.romDirectories}
                />
              )}

              {activeTab === 'cinema' && (
                <CinemaPage
                  media={media}
                  activeMedia={activeMedia}
                  bookmarks={bookmarks}
                  adBlockEnabled={settings.adBlockEnabled}
                  blockedAdsCount={blockedAdsCount}
                  virtualCursorEnabled={gamepad.virtualCursorEnabled}
                  onSelectMedia={setActiveMedia}
                  onScanMedia={handleScanMedia}
                  onPickMediaFile={handlePickMediaFile}
                  onSaveBookmarks={handleSaveBookmarks}
                  onToggleAdBlock={handleToggleAdBlock}
                  onToggleVirtualCursor={() => gamepad.setVirtualCursorEnabled((v) => !v)}
                  registerWebviewActions={registerWebviewActions}
                />
              )}

              {activeTab === 'setup' && (
                <EngineSetupPage
                  emulators={emulators}
                  vcRedist={vcRedist}
                  progress={installProgress}
                  runtimesDir={runtimesDir}
                  onRefreshStatuses={refreshEmulatorStatuses}
                />
              )}

              {activeTab === 'settings' && (
                <SettingsPage
                  settings={settings}
                  gamepadState={gamepad.diagnostics}
                  onUpdateSettings={handleUpdateSettings}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Global Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 18 }}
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
              onClick={() => setToast(null)}
              className="text-slate-400 hover:text-white ml-1"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <VirtualCursorOverlay
        visible={gamepad.virtualCursorEnabled}
        x={gamepad.cursorPos.x}
        y={gamepad.cursorPos.y}
      />
    </div>
  );
}
