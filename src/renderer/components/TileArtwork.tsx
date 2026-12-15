import React from 'react';
import { ConsolePlatform, StreamBookmark } from '@shared/types';

export type TileArtworkVariant =
  // Quick App Hubs
  | 'hub-vault'
  | 'hub-media'
  | 'hub-stream'
  | 'hub-games'
  | 'hub-settings'
  // Retro Console Stations
  | 'console-ps2'
  | 'console-ps1'
  | 'console-gamecube'
  | 'console-atari'
  | 'console-xbox'
  // 4K Cinema & Quick Actions
  | 'action-open-video'
  | 'action-scan-media'
  | 'action-scan-roms'
  | 'action-web-media'
  | 'action-engines'
  // Streaming Portals
  | 'portal-youtube'
  | 'portal-twitch'
  | 'portal-plex'
  | 'portal-pluto'
  | 'portal-tubi'
  | 'portal-netflix'
  | 'portal-prime'
  | 'portal-disney'
  | 'portal-custom'
  // Browser Games (Beta) Portals
  | 'bg-poki'
  | 'bg-crazygames'
  | 'bg-itchio'
  | 'bg-armorgames'
  | 'bg-coolmath';

export function getConsoleArtworkVariant(platform: ConsolePlatform): TileArtworkVariant {
  switch (platform) {
    case 'ps2':
      return 'console-ps2';
    case 'ps1':
      return 'console-ps1';
    case 'gamecube':
      return 'console-gamecube';
    case 'atari':
      return 'console-atari';
    case 'xbox':
      return 'console-xbox';
  }
}

export function getStreamPortalArtworkVariant(
  bm: Pick<StreamBookmark, 'iconKey' | 'name' | 'url'>
): TileArtworkVariant {
  const key = bm.iconKey?.toLowerCase();
  const text = `${bm.name} ${bm.url}`.toLowerCase();
  if (key === 'youtube' || text.includes('youtube')) return 'portal-youtube';
  if (key === 'twitch' || text.includes('twitch')) return 'portal-twitch';
  if (key === 'plex' || text.includes('plex')) return 'portal-plex';
  if (key === 'pluto' || text.includes('pluto')) return 'portal-pluto';
  if (key === 'tubi' || text.includes('tubi')) return 'portal-tubi';
  if (key === 'netflix' || text.includes('netflix')) return 'portal-netflix';
  if (key === 'prime' || text.includes('primevideo') || text.includes('amazon'))
    return 'portal-prime';
  if (key === 'disney' || text.includes('disney')) return 'portal-disney';
  return 'portal-custom';
}

interface TileArtworkProps {
  variant: TileArtworkVariant;
  accentColor?: string;
  active?: boolean;
  reduceMotion?: boolean;
}

interface PaletteDef {
  bg: string;
  glowA: string;
  glowB: string;
  stroke: string;
}

const PALETTES: Record<TileArtworkVariant, PaletteDef> = {
  'hub-vault': {
    bg: 'linear-gradient(140deg, #071923 0%, #0d2137 48%, #070b14 100%)',
    glowA: '#34d399',
    glowB: '#38bdf8',
    stroke: '#6ee7b7',
  },
  'hub-media': {
    bg: 'linear-gradient(140deg, #170e2e 0%, #241345 48%, #090814 100%)',
    glowA: '#a78bfa',
    glowB: '#ec4899',
    stroke: '#c4b5fd',
  },
  'hub-stream': {
    bg: 'linear-gradient(140deg, #071a2d 0%, #0b2a47 50%, #060912 100%)',
    glowA: '#38bdf8',
    glowB: '#6366f1',
    stroke: '#7dd3fc',
  },
  'hub-games': {
    bg: 'linear-gradient(140deg, #1f0d2b 0%, #1a1842 50%, #070a14 100%)',
    glowA: '#f472b6',
    glowB: '#38bdf8',
    stroke: '#f9a8d4',
  },
  'hub-settings': {
    bg: 'linear-gradient(140deg, #111827 0%, #1e293b 50%, #070a10 100%)',
    glowA: '#94a3b8',
    glowB: '#38bdf8',
    stroke: '#cbd5e1',
  },
  'console-ps2': {
    bg: 'linear-gradient(155deg, #030a24 0%, #0a1f5c 52%, #040712 100%)',
    glowA: '#2563eb',
    glowB: '#38bdf8',
    stroke: '#60a5fa',
  },
  'console-ps1': {
    bg: 'linear-gradient(155deg, #1b1d28 0%, #2b2746 52%, #0a0b12 100%)',
    glowA: '#a855f7',
    glowB: '#38bdf8',
    stroke: '#d8b4fe',
  },
  'console-gamecube': {
    bg: 'linear-gradient(155deg, #171238 0%, #372578 52%, #0a0818 100%)',
    glowA: '#818cf8',
    glowB: '#c084fc',
    stroke: '#a5b4fc',
  },
  'console-atari': {
    bg: 'linear-gradient(155deg, #27150a 0%, #4d220d 52%, #110906 100%)',
    glowA: '#f59e0b',
    glowB: '#ef4444',
    stroke: '#fcd34d',
  },
  'console-xbox': {
    bg: 'linear-gradient(155deg, #051d10 0%, #0d3b20 52%, #050b08 100%)',
    glowA: '#22c55e',
    glowB: '#4ade80',
    stroke: '#86efac',
  },
  'action-open-video': {
    bg: 'linear-gradient(145deg, #1b1033 0%, #2c1752 52%, #0a0814 100%)',
    glowA: '#a855f7',
    glowB: '#38bdf8',
    stroke: '#d8b4fe',
  },
  'action-scan-media': {
    bg: 'linear-gradient(145deg, #081e2c 0%, #0e354d 52%, #060b12 100%)',
    glowA: '#38bdf8',
    glowB: '#2dd4bf',
    stroke: '#7dd3fc',
  },
  'action-scan-roms': {
    bg: 'linear-gradient(145deg, #072219 0%, #0e3d2d 52%, #060c0a 100%)',
    glowA: '#34d399',
    glowB: '#38bdf8',
    stroke: '#6ee7b7',
  },
  'action-web-media': {
    bg: 'linear-gradient(145deg, #0b1630 0%, #1d2659 52%, #080b15 100%)',
    glowA: '#60a5fa',
    glowB: '#c084fc',
    stroke: '#93c5fd',
  },
  'action-engines': {
    bg: 'linear-gradient(145deg, #241908 0%, #422c0d 52%, #0f0b06 100%)',
    glowA: '#f59e0b',
    glowB: '#fbbf24',
    stroke: '#fde68a',
  },
  'portal-youtube': {
    bg: 'linear-gradient(145deg, #2b090e 0%, #591119 52%, #110508 100%)',
    glowA: '#ef4444',
    glowB: '#fb7185',
    stroke: '#fca5a5',
  },
  'portal-twitch': {
    bg: 'linear-gradient(145deg, #1e0d38 0%, #441c7d 52%, #0d0718 100%)',
    glowA: '#9146ff',
    glowB: '#c084fc',
    stroke: '#d8b4fe',
  },
  'portal-plex': {
    bg: 'linear-gradient(145deg, #241706 0%, #4f3109 52%, #100b05 100%)',
    glowA: '#e5a00d',
    glowB: '#fbbf24',
    stroke: '#fde68a',
  },
  'portal-pluto': {
    bg: 'linear-gradient(145deg, #101624 0%, #242f18 52%, #080b12 100%)',
    glowA: '#facc15',
    glowB: '#38bdf8',
    stroke: '#fef08a',
  },
  'portal-tubi': {
    bg: 'linear-gradient(145deg, #240a36 0%, #581845 52%, #100618 100%)',
    glowA: '#fa382f',
    glowB: '#d946ef',
    stroke: '#f0abfc',
  },
  'portal-netflix': {
    bg: 'linear-gradient(145deg, #260609 0%, #520a10 52%, #0c0406 100%)',
    glowA: '#e50914',
    glowB: '#fb7185',
    stroke: '#fca5a5',
  },
  'portal-prime': {
    bg: 'linear-gradient(145deg, #061c2c 0%, #0b3c5d 52%, #050b12 100%)',
    glowA: '#00a8e1',
    glowB: '#38bdf8',
    stroke: '#7dd3fc',
  },
  'portal-disney': {
    bg: 'linear-gradient(145deg, #071333 0%, #113075 52%, #050a18 100%)',
    glowA: '#3b82f6',
    glowB: '#60a5fa',
    stroke: '#93c5fd',
  },
  'portal-custom': {
    bg: 'linear-gradient(145deg, #0c172a 0%, #1a2d4c 52%, #070b14 100%)',
    glowA: '#38bdf8',
    glowB: '#818cf8',
    stroke: '#bae6fd',
  },
  'bg-poki': {
    bg: 'linear-gradient(145deg, #092138 0%, #0e4a6b 48%, #071221 100%)',
    glowA: '#38bdf8',
    glowB: '#facc15',
    stroke: '#7dd3fc',
  },
  'bg-crazygames': {
    bg: 'linear-gradient(145deg, #1b0e3d 0%, #431c85 48%, #0d081c 100%)',
    glowA: '#8b5cf6',
    glowB: '#ec4899',
    stroke: '#c4b5fd',
  },
  'bg-itchio': {
    bg: 'linear-gradient(145deg, #2d0d16 0%, #61192a 48%, #13070b 100%)',
    glowA: '#fa5c5c',
    glowB: '#fb923c',
    stroke: '#fda4af',
  },
  'bg-armorgames': {
    bg: 'linear-gradient(145deg, #211509 0%, #4d2c10 48%, #100a06 100%)',
    glowA: '#f59e0b',
    glowB: '#ef4444',
    stroke: '#fcd34d',
  },
  'bg-coolmath': {
    bg: 'linear-gradient(145deg, #062129 0%, #0d4b52 48%, #051116 100%)',
    glowA: '#2dd4bf',
    glowB: '#38bdf8',
    stroke: '#99f6e4',
  },
};

function renderVectorMotif(variant: TileArtworkVariant, stroke: string): React.ReactNode {
  switch (variant) {
    case 'console-ps2':
      // Iconic PS2 blue monolith towers & precision parallel light bars
      return (
        <svg viewBox="0 0 320 200" className="w-full h-full" preserveAspectRatio="xMidYMid slice">
          <g opacity="0.28" stroke={stroke} fill="none">
            <rect x="184" y="18" width="24" height="148" rx="3" fill={stroke} fillOpacity="0.16" />
            <rect x="218" y="34" width="18" height="132" rx="3" fill={stroke} fillOpacity="0.11" />
            <rect x="246" y="54" width="12" height="112" rx="2" fill={stroke} fillOpacity="0.08" />
            <line x1="20" y1="150" x2="300" y2="150" strokeWidth="1.5" opacity="0.5" />
            <line x1="20" y1="162" x2="260" y2="162" strokeWidth="1" opacity="0.35" />
          </g>
        </svg>
      );
    case 'console-ps1':
      // Classic PlayStation geometric shapes & concentric disc grooves
      return (
        <svg viewBox="0 0 320 200" className="w-full h-full" preserveAspectRatio="xMidYMid slice">
          <g opacity="0.26" stroke={stroke} fill="none" strokeWidth="2">
            <circle cx="242" cy="84" r="68" opacity="0.55" />
            <circle cx="242" cy="84" r="46" opacity="0.38" />
            <circle cx="242" cy="84" r="14" fill={stroke} fillOpacity="0.22" />
            <polygon points="154,40 172,72 136,72" opacity="0.55" />
            <rect x="190" y="128" width="22" height="22" rx="3" opacity="0.45" />
          </g>
        </svg>
      );
    case 'console-gamecube':
      // Isometric purple GameCube geometric crest
      return (
        <svg viewBox="0 0 320 200" className="w-full h-full" preserveAspectRatio="xMidYMid slice">
          <g opacity="0.3" stroke={stroke} strokeWidth="2.5" fill="none" strokeLinejoin="round">
            <polygon points="236,24 294,56 294,122 236,154 178,122 178,56" fill={stroke} fillOpacity="0.1" />
            <polyline points="178,56 236,88 294,56" />
            <line x1="236" y1="88" x2="236" y2="154" />
            <polygon points="236,52 268,70 268,108 236,126 204,108 204,70" opacity="0.55" />
          </g>
        </svg>
      );
    case 'console-atari':
      // Retro Atari 2600 warm racing stripes & sunset horizon
      return (
        <svg viewBox="0 0 320 200" className="w-full h-full" preserveAspectRatio="xMidYMid slice">
          <g opacity="0.32">
            <rect x="0" y="34" width="320" height="8" fill="#f59e0b" opacity="0.65" />
            <rect x="0" y="48" width="320" height="8" fill="#f97316" opacity="0.55" />
            <rect x="0" y="62" width="320" height="8" fill="#ef4444" opacity="0.48" />
            <path d="M222 166 C222 108 234 72 246 24 L256 24 C244 72 232 108 232 166 Z" fill={stroke} opacity="0.45" />
            <path d="M276 166 C276 108 264 72 252 24 L262 24 C274 72 286 108 286 166 Z" fill={stroke} opacity="0.45" />
            <rect x="249" y="24" width="8" height="142" fill={stroke} opacity="0.6" />
          </g>
        </svg>
      );
    case 'console-xbox':
      // Original Xbox luminous energy sphere & X arc crest
      return (
        <svg viewBox="0 0 320 200" className="w-full h-full" preserveAspectRatio="xMidYMid slice">
          <g opacity="0.32" stroke={stroke} fill="none">
            <circle cx="242" cy="86" r="64" strokeWidth="2" fill={stroke} fillOpacity="0.08" />
            <path d="M196 42 Q242 86 288 130" strokeWidth="7" strokeLinecap="round" opacity="0.65" />
            <path d="M288 42 Q242 86 196 130" strokeWidth="7" strokeLinecap="round" opacity="0.65" />
            <circle cx="242" cy="86" r="82" strokeWidth="1" strokeDasharray="6 6" opacity="0.45" />
          </g>
        </svg>
      );
    case 'hub-media':
    case 'action-open-video':
    case 'action-scan-media':
      // Cinema film-frame & anamorphic lens flare motif
      return (
        <svg viewBox="0 0 320 200" className="w-full h-full" preserveAspectRatio="xMidYMid slice">
          <g opacity="0.26" stroke={stroke} fill="none">
            <circle cx="238" cy="78" r="56" strokeWidth="2" />
            <circle cx="238" cy="78" r="34" strokeWidth="1.5" strokeDasharray="8 6" />
            <polygon points="228,60 258,78 228,96" fill={stroke} fillOpacity="0.35" strokeWidth="1.5" />
            <line x1="20" y1="78" x2="300" y2="78" strokeWidth="1" opacity="0.4" />
          </g>
        </svg>
      );
    case 'hub-games':
    case 'bg-poki':
    case 'bg-crazygames':
    case 'bg-itchio':
    case 'bg-armorgames':
    case 'bg-coolmath':
      // Dynamic arcade stars, pixel diamonds & wave controller energy
      return (
        <svg viewBox="0 0 320 200" className="w-full h-full" preserveAspectRatio="xMidYMid slice">
          <g opacity="0.3" stroke={stroke} fill="none" strokeWidth="2">
            <rect x="202" y="28" width="54" height="54" rx="14" transform="rotate(16 229 55)" fill={stroke} fillOpacity="0.14" />
            <circle cx="268" cy="112" r="28" fill={stroke} fillOpacity="0.1" />
            <polygon points="172,118 190,104 208,118 190,132" fill={stroke} fillOpacity="0.22" />
            <path d="M18 148 Q104 106 186 138 T316 108" strokeWidth="2" opacity="0.45" />
          </g>
        </svg>
      );
    case 'portal-youtube':
    case 'portal-netflix':
    case 'portal-prime':
    case 'portal-disney':
    case 'portal-twitch':
    case 'portal-plex':
    case 'portal-pluto':
    case 'portal-tubi':
    case 'portal-custom':
    case 'hub-stream':
    case 'action-web-media':
      // Sleek Smart TV broadcast signal arcs & cinema screen frame
      return (
        <svg viewBox="0 0 320 200" className="w-full h-full" preserveAspectRatio="xMidYMid slice">
          <g opacity="0.28" stroke={stroke} fill="none">
            <rect x="180" y="24" width="114" height="72" rx="14" strokeWidth="2" fill={stroke} fillOpacity="0.1" />
            <polygon points="228,46 254,60 228,74" fill={stroke} fillOpacity="0.4" />
            <path d="M168 120 Q236 92 304 120" strokeWidth="1.5" opacity="0.45" />
            <path d="M148 136 Q236 100 318 136" strokeWidth="1.2" opacity="0.28" />
          </g>
        </svg>
      );
    default:
      // Layered console studio geometry for Vault / Settings / Actions
      return (
        <svg viewBox="0 0 320 200" className="w-full h-full" preserveAspectRatio="xMidYMid slice">
          <g opacity="0.26" stroke={stroke} fill="none" strokeWidth="1.75">
            <circle cx="248" cy="72" r="64" opacity="0.45" />
            <circle cx="248" cy="72" r="38" fill={stroke} fillOpacity="0.1" />
            <path d="M12 146 L112 92 L204 134 L312 64" opacity="0.4" />
          </g>
        </svg>
      );
  }
}

export const TileArtwork: React.FC<TileArtworkProps> = ({
  variant,
  accentColor,
  active = false,
  reduceMotion = false,
}) => {
  const palette = PALETTES[variant] ?? PALETTES['portal-custom'];
  const primaryGlow = accentColor || palette.glowA;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
      style={{ background: palette.bg }}
    >
      {/* Atmospheric Corner Blooms */}
      <div
        className={`absolute -right-10 -top-10 h-40 w-40 rounded-full blur-3xl ${
          reduceMotion
            ? 'opacity-45'
            : active
            ? 'opacity-65 scale-110 transition-transform duration-500 ease-out'
            : 'opacity-40 group-hover:opacity-60 group-focus-visible:opacity-65 transition-all duration-300 ease-out'
        }`}
        style={{ backgroundColor: primaryGlow }}
      />
      <div
        className="absolute -left-10 -bottom-10 h-32 w-32 rounded-full blur-2xl opacity-30"
        style={{ backgroundColor: palette.glowB }}
      />

      {/* Fine Diagonal Studio Texture */}
      <div
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(135deg, rgba(255,255,255,0.6) 0px, rgba(255,255,255,0.6) 1px, transparent 1px, transparent 14px)',
        }}
      />

      {/* Bespoke Console / Hub Vector Emblem Motif */}
      <div
        className={`absolute inset-0 ${
          reduceMotion
            ? ''
            : 'transition-transform duration-500 ease-out group-hover:scale-[1.05] group-focus-visible:scale-[1.06]'
        }`}
      >
        {renderVectorMotif(variant, palette.stroke)}
      </div>

      {/* Diagonal Glass Specular Reflection */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(125deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.03) 30%, transparent 52%)',
        }}
      />
    </div>
  );
};
