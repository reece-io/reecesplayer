import React, { useEffect, useRef, useState } from 'react';
import {
  AnimationIntensity,
  BackgroundPreset,
  HardwareTierId,
  MinimalUiTheme,
  NavTab,
  SolarSystemId,
} from '@shared/types';
import { HARDWARE_PROFILES } from '@shared/defaults';
import { getCyberWallpaper } from '../utils/cyberWallpapers';
import { SolarSystemBackground } from './SolarSystemBackground';

interface DynamicBackgroundProps {
  preset: BackgroundPreset;
  solarSystemId?: SolarSystemId;
  showSolarOrbitTrackers?: boolean;
  customWallpaperPath: string | null;
  customWallpaperType: 'image' | 'video' | null;
  blur: number;
  glow: number;
  animationIntensity: AnimationIntensity;
  classicUiMode: boolean;
  minimalUiMode?: boolean;
  minimalUiTheme?: MinimalUiTheme;
  hardwareTier: HardwareTierId;
  activeTab: NavTab;
  ambientColor?: string | null;
  paused?: boolean;
}

const TAB_PARALLAX: Record<NavTab, { shift: string; tint: string; secondary: string }> = {
  home: { shift: 'translate3d(0%, 0%, 0)', tint: '#38bdf8', secondary: '#6366f1' },
  vault: { shift: 'translate3d(-2%, 1.2%, 0)', tint: '#3b82f6', secondary: '#10b981' },
  media: { shift: 'translate3d(2%, -1.2%, 0)', tint: '#8b5cf6', secondary: '#38bdf8' },
  stream: { shift: 'translate3d(-1.5%, -1.5%, 0)', tint: '#6366f1', secondary: '#38bdf8' },
  games: { shift: 'translate3d(1.8%, 1.2%, 0)', tint: '#ec4899', secondary: '#38bdf8' },
  mobile: { shift: 'translate3d(-1.4%, 1.4%, 0)', tint: '#14b8a6', secondary: '#22c55e' },
  setup: { shift: 'translate3d(1.5%, 1.5%, 0)', tint: '#14b8a6', secondary: '#3b82f6' },
  settings: { shift: 'translate3d(0%, 2%, 0)', tint: '#64748b', secondary: '#38bdf8' },
};

type CanvasMode = 'space-starfield' | 'floating-bokeh' | 'constellations';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [56, 189, 248];
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return Number.isNaN(r) ? [56, 189, 248] : [r, g, b];
}

const CanvasBackgroundEngine: React.FC<{
  mode: CanvasMode;
  animate: boolean;
  particleBudget: number;
  lowSpec: boolean;
  balancedSpec?: boolean;
  glowFactor: number;
  primaryTint: string;
  secondaryTint: string;
}> = ({
  mode,
  animate,
  particleBudget,
  lowSpec,
  balancedSpec = false,
  glowFactor,
  primaryTint,
  secondaryTint,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Cap canvas DPR strictly to 1 for locked frame times on 4K TVs & entry GPUs
    const dpr = 1;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let docHidden = typeof document !== 'undefined' && document.hidden;
    let windowFocused = typeof document === 'undefined' ? true : document.hasFocus();

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const [pr, pg, pb] = hexToRgb(primaryTint);
    const [sr, sg, sb] = hexToRgb(secondaryTint);

    // Deterministic-feeling seeded entities per mode
    const starCount = Math.round(140 * particleBudget);
    const stars =
      mode === 'space-starfield'
        ? Array.from({ length: starCount }, (_, i) => ({
            x: Math.random() * width,
            y: Math.random() * height,
            z: 0.25 + (i % 4) * 0.28 + Math.random() * 0.2,
            r: 0.7 + (i % 3) * 0.55,
            phase: Math.random() * Math.PI * 2,
          }))
        : [];

    const bokehCount = Math.round(28 * particleBudget);
    const orbs =
      mode === 'floating-bokeh'
        ? Array.from({ length: bokehCount }, (_, i) => ({
            x: Math.random() * width,
            y: Math.random() * height,
            vx: (Math.random() - 0.5) * 14,
            vy: -4 - Math.random() * 10,
            radius: 26 + Math.random() * 68,
            warm: i % 3 === 0,
            alpha: 0.08 + Math.random() * 0.14,
          }))
        : [];

    const nodeCount = Math.round(48 * particleBudget);
    const nodes =
      mode === 'constellations'
        ? Array.from({ length: nodeCount }, () => ({
            x: Math.random() * width,
            y: Math.random() * height,
            vx: (Math.random() - 0.5) * 18,
            vy: (Math.random() - 0.5) * 18,
            r: 1.5 + Math.random() * 1.4,
          }))
        : [];

    let rafId = 0;
    let lastTime = performance.now();
    // Scale background canvas cadence cleanly by hardware tier (30fps low-spec, ~45fps GT 1030, 60fps mid/high)
    const minFrameMs = lowSpec ? 33 : balancedSpec ? 22 : 16;

    const isMotionAllowed = () => animate && !docHidden && windowFocused;

    const drawFrame = (now: number, stepMotion: boolean) => {
      if ((docHidden || !windowFocused) && stepMotion) {
        rafId = 0;
        return;
      }
      const elapsedMs = now - lastTime;
      if (stepMotion && elapsedMs < minFrameMs) {
        rafId = requestAnimationFrame((t) => drawFrame(t, true));
        return;
      }
      const dt = Math.min(0.05, Math.max(0.008, elapsedMs / 1000));
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      if (mode === 'space-starfield') {
        for (const s of stars) {
          if (stepMotion) {
            s.x -= 18 * s.z * dt;
            s.y += 4.5 * s.z * dt;
            if (s.x < -4) s.x = width + 4;
            if (s.y > height + 4) s.y = -4;
          }
          const twinkle = 0.5 + 0.5 * Math.sin(now * 0.0014 * s.z + s.phase);
          const alpha = Math.min(0.95, (0.28 + twinkle * 0.58) * (0.65 + glowFactor * 0.45));
          ctx.fillStyle =
            s.z > 0.9
              ? `rgba(${pr}, ${pg}, ${pb}, ${alpha * 0.9})`
              : `rgba(248, 250, 252, ${alpha})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (mode === 'floating-bokeh') {
        for (const orb of orbs) {
          if (stepMotion) {
            orb.x += orb.vx * dt;
            orb.y += orb.vy * dt;
            if (orb.y < -orb.radius * 1.5) {
              orb.y = height + orb.radius * 1.4;
              orb.x = Math.random() * width;
            }
            if (orb.x < -orb.radius * 1.5) orb.x = width + orb.radius;
            if (orb.x > width + orb.radius * 1.5) orb.x = -orb.radius;
          }
          const grad = ctx.createRadialGradient(orb.x, orb.y, 0, orb.x, orb.y, orb.radius);
          const a = orb.alpha * (0.55 + glowFactor * 0.75);
          if (orb.warm) {
            grad.addColorStop(0, `rgba(251, 191, 36, ${a * 0.95})`);
            grad.addColorStop(0.55, `rgba(${pr}, ${pg}, ${pb}, ${a * 0.4})`);
          } else {
            grad.addColorStop(0, `rgba(${pr}, ${pg}, ${pb}, ${a})`);
            grad.addColorStop(0.6, `rgba(${sr}, ${sg}, ${sb}, ${a * 0.35})`);
          }
          grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(orb.x, orb.y, orb.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (mode === 'constellations') {
        const linkDist = lowSpec ? 120 : 158;
        const linkDistSq = linkDist * linkDist;

        for (const n of nodes) {
          if (stepMotion) {
            n.x += n.vx * dt;
            n.y += n.vy * dt;
            if (n.x < 0 || n.x > width) n.vx *= -1;
            if (n.y < 0 || n.y > height) n.vy *= -1;
          }
        }

        ctx.lineWidth = 1;
        for (let i = 0; i < nodes.length; i++) {
          const a = nodes[i];
          for (let j = i + 1; j < nodes.length; j++) {
            const b = nodes[j];
            const dx = a.x - b.x;
            const dy = a.y - b.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < linkDistSq) {
              const alpha = (1 - Math.sqrt(d2) / linkDist) * 0.24 * (0.6 + glowFactor * 0.7);
              ctx.strokeStyle = `rgba(${pr}, ${pg}, ${pb}, ${alpha})`;
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.stroke();
            }
          }
          ctx.fillStyle = `rgba(248, 250, 252, ${0.42 + glowFactor * 0.35})`;
          ctx.beginPath();
          ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (stepMotion) {
        rafId = requestAnimationFrame((t) => drawFrame(t, true));
      }
    };

    // Always paint at least one crisp frame (frozen neatly in reduceMotion, blur, or when paused)
    drawFrame(performance.now(), isMotionAllowed());

    const syncLoopState = () => {
      docHidden = typeof document !== 'undefined' && document.hidden;
      if (!isMotionAllowed()) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (!rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame((t) => drawFrame(t, true));
      }
    };
    const onBlur = () => {
      windowFocused = false;
      syncLoopState();
    };
    const onFocus = () => {
      windowFocused = true;
      syncLoopState();
    };
    document.addEventListener('visibilitychange', syncLoopState);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', syncLoopState);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
    };
  }, [animate, balancedSpec, glowFactor, lowSpec, mode, particleBudget, primaryTint, secondaryTint]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
};

const DynamicBackgroundInner: React.FC<DynamicBackgroundProps> = ({
  preset,
  solarSystemId = 'sol',
  showSolarOrbitTrackers = true,
  customWallpaperPath,
  customWallpaperType,
  blur,
  glow,
  animationIntensity,
  classicUiMode,
  minimalUiMode = false,
  minimalUiTheme = 'dark',
  hardwareTier,
  activeTab,
  ambientColor,
  paused = false,
}) => {
  const [hostActive, setHostActive] = useState<boolean>(() => {
    if (typeof document === 'undefined') return true;
    return !document.hidden && (typeof document.hasFocus === 'function' ? document.hasFocus() : true);
  });
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    const syncHostState = () => {
      const visible = !document.hidden;
      const focused = typeof document.hasFocus === 'function' ? document.hasFocus() : true;
      setHostActive(visible && focused);
    };
    const onBlur = () => setHostActive(false);
    const onFocus = () => setHostActive(!document.hidden);
    document.addEventListener('visibilitychange', syncHostState);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    return () => {
      document.removeEventListener('visibilitychange', syncHostState);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  const effectivePaused = paused || !hostActive;
  const shouldPlayVideo = animationIntensity === 'full' && !effectivePaused;

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    if (shouldPlayVideo) {
      vid.play().catch(() => undefined);
    } else {
      vid.pause();
    }
  }, [shouldPlayVideo, customWallpaperPath]);

  if (minimalUiMode && !classicUiMode) {
    const isLight = minimalUiTheme === 'light';
    return (
      <div
        data-bg-paused="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        style={{
          backgroundColor: isLight ? '#f3f5f8' : '#0d0f14',
        }}
      />
    );
  }

  if (classicUiMode) {
    return (
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#060913]/92">
        <div
          className="absolute -top-40 -left-32 h-[440px] w-[440px] rounded-full blur-[96px] opacity-20"
          style={{ background: 'var(--accent-primary)' }}
        />
        <div
          className="absolute -bottom-48 -right-32 h-[480px] w-[480px] rounded-full blur-[110px] opacity-15"
          style={{ background: 'var(--accent-secondary)' }}
        />
      </div>
    );
  }

  const tierPreset = HARDWARE_PROFILES[hardwareTier] ?? HARDWARE_PROFILES['balanced-1030'];
  const isLowSpec = hardwareTier === 'low-spec';
  const isBalancedSpec = hardwareTier === 'balanced-1030';
  const isHighEnd = hardwareTier === 'high-end' || hardwareTier === 'mid-range';
  const shouldAnimate = animationIntensity === 'full' && !effectivePaused;
  const clampedBrightness = Math.max(10, Math.min(100, glow));
  const glowFactor = Math.max(0.14, Math.min(1, clampedBrightness / 100));
  const appliedBlur = Math.max(0, Math.min(isLowSpec ? 24 : 40, blur));
  const brightnessCss = (0.36 + (clampedBrightness / 100) * 0.9).toFixed(2);
  const unifiedOpacity = Number((0.2 + (clampedBrightness / 100) * 0.8).toFixed(2));
  const unifiedFilterParts = [
    appliedBlur > 0 ? `blur(${appliedBlur}px)` : '',
    clampedBrightness !== 65 ? `brightness(${brightnessCss})` : '',
  ].filter(Boolean);
  const vignetteEdgeAlpha = Number((0.9 - (clampedBrightness / 100) * 0.44).toFixed(2));

  const ribbonBlurPx = isLowSpec
    ? 20
    : isHighEnd
    ? Math.min(68, Math.max(34, blur * 2.8))
    : Math.min(36, Math.max(22, blur * 2.0));

  const tabLook = TAB_PARALLAX[activeTab];
  const primaryTint = activeTab === 'home' && ambientColor ? ambientColor : tabLook.tint;
  const secondaryTint = tabLook.secondary;

  const ribbonAClass = shouldAnimate ? 'ps5-ribbon-motion-a' : '';
  const ribbonBClass = shouldAnimate ? 'ps5-ribbon-motion-b' : '';
  const ribbonCClass = shouldAnimate ? 'ps5-ribbon-motion-c' : '';
  const cyberWallpaper = getCyberWallpaper(preset);

  return (
    <div
      data-bg-paused={effectivePaused ? 'true' : 'false'}
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#07090e]"
    >
      {/* Unified Brightness & Soft Blur Filter Stage (applies consistently to ALL background modes) */}
      <div
        className="absolute inset-0 overflow-hidden"
        style={{
          opacity: unifiedOpacity,
          filter: unifiedFilterParts.length > 0 ? unifiedFilterParts.join(' ') : undefined,
          transform: appliedBlur > 0 ? 'scale(1.04)' : undefined,
          transition: 'opacity 180ms ease, filter 180ms ease',
        }}
      >
      {/* Real Astronomical Solar Systems (4 High-Res Moving Space Worlds) */}
      {preset === 'solar-system' && (
        <SolarSystemBackground
          systemId={solarSystemId}
          animate={shouldAnimate}
          particleBudget={tierPreset.particleBudget}
          lowSpec={isLowSpec}
          glowFactor={glowFactor}
          showOrbitTrackers={showSolarOrbitTrackers}
        />
      )}

      {/* Cyber & Sci-Fi 4K Crisp Architectural Wallpapers (with Dynamic GPU Light-Beam & Shimmer) */}
      {cyberWallpaper && (
        <div className="absolute inset-0 overflow-hidden">
          <img
            src={cyberWallpaper.imageUri}
            alt=""
            aria-hidden="true"
            className={`w-full h-full object-cover ${
              shouldAnimate ? 'cyber-wallpaper-motion' : ''
            }`}
          />
          {shouldAnimate && (
            <>
              {/* Subtle volumetric atmospheric aura breathing */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-12 cyber-aura-pulse"
                style={{
                  background: `radial-gradient(ellipse 68% 42% at 50% 24%, ${cyberWallpaper.accent}28, transparent 70%)`,
                }}
              />
              {/* Slow diagonal GPU-composited specular light-beam sweep */}
              {!isLowSpec && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-[-25%] w-[36vw] cyber-beam-sweep"
                  style={{
                    background: `linear-gradient(90deg, transparent 0%, ${cyberWallpaper.accent}1a 42%, rgba(248,250,252,0.12) 52%, ${cyberWallpaper.accent}12 64%, transparent 100%)`,
                  }}
                />
              )}
            </>
          )}
          <div className="absolute inset-0 bg-[#050811]/22" />
        </div>
      )}

      {/* Mode 8: Custom Image or Video Wallpaper */}
      {preset === 'custom' && customWallpaperPath && (
        <div className="absolute inset-0 overflow-hidden">
          {customWallpaperType === 'video' ? (
            <video
              ref={videoRef}
              src={`local-media://file?path=${encodeURIComponent(customWallpaperPath)}`}
              autoPlay={shouldAnimate}
              loop
              muted
              playsInline
              className="w-full h-full object-cover opacity-85"
            />
          ) : (
            <img
              src={`local-media://file?path=${encodeURIComponent(customWallpaperPath)}`}
              alt=""
              aria-hidden="true"
              className={`w-full h-full object-cover opacity-85 ${
                shouldAnimate ? 'cyber-wallpaper-motion' : ''
              }`}
            />
          )}
          <div className="absolute inset-0 bg-[#07090e]/42" />
        </div>
      )}

      {/* GPU-Friendly Built-In Background Engines */}
      {preset !== 'custom' && preset !== 'solar-system' && !cyberWallpaper && (
        <div
          className="absolute -inset-8"
          style={{
            transform: shouldAnimate ? tabLook.shift : 'none',
            transition: shouldAnimate ? 'transform 700ms cubic-bezier(0.23, 1, 0.32, 1)' : 'none',
          }}
        >
          {/* Mode 1: Silk Ribbons (PS5-Inspired Flowing Light Ribbons) */}
          {preset === 'silk-ribbons' && (
            <>
              <div
                className="absolute inset-0"
                style={{
                  background: `radial-gradient(ellipse 75% 55% at 22% 18%, ${primaryTint}24, transparent 70%), radial-gradient(ellipse 65% 50% at 82% 85%, ${secondaryTint}1c, transparent 72%)`,
                  transition: 'background 700ms ease',
                }}
              />
              <div
                className={`absolute -left-1/4 top-[14%] h-[36vh] w-[150vw] rounded-full ${ribbonAClass}`}
                style={{
                  background: `linear-gradient(90deg, transparent 0%, ${primaryTint}38 32%, rgba(241,245,249,0.12) 52%, ${secondaryTint}2e 72%, transparent 100%)`,
                  filter: `blur(${ribbonBlurPx}px)`,
                  opacity: glowFactor * 0.8,
                }}
              />
              {!isLowSpec && (
                <div
                  className={`absolute -right-1/4 top-[48%] h-[32vh] w-[145vw] rounded-full ${ribbonBClass}`}
                  style={{
                    background: `linear-gradient(90deg, transparent 0%, ${secondaryTint}34 30%, ${primaryTint}26 62%, transparent 100%)`,
                    filter: `blur(${ribbonBlurPx}px)`,
                    opacity: glowFactor * 0.68,
                  }}
                />
              )}
              {isHighEnd && (
                <div
                  className={`absolute -left-1/6 top-[32%] h-[16vh] w-[135vw] rounded-full ${ribbonCClass}`}
                  style={{
                    background: `linear-gradient(90deg, transparent 5%, rgba(248,250,252,0.12) 45%, ${primaryTint}28 68%, transparent 95%)`,
                    filter: `blur(${Math.round(ribbonBlurPx * 0.7)}px)`,
                    opacity: glowFactor * 0.56,
                  }}
                />
              )}
            </>
          )}

          {/* Mode 2: Deep Space Starfield (Multi-layer parallax stars + nebula) */}
          {preset === 'space-starfield' && (
            <>
              <div
                className="absolute inset-0"
                style={{
                  background: `radial-gradient(ellipse 62% 48% at 75% 22%, ${secondaryTint}26, transparent 70%), radial-gradient(ellipse 55% 45% at 20% 78%, ${primaryTint}1f, transparent 72%)`,
                }}
              />
              <div className="absolute inset-8">
                <CanvasBackgroundEngine
                  mode="space-starfield"
                  animate={shouldAnimate}
                  particleBudget={tierPreset.particleBudget}
                  lowSpec={isLowSpec}
                  glowFactor={glowFactor}
                  primaryTint={primaryTint}
                  secondaryTint={secondaryTint}
                />
              </div>
            </>
          )}

          {/* Mode 3: Retro Synthwave Grid (Perspective Horizon Grid + Slow Forward Drift) */}
          {preset === 'synthwave-grid' && (
            <>
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, #060711 0%, #120c26 48%, #1d1030 56%, #070812 100%)',
                }}
              />
              {/* Warm Retro Horizon Glow */}
              <div
                className={`absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2 h-64 w-[62vw] rounded-full ${
                  shouldAnimate ? 'cyber-aura-pulse' : ''
                }`}
                style={{
                  background: `radial-gradient(ellipse, ${primaryTint}42 0%, rgba(236,72,153,0.22) 46%, transparent 74%)`,
                  filter: `blur(${Math.round(ribbonBlurPx * 0.85)}px)`,
                  opacity: glowFactor * 0.85,
                }}
              />
              {/* Perspective Horizon Plane */}
              <div
                className="absolute inset-x-0 bottom-0 h-[56vh] overflow-hidden"
                style={{ perspective: '420px' }}
              >
                <div
                  className={shouldAnimate ? 'synthwave-grid-plane' : 'synthwave-grid-plane-static'}
                  style={{
                    borderTop: `1px solid ${primaryTint}55`,
                  }}
                />
              </div>
            </>
          )}

          {/* Mode 4: Aurora Borealis (Flowing Vertical Northern-Lights Curtains) */}
          {preset === 'aurora-borealis' && (
            <>
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'radial-gradient(ellipse 90% 60% at 50% 0%, rgba(16,185,129,0.14), #050811 72%)',
                }}
              />
              <div
                className={`absolute -top-[10vh] left-[8%] h-[78vh] w-[34vw] rounded-full ${
                  shouldAnimate ? 'aurora-curtain-a' : ''
                }`}
                style={{
                  background:
                    'linear-gradient(180deg, rgba(52,211,153,0.38) 0%, rgba(56,189,248,0.24) 48%, transparent 100%)',
                  filter: `blur(${ribbonBlurPx}px)`,
                  opacity: glowFactor * 0.82,
                }}
              />
              <div
                className={`absolute -top-[8vh] left-[40%] h-[72vh] w-[36vw] rounded-full ${
                  shouldAnimate ? 'aurora-curtain-b' : ''
                }`}
                style={{
                  background: `linear-gradient(180deg, rgba(16,185,129,0.3) 0%, ${secondaryTint}2e 52%, transparent 100%)`,
                  filter: `blur(${ribbonBlurPx}px)`,
                  opacity: glowFactor * 0.74,
                }}
              />
              {!isLowSpec && (
                <div
                  className={`absolute -top-[12vh] right-[6%] h-[68vh] w-[30vw] rounded-full ${
                    shouldAnimate ? 'aurora-curtain-a' : ''
                  }`}
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(167,139,250,0.32) 0%, rgba(52,211,153,0.2) 55%, transparent 100%)',
                    filter: `blur(${ribbonBlurPx}px)`,
                    opacity: glowFactor * 0.65,
                  }}
                />
              )}
            </>
          )}

          {/* Mode 5: Floating Bokeh / Particles */}
          {preset === 'floating-bokeh' && (
            <>
              <div
                className="absolute inset-0"
                style={{
                  background: `radial-gradient(ellipse 70% 55% at 30% 25%, ${primaryTint}1c, transparent 70%), radial-gradient(ellipse 65% 55% at 78% 78%, rgba(251,191,36,0.11), transparent 72%)`,
                }}
              />
              <div className="absolute inset-8">
                <CanvasBackgroundEngine
                  mode="floating-bokeh"
                  animate={shouldAnimate}
                  particleBudget={tierPreset.particleBudget}
                  lowSpec={isLowSpec}
                  balancedSpec={isBalancedSpec}
                  glowFactor={glowFactor}
                  primaryTint={primaryTint}
                  secondaryTint={secondaryTint}
                />
              </div>
            </>
          )}

          {/* Mode 6: Geometric Mesh / Constellations */}
          {preset === 'constellations' && (
            <>
              <div
                className="absolute inset-0"
                style={{
                  background: `radial-gradient(ellipse 68% 54% at 50% 20%, ${primaryTint}18, #06080f 75%)`,
                }}
              />
              <div className="absolute inset-8">
                <CanvasBackgroundEngine
                  mode="constellations"
                  animate={shouldAnimate}
                  particleBudget={tierPreset.particleBudget}
                  lowSpec={isLowSpec}
                  balancedSpec={isBalancedSpec}
                  glowFactor={glowFactor}
                  primaryTint={primaryTint}
                  secondaryTint={secondaryTint}
                />
              </div>
            </>
          )}

          {/* Mode 7: Obsidian Minimal (Ultra-clean studio dark gradient with subtle breathing spotlight) */}
          {preset === 'obsidian-minimal' && (
            <>
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'radial-gradient(ellipse 72% 48% at 50% 10%, rgba(30,41,59,0.28), rgba(6,8,13,0.98) 74%)',
                }}
              />
              {shouldAnimate && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-24 left-[18%] h-[52vh] w-[64vw] rounded-full obsidian-spotlight-drift"
                  style={{
                    background: `radial-gradient(ellipse, ${primaryTint}1c 0%, rgba(148,163,184,0.08) 44%, transparent 74%)`,
                  }}
                />
              )}
            </>
          )}
        </div>
      )}

      </div>

      {/* Living-Room Cinema Vignette for High Edge Contrast */}
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(ellipse 100% 90% at 50% 45%, transparent 36%, rgba(5,7,12,${vignetteEdgeAlpha}) 100%)`,
        }}
      />
    </div>
  );
};

export const DynamicBackground = React.memo(DynamicBackgroundInner);
