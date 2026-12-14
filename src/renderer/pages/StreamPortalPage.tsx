import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Globe,
  Maximize2,
  Minimize2,
  MousePointerClick,
  Plus,
  RefreshCw,
  Shield,
  ShieldOff,
  Trash2,
} from 'lucide-react';
import { StreamBookmark } from '@shared/types';
import { uiAudio } from '../utils/uiAudio';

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

  const [portalUrl, setPortalUrl] = useState<string>(
    initialUrl || bookmarks[0]?.url || 'https://www.youtube.com/tv'
  );
  const [urlInput, setUrlInput] = useState<string>(portalUrl);
  const [showAddBookmark, setShowAddBookmark] = useState(false);
  const [newBmName, setNewBmName] = useState('');
  const [newBmUrl, setNewBmUrl] = useState('');
  const [fsHudVisible, setFsHudVisible] = useState(true);

  const pingFsHud = useCallback(() => {
    setFsHudVisible(true);
    if (hudTimerRef.current) window.clearTimeout(hudTimerRef.current);
    hudTimerRef.current = window.setTimeout(() => {
      setFsHudVisible(false);
    }, 2800);
  }, []);

  // Load external initialUrl when user clicks a Home streaming tile
  useEffect(() => {
    if (initialUrl && initialUrl !== portalUrl) {
      setPortalUrl(initialUrl);
      setUrlInput(initialUrl);
      webviewRef.current?.loadURL(initialUrl).catch(() => undefined);
    }
  }, [initialUrl, portalUrl]);

  useEffect(() => {
    if (isFullscreen) pingFsHud();
  }, [isFullscreen, pingFsHud]);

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

  // Sync URL bar
  useEffect(() => {
    const wv = webviewRef.current;
    if (!wv) return;
    const onNav = () => {
      try {
        const u = wv.getURL();
        if (u) setUrlInput(u);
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
  }, []);

  const navigatePortal = (rawUrl: string) => {
    let target = rawUrl.trim();
    if (!target) return;
    if (!/^https?:\/\//i.test(target)) {
      target = `https://${target}`;
    }
    setPortalUrl(target);
    setUrlInput(target);
    webviewRef.current?.loadURL(target).catch(() => undefined);
  };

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
          <div className="glass-panel rounded-3xl p-4 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-2xl bg-violet-500/20 border border-violet-400/35 flex items-center justify-center text-violet-300">
                <Globe className="h-4.5 w-4.5" />
              </div>
              <div>
                <h1 className="text-lg font-extrabold text-white leading-tight">Stream Portal</h1>
                <p className="text-[11px] text-slate-400">
                  Sandboxed Web &amp; Live Sports Browser · Built-in Ad/Popup Shield
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                data-nav-item
                onClick={() => onToggleAdBlock(!adBlockEnabled)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition ${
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
                onClick={onToggleVirtualCursor}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition ${
                  virtualCursorEnabled
                    ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                    : 'bg-white/5 border-white/10 text-slate-300'
                }`}
              >
                <MousePointerClick className="h-3.5 w-3.5" />
                <span>Virtual Cursor</span>
              </button>
            </div>
          </div>

          {/* Quick-Bookmark Tiles */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 shrink-0">
            {bookmarks.map((bm) => (
              <div
                key={bm.id}
                className="group relative glass-pill rounded-2xl px-3.5 py-2 flex items-center gap-2 shrink-0 hover:border-cyan-400/50 transition"
              >
                <button
                  type="button"
                  data-nav-item
                  onClick={() => {
                    uiAudio.playSelectChord();
                    navigatePortal(bm.url);
                  }}
                  className="flex items-center gap-2 text-xs font-semibold text-white"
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
                placeholder="Portal Name (e.g. ESPN, Jellyfin)"
                value={newBmName}
                onChange={(e) => setNewBmName(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-slate-950/70 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-400"
              />
              <input
                type="text"
                placeholder="https://..."
                value={newBmUrl}
                onChange={(e) => setNewBmUrl(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-slate-950/70 border border-white/10 text-xs text-white flex-1 min-w-[200px] focus:outline-none focus:border-cyan-400"
              />
              <button
                type="submit"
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
              onClick={() => webviewRef.current?.canGoBack() && webviewRef.current.goBack()}
              className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => webviewRef.current?.canGoForward() && webviewRef.current.goForward()}
              className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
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
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-950/70 border border-white/10 text-xs text-slate-200 font-mono focus:outline-none focus:border-cyan-400"
                />
              </div>
              <button
                type="submit"
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white"
              >
                Go
              </button>
            </form>

            <button
              type="button"
              data-nav-item
              onClick={() => onToggleFullscreen(true)}
              className="px-3 py-1.5 rounded-xl bg-cyan-400/90 hover:bg-cyan-300 text-xs font-bold text-slate-950 flex items-center gap-1.5 transition"
              title="Enter Seamless Borderless Fullscreen (F11 / Esc)"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span>Fullscreen</span>
            </button>
          </div>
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
              onClick={() => webviewRef.current?.canGoBack() && webviewRef.current.goBack()}
              className="p-1.5 rounded-full hover:bg-white/15 text-slate-200"
              title="Back"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => webviewRef.current?.reload()}
              className="p-1.5 rounded-full hover:bg-white/15 text-slate-200"
              title="Reload"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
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
          ref={(el) => {
            webviewRef.current = el as WebviewElement | null;
          }}
          src={portalUrl}
          partition="persist:streamportal"
          allowpopups={false as unknown as boolean}
          className="w-full h-full"
        />
      </div>
    </div>
  );
};
