import React from 'react';
import { BackgroundPreset, HardwareProfileId, NavTab } from '@shared/types';

interface DynamicBackgroundProps {
  preset: BackgroundPreset;
  customWallpaperPath: string | null;
  customWallpaperType: 'image' | 'video' | null;
  blur: number;
  glow: number;
  animationIntensity: 'full' | 'reduced';
  classicUiMode: boolean;
  hardwareProfile: HardwareProfileId;
  activeTab: NavTab;
  ambientColor?: string | null;
}

const TAB_PARALLAX: Record<NavTab, { shift: string; tint: string; secondary: string }> = {
  home: {
    shift: 'translate3d(0%, 0%, 0)',
    tint: '#38bdf8',
    secondary: '#6366f1',
  },
  vault: {
    shift: 'translate3d(-2%, 1.2%, 0)',
    tint: '#3b82f6',
    secondary: '#10b981',
  },
  media: {
    shift: 'translate3d(2%, -1.2%, 0)',
    tint: '#8b5cf6',
    secondary: '#38bdf8',
  },
  stream: {
    shift: 'translate3d(-1.5%, -1.5%, 0)',
    tint: '#6366f1',
    secondary: '#38bdf8',
  },
  setup: {
    shift: 'translate3d(1.5%, 1.5%, 0)',
    tint: '#14b8a6',
    secondary: '#3b82f6',
  },
  settings: {
    shift: 'translate3d(0%, 2%, 0)',
    tint: '#64748b',
    secondary: '#38bdf8',
  },
};

export const DynamicBackground: React.FC<DynamicBackgroundProps> = ({
  preset,
  customWallpaperPath,
  customWallpaperType,
  blur,
  glow,
  animationIntensity,
  classicUiMode,
  hardwareProfile,
  activeTab,
  ambientColor,
}) => {
  if (classicUiMode) {
    return (
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#060913]/90">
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

  const isLowSpec = hardwareProfile === 'low-spec';
  const isHighEnd = hardwareProfile === 'high-end';
  const shouldAnimate = animationIntensity === 'full' && !isLowSpec;
  const glowFactor = Math.max(0.12, Math.min(0.85, glow / 100));

  // Cap blur per hardware profile to keep GPU fill-rate & VRAM smooth on GT 1030 (2 GB)
  const ribbonBlurPx = isLowSpec
    ? 22
    : isHighEnd
    ? Math.min(68, Math.max(36, blur * 3))
    : Math.min(44, Math.max(24, blur * 2.2));

  const tabLook = TAB_PARALLAX[activeTab];
  const primaryTint =
    activeTab === 'home' && ambientColor ? ambientColor : tabLook.tint;
  const secondaryTint = tabLook.secondary;

  const ribbonAClass = shouldAnimate ? 'ps5-ribbon-motion-a' : '';
  const ribbonBClass = shouldAnimate ? 'ps5-ribbon-motion-b' : '';
  const ribbonCClass = shouldAnimate ? 'ps5-ribbon-motion-c' : '';

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#07090e]">
      {/* Custom Image or Video Wallpaper */}
      {preset === 'custom' && customWallpaperPath && (
        <div
          className="absolute inset-0"
          style={{
            filter: `blur(${Math.min(isLowSpec ? 12 : 32, blur)}px)`,
            transform: 'scale(1.04)',
          }}
        >
          {customWallpaperType === 'video' ? (
            <video
              src={`local-media://file?path=${encodeURIComponent(customWallpaperPath)}`}
              autoPlay={shouldAnimate}
              loop
              muted
              playsInline
              className="w-full h-full object-cover opacity-50"
            />
          ) : (
            <img
              src={`local-media://file?path=${encodeURIComponent(customWallpaperPath)}`}
              alt=""
              aria-hidden="true"
              className="w-full h-full object-cover opacity-50"
            />
          )}
          <div className="absolute inset-0 bg-[#07090e]/60" />
        </div>
      )}

      {/* Subtle Parallax Container responding to Active Hub View */}
      {preset !== 'custom' && (
        <div
          className="absolute -inset-8"
          style={{
            transform: shouldAnimate ? tabLook.shift : 'none',
            transition: shouldAnimate ? 'transform 700ms cubic-bezier(0.22, 1, 0.36, 1)' : 'none',
          }}
        >
          {/* Preset 1: PS5 Silk Light Ribbons (Default) */}
          {preset === 'ps-wave' && (
            <>
              <div
                className="absolute inset-0"
                style={{
                  background: `radial-gradient(ellipse 75% 55% at 22% 18%, ${primaryTint}24, transparent 70%), radial-gradient(ellipse 65% 50% at 82% 85%, ${secondaryTint}1c, transparent 72%)`,
                  transition: 'background 700ms ease',
                }}
              />
              {/* Ribbon A: sweeping diagonal silk wave */}
              <div
                className={`absolute -left-1/4 top-[14%] h-[36vh] w-[150vw] rounded-full ${ribbonAClass}`}
                style={{
                  background: `linear-gradient(90deg, transparent 0%, ${primaryTint}36 32%, rgba(241,245,249,0.12) 52%, ${secondaryTint}2e 72%, transparent 100%)`,
                  filter: `blur(${ribbonBlurPx}px)`,
                  opacity: glowFactor * 0.78,
                }}
              />
              {/* Ribbon B: counter-drifting deep horizon band */}
              {!isLowSpec && (
                <div
                  className={`absolute -right-1/4 top-[48%] h-[32vh] w-[145vw] rounded-full ${ribbonBClass}`}
                  style={{
                    background: `linear-gradient(90deg, transparent 0%, ${secondaryTint}32 30%, ${primaryTint}24 62%, transparent 100%)`,
                    filter: `blur(${ribbonBlurPx}px)`,
                    opacity: glowFactor * 0.65,
                  }}
                />
              )}
              {/* Ribbon C: high-end subtle upper specular filament */}
              {isHighEnd && (
                <div
                  className={`absolute -left-1/6 top-[32%] h-[16vh] w-[135vw] rounded-full ${ribbonCClass}`}
                  style={{
                    background: `linear-gradient(90deg, transparent 5%, rgba(248,250,252,0.10) 45%, ${primaryTint}26 68%, transparent 95%)`,
                    filter: `blur(${Math.round(ribbonBlurPx * 0.7)}px)`,
                    opacity: glowFactor * 0.55,
                  }}
                />
              )}
            </>
          )}

          {/* Preset 2: Midnight Glass Aurora */}
          {preset === 'midnight-aurora' && (
            <>
              <div
                className={`absolute -top-24 left-[12%] h-[52vh] w-[68vw] rounded-full ${ribbonAClass}`}
                style={{
                  background: `radial-gradient(circle, ${primaryTint}42 0%, ${secondaryTint}24 48%, transparent 74%)`,
                  filter: `blur(${ribbonBlurPx}px)`,
                  opacity: glowFactor * 0.72,
                }}
              />
              {!isLowSpec && (
                <div
                  className={`absolute -bottom-28 right-[10%] h-[48vh] w-[64vw] rounded-full ${ribbonBClass}`}
                  style={{
                    background: `radial-gradient(circle, ${secondaryTint}38 0%, ${primaryTint}1c 52%, transparent 74%)`,
                    filter: `blur(${ribbonBlurPx}px)`,
                    opacity: glowFactor * 0.65,
                  }}
                />
              )}
            </>
          )}

          {/* Preset 3: Deep Obsidian Grid */}
          {preset === 'obsidian-grid' && (
            <>
              <div
                className="absolute inset-0 opacity-[0.16]"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, rgba(148,163,184,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.18) 1px, transparent 1px)',
                  backgroundSize: '64px 64px',
                }}
              />
              <div
                className={`absolute -top-16 inset-x-0 h-[44vh] ${ribbonAClass}`}
                style={{
                  background: `radial-gradient(ellipse 65% 75% at 50% 10%, ${primaryTint}34, transparent 72%)`,
                  filter: `blur(${Math.round(ribbonBlurPx * 0.8)}px)`,
                  opacity: glowFactor * 0.8,
                }}
              />
            </>
          )}

          {/* Preset 4: Emerald Nebula */}
          {preset === 'emerald-nebula' && (
            <>
              <div
                className={`absolute top-[12%] -left-20 h-[54vh] w-[58vw] rounded-full ${ribbonAClass}`}
                style={{
                  background:
                    'radial-gradient(circle, rgba(16,185,129,0.34) 0%, rgba(20,184,166,0.16) 50%, transparent 74%)',
                  filter: `blur(${ribbonBlurPx}px)`,
                  opacity: glowFactor * 0.75,
                }}
              />
              {!isLowSpec && (
                <div
                  className={`absolute bottom-0 right-0 h-[52vh] w-[56vw] rounded-full ${ribbonBClass}`}
                  style={{
                    background:
                      'radial-gradient(circle, rgba(14,165,233,0.24) 0%, rgba(16,185,129,0.14) 55%, transparent 74%)',
                    filter: `blur(${ribbonBlurPx}px)`,
                    opacity: glowFactor * 0.65,
                  }}
                />
              )}
            </>
          )}

          {/* Preset 5: Minimal Matte Dark */}
          {preset === 'minimal-dark' && (
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 70% 50% at 50% 12%, rgba(30,41,59,0.32), rgba(7,9,14,0.96) 72%)',
              }}
            />
          )}
        </div>
      )}

      {/* Living-Room Cinema Vignette for High Edge Contrast */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 100% 90% at 50% 45%, transparent 35%, rgba(5,7,12,0.72) 100%)',
        }}
      />
    </div>
  );
};
