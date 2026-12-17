import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ExternalLink,
  Keyboard,
  Maximize2,
  Menu,
  Minimize2,
  MousePointerClick,
  RefreshCw,
  Search,
  Settings,
  Shield,
  ShieldOff,
  Tv,
  X,
} from 'lucide-react';
import { ActiveInputDevice, NavTab, StreamBookmark } from '@shared/types';
import { uiAudio } from '../utils/uiAudio';
import { createWebviewMouseActions, WebviewMouseActions } from '../utils/webviewMouse';
import { AnimatedHeading } from '../components/AnimatedHeading';
import { XboxButtonGlyph, XboxGlyphCombo } from '../components/XboxButtonGlyph';
import { getStreamPortalArtworkVariant, TileArtwork } from '../components/TileArtwork';

const SMART_TV_USER_AGENT =
  'Mozilla/5.0 (SMART-TV; Linux; Tizen 7.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 TV Safari/537.36';
const DESKTOP_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';
const DRM_DISMISS_KEY = 'reeces.dismissedWidevineNotice';

function normalizePortalUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function shouldUseTvUserAgent(rawUrl: string, bookmarks: StreamBookmark[]): boolean {
  const normalized = normalizePortalUrl(rawUrl);
  if (!normalized) return false;
  if (/^https?:\/\/(www\.|m\.)?youtube\.com\/tv(\/|$|\?|#)/i.test(normalized)) {
    return true;
  }
  try {
    const target = new URL(normalized);
    return bookmarks.some((bm) => {
      if (!bm.preferTvUserAgent) return false;
      try {
        const bmUrl = new URL(bm.url);
        return (
          bmUrl.hostname.toLowerCase() === target.hostname.toLowerCase() &&
          target.pathname.toLowerCase().startsWith(bmUrl.pathname.toLowerCase())
        );
      } catch {
        return false;
      }
    });
  } catch {
    return false;
  }
}

function getWidevineDrmService(rawUrl: string): string | null {
  try {
    const parsed = new URL(normalizePortalUrl(rawUrl));
    const host = parsed.hostname.toLowerCase();
    const path = parsed.pathname.toLowerCase();
    if (host === 'netflix.com' || host.endsWith('.netflix.com')) return 'Netflix';
    if (
      host === 'primevideo.com' ||
      host.endsWith('.primevideo.com') ||
      ((host === 'amazon.com' || host.endsWith('.amazon.com')) &&
        (path.startsWith('/gp/video') || path.startsWith('/primevideo')))
    ) {
      return 'Prime Video';
    }
    if (host === 'disneyplus.com' || host.endsWith('.disneyplus.com')) return 'Disney+';
    if (host === 'hulu.com' || host.endsWith('.hulu.com')) return 'Hulu';
    if (host === 'max.com' || host.endsWith('.max.com')) return 'Max';
    if (host === 'peacocktv.com' || host.endsWith('.peacocktv.com')) return 'Peacock';
    if (host === 'paramountplus.com' || host.endsWith('.paramountplus.com')) return 'Paramount+';
    if (host === 'tv.apple.com') return 'Apple TV+';
    return null;
  } catch {
    return null;
  }
}

function isBookmarkActive(bm: StreamBookmark, currentUrl: string): boolean {
  try {
    const cur = new URL(normalizePortalUrl(currentUrl));
    const target = new URL(normalizePortalUrl(bm.url));
    const curHost = cur.hostname.replace(/^www\./, '').toLowerCase();
    const bmHost = target.hostname.replace(/^www\./, '').toLowerCase();
    return curHost === bmHost || curHost.endsWith(`.${bmHost}`);
  } catch {
    return false;
  }
}

export interface WebviewElement extends HTMLElement {
  src: string;
  loadURL: (url: string) => void;
  goBack: () => void;
  reload: () => void;
  canGoBack: () => boolean;
  getURL: () => string;
  sendInputEvent: (event: Record<string, unknown>) => void;
  executeJavaScript: (code: string) => Promise<unknown>;
}

interface StreamPortalPageProps {
  bookmarks: StreamBookmark[];
  webviewPartition?: string;
  initialUrl: string | null;
  onConsumeInitialUrl?: () => void;
  adBlockEnabled: boolean;
  blockedAdsCount: number;
  virtualCursorEnabled: boolean;
  isFullscreen: boolean;
  reduceMotion?: boolean;
  activeInputDevice?: ActiveInputDevice;
  oskAutoOpen?: boolean;
  onToggleAdBlock: (enabled: boolean) => Promise<void>;
  onToggleVirtualCursor: () => void;
  onSetVirtualCursor?: (enabled: boolean) => void;
  onToggleFullscreen: (force?: boolean) => Promise<void> | void;
  onOpenGuideMenu?: () => void;
  onOpenWebviewKeyboard?: (wv: WebviewElement | null, label?: string) => void;
  registerWebviewElement?: (getter: (() => WebviewElement | null) | null) => void;
  onNavigate: (tab: NavTab) => void;
  onMediaPlaybackChange?: (playing: boolean) => void;
  onOpenStreamingSettings?: () => void;
  onOverlayChange?: (open: boolean) => void;
  onShowToast?: (type: 'info' | 'error', message: string) => void;
  registerBackHandler?: (handler: (() => boolean) | null) => void;
  registerQuickActionHandler?: (handler: (() => boolean) | null) => void;
  registerMenuActionHandler?: (handler: (() => boolean) | null) => void;
  registerOpenMenuHandler?: (handler: (() => void) | null) => void;
  registerWebviewActions: (actions: WebviewMouseActions | null) => void;
}

const FOCUS_SITE_SEARCH_SCRIPT = `
(() => {
  try {
    const isVisible = (el) => {
      if (!el) return false;
      const rect = el.getBoundingClientRect();
      if (rect.width < 6 || rect.height < 6) return false;
      const st = window.getComputedStyle(el);
      return st.display !== 'none' && st.visibility !== 'hidden' && st.opacity !== '0';
    };

    const focusInput = (inp) => {
      if (!inp || !isVisible(inp)) return false;
      inp.click();
      inp.focus();
      return true;
    };

    const inputSelectors = [
      'input[type="search"]',
      'input[name*="search" i]',
      'input[id*="search" i]',
      'input[placeholder*="search" i]',
      'input[aria-label*="search" i]',
      'ytlr-search-box input',
      '#search-input input',
      'input#search'
    ];

    for (const sel of inputSelectors) {
      const candidates = Array.from(document.querySelectorAll(sel));
      for (const el of candidates) {
        if (focusInput(el)) {
          return { triggered: true, focusedInput: true };
        }
      }
    }

    const triggerSelectors = [
      'button[aria-label*="search" i]',
      'a[aria-label*="search" i]',
      '[role="button"][aria-label*="search" i]',
      '[data-testid*="search" i]',
      'a[href*="/search"]',
      'button[title*="search" i]',
      '[aria-label*="Search" i]'
    ];

    for (const sel of triggerSelectors) {
      const candidates = Array.from(document.querySelectorAll(sel));
      for (const btn of candidates) {
        if (isVisible(btn)) {
          btn.click();
          setTimeout(() => {
            for (const isel of inputSelectors) {
              const found = Array.from(document.querySelectorAll(isel)).find(isVisible);
              if (found) {
                found.focus();
                found.click();
                break;
              }
            }
          }, 180);
          return { triggered: true, focusedInput: false };
        }
      }
    }

    // Fallback: dispatch '/' search shortcut recognized by YouTube, Twitch, Plex, etc.
    document.dispatchEvent(new KeyboardEvent('keydown', { key: '/', code: 'Slash', bubbles: true }));
    return { triggered: false, focusedInput: false };
  } catch {
    return { triggered: false, focusedInput: false };
  }
})();
`;

export const StreamPortalPage: React.FC<StreamPortalPageProps> = ({
  bookmarks,
  webviewPartition = 'persist:streamportal',
  initialUrl,
  onConsumeInitialUrl,
  adBlockEnabled,
  blockedAdsCount,
  virtualCursorEnabled,
  isFullscreen,
  reduceMotion = false,
  activeInputDevice = 'gamepad',
  oskAutoOpen = true,
  onToggleAdBlock,
  onToggleVirtualCursor,
  onSetVirtualCursor,
  onToggleFullscreen,
  onOpenGuideMenu,
  onOpenWebviewKeyboard,
  registerWebviewElement,
  onNavigate,
  onMediaPlaybackChange,
  onOpenStreamingSettings,
  onOverlayChange,
  onShowToast,
  registerBackHandler,
  registerQuickActionHandler,
  registerMenuActionHandler,
  registerOpenMenuHandler,
  registerWebviewActions,
}) => {
  const webviewRef = useRef<WebviewElement | null>(null);
  const hudTimerRef = useRef<number | null>(null);
  const mountedInitialUrlRef = useRef<string | null>(initialUrl);
  const userNavigatedRef = useRef(false);
  const menuOriginRef = useRef<{
    side: 'left' | 'right';
    yPct: number;
    triggerEl: HTMLElement | null;
  }>({ side: 'left', yPct: 16, triggerEl: null });

  const openMenuWithOrigin = (
    triggerEl?: HTMLElement | null,
    fallbackSide: 'left' | 'right' = 'left'
  ) => {
    if (triggerEl && typeof window !== 'undefined') {
      const rect = triggerEl.getBoundingClientRect();
      const side = rect.left + rect.width / 2 > window.innerWidth / 2 ? 'right' : 'left';
      const yPct = Math.max(
        8,
        Math.min(
          88,
          Math.round(((rect.top + rect.height / 2) / Math.max(1, window.innerHeight)) * 100)
        )
      );
      menuOriginRef.current = { side, yPct, triggerEl };
    } else {
      menuOriginRef.current = { side: fallbackSide, yPct: 18, triggerEl: null };
    }
    setMenuOpen(true);
  };

  const closeMenuToOrigin = () => {
    setMenuOpen(false);
    const originEl = menuOriginRef.current.triggerEl;
    if (originEl && originEl.isConnected) {
      window.setTimeout(() => {
        originEl.focus({ preventScroll: true });
      }, 110);
    }
  };

  // Default strictly to Custom/Saved Site #1 (bookmarks[0]) when opening Stream Portal directly
  const firstSite = bookmarks[0] ?? null;
  const startingUrl = initialUrl || firstSite?.url || 'https://www.youtube.com/tv';

  const [webviewMode, setWebviewMode] = useState<'tv' | 'desktop'>(() =>
    shouldUseTvUserAgent(startingUrl, bookmarks) ? 'tv' : 'desktop'
  );
  const [webviewInitialSrc, setWebviewInitialSrc] = useState<string>(startingUrl);
  const [currentUrl, setCurrentUrl] = useState<string>(startingUrl);
  const [menuOpen, setMenuOpen] = useState(false);
  const [fsHudVisible, setFsHudVisible] = useState(true);
  const [drmNoticeDismissed, setDrmNoticeDismissed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(DRM_DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });

  const activeBookmark = useMemo(
    () => bookmarks.find((bm) => isBookmarkActive(bm, currentUrl)) ?? null,
    [bookmarks, currentUrl]
  );

  const pingFsHud = useCallback(() => {
    setFsHudVisible(true);
    if (hudTimerRef.current) window.clearTimeout(hudTimerRef.current);
    hudTimerRef.current = window.setTimeout(() => {
      setFsHudVisible(false);
    }, 3400);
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

  const navigatePortal = useCallback(
    (rawUrl: string, forceTvMode?: boolean) => {
      const target = normalizePortalUrl(rawUrl);
      if (!target) return;
      userNavigatedRef.current = true;
      const nextMode: 'tv' | 'desktop' =
        typeof forceTvMode === 'boolean'
          ? forceTvMode
            ? 'tv'
            : 'desktop'
          : shouldUseTvUserAgent(target, bookmarks)
          ? 'tv'
          : 'desktop';

      setCurrentUrl(target);
      if (nextMode !== webviewMode) {
        setWebviewInitialSrc(target);
        setWebviewMode(nextMode);
      } else {
        const wv = webviewRef.current;
        if (wv && typeof wv.loadURL === 'function') {
          wv.loadURL(target);
        } else {
          setWebviewInitialSrc(target);
        }
      }
    },
    [bookmarks, webviewMode]
  );

  // If bookmarks finish loading right after mount without an explicit launch URL, snap to Site #1
  useEffect(() => {
    if (
      !userNavigatedRef.current &&
      !initialUrl &&
      firstSite?.url &&
      currentUrl === 'https://www.youtube.com/tv' &&
      normalizePortalUrl(firstSite.url) !== 'https://www.youtube.com/tv'
    ) {
      navigatePortal(firstSite.url, firstSite.preferTvUserAgent);
    }
  }, [currentUrl, firstSite, initialUrl, navigatePortal]);

  // Consume one-shot Home deep-links cleanly without snapping back later
  useEffect(() => {
    if (!initialUrl) return;
    const isInitialMountUrl = mountedInitialUrlRef.current === initialUrl;
    mountedInitialUrlRef.current = null;
    if (!isInitialMountUrl) {
      navigatePortal(initialUrl);
    }
    onConsumeInitialUrl?.();
  }, [initialUrl, navigatePortal, onConsumeInitialUrl]);

  // Xbox-style built-in Browser Y button: Focus Website Search inside active <webview>
  const handleWebsiteSearch = useCallback(async () => {
    const wv = webviewRef.current;
    if (!wv) return;
    if (menuOpen) setMenuOpen(false);
    try {
      wv.focus({ preventScroll: true });
      const result = (await wv.executeJavaScript(FOCUS_SITE_SEARCH_SCRIPT)) as {
        triggered?: boolean;
        focusedInput?: boolean;
      } | null;

      if (result?.focusedInput) {
        if (oskAutoOpen && activeInputDevice === 'gamepad' && onOpenWebviewKeyboard) {
          onOpenWebviewKeyboard(webviewRef.current, activeBookmark?.name || 'Site Search');
        } else {
          onShowToast?.('info', 'Site search focused — type now or open On-Screen Keyboard.');
        }
      } else {
        if (!virtualCursorEnabled && onSetVirtualCursor) {
          onSetVirtualCursor(true);
        }
        onShowToast?.(
          'info',
          result?.triggered
            ? 'Search opened — Virtual Cursor enabled so you can click or select.'
            : 'Sent search shortcut — use Virtual Cursor (L3 + R3) if needed.'
        );
      }
    } catch {
      onShowToast?.('info', 'Use L3 + R3 Virtual Cursor to click the site search bar.');
    }
  }, [
    activeBookmark?.name,
    activeInputDevice,
    menuOpen,
    onOpenWebviewKeyboard,
    onSetVirtualCursor,
    onShowToast,
    oskAutoOpen,
    virtualCursorEnabled,
  ]);

  // B button in Stream Portal acts strictly as Xbox Browser Back (never leaves Stream Portal or exits fullscreen!)
  useEffect(() => {
    if (!registerBackHandler) return;
    registerBackHandler(() => {
      if (menuOpen) {
        setMenuOpen(false);
        return true;
      }
      const wv = webviewRef.current;
      if (wv && typeof wv.canGoBack === 'function' && wv.canGoBack()) {
        wv.goBack();
      }
      // Always consume B inside Stream Portal so system back never kicks out or exits fullscreen
      return true;
    });
    return () => registerBackHandler(null);
  }, [menuOpen, registerBackHandler]);

  // Y button triggers Website Search (both windowed & fullscreen!)
  useEffect(() => {
    if (!registerQuickActionHandler) return;
    registerQuickActionHandler(() => {
      void handleWebsiteSearch();
      return true;
    });
    return () => registerQuickActionHandler(null);
  }, [handleWebsiteSearch, registerQuickActionHandler]);

  // Menu button toggles collapsible Sites & Controls drawer cleanly
  useEffect(() => {
    if (!registerMenuActionHandler) return;
    registerMenuActionHandler(() => {
      uiAudio.playMenuOpen();
      setMenuOpen((prev) => !prev);
      return true;
    });
    return () => registerMenuActionHandler(null);
  }, [registerMenuActionHandler]);

  useEffect(() => {
    if (!registerOpenMenuHandler) return;
    registerOpenMenuHandler(() => {
      setMenuOpen(true);
    });
    return () => registerOpenMenuHandler(null);
  }, [registerOpenMenuHandler]);

  // Register real-OS-mouse virtual cursor actions + webview keyboard target for <webview>
  useEffect(() => {
    registerWebviewActions(createWebviewMouseActions(() => webviewRef.current));
    registerWebviewElement?.(() => webviewRef.current);
    return () => {
      registerWebviewActions(null);
      registerWebviewElement?.(null);
    };
  }, [registerWebviewActions, registerWebviewElement]);

  // Keep currentUrl synced as user browses inside <webview>
  useEffect(() => {
    const wv = webviewRef.current;
    if (!wv) return;

    const onNavigateEvent = (event: Event) => {
      const navEvent = event as Event & { url?: string };
      const nextUrl = navEvent.url || (typeof wv.getURL === 'function' ? wv.getURL() : '');
      if (!nextUrl || nextUrl === 'about:blank') return;
      setCurrentUrl(nextUrl);

      if (webviewMode !== 'tv' && shouldUseTvUserAgent(nextUrl, bookmarks)) {
        setWebviewInitialSrc(nextUrl);
        setWebviewMode('tv');
      }
    };

    const onFailLoad = (event: Event) => {
      const failEvent = event as Event & { errorCode?: number };
      if (failEvent.errorCode === -3) return;
    };

    const onMediaStarted = () => onMediaPlaybackChange?.(true);
    const onMediaStopped = () => onMediaPlaybackChange?.(false);

    wv.addEventListener('did-navigate', onNavigateEvent);
    wv.addEventListener('did-navigate-in-page', onNavigateEvent);
    wv.addEventListener('did-fail-load', onFailLoad);
    wv.addEventListener('media-started-playing', onMediaStarted);
    wv.addEventListener('media-paused', onMediaStopped);
    wv.addEventListener('did-start-loading', onMediaStopped);
    wv.addEventListener('crashed', onMediaStopped);
    return () => {
      wv.removeEventListener('did-navigate', onNavigateEvent);
      wv.removeEventListener('did-navigate-in-page', onNavigateEvent);
      wv.removeEventListener('did-fail-load', onFailLoad);
      wv.removeEventListener('media-started-playing', onMediaStarted);
      wv.removeEventListener('media-paused', onMediaStopped);
      wv.removeEventListener('did-start-loading', onMediaStopped);
      wv.removeEventListener('crashed', onMediaStopped);
      onMediaPlaybackChange?.(false);
    };
  }, [bookmarks, onMediaPlaybackChange, webviewMode, webviewPartition]);

  const drmService = getWidevineDrmService(currentUrl);
  const showDrmInMenu = Boolean(drmService && !drmNoticeDismissed);

  const dismissDrmPermanently = () => {
    setDrmNoticeDismissed(true);
    try {
      window.localStorage.setItem(DRM_DISMISS_KEY, '1');
    } catch {
      // non-fatal
    }
  };

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-40 bg-black flex flex-col'
          : 'h-full flex flex-col items-center justify-center relative gap-2.5'
      }
    >
      {/* Centered, Maximized Main Streaming Viewport (ZERO bulky top warning banner!) */}
      <div
        className={
          isFullscreen
            ? 'w-full h-full bg-black relative'
            : 'relative w-full max-w-[1680px] flex-1 min-h-[480px] glass-panel rounded-[26px] overflow-hidden border border-white/14 bg-black shadow-[0_24px_70px_rgba(0,0,0,0.75)]'
        }
      >
        {/* Compact Floating "Sites & Controls" Launcher + Search + Fullscreen Pills */}
        {!isFullscreen && (
          <div className="absolute top-3.5 left-3.5 right-3.5 z-20 flex items-center justify-between gap-3 pointer-events-none">
            <button
              type="button"
              data-nav-item
              onClick={(e) => {
                uiAudio.playMenuOpen();
                openMenuWithOrigin(e.currentTarget, 'left');
              }}
              title="Open Stream Portal Sites & Controls (Menu)"
              className="pointer-events-auto console-btn glass-pill rounded-full px-4 py-2 flex items-center gap-2.5 border border-white/24 text-[#F8FAFC] hover:border-white/45 shadow-2xl"
            >
              <Menu className="h-4 w-4 text-slate-100 shrink-0" />
              <span className="text-xs lg:text-sm font-extrabold tracking-tight">
                {activeBookmark ? activeBookmark.name : 'Sites & Controls'}
              </span>
              <span className="text-[11px] text-slate-300 hidden sm:inline">
                · Sites &amp; Controls
              </span>
              <span className="hidden md:inline-flex items-center ml-0.5">
                <XboxButtonGlyph button="MENU" size="xs" />
              </span>
            </button>

            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                data-nav-item
                onClick={() => void handleWebsiteSearch()}
                title="Focus Site Search Bar (Y)"
                className="console-btn glass-pill rounded-full px-3.5 py-2 text-xs font-bold text-[#F8FAFC] border border-white/20 hover:border-white/40 flex items-center gap-2 shadow-2xl"
              >
                <Search className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Search</span>
                <XboxButtonGlyph button="Y" size="xs" />
              </button>

              <button
                type="button"
                data-nav-item
                onClick={() => {
                  uiAudio.playMenuOpen();
                  onOpenWebviewKeyboard?.(
                    webviewRef.current,
                    activeBookmark?.name || 'Stream Portal'
                  );
                }}
                title="Open On-Screen Xbox Keyboard for website textboxes"
                className="console-btn glass-pill rounded-full px-3.5 py-2 text-xs font-bold text-[#F8FAFC] border border-white/20 hover:border-white/40 flex items-center gap-2 shadow-2xl"
              >
                <Keyboard className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Keyboard</span>
              </button>

              <button
                type="button"
                data-nav-item
                onClick={() => {
                  uiAudio.playTabSwitch();
                  void onToggleFullscreen(true);
                }}
                title="Enter Stream Portal Fullscreen"
                className="console-btn glass-pill rounded-full px-3.5 py-2 text-xs font-extrabold text-[#F8FAFC] border border-white/20 hover:border-white/40 flex items-center gap-2 shadow-2xl"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Fullscreen</span>
              </button>
            </div>
          </div>
        )}

        <webview
          key={`${webviewPartition}:${webviewMode}`}
          ref={(el) => {
            webviewRef.current = el as WebviewElement | null;
          }}
          src={webviewInitialSrc}
          useragent={webviewMode === 'tv' ? SMART_TV_USER_AGENT : DESKTOP_USER_AGENT}
          partition={webviewPartition}
          allowpopups={true}
          className="w-full h-full"
        />
      </div>

      {/* Floating Portal Controls & Virtual Cursor Pill when Stream Portal is Fullscreen */}
      {isFullscreen && !menuOpen && (
        <div
          onMouseEnter={() => setFsHudVisible(true)}
          className={`fixed top-3 right-4 z-50 transition-opacity duration-300 ${
            fsHudVisible || virtualCursorEnabled ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          <div className="glass-panel rounded-full px-3.5 py-2 flex items-center gap-2 border border-white/20 shadow-2xl">
            <button
              type="button"
              data-nav-item
              onClick={() => webviewRef.current?.canGoBack() && webviewRef.current.goBack()}
              className="p-2 rounded-full hover:bg-white/15 text-slate-200"
              title="Browser Back (B)"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              data-nav-item
              onClick={() => void handleWebsiteSearch()}
              className="p-2 rounded-full hover:bg-white/15 text-slate-200"
              title="Search Site (Y)"
            >
              <Search className="h-4 w-4" />
            </button>
            <button
              type="button"
              data-nav-item
              onClick={(e) => {
                uiAudio.playMenuOpen();
                openMenuWithOrigin(e.currentTarget, 'right');
              }}
              className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-slate-100 text-xs font-bold flex items-center gap-1.5"
              title="Sites & Controls (Menu)"
            >
              <Menu className="h-3.5 w-3.5" />
              <span>Sites</span>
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
                onOpenWebviewKeyboard?.(
                  webviewRef.current,
                  activeBookmark?.name || 'Stream Portal'
                );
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
              title="Toggle Virtual Cursor (L3 + R3)"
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

      {/* Collapsible Stream Portal Menu Overlay (Sites + Controls, works Windowed & Fullscreen) */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            data-nav-overlay="true"
            data-nav-menu-key="stream-menu"
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0 }}
            transition={reduceMotion ? { duration: 0 } : { duration: 0.16 }}
            onClick={() => {
              uiAudio.playBack();
              closeMenuToOrigin();
            }}
            className={`fixed inset-0 z-[75] flex ${
              menuOriginRef.current.side === 'right' ? 'justify-end' : 'justify-start'
            } bg-[#04060b]/76 backdrop-blur-md`}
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
              className={`glass-panel h-full w-full max-w-xl ${
                menuOriginRef.current.side === 'right'
                  ? 'border-l border-white/16 rounded-l-[28px] shadow-[-24px_0_80px_rgba(0,0,0,0.88)]'
                  : 'border-r border-white/16 rounded-r-[28px] shadow-[24px_0_80px_rgba(0,0,0,0.88)]'
              } p-6 lg:p-7 flex flex-col justify-between gap-5 overflow-y-auto`}
            >
              <div className="space-y-5">
                {/* Sticky Drawer Header */}
                <div className="console-sticky-bar rounded-2xl px-4 py-3 -mx-1 flex items-start justify-between gap-4">
                  <AnimatedHeading
                    as="h2"
                    size="section"
                    title="Stream Portal Menu"
                    subtitle="Switch streaming sites, search, or toggle fullscreen & protection controls."
                    icon={<Tv className="h-5 w-5 text-slate-200" />}
                    reduceMotion={reduceMotion}
                  />
                  <button
                    type="button"
                    data-nav-item
                    data-nav-close="true"
                    onClick={() => {
                      uiAudio.playBack();
                      closeMenuToOrigin();
                    }}
                    aria-label="Close Stream Portal Menu"
                    className="console-btn glass-pill h-11 w-11 rounded-xl flex items-center justify-center text-slate-200 hover:text-white shrink-0"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {/* Quick Portal Controls */}
                <div data-nav-menu-body="true" className="space-y-2.5">
                  <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-slate-400">
                    Portal Controls
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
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
                      <span>Browser Back</span>
                    </button>

                    <button
                      type="button"
                      data-nav-item
                      onClick={() => void handleWebsiteSearch()}
                      className="console-btn glass-pill px-3.5 py-2.5 rounded-xl text-xs lg:text-sm font-bold text-[#F8FAFC] flex items-center gap-2"
                    >
                      <Search className="h-4 w-4 text-slate-300" />
                      <span>Search Site (Y)</span>
                    </button>

                    <button
                      type="button"
                      data-nav-item
                      onClick={() => {
                        uiAudio.playMenuOpen();
                        setMenuOpen(false);
                        onOpenWebviewKeyboard?.(
                          webviewRef.current,
                          activeBookmark?.name || 'Stream Portal'
                        );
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
                      <span>Reload Site</span>
                    </button>

                    <button
                      type="button"
                      data-nav-item
                      onClick={() => {
                        uiAudio.playTabSwitch();
                        const nextMode = webviewMode === 'tv' ? 'desktop' : 'tv';
                        setWebviewInitialSrc(currentUrl);
                        setWebviewMode(nextMode);
                      }}
                      className={`console-btn px-3.5 py-2.5 rounded-xl text-xs lg:text-sm font-bold border flex items-center gap-2 ${
                        webviewMode === 'tv'
                          ? 'bg-white/[0.15] border-white/35 text-[#F8FAFC]'
                          : 'glass-pill text-slate-300'
                      }`}
                    >
                      <Tv className="h-4 w-4" />
                      <span>{webviewMode === 'tv' ? 'TV Mode ON' : 'Desktop Mode'}</span>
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
                        setMenuOpen(false);
                        if (isFullscreen) {
                          uiAudio.playMenuOpen();
                          onOpenGuideMenu?.();
                        } else {
                          uiAudio.playTabSwitch();
                          void onToggleFullscreen(true);
                        }
                      }}
                      className="console-btn sm:col-span-3 px-4 py-2.5 rounded-xl text-xs lg:text-sm font-extrabold flex items-center justify-center gap-2 bg-[#F8FAFC] hover:bg-white text-slate-950"
                    >
                      {isFullscreen ? (
                        <Minimize2 className="h-4 w-4 shrink-0" />
                      ) : (
                        <Maximize2 className="h-4 w-4 shrink-0" />
                      )}
                      <span>
                        {isFullscreen ? 'Open Xbox Guide to Exit Fullscreen' : 'Enter Stream Fullscreen'}
                      </span>
                    </button>
                  </div>
                </div>

                {/* All Saved Streaming Sites Grid with Custom TileArtwork */}
                <div className="space-y-2.5">
                  <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-slate-400">
                    Saved Streaming Sites ({bookmarks.length})
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {bookmarks.map((bm) => {
                      const active = isBookmarkActive(bm, currentUrl);
                      const artVariant = getStreamPortalArtworkVariant(bm);
                      return (
                        <button
                          key={bm.id}
                          type="button"
                          data-nav-item
                          onClick={() => {
                            uiAudio.playConfirm();
                            navigatePortal(bm.url, bm.preferTvUserAgent);
                            setMenuOpen(false);
                          }}
                          className={`console-tile console-btn group relative h-24 rounded-2xl overflow-hidden border text-left p-4 flex flex-col justify-between ${
                            active
                              ? 'border-white/50 text-[#F8FAFC]'
                              : 'border-white/14 text-slate-200 hover:border-white/32'
                          }`}
                        >
                          <TileArtwork
                            variant={artVariant}
                            accentColor={bm.accentColor}
                            active={active}
                            reduceMotion={reduceMotion}
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#05070c]/90 via-[#05070c]/35 to-transparent" />

                          <div className="relative z-10 flex items-center justify-between gap-2">
                            <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-black/45 border border-white/15 text-slate-200">
                              {bm.preferTvUserAgent ? 'Smart TV' : bm.category}
                            </span>
                            {active && (
                              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />
                            )}
                          </div>

                          <div className="relative z-10 text-base font-extrabold text-[#F8FAFC] truncate drop-shadow">
                            {bm.name}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Drawer Footer */}
              <div className="pt-4 border-t border-white/10 space-y-3">
                {/* Tiny, subtle, permanently dismissible DRM info inside Sites & Controls menu only */}
                {showDrmInMenu && drmService && (
                  <div className="rounded-xl px-3 py-2 bg-white/[0.04] border border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                    <span className="truncate">
                      {drmService} uses Widevine DRM — open natively for full 4K playback.
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        data-nav-item
                        onClick={() => void window.electronAPI?.stream.openExternalUrl(currentUrl)}
                        className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[#F8FAFC] font-bold inline-flex items-center gap-1"
                      >
                        <ExternalLink className="h-3 w-3" />
                        <span>Open in External Browser (Full DRM)</span>
                      </button>
                      <button
                        type="button"
                        data-nav-item
                        onClick={dismissDrmPermanently}
                        aria-label="Permanently dismiss DRM note"
                        title="Don't show again"
                        className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    data-nav-item
                    onClick={() => {
                      uiAudio.playTabSwitch();
                      setMenuOpen(false);
                      void onToggleFullscreen(false);
                      if (onOpenStreamingSettings) {
                        onOpenStreamingSettings();
                      } else {
                        onNavigate('settings');
                      }
                    }}
                    className="console-btn glass-pill px-4 py-2.5 rounded-xl text-sm font-bold text-[#F8FAFC] flex items-center gap-2"
                  >
                    <Settings className="h-4 w-4 text-slate-200" />
                    <span>Manage Connected Sites</span>
                  </button>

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
                    <span>Resume Watching</span>
                  </button>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <XboxGlyphCombo buttons={['L3', 'R3']} size="xs" />
                    <span>Toggle Cursor</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <XboxButtonGlyph button="B" size="xs" />
                    <span>Browser Back / Close</span>
                  </span>
                </div>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
