import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Gamepad2,
  Grid2x2,
  Joystick,
  Maximize2,
  Menu,
  Minimize2,
  MousePointerClick,
  RefreshCw,
  Shield,
  ShieldOff,
  Sparkles,
  X,
} from 'lucide-react';
import { uiAudio } from '../utils/uiAudio';
import { AnimatedHeading } from '../components/AnimatedHeading';
import { TileArtwork, TileArtworkVariant } from '../components/TileArtwork';
import { XboxButtonGlyph, XboxGlyphCombo } from '../components/XboxButtonGlyph';

export interface BrowserGamePortal {
  id: string;
  name: string;
  url: string;
  tagline: string;
  category: string;
  accentColor: string;
  artworkVariant: TileArtworkVariant;
}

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

interface WebviewElement extends HTMLElement {
  src: string;
  loadURL: (url: string) => void;
  goBack: () => void;
  reload: () => void;
  canGoBack: () => boolean;
  executeJavaScript: (code: string) => Promise<unknown>;
}

interface BrowserGamesPageProps {
  adBlockEnabled: boolean;
  blockedAdsCount: number;
  virtualCursorEnabled: boolean;
  isFullscreen: boolean;
  reduceMotion?: boolean;
  onToggleAdBlock: (enabled: boolean) => Promise<void>;
  onToggleVirtualCursor: () => void;
  onToggleFullscreen: (force?: boolean) => Promise<void>;
  onOverlayChange?: (open: boolean) => void;
  registerBackHandler?: (handler: (() => boolean) | null) => void;
  registerQuickActionHandler?: (handler: (() => boolean) | null) => void;
  registerWebviewActions: (actions: {
    onVirtualClick: (x: number, y: number) => void;
    onVirtualScroll: (deltaY: number) => void;
  } | null) => void;
}

export const BrowserGamesPage: React.FC<BrowserGamesPageProps> = ({
  adBlockEnabled,
  blockedAdsCount,
  virtualCursorEnabled,
  isFullscreen,
  reduceMotion = false,
  onToggleAdBlock,
  onToggleVirtualCursor,
  onToggleFullscreen,
  onOverlayChange,
  registerBackHandler,
  registerQuickActionHandler,
  registerWebviewActions,
}) => {
  const webviewRef = useRef<WebviewElement | null>(null);
  const hudTimerRef = useRef<number | null>(null);

  const [activeSite, setActiveSite] = useState<BrowserGamePortal | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [fsHudVisible, setFsHudVisible] = useState(true);

  const pingFsHud = useCallback(() => {
    setFsHudVisible(true);
    if (hudTimerRef.current) window.clearTimeout(hudTimerRef.current);
    hudTimerRef.current = window.setTimeout(() => {
      setFsHudVisible(false);
    }, 3200);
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
    if (!registerBackHandler) return;
    registerBackHandler(() => {
      if (menuOpen) {
        setMenuOpen(false);
        return true;
      }
      if (activeSite && !isFullscreen) {
        setActiveSite(null);
        return true;
      }
      return false;
    });
    return () => registerBackHandler(null);
  }, [activeSite, isFullscreen, menuOpen, registerBackHandler]);

  // Controller Y button toggles the collapsible Games & Controls drawer when playing
  useEffect(() => {
    if (!registerQuickActionHandler) return;
    registerQuickActionHandler(() => {
      if (!activeSite || isFullscreen) return false;
      uiAudio.playMenuOpen();
      setMenuOpen((prev) => !prev);
      return true;
    });
    return () => registerQuickActionHandler(null);
  }, [activeSite, isFullscreen, registerQuickActionHandler]);

  // Register virtual cursor click & scroll injection for the game <webview>
  useEffect(() => {
    if (!activeSite) {
      registerWebviewActions(null);
      return;
    }
    registerWebviewActions({
      onVirtualClick: (x, y) => {
        const wv = webviewRef.current;
        if (!wv) return;
        const rect = wv.getBoundingClientRect();
        const relX = Math.max(0, Math.round(x - rect.left));
        const relY = Math.max(0, Math.round(y - rect.top));
        wv.executeJavaScript(`
          (() => {
            const el = document.elementFromPoint(${relX}, ${relY});
            if (el) {
              el.focus && el.focus();
              el.click && el.click();
            }
          })();
        `).catch(() => undefined);
      },
      onVirtualScroll: (deltaY) => {
        const wv = webviewRef.current;
        if (!wv) return;
        wv.executeJavaScript(`window.scrollBy({ top: ${Math.round(deltaY)}, behavior: 'auto' });`).catch(
          () => undefined
        );
      },
    });
    return () => registerWebviewActions(null);
  }, [activeSite, registerWebviewActions]);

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
      <div className="space-y-6 pb-8">
        <div className="glass-panel p-6 lg:p-8 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.1] border border-white/20 text-[11px] font-mono uppercase tracking-[0.14em] text-[#F8FAFC]">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              <span>Beta Portal · Instant Play</span>
            </div>
            <AnimatedHeading
              as="h1"
              size="app"
              title="Browser Games"
              icon={<Joystick className="h-6 w-6 text-slate-200" />}
              subtitle="Jump straight into thousands of free instant-play web games—protected by Ad Shield with saved progress and Virtual Cursor support."
              reduceMotion={reduceMotion}
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="glass-pill px-4 py-2.5 rounded-2xl text-xs lg:text-sm text-slate-200 flex items-center gap-2.5">
              <XboxGlyphCombo buttons={['L3', 'R3']} size="xs" />
              <span>Mouse Cursor for Web Games</span>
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

        {/* Top 5 Free Browser Game Sites Grid with Rich Bespoke TileArtwork */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {BROWSER_GAME_PORTALS.map((portal, index) => (
            <button
              key={portal.id}
              type="button"
              data-nav-item
              onClick={() => handleOpenSite(portal)}
              className={`console-tile console-btn group relative overflow-hidden rounded-[24px] border border-white/14 hover:border-white/38 text-left p-6 flex flex-col justify-between min-h-[210px] ${
                index === 0 ? 'md:col-span-2 xl:col-span-2' : ''
              }`}
            >
              <TileArtwork
                variant={portal.artworkVariant}
                accentColor={portal.accentColor}
                reduceMotion={reduceMotion}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#05070c]/95 via-[#05070c]/42 to-transparent" />

              <div className="relative z-10 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/50 backdrop-blur-md border border-white/18 text-[11px] font-mono uppercase tracking-wider text-slate-100">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: portal.accentColor }}
                  />
                  <span>{portal.category}</span>
                </span>
                <span className="glass-pill px-2.5 py-1 rounded-full text-[11px] font-mono text-slate-200">
                  #{index + 1} Free
                </span>
              </div>

              <div className="relative z-10 space-y-1.5 mt-8">
                <div className="text-2xl lg:text-3xl font-extrabold tracking-tight text-[#F8FAFC] drop-shadow">
                  {portal.name}
                </div>
                <p className="text-xs lg:text-sm text-slate-200/90 max-w-xl leading-relaxed">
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
            : 'relative w-full max-w-[1680px] flex-1 min-h-[500px] glass-panel rounded-[26px] overflow-hidden border border-white/14 bg-black shadow-[0_24px_70px_rgba(0,0,0,0.75)]'
        }
      >
        {/* Minimal Floating Top Controls (Collapsible Menu + Cursor Hint + Fullscreen) */}
        {!isFullscreen && (
          <div className="absolute top-3.5 left-3.5 right-3.5 z-20 flex items-center justify-between gap-3 pointer-events-none">
            <button
              type="button"
              data-nav-item
              onClick={() => {
                uiAudio.playMenuOpen();
                setMenuOpen(true);
              }}
              title="Open Browser Games Menu & Switch Site (Y)"
              className="pointer-events-auto console-btn glass-pill rounded-full px-4 py-2 flex items-center gap-2.5 border border-white/24 text-[#F8FAFC] hover:border-white/45 shadow-2xl"
            >
              <Menu className="h-4 w-4 text-slate-100 shrink-0" />
              <span className="text-xs lg:text-sm font-extrabold tracking-tight">
                {activeSite.name}
              </span>
              <span className="text-[11px] text-slate-300 hidden sm:inline">
                · Games &amp; Controls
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
                title="Enter Borderless Fullscreen (View / F11)"
                className="console-btn glass-pill rounded-full px-3.5 py-2 text-xs font-extrabold text-[#F8FAFC] border border-white/20 hover:border-white/40 flex items-center gap-2 shadow-2xl"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Fullscreen</span>
              </button>
            </div>
          </div>
        )}

        <webview
          key={activeSite.id}
          ref={(el) => {
            webviewRef.current = el as WebviewElement | null;
          }}
          src={activeSite.url}
          useragent={DESKTOP_GAMING_UA}
          partition="persist:streamportal"
          allowpopups={true}
          className="w-full h-full"
        />
      </div>

      {/* Floating Auto-Hiding Fullscreen Control Pill */}
      {isFullscreen && (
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
              onClick={() => onToggleFullscreen(false)}
              className="px-3.5 py-1.5 rounded-full bg-rose-500/85 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <Minimize2 className="h-3.5 w-3.5" />
              <span>Exit Fullscreen (Esc)</span>
            </button>
          </div>
        </div>
      )}

      {/* Collapsible Games & Controls Drawer */}
      <AnimatePresence>
        {menuOpen && !isFullscreen && (
          <motion.div
            data-nav-overlay="true"
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0 }}
            transition={reduceMotion ? { duration: 0 } : { duration: 0.16 }}
            onClick={() => {
              uiAudio.playBack();
              setMenuOpen(false);
            }}
            className="fixed inset-0 z-[75] flex justify-start bg-[#04060b]/76 backdrop-blur-md"
          >
            <motion.aside
              initial={
                reduceMotion ? false : { opacity: 0, transform: 'translate3d(-32px, 0, 0)' }
              }
              animate={{ opacity: 1, transform: 'translate3d(0, 0, 0)' }}
              exit={
                reduceMotion ? undefined : { opacity: 0, transform: 'translate3d(-24px, 0, 0)' }
              }
              transition={
                reduceMotion ? { duration: 0 } : { duration: 0.21, ease: [0.32, 0.72, 0, 1] }
              }
              onClick={(e) => e.stopPropagation()}
              className="glass-panel h-full w-full max-w-xl border-r border-white/16 rounded-r-[28px] p-6 lg:p-7 flex flex-col justify-between gap-5 overflow-y-auto shadow-[24px_0_80px_rgba(0,0,0,0.88)]"
            >
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-4">
                  <AnimatedHeading
                    as="h2"
                    size="section"
                    title="Browser Games (Beta)"
                    subtitle="Switch free web game portals or toggle mouse-cursor and fullscreen controls."
                    icon={<Gamepad2 className="h-5 w-5 text-slate-200" />}
                    reduceMotion={reduceMotion}
                  />
                  <button
                    type="button"
                    data-nav-item
                    onClick={() => {
                      uiAudio.playBack();
                      setMenuOpen(false);
                    }}
                    aria-label="Close Browser Games Menu"
                    className="console-btn glass-pill h-11 w-11 rounded-xl flex items-center justify-center text-slate-200 hover:text-white shrink-0"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {/* Controls */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    data-nav-item
                    onClick={() => {
                      uiAudio.playBack();
                      setMenuOpen(false);
                      setActiveSite(null);
                    }}
                    className="console-btn glass-pill px-3.5 py-2.5 rounded-xl text-xs lg:text-sm font-bold text-[#F8FAFC] flex items-center gap-2"
                  >
                    <Grid2x2 className="h-4 w-4 text-slate-300" />
                    <span>All Sites</span>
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
                      {virtualCursorEnabled ? 'Cursor ON' : 'Cursor'}
                    </span>
                  </button>

                  <button
                    type="button"
                    data-nav-item
                    onClick={() => {
                      uiAudio.playTabSwitch();
                      setMenuOpen(false);
                      void onToggleFullscreen(true);
                    }}
                    className="console-btn px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] hover:bg-white text-slate-950 text-xs lg:text-sm font-extrabold flex items-center gap-2"
                  >
                    <Maximize2 className="h-4 w-4 shrink-0" />
                    <span>Fullscreen</span>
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
                  <span>Use Left Stick as mouse for web games</span>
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
