// make-icons — draws the mark (tools/mark.mjs) as every icon file the web page
// and the two phone apps need, with no npm dependencies and no image library.
//
// It runs before every build, CI included, so a browser can't be asked to do
// it. An installed home-screen web app is also exempt from Safari's 7-day
// storage eviction, and a manifest whose icons 404 won't install, so these
// files are part of what keeps an iPad player's save (see index.html).
//
// Output is deterministic: same pixels, same bytes, every run. The PNGs are not
// committed, but for Play's; the Android drawables are, and src/storeKit.test.ts checks them.
//
// Usage: node tools/make-icons.mjs

import { deflateSync } from 'node:zlib';
import { existsSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { ANDROID, HAT, SHOWN, SKY } from './mark.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = join(ROOT, 'public', 'icons');

// Every icon is square and opaque to its edges. iOS rounds the corners itself
// and shows transparent ones as black, and the manifest calls these "maskable",
// so any shape may be cut from them.
const SIZES = [
  { file: 'icon-512.png', px: 512 },
  { file: 'icon-192.png', px: 192 },
  { file: 'apple-touch-icon.png', px: 180 },
];
// The one Play asks for, kept with the other store pictures.
SIZES.push({ file: 'play-icon-512.png', px: 512, dir: join(ROOT, 'docs', 'store', 'pictures') });
const IOS_DIR = join(ROOT, 'ios', 'App', 'App', 'Assets.xcassets');
if (existsSync(IOS_DIR)) {
  // The App Store refuses an icon with an alpha channel, even an opaque one.
  SIZES.push({ file: 'AppIcon-512@2x.png', px: 1024, dir: join(IOS_DIR, 'AppIcon.appiconset'), alpha: false });
  // The opening screen: the hat alone, 192 points wide, the size Android shows.
  for (const n of [1, 2, 3]) {
    SIZES.push({ file: `Splash@${n}x.png`, px: 192 * n, dir: join(IOS_DIR, 'Splash.imageset'), sky: false });
  }
}
const ANDROID_DIR = join(ROOT, 'android', 'app', 'src', 'main', 'res', 'drawable');

// Scan lines per pixel. Across a line the cover is exact, so 8 is plenty.
const SS = 8;

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** A path (M, L, C, Z, absolute) as a closed polygon of [x, y]. */
function outline(d) {
  const at = [];
  for (const [, letter, rest] of d.matchAll(/([MLCZ])([^MLCZ]*)/g)) {
    const n = (rest.match(/-?[\d.]+/g) ?? []).map(Number);
    if (letter !== 'C') {
      for (let i = 0; i < n.length; i += 2) at.push([n[i], n[i + 1]]);
      continue;
    }
    for (let i = 0; i < n.length; i += 6) {
      const p = [at[at.length - 1], [n[i], n[i + 1]], [n[i + 2], n[i + 3]], [n[i + 4], n[i + 5]]];
      for (let k = 1; k <= 48; k++) {
        const t = k / 48;
        const w = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3];
        at.push([0, 1].map((c) => w.reduce((sum, wi, j) => sum + wi * p[j][c], 0)));
      }
    }
  }
  return at;
}

/** How much of each pixel the polygon covers, 0 to 1. */
function cover(poly, px) {
  const out = new Float32Array(px * px);
  for (let line = 0; line < px * SS; line++) {
    const y = (line + 0.5) / SS;
    const cuts = [];
    for (let i = 0; i < poly.length; i++) {
      const [x0, y0] = poly[i];
      const [x1, y1] = poly[(i + 1) % poly.length];
      if (y0 <= y !== y1 <= y) cuts.push([x0 + ((y - y0) / (y1 - y0)) * (x1 - x0), y1 > y0 ? 1 : -1]);
    }
    cuts.sort((a, b) => a[0] - b[0]);
    const row = (line / SS | 0) * px;
    for (let i = 0, wind = 0; i < cuts.length - 1; i++) {
      wind += cuts[i][1];
      if (wind === 0) continue;
      const from = Math.max(0, cuts[i][0]);
      const to = Math.min(px, cuts[i + 1][0]);
      for (let x = Math.floor(from); x < to; x++) {
        out[row + x] += Math.max(0, Math.min(to, x + 1) - Math.max(from, x)) / SS;
      }
    }
  }
  return out;
}

function skyAt(t) {
  const next = Math.max(1, SKY.findIndex(([o]) => o >= t));
  const [o0, c0] = SKY[next - 1];
  const [o1, c1] = SKY[next];
  const k = Math.min(1, Math.max(0, (t - o0) / (o1 - o0)));
  const a = rgb(c0);
  return rgb(c1).map((v, c) => a[c] + (v - a[c]) * k);
}

/** The mark at `px` square as raw RGBA bytes, top row first. */
function render(px, sky = true) {
  const [offset, size] = SHOWN;
  const colour = new Float32Array(px * px * 3);
  const alpha = new Float32Array(px * px);
  if (sky) {
    alpha.fill(1);
    for (let y = 0; y < px; y++) {
      const c = skyAt((y + 0.5) / px);
      for (let x = 0; x < px; x++) colour.set(c, (y * px + x) * 3);
    }
  }
  for (const piece of HAT) {
    const c = rgb(piece.fill);
    const covered = cover(outline(piece.d).map((p) => p.map((v) => ((v - offset) / size) * px)), px);
    for (let i = 0; i < covered.length; i++) {
      const a = Math.min(1, covered[i]);
      if (a === 0) continue;
      const under = alpha[i] * (1 - a);
      for (let k = 0; k < 3; k++) colour[i * 3 + k] = (c[k] * a + colour[i * 3 + k] * under) / (a + under);
      alpha[i] = a + under;
    }
  }
  const out = Buffer.alloc(px * px * 4);
  for (let i = 0; i < alpha.length; i++) {
    for (let k = 0; k < 3; k++) out[i * 4 + k] = Math.round(colour[i * 3 + k]);
    out[i * 4 + 3] = Math.round(alpha[i] * 255);
  }
  return out;
}

// Standard PNG/zlib CRC-32 (polynomial 0xEDB88320, reflected). Table built
// once at module load rather than shipped as a literal.
const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

/** One PNG chunk: length, 4-char type, data, CRC over type+data. */
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

/**
 * Encodes RGBA bytes as an 8-bit truecolour-with-alpha PNG.
 *
 * Filter byte 0 (None) on every scanline: the image is flat colour, so a smarter filter would buy a few hundred bytes on files
 * that are already tiny, at the cost of code that can be subtly wrong.
 */
function encodePng(rgba, width, height, alpha = true) {
  const channels = alpha ? 4 : 3;
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = alpha ? 6 : 2; // colour type: RGBA or RGB
  ihdr[10] = 0; // compression: DEFLATE
  ihdr[11] = 0; // filter method: adaptive (per-scanline byte below)
  ihdr[12] = 0; // interlace: none

  const stride = width * channels;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    for (let x = 0; x < width; x++) {
      const from = (y * width + x) * 4;
      rgba.copy(raw, y * (stride + 1) + 1 + x * channels, from, from + channels);
    }
  }

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

mkdirSync(OUT_DIR, { recursive: true });
mkdirSync(join(ROOT, 'docs', 'store', 'pictures'), { recursive: true });

let failed = false;
for (const { file, px, dir = OUT_DIR, alpha, sky } of SIZES) {
  const path = join(dir, file);
  const png = encodePng(render(px, sky), px, px, alpha);
  writeFileSync(path, png);

  // Read it back rather than trusting the buffer we just wrote: this is the
  // only check that the file on disk is a PNG a browser would accept.
  const back = readFileSync(path);
  const sig = back.subarray(0, 8).toString('hex') === '89504e470d0a1a0a';
  const w = back.readUInt32BE(16);
  const h = back.readUInt32BE(20);
  const ok = sig && w === px && h === px;
  if (!ok) failed = true;
  console.log(
    `${ok ? 'ok  ' : 'FAIL'} ${file.padEnd(20)} ${w}x${h}  ${back.length} bytes` +
      (sig ? '' : '  (bad PNG signature)')
  );
}

if (existsSync(ANDROID_DIR)) {
  for (const [file, xml] of Object.entries(ANDROID)) writeFileSync(join(ANDROID_DIR, file), xml);
}

if (failed) process.exit(1);
