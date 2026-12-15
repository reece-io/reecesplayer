import React, { useEffect, useRef } from 'react';
import {
  VirtualCursorGlow,
  VirtualCursorSettings,
  VirtualCursorSize,
  VirtualCursorStyle,
} from '@shared/types';

interface VirtualCursorOverlayProps {
  visible: boolean;
  subscribeCursorMove: (listener: (x: number, y: number, pressed?: boolean) => void) => () => void;
  cursorSettings: VirtualCursorSettings;
  reduceMotion?: boolean;
}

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
  ({ visible, subscribeCursorMove, cursorSettings, reduceMotion = false }) => {
    const cursorElRef = useRef<HTMLDivElement | null>(null);
    const sizePx = SIZE_PX[cursorSettings.size] ?? SIZE_PX.large;
    const glowCfg = GLOW_CONFIG[cursorSettings.glow] ?? GLOW_CONFIG.balanced;
    const offset = cursorSettings.style === 'modern-pointer' ? 5 : Math.round(sizePx / 2);

    useEffect(() => {
      if (!visible) return;
      return subscribeCursorMove((x, y, pressed) => {
        if (cursorElRef.current) {
          const scale = pressed && !reduceMotion ? ' scale(0.88)' : '';
          cursorElRef.current.style.transform = `translate3d(${Math.round(x - offset)}px, ${Math.round(y - offset)}px, 0)${scale}`;
        }
      });
    }, [offset, reduceMotion, subscribeCursorMove, visible]);

    if (!visible) return null;

    return (
      <div
        ref={cursorElRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-[9999]"
        style={{
          transform: 'translate3d(-120px, -120px, 0)',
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
    );
  }
);
