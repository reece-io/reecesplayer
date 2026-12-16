import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  Compass,
  Eye,
  EyeOff,
  Gauge,
  Orbit,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Thermometer,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { SolarSystemId } from '@shared/types';
import { CelestialBodyFact, SOLAR_SYSTEM_DATASETS } from '../data/solarSystemFacts';
import { uiAudio } from '../utils/uiAudio';
import { XboxButtonGlyph } from './XboxButtonGlyph';

interface SolarSystemExplorerProps {
  initialSystemId: SolarSystemId;
  activeBackgroundPreset: string;
  activeBackgroundSystemId: SolarSystemId;
  deadzone?: number;
  reduceMotion?: boolean;
  onSetBackgroundSolarSystem?: (systemId: SolarSystemId) => void;
  onClose: () => void;
}

interface BgStar {
  x: number;
  y: number;
  r: number;
  baseAlpha: number;
  phase: number;
  tint: string;
}

interface ProjectedBody {
  body: CelestialBodyFact;
  sx: number;
  sy: number;
  cz: number;
  appR: number;
  wx: number;
  wy: number;
  wz: number;
}

const SPEED_OPTIONS = [0.25, 1, 4, 12] as const;
const SYSTEM_ORDER: SolarSystemId[] = ['sol', 'trappist-1', 'alpha-centauri', 'kepler-186'];

function deg2rad(deg: number): number {
  return (deg * Math.PI) / 180;
}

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
 * Pre-renders a clean 3D albedo sphere texture for each planet so the real-time loop
 * stays locked at 60 FPS on GT 1030 while applying dynamic starlight shading per frame.
 */
function buildPlanetAlbedoSprite(body: CelestialBodyFact): HTMLCanvasElement {
  const size = 192;
  const cx = size / 2;
  const cy = size / 2;
  const r = 84;
  const rand = createSeededRng(`3d-${body.id}`);

  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const ctx = off.getContext('2d');
  if (!ctx) return off;

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();

  ctx.fillStyle = body.baseColor;
  ctx.fillRect(0, 0, size, size);

  if (body.isGasGiant) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.12);
    const bandGrad = ctx.createLinearGradient(0, -r, 0, r);
    body.bandColors.forEach((col, i) => {
      bandGrad.addColorStop(Math.min(1, i / Math.max(1, body.bandColors.length - 1)), col);
    });
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = bandGrad;
    ctx.fillRect(-r * 1.15, -r * 1.15, r * 2.3, r * 2.3);

    for (let i = 0; i < 14; i++) {
      const wx = (rand() - 0.5) * r * 1.4;
      const wy = (rand() - 0.5) * r * 1.5;
      const wr = r * (0.14 + rand() * 0.24);
      const wg = ctx.createRadialGradient(wx, wy, 0, wx, wy, wr);
      wg.addColorStop(0, i % 2 === 0 ? 'rgba(255,255,255,0.18)' : 'rgba(12,10,8,0.16)');
      wg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.65;
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.ellipse(wx, wy, wr * 1.7, wr * 0.44, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else {
    for (let i = 0; i < 22; i++) {
      const px = cx + (rand() - 0.5) * r * 1.5;
      const py = cy + (rand() - 0.5) * r * 1.5;
      const pr = r * (0.16 + rand() * 0.34);
      const col = body.bandColors[i % body.bandColors.length] ?? body.baseColor;
      const patch = ctx.createRadialGradient(px, py, 0, px, py, pr);
      patch.addColorStop(0, col);
      patch.addColorStop(0.62, col + '88');
      patch.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.58;
      ctx.fillStyle = patch;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  if (body.hasRedSpot) {
    const sx = cx + r * 0.24;
    const sy = cy + r * 0.18;
    const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 0.24);
    sg.addColorStop(0, 'rgba(194, 65, 42, 0.78)');
    sg.addColorStop(0.65, 'rgba(154, 52, 18, 0.38)');
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.ellipse(sx, sy, r * 0.24, r * 0.13, -0.14, 0, Math.PI * 2);
    ctx.fill();
  }

  if (body.hasClouds) {
    for (let i = 0; i < 12; i++) {
      const wx = cx + (rand() - 0.5) * r * 1.35;
      const wy = cy + (rand() - 0.5) * r * 1.35;
      const wr = r * (0.16 + rand() * 0.22);
      const cg = ctx.createRadialGradient(wx, wy, 0, wx, wy, wr);
      cg.addColorStop(0, 'rgba(248, 250, 252, 0.32)');
      cg.addColorStop(0.55, 'rgba(248, 250, 252, 0.1)');
      cg.addColorStop(1, 'rgba(248, 250, 252, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(wx, wy, wr * 1.45, wr * 0.55, (rand() - 0.5) * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (body.hasIceCaps) {
    const iceN = ctx.createRadialGradient(cx, cy - r * 0.9, 0, cx, cy - r * 0.86, r * 0.56);
    iceN.addColorStop(0, 'rgba(248, 250, 252, 0.68)');
    iceN.addColorStop(1, 'rgba(241, 245, 249, 0)');
    ctx.fillStyle = iceN;
    ctx.beginPath();
    ctx.ellipse(cx, cy - r * 0.88, r * 0.58, r * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();

    const iceS = ctx.createRadialGradient(cx, cy + r * 0.9, 0, cx, cy + r * 0.86, r * 0.48);
    iceS.addColorStop(0, 'rgba(248, 250, 252, 0.56)');
    iceS.addColorStop(1, 'rgba(241, 245, 249, 0)');
    ctx.fillStyle = iceS;
    ctx.beginPath();
    ctx.ellipse(cx, cy + r * 0.88, r * 0.5, r * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  return off;
}

function getBodyWorldPos(
  body: CelestialBodyFact,
  simTimeSec: number,
  angleOverride?: number
): { x: number; y: number; z: number } {
  if (body.orbitRadiusUnits <= 0) {
    return { x: 0, y: 0, z: 0 };
  }
  const theta = angleOverride ?? body.initialAngleRad + simTimeSec * body.angularSpeed;
  const a = body.orbitRadiusUnits;
  const e = body.orbitEccentricity;
  const b = a * Math.sqrt(Math.max(0.2, 1 - e * e));
  const lx = Math.cos(theta) * a - a * e;
  const lz = Math.sin(theta) * b;

  const inc = deg2rad(body.orbitInclinationDeg);
  const wy = lz * Math.sin(inc);
  const lzTilted = lz * Math.cos(inc);

  const asc = deg2rad(body.orbitAscendingNodeDeg);
  const cosAsc = Math.cos(asc);
  const sinAsc = Math.sin(asc);
  return {
    x: lx * cosAsc - lzTilted * sinAsc,
    y: wy,
    z: lx * sinAsc + lzTilted * cosAsc,
  };
}

export const SolarSystemExplorer: React.FC<SolarSystemExplorerProps> = ({
  initialSystemId,
  activeBackgroundPreset,
  activeBackgroundSystemId,
  deadzone = 0.22,
  reduceMotion = false,
  onSetBackgroundSolarSystem,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [systemId, setSystemId] = useState<SolarSystemId>(initialSystemId);
  const [selectedBodyIdx, setSelectedBodyIdx] = useState<number>(() =>
    SOLAR_SYSTEM_DATASETS[initialSystemId].bodies.length > 1 ? 1 : 0
  );
  const [paused, setPaused] = useState(false);
  const [speedIdx, setSpeedIdx] = useState(1); // Default 1x
  const [hudHidden, setHudHidden] = useState(false);

  const system = SOLAR_SYSTEM_DATASETS[systemId];
  const bodies = system.bodies;
  const safeBodyIdx = Math.min(selectedBodyIdx, Math.max(0, bodies.length - 1));
  const selectedBody = bodies[safeBodyIdx] ?? bodies[0];

  // Camera state refs for buttery 60 FPS damped interpolation
  const cameraTargetRef = useRef({
    yaw: 0.42,
    pitch: 0.36,
    dist: 520,
    tx: 0,
    ty: 0,
    tz: 0,
  });
  const cameraCurrentRef = useRef({
    yaw: 0.18,
    pitch: 0.24,
    dist: reduceMotion ? 520 : 1140, // Smooth zoom-in opening sweep from deep space
    tx: 0,
    ty: 0,
    tz: 0,
  });
  const simTimeRef = useRef(0);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const speedRef = useRef<number>(SPEED_OPTIONS[speedIdx]);
  speedRef.current = SPEED_OPTIONS[speedIdx];
  const systemIdRef = useRef(systemId);
  systemIdRef.current = systemId;
  const bodyIdxRef = useRef(safeBodyIdx);
  bodyIdxRef.current = safeBodyIdx;
  const deadzoneRef = useRef(deadzone);
  deadzoneRef.current = deadzone;
  const reduceMotionRef = useRef(reduceMotion);
  reduceMotionRef.current = reduceMotion;

  const projectedBodiesRef = useRef<ProjectedBody[]>([]);
  const dragRef = useRef<{ active: boolean; lastX: number; lastY: number; moved: boolean }>({
    active: false,
    lastX: 0,
    lastY: 0,
    moved: false,
  });

  const handleSelectSystem = useCallback((nextId: SolarSystemId) => {
    uiAudio.playTabSwitch();
    setSystemId(nextId);
    setSelectedBodyIdx(SOLAR_SYSTEM_DATASETS[nextId].bodies.length > 1 ? 1 : 0);
    cameraTargetRef.current.dist = 520;
    cameraTargetRef.current.pitch = 0.36;
  }, []);

  const stepSelectedBody = useCallback(
    (delta: 1 | -1) => {
      const count = SOLAR_SYSTEM_DATASETS[systemIdRef.current].bodies.length;
      if (count <= 0) return;
      uiAudio.playNavHorizontal();
      setSelectedBodyIdx((prev) => {
        const next = (prev + delta + count) % count;
        const nextBody = SOLAR_SYSTEM_DATASETS[systemIdRef.current].bodies[next];
        if (nextBody) {
          cameraTargetRef.current.dist =
            nextBody.kind === 'star'
              ? 460
              : Math.max(95, Math.min(260, nextBody.visualRadius * 11 + 65));
        }
        return next;
      });
    },
    []
  );

  const selectBodyByIndex = useCallback((idx: number) => {
    const list = SOLAR_SYSTEM_DATASETS[systemIdRef.current].bodies;
    const clamped = Math.max(0, Math.min(list.length - 1, idx));
    uiAudio.playConfirm();
    setSelectedBodyIdx(clamped);
    const body = list[clamped];
    if (body) {
      cameraTargetRef.current.dist =
        body.kind === 'star' ? 460 : Math.max(95, Math.min(260, body.visualRadius * 11 + 65));
    }
  }, []);

  const handleZoomStep = useCallback((factor: number) => {
    uiAudio.playNavHorizontal();
    const curBody = SOLAR_SYSTEM_DATASETS[systemIdRef.current].bodies[bodyIdxRef.current];
    const minDist = curBody ? curBody.visualRadius * 3.8 + 42 : 70;
    cameraTargetRef.current.dist = Math.max(
      minDist,
      Math.min(1150, cameraTargetRef.current.dist * factor)
    );
  }, []);

  const handleResetView = useCallback(() => {
    uiAudio.playTabSwitch();
    setSelectedBodyIdx(0);
    cameraTargetRef.current.yaw = 0.42;
    cameraTargetRef.current.pitch = 0.36;
    cameraTargetRef.current.dist = 540;
  }, []);

  // Build seeded deep background starfield & cached planet albedo sprites per system
  const stars = useMemo<BgStar[]>(() => {
    const rand = createSeededRng(`3d-bg-stars-${systemId}`);
    const tints = ['#ffffff', '#e0f2fe', '#fef3c7', '#fecdd3', '#ddd6fe'];
    return Array.from({ length: 190 }, () => ({
      x: rand(),
      y: rand(),
      r: 0.6 + rand() * 1.8,
      baseAlpha: 0.25 + rand() * 0.72,
      phase: rand() * Math.PI * 2,
      tint: tints[Math.floor(rand() * tints.length)]!,
    }));
  }, [systemId]);

  const planetSprites = useMemo(() => {
    const map = new Map<string, HTMLCanvasElement>();
    for (const b of system.bodies) {
      if (b.kind === 'planet') {
        map.set(b.id, buildPlanetAlbedoSprite(b));
      }
    }
    return map;
  }, [system]);

  const starsRef = useRef(stars);
  starsRef.current = stars;
  const spritesRef = useRef(planetSprites);
  spritesRef.current = planetSprites;

  // Main 60 FPS 3D Renderer + Dedicated Analog Camera Gamepad Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();
    let prevLb = false;
    let prevRb = false;

    const resize = () => {
      // Capped at DPR 1 for locked 60 FPS on GT 1030 4K displays
      const w = Math.max(640, window.innerWidth);
      const h = Math.max(400, window.innerHeight);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };
    resize();
    window.addEventListener('resize', resize);

    const drawLoop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTs) / 1000));
      lastTs = now;

      // 1. Dedicated 60 FPS Controller Analog Orbit + Zoom + LB/RB Cycling
      const pads = navigator.getGamepads
        ? (Array.from(navigator.getGamepads()).filter(Boolean) as Gamepad[])
        : [];
      const pad =
        pads.find((p) => p.buttons.some((b) => b.pressed) || p.axes.some((a) => Math.abs(a) > 0.25)) ||
        pads[0];
      if (pad) {
        const dz = deadzoneRef.current;
        const lx = pad.axes[0] || 0;
        const ly = pad.axes[1] || 0;
        const ry = pad.axes[3] || 0;

        if (Math.abs(lx) > dz) {
          const mag = (Math.abs(lx) - dz) / Math.max(0.1, 1 - dz);
          cameraTargetRef.current.yaw += Math.sign(lx) * mag * 1.85 * dt;
        }
        if (Math.abs(ly) > dz) {
          const mag = (Math.abs(ly) - dz) / Math.max(0.1, 1 - dz);
          cameraTargetRef.current.pitch = Math.max(
            -1.3,
            Math.min(1.3, cameraTargetRef.current.pitch - Math.sign(ly) * mag * 1.45 * dt)
          );
        }
        if (Math.abs(ry) > dz) {
          const mag = (Math.abs(ry) - dz) / Math.max(0.1, 1 - dz);
          const ds = SOLAR_SYSTEM_DATASETS[systemIdRef.current];
          const curBody = ds.bodies[bodyIdxRef.current];
          const minDist = curBody ? curBody.visualRadius * 3.8 + 42 : 70;
          const zoomSpeed = 1 + Math.sign(ry) * mag * 1.65 * dt;
          cameraTargetRef.current.dist = Math.max(
            minDist,
            Math.min(1150, cameraTargetRef.current.dist * zoomSpeed)
          );
        }

        const lbDown = Boolean(pad.buttons[4]?.pressed);
        const rbDown = Boolean(pad.buttons[5]?.pressed);
        if (lbDown && !prevLb) stepSelectedBody(-1);
        if (rbDown && !prevRb) stepSelectedBody(1);
        prevLb = lbDown;
        prevRb = rbDown;
      } else {
        prevLb = false;
        prevRb = false;
      }

      // 2. Advance Orbital Simulation Clock
      if (!pausedRef.current && !reduceMotionRef.current) {
        simTimeRef.current += dt * speedRef.current;
      }
      const simT = simTimeRef.current;
      const curSys = SOLAR_SYSTEM_DATASETS[systemIdRef.current];
      const activeBody = curSys.bodies[bodyIdxRef.current] ?? curSys.bodies[0];
      if (activeBody) {
        const focusPos = getBodyWorldPos(activeBody, simT);
        cameraTargetRef.current.tx = focusPos.x;
        cameraTargetRef.current.ty = focusPos.y;
        cameraTargetRef.current.tz = focusPos.z;
      }

      // Smooth damped camera tracking
      const cam = cameraCurrentRef.current;
      const tgt = cameraTargetRef.current;
      const damp = reduceMotionRef.current ? 1 : 1 - Math.exp(-8.5 * dt);
      cam.yaw += (tgt.yaw - cam.yaw) * damp;
      cam.pitch += (tgt.pitch - cam.pitch) * damp;
      cam.dist += (tgt.dist - cam.dist) * damp;
      cam.tx += (tgt.tx - cam.tx) * damp;
      cam.ty += (tgt.ty - cam.ty) * damp;
      cam.tz += (tgt.tz - cam.tz) * damp;

      const w = canvas.width;
      const h = canvas.height;
      const cx = w * 0.5;
      const cy = h * 0.52;
      const focalLen = Math.min(w, h) * 0.92;

      const cosYaw = Math.cos(cam.yaw);
      const sinYaw = Math.sin(cam.yaw);
      const cosPitch = Math.cos(cam.pitch);
      const sinPitch = Math.sin(cam.pitch);

      const project3D = (px: number, py: number, pz: number) => {
        const dx = px - cam.tx;
        const dy = py - cam.ty;
        const dz = pz - cam.tz;
        const x1 = dx * cosYaw + dz * sinYaw;
        const z1 = -dx * sinYaw + dz * cosYaw;
        const y2 = dy * cosPitch - z1 * sinPitch;
        const z2 = dy * sinPitch + z1 * cosPitch + cam.dist;
        if (z2 < 24) return null;
        const scale = focalLen / z2;
        return { sx: cx + x1 * scale, sy: cy - y2 * scale, cz: z2, scale };
      };

      // 3. Space Canvas & Nebula Backdrop
      ctx.fillStyle = '#03050a';
      ctx.fillRect(0, 0, w, h);

      const nebA = ctx.createRadialGradient(w * 0.25, h * 0.3, 0, w * 0.25, h * 0.3, w * 0.65);
      nebA.addColorStop(0, curSys.nebulaA);
      nebA.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = nebA;
      ctx.fillRect(0, 0, w, h);

      const nebB = ctx.createRadialGradient(w * 0.78, h * 0.72, 0, w * 0.78, h * 0.72, w * 0.55);
      nebB.addColorStop(0, curSys.nebulaB);
      nebB.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = nebB;
      ctx.fillRect(0, 0, w, h);

      // 4. Parallax Starfield tied to Camera Yaw / Pitch
      const parallaxX = (cam.yaw * 160) % w;
      const parallaxY = (cam.pitch * 120) % h;
      for (const s of starsRef.current) {
        let sx = (s.x * w - parallaxX + w * 4) % w;
        let sy = (s.y * h + parallaxY + h * 4) % h;
        const twinkle = reduceMotionRef.current
          ? 1
          : 0.62 + 0.38 * Math.sin(now * 0.0016 + s.phase);
        ctx.globalAlpha = s.baseAlpha * twinkle;
        ctx.fillStyle = s.tint;
        ctx.beginPath();
        ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 5. 3D Habitable Zone Band Ring + Inclined Elliptical Orbit Paths
      const [hzInner, hzOuter] = curSys.habitableZoneRangeUnits;
      if (hzOuter > hzInner) {
        const midR = (hzInner + hzOuter) * 0.5;
        ctx.save();
        ctx.beginPath();
        let started = false;
        for (let step = 0; step <= 72; step++) {
          const a = (step / 72) * Math.PI * 2;
          const p = project3D(Math.cos(a) * midR, 0, Math.sin(a) * midR);
          if (!p) {
            started = false;
            continue;
          }
          if (!started) {
            ctx.moveTo(p.sx, p.sy);
            started = true;
          } else {
            ctx.lineTo(p.sx, p.sy);
          }
        }
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.14)';
        ctx.lineWidth = Math.max(2, (hzOuter - hzInner) * (focalLen / Math.max(180, cam.dist)) * 0.45);
        ctx.stroke();
        ctx.restore();
      }

      for (let idx = 0; idx < curSys.bodies.length; idx++) {
        const body = curSys.bodies[idx];
        if (body.orbitRadiusUnits <= 0) continue;
        const isSelected = idx === bodyIdxRef.current;

        ctx.beginPath();
        let penDown = false;
        for (let step = 0; step <= 84; step++) {
          const a = (step / 84) * Math.PI * 2;
          const wp = getBodyWorldPos(body, 0, a);
          const p = project3D(wp.x, wp.y, wp.z);
          if (!p) {
            penDown = false;
            continue;
          }
          if (!penDown) {
            ctx.moveTo(p.sx, p.sy);
            penDown = true;
          } else {
            ctx.lineTo(p.sx, p.sy);
          }
        }
        ctx.strokeStyle = isSelected
          ? curSys.accentColor + '99'
          : body.inHabitableZone
          ? 'rgba(52, 211, 153, 0.34)'
          : 'rgba(148, 163, 184, 0.22)';
        ctx.lineWidth = isSelected ? 1.8 : 1;
        ctx.stroke();
      }

      // 6. Compute World Positions & Z-Sort Back-to-Front
      const starOrigin = project3D(0, 0, 0);
      const renderQueue: ProjectedBody[] = [];

      for (const body of curSys.bodies) {
        const wp = getBodyWorldPos(body, simT);
        const p = project3D(wp.x, wp.y, wp.z);
        if (!p) continue;
        const appR = Math.max(3.5, body.visualRadius * p.scale);
        renderQueue.push({
          body,
          sx: p.sx,
          sy: p.sy,
          cz: p.cz,
          appR,
          wx: wp.x,
          wy: wp.y,
          wz: wp.z,
        });
      }

      renderQueue.sort((a, b) => b.cz - a.cz);
      projectedBodiesRef.current = renderQueue;

      // Helper to render tilted 3D planetary ring half-arcs cleanly around sphere
      const drawRingHalf = (
        item: ProjectedBody,
        frontHalf: boolean
      ) => {
        if (!item.body.hasRing) return;
        const tilt = deg2rad(item.body.ringTiltDeg ?? 26);
        const pitchRatio = Math.max(0.22, Math.abs(Math.sin(cam.pitch + tilt * 0.45)));
        const rInner = item.appR * 1.38;
        const rOuter = item.appR * 2.28;
        const startA = frontHalf ? 0 : Math.PI;
        const endA = frontHalf ? Math.PI : Math.PI * 2;

        ctx.save();
        ctx.translate(item.sx, item.sy);
        ctx.rotate(-0.18 + tilt * 0.25);

        ctx.strokeStyle = item.body.ringColor || 'rgba(226, 232, 240, 0.55)';
        ctx.lineWidth = Math.max(2, (rOuter - rInner) * 0.42);
        ctx.beginPath();
        ctx.ellipse(
          0,
          0,
          (rInner + rOuter) * 0.5,
          ((rInner + rOuter) * 0.5) * pitchRatio,
          0,
          startA,
          endA
        );
        ctx.stroke();

        // Crisp inner B-ring detail outside Cassini gap
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.lineWidth = Math.max(1, (rOuter - rInner) * 0.14);
        ctx.beginPath();
        ctx.ellipse(0, 0, rInner * 1.12, rInner * 1.12 * pitchRatio, 0, startA, endA);
        ctx.stroke();
        ctx.restore();
      };

      // 7. Render Z-Sorted Celestial Bodies
      for (const item of renderQueue) {
        const { body, sx, sy, appR } = item;

        if (body.kind === 'star') {
          // Outer volumetric corona bloom
          const corona = ctx.createRadialGradient(sx, sy, appR * 0.4, sx, sy, appR * 4.4);
          corona.addColorStop(0, '#ffffff');
          corona.addColorStop(0.2, body.coronaColor || body.atmosphereColor);
          corona.addColorStop(0.55, (body.coronaColor || body.atmosphereColor) + '38');
          corona.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = corona;
          ctx.beginPath();
          ctx.arc(sx, sy, appR * 4.4, 0, Math.PI * 2);
          ctx.fill();

          // Luminous photosphere sphere
          const disc = ctx.createRadialGradient(sx - appR * 0.18, sy - appR * 0.18, 0, sx, sy, appR);
          disc.addColorStop(0, '#ffffff');
          disc.addColorStop(0.65, body.baseColor);
          disc.addColorStop(1, body.coronaColor || body.atmosphereColor);
          ctx.fillStyle = disc;
          ctx.beginPath();
          ctx.arc(sx, sy, appR, 0, Math.PI * 2);
          ctx.fill();

          // Optional binary companion (Alpha Centauri B orbiting A)
          if (body.binaryCompanion) {
            const binAngle = simT * 0.24;
            const compW = {
              x: Math.cos(binAngle) * body.binaryCompanion.offsetUnits,
              y: Math.sin(binAngle * 0.7) * 6,
              z: Math.sin(binAngle) * body.binaryCompanion.offsetUnits,
            };
            const compP = project3D(compW.x, compW.y, compW.z);
            if (compP) {
              const compR = Math.max(3, body.binaryCompanion.visualRadius * compP.scale);
              const cg = ctx.createRadialGradient(
                compP.sx,
                compP.sy,
                compR * 0.3,
                compP.sx,
                compP.sy,
                compR * 3.4
              );
              cg.addColorStop(0, body.binaryCompanion.coreColor);
              cg.addColorStop(0.28, body.binaryCompanion.coronaColor);
              cg.addColorStop(1, 'rgba(0,0,0,0)');
              ctx.fillStyle = cg;
              ctx.beginPath();
              ctx.arc(compP.sx, compP.sy, compR * 3.4, 0, Math.PI * 2);
              ctx.fill();

              ctx.fillStyle = body.binaryCompanion.coreColor;
              ctx.beginPath();
              ctx.arc(compP.sx, compP.sy, compR, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        } else {
          // Planet: Fresnel glow + Back Ring + Cached Textured Sphere + Dynamic Starlit Terminator + Front Ring
          const atmo = ctx.createRadialGradient(sx, sy, appR * 0.85, sx, sy, appR * 1.48);
          atmo.addColorStop(0, body.atmosphereColor + '54');
          atmo.addColorStop(0.6, body.atmosphereColor + '16');
          atmo.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = atmo;
          ctx.beginPath();
          ctx.arc(sx, sy, appR * 1.48, 0, Math.PI * 2);
          ctx.fill();

          if (body.hasRing) drawRingHalf(item, false);

          const sprite = spritesRef.current.get(body.id);
          ctx.save();
          ctx.beginPath();
          ctx.arc(sx, sy, appR, 0, Math.PI * 2);
          ctx.clip();

          if (sprite) {
            const drawSpan = appR * (192 / 84);
            ctx.drawImage(sprite, sx - drawSpan * 0.5, sy - drawSpan * 0.5, drawSpan, drawSpan);
          } else {
            ctx.fillStyle = body.baseColor;
            ctx.fillRect(sx - appR, sy - appR, appR * 2, appR * 2);
          }

          // Dynamic 3D starlight day/night shading facing real host star vector
          const ldx = starOrigin ? starOrigin.sx - sx : -1;
          const ldy = starOrigin ? starOrigin.sy - sy : -0.4;
          const lAngle = Math.atan2(ldy, ldx);
          const lx = sx + Math.cos(lAngle) * appR * 0.58;
          const ly = sy + Math.sin(lAngle) * appR * 0.58;
          const shade = ctx.createRadialGradient(lx, ly, appR * 0.08, sx, sy, appR * 1.15);
          shade.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
          shade.addColorStop(0.45, 'rgba(0, 0, 0, 0.05)');
          shade.addColorStop(0.84, 'rgba(2, 4, 10, 0.72)');
          shade.addColorStop(1, 'rgba(2, 4, 10, 0.94)');
          ctx.fillStyle = shade;
          ctx.fillRect(sx - appR, sy - appR, appR * 2, appR * 2);
          ctx.restore();

          if (body.hasRing) drawRingHalf(item, true);
        }

        // Precision astronomical target reticle + label on tracked or major worlds
        const isSelected = curSys.bodies[bodyIdxRef.current]?.id === body.id;
        if (isSelected || appR > 9) {
          const pad = isSelected ? Math.max(8, appR * 0.28) : 4;
          const ringR = appR + pad;
          if (isSelected) {
            ctx.strokeStyle = curSys.accentColor;
            ctx.lineWidth = 1.6;
            const c = Math.max(5, ringR * 0.25);
            [
              [-1, -1],
              [1, -1],
              [-1, 1],
              [1, 1],
            ].forEach(([dx, dy]) => {
              const bx = sx + dx * ringR;
              const by = sy + dy * ringR;
              ctx.beginPath();
              ctx.moveTo(bx - dx * c, by);
              ctx.lineTo(bx, by);
              ctx.lineTo(bx, by - dy * c);
              ctx.stroke();
            });
          }

          ctx.font = isSelected ? '700 12px "Segoe UI", sans-serif' : '600 10px ui-monospace, monospace';
          ctx.fillStyle = isSelected ? '#f8fafc' : 'rgba(226, 232, 240, 0.75)';
          ctx.textAlign = 'center';
          ctx.fillText(body.name, sx, sy + appR + (isSelected ? 22 : 14));
        }
      }

      rafId = requestAnimationFrame(drawLoop);
    };

    rafId = requestAnimationFrame(drawLoop);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [stepSelectedBody]);

  // Mouse Orbit, Click-to-Select Planet, and Scroll Wheel Zoom
  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) dragRef.current.moved = true;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;

    cameraTargetRef.current.yaw += dx * 0.0058;
    cameraTargetRef.current.pitch = Math.max(
      -1.3,
      Math.min(1.3, cameraTargetRef.current.pitch + dy * 0.0058)
    );
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const wasDrag = dragRef.current.moved;
    dragRef.current.active = false;
    if (!wasDrag) {
      const rect = e.currentTarget.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      let hitIdx = -1;
      let bestDist = Infinity;
      projectedBodiesRef.current.forEach((p) => {
        const d = Math.hypot(p.sx - px, p.sy - py);
        const hitRadius = Math.max(24, p.appR * 1.45);
        if (d <= hitRadius && d < bestDist) {
          bestDist = d;
          hitIdx = system.bodies.findIndex((b) => b.id === p.body.id);
        }
      });
      if (hitIdx !== -1) {
        selectBodyByIndex(hitIdx);
      }
    }
  };

  const handleCanvasWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    const factor = e.deltaY > 0 ? 1.12 : 0.88;
    const minDist = selectedBody.visualRadius * 3.8 + 42;
    cameraTargetRef.current.dist = Math.max(
      minDist,
      Math.min(1150, cameraTargetRef.current.dist * factor)
    );
  };

  const isCurrentBgActive =
    activeBackgroundPreset === 'solar-system' && activeBackgroundSystemId === system.id;

  return (
    <motion.div
      data-nav-overlay="true"
      initial={reduceMotion ? false : { opacity: 0, transform: 'scale(0.92)' }}
      animate={{ opacity: 1, transform: 'scale(1)' }}
      exit={reduceMotion ? undefined : { opacity: 0, transform: 'scale(0.95)' }}
      transition={reduceMotion ? { duration: 0 } : { duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
      className="fixed inset-0 z-50 bg-[#03050a] overflow-hidden select-none"
    >
      {/* Interactive 3D Solar System Canvas */}
      <canvas
        ref={canvasRef}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handleCanvasPointerMove}
        onPointerUp={handleCanvasPointerUp}
        onWheel={handleCanvasWheel}
        className="w-full h-full block cursor-grab active:cursor-grabbing"
      />

      {/* Minimal Pure-3D Floating Restore Button when HUD is Hidden */}
      {hudHidden && (
        <div className="fixed top-5 right-6 z-20 flex items-center gap-2.5">
          <button
            type="button"
            data-nav-item
            onClick={() => {
              uiAudio.playConfirm();
              setHudHidden(false);
            }}
            className="console-btn glass-pill px-4 py-2.5 rounded-2xl text-xs lg:text-sm font-bold text-[#F8FAFC] flex items-center gap-2 border border-white/25"
          >
            <Eye className="h-4 w-4" />
            <span>Show Guide HUD</span>
          </button>
          <button
            type="button"
            data-nav-item
            onClick={() => {
              uiAudio.playBack();
              onClose();
            }}
            className="console-btn glass-pill px-4 py-2.5 rounded-2xl text-xs lg:text-sm font-bold text-[#F8FAFC] flex items-center gap-2 border border-white/25"
          >
            <XboxButtonGlyph button="B" size="xs" />
            <span>Exit</span>
          </button>
        </div>
      )}

      {/* Full Interactive Glassy Explorer HUD */}
      {!hudHidden && (
        <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-5 lg:p-7 gap-4">
          {/* Top Bar: System Switcher, Simulation Controls, Hide HUD & Close */}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="pointer-events-auto glass-panel rounded-3xl px-5 py-4 border border-white/18 max-w-2xl space-y-2.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: system.accentColor }}
                />
                <h1 className="text-lg lg:text-xl font-extrabold tracking-tight text-[#F8FAFC]">
                  {system.name}
                </h1>
                <span className="text-xs font-mono text-slate-300">
                  {system.distanceFromEarth} · {system.constellation}
                </span>
              </div>

              {/* 4 Solar System Quick Switcher */}
              <div className="flex flex-wrap items-center gap-2">
                {SYSTEM_ORDER.map((id) => {
                  const s = SOLAR_SYSTEM_DATASETS[id];
                  const active = id === systemId;
                  return (
                    <button
                      key={id}
                      type="button"
                      data-nav-item
                      onClick={() => handleSelectSystem(id)}
                      className={`console-btn px-3.5 py-1.5 rounded-xl text-xs font-extrabold border ${
                        active
                          ? 'bg-[#F8FAFC] text-slate-950 border-white'
                          : 'glass-pill text-slate-200 border-white/15 hover:border-white/35'
                      }`}
                    >
                      {s.shortName}
                    </button>
                  );
                })}

                {onSetBackgroundSolarSystem && (
                  <button
                    type="button"
                    data-nav-item
                    onClick={() => {
                      uiAudio.playConfirm();
                      onSetBackgroundSolarSystem(system.id);
                    }}
                    className={`console-btn px-3.5 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 ${
                      isCurrentBgActive
                        ? 'bg-emerald-500/20 border-emerald-400/45 text-emerald-200'
                        : 'glass-pill text-slate-200 border-white/15 hover:border-white/35'
                    }`}
                  >
                    {isCurrentBgActive ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Active Background</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>Use as Background</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* Right Controls: Speed, Zoom, Hide HUD, Close */}
            <div className="pointer-events-auto flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-nav-item
                onClick={() => {
                  uiAudio.playConfirm();
                  setPaused((p) => !p);
                }}
                className="console-btn glass-pill px-3.5 py-2.5 rounded-2xl text-xs lg:text-sm font-bold text-[#F8FAFC] flex items-center gap-1.5"
              >
                {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                <span>{paused ? 'Resume' : 'Pause'}</span>
              </button>

              <button
                type="button"
                data-nav-item
                onClick={() => {
                  uiAudio.playNavHorizontal();
                  setSpeedIdx((i) => (i + 1) % SPEED_OPTIONS.length);
                }}
                className="console-btn glass-pill px-3.5 py-2.5 rounded-2xl text-xs lg:text-sm font-mono font-bold text-[#F8FAFC] flex items-center gap-1.5"
                title="Cycle Orbital Simulation Speed"
              >
                <Gauge className="h-4 w-4 text-sky-300" />
                <span>{SPEED_OPTIONS[speedIdx]}x</span>
              </button>

              <button
                type="button"
                data-nav-item
                onClick={() => handleZoomStep(0.8)}
                aria-label="Zoom In"
                className="console-btn glass-pill h-11 w-11 rounded-2xl flex items-center justify-center text-[#F8FAFC]"
              >
                <ZoomIn className="h-4.5 w-4.5" />
              </button>

              <button
                type="button"
                data-nav-item
                onClick={() => handleZoomStep(1.25)}
                aria-label="Zoom Out"
                className="console-btn glass-pill h-11 w-11 rounded-2xl flex items-center justify-center text-[#F8FAFC]"
              >
                <ZoomOut className="h-4.5 w-4.5" />
              </button>

              <button
                type="button"
                data-nav-item
                onClick={handleResetView}
                aria-label="Reset Camera View"
                title="Reset 3D Camera Overview"
                className="console-btn glass-pill h-11 w-11 rounded-2xl flex items-center justify-center text-[#F8FAFC]"
              >
                <RotateCcw className="h-4 w-4" />
              </button>

              <button
                type="button"
                data-nav-item
                onClick={() => {
                  uiAudio.playTabSwitch();
                  setHudHidden(true);
                }}
                className="console-btn glass-pill px-3.5 py-2.5 rounded-2xl text-xs lg:text-sm font-bold text-[#F8FAFC] flex items-center gap-1.5"
              >
                <EyeOff className="h-4 w-4" />
                <span>Pure 3D View</span>
              </button>

              <button
                type="button"
                data-nav-item
                onClick={() => {
                  uiAudio.playBack();
                  onClose();
                }}
                aria-label="Close Solar System Explorer"
                className="console-btn glass-pill px-4 py-2.5 rounded-2xl text-xs lg:text-sm font-extrabold text-[#F8FAFC] flex items-center gap-2 border border-white/25"
              >
                <XboxButtonGlyph button="B" size="xs" />
                <X className="h-4 w-4" />
                <span>Close</span>
              </button>
            </div>
          </div>

          {/* Middle Right: Sleek Glassy Astronomical Telemetry & Fact Sheet Card */}
          <div className="flex justify-end items-center flex-1 min-h-0">
            <aside className="pointer-events-auto glass-panel rounded-3xl p-5 lg:p-6 border border-white/18 w-full max-w-md max-h-[60vh] overflow-y-auto console-rail-scroll space-y-4">
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-slate-300">
                  <span>{selectedBody.classification}</span>
                  {selectedBody.inHabitableZone && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 font-bold">
                      Habitable Zone
                    </span>
                  )}
                </div>
                <h2 className="text-2xl lg:text-[26px] font-extrabold tracking-tight text-[#F8FAFC]">
                  {selectedBody.name}
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-2xl bg-[#07090e]/55 border border-white/10 p-3">
                  <div className="text-[10px] font-mono uppercase text-slate-400">Orbit Distance</div>
                  <div className="font-bold text-[#F8FAFC] mt-0.5">
                    {selectedBody.orbitalDistanceAu}
                  </div>
                </div>
                <div className="rounded-2xl bg-[#07090e]/55 border border-white/10 p-3">
                  <div className="text-[10px] font-mono uppercase text-slate-400">Orbital Period</div>
                  <div className="font-bold text-[#F8FAFC] mt-0.5">
                    {selectedBody.orbitalPeriod}
                  </div>
                </div>
                <div className="rounded-2xl bg-[#07090e]/55 border border-white/10 p-3">
                  <div className="text-[10px] font-mono uppercase text-slate-400">Radius / Mass</div>
                  <div className="font-bold text-[#F8FAFC] mt-0.5">{selectedBody.radiusLabel}</div>
                </div>
                <div className="rounded-2xl bg-[#07090e]/55 border border-white/10 p-3">
                  <div className="text-[10px] font-mono uppercase text-slate-400 flex items-center gap-1">
                    <Thermometer className="h-3 w-3" />
                    <span>Temperature</span>
                  </div>
                  <div className="font-bold text-[#F8FAFC] mt-0.5">
                    {selectedBody.temperatureLabel}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-[#07090e]/55 border border-white/10 p-3 text-xs space-y-1">
                <div className="text-[10px] font-mono uppercase text-slate-400">
                  Atmosphere / Composition
                </div>
                <div className="text-slate-100 font-semibold">{selectedBody.atmosphere}</div>
              </div>

              <div className="space-y-2">
                <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-slate-400 flex items-center gap-1.5">
                  <Compass className="h-3.5 w-3.5 text-sky-300" />
                  <span>Astronomical Facts</span>
                </div>
                <ul className="space-y-1.5 text-xs lg:text-[13px] text-slate-200 leading-relaxed">
                  {selectedBody.facts.map((fact, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span
                        className="mt-1.5 h-1.5 w-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: system.accentColor }}
                      />
                      <span>{fact}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-2 border-t border-white/10 text-[11px] text-slate-400 space-y-0.5">
                <div>
                  <strong className="text-slate-200">{system.spectralType}</strong> · Age{' '}
                  {system.age}
                </div>
                <div>Conservative Habitable Zone: {system.habitableZoneAu}</div>
              </div>
            </aside>
          </div>

          {/* Bottom Bar: Body Selector Strip (LB/RB) & 3D Camera Control Legend */}
          <div className="pointer-events-auto flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="glass-panel rounded-2xl px-3 py-2 flex items-center gap-2 overflow-x-auto console-rail-scroll border border-white/16">
              <span className="px-1.5 text-slate-300 shrink-0 flex items-center gap-1">
                <XboxButtonGlyph button="LB" size="xs" />
              </span>
              {bodies.map((b, idx) => {
                const active = idx === safeBodyIdx;
                return (
                  <button
                    key={b.id}
                    type="button"
                    data-nav-item
                    onClick={() => selectBodyByIndex(idx)}
                    className={`console-btn px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 border flex items-center gap-1.5 ${
                      active
                        ? 'bg-[#F8FAFC] text-slate-950 border-white'
                        : 'bg-white/[0.06] text-slate-200 border-white/12 hover:border-white/30'
                    }`}
                  >
                    <Orbit className="h-3.5 w-3.5" />
                    <span>{b.name}</span>
                  </button>
                );
              })}
              <span className="px-1.5 text-slate-300 shrink-0 flex items-center gap-1">
                <XboxButtonGlyph button="RB" size="xs" />
              </span>
            </div>

            <div className="glass-pill rounded-2xl px-4 py-2.5 text-xs text-slate-200 flex flex-wrap items-center gap-4 shrink-0">
              <span>
                <strong className="text-white">L-Stick / Drag:</strong> 3D Orbit
              </span>
              <span>
                <strong className="text-white">R-Stick / Wheel:</strong> Zoom
              </span>
              <span className="inline-flex items-center gap-1.5">
                <XboxButtonGlyph button="DPAD" size="xs" />
                <span>HUD Focus</span>
              </span>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
};
