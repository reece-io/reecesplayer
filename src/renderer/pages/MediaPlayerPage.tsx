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
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Ratio,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { MediaFile, MediaProbeInfo, NavTab } from '@shared/types';
import { convertSubtitleToVttUrl } from '../utils/srtToVtt';
import { uiAudio } from '../utils/uiAudio';

type AspectMode = 'contain' | 'cover' | '16/9' | '21/9' | '4/3';

interface MediaPlayerPageProps {
  media: MediaFile[];
  activeMedia: MediaFile | null;
  isFullscreen: boolean;
  onSelectMedia: (item: MediaFile | null) => void;
  onScanMedia: () => Promise<void>;
  onPickMediaFile: () => Promise<void>;
  onToggleFullscreen: (force?: boolean) => Promise<void>;
  onNavigate: (tab: NavTab) => void;
  onPlayingStateChange: (playing: boolean) => void;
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
  isFullscreen,
  onSelectMedia,
  onScanMedia,
  onPickMediaFile,
  onToggleFullscreen,
  onNavigate,
  onPlayingStateChange,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const hudTimeoutRef = useRef<number | null>(null);
  const thumbTimerRef = useRef<number | null>(null);

  const [probe, setProbe] = useState<MediaProbeInfo | null>(null);
  const [selectedAudioStream, setSelectedAudioStream] = useState<number>(0);
  const [transcodeOffset, setTranscodeOffset] = useState<number>(0);
  const [isTranscodedStream, setIsTranscodedStream] = useState<boolean>(false);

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
    onPlayingStateChange(isPlaying);
  }, [isPlaying, onPlayingStateChange]);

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

      if (useFfmpeg) {
        const streamUrl = await window.electronAPI.mediaEngine.getStreamUrl(
          item.filePath,
          audioStreamIdx,
          startAtSec
        );
        video.src = streamUrl;
        video.play().catch(() => undefined);
      } else {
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
      }
    },
    []
  );

  // Probe and start media whenever activeMedia changes
  useEffect(() => {
    let cancelled = false;
    if (!activeMedia) {
      setProbe(null);
      return;
    }

    (async () => {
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

      await loadVideoSource(activeMedia, defaultAudio, resumePos, info);
    })();

    return () => {
      cancelled = true;
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [activeMedia, loadVideoSource]);

  // Set resume position for native direct-streamed files once metadata loads
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !activeMedia) return;
    const onMeta = () => {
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
    video.addEventListener('loadedmetadata', onMeta);
    return () => video.removeEventListener('loadedmetadata', onMeta);
  }, [activeMedia, isTranscodedStream, probe]);

  // Persist Continue Watching position
  useEffect(() => {
    if (!activeMedia) return;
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
  }, [activeMedia, duration, isTranscodedStream, transcodeOffset]);

  // Keyboard shortcuts inside Media Player (Space = Play/Pause, Left/Right = +/-10s)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!activeMedia) return;
      const tag = document.activeElement?.tagName.toLowerCase();
      if (tag === 'input' || tag === 'select') return;
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlayPause();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const effectiveTime = isTranscodedStream ? transcodeOffset + currentTime : currentTime;

  const togglePlayPause = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => undefined);
    else v.pause();
    showHudTemporarily();
  };

  const seekTo = async (targetSec: number) => {
    const clamped = Math.max(0, Math.min(duration || 0, targetSec));
    if (isTranscodedStream && activeMedia && probe) {
      await loadVideoSource(activeMedia, selectedAudioStream, clamped, probe);
    } else if (videoRef.current) {
      videoRef.current.currentTime = clamped;
    }
    setCurrentTime(isTranscodedStream ? 0 : clamped);
    showHudTemporarily();
  };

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
    setSelectedSubKey(key);
    if (key === 'off') {
      setSubtitleTrack((s) => (s ? { ...s, enabled: false } : null));
      return;
    }
    if (key === 'external') {
      const sub = await window.electronAPI.library.pickSubtitleFile();
      if (!sub) return;
      if (subtitleTrack?.url) URL.revokeObjectURL(subtitleTrack.url);
      const vttUrl = convertSubtitleToVttUrl(sub.content, sub.fileName);
      setSubtitleTrack({ name: sub.fileName, url: vttUrl, enabled: true });
      return;
    }
    if (key.startsWith('emb:') && activeMedia) {
      const streamIdx = parseInt(key.slice(4), 10);
      const vtt = await window.electronAPI.mediaEngine.extractSubtitleVtt(
        activeMedia.filePath,
        streamIdx
      );
      if (vtt) {
        if (subtitleTrack?.url) URL.revokeObjectURL(subtitleTrack.url);
        const blob = new Blob([vtt], { type: 'text/vtt' });
        setSubtitleTrack({
          name: `Embedded #${streamIdx}`,
          url: URL.createObjectURL(blob),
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
    <div className={`flex flex-col gap-4 ${isFullscreen ? 'h-screen w-screen bg-black' : 'h-full pb-6'}`}>
      {/* Top Toolbar (Hidden in Fullscreen) */}
      {!isFullscreen && (
        <div className="glass-panel rounded-3xl p-4 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-2xl bg-cyan-500/20 border border-cyan-400/35 flex items-center justify-center text-cyan-300">
              <Film className="h-4.5 w-4.5" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold text-white leading-tight">Media Player</h1>
              <p className="text-[11px] text-slate-400">
                Universal 4K Local Engine · MKV, MP4, AVI, MOV, WMV, FLV, WebM, TS
                {probe && activeMedia ? ` · ${probe.videoCodec.toUpperCase()} ${probe.width}x${probe.height}` : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeMedia && probe?.hasMpv && (
              <button
                type="button"
                data-nav-item
                onClick={() =>
                  window.electronAPI.mediaEngine.launchMpvExternal(activeMedia.filePath, effectiveTime)
                }
                className="px-3.5 py-2 rounded-xl bg-violet-500/20 border border-violet-400/40 text-xs font-semibold text-violet-200 flex items-center gap-1.5 hover:bg-violet-500/30 transition"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Native mpv HDR</span>
              </button>
            )}

            <button
              type="button"
              data-nav-item
              onClick={() => {
                uiAudio.playSelectChord();
                onPickMediaFile();
              }}
              className="px-3.5 py-2 rounded-xl bg-cyan-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 hover:brightness-110 transition"
            >
              <FolderOpen className="h-3.5 w-3.5" />
              <span>Open Video</span>
            </button>

            <button
              type="button"
              data-nav-item
              onClick={onScanMedia}
              className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white flex items-center gap-1.5 transition"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Scan Library</span>
            </button>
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
            <>
              <div
                className="w-full h-full flex items-center justify-center"
                style={aspectContainerStyle}
              >
                <video
                  ref={videoRef}
                  onClick={togglePlayPause}
                  onDoubleClick={() => onToggleFullscreen()}
                  onPlay={() => {
                    setIsPlaying(true);
                    showHudTemporarily();
                  }}
                  onPause={() => {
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
                      <span className="text-[10px] font-mono text-cyan-200 px-1.5">
                        {formatTime(hoverSeek.seconds)}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-semibold text-white truncate">{activeMedia.title}</span>
                      {isTranscodedStream && (
                        <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/35 text-[10px] font-mono text-cyan-200 shrink-0">
                          FFmpeg Live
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
                    min={0}
                    max={duration || 100}
                    step={0.5}
                    value={effectiveTime}
                    onMouseMove={handleSeekHover}
                    onMouseLeave={() => setHoverSeek(null)}
                    onChange={(e) => seekTo(Number(e.target.value))}
                    className="w-full accent-cyan-400 cursor-pointer h-1.5"
                  />

                  {/* Controls */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => seekTo(effectiveTime - 10)}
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

                    <div className="flex flex-wrap items-center gap-2">
                      {/* Multi-Audio Track Switcher */}
                      {probe && probe.audioTracks.length > 0 && (
                        <div className="flex items-center gap-1 bg-white/5 rounded-xl px-2 py-1 border border-white/10">
                          <AudioLines className="h-3.5 w-3.5 text-violet-300" />
                          <select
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
                        <Captions className="h-3.5 w-3.5 text-cyan-300" />
                        <select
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
                          <option value="external" className="bg-slate-900">
                            + Load .SRT / .VTT...
                          </option>
                        </select>
                      </div>

                      {/* Aspect Ratio */}
                      <div className="flex items-center gap-1 bg-white/5 rounded-xl px-2 py-1 border border-white/10">
                        <Ratio className="h-3.5 w-3.5 text-emerald-300" />
                        <select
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

                      <button
                        type="button"
                        onClick={() => onToggleFullscreen()}
                        className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white"
                        title="Toggle Seamless Fullscreen (F11 / Esc)"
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
              <h3 className="text-lg font-bold text-white">Universal 4K Media Player</h3>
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
                      onClick={() => {
                        uiAudio.playSelectChord();
                        onSelectMedia(item);
                      }}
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
                  No videos found in configured media folders. Click <strong>Open Video</strong> or{' '}
                  <strong>Scan Library</strong>.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
