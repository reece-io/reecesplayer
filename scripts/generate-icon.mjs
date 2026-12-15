import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

// Precomputed CRC32 table for valid PNG chunks
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter None
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }

  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function clamp(v, lo = 0, hi = 1) {
  return Math.max(lo, Math.min(hi, v));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function sdRoundedBox(px, py, bx, by, r) {
  const qx = Math.abs(px) - bx + r;
  const qy = Math.abs(py) - by + r;
  return (
    Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r
  );
}

// Signed distance to convex polygon (CCW or CW vertices [[x,y], ...])
function sdPolygon(px, py, verts) {
  let d = Infinity;
  let inside = false;
  for (let i = 0, j = verts.length - 1; i < verts.length; j = i++) {
    const xi = verts[i][0], yi = verts[i][1];
    const xj = verts[j][0], yj = verts[j][1];
    const ex = xj - xi, ey = yj - yi;
    const wx = px - xi, wy = py - yi;
    const t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1);
    const bx = wx - ex * t;
    const by = wy - ey * t;
    d = Math.min(d, bx * bx + by * by);
    if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return (inside ? -1 : 1) * Math.sqrt(d);
}

function blendOver(dst, sr, sg, sb, sa) {
  const a = clamp(sa, 0, 1);
  dst[0] = sr * a + dst[0] * (1 - a);
  dst[1] = sg * a + dst[1] * (1 - a);
  dst[2] = sb * a + dst[2] * (1 - a);
  dst[3] = a + dst[3] * (1 - a);
}

// Normalized coordinates matching AppLogo.tsx (viewBox 0 0 120 120 -> [-1, 1])
const toNorm = (v) => (v / 60) - 1;

const CYAN_FACET = [
  [toNorm(37), toNorm(33)],
  [toNorm(49), toNorm(40)],
  [toNorm(49), toNorm(80)],
  [toNorm(37), toNorm(87)],
];

const WHITE_CHEVRON = [
  [toNorm(53), toNorm(34.5)],
  [toNorm(91.5), toNorm(57.2)],
  [toNorm(91.5), toNorm(62.8)],
  [toNorm(53), toNorm(85.5)],
  [toNorm(53), toNorm(71.5)],
  [toNorm(73), toNorm(60)],
  [toNorm(53), toNorm(48.5)],
];

/**
 * Evaluates the sleek minimalist Reece's Player split-prism logo at normalized (u, v) in [-1, 1].
 */
function sampleIcon(u, v) {
  const out = [0, 0, 0, 0];

  // Outer monolith squircle (6..114 -> half-size 0.90, radius 0.467)
  const boxDist = sdRoundedBox(u, v, 0.90, 0.90, 0.44);
  const aa = 0.014;
  const mask = 1 - smoothstep(-aa, aa, boxDist);
  if (mask <= 0.001) return out;

  // Deep architectural obsidian gradient
  const diag = clamp((u + v + 1.8) / 3.6, 0, 1);
  let r = 19 * (1 - diag) + 5 * diag;
  let g = 27 * (1 - diag) + 7 * diag;
  let b = 46 * (1 - diag) + 13 * diag;

  // Subtle architectural cyan/indigo atmospheric aura behind the prism
  const dCyan = Math.hypot(u + 0.16, v + 0.18);
  const cyanBloom = Math.exp(-dCyan * dCyan * 3.2) * 0.45;
  r += 56 * cyanBloom;
  g += 189 * cyanBloom;
  b += 248 * cyanBloom;

  const dIndigo = Math.hypot(u - 0.34, v - 0.34);
  const indigoBloom = Math.exp(-dIndigo * dIndigo * 3.0) * 0.4;
  r += 129 * indigoBloom;
  g += 140 * indigoBloom;
  b += 248 * indigoBloom;

  out[0] = clamp(r, 0, 255);
  out[1] = clamp(g, 0, 255);
  out[2] = clamp(b, 0, 255);
  out[3] = mask;

  // Crisp subtle diagonal glass sheen across upper half
  const sheenCut = v + u * 0.28 + 0.06;
  const sheenAlpha = (1 - smoothstep(-0.04, 0.06, sheenCut)) * 0.075 * mask;
  blendOver(out, 255, 255, 255, sheenAlpha);

  // Broken precision orbital arcs (radius 41/60 = 0.683)
  const rad = Math.hypot(u, v);
  const arcDist = Math.abs(rad - 0.683) - 0.021;
  const angle = Math.atan2(v, u); // [-PI, PI]
  // Top arc: angle in [-3*PI/4, -PI/4]
  if (angle >= -Math.PI * 0.76 && angle <= -Math.PI * 0.24) {
    const a = (1 - smoothstep(-0.011, 0.011, arcDist)) * 0.32 * mask;
    blendOver(out, 248, 250, 252, a);
  }
  // Bottom cyan-indigo arc: angle in [PI/4, 3*PI/4]
  if (angle >= Math.PI * 0.24 && angle <= Math.PI * 0.76) {
    const a = (1 - smoothstep(-0.011, 0.011, arcDist)) * 0.9 * mask;
    const t = clamp((u + 0.5) / 1.0, 0, 1);
    blendOver(out, 56 + (129 - 56) * t, 189 + (140 - 189) * t, 248, a);
  }

  // Soft depth shadow under both prism blades
  const dFacetShadow = sdPolygon(u - 0.02, v - 0.035, CYAN_FACET);
  const dChevShadow = sdPolygon(u - 0.02, v - 0.035, WHITE_CHEVRON);
  const shadowAlpha =
    (1 - smoothstep(-0.02, 0.09, Math.min(dFacetShadow, dChevShadow))) * 0.45 * mask;
  blendOver(out, 3, 6, 14, shadowAlpha);

  // Secondary Cyan-Indigo Refracted Facet
  const dFacet = sdPolygon(u, v, CYAN_FACET);
  const facetAlpha = (1 - smoothstep(-0.012, 0.012, dFacet)) * 0.94 * mask;
  const fGrad = clamp((v + 0.5) / 1.0, 0, 1);
  blendOver(out, 56 + (129 - 56) * fGrad, 189 + (140 - 189) * fGrad, 248, facetAlpha);

  // Primary Sculpted Pure-White Play Chevron
  const dChevron = sdPolygon(u, v, WHITE_CHEVRON) - 0.008;
  const chevAlpha = (1 - smoothstep(-0.012, 0.012, dChevron)) * mask;
  const cGrad = clamp((v + 0.45) / 0.9, 0, 1);
  blendOver(out, 255 - cGrad * 24, 255 - cGrad * 14, 255, chevAlpha);

  // Outer architectural specular rim
  const rimDist = Math.abs(boxDist + 0.018) - 0.014;
  const rimAlpha = (1 - smoothstep(-0.009, 0.009, rimDist)) * (v < 0 ? 0.52 : 0.22) * mask;
  blendOver(out, 224, 242, 254, rimAlpha);

  return out;
}

function renderIconPng(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const ss = size <= 64 ? 4 : 2;
  const invTotal = 1 / (ss * ss);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let rr = 0, gg = 0, bb = 0, aa = 0;
      for (let sy = 0; sy < ss; sy++) {
        for (let sx = 0; sx < ss; sx++) {
          const u = ((x + (sx + 0.5) / ss) / size) * 2 - 1;
          const v = ((y + (sy + 0.5) / ss) / size) * 2 - 1;
          const s = sampleIcon(u, v);
          rr += s[0] * s[3];
          gg += s[1] * s[3];
          bb += s[2] * s[3];
          aa += s[3];
        }
      }
      const alpha = aa * invTotal;
      const idx = (y * size + x) * 4;
      if (alpha > 0.0001) {
        rgba[idx] = Math.round(clamp(rr / aa, 0, 255));
        rgba[idx + 1] = Math.round(clamp(gg / aa, 0, 255));
        rgba[idx + 2] = Math.round(clamp(bb / aa, 0, 255));
        rgba[idx + 3] = Math.round(clamp(alpha * 255, 0, 255));
      }
    }
  }

  return encodePng(size, size, rgba);
}

function buildIcoFromPngs(entries) {
  const count = entries.length;
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(count, 4);

  const dir = Buffer.alloc(count * 16);
  let offset = 6 + count * 16;

  entries.forEach(({ size, png }, i) => {
    const base = i * 16;
    dir[base] = size >= 256 ? 0 : size;
    dir[base + 1] = size >= 256 ? 0 : size;
    dir[base + 2] = 0;
    dir[base + 3] = 0;
    dir.writeUInt16LE(1, base + 4);
    dir.writeUInt16LE(32, base + 6);
    dir.writeUInt32LE(png.length, base + 8);
    dir.writeUInt32LE(offset, base + 12);
    offset += png.length;
  });

  return Buffer.concat([header, dir, ...entries.map((e) => e.png)]);
}

const buildDir = path.join(projectRoot, 'build');
const publicDir = path.join(projectRoot, 'public');
fs.mkdirSync(buildDir, { recursive: true });
fs.mkdirSync(publicDir, { recursive: true });

const icoSizes = [16, 32, 48, 64, 128, 256];
const icoEntries = icoSizes.map((size) => ({ size, png: renderIconPng(size) }));
const icoBuffer = buildIcoFromPngs(icoEntries);
const png512 = renderIconPng(512);
const png256 = icoEntries.find((e) => e.size === 256).png;

fs.writeFileSync(path.join(buildDir, 'icon.ico'), icoBuffer);
fs.writeFileSync(path.join(buildDir, 'icon.png'), png512);
fs.writeFileSync(path.join(publicDir, 'icon.png'), png256);

console.log(`Generated sleek prism icon: build/icon.ico (${icoBuffer.length} bytes, ${icoSizes.join('/')}px)`);
console.log(`Generated build/icon.png (${png512.length} bytes, 512x512)`);
console.log(`Generated public/icon.png (${png256.length} bytes, 256x256)`);
