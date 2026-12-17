import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Keyboard, MousePointerClick, X } from 'lucide-react';
import {
  VirtualCursorGlow,
  VirtualCursorSettings,
  VirtualCursorSize,
  VirtualCursorStyle,
} from '@shared/types';
import type { VirtualCursorSpeedMode } from '../hooks/useGamepadNavigation';
import { uiAudio } from '../utils/uiAudio';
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
  topBarVisible?: boolean;
  onSelectSpeed?: (mode: VirtualCursorSpeedMode) => void;
  onOpenGuideMenu?: () => void;
  onOpenKeyboard?: () => void;
  onExitCursor?: () => void;
  onMarkDrawerHintSeen?: () => void;
}

const SPEED_BADGE: Record<VirtualCursorSpeedMode, { label: string; short: string; toneClass: string }> = {
  precision: {
    label: 'Fine 0.45x',
    short: '0.45x',
    toneClass: 'border-sky-300/45 bg-sky-400/15 text-sky-100',
  },
  normal: {
    label: 'Normal 1.0x',
    short: '1.0x',
    toneClass: 'border-white/25 bg-white/10 text-slate-100',
  },
  rapid: {
    label: 'Rapid 1.6x',
    short: '1.6x',
    toneClass: 'border-amber-300/45 bg-amber-400/15 text-amber-100',
  },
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

const IDLE_RETRACT_MS = 7000;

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
    topBarVisible = true,
    onSelectSpeed,
    onOpenGuideMenu,
    onOpenKeyboard,
    onExitCursor,
    onMarkDrawerHintSeen,
  }) => {
    const cursorElRef = useRef<HTMLDivElement | null>(null);
    const drawerElRef = useRef<HTMLDivElement | null>(null);
    const bubbleRefs = useRef<Array<HTMLSpanElement | null>>([null, null, null]);
    const bubbleIdxRef = useRef(0);
    const prevPressedRef = useRef(false);
    const lastTrailAtRef = useRef(0);
    const lastTrailPosRef = useRef({ x: 0, y: 0 });
    const lastDrawerResetAtRef = useRef(0);
    const idleTimerRef = useRef<number | null>(null);
    const onboardingTimerRef = useRef<number | null>(null);
    const onboardingFiredThisMountRef = useRef(false);
    const [drawerExpanded, setDrawerExpanded] = useState(true);
    const [showOnboardingCallout, setShowOnboardingCallout] = useState(false);
    const drawerExpandedRef = useRef(true);
    drawerExpandedRef.current = drawerExpanded;

    const topAnchorPx = topBarVisible ? 74 : 0;
    const topAnchorPxRef = useRef(topAnchorPx);
    topAnchorPxRef.current = topAnchorPx;

    const sizePx = SIZE_PX[cursorSettings.size] ?? SIZE_PX.large;
    const glowCfg = GLOW_CONFIG[cursorSettings.glow] ?? GLOW_CONFIG.balanced;
    const offset = cursorSettings.style === 'modern-pointer' ? 5 : Math.round(sizePx / 2);
    const startX = Math.round((initialPos?.x ?? -120) - (initialPos ? offset : 0));
    const startY = Math.round((initialPos?.y ?? -120) - (initialPos ? offset : 0));

    const scheduleIdleRetract = useCallback(() => {
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
      }
      idleTimerRef.current = window.setTimeout(() => {
        idleTimerRef.current = null;
        setDrawerExpanded(false);
      }, IDLE_RETRACT_MS);
    }, []);

    const expandAndResetIdle = useCallback(() => {
      setDrawerExpanded(true);
      scheduleIdleRetract();
    }, [scheduleIdleRetract]);

    // Expand drawer on Virtual Cursor activation and trigger one-time Xbox-style onboarding callout
    useEffect(() => {
      if (!visible) {
        if (idleTimerRef.current !== null) {
          window.clearTimeout(idleTimerRef.current);
          idleTimerRef.current = null;
        }
        if (onboardingTimerRef.current !== null) {
          window.clearTimeout(onboardingTimerRef.current);
          onboardingTimerRef.current = null;
        }
        setShowOnboardingCallout(false);
        return;
      }

      setDrawerExpanded(true);
      scheduleIdleRetract();

      if (
        !cursorSettings.hasSeenCursorDrawerHint &&
        !onboardingFiredThisMountRef.current &&
        !classicUiMode
      ) {
        onboardingFiredThisMountRef.current = true;
        setShowOnboardingCallout(true);
        onMarkDrawerHintSeen?.();
        onboardingTimerRef.current = window.setTimeout(() => {
          onboardingTimerRef.current = null;
          setShowOnboardingCallout(false);
        }, 4200);
      }

      return () => {
        if (idleTimerRef.current !== null) {
          window.clearTimeout(idleTimerRef.current);
          idleTimerRef.current = null;
        }
        if (onboardingTimerRef.current !== null) {
          window.clearTimeout(onboardingTimerRef.current);
          onboardingTimerRef.current = null;
        }
      };
    }, [
      classicUiMode,
      cursorSettings.hasSeenCursorDrawerHint,
      onMarkDrawerHintSeen,
      scheduleIdleRetract,
      visible,
    ]);

    // Reset 7s idle countdown whenever speed changes via LB / RB
    useEffect(() => {
      if (!visible) return;
      expandAndResetIdle();
    }, [expandAndResetIdle, speedMode, visible]);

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

        const now = performance.now();
        const drawerRect = drawerElRef.current?.getBoundingClientRect();
        const anchorY = topAnchorPxRef.current;
        const inTopEdgeHotZone =
          y >= anchorY &&
          y <= anchorY + 42 &&
          Math.abs(x - window.innerWidth / 2) <= 240;
        const inDrawerRect = Boolean(
          drawerRect &&
            x >= drawerRect.left - 16 &&
            x <= drawerRect.right + 16 &&
            y >= drawerRect.top - 10 &&
            y <= drawerRect.bottom + 14
        );

        if (!drawerExpandedRef.current && (inTopEdgeHotZone || inDrawerRect)) {
          lastDrawerResetAtRef.current = now;
          expandAndResetIdle();
        } else if (drawerExpandedRef.current && now - lastDrawerResetAtRef.current > 180) {
          lastDrawerResetAtRef.current = now;
          scheduleIdleRetract();
        }

        const isPressed = Boolean(pressed);
        if (isPressed && !prevPressedRef.current) {
          triggerBubble(x, y, 'press');
          if (drawerExpandedRef.current) {
            scheduleIdleRetract();
          }
        } else {
          const dist = Math.hypot(x - lastTrailPosRef.current.x, y - lastTrailPosRef.current.y);
          if (dist > 28 && now - lastTrailAtRef.current > 120) {
            lastTrailAtRef.current = now;
            lastTrailPosRef.current = { x, y };
            triggerBubble(x, y, 'glide');
          }
        }
        prevPressedRef.current = isPressed;
      });
    }, [
      expandAndResetIdle,
      offset,
      reduceMotion,
      scheduleIdleRetract,
      sizePx,
      subscribeCursorMove,
      visible,
    ]);

    if (!visible) return null;

    const bubblePx = Math.max(18, Math.round(sizePx * 0.84));
    const speedMeta = SPEED_BADGE[speedMode] ?? SPEED_BADGE.normal;
    const renderUnifiedDrawer =
      !classicUiMode && showGuide && cursorSettings.showShortcutGuide !== false;

    return (
      <>
        {renderUnifiedDrawer && (
          <div
            className="pointer-events-none fixed inset-x-0 z-[52] flex flex-col items-center px-3"
            style={{ top: `${topAnchorPx}px` }}
          >
            {/* Unified Top Xbox Guide + Virtual Cursor Drawer */}
            <div
              ref={drawerElRef}
              role="region"
              aria-label="Virtual Cursor and Xbox Guide Bar"
              onMouseEnter={expandAndResetIdle}
              onPointerMove={scheduleIdleRetract}
              className="pointer-events-auto flex flex-col items-center max-w-[min(96vw,64rem)]"
              style={{
                transform: drawerExpanded
                  ? 'translate3d(0, 0, 0)'
                  : 'translate3d(0, calc(-100% + 26px), 0)',
                opacity: drawerExpanded ? 1 : 0.92,
                transition: reduceMotion
                  ? 'opacity 140ms ease-out'
                  : 'transform 260ms cubic-bezier(0.32, 0.72, 0, 1), opacity 200ms cubic-bezier(0.23, 1, 0.32, 1)',
                willChange: 'transform, opacity',
              }}
            >
              {/* Main Unified Console Bar */}
              <div className="console-vc-guide glass-panel rounded-b-2xl rounded-t-none border-t-0 border border-white/20 px-4 py-2.5 shadow-[0_18px_42px_-12px_rgba(0,0,0,0.85)] space-y-2 relative overflow-hidden">
                {showOnboardingCallout && !reduceMotion && (
                  <div
                    aria-hidden="true"
                    className="cursor-drawer-edge-shimmer pointer-events-none absolute inset-x-0 top-0 h-[2px]"
                    style={{
                      background:
                        'linear-gradient(90deg, transparent 0%, var(--accent-primary) 50%, transparent 100%)',
                    }}
                  />
                )}

                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  {/* Unified Xbox Guide Trigger */}
                  {onOpenGuideMenu && (
                    <button
                      type="button"
                      data-nav-item
                      onClick={() => {
                        uiAudio.playMenuOpen();
                        onOpenGuideMenu();
                      }}
                      className="console-btn px-3.5 py-2 rounded-xl bg-white/[0.12] hover:bg-white/[0.2] border border-white/22 text-xs font-extrabold text-[#F8FAFC] flex items-center gap-2 min-h-[38px]"
                      title="Open Xbox Guide & Settings (Guide / Home / Shift+Tab)"
                    >
                      <XboxButtonGlyph button="GUIDE" size="xs" />
                      <span>Xbox Guide</span>
                    </button>
                  )}

                  {/* Active Virtual Cursor Indicator & Speed Presets */}
                  <div className="flex items-center gap-1.5 rounded-xl bg-black/30 border border-white/12 p-1">
                    <span className="inline-flex items-center gap-1.5 px-2 text-xs font-bold text-[#F8FAFC]">
                      <MousePointerClick className="h-3.5 w-3.5 text-slate-200 shrink-0" />
                      <span className="hidden sm:inline">Cursor</span>
                    </span>
                    {onSelectSpeed ? (
                      (
                        [
                          { id: 'precision', label: 'Fine 0.45x' },
                          { id: 'normal', label: 'Normal 1.0x' },
                          { id: 'rapid', label: 'Rapid 1.6x' },
                        ] as Array<{ id: VirtualCursorSpeedMode; label: string }>
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          data-nav-item
                          onClick={() => {
                            uiAudio.playNavHorizontal();
                            onSelectSpeed(opt.id);
                            expandAndResetIdle();
                          }}
                          className={`console-btn px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold border min-h-[32px] ${
                            speedMode === opt.id
                              ? 'bg-[#F8FAFC] border-white text-slate-950'
                              : 'bg-transparent border-transparent text-slate-200 hover:bg-white/10'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))
                    ) : (
                      <span
                        className={`px-2 py-0.5 rounded-md border text-[10px] font-mono uppercase ${speedMeta.toneClass}`}
                      >
                        {speedMeta.label}
                      </span>
                    )}
                  </div>

                  {/* Universal On-Screen Keyboard Trigger */}
                  {onOpenKeyboard && (
                    <button
                      type="button"
                      data-nav-item
                      onClick={() => {
                        uiAudio.playMenuOpen();
                        onOpenKeyboard();
                      }}
                      className="console-btn glass-pill px-3.5 py-2 rounded-xl text-xs font-bold text-[#F8FAFC] border border-white/18 hover:border-white/35 flex items-center gap-1.5 min-h-[38px]"
                      title="Open On-Screen Xbox Keyboard (Y)"
                    >
                      <Keyboard className="h-3.5 w-3.5" />
                      <span>Keyboard</span>
                      <XboxButtonGlyph button="Y" size="xs" />
                    </button>
                  )}

                  {/* Exit Virtual Cursor Action */}
                  {onExitCursor && (
                    <button
                      type="button"
                      data-nav-item
                      onClick={() => {
                        uiAudio.playBack();
                        onExitCursor();
                      }}
                      className="console-btn px-3.5 py-2 rounded-xl bg-rose-500/18 hover:bg-rose-500/32 border border-rose-300/30 text-xs font-bold text-rose-100 flex items-center gap-1.5 min-h-[38px]"
                      title="Exit Virtual Cursor (L3 + R3)"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>Exit Cursor</span>
                      <XboxGlyphCombo buttons={['L3', 'R3']} size="xs" />
                    </button>
                  )}
                </div>

                {/* Compact Inline Shortcut Cues */}
                <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] font-semibold text-slate-300 pt-1 border-t border-white/10">
                  <span className="inline-flex items-center gap-1">
                    <XboxButtonGlyph button="L3" size="xs" />
                    <span>Move</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <XboxButtonGlyph button="R3" size="xs" />
                    <span>Scroll</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <XboxButtonGlyph button="A" size="xs" />
                    <span>Click / Drag</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <XboxButtonGlyph button="X" size="xs" />
                    <span>Right-Click</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <XboxGlyphCombo buttons={['LB', 'RB']} size="xs" />
                    <span>Speed</span>
                  </span>
                </div>
              </div>

              {/* Minimal Top-Center Drawer Notch / Handle (remains visible when retracted) */}
              <button
                type="button"
                data-nav-item
                onClick={() => {
                  uiAudio.playNavVertical();
                  if (drawerExpanded) {
                    setDrawerExpanded(false);
                  } else {
                    expandAndResetIdle();
                  }
                }}
                aria-label={
                  drawerExpanded
                    ? 'Retract Cursor & Xbox Guide Drawer'
                    : 'Reveal Cursor & Xbox Guide Drawer'
                }
                className="console-vc-guide glass-pill -mt-[1px] h-[26px] px-4 rounded-b-xl rounded-t-none border border-t-0 border-white/22 flex items-center gap-2 text-[11px] font-bold text-[#F8FAFC] hover:bg-white/12 shadow-xl"
              >
                <MousePointerClick className="h-3 w-3 text-slate-200" />
                <span>Guide &amp; Cursor</span>
                <span className="text-[10px] font-mono text-slate-300">{speedMeta.short}</span>
                {drawerExpanded ? (
                  <ChevronUp className="h-3 w-3 text-slate-300" />
                ) : (
                  <ChevronDown className="h-3 w-3 text-slate-200" />
                )}
              </button>
            </div>

            {/* One-Time Xbox-Style Onboarding Callout */}
            {showOnboardingCallout && (
              <div
                role="status"
                aria-live="polite"
                className="cursor-drawer-onboarding-pill mt-2 glass-pill rounded-full px-4 py-1.5 border border-white/30 shadow-2xl flex items-center gap-2 text-xs font-bold text-[#F8FAFC]"
              >
                <ChevronUp className="h-3.5 w-3.5 text-sky-300" />
                <span>Cursor &amp; Guide live here — move cursor to top edge to reveal</span>
              </div>
            )}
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
