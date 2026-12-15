import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FolderOpen,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { XboxSystemFileKind, XboxSystemStatus } from '@shared/types';
import { getConnectedControllerIds } from '../hooks/useGamepadNavigation';
import { XboxIcon } from './XboxIcon';

interface XboxSystemFilesCardProps {
  xboxStatus: XboxSystemStatus | null;
  configuredPaths?: {
    mcpx?: string;
    bios?: string;
    hdd?: string;
  };
  variant: 'compact' | 'panel';
  disabled?: boolean;
  onRefreshStatuses: () => Promise<void>;
  onResult?: (result: { success: boolean; message: string }) => void;
}

export function getMissingXboxFiles(xboxStatus: XboxSystemStatus | null): string[] {
  if (!xboxStatus) return ['mcpx_1.0.bin', 'Flash BIOS (.bin)', 'xbox_hdd.qcow2'];
  const missing: string[] = [];
  if (!xboxStatus.mcpx.ready) missing.push('mcpx_1.0.bin');
  if (!xboxStatus.bios.ready) missing.push('Flash BIOS (.bin)');
  if (!xboxStatus.hdd.ready) missing.push('xbox_hdd.qcow2');
  return missing;
}

export const XboxSystemFilesCard: React.FC<XboxSystemFilesCardProps> = ({
  xboxStatus,
  configuredPaths,
  variant,
  disabled = false,
  onRefreshStatuses,
  onResult,
}) => {
  const [busyAction, setBusyAction] = useState<XboxSystemFileKind | 'apply' | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const missingFiles = getMissingXboxFiles(xboxStatus);
  const isDisabled = disabled || busyAction !== null;

  const files: Array<{
    kind: XboxSystemFileKind;
    label: string;
    defaultFileName: string;
    resolvedPath: string;
    ready: boolean;
  }> = [
    {
      kind: 'mcpx',
      label: 'MCPX Boot ROM',
      defaultFileName: 'mcpx_1.0.bin',
      resolvedPath: xboxStatus?.mcpx.path || configuredPaths?.mcpx || '',
      ready: Boolean(xboxStatus?.mcpx.ready),
    },
    {
      kind: 'bios',
      label: 'Flash BIOS',
      defaultFileName: 'Complex_4627.bin',
      resolvedPath: xboxStatus?.bios.path || configuredPaths?.bios || '',
      ready: Boolean(xboxStatus?.bios.ready),
    },
    {
      kind: 'hdd',
      label: 'Xbox HDD',
      defaultFileName: 'xbox_hdd.qcow2',
      resolvedPath: xboxStatus?.hdd.path || configuredPaths?.hdd || '',
      ready: Boolean(xboxStatus?.hdd.ready),
    },
  ];

  const handleImport = async (kind: XboxSystemFileKind) => {
    setBusyAction(kind);
    setFeedback(null);
    try {
      const res = await window.electronAPI.emulators.importXboxSystemFile(kind);
      setFeedback({ ok: res.success, message: res.message });
      onResult?.(res);
      await onRefreshStatuses();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Xbox system file import failed.';
      setFeedback({ ok: false, message });
      onResult?.({ success: false, message });
    } finally {
      setBusyAction(null);
    }
  };

  const handleApplyConfig = async () => {
    setBusyAction('apply');
    setFeedback(null);
    try {
      const res = await window.electronAPI.emulators.applyXboxConfig(getConnectedControllerIds());
      setFeedback({ ok: res.success, message: res.message });
      onResult?.(res);
      await onRefreshStatuses();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to write xemu.toml.';
      setFeedback({ ok: false, message });
      onResult?.({ success: false, message });
    } finally {
      setBusyAction(null);
    }
  };

  if (variant === 'compact') {
    return (
      <div className="rounded-xl bg-black/30 border border-emerald-400/20 p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-slate-200">System Files Readiness</span>
          <span
            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
              xboxStatus?.ready
                ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                : 'bg-amber-500/20 border-amber-400/40 text-amber-300'
            }`}
          >
            {xboxStatus?.ready
              ? 'READY TO BOOT'
              : missingFiles.length > 0
              ? `${missingFiles.length} MISSING`
              : 'FILES REQUIRED'}
          </span>
        </div>

        {files.map((item) => (
          <div
            key={item.kind}
            className="flex items-center justify-between gap-2 bg-white/[0.03] rounded-lg px-2.5 py-1.5"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`h-2 w-2 rounded-full shrink-0 ${
                  item.ready ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
              />
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-white truncate">{item.label}</div>
                <div
                  className="text-[10px] font-mono text-slate-500 truncate"
                  title={item.resolvedPath || `Missing ${item.defaultFileName}`}
                >
                  {item.ready ? item.resolvedPath || item.defaultFileName : `Missing: ${item.defaultFileName}`}
                </div>
              </div>
            </div>
            <button
              type="button"
              data-nav-item
              disabled={isDisabled}
              onClick={() => handleImport(item.kind)}
              className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/35 text-[10px] font-bold text-emerald-200 hover:bg-emerald-500/30 shrink-0 disabled:opacity-50"
            >
              {busyAction === item.kind ? 'Importing...' : item.ready ? 'Replace' : 'Select'}
            </button>
          </div>
        ))}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <p className="text-[10px] text-slate-400 leading-relaxed flex-1">
            {missingFiles.length > 0 ? (
              <>
                Missing for boot: <span className="text-amber-300 font-mono">{missingFiles.join(', ')}</span>.
                Copied to <code className="font-mono text-slate-300">runtimes/xemu/bios/</code>.
              </>
            ) : (
              <>
                All system files verified in <code className="font-mono text-slate-300">runtimes/xemu/bios/</code>.
              </>
            )}
          </p>
          <button
            type="button"
            data-nav-item
            disabled={isDisabled}
            onClick={handleApplyConfig}
            className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 border border-white/10 text-[10px] font-semibold text-slate-200 flex items-center gap-1 shrink-0 disabled:opacity-50"
          >
            {busyAction === 'apply' ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <RefreshCw className="h-3 w-3 text-emerald-300" />
            )}
            <span>Apply xemu.toml</span>
          </button>
        </div>

        {feedback && (
          <div
            className={`rounded-lg px-2.5 py-1.5 border text-[10px] flex items-center gap-1.5 ${
              feedback.ok
                ? 'bg-emerald-500/10 border-emerald-400/30 text-emerald-200'
                : 'bg-amber-500/10 border-amber-400/30 text-amber-200'
            }`}
          >
            {feedback.ok ? (
              <CheckCircle2 className="h-3 w-3 shrink-0" />
            ) : (
              <AlertCircle className="h-3 w-3 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <section className="glass-panel rounded-3xl p-5 space-y-4 border border-emerald-400/25">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-bold text-white flex items-center gap-2">
          <XboxIcon className="h-4 w-4 text-emerald-300" />
          <span>Original Xbox System Files (xemu)</span>
        </h2>
        <div className="flex items-center gap-2">
          <button
            type="button"
            data-nav-item
            disabled={isDisabled}
            onClick={handleApplyConfig}
            className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white flex items-center gap-1.5 disabled:opacity-50"
          >
            {busyAction === 'apply' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-300" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5 text-emerald-300" />
            )}
            <span>Apply xemu.toml</span>
          </button>
          <span
            className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${
              xboxStatus?.ready
                ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                : 'bg-amber-500/20 border-amber-400/40 text-amber-300'
            }`}
          >
            {xboxStatus?.ready
              ? 'xemu READY'
              : !xboxStatus?.executableReady
              ? 'xemu NOT INSTALLED'
              : `${missingFiles.length} FILE${missingFiles.length === 1 ? '' : 'S'} MISSING`}
          </span>
        </div>
      </div>

      <p className="text-xs text-slate-400 leading-relaxed">
        xemu needs an MCPX Boot ROM, a 1.0 Flash BIOS, and a pre-formatted{' '}
        <code className="font-mono text-slate-300">xbox_hdd.qcow2</code>. Select each file once to
        copy it to <code className="font-mono text-slate-300">runtimes/xemu/bios/</code> and write{' '}
        <code className="font-mono text-slate-300">xemu.toml</code>.
        {missingFiles.length > 0 && (
          <span className="text-amber-300 ml-1">
            Missing: {missingFiles.join(', ')}.
          </span>
        )}
      </p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        {files.map((item) => (
          <div
            key={item.kind}
            className="rounded-2xl bg-black/25 border border-white/10 p-3 space-y-2 flex flex-col justify-between"
          >
            <div className="flex items-center gap-2">
              <span
                className={`h-2 w-2 rounded-full shrink-0 ${
                  item.ready ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
              />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white">{item.label}</div>
                <div className="text-[10px] font-mono text-slate-500 truncate">
                  {item.defaultFileName}
                </div>
              </div>
            </div>
            <div
              className="text-[10px] font-mono text-slate-400 truncate"
              title={item.resolvedPath || 'Not configured yet'}
            >
              {item.ready ? item.resolvedPath : 'Not configured yet'}
            </div>
            <button
              type="button"
              data-nav-item
              disabled={isDisabled}
              onClick={() => handleImport(item.kind)}
              className="px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/35 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/30 flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              {busyAction === item.kind ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <FolderOpen className="h-3.5 w-3.5" />
              )}
              <span>{item.ready ? 'Replace File' : 'Select File'}</span>
            </button>
          </div>
        ))}
      </div>

      {feedback && (
        <div
          className={`rounded-xl px-3 py-2 border text-[11px] flex items-center gap-2 ${
            feedback.ok
              ? 'bg-emerald-500/10 border-emerald-400/30 text-emerald-200'
              : 'bg-amber-500/10 border-amber-400/30 text-amber-200'
          }`}
        >
          {feedback.ok ? (
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}
    </section>
  );
};
