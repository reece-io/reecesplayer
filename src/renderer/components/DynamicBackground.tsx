import React from 'react';
import { motion } from 'framer-motion';
import { BackgroundPreset } from '@shared/types';

interface DynamicBackgroundProps {
  preset: BackgroundPreset;
  customWallpaperPath: string | null;
  customWallpaperType: 'image' | 'video' | null;
  blur: number;
  glow: number;
  animationIntensity: 'full' | 'reduced';
  classicUiMode: boolean;
}

export const DynamicBackground: React.FC<DynamicBackgroundProps> = ({
  preset,
  customWallpaperPath,
  customWallpaperType,
  blur,
  glow,
  animationIntensity,
  classicUiMode,
}) => {
  if (classicUiMode) {
    return (
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#060913]/85">
        <div
          className="absolute -top-40 -left-32 h-[480px] w-[480px] rounded-full blur-[130px] opacity-25"
          style={{ background: 'var(--accent-primary)' }}
        />
        <div
          className="absolute -bottom-48 -right-32 h-[520px] w-[520px] rounded-full blur-[140px] opacity-20"
          style={{ background: 'var(--accent-secondary)' }}
        />
      </div>
    );
  }

  const animateMotion = animationIntensity === 'full';
  const glowOpacity = Math.max(0.05, Math.min(0.85, glow / 100));

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#040711]">
      {/* Custom Image or Video Wallpaper */}
      {preset === 'custom' && customWallpaperPath && (
        <div
          className="absolute inset-0"
          style={{ filter: `blur(${blur}px)`, transform: 'scale(1.04)' }}
        >
          {customWallpaperType === 'video' ? (
            <video
              src={`local-media://file?path=${encodeURIComponent(customWallpaperPath)}`}
              autoPlay
              loop
              muted
              playsInline
              className="w-full h-full object-cover opacity-55"
            />
          ) : (
            <img
              src={`local-media://file?path=${encodeURIComponent(customWallpaperPath)}`}
              alt="Wallpaper"
              className="w-full h-full object-cover opacity-55"
            />
          )}
          <div className="absolute inset-0 bg-[#050812]/55" />
        </div>
      )}

      {/* Preset 1: PlayStation Wave Silk */}
      {preset === 'ps-wave' && (
        <div className="absolute inset-0 bg-gradient-to-br from-[#040817] via-[#08122b] to-[#050712]">
          <svg
            className="absolute inset-0 w-full h-full"
            viewBox="0 0 1440 900"
            preserveAspectRatio="none"
            style={{ opacity: glowOpacity * 0.65, filter: `blur(${Math.max(2, blur * 0.4)}px)` }}
          >
            <defs>
              <linearGradient id="psWave1" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="var(--accent-primary)" stopOpacity="0.45" />
                <stop offset="100%" stopColor="var(--accent-secondary)" stopOpacity="0.1" />
              </linearGradient>
              <linearGradient id="psWave2" x1="100%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="var(--accent-secondary)" stopOpacity="0.4" />
                <stop offset="100%" stopColor="var(--accent-primary)" stopOpacity="0.08" />
              </linearGradient>
            </defs>
            <motion.path
              d="M0,450 C320,310 560,620 920,460 C1180,340 1320,420 1440,390 L1440,900 L0,900 Z"
              fill="url(#psWave1)"
              animate={
                animateMotion
                  ? {
                      d: [
                        'M0,450 C320,310 560,620 920,460 C1180,340 1320,420 1440,390 L1440,900 L0,900 Z',
                        'M0,410 C380,560 620,290 960,490 C1200,610 1340,350 1440,440 L1440,900 L0,900 Z',
                        'M0,450 C320,310 560,620 920,460 C1180,340 1320,420 1440,390 L1440,900 L0,900 Z',
                      ],
                    }
                  : undefined
              }
              transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
            />
            <motion.path
              d="M0,560 C280,680 680,380 1040,560 C1240,650 1360,510 1440,530 L1440,900 L0,900 Z"
              fill="url(#psWave2)"
              animate={
                animateMotion
                  ? {
                      d: [
                        'M0,560 C280,680 680,380 1040,560 C1240,650 1360,510 1440,530 L1440,900 L0,900 Z',
                        'M0,590 C340,420 720,690 1080,500 C1260,410 1380,570 1440,520 L1440,900 L0,900 Z',
                        'M0,560 C280,680 680,380 1040,560 C1240,650 1360,510 1440,530 L1440,900 L0,900 Z',
                      ],
                    }
                  : undefined
              }
              transition={{ duration: 24, repeat: Infinity, ease: 'easeInOut' }}
            />
          </svg>
        </div>
      )}

      {/* Preset 2: Midnight Glass Aurora */}
      {preset === 'midnight-aurora' && (
        <div className="absolute inset-0 bg-[#040610]">
          <motion.div
            className="absolute -top-32 left-1/4 h-[520px] w-[780px] rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(34,211,238,0.45) 0%, rgba(168,85,247,0.25) 45%, transparent 72%)',
              filter: `blur(${Math.max(40, blur * 3)}px)`,
              opacity: glowOpacity * 0.75,
            }}
            animate={
              animateMotion
                ? { x: [-60, 80, -60], y: [-20, 40, -20], scale: [1, 1.12, 1] }
                : undefined
            }
            transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.div
            className="absolute -bottom-40 right-1/4 h-[480px] w-[680px] rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(16,185,129,0.38) 0%, rgba(59,130,246,0.22) 50%, transparent 72%)',
              filter: `blur(${Math.max(40, blur * 3)}px)`,
              opacity: glowOpacity * 0.7,
            }}
            animate={
              animateMotion
                ? { x: [60, -70, 60], y: [20, -35, 20], scale: [1.05, 0.95, 1.05] }
                : undefined
            }
            transition={{ duration: 24, repeat: Infinity, ease: 'easeInOut' }}
          />
        </div>
      )}

      {/* Preset 3: Deep Obsidian Grid */}
      {preset === 'obsidian-grid' && (
        <div className="absolute inset-0 bg-[#05070e]">
          <div
            className="absolute inset-0 opacity-25"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(148,163,184,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.16) 1px, transparent 1px)',
              backgroundSize: '56px 56px',
            }}
          />
          <motion.div
            className="absolute inset-x-0 top-0 h-[420px]"
            style={{
              background:
                'radial-gradient(ellipse at 50% 0%, var(--accent-glow), transparent 70%)',
              opacity: glowOpacity,
            }}
            animate={animateMotion ? { opacity: [glowOpacity * 0.6, glowOpacity, glowOpacity * 0.6] } : undefined}
            transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
          />
        </div>
      )}

      {/* Preset 4: Emerald Nebula */}
      {preset === 'emerald-nebula' && (
        <div className="absolute inset-0 bg-[#030b0a]">
          <motion.div
            className="absolute top-1/4 -left-24 h-[540px] w-[540px] rounded-full"
            style={{
              background: 'radial-gradient(circle, rgba(16,185,129,0.42), transparent 70%)',
              filter: `blur(${Math.max(48, blur * 3)}px)`,
              opacity: glowOpacity * 0.75,
            }}
            animate={animateMotion ? { x: [0, 90, 0], y: [0, -50, 0] } : undefined}
            transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.div
            className="absolute bottom-0 right-0 h-[560px] w-[560px] rounded-full"
            style={{
              background: 'radial-gradient(circle, rgba(20,184,166,0.34), transparent 70%)',
              filter: `blur(${Math.max(48, blur * 3)}px)`,
              opacity: glowOpacity * 0.7,
            }}
            animate={animateMotion ? { x: [0, -70, 0], y: [0, -40, 0] } : undefined}
            transition={{ duration: 26, repeat: Infinity, ease: 'easeInOut' }}
          />
        </div>
      )}

      {/* Preset 5: Minimal Matte Dark */}
      {preset === 'minimal-dark' && (
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 20%, rgba(30,41,59,0.38), rgba(5,7,14,0.96) 70%)',
          }}
        />
      )}

      {/* Subtle Ambient Accent Orbs */}
      <div
        className="absolute -top-44 -left-32 h-[460px] w-[460px] rounded-full blur-[130px]"
        style={{ background: 'var(--accent-primary)', opacity: glowOpacity * 0.25 }}
      />
      <div
        className="absolute -bottom-48 -right-32 h-[500px] w-[500px] rounded-full blur-[140px]"
        style={{ background: 'var(--accent-secondary)', opacity: glowOpacity * 0.2 }}
      />
    </div>
  );
};
