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
      ? 'px-3.5 py-2 rounded-xl bg-[#F4F7FB] text-slate-950 text-xs font-extrabold shrink-0 hover:bg-white flex items-center gap-1.5 disabled:opacity-60 transition'
      : 'px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-[#F4F7FB] flex items-center gap-1.5 disabled:opacity-60 transition';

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
          className={`h-3.5 w-3.5 animate-spin ${variant === 'primary' ? 'text-slate-950' : 'text-slate-200'}`}
        />
      ) : (
        <RefreshCw
          className={`h-3.5 w-3.5 ${variant === 'primary' ? 'text-slate-950' : 'text-slate-200'}`}
        />
      )}
      <span>{label}</span>
    </button>
  );
};
