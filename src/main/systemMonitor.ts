import os from 'os';
import si from 'systeminformation';
import {
  DetectedHardwareReport,
  HardwareTierId,
  SystemTelemetry,
} from '../shared/types';
import { DEFAULT_HARDWARE_TIER } from '../shared/defaults';

function detectGpuVendor(vendorRaw: string, modelRaw: string): 'nvidia' | 'amd' | 'intel' | 'unknown' {
  const combined = `${vendorRaw} ${modelRaw}`.toLowerCase();
  if (/nvidia|geforce|quadro|rtx|gtx|gt\s*\d/.test(combined)) return 'nvidia';
  if (/amd|radeon|ati|rx\s*\d|vega|rdna/.test(combined)) return 'amd';
  if (/intel|arc|iris|uhd|hd graphics/.test(combined)) return 'intel';
  return 'unknown';
}

function isIntegratedGpu(vendor: 'nvidia' | 'amd' | 'intel' | 'unknown', modelRaw: string, vramMB: number): boolean {
  const m = modelRaw.toLowerCase();
  if (vendor === 'nvidia') return false;
  if (vendor === 'intel') {
    // Intel Arc dGPUs are discrete; UHD/HD/Iris are integrated
    return !/\barc\b/.test(m);
  }
  if (vendor === 'amd') {
    if (/\brx\s*\d|firepro|pro\s*w\d|radeon\s*(vii|r9|r7|hd\s*7|hd\s*8)/.test(m)) return false;
    if (/radeon\(tm\) graphics|vega\s*(3|6|7|8|9|10|11)|780m|680m|890m|integrated/.test(m)) {
      return true;
    }
    return vramMB > 0 && vramMB <= 1024;
  }
  return vramMB <= 1024;
}

function buildHardwareReport(params: {
  cpuBrand: string;
  cpuPhysicalCores: number;
  cpuLogicalCores: number;
  cpuSpeedGHz: number;
  gpuModel: string;
  gpuVendorRaw: string;
  gpuVramMB: number;
  ramTotalGB: number;
}): DetectedHardwareReport {
  const gpuVendor = detectGpuVendor(params.gpuVendorRaw, params.gpuModel);
  const integrated = isIntegratedGpu(gpuVendor, params.gpuModel, params.gpuVramMB);
  const modelLower = params.gpuModel.toLowerCase();

  // Compute composite hardware score (0–100) from GPU class/VRAM, CPU cores/clock, and RAM
  let gpuScore = 25;
  if (integrated) {
    gpuScore = /780m|890m|680m|iris\s*xe|arc\s*graphics/.test(modelLower) ? 38 : 20;
  } else if (
    /\brtx\s*(30|40|50)\d\d|\brx\s*(6[789]00|7[789]00|9070)|\barc\s*a7/.test(modelLower) ||
    params.gpuVramMB >= 7500
  ) {
    gpuScore = 92;
  } else if (
    /\brtx\s*20\d\d|\bgtx\s*(1660|1070|1080)|\brx\s*(5600|5700|6600|6650|7600)|\barc\s*a5/.test(modelLower) ||
    params.gpuVramMB >= 5500
  ) {
    gpuScore = 74;
  } else if (
    /\bgtx\s*(1050|1060|1650|960|970|980)|\brx\s*(470|480|570|580|590|6500)|\barc\s*a3/.test(modelLower) ||
    params.gpuVramMB >= 3500
  ) {
    gpuScore = 58;
  } else {
    // Entry discrete GPU (e.g. GT 1030, RX 550, GTX 750 Ti — 2 GB VRAM)
    gpuScore = 44;
  }

  const cpuScore = Math.min(
    100,
    Math.round(params.cpuPhysicalCores * 10 + params.cpuSpeedGHz * 8 + params.cpuLogicalCores * 2)
  );
  const ramScore = params.ramTotalGB >= 15.5 ? 90 : params.ramTotalGB >= 11 ? 70 : params.ramTotalGB >= 7.5 ? 52 : 30;
  const score = Math.round(gpuScore * 0.55 + cpuScore * 0.3 + ramScore * 0.15);

  let recommendedTier: HardwareTierId = 'balanced-1030';
  if (integrated && gpuScore < 35) {
    recommendedTier = 'low-spec';
  } else if (gpuScore >= 82 && params.ramTotalGB >= 15 && params.cpuPhysicalCores >= 6) {
    recommendedTier = 'high-end';
  } else if (gpuScore >= 60 && params.ramTotalGB >= 11.5) {
    recommendedTier = 'mid-range';
  } else if (gpuScore < 32 || params.ramTotalGB < 7.5) {
    recommendedTier = 'low-spec';
  } else {
    recommendedTier = 'balanced-1030';
  }

  // Note: GT 1030 lacks NVENC hardware encoder silicon
  const isNoNvencNvidia = /\bgt\s*(1030|710|720|730)|\bmx\s*(110|130|150|230|250|330|350|450)/.test(
    modelLower
  );
  const recommendedHwEncoder =
    gpuVendor === 'nvidia' && !isNoNvencNvidia
      ? 'NVENC (h264_nvenc)'
      : gpuVendor === 'amd'
      ? 'AMF (h264_amf)'
      : gpuVendor === 'intel'
      ? 'Quick Sync (h264_qsv)'
      : 'CPU Software (libx264)';

  const vramLabel =
    params.gpuVramMB >= 1024
      ? `${(params.gpuVramMB / 1024).toFixed(params.gpuVramMB % 1024 === 0 ? 0 : 1)} GB VRAM`
      : params.gpuVramMB > 0
      ? `${params.gpuVramMB} MB VRAM`
      : 'Shared VRAM';

  const expectations =
    recommendedTier === 'high-end'
      ? {
          uiAndAnimations:
            'Silky 60 FPS across all menus, full frosted glass effects, and maximum animated background detail at 4K.',
          media4kAndHdr: `Effortless 4K/60 direct playback, fast hardware video conversion (${recommendedHwEncoder}), and external HDR playback in mpv.`,
          retroAtariPs1: 'Flawless full-speed gaming at crisp high resolutions with zero slowdown.',
          retroGcPs2: 'Smooth 4K upscaling across GameCube, Wii, and PlayStation 2 games.',
          retroXbox: `Strong Original Xbox performance at crisp 2x resolution (${vramLabel} available).`,
        }
      : recommendedTier === 'mid-range'
      ? {
          uiAndAnimations:
            'Smooth 60 FPS menus with rich glass transparency and detailed animated backgrounds.',
          media4kAndHdr: `Smooth 4K playback and fast hardware video conversion (${recommendedHwEncoder}) for MKV movies.`,
          retroAtariPs1: 'Full-speed 60 FPS gaming with sharp upscaling and widescreen support.',
          retroGcPs2: 'Reliable 1440p–4K upscaling across GameCube, Wii, and PlayStation 2 titles.',
          retroXbox: `Solid Original Xbox performance at 2x resolution (${vramLabel}); switch to 1x on heavy games if needed.`,
        }
      : recommendedTier === 'balanced-1030'
      ? {
          uiAndAnimations:
            'Tuned for smooth 60 FPS couch navigation with balanced smoked glass and medium background detail.',
          media4kAndHdr: `Direct 4K movies play smoothly; MKV files convert smoothly using ${recommendedHwEncoder}.`,
          retroAtariPs1: 'Effortless full-speed 60 FPS on Atari 2600 and upscaled PlayStation 1 games.',
          retroGcPs2: 'Smooth 720p–1080p gameplay across most GameCube, Wii, and PlayStation 2 titles.',
          retroXbox: `Automatically set to 1x native scale (${vramLabel}) to keep Original Xbox games steady and smooth.`,
        }
      : {
          uiAndAnimations:
            'Tuned for lightweight speed: light glass blur, gentle motion, and low background load for steady menus.',
          media4kAndHdr: `Best with standard MP4 videos or external mpv playback; live conversion uses fast settings (${recommendedHwEncoder}).`,
          retroAtariPs1: 'Full-speed 60 FPS on Atari 2600 and PlayStation 1 games.',
          retroGcPs2: 'Playable at native resolution on GameCube, Wii, and PlayStation 2; heavier games may vary.',
          retroXbox:
            'Original Xbox games are demanding on integrated graphics — kept at native 1x scale so lighter titles run best.',
        };

  return {
    cpuBrand: params.cpuBrand,
    cpuPhysicalCores: params.cpuPhysicalCores,
    cpuLogicalCores: params.cpuLogicalCores,
    cpuSpeedGHz: params.cpuSpeedGHz,
    gpuModel: params.gpuModel,
    gpuVendor,
    gpuVramMB: params.gpuVramMB,
    gpuIsIntegrated: integrated,
    ramTotalGB: params.ramTotalGB,
    recommendedTier,
    recommendedHwEncoder,
    score,
    expectations,
  };
}

export class SystemMonitor {
  private cachedGpu = 'Detecting GPU...';
  private cachedOs = `${os.type()} ${os.release()}`;
  private cachedCpuModel = os.cpus()[0]?.model?.trim() || 'x64 Processor';
  private cachedReport: DetectedHardwareReport | null = null;
  private initializedStatic = false;
  private lastTelemetry: SystemTelemetry | null = null;
  private lastTelemetryAt = 0;
  private inFlightTelemetry: Promise<SystemTelemetry> | null = null;
  private static readonly TELEMETRY_CACHE_TTL_MS = 1800;

  getHardwareReport(): DetectedHardwareReport | null {
    return this.cachedReport;
  }

  getRecommendedTelemetryIntervalMs(tier?: HardwareTierId): number {
    const resolvedTier = tier ?? this.cachedReport?.recommendedTier ?? DEFAULT_HARDWARE_TIER;
    if (resolvedTier === 'low-spec') return 4500;
    if (resolvedTier === 'balanced-1030') return 3000;
    return 2000;
  }

  async initStaticInfo(): Promise<void> {
    if (this.initializedStatic) return;
    this.initializedStatic = true;

    const fallbackLogical = os.cpus().length || 4;
    const fallbackPhysical = Math.max(2, Math.floor(fallbackLogical / 2));
    const fallbackSpeed = Number(((os.cpus()[0]?.speed || 3000) / 1000).toFixed(2));
    const ramTotalGB = Math.round((os.totalmem() / 1024 ** 3) * 10) / 10;

    let gpuVendorRaw = '';
    let gpuVramMB = 0;
    let cpuPhysicalCores = fallbackPhysical;
    let cpuLogicalCores = fallbackLogical;
    let cpuSpeedGHz = fallbackSpeed;

    try {
      const [graphics, osInfo, cpu] = await Promise.all([
        si.graphics(),
        si.osInfo(),
        si.cpu(),
      ]);

      const realControllers = graphics.controllers.filter(
        (c) => c.model && !/microsoft basic|remote display|parsec|virtual/i.test(c.model)
      );
      // Prefer a discrete GPU if both iGPU and dGPU exist
      const discreteGpu = realControllers.find((c) => {
        const v = detectGpuVendor(c.vendor || '', c.model || '');
        return !isIntegratedGpu(v, c.model || '', c.vram || 0);
      });
      const primaryGpu = discreteGpu ?? realControllers[0] ?? graphics.controllers[0];

      if (primaryGpu?.model) {
        this.cachedGpu = primaryGpu.model.trim();
        gpuVendorRaw = primaryGpu.vendor || '';
        gpuVramMB = Math.round(primaryGpu.vram || 0);
      }
      if (osInfo?.distro) {
        this.cachedOs = `${osInfo.distro} ${osInfo.release || ''}`.trim();
      }
      if (cpu?.brand) {
        this.cachedCpuModel = `${cpu.manufacturer} ${cpu.brand}`.trim();
        cpuPhysicalCores = cpu.physicalCores || fallbackPhysical;
        cpuLogicalCores = cpu.cores || fallbackLogical;
        cpuSpeedGHz = Number((cpu.speed || fallbackSpeed).toFixed(2));
      }
    } catch (err) {
      console.warn('Static hardware info detection partial fallback:', err);
    }

    this.cachedReport = buildHardwareReport({
      cpuBrand: this.cachedCpuModel,
      cpuPhysicalCores,
      cpuLogicalCores,
      cpuSpeedGHz,
      gpuModel: this.cachedGpu,
      gpuVendorRaw,
      gpuVramMB,
      ramTotalGB,
    });
  }

  async getTelemetry(forceFresh = false): Promise<SystemTelemetry> {
    if (!this.initializedStatic) {
      await this.initStaticInfo();
    }

    const now = Date.now();
    if (!forceFresh && this.lastTelemetry && now - this.lastTelemetryAt < SystemMonitor.TELEMETRY_CACHE_TTL_MS) {
      return {
        ...this.lastTelemetry,
        uptimeSeconds: Math.floor(os.uptime()),
      };
    }

    if (this.inFlightTelemetry) {
      return this.inFlightTelemetry;
    }

    this.inFlightTelemetry = (async () => {
      let cpuUsage = 0;
      try {
        const load = await si.currentLoad();
        cpuUsage = Math.round(load.currentLoad * 10) / 10;
      } catch {
        cpuUsage = 0;
      }

      const totalBytes = os.totalmem();
      const freeBytes = os.freemem();
      const usedBytes = totalBytes - freeBytes;

      const ramTotalGB = Math.round((totalBytes / 1024 ** 3) * 10) / 10;
      const ramUsedGB = Math.round((usedBytes / 1024 ** 3) * 10) / 10;
      const ramPercent = Math.round((usedBytes / totalBytes) * 1000) / 10;

      const snapshot: SystemTelemetry = {
        cpuUsage,
        cpuModel: this.cachedCpuModel,
        cpuCores: os.cpus().length,
        ramUsedGB,
        ramTotalGB,
        ramPercent,
        gpuName: this.cachedGpu,
        osName: this.cachedOs,
        hostname: os.hostname(),
        uptimeSeconds: Math.floor(os.uptime()),
        hardwareReport: this.cachedReport ?? undefined,
      };
      this.lastTelemetry = snapshot;
      this.lastTelemetryAt = Date.now();
      return snapshot;
    })().finally(() => {
      this.inFlightTelemetry = null;
    });

    return this.inFlightTelemetry;
  }
}
