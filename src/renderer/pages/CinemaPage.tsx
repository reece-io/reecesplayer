import React, { useCallback, useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  ArrowLeft,
  ArrowRight,
  Captions,
  Film,
  FolderOpen,
  Globe,
  Maximize2,
  Minimize2,
  MousePointerClick,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Shield,
  ShieldOff,
  Trash2,
  Tv,
  Volume2,
  VolumeX,
  AudioLines,
} from 'lucide-react';
import { MediaFile, StreamBookmark } from '@shared/types';
import { convertSubtitleToVttUrl } from '../utils/srtToVtt';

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

interface CinemaPageProps {
  media: MediaFile[];
  activeMedia: MediaFile | null;
  bookmarks: StreamBookmark[];
  adBlockEnabled: boolean;
  blockedAdsCount: number;
  virtualCursorEnabled: boolean;
  onSelectMedia: (item: MediaFile | null) => void;
  onScanMedia: () => Promise<void>;
  onPickMediaFile: () => Promise<void>;
  onSaveBookmarks: (bookmarks: StreamBookmark[]) => Promise<void>;
  onToggleAdBlock: (enabled: boolean) => Promise<void>;
  onToggleVirtualCursor: () => void;
  registerWebviewActions: (actions: {
    onVirtualClick: (x: number, y: number) => void;
    onVirtualScroll: (deltaY: number) => void;
  } | null) => void;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const CinemaPage: React.FC<CinemaPageProps> = ({
  media,
  activeMedia,
  bookmarks,
  adBlockEnabled,
  blockedAdsCount,
  virtualCursorEnabled,
  onSelectMedia,
  onScanMedia,
  onPickMediaFile,
  onSaveBookmarks,
  onToggleAdBlock,
  onToggleVirtualCursor,
  registerWebviewActions,
}) => {
  const [mode, setMode] = useState<'local' | 'stream'>('local');

  // Local 4K Player State
  const playerContainerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const hudTimeoutRef = useRef<number | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.9);
  const [muted, setMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [hudVisible, setHudVisible] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [subtitleTrack, setSubtitleTrack] = useState<{
    name: string;
    url: string;
    enabled: boolean;
  } | null>(null);
  const [audioTracks, setAudioTracks] = useState<Array<{ id: string; label: string; enabled: boolean }>>([]);

  // Stream Portal State
  const webviewRef = useRef<WebviewElement | null>(null);
  const [portalUrl, setPortalUrl] = useState<string>(bookmarks[0]?.url || 'https://www.youtube.com/tv');
  const [urlInput, setUrlInput] = useState<string>(portalUrl);
  const [portalFullscreen, setPortalFullscreen] = useState(false);
  const [showAddBookmark, setShowAddBookmark] = useState(false);
  const [newBmName, setNewBmName] = useState('');
  const [newBmUrl, setNewBmUrl] = useState('');

  const showHudTemporarily = useCallback(() => {
    setHudVisible(true);
    if (hudTimeoutRef.current) window.clearTimeout(hudTimeoutRef.current);
    hudTimeoutRef.current = window.setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused) {
        setHudVisible(false);
      }
    }, 3000);
  }, []);

  // Load media source (supports HLS .m3u8 and local-media:// range streaming)
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !activeMedia) return;

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    const srcUrl = activeMedia.filePath.startsWith('http')
      ? activeMedia.filePath
      : `local-media://file?path=${encodeURIComponent(activeMedia.filePath)}`;

    if (activeMedia.extension === '.m3u8' && Hls.isSupported()) {
      const hls = new Hls();
      hls.loadSource(srcUrl);
      hls.attachMedia(video);
      hlsRef.current = hls;
    } else {
      video.src = srcUrl;
    }

    const handleLoadedMetadata = () => {
      setDuration(video.duration || 0);
      if (
        activeMedia.resumePositionSeconds > 3 &&
        activeMedia.resumePositionSeconds < (video.duration || Infinity) - 5
      ) {
        video.currentTime = activeMedia.resumePositionSeconds;
      }

      // Inspect Chromium audioTracks if available
      const tracksObj = (video as unknown as {
        audioTracks?: ArrayLike<{ id: string; label: string; language: string; enabled: boolean }>;
      }).audioTracks;
      if (tracksObj && tracksObj.length > 0) {
        const list = Array.from(tracksObj).map((t, idx) => ({
          id: t.id || String(idx),
          label: t.label || t.language || `Audio Track ${idx + 1}`,
          enabled: Boolean(t.enabled),
        }));
        setAudioTracks(list);
      } else {
        setAudioTracks([{ id: '0', label: 'Default Audio Track', enabled: true }]);
      }

      video.play().catch(() => undefined);
    };

    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    return () => {
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [activeMedia]);

  // Periodically persist playback progress for Continue Watching
  useEffect(() => {
    if (!activeMedia) return;
    const interval = window.setInterval(() => {
      const v = videoRef.current;
      if (v && !v.paused && v.duration > 0) {
        window.electronAPI?.library.updateMediaProgress(
          activeMedia.id,
          v.currentTime,
          v.duration
        );
      }
    }, 4000);
    return () => window.clearInterval(interval);
  }, [activeMedia]);

  // Register virtual cursor actions for Stream Portal webview
  useEffect(() => {
    if (mode !== 'stream') {
      registerWebviewActions(null);
      return;
    }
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
  }, [mode, registerWebviewActions]);

  // Sync webview URL bar on navigation
  useEffect(() => {
    const wv = webviewRef.current;
    if (!wv || mode !== 'stream') return;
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
  }, [mode]);

  const togglePlayPause = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().catch(() => undefined);
    } else {
      v.pause();
    }
    showHudTemporarily();
  };

  const skipSeconds = (delta: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = Math.max(0, Math.min(v.duration || 0, v.currentTime + delta));
    showHudTemporarily();
  };

  const toggleFullscreen = async () => {
    const el = playerContainerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      await el.requestFullscreen();
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  const handleLoadSubtitle = async () => {
    const sub = await window.electronAPI.library.pickSubtitleFile();
    if (!sub) return;
    if (subtitleTrack?.url) URL.revokeObjectURL(subtitleTrack.url);
    const vttUrl = convertSubtitleToVttUrl(sub.content, sub.fileName);
    setSubtitleTrack({ name: sub.fileName, url: vttUrl, enabled: true });
  };

  const handleSelectAudioTrack = (trackId: string) => {
    const v = videoRef.current as unknown as {
      audioTracks?: ArrayLike<{ id: string; enabled: boolean }>;
    };
    if (v?.audioTracks) {
      for (let i = 0; i < v.audioTracks.length; i++) {
        v.audioTracks[i].enabled = (v.audioTracks[i].id || String(i)) === trackId;
      }
    }
    setAudioTracks((prev) => prev.map((t) => ({ ...t, enabled: t.id === trackId })));
  };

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

  const togglePortalFullscreen = async () => {
    const next = !portalFullscreen;
    setPortalFullscreen(next);
    await window.electronAPI.window.setFullscreen(next);
  };

  return (
    <div className="space-y-4 pb-8 h-full flex flex-col">
      {/* Mode Switcher Header */}
      {!portalFullscreen && (
        <div className="glass-panel rounded-3xl p-4 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-nav-item
              onClick={() => setMode('local')}
              className={`px-4 py-2 rounded-2xl text-xs font-bold flex items-center gap-2 transition border ${
                mode === 'local'
                  ? 'bg-cyan-500/20 border-cyan-400/50 text-white'
                  : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
              }`}
            >
              <Film className="h-4 w-4 text-cyan-400" />
              <span>Local 4K Player</span>
            </button>
            <button
              type="button"
              data-nav-item
              onClick={() => setMode('stream')}
              className={`px-4 py-2 rounded-2xl text-xs font-bold flex items-center gap-2 transition border ${
                mode === 'stream'
                  ? 'bg-violet-500/20 border-violet-400/50 text-white'
                  : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
              }`}
            >
              <Tv className="h-4 w-4 text-violet-400" />
              <span>Stream Portal</span>
            </button>
          </div>

          {mode === 'local' ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                data-nav-item
                onClick={onPickMediaFile}
                className="px-3.5 py-2 rounded-xl bg-cyan-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 hover:brightness-110 transition"
              >
                <FolderOpen className="h-3.5 w-3.5" />
                <span>Open 4K Video</span>
              </button>
              <button
                type="button"
                data-nav-item
                onClick={onScanMedia}
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white flex items-center gap-1.5 transition"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Scan Videos</span>
              </button>
            </div>
          ) : (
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
          )}
        </div>
      )}

      {/* LOCAL 4K PLAYER MODE */}
      {mode === 'local' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 flex-1 min-h-0">
          {/* Player Stage */}
          <div
            ref={playerContainerRef}
            onMouseMove={showHudTemporarily}
            onClick={showHudTemporarily}
            className="xl:col-span-8 glass-panel rounded-3xl overflow-hidden relative bg-black flex flex-col justify-center min-h-[420px]"
          >
            {activeMedia ? (
              <>
                <video
                  ref={videoRef}
                  onClick={togglePlayPause}
                  onPlay={() => {
                    setIsPlaying(true);
                    showHudTemporarily();
                  }}
                  onPause={() => {
                    setIsPlaying(false);
                    setHudVisible(true);
                  }}
                  onTimeUpdate={() => setCurrentTime(videoRef.current?.currentTime || 0)}
                  onDurationChange={() => setDuration(videoRef.current?.duration || 0)}
                  className="w-full h-full max-h-[68vh] object-contain bg-black cursor-pointer"
                  crossOrigin="anonymous"
                >
                  {subtitleTrack && subtitleTrack.enabled && (
                    <track
                      kind="subtitles"
                      label={subtitleTrack.name}
                      src={subtitleTrack.url}
                      default
                    />
                  )}
                </video>

                {/* Glassy Auto-Hiding HUD Overlay */}
                <div
                  className={`absolute inset-x-0 bottom-0 p-4 transition-opacity duration-300 ${
                    hudVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
                  }`}
                >
                  <div className="glass-panel rounded-2xl p-4 space-y-3 border border-white/15">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-white truncate">
                        {activeMedia.title}
                      </span>
                      <span className="font-mono text-slate-300 shrink-0">
                        {formatTime(currentTime)} / {formatTime(duration)}
                      </span>
                    </div>

                    {/* Seek Slider */}
                    <input
                      type="range"
                      min={0}
                      max={duration || 100}
                      step={0.5}
                      value={currentTime}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (videoRef.current) videoRef.current.currentTime = val;
                        setCurrentTime(val);
                      }}
                      className="w-full accent-cyan-400 cursor-pointer h-1.5"
                    />

                    {/* Controls Row */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => skipSeconds(-10)}
                          className="p-2 rounded-xl bg-white/5 hover:bg-white/15 text-slate-200 transition"
                          title="Rewind 10s"
                        >
                          <RotateCcw className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={togglePlayPause}
                          className="h-10 w-10 rounded-xl bg-cyan-400 text-slate-950 flex items-center justify-center hover:brightness-110 transition"
                        >
                          {isPlaying ? (
                            <Pause className="h-4.5 w-4.5 fill-current" />
                          ) : (
                            <Play className="h-4.5 w-4.5 fill-current ml-0.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => skipSeconds(10)}
                          className="p-2 rounded-xl bg-white/5 hover:bg-white/15 text-slate-200 transition"
                          title="Forward 10s"
                        >
                          <RotateCw className="h-4 w-4" />
                        </button>

                        {/* Volume */}
                        <div className="flex items-center gap-1.5 ml-2">
                          <button
                            type="button"
                            onClick={() => {
                              const nextMuted = !muted;
                              setMuted(nextMuted);
                              if (videoRef.current) videoRef.current.muted = nextMuted;
                            }}
                            className="p-2 rounded-xl bg-white/5 hover:bg-white/15 text-slate-200"
                          >
                            {muted || volume === 0 ? (
                              <VolumeX className="h-4 w-4 text-rose-400" />
                            ) : (
                              <Volume2 className="h-4 w-4" />
                            )}
                          </button>
                          <input
                            type="range"
                            min={0}
                            max={1}
                            step={0.05}
                            value={muted ? 0 : volume}
                            onChange={(e) => {
                              const v = Number(e.target.value);
                              setVolume(v);
                              setMuted(v === 0);
                              if (videoRef.current) {
                                videoRef.current.volume = v;
                                videoRef.current.muted = v === 0;
                              }
                            }}
                            className="w-20 accent-cyan-400 cursor-pointer"
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {/* Audio Track Selector */}
                        {audioTracks.length > 0 && (
                          <div className="flex items-center gap-1 bg-white/5 rounded-xl px-2 py-1 border border-white/10">
                            <AudioLines className="h-3.5 w-3.5 text-violet-300" />
                            <select
                              value={audioTracks.find((t) => t.enabled)?.id || audioTracks[0]?.id}
                              onChange={(e) => handleSelectAudioTrack(e.target.value)}
                              className="bg-transparent text-[11px] text-slate-200 focus:outline-none"
                            >
                              {audioTracks.map((t) => (
                                <option key={t.id} value={t.id} className="bg-slate-900">
                                  {t.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}

                        {/* Speed */}
                        <select
                          value={playbackRate}
                          onChange={(e) => {
                            const r = Number(e.target.value);
                            setPlaybackRate(r);
                            if (videoRef.current) videoRef.current.playbackRate = r;
                          }}
                          className="bg-white/5 border border-white/10 rounded-xl px-2 py-1 text-[11px] text-slate-200 focus:outline-none"
                        >
                          {[0.5, 1, 1.25, 1.5, 2].map((r) => (
                            <option key={r} value={r} className="bg-slate-900">
                              {r}x
                            </option>
                          ))}
                        </select>

                        {/* Subtitles */}
                        <button
                          type="button"
                          onClick={handleLoadSubtitle}
                          title="Load .srt or .vtt subtitle track"
                          className="px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-[11px] text-slate-200 flex items-center gap-1"
                        >
                          <Captions className="h-3.5 w-3.5 text-cyan-300" />
                          <span>{subtitleTrack ? 'Change Sub' : 'Load Sub'}</span>
                        </button>

                        {subtitleTrack && (
                          <button
                            type="button"
                            onClick={() =>
                              setSubtitleTrack((s) => (s ? { ...s, enabled: !s.enabled } : null))
                            }
                            className={`px-2 py-1.5 rounded-xl text-[11px] font-semibold border ${
                              subtitleTrack.enabled
                                ? 'bg-cyan-500/20 border-cyan-400/40 text-cyan-200'
                                : 'bg-white/5 border-white/10 text-slate-400'
                            }`}
                          >
                            CC {subtitleTrack.enabled ? 'ON' : 'OFF'}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={toggleFullscreen}
                          className="p-2 rounded-xl bg-white/5 hover:bg-white/15 text-slate-200"
                          title="Toggle Fullscreen"
                        >
                          {isFullscreen ? (
                            <Minimize2 className="h-4 w-4" />
                          ) : (
                            <Maximize2 className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="p-10 text-center space-y-3">
                <Film className="h-12 w-12 text-cyan-400/60 mx-auto" />
                <h3 className="text-lg font-bold text-white">4K Hardware Video Stage</h3>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  Select any local video from your library on the right, or click{' '}
                  <strong>Open 4K Video</strong> to stream .mkv, .mp4, .webm, .avi, or .m3u8 files
                  with subtitle &amp; audio track support.
                </p>
              </div>
            )}
          </div>

          {/* Media Library Queue */}
          <div className="xl:col-span-4 glass-panel rounded-3xl p-4 flex flex-col min-h-[300px] max-h-[68vh]">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-white">Local Media Library ({media.length})</h3>
            </div>
            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {media.length > 0 ? (
                media.map((item) => {
                  const selected = activeMedia?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-nav-item
                      onClick={() => onSelectMedia(item)}
                      className={`w-full text-left p-3 rounded-2xl border transition flex items-center justify-between gap-3 ${
                        selected
                          ? 'bg-cyan-500/20 border-cyan-400/50 text-white'
                          : 'bg-white/5 border-white/5 hover:border-white/20 text-slate-300'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">{item.title}</div>
                        <div className="text-[10px] font-mono text-slate-400 mt-0.5 uppercase">
                          {item.extension.replace('.', '')}
                          {item.resumePositionSeconds > 0
                            ? ` · Resume ${formatTime(item.resumePositionSeconds)}`
                            : ''}
                        </div>
                      </div>
                      <Play className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
                    </button>
                  );
                })
              ) : (
                <div className="text-xs text-slate-400 p-4 text-center">
                  No videos found in configured media folders. Click <strong>Open 4K Video</strong>{' '}
                  or <strong>Scan Videos</strong>.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* BROWSER-BASED STREAM PORTAL MODE */}
      {mode === 'stream' && (
        <div
          className={`flex flex-col gap-3 flex-1 min-h-0 ${
            portalFullscreen ? 'fixed inset-0 z-50 bg-[#050811] p-3' : ''
          }`}
        >
          {/* Quick-Bookmark Tiles */}
          {!portalFullscreen && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1 shrink-0">
              {bookmarks.map((bm) => (
                <div
                  key={bm.id}
                  className="group relative glass-pill rounded-2xl px-3.5 py-2 flex items-center gap-2 shrink-0 hover:border-cyan-400/50 transition"
                >
                  <button
                    type="button"
                    data-nav-item
                    onClick={() => navigatePortal(bm.url)}
                    className="flex items-center gap-2 text-xs font-semibold text-white"
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: bm.accentColor }}
                    />
                    <span>{bm.name}</span>
                    <span className="text-[10px] text-slate-400 font-normal">
                      {bm.category}
                    </span>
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
          )}

          {showAddBookmark && !portalFullscreen && (
            <form
              onSubmit={handleAddBookmark}
              className="glass-panel rounded-2xl p-3 flex flex-wrap items-center gap-2 shrink-0"
            >
              <input
                type="text"
                placeholder="Portal Name (e.g. Jellyfin)"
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
                Save Tile
              </button>
            </form>
          )}

          {/* Embedded Browser Address & Nav Controls */}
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
              onClick={togglePortalFullscreen}
              className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white flex items-center gap-1.5"
              title="Toggle Native Stream Fullscreen"
            >
              {portalFullscreen ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5" />
                  <span>Exit Fullscreen</span>
                </>
              ) : (
                <>
                  <Maximize2 className="h-3.5 w-3.5" />
                  <span>Fullscreen</span>
                </>
              )}
            </button>
          </div>

          {/* Sandboxed Webview Container */}
          <div className="glass-panel rounded-3xl overflow-hidden flex-1 min-h-[400px] border border-white/10 bg-black">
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
      )}
    </div>
  );
};
