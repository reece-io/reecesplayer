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

  // Auto-complete timeline (~2.2s full animation, ~400ms in reduceMotion)
  useEffect(() => {
    if (!visible) return;
    const totalMs = reduceMotion ? 400 : 1920;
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
          const pressed = Boolean(pad.buttons[idx]?.pressed || (pad.buttons[idx]?.value ?? 0) > 0.55);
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
            : { opacity: 0, transform: 'scale(1.045)' }
          : { opacity: 1, transform: 'scale(1)' }
      }
      transition={
        reduceMotion
          ? { duration: 0.16, ease: 'easeOut' }
          : { duration: 0.34, ease: EASE_OUT }
      }
      className="fixed inset-0 z-[120] flex flex-col items-center justify-center overflow-hidden bg-[#05070c] select-none cursor-pointer"
    >
      {/* Ambient Radial Light Bloom (GPU transform + opacity only) */}
      <motion.div
        aria-hidden="true"
        initial={reduceMotion ? { opacity: 0.3 } : { opacity: 0, transform: 'scale(0.84)' }}
        animate={
          reduceMotion
            ? { opacity: 0.32 }
            : { opacity: [0, 0.55, 0.38], transform: ['scale(0.84)', 'scale(1.12)', 'scale(1.02)'] }
        }
        transition={reduceMotion ? { duration: 0.25 } : { duration: 1.55, ease: EASE_OUT }}
        className="pointer-events-none absolute h-[520px] w-[520px] rounded-full blur-[110px]"
        style={{
          background:
            'radial-gradient(circle, rgba(248,250,252,0.28) 0%, rgba(56,189,248,0.26) 42%, rgba(99,102,241,0.16) 72%, transparent 100%)',
        }}
      />

      {/* Secondary playful counter-bloom */}
      {!reduceMotion && (
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 0, transform: 'translate3d(-40px, 30px, 0) scale(0.9)' }}
          animate={{ opacity: [0, 0.35, 0.18], transform: 'translate3d(20px, -16px, 0) scale(1.06)' }}
          transition={{ duration: 1.8, ease: EASE_OUT }}
          className="pointer-events-none absolute h-[380px] w-[380px] rounded-full blur-[90px]"
          style={{
            background:
              'radial-gradient(circle, rgba(168,85,247,0.34) 0%, rgba(56,189,248,0.16) 55%, transparent 100%)',
          }}
        />
      )}

      {/* Center Assembly: Sculpted Vector Emblem + Kinetic Wordmark */}
      <div className="relative z-10 flex flex-col items-center gap-7 px-8 text-center">
        {/* Layered Geometric Reece's Player Console Emblem */}
        <motion.div
          initial={
            reduceMotion
              ? { opacity: 0 }
              : { opacity: 0, transform: 'scale(0.88) translate3d(0, 14px, 0)' }
          }
          animate={
            reduceMotion
              ? { opacity: 1 }
              : { opacity: 1, transform: 'scale(1) translate3d(0, 0, 0)' }
          }
          transition={
            reduceMotion
              ? { duration: 0.22 }
              : { type: 'spring', stiffness: 250, damping: 20, mass: 0.9 }
          }
          className="relative h-32 w-32 rounded-[34px] border border-white/25 bg-gradient-to-br from-white/[0.14] via-[#0e1424]/85 to-[#060911]/95 shadow-[0_28px_72px_-16px_rgba(0,0,0,0.9),0_0_48px_-8px_rgba(248,250,252,0.24),inset_0_1px_0_rgba(255,255,255,0.45)] flex items-center justify-center overflow-hidden"
        >
          {/* Luminous diagonal sheen sweep clipped inside the emblem */}
          {!reduceMotion && (
            <motion.div
              aria-hidden="true"
              initial={{ transform: 'translate3d(-145%, 0, 0) skewX(-22deg)', opacity: 0 }}
              animate={{ transform: 'translate3d(165%, 0, 0) skewX(-22deg)', opacity: [0, 0.75, 0] }}
              transition={{ duration: 0.85, delay: 0.32, ease: EASE_OUT }}
              className="pointer-events-none absolute inset-y-0 w-16 bg-gradient-to-r from-transparent via-white/70 to-transparent"
            />
          )}

          {/* Multi-layer Vector Console Crest */}
          <svg width="82" height="82" viewBox="0 0 84 84" fill="none" aria-hidden="true">
            {/* Outer orbital arc */}
            <motion.circle
              cx="42"
              cy="42"
              r="34"
              stroke="rgba(248, 250, 252, 0.22)"
              strokeWidth="2.2"
              initial={reduceMotion ? { opacity: 1 } : { opacity: 0, transform: 'scale(0.92)' }}
              animate={{ opacity: 1, transform: 'scale(1)' }}
              transition={reduceMotion ? { duration: 0 } : { duration: 0.45, delay: 0.08, ease: EASE_OUT }}
              style={{ transformOrigin: '42px 42px' }}
            />

            {/* Precision console ring accents */}
            <motion.path
              d="M21 17.5 A32 32 0 0 1 63 17.5"
              stroke="#F8FAFC"
              strokeWidth="3"
              strokeLinecap="round"
              initial={reduceMotion ? { opacity: 1 } : { opacity: 0, transform: 'translate3d(0, -6px, 0)' }}
              animate={{ opacity: 0.92, transform: 'translate3d(0, 0, 0)' }}
              transition={reduceMotion ? { duration: 0 } : { duration: 0.4, delay: 0.14, ease: EASE_OUT }}
            />
            <motion.path
              d="M63 66.5 A32 32 0 0 1 21 66.5"
              stroke="#38BDF8"
              strokeWidth="3"
              strokeLinecap="round"
              initial={reduceMotion ? { opacity: 1 } : { opacity: 0, transform: 'translate3d(0, 6px, 0)' }}
              animate={{ opacity: 0.88, transform: 'translate3d(0, 0, 0)' }}
              transition={reduceMotion ? { duration: 0 } : { duration: 0.4, delay: 0.18, ease: EASE_OUT }}
            />

            {/* Sculpted Center Play Prism */}
            <motion.path
              d="M33.5 26.5 L57.5 42 L33.5 57.5 Z"
              fill="#F8FAFC"
              stroke="#FFFFFF"
              strokeWidth="1.5"
              strokeLinejoin="round"
              initial={
                reduceMotion
                  ? { opacity: 1 }
                  : { opacity: 0, transform: 'scale(0.9) translate3d(-5px, 0, 0)' }
              }
              animate={{ opacity: 1, transform: 'scale(1) translate3d(0, 0, 0)' }}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 300, damping: 18, delay: 0.22 }
              }
              style={{ transformOrigin: '43px 42px' }}
            />

            {/* Inner precision cut */}
            <motion.path
              d="M36.5 34 L48.5 42 L36.5 50 Z"
              fill="#0A0F1D"
              fillOpacity="0.22"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.25, delay: reduceMotion ? 0 : 0.34 }}
            />
          </svg>
        </motion.div>

        {/* Kinetic Staggered Letter Reveal for "Reece's Player" */}
        <div className="space-y-2.5">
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
                    transform: 'translate3d(0, 16px, 0) scale(0.95)',
                  }}
                  animate={{
                    opacity: 1,
                    transform: 'translate3d(0, 0, 0) scale(1)',
                  }}
                  transition={{
                    duration: 0.28,
                    delay: 0.22 + idx * 0.028,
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
            animate={{ opacity: 0.82, transform: 'translate3d(0, 0, 0)' }}
            transition={reduceMotion ? { duration: 0.2 } : { duration: 0.32, delay: 0.65, ease: EASE_OUT }}
            className="text-xs lg:text-sm font-mono uppercase tracking-[0.28em] text-slate-300"
          >
            4K Living-Room Console OS
          </motion.div>
        </div>
      </div>

      {/* Subtle Skip Hint */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.68 }}
        transition={{ duration: 0.28, delay: reduceMotion ? 0 : 0.55 }}
        className="absolute bottom-10 flex items-center gap-2.5 text-xs lg:text-sm font-medium text-slate-300"
      >
        <XboxButtonGlyph button="A" size="xs" />
        <span>Press any button to continue</span>
      </motion.div>
    </motion.div>
  );
};
