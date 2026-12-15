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
  orbitRxFrac: number;
  orbitRyFrac: number;
  orbitTilt: number;
  speed: number;
  initialAngle: number;
  radiusPx: number;
  baseColor: string;
  bandColors: string[];
  atmosphereColor: string;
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
  nebulaA: string;
  nebulaB: string;
  stars: StarSpec[];
  planets: PlanetSpec[];
}

const SYSTEMS: Record<SolarSystemId, SolarSystemDefinition> = {
  sol: {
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
        orbitRxFrac: 0.3,
        orbitRyFrac: 0.2,
        orbitTilt: -0.14,
        speed: 0.042,
        initialAngle: 0.45,
        radiusPx: 30,
        baseColor: '#1d4ed8',
        bandColors: ['#1e40af', '#15803d', '#0284c7', '#166534'],
        atmosphereColor: '#38bdf8',
        hasClouds: true,
        hasIceCaps: true,
      },
      {
        name: 'Mars',
        orbitRxFrac: 0.42,
        orbitRyFrac: 0.27,
        orbitTilt: -0.1,
        speed: 0.028,
        initialAngle: 2.3,
        radiusPx: 20,
        baseColor: '#b45309',
        bandColors: ['#9a3412', '#c2410c', '#7c2d12'],
        atmosphereColor: '#fb923c',
        hasIceCaps: true,
      },
      {
        name: 'Jupiter',
        orbitRxFrac: 0.6,
        orbitRyFrac: 0.38,
        orbitTilt: -0.08,
        speed: 0.017,
        initialAngle: 0.12,
        radiusPx: 54,
        baseColor: '#d6b186',
        bandColors: ['#b4784d', '#e5cfa8', '#9a5b3c', '#d8b48b', '#7c452c'],
        atmosphereColor: '#fde68a',
        hasRedSpot: true,
      },
      {
        name: 'Saturn',
        orbitRxFrac: 0.78,
        orbitRyFrac: 0.48,
        orbitTilt: -0.12,
        speed: 0.011,
        initialAngle: 5.75,
        radiusPx: 44,
        baseColor: '#e2c792',
        bandColors: ['#c8a96e', '#ecd9ab', '#b89459', '#dfc590'],
        atmosphereColor: '#fef08a',
        hasRing: true,
        ringColor: 'rgba(236, 217, 171, 0.72)',
      },
    ],
  },

  'trappist-1': {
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
        orbitRxFrac: 0.25,
        orbitRyFrac: 0.15,
        orbitTilt: -0.18,
        speed: 0.056,
        initialAngle: 0.9,
        radiusPx: 22,
        baseColor: '#9f1239',
        bandColors: ['#881337', '#be123c', '#f59e0b'],
        atmosphereColor: '#fda4af',
      },
      {
        name: 'TRAPPIST-1e',
        orbitRxFrac: 0.41,
        orbitRyFrac: 0.24,
        orbitTilt: -0.16,
        speed: 0.036,
        initialAngle: 0.18,
        radiusPx: 42,
        baseColor: '#0f4c5c',
        bandColors: ['#1e3a5f', '#b45309', '#0e7490', '#9f1239'],
        atmosphereColor: '#fb7185',
        hasClouds: true,
        hasIceCaps: true,
      },
      {
        name: 'TRAPPIST-1f',
        orbitRxFrac: 0.58,
        orbitRyFrac: 0.34,
        orbitTilt: -0.15,
        speed: 0.023,
        initialAngle: 5.55,
        radiusPx: 34,
        baseColor: '#334155',
        bandColors: ['#475569', '#94a3b8', '#64748b'],
        atmosphereColor: '#f472b6',
        hasIceCaps: true,
      },
      {
        name: 'TRAPPIST-1g',
        orbitRxFrac: 0.74,
        orbitRyFrac: 0.44,
        orbitTilt: -0.14,
        speed: 0.015,
        initialAngle: 1.9,
        radiusPx: 48,
        baseColor: '#4c1d3d',
        bandColors: ['#701a4a', '#be185d', '#312e81', '#9d174d'],
        atmosphereColor: '#fb923c',
        hasClouds: true,
      },
    ],
  },

  'alpha-centauri': {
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
        orbitRxFrac: 0.62,
        orbitRyFrac: 0.38,
        orbitTilt: -0.09,
        speed: 0.018,
        initialAngle: 5.95,
        radiusPx: 52,
        baseColor: '#d97706',
        bandColors: ['#b45309', '#fcd34d', '#92400e', '#f59e0b'],
        atmosphereColor: '#fde68a',
        hasRing: true,
        ringColor: 'rgba(254, 243, 199, 0.62)',
      },
      {
        name: 'Ice World',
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
        name: 'Kepler Outer Giant',
        orbitRxFrac: 0.74,
        orbitRyFrac: 0.45,
        orbitTilt: 0.08,
        speed: 0.014,
        initialAngle: 5.5,
        radiusPx: 48,
        baseColor: '#4c1d95',
        bandColors: ['#5b21b6', '#7dd3fc', '#3b0764', '#a78bfa'],
        atmosphereColor: '#c4b5fd',
        hasRing: true,
        ringColor: 'rgba(196, 181, 253, 0.65)',
      },
    ],
  },
};

/**
 * Pre-renders a crisp, shaded spherical planet sprite onto an offscreen canvas once
 * so each animation frame just composites it at 60 FPS with zero per-pixel overhead.
 */
function buildPlanetSprite(planet: PlanetSpec, lightAngleRad: number): HTMLCanvasElement {
  const pad = Math.ceil(planet.radiusPx * 0.55);
  const size = (planet.radiusPx + pad) * 2;
  const cx = size / 2;
  const cy = size / 2;
  const r = planet.radiusPx;

  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const ctx = off.getContext('2d');
  if (!ctx) return off;

  // Outer atmospheric halo
  const atmo = ctx.createRadialGradient(cx, cy, r * 0.82, cx, cy, r * 1.48);
  atmo.addColorStop(0, planet.atmosphereColor + '66');
  atmo.addColorStop(0.55, planet.atmosphereColor + '22');
  atmo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = atmo;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.48, 0, Math.PI * 2);
  ctx.fill();

  // Clip sphere body
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();

  // Base planet gradient
  const lx = cx + Math.cos(lightAngleRad) * r * 0.55;
  const ly = cy + Math.sin(lightAngleRad) * r * 0.55;
  const baseGrad = ctx.createRadialGradient(lx, ly, r * 0.08, cx, cy, r * 1.15);
  baseGrad.addColorStop(0, planet.bandColors[1] ?? planet.baseColor);
  baseGrad.addColorStop(0.6, planet.baseColor);
  baseGrad.addColorStop(1, '#04070f');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

  // Atmospheric / geological horizontal bands
  const bands = planet.bandColors;
  const bandStep = (r * 2) / (bands.length * 1.7);
  bands.forEach((col, i) => {
    const yPos = cy - r + bandStep * (i * 1.55 + 0.45);
    ctx.fillStyle = col;
    ctx.globalAlpha = planet.hasClouds ? 0.34 : 0.48;
    ctx.beginPath();
    ctx.ellipse(cx, yPos, r * 1.12, bandStep * 0.62, -0.14, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;

  // Optional Jupiter-style storm eye
  if (planet.hasRedSpot) {
    ctx.fillStyle = 'rgba(185, 58, 34, 0.75)';
    ctx.beginPath();
    ctx.ellipse(cx + r * 0.24, cy + r * 0.22, r * 0.22, r * 0.12, -0.12, 0, Math.PI * 2);
    ctx.fill();
  }

  // Optional swirling cloud streaks
  if (planet.hasClouds) {
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.42)';
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      ctx.lineWidth = Math.max(1.5, r * 0.075);
      const yOff = cy - r * 0.52 + i * r * 0.34;
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.72, yOff);
      ctx.quadraticCurveTo(cx, yOff - r * 0.14, cx + r * 0.68, yOff + r * 0.08);
      ctx.stroke();
    }
  }

  // Optional polar ice caps
  if (planet.hasIceCaps) {
    ctx.fillStyle = 'rgba(241, 245, 249, 0.52)';
    ctx.beginPath();
    ctx.ellipse(cx, cy - r * 0.9, r * 0.48, r * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Realistic sunlit terminator shading (deep shadow opposite the star)
  const shadowGrad = ctx.createRadialGradient(
    cx + Math.cos(lightAngleRad) * r * 0.68,
    cy + Math.sin(lightAngleRad) * r * 0.68,
    r * 0.16,
    cx - Math.cos(lightAngleRad) * r * 0.2,
    cy - Math.sin(lightAngleRad) * r * 0.2,
    r * 1.38
  );
  shadowGrad.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
  shadowGrad.addColorStop(0.45, 'rgba(0, 0, 0, 0)');
  shadowGrad.addColorStop(0.82, 'rgba(2, 4, 12, 0.74)');
  shadowGrad.addColorStop(1, 'rgba(2, 4, 12, 0.94)');
  ctx.fillStyle = shadowGrad;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

  // Fresnel rim highlight on sunlit edge
  ctx.strokeStyle = planet.atmosphereColor + 'aa';
  ctx.lineWidth = Math.max(1.5, r * 0.06);
  ctx.beginPath();
  ctx.arc(cx, cy, r - 1, lightAngleRad - 1.15, lightAngleRad + 1.15);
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
}

export const SolarSystemBackground: React.FC<SolarSystemBackgroundProps> = React.memo(
  ({ systemId, animate, particleBudget, lowSpec, glowFactor }) => {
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

        // Layer 3: Subtle astronomical orbital ellipses
        ctx.save();
        ctx.lineWidth = 1;
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.065)';
        for (const p of sys.planets) {
          const rx = width * p.orbitRxFrac;
          const ry = height * p.orbitRyFrac;
          ctx.beginPath();
          ctx.ellipse(originX, originY, rx, ry, p.orbitTilt, 0, Math.PI * 2);
          ctx.stroke();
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
          return { p, sprite: planetSprites[idx], px, py };
        });

        renderList.sort((a, b) => a.py - b.py);

        for (const { p, sprite, px, py } of renderList) {
          // Back half of planetary rings (Saturn / Ringed Giants)
          if (p.hasRing) {
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(-0.28);
            ctx.strokeStyle = p.ringColor || 'rgba(236, 217, 171, 0.65)';
            ctx.lineWidth = Math.max(4, p.radiusPx * 0.22);
            ctx.beginPath();
            ctx.ellipse(0, 0, p.radiusPx * 2.05, p.radiusPx * 0.52, 0, Math.PI, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // Shaded planet sphere sprite
          ctx.drawImage(sprite, px - sprite.width / 2, py - sprite.height / 2);

          // Front half of planetary rings (passes cleanly over planet equator!)
          if (p.hasRing) {
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(-0.28);
            ctx.strokeStyle = p.ringColor || 'rgba(236, 217, 171, 0.72)';
            ctx.lineWidth = Math.max(4, p.radiusPx * 0.22);
            ctx.beginPath();
            ctx.ellipse(0, 0, p.radiusPx * 2.05, p.radiusPx * 0.52, 0, 0, Math.PI);
            ctx.stroke();
            ctx.strokeStyle = 'rgba(10, 12, 20, 0.35)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.ellipse(0, 0, p.radiusPx * 1.92, p.radiusPx * 0.48, 0, 0, Math.PI);
            ctx.stroke();
            ctx.restore();
          }
        }

        if (stepMotion) {
          rafId = requestAnimationFrame((t) => drawFrame(t, true));
        }
      };

      drawFrame(performance.now(), animate && !docHidden);

      const onVisibilityChange = () => {
        docHidden = document.hidden;
        if (docHidden) {
          if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
          }
        } else if (animate && !rafId) {
          lastTime = performance.now();
          rafId = requestAnimationFrame((t) => drawFrame(t, true));
        }
      };
      document.addEventListener('visibilitychange', onVisibilityChange);

      return () => {
        cancelAnimationFrame(rafId);
        window.removeEventListener('resize', resize);
        document.removeEventListener('visibilitychange', onVisibilityChange);
      };
    }, [animate, glowFactor, lowSpec, particleBudget, systemId]);

    return (
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />
    );
  }
);
