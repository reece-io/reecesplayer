import fs from 'fs';
import path from 'path';
import http from 'http';
import { execFile, spawn, ChildProcess } from 'child_process';
import { promisify } from 'util';
import {
  MediaAudioTrack,
  MediaProbeInfo,
  MediaSubtitleTrack,
} from '../shared/types';
import { EmulatorManager } from './emulatorManager';

const execFileAsync = promisify(execFile);

const BROWSER_SAFE_VIDEO_CODECS = new Set(['h264', 'vp8', 'vp9', 'av1']);
const BROWSER_SAFE_AUDIO_CODECS = new Set(['aac', 'mp3', 'opus', 'vorbis', 'flac']);
const BROWSER_SAFE_EXTS = new Set(['.mp4', '.m4v', '.webm', '.m3u8']);

export class MediaEngine {
  private server: http.Server | null = null;
  private serverPort: number | null = null;
  private activeStreams = new Set<ChildProcess>();

  constructor(private emulatorManager: EmulatorManager) {}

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
      if (!req.url || !req.url.startsWith('/stream')) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }

      const urlObj = new URL(req.url, 'http://127.0.0.1');
      const filePath = urlObj.searchParams.get('path');
      const audioStreamIndex = parseInt(urlObj.searchParams.get('audio') || '0', 10);
      const startSeconds = Math.max(0, parseFloat(urlObj.searchParams.get('start') || '0') || 0);
      const copyVideo = urlObj.searchParams.get('copyVideo') === '1';

      if (!filePath || !fs.existsSync(filePath)) {
        res.writeHead(404);
        res.end('File missing');
        return;
      }

      const { ffmpeg } = this.resolveBinaries();
      if (!ffmpeg) {
        res.writeHead(503);
        res.end('FFmpeg runtime not installed');
        return;
      }

      const args: string[] = [
        '-hide_banner',
        '-loglevel',
        'error',
      ];
      if (startSeconds > 0) {
        args.push('-ss', String(startSeconds));
      }
      args.push(
        '-i',
        filePath,
        '-map',
        '0:v:0',
        '-map',
        `0:${Number.isFinite(audioStreamIndex) ? audioStreamIndex : 0}?`,
        '-c:v',
        copyVideo ? 'copy' : 'libx264',
        ...(copyVideo ? [] : ['-preset', 'ultrafast', '-crf', '19', '-pix_fmt', 'yuv420p']),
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

      res.writeHead(200, {
        'Content-Type': 'video/mp4',
        'Cache-Control': 'no-store',
        'Access-Control-Allow-Origin': '*',
      });

      const proc = spawn(ffmpeg, args, { windowsHide: true });
      this.activeStreams.add(proc);

      proc.stdout.pipe(res);
      proc.stderr.on('data', (d) => {
        const msg = d.toString().trim();
        if (msg) console.warn('[ffmpeg stream]', msg);
      });

      const cleanup = () => {
        this.activeStreams.delete(proc);
        if (!proc.killed) {
          proc.kill('SIGKILL');
        }
      };

      req.on('close', cleanup);
      res.on('close', cleanup);
      proc.on('exit', () => {
        this.activeStreams.delete(proc);
        if (!res.writableEnded) res.end();
      });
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

    if (!ffprobe || !fs.existsSync(filePath)) {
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

    try {
      const { stdout } = await execFileAsync(ffprobe, [
        '-v',
        'quiet',
        '-print_format',
        'json',
        '-show_format',
        '-show_streams',
        filePath,
      ]);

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
        .filter((s) => !['hdmv_pgs_subtitle', 'dvd_subtitle'].includes((s.codec_name || '').toLowerCase()))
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

      return {
        filePath,
        durationSeconds: Math.floor(parseFloat(parsed.format?.duration || '0') || 0),
        width: videoStream?.width || 0,
        height: videoStream?.height || 0,
        videoCodec,
        needsTranscode,
        hasFfmpeg,
        hasMpv,
        streamServerPort: port,
        audioTracks,
        subtitleTracks,
      };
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
  }

  async getStreamUrl(
    filePath: string,
    audioStreamIndex: number,
    startSeconds = 0
  ): Promise<string> {
    const probe = await this.probe(filePath);
    if (!probe.hasFfmpeg || !probe.streamServerPort) {
      return `local-media://file?path=${encodeURIComponent(filePath)}`;
    }
    const copyVideo = BROWSER_SAFE_VIDEO_CODECS.has(probe.videoCodec) ? '1' : '0';
    return `http://127.0.0.1:${probe.streamServerPort}/stream?path=${encodeURIComponent(
      filePath
    )}&audio=${audioStreamIndex}&start=${Math.floor(startSeconds)}&copyVideo=${copyVideo}`;
  }

  async extractSubtitleVtt(filePath: string, subtitleStreamIndex: number): Promise<string | null> {
    const { ffmpeg } = this.resolveBinaries();
    if (!ffmpeg || !fs.existsSync(filePath)) return null;

    try {
      const { stdout } = await execFileAsync(
        ffmpeg,
        [
          '-hide_banner',
          '-loglevel',
          'error',
          '-i',
          filePath,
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
    if (!ffmpeg || !fs.existsSync(filePath)) return null;

    return new Promise((resolve) => {
      const chunks: Buffer[] = [];
      const proc = spawn(
        ffmpeg,
        [
          '-hide_banner',
          '-loglevel',
          'error',
          '-ss',
          String(Math.max(0, Math.floor(seconds))),
          '-i',
          filePath,
          '-frames:v',
          '1',
          '-vf',
          'scale=220:-1',
          '-f',
          'image2pipe',
          '-vcodec',
          'mjpeg',
          'pipe:1',
        ],
        { windowsHide: true }
      );

      proc.stdout.on('data', (c: Buffer) => chunks.push(c));
      proc.on('exit', (code) => {
        if (code === 0 && chunks.length > 0) {
          const b64 = Buffer.concat(chunks).toString('base64');
          resolve(`data:image/jpeg;base64,${b64}`);
        } else {
          resolve(null);
        }
      });
      proc.on('error', () => resolve(null));
    });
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
    if (!fs.existsSync(filePath)) {
      return { success: false, message: `Video file missing: ${filePath}` };
    }

    const args = [
      '--hwdec=auto',
      '--fs',
      '--keep-open=no',
      ...(startSeconds > 2 ? [`--start=${Math.floor(startSeconds)}`] : []),
      filePath,
    ];

    spawn(mpv, args, {
      cwd: path.dirname(mpv),
      detached: true,
      stdio: 'ignore',
    }).unref();

    return { success: true, message: `Launched ${path.basename(filePath)} in native mpv (hwdec=auto)` };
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
