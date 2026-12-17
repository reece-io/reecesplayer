import React, { useCallback, useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  AlertTriangle,
  AudioLines,
  Captions,
  Download,
  ExternalLink,
  Film,
  FolderOpen,
  Globe,
  Keyboard,
  Maximize2,
  Minimize2,
  MousePointerClick,
  Pause,
  Play,
  Ratio,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Settings,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { MediaFile, MediaProbeInfo, MediaWebSiteSettings, NavTab } from '@shared/types';
import { convertSubtitleToVttUrl } from '../utils/srtToVtt';
import { uiAudio } from '../utils/uiAudio';
import { createWebviewMouseActions, WebviewMouseActions } from '../utils/webviewMouse';
import { AnimatedHeading } from '../components/AnimatedHeading';
import { CrossfadeIcon } from '../components/CrossfadeIcon';
import { HoldConfirmButton } from '../components/HoldConfirmButton';
import { XboxButtonGlyph } from '../components/XboxButtonGlyph';
import type { WebviewElement } from './StreamPortalPage';

const SMART_TV_USER_AGENT =
  'Mozilla/5.0 (SMART-TV; Linux; Tizen 7.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 TV Safari/537.36';
const DESKTOP_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';

function normalizeMediaWebUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

type AspectMode = 'contain' | 'cover' | '16/9' | '21/9' | '4/3';
type MediaViewMode = 'local' | 'web';

interface MediaPlayerPageProps {
  media: MediaFile[];
  activeMedia: MediaFile | null;
  mediaWebSite: MediaWebSiteSettings;
  webviewPartition?: string;
  isFullscreen: boolean;
  preferExternalMpv: boolean;
  virtualCursorEnabled: boolean;
  reduceMotion?: boolean;
  onSelectMedia: (item: MediaFile | null) => void;
  onScanMedia: () => Promise<void>;
  onPickMediaFile: () => Promise<void>;
  onClearMedia: () => Promise<void>;
  onToggleFullscreen: (force?: boolean) => Promise<void>;
  onOpenGuideMenu?: () => void;
  onOpenWebviewKeyboard?: (wv: WebviewElement | null, label?: string) => void;
  registerWebviewElement?: (getter: (() => WebviewElement | null) | null) => void;
  onToggleVirtualCursor: () => void;
  onOpenMediaSettings: () => void;
  onNavigate: (tab: NavTab) => void;
  onPlayingStateChange: (playing: boolean) => void;
  onWebMediaActiveChange?: (active: boolean) => void;
  registerBackHandler?: (handler: (() => boolean) | null) => void;
  registerWebviewActions?: (actions: WebviewMouseActions | null) => void;
  onShowToast?: (type: 'info' | 'error', message: string) => void;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const MediaPlayerPage: React.FC<MediaPlayerPageProps> = ({
  media,
  activeMedia,
  mediaWebSite,
  webviewPartition = 'persist:streamportal',
  isFullscreen,
  preferExternalMpv,
  virtualCursorEnabled,
  reduceMotion = false,
  onSelectMedia,
  onScanMedia,
  onPickMediaFile,
  onClearMedia,
  onToggleFullscreen,
  onOpenGuideMenu,
  onOpenWebviewKeyboard,
  registerWebviewElement,
  onToggleVirtualCursor,
  onOpenMediaSettings,
  onNavigate,
  onPlayingStateChange,
  onWebMediaActiveChange,
  registerBackHandler,
  registerWebviewActions,
  onShowToast,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const webviewRef = useRef<WebviewElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const hudTimeoutRef = useRef<number | null>(null);
  const webFsHudTimerRef = useRef<number | null>(null);
  const thumbTimerRef = useRef<number | null>(null);
  const subtitleUrlRef = useRef<string | null>(null);
  const playbackRateRef = useRef<number>(1);
  const volumeRef = useRef<number>(0.9);
  const mutedRef = useRef<boolean>(false);

  const [viewMode, setViewMode] = useState<MediaViewMode>('local');
  const [webFsHudVisible, setWebFsHudVisible] = useState(true);
  const normalizedWebUrl = normalizeMediaWebUrl(mediaWebSite.url || '');
  const webSiteLabel = mediaWebSite.title?.trim() || 'Web Media';

  const [probe, setProbe] = useState<MediaProbeInfo | null>(null);
  const [selectedAudioStream, setSelectedAudioStream] = useState<number>(0);
  const [transcodeOffset, setTranscodeOffset] = useState<number>(0);
  const [isTranscodedStream, setIsTranscodedStream] = useState<boolean>(false);
  const [launchedExternally, setLaunchedExternally] = useState<boolean>(false);
  const [mpvNotice, setMpvNotice] = useState<{
    type: 'info' | 'warn';
    text: string;
    missingMpv?: boolean;
  } | null>(null);
  const [forceInlineForId, setForceInlineForId] = useState<string | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.9);
  const [muted, setMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [aspectMode, setAspectMode] = useState<AspectMode>('contain');
  const [hudVisible, setHudVisible] = useState(true);

  const [subtitleTrack, setSubtitleTrack] = useState<{
    name: string;
    url: string;
    enabled: boolean;
  } | null>(null);
  const [selectedSubKey, setSelectedSubKey] = useState<string>('off');

  const [hoverSeek, setHoverSeek] = useState<{
    seconds: number;
    leftPct: number;
    thumb: string | null;
  } | null>(null);

  playbackRateRef.current = playbackRate;
  volumeRef.current = volume;
  mutedRef.current = muted;

  const applyPlayerSettingsToVideo = useCallback((video: HTMLVideoElement | null) => {
    if (!video) return;
    video.defaultPlaybackRate = playbackRateRef.current;
    video.playbackRate = playbackRateRef.current;
    video.volume = volumeRef.current;
    video.muted = mutedRef.current;
  }, []);

  const clearSubtitleTrack = useCallback(() => {
    if (subtitleUrlRef.current) {
      URL.revokeObjectURL(subtitleUrlRef.current);
      subtitleUrlRef.current = null;
    }
    setSubtitleTrack(null);
    setSelectedSubKey('off');
  }, []);

  const handleCleanQueue = useCallback(async () => {
    if (hudTimeoutRef.current) {
      window.clearTimeout(hudTimeoutRef.current);
      hudTimeoutRef.current = null;
    }
    if (thumbTimerRef.current) {
      window.clearTimeout(thumbTimerRef.current);
      thumbTimerRef.current = null;
    }
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }
    const video = videoRef.current;
    if (video) {
      video.pause();
      video.removeAttribute('src');
      video.load();
    }
    clearSubtitleTrack();
    setIsPlaying(false);
    setProbe(null);
    setCurrentTime(0);
    setDuration(0);
    setTranscodeOffset(0);
    setIsTranscodedStream(false);
    setLaunchedExternally(false);
    setMpvNotice(null);
    setForceInlineForId(null);
    setHoverSeek(null);
    setHudVisible(true);
    onPlayingStateChange(false);
    await onClearMedia();
  }, [clearSubtitleTrack, onClearMedia, onPlayingStateChange]);

  useEffect(() => {
    return () => {
      if (subtitleUrlRef.current) {
        URL.revokeObjectURL(subtitleUrlRef.current);
        subtitleUrlRef.current = null;
      }
      if (hudTimeoutRef.current) window.clearTimeout(hudTimeoutRef.current);
      if (thumbTimerRef.current) window.clearTimeout(thumbTimerRef.current);
    };
  }, []);

  const showHudTemporarily = useCallback(() => {
    setHudVisible(true);
    if (hudTimeoutRef.current) window.clearTimeout(hudTimeoutRef.current);
    hudTimeoutRef.current = window.setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused) {
        setHudVisible(false);
      }
    }, 3000);
  }, []);

  useEffect(() => {
    if (mediaWebSite.enabled === false && viewMode === 'web') {
      setViewMode('local');
    }
  }, [mediaWebSite.enabled, viewMode]);

  // Duck console music ONLY when Dedicated Web Media <webview> is actively playing audio/video
  useEffect(() => {
    const webActive = viewMode === 'web' && Boolean(normalizedWebUrl);
    if (!webActive) {
      onWebMediaActiveChange?.(false);
      return;
    }

    if (videoRef.current && !videoRef.current.paused) {
      videoRef.current.pause();
    }

    const wv = webviewRef.current;
    if (!wv) {
      onWebMediaActiveChange?.(false);
      return;
    }

    const handleMediaStart = () => onWebMediaActiveChange?.(true);
    const handleMediaStop = () => onWebMediaActiveChange?.(false);

    wv.addEventListener('media-started-playing', handleMediaStart);
    wv.addEventListener('media-paused', handleMediaStop);
    wv.addEventListener('did-start-loading', handleMediaStop);
    wv.addEventListener('crashed', handleMediaStop);
    onWebMediaActiveChange?.(false);

    return () => {
      wv.removeEventListener('media-started-playing', handleMediaStart);
      wv.removeEventListener('media-paused', handleMediaStop);
      wv.removeEventListener('did-start-loading', handleMediaStop);
      wv.removeEventListener('crashed', handleMediaStop);
      onWebMediaActiveChange?.(false);
    };
  }, [mediaWebSite.preferTvUserAgent, normalizedWebUrl, onWebMediaActiveChange, viewMode]);

  // Register real-OS-mouse virtual cursor actions + webview keyboard target for Dedicated Web Media <webview>
  useEffect(() => {
    if (!registerWebviewActions || viewMode !== 'web' || !normalizedWebUrl) {
      registerWebviewElement?.(null);
      return;
    }
    registerWebviewActions(createWebviewMouseActions(() => webviewRef.current));
    registerWebviewElement?.(() => webviewRef.current);
    return () => {
      registerWebviewActions(null);
      registerWebviewElement?.(null);
    };
  }, [normalizedWebUrl, registerWebviewActions, registerWebviewElement, viewMode]);

  const pingWebFsHud = useCallback(() => {
    setWebFsHudVisible(true);
    if (webFsHudTimerRef.current) window.clearTimeout(webFsHudTimerRef.current);
    webFsHudTimerRef.current = window.setTimeout(() => {
      setWebFsHudVisible(false);
    }, 2800);
  }, []);

  useEffect(() => {
    if (isFullscreen && viewMode === 'web') pingWebFsHud();
    return () => {
      if (webFsHudTimerRef.current) window.clearTimeout(webFsHudTimerRef.current);
    };
  }, [isFullscreen, pingWebFsHud, viewMode]);

  // Locked: Pressing B while in Media Player fullscreen NEVER exits fullscreen (exit via Xbox Guide Menu only)
  useEffect(() => {
    if (!registerBackHandler) return;
    registerBackHandler(() => {
      if (isFullscreen) {
        if (viewMode === 'web' && webviewRef.current?.canGoBack?.()) {
          uiAudio.playBack();
          webviewRef.current.goBack();
        }
        return true;
      }
      return false;
    });
    return () => registerBackHandler(null);
  }, [isFullscreen, registerBackHandler, viewMode]);

  useEffect(() => {
    onPlayingStateChange(Boolean(activeMedia) && (isPlaying || launchedExternally));
    return () => {
      onPlayingStateChange(false);
    };
  }, [activeMedia, isPlaying, launchedExternally, onPlayingStateChange]);

  const loadVideoSource = useCallback(
    async (item: MediaFile, audioStreamIdx: number, startAtSec: number, probed: MediaProbeInfo) => {
      const video = videoRef.current;
      if (!video) return;

      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }

      const useFfmpeg = probed.needsTranscode && probed.hasFfmpeg;
      setIsTranscodedStream(useFfmpeg);
      setTranscodeOffset(useFfmpeg ? startAtSec : 0);
      setLaunchedExternally(false);

      if (useFfmpeg) {
        const streamUrl = await window.electronAPI.mediaEngine.getStreamUrl(
          item.filePath,
          audioStreamIdx,
          startAtSec
        );
        uiAudio.setDuckReason('media', true);
        onPlayingStateChange(true);
        video.src = streamUrl;
        applyPlayerSettingsToVideo(video);
        video.play().catch(() => undefined);
      } else {
        uiAudio.setDuckReason('media', true);
        onPlayingStateChange(true);
        const srcUrl = item.filePath.startsWith('http')
          ? item.filePath
          : `local-media://file?path=${encodeURIComponent(item.filePath)}`;
        if (item.extension === '.m3u8' && Hls.isSupported()) {
          const hls = new Hls();
          hls.loadSource(srcUrl);
          hls.attachMedia(video);
          hlsRef.current = hls;
        } else {
          video.src = srcUrl;
        }
        applyPlayerSettingsToVideo(video);
      }
    },
    [applyPlayerSettingsToVideo, onPlayingStateChange]
  );

  // Reset per-media state when switching to a different media item
  useEffect(() => {
    clearSubtitleTrack();
    setHoverSeek(null);
    setCurrentTime(0);
    setTranscodeOffset(0);
    setIsTranscodedStream(false);
    setIsPlaying(false);
    setLaunchedExternally(false);
    setMpvNotice(null);
    setForceInlineForId(null);
  }, [activeMedia?.id, activeMedia?.filePath, clearSubtitleTrack]);

  // Probe and start media whenever activeMedia changes (or when user forces inline playback)
  useEffect(() => {
    let cancelled = false;
    if (!activeMedia) {
      setProbe(null);
      setIsPlaying(false);
      setLaunchedExternally(false);
      return;
    }

    (async () => {
      uiAudio.setDuckReason('media', true);
      onPlayingStateChange(true);
      const info = await window.electronAPI.mediaEngine.probe(activeMedia.filePath);
      if (cancelled) return;
      setProbe(info);
      const defaultAudio = info.audioTracks[0]?.streamIndex ?? 1;
      setSelectedAudioStream(defaultAudio);
      setDuration(info.durationSeconds || activeMedia.durationSeconds || 0);

      const resumePos =
        activeMedia.resumePositionSeconds > 3 &&
        (info.durationSeconds === 0 || activeMedia.resumePositionSeconds < info.durationSeconds - 5)
          ? activeMedia.resumePositionSeconds
          : 0;

      const isLocalFile = !/^https?:\/\//i.test(activeMedia.filePath);
      const shouldTryExternalMpv =
        preferExternalMpv && isLocalFile && forceInlineForId !== activeMedia.id;

      if (shouldTryExternalMpv) {
        if (info.hasMpv) {
          const res = await window.electronAPI.mediaEngine.launchMpvExternal(
            activeMedia.filePath,
            resumePos
          );
          if (cancelled) return;
          if (res.success) {
            const v = videoRef.current;
            if (v) {
              v.pause();
              v.removeAttribute('src');
              v.load();
            }
            setIsPlaying(false);
            setLaunchedExternally(true);
            setMpvNotice({ type: 'info', text: res.message });
            onShowToast?.('info', res.message);
            return;
          }
          const fallbackMsg = `${res.message} Falling back to the built-in player.`;
          setMpvNotice({ type: 'warn', text: fallbackMsg });
          onShowToast?.('error', fallbackMsg);
        } else {
          const missingMsg =
            'Prefer External mpv is enabled, but portable mpv is not installed. Playing in the built-in player instead.';
          setMpvNotice({ type: 'warn', text: missingMsg, missingMpv: true });
          onShowToast?.('info', missingMsg);
        }
      }

      await loadVideoSource(activeMedia, defaultAudio, resumePos, info);
    })();

    return () => {
      cancelled = true;
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [activeMedia, forceInlineForId, loadVideoSource, onShowToast, preferExternalMpv]);

  // Set resume position & re-apply playback rate once metadata loads
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !activeMedia) return;
    const onMeta = () => {
      applyPlayerSettingsToVideo(video);
      if (!isTranscodedStream) {
        const dur = video.duration || probe?.durationSeconds || 0;
        if (dur > 0) setDuration(dur);
        if (
          activeMedia.resumePositionSeconds > 3 &&
          activeMedia.resumePositionSeconds < (dur || Infinity) - 5
        ) {
          video.currentTime = activeMedia.resumePositionSeconds;
        }
      }
      video.play().catch(() => undefined);
    };
    const onLoadedData = () => {
      applyPlayerSettingsToVideo(video);
    };
    video.addEventListener('loadedmetadata', onMeta);
    video.addEventListener('loadeddata', onLoadedData);
    return () => {
      video.removeEventListener('loadedmetadata', onMeta);
      video.removeEventListener('loadeddata', onLoadedData);
    };
  }, [activeMedia, applyPlayerSettingsToVideo, isTranscodedStream, probe]);

  // Persist Continue Watching position
  useEffect(() => {
    if (!activeMedia || launchedExternally) return;
    const interval = window.setInterval(() => {
      const v = videoRef.current;
      if (v && !v.paused) {
        const pos = isTranscodedStream ? transcodeOffset + v.currentTime : v.currentTime;
        const dur = duration || v.duration || 0;
        if (dur > 0) {
          window.electronAPI?.library.updateMediaProgress(activeMedia.id, pos, dur);
        }
      }
    }, 4000);
    return () => window.clearInterval(interval);
  }, [activeMedia, duration, isTranscodedStream, launchedExternally, transcodeOffset]);

  const effectiveTime = isTranscodedStream ? transcodeOffset + currentTime : currentTime;

  const togglePlayPause = useCallback(() => {
    const v = videoRef.current;
    if (!v || launchedExternally) return;
    if (v.paused) {
      applyPlayerSettingsToVideo(v);
      v.play().catch(() => undefined);
    } else {
      v.pause();
    }
    showHudTemporarily();
  }, [applyPlayerSettingsToVideo, launchedExternally, showHudTemporarily]);

  const seekTo = useCallback(
    async (targetSec: number) => {
      const v = videoRef.current;
      const videoDur = v && Number.isFinite(v.duration) && v.duration > 0 ? v.duration : 0;
      const maxDuration = duration > 0 ? duration : videoDur;
      const clamped =
        maxDuration > 0 ? Math.max(0, Math.min(maxDuration, targetSec)) : Math.max(0, targetSec);

      if (isTranscodedStream && activeMedia && probe) {
        await loadVideoSource(activeMedia, selectedAudioStream, clamped, probe);
      } else if (v) {
        v.currentTime = clamped;
      }
      setCurrentTime(isTranscodedStream ? 0 : clamped);
      showHudTemporarily();
    },
    [activeMedia, duration, isTranscodedStream, loadVideoSource, probe, selectedAudioStream, showHudTemporarily]
  );

  // Stable refs for keyboard shortcuts so the keydown listener is registered once
  const shortcutStateRef = useRef({
    hasActiveVideo: false,
    effectiveTime: 0,
    togglePlayPause,
    seekTo,
  });
  shortcutStateRef.current = {
    hasActiveVideo: Boolean(activeMedia) && !launchedExternally,
    effectiveTime,
    togglePlayPause,
    seekTo,
  };

  // Keyboard shortcuts inside Media Player (Space = Play/Pause, Left/Right = +/-10s)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const state = shortcutStateRef.current;
      if (!state.hasActiveVideo) return;
      if (e.altKey || e.ctrlKey || e.metaKey) return;

      const tag = document.activeElement?.tagName.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || tag === 'webview') return;

      if (e.code === 'Space') {
        e.preventDefault();
        e.stopPropagation();
        state.togglePlayPause();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        e.stopPropagation();
        void state.seekTo(state.effectiveTime - 10);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        e.stopPropagation();
        void state.seekTo(state.effectiveTime + 10);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);

  const handleAudioTrackSwitch = async (streamIdx: number) => {
    setSelectedAudioStream(streamIdx);
    if (!activeMedia || !probe) return;
    if (probe.hasFfmpeg) {
      await loadVideoSource(activeMedia, streamIdx, effectiveTime, { ...probe, needsTranscode: true });
    } else {
      const v = videoRef.current as unknown as {
        audioTracks?: ArrayLike<{ enabled: boolean }>;
      };
      if (v?.audioTracks) {
        for (let i = 0; i < v.audioTracks.length; i++) {
          v.audioTracks[i].enabled = i === streamIdx;
        }
      }
    }
  };

  const handleSubtitleChange = async (key: string) => {
    if (key === 'off') {
      setSelectedSubKey('off');
      setSubtitleTrack((s) => (s ? { ...s, enabled: false } : null));
      return;
    }
    if (key === 'external') {
      const sub = await window.electronAPI.library.pickSubtitleFile();
      if (!sub) return;
      if (subtitleUrlRef.current) URL.revokeObjectURL(subtitleUrlRef.current);
      const vttUrl = convertSubtitleToVttUrl(sub.content, sub.fileName);
      subtitleUrlRef.current = vttUrl;
      setSelectedSubKey('external:loaded');
      setSubtitleTrack({ name: sub.fileName, url: vttUrl, enabled: true });
      return;
    }
    if (key === 'external:loaded') {
      setSelectedSubKey('external:loaded');
      setSubtitleTrack((s) => (s ? { ...s, enabled: true } : null));
      return;
    }
    if (key.startsWith('emb:') && activeMedia) {
      const streamIdx = parseInt(key.slice(4), 10);
      const vtt = await window.electronAPI.mediaEngine.extractSubtitleVtt(
        activeMedia.filePath,
        streamIdx
      );
      if (vtt) {
        if (subtitleUrlRef.current) URL.revokeObjectURL(subtitleUrlRef.current);
        const blob = new Blob([vtt], { type: 'text/vtt' });
        const url = URL.createObjectURL(blob);
        subtitleUrlRef.current = url;
        setSelectedSubKey(key);
        setSubtitleTrack({
          name: `Embedded #${streamIdx}`,
          url,
          enabled: true,
        });
      }
    }
  };

  const handleSeekHover = (e: React.MouseEvent<HTMLInputElement>) => {
    if (!activeMedia || !duration || !probe?.hasFfmpeg) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const sec = Math.floor(pct * duration);
    setHoverSeek((prev) => ({
      seconds: sec,
      leftPct: pct * 100,
      thumb: prev?.thumb ?? null,
    }));

    if (thumbTimerRef.current) window.clearTimeout(thumbTimerRef.current);
    thumbTimerRef.current = window.setTimeout(async () => {
      const thumb = await window.electronAPI.mediaEngine.getThumbnailAt(activeMedia.filePath, sec);
      if (thumb) {
        setHoverSeek((prev) => (prev ? { ...prev, thumb } : null));
      }
    }, 180);
  };

  const videoAspectClass =
    aspectMode === 'cover'
      ? 'object-cover w-full h-full'
      : aspectMode === 'contain'
      ? 'object-contain w-full h-full'
      : 'object-fill w-full h-full';

  const aspectContainerStyle: React.CSSProperties | undefined =
    aspectMode === '16/9'
      ? { aspectRatio: '16 / 9', maxHeight: '100%', maxWidth: '100%' }
      : aspectMode === '21/9'
      ? { aspectRatio: '21 / 9', maxHeight: '100%', maxWidth: '100%' }
      : aspectMode === '4/3'
      ? { aspectRatio: '4 / 3', maxHeight: '100%', maxWidth: '100%' }
      : undefined;

  return (
    <div
      onMouseMove={isFullscreen && viewMode === 'web' ? pingWebFsHud : undefined}
      className={`flex flex-col gap-4 ${isFullscreen ? 'h-screen w-screen bg-black' : 'h-full pb-6'}`}
    >
      {/* Sticky Top Action Toolbar (Hidden in Fullscreen) */}
      {!isFullscreen && (
        <div className="console-sticky-bar rounded-[26px] px-6 py-4 flex flex-wrap items-center justify-between gap-4 shrink-0">
          <div className="flex flex-wrap items-center gap-4 min-w-0">
            <AnimatedHeading
              as="h1"
              size="app"
              title={viewMode === 'web' ? webSiteLabel : '4K Media Player'}
              icon={
                viewMode === 'web' ? (
                  <Globe className="h-7 w-7 text-slate-200" />
                ) : (
                  <Film className="h-7 w-7 text-slate-200" />
                )
              }
              reduceMotion={reduceMotion}
              subtitle={
                viewMode === 'web'
                  ? 'Dedicated Built-in Web Media App · Borderless & Ad-Shield Protected'
                  : `Universal 4K Local Engine · MKV, MP4, AVI, MOV, WMV, FLV, WebM, TS${
                      probe && activeMedia
                        ? ` · ${probe.videoCodec.toUpperCase()} ${probe.width}x${probe.height}`
                        : ''
                    }`
              }
            />

            {/* Console-Native Mode Switcher: Local 4K Library vs Dedicated Web Media */}
            {mediaWebSite.enabled !== false && (
              <div className="glass-pill rounded-2xl p-1 flex items-center gap-1 border border-white/14 shrink-0">
                <button
                  type="button"
                  data-nav-item
                  onClick={() => {
                    uiAudio.playNavHorizontal();
                    setViewMode('local');
                  }}
                  className={`console-btn px-4 py-2 rounded-xl text-xs lg:text-sm font-extrabold flex items-center gap-2 ${
                    viewMode === 'local'
                      ? 'bg-[#F8FAFC] text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Film className="h-4 w-4" />
                  <span>Local 4K Library</span>
                </button>
                <button
                  type="button"
                  data-nav-item
                  onClick={() => {
                    uiAudio.playNavHorizontal();
                    setViewMode('web');
                  }}
                  className={`console-btn px-4 py-2 rounded-xl text-xs lg:text-sm font-extrabold flex items-center gap-2 ${
                    viewMode === 'web'
                      ? 'bg-[#F8FAFC] text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Globe className="h-4 w-4" />
                  <span>{webSiteLabel}</span>
                </button>
              </div>
            )}
          </div>

          {viewMode === 'local' ? (
            <div className="flex flex-wrap items-center gap-3">
              {activeMedia && probe?.hasMpv && (
                <button
                  type="button"
                  data-nav-item
                  onClick={() => {
                    uiAudio.playConfirm();
                    uiAudio.setDuckReason('media', true);
                    void window.electronAPI.mediaEngine
                      .launchMpvExternal(activeMedia.filePath, effectiveTime)
                      .then((res) => {
                        if (res.success) {
                          const v = videoRef.current;
                          if (v) v.pause();
                          setIsPlaying(false);
                          setLaunchedExternally(true);
                          onPlayingStateChange(true);
                          onShowToast?.('info', res.message);
                        } else {
                          onShowToast?.('error', res.message);
                        }
                      });
                  }}
                  className="console-btn glass-pill px-5 py-2.5 rounded-2xl text-sm lg:text-base font-bold text-slate-100 flex items-center gap-2 hover:border-white/25"
                >
                  <ExternalLink className="h-4 w-4 text-slate-300" />
                  <span>Native mpv HDR</span>
                </button>
              )}

              <button
                type="button"
                data-nav-item
                onClick={() => {
                  uiAudio.playConfirm();
                  onPickMediaFile();
                }}
                className="console-btn px-6 py-2.5 rounded-2xl bg-[#F4F7FB] hover:bg-white text-slate-950 text-sm lg:text-base font-extrabold flex items-center gap-2"
              >
                <FolderOpen className="h-4.5 w-4.5" />
                <span>Open Video</span>
              </button>

              <button
                type="button"
                data-nav-item
                onClick={() => {
                  uiAudio.playConfirm();
                  void onScanMedia();
                }}
                className="console-btn glass-pill px-5 py-2.5 rounded-2xl hover:border-white/25 text-sm lg:text-base font-bold text-[#F4F7FB] flex items-center gap-2"
              >
                <RefreshCw className="h-4 w-4 text-slate-300" />
                <span>Scan Library</span>
              </button>

              <HoldConfirmButton
                label="Clean"
                holdLabel="Hold to Clear Media Queue"
                variant="danger"
                disabled={media.length === 0 && !activeMedia}
                reduceMotion={reduceMotion}
                icon={<Trash2 className="h-4 w-4 text-rose-300" />}
                onConfirm={handleCleanQueue}
              />
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                data-nav-item
                onClick={() => {
                  uiAudio.playMenuOpen();
                  onOpenWebviewKeyboard?.(webviewRef.current, webSiteLabel);
                }}
                className="console-btn glass-pill px-4 py-2.5 rounded-2xl text-xs lg:text-sm font-bold text-slate-200 hover:border-white/25 flex items-center gap-2"
              >
                <Keyboard className="h-4 w-4" />
                <span>Keyboard</span>
              </button>

              <button
                type="button"
                data-nav-item
                onClick={() => {
                  uiAudio.playNavHorizontal();
                  onToggleVirtualCursor();
                }}
                className={`console-btn px-4 py-2.5 rounded-2xl text-xs lg:text-sm font-bold border flex items-center gap-2 ${
                  virtualCursorEnabled
                    ? 'bg-[#F8FAFC] border-white text-slate-950'
                    : 'glass-pill text-slate-200 hover:border-white/25'
                }`}
              >
                <MousePointerClick className="h-4 w-4" />
                <span>Virtual Cursor</span>
              </button>

              {normalizedWebUrl && (
                <button
                  type="button"
                  data-nav-item
                  onClick={() => {
                    uiAudio.playTabSwitch();
                    void onToggleFullscreen(true);
                  }}
                  className="console-btn px-5 py-2.5 rounded-2xl bg-[#F8FAFC] hover:bg-white text-slate-950 text-xs lg:text-sm font-extrabold flex items-center gap-2"
                >
                  <Maximize2 className="h-4 w-4" />
                  <span>Fullscreen</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Dedicated Browser-Free Web Media Section */}
      {viewMode === 'web' ? (
        normalizedWebUrl ? (
          <div
            className={
              isFullscreen
                ? 'relative w-full h-full bg-black'
                : 'glass-panel rounded-[26px] overflow-hidden flex-1 min-h-[460px] border border-white/12 bg-black relative'
            }
          >
            {isFullscreen && (
              <div
                onMouseEnter={() => setWebFsHudVisible(true)}
                className={`fixed top-3 right-4 z-50 transition-opacity duration-300 ${
                  webFsHudVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
                }`}
              >
                <div className="glass-panel rounded-full px-3.5 py-2 flex items-center gap-2 border border-white/20 shadow-2xl">
                  <button
                    type="button"
                    data-nav-item
                    onClick={() => {
                      uiAudio.playMenuOpen();
                      onOpenWebviewKeyboard?.(webviewRef.current, webSiteLabel);
                    }}
                    className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 text-xs font-bold flex items-center gap-1.5"
                  >
                    <Keyboard className="h-3.5 w-3.5" />
                    <span>Keyboard</span>
                  </button>
                  <button
                    type="button"
                    data-nav-item
                    onClick={onToggleVirtualCursor}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 ${
                      virtualCursorEnabled
                        ? 'bg-[#F8FAFC] text-slate-950'
                        : 'bg-white/10 text-slate-200'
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

            <webview
              key={`${webviewPartition}:${normalizedWebUrl}:${mediaWebSite.preferTvUserAgent ? 'tv' : 'desktop'}`}
              ref={(el) => {
                webviewRef.current = el as WebviewElement | null;
              }}
              src={normalizedWebUrl}
              useragent={
                mediaWebSite.preferTvUserAgent ? SMART_TV_USER_AGENT : DESKTOP_USER_AGENT
              }
              partition={webviewPartition}
              allowpopups={true}
              className="w-full h-full"
            />
          </div>
        ) : (
          <div className="glass-panel rounded-[28px] p-10 lg:p-14 flex-1 flex flex-col items-center justify-center text-center gap-5">
            <div className="h-16 w-16 rounded-2xl bg-white/[0.08] border border-white/15 flex items-center justify-center text-slate-200">
              <Globe className="h-8 w-8" />
            </div>
            <div className="space-y-2 max-w-xl">
              <h2 className="text-2xl lg:text-3xl font-extrabold tracking-tight text-[#F8FAFC]">
                Set Up Your Dedicated Web Media Site
              </h2>
              <p className="text-sm lg:text-base text-slate-300 leading-relaxed">
                Point this section to any self-hosted or online media website (like Jellyfin, Plex
                Web, Emby, or your favorite cinema portal). It launches full-bleed with zero
                browser chrome, Ad Shield enabled, and automatic ambient synth ducking.
              </p>
            </div>
            <button
              type="button"
              data-nav-item
              onClick={() => {
                uiAudio.playConfirm();
                onOpenMediaSettings();
              }}
              className="console-btn px-7 py-3 rounded-2xl bg-[#F8FAFC] hover:bg-white text-slate-950 text-base font-extrabold flex items-center gap-3"
            >
              <XboxButtonGlyph button="A" size="sm" />
              <Settings className="h-4.5 w-4.5" />
              <span>Configure in Settings</span>
            </button>
          </div>
        )
      ) : (
        <>
          {/* External mpv Notice / Fallback Feedback */}
      {!isFullscreen && mpvNotice && (
        <div
          className={`rounded-2xl px-4 py-3 border flex flex-wrap items-center justify-between gap-3 text-xs shrink-0 ${
            mpvNotice.type === 'info'
              ? 'bg-violet-500/15 border-violet-400/35 text-violet-200'
              : 'bg-amber-500/15 border-amber-400/35 text-amber-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {mpvNotice.type === 'info' ? (
              <ExternalLink className="h-4 w-4 text-violet-300 shrink-0" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
            )}
            <span>{mpvNotice.text}</span>
          </div>
          <div className="flex items-center gap-2">
            {mpvNotice.missingMpv && (
              <button
                type="button"
                data-nav-item
                onClick={() => onNavigate('setup')}
                className="px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 font-bold flex items-center gap-1.5"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Install mpv Engine</span>
              </button>
            )}
            {launchedExternally && activeMedia && (
              <button
                type="button"
                data-nav-item
                onClick={() => setForceInlineForId(activeMedia.id)}
                className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold"
              >
                Play in Built-in Player
              </button>
            )}
          </div>
        </div>
      )}

      {/* Missing FFmpeg Notice for Non-MP4 formats */}
      {!isFullscreen && activeMedia && probe?.needsTranscode && !probe.hasFfmpeg && (
        <div className="rounded-2xl px-4 py-3 bg-amber-500/15 border border-amber-400/35 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-200 shrink-0">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
            <span>
              <strong>{activeMedia.extension.toUpperCase()}</strong> ({probe.videoCodec}) requires the
              FFmpeg Universal Media Engine for seamless in-viewport audio/subtitle transcoding.
            </span>
          </div>
          <button
            type="button"
            data-nav-item
            onClick={() => onNavigate('setup')}
            className="px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 font-bold flex items-center gap-1.5"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Install FFmpeg Engine</span>
          </button>
        </div>
      )}

      {/* Main Content */}
      <div className={isFullscreen ? 'w-full h-full flex' : 'grid grid-cols-1 xl:grid-cols-12 gap-4 flex-1 min-h-0'}>
        {/* Player Viewport */}
        <div
          onMouseMove={showHudTemporarily}
          onClick={showHudTemporarily}
          className={
            isFullscreen
              ? 'relative w-full h-full bg-black flex items-center justify-center overflow-hidden'
              : 'xl:col-span-8 glass-panel rounded-3xl overflow-hidden relative bg-black flex items-center justify-center min-h-[430px]'
          }
        >
          {activeMedia ? (
            launchedExternally ? (
              <div className="p-10 text-center space-y-4">
                <ExternalLink className="h-12 w-12 text-slate-300 mx-auto" />
                <h3 className="text-lg font-bold text-[#F4F7FB] truncate max-w-md mx-auto">
                  Playing in External mpv
                </h3>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  <strong>{activeMedia.title}</strong> was launched in native portable{' '}
                  <code className="font-mono text-slate-300">mpv</code> (hwdec=auto). You can
                  relaunch it or switch back to the built-in player below.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    data-nav-item
                    onClick={() =>
                      window.electronAPI.mediaEngine.launchMpvExternal(
                        activeMedia.filePath,
                        activeMedia.resumePositionSeconds
                      )
                    }
                    className="glass-pill px-4 py-2 rounded-xl text-xs font-semibold text-slate-100 hover:border-white/25 transition flex items-center gap-1.5"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>Relaunch in mpv</span>
                  </button>
                  <button
                    type="button"
                    data-nav-item
                    onClick={() => setForceInlineForId(activeMedia.id)}
                    className="px-4 py-2 rounded-xl bg-[#F4F7FB] text-slate-950 text-xs font-extrabold hover:bg-white transition flex items-center gap-1.5"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>Play in Built-in Player</span>
                  </button>
                </div>
              </div>
            ) : (
            <>
              <div
                className="w-full h-full flex items-center justify-center"
                style={aspectContainerStyle}
              >
                <video
                  ref={videoRef}
                  data-nav-item
                  onClick={togglePlayPause}
                  onDoubleClick={() => {
                    if (!isFullscreen) void onToggleFullscreen(true);
                  }}
                  onPlay={() => {
                    applyPlayerSettingsToVideo(videoRef.current);
                    uiAudio.setDuckReason('media', true);
                    onPlayingStateChange(true);
                    setIsPlaying(true);
                    showHudTemporarily();
                  }}
                  onPlaying={() => {
                    uiAudio.setDuckReason('media', true);
                    onPlayingStateChange(true);
                    setIsPlaying(true);
                  }}
                  onPause={() => {
                    setIsPlaying(false);
                    setHudVisible(true);
                  }}
                  onEnded={() => {
                    setIsPlaying(false);
                    setHudVisible(true);
                  }}
                  onTimeUpdate={() => setCurrentTime(videoRef.current?.currentTime || 0)}
                  onDurationChange={() => {
                    const d = videoRef.current?.duration;
                    if (d && Number.isFinite(d) && d > 0 && !isTranscodedStream) {
                      setDuration(d);
                    }
                  }}
                  className={`${videoAspectClass} bg-black cursor-pointer`}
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
              </div>

              {/* Glassy Auto-Hiding HUD Overlay */}
              <div
                className={`absolute inset-x-0 bottom-0 p-4 transition-opacity duration-300 z-20 ${
                  hudVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
                }`}
              >
                <div className="glass-panel rounded-2xl p-4 space-y-3 border border-white/15 relative">
                  {/* Seek Thumbnail Tooltip */}
                  {hoverSeek && (
                    <div
                      className="absolute -top-28 -translate-x-1/2 pointer-events-none glass-panel rounded-xl p-1.5 border border-white/20 flex flex-col items-center gap-1"
                      style={{ left: `${Math.max(10, Math.min(90, hoverSeek.leftPct))}%` }}
                    >
                      {hoverSeek.thumb && (
                        <img
                          src={hoverSeek.thumb}
                          alt="Preview"
                          className="w-32 h-18 object-cover rounded-lg"
                        />
                      )}
                      <span className="text-[10px] font-mono text-slate-200 px-1.5">
                        {formatTime(hoverSeek.seconds)}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-semibold text-[#F4F7FB] truncate">{activeMedia.title}</span>
                      {isTranscodedStream && (
                        <span className="px-1.5 py-0.5 rounded bg-white/10 border border-white/20 text-[10px] font-mono text-slate-200 shrink-0">
                          FFmpeg Live{probe?.hwVideoEncoder ? ` · ${probe.hwVideoEncoder}` : ''}
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-slate-300 shrink-0">
                      {formatTime(effectiveTime)} / {formatTime(duration)}
                    </span>
                  </div>

                  {/* Seek Bar */}
                  <input
                    type="range"
                    data-nav-item
                    min={0}
                    max={duration || 100}
                    step={0.5}
                    value={effectiveTime}
                    onMouseMove={handleSeekHover}
                    onMouseLeave={() => setHoverSeek(null)}
                    onChange={(e) => seekTo(Number(e.target.value))}
                    className="w-full accent-slate-100 cursor-pointer h-1.5"
                  />

                  {/* Controls */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        data-nav-item
                        onClick={() => seekTo(effectiveTime - 10)}
                        className="p-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] text-slate-200 transition"
                        title="Rewind 10s"
                      >
                        <RotateCcw className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        data-nav-item
                        onClick={togglePlayPause}
                        className="h-10 w-10 rounded-xl bg-[#F4F7FB] hover:bg-white text-slate-950 flex items-center justify-center transition"
                      >
                        <CrossfadeIcon iconKey={isPlaying ? 'pause' : 'play'} reduceMotion={reduceMotion}>
                          {isPlaying ? (
                            <Pause className="h-4.5 w-4.5 fill-current" />
                          ) : (
                            <Play className="h-4.5 w-4.5 fill-current ml-0.5" />
                          )}
                        </CrossfadeIcon>
                      </button>
                      <button
                        type="button"
                        data-nav-item
                        onClick={() => seekTo(effectiveTime + 10)}
                        className="p-2 rounded-xl bg-white/5 hover:bg-white/15 text-slate-200 transition"
                        title="Forward 10s"
                      >
                        <RotateCw className="h-4 w-4" />
                      </button>

                      {/* Volume */}
                      <div className="flex items-center gap-1.5 ml-2">
                        <button
                          type="button"
                          data-nav-item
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
                          data-nav-item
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
                          className="w-20 accent-slate-100 cursor-pointer"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {/* Multi-Audio Track Switcher */}
                      {probe && probe.audioTracks.length > 0 && (
                        <div className="flex items-center gap-1 bg-white/5 rounded-xl px-2 py-1 border border-white/10">
                          <AudioLines className="h-3.5 w-3.5 text-slate-300" />
                          <select
                            data-nav-item
                            value={selectedAudioStream}
                            onChange={(e) => handleAudioTrackSwitch(Number(e.target.value))}
                            className="bg-transparent text-[11px] text-slate-200 focus:outline-none max-w-[140px]"
                          >
                            {probe.audioTracks.map((t) => (
                              <option key={t.streamIndex} value={t.streamIndex} className="bg-slate-900">
                                {t.title}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      {/* Subtitle Track Switcher (Embedded + External) */}
                      <div className="flex items-center gap-1 bg-white/5 rounded-xl px-2 py-1 border border-white/10">
                        <Captions className="h-3.5 w-3.5 text-slate-300" />
                        <select
                          data-nav-item
                          value={selectedSubKey}
                          onChange={(e) => handleSubtitleChange(e.target.value)}
                          className="bg-transparent text-[11px] text-slate-200 focus:outline-none max-w-[130px]"
                        >
                          <option value="off" className="bg-slate-900">
                            Subtitles: Off
                          </option>
                          {probe?.subtitleTracks.map((s) => (
                            <option
                              key={s.streamIndex}
                              value={`emb:${s.streamIndex}`}
                              className="bg-slate-900"
                            >
                              {s.title}
                            </option>
                          ))}
                          {subtitleTrack && selectedSubKey === 'external:loaded' && (
                            <option value="external:loaded" className="bg-slate-900">
                              {subtitleTrack.name}
                            </option>
                          )}
                          <option value="external" className="bg-slate-900">
                            + Load .SRT / .VTT / .ASS...
                          </option>
                        </select>
                      </div>

                      {/* Aspect Ratio */}
                      <div className="flex items-center gap-1 bg-white/5 rounded-xl px-2 py-1 border border-white/10">
                        <Ratio className="h-3.5 w-3.5 text-slate-300" />
                        <select
                          data-nav-item
                          value={aspectMode}
                          onChange={(e) => setAspectMode(e.target.value as AspectMode)}
                          className="bg-transparent text-[11px] text-slate-200 focus:outline-none"
                        >
                          <option value="contain" className="bg-slate-900">
                            Fit
                          </option>
                          <option value="cover" className="bg-slate-900">
                            Zoom Fill
                          </option>
                          <option value="16/9" className="bg-slate-900">
                            16:9
                          </option>
                          <option value="21/9" className="bg-slate-900">
                            21:9
                          </option>
                          <option value="4/3" className="bg-slate-900">
                            4:3
                          </option>
                        </select>
                      </div>

                      {/* Playback Speed */}
                      <select
                        data-nav-item
                        value={playbackRate}
                        onChange={(e) => {
                          const r = Number(e.target.value);
                          playbackRateRef.current = r;
                          setPlaybackRate(r);
                          if (videoRef.current) {
                            videoRef.current.defaultPlaybackRate = r;
                            videoRef.current.playbackRate = r;
                          }
                        }}
                        className="bg-white/5 border border-white/10 rounded-xl px-2 py-1 text-[11px] text-slate-200 focus:outline-none"
                      >
                        {[0.5, 1, 1.25, 1.5, 2].map((r) => (
                          <option key={r} value={r} className="bg-slate-900">
                            {r}x
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        data-nav-item
                        onClick={() => {
                          if (isFullscreen) {
                            uiAudio.playMenuOpen();
                            onOpenGuideMenu?.();
                          } else {
                            uiAudio.playTabSwitch();
                            void onToggleFullscreen(true);
                          }
                        }}
                        className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white"
                        title={
                          isFullscreen
                            ? 'Open Xbox Guide to Exit Fullscreen (Guide / Home / Shift+Tab)'
                            : 'Enter Media Fullscreen'
                        }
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
            )
          ) : (
            <div className="p-10 text-center space-y-3">
              <Film className="h-12 w-12 text-slate-400 mx-auto" />
              <h3 className="text-lg font-bold text-[#F4F7FB]">Universal 4K Media Player</h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Select any local file from your library or click <strong>Open Video</strong> to play
                MKV, MP4, AVI, MOV, WMV, FLV, TS, HEVC, and multi-track audio files with native
                subtitles and seek previews.
              </p>
            </div>
          )}
        </div>

        {/* Media Library Queue (Hidden in Fullscreen) */}
        {!isFullscreen && (
          <div className="xl:col-span-4 glass-panel rounded-[24px] p-4 flex flex-col min-h-[300px] max-h-[68vh]">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-[#F4F7FB]">
                Local Media Library ({media.length})
              </h3>
            </div>
            <div className="flex-1 overflow-y-auto console-rail-scroll space-y-2 px-2.5 py-2 -mx-2">
              {media.length > 0 ? (
                media.map((item) => {
                  const selected = activeMedia?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-nav-item
                      onClick={() => {
                        uiAudio.playConfirm();
                        onSelectMedia(item);
                      }}
                      className={`console-tile w-full text-left p-3 rounded-2xl border transition flex items-center justify-between gap-3 ${
                        selected
                          ? 'bg-white/[0.14] border-white/32 text-[#F4F7FB]'
                          : 'bg-[#07090e]/52 border-white/[0.08] hover:border-white/24 text-slate-200'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold truncate">{item.title}</div>
                        <div className="text-[11px] font-mono text-slate-400 mt-0.5 uppercase">
                          {item.extension.replace('.', '')}
                          {item.resumePositionSeconds > 0
                            ? ` · Resume ${formatTime(item.resumePositionSeconds)}`
                            : ''}
                        </div>
                      </div>
                      <Play className={`h-4 w-4 shrink-0 ${selected ? 'text-[#F4F7FB]' : 'text-slate-400'}`} />
                    </button>
                  );
                })
              ) : (
                <div className="text-xs text-slate-400 p-4 text-center">
                  No videos found in configured media folders. Click <strong>Open Video</strong> or{' '}
                  <strong>Scan Library</strong>.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
        </>
      )}
    </div>
  );
};
