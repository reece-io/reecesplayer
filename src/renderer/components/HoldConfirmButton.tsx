import React, { useCallback, useEffect, useRef, useState } from 'react';
import { uiAudio } from '../utils/uiAudio';

interface HoldConfirmButtonProps {
  onConfirm: () => void | Promise<void>;
  label: string;
  holdLabel?: string;
  icon?: React.ReactNode;
  variant?: 'danger' | 'amber' | 'neutral';
  holdDurationMs?: number;
  disabled?: boolean;
  ariaLabel?: string;
  title?: string;
  className?: string;
  compact?: boolean;
  reduceMotion?: boolean;
}

/**
 * Console-safe destructive/reset button requiring a continuous hold (Mouse, Enter/Space, or Gamepad A).
 * Releasing early triggers a smooth animated drain back to 0% rather than snapping or firing accidentally.
 */
export const HoldConfirmButton: React.FC<HoldConfirmButtonProps> = ({
  onConfirm,
  label,
  holdLabel = 'Hold to Confirm',
  icon,
  variant = 'danger',
  holdDurationMs = 850,
  disabled = false,
  ariaLabel,
  title,
  className = '',
  compact = false,
  reduceMotion = false,
}) => {
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const [completedPulse, setCompletedPulse] = useState(false);

  const btnRef = useRef<HTMLButtonElement | null>(null);
  const modeRef = useRef<'idle' | 'filling' | 'draining'>('idle');
  const progressRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number>(0);
  const onConfirmRef = useRef(onConfirm);
  onConfirmRef.current = onConfirm;

  const stopRaf = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const runLoop = useCallback(
    (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastFrameRef.current) / 1000));
      lastFrameRef.current = now;

      if (modeRef.current === 'filling') {
        const next = Math.min(1, progressRef.current + (dt * 1000) / Math.max(250, holdDurationMs));
        progressRef.current = next;
        setProgress(next);

        if (next >= 1) {
          modeRef.current = 'idle';
          stopRaf();
          setHolding(false);
          setCompletedPulse(true);
          uiAudio.playSuccess();
          void Promise.resolve(onConfirmRef.current()).finally(() => {
            window.setTimeout(() => {
              progressRef.current = 0;
              setProgress(0);
              setCompletedPulse(false);
            }, 420);
          });
          return;
        }
        rafRef.current = requestAnimationFrame(runLoop);
        return;
      }

      if (modeRef.current === 'draining') {
        // Smooth animated drain back to 0% when released early (~320ms full drain)
        const drainRate = 3.2;
        const next = Math.max(0, progressRef.current - dt * drainRate);
        progressRef.current = next;
        setProgress(next);

        if (next <= 0.002) {
          progressRef.current = 0;
          setProgress(0);
          modeRef.current = 'idle';
          stopRaf();
          return;
        }
        rafRef.current = requestAnimationFrame(runLoop);
        return;
      }

      stopRaf();
    },
    [holdDurationMs, stopRaf]
  );

  const beginHold = useCallback(() => {
    if (disabled || modeRef.current === 'filling') return;
    modeRef.current = 'filling';
    setHolding(true);
    setCompletedPulse(false);
    lastFrameRef.current = performance.now();
    uiAudio.playNavHorizontal();
    stopRaf();
    rafRef.current = requestAnimationFrame(runLoop);
  }, [disabled, runLoop, stopRaf]);

  const cancelHold = useCallback(() => {
    if (modeRef.current !== 'filling') return;
    setHolding(false);
    modeRef.current = 'draining';
    lastFrameRef.current = performance.now();
    stopRaf();
    rafRef.current = requestAnimationFrame(runLoop);
  }, [runLoop, stopRaf]);

  useEffect(() => {
    const el = btnRef.current;
    if (!el) return;
    const onHoldStart = () => beginHold();
    const onHoldEnd = () => cancelHold();
    el.addEventListener('reeces:hold-start', onHoldStart);
    el.addEventListener('reeces:hold-end', onHoldEnd);
    return () => {
      el.removeEventListener('reeces:hold-start', onHoldStart);
      el.removeEventListener('reeces:hold-end', onHoldEnd);
    };
  }, [beginHold, cancelHold]);

  useEffect(() => {
    const onGlobalRelease = () => cancelHold();
    window.addEventListener('pointerup', onGlobalRelease);
    window.addEventListener('pointercancel', onGlobalRelease);
    return () => {
      window.removeEventListener('pointerup', onGlobalRelease);
      window.removeEventListener('pointercancel', onGlobalRelease);
      stopRaf();
    };
  }, [cancelHold, stopRaf]);

  const fillBgClass =
    variant === 'danger'
      ? 'bg-gradient-to-r from-rose-500/80 via-rose-400/85 to-red-400/90'
      : variant === 'amber'
      ? 'bg-gradient-to-r from-amber-500/80 via-amber-400/85 to-yellow-300/90'
      : 'bg-gradient-to-r from-sky-400/70 via-white/80 to-white/90';

  const variantClasses =
    variant === 'danger'
      ? 'bg-rose-500/15 border-rose-400/40 text-rose-100 hover:border-rose-300/70'
      : variant === 'amber'
      ? 'bg-amber-500/15 border-amber-400/40 text-amber-100 hover:border-amber-300/70'
      : 'glass-pill border-white/20 text-[#F8FAFC] hover:border-white/40';

  return (
    <button
      ref={btnRef}
      type="button"
      data-nav-item
      data-hold-confirm="true"
      disabled={disabled}
      aria-label={ariaLabel || `${label} (${holdLabel})`}
      title={title || `${label} — ${holdLabel}`}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        beginHold();
      }}
      onPointerLeave={cancelHold}
      onBlur={cancelHold}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (!e.repeat) beginHold();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          cancelHold();
        }
      }}
      onClick={(e) => {
        // Prevent single instantaneous clicks from bypassing hold confirmation
        e.preventDefault();
      }}
      className={`console-btn relative overflow-hidden select-none border font-bold inline-flex items-center justify-center gap-2 disabled:opacity-45 ${
        compact ? 'px-3 py-1.5 rounded-xl text-xs min-h-[36px]' : 'px-5 py-2.5 rounded-2xl text-xs lg:text-sm'
      } ${variantClasses} ${completedPulse ? 'console-success-pulse' : ''} ${className}`}
    >
      {/* Smooth Hold / Drain Progress Bar */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 origin-left ${fillBgClass}`}
        style={{
          transform: `scaleX(${progress})`,
          opacity: progress > 0 ? (reduceMotion ? 0.48 : 0.42) : 0,
        }}
      />

      <span className="relative z-10 inline-flex items-center gap-2 pointer-events-none">
        {icon}
        <span>
          {holding
            ? `Hold… ${Math.round(progress * 100)}%`
            : progress > 0.02
            ? `${label} (Draining…)`
            : label}
        </span>
      </span>
    </button>
  );
};
