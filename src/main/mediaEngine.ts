import fs from 'fs';
import path from 'path';
import http from 'http';
import crypto from 'crypto';
import { execFile, spawn, ChildProcess } from 'child_process';
import { promisify } from 'util';
import {
  HardwareProfilePreset,
  MediaAudioTrack,
  MediaProbeInfo,
  MediaSubtitleTrack,
} from '../shared/types';
import { EmulatorManager } from './emulatorManager';
import { ConfigStore } from './configStore';
import { DEFAULT_HARDWARE_TIER, HARDWARE_PROFILES } from '../shared/defaults';
import { resolveAuthorizedMediaPath } from './pathSecurity';

const execFileAsync = promisify(execFile);

const BROWSER_SAFE_VIDEO_CODECS = new Set(['h264', 'vp8', 'vp9', 'av1']);
const BROWSER_SAFE_AUDIO_CODECS = new Set(['aac', 'mp3', 'opus', 'vorbis', 'flac']);
const BROWSER_SAFE_EXTS = new Set(['.mp4', '.m4v', '.webm', '.m3u8']);

type HwVideoEncoder = 'h264_nvenc' | 'h264_amf' | 'h264_qsv';
type VideoEncoderMode = 'copy' | 'libx264' | HwVideoEncoder;

const HW_H264_CANDIDATES: readonly HwVideoEncoder[] = ['h264_nvenc', 'h264_amf', 'h264_qsv'];
const MAX_PROBE_CACHE_ENTRIES = 64;
const MAX_THUMBNAIL_CACHE_ENTRIES = 64;

function setBoundedCacheEntry<T>(cache: Map<string, T>, key: string, value: T, maxEntries: number): void {
  if (cache.has(key)) {
    cache.delete(key);
  }
  cache.set(key, value);
  while (cache.size > maxEntries) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey === undefined) break;
    cache.delete(oldestKey);
  }
}

export class MediaEngine {
  private server: http.Server | null = null;
  private serverPort: number | null = null;
  private activeStreams = new Set<ChildProcess>();
  private readonly streamToken = crypto.randomBytes(24).toString('hex');
  private hwProbeFfmpegPath: string | null = null;
  private verifiedHwEncoders: HwVideoEncoder[] = [];
  private failedHwEncoders = new Set<HwVideoEncoder>();
  private hwProbePromise: Promise<HwVideoEncoder[]> | null = null;
  private probeCache = new Map<string, MediaProbeInfo>();
  private inFlightProbes = new Map<string, Promise<MediaProbeInfo>>();
  private thumbnailCache = new Map<string, string>();
  private inFlightThumbnails = new Map<string, Promise<string | null>>();

  constructor(
    private emulatorManager: EmulatorManager,
    private configStore?: ConfigStore
  ) {}

  private verifyStreamToken(candidate: string | null): boolean {
    if (!candidate) return false;
    const expected = Buffer.from(this.streamToken, 'utf-8');
    const provided = Buffer.from(candidate, 'utf-8');
    if (expected.length !== provided.length) return false;
    return crypto.timingSafeEqual(expected, provided);
  }

  private resolveCorsOrigin(originHeader: string | undefined): string | null | 'reject' {
    if (!originHeader) return null;
    if (
      originHeader === 'http://localhost:5173' ||
      originHeader === 'http://127.0.0.1:5173' ||
      originHeader === 'null'
    ) {
      return originHeader;
    }
    return 'reject';
  }

  private getActiveHardwareProfile(): HardwareProfilePreset {
    const tierId = this.configStore?.getEffectiveHardwareTier() ?? DEFAULT_HARDWARE_TIER;
    return HARDWARE_PROFILES[tierId] ?? HARDWARE_PROFILES[DEFAULT_HARDWARE_TIER];
  }

  /**
   * Probes which H.264 hardware encoders both exist in the FFmpeg build AND succeed
   * on a real 1-frame encode (critical for GPUs like GT 1030 which lack NVENC silicon).
   */
  private async probeWorkingHardwareEncoders(ffmpegPath: string): Promise<HwVideoEncoder[]> {
    if (this.hwProbeFfmpegPath === ffmpegPath && !this.hwProbePromise) {
      return this.verifiedHwEncoders;
    }
    if (this.hwProbePromise && this.hwProbeFfmpegPath === ffmpegPath) {
      return this.hwProbePromise;
    }

    this.hwProbeFfmpegPath = ffmpegPath;
    this.failedHwEncoders.clear();

    this.hwProbePromise = (async () => {
      const working: HwVideoEncoder[] = [];
      let encoderList = '';
      try {
        const { stdout } = await execFileAsync(ffmpegPath, ['-hide_banner', '-encoders'], {
          timeout: 5000,
          windowsHide: true,
        });
        encoderList = stdout;
      } catch {
        this.verifiedHwEncoders = [];
        return [];
      }

      const compiled = HW_H264_CANDIDATES.filter((enc) => encoderList.includes(enc));
      for (const candidate of compiled) {
        try {
          await execFileAsync(
            ffmpegPath,
            [
              '-hide_banner',
              '-loglevel',
              'error',
              '-f',
              'lavfi',
              '-i',
              'color=c=black:s=256x144:d=0.04',
              '-frames:v',
              '1',
              '-pix_fmt',
              'yuv420p',
              '-c:v',
              candidate,
              '-f',
              'null',
              '-',
            ],
            { timeout: 4000, windowsHide: true }
          );
          working.push(candidate);
          break;
        } catch {
          // Encoder is compiled into FFmpeg but unsupported by this GPU/driver (e.g. GT 1030 NVENC).
        }
      }

      this.verifiedHwEncoders = working;
      return working;
    })().finally(() => {
      this.hwProbePromise = null;
    });

    return this.hwProbePromise;
  }

  private async getActiveHardwareEncoder(ffmpegPath: string): Promise<HwVideoEncoder | null> {
    const profile = this.getActiveHardwareProfile();
    if (!profile.preferHardwareEncode) return null;
    const verified = await this.probeWorkingHardwareEncoders(ffmpegPath);
    return verified.find((enc) => !this.failedHwEncoders.has(enc)) ?? null;
  }

  private buildStreamArgs(
    filePath: string,
    audioStreamIndex: number,
    startSeconds: number,
    encoder: VideoEncoderMode,
    profile: HardwareProfilePreset
  ): string[] {
    const args: string[] = ['-hide_banner', '-loglevel', 'error'];
    if (startSeconds > 0) {
      args.push('-ss', String(startSeconds));
    }

    args.push(
      '-i',
      filePath,
      '-map',
      '0:v:0',
      '-map',
      `0:${Number.isFinite(audioStreamIndex) ? audioStreamIndex : 0}?`
    );

    if (encoder === 'copy') {
      args.push('-c:v', 'copy');
    } else if (encoder === 'h264_nvenc') {
      const nvencPreset =
        profile.ffmpegPreset === 'ultrafast'
          ? 'p1'
          : profile.ffmpegPreset === 'veryfast'
          ? 'p3'
          : 'p4';
      args.push(
        '-c:v',
        'h264_nvenc',
        '-preset',
        nvencPreset,
        '-rc',
        'vbr',
        '-cq',
        String(profile.ffmpegCrf),
        '-b:v',
        '0',
        '-pix_fmt',
        'yuv420p'
      );
    } else if (encoder === 'h264_amf') {
      const amfQuality = profile.ffmpegPreset === 'fast' ? 'balanced' : 'speed';
      args.push(
        '-c:v',
        'h264_amf',
        '-quality',
        amfQuality,
        '-rc',
        'cqp',
        '-qp_i',
        String(profile.ffmpegCrf),
        '-qp_p',
        String(profile.ffmpegCrf),
        '-pix_fmt',
        'yuv420p'
      );
    } else if (encoder === 'h264_qsv') {
      const qsvPreset =
        profile.ffmpegPreset === 'ultrafast'
          ? 'veryfast'
          : profile.ffmpegPreset === 'veryfast'
          ? 'faster'
          : 'fast';
      args.push(
        '-c:v',
        'h264_qsv',
        '-preset',
        qsvPreset,
        '-global_quality',
        String(profile.ffmpegCrf),
        '-pix_fmt',
        'yuv420p'
      );
    } else {
      args.push(
        '-c:v',
        'libx264',
        '-preset',
        profile.ffmpegPreset,
        '-crf',
        String(profile.ffmpegCrf),
        '-pix_fmt',
        'yuv420p'
      );
    }

    args.push(
      '-c:a',
      'aac',
      '-ac',
      '2',
      '-b:a',
      '320k',
      '-movflags',
      'frag_keyframe+empty_moov+default_base_moof',
      '-f',
      'mp4',
      'pipe:1'
    );

    return args;
  }

  private resolveBinaries(): {
    ffmpeg: string | null;
    ffprobe: string | null;
    mpv: string | null;
  } {
    const ff = this.emulatorManager.getFfmpegPaths();
    const mpv = this.emulatorManager.getMpvExecutable();
    return {
      ffmpeg: ff.ffmpeg,
      ffprobe: ff.ffprobe,
      mpv,
    };
  }

  async ensureStreamServer(): Promise<number> {
    if (this.server && this.serverPort) {
      return this.serverPort;
    }

    this.server = http.createServer((req, res) => {
      // Strictly enforce loopback client IP & Host header (prevents DNS rebinding / LAN snooping)
      const remoteAddr = req.socket.remoteAddress || '';
      const isLoopback =
        remoteAddr === '127.0.0.1' || remoteAddr === '::1' || remoteAddr === '::ffff:127.0.0.1';
      const hostHeader = (req.headers.host || '').toLowerCase();
      const expectedPort = this.serverPort ? `:${this.serverPort}` : '';
      const validHost =
        hostHeader === `127.0.0.1${expectedPort}` || hostHeader === `localhost${expectedPort}`;
      if (!isLoopback || !validHost) {
        res.writeHead(403, { 'X-Content-Type-Options': 'nosniff' });
        res.end('Forbidden host');
        return;
      }

      if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.writeHead(405, { 'X-Content-Type-Options': 'nosniff' });
        res.end('Method not allowed');
        return;
      }

      if (!req.url || !req.url.startsWith('/stream')) {
        res.writeHead(404, { 'X-Content-Type-Options': 'nosniff' });
        res.end('Not found');
        return;
      }

      const corsOrigin = this.resolveCorsOrigin(req.headers.origin);
      if (corsOrigin === 'reject') {
        res.writeHead(403, { 'X-Content-Type-Options': 'nosniff' });
        res.end('Forbidden origin');
        return;
      }

      const urlObj = new URL(req.url, 'http://127.0.0.1');
      if (!this.verifyStreamToken(urlObj.searchParams.get('token'))) {
        res.writeHead(403, { 'X-Content-Type-Options': 'nosniff' });
        res.end('Unauthorized stream request');
        return;
      }

      const rawPath = urlObj.searchParams.get('path');
      const auth = resolveAuthorizedMediaPath(rawPath, this.configStore, 'video');
      if (!auth.ok) {
        res.writeHead(auth.status, { 'X-Content-Type-Options': 'nosniff' });
        res.end(auth.reason);
        return;
      }

      const filePath = auth.filePath;
      const parsedAudio = parseInt(urlObj.searchParams.get('audio') || '0', 10);
      const audioStreamIndex =
        Number.isFinite(parsedAudio) && parsedAudio >= 0 && parsedAudio <= 64 ? parsedAudio : 0;
      const parsedStart = parseFloat(urlObj.searchParams.get('start') || '0');
      const startSeconds =
        Number.isFinite(parsedStart) && parsedStart > 0
          ? Math.min(parsedStart, 7 * 86400)
          : 0;
      const copyVideo = urlObj.searchParams.get('copyVideo') === '1';

      const { ffmpeg } = this.resolveBinaries();
      if (!ffmpeg) {
        res.writeHead(503, { 'X-Content-Type-Options': 'nosniff' });
        res.end('FFmpeg runtime not installed');
        return;
      }

      const responseHeaders = (encoder: VideoEncoderMode): Record<string, string> => ({
        'Content-Type': 'video/mp4',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer',
        'X-Video-Encoder': encoder,
        ...(corsOrigin ? { 'Access-Control-Allow-Origin': corsOrigin, Vary: 'Origin' } : {}),
      });

      if (req.method === 'HEAD') {
        res.writeHead(200, responseHeaders(copyVideo ? 'copy' : 'libx264'));
        res.end();
        return;
      }

      const profile = this.getActiveHardwareProfile();
      let clientClosed = false;
      let activeProc: ChildProcess | null = null;

      const killActiveProc = () => {
        if (!activeProc) return;
        const proc = activeProc;
        activeProc = null;
        this.activeStreams.delete(proc);
        if (!proc.killed) {
          proc.kill('SIGKILL');
        }
      };

      const onClientClose = () => {
        clientClosed = true;
        killActiveProc();
      };

      req.on('close', onClientClose);
      res.on('close', onClientClose);

      const startPipeline = (encoder: VideoEncoderMode, allowSoftwareFallback: boolean) => {
        if (clientClosed) return;

        const args = this.buildStreamArgs(
          filePath,
          audioStreamIndex,
          startSeconds,
          encoder,
          profile
        );

        const proc = spawn(ffmpeg, args, { windowsHide: true });
        activeProc = proc;
        this.activeStreams.add(proc);

        let headersSent = false;
        let fellBack = false;

        proc.stdout.once('data', (firstChunk: Buffer) => {
          if (clientClosed || fellBack) {
            killActiveProc();
            return;
          }
          headersSent = true;
          res.writeHead(200, responseHeaders(encoder));
          res.write(firstChunk);
          proc.stdout.pipe(res);
        });

        proc.stderr.on('data', (d) => {
          const msg = d.toString().trim();
          if (msg) console.warn(`[ffmpeg stream:${encoder}]`, msg);
        });

        const handleFailureOrExit = (code: number | null) => {
          this.activeStreams.delete(proc);
          if (activeProc === proc) activeProc = null;

          if (
            !clientClosed &&
            !headersSent &&
            !fellBack &&
            allowSoftwareFallback &&
            encoder !== 'copy' &&
            encoder !== 'libx264'
          ) {
            fellBack = true;
            this.failedHwEncoders.add(encoder);
            console.warn(
              `[ffmpeg stream] Hardware encoder ${encoder} failed before streaming (code=${code}); falling back to libx264.`
            );
            startPipeline('libx264', false);
            return;
          }

          if (!res.writableEnded) {
            if (!headersSent && !clientClosed) {
              res.writeHead(500);
              res.end('FFmpeg stream failed');
            } else {
              res.end();
            }
          }
        };

        proc.on('error', () => handleFailureOrExit(-1));
        proc.on('exit', (code) => handleFailureOrExit(code));
      };

      void (async () => {
        if (copyVideo) {
          startPipeline('copy', false);
          return;
        }
        const hwEncoder = await this.getActiveHardwareEncoder(ffmpeg);
        if (clientClosed) return;
        if (hwEncoder) {
          startPipeline(hwEncoder, true);
        } else {
          startPipeline('libx264', false);
        }
      })();
    });

    await new Promise<void>((resolve) => {
      this.server!.listen(0, '127.0.0.1', () => {
        const addr = this.server!.address();
        if (addr && typeof addr === 'object') {
          this.serverPort = addr.port;
        }
        resolve();
      });
    });

    return this.serverPort!;
  }

  async probe(filePath: string): Promise<MediaProbeInfo> {
    const { ffmpeg, ffprobe, mpv } = this.resolveBinaries();
    const ext = path.extname(filePath).toLowerCase();
    const hasFfmpeg = Boolean(ffmpeg);
    const hasMpv = Boolean(mpv);
    const port = hasFfmpeg ? await this.ensureStreamServer() : null;
    const auth = resolveAuthorizedMediaPath(filePath, this.configStore, 'video');

    if (!ffprobe || !auth.ok) {
      return {
        filePath,
        durationSeconds: 0,
        width: 0,
        height: 0,
        videoCodec: 'unknown',
        needsTranscode: !BROWSER_SAFE_EXTS.has(ext),
        hasFfmpeg,
        hasMpv,
        streamServerPort: port,
        audioTracks: [{ index: 0, streamIndex: 1, codec: 'default', language: 'und', title: 'Default Audio', channels: 2 }],
        subtitleTracks: [],
      };
    }

    const safeFilePath = auth.filePath;
    const tierId = this.getActiveHardwareProfile().id;
    let fileSignature = '0:0';
    try {
      const stat = fs.statSync(safeFilePath);
      fileSignature = `${stat.size}:${Math.floor(stat.mtimeMs)}`;
    } catch {
      // Keep fallback signature if stat fails
    }
    const cacheKey = `${safeFilePath}::${fileSignature}::${ffmpeg || ''}|${ffprobe}|${
      mpv || ''
    }::${tierId}`;
    const cached = this.probeCache.get(cacheKey);
    if (cached) {
      // Refresh LRU position & latest port
      const entry = { ...cached, streamServerPort: port };
      setBoundedCacheEntry(this.probeCache, cacheKey, entry, MAX_PROBE_CACHE_ENTRIES);
      return entry;
    }

    const pending = this.inFlightProbes.get(cacheKey);
    if (pending) {
      return pending;
    }

    const task = (async (): Promise<MediaProbeInfo> => {
      try {
        const { stdout } = await execFileAsync(
          ffprobe,
          ['-v', 'quiet', '-print_format', 'json', '-show_format', '-show_streams', safeFilePath],
          { windowsHide: true, timeout: 12000 }
        );

        const parsed = JSON.parse(stdout) as {
          format?: { duration?: string };
          streams?: Array<{
            index: number;
            codec_type: string;
            codec_name?: string;
            width?: number;
            height?: number;
            channels?: number;
            tags?: { language?: string; title?: string };
          }>;
        };

        const streams = parsed.streams || [];
        const videoStream = streams.find((s) => s.codec_type === 'video');
        const videoCodec = (videoStream?.codec_name || 'unknown').toLowerCase();

        const audioTracks: MediaAudioTrack[] = streams
          .filter((s) => s.codec_type === 'audio')
          .map((s, idx) => ({
            index: idx,
            streamIndex: s.index,
            codec: (s.codec_name || 'unknown').toLowerCase(),
            language: s.tags?.language || 'und',
            title:
              s.tags?.title ||
              `Track ${idx + 1} (${(s.codec_name || 'audio').toUpperCase()}${
                s.tags?.language ? ` · ${s.tags.language.toUpperCase()}` : ''
              })`,
            channels: s.channels || 2,
          }));

        const subtitleTracks: MediaSubtitleTrack[] = streams
          .filter((s) => s.codec_type === 'subtitle')
          .filter(
            (s) => !['hdmv_pgs_subtitle', 'dvd_subtitle'].includes((s.codec_name || '').toLowerCase())
          )
          .map((s, idx) => ({
            index: idx,
            streamIndex: s.index,
            codec: (s.codec_name || 'sub').toLowerCase(),
            language: s.tags?.language || 'und',
            title:
              s.tags?.title ||
              `Sub ${idx + 1}${s.tags?.language ? ` (${s.tags.language.toUpperCase()})` : ''}`,
          }));

        const primaryAudioCodec = audioTracks[0]?.codec || 'aac';
        const needsTranscode =
          !BROWSER_SAFE_EXTS.has(ext) ||
          !BROWSER_SAFE_VIDEO_CODECS.has(videoCodec) ||
          !BROWSER_SAFE_AUDIO_CODECS.has(primaryAudioCodec);
        const hwVideoEncoder =
          ffmpeg && needsTranscode && !BROWSER_SAFE_VIDEO_CODECS.has(videoCodec)
            ? await this.getActiveHardwareEncoder(ffmpeg)
            : null;

        const info: MediaProbeInfo = {
          filePath,
          durationSeconds: Math.floor(parseFloat(parsed.format?.duration || '0') || 0),
          width: videoStream?.width || 0,
          height: videoStream?.height || 0,
          videoCodec,
          needsTranscode,
          hasFfmpeg,
          hasMpv,
          hwVideoEncoder,
          streamServerPort: port,
          audioTracks,
          subtitleTracks,
        };
        setBoundedCacheEntry(this.probeCache, cacheKey, info, MAX_PROBE_CACHE_ENTRIES);
        return info;
      } catch {
        return {
          filePath,
          durationSeconds: 0,
          width: 0,
          height: 0,
          videoCodec: 'unknown',
          needsTranscode: !BROWSER_SAFE_EXTS.has(ext),
          hasFfmpeg,
          hasMpv,
          streamServerPort: port,
          audioTracks: [],
          subtitleTracks: [],
        };
      }
    })().finally(() => {
      this.inFlightProbes.delete(cacheKey);
    });

    this.inFlightProbes.set(cacheKey, task);
    return task;
  }

  async getStreamUrl(
    filePath: string,
    audioStreamIndex: number,
    startSeconds = 0
  ): Promise<string> {
    const auth = resolveAuthorizedMediaPath(filePath, this.configStore, 'video');
    const safePath = auth.ok ? auth.filePath : filePath;
    const probe = await this.probe(safePath);
    if (!probe.hasFfmpeg || !probe.streamServerPort) {
      return `local-media://file?path=${encodeURIComponent(safePath)}`;
    }
    const copyVideo = BROWSER_SAFE_VIDEO_CODECS.has(probe.videoCodec) ? '1' : '0';
    return `http://127.0.0.1:${probe.streamServerPort}/stream?path=${encodeURIComponent(
      safePath
    )}&audio=${audioStreamIndex}&start=${Math.floor(startSeconds)}&copyVideo=${copyVideo}&token=${
      this.streamToken
    }`;
  }

  async extractSubtitleVtt(filePath: string, subtitleStreamIndex: number): Promise<string | null> {
    const { ffmpeg } = this.resolveBinaries();
    const auth = resolveAuthorizedMediaPath(filePath, this.configStore, 'video');
    if (!ffmpeg || !auth.ok) return null;

    try {
      const { stdout } = await execFileAsync(
        ffmpeg,
        [
          '-hide_banner',
          '-loglevel',
          'error',
          '-i',
          auth.filePath,
          '-map',
          `0:${subtitleStreamIndex}`,
          '-f',
          'webvtt',
          'pipe:1',
        ],
        { maxBuffer: 10 * 1024 * 1024 }
      );
      return stdout || null;
    } catch {
      return null;
    }
  }

  async getThumbnailAt(filePath: string, seconds: number): Promise<string | null> {
    const { ffmpeg } = this.resolveBinaries();
    const auth = resolveAuthorizedMediaPath(filePath, this.configStore, 'video');
    if (!ffmpeg || !auth.ok) return null;

    const isLowSpec = this.getActiveHardwareProfile().id === 'low-spec';
    const bucketStep = isLowSpec ? 5 : 2;
    const seekSecond = Math.max(0, Math.floor(seconds / bucketStep) * bucketStep);
    const cacheKey = `${auth.filePath}::${seekSecond}`;
    const cached = this.thumbnailCache.get(cacheKey);
    if (cached) {
      setBoundedCacheEntry(this.thumbnailCache, cacheKey, cached, MAX_THUMBNAIL_CACHE_ENTRIES);
      return cached;
    }

    const pending = this.inFlightThumbnails.get(cacheKey);
    if (pending) {
      return pending;
    }

    const task = new Promise<string | null>((resolve) => {
      const chunks: Buffer[] = [];
      const args = [
        '-hide_banner',
        '-loglevel',
        'error',
        '-ss',
        String(seekSecond),
        '-i',
        auth.filePath,
        ...(isLowSpec ? ['-threads', '2'] : []),
        '-frames:v',
        '1',
        '-vf',
        'scale=220:-1',
        '-q:v',
        '6',
        '-f',
        'image2pipe',
        '-vcodec',
        'mjpeg',
        'pipe:1',
      ];

      const proc = spawn(ffmpeg, args, { windowsHide: true });

      proc.stdout.on('data', (c: Buffer) => chunks.push(c));
      proc.on('exit', (code) => {
        if (code === 0 && chunks.length > 0) {
          const dataUrl = `data:image/jpeg;base64,${Buffer.concat(chunks).toString('base64')}`;
          setBoundedCacheEntry(
            this.thumbnailCache,
            cacheKey,
            dataUrl,
            MAX_THUMBNAIL_CACHE_ENTRIES
          );
          resolve(dataUrl);
        } else {
          resolve(null);
        }
      });
      proc.on('error', () => resolve(null));
    }).finally(() => {
      this.inFlightThumbnails.delete(cacheKey);
    });

    this.inFlightThumbnails.set(cacheKey, task);
    return task;
  }

  launchMpvExternal(
    filePath: string,
    startSeconds = 0
  ): { success: boolean; message: string } {
    const { mpv } = this.resolveBinaries();
    if (!mpv) {
      return {
        success: false,
        message: 'Portable mpv runtime is not installed. Install it in Engine Setup.',
      };
    }
    const auth = resolveAuthorizedMediaPath(filePath, this.configStore, 'video');
    if (!auth.ok) {
      return { success: false, message: `Video file unavailable: ${auth.reason}` };
    }

    const args = [
      '--hwdec=auto',
      '--fs',
      '--keep-open=no',
      ...(startSeconds > 2 ? [`--start=${Math.floor(startSeconds)}`] : []),
      auth.filePath,
    ];

    spawn(mpv, args, {
      cwd: path.dirname(mpv),
      detached: true,
      stdio: 'ignore',
    }).unref();

    return {
      success: true,
      message: `Launched ${path.basename(auth.filePath)} in native mpv (hwdec=auto)`,
    };
  }

  shutdown(): void {
    for (const proc of this.activeStreams) {
      if (!proc.killed) proc.kill('SIGKILL');
    }
    this.activeStreams.clear();
    this.server?.close();
    this.server = null;
    this.serverPort = null;
  }
}
