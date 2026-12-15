import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { XboxButtonGlyph } from './XboxButtonGlyph';

interface SplashScreenProps {
  visible: boolean;
  reduceMotion: boolean;
  onComplete: () => void;
}

const WORDMARK = "Reece's Player".split('');
const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

export const SplashScreen: React.FC<SplashScreenProps> = ({
  visible,
  reduceMotion,
  onComplete,
}) => {
  const [exiting, setExiting] = useState(false);
  const completedRef = useRef(false);

  const finishSplash = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    setExiting(true);
    window.setTimeout(
      () => {
        onComplete();
      },
      reduceMotion ? 160 : 340
    );
  }, [onComplete, reduceMotion]);

  // Auto-complete timeline (~2.4s flashy reveal, ~400ms in reduceMotion)
  useEffect(() => {
    if (!visible) return;
    const totalMs = reduceMotion ? 400 : 2120;
    const timer = window.setTimeout(finishSplash, totalMs);
    return () => window.clearTimeout(timer);
  }, [finishSplash, reduceMotion, visible]);

  // Instant skip via keyboard or any gamepad button press
  useEffect(() => {
    if (!visible) return;

    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      finishSplash();
    };
    window.addEventListener('keydown', onKeyDown, true);

    let rafId = 0;
    const initialPressed = new Set<string>();
    const snapshotPads = () => {
      const pads = navigator.getGamepads ? Array.from(navigator.getGamepads()).filter(Boolean) : [];
      for (const pad of pads) {
        if (!pad) continue;
        pad.buttons.forEach((b, idx) => {
          if (b.pressed || b.value > 0.55) initialPressed.add(`${pad.index}:${idx}`);
        });
      }
    };
    snapshotPads();

    const pollPad = () => {
      if (completedRef.current) return;
      const pads = navigator.getGamepads ? Array.from(navigator.getGamepads()).filter(Boolean) : [];
      for (const pad of pads) {
        if (!pad) continue;
        for (let idx = 0; idx < pad.buttons.length; idx++) {
          const pressed = Boolean(
            pad.buttons[idx]?.pressed || (pad.buttons[idx]?.value ?? 0) > 0.55
          );
          const key = `${pad.index}:${idx}`;
          if (pressed && !initialPressed.has(key)) {
            finishSplash();
            return;
          }
          if (!pressed && initialPressed.has(key)) {
            initialPressed.delete(key);
          }
        }
      }
      rafId = requestAnimationFrame(pollPad);
    };
    rafId = requestAnimationFrame(pollPad);

    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      cancelAnimationFrame(rafId);
    };
  }, [finishSplash, visible]);

  if (!visible) return null;

  return (
    <motion.div
      role="dialog"
      aria-label="Reece's Player Startup"
      onPointerDown={finishSplash}
      initial={{ opacity: 1 }}
      animate={
        exiting
          ? reduceMotion
            ? { opacity: 0 }
            : { opacity: 0, transform: 'scale(1.05)' }
          : { opacity: 1, transform: 'scale(1)' }
      }
      transition={
        reduceMotion ? { duration: 0.16, ease: 'easeOut' } : { duration: 0.34, ease: EASE_OUT }
      }
      className="fixed inset-0 z-[120] flex flex-col items-center justify-center overflow-hidden bg-[#04060c] select-none cursor-pointer"
    >
      {/* Stage 1: Multi-Stage Light-Blade Cinema Sweeps (GPU transform + opacity only) */}
      {!reduceMotion && (
        <>
          <motion.div
            aria-hidden="true"
            initial={{ transform: 'translate3d(-115%, -10%, 0) rotate(-14deg)', opacity: 0 }}
            animate={{
              transform: 'translate3d(120%, 10%, 0) rotate(-14deg)',
              opacity: [0, 0.72, 0],
            }}
            transition={{ duration: 1.05, delay: 0.06, ease: EASE_OUT }}
            className="pointer-events-none absolute inset-y-[-20%] w-64 blur-3xl"
            style={{
              background:
                'linear-gradient(90deg, transparent, rgba(56,189,248,0.45), rgba(248,250,252,0.42), transparent)',
            }}
          />
          <motion.div
            aria-hidden="true"
            initial={{ transform: 'translate3d(115%, 14%, 0) rotate(12deg)', opacity: 0 }}
            animate={{
              transform: 'translate3d(-120%, -12%, 0) rotate(12deg)',
              opacity: [0, 0.52, 0],
            }}
            transition={{ duration: 1.15, delay: 0.24, ease: EASE_OUT }}
            className="pointer-events-none absolute inset-y-[-20%] w-48 blur-3xl"
            style={{
              background:
                'linear-gradient(90deg, transparent, rgba(129,140,248,0.42), rgba(56,189,248,0.34), transparent)',
            }}
          />
        </>
      )}

      {/* Stage 2: Radial Chromatic / Specular Flare Pulse */}
      <motion.div
        aria-hidden="true"
        initial={reduceMotion ? { opacity: 0.32 } : { opacity: 0, transform: 'scale(0.68)' }}
        animate={
          reduceMotion
            ? { opacity: 0.32 }
            : { opacity: [0, 0.78, 0.38], transform: ['scale(0.68)', 'scale(1.18)', 'scale(1.04)'] }
        }
        transition={reduceMotion ? { duration: 0.25 } : { duration: 1.5, ease: EASE_OUT }}
        className="pointer-events-none absolute h-[560px] w-[560px] rounded-full blur-[110px]"
        style={{
          background:
            'radial-gradient(circle, rgba(248,250,252,0.32) 0%, rgba(56,189,248,0.34) 36%, rgba(129,140,248,0.22) 66%, transparent 100%)',
        }}
      />

      {/* Crisp Expanding Horizon Specular Flare Line */}
      {!reduceMotion && (
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 0, transform: 'scaleX(0.1)' }}
          animate={{ opacity: [0, 0.85, 0], transform: ['scaleX(0.1)', 'scaleX(1.15)', 'scaleX(1.5)'] }}
          transition={{ duration: 0.95, delay: 0.3, ease: EASE_OUT }}
          className="pointer-events-none absolute h-[2px] w-[72vw] max-w-[820px]"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(56,189,248,0.8) 30%, #FFFFFF 50%, rgba(129,140,248,0.8) 70%, transparent 100%)',
          }}
        />
      )}

      {/* Center Assembly: Kinetic Architectural Prism Logo + Wordmark */}
      <div className="relative z-10 flex flex-col items-center gap-8 px-8 text-center">
        <motion.div
          initial={
            reduceMotion
              ? { opacity: 0 }
              : { opacity: 0, transform: 'scale(0.84) translate3d(0, 18px, 0)' }
          }
          animate={
            reduceMotion
              ? { opacity: 1 }
              : { opacity: 1, transform: 'scale(1) translate3d(0, 0, 0)' }
          }
          transition={
            reduceMotion
              ? { duration: 0.2 }
              : { type: 'spring', stiffness: 260, damping: 20, mass: 0.85 }
          }
          className="relative h-36 w-36 rounded-[36px] border border-white/28 bg-gradient-to-br from-[#162038] via-[#0a0f1d] to-[#05070d] shadow-[0_32px_84px_-16px_rgba(0,0,0,0.94),0_0_64px_-10px_rgba(56,189,248,0.42),inset_0_1.5px_0_rgba(255,255,255,0.52)] flex items-center justify-center overflow-hidden"
        >
          {/* Specular Glass Blade Sweep Clipped Inside Monolith */}
          {!reduceMotion && (
            <motion.div
              aria-hidden="true"
              initial={{ transform: 'translate3d(-160%, 0, 0) skewX(-24deg)', opacity: 0 }}
              animate={{ transform: 'translate3d(185%, 0, 0) skewX(-24deg)', opacity: [0, 0.9, 0] }}
              transition={{ duration: 0.82, delay: 0.36, ease: EASE_OUT }}
              className="pointer-events-none absolute inset-y-0 w-16 bg-gradient-to-r from-transparent via-white/80 to-transparent"
            />
          )}

          {/* Animated Architectural Split-Prism Play Emblem (matches AppLogo.tsx 1:1) */}
          <svg width="108" height="108" viewBox="0 0 120 120" fill="none" aria-hidden="true">
            <defs>
              <linearGradient id="sp-blade" x1="36" y1="26" x2="92" y2="92" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="100%" stopColor="#DBEAFE" />
              </linearGradient>
              <linearGradient id="sp-accent" x1="28" y1="24" x2="92" y2="96" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#38BDF8" />
                <stop offset="100%" stopColor="#818CF8" />
              </linearGradient>
            </defs>

            {/* Broken Precision Orbital Arcs */}
            <motion.path
              d="M31 31 A41 41 0 0 1 89 31"
              stroke="rgba(248,250,252,0.34)"
              strokeWidth="2.6"
              strokeLinecap="round"
              initial={reduceMotion ? { opacity: 1 } : { opacity: 0, transform: 'translate3d(0, -10px, 0)' }}
              animate={{ opacity: 1, transform: 'translate3d(0, 0, 0)' }}
              transition={reduceMotion ? { duration: 0 } : { duration: 0.42, delay: 0.12, ease: EASE_OUT }}
            />
            <motion.path
              d="M89 89 A41 41 0 0 1 31 89"
              stroke="url(#sp-accent)"
              strokeWidth="3"
              strokeLinecap="round"
              initial={reduceMotion ? { opacity: 1 } : { opacity: 0, transform: 'translate3d(0, 10px, 0)' }}
              animate={{ opacity: 0.95, transform: 'translate3d(0, 0, 0)' }}
              transition={reduceMotion ? { duration: 0 } : { duration: 0.42, delay: 0.16, ease: EASE_OUT }}
            />

            {/* Secondary Cyan-Indigo Refracted Prism Facet */}
            <motion.path
              d="M37 33 L49 40 V80 L37 87 Z"
              fill="url(#sp-accent)"
              initial={
                reduceMotion
                  ? { opacity: 0.94 }
                  : { opacity: 0, transform: 'translate3d(-14px, 0, 0) scale(0.92)' }
              }
              animate={{ opacity: 0.94, transform: 'translate3d(0, 0, 0) scale(1)' }}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 320, damping: 20, delay: 0.2 }
              }
              style={{ transformOrigin: '43px 60px' }}
            />

            {/* Primary Pure-White Sculpted Prism Play Chevron */}
            <motion.path
              d="M53 34.5 L90.5 56.5 C93.2 58.1 93.2 61.9 90.5 63.5 L53 85.5 L53 71.5 L73 60 L53 48.5 Z"
              fill="url(#sp-blade)"
              initial={
                reduceMotion
                  ? { opacity: 1 }
                  : { opacity: 0, transform: 'translate3d(16px, 0, 0) scale(0.92)' }
              }
              animate={{ opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' }}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 300, damping: 18, delay: 0.26 }
              }
              style={{ transformOrigin: '70px 60px' }}
            />
          </svg>
        </motion.div>

        {/* Kinetic Staggered Wordmark Reveal */}
        <div className="space-y-3">
          <h1
            className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[#F8FAFC] flex items-center justify-center flex-wrap"
            aria-label="Reece's Player"
          >
            {WORDMARK.map((char, idx) =>
              reduceMotion ? (
                <span key={idx} className={char === ' ' ? 'w-3.5' : ''}>
                  {char}
                </span>
              ) : (
                <motion.span
                  key={idx}
                  initial={{
                    opacity: 0,
                    transform: 'translate3d(0, 18px, 0) scale(0.94)',
                  }}
                  animate={{
                    opacity: 1,
                    transform: 'translate3d(0, 0, 0) scale(1)',
                  }}
                  transition={{
                    duration: 0.3,
                    delay: 0.28 + idx * 0.028,
                    ease: EASE_OUT,
                  }}
                  className={char === ' ' ? 'w-3.5 inline-block' : 'inline-block'}
                >
                  {char}
                </motion.span>
              )
            )}
          </h1>

          <motion.div
            initial={reduceMotion ? { opacity: 0.85 } : { opacity: 0, transform: 'translate3d(0, 8px, 0)' }}
            animate={{ opacity: 0.86, transform: 'translate3d(0, 0, 0)' }}
            transition={reduceMotion ? { duration: 0.2 } : { duration: 0.34, delay: 0.72, ease: EASE_OUT }}
            className="text-xs lg:text-sm font-mono uppercase tracking-[0.3em] text-sky-200/80"
          >
            4K Living-Room Console OS
          </motion.div>
        </div>
      </div>

      {/* Subtle Skip Hint */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.7 }}
        transition={{ duration: 0.28, delay: reduceMotion ? 0 : 0.65 }}
        className="absolute bottom-10 flex items-center gap-2.5 text-xs lg:text-sm font-medium text-slate-300"
      >
        <XboxButtonGlyph button="A" size="xs" />
        <span>Press any button to continue</span>
      </motion.div>
    </motion.div>
  );
};
