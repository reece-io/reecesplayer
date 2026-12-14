import os from 'os';
import si from 'systeminformation';
import { SystemTelemetry } from '../shared/types';

export class SystemMonitor {
  private cachedGpu = 'Detecting GPU...';
  private cachedOs = `${os.type()} ${os.release()}`;
  private cachedCpuModel = os.cpus()[0]?.model?.trim() || 'x64 Processor';
  private initializedStatic = false;

  async initStaticInfo(): Promise<void> {
    if (this.initializedStatic) return;
    this.initializedStatic = true;

    try {
      const [graphics, osInfo, cpu] = await Promise.all([
        si.graphics(),
        si.osInfo(),
        si.cpu(),
      ]);

      const primaryGpu =
        graphics.controllers.find((c) => !/microsoft basic/i.test(c.model || '')) ??
        graphics.controllers[0];
      if (primaryGpu?.model) {
        this.cachedGpu = primaryGpu.model.trim();
      }
      if (osInfo?.distro) {
        this.cachedOs = `${osInfo.distro} ${osInfo.release || ''}`.trim();
      }
      if (cpu?.brand) {
        this.cachedCpuModel = `${cpu.manufacturer} ${cpu.brand}`.trim();
      }
    } catch (err) {
      console.warn('Static hardware info detection partial fallback:', err);
    }
  }

  async getTelemetry(): Promise<SystemTelemetry> {
    if (!this.initializedStatic) {
      await this.initStaticInfo();
    }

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

    return {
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
    };
  }
}
