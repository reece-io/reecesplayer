import React, { useEffect, useRef } from 'react';
import { MousePointerClick } from 'lucide-react';
import {
  VirtualCursorGlow,
  VirtualCursorSettings,
  VirtualCursorSize,
  VirtualCursorStyle,
} from '@shared/types';
import type { VirtualCursorSpeedMode } from '../hooks/useGamepadNavigation';
import { XboxButtonGlyph, XboxGlyphCombo } from './XboxButtonGlyph';

interface VirtualCursorOverlayProps {
  visible: boolean;
  initialPos?: { x: number; y: number };
  subscribeCursorMove: (listener: (x: number, y: number, pressed?: boolean) => void) => () => void;
  cursorSettings: VirtualCursorSettings;
  speedMode?: VirtualCursorSpeedMode;
  showGuide?: boolean;
  classicUiMode?: boolean;
  reduceMotion?: boolean;
}

const SPEED_BADGE: Record<VirtualCursorSpeedMode, { label: string; toneClass: string }> = {
  precision: { label: 'Fine 0.45x', toneClass: 'border-sky-300/45 bg-sky-400/15 text-sky-100' },
  normal: { label: 'Normal 1.0x', toneClass: 'border-white/25 bg-white/10 text-slate-100' },
  rapid: { label: 'Rapid 1.6x', toneClass: 'border-amber-300/45 bg-amber-400/15 text-amber-100' },
};

const SIZE_PX: Record<VirtualCursorSize, number> = {
  small: 24,
  medium: 32,
  large: 42,
  'tv-xl': 54,
};

const GLOW_CONFIG: Record<
  VirtualCursorGlow,
  { haloOpacity: number; haloScale: number; shadowBlur: number; rimOpacity: number }
> = {
  subtle: { haloOpacity: 0.16, haloScale: 1.25, shadowBlur: 10, rimOpacity: 0.78 },
  balanced: { haloOpacity: 0.3, haloScale: 1.48, shadowBlur: 18, rimOpacity: 0.92 },
  vivid: { haloOpacity: 0.48, haloScale: 1.72, shadowBlur: 28, rimOpacity: 1 },
};

function renderCursorGlyph(
  style: VirtualCursorStyle,
  sizePx: number,
  glow: VirtualCursorGlow
): React.ReactNode {
  const g = GLOW_CONFIG[glow];

  if (style === 'modern-pointer') {
    return (
      <svg
        width={sizePx}
        height={sizePx}
        viewBox="0 0 36 36"
        style={{
          filter: `drop-shadow(0 4px ${Math.round(g.shadowBlur * 0.7)}px rgba(0, 0, 0, 0.75)) drop-shadow(0 0 ${Math.round(
            g.shadowBlur * 0.65
          )}px rgba(248, 250, 252, ${g.haloOpacity}))`,
        }}
      >
        <path
          d="M6 4.5 L6 28.5 L12.6 22.8 L17.3 31.5 L21.1 29.4 L16.4 20.8 L26.2 20.8 Z"
          fill="#0b101b"
          fillOpacity="0.92"
          stroke="#f8fafc"
          strokeOpacity={g.rimOpacity}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M8.4 8.5 L8.4 23.2 L12.8 19.4 L21.2 19.4 Z"
          fill="#f8fafc"
          fillOpacity="0.16"
        />
      </svg>
    );
  }

  if (style === 'precision-dot') {
    const core = Math.max(8, Math.round(sizePx * 0.28));
    return (
      <div
        className="relative flex items-center justify-center rounded-full"
        style={{
          width: sizePx,
          height: sizePx,
          border: `1.5px solid rgba(248, 250, 252, ${g.rimOpacity * 0.72})`,
          background:
            'radial-gradient(circle, rgba(248,250,252,0.14) 0%, rgba(10,14,24,0.45) 68%, transparent 100%)',
          boxShadow: `0 0 ${g.shadowBlur}px rgba(248, 250, 252, ${g.haloOpacity}), 0 6px 16px rgba(0, 0, 0, 0.72)`,
        }}
      >
        <span
          className="rounded-full bg-[#f8fafc]"
          style={{
            width: core,
            height: core,
            boxShadow: '0 0 0 2px rgba(7, 9, 14, 0.88)',
          }}
        />
      </div>
    );
  }

  if (style === 'luminous-halo') {
    const inner = Math.max(10, Math.round(sizePx * 0.34));
    return (
      <div
        className="relative flex items-center justify-center rounded-full"
        style={{
          width: sizePx,
          height: sizePx,
          background: `radial-gradient(circle, rgba(248,250,252,${Math.min(
            0.35,
            g.haloOpacity * 0.9
          )}) 0%, rgba(56,189,248,${g.haloOpacity * 0.45}) 48%, rgba(7,9,14,0.12) 74%, transparent 100%)`,
          border: `2px solid rgba(248, 250, 252, ${g.rimOpacity})`,
          boxShadow: `0 0 ${g.shadowBlur}px rgba(248, 250, 252, ${g.haloOpacity}), inset 0 1px 0 rgba(255,255,255,0.55)`,
        }}
      >
        <span
          className="rounded-full bg-[#f8fafc]/95"
          style={{
            width: inner,
            height: inner,
            boxShadow: '0 0 12px rgba(248, 250, 252, 0.7)',
          }}
        />
      </div>
    );
  }

  // Default: 'console-ring' — PS5/Xbox glass ring with crisp inner specular ring & center dot
  const dot = Math.max(6, Math.round(sizePx * 0.18));
  return (
    <div
      className="relative flex items-center justify-center rounded-full"
      style={{
        width: sizePx,
        height: sizePx,
        background:
          'linear-gradient(160deg, rgba(248, 250, 252, 0.24), rgba(15, 20, 32, 0.48))',
        border: `2.5px solid rgba(248, 250, 252, ${g.rimOpacity})`,
        boxShadow: `0 0 0 2px rgba(7, 9, 14, 0.72), 0 0 ${g.shadowBlur}px rgba(248, 250, 252, ${g.haloOpacity}), inset 0 1px 0 rgba(255, 255, 255, 0.6)`,
      }}
    >
      <span
        className="rounded-full bg-[#f8fafc]"
        style={{
          width: dot,
          height: dot,
          boxShadow: '0 0 0 1.5px rgba(7, 9, 14, 0.75)',
        }}
      />
    </div>
  );
}

export const VirtualCursorOverlay: React.FC<VirtualCursorOverlayProps> = React.memo(
  ({
    visible,
    initialPos,
    subscribeCursorMove,
    cursorSettings,
    speedMode = 'normal',
    showGuide = true,
    classicUiMode = false,
    reduceMotion = false,
  }) => {
    const cursorElRef = useRef<HTMLDivElement | null>(null);
    const bubbleRefs = useRef<Array<HTMLSpanElement | null>>([null, null, null]);
    const bubbleIdxRef = useRef(0);
    const prevPressedRef = useRef(false);
    const lastTrailAtRef = useRef(0);
    const lastTrailPosRef = useRef({ x: 0, y: 0 });
    const sizePx = SIZE_PX[cursorSettings.size] ?? SIZE_PX.large;
    const glowCfg = GLOW_CONFIG[cursorSettings.glow] ?? GLOW_CONFIG.balanced;
    const offset = cursorSettings.style === 'modern-pointer' ? 5 : Math.round(sizePx / 2);
    const startX = Math.round((initialPos?.x ?? -120) - (initialPos ? offset : 0));
    const startY = Math.round((initialPos?.y ?? -120) - (initialPos ? offset : 0));

    useEffect(() => {
      if (!visible) return;
      const triggerBubble = (x: number, y: number, kind: 'press' | 'glide') => {
        if (reduceMotion) return;
        const pool = bubbleRefs.current;
        const bubble = pool[bubbleIdxRef.current % pool.length];
        bubbleIdxRef.current = (bubbleIdxRef.current + 1) % pool.length;
        if (!bubble || typeof bubble.animate !== 'function') return;

        const baseScale = kind === 'press' ? 0.55 : 0.35;
        const endScale = kind === 'press' ? 1.85 : 1.15;
        const driftX = kind === 'press' ? 0 : (Math.random() - 0.5) * 14;
        const driftY = kind === 'press' ? -4 : -14;
        const bx = Math.round(x - sizePx * 0.42);
        const by = Math.round(y - sizePx * 0.42);

        bubble.animate(
          [
            {
              opacity: kind === 'press' ? 0.72 : 0.36,
              transform: `translate3d(${bx}px, ${by}px, 0) scale(${baseScale})`,
            },
            {
              opacity: 0,
              transform: `translate3d(${Math.round(bx + driftX)}px, ${Math.round(
                by + driftY
              )}px, 0) scale(${endScale})`,
            },
          ],
          {
            duration: kind === 'press' ? 420 : 480,
            easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
            fill: 'forwards',
          }
        );
      };

      return subscribeCursorMove((x, y, pressed) => {
        if (cursorElRef.current) {
          const scale = pressed && !reduceMotion ? ' scale(0.88)' : '';
          cursorElRef.current.style.transform = `translate3d(${Math.round(x - offset)}px, ${Math.round(y - offset)}px, 0)${scale}`;
        }

        const isPressed = Boolean(pressed);
        if (isPressed && !prevPressedRef.current) {
          triggerBubble(x, y, 'press');
        } else {
          const now = performance.now();
          const dist = Math.hypot(x - lastTrailPosRef.current.x, y - lastTrailPosRef.current.y);
          if (dist > 28 && now - lastTrailAtRef.current > 120) {
            lastTrailAtRef.current = now;
            lastTrailPosRef.current = { x, y };
            triggerBubble(x, y, 'glide');
          }
        }
        prevPressedRef.current = isPressed;
      });
    }, [offset, reduceMotion, sizePx, subscribeCursorMove, visible]);

    if (!visible) return null;

    const bubblePx = Math.max(18, Math.round(sizePx * 0.84));
    const speedMeta = SPEED_BADGE[speedMode] ?? SPEED_BADGE.normal;
    const renderGuideStrip =
      !classicUiMode && showGuide && cursorSettings.showShortcutGuide !== false;

    return (
      <>
        {renderGuideStrip && (
          <div
            aria-hidden="true"
            className={`pointer-events-none fixed top-[4.65rem] left-1/2 -translate-x-1/2 z-[60] max-w-[min(94vw,66rem)] ${
              reduceMotion ? '' : 'transition-opacity duration-200'
            }`}
          >
            <div className="console-vc-guide glass-pill rounded-2xl px-4 py-2 border border-white/25 shadow-2xl flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-xs font-semibold text-[#F8FAFC]">
              <span className="inline-flex items-center gap-1.5 font-extrabold tracking-tight">
                <MousePointerClick className="h-3.5 w-3.5 text-slate-200 shrink-0" />
                <span>Virtual Cursor</span>
              </span>
              <span
                className={`px-2 py-0.5 rounded-full border text-[10px] font-mono uppercase tracking-wider ${speedMeta.toneClass}`}
              >
                {speedMeta.label}
              </span>
              <span className="opacity-30 hidden sm:inline">|</span>
              <span className="inline-flex items-center gap-1 text-slate-200">
                <XboxButtonGlyph button="L3" size="xs" />
                <span>Move</span>
              </span>
              <span className="inline-flex items-center gap-1 text-slate-200">
                <XboxButtonGlyph button="R3" size="xs" />
                <span>Scroll</span>
              </span>
              <span className="inline-flex items-center gap-1 text-slate-200">
                <XboxButtonGlyph button="A" size="xs" />
                <span>Click / Hold</span>
              </span>
              <span className="inline-flex items-center gap-1 text-slate-200">
                <XboxButtonGlyph button="X" size="xs" />
                <span>Right-Click</span>
              </span>
              <span className="inline-flex items-center gap-1 text-slate-200">
                <XboxGlyphCombo buttons={['LB', 'RB']} size="xs" />
                <span>Speed</span>
              </span>
              <span className="inline-flex items-center gap-1 text-slate-200">
                <XboxButtonGlyph button="Y" size="xs" />
                <span>Keyboard / Helper</span>
              </span>
              <span className="inline-flex items-center gap-1 text-slate-200">
                <XboxGlyphCombo buttons={['L3', 'R3']} size="xs" />
                <span>Exit</span>
              </span>
            </div>
          </div>
        )}
        {!reduceMotion && (
          <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[9998] overflow-hidden">
            {[0, 1, 2].map((idx) => (
              <span
                key={idx}
                ref={(el) => {
                  bubbleRefs.current[idx] = el;
                }}
                className="fixed left-0 top-0 rounded-full opacity-0 border border-white/55"
                style={{
                  width: bubblePx,
                  height: bubblePx,
                  background:
                    'radial-gradient(circle at 35% 35%, rgba(255,255,255,0.45), rgba(56,189,248,0.18) 60%, transparent 100%)',
                  willChange: 'transform, opacity',
                }}
              />
            ))}
          </div>
        )}
        <div
          ref={cursorElRef}
          aria-hidden="true"
          className="pointer-events-none fixed left-0 top-0 z-[9999]"
          style={{
            transform: `translate3d(${startX}px, ${startY}px, 0)`,
            willChange: 'transform',
          }}
        >
          <div className="relative flex items-center justify-center">
            {cursorSettings.style !== 'modern-pointer' && (
              <span
                className={`absolute rounded-full pointer-events-none ${
                  reduceMotion ? '' : 'transition-opacity duration-150'
                }`}
                style={{
                  width: Math.round(sizePx * glowCfg.haloScale),
                  height: Math.round(sizePx * glowCfg.haloScale),
                  background:
                    'radial-gradient(circle, rgba(248,250,252,0.45) 0%, rgba(56,189,248,0.18) 45%, transparent 72%)',
                  opacity: glowCfg.haloOpacity,
                }}
              />
            )}
            {renderCursorGlyph(cursorSettings.style, sizePx, cursorSettings.glow)}
          </div>
        </div>
      </>
    );
  }
);
