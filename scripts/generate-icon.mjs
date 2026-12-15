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

// Signed distance to triangle (CCW vertices)
function sdTriangle(px, py, ax, ay, bx, by, cx, cy) {
  const e0x = bx - ax, e0y = by - ay;
  const e1x = cx - bx, e1y = cy - by;
  const e2x = ax - cx, e2y = ay - cy;
  const v0x = px - ax, v0y = py - ay;
  const v1x = px - bx, v1y = py - by;
  const v2x = px - cx, v2y = py - cy;

  const pq0x = v0x - e0x * clamp((v0x * e0x + v0y * e0y) / (e0x * e0x + e0y * e0y), 0, 1);
  const pq0y = v0y - e0y * clamp((v0x * e0x + v0y * e0y) / (e0x * e0x + e0y * e0y), 0, 1);

  const pq1x = v1x - e1x * clamp((v1x * e1x + v1y * e1y) / (e1x * e1x + e1y * e1y), 0, 1);
  const pq1y = v1y - e1y * clamp((v1x * e1x + v1y * e1y) / (e1x * e1x + e1y * e1y), 0, 1);

  const pq2x = v2x - e2x * clamp((v2x * e2x + v2y * e2y) / (e2x * e2x + e2y * e2y), 0, 1);
  const pq2y = v2y - e2y * clamp((v2x * e2x + v2y * e2y) / (e2x * e2x + e2y * e2y), 0, 1);

  const s = Math.sign(e0x * e2y - e0y * e2x);
  const d0 = pq0x * pq0x + pq0y * pq0y;
  const d1 = pq1x * pq1x + pq1y * pq1y;
  const d2 = pq2x * pq2x + pq2y * pq2y;

  const s0 = s * (v0x * e0y - v0y * e0x);
  const s1 = s * (v1x * e1y - v1y * e1x);
  const s2 = s * (v2x * e2y - v2y * e2x);

  const minD = Math.min(d0, d1, d2);
  const minS = Math.min(s0, s1, s2);
  return -Math.sqrt(minD) * Math.sign(minS);
}

function blendOver(dst, sr, sg, sb, sa) {
  const a = clamp(sa, 0, 1);
  dst[0] = sr * a + dst[0] * (1 - a);
  dst[1] = sg * a + dst[1] * (1 - a);
  dst[2] = sb * a + dst[2] * (1 - a);
  dst[3] = a + dst[3] * (1 - a);
}

/**
 * Evaluates the Reece's Player console crest emblem at normalized coordinates u, v in [-1, 1].
 */
function sampleIcon(u, v) {
  const out = [0, 0, 0, 0];

  // Outer squircle console emblem
  const boxDist = sdRoundedBox(u, v, 0.86, 0.86, 0.24);
  const aa = 0.014;
  const mask = 1 - smoothstep(-aa, aa, boxDist);
  if (mask <= 0.001) return out;

  // Deep obsidian + subtle indigo/cyan atmospheric studio base
  const diag = clamp((u + v + 1.8) / 3.6, 0, 1);
  let r = 10 + 8 * (1 - diag);
  let g = 14 + 12 * (1 - diag);
  let b = 26 + 24 * (1 - diag);

  // Cyan luminous bloom top-left
  const dCyan = Math.hypot(u + 0.34, v + 0.36);
  const cyanBloom = Math.exp(-dCyan * dCyan * 2.4) * 0.65;
  r += 56 * cyanBloom;
  g += 189 * cyanBloom;
  b += 248 * cyanBloom;

  // Indigo-violet bloom bottom-right
  const dIndigo = Math.hypot(u - 0.42, v - 0.44);
  const indigoBloom = Math.exp(-dIndigo * dIndigo * 2.6) * 0.55;
  r += 112 * indigoBloom;
  g += 92 * indigoBloom;
  b += 246 * indigoBloom;

  // Center radial spotlight behind play crest
  const dCenter = Math.hypot(u, v);
  const centerGlow = Math.exp(-dCenter * dCenter * 4.5) * 0.26;
  r += 180 * centerGlow;
  g += 225 * centerGlow;
  b += 255 * centerGlow;

  out[0] = clamp(r, 0, 255);
  out[1] = clamp(g, 0, 255);
  out[2] = clamp(b, 0, 255);
  out[3] = mask;

  // Diagonal liquid-glass specular sheen across upper half
  const sheenLine = u * 0.55 + v + 0.24;
  const sheen = (1 - smoothstep(-0.08, 0.14, sheenLine)) * 0.16 * mask;
  blendOver(out, 248, 252, 255, sheen);

  // Inner luminous ring crest
  const ringDist = Math.abs(Math.hypot(u, v) - 0.54) - 0.026;
  const ringAlpha = (1 - smoothstep(-0.012, 0.012, ringDist)) * 0.42 * mask;
  const ringMix = clamp((u + 0.6) / 1.2, 0, 1);
  blendOver(
    out,
    56 + (248 - 56) * (1 - ringMix * 0.5),
    189 + (250 - 189) * (1 - ringMix * 0.4),
    248,
    ringAlpha
  );

  // Soft drop shadow behind Play Triangle
  const shadowTri = sdTriangle(u - 0.03, v - 0.04, -0.22, -0.34, -0.22, 0.34, 0.40, 0.0) - 0.055;
  const shadowAlpha = (1 - smoothstep(-0.04, 0.12, shadowTri)) * 0.48 * mask;
  blendOver(out, 4, 8, 18, shadowAlpha);

  // Sculpted pure-white Play Triangle with rounded corners
  const playTri = sdTriangle(u, v, -0.22, -0.34, -0.22, 0.34, 0.40, 0.0) - 0.055;
  const playAlpha = (1 - smoothstep(-0.012, 0.012, playTri)) * mask;
  const triGrad = clamp((v + 0.4) / 0.8, 0, 1);
  blendOver(
    out,
    255 - triGrad * 18,
    255 - triGrad * 10,
    255,
    playAlpha
  );

  // Subtle cyan inner play facet accent
  const innerTri = sdTriangle(u + 0.01, v, -0.14, -0.17, -0.14, 0.17, 0.19, 0.0) - 0.024;
  const innerAlpha = (1 - smoothstep(-0.012, 0.012, innerTri)) * 0.24 * mask;
  blendOver(out, 56, 189, 248, innerAlpha);

  // Crisp top specular bevel & outer glass rim
  const rimDist = Math.abs(boxDist + 0.028) - 0.022;
  const rimAlpha = (1 - smoothstep(-0.01, 0.01, rimDist)) * (v < 0 ? 0.52 : 0.24) * mask;
  blendOver(out, 232, 246, 255, rimAlpha);

  return out;
}

function renderIconPng(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const ss = size <= 64 ? 4 : 2; // 4x supersampling for crisp small icons, 2x for large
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
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type 1 = ICO
  header.writeUInt16LE(count, 4);

  const dir = Buffer.alloc(count * 16);
  let offset = 6 + count * 16;

  entries.forEach(({ size, png }, i) => {
    const base = i * 16;
    dir[base] = size >= 256 ? 0 : size;
    dir[base + 1] = size >= 256 ? 0 : size;
    dir[base + 2] = 0; // palette
    dir[base + 3] = 0; // reserved
    dir.writeUInt16LE(1, base + 4); // planes
    dir.writeUInt16LE(32, base + 6); // bpp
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

console.log(`Generated build/icon.ico (${icoBuffer.length} bytes, ${icoSizes.join('/')}px)`);
console.log(`Generated build/icon.png (${png512.length} bytes, 512x512)`);
console.log(`Generated public/icon.png (${png256.length} bytes, 256x256)`);
