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
  // Browser Games Portals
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
  bannerMode?: boolean;
  reduceMotion?: boolean;
}

interface PaletteDef {
  bg: string;
  glowA: string;
  glowB: string;
  accent: string;
  secondary: string;
}

const PALETTES: Record<TileArtworkVariant, PaletteDef> = {
  'hub-vault': {
    bg: 'linear-gradient(135deg, #06121b 0%, #0b1c2c 50%, #05080f 100%)',
    glowA: '#10b981',
    glowB: '#38bdf8',
    accent: '#34d399',
    secondary: '#7dd3fc',
  },
  'hub-media': {
    bg: 'linear-gradient(135deg, #100921 0%, #1c1038 50%, #06070f 100%)',
    glowA: '#8b5cf6',
    glowB: '#38bdf8',
    accent: '#c4b5fd',
    secondary: '#38bdf8',
  },
  'hub-stream': {
    bg: 'linear-gradient(135deg, #061324 0%, #0b223d 50%, #050810 100%)',
    glowA: '#38bdf8',
    glowB: '#6366f1',
    accent: '#7dd3fc',
    secondary: '#818cf8',
  },
  'hub-games': {
    bg: 'linear-gradient(135deg, #180924 0%, #17153a 50%, #060811 100%)',
    glowA: '#ec4899',
    glowB: '#38bdf8',
    accent: '#f472b6',
    secondary: '#67e8f9',
  },
  'hub-settings': {
    bg: 'linear-gradient(135deg, #0d121d 0%, #172033 50%, #06080e 100%)',
    glowA: '#64748b',
    glowB: '#38bdf8',
    accent: '#e2e8f0',
    secondary: '#38bdf8',
  },
  'console-ps2': {
    bg: 'linear-gradient(145deg, #03081c 0%, #081a4a 52%, #03060e 100%)',
    glowA: '#2563eb',
    glowB: '#38bdf8',
    accent: '#60a5fa',
    secondary: '#38bdf8',
  },
  'console-ps1': {
    bg: 'linear-gradient(145deg, #131520 0%, #23213b 52%, #080910 100%)',
    glowA: '#a855f7',
    glowB: '#38bdf8',
    accent: '#e2e8f0',
    secondary: '#c084fc',
  },
  'console-gamecube': {
    bg: 'linear-gradient(145deg, #120e2e 0%, #2b1d63 52%, #070614 100%)',
    glowA: '#6366f1',
    glowB: '#a855f7',
    accent: '#a5b4fc',
    secondary: '#c4b5fd',
  },
  'console-atari': {
    bg: 'linear-gradient(145deg, #1a0d07 0%, #3a180a 52%, #0c0705 100%)',
    glowA: '#f59e0b',
    glowB: '#ef4444',
    accent: '#fbbf24',
    secondary: '#f97316',
  },
  'console-xbox': {
    bg: 'linear-gradient(145deg, #04150c 0%, #0a2e19 52%, #040906 100%)',
    glowA: '#16a34a',
    glowB: '#4ade80',
    accent: '#4ade80',
    secondary: '#86efac',
  },
  'action-open-video': {
    bg: 'linear-gradient(135deg, #150b29 0%, #231242 50%, #070610 100%)',
    glowA: '#a855f7',
    glowB: '#38bdf8',
    accent: '#d8b4fe',
    secondary: '#38bdf8',
  },
  'action-scan-media': {
    bg: 'linear-gradient(135deg, #061724 0%, #0c2b40 50%, #050910 100%)',
    glowA: '#38bdf8',
    glowB: '#2dd4bf',
    accent: '#7dd3fc',
    secondary: '#5eead4',
  },
  'action-scan-roms': {
    bg: 'linear-gradient(135deg, #051a14 0%, #0b3024 50%, #050a08 100%)',
    glowA: '#34d399',
    glowB: '#38bdf8',
    accent: '#6ee7b7',
    secondary: '#7dd3fc',
  },
  'action-web-media': {
    bg: 'linear-gradient(135deg, #091229 0%, #17214d 50%, #060912 100%)',
    glowA: '#60a5fa',
    glowB: '#c084fc',
    accent: '#93c5fd',
    secondary: '#d8b4fe',
  },
  'action-engines': {
    bg: 'linear-gradient(135deg, #1b1206 0%, #33210b 50%, #0b0805 100%)',
    glowA: '#f59e0b',
    glowB: '#fbbf24',
    accent: '#fde68a',
    secondary: '#fb923c',
  },
  'portal-youtube': {
    bg: 'linear-gradient(140deg, #1a0508 0%, #3b0a10 52%, #0a0406 100%)',
    glowA: '#ff0033',
    glowB: '#ef4444',
    accent: '#ff1f40',
    secondary: '#ffffff',
  },
  'portal-netflix': {
    bg: 'linear-gradient(140deg, #170305 0%, #36070b 52%, #080304 100%)',
    glowA: '#e50914',
    glowB: '#b91c1c',
    accent: '#e50914',
    secondary: '#ff4d57',
  },
  'portal-twitch': {
    bg: 'linear-gradient(140deg, #140928 0%, #30135c 52%, #090512 100%)',
    glowA: '#9146ff',
    glowB: '#a855f7',
    accent: '#a970ff',
    secondary: '#ffffff',
  },
  'portal-plex': {
    bg: 'linear-gradient(140deg, #181004 0%, #382307 52%, #0b0804 100%)',
    glowA: '#e5a00d',
    glowB: '#fbbf24',
    accent: '#f5b016',
    secondary: '#fef3c7',
  },
  'portal-pluto': {
    bg: 'linear-gradient(140deg, #0d121d 0%, #1c2214 52%, #07090f 100%)',
    glowA: '#facc15',
    glowB: '#38bdf8',
    accent: '#fde047',
    secondary: '#ffffff',
  },
  'portal-tubi': {
    bg: 'linear-gradient(140deg, #1a0726 0%, #401038 52%, #0b0512 100%)',
    glowA: '#fa382f',
    glowB: '#d946ef',
    accent: '#ff4a40',
    secondary: '#f0abfc',
  },
  'portal-prime': {
    bg: 'linear-gradient(140deg, #041320 0%, #082c47 52%, #040910 100%)',
    glowA: '#00a8e1',
    glowB: '#38bdf8',
    accent: '#00b4f0',
    secondary: '#e0f2fe',
  },
  'portal-disney': {
    bg: 'linear-gradient(140deg, #050d26 0%, #0d2459 52%, #040814 100%)',
    glowA: '#2563eb',
    glowB: '#38bdf8',
    accent: '#60a5fa',
    secondary: '#e0f2fe',
  },
  'portal-custom': {
    bg: 'linear-gradient(140deg, #0a1324 0%, #152542 52%, #060911 100%)',
    glowA: '#38bdf8',
    glowB: '#818cf8',
    accent: '#7dd3fc',
    secondary: '#c7d2fe',
  },
  'bg-poki': {
    bg: 'linear-gradient(140deg, #07192c 0%, #0b3854 52%, #050d19 100%)',
    glowA: '#38bdf8',
    glowB: '#facc15',
    accent: '#38bdf8',
    secondary: '#fde047',
  },
  'bg-crazygames': {
    bg: 'linear-gradient(140deg, #13092e 0%, #311466 52%, #090616 100%)',
    glowA: '#7c3aed',
    glowB: '#ec4899',
    accent: '#a78bfa',
    secondary: '#f472b6',
  },
  'bg-itchio': {
    bg: 'linear-gradient(140deg, #210910 0%, #4a121f 52%, #0e0508 100%)',
    glowA: '#fa5c5c',
    glowB: '#fb923c',
    accent: '#ff6b6b',
    secondary: '#fed7aa',
  },
  'bg-armorgames': {
    bg: 'linear-gradient(140deg, #180f07 0%, #3b200c 52%, #0b0704 100%)',
    glowA: '#f59e0b',
    glowB: '#ef4444',
    accent: '#fbbf24',
    secondary: '#fca5a5',
  },
  'bg-coolmath': {
    bg: 'linear-gradient(140deg, #051820 0%, #0a3940 52%, #040d11 100%)',
    glowA: '#14b8a6',
    glowB: '#38bdf8',
    accent: '#2dd4bf',
    secondary: '#7dd3fc',
  },
};

function renderStudioEmblem(
  variant: TileArtworkVariant,
  accent: string,
  secondary: string,
  bannerMode: boolean
): React.ReactNode {
  const vb = bannerMode ? '0 0 640 280' : '0 0 360 220';
  const offsetTransform = bannerMode ? 'translate(310, 32) scale(1.12)' : 'translate(38, 12)';

  switch (variant) {
    // ── ICONIC STREAMING PORTALS ────────────────────────────────────────────
    case 'portal-youtube':
      return (
        <svg viewBox={vb} className="w-full h-full" preserveAspectRatio="xMidYMid slice">
          <g transform={offsetTransform}>
            {/* Subtle cinema framing lines */}
            <rect x="82" y="18" width="210" height="132" rx="22" fill="none" stroke="#ffffff" strokeOpacity="0.1" strokeWidth="1.5" />
            {/* Iconic YouTube rounded play crest */}
            <rect x="116" y="38" width="142" height="92" rx="24" fill={accent} fillOpacity="0.92" />
            <rect x="116" y="38" width="142" height="44" rx="24" fill="#ffffff" fillOpacity="0.14" />
            <polygon points="174,64 174,104 212,84" fill={secondary} />
            {/* Crisp editorial broadcast signal bar */}
            <rect x="116" y="144" width="64" height="3" rx="1.5" fill={accent} fillOpacity="0.7" />
            <rect x="186" y="144" width="28" height="3" rx="1.5" fill="#ffffff" fillOpacity="0.3" />
          </g>
        </svg>
      );

    case 'portal-netflix':
      return (
        <svg viewBox={vb} className="w-full h-full" preserveAspectRatio="xMidYMid slice">
          <g transform={offsetTransform}>
            {/* Architectural folded N ribbon monogram */}
            <rect x="136" y="22" width="26" height="140" rx="2" fill="#b91c1c" />
            <rect x="210" y="22" width="26" height="140" rx="2" fill="#b91c1c" />
            <polygon points="136,22 162,22 236,162 210,162" fill={accent} />
            <polygon points="136,22 144,22 218,162 210,162" fill="#ffffff" fillOpacity="0.16" />
            {/* Dark cinema floor light */}
            <ellipse cx="186" cy="174" rx="88" ry="8" fill={accent} fillOpacity="0.28" />
          </g>
        </svg>
      );

    case 'portal-twitch':
      return (
        <svg viewBox={vb} className="w-full h-full" preserveAspectRatio="xMidYMid slice">
          <g transform={offsetTransform}>
            {/* Crisp Glitch chat emblem */}
            <polygon
              points="132,24 252,24 252,114 218,148 188,148 164,172 164,148 132,148"
              fill={accent}
              fillOpacity="0.92"
            />
            <polygon
              points="146,38 238,38 238,106 210,134 182,134 168,148 168,134 146,134"
              fill="#120824"
            />
            <rect x="180" y="58" width="12" height="36" rx="2" fill={secondary} />
            <rect x="210" y="58" width="12" height="36" rx="2" fill={secondary} />
          </g>
        </svg>
      );

    case 'portal-plex':
      return (
        <svg viewBox={vb} className="w-full h-full" preserveAspectRatio="xMidYMid slice">
          <g transform={offsetTransform}>
            {/* Iconic Plex golden chevron */}
            <polygon points="146,24 190,24 242,92 190,160 146,160 198,92" fill={accent} />
            <polygon points="146,24 170,24 220,92 198,92" fill="#ffffff" fillOpacity="0.22" />
            <line x1="88" y1="92" x2="152" y2="92" stroke={accent} strokeOpacity="0.4" strokeWidth="2" />
          </g>
        </svg>
      );

    case 'portal-disney':
      return (
        <svg viewBox={vb} className="w-full h-full" preserveAspectRatio="xMidYMid slice">
          <g transform={offsetTransform}>
            {/* Sleek cosmic starlight arc + bold plus */}
            <path
              d="M94,112 C124,42 224,26 266,86"
              fill="none"
              stroke={secondary}
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <path
              d="M110,120 C142,58 218,46 254,94"
              fill="none"
              stroke={accent}
              strokeOpacity="0.55"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <circle cx="266" cy="86" r="5" fill="#ffffff" />
            <rect x="208" y="96" width="10" height="44" rx="5" fill="#ffffff" />
            <rect x="191" y="113" width="44" height="10" rx="5" fill="#ffffff" />
            <circle cx="144" cy="118" r="24" fill="none" stroke="#ffffff" strokeOpacity="0.85" strokeWidth="6" />
          </g>
        </svg>
      );

    case 'portal-prime':
      return (
        <svg viewBox={vb} className="w-full h-full" preserveAspectRatio="xMidYMid slice">
          <g transform={offsetTransform}>
            {/* Crisp Prime Video cinema frame + iconic smile arrow */}
            <rect x="108" y="34" width="164" height="92" rx="18" fill="none" stroke={accent} strokeOpacity="0.35" strokeWidth="2" />
            <polygon points="176,56 176,102 214,79" fill="#ffffff" fillOpacity="0.92" />
            <path
              d="M114,132 Q190,168 258,132"
              fill="none"
              stroke={accent}
              strokeWidth="8"
              strokeLinecap="round"
            />
            <polyline
              points="242,126 262,130 250,150"
              fill="none"
              stroke={accent}
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        </svg>
      );

    case 'portal-pluto':
      return (
        <svg viewBox={vb} className="w-full h-full" preserveAspectRatio="xMidYMid slice">
          <g transform={offsetTransform}>
            {/* Crisp orbital planet dots & live broadcast rings */}
            <circle cx="192" cy="90" r="64" fill="none" stroke={accent} strokeOpacity="0.35" strokeWidth="2" />
            <circle cx="192" cy="90" r="44" fill={accent} fillOpacity="0.16" stroke={accent} strokeWidth="3.5" />
            <circle cx="192" cy="90" r="14" fill={accent} />
            <circle cx="128" cy="90" r="9" fill="#ffffff" />
            <circle cx="256" cy="90" r="9" fill={accent} />
            <circle cx="192" cy="26" r="7" fill={secondary} fillOpacity="0.8" />
          </g>
        </svg>
      );

    case 'portal-tubi':
      return (
        <svg viewBox={vb} className="w-full h-full" preserveAspectRatio="xMidYMid slice">
          <g transform={offsetTransform}>
            <rect x="116" y="42" width="146" height="96" rx="28" fill={accent} fillOpacity="0.2" stroke={accent} strokeWidth="3.5" />
            <path d="M150,70 V110 M138,76 H162" stroke="#ffffff" strokeWidth="7" strokeLinecap="round" />
            <path d="M178,80 V102 C178,112 204,112 204,102 V80" fill="none" stroke="#ffffff" strokeWidth="7" strokeLinecap="round" />
            <circle cx="228" cy="94" r="13" fill="none" stroke={secondary} strokeWidth="6" />
          </g>
        </svg>
      );

    // ── RETRO CONSOLE STATIONS ──────────────────────────────────────────────
    case 'console-ps2':
      return (
        <svg viewBox={vb} className="w-full h-full" preserveAspectRatio="xMidYMid slice">
          <g transform={offsetTransform}>
            {/* Iconic PS2 vertical anodized monolith towers & glowing blue LED slit */}
            <rect x="148" y="16" width="58" height="158" rx="4" fill="#091229" stroke={accent} strokeOpacity="0.55" strokeWidth="2" />
            <rect x="212" y="34" width="38" height="140" rx="4" fill="#0d1b3d" stroke={accent} strokeOpacity="0.4" strokeWidth="1.5" />
            {/* Signature ribbed vertical vents */}
            <g stroke="#60a5fa" strokeOpacity="0.26" strokeWidth="1.5">
              <line x1="160" y1="26" x2="160" y2="164" />
              <line x1="170" y1="26" x2="170" y2="164" />
              <line x1="180" y1="26" x2="180" y2="164" />
              <line x1="190" y1="26" x2="190" y2="164" />
            </g>
            {/* Glowing cobalt power & eject LEDs */}
            <rect x="144" y="42" width="4" height="92" rx="2" fill="#38bdf8" />
            <circle cx="231" cy="54" r="4" fill="#3b82f6" />
            <circle cx="231" cy="68" r="3" fill="#22c55e" />
            <line x1="92" y1="174" x2="290" y2="174" stroke={accent} strokeOpacity="0.55" strokeWidth="2" />
          </g>
        </svg>
      );

    case 'console-ps1':
      return (
        <svg viewBox={vb} className="w-full h-full" preserveAspectRatio="xMidYMid slice">
          <g transform={offsetTransform}>
            {/* Classic PS1 optical disc lid + crisp geometric face-button constellation */}
            <circle cx="192" cy="92" r="68" fill="#181b28" stroke="#cbd5e1" strokeOpacity="0.4" strokeWidth="2" />
            <circle cx="192" cy="92" r="48" fill="none" stroke={secondary} strokeOpacity="0.35" strokeWidth="1.5" strokeDasharray="10 6" />
            <circle cx="192" cy="92" r="14" fill="#0b0d14" stroke="#f8fafc" strokeOpacity="0.7" strokeWidth="2" />
            {/* Sculpted monochrome symbols */}
            <polygon points="192,38 202,55 182,55" fill="none" stroke="#ffffff" strokeOpacity="0.88" strokeWidth="2.5" />
            <circle cx="236" cy="92" r="8" fill="none" stroke="#ffffff" strokeOpacity="0.88" strokeWidth="2.5" />
            <rect x="140" y="84" width="16" height="16" rx="2" fill="none" stroke="#ffffff" strokeOpacity="0.88" strokeWidth="2.5" />
            <path d="M185,130 L199,144 M199,130 L185,144" stroke="#ffffff" strokeOpacity="0.88" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        </svg>
      );

    case 'console-gamecube':
      return (
        <svg viewBox={vb} className="w-full h-full" preserveAspectRatio="xMidYMid slice">
          <g transform={offsetTransform}>
            {/* Machined isometric indigo cube emblem */}
            <polygon points="192,16 258,54 258,130 192,168 126,130 126,54" fill="#2e1f6e" fillOpacity="0.7" stroke={accent} strokeWidth="2.5" strokeLinejoin="round" />
            <polygon points="192,16 258,54 192,92 126,54" fill="#ffffff" fillOpacity="0.14" />
            <polyline points="126,54 192,92 258,54" fill="none" stroke={accent} strokeWidth="2.2" />
            <line x1="192" y1="92" x2="192" y2="168" stroke={accent} strokeWidth="2.2" />
            <polygon points="192,50 226,70 226,110 192,130 158,110 158,70" fill="#120c2c" stroke={secondary} strokeWidth="2.5" />
            <polygon points="192,68 210,78 192,88 174,78" fill="#ffffff" fillOpacity="0.75" />
          </g>
        </svg>
      );

    case 'console-atari':
      return (
        <svg viewBox={vb} className="w-full h-full" preserveAspectRatio="xMidYMid slice">
          <g transform={offsetTransform}>
            {/* Brushed metallic retro racing bands + iconic 3-prong architectural mark */}
            <rect x="64" y="42" width="256" height="6" rx="3" fill="#f59e0b" fillOpacity="0.65" />
            <rect x="64" y="54" width="256" height="6" rx="3" fill="#f97316" fillOpacity="0.52" />
            <rect x="64" y="66" width="256" height="6" rx="3" fill="#ef4444" fillOpacity="0.42" />
            <path d="M150,158 C164,124 174,84 176,26 L186,26 C184,88 174,132 162,158 Z" fill="#fef3c7" fillOpacity="0.92" />
            <path d="M234,158 C220,124 210,84 208,26 L198,26 C200,88 210,132 222,158 Z" fill="#fef3c7" fillOpacity="0.92" />
            <rect x="188" y="26" width="8" height="132" rx="2" fill="#fbbf24" />
          </g>
        </svg>
      );

    case 'console-xbox':
      return (
        <svg viewBox={vb} className="w-full h-full" preserveAspectRatio="xMidYMid slice">
          <g transform={offsetTransform}>
            {/* Original Xbox X-chassis architectural relief & luminous emerald jewel */}
            <path d="M112,26 L272,158" stroke="#16a34a" strokeOpacity="0.35" strokeWidth="26" strokeLinecap="round" />
            <path d="M272,26 L112,158" stroke="#16a34a" strokeOpacity="0.35" strokeWidth="26" strokeLinecap="round" />
            <circle cx="192" cy="92" r="52" fill="#071e10" stroke={accent} strokeWidth="3" />
            <path d="M158,60 Q192,92 226,124" stroke="#86efac" strokeWidth="7.5" strokeLinecap="round" fill="none" />
            <path d="M226,60 Q192,92 158,124" stroke="#86efac" strokeWidth="7.5" strokeLinecap="round" fill="none" />
            <circle cx="192" cy="92" r="66" fill="none" stroke={accent} strokeOpacity="0.28" strokeWidth="1.5" strokeDasharray="12 8" />
          </g>
        </svg>
      );

    // ── CORE CONSOLE APPS ───────────────────────────────────────────────────
    case 'hub-media':
    case 'action-open-video':
    case 'action-scan-media':
      return (
        <svg viewBox={vb} className="w-full h-full" preserveAspectRatio="xMidYMid slice">
          <g transform={offsetTransform}>
            {/* Anamorphic 4K HDR Cinema Lens & Precision Calibration Ring */}
            <circle cx="192" cy="92" r="68" fill="#0b0818" stroke={accent} strokeOpacity="0.45" strokeWidth="2" />
            <circle cx="192" cy="92" r="52" fill="none" stroke="#ffffff" strokeOpacity="0.25" strokeWidth="1.5" strokeDasharray="16 8" />
            <circle cx="192" cy="92" r="36" fill={accent} fillOpacity="0.16" stroke={secondary} strokeWidth="2.5" />
            <polygon points="184,76 184,108 212,92" fill="#ffffff" />
            {/* Anamorphic horizontal light flare */}
            <line x1="78" y1="92" x2="306" y2="92" stroke={secondary} strokeOpacity="0.55" strokeWidth="2" />
            <rect x="134" y="90.5" width="116" height="3" rx="1.5" fill="#ffffff" fillOpacity="0.25" />
          </g>
        </svg>
      );

    case 'hub-vault':
    case 'action-scan-roms':
      return (
        <svg viewBox={vb} className="w-full h-full" preserveAspectRatio="xMidYMid slice">
          <g transform={offsetTransform}>
            {/* Architectural illuminated retro vault grid & precision cartridge prism */}
            <rect x="114" y="28" width="156" height="128" rx="22" fill="#081722" stroke={accent} strokeOpacity="0.5" strokeWidth="2.5" />
            <rect x="132" y="46" width="120" height="58" rx="10" fill={accent} fillOpacity="0.14" stroke={secondary} strokeOpacity="0.45" strokeWidth="1.5" />
            {/* Precision D-Pad & action cluster */}
            <path d="M162,64 V86 M151,75 H173" stroke="#ffffff" strokeWidth="5.5" strokeLinecap="round" />
            <circle cx="218" cy="69" r="4.5" fill={accent} />
            <circle cx="229" cy="79" r="4.5" fill={secondary} />
            <circle cx="207" cy="79" r="4.5" fill="#ffffff" fillOpacity="0.8" />
            <rect x="148" y="120" width="88" height="12" rx="6" fill="#ffffff" fillOpacity="0.14" />
          </g>
        </svg>
      );

    case 'hub-stream':
    case 'action-web-media':
    case 'portal-custom':
      return (
        <svg viewBox={vb} className="w-full h-full" preserveAspectRatio="xMidYMid slice">
          <g transform={offsetTransform}>
            {/* Edge-to-edge Smart TV Cinema Display & Broadcast Arcs */}
            <rect x="104" y="28" width="176" height="106" rx="16" fill="#071224" stroke={accent} strokeOpacity="0.65" strokeWidth="2.5" />
            <rect x="116" y="40" width="152" height="82" rx="8" fill={accent} fillOpacity="0.14" />
            <polygon points="182,66 182,96 210,81" fill="#ffffff" />
            <line x1="158" y1="150" x2="226" y2="150" stroke={accent} strokeWidth="4" strokeLinecap="round" />
            <path d="M138,166 Q192,148 246,166" fill="none" stroke={secondary} strokeOpacity="0.5" strokeWidth="2" />
          </g>
        </svg>
      );

    case 'hub-games':
    case 'bg-poki':
    case 'bg-crazygames':
    case 'bg-itchio':
    case 'bg-armorgames':
    case 'bg-coolmath':
      return (
        <svg viewBox={vb} className="w-full h-full" preserveAspectRatio="xMidYMid slice">
          <g transform={offsetTransform}>
            {/* Sleek WebGL Arcade Prism Emblem */}
            <polygon points="192,20 264,62 240,148 144,148 120,62" fill="#0c0f24" stroke={accent} strokeWidth="2.5" strokeLinejoin="round" />
            <polygon points="192,42 238,70 222,126 162,126 146,70" fill={accent} fillOpacity="0.18" stroke={secondary} strokeWidth="2" />
            <polygon points="184,72 184,106 214,89" fill="#ffffff" />
            <line x1="94" y1="164" x2="290" y2="164" stroke={accent} strokeOpacity="0.45" strokeWidth="2" />
          </g>
        </svg>
      );

    default:
      // Xbox Guide / Settings / Engines precision split-prism crest
      return (
        <svg viewBox={vb} className="w-full h-full" preserveAspectRatio="xMidYMid slice">
          <g transform={offsetTransform}>
            <circle cx="192" cy="92" r="66" fill="none" stroke={accent} strokeOpacity="0.32" strokeWidth="1.5" strokeDasharray="10 8" />
            <circle cx="192" cy="92" r="48" fill="#0a101d" stroke={accent} strokeOpacity="0.6" strokeWidth="2.5" />
            <polygon points="174,64 174,120 224,92" fill="none" stroke="#ffffff" strokeWidth="4" strokeLinejoin="round" />
            <polygon points="184,78 184,106 210,92" fill={secondary} fillOpacity="0.85" />
          </g>
        </svg>
      );
  }
}

export const TileArtwork: React.FC<TileArtworkProps> = ({
  variant,
  accentColor,
  active = false,
  bannerMode = false,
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
      {/* Crisp Studio Key-Light Blooms */}
      <div
        className={`absolute ${
          bannerMode ? '-right-16 -top-24 h-80 w-80' : '-right-12 -top-12 h-44 w-44'
        } rounded-full blur-3xl ${
          reduceMotion
            ? 'opacity-45'
            : active
            ? 'opacity-65 scale-110 transition-transform duration-500 ease-out'
            : 'opacity-45 group-hover:opacity-65 group-focus-visible:opacity-70 transition-opacity duration-300 ease-out'
        }`}
        style={{ backgroundColor: primaryGlow }}
      />
      <div
        className={`absolute ${
          bannerMode ? 'left-1/3 -bottom-24 h-64 w-64' : '-left-10 -bottom-10 h-32 w-32'
        } rounded-full blur-2xl opacity-28`}
        style={{ backgroundColor: palette.glowB }}
      />

      {/* Precision Architectural Studio Hairline Grid */}
      <div
        className="absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.5) 1px, transparent 1px)',
          backgroundSize: bannerMode ? '44px 44px' : '28px 28px',
        }}
      />

      {/* Sleek High-Res Console / Brand Emblem Artwork */}
      <div
        className={`absolute inset-0 ${
          reduceMotion || bannerMode
            ? ''
            : 'transition-transform duration-500 ease-out group-hover:scale-[1.04] group-focus-visible:scale-[1.05]'
        }`}
      >
        {renderStudioEmblem(variant, palette.accent, palette.secondary, bannerMode)}
      </div>

      {/* Crisp Beveled Glass Top-Left Specular Sheen */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(126deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.03) 26%, transparent 48%)',
        }}
      />
    </div>
  );
};
