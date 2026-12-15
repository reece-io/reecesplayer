import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Grid2x2,
  Info,
  Maximize2,
  Minimize2,
  MousePointerClick,
  RefreshCw,
  Settings,
  Shield,
  ShieldOff,
  Tv,
  X,
} from 'lucide-react';
import { NavTab, StreamBookmark } from '@shared/types';
import { uiAudio } from '../utils/uiAudio';
import { AnimatedHeading } from '../components/AnimatedHeading';
import { XboxButtonGlyph } from '../components/XboxButtonGlyph';

const SMART_TV_USER_AGENT =
  'Mozilla/5.0 (SMART-TV; Linux; Tizen 7.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 TV Safari/537.36';
const DESKTOP_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';

const MAX_TOPBAR_SITES = 5;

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

function PortalTileGlyph({ iconKey, name }: { iconKey?: StreamBookmark['iconKey']; name: string }) {
  switch (iconKey) {
    case 'netflix':
      return (
        <svg viewBox="0 0 36 36" className="h-5 w-5 shrink-0">
          <path fill="#e50914" d="M8 4h6l8 20V4h6v28h-6l-8-20v20H8z" />
        </svg>
      );
    case 'youtube':
      return (
        <svg viewBox="0 0 36 36" className="h-5 w-5 shrink-0">
          <rect x="3" y="8" width="30" height="20" rx="6" fill="#ef4444" />
          <polygon points="15,13 24,18 15,23" fill="#ffffff" />
        </svg>
      );
    case 'prime':
      return (
        <svg viewBox="0 0 36 36" className="h-5 w-5 shrink-0">
          <circle
            cx="18"
            cy="18"
            r="14"
            fill="#00a8e1"
            fillOpacity="0.22"
            stroke="#00a8e1"
            strokeWidth="2"
          />
          <polygon points="15,11 23,16 15,20" fill="#ffffff" />
        </svg>
      );
    case 'disney':
      return (
        <svg viewBox="0 0 36 36" className="h-5 w-5 shrink-0">
          <path
            d="M6 21c6-9 18-9 24 0"
            fill="none"
            stroke="#60a5fa"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <text
            x="18"
            y="25"
            textAnchor="middle"
            fill="#e0f2fe"
            fontSize="13"
            fontWeight="800"
            fontFamily="Segoe UI, sans-serif"
          >
            D+
          </text>
        </svg>
      );
    case 'twitch':
      return (
        <svg viewBox="0 0 36 36" className="h-5 w-5 shrink-0">
          <path fill="#a855f7" d="M6 5h24v16l-6 6h-5l-4 4v-4H6z" />
          <rect x="14" y="11" width="3" height="8" fill="#ffffff" />
          <rect x="21" y="11" width="3" height="8" fill="#ffffff" />
        </svg>
      );
    default:
      return (
        <span className="text-xs font-extrabold tracking-tight text-[#F4F7FB]">
          {name.slice(0, 2).toUpperCase()}
        </span>
      );
  }
}

export interface WebviewElement extends HTMLElement {
  src: string;
  canGoBack: () => boolean;
  canGoForward: () => boolean;
  goBack: () => void;
  goForward: () => void;
  reload: () => void;
  loadURL: (url: string) => Promise<void>;
  getURL: () => string;
  sendInputEvent: (event: Record<string, unknown>) => void;
  executeJavaScript: (code: string) => Promise<unknown>;
}

interface StreamPortalPageProps {
  bookmarks: StreamBookmark[];
  initialUrl: string | null;
  onConsumeInitialUrl?: () => void;
  adBlockEnabled: boolean;
  blockedAdsCount: number;
  virtualCursorEnabled: boolean;
  isFullscreen: boolean;
  reduceMotion?: boolean;
  onToggleAdBlock: (enabled: boolean) => Promise<void>;
  onToggleVirtualCursor: () => void;
  onToggleFullscreen: (force?: boolean) => Promise<void>;
  onNavigate: (tab: NavTab) => void;
  onOverlayChange?: (open: boolean) => void;
  registerBackHandler?: (handler: (() => boolean) | null) => void;
  registerWebviewActions: (actions: {
    onVirtualClick: (x: number, y: number) => void;
    onVirtualScroll: (deltaY: number) => void;
  } | null) => void;
}

export const StreamPortalPage: React.FC<StreamPortalPageProps> = ({
  bookmarks,
  initialUrl,
  onConsumeInitialUrl,
  adBlockEnabled,
  blockedAdsCount,
  virtualCursorEnabled,
  isFullscreen,
  reduceMotion = false,
  onToggleAdBlock,
  onToggleVirtualCursor,
  onToggleFullscreen,
  onNavigate,
  onOverlayChange,
  registerBackHandler,
  registerWebviewActions,
}) => {
  const webviewRef = useRef<WebviewElement | null>(null);
  const hudTimerRef = useRef<number | null>(null);
  const mountedInitialUrlRef = useRef<string | null>(initialUrl);

  const startingUrl = initialUrl || bookmarks[0]?.url || 'https://www.youtube.com/tv';
  const [webviewMode, setWebviewMode] = useState<'tv' | 'desktop'>(() =>
    shouldUseTvUserAgent(startingUrl, bookmarks) ? 'tv' : 'desktop'
  );
  const [webviewInitialSrc, setWebviewInitialSrc] = useState<string>(startingUrl);
  const [currentUrl, setCurrentUrl] = useState<string>(startingUrl);
  const [moreOpen, setMoreOpen] = useState(false);
  const [fsHudVisible, setFsHudVisible] = useState(true);
  const [dismissedDrmServices, setDismissedDrmServices] = useState<string[]>([]);

  const topbarBookmarks = useMemo(() => bookmarks.slice(0, MAX_TOPBAR_SITES), [bookmarks]);
  const overflowBookmarks = useMemo(() => bookmarks.slice(MAX_TOPBAR_SITES), [bookmarks]);

  const pingFsHud = useCallback(() => {
    setFsHudVisible(true);
    if (hudTimerRef.current) window.clearTimeout(hudTimerRef.current);
    hudTimerRef.current = window.setTimeout(() => {
      setFsHudVisible(false);
    }, 2800);
  }, []);

  const navigatePortal = useCallback(
    (rawUrl: string, preferTvOverride?: boolean) => {
      const target = normalizePortalUrl(rawUrl);
      if (!target) return;

      const nextMode: 'tv' | 'desktop' =
        (preferTvOverride ?? shouldUseTvUserAgent(target, bookmarks)) ? 'tv' : 'desktop';

      setCurrentUrl(target);

      if (nextMode !== webviewMode) {
        // Switching between Smart TV and Desktop UA remounts the <webview> so both HTTP headers
        // and navigator.userAgent reflect the target mode cleanly from the initial request.
        setWebviewInitialSrc(target);
        setWebviewMode(nextMode);
      } else {
        webviewRef.current?.loadURL(target).catch(() => undefined);
      }
    },
    [bookmarks, webviewMode]
  );

  // Consume deep-linked initialUrl once without snapping back on subsequent user navigation.
  useEffect(() => {
    if (!initialUrl) return;
    if (mountedInitialUrlRef.current === initialUrl) {
      mountedInitialUrlRef.current = null;
      onConsumeInitialUrl?.();
      return;
    }
    navigatePortal(initialUrl);
    onConsumeInitialUrl?.();
  }, [initialUrl, navigatePortal, onConsumeInitialUrl]);

  // Notify shell when "More" overlay opens/closes so gamepad focus shifts cleanly into the overlay
  useEffect(() => {
    onOverlayChange?.(moreOpen);
    return () => onOverlayChange?.(false);
  }, [moreOpen, onOverlayChange]);

  // Intercept B / Esc while the "More" drawer is open so Back closes it cleanly instead of exiting to Home
  useEffect(() => {
    if (!registerBackHandler) return;
    if (moreOpen) {
      registerBackHandler(() => {
        setMoreOpen(false);
        return true;
      });
    } else {
      registerBackHandler(null);
    }
    return () => registerBackHandler(null);
  }, [moreOpen, registerBackHandler]);

  useEffect(() => {
    if (isFullscreen) {
      setMoreOpen(false);
      pingFsHud();
    }
  }, [isFullscreen, pingFsHud]);

  useEffect(() => {
    return () => {
      if (hudTimerRef.current) window.clearTimeout(hudTimerRef.current);
    };
  }, []);

  // Register virtual cursor actions for <webview>
  useEffect(() => {
    registerWebviewActions({
      onVirtualClick: (x, y) => {
        const wv = webviewRef.current;
        if (!wv) return;
        const rect = wv.getBoundingClientRect();
        const relX = Math.round(x - rect.left);
        const relY = Math.round(y - rect.top);
        if (relX < 0 || relY < 0 || relX > rect.width || relY > rect.height) return;
        wv.sendInputEvent({ type: 'mouseDown', x: relX, y: relY, button: 'left', clickCount: 1 });
        wv.sendInputEvent({ type: 'mouseUp', x: relX, y: relY, button: 'left', clickCount: 1 });
      },
      onVirtualScroll: (deltaY) => {
        const wv = webviewRef.current;
        if (!wv) return;
        wv.executeJavaScript(`window.scrollBy({ top: ${deltaY}, behavior: 'smooth' })`).catch(
          () => undefined
        );
      },
    });
    return () => registerWebviewActions(null);
  }, [registerWebviewActions]);

  // Sync active site highlight & DRM notice whenever the active <webview> navigates
  useEffect(() => {
    const wv = webviewRef.current;
    if (!wv) return;
    const onNav = () => {
      try {
        const u = wv.getURL();
        if (u) setCurrentUrl(u);
      } catch {
        // ignore
      }
    };
    wv.addEventListener('did-navigate', onNav);
    wv.addEventListener('did-navigate-in-page', onNav);
    return () => {
      wv.removeEventListener('did-navigate', onNav);
      wv.removeEventListener('did-navigate-in-page', onNav);
    };
  }, [webviewMode]);

  const drmService = useMemo(() => getWidevineDrmService(currentUrl), [currentUrl]);
  const showDrmNotice =
    !isFullscreen && Boolean(drmService) && !dismissedDrmServices.includes(drmService!);

  const activeOverflowSelected = overflowBookmarks.some((bm) => isBookmarkActive(bm, currentUrl));

  return (
    <div
      onMouseMove={isFullscreen ? pingFsHud : undefined}
      className={
        isFullscreen
          ? 'relative w-screen h-screen bg-black overflow-hidden'
          : 'flex flex-col gap-3 h-full pb-2'
      }
    >
      {/* Console-Native Saved Sites Tile Topbar (No Browser Address Bar or Giant Header) */}
      {!isFullscreen && (
        <>
          <div className="glass-panel rounded-[24px] px-4 py-3 flex flex-wrap xl:flex-nowrap items-center justify-between gap-3 shrink-0">
            {/* Up to 5 Saved Site App Tiles + More Tile */}
            <div
              data-console-rail="true"
              className="flex items-center gap-2.5 overflow-x-auto console-rail-scroll py-1 px-1 -mx-1 flex-1 min-w-0"
            >
              {topbarBookmarks.length > 0 ? (
                topbarBookmarks.map((bm) => {
                  const active = isBookmarkActive(bm, currentUrl);
                  return (
                    <button
                      key={bm.id}
                      type="button"
                      data-nav-item
                      onClick={() => {
                        uiAudio.playConfirm();
                        navigatePortal(bm.url, bm.preferTvUserAgent);
                      }}
                      className={`console-tile console-btn relative min-h-[52px] px-4 py-2 rounded-2xl border flex items-center gap-3 shrink-0 text-left ${
                        active
                          ? 'bg-white/[0.16] border-white/40 text-[#F4F7FB]'
                          : 'bg-[#07090e]/55 border-white/[0.11] text-slate-200 hover:border-white/28 hover:text-white'
                      }`}
                    >
                      <div
                        className="h-9 w-9 rounded-xl border border-white/15 flex items-center justify-center shrink-0"
                        style={{
                          background: `linear-gradient(145deg, ${bm.accentColor}26, rgba(10, 14, 24, 0.78))`,
                        }}
                      >
                        <PortalTileGlyph iconKey={bm.iconKey} name={bm.name} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm lg:text-[15px] font-extrabold tracking-tight leading-tight whitespace-nowrap">
                          {bm.name}
                        </div>
                        <div className="text-[11px] text-slate-400 leading-tight mt-0.5 flex items-center gap-1.5 whitespace-nowrap">
                          <span
                            className="h-1.5 w-1.5 rounded-full shrink-0"
                            style={{ backgroundColor: bm.accentColor }}
                          />
                          <span>{bm.preferTvUserAgent ? 'Smart TV' : bm.category}</span>
                        </div>
                      </div>
                    </button>
                  );
                })
              ) : (
                <button
                  type="button"
                  data-nav-item
                  onClick={() => {
                    uiAudio.playConfirm();
                    onNavigate('settings');
                  }}
                  className="console-btn glass-pill px-5 py-2.5 rounded-2xl text-sm font-bold text-[#F4F7FB] flex items-center gap-2"
                >
                  <Settings className="h-4 w-4 text-slate-300" />
                  <span>Add Streaming Sites in Settings</span>
                </button>
              )}

              {overflowBookmarks.length > 0 && (
                <button
                  type="button"
                  data-nav-item
                  onClick={() => {
                    uiAudio.playTabSwitch();
                    setMoreOpen(true);
                  }}
                  className={`console-tile console-btn min-h-[52px] px-4 py-2 rounded-2xl border flex items-center gap-2.5 shrink-0 ${
                    activeOverflowSelected
                      ? 'bg-white/[0.16] border-white/40 text-[#F4F7FB]'
                      : 'glass-pill text-slate-100 hover:border-white/30'
                  }`}
                >
                  <Grid2x2 className="h-4.5 w-4.5 text-slate-200 shrink-0" />
                  <div className="text-left">
                    <div className="text-sm lg:text-[15px] font-extrabold leading-tight">More</div>
                    <div className="text-[11px] font-mono text-slate-400 leading-tight mt-0.5">
                      +{overflowBookmarks.length} sites
                    </div>
                  </div>
                </button>
              )}
            </div>

            {/* Compact Console Portal Controls (No URL Input) */}
            <div className="flex items-center gap-2 shrink-0 pl-2 xl:border-l border-white/10">
              <button
                type="button"
                data-nav-item
                aria-label="Portal Back"
                title="Go Back Inside Portal"
                onClick={() => {
                  uiAudio.playNavHorizontal();
                  if (webviewRef.current?.canGoBack()) webviewRef.current.goBack();
                }}
                className="console-btn glass-pill h-11 w-11 rounded-xl flex items-center justify-center text-slate-200 hover:text-white"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>

              <button
                type="button"
                data-nav-item
                aria-label="Reload Portal"
                title="Reload Portal"
                onClick={() => {
                  uiAudio.playNavHorizontal();
                  webviewRef.current?.reload();
                }}
                className="console-btn glass-pill h-11 w-11 rounded-xl flex items-center justify-center text-slate-200 hover:text-white"
              >
                <RefreshCw className="h-4 w-4" />
              </button>

              {webviewMode === 'tv' && (
                <span
                  className="hidden 2xl:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.08] border border-white/16 text-xs font-bold text-slate-200 shrink-0"
                  title="Using Smart TV User-Agent for 10-foot living-room portals"
                >
                  <Tv className="h-3.5 w-3.5 text-slate-300" />
                  <span>TV UA</span>
                </span>
              )}

              <button
                type="button"
                data-nav-item
                onClick={() => {
                  uiAudio.playConfirm();
                  void onToggleAdBlock(!adBlockEnabled);
                }}
                title="Toggle Stream Ad & Popup Shield"
                className={`console-btn px-3.5 py-2 rounded-xl text-xs lg:text-sm font-bold border flex items-center gap-2 shrink-0 ${
                  adBlockEnabled
                    ? 'bg-white/[0.1] border-white/22 text-[#F4F7FB]'
                    : 'bg-white/[0.04] border-white/12 text-slate-400'
                }`}
              >
                {adBlockEnabled ? (
                  <Shield className="h-4 w-4 text-emerald-400" />
                ) : (
                  <ShieldOff className="h-4 w-4 text-rose-400" />
                )}
                <span className="hidden lg:inline">
                  {adBlockEnabled ? `Shield (${blockedAdsCount})` : 'Shield OFF'}
                </span>
              </button>

              <button
                type="button"
                data-nav-item
                onClick={() => {
                  uiAudio.playNavHorizontal();
                  onToggleVirtualCursor();
                }}
                title="Toggle Virtual Cursor (Start + Select / R3)"
                className={`console-btn px-3.5 py-2 rounded-xl text-xs lg:text-sm font-bold border flex items-center gap-2 shrink-0 ${
                  virtualCursorEnabled
                    ? 'bg-[#F4F7FB] border-white text-slate-950'
                    : 'glass-pill text-slate-200 hover:border-white/25'
                }`}
              >
                <MousePointerClick className="h-4 w-4" />
                <span className="hidden 2xl:inline">Cursor</span>
              </button>

              <button
                type="button"
                data-nav-item
                onClick={() => {
                  uiAudio.playTabSwitch();
                  void onToggleFullscreen(true);
                }}
                className="console-btn px-4 py-2 rounded-xl bg-[#F4F7FB] hover:bg-white text-xs lg:text-sm font-extrabold text-slate-950 flex items-center gap-2 shrink-0"
                title="Enter Seamless Borderless Fullscreen (F11 / Esc)"
              >
                <Maximize2 className="h-4 w-4" />
                <span>Fullscreen</span>
              </button>
            </div>
          </div>

          {showDrmNotice && drmService && (
            <div className="rounded-2xl px-4 py-2.5 bg-amber-500/10 border border-amber-400/30 flex items-center justify-between gap-3 text-xs lg:text-sm text-amber-100 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <Info className="h-4 w-4 text-amber-400 shrink-0" />
                <span className="leading-snug">
                  <strong>{drmService} uses Widevine DRM.</strong> Standard Electron builds do not
                  bundle Google Widevine CDM, so browsing and sign-in work, but DRM-protected video
                  streams may not play here. Free/open portals (YouTube, Twitch, Pluto TV, Tubi,
                  Plex) play directly.
                </span>
              </div>
              <button
                type="button"
                data-nav-item
                onClick={() => setDismissedDrmServices((prev) => [...prev, drmService])}
                className="p-2 rounded-xl hover:bg-white/10 text-amber-200/80 hover:text-white shrink-0"
                aria-label="Dismiss Widevine DRM notice"
                title="Dismiss notice"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
        </>
      )}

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

      {/* Sandboxed Webview Viewport (Reclaimed Full Console Height) */}
      <div
        className={
          isFullscreen
            ? 'w-full h-full bg-black'
            : 'glass-panel rounded-[26px] overflow-hidden flex-1 min-h-[460px] border border-white/12 bg-black'
        }
      >
        <webview
          key={webviewMode}
          ref={(el) => {
            webviewRef.current = el as WebviewElement | null;
          }}
          src={webviewInitialSrc}
          useragent={webviewMode === 'tv' ? SMART_TV_USER_AGENT : DESKTOP_USER_AGENT}
          partition="persist:streamportal"
          allowpopups={true}
          className="w-full h-full"
        />
      </div>

      {/* "More" Saved Sites Console Overlay (D-Pad Navigable, Closes with B / Esc) */}
      <AnimatePresence>
        {moreOpen && !isFullscreen && (
          <motion.div
            data-nav-overlay="true"
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0 }}
            transition={reduceMotion ? { duration: 0 } : { duration: 0.15 }}
            onClick={() => {
              uiAudio.playBack();
              setMoreOpen(false);
            }}
            className="fixed inset-0 z-[75] flex items-center justify-center p-6 lg:p-12 bg-[#04060b]/76 backdrop-blur-md"
          >
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, transform: 'scale(0.96) translate3d(0, 10px, 0)' }}
              animate={{ opacity: 1, transform: 'scale(1) translate3d(0, 0, 0)' }}
              exit={reduceMotion ? undefined : { opacity: 0, transform: 'scale(0.97) translate3d(0, 6px, 0)' }}
              transition={
                reduceMotion ? { duration: 0 } : { duration: 0.19, ease: [0.23, 1, 0.32, 1] }
              }
              onClick={(e) => e.stopPropagation()}
              className="glass-panel rounded-[28px] border border-white/16 p-6 lg:p-8 w-full max-w-3xl max-h-[80vh] flex flex-col gap-6 shadow-[0_32px_80px_rgba(0,0,0,0.88)]"
            >
              <div className="flex items-start justify-between gap-4">
                <AnimatedHeading
                  as="h2"
                  size="section"
                  title="More Streaming Sites"
                  subtitle="Pin your favorite 5 sites to the Stream Portal topbar in System Settings."
                  icon={<Grid2x2 className="h-5 w-5 text-slate-200" />}
                  reduceMotion={reduceMotion}
                />
                <button
                  type="button"
                  data-nav-item
                  onClick={() => {
                    uiAudio.playBack();
                    setMoreOpen(false);
                  }}
                  aria-label="Close More Streaming Sites"
                  className="console-btn glass-pill h-11 w-11 rounded-xl flex items-center justify-center text-slate-200 hover:text-white shrink-0"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 overflow-y-auto pr-1 py-1">
                {overflowBookmarks.map((bm) => {
                  const active = isBookmarkActive(bm, currentUrl);
                  return (
                    <button
                      key={bm.id}
                      type="button"
                      data-nav-item
                      onClick={() => {
                        uiAudio.playConfirm();
                        navigatePortal(bm.url, bm.preferTvUserAgent);
                        setMoreOpen(false);
                      }}
                      className={`console-tile console-btn rounded-2xl p-4 border text-left flex items-center gap-3.5 ${
                        active
                          ? 'bg-white/[0.16] border-white/40 text-[#F4F7FB]'
                          : 'bg-[#07090e]/60 border-white/[0.11] text-slate-200 hover:border-white/28'
                      }`}
                    >
                      <div
                        className="h-11 w-11 rounded-xl border border-white/15 flex items-center justify-center shrink-0"
                        style={{
                          background: `linear-gradient(145deg, ${bm.accentColor}28, rgba(10, 14, 24, 0.8))`,
                        }}
                      >
                        <PortalTileGlyph iconKey={bm.iconKey} name={bm.name} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-base font-extrabold text-[#F4F7FB] truncate">
                          {bm.name}
                        </div>
                        <div className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5 truncate">
                          <span
                            className="h-1.5 w-1.5 rounded-full shrink-0"
                            style={{ backgroundColor: bm.accentColor }}
                          />
                          <span>{bm.preferTvUserAgent ? 'Smart TV' : bm.category}</span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10">
                <button
                  type="button"
                  data-nav-item
                  onClick={() => {
                    uiAudio.playTabSwitch();
                    setMoreOpen(false);
                    onNavigate('settings');
                  }}
                  className="console-btn glass-pill px-4 py-2.5 rounded-xl text-sm font-bold text-[#F4F7FB] flex items-center gap-2"
                >
                  <Settings className="h-4 w-4 text-slate-300" />
                  <span>Manage Connected Sites</span>
                </button>

                <button
                  type="button"
                  data-nav-item
                  onClick={() => {
                    uiAudio.playBack();
                    setMoreOpen(false);
                  }}
                  className="console-btn px-5 py-2.5 rounded-xl bg-[#F4F7FB] hover:bg-white text-slate-950 text-sm font-extrabold inline-flex items-center gap-2"
                >
                  <XboxButtonGlyph button="B" size="xs" />
                  <span>Close</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
