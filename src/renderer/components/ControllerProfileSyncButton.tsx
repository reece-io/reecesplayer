import React, { useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import { getConnectedControllerIds } from '../hooks/useGamepadNavigation';

interface ControllerProfileSyncButtonProps {
  disabled?: boolean;
  variant?: 'primary' | 'secondary';
  label?: string;
  onRefreshStatuses?: () => Promise<void>;
  onResult?: (result: { success: boolean; message: string }) => void;
  onBusyChange?: (busy: boolean) => void;
}

export const ControllerProfileSyncButton: React.FC<ControllerProfileSyncButtonProps> = ({
  disabled = false,
  variant = 'primary',
  label = 'Re-apply Controller Profiles',
  onRefreshStatuses,
  onResult,
  onBusyChange,
}) => {
  const [busy, setBusy] = useState(false);

  const handleSync = async () => {
    setBusy(true);
    onBusyChange?.(true);
    try {
      const res = await window.electronAPI.emulators.syncControllerDb(getConnectedControllerIds());
      onResult?.(res);
      await onRefreshStatuses?.();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Controller profile update failed.';
      onResult?.({ success: false, message });
    } finally {
      setBusy(false);
      onBusyChange?.(false);
    }
  };

  const className =
    variant === 'primary'
      ? 'px-3.5 py-2 rounded-xl bg-cyan-400 text-slate-950 text-xs font-bold shrink-0 hover:brightness-110 flex items-center gap-1.5 disabled:opacity-60'
      : 'px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white flex items-center gap-1.5 disabled:opacity-60';

  return (
    <button
      type="button"
      data-nav-item
      disabled={disabled || busy}
      onClick={handleSync}
      className={className}
    >
      {busy ? (
        <Loader2
          className={`h-3.5 w-3.5 animate-spin ${variant === 'primary' ? 'text-slate-950' : 'text-cyan-300'}`}
        />
      ) : (
        <RefreshCw
          className={`h-3.5 w-3.5 ${variant === 'primary' ? 'text-slate-950' : 'text-cyan-300'}`}
        />
      )}
      <span>{label}</span>
    </button>
  );
};
