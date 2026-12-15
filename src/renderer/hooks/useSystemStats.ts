import { useEffect, useState } from 'react';
import { SystemTelemetry } from '@shared/types';

export const FALLBACK_TELEMETRY: SystemTelemetry = {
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

/**
 * Fetches static hardware info once without subscribing to 2-second CPU/RAM push updates.
 * Use this in top-level shells (App.tsx / HomePage.tsx) so live telemetry never causes
 * full-tree React re-renders.
 */
export function useStaticHardwareStats(): SystemTelemetry {
  const [stats, setStats] = useState<SystemTelemetry>(FALLBACK_TELEMETRY);

  useEffect(() => {
    let mounted = true;
    window.electronAPI?.system
      .getTelemetry()
      .then((initial) => {
        if (mounted && initial) setStats(initial);
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, []);

  return stats;
}

/**
 * Live 2-second CPU/RAM telemetry subscription.
 * Mount only inside isolated leaf components or open overlays (Guide, Control Center, Settings).
 */
export function useSystemStats(active = true): SystemTelemetry {
  const [stats, setStats] = useState<SystemTelemetry>(FALLBACK_TELEMETRY);

  useEffect(() => {
    if (!active) return;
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
  }, [active]);

  return stats;
}
