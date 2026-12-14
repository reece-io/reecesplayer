import { useEffect, useState } from 'react';
import { SystemTelemetry } from '@shared/types';

const FALLBACK_TELEMETRY: SystemTelemetry = {
  cpuUsage: 0,
  cpuModel: 'Initializing...',
  cpuCores: 0,
  ramUsedGB: 0,
  ramTotalGB: 0,
  ramPercent: 0,
  gpuName: 'Detecting GPU...',
  osName: 'Windows',
  hostname: 'WORKSTATION',
  uptimeSeconds: 0,
};

export function useSystemStats(): SystemTelemetry {
  const [stats, setStats] = useState<SystemTelemetry>(FALLBACK_TELEMETRY);

  useEffect(() => {
    let mounted = true;
    window.electronAPI?.system
      .getTelemetry()
      .then((initial) => {
        if (mounted) setStats(initial);
      })
      .catch(() => undefined);

    const unsub = window.electronAPI?.system.subscribeTelemetry((next) => {
      if (mounted) setStats(next);
    });

    return () => {
      mounted = false;
      unsub?.();
    };
  }, []);

  return stats;
}
