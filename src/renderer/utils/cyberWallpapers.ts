import { BackgroundPreset, CyberWallpaperId } from '@shared/types';

export interface CyberWallpaperDef {
  id: CyberWallpaperId;
  label: string;
  tagline: string;
  accent: string;
  secondary: string;
  imageUri: string;
}

function encodeSvg(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.replace(/\s+/g, ' ').trim())}`;
}

/**
 * 6 curated, offline-ready, mathematically 4K-sharp architectural Cyber & Sci-Fi scenes.
 * Vector-engineered with multi-stop volumetric lighting, crisp monolith geometry, and
 * wet/glass reflections so they render razor-sharp on 4K TVs with 0ms network delay.
 */
export const CYBER_WALLPAPERS: CyberWallpaperDef[] = [
  {
    id: 'cyber-neon-citadel',
    label: 'Neon Citadel',
    tagline: 'Rain-slick cyberpunk megastructures & electric cyan skyline',
    accent: '#22d3ee',
    secondary: '#e879f9',
    imageUri: encodeSvg(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="nc-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#040814"/>
            <stop offset="48%" stop-color="#0b1530"/>
            <stop offset="72%" stop-color="#171636"/>
            <stop offset="100%" stop-color="#050811"/>
          </linearGradient>
          <radialGradient id="nc-glow1" cx="62%" cy="42%" r="42%">
            <stop offset="0%" stop-color="#22d3ee" stop-opacity="0.34"/>
            <stop offset="55%" stop-color="#3b82f6" stop-opacity="0.12"/>
            <stop offset="100%" stop-color="#040814" stop-opacity="0"/>
          </radialGradient>
          <radialGradient id="nc-glow2" cx="28%" cy="56%" r="36%">
            <stop offset="0%" stop-color="#e879f9" stop-opacity="0.28"/>
            <stop offset="60%" stop-color="#7c3aed" stop-opacity="0.09"/>
            <stop offset="100%" stop-color="#040814" stop-opacity="0"/>
          </radialGradient>
          <linearGradient id="nc-tower" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#132242"/>
            <stop offset="100%" stop-color="#060a14"/>
          </linearGradient>
          <linearGradient id="nc-plaza" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#0d1b33"/>
            <stop offset="35%" stop-color="#070d1c"/>
            <stop offset="100%" stop-color="#03050a"/>
          </linearGradient>
          <linearGradient id="nc-beam" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#22d3ee" stop-opacity="0"/>
            <stop offset="50%" stop-color="#22d3ee" stop-opacity="0.55"/>
            <stop offset="100%" stop-color="#e879f9" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <rect width="1920" height="1080" fill="url(#nc-sky)"/>
        <rect width="1920" height="1080" fill="url(#nc-glow1)"/>
        <rect width="1920" height="1080" fill="url(#nc-glow2)"/>
        <!-- Distant megastructure silhouettes -->
        <g fill="#081022" opacity="0.88">
          <polygon points="80,760 80,290 190,260 240,260 240,760"/>
          <polygon points="310,760 310,180 430,150 510,190 510,760"/>
          <polygon points="620,760 660,120 790,90 860,130 860,760"/>
          <polygon points="1040,760 1070,150 1240,105 1310,165 1310,760"/>
          <polygon points="1420,760 1420,220 1580,190 1640,235 1640,760"/>
          <polygon points="1710,760 1710,320 1850,290 1890,340 1890,760"/>
        </g>
        <!-- Foreground architectural spires -->
        <g fill="url(#nc-tower)" stroke="#22d3ee" stroke-opacity="0.22" stroke-width="1.5">
          <polygon points="180,780 180,360 330,310 330,780"/>
          <polygon points="780,780 820,170 980,125 1030,170 1030,780"/>
          <polygon points="1220,780 1260,260 1430,220 1480,265 1480,780"/>
          <polygon points="1590,780 1630,380 1780,350 1780,780"/>
        </g>
        <!-- Crisp vertical neon architectural slits & beacons -->
        <g>
          <rect x="898" y="135" width="4" height="620" fill="#22d3ee" opacity="0.9"/>
          <rect x="914" y="155" width="2" height="580" fill="#67e8f9" opacity="0.55"/>
          <rect x="304" y="328" width="3" height="430" fill="#e879f9" opacity="0.85"/>
          <rect x="1352" y="238" width="4" height="520" fill="#22d3ee" opacity="0.8"/>
          <rect x="1370" y="254" width="2" height="480" fill="#a855f7" opacity="0.55"/>
          <rect x="1712" y="366" width="3" height="390" fill="#f472b6" opacity="0.72"/>
          <rect x="890" y="74" width="20" height="4" rx="2" fill="#67e8f9"/>
          <line x1="900" y1="30" x2="900" y2="128" stroke="#67e8f9" stroke-width="2" opacity="0.85"/>
          <!-- Holographic billboard strips -->
          <rect x="826" y="290" width="52" height="140" rx="4" fill="#22d3ee" fill-opacity="0.16" stroke="#67e8f9" stroke-opacity="0.7"/>
          <rect x="1272" y="370" width="60" height="110" rx="4" fill="#e879f9" fill-opacity="0.15" stroke="#f0abfc" stroke-opacity="0.65"/>
          <rect x="210" y="460" width="76" height="24" rx="3" fill="#38bdf8" fill-opacity="0.22" stroke="#7dd3fc" stroke-opacity="0.75"/>
        </g>
        <!-- Volumetric vertical light columns -->
        <rect x="550" y="120" width="120" height="650" fill="url(#nc-beam)" opacity="0.16"/>
        <rect x="1110" y="80" width="140" height="700" fill="url(#nc-beam)" opacity="0.14"/>
        <!-- Wet reflective plaza -->
        <rect x="0" y="760" width="1920" height="320" fill="url(#nc-plaza)"/>
        <line x1="0" y1="760" x2="1920" y2="760" stroke="#67e8f9" stroke-opacity="0.45" stroke-width="2"/>
        <!-- Shimmering wet reflections -->
        <g opacity="0.34">
          <rect x="892" y="768" width="16" height="290" fill="#22d3ee"/>
          <rect x="300" y="768" width="12" height="250" fill="#e879f9"/>
          <rect x="1348" y="768" width="16" height="270" fill="#38bdf8"/>
          <rect x="1706" y="768" width="12" height="210" fill="#f472b6"/>
        </g>
        <!-- Perspective wet floor grid lines -->
        <g stroke="#38bdf8" stroke-opacity="0.16" stroke-width="1">
          <line x1="960" y1="760" x2="120" y2="1080"/>
          <line x1="960" y1="760" x2="480" y2="1080"/>
          <line x1="960" y1="760" x2="800" y2="1080"/>
          <line x1="960" y1="760" x2="1120" y2="1080"/>
          <line x1="960" y1="760" x2="1440" y2="1080"/>
          <line x1="960" y1="760" x2="1800" y2="1080"/>
          <line x1="0" y1="815" x2="1920" y2="815"/>
          <line x1="0" y1="890" x2="1920" y2="890"/>
          <line x1="0" y1="985" x2="1920" y2="985"/>
        </g>
      </svg>
    `),
  },
  {
    id: 'cyber-orbital-station',
    label: 'Orbital Station',
    tagline: 'Deep-space ring megastructure over a sunlit planetary limb',
    accent: '#38bdf8',
    secondary: '#818cf8',
    imageUri: encodeSvg(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id="os-space" cx="70%" cy="28%" r="75%">
            <stop offset="0%" stop-color="#0d1d3b"/>
            <stop offset="48%" stop-color="#060b18"/>
            <stop offset="100%" stop-color="#03050b"/>
          </radialGradient>
          <radialGradient id="os-planet" cx="50%" cy="10%" r="72%">
            <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.95"/>
            <stop offset="14%" stop-color="#1d4ed8" stop-opacity="0.72"/>
            <stop offset="40%" stop-color="#0b1530" stop-opacity="0.96"/>
            <stop offset="100%" stop-color="#03060f" stop-opacity="1"/>
          </radialGradient>
          <radialGradient id="os-atmo" cx="50%" cy="0%" r="55%">
            <stop offset="0%" stop-color="#bae6fd" stop-opacity="0.65"/>
            <stop offset="35%" stop-color="#38bdf8" stop-opacity="0.22"/>
            <stop offset="100%" stop-color="#38bdf8" stop-opacity="0"/>
          </radialGradient>
          <linearGradient id="os-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#e2e8f0" stop-opacity="0.88"/>
            <stop offset="50%" stop-color="#38bdf8" stop-opacity="0.45"/>
            <stop offset="100%" stop-color="#6366f1" stop-opacity="0.2"/>
          </linearGradient>
        </defs>
        <rect width="1920" height="1080" fill="url(#os-space)"/>
        <!-- Crisp starfield -->
        <g fill="#f8fafc">
          <circle cx="140" cy="120" r="1.5" opacity="0.85"/><circle cx="290" cy="240" r="1" opacity="0.6"/>
          <circle cx="420" cy="95" r="2" opacity="0.9"/><circle cx="640" cy="180" r="1.2" opacity="0.7"/>
          <circle cx="880" cy="110" r="1.6" opacity="0.8"/><circle cx="1140" cy="90" r="1.3" opacity="0.75"/>
          <circle cx="1420" cy="140" r="2.2" opacity="0.9"/><circle cx="1680" cy="210" r="1.4" opacity="0.7"/>
          <circle cx="1790" cy="96" r="1.8" opacity="0.85"/><circle cx="190" cy="460" r="1.3" opacity="0.6"/>
          <circle cx="510" cy="390" r="1.1" opacity="0.55"/><circle cx="1620" cy="430" r="1.5" opacity="0.7"/>
          <circle cx="1820" cy="510" r="1.1" opacity="0.6"/><circle cx="96" cy="640" r="1.6" opacity="0.5"/>
        </g>
        <!-- Atmospheric horizon glow -->
        <ellipse cx="960" cy="1260" rx="1320" ry="640" fill="url(#os-atmo)"/>
        <!-- Planetary limb -->
        <ellipse cx="960" cy="1340" rx="1260" ry="590" fill="url(#os-planet)" stroke="#7dd3fc" stroke-opacity="0.65" stroke-width="2.5"/>
        <!-- Orbital Habitat Ring Station -->
        <g transform="translate(1160 390) rotate(-18)">
          <ellipse cx="0" cy="0" rx="460" ry="138" fill="none" stroke="url(#os-ring)" stroke-width="18"/>
          <ellipse cx="0" cy="0" rx="460" ry="138" fill="none" stroke="#0b1224" stroke-width="8" stroke-dasharray="28 14"/>
          <ellipse cx="0" cy="0" rx="398" ry="118" fill="none" stroke="#38bdf8" stroke-opacity="0.5" stroke-width="2"/>
          <!-- Central docking spire -->
          <rect x="-18" y="-170" width="36" height="340" rx="6" fill="#0f1b33" stroke="#93c5fd" stroke-opacity="0.65" stroke-width="2"/>
          <line x1="-455" y1="0" x2="455" y2="0" stroke="#94a3b8" stroke-opacity="0.55" stroke-width="4"/>
          <circle cx="0" cy="0" r="46" fill="#0b1428" stroke="#bae6fd" stroke-width="3"/>
          <circle cx="0" cy="0" r="14" fill="#38bdf8"/>
          <circle cx="-460" cy="0" r="6" fill="#38bdf8"/>
          <circle cx="460" cy="0" r="6" fill="#38bdf8"/>
        </g>
        <!-- Crisp sun flare on planetary rim -->
        <ellipse cx="1490" cy="832" rx="220" ry="14" fill="#e0f2fe" opacity="0.78"/>
        <circle cx="1490" cy="832" r="24" fill="#ffffff" opacity="0.92"/>
      </svg>
    `),
  },
  {
    id: 'cyber-horizon',
    label: 'Cyber Horizon',
    tagline: 'Anodized obsidian canyon with volumetric crimson-amber laser sky',
    accent: '#f43f5e',
    secondary: '#f59e0b',
    imageUri: encodeSvg(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="ch-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#07050c"/>
            <stop offset="44%" stop-color="#190b1d"/>
            <stop offset="68%" stop-color="#3c1125"/>
            <stop offset="100%" stop-color="#09060d"/>
          </linearGradient>
          <radialGradient id="ch-sun" cx="50%" cy="62%" r="34%">
            <stop offset="0%" stop-color="#fbbf24" stop-opacity="0.88"/>
            <stop offset="32%" stop-color="#f43f5e" stop-opacity="0.46"/>
            <stop offset="72%" stop-color="#881337" stop-opacity="0.16"/>
            <stop offset="100%" stop-color="#07050c" stop-opacity="0"/>
          </radialGradient>
          <linearGradient id="ch-floor" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#1b0a17"/>
            <stop offset="100%" stop-color="#050408"/>
          </linearGradient>
        </defs>
        <rect width="1920" height="1080" fill="url(#ch-sky)"/>
        <rect width="1920" height="1080" fill="url(#ch-sun)"/>
        <!-- Precision sliced cyber sun -->
        <g>
          <circle cx="960" cy="610" r="190" fill="#f43f5e" fill-opacity="0.34"/>
          <circle cx="960" cy="610" r="145" fill="#fb7185" fill-opacity="0.42"/>
          <rect x="760" y="610" width="400" height="8" fill="#190b1d"/>
          <rect x="760" y="632" width="400" height="12" fill="#190b1d"/>
          <rect x="760" y="660" width="400" height="16" fill="#190b1d"/>
        </g>
        <!-- Angular obsidian mountain ridge -->
        <polygon points="0,720 220,560 440,660 660,510 820,685 1100,685 1290,500 1520,645 1740,540 1920,690 1920,760 0,760" fill="#0b0712"/>
        <polyline points="0,720 220,560 440,660 660,510 820,685 1100,685 1290,500 1520,645 1740,540 1920,690" fill="none" stroke="#fb7185" stroke-opacity="0.45" stroke-width="2"/>
        <!-- Transmission monolith pylons -->
        <g fill="#0e0917" stroke="#fbbf24" stroke-opacity="0.55" stroke-width="1.5">
          <polygon points="410,740 426,410 446,410 462,740"/>
          <polygon points="1458,740 1474,420 1494,420 1510,740"/>
        </g>
        <!-- Laser floor horizon -->
        <rect x="0" y="720" width="1920" height="360" fill="url(#ch-floor)"/>
        <line x1="0" y1="720" x2="1920" y2="720" stroke="#fda4af" stroke-width="2.5" opacity="0.8"/>
        <g stroke="#f43f5e" stroke-opacity="0.28" stroke-width="1.2">
          <line x1="960" y1="720" x2="-100" y2="1080"/>
          <line x1="960" y1="720" x2="260" y2="1080"/>
          <line x1="960" y1="720" x2="580" y2="1080"/>
          <line x1="960" y1="720" x2="840" y2="1080"/>
          <line x1="960" y1="720" x2="1080" y2="1080"/>
          <line x1="960" y1="720" x2="1340" y2="1080"/>
          <line x1="960" y1="720" x2="1660" y2="1080"/>
          <line x1="960" y1="720" x2="2020" y2="1080"/>
          <line x1="0" y1="762" x2="1920" y2="762"/>
          <line x1="0" y1="818" x2="1920" y2="818"/>
          <line x1="0" y1="892" x2="1920" y2="892"/>
          <line x1="0" y1="988" x2="1920" y2="988"/>
        </g>
      </svg>
    `),
  },
  {
    id: 'cyber-nebula-spire',
    label: 'Deep Nebula Spire',
    tagline: 'Crystalline obsidian monolith piercing an emerald-violet cosmos',
    accent: '#34d399',
    secondary: '#a855f7',
    imageUri: encodeSvg(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id="ns-bg" cx="56%" cy="44%" r="68%">
            <stop offset="0%" stop-color="#132a36"/>
            <stop offset="42%" stop-color="#15102c"/>
            <stop offset="100%" stop-color="#04060d"/>
          </radialGradient>
          <radialGradient id="ns-em" cx="62%" cy="38%" r="44%">
            <stop offset="0%" stop-color="#34d399" stop-opacity="0.34"/>
            <stop offset="55%" stop-color="#0ea5e9" stop-opacity="0.1"/>
            <stop offset="100%" stop-color="#04060d" stop-opacity="0"/>
          </radialGradient>
          <radialGradient id="ns-vi" cx="30%" cy="62%" r="42%">
            <stop offset="0%" stop-color="#a855f7" stop-opacity="0.34"/>
            <stop offset="60%" stop-color="#6366f1" stop-opacity="0.1"/>
            <stop offset="100%" stop-color="#04060d" stop-opacity="0"/>
          </radialGradient>
          <linearGradient id="ns-spire" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#1e293b"/>
            <stop offset="50%" stop-color="#0b1120"/>
            <stop offset="100%" stop-color="#030712"/>
          </linearGradient>
        </defs>
        <rect width="1920" height="1080" fill="url(#ns-bg)"/>
        <rect width="1920" height="1080" fill="url(#ns-em)"/>
        <rect width="1920" height="1080" fill="url(#ns-vi)"/>
        <!-- Floating energy rings -->
        <g fill="none" stroke-linecap="round">
          <ellipse cx="1180" cy="490" rx="340" ry="86" stroke="#34d399" stroke-opacity="0.55" stroke-width="3" transform="rotate(-14 1180 490)"/>
          <ellipse cx="1180" cy="490" rx="430" ry="112" stroke="#a855f7" stroke-opacity="0.35" stroke-width="1.5" stroke-dasharray="18 12" transform="rotate(-14 1180 490)"/>
          <ellipse cx="1180" cy="490" rx="220" ry="58" stroke="#a7f3d0" stroke-opacity="0.7" stroke-width="2" transform="rotate(-14 1180 490)"/>
        </g>
        <!-- Central crystalline monolith spire -->
        <polygon points="1180,90 1275,380 1245,960 1180,1040 1115,960 1085,380" fill="url(#ns-spire)" stroke="#6ee7b7" stroke-opacity="0.48" stroke-width="2"/>
        <polygon points="1180,90 1275,380 1245,960 1180,1040" fill="#ffffff" fill-opacity="0.06"/>
        <line x1="1180" y1="110" x2="1180" y2="995" stroke="#6ee7b7" stroke-width="3" opacity="0.8"/>
        <!-- Secondary floating shards -->
        <polygon points="840,260 880,340 845,490 805,360" fill="#0d1529" stroke="#c084fc" stroke-opacity="0.45" stroke-width="1.5"/>
        <polygon points="1540,210 1575,300 1535,440 1502,315" fill="#0d1529" stroke="#34d399" stroke-opacity="0.45" stroke-width="1.5"/>
        <!-- Starfield -->
        <g fill="#f8fafc" opacity="0.8">
          <circle cx="220" cy="180" r="1.8"/><circle cx="480" cy="120" r="1.4"/><circle cx="710" cy="240" r="1.2"/>
          <circle cx="1440" cy="130" r="2"/><circle cx="1720" cy="280" r="1.6"/><circle cx="320" cy="760" r="1.5"/>
          <circle cx="620" cy="840" r="1.3"/><circle cx="1640" cy="790" r="1.8"/>
        </g>
      </svg>
    `),
  },
  {
    id: 'cyber-holo-skyline',
    label: 'Holographic Skyline',
    tagline: 'Midnight glass towers, sapphire skybridges & aerial light lanes',
    accent: '#60a5fa',
    secondary: '#38bdf8',
    imageUri: encodeSvg(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="hs-sky" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#040917"/>
            <stop offset="50%" stop-color="#0a1936"/>
            <stop offset="100%" stop-color="#050b18"/>
          </linearGradient>
          <radialGradient id="hs-halo" cx="55%" cy="38%" r="48%">
            <stop offset="0%" stop-color="#3b82f6" stop-opacity="0.38"/>
            <stop offset="55%" stop-color="#38bdf8" stop-opacity="0.12"/>
            <stop offset="100%" stop-color="#040917" stop-opacity="0"/>
          </radialGradient>
          <linearGradient id="hs-glass" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#1e3a6d" stop-opacity="0.72"/>
            <stop offset="100%" stop-color="#071124" stop-opacity="0.95"/>
          </linearGradient>
        </defs>
        <rect width="1920" height="1080" fill="url(#hs-sky)"/>
        <rect width="1920" height="1080" fill="url(#hs-halo)"/>
        <!-- Translucent holographic projection planes -->
        <g opacity="0.22" stroke="#7dd3fc" stroke-width="1.5" fill="#38bdf8" fill-opacity="0.12">
          <polygon points="480,170 860,120 860,420 480,450"/>
          <polygon points="1040,110 1480,180 1480,450 1040,390"/>
        </g>
        <!-- Glass architecture skyline -->
        <g fill="url(#hs-glass)" stroke="#60a5fa" stroke-opacity="0.34" stroke-width="1.5">
          <rect x="110" y="340" width="160" height="740"/>
          <rect x="310" y="250" width="190" height="830"/>
          <rect x="560" y="180" width="210" height="900"/>
          <rect x="830" y="120" width="250" height="960"/>
          <rect x="1140" y="210" width="210" height="870"/>
          <rect x="1410" y="280" width="180" height="800"/>
          <rect x="1640" y="360" width="170" height="720"/>
        </g>
        <!-- Skybridges -->
        <g stroke="#93c5fd" stroke-opacity="0.65" stroke-width="3">
          <line x1="500" y1="420" x2="830" y2="390"/>
          <line x1="1080" y1="360" x2="1410" y2="410"/>
          <line x1="270" y1="540" x2="560" y2="510"/>
        </g>
        <!-- Aerial transit light streams -->
        <g fill="none" stroke-linecap="round">
          <path d="M-40 690 Q 520 620 960 660 T 1960 610" stroke="#38bdf8" stroke-width="4" opacity="0.72"/>
          <path d="M-40 730 Q 640 675 1120 715 T 1960 680" stroke="#e0f2fe" stroke-width="2" opacity="0.55"/>
          <path d="M-40 785 Q 480 740 1040 770 T 1960 745" stroke="#818cf8" stroke-width="3" opacity="0.5"/>
        </g>
        <!-- Floor shadow vignette -->
        <rect x="0" y="840" width="1920" height="240" fill="#040814" fill-opacity="0.62"/>
      </svg>
    `),
  },
  {
    id: 'cyber-quantum-monolith',
    label: 'Quantum Monolith',
    tagline: 'Minimalist sci-fi chamber with suspended platinum-ice monolith',
    accent: '#e2e8f0',
    secondary: '#38bdf8',
    imageUri: encodeSvg(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id="qm-room" cx="58%" cy="46%" r="65%">
            <stop offset="0%" stop-color="#17243b"/>
            <stop offset="48%" stop-color="#090e1a"/>
            <stop offset="100%" stop-color="#03050a"/>
          </radialGradient>
          <radialGradient id="qm-core" cx="58%" cy="46%" r="32%">
            <stop offset="0%" stop-color="#e0f2fe" stop-opacity="0.34"/>
            <stop offset="42%" stop-color="#38bdf8" stop-opacity="0.16"/>
            <stop offset="100%" stop-color="#03050a" stop-opacity="0"/>
          </radialGradient>
          <linearGradient id="qm-slab" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#27344d"/>
            <stop offset="45%" stop-color="#0c1220"/>
            <stop offset="100%" stop-color="#04070e"/>
          </linearGradient>
        </defs>
        <rect width="1920" height="1080" fill="url(#qm-room)"/>
        <rect width="1920" height="1080" fill="url(#qm-core)"/>
        <!-- Precision architectural chamber framing lines -->
        <g stroke="#94a3b8" stroke-opacity="0.16" stroke-width="1.5" fill="none">
          <rect x="180" y="100" width="1560" height="880" rx="8"/>
          <rect x="340" y="190" width="1240" height="700" rx="6"/>
          <line x1="0" y1="0" x2="340" y2="190"/>
          <line x1="1920" y1="0" x2="1580" y2="190"/>
          <line x1="0" y1="1080" x2="340" y2="890"/>
          <line x1="1920" y1="1080" x2="1580" y2="890"/>
        </g>
        <!-- Concentric quantum containment halo -->
        <g fill="none">
          <circle cx="1120" cy="480" r="290" stroke="#e2e8f0" stroke-opacity="0.22" stroke-width="1.5"/>
          <circle cx="1120" cy="480" r="228" stroke="#38bdf8" stroke-opacity="0.52" stroke-width="2.5" stroke-dasharray="90 22"/>
          <circle cx="1120" cy="480" r="176" stroke="#f8fafc" stroke-opacity="0.34" stroke-width="1"/>
        </g>
        <!-- Floating obsidian monolith -->
        <g>
          <polygon points="1040,210 1190,180 1218,735 1068,765" fill="url(#qm-slab)" stroke="#e2e8f0" stroke-opacity="0.55" stroke-width="2"/>
          <polygon points="1040,210 1190,180 1190,232 1040,262" fill="#ffffff" fill-opacity="0.12"/>
          <line x1="1122" y1="220" x2="1142" y2="725" stroke="#7dd3fc" stroke-width="3" opacity="0.88"/>
        </g>
        <!-- Reflective chamber floor shadow & glow -->
        <ellipse cx="1142" cy="836" rx="180" ry="20" fill="#38bdf8" fill-opacity="0.24"/>
        <ellipse cx="1142" cy="836" rx="90" ry="8" fill="#e0f2fe" fill-opacity="0.52"/>
      </svg>
    `),
  },
];

export function getCyberWallpaper(preset: BackgroundPreset): CyberWallpaperDef | null {
  return CYBER_WALLPAPERS.find((w) => w.id === preset) ?? null;
}
