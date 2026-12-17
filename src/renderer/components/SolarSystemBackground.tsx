import React, { useEffect, useRef } from 'react';
import { SolarSystemId } from '@shared/types';

export interface SolarSystemMeta {
  id: SolarSystemId;
  name: string;
  starLabel: string;
  description: string;
  planetsSummary: string;
  accent: string;
  preview: string;
}

export const SOLAR_SYSTEM_CATALOG: SolarSystemMeta[] = [
  {
    id: 'sol',
    name: 'Sol (Our Solar System)',
    starLabel: 'G-Type Yellow Star',
    description: 'Golden sun corona, atmospheric Earth, rusty Mars, banded Jupiter, and ringed Saturn.',
    planetsSummary: 'Earth · Mars · Jupiter · Saturn',
    accent: '#fbbf24',
    preview:
      'radial-gradient(circle at 18% 35%, rgba(251,191,36,0.72), rgba(245,158,11,0.18) 38%, transparent 62%), radial-gradient(circle at 72% 62%, rgba(56,189,248,0.45), transparent 45%), #040711',
  },
  {
    id: 'trappist-1',
    name: 'TRAPPIST-1',
    starLabel: 'Ultra-Cool Red Dwarf',
    description: 'Deep crimson dwarf star with tightly orbiting habitable-zone rocky exoplanets.',
    planetsSummary: 'TRAPPIST-1d · 1e · 1f · 1g',
    accent: '#fb7185',
    preview:
      'radial-gradient(circle at 22% 45%, rgba(244,63,94,0.78), rgba(190,18,60,0.22) 42%, transparent 65%), radial-gradient(circle at 78% 35%, rgba(251,146,60,0.34), transparent 48%), #09040a',
  },
  {
    id: 'alpha-centauri',
    name: 'Alpha Centauri',
    starLabel: 'Binary Golden-White Stars',
    description: 'Luminous twin-star horizon illuminating Proxima b and golden ringed gas worlds.',
    planetsSummary: 'Proxima b · Cen Ab · Ice Moon',
    accent: '#7dd3fc',
    preview:
      'radial-gradient(circle at 22% 32%, rgba(254,249,195,0.82), rgba(56,189,248,0.24) 38%, transparent 64%), radial-gradient(circle at 38% 48%, rgba(251,191,36,0.48), transparent 42%), #040914',
  },
  {
    id: 'kepler-186',
    name: 'Kepler-186',
    starLabel: 'Warm Amber-Rose Dwarf',
    description: 'Warm amber-rose starlight over habitable-zone Kepler-186f and icy ringed outer worlds.',
    planetsSummary: 'Kepler-186c · 186e · 186f',
    accent: '#c084fc',
    preview:
      'radial-gradient(circle at 20% 50%, rgba(251,146,60,0.74), rgba(192,132,252,0.25) 45%, transparent 68%), radial-gradient(circle at 76% 42%, rgba(45,212,191,0.36), transparent 48%), #080612',
  },
];

interface PlanetSpec {
  name: string;
  auLabel: string;
  orbitRxFrac: number;
  orbitRyFrac: number;
  orbitTilt: number;
  speed: number;
  initialAngle: number;
  radiusPx: number;
  baseColor: string;
  bandColors: string[];
  atmosphereColor: string;
  isGasGiant?: boolean;
  hasClouds?: boolean;
  hasIceCaps?: boolean;
  hasRing?: boolean;
  ringColor?: string;
  hasRedSpot?: boolean;
}

interface StarSpec {
  xFrac: number;
  yFrac: number;
  radius: number;
  coreColor: string;
  coronaColor: string;
  outerColor: string;
}

interface SolarSystemDefinition {
  hudTitle: string;
  scaleBarLabel: string;
  nebulaA: string;
  nebulaB: string;
  stars: StarSpec[];
  planets: PlanetSpec[];
}

const SYSTEMS: Record<SolarSystemId, SolarSystemDefinition> = {
  sol: {
    hudTitle: 'SOL SYSTEM · G2V YELLOW DWARF',
    scaleBarLabel: '1.0 AU SCALE',
    nebulaA: 'rgba(56, 189, 248, 0.14)',
    nebulaB: 'rgba(251, 191, 36, 0.12)',
    stars: [
      {
        xFrac: 0.14,
        yFrac: 0.24,
        radius: 64,
        coreColor: '#fffbeb',
        coronaColor: '#fbbf24',
        outerColor: 'rgba(245, 158, 11, 0)',
      },
    ],
    planets: [
      {
        name: 'Earth',
        auLabel: '1.00 AU',
        orbitRxFrac: 0.3,
        orbitRyFrac: 0.2,
        orbitTilt: -0.14,
        speed: 0.042,
        initialAngle: 0.45,
        radiusPx: 30,
        baseColor: '#17489e',
        bandColors: ['#1e3a8a', '#2563eb', '#15803d', '#0f766e'],
        atmosphereColor: '#60a5fa',
        hasClouds: true,
        hasIceCaps: true,
      },
      {
        name: 'Mars',
        auLabel: '1.52 AU',
        orbitRxFrac: 0.42,
        orbitRyFrac: 0.27,
        orbitTilt: -0.1,
        speed: 0.028,
        initialAngle: 2.3,
        radiusPx: 20,
        baseColor: '#9a3412',
        bandColors: ['#7c2d12', '#c2410c', '#ea580c', '#451a03'],
        atmosphereColor: '#fb923c',
        hasIceCaps: true,
      },
      {
        name: 'Jupiter',
        auLabel: '5.20 AU',
        orbitRxFrac: 0.6,
        orbitRyFrac: 0.38,
        orbitTilt: -0.08,
        speed: 0.017,
        initialAngle: 0.12,
        radiusPx: 54,
        baseColor: '#c9a37a',
        bandColors: ['#ebd8bc', '#a66b46', '#e6cfb0', '#874c2f', '#d4b38c', '#9c603e'],
        atmosphereColor: '#fde68a',
        isGasGiant: true,
        hasRedSpot: true,
      },
      {
        name: 'Saturn',
        auLabel: '9.54 AU',
        orbitRxFrac: 0.78,
        orbitRyFrac: 0.48,
        orbitTilt: -0.12,
        speed: 0.011,
        initialAngle: 5.75,
        radiusPx: 44,
        baseColor: '#d9be8b',
        bandColors: ['#efe0bb', '#b8945d', '#e5cd99', '#a98552', '#d7bc88'],
        atmosphereColor: '#fef08a',
        isGasGiant: true,
        hasRing: true,
        ringColor: 'rgba(236, 217, 171, 0.74)',
      },
    ],
  },

  'trappist-1': {
    hudTitle: 'TRAPPIST-1 · M8V ULTRA-COOL DWARF',
    scaleBarLabel: '0.02 AU COMPACT ORBIT',
    nebulaA: 'rgba(244, 63, 94, 0.18)',
    nebulaB: 'rgba(251, 146, 60, 0.14)',
    stars: [
      {
        xFrac: 0.18,
        yFrac: 0.48,
        radius: 74,
        coreColor: '#ffe4e6',
        coronaColor: '#f43f5e',
        outerColor: 'rgba(159, 18, 57, 0)',
      },
    ],
    planets: [
      {
        name: 'TRAPPIST-1d',
        auLabel: '0.022 AU',
        orbitRxFrac: 0.25,
        orbitRyFrac: 0.15,
        orbitTilt: -0.18,
        speed: 0.056,
        initialAngle: 0.9,
        radiusPx: 22,
        baseColor: '#881337',
        bandColors: ['#4c0519', '#be123c', '#f59e0b'],
        atmosphereColor: '#fda4af',
      },
      {
        name: 'TRAPPIST-1e',
        auLabel: '0.029 AU',
        orbitRxFrac: 0.41,
        orbitRyFrac: 0.24,
        orbitTilt: -0.16,
        speed: 0.036,
        initialAngle: 0.18,
        radiusPx: 42,
        baseColor: '#134e5e',
        bandColors: ['#0f3b4c', '#9a3412', '#0e7490', '#166534'],
        atmosphereColor: '#fb7185',
        hasClouds: true,
        hasIceCaps: true,
      },
      {
        name: 'TRAPPIST-1f',
        auLabel: '0.038 AU',
        orbitRxFrac: 0.58,
        orbitRyFrac: 0.34,
        orbitTilt: -0.15,
        speed: 0.023,
        initialAngle: 5.55,
        radiusPx: 34,
        baseColor: '#334155',
        bandColors: ['#1e293b', '#64748b', '#94a3b8'],
        atmosphereColor: '#f472b6',
        hasIceCaps: true,
      },
      {
        name: 'TRAPPIST-1g',
        auLabel: '0.047 AU',
        orbitRxFrac: 0.74,
        orbitRyFrac: 0.44,
        orbitTilt: -0.14,
        speed: 0.015,
        initialAngle: 1.9,
        radiusPx: 48,
        baseColor: '#581c45',
        bandColors: ['#701a4a', '#9d174d', '#312e81', '#be185d'],
        atmosphereColor: '#fb923c',
        isGasGiant: true,
        hasClouds: true,
      },
    ],
  },

  'alpha-centauri': {
    hudTitle: 'ALPHA CENTAURI · G2V + K1V BINARY',
    scaleBarLabel: '0.5 AU BINARY HORIZON',
    nebulaA: 'rgba(56, 189, 248, 0.16)',
    nebulaB: 'rgba(250, 204, 21, 0.15)',
    stars: [
      {
        xFrac: 0.16,
        yFrac: 0.28,
        radius: 58,
        coreColor: '#ffffff',
        coronaColor: '#fde047',
        outerColor: 'rgba(56, 189, 248, 0)',
      },
      {
        xFrac: 0.27,
        yFrac: 0.42,
        radius: 36,
        coreColor: '#fff7ed',
        coronaColor: '#fb923c',
        outerColor: 'rgba(251, 146, 60, 0)',
      },
    ],
    planets: [
      {
        name: 'Proxima b',
        auLabel: '0.049 AU',
        orbitRxFrac: 0.38,
        orbitRyFrac: 0.24,
        orbitTilt: -0.12,
        speed: 0.034,
        initialAngle: 0.3,
        radiusPx: 38,
        baseColor: '#0f766e',
        bandColors: ['#115e59', '#0284c7', '#15803d', '#0d9488'],
        atmosphereColor: '#5eead4',
        hasClouds: true,
        hasIceCaps: true,
      },
      {
        name: 'Alpha Cen Ab',
        auLabel: '1.24 AU',
        orbitRxFrac: 0.62,
        orbitRyFrac: 0.38,
        orbitTilt: -0.09,
        speed: 0.018,
        initialAngle: 5.95,
        radiusPx: 52,
        baseColor: '#b45309',
        bandColors: ['#fde68a', '#92400e', '#f59e0b', '#78350f', '#fcd34d'],
        atmosphereColor: '#fde68a',
        isGasGiant: true,
        hasRing: true,
        ringColor: 'rgba(254, 243, 199, 0.64)',
      },
      {
        name: 'Cen Outer Ice',
        auLabel: '4.10 AU',
        orbitRxFrac: 0.78,
        orbitRyFrac: 0.47,
        orbitTilt: -0.11,
        speed: 0.012,
        initialAngle: 1.55,
        radiusPx: 26,
        baseColor: '#1e3a8a',
        bandColors: ['#1d4ed8', '#93c5fd', '#3b82f6'],
        atmosphereColor: '#bae6fd',
        hasIceCaps: true,
      },
    ],
  },

  'kepler-186': {
    hudTitle: 'KEPLER-186 · M1V RED DWARF',
    scaleBarLabel: '0.25 AU HABITABLE ZONE',
    nebulaA: 'rgba(192, 132, 252, 0.16)',
    nebulaB: 'rgba(251, 146, 60, 0.15)',
    stars: [
      {
        xFrac: 0.16,
        yFrac: 0.56,
        radius: 66,
        coreColor: '#fff1f2',
        coronaColor: '#fb923c',
        outerColor: 'rgba(244, 63, 94, 0)',
      },
    ],
    planets: [
      {
        name: 'Kepler-186c',
        auLabel: '0.057 AU',
        orbitRxFrac: 0.31,
        orbitRyFrac: 0.19,
        orbitTilt: 0.12,
        speed: 0.044,
        initialAngle: 5.8,
        radiusPx: 24,
        baseColor: '#9a3412',
        bandColors: ['#7c2d12', '#ea580c', '#c2410c'],
        atmosphereColor: '#fdba74',
      },
      {
        name: 'Kepler-186f',
        auLabel: '0.43 AU',
        orbitRxFrac: 0.52,
        orbitRyFrac: 0.32,
        orbitTilt: 0.1,
        speed: 0.025,
        initialAngle: 0.15,
        radiusPx: 44,
        baseColor: '#0e7490',
        bandColors: ['#155e75', '#a16207', '#0f766e', '#c2410c'],
        atmosphereColor: '#67e8f9',
        hasClouds: true,
        hasIceCaps: true,
      },
      {
        name: 'Kepler-186g',
        auLabel: '1.15 AU',
        orbitRxFrac: 0.74,
        orbitRyFrac: 0.45,
        orbitTilt: 0.08,
        speed: 0.014,
        initialAngle: 5.5,
        radiusPx: 48,
        baseColor: '#4c1d95',
        bandColors: ['#c4b5fd', '#5b21b6', '#7dd3fc', '#3b0764', '#a78bfa'],
        atmosphereColor: '#c4b5fd',
        isGasGiant: true,
        hasRing: true,
        ringColor: 'rgba(196, 181, 253, 0.65)',
      },
    ],
  },
};

function createSeededRng(seedStr: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Pre-renders a physically shaded spherical planet sprite onto an offscreen canvas once
 * using feathered organic surface/cloud patches & smooth terminator gradients (no curved stripe logos).
 */
function buildPlanetSprite(planet: PlanetSpec, lightAngleRad: number): HTMLCanvasElement {
  const pad = Math.ceil(planet.radiusPx * 0.6);
  const size = (planet.radiusPx + pad) * 2;
  const cx = size / 2;
  const cy = size / 2;
  const r = planet.radiusPx;
  const rand = createSeededRng(planet.name);

  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const ctx = off.getContext('2d');
  if (!ctx) return off;

  // Delicate outer atmospheric Fresnel scatter halo
  const atmo = ctx.createRadialGradient(cx, cy, r * 0.88, cx, cy, r * 1.44);
  atmo.addColorStop(0, planet.atmosphereColor + '52');
  atmo.addColorStop(0.5, planet.atmosphereColor + '1a');
  atmo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = atmo;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.44, 0, Math.PI * 2);
  ctx.fill();

  // Clip sphere body cleanly
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();

  // 1. Base spherical surface illumination from starlight side
  const lx = cx + Math.cos(lightAngleRad) * r * 0.52;
  const ly = cy + Math.sin(lightAngleRad) * r * 0.52;
  const baseGrad = ctx.createRadialGradient(lx, ly, r * 0.06, cx, cy, r * 1.18);
  baseGrad.addColorStop(0, planet.bandColors[0] ?? planet.baseColor);
  baseGrad.addColorStop(0.58, planet.baseColor);
  baseGrad.addColorStop(1, '#04070f');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

  // 2. Surface texture: Gas-giant multi-stop gradient zones OR organic feathered continental/terrain patches
  if (planet.isGasGiant) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.14);
    const bandGrad = ctx.createLinearGradient(0, -r, 0, r);
    const cols = planet.bandColors;
    cols.forEach((col, i) => {
      bandGrad.addColorStop(Math.min(1, i / Math.max(1, cols.length - 1)), col);
    });
    ctx.globalAlpha = 0.56;
    ctx.fillStyle = bandGrad;
    ctx.fillRect(-r * 1.15, -r * 1.15, r * 2.3, r * 2.3);

    // Subtle turbulent zonal wisps (feathered radial patches, never thick arcs)
    for (let i = 0; i < 12; i++) {
      const wx = (rand() - 0.5) * r * 1.4;
      const wy = (rand() - 0.5) * r * 1.5;
      const wr = r * (0.16 + rand() * 0.24);
      const wg = ctx.createRadialGradient(wx, wy, 0, wx, wy, wr);
      wg.addColorStop(0, i % 2 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(15,12,8,0.18)');
      wg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.7;
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.ellipse(wx, wy, wr * 1.7, wr * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else {
    // Organic continental / geological landmasses & crater basins using layered soft radial blotches
    for (let i = 0; i < 18; i++) {
      const px = cx + (rand() - 0.5) * r * 1.5;
      const py = cy + (rand() - 0.5) * r * 1.5;
      const pr = r * (0.18 + rand() * 0.34);
      const col = planet.bandColors[i % planet.bandColors.length] ?? planet.baseColor;
      const patch = ctx.createRadialGradient(px, py, 0, px, py, pr);
      patch.addColorStop(0, col);
      patch.addColorStop(0.6, col + '88');
      patch.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.52;
      ctx.fillStyle = patch;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Optional soft Jupiter storm anticyclone
  if (planet.hasRedSpot) {
    const sx = cx + r * 0.22;
    const sy = cy + r * 0.18;
    const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 0.24);
    sg.addColorStop(0, 'rgba(194, 65, 42, 0.72)');
    sg.addColorStop(0.65, 'rgba(154, 52, 18, 0.38)');
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.ellipse(sx, sy, r * 0.24, r * 0.13, -0.14, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft feathery atmospheric cloud wisps (delicate radial patches — ZERO Spotify curved strokes!)
  if (planet.hasClouds) {
    for (let i = 0; i < 10; i++) {
      const wx = cx + (rand() - 0.5) * r * 1.35;
      const wy = cy + (rand() - 0.5) * r * 1.35;
      const wr = r * (0.18 + rand() * 0.22);
      const cg = ctx.createRadialGradient(wx, wy, 0, wx, wy, wr);
      cg.addColorStop(0, 'rgba(248, 250, 252, 0.26)');
      cg.addColorStop(0.55, 'rgba(248, 250, 252, 0.08)');
      cg.addColorStop(1, 'rgba(248, 250, 252, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(wx, wy, wr * 1.45, wr * 0.55, (rand() - 0.5) * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Feathered polar ice cap
  if (planet.hasIceCaps) {
    const iceGrad = ctx.createRadialGradient(cx, cy - r * 0.92, 0, cx, cy - r * 0.88, r * 0.55);
    iceGrad.addColorStop(0, 'rgba(248, 250, 252, 0.62)');
    iceGrad.addColorStop(0.6, 'rgba(241, 245, 249, 0.2)');
    iceGrad.addColorStop(1, 'rgba(241, 245, 249, 0)');
    ctx.fillStyle = iceGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy - r * 0.88, r * 0.58, r * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Physically shaded day/night terminator with atmospheric twilight scattering
  const shadowGrad = ctx.createRadialGradient(
    cx + Math.cos(lightAngleRad) * r * 0.64,
    cy + Math.sin(lightAngleRad) * r * 0.64,
    r * 0.14,
    cx - Math.cos(lightAngleRad) * r * 0.24,
    cy - Math.sin(lightAngleRad) * r * 0.24,
    r * 1.42
  );
  shadowGrad.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
  shadowGrad.addColorStop(0.42, 'rgba(0, 0, 0, 0)');
  shadowGrad.addColorStop(0.64, planet.atmosphereColor + '26');
  shadowGrad.addColorStop(0.84, 'rgba(2, 4, 12, 0.78)');
  shadowGrad.addColorStop(1, 'rgba(2, 4, 12, 0.96)');
  ctx.fillStyle = shadowGrad;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

  // Subtle sunlit limb Fresnel glow
  ctx.strokeStyle = planet.atmosphereColor + '88';
  ctx.lineWidth = Math.max(1.25, r * 0.045);
  ctx.beginPath();
  ctx.arc(cx, cy, r - 0.8, lightAngleRad - 1.05, lightAngleRad + 1.05);
  ctx.stroke();

  ctx.restore();
  return off;
}

interface SolarSystemBackgroundProps {
  systemId: SolarSystemId;
  animate: boolean;
  particleBudget: number;
  lowSpec: boolean;
  glowFactor: number;
  showOrbitTrackers?: boolean;
}

export const SolarSystemBackground: React.FC<SolarSystemBackgroundProps> = React.memo(
  ({ systemId, animate, particleBudget, lowSpec, glowFactor, showOrbitTrackers = true }) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const sys = SYSTEMS[systemId] ?? SYSTEMS.sol;
      let width = window.innerWidth;
      let height = window.innerHeight;
      let docHidden = typeof document !== 'undefined' && document.hidden;

      const resize = () => {
        width = window.innerWidth;
        height = window.innerHeight;
        // Cap DPR strictly to 1 for locked 60 FPS on 4K TVs
        canvas.width = Math.max(1, Math.floor(width));
        canvas.height = Math.max(1, Math.floor(height));
      };
      resize();
      window.addEventListener('resize', resize);

      // Multi-layer glowy starfield (hero glow stars + crisp micro-stars)
      const totalStars = Math.round(180 * Math.max(0.45, particleBudget));
      const stars = Array.from({ length: totalStars }, (_, i) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        z: 0.2 + (i % 5) * 0.22 + Math.random() * 0.16,
        r: i % 11 === 0 ? 2.1 + Math.random() * 1.1 : 0.7 + (i % 3) * 0.45,
        glow: i % 9 === 0,
        hue:
          i % 7 === 0
            ? 'rgba(186, 230, 253,'
            : i % 13 === 0
            ? 'rgba(254, 240, 138,'
            : 'rgba(248, 250, 252,',
        phase: Math.random() * Math.PI * 2,
      }));

      // Pre-render each planet sphere sprite once for ultra-fast 60 FPS blitting
      const planetSprites = sys.planets.map((p) => buildPlanetSprite(p, -Math.PI * 0.78));
      const planetAngles = sys.planets.map((p) => p.initialAngle);

      let rafId = 0;
      let lastTime = performance.now();
      const minFrameMs = lowSpec ? 33 : 16;

      const drawFrame = (now: number, stepMotion: boolean) => {
        if (docHidden && stepMotion) {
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

        // Deep space canvas base
        ctx.fillStyle = '#03050c';
        ctx.fillRect(0, 0, width, height);

        // Subtle orbital camera drift
        const camX = stepMotion ? Math.sin(now * 0.00018) * 18 : 0;
        const camY = stepMotion ? Math.cos(now * 0.00014) * 12 : 0;

        // Distant atmospheric cosmic nebula clouds
        const nebA = ctx.createRadialGradient(
          width * 0.72 + camX,
          height * 0.28 + camY,
          0,
          width * 0.72 + camX,
          height * 0.28 + camY,
          Math.max(width, height) * 0.56
        );
        nebA.addColorStop(0, sys.nebulaA);
        nebA.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = nebA;
        ctx.fillRect(0, 0, width, height);

        const nebB = ctx.createRadialGradient(
          width * 0.24 - camX,
          height * 0.72 - camY,
          0,
          width * 0.24 - camX,
          height * 0.72 - camY,
          Math.max(width, height) * 0.52
        );
        nebB.addColorStop(0, sys.nebulaB);
        nebB.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = nebB;
        ctx.fillRect(0, 0, width, height);

        // Layer 1: Glowy drifting starfield
        for (const s of stars) {
          if (stepMotion) {
            s.x -= 9 * s.z * dt;
            s.y += 2.2 * s.z * dt;
            if (s.x < -8) s.x = width + 8;
            if (s.y > height + 8) s.y = -8;
          }
          const twinkle = 0.52 + 0.48 * Math.sin(now * 0.0018 * s.z + s.phase);
          const alpha = Math.min(0.98, (0.34 + twinkle * 0.62) * (0.68 + glowFactor * 0.42));

          if (s.glow) {
            const haloR = s.r * 5.2;
            const sg = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, haloR);
            sg.addColorStop(0, `${s.hue}${alpha * 0.65})`);
            sg.addColorStop(0.4, `${s.hue}${alpha * 0.18})`);
            sg.addColorStop(1, `${s.hue}0)`);
            ctx.fillStyle = sg;
            ctx.beginPath();
            ctx.arc(s.x, s.y, haloR, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.fillStyle = `${s.hue}${alpha})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
        }

        // Layer 2: Primary Star(s) with volumetric corona glow
        const primaryStar = sys.stars[0];
        const originX = width * primaryStar.xFrac + camX * 0.6;
        const originY = height * primaryStar.yFrac + camY * 0.6;

        for (const star of sys.stars) {
          const sx = width * star.xFrac + camX * 0.6;
          const sy = height * star.yFrac + camY * 0.6;
          const pulse = stepMotion ? 1 + Math.sin(now * 0.0012) * 0.035 : 1;
          const coronaR = star.radius * 4.6 * pulse * (0.85 + glowFactor * 0.35);

          const corona = ctx.createRadialGradient(sx, sy, star.radius * 0.15, sx, sy, coronaR);
          corona.addColorStop(0, star.coreColor);
          corona.addColorStop(0.18, star.coronaColor);
          corona.addColorStop(0.48, star.coronaColor + '44');
          corona.addColorStop(1, star.outerColor);
          ctx.fillStyle = corona;
          ctx.beginPath();
          ctx.arc(sx, sy, coronaR, 0, Math.PI * 2);
          ctx.fill();

          // Subtle horizontal anamorphic starlight flare
          const flareGrad = ctx.createLinearGradient(sx - coronaR * 1.1, sy, sx + coronaR * 1.1, sy);
          flareGrad.addColorStop(0, 'rgba(255,255,255,0)');
          flareGrad.addColorStop(0.5, star.coreColor + '44');
          flareGrad.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = flareGrad;
          ctx.fillRect(sx - coronaR * 1.1, sy - 2, coronaR * 2.2, 4);
        }

        // Layer 3: Astronomical orbital path ellipses & degree ticks
        ctx.save();
        ctx.lineWidth = showOrbitTrackers ? 1.15 : 1;
        ctx.strokeStyle = showOrbitTrackers
          ? 'rgba(226, 232, 240, 0.14)'
          : 'rgba(248, 250, 252, 0.055)';
        for (const p of sys.planets) {
          const rx = width * p.orbitRxFrac;
          const ry = height * p.orbitRyFrac;
          ctx.beginPath();
          ctx.ellipse(originX, originY, rx, ry, p.orbitTilt, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (showOrbitTrackers) {
          ctx.setLineDash([3, 9]);
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
          sys.planets.forEach((p, idx) => {
            if (idx % 2 === 0) return;
            const rx = width * p.orbitRxFrac + 10;
            const ry = height * p.orbitRyFrac + 6;
            ctx.beginPath();
            ctx.ellipse(originX, originY, rx, ry, p.orbitTilt, 0, Math.PI * 2);
            ctx.stroke();
          });
          ctx.setLineDash([]);
        }
        ctx.restore();

        // Layer 4: High-res shaded orbiting planets (sorted back-to-front by Y)
        const renderList = sys.planets.map((p, idx) => {
          if (stepMotion) {
            planetAngles[idx] += p.speed * dt;
          }
          const a = planetAngles[idx];
          const rx = width * p.orbitRxFrac;
          const ry = height * p.orbitRyFrac;
          const cosT = Math.cos(p.orbitTilt);
          const sinT = Math.sin(p.orbitTilt);
          const lx = Math.cos(a) * rx;
          const ly = Math.sin(a) * ry;
          const px = originX + lx * cosT - ly * sinT;
          const py = originY + lx * sinT + ly * cosT;
          const deg = ((Math.round((a * 180) / Math.PI) % 360) + 360) % 360;
          return { p, sprite: planetSprites[idx], px, py, deg };
        });

        renderList.sort((a, b) => a.py - b.py);

        for (const { p, sprite, px, py } of renderList) {
          // Back half of Cassini-gapped planetary rings
          if (p.hasRing) {
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(-0.28);
            ctx.strokeStyle = p.ringColor || 'rgba(236, 217, 171, 0.6)';
            ctx.lineWidth = Math.max(3, p.radiusPx * 0.16);
            ctx.beginPath();
            ctx.ellipse(0, 0, p.radiusPx * 2.1, p.radiusPx * 0.52, 0, Math.PI, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
            ctx.lineWidth = Math.max(1.5, p.radiusPx * 0.06);
            ctx.beginPath();
            ctx.ellipse(0, 0, p.radiusPx * 1.72, p.radiusPx * 0.42, 0, Math.PI, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // Shaded planet sphere sprite
          ctx.drawImage(sprite, px - sprite.width / 2, py - sprite.height / 2);

          // Front half of Cassini-gapped planetary rings
          if (p.hasRing) {
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(-0.28);
            ctx.strokeStyle = p.ringColor || 'rgba(236, 217, 171, 0.72)';
            ctx.lineWidth = Math.max(3, p.radiusPx * 0.16);
            ctx.beginPath();
            ctx.ellipse(0, 0, p.radiusPx * 2.1, p.radiusPx * 0.52, 0, 0, Math.PI);
            ctx.stroke();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
            ctx.lineWidth = Math.max(1.5, p.radiusPx * 0.06);
            ctx.beginPath();
            ctx.ellipse(0, 0, p.radiusPx * 1.72, p.radiusPx * 0.42, 0, 0, Math.PI);
            ctx.stroke();
            ctx.restore();
          }

          // Sleek orbit tracker reticle + planet AU label
          if (showOrbitTrackers && px > 30 && px < width - 80 && py > 40 && py < height - 60) {
            ctx.save();
            const rr = p.radiusPx + 10;
            ctx.strokeStyle = 'rgba(248, 250, 252, 0.34)';
            ctx.lineWidth = 1;
            const corner = Math.max(5, Math.min(9, p.radiusPx * 0.22));
            // Precision corner tick brackets
            ctx.beginPath();
            ctx.moveTo(px - rr, py - rr + corner);
            ctx.lineTo(px - rr, py - rr);
            ctx.lineTo(px - rr + corner, py - rr);
            ctx.moveTo(px + rr - corner, py - rr);
            ctx.lineTo(px + rr, py - rr);
            ctx.lineTo(px + rr, py - rr + corner);
            ctx.moveTo(px - rr, py + rr - corner);
            ctx.lineTo(px - rr, py + rr);
            ctx.lineTo(px - rr + corner, py + rr);
            ctx.moveTo(px + rr - corner, py + rr);
            ctx.lineTo(px + rr, py + rr);
            ctx.lineTo(px + rr, py + rr - corner);
            ctx.stroke();

            // Leader tick & compact monospace planet label
            ctx.strokeStyle = 'rgba(226, 232, 240, 0.28)';
            ctx.beginPath();
            ctx.moveTo(px + rr, py - rr * 0.35);
            ctx.lineTo(px + rr + 12, py - rr * 0.35 - 8);
            ctx.lineTo(px + rr + 24, py - rr * 0.35 - 8);
            ctx.stroke();

            ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
            ctx.fillStyle = 'rgba(241, 245, 249, 0.62)';
            ctx.fillText(
              `${p.name.toUpperCase()} · ${p.auLabel}`,
              px + rr + 28,
              py - rr * 0.35 - 5
            );
            ctx.restore();
          }
        }

        // Bottom-left Astronomical Scale & Live Orbital Telemetry Bar
        if (showOrbitTrackers) {
          ctx.save();
          const hudX = 48;
          const hudY = Math.max(96, height - 86);
          ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
          ctx.fillStyle = 'rgba(241, 245, 249, 0.56)';
          ctx.fillText(sys.hudTitle, hudX, hudY);

          // Calibrated AU Scale caliper bar
          const barY = hudY + 11;
          const barW = 92;
          ctx.strokeStyle = 'rgba(226, 232, 240, 0.42)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(hudX, barY - 4);
          ctx.lineTo(hudX, barY + 4);
          ctx.moveTo(hudX, barY);
          ctx.lineTo(hudX + barW, barY);
          ctx.moveTo(hudX + barW, barY - 4);
          ctx.lineTo(hudX + barW, barY + 4);
          ctx.stroke();

          ctx.fillStyle = 'rgba(186, 230, 253, 0.6)';
          ctx.fillText(sys.scaleBarLabel, hudX + barW + 10, barY + 3);

          // Live orbital phase readout
          const telemetryLine = renderList
            .map((item) => `${item.p.name.toUpperCase()} ${String(item.deg).padStart(3, '0')}°`)
            .join('  ·  ');
          ctx.fillStyle = 'rgba(203, 213, 225, 0.44)';
          ctx.fillText(telemetryLine, hudX, barY + 18);
          ctx.restore();
        }

        if (stepMotion) {
          rafId = requestAnimationFrame((t) => drawFrame(t, true));
        }
      };

      let windowFocused = typeof document === 'undefined' ? true : document.hasFocus();
      drawFrame(performance.now(), animate && !docHidden && windowFocused);

      const syncAnimation = () => {
        docHidden = document.hidden;
        if (!animate || docHidden || !windowFocused) {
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
        syncAnimation();
      };
      const onFocus = () => {
        windowFocused = true;
        syncAnimation();
      };
      document.addEventListener('visibilitychange', syncAnimation);
      window.addEventListener('blur', onBlur);
      window.addEventListener('focus', onFocus);

      return () => {
        cancelAnimationFrame(rafId);
        window.removeEventListener('resize', resize);
        document.removeEventListener('visibilitychange', syncAnimation);
        window.removeEventListener('blur', onBlur);
        window.removeEventListener('focus', onFocus);
      };
    }, [animate, glowFactor, lowSpec, particleBudget, showOrbitTrackers, systemId]);

    return (
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />
    );
  }
);
