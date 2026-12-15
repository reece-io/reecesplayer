import { ConsolePlatform } from '@shared/types';

const PLATFORM_THEMES: Record<
  ConsolePlatform,
  { label: string; bg1: string; bg2: string; accent: string; badge: string }
> = {
  ps2: {
    label: 'PLAYSTATION 2',
    bg1: '#0a1638',
    bg2: '#132d73',
    accent: '#38bdf8',
    badge: '#0284c7',
  },
  ps1: {
    label: 'PLAYSTATION',
    bg1: '#1c1d26',
    bg2: '#2d3142',
    accent: '#a855f7',
    badge: '#7e22ce',
  },
  gamecube: {
    label: 'NINTENDO GAMECUBE',
    bg1: '#1a1038',
    bg2: '#3b1f7a',
    accent: '#c084fc',
    badge: '#6d28d9',
  },
  atari: {
    label: 'ATARI VCS',
    bg1: '#28120c',
    bg2: '#5c2614',
    accent: '#f59e0b',
    badge: '#d97706',
  },
  xbox: {
    label: 'ORIGINAL XBOX',
    bg1: '#04170b',
    bg2: '#0d5c24',
    accent: '#4ade80',
    badge: '#107c10',
  },
};

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function getCoverImageUrl(
  coverPath: string | null,
  title: string,
  platform: ConsolePlatform
): string {
  if (coverPath) {
    return `local-media://file?path=${encodeURIComponent(coverPath)}`;
  }

  const theme = PLATFORM_THEMES[platform];
  const seed = hashString(`${platform}:${title}`);
  const hueShift = seed % 36;
  const cx = 110 + (seed % 90);
  const cy = 140 + ((seed >> 4) % 90);

  const words = title.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    if ((current + ' ' + w).trim().length > 16 && current) {
      lines.push(current);
      current = w;
    } else {
      current = (current + ' ' + w).trim();
    }
    if (lines.length >= 3) break;
  }
  if (current && lines.length < 3) lines.push(current);

  const titleSvg = lines
    .map(
      (line, idx) =>
        `<text x="24" y="${255 + idx * 28}" fill="#f8fafc" font-family="Segoe UI, sans-serif" font-weight="800" font-size="22" letter-spacing="0.4">${escapeXml(
          line
        )}</text>`
    )
    .join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400" viewBox="0 0 300 400">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${theme.bg1}" />
        <stop offset="100%" stop-color="${theme.bg2}" />
      </linearGradient>
      <radialGradient id="glow" cx="50%" cy="40%" r="60%">
        <stop offset="0%" stop-color="${theme.accent}" stop-opacity="0.45" />
        <stop offset="100%" stop-color="${theme.accent}" stop-opacity="0" />
      </radialGradient>
    </defs>
    <rect width="300" height="400" fill="url(#g)" />
    <rect width="300" height="400" fill="url(#glow)" />
    <rect x="0" y="0" width="300" height="42" fill="rgba(0,0,0,0.55)" />
    <rect x="0" y="42" width="300" height="3" fill="${theme.accent}" />
    <text x="18" y="27" fill="#e2e8f0" font-family="Segoe UI, sans-serif" font-weight="700" font-size="12" letter-spacing="2.2">${theme.label}</text>
    <circle cx="${cx}" cy="${cy}" r="74" fill="none" stroke="${theme.accent}" stroke-opacity="0.25" stroke-width="2" />
    <circle cx="${cx}" cy="${cy}" r="50" fill="none" stroke="${theme.accent}" stroke-opacity="0.4" stroke-width="1.5" stroke-dasharray="8 6" transform="rotate(${hueShift} ${cx} ${cy})" />
    <polygon points="150,96 196,174 104,174" fill="${theme.accent}" fill-opacity="0.16" stroke="${theme.accent}" stroke-opacity="0.55" stroke-width="1.5" />
    <rect x="16" y="218" width="268" height="148" rx="14" fill="rgba(5, 8, 18, 0.72)" stroke="rgba(255,255,255,0.12)" />
    ${titleSvg}
    <rect x="24" y="340" width="68" height="16" rx="8" fill="${theme.badge}" />
    <text x="58" y="352" text-anchor="middle" fill="#ffffff" font-family="Segoe UI, sans-serif" font-weight="700" font-size="9" letter-spacing="1">${platform.toUpperCase()} VAULT</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
