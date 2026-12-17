import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Gamepad2,
  Grid2x2,
  Joystick,
  Keyboard,
  Maximize2,
  Menu,
  Minimize2,
  MousePointerClick,
  RefreshCw,
  Shield,
  ShieldOff,
  X,
} from 'lucide-react';
import { uiAudio } from '../utils/uiAudio';
import { createWebviewMouseActions, WebviewMouseActions } from '../utils/webviewMouse';
import { AnimatedHeading } from '../components/AnimatedHeading';
import { TileArtwork, TileArtworkVariant } from '../components/TileArtwork';
import { XboxButtonGlyph, XboxGlyphCombo } from '../components/XboxButtonGlyph';
import type { WebviewElement } from './StreamPortalPage';

export interface BrowserGamePortal {
  id: string;
  name: string;
  url: string;
  tagline: string;
  category: string;
  accentColor: string;
  artworkVariant: TileArtworkVariant;
}

export type BrowserGameControlMode = 'native' | 'keyboard-arrows' | 'keyboard-wasd';

export const BROWSER_GAME_PORTALS: BrowserGamePortal[] = [
  {
    id: 'poki',
    name: 'Poki',
    url: 'https://poki.com',
    tagline: 'Instant arcade, action & multiplayer hits playable right away',
    category: 'Arcade & Action',
    accentColor: '#38bdf8',
    artworkVariant: 'bg-poki',
  },
  {
    id: 'crazygames',
    name: 'CrazyGames',
    url: 'https://www.crazygames.com',
    tagline: '3D WebGL, racing, shooters, and polished indie web games',
    category: '3D & Multiplayer',
    accentColor: '#8b5cf6',
    artworkVariant: 'bg-crazygames',
  },
  {
    id: 'itchio',
    name: 'itch.io Web Games',
    url: 'https://itch.io/games/platform-web',
    tagline: 'Thousands of free creative indie browser games',
    category: 'Indie Showcase',
    accentColor: '#fa5c5c',
    artworkVariant: 'bg-itchio',
  },
  {
    id: 'armorgames',
    name: 'Armor Games',
    url: 'https://armorgames.com',
    tagline: 'Classic strategy, RPG, and tower defense favorites',
    category: 'Strategy & RPG',
    accentColor: '#f59e0b',
    artworkVariant: 'bg-armorgames',
  },
  {
    id: 'coolmath',
    name: 'Coolmath Games',
    url: 'https://www.coolmathgames.com',
    tagline: 'Timeless puzzle, logic, and quick-reflex skill classics',
    category: 'Puzzle & Skill',
    accentColor: '#2dd4bf',
    artworkVariant: 'bg-coolmath',
  },
];

const DESKTOP_GAMING_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';

interface BrowserGamesPageProps {
  webviewPartition?: string;
  adBlockEnabled: boolean;
  blockedAdsCount: number;
  virtualCursorEnabled: boolean;
  isFullscreen: boolean;
  overlayBlocked?: boolean;
  deadzone?: number;
  reduceMotion?: boolean;
  onToggleAdBlock: (enabled: boolean) => Promise<void>;
  onToggleVirtualCursor: () => void;
  onToggleFullscreen: (force?: boolean) => Promise<void>;
  onOpenGuideMenu?: () => void;
  onOpenWebviewKeyboard?: (wv: WebviewElement | null, label?: string) => void;
  registerWebviewElement?: (getter: (() => WebviewElement | null) | null) => void;
  onOverlayChange?: (open: boolean) => void;
  onGameSessionChange?: (active: boolean) => void;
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
    // Fall back to DOM KeyboardEvent injection below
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

const CONTROL_MODE_LABELS: Record<BrowserGameControlMode, string> = {
  native: 'Native Gamepad',
  'keyboard-arrows': 'Arrows Bridge',
  'keyboard-wasd': 'WASD Bridge',
};

export const BrowserGamesPage: React.FC<BrowserGamesPageProps> = ({
  webviewPartition = 'persist:streamportal',
  adBlockEnabled,
  blockedAdsCount,
  virtualCursorEnabled,
  isFullscreen,
  overlayBlocked = false,
  deadzone = 0.25,
  reduceMotion = false,
  onToggleAdBlock,
  onToggleVirtualCursor,
  onToggleFullscreen,
  onOpenGuideMenu,
  onOpenWebviewKeyboard,
  registerWebviewElement,
  onOverlayChange,
  onGameSessionChange,
  registerBackHandler,
  registerQuickActionHandler,
  registerOpenMenuHandler,
  registerWebviewActions,
}) => {
  const webviewRef = useRef<WebviewElement | null>(null);
  const hudTimerRef = useRef<number | null>(null);
  const menuOriginRef = useRef<{
    side: 'left' | 'right';
    yPct: number;
    triggerEl: HTMLElement | null;
  }>({ side: 'left', yPct: 16, triggerEl: null });

  const [activeSite, setActiveSite] = useState<BrowserGamePortal | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [fsHudVisible, setFsHudVisible] = useState(true);
  const [controlMode, setControlMode] = useState<BrowserGameControlMode>('keyboard-arrows');

  // Report active browser game session to App.tsx & duck console music ONLY while a game site is open
  useEffect(() => {
    const active = Boolean(activeSite);
    onGameSessionChange?.(active);
    uiAudio.setDuckReason('browser-games', active);
    return () => {
      onGameSessionChange?.(false);
      uiAudio.setDuckReason('browser-games', false);
    };
  }, [activeSite, onGameSessionChange]);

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

  // Focus the <webview> cleanly whenever the user returns to playing
  useEffect(() => {
    if (!activeSite || menuOpen || overlayBlocked || virtualCursorEnabled) return;
    const t = window.setTimeout(() => {
      webviewRef.current?.focus?.();
    }, 80);
    return () => window.clearTimeout(t);
  }, [activeSite, menuOpen, overlayBlocked, virtualCursorEnabled, isFullscreen]);

  // =========================================================================
  // CONTROLLER-TO-KEYBOARD GAMEPAD BRIDGE (ARROWS OR WASD)
  // Translates Xbox controller inputs into crisp, edge-triggered keyDown/keyUp
  // events inside <webview> so keyboard-driven browser games work from the couch.
  // =========================================================================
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
      if (isFullscreen) {
        // Locked: no controller button exits game fullscreen (use Xbox Guide Menu)
        return true;
      }
      if (activeSite) {
        setActiveSite(null);
        return true;
      }
      return false;
    });
    return () => registerBackHandler(null);
  }, [activeSite, isFullscreen, menuOpen, registerBackHandler]);

  // Controller Y button toggles the collapsible Games & Controls drawer (works in windowed & fullscreen!)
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

  // Allow Xbox Guide's "Games & Controls" shortcut to open this drawer directly over a fullscreen game
  useEffect(() => {
    if (!registerOpenMenuHandler) return;
    registerOpenMenuHandler(() => {
      if (!activeSite) return;
      uiAudio.playMenuOpen();
      setMenuOpen(true);
    });
    return () => registerOpenMenuHandler(null);
  }, [activeSite, registerOpenMenuHandler]);

  // Register real-OS-mouse virtual cursor actions + webview keyboard target for game <webview>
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

  const handleOpenSite = (portal: BrowserGamePortal) => {
    uiAudio.playConfirm();
    setActiveSite(portal);
    setMenuOpen(false);
    const wv = webviewRef.current;
    if (wv && typeof wv.loadURL === 'function' && activeSite) {
      wv.loadURL(portal.url);
    }
  };

  // =========================================================================
  // INITIAL CONSOLE LAUNCHER GRID (BEFORE A SITE IS CHOSEN)
  // =========================================================================
  if (!activeSite) {
    return (
      <div className="space-y-6 pb-10">
        {/* Sticky 10-Foot Console Page Action Header */}
        <div className="console-sticky-bar rounded-[24px] px-6 py-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="flex items-start gap-4 min-w-0 flex-1">
            <div className="settings-icon-badge h-12 w-12 rounded-xl flex items-center justify-center shrink-0 mt-0.5">
              <Joystick className="h-6 w-6 text-slate-100" />
            </div>
            <AnimatedHeading
              as="h1"
              size="app"
              title="Browser Games"
              subtitle="Instant-play arcade, 3D WebGL, indie, and puzzle web games with Native Gamepad, Arrows/WASD Bridge, Virtual Cursor, and Ad Shield."
              reduceMotion={reduceMotion}
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="glass-pill px-4 py-2.5 rounded-2xl text-xs lg:text-sm font-semibold text-slate-200 flex items-center gap-2.5">
              <Gamepad2 className="h-4 w-4 text-emerald-300 shrink-0" />
              <span>{CONTROL_MODE_LABELS[controlMode]} ·</span>
              <XboxGlyphCombo buttons={['L3', 'R3']} size="xs" />
              <span>Cursor</span>
            </div>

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
                  : 'glass-pill text-slate-400'
              }`}
            >
              {adBlockEnabled ? (
                <Shield className="h-4 w-4 text-emerald-400" />
              ) : (
                <ShieldOff className="h-4 w-4 text-rose-400" />
              )}
              <span>{adBlockEnabled ? `Ad Shield ON (${blockedAdsCount})` : 'Ad Shield OFF'}</span>
            </button>
          </div>
        </div>

        {/* Top 5 Free Browser Game Sites Grid with Glassy Panels & TileArtwork */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-5 py-1">
          {BROWSER_GAME_PORTALS.map((portal, index) => (
            <button
              key={portal.id}
              type="button"
              data-nav-item
              onClick={() => handleOpenSite(portal)}
              className={`glass-panel console-tile console-btn group relative overflow-hidden border border-white/14 hover:border-white/35 text-left p-6 flex flex-col justify-between min-h-[214px] ${
                index < 2 ? 'lg:col-span-3' : 'lg:col-span-2'
              }`}
            >
              <TileArtwork
                variant={portal.artworkVariant}
                accentColor={portal.accentColor}
                reduceMotion={reduceMotion}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#05070c]/68 via-[#05070c]/18 to-transparent" />

              <div className="relative z-10 flex items-center justify-between gap-2">
                <span className="glass-pill inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-mono uppercase tracking-wider text-slate-100">
                  <span
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{ backgroundColor: portal.accentColor }}
                  />
                  <span>{portal.category}</span>
                </span>
                <span className="glass-pill px-2.5 py-1 rounded-full text-[11px] font-mono text-slate-200">
                  #{index + 1} Free
                </span>
              </div>

              <div className="relative z-10 space-y-1.5 mt-8">
                <div className="text-2xl lg:text-3xl font-extrabold tracking-tight text-[#F8FAFC] break-words">
                  {portal.name}
                </div>
                <p className="text-xs lg:text-sm text-slate-200/90 max-w-xl leading-relaxed whitespace-normal break-words">
                  {portal.tagline}
                </p>
                <div className="pt-2 inline-flex items-center gap-2 text-xs font-bold text-[#F8FAFC]">
                  <XboxButtonGlyph button="A" size="xs" />
                  <span>Play Now</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const activeModeBadge = virtualCursorEnabled
    ? 'Virtual Cursor'
    : CONTROL_MODE_LABELS[controlMode];

  // =========================================================================
  // ACTIVE CENTERED GAME VIEWPORT + COLLAPSIBLE GAMES & CONTROLS MENU
  // =========================================================================
  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-40 bg-black flex flex-col'
          : 'h-full flex flex-col items-center justify-center relative'
      }
    >
      <div
        className={
          isFullscreen
            ? 'w-full h-full bg-black relative'
            : 'relative w-full max-w-[1680px] flex-1 min-h-[500px] glass-panel overflow-hidden border border-white/14 bg-black shadow-[0_24px_70px_rgba(0,0,0,0.75)]'
        }
      >
        {/* Minimal Floating Top Controls (Collapsible Menu + Controller Mode Badge + Fullscreen) */}
        {!isFullscreen && (
          <div className="absolute top-3.5 left-3.5 right-3.5 z-20 flex items-center justify-between gap-3 pointer-events-none">
            <button
              type="button"
              data-nav-item
              onClick={(e) => {
                uiAudio.playMenuOpen();
                const rect = e.currentTarget.getBoundingClientRect();
                menuOriginRef.current = {
                  side: rect.left + rect.width / 2 > window.innerWidth / 2 ? 'right' : 'left',
                  yPct: Math.max(8, Math.min(88, Math.round(((rect.top + rect.height / 2) / Math.max(1, window.innerHeight)) * 100))),
                  triggerEl: e.currentTarget,
                };
                setMenuOpen(true);
              }}
              title="Open Browser Games Menu & Controller Mode (Y)"
              className="pointer-events-auto console-btn glass-pill rounded-full px-4 py-2 flex items-center gap-2.5 border border-white/24 text-[#F8FAFC] hover:border-white/45 shadow-2xl"
            >
              <Menu className="h-4 w-4 text-slate-100 shrink-0" />
              <span className="text-xs lg:text-sm font-extrabold tracking-tight">
                {activeSite.name}
              </span>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/35 text-emerald-200 hidden sm:inline">
                {activeModeBadge}
              </span>
              <span className="hidden md:inline-flex items-center ml-0.5">
                <XboxButtonGlyph button="Y" size="xs" />
              </span>
            </button>

            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                data-nav-item
                onClick={() => {
                  uiAudio.playMenuOpen();
                  onOpenWebviewKeyboard?.(webviewRef.current, activeSite.name);
                }}
                title="Open On-Screen Xbox Keyboard"
                className="console-btn glass-pill rounded-full px-3.5 py-2 text-xs font-extrabold text-[#F8FAFC] border border-white/20 hover:border-white/40 flex items-center gap-2 shadow-2xl"
              >
                <Keyboard className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Keyboard</span>
              </button>

              <button
                type="button"
                data-nav-item
                onClick={() => {
                  uiAudio.playTabSwitch();
                  onToggleVirtualCursor();
                }}
                title="Toggle Virtual Cursor for mouse-driven web games (Click L3 + R3 together)"
                className={`console-btn rounded-full px-3.5 py-2 text-xs font-extrabold border flex items-center gap-2 shadow-2xl ${
                  virtualCursorEnabled
                    ? 'bg-[#F8FAFC] border-white text-slate-950'
                    : 'glass-pill text-[#F8FAFC] border-white/20 hover:border-white/40'
                }`}
              >
                <MousePointerClick className="h-3.5 w-3.5" />
                <span className="hidden md:inline">
                  {virtualCursorEnabled ? 'Cursor ON' : 'Cursor'}
                </span>
                <XboxGlyphCombo buttons={['L3', 'R3']} size="xs" />
              </button>

              <button
                type="button"
                data-nav-item
                onClick={() => {
                  uiAudio.playTabSwitch();
                  void onToggleFullscreen(true);
                }}
                title="Enter Optimized Game Fullscreen (View / F11)"
                className="console-btn glass-pill rounded-full px-3.5 py-2 text-xs font-extrabold text-[#F8FAFC] border border-white/20 hover:border-white/40 flex items-center gap-2 shadow-2xl"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Fullscreen</span>
              </button>
            </div>
          </div>
        )}

        <webview
          key={`${webviewPartition}:${activeSite.id}`}
          ref={(el) => {
            webviewRef.current = el as WebviewElement | null;
          }}
          src={activeSite.url}
          useragent={DESKTOP_GAMING_UA}
          partition={webviewPartition}
          allowpopups={true}
          className="w-full h-full"
        />
      </div>

      {/* Floating Auto-Hiding Fullscreen Control Pill */}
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
              title="Open Games & Controller Menu (or press Xbox Guide)"
            >
              <Gamepad2 className="h-3.5 w-3.5" />
              <span>{activeModeBadge}</span>
              <XboxButtonGlyph button="GUIDE" size="xs" />
            </button>
            <button
              type="button"
              data-nav-item
              onClick={() => webviewRef.current?.canGoBack() && webviewRef.current.goBack()}
              className="p-2 rounded-full hover:bg-white/15 text-slate-200"
              title="Back"
            >
              <ArrowLeft className="h-4 w-4" />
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
              onClick={() => {
                uiAudio.playMenuOpen();
                onOpenWebviewKeyboard?.(webviewRef.current, activeSite.name);
              }}
              className="p-2 rounded-full hover:bg-white/15 text-slate-200"
              title="Open On-Screen Xbox Keyboard"
            >
              <Keyboard className="h-4 w-4" />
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
              title="Open Xbox Guide to Exit Fullscreen (Guide / Home / Shift+Tab)"
              className="px-3.5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-[#F8FAFC] text-xs font-bold flex items-center gap-1.5"
            >
              <XboxButtonGlyph button="GUIDE" size="xs" />
              <span>Xbox Guide</span>
            </button>
          </div>
        </div>
      )}

      {/* Collapsible Games & Controller Controls Drawer (Available in Windowed & Fullscreen via Y) */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            data-nav-overlay="true"
            data-nav-menu-key="games-menu"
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
            className={`fixed inset-0 z-[75] flex ${
              menuOriginRef.current.side === 'right' ? 'justify-end' : 'justify-start'
            } bg-[#04060b]/76 backdrop-blur-[8px]`}
          >
            <motion.aside
              style={{
                transformOrigin: `${menuOriginRef.current.side === 'right' ? '100%' : '0%'} ${
                  menuOriginRef.current.yPct
                }%`,
              }}
              initial={
                reduceMotion
                  ? false
                  : {
                      opacity: 0,
                      transform:
                        menuOriginRef.current.side === 'right'
                          ? 'translate3d(32px, 0, 0) scale(0.985)'
                          : 'translate3d(-32px, 0, 0) scale(0.985)',
                    }
              }
              animate={{ opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' }}
              exit={
                reduceMotion
                  ? undefined
                  : {
                      opacity: 0,
                      transform:
                        menuOriginRef.current.side === 'right'
                          ? 'translate3d(24px, 0, 0) scale(0.985)'
                          : 'translate3d(-24px, 0, 0) scale(0.985)',
                    }
              }
              transition={
                reduceMotion ? { duration: 0 } : { duration: 0.21, ease: [0.32, 0.72, 0, 1] }
              }
              onClick={(e) => e.stopPropagation()}
              data-nav-sequential="true"
              className={`glass-panel h-full w-full max-w-xl ${
                menuOriginRef.current.side === 'right'
                  ? 'border-l border-white/16 rounded-l-[28px] shadow-[-24px_0_80px_rgba(0,0,0,0.88)]'
                  : 'border-r border-white/16 rounded-r-[28px] shadow-[24px_0_80px_rgba(0,0,0,0.88)]'
              } p-6 lg:p-7 flex flex-col justify-between gap-5 overflow-y-auto`}
            >
              <div className="space-y-5">
                <div className="console-sticky-bar rounded-2xl px-4 py-3 -mx-1 flex items-start justify-between gap-4">
                  <AnimatedHeading
                    as="h2"
                    size="section"
                    title="Browser Games"
                    subtitle="Switch controller input mode, toggle fullscreen, or jump to another free web game portal."
                    icon={<Gamepad2 className="h-5 w-5 text-slate-200" />}
                    reduceMotion={reduceMotion}
                  />
                  <button
                    type="button"
                    data-nav-item
                    data-nav-close="true"
                    onClick={() => {
                      uiAudio.playBack();
                      setMenuOpen(false);
                      const el = menuOriginRef.current.triggerEl;
                      if (el && el.isConnected) {
                        window.setTimeout(() => el.focus({ preventScroll: true }), 110);
                      }
                    }}
                    aria-label="Close Browser Games Menu"
                    className="console-btn glass-pill h-11 w-11 rounded-xl flex items-center justify-center text-slate-200 hover:text-white shrink-0"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {/* Controller Input Mode Selector (Native / Arrows Bridge / WASD Bridge / Virtual Cursor) */}
                <div
                  data-nav-menu-body="true"
                  className="rounded-2xl bg-[#07090e]/65 border border-white/12 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-slate-300 flex items-center gap-2">
                      <Keyboard className="h-3.5 w-3.5 text-emerald-300" />
                      <span>Controller Input Mode</span>
                    </span>
                    <span className="text-[11px] font-mono text-emerald-300">
                      {activeModeBadge}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {(
                      [
                        {
                          id: 'keyboard-arrows',
                          label: 'Arrows Bridge',
                          hint: 'D-Pad → Arrows · A → Space',
                        },
                        {
                          id: 'keyboard-wasd',
                          label: 'WASD Bridge',
                          hint: 'D-Pad → WASD · X → E',
                        },
                        {
                          id: 'native',
                          label: 'Native Gamepad',
                          hint: 'Direct HTML5 WebGL Pad',
                        },
                      ] as Array<{ id: BrowserGameControlMode; label: string; hint: string }>
                    ).map((opt) => {
                      const active = !virtualCursorEnabled && controlMode === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          data-nav-item
                          onClick={() => {
                            uiAudio.playConfirm();
                            if (virtualCursorEnabled) onToggleVirtualCursor();
                            setControlMode(opt.id);
                          }}
                          className={`console-btn px-3 py-2.5 rounded-xl border text-left ${
                            active
                              ? 'bg-[#F8FAFC] border-white text-slate-950'
                              : 'bg-white/[0.05] border-white/12 text-[#F8FAFC] hover:border-white/30'
                          }`}
                        >
                          <div className="text-xs font-extrabold">{opt.label}</div>
                          <div className="text-[10px] opacity-80 mt-0.5">{opt.hint}</div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Compact Controller Bridge Mapping Legend */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-2 border-t border-white/10 text-[11px] text-slate-300">
                    <span className="inline-flex items-center gap-1.5">
                      <XboxButtonGlyph button="DPAD" size="xs" forceGamepad />
                      <span>{controlMode === 'keyboard-wasd' ? 'WASD' : 'Arrows'}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <XboxButtonGlyph button="A" size="xs" forceGamepad />
                      <span>Space</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <XboxButtonGlyph button="X" size="xs" forceGamepad />
                      <span>{controlMode === 'keyboard-wasd' ? 'E' : 'Z'}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <XboxButtonGlyph button="B" size="xs" forceGamepad />
                      <span>Esc</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <XboxButtonGlyph button="RT" size="xs" forceGamepad />
                      <span>Enter</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <XboxButtonGlyph button="Y" size="xs" forceGamepad />
                      <span>This Menu</span>
                    </span>
                  </div>
                </div>

                {/* Controls */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    data-nav-item
                    onClick={() => {
                      uiAudio.playBack();
                      setMenuOpen(false);
                      if (isFullscreen) {
                        onOpenGuideMenu?.();
                      } else {
                        setActiveSite(null);
                      }
                    }}
                    className="console-btn glass-pill px-3.5 py-2.5 rounded-xl text-xs lg:text-sm font-bold text-[#F8FAFC] flex items-center gap-2"
                  >
                    <Grid2x2 className="h-4 w-4 text-slate-300" />
                    <span>{isFullscreen ? 'Guide (Exit FS)' : 'All Sites'}</span>
                  </button>

                  <button
                    type="button"
                    data-nav-item
                    onClick={() => {
                      uiAudio.playNavHorizontal();
                      if (webviewRef.current?.canGoBack()) webviewRef.current.goBack();
                      setMenuOpen(false);
                    }}
                    className="console-btn glass-pill px-3.5 py-2.5 rounded-xl text-xs lg:text-sm font-bold text-[#F8FAFC] flex items-center gap-2"
                  >
                    <ArrowLeft className="h-4 w-4 text-slate-300" />
                    <span>Go Back</span>
                  </button>

                  <button
                    type="button"
                    data-nav-item
                    onClick={() => {
                      uiAudio.playMenuOpen();
                      setMenuOpen(false);
                      onOpenWebviewKeyboard?.(webviewRef.current, activeSite.name);
                    }}
                    className="console-btn glass-pill px-3.5 py-2.5 rounded-xl text-xs lg:text-sm font-bold text-[#F8FAFC] flex items-center gap-2"
                  >
                    <Keyboard className="h-4 w-4 text-slate-300" />
                    <span>Keyboard</span>
                  </button>

                  <button
                    type="button"
                    data-nav-item
                    onClick={() => {
                      uiAudio.playConfirm();
                      webviewRef.current?.reload();
                      setMenuOpen(false);
                    }}
                    className="console-btn glass-pill px-3.5 py-2.5 rounded-xl text-xs lg:text-sm font-bold text-[#F8FAFC] flex items-center gap-2"
                  >
                    <RefreshCw className="h-4 w-4 text-slate-300" />
                    <span>Reload</span>
                  </button>

                  <button
                    type="button"
                    data-nav-item
                    onClick={() => {
                      uiAudio.playConfirm();
                      void onToggleAdBlock(!adBlockEnabled);
                    }}
                    className={`console-btn px-3.5 py-2.5 rounded-xl text-xs lg:text-sm font-bold border flex items-center gap-2 ${
                      adBlockEnabled
                        ? 'bg-white/[0.15] border-white/35 text-[#F8FAFC]'
                        : 'glass-pill text-slate-400'
                    }`}
                  >
                    {adBlockEnabled ? (
                      <Shield className="h-4 w-4 text-emerald-400 shrink-0" />
                    ) : (
                      <ShieldOff className="h-4 w-4 text-rose-400 shrink-0" />
                    )}
                    <span className="truncate">
                      {adBlockEnabled ? `Shield (${blockedAdsCount})` : 'Shield OFF'}
                    </span>
                  </button>

                  <button
                    type="button"
                    data-nav-item
                    onClick={() => {
                      uiAudio.playConfirm();
                      setMenuOpen(false);
                      onToggleVirtualCursor();
                    }}
                    className={`console-btn px-3.5 py-2.5 rounded-xl text-xs lg:text-sm font-bold border flex items-center gap-2 ${
                      virtualCursorEnabled
                        ? 'bg-[#F8FAFC] border-white text-slate-950'
                        : 'glass-pill text-[#F8FAFC]'
                    }`}
                  >
                    <MousePointerClick className="h-4 w-4 shrink-0" />
                    <span className="truncate">
                      {virtualCursorEnabled ? 'Cursor ON' : 'Virtual Cursor'}
                    </span>
                  </button>

                  <button
                    type="button"
                    data-nav-item
                    onClick={() => {
                      setMenuOpen(false);
                      if (isFullscreen) {
                        uiAudio.playMenuOpen();
                        onOpenGuideMenu?.();
                      } else {
                        uiAudio.playTabSwitch();
                        void onToggleFullscreen(true);
                      }
                    }}
                    className="console-btn px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] hover:bg-white text-slate-950 text-xs lg:text-sm font-extrabold flex items-center gap-2"
                  >
                    {isFullscreen ? (
                      <Minimize2 className="h-4 w-4 shrink-0" />
                    ) : (
                      <Maximize2 className="h-4 w-4 shrink-0" />
                    )}
                    <span>{isFullscreen ? 'Guide to Exit FS' : 'Fullscreen'}</span>
                  </button>
                </div>

                {/* Top 5 Browser Game Sites */}
                <div className="space-y-2.5">
                  <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-slate-400">
                    Top 5 Free Browser Game Sites
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {BROWSER_GAME_PORTALS.map((portal) => {
                      const active = activeSite.id === portal.id;
                      return (
                        <button
                          key={portal.id}
                          type="button"
                          data-nav-item
                          onClick={() => handleOpenSite(portal)}
                          className={`console-tile console-btn group relative h-24 rounded-2xl overflow-hidden border text-left p-4 flex flex-col justify-between ${
                            active
                              ? 'border-white/50 text-[#F8FAFC]'
                              : 'border-white/14 text-slate-200 hover:border-white/32'
                          }`}
                        >
                          <TileArtwork
                            variant={portal.artworkVariant}
                            accentColor={portal.accentColor}
                            active={active}
                            reduceMotion={reduceMotion}
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#05070c]/90 via-[#05070c]/35 to-transparent" />

                          <div className="relative z-10 flex items-center justify-between gap-2">
                            <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-black/45 border border-white/15 text-slate-200">
                              {portal.category}
                            </span>
                            {active && (
                              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />
                            )}
                          </div>

                          <div className="relative z-10 text-base font-extrabold text-[#F8FAFC] truncate drop-shadow">
                            {portal.name}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 text-xs text-slate-300">
                  <XboxGlyphCombo buttons={['L3', 'R3']} size="xs" />
                  <span>Toggle mouse cursor anytime</span>
                </span>
                <button
                  type="button"
                  data-nav-item
                  onClick={() => {
                    uiAudio.playBack();
                    setMenuOpen(false);
                  }}
                  className="console-btn px-5 py-2.5 rounded-xl bg-[#F8FAFC] hover:bg-white text-slate-950 text-sm font-extrabold inline-flex items-center gap-2"
                >
                  <XboxButtonGlyph button="B" size="xs" />
                  <span>Back to Game</span>
                </button>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
