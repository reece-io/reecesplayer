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
 * Live CPU/RAM telemetry subscription.
 * Automatically pauses IPC subscription when hidden/unfocused or when caller marks inactive.
 */
export function useSystemStats(active = true): SystemTelemetry {
  const [stats, setStats] = useState<SystemTelemetry>(FALLBACK_TELEMETRY);
  const [windowVisible, setWindowVisible] = useState<boolean>(() =>
    typeof document === 'undefined' ? true : !document.hidden
  );

  useEffect(() => {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    const syncVisibility = () => {
      setWindowVisible(!document.hidden);
    };
    const onBlur = () => setWindowVisible(false);
    const onFocus = () => setWindowVisible(!document.hidden);
    document.addEventListener('visibilitychange', syncVisibility);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    return () => {
      document.removeEventListener('visibilitychange', syncVisibility);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  useEffect(() => {
    if (!active || !windowVisible) return;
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
  }, [active, windowVisible]);

  return stats;
}
