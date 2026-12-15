import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { XboxButtonGlyph } from './XboxButtonGlyph';
import { uiAudio } from '../utils/uiAudio';

interface SplashScreenProps {
  visible: boolean;
  reduceMotion: boolean;
  onComplete: () => void;
}

const WORDMARK = "Reece's Player".split('');
const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];
const EASE_CINEMA: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const SplashScreen: React.FC<SplashScreenProps> = ({
  visible,
  reduceMotion,
  onComplete,
}) => {
  const [exiting, setExiting] = useState(false);
  const completedRef = useRef(false);
  const soundPlayedRef = useRef(false);

  const finishSplash = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    setExiting(true);
    window.setTimeout(
      () => {
        onComplete();
      },
      reduceMotion ? 160 : 380
    );
  }, [onComplete, reduceMotion]);

  // Play cinematic Xbox / PlayStation-inspired console boot chime once when splash opens
  useEffect(() => {
    if (!visible || soundPlayedRef.current) return;
    soundPlayedRef.current = true;
    const soundTimer = window.setTimeout(
      () => {
        uiAudio.playStartupSplashSound();
      },
      reduceMotion ? 10 : 60
    );
    return () => window.clearTimeout(soundTimer);
  }, [reduceMotion, visible]);

  // Auto-complete timeline (~2.8s console boot choreography, ~400ms in reduceMotion)
  useEffect(() => {
    if (!visible) return;
    const totalMs = reduceMotion ? 400 : 2720;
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
            : { opacity: 0, transform: 'scale(1.06)' }
          : { opacity: 1, transform: 'scale(1)' }
      }
      transition={
        reduceMotion ? { duration: 0.16, ease: 'easeOut' } : { duration: 0.38, ease: EASE_OUT }
      }
      className="fixed inset-0 z-[120] flex flex-col items-center justify-center overflow-hidden bg-[#02040a] select-none cursor-pointer"
    >
      {/* Stage 0: Deep Dark-to-Light Console Stage Illumination */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0 }}
        animate={reduceMotion ? { opacity: 0.45 } : { opacity: [0, 0.85, 0.58] }}
        transition={reduceMotion ? { duration: 0.25 } : { duration: 2.1, ease: EASE_CINEMA }}
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 75% 60% at 50% 48%, rgba(56,189,248,0.18) 0%, rgba(99,102,241,0.1) 36%, rgba(2,4,10,0.98) 76%)',
        }}
      />

      {/* Stage 1: Concentric Xbox/PS5 Energy Pulse Waves + Volumetric Light Rays */}
      {!reduceMotion && (
        <>
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0, transform: 'scale(0.45)' }}
            animate={{ opacity: [0, 0.72, 0], transform: ['scale(0.45)', 'scale(1.55)', 'scale(2.15)'] }}
            transition={{ duration: 1.55, delay: 0.14, ease: EASE_CINEMA }}
            className="pointer-events-none absolute h-[320px] w-[320px] rounded-full border border-sky-300/55 shadow-[0_0_52px_rgba(56,189,248,0.5)]"
          />
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0, transform: 'scale(0.5)' }}
            animate={{ opacity: [0, 0.5, 0], transform: ['scale(0.5)', 'scale(1.75)', 'scale(2.45)'] }}
            transition={{ duration: 1.75, delay: 0.32, ease: EASE_CINEMA }}
            className="pointer-events-none absolute h-[320px] w-[320px] rounded-full border border-indigo-300/40"
          />

          {/* Volumetric Diagonal God-Ray Sweeps */}
          <motion.div
            aria-hidden="true"
            initial={{ transform: 'translate3d(-120%, -12%, 0) rotate(-18deg)', opacity: 0 }}
            animate={{
              transform: 'translate3d(125%, 12%, 0) rotate(-18deg)',
              opacity: [0, 0.78, 0],
            }}
            transition={{ duration: 1.25, delay: 0.08, ease: EASE_OUT }}
            className="pointer-events-none absolute inset-y-[-25%] w-72 blur-3xl"
            style={{
              background:
                'linear-gradient(90deg, transparent, rgba(56,189,248,0.48), rgba(248,250,252,0.52), transparent)',
            }}
          />
          <motion.div
            aria-hidden="true"
            initial={{ transform: 'translate3d(120%, 14%, 0) rotate(16deg)', opacity: 0 }}
            animate={{
              transform: 'translate3d(-125%, -14%, 0) rotate(16deg)',
              opacity: [0, 0.56, 0],
            }}
            transition={{ duration: 1.35, delay: 0.28, ease: EASE_OUT }}
            className="pointer-events-none absolute inset-y-[-25%] w-56 blur-3xl"
            style={{
              background:
                'linear-gradient(90deg, transparent, rgba(129,140,248,0.46), rgba(56,189,248,0.36), transparent)',
            }}
          />

          {/* Anamorphic Horizon Flare Bar */}
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0, transform: 'scaleX(0.08)' }}
            animate={{
              opacity: [0, 0.95, 0.18, 0],
              transform: ['scaleX(0.08)', 'scaleX(1.05)', 'scaleX(1.45)', 'scaleX(1.7)'],
            }}
            transition={{ duration: 1.35, delay: 0.34, ease: EASE_CINEMA }}
            className="pointer-events-none absolute h-[2px] w-[78vw] max-w-[960px]"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(56,189,248,0.85) 28%, #FFFFFF 50%, rgba(129,140,248,0.85) 72%, transparent 100%)',
              boxShadow: '0 0 28px rgba(56,189,248,0.8)',
            }}
          />
        </>
      )}

      {/* Stage 2: Core Volumetric Bloom Halo Behind Sculpted Crest */}
      <motion.div
        aria-hidden="true"
        initial={reduceMotion ? { opacity: 0.34 } : { opacity: 0, transform: 'scale(0.68)' }}
        animate={
          reduceMotion
            ? { opacity: 0.34 }
            : {
                opacity: [0, 0.88, 0.46],
                transform: ['scale(0.68)', 'scale(1.22)', 'scale(1.04)'],
              }
        }
        transition={reduceMotion ? { duration: 0.25 } : { duration: 1.85, ease: EASE_CINEMA }}
        className="pointer-events-none absolute h-[580px] w-[580px] rounded-full blur-[110px]"
        style={{
          background:
            'radial-gradient(circle, rgba(248,250,252,0.38) 0%, rgba(56,189,248,0.36) 34%, rgba(129,140,248,0.22) 64%, transparent 100%)',
        }}
      />

      {/* Center Assembly: 3D-Perspective Sculpted Split-Prism Emblem + Wordmark Lockup */}
      <div
        className="relative z-10 flex flex-col items-center gap-8 px-8 text-center"
        style={{ perspective: '900px' }}
      >
        <motion.div
          initial={
            reduceMotion
              ? { opacity: 0 }
              : { opacity: 0, transform: 'scale(0.84) rotateX(16deg) translate3d(0, 22px, 0)' }
          }
          animate={
            reduceMotion
              ? { opacity: 1 }
              : { opacity: 1, transform: 'scale(1) rotateX(0deg) translate3d(0, 0, 0)' }
          }
          transition={
            reduceMotion
              ? { duration: 0.2 }
              : { type: 'spring', stiffness: 220, damping: 20, mass: 0.9, delay: 0.14 }
          }
          className="relative h-40 w-40 rounded-[38px] border border-white/30 bg-gradient-to-br from-[#192642] via-[#0b1121] to-[#04070e] shadow-[0_38px_96px_-14px_rgba(0,0,0,0.96),0_0_78px_-8px_rgba(56,189,248,0.5),inset_0_1.5px_0_rgba(255,255,255,0.62)] flex items-center justify-center overflow-hidden"
        >
          {/* Specular Glass Blade Sweep Clipped Inside Monolith */}
          {!reduceMotion && (
            <motion.div
              aria-hidden="true"
              initial={{ transform: 'translate3d(-170%, 0, 0) skewX(-24deg)', opacity: 0 }}
              animate={{ transform: 'translate3d(195%, 0, 0) skewX(-24deg)', opacity: [0, 0.95, 0] }}
              transition={{ duration: 0.9, delay: 0.52, ease: EASE_OUT }}
              className="pointer-events-none absolute inset-y-0 w-20 bg-gradient-to-r from-transparent via-white/85 to-transparent"
            />
          )}

          {/* Animated Architectural Split-Prism Play Emblem (matches AppLogo.tsx 1:1) */}
          <svg width="116" height="116" viewBox="0 0 120 120" fill="none" aria-hidden="true">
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
              stroke="rgba(248,250,252,0.38)"
              strokeWidth="2.8"
              strokeLinecap="round"
              initial={reduceMotion ? { opacity: 1 } : { opacity: 0, transform: 'translate3d(0, -12px, 0)' }}
              animate={{ opacity: 1, transform: 'translate3d(0, 0, 0)' }}
              transition={reduceMotion ? { duration: 0 } : { duration: 0.48, delay: 0.22, ease: EASE_OUT }}
            />
            <motion.path
              d="M89 89 A41 41 0 0 1 31 89"
              stroke="url(#sp-accent)"
              strokeWidth="3.2"
              strokeLinecap="round"
              initial={reduceMotion ? { opacity: 1 } : { opacity: 0, transform: 'translate3d(0, 12px, 0)' }}
              animate={{ opacity: 0.96, transform: 'translate3d(0, 0, 0)' }}
              transition={reduceMotion ? { duration: 0 } : { duration: 0.48, delay: 0.28, ease: EASE_OUT }}
            />

            {/* Secondary Cyan-Indigo Refracted Prism Facet */}
            <motion.path
              d="M37 33 L49 40 V80 L37 87 Z"
              fill="url(#sp-accent)"
              initial={
                reduceMotion
                  ? { opacity: 0.94 }
                  : { opacity: 0, transform: 'translate3d(-16px, 0, 0) scale(0.92)' }
              }
              animate={{ opacity: 0.96, transform: 'translate3d(0, 0, 0) scale(1)' }}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 300, damping: 20, delay: 0.34 }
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
                  : { opacity: 0, transform: 'translate3d(18px, 0, 0) scale(0.92)' }
              }
              animate={{ opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' }}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 280, damping: 18, delay: 0.42 }
              }
              style={{ transformOrigin: '70px 60px' }}
            />
          </svg>
        </motion.div>

        {/* Kinetic Staggered Console Wordmark Lockup */}
        <div className="space-y-3">
          <h1
            className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[#F8FAFC] flex items-center justify-center flex-wrap drop-shadow-[0_6px_28px_rgba(56,189,248,0.28)]"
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
                    duration: 0.34,
                    delay: 0.46 + idx * 0.03,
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
            animate={{ opacity: 0.88, transform: 'translate3d(0, 0, 0)' }}
            transition={reduceMotion ? { duration: 0.2 } : { duration: 0.42, delay: 0.96, ease: EASE_OUT }}
            className="text-xs lg:text-sm font-mono uppercase tracking-[0.34em] text-sky-200/85"
          >
            4K Living-Room Console OS
          </motion.div>
        </div>
      </div>

      {/* Subtle Skip Hint */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.72 }}
        transition={{ duration: 0.3, delay: reduceMotion ? 0 : 0.85 }}
        className="absolute bottom-10 flex items-center gap-2.5 text-xs lg:text-sm font-medium text-slate-300"
      >
        <XboxButtonGlyph button="A" size="xs" />
        <span>Press any button to continue</span>
      </motion.div>
    </motion.div>
  );
};
