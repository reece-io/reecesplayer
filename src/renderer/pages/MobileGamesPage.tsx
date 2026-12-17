import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ExternalLink,
  FolderOpen,
  Gamepad2,
  Grid2x2,
  Keyboard,
  Maximize2,
  Menu,
  Monitor,
  MousePointerClick,
  Plus,
  RefreshCw,
  Settings,
  Shield,
  ShieldOff,
  Smartphone,
  Tablet,
  Trash2,
  X,
} from 'lucide-react';
import {
  DetectedMobileLauncher,
  MobileGameEntry,
  MobileGamesSettings,
  MobileLauncherId,
  MobileLauncherKind,
} from '@shared/types';
import { uiAudio } from '../utils/uiAudio';
import { createWebviewMouseActions, WebviewMouseActions } from '../utils/webviewMouse';
import { AnimatedHeading } from '../components/AnimatedHeading';
import { HoldConfirmButton } from '../components/HoldConfirmButton';
import { TileArtwork, TileArtworkVariant } from '../components/TileArtwork';
import { XboxButtonGlyph, XboxGlyphCombo } from '../components/XboxButtonGlyph';
import type { WebviewElement } from './StreamPortalPage';

export interface MobileWebPortal {
  id: string;
  name: string;
  url: string;
  tagline: string;
  category: string;
  accentColor: string;
  artworkVariant: TileArtworkVariant;
}

export type MobileGameControlMode = 'native' | 'keyboard-arrows' | 'keyboard-wasd';
export type MobileViewportShape = 'responsive' | 'tablet' | 'phone';

export const MOBILE_WEB_PORTALS: MobileWebPortal[] = [
  {
    id: 'poki-mobile',
    name: 'Poki Touch',
    url: 'https://poki.com',
    tagline: 'Instant swipe & arcade mobile-ready hits running smoothly in full frame',
    category: 'Touch Arcade',
    accentColor: '#38bdf8',
    artworkVariant: 'mg-poki-mobile',
  },
  {
    id: 'crazygames-mobile',
    name: 'CrazyGames Mobile',
    url: 'https://www.crazygames.com',
    tagline: 'Touch-friendly racers, runners, and multiplayer web games',
    category: '3D & Multiplayer',
    accentColor: '#a855f7',
    artworkVariant: 'mg-crazygames-mobile',
  },
  {
    id: 'itchio-mobile',
    name: 'itch.io Mobile Web',
    url: 'https://itch.io/games/platform-web/input-touchscreen',
    tagline: 'Curated touchscreen-capable indie web games on itch.io',
    category: 'Indie Touch',
    accentColor: '#fa5c5c',
    artworkVariant: 'mg-itchio-mobile',
  },
  {
    id: 'coolmath-mobile',
    name: 'Coolmath Touch',
    url: 'https://www.coolmathgames.com',
    tagline: 'Crisp puzzle, skill, and logic games built for tap & pad play',
    category: 'Puzzle & Skill',
    accentColor: '#2dd4bf',
    artworkVariant: 'mg-coolmath-mobile',
  },
];

const MOBILE_ANDROID_UA =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8 Pro) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36';
const DESKTOP_GAMING_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';

interface MobileGamesPageProps {
  mobileSettings: MobileGamesSettings;
  webviewPartition?: string;
  adBlockEnabled: boolean;
  blockedAdsCount: number;
  virtualCursorEnabled: boolean;
  isFullscreen: boolean;
  overlayBlocked?: boolean;
  deadzone?: number;
  reduceMotion?: boolean;
  onUpdateMobileSettings: (next: MobileGamesSettings) => Promise<void>;
  onToggleAdBlock: (enabled: boolean) => Promise<void>;
  onToggleVirtualCursor: () => void;
  onToggleFullscreen: (force?: boolean) => Promise<void>;
  onOpenGuideMenu?: () => void;
  onOpenMobileSettings?: () => void;
  onOpenWebviewKeyboard?: (wv: WebviewElement | null, label?: string) => void;
  registerWebviewElement?: (getter: (() => WebviewElement | null) | null) => void;
  onOverlayChange?: (open: boolean) => void;
  onMobileSessionChange?: (active: boolean) => void;
  onShowToast?: (type: 'info' | 'error', text: string) => void;
  registerBackHandler?: (handler: (() => boolean) | null) => void;
  registerQuickActionHandler?: (handler: (() => boolean) | null) => void;
  registerOpenMenuHandler?: (handler: (() => void) | null) => void;
  registerWebviewActions: (actions: WebviewMouseActions | null) => void;
}

interface BridgedKeySpec {
  electronKey: string;
  domKey: string;
  domCode: string;
  keyCodeNum: number;
}

const KEY_SPECS: Record<string, BridgedKeySpec> = {
  Up: { electronKey: 'Up', domKey: 'ArrowUp', domCode: 'ArrowUp', keyCodeNum: 38 },
  Down: { electronKey: 'Down', domKey: 'ArrowDown', domCode: 'ArrowDown', keyCodeNum: 40 },
  Left: { electronKey: 'Left', domKey: 'ArrowLeft', domCode: 'ArrowLeft', keyCodeNum: 37 },
  Right: { electronKey: 'Right', domKey: 'ArrowRight', domCode: 'ArrowRight', keyCodeNum: 39 },
  W: { electronKey: 'W', domKey: 'w', domCode: 'KeyW', keyCodeNum: 87 },
  S: { electronKey: 'S', domKey: 's', domCode: 'KeyS', keyCodeNum: 83 },
  A: { electronKey: 'A', domKey: 'a', domCode: 'KeyA', keyCodeNum: 65 },
  D: { electronKey: 'D', domKey: 'd', domCode: 'KeyD', keyCodeNum: 68 },
  Space: { electronKey: 'Space', domKey: ' ', domCode: 'Space', keyCodeNum: 32 },
  Return: { electronKey: 'Return', domKey: 'Enter', domCode: 'Enter', keyCodeNum: 13 },
  Z: { electronKey: 'Z', domKey: 'z', domCode: 'KeyZ', keyCodeNum: 90 },
  E: { electronKey: 'E', domKey: 'e', domCode: 'KeyE', keyCodeNum: 69 },
  X: { electronKey: 'X', domKey: 'x', domCode: 'KeyX', keyCodeNum: 88 },
  Escape: { electronKey: 'Escape', domKey: 'Escape', domCode: 'Escape', keyCodeNum: 27 },
  Shift: { electronKey: 'Shift', domKey: 'Shift', domCode: 'ShiftLeft', keyCodeNum: 16 },
};

function dispatchBridgedKey(
  wv: WebviewElement | null,
  spec: BridgedKeySpec,
  down: boolean
): void {
  if (!wv) return;
  try {
    if (typeof wv.sendInputEvent === 'function') {
      wv.sendInputEvent({
        type: down ? 'keyDown' : 'keyUp',
        keyCode: spec.electronKey,
      });
      return;
    }
  } catch {
    // Fall back to DOM key dispatch below
  }

  const evtType = down ? 'keydown' : 'keyup';
  const payload = JSON.stringify({
    key: spec.domKey,
    code: spec.domCode,
    keyCode: spec.keyCodeNum,
  });
  wv.executeJavaScript(
    `(() => {
      const p = ${payload};
      const target = document.activeElement || document.body || window;
      const ev = new KeyboardEvent('${evtType}', { key: p.key, code: p.code, keyCode: p.keyCode, which: p.keyCode, bubbles: true, cancelable: true });
      target.dispatchEvent(ev);
      window.dispatchEvent(ev);
    })();`
  ).catch(() => undefined);
}

const CONTROL_MODE_LABELS: Record<MobileGameControlMode, string> = {
  native: 'Native Gamepad',
  'keyboard-arrows': 'Arrows Bridge',
  'keyboard-wasd': 'WASD Bridge',
};

const KIND_LABELS: Record<MobileLauncherKind, string> = {
  web: 'Mobile Web URL',
  'google-play-games': 'Google Play Games',
  bluestacks: 'BlueStacks',
  ldplayer: 'LDPlayer',
  adb: 'Android Package (ADB)',
  'custom-exe': 'Custom Launcher / EXE',
};

function normalizeWebUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export const MobileGamesPage: React.FC<MobileGamesPageProps> = ({
  mobileSettings,
  webviewPartition = 'persist:streamportal',
  adBlockEnabled,
  blockedAdsCount,
  virtualCursorEnabled,
  isFullscreen,
  overlayBlocked = false,
  deadzone = 0.25,
  reduceMotion = false,
  onUpdateMobileSettings,
  onToggleAdBlock,
  onToggleVirtualCursor,
  onToggleFullscreen,
  onOpenGuideMenu,
  onOpenMobileSettings,
  onOpenWebviewKeyboard,
  registerWebviewElement,
  onOverlayChange,
  onMobileSessionChange,
  onShowToast,
  registerBackHandler,
  registerQuickActionHandler,
  registerOpenMenuHandler,
  registerWebviewActions,
}) => {
  const webviewRef = useRef<WebviewElement | null>(null);
  const hudTimerRef = useRef<number | null>(null);
  const menuOriginRef = useRef<{ triggerEl: HTMLElement | null }>({ triggerEl: null });

  const [activeSite, setActiveSite] = useState<MobileWebPortal | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [fsHudVisible, setFsHudVisible] = useState(true);
  const [controlMode, setControlMode] = useState<MobileGameControlMode>('keyboard-arrows');
  const [viewportShape, setViewportShape] = useState<MobileViewportShape>('responsive');
  const [detectedLaunchers, setDetectedLaunchers] = useState<DetectedMobileLauncher[]>([]);
  const [launchingId, setLaunchingId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  // Add shortcut form state
  const [newTitle, setNewTitle] = useState('');
  const [newKind, setNewKind] = useState<MobileLauncherKind>('web');
  const [newTarget, setNewTarget] = useState('');
  const [newCategory, setNewCategory] = useState('Mobile');
  const [newMobileUa, setNewMobileUa] = useState(true);

  const refreshLaunchers = useCallback(() => {
    window.electronAPI?.mobileGames
      ?.detectLaunchers()
      .then(setDetectedLaunchers)
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    refreshLaunchers();
  }, [mobileSettings.customLauncherPaths, refreshLaunchers]);

  // Report active web mobile session or external launcher session & duck console music
  useEffect(() => {
    const active = Boolean(activeSite);
    onMobileSessionChange?.(active);
    uiAudio.setDuckReason('mobile-games', active);
    return () => {
      onMobileSessionChange?.(false);
      uiAudio.setDuckReason('mobile-games', false);
    };
  }, [activeSite, onMobileSessionChange]);

  const pingFsHud = useCallback(() => {
    setFsHudVisible(true);
    if (hudTimerRef.current) window.clearTimeout(hudTimerRef.current);
    hudTimerRef.current = window.setTimeout(() => {
      setFsHudVisible(false);
    }, 3000);
  }, []);

  useEffect(() => {
    if (!isFullscreen) {
      setFsHudVisible(true);
      return;
    }
    setMenuOpen(false);
    pingFsHud();
    const onMove = () => pingFsHud();
    window.addEventListener('mousemove', onMove);
    return () => {
      window.removeEventListener('mousemove', onMove);
      if (hudTimerRef.current) window.clearTimeout(hudTimerRef.current);
    };
  }, [isFullscreen, pingFsHud]);

  useEffect(() => {
    onOverlayChange?.(menuOpen);
    return () => onOverlayChange?.(false);
  }, [menuOpen, onOverlayChange]);

  useEffect(() => {
    if (!activeSite || menuOpen || overlayBlocked || virtualCursorEnabled) return;
    const t = window.setTimeout(() => {
      webviewRef.current?.focus?.();
    }, 80);
    return () => window.clearTimeout(t);
  }, [activeSite, menuOpen, overlayBlocked, virtualCursorEnabled, isFullscreen]);

  // Controller-to-Keyboard Bridge while playing a mobile web game
  useEffect(() => {
    const bridgeActive =
      Boolean(activeSite) &&
      !menuOpen &&
      !overlayBlocked &&
      !virtualCursorEnabled &&
      (controlMode === 'keyboard-arrows' || controlMode === 'keyboard-wasd');

    if (!bridgeActive) return;

    const heldKeys = new Set<string>();
    let rafId = 0;

    const releaseAll = () => {
      const wv = webviewRef.current;
      heldKeys.forEach((k) => {
        const spec = KEY_SPECS[k];
        if (spec) dispatchBridgedKey(wv, spec, false);
      });
      heldKeys.clear();
    };

    const syncKey = (keyName: string, pressed: boolean) => {
      const spec = KEY_SPECS[keyName];
      if (!spec) return;
      const wasHeld = heldKeys.has(keyName);
      if (pressed && !wasHeld) {
        heldKeys.add(keyName);
        dispatchBridgedKey(webviewRef.current, spec, true);
      } else if (!pressed && wasHeld) {
        heldKeys.delete(keyName);
        dispatchBridgedKey(webviewRef.current, spec, false);
      }
    };

    const pollBridge = () => {
      const pads = navigator.getGamepads
        ? (Array.from(navigator.getGamepads()).filter(Boolean) as Gamepad[])
        : [];
      const pad =
        pads.find((p) => p.buttons.some((b) => b.pressed) || p.axes.some((a) => Math.abs(a) > deadzone)) ||
        pads[0];

      if (pad) {
        const lx = pad.axes[0] || 0;
        const ly = pad.axes[1] || 0;
        const stickThresh = Math.max(0.32, deadzone + 0.12);

        const up = Boolean(pad.buttons[12]?.pressed) || ly < -stickThresh;
        const down = Boolean(pad.buttons[13]?.pressed) || ly > stickThresh;
        const left = Boolean(pad.buttons[14]?.pressed) || lx < -stickThresh;
        const right = Boolean(pad.buttons[15]?.pressed) || lx > stickThresh;

        const btnA = Boolean(pad.buttons[0]?.pressed);
        const btnB = Boolean(pad.buttons[1]?.pressed);
        const btnX = Boolean(pad.buttons[2]?.pressed);
        const btnLT = Boolean(pad.buttons[6]?.pressed || (pad.buttons[6]?.value || 0) > 0.45);
        const btnRT = Boolean(pad.buttons[7]?.pressed || (pad.buttons[7]?.value || 0) > 0.45);

        if (controlMode === 'keyboard-wasd') {
          syncKey('W', up);
          syncKey('S', down);
          syncKey('A', left);
          syncKey('D', right);
          syncKey('E', btnX);
          syncKey('Shift', btnLT);
        } else {
          syncKey('Up', up);
          syncKey('Down', down);
          syncKey('Left', left);
          syncKey('Right', right);
          syncKey('Z', btnX);
          syncKey('X', btnLT);
        }

        syncKey('Space', btnA);
        syncKey('Escape', btnB);
        syncKey('Return', btnRT);
      } else if (heldKeys.size > 0) {
        releaseAll();
      }

      rafId = requestAnimationFrame(pollBridge);
    };

    rafId = requestAnimationFrame(pollBridge);
    window.addEventListener('blur', releaseAll);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('blur', releaseAll);
      releaseAll();
    };
  }, [activeSite, controlMode, deadzone, menuOpen, overlayBlocked, virtualCursorEnabled]);

  useEffect(() => {
    if (!registerBackHandler) return;
    registerBackHandler(() => {
      if (menuOpen) {
        setMenuOpen(false);
        return true;
      }
      if (showAddForm) {
        setShowAddForm(false);
        return true;
      }
      if (isFullscreen) {
        // Strict: Xbox Guide only exits fullscreen
        return true;
      }
      if (activeSite) {
        setActiveSite(null);
        return true;
      }
      return false;
    });
    return () => registerBackHandler(null);
  }, [activeSite, isFullscreen, menuOpen, registerBackHandler, showAddForm]);

  useEffect(() => {
    if (!registerQuickActionHandler) return;
    registerQuickActionHandler(() => {
      if (!activeSite) return false;
      uiAudio.playMenuOpen();
      setMenuOpen((prev) => !prev);
      return true;
    });
    return () => registerQuickActionHandler(null);
  }, [activeSite, registerQuickActionHandler]);

  useEffect(() => {
    if (!registerOpenMenuHandler) return;
    registerOpenMenuHandler(() => {
      if (!activeSite) return;
      uiAudio.playMenuOpen();
      setMenuOpen(true);
    });
    return () => registerOpenMenuHandler(null);
  }, [activeSite, registerOpenMenuHandler]);

  useEffect(() => {
    if (!activeSite) {
      registerWebviewActions(null);
      registerWebviewElement?.(null);
      return;
    }
    registerWebviewActions(createWebviewMouseActions(() => webviewRef.current));
    registerWebviewElement?.(() => webviewRef.current);
    return () => {
      registerWebviewActions(null);
      registerWebviewElement?.(null);
    };
  }, [activeSite, registerWebviewActions, registerWebviewElement]);

  const customWebEntries = mobileSettings.entries.filter((e) => e.kind === 'web');
  const launcherEntries = mobileSettings.entries.filter((e) => e.kind !== 'web');

  const allWebPortals: MobileWebPortal[] = [
    ...MOBILE_WEB_PORTALS,
    ...customWebEntries.map((entry) => ({
      id: entry.id,
      name: entry.title,
      url: normalizeWebUrl(entry.target),
      tagline: entry.notes || 'Custom mobile web game portal',
      category: entry.category || 'Custom Mobile Web',
      accentColor: entry.accentColor || '#14b8a6',
      artworkVariant: 'mg-poki-mobile' as TileArtworkVariant,
    })),
  ];

  const handleOpenWebPortal = (portal: MobileWebPortal) => {
    uiAudio.playConfirm();
    setActiveSite(portal);
    setMenuOpen(false);
    const wv = webviewRef.current;
    if (wv && typeof wv.loadURL === 'function' && activeSite) {
      wv.loadURL(portal.url);
    }
  };

  const handleLaunchDesktopLauncher = async (launcherId: MobileLauncherId) => {
    uiAudio.playConfirm();
    setLaunchingId(launcherId);
    uiAudio.setDuckReason('mobile-games', true);
    onMobileSessionChange?.(true);
    try {
      const res = await window.electronAPI.mobileGames.launchPortalLauncher(launcherId);
      if (res.success) {
        uiAudio.playSuccess();
        onShowToast?.('info', res.message);
      } else {
        uiAudio.setDuckReason('mobile-games', false);
        onMobileSessionChange?.(false);
        onShowToast?.('error', res.message);
      }
    } finally {
      setLaunchingId(null);
    }
  };

  const handleLaunchCustomEntry = async (entry: MobileGameEntry) => {
    if (entry.kind === 'web') {
      handleOpenWebPortal({
        id: entry.id,
        name: entry.title,
        url: normalizeWebUrl(entry.target),
        tagline: entry.notes || 'Custom mobile web game',
        category: entry.category || 'Custom Web',
        accentColor: entry.accentColor || '#14b8a6',
        artworkVariant: 'mg-poki-mobile',
      });
      return;
    }

    uiAudio.playConfirm();
    setLaunchingId(entry.id);
    uiAudio.setDuckReason('mobile-games', true);
    onMobileSessionChange?.(true);
    try {
      const res = await window.electronAPI.mobileGames.launchEntry(entry.id);
      if (res.success) {
        uiAudio.playSuccess();
        onShowToast?.('info', res.message);
      } else {
        uiAudio.setDuckReason('mobile-games', false);
        onMobileSessionChange?.(false);
        onShowToast?.('error', res.message);
      }
    } finally {
      setLaunchingId(null);
    }
  };

  const handleAddEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTitle.trim();
    const rawTarget = newTarget.trim();
    if (!title || !rawTarget) {
      onShowToast?.('error', 'Please enter both a game title and target.');
      return;
    }
    const target = newKind === 'web' ? normalizeWebUrl(rawTarget) : rawTarget;
    const nextEntry: MobileGameEntry = {
      id: `mg-${Date.now()}`,
      title,
      target,
      kind: newKind,
      category: newCategory.trim() || 'Mobile',
      accentColor: newKind === 'web' ? '#14b8a6' : '#22c55e',
      useMobileViewport: newMobileUa,
      showOnHome: true,
    };
    await onUpdateMobileSettings({
      ...mobileSettings,
      entries: [...mobileSettings.entries, nextEntry],
    });
    uiAudio.playSuccess();
    onShowToast?.('info', `Added "${title}" to Mobile Games.`);
    setNewTitle('');
    setNewTarget('');
    setShowAddForm(false);
  };

  const handleDeleteEntry = async (entryId: string) => {
    await onUpdateMobileSettings({
      ...mobileSettings,
      entries: mobileSettings.entries.filter((e) => e.id !== entryId),
    });
    uiAudio.playBack();
    onShowToast?.('info', 'Removed mobile game shortcut.');
  };

  const handlePickTargetExe = async () => {
    const picked = await window.electronAPI?.mobileGames.pickExecutable(
      'Select Mobile Game / Android Launcher Executable'
    );
    if (picked) {
      setNewTarget(picked);
      if (newKind === 'web') setNewKind('custom-exe');
    }
  };

  // =========================================================================
  // INITIAL CONSOLE HUB VIEW (WEB PORTALS + PC ANDROID LAUNCHERS + CUSTOM GAMES)
  // =========================================================================
  if (!activeSite) {
    return (
      <div className="space-y-6 pb-10">
        {/* Sticky Action Header */}
        <div className="console-sticky-bar rounded-[24px] px-6 py-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="flex items-start gap-4 min-w-0 flex-1">
            <div className="settings-icon-badge h-12 w-12 rounded-xl flex items-center justify-center shrink-0 mt-0.5">
              <Smartphone className="h-6 w-6 text-slate-100" />
            </div>
            <AnimatedHeading
              as="h1"
              size="app"
              title="Mobile Games"
              subtitle="Touch & mobile web game portals plus Google Play Games, BlueStacks, LDPlayer, and custom mobile shortcuts."
              reduceMotion={reduceMotion}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              data-nav-item
              onClick={() => {
                uiAudio.playConfirm();
                void onUpdateMobileSettings({
                  ...mobileSettings,
                  preferMobileViewport: !mobileSettings.preferMobileViewport,
                });
              }}
              className={`console-btn px-4 py-2.5 rounded-2xl text-xs lg:text-sm font-bold border flex items-center gap-2 ${
                mobileSettings.preferMobileViewport
                  ? 'bg-[#F8FAFC] border-white text-slate-950'
                  : 'glass-pill border-white/15 text-slate-200 hover:border-white/30'
              }`}
              title="Toggle Android Pixel touch User-Agent for mobile web game sites"
            >
              <Smartphone className="h-4 w-4" />
              <span>{mobileSettings.preferMobileViewport ? 'Mobile UA ON' : 'Desktop UA'}</span>
            </button>

            <button
              type="button"
              data-nav-item
              onClick={() => {
                uiAudio.playConfirm();
                void onToggleAdBlock(!adBlockEnabled);
              }}
              className={`console-btn px-4 py-2.5 rounded-2xl text-xs lg:text-sm font-bold border flex items-center gap-2 ${
                adBlockEnabled
                  ? 'bg-white/[0.14] border-white/30 text-[#F8FAFC]'
                  : 'glass-pill border-white/15 text-slate-300'
              }`}
            >
              {adBlockEnabled ? (
                <Shield className="h-4 w-4 text-emerald-300" />
              ) : (
                <ShieldOff className="h-4 w-4 text-rose-300" />
              )}
              <span>Ad Shield ({blockedAdsCount})</span>
            </button>

            <button
              type="button"
              data-nav-item
              onClick={() => {
                uiAudio.playMenuOpen();
                setShowAddForm((prev) => !prev);
              }}
              className="console-btn px-4 py-2.5 rounded-2xl bg-[#F4F7FB] hover:bg-white text-slate-950 text-xs lg:text-sm font-extrabold flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              <span>Add Mobile Game</span>
            </button>

            {onOpenMobileSettings && (
              <button
                type="button"
                data-nav-item
                onClick={() => {
                  uiAudio.playTabSwitch();
                  onOpenMobileSettings();
                }}
                className="console-btn glass-pill px-4 py-2.5 rounded-2xl text-xs lg:text-sm font-bold text-slate-200 hover:border-white/30 flex items-center gap-2"
              >
                <Settings className="h-4 w-4" />
                <span>Manage</span>
              </button>
            )}
          </div>
        </div>

        {/* Inline Add Mobile Game Shortcut Form */}
        <AnimatePresence>
          {showAddForm && (
            <motion.form
              initial={reduceMotion ? false : { opacity: 0, transform: 'translate3d(0, -6px, 0)' }}
              animate={{ opacity: 1, transform: 'translate3d(0, 0, 0)' }}
              exit={reduceMotion ? undefined : { opacity: 0, transform: 'translate3d(0, -4px, 0)' }}
              transition={reduceMotion ? { duration: 0 } : { duration: 0.16 }}
              onSubmit={(e) => void handleAddEntry(e)}
              className="glass-panel rounded-[26px] p-6 space-y-4 border border-white/20"
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-[#F8FAFC]">
                    Add Mobile Web Game or Android Launcher Shortcut
                  </h2>
                  <p className="text-xs text-slate-400">
                    Saved exclusively for your active user profile.
                  </p>
                </div>
                <button
                  type="button"
                  data-nav-item
                  onClick={() => setShowAddForm(false)}
                  className="console-btn h-9 w-9 rounded-xl glass-pill flex items-center justify-center text-slate-300 hover:text-white"
                  aria-label="Close form"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
                <label className="space-y-1.5 text-xs font-semibold text-slate-300">
                  <span>Game Title</span>
                  <input
                    type="text"
                    data-nav-item
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="e.g. Genshin Cloud / Clash / Subway Surfers"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#07090e]/75 border border-white/15 text-sm text-white focus:outline-none focus:border-white/50"
                  />
                </label>

                <label className="space-y-1.5 text-xs font-semibold text-slate-300">
                  <span>Launch Type</span>
                  <select
                    data-nav-item
                    value={newKind}
                    onChange={(e) => setNewKind(e.target.value as MobileLauncherKind)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#07090e]/85 border border-white/15 text-sm text-white focus:outline-none focus:border-white/50"
                  >
                    <option value="web">Mobile Web URL</option>
                    <option value="google-play-games">Google Play Games</option>
                    <option value="bluestacks">BlueStacks App / EXE</option>
                    <option value="ldplayer">LDPlayer App / EXE</option>
                    <option value="adb">Android Package ID (ADB)</option>
                    <option value="custom-exe">Custom EXE / Shortcut (.lnk)</option>
                  </select>
                </label>

                <div className="space-y-1.5 text-xs font-semibold text-slate-300 md:col-span-2">
                  <span>
                    {newKind === 'web'
                      ? 'Web Game URL (https://...)'
                      : newKind === 'adb'
                      ? 'Android Package ID (e.g. com.innersloth.spacemafia)'
                      : 'Executable Path, Shortcut (.lnk), or Launch URI'}
                  </span>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      data-nav-item
                      value={newTarget}
                      onChange={(e) => setNewTarget(e.target.value)}
                      placeholder={
                        newKind === 'web'
                          ? 'https://poki.com/en/g/subway-surfers'
                          : newKind === 'adb'
                          ? 'com.supercell.clashroyale'
                          : 'C:\\Program Files\\...\\game.exe'
                      }
                      className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-[#07090e]/75 border border-white/15 text-sm text-white focus:outline-none focus:border-white/50"
                    />
                    {newKind !== 'web' && newKind !== 'adb' && (
                      <button
                        type="button"
                        data-nav-item
                        onClick={() => void handlePickTargetExe()}
                        className="console-btn glass-pill px-3.5 py-2.5 rounded-xl text-xs font-bold text-slate-100 flex items-center gap-1.5 shrink-0"
                      >
                        <FolderOpen className="h-4 w-4" />
                        <span>Browse</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="text"
                    data-nav-item
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    placeholder="Category"
                    className="w-40 px-3 py-2 rounded-xl bg-[#07090e]/75 border border-white/15 text-xs text-white"
                  />
                  {newKind === 'web' && (
                    <button
                      type="button"
                      data-nav-item
                      onClick={() => setNewMobileUa((v) => !v)}
                      className={`console-btn px-3.5 py-2 rounded-xl text-xs font-bold border ${
                        newMobileUa
                          ? 'bg-white/[0.15] border-white/35 text-white'
                          : 'glass-pill border-white/12 text-slate-300'
                      }`}
                    >
                      {newMobileUa ? 'Prefer Mobile Touch UA: ON' : 'Prefer Mobile Touch UA: OFF'}
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  data-nav-item
                  className="console-btn px-6 py-2.5 rounded-2xl bg-[#F8FAFC] hover:bg-white text-slate-950 text-sm font-extrabold"
                >
                  Save Shortcut
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        {/* Mobile Web & Instant Touch Portals Grid */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-3 px-1">
            <h2 className="text-lg lg:text-xl font-extrabold text-[#F8FAFC]">
              Mobile &amp; Touch Web Portals
            </h2>
            <span className="text-xs text-slate-400">
              {CONTROL_MODE_LABELS[controlMode]} · Press <XboxGlyphCombo buttons={['L3', 'R3']} size="xs" /> for Virtual Cursor
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
            {allWebPortals.map((portal) => (
              <button
                key={portal.id}
                type="button"
                data-nav-item
                onClick={() => handleOpenWebPortal(portal)}
                className="console-tile glass-panel rounded-[24px] p-5 text-left group flex flex-col justify-between gap-4 min-h-[210px] hover:border-white/30"
              >
                <div className="relative h-28 w-full rounded-2xl overflow-hidden border border-white/10">
                  <TileArtwork variant={portal.artworkVariant} accentColor={portal.accentColor} reduceMotion={reduceMotion} />
                  <span className="relative z-10 inline-flex items-center gap-1.5 m-2.5 px-2.5 py-1 rounded-full bg-black/55 border border-white/15 text-[10px] font-mono uppercase text-slate-100">
                    {portal.category}
                  </span>
                </div>

                <div>
                  <h3 className="text-lg font-extrabold text-[#F8FAFC] tracking-tight truncate">
                    {portal.name}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                    {portal.tagline}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* PC Mobile Launchers & Custom Shortcuts */}
        <section className="glass-panel rounded-[26px] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg lg:text-xl font-extrabold text-[#F8FAFC]">
                PC Android Launchers &amp; Custom Mobile Shortcuts
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Auto-detects installed desktop Android engines and launches your saved games cleanly while ducking console music.
              </p>
            </div>
            <button
              type="button"
              data-nav-item
              onClick={() => {
                uiAudio.playConfirm();
                refreshLaunchers();
              }}
              className="console-btn glass-pill px-4 py-2 rounded-xl text-xs font-bold text-slate-200 hover:border-white/30 flex items-center gap-1.5"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Rescan Launchers</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
            {detectedLaunchers.map((launcher) => (
              <button
                key={launcher.id}
                type="button"
                data-nav-item
                disabled={launchingId === launcher.id}
                onClick={() => void handleLaunchDesktopLauncher(launcher.id)}
                className={`console-btn text-left p-4 rounded-2xl border flex flex-col justify-between gap-3 ${
                  launcher.installed
                    ? 'bg-white/[0.08] border-white/20 text-[#F8FAFC] hover:border-white/40'
                    : 'bg-[#07090e]/50 border-white/10 text-slate-300 hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-sm">{launcher.name}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono uppercase ${
                      launcher.installed
                        ? 'bg-emerald-400/20 text-emerald-200 border border-emerald-400/35'
                        : 'bg-white/10 text-slate-400'
                    }`}
                  >
                    {launcher.installed ? 'Ready' : 'Not Found'}
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 truncate">
                  {launcher.executablePath || 'Set custom .exe in Settings → Mobile Games'}
                </div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-100">
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>{launchingId === launcher.id ? 'Launching…' : 'Open Launcher'}</span>
                </div>
              </button>
            ))}
          </div>

          {launcherEntries.length > 0 && (
            <div className="pt-2 space-y-2.5">
              <div className="text-xs font-mono uppercase tracking-[0.12em] text-slate-400">
                Your Mobile Game Shortcuts
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {launcherEntries.map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-2xl bg-[#07090e]/60 border border-white/12 p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-extrabold text-[#F8FAFC] truncate">
                        {entry.title}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {KIND_LABELS[entry.kind]} · {entry.target}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        data-nav-item
                        disabled={launchingId === entry.id}
                        onClick={() => void handleLaunchCustomEntry(entry)}
                        className="console-btn px-3.5 py-2 rounded-xl bg-[#F8FAFC] hover:bg-white text-slate-950 text-xs font-extrabold"
                      >
                        {launchingId === entry.id ? '…' : 'Play'}
                      </button>
                      <HoldConfirmButton
                        label="Remove"
                        holdLabel="Hold"
                        variant="danger"
                        reduceMotion={reduceMotion}
                        icon={<Trash2 className="h-3.5 w-3.5" />}
                        onConfirm={() => void handleDeleteEntry(entry.id)}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {customWebEntries.length > 0 && (
            <div className="pt-2 space-y-2">
              <div className="text-xs font-mono uppercase tracking-[0.12em] text-slate-400">
                Manage Custom Mobile Web URLs
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {customWebEntries.map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-2xl bg-[#07090e]/60 border border-white/12 p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-[#F8FAFC] truncate">{entry.title}</div>
                      <div className="text-[11px] text-slate-400 truncate">{entry.target}</div>
                    </div>
                    <HoldConfirmButton
                      label="Delete"
                      holdLabel="Hold"
                      variant="danger"
                      reduceMotion={reduceMotion}
                      icon={<Trash2 className="h-3.5 w-3.5" />}
                      onConfirm={() => void handleDeleteEntry(entry.id)}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    );
  }

  // =========================================================================
  // ACTIVE MOBILE WEB GAME SESSION (<webview> + MOBILE TOUCH UA + BRIDGE)
  // =========================================================================
  const viewportWidthClass =
    viewportShape === 'phone'
      ? 'max-w-[440px] mx-auto w-full border-x border-white/15'
      : viewportShape === 'tablet'
      ? 'max-w-[920px] mx-auto w-full border-x border-white/15'
      : 'w-full';

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-30 bg-black flex flex-col'
          : 'flex flex-col h-full min-h-[600px] gap-3'
      }
    >
      {!isFullscreen && (
        <div className="console-sticky-bar rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              data-nav-item
              onClick={() => {
                uiAudio.playBack();
                setActiveSite(null);
              }}
              className="console-btn glass-pill px-3.5 py-2 rounded-xl text-xs font-bold text-slate-100 hover:border-white/30 flex items-center gap-1.5"
            >
              <Grid2x2 className="h-3.5 w-3.5" />
              <span>All Mobile Games</span>
            </button>

            <button
              type="button"
              data-nav-item
              onClick={() => webviewRef.current?.canGoBack() && webviewRef.current.goBack()}
              className="console-btn glass-pill p-2 rounded-xl text-slate-200 hover:border-white/30"
              title="Back"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              data-nav-item
              onClick={() => webviewRef.current?.reload()}
              className="console-btn glass-pill p-2 rounded-xl text-slate-200 hover:border-white/30"
              title="Reload"
            >
              <RefreshCw className="h-4 w-4" />
            </button>

            <span className="text-sm font-extrabold text-[#F8FAFC] truncate pl-1">
              {activeSite.name}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-nav-item
              onClick={() => {
                uiAudio.playNavHorizontal();
                setViewportShape((s) =>
                  s === 'responsive' ? 'phone' : s === 'phone' ? 'tablet' : 'responsive'
                );
              }}
              className="console-btn glass-pill px-3 py-2 rounded-xl text-xs font-bold text-slate-200 flex items-center gap-1.5"
              title="Cycle mobile viewport frame: Wide / Phone / Tablet"
            >
              {viewportShape === 'phone' ? (
                <Smartphone className="h-3.5 w-3.5" />
              ) : viewportShape === 'tablet' ? (
                <Tablet className="h-3.5 w-3.5" />
              ) : (
                <Monitor className="h-3.5 w-3.5" />
              )}
              <span className="capitalize">{viewportShape}</span>
            </button>

            <button
              type="button"
              data-nav-item
              onClick={() => {
                uiAudio.playNavHorizontal();
                setControlMode((m) =>
                  m === 'keyboard-arrows'
                    ? 'keyboard-wasd'
                    : m === 'keyboard-wasd'
                    ? 'native'
                    : 'keyboard-arrows'
                );
              }}
              className="console-btn glass-pill px-3 py-2 rounded-xl text-xs font-bold text-slate-100 flex items-center gap-1.5"
            >
              <Gamepad2 className="h-3.5 w-3.5 text-emerald-300" />
              <span>{CONTROL_MODE_LABELS[controlMode]}</span>
            </button>

            <button
              type="button"
              data-nav-item
              onClick={() => {
                uiAudio.playMenuOpen();
                onOpenWebviewKeyboard?.(webviewRef.current, activeSite.name);
              }}
              className="console-btn glass-pill px-3 py-2 rounded-xl text-xs font-bold text-slate-100 flex items-center gap-1.5"
            >
              <Keyboard className="h-3.5 w-3.5" />
              <span>Keyboard</span>
            </button>

            <button
              type="button"
              data-nav-item
              onClick={onToggleVirtualCursor}
              className={`console-btn px-3 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 ${
                virtualCursorEnabled
                  ? 'bg-[#F8FAFC] border-white text-slate-950'
                  : 'glass-pill text-slate-200 border-white/15'
              }`}
            >
              <MousePointerClick className="h-3.5 w-3.5" />
              <span>Cursor</span>
            </button>

            <button
              type="button"
              data-nav-item
              onClick={(e) => {
                menuOriginRef.current = { triggerEl: e.currentTarget };
                uiAudio.playMenuOpen();
                setMenuOpen(true);
              }}
              className="console-btn glass-pill px-3 py-2 rounded-xl text-xs font-bold text-slate-200 flex items-center gap-1.5"
            >
              <Menu className="h-3.5 w-3.5" />
              <XboxButtonGlyph button="Y" size="xs" />
            </button>

            <button
              type="button"
              data-nav-item
              onClick={() => {
                uiAudio.playTabSwitch();
                void onToggleFullscreen(true);
              }}
              className="console-btn px-3.5 py-2 rounded-xl bg-[#F8FAFC] hover:bg-white text-slate-950 text-xs font-extrabold flex items-center gap-1.5"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span>Fullscreen</span>
            </button>
          </div>
        </div>
      )}

      {/* Webview Viewport */}
      <div className="flex-1 min-h-0 rounded-[24px] overflow-hidden bg-black border border-white/12 relative flex">
        <div className={`h-full bg-black ${viewportWidthClass}`}>
          <webview
            ref={webviewRef as unknown as React.RefObject<HTMLElement>}
            src={activeSite.url}
            partition={webviewPartition}
            useragent={
              mobileSettings.preferMobileViewport ? MOBILE_ANDROID_UA : DESKTOP_GAMING_UA
            }
            allowpopups={true as unknown as boolean}
            className="w-full h-full bg-white"
          />
        </div>
      </div>

      {/* Auto-Hiding Top-Right HUD Overlay When Fullscreen */}
      {isFullscreen && !menuOpen && (
        <div
          onMouseEnter={() => setFsHudVisible(true)}
          className={`fixed top-3 right-4 z-50 transition-opacity duration-300 ${
            fsHudVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          <div className="glass-panel rounded-full px-3.5 py-2 flex items-center gap-2 border border-white/20 shadow-2xl">
            <button
              type="button"
              data-nav-item
              onClick={() => {
                uiAudio.playMenuOpen();
                setMenuOpen(true);
              }}
              className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-slate-100 text-xs font-bold flex items-center gap-1.5"
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span>{CONTROL_MODE_LABELS[controlMode]}</span>
              <XboxButtonGlyph button="Y" size="xs" />
            </button>
            <button
              type="button"
              data-nav-item
              onClick={() => webviewRef.current?.reload()}
              className="p-2 rounded-full hover:bg-white/15 text-slate-200"
              title="Reload"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
            <button
              type="button"
              data-nav-item
              onClick={onToggleVirtualCursor}
              className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 ${
                virtualCursorEnabled ? 'bg-[#F4F7FB] text-slate-950' : 'bg-white/10 text-slate-200'
              }`}
            >
              <MousePointerClick className="h-3.5 w-3.5" />
              <span>Cursor</span>
            </button>
            <button
              type="button"
              data-nav-item
              onClick={() => {
                uiAudio.playMenuOpen();
                onOpenGuideMenu?.();
              }}
              className="px-3.5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-[#F8FAFC] text-xs font-bold flex items-center gap-1.5"
            >
              <XboxButtonGlyph button="GUIDE" size="xs" />
              <span>Xbox Guide</span>
            </button>
          </div>
        </div>
      )}

      {/* Collapsible Mobile Games Controls & Sites Overlay (Y) */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            data-nav-overlay="true"
            data-nav-menu-key="mobile-games-menu"
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0 }}
            transition={reduceMotion ? { duration: 0 } : { duration: 0.16 }}
            onClick={() => {
              uiAudio.playBack();
              setMenuOpen(false);
              const el = menuOriginRef.current.triggerEl;
              if (el && el.isConnected) {
                window.setTimeout(() => el.focus({ preventScroll: true }), 110);
              }
            }}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex justify-start"
          >
            <motion.aside
              initial={reduceMotion ? false : { x: -32, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={reduceMotion ? undefined : { x: -24, opacity: 0 }}
              transition={reduceMotion ? { duration: 0 } : { duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-panel w-full max-w-md h-full rounded-none rounded-r-[28px] p-6 overflow-y-auto space-y-5 border-r border-white/20"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Smartphone className="h-5 w-5 text-emerald-300" />
                  <h2 className="text-xl font-extrabold text-[#F8FAFC]">Mobile Games Menu</h2>
                </div>
                <button
                  type="button"
                  data-nav-item
                  data-nav-close="true"
                  onClick={() => setMenuOpen(false)}
                  className="console-btn h-9 w-9 rounded-xl glass-pill flex items-center justify-center text-slate-300 hover:text-white"
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div data-nav-menu-body="true" className="space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    data-nav-item
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenWebviewKeyboard?.(webviewRef.current, activeSite.name);
                    }}
                    className="console-btn px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white flex items-center gap-2"
                  >
                    <Keyboard className="h-4 w-4" />
                    <span>Xbox Keyboard</span>
                  </button>

                  <button
                    type="button"
                    data-nav-item
                    onClick={() => {
                      setMenuOpen(false);
                      onToggleVirtualCursor();
                    }}
                    className="console-btn px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white flex items-center gap-2"
                  >
                    <MousePointerClick className="h-4 w-4" />
                    <span>{virtualCursorEnabled ? 'Cursor OFF' : 'Cursor ON'}</span>
                  </button>

                  <button
                    type="button"
                    data-nav-item
                    onClick={() => {
                      setMenuOpen(false);
                      if (isFullscreen) {
                        onOpenGuideMenu?.();
                      } else {
                        setActiveSite(null);
                      }
                    }}
                    className="console-btn col-span-2 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white flex items-center justify-center gap-2"
                  >
                    <Grid2x2 className="h-4 w-4" />
                    <span>{isFullscreen ? 'Open Xbox Guide (Exit Fullscreen)' : 'Return to Mobile Games Hub'}</span>
                  </button>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-mono uppercase tracking-wider text-slate-400">
                    Switch Mobile Web Portal
                  </div>
                  <div className="space-y-2">
                    {allWebPortals.map((portal) => (
                      <button
                        key={portal.id}
                        type="button"
                        data-nav-item
                        onClick={() => handleOpenWebPortal(portal)}
                        className={`console-btn w-full text-left px-4 py-3 rounded-2xl border ${
                          activeSite.id === portal.id
                            ? 'bg-white/[0.16] border-white/40 text-white'
                            : 'bg-[#07090e]/60 border-white/12 text-slate-300 hover:border-white/30'
                        }`}
                      >
                        <div className="text-sm font-bold">{portal.name}</div>
                        <div className="text-[11px] text-slate-400 truncate">{portal.category}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
