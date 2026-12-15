import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Download,
  Film,
  FolderOpen,
  Gamepad2,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import {
  ConsolePlatform,
  ControllerDbStatus,
  EmulatorInfo,
  EmulatorInstallProgress,
  MediaRuntimeId,
  MediaRuntimeInfo,
  VcRedistStatus,
  XboxSystemStatus,
} from '@shared/types';
import { XboxIcon } from '../components/XboxIcon';
import { AnimatedHeading } from '../components/AnimatedHeading';
import { XboxButtonGlyph } from '../components/XboxButtonGlyph';
import { XboxSystemFilesCard } from '../components/XboxSystemFilesCard';
import { ControllerProfileSyncButton } from '../components/ControllerProfileSyncButton';

interface EngineSetupPageProps {
  emulators: EmulatorInfo[];
  mediaRuntimes: MediaRuntimeInfo[];
  vcRedist: VcRedistStatus | null;
  controllerDb: ControllerDbStatus | null;
  progress: EmulatorInstallProgress | null;
  runtimesDir: string;
  xboxStatus: XboxSystemStatus | null;
  reduceMotion?: boolean;
  focusPlatform?: ConsolePlatform | null;
  onConsumeFocusPlatform?: () => void;
  onBackToVault?: () => void;
  onRefreshStatuses: () => Promise<void>;
}

export const EngineSetupPage: React.FC<EngineSetupPageProps> = ({
  emulators,
  mediaRuntimes,
  vcRedist,
  controllerDb,
  progress,
  runtimesDir,
  xboxStatus,
  reduceMotion = false,
  focusPlatform,
  onConsumeFocusPlatform,
  onBackToVault,
  onRefreshStatuses,
}) => {
  const [busyTarget, setBusyTarget] = useState<string | null>(null);
  const [engineFilter, setEngineFilter] = useState<'all' | ConsolePlatform>(focusPlatform ?? 'all');
  const emulatorsSectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!focusPlatform) return;
    setEngineFilter(focusPlatform);
    const timer = window.setTimeout(() => {
      emulatorsSectionRef.current?.scrollIntoView({
        behavior: reduceMotion ? 'auto' : 'smooth',
        block: 'start',
      });
      onConsumeFocusPlatform?.();
    }, 120);
    return () => window.clearTimeout(timer);
  }, [focusPlatform, onConsumeFocusPlatform, reduceMotion]);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const handleInstallOne = async (platform: ConsolePlatform) => {
    setBusyTarget(platform);
    setStatusMessage(null);
    try {
      const res = await window.electronAPI.emulators.installOne(platform);
      setStatusMessage({ type: res.success ? 'success' : 'error', text: res.message });
      await onRefreshStatuses();
    } finally {
      setBusyTarget(null);
    }
  };

  const handleInstallMediaRuntime = async (id: MediaRuntimeId) => {
    setBusyTarget(id);
    setStatusMessage(null);
    try {
      const res = await window.electronAPI.emulators.installMediaRuntime(id);
      setStatusMessage({ type: res.success ? 'success' : 'error', text: res.message });
      await onRefreshStatuses();
    } finally {
      setBusyTarget(null);
    }
  };

  const handleInstallAll = async () => {
    setBusyTarget('all');
    setStatusMessage(null);
    try {
      const res = await window.electronAPI.emulators.installAll();
      setStatusMessage({ type: res.success ? 'success' : 'error', text: res.message });
      await onRefreshStatuses();
    } finally {
      setBusyTarget(null);
    }
  };

  const handleInstallVcRedist = async () => {
    setBusyTarget('vcredist');
    setStatusMessage(null);
    try {
      const res = await window.electronAPI.emulators.installVcRedist();
      setStatusMessage({ type: res.success ? 'success' : 'error', text: res.message });
      await onRefreshStatuses();
    } finally {
      setBusyTarget(null);
    }
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="glass-panel rounded-[26px] px-6 py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <AnimatedHeading
          as="h1"
          size="app"
          title="Engine Setup & Dependencies"
          reduceMotion={reduceMotion}
          eyebrow={
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
              <Wrench className="h-3.5 w-3.5 text-slate-300" />
              <span>Portable Runtime &amp; Media Manager</span>
            </div>
          }
          subtitle={
            <>
              Downloads, extracts, and configures portable emulators, FFmpeg/mpv media engines, and
              SDL controller databases in{' '}
              <code className="font-mono text-slate-300">{runtimesDir || './runtimes/'}</code>
            </>
          }
        />

        <div className="flex flex-wrap items-center gap-3">
          {onBackToVault && (
            <button
              type="button"
              data-nav-item
              onClick={onBackToVault}
              className="console-btn glass-pill px-4 py-2.5 rounded-2xl text-sm font-bold text-[#F8FAFC] hover:border-white/30 flex items-center gap-2"
            >
              <ArrowLeft className="h-4 w-4 text-slate-200" />
              <span>Retro Vault</span>
              <XboxButtonGlyph button="B" size="xs" />
            </button>
          )}

          <button
            type="button"
            data-nav-item
            onClick={() => window.electronAPI.emulators.openRuntimesFolder()}
            className="console-btn glass-pill px-4 py-2.5 rounded-2xl text-sm font-bold text-slate-200 hover:border-white/25 flex items-center gap-2"
          >
            <FolderOpen className="h-4 w-4 text-slate-300" />
            <span>Open ./runtimes/</span>
          </button>

          <button
            type="button"
            data-nav-item
            onClick={onRefreshStatuses}
            className="console-btn glass-pill px-4 py-2.5 rounded-2xl text-sm font-bold text-slate-200 hover:border-white/25 flex items-center gap-2"
          >
            <RefreshCw className="h-4 w-4 text-slate-300" />
            <span>Recheck</span>
          </button>

          <button
            type="button"
            data-nav-item
            disabled={busyTarget !== null}
            onClick={handleInstallAll}
            className="console-btn px-6 py-2.5 rounded-2xl bg-[#F4F7FB] hover:bg-white text-sm lg:text-base font-extrabold text-slate-950 flex items-center gap-2 disabled:opacity-60"
          >
            {busyTarget === 'all' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            <span>Install / Update All</span>
          </button>
        </div>
      </div>

      {/* Active Progress Bar */}
      {busyTarget !== null && progress && (
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={reduceMotion ? { duration: 0 } : { duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
          className="glass-panel rounded-2xl p-4 border border-white/20 space-y-2.5"
        >
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 font-semibold text-[#F4F7FB]">
              <Loader2 className="h-4 w-4 animate-spin text-slate-200" />
              <span>{progress.message}</span>
            </div>
            <div className="font-mono text-slate-300">
              {progress.downloadedMB !== undefined
                ? `${progress.downloadedMB} MB${progress.totalMB ? ` / ${progress.totalMB} MB` : ''} · `
                : ''}
              {progress.percent}%
            </div>
          </div>
          <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#F4F7FB] transition-all duration-300"
              style={{ width: `${Math.max(4, progress.percent)}%` }}
            />
          </div>
        </motion.div>
      )}

      {statusMessage && (
        <div
          className={`rounded-2xl px-4 py-3 border text-xs flex items-center gap-2.5 ${
            statusMessage.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-400/30 text-emerald-200'
              : 'bg-rose-500/10 border-rose-400/30 text-rose-200'
          }`}
        >
          {statusMessage.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* System Dependencies: VC++ x64 & SDL Controller DB */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="glass-panel rounded-2xl p-5 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div
              className={`h-11 w-11 rounded-2xl flex items-center justify-center shrink-0 border ${
                vcRedist?.installed
                  ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300'
                  : 'bg-amber-500/15 border-amber-400/30 text-amber-300'
              }`}
            >
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm font-bold text-white">Visual C++ 2015–2022 (x64)</h2>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                    vcRedist?.installed
                      ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                      : 'bg-amber-500/20 border-amber-400/40 text-amber-300'
                  }`}
                >
                  {vcRedist?.installed ? vcRedist.version || 'INSTALLED' : 'REQUIRED'}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                {vcRedist?.details || 'Checking Windows runtime libraries...'}
              </p>
            </div>
          </div>
          <button
            type="button"
            data-nav-item
            disabled={busyTarget !== null}
            onClick={handleInstallVcRedist}
            className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-xs font-semibold text-white shrink-0"
          >
            {vcRedist?.installed ? 'Repair' : 'Install'}
          </button>
        </div>

        <div className="glass-panel rounded-2xl p-5 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div
              className={`h-11 w-11 rounded-2xl flex items-center justify-center shrink-0 border ${
                controllerDb?.installed
                  ? 'bg-emerald-500/12 border-emerald-400/30 text-emerald-300'
                  : 'bg-white/[0.06] border-white/14 text-slate-200'
              }`}
            >
              <Gamepad2 className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm font-bold text-[#F4F7FB]">SDL GameControllerDB</h2>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full border bg-white/[0.06] border-white/14 text-slate-200">
                  {controllerDb?.installed
                    ? `${controllerDb.mappingCount} Mappings`
                    : 'Not Synced'}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Syncs SDL mappings, then re-applies PCSX2, DuckStation, Dolphin, Stella &amp; xemu profiles.
              </p>
            </div>
          </div>
          <ControllerProfileSyncButton
            disabled={busyTarget !== null && busyTarget !== 'controllerdb'}
            variant="primary"
            onBusyChange={(busy) => setBusyTarget(busy ? 'controllerdb' : null)}
            onRefreshStatuses={onRefreshStatuses}
            onResult={(res) =>
              setStatusMessage({ type: res.success ? 'success' : 'error', text: res.message })
            }
          />
        </div>
      </div>

      {/* Universal 4K Media Runtimes (FFmpeg + mpv) */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
          <Film className="h-4 w-4 text-slate-300" />
          <span>Universal Media Engines</span>
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {mediaRuntimes.map((rt) => {
            const isBusy = busyTarget === rt.id || busyTarget === 'all';
            return (
              <div
                key={rt.id}
                className="glass-panel rounded-3xl p-5 flex flex-col justify-between gap-4 border border-white/10"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-mono uppercase text-slate-400">
                        {rt.sourceRepo}
                      </div>
                      <h3 className="text-base font-bold text-[#F4F7FB]">{rt.name}</h3>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                        rt.installed
                          ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                          : 'bg-white/[0.06] border-white/12 text-slate-400'
                      }`}
                    >
                      {rt.installed ? rt.version || 'Installed' : 'Not Installed'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300/90 leading-relaxed">{rt.description}</p>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    data-nav-item
                    disabled={busyTarget !== null}
                    onClick={() => handleInstallMediaRuntime(rt.id)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition disabled:opacity-50 ${
                      rt.installed
                        ? 'bg-white/10 hover:bg-white/15 text-[#F4F7FB] border border-white/12'
                        : 'bg-[#F4F7FB] hover:bg-white text-slate-950 font-extrabold'
                    }`}
                  >
                    {isBusy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Download className="h-3.5 w-3.5" />
                    )}
                    <span>{rt.installed ? 'Update Runtime' : 'Download & Install'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Retro Emulator Cards */}
      <div ref={emulatorsSectionRef} className="space-y-3 scroll-mt-6">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
          <Gamepad2 className="h-4 w-4 text-slate-300" />
          <span>Retro Console Emulators</span>
        </h2>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-nav-item
            onClick={() => setEngineFilter('all')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
              engineFilter === 'all'
                ? 'text-[#F4F7FB] border-white/35 bg-white/[0.16]'
                : 'glass-pill text-slate-300 hover:text-white'
            }`}
          >
            All Consoles
          </button>
          {emulators.map((emu) => {
            const isActive = engineFilter === emu.id;
            return (
              <button
                key={emu.id}
                type="button"
                data-nav-item
                onClick={() => setEngineFilter(emu.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border flex items-center gap-1.5 transition ${
                  isActive
                    ? 'text-[#F4F7FB] border-white/35 bg-white/[0.16]'
                    : 'glass-pill text-slate-300 hover:text-white'
                }`}
              >
                {emu.id === 'xbox' && <XboxIcon className="h-3.5 w-3.5 text-emerald-400" />}
                <span>{emu.name}</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {emulators
            .filter((emu) => engineFilter === 'all' || emu.id === engineFilter)
            .map((emu) => {
            const isThisBusy = busyTarget === emu.id || busyTarget === 'all';
            return (
              <div
                key={emu.id}
                className="glass-panel rounded-3xl p-5 flex flex-col justify-between gap-4 border border-white/10"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      {emu.id === 'xbox' && (
                        <div className="h-9 w-9 rounded-2xl bg-white/[0.07] border border-white/14 flex items-center justify-center text-emerald-400 shrink-0">
                          <XboxIcon className="h-5 w-5" />
                        </div>
                      )}
                      <div>
                        <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                          {emu.name}
                        </div>
                        <h3 className="text-lg font-bold text-[#F4F7FB]">{emu.emulatorName}</h3>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold border flex items-center gap-1.5 ${
                          emu.installed
                            ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                            : 'bg-white/[0.06] border-white/12 text-slate-400'
                        }`}
                      >
                        {emu.installed ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Installed</span>
                          </>
                        ) : (
                          <span>Not Installed</span>
                        )}
                      </span>
                      {emu.installed && emu.controllerConfigured && (
                        <span className="text-[10px] font-mono text-slate-300">
                          Pad Auto-Configured
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-slate-300/90 leading-relaxed">{emu.description}</p>

                  {emu.id === 'xbox' && (
                    <XboxSystemFilesCard
                      xboxStatus={xboxStatus}
                      variant="compact"
                      disabled={busyTarget !== null}
                      onRefreshStatuses={onRefreshStatuses}
                      onResult={(res) =>
                        setStatusMessage({
                          type: res.success ? 'success' : 'error',
                          text: res.message,
                        })
                      }
                    />
                  )}

                  <div className="rounded-xl bg-black/30 border border-white/[0.07] p-3 space-y-1 text-[11px] font-mono">
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">Version:</span>
                      <span className="text-slate-200">{emu.version || '—'}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">Source:</span>
                      <span className="text-slate-300">{emu.sourceRepo}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">Formats:</span>
                      <span className="text-slate-300 truncate">
                        {emu.supportedExtensions.join(' ')}
                      </span>
                    </div>
                    {emu.executablePath && (
                      <div
                        className="pt-1 border-t border-white/5 text-slate-400 truncate"
                        title={emu.executablePath}
                      >
                        EXE: {emu.executablePath}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    data-nav-item
                    disabled={busyTarget !== null}
                    onClick={() => handleInstallOne(emu.id)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition disabled:opacity-50 ${
                      emu.installed
                        ? 'bg-white/10 hover:bg-white/15 text-[#F4F7FB] border border-white/12'
                        : 'bg-[#F4F7FB] hover:bg-white text-slate-950 font-extrabold'
                    }`}
                  >
                    {isThisBusy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Download className="h-3.5 w-3.5" />
                    )}
                    <span>{emu.installed ? 'Update / Reinstall' : 'Download & Install'}</span>
                  </button>
                </div>
              </div>
            );
            })}
        </div>
      </div>
    </div>
  );
};
