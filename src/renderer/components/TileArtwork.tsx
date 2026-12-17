import React from 'react';
import { ConsolePlatform, StreamBookmark } from '@shared/types';

export type TileArtworkVariant =
  // Quick App Hubs
  | 'hub-vault'
  | 'hub-media'
  | 'hub-stream'
  | 'hub-games'
  | 'hub-mobile'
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
  // Browser Games Portals
  | 'bg-poki'
  | 'bg-crazygames'
  | 'bg-itchio'
  | 'bg-armorgames'
  | 'bg-coolmath'
  // Mobile Games Portals & PC Launchers
  | 'mg-poki-mobile'
  | 'mg-crazygames-mobile'
  | 'mg-itchio-mobile'
  | 'mg-coolmath-mobile'
  | 'mg-android-launcher';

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
  bannerMode?: boolean;
  reduceMotion?: boolean;
}

interface StudioPalette {
  surface: string;
  keyLight: string;
  mark: string;
  markSecondary: string;
}

/**
 * Disciplined dark anodized studio surfaces with single directional key-light.
 * Zero visual clutter, engineered for 10-foot living-room clarity.
 */
const PALETTES: Record<TileArtworkVariant, StudioPalette> = {
  'hub-vault': {
    surface: 'linear-gradient(150deg, rgba(11, 22, 28, 0.34) 0%, rgba(7, 12, 17, 0.46) 100%)',
    keyLight: '#10b981',
    mark: '#f8fafc',
    markSecondary: '#34d399',
  },
  'hub-media': {
    surface: 'linear-gradient(150deg, rgba(18, 14, 30, 0.34) 0%, rgba(8, 7, 15, 0.46) 100%)',
    keyLight: '#8b5cf6',
    mark: '#f8fafc',
    markSecondary: '#c4b5fd',
  },
  'hub-stream': {
    surface: 'linear-gradient(150deg, rgba(10, 20, 32, 0.34) 0%, rgba(6, 10, 18, 0.46) 100%)',
    keyLight: '#38bdf8',
    mark: '#f8fafc',
    markSecondary: '#7dd3fc',
  },
  'hub-games': {
    surface: 'linear-gradient(150deg, rgba(22, 14, 31, 0.34) 0%, rgba(9, 8, 17, 0.46) 100%)',
    keyLight: '#ec4899',
    mark: '#f8fafc',
    markSecondary: '#f472b6',
  },
  'hub-mobile': {
    surface: 'linear-gradient(150deg, rgba(8, 28, 26, 0.34) 0%, rgba(5, 13, 14, 0.46) 100%)',
    keyLight: '#14b8a6',
    mark: '#f8fafc',
    markSecondary: '#5eead4',
  },
  'hub-settings': {
    surface: 'linear-gradient(150deg, rgba(18, 23, 34, 0.34) 0%, rgba(8, 11, 18, 0.46) 100%)',
    keyLight: '#94a3b8',
    mark: '#f8fafc',
    markSecondary: '#94a3b8',
  },
  'console-ps2': {
    surface: 'linear-gradient(155deg, rgba(8, 19, 43, 0.36) 0%, rgba(5, 8, 18, 0.48) 100%)',
    keyLight: '#2563eb',
    mark: '#f8fafc',
    markSecondary: '#60a5fa',
  },
  'console-ps1': {
    surface: 'linear-gradient(155deg, rgba(23, 24, 36, 0.36) 0%, rgba(9, 10, 16, 0.48) 100%)',
    keyLight: '#a855f7',
    mark: '#f8fafc',
    markSecondary: '#d8b4fe',
  },
  'console-gamecube': {
    surface: 'linear-gradient(155deg, rgba(21, 17, 44, 0.36) 0%, rgba(8, 7, 20, 0.48) 100%)',
    keyLight: '#6366f1',
    mark: '#f8fafc',
    markSecondary: '#a5b4fc',
  },
  'console-atari': {
    surface: 'linear-gradient(155deg, rgba(30, 18, 11, 0.36) 0%, rgba(11, 8, 6, 0.48) 100%)',
    keyLight: '#f59e0b',
    mark: '#fef3c7',
    markSecondary: '#f97316',
  },
  'console-xbox': {
    surface: 'linear-gradient(155deg, rgba(9, 26, 16, 0.36) 0%, rgba(5, 11, 8, 0.48) 100%)',
    keyLight: '#22c55e',
    mark: '#f8fafc',
    markSecondary: '#4ade80',
  },
  'action-open-video': {
    surface: 'linear-gradient(150deg, rgba(21, 14, 36, 0.34) 0%, rgba(8, 7, 16, 0.46) 100%)',
    keyLight: '#a855f7',
    mark: '#f8fafc',
    markSecondary: '#d8b4fe',
  },
  'action-scan-media': {
    surface: 'linear-gradient(150deg, rgba(9, 23, 33, 0.34) 0%, rgba(6, 11, 17, 0.46) 100%)',
    keyLight: '#38bdf8',
    mark: '#f8fafc',
    markSecondary: '#7dd3fc',
  },
  'action-scan-roms': {
    surface: 'linear-gradient(150deg, rgba(9, 26, 21, 0.34) 0%, rgba(6, 12, 10, 0.46) 100%)',
    keyLight: '#34d399',
    mark: '#f8fafc',
    markSecondary: '#6ee7b7',
  },
  'action-web-media': {
    surface: 'linear-gradient(150deg, rgba(12, 20, 40, 0.34) 0%, rgba(7, 10, 19, 0.46) 100%)',
    keyLight: '#60a5fa',
    mark: '#f8fafc',
    markSecondary: '#93c5fd',
  },
  'action-engines': {
    surface: 'linear-gradient(150deg, rgba(28, 21, 9, 0.34) 0%, rgba(11, 9, 5, 0.46) 100%)',
    keyLight: '#f59e0b',
    mark: '#f8fafc',
    markSecondary: '#fcd34d',
  },
  'portal-youtube': {
    surface: 'linear-gradient(150deg, rgba(31, 9, 12, 0.36) 0%, rgba(11, 5, 7, 0.48) 100%)',
    keyLight: '#ff0033',
    mark: '#ff1f40',
    markSecondary: '#ffffff',
  },
  'portal-netflix': {
    surface: 'linear-gradient(150deg, rgba(28, 7, 9, 0.36) 0%, rgba(9, 4, 5, 0.48) 100%)',
    keyLight: '#e50914',
    mark: '#e50914',
    markSecondary: '#ff525c',
  },
  'portal-twitch': {
    surface: 'linear-gradient(150deg, rgba(24, 13, 44, 0.36) 0%, rgba(10, 6, 19, 0.48) 100%)',
    keyLight: '#9146ff',
    mark: '#a970ff',
    markSecondary: '#ffffff',
  },
  'portal-plex': {
    surface: 'linear-gradient(150deg, rgba(27, 20, 7, 0.36) 0%, rgba(11, 9, 5, 0.48) 100%)',
    keyLight: '#e5a00d',
    mark: '#f5b016',
    markSecondary: '#fef3c7',
  },
  'portal-pluto': {
    surface: 'linear-gradient(150deg, rgba(19, 22, 27, 0.36) 0%, rgba(8, 10, 14, 0.48) 100%)',
    keyLight: '#facc15',
    mark: '#fde047',
    markSecondary: '#ffffff',
  },
  'portal-tubi': {
    surface: 'linear-gradient(150deg, rgba(28, 10, 36, 0.36) 0%, rgba(11, 6, 16, 0.48) 100%)',
    keyLight: '#fa382f',
    mark: '#ff4a40',
    markSecondary: '#f0abfc',
  },
  'portal-prime': {
    surface: 'linear-gradient(150deg, rgba(7, 23, 36, 0.36) 0%, rgba(5, 10, 16, 0.48) 100%)',
    keyLight: '#00a8e1',
    mark: '#00b4f0',
    markSecondary: '#ffffff',
  },
  'portal-disney': {
    surface: 'linear-gradient(150deg, rgba(8, 18, 43, 0.36) 0%, rgba(5, 9, 21, 0.48) 100%)',
    keyLight: '#3b82f6',
    mark: '#f8fafc',
    markSecondary: '#60a5fa',
  },
  'portal-custom': {
    surface: 'linear-gradient(150deg, rgba(13, 21, 36, 0.34) 0%, rgba(7, 10, 18, 0.46) 100%)',
    keyLight: '#38bdf8',
    mark: '#f8fafc',
    markSecondary: '#7dd3fc',
  },
  'bg-poki': {
    surface: 'linear-gradient(150deg, rgba(9, 28, 43, 0.36) 0%, rgba(6, 14, 24, 0.48) 100%)',
    keyLight: '#38bdf8',
    mark: '#f8fafc',
    markSecondary: '#fde047',
  },
  'bg-crazygames': {
    surface: 'linear-gradient(150deg, rgba(22, 13, 44, 0.36) 0%, rgba(9, 6, 21, 0.48) 100%)',
    keyLight: '#8b5cf6',
    mark: '#f8fafc',
    markSecondary: '#c4b5fd',
  },
  'bg-itchio': {
    surface: 'linear-gradient(150deg, rgba(33, 12, 18, 0.36) 0%, rgba(13, 6, 8, 0.48) 100%)',
    keyLight: '#fa5c5c',
    mark: '#f8fafc',
    markSecondary: '#ff7b7b',
  },
  'bg-armorgames': {
    surface: 'linear-gradient(150deg, rgba(27, 19, 9, 0.36) 0%, rgba(11, 8, 5, 0.48) 100%)',
    keyLight: '#f59e0b',
    mark: '#f8fafc',
    markSecondary: '#fbbf24',
  },
  'bg-coolmath': {
    surface: 'linear-gradient(150deg, rgba(8, 27, 33, 0.36) 0%, rgba(5, 13, 17, 0.48) 100%)',
    keyLight: '#2dd4bf',
    mark: '#f8fafc',
    markSecondary: '#5eead4',
  },
  'mg-poki-mobile': {
    surface: 'linear-gradient(150deg, rgba(8, 28, 36, 0.36) 0%, rgba(5, 13, 20, 0.48) 100%)',
    keyLight: '#38bdf8',
    mark: '#f8fafc',
    markSecondary: '#5eead4',
  },
  'mg-crazygames-mobile': {
    surface: 'linear-gradient(150deg, rgba(22, 14, 42, 0.36) 0%, rgba(8, 6, 19, 0.48) 100%)',
    keyLight: '#a855f7',
    mark: '#f8fafc',
    markSecondary: '#e9d5ff',
  },
  'mg-itchio-mobile': {
    surface: 'linear-gradient(150deg, rgba(32, 12, 18, 0.36) 0%, rgba(12, 6, 9, 0.48) 100%)',
    keyLight: '#fa5c5c',
    mark: '#f8fafc',
    markSecondary: '#fda4af',
  },
  'mg-coolmath-mobile': {
    surface: 'linear-gradient(150deg, rgba(9, 28, 24, 0.36) 0%, rgba(5, 13, 13, 0.48) 100%)',
    keyLight: '#2dd4bf',
    mark: '#f8fafc',
    markSecondary: '#99f6e4',
  },
  'mg-android-launcher': {
    surface: 'linear-gradient(150deg, rgba(10, 30, 20, 0.36) 0%, rgba(5, 14, 10, 0.48) 100%)',
    keyLight: '#22c55e',
    mark: '#f8fafc',
    markSecondary: '#86efac',
  },
};

function renderMinimalistMark(
  variant: TileArtworkVariant,
  mark: string,
  secondary: string,
  bannerMode: boolean
): React.ReactNode {
  const vb = bannerMode ? '0 0 640 280' : '0 0 320 200';
  // Disciplined positioning: centered-upper on tiles, poised on right editorial third on HeroStage banner
  const transform = bannerMode ? 'translate(472, 134) scale(1.24)' : 'translate(160, 86) scale(0.86)';

  const renderShape = (): React.ReactNode => {
    switch (variant) {
      case 'portal-youtube':
        return (
          <>
            <rect x="-56" y="-36" width="112" height="72" rx="20" fill={mark} />
            <polygon points="-14,-16 -14,16 18,0" fill={secondary} />
          </>
        );
      case 'portal-netflix':
        return (
          <>
            <rect x="-34" y="-48" width="18" height="96" rx="2" fill="#991b1b" />
            <rect x="16" y="-48" width="18" height="96" rx="2" fill="#991b1b" />
            <polygon points="-34,-48 -16,-48 34,48 16,48" fill={mark} />
          </>
        );
      case 'portal-twitch':
        return (
          <>
            <polygon
              points="-42,-44 42,-44 42,16 18,40 -2,40 -18,54 -18,40 -42,40"
              fill={mark}
            />
            <polygon
              points="-31,-33 31,-33 31,10 12,29 -6,29 -14,37 -14,29 -31,29"
              fill="#120822"
            />
            <rect x="-4" y="-19" width="8" height="24" rx="1.5" fill={secondary} />
            <rect x="14" y="-19" width="8" height="24" rx="1.5" fill={secondary} />
          </>
        );
      case 'portal-plex':
        return (
          <polygon points="-28,-46 4,-46 40,0 4,46 -28,46 8,0" fill={mark} />
        );
      case 'portal-disney':
        return (
          <>
            <path
              d="M-54,18 C-30,-38 36,-46 60,-4"
              fill="none"
              stroke={secondary}
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <circle cx="60" cy="-4" r="4.5" fill={mark} />
            <rect x="12" y="4" width="8" height="32" rx="4" fill={mark} />
            <rect x="0" y="16" width="32" height="8" rx="4" fill={mark} />
          </>
        );
      case 'portal-prime':
        return (
          <>
            <polygon points="-14,-30 -14,10 20,-10" fill={secondary} />
            <path
              d="M-48,22 Q0,48 48,20"
              fill="none"
              stroke={mark}
              strokeWidth="6.5"
              strokeLinecap="round"
            />
            <polyline
              points="36,14 50,19 42,33"
              fill="none"
              stroke={mark}
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        );
      case 'portal-pluto':
        return (
          <>
            <circle cx="0" cy="0" r="34" fill="none" stroke={mark} strokeWidth="4" />
            <circle cx="0" cy="0" r="11" fill={mark} />
            <circle cx="-46" cy="0" r="6" fill={secondary} />
            <circle cx="46" cy="0" r="6" fill={mark} />
          </>
        );
      case 'portal-tubi':
        return (
          <>
            <rect x="-54" y="-32" width="108" height="64" rx="22" fill="none" stroke={mark} strokeWidth="4.5" />
            <path d="M-28,-12 V14 M-38,-8 H-18" stroke="#ffffff" strokeWidth="5.5" strokeLinecap="round" />
            <path d="M-6,-4 V10 C-6,17 12,17 12,10 V-4" fill="none" stroke="#ffffff" strokeWidth="5.5" strokeLinecap="round" />
            <circle cx="28" cy="4" r="9" fill="none" stroke={secondary} strokeWidth="5" />
          </>
        );

      // ── MINIMALIST RETRO CONSOLE MONOGRAMS ────────────────────────────────
      case 'console-ps2':
        return (
          <>
            <rect x="-34" y="-44" width="36" height="88" rx="4" fill="none" stroke={mark} strokeOpacity="0.88" strokeWidth="3" />
            <rect x="10" y="-28" width="24" height="72" rx="4" fill="none" stroke={secondary} strokeOpacity="0.85" strokeWidth="2.5" />
            <line x1="-22" y1="-30" x2="-22" y2="30" stroke={secondary} strokeWidth="3.5" strokeLinecap="round" />
          </>
        );
      case 'console-ps1':
        return (
          <>
            <polygon points="0,-40 12,-20 -12,-20" fill="none" stroke={mark} strokeWidth="3" strokeLinejoin="round" />
            <circle cx="32" cy="0" r="10" fill="none" stroke={secondary} strokeWidth="3" />
            <rect x="-42" y="-10" width="20" height="20" rx="2.5" fill="none" stroke={mark} strokeWidth="3" />
            <path d="M-9,22 L9,40 M9,22 L-9,40" stroke={secondary} strokeWidth="3" strokeLinecap="round" />
          </>
        );
      case 'console-gamecube':
        return (
          <>
            <polygon points="0,-48 44,-22 44,24 0,48 -44,24 -44,-22" fill="none" stroke={mark} strokeWidth="3" strokeLinejoin="round" />
            <polyline points="-44,-22 0,2 44,-22" fill="none" stroke={secondary} strokeWidth="2.5" />
            <line x1="0" y1="2" x2="0" y2="48" stroke={secondary} strokeWidth="2.5" />
            <polygon points="0,-20 18,-10 18,10 0,20 -18,10 -18,-10" fill={secondary} fillOpacity="0.22" stroke={mark} strokeWidth="2" />
          </>
        );
      case 'console-atari':
        return (
          <>
            <path d="M-32,42 C-20,18 -14,-8 -12,-42 L-4,-42 C-6,-4 -14,24 -24,42 Z" fill={mark} />
            <path d="M32,42 C20,18 14,-8 12,-42 L4,-42 C6,-4 14,24 24,42 Z" fill={mark} />
            <rect x="-3" y="-42" width="6" height="84" rx="2" fill={secondary} />
          </>
        );
      case 'console-xbox':
        return (
          <>
            <circle cx="0" cy="0" r="42" fill="none" stroke={secondary} strokeWidth="3" />
            <path d="M-26,-26 Q0,0 26,26" fill="none" stroke={mark} strokeWidth="6" strokeLinecap="round" />
            <path d="M26,-26 Q0,0 -26,26" fill="none" stroke={mark} strokeWidth="6" strokeLinecap="round" />
          </>
        );

      // ── MINIMALIST CORE APP MARKS ─────────────────────────────────────────
      case 'hub-media':
      case 'action-open-video':
      case 'action-scan-media':
        return (
          <>
            <circle cx="0" cy="0" r="40" fill="none" stroke={mark} strokeOpacity="0.82" strokeWidth="3" />
            <polygon points="-10,-16 -10,16 18,0" fill={secondary} />
          </>
        );
      case 'hub-vault':
      case 'action-scan-roms':
        return (
          <>
            <rect x="-48" y="-30" width="96" height="60" rx="18" fill="none" stroke={mark} strokeOpacity="0.86" strokeWidth="3" />
            <path d="M-22,-10 V10 M-32,0 H-12" stroke={mark} strokeWidth="4.5" strokeLinecap="round" />
            <circle cx="20" cy="-6" r="4.5" fill={secondary} />
            <circle cx="30" cy="6" r="4.5" fill={mark} />
          </>
        );
      case 'hub-stream':
      case 'action-web-media':
      case 'portal-custom':
        return (
          <>
            <rect x="-50" y="-32" width="100" height="60" rx="12" fill="none" stroke={mark} strokeOpacity="0.86" strokeWidth="3" />
            <polygon points="-8,-12 -8,8 12,-2" fill={secondary} />
            <line x1="-22" y1="40" x2="22" y2="40" stroke={secondary} strokeWidth="3.5" strokeLinecap="round" />
          </>
        );
      case 'hub-games':
      case 'bg-poki':
      case 'bg-crazygames':
      case 'bg-itchio':
      case 'bg-armorgames':
      case 'bg-coolmath':
        return (
          <>
            <polygon points="0,-44 44,-14 28,38 -28,38 -44,-14" fill="none" stroke={mark} strokeOpacity="0.86" strokeWidth="3" strokeLinejoin="round" />
            <polygon points="-9,-14 -9,16 18,1" fill={secondary} />
          </>
        );
      case 'hub-mobile':
      case 'mg-poki-mobile':
      case 'mg-crazygames-mobile':
      case 'mg-itchio-mobile':
      case 'mg-coolmath-mobile':
      case 'mg-android-launcher':
        // Sculpted Smartphone + Console Controller Touch Crest
        return (
          <>
            <rect
              x="-24"
              y="-38"
              width="48"
              height="76"
              rx="10"
              fill="none"
              stroke={mark}
              strokeWidth="3.5"
            />
            <line
              x1="-8"
              y1="-30"
              x2="8"
              y2="-30"
              stroke={secondary}
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <polygon
              points="-8,-10 -8,10 12,0"
              fill={secondary}
              fillOpacity="0.9"
            />
            <line
              x1="-10"
              y1="26"
              x2="10"
              y2="26"
              stroke={mark}
              strokeWidth="3"
              strokeLinecap="round"
            />
          </>
        );
      default:
        // Settings / Engines minimalist split-prism crest
        return (
          <>
            <circle cx="0" cy="0" r="40" fill="none" stroke={secondary} strokeOpacity="0.7" strokeWidth="2.5" />
            <polygon points="-14,-20 -14,20 22,0" fill="none" stroke={mark} strokeWidth="3.5" strokeLinejoin="round" />
          </>
        );
    }
  };

  return (
    <svg viewBox={vb} className="w-full h-full" preserveAspectRatio="xMidYMid slice">
      <g
        transform={transform}
        style={{ filter: 'drop-shadow(0 10px 22px rgba(0, 0, 0, 0.72))' }}
      >
        {renderShape()}
      </g>
    </svg>
  );
}

export const TileArtwork: React.FC<TileArtworkProps> = ({
  variant,
  accentColor,
  active = false,
  bannerMode = false,
  reduceMotion = false,
}) => {
  const palette = PALETTES[variant] ?? PALETTES['portal-custom'];
  const keyLight = accentColor || palette.keyLight;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
      style={{ background: palette.surface }}
    >
      {/* Single disciplined directional studio key-light */}
      <div
        className={`absolute ${
          bannerMode ? '-right-12 -top-20 h-80 w-80' : 'left-1/2 -top-14 -translate-x-1/2 h-40 w-44'
        } rounded-full blur-3xl ${
          reduceMotion
            ? 'opacity-30'
            : active
            ? 'opacity-45 transition-opacity duration-300 ease-out'
            : 'opacity-28 group-hover:opacity-44 group-focus-visible:opacity-48 transition-opacity duration-300 ease-out'
        }`}
        style={{ backgroundColor: keyLight }}
      />

      {/* Minimalist Centered Studio Emblem */}
      <div
        className={`absolute inset-0 ${
          reduceMotion || bannerMode
            ? ''
            : 'transition-transform duration-300 ease-out group-hover:scale-[1.04] group-focus-visible:scale-[1.05]'
        }`}
      >
        {renderMinimalistMark(variant, palette.mark, palette.markSecondary, bannerMode)}
      </div>

      {/* Subtle architectural top-edge studio reflection */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(255,255,255,0.09) 0%, rgba(255,255,255,0.015) 24%, transparent 50%)',
        }}
      />
    </div>
  );
};
