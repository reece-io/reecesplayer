import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Globe,
  Info,
  Maximize2,
  Minimize2,
  MousePointerClick,
  Plus,
  RefreshCw,
  Shield,
  ShieldOff,
  Trash2,
  Tv,
  X,
} from 'lucide-react';
import { StreamBookmark } from '@shared/types';
import { uiAudio } from '../utils/uiAudio';

const SMART_TV_USER_AGENT =
  'Mozilla/5.0 (SMART-TV; Linux; Tizen 7.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 TV Safari/537.36';
const DESKTOP_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';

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
  onSaveBookmarks: (bookmarks: StreamBookmark[]) => Promise<void>;
  onToggleAdBlock: (enabled: boolean) => Promise<void>;
  onToggleVirtualCursor: () => void;
  onToggleFullscreen: (force?: boolean) => Promise<void>;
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
  onSaveBookmarks,
  onToggleAdBlock,
  onToggleVirtualCursor,
  onToggleFullscreen,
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
  const [urlInput, setUrlInput] = useState<string>(startingUrl);
  const [showAddBookmark, setShowAddBookmark] = useState(false);
  const [newBmName, setNewBmName] = useState('');
  const [newBmUrl, setNewBmUrl] = useState('');
  const [fsHudVisible, setFsHudVisible] = useState(true);
  const [dismissedDrmServices, setDismissedDrmServices] = useState<string[]>([]);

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
      setUrlInput(target);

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

  useEffect(() => {
    if (isFullscreen) pingFsHud();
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

  // Sync URL bar & currentUrl whenever the active <webview> navigates
  useEffect(() => {
    const wv = webviewRef.current;
    if (!wv) return;
    const onNav = () => {
      try {
        const u = wv.getURL();
        if (u) {
          setUrlInput(u);
          setCurrentUrl(u);
        }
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

  const handleAddBookmark = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBmName.trim() || !newBmUrl.trim()) return;
    let cleanUrl = newBmUrl.trim();
    if (!/^https?:\/\//i.test(cleanUrl)) cleanUrl = `https://${cleanUrl}`;
    const next: StreamBookmark[] = [
      ...bookmarks,
      {
        id: `bm-${Date.now()}`,
        name: newBmName.trim(),
        url: cleanUrl,
        category: 'Custom',
        accentColor: '#22d3ee',
        iconKey: 'custom',
        showOnHome: true,
      },
    ];
    await onSaveBookmarks(next);
    setNewBmName('');
    setNewBmUrl('');
    setShowAddBookmark(false);
  };

  const handleDeleteBookmark = async (id: string) => {
    await onSaveBookmarks(bookmarks.filter((b) => b.id !== id));
  };

  return (
    <div
      onMouseMove={isFullscreen ? pingFsHud : undefined}
      className={
        isFullscreen
          ? 'relative w-screen h-screen bg-black overflow-hidden'
          : 'flex flex-col gap-3 h-full pb-4'
      }
    >
      {/* Top Portal Controls (Hidden when in Seamless Fullscreen) */}
      {!isFullscreen && (
        <>
          <div className="glass-panel rounded-[26px] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-2xl bg-violet-500/20 border border-violet-400/35 flex items-center justify-center text-violet-300">
                <Globe className="h-4.5 w-4.5" />
              </div>
              <div>
                <h1 className="text-xl lg:text-2xl font-extrabold tracking-tight text-[#F1F5F9] leading-tight">
                  Stream Portal
                </h1>
                <p className="text-xs text-slate-400">
                  Living-Room Web &amp; Live Sports Browser · Smart TV UA &amp; Ad/Popup Shield
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                data-nav-item
                onClick={() => {
                  uiAudio.playConfirm();
                  void onToggleAdBlock(!adBlockEnabled);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border flex items-center gap-1.5 transition ${
                  adBlockEnabled
                    ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                    : 'bg-rose-500/15 border-rose-400/35 text-rose-300'
                }`}
              >
                {adBlockEnabled ? (
                  <Shield className="h-3.5 w-3.5" />
                ) : (
                  <ShieldOff className="h-3.5 w-3.5" />
                )}
                <span>Ad Shield {adBlockEnabled ? `ON (${blockedAdsCount})` : 'OFF'}</span>
              </button>

              <button
                type="button"
                data-nav-item
                onClick={() => {
                  uiAudio.playNavHorizontal();
                  onToggleVirtualCursor();
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border flex items-center gap-1.5 transition ${
                  virtualCursorEnabled
                    ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                    : 'glass-pill text-slate-200 hover:border-white/25'
                }`}
              >
                <MousePointerClick className="h-3.5 w-3.5" />
                <span>Virtual Cursor</span>
              </button>
            </div>
          </div>

          {/* Quick-Bookmark Spatial Rail */}
          <div
            data-console-rail="true"
            className="flex items-center gap-2 overflow-x-auto console-rail-scroll py-1 px-1 -mx-1 shrink-0"
          >
            {bookmarks.map((bm) => (
              <div
                key={bm.id}
                className="group relative glass-pill rounded-full px-3.5 py-1.5 flex items-center gap-2 shrink-0 hover:border-cyan-400/50 transition"
              >
                <button
                  type="button"
                  data-nav-item
                  onClick={() => {
                    uiAudio.playConfirm();
                    navigatePortal(bm.url, bm.preferTvUserAgent);
                  }}
                  className="flex items-center gap-2 text-xs font-semibold text-[#F1F5F9]"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: bm.accentColor }}
                  />
                  <span>{bm.name}</span>
                  <span className="text-[10px] text-slate-400 font-normal">{bm.category}</span>
                </button>
                <button
                  type="button"
                  data-nav-item
                  onClick={() => handleDeleteBookmark(bm.id)}
                  className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-rose-400 transition ml-1"
                  title="Remove bookmark"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}

            <button
              type="button"
              data-nav-item
              onClick={() => setShowAddBookmark((v) => !v)}
              className="glass-pill rounded-2xl px-3 py-2 text-xs font-semibold text-cyan-300 hover:border-cyan-400/50 flex items-center gap-1 shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Portal</span>
            </button>
          </div>

          {showAddBookmark && (
            <form
              onSubmit={handleAddBookmark}
              className="glass-panel rounded-2xl p-3 flex flex-wrap items-center gap-2 shrink-0"
            >
              <input
                type="text"
                data-nav-item
                placeholder="Portal Name (e.g. ESPN, Jellyfin)"
                value={newBmName}
                onChange={(e) => setNewBmName(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-slate-950/70 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-400"
              />
              <input
                type="text"
                data-nav-item
                placeholder="https://..."
                value={newBmUrl}
                onChange={(e) => setNewBmUrl(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-slate-950/70 border border-white/10 text-xs text-white flex-1 min-w-[200px] focus:outline-none focus:border-cyan-400"
              />
              <button
                type="submit"
                data-nav-item
                className="px-3.5 py-1.5 rounded-xl bg-cyan-400 text-slate-950 text-xs font-bold"
              >
                Save Portal
              </button>
            </form>
          )}

          {/* Browser Navigation Bar */}
          <div className="glass-panel rounded-2xl px-3 py-2 flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-nav-item
              onClick={() => webviewRef.current?.canGoBack() && webviewRef.current.goBack()}
              className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              data-nav-item
              onClick={() => webviewRef.current?.canGoForward() && webviewRef.current.goForward()}
              className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              data-nav-item
              onClick={() => webviewRef.current?.reload()}
              className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300"
            >
              <RefreshCw className="h-4 w-4" />
            </button>

            <form
              className="flex-1 flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                navigatePortal(urlInput);
              }}
            >
              <div className="relative flex-1">
                <Globe className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  data-nav-item
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-950/70 border border-white/10 text-xs text-slate-200 font-mono focus:outline-none focus:border-cyan-400"
                />
              </div>
              <button
                type="submit"
                data-nav-item
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white"
              >
                Go
              </button>
            </form>

            {webviewMode === 'tv' && (
              <span
                className="px-2.5 py-1 rounded-xl bg-violet-500/20 border border-violet-400/35 text-[11px] font-semibold text-violet-200 flex items-center gap-1 shrink-0"
                title="Using Smart TV User-Agent for 10-foot living-room portals"
              >
                <Tv className="h-3 w-3" />
                <span>TV UA</span>
              </span>
            )}

            <button
              type="button"
              data-nav-item
              onClick={() => {
                uiAudio.playTabSwitch();
                void onToggleFullscreen(true);
              }}
              className="px-3.5 py-1.5 rounded-xl bg-[#F1F5F9] hover:bg-white text-xs font-extrabold text-slate-950 flex items-center gap-1.5 transition"
              title="Enter Seamless Borderless Fullscreen (F11 / Esc)"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span>Fullscreen</span>
            </button>
          </div>

          {showDrmNotice && drmService && (
            <div className="rounded-2xl px-4 py-2.5 bg-amber-500/10 border border-amber-400/30 flex items-center justify-between gap-3 text-xs text-amber-100 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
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
                className="p-1 rounded-lg hover:bg-white/10 text-amber-200/80 hover:text-white shrink-0"
                aria-label="Dismiss Widevine DRM notice"
                title="Dismiss notice"
              >
                <X className="h-3.5 w-3.5" />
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
          <div className="glass-panel rounded-full px-3 py-1.5 flex items-center gap-2 border border-white/20 shadow-2xl">
            <button
              type="button"
              data-nav-item
              onClick={() => webviewRef.current?.canGoBack() && webviewRef.current.goBack()}
              className="p-1.5 rounded-full hover:bg-white/15 text-slate-200"
              title="Back"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              data-nav-item
              onClick={() => webviewRef.current?.reload()}
              className="p-1.5 rounded-full hover:bg-white/15 text-slate-200"
              title="Reload"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              data-nav-item
              onClick={onToggleVirtualCursor}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1 ${
                virtualCursorEnabled ? 'bg-cyan-400 text-slate-950' : 'bg-white/10 text-slate-200'
              }`}
            >
              <MousePointerClick className="h-3 w-3" />
              <span>Cursor</span>
            </button>
            <button
              type="button"
              data-nav-item
              onClick={() => onToggleFullscreen(false)}
              className="px-3 py-1 rounded-full bg-rose-500/85 hover:bg-rose-500 text-white text-[11px] font-bold flex items-center gap-1"
            >
              <Minimize2 className="h-3 w-3" />
              <span>Exit Fullscreen (Esc)</span>
            </button>
          </div>
        </div>
      )}

      {/* Sandboxed Webview Viewport */}
      <div
        className={
          isFullscreen
            ? 'w-full h-full bg-black'
            : 'glass-panel rounded-3xl overflow-hidden flex-1 min-h-[420px] border border-white/10 bg-black'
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
    </div>
  );
};
