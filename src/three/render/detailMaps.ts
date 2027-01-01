/**
 * Normal and roughness maps, generated in code.
 *
 * The no-binary-assets rule stands, so these are built from tileable
 * noise, the ground's before the first frame and the rest just after it: one texture array, one layer per kind of matter. Each texel packs
 *
 *   R,G  the height field's gradient (the tangent-space normal's slope)
 *   B    roughness offset, 0.5 = none
 *   A    cavity, 1 = open, lower in the crevices
 *
 * Slopes are stored rather than unit normals because the shader applies them
 * through surface gradients, which need no tangent attribute and average
 * correctly in mipmaps: distance fades the relief to flat on its own.
 */
import {
  DataArrayTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  RGBAFormat,
  UnsignedByteType,
} from 'three';
import { DETAIL_LAYERS, type DetailLayer } from './surfaces';

/** Edge of each layer. 128 is about 1 cm a texel on the ground. */
export const DETAIL_SIZE = 128;

/** Slope that maps to the end of a byte. The shader multiplies it back. */
export const DETAIL_SLOPE_RANGE = 4;

function hash(x: number, y: number, seed: number): number {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Value noise on a lattice that wraps every `px` by `py` cells. */
function tileNoise(u: number, v: number, px: number, py: number, seed: number): number {
  const x = u * px;
  const y = v * py;
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  let fx = x - xi;
  let fy = y - yi;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  const x0 = xi % px;
  const y0 = yi % py;
  const x1 = (x0 + 1) % px;
  const y1 = (y0 + 1) % py;
  const a = hash(x0, y0, seed) * (1 - fx) + hash(x1, y0, seed) * fx;
  const b = hash(x0, y1, seed) * (1 - fx) + hash(x1, y1, seed) * fx;
  return a * (1 - fy) + b * fy;
}

function fbm(u: number, v: number, px: number, py: number, seed: number, octaves: number): number {
  let sum = 0;
  let amp = 0.5;
  let total = 0;
  for (let o = 0; o < octaves; o++) {
    sum += amp * tileNoise(u, v, px << o, py << o, seed + o * 17);
    total += amp;
    amp *= 0.5;
  }
  return sum / total;
}

/**
 * Leaves in clumps: one tilted dome per jittered cell, the highest one wins, so
 * they overlap like shingles and leave dark gaps. Has no direction of its own.
 */
function clumps(u: number, v: number, cells: number, seed: number): number {
  const x = u * cells;
  const y = v * cells;
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  let top = 0;
  for (let j = -1; j <= 1; j++) {
    for (let i = -1; i <= 1; i++) {
      const cx = (xi + i + cells) % cells;
      const cy = (yi + j + cells) % cells;
      const dx = x - (xi + i + 0.15 + 0.7 * hash(cx, cy, seed));
      const dy = y - (yi + j + 0.15 + 0.7 * hash(cx, cy, seed + 1));
      const tilt = (hash(cx, cy, seed + 2) - 0.5) * dx + (hash(cx, cy, seed + 3) - 0.5) * dy;
      top = Math.max(top, 0.6 + 0.4 * hash(cx, cy, seed + 4) + tilt * 0.6 - (dx * dx + dy * dy) * 0.9);
    }
  }
  return Math.min(1, top);
}

/** Height 0..1 at a texel, periodic in both axes. */
const HEIGHT: Record<DetailLayer, (u: number, v: number) => number> = {
  soil: (u, v) => {
    const clods = fbm(u, v, 6, 6, 11, 4);
    const grit = tileNoise(u, v, 48, 48, 29);
    return clods * 0.8 + grit * grit * 0.2;
  },
  // Ridged noise: rock breaks along creases, it does not roll.
  stone: (u, v) => {
    const r = 1 - Math.abs(fbm(u, v, 4, 4, 41, 4) * 2 - 1);
    return r * r * 0.65 + fbm(u, v, 12, 12, 53, 3) * 0.35;
  },
  // Grain runs along v, drawn out eight to one.
  wood: (u, v) => {
    const wander = tileNoise(u, v, 3, 2, 67) * 0.06;
    const grain = fbm(u + wander, v, 32, 4, 71, 2);
    return grain * 0.8 + fbm(u, v, 8, 3, 83, 2) * 0.2;
  },
  cloth: (u, v) => {
    const warp = Math.sin(u * Math.PI * 2 * 24);
    const weft = Math.sin(v * Math.PI * 2 * 24);
    const weave = 0.5 + 0.25 * (warp * warp - weft * weft) * Math.sign(warp * weft || 1);
    return weave * 0.5 + fbm(u, v, 5, 5, 97, 3) * 0.5;
  },
  smooth: (u, v) => fbm(u, v, 10, 10, 113, 2),
  leaf: (u, v) => fbm(u, v, 14, 6, 131, 3),
  crown: (u, v) => clumps(u, v, 7, 167) * 0.4 + clumps(u, v, 22, 181) * 0.6,
  water: (u, v) => fbm(u, v, 5, 5, 149, 3),
};

/** How far each layer's roughness swings with its own height. */
const ROUGHNESS_SWING: Record<DetailLayer, number> = {
  soil: 0.25,
  stone: 0.35,
  wood: 0.3,
  cloth: 0.12,
  smooth: 0.25,
  leaf: 0.3,
  crown: 0.3,
  water: 0,
};

/** Rows between two rests: under a millisecond on a phone. */
const ROWS_AT_ONCE = 2;

/** One layer's texels, resting as it goes so that a frame can be drawn. */
function* layerInSteps(layer: DetailLayer, size: number): Generator<void, Uint8Array, void> {
  const heights = new Float32Array(size * size);
  let mean = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const h = HEIGHT[layer](x / size, y / size);
      heights[y * size + x] = h;
      mean += h;
    }
    if (y % ROWS_AT_ONCE === 0) yield;
  }
  mean /= size * size;

  const swing = ROUGHNESS_SWING[layer];
  const out = new Uint8Array(size * size * 4);
  const byte = (x: number) => Math.max(0, Math.min(255, Math.round(x)));
  const at = (x: number, y: number) =>
    heights[((y + size) % size) * size + ((x + size) % size)];
  // Central difference in height per tile, over a nominal eight features, so
  // the stored slope does not depend on the map's resolution.
  const perTexel = size / 2 / 8;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const dx = (at(x + 1, y) - at(x - 1, y)) * perTexel;
      const dy = (at(x, y + 1) - at(x, y - 1)) * perTexel;
      const h = at(x, y) - mean;
      out[i] = byte(127.5 + (dx / DETAIL_SLOPE_RANGE) * 127.5);
      out[i + 1] = byte(127.5 + (dy / DETAIL_SLOPE_RANGE) * 127.5);
      // Worn high points are smoother than the dirt between them.
      out[i + 2] = byte(127.5 - h * 2 * swing * 127.5);
      out[i + 3] = byte(255 * Math.min(1, 1 + Math.min(0, h) * 1.6));
    }
    if (y % ROWS_AT_ONCE === 0) yield;
  }
  return out;
}

/** One layer's texels in one go. Exported for the tests. */
export function buildDetailLayer(layer: DetailLayer, size = DETAIL_SIZE): Uint8Array {
  const steps = layerInSteps(layer, size);
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}

/**
 * The maps, made between frames (run 506). They took a phone a quarter of a
 * second in front of the first picture, and the first picture is whole without
 * them: they are the grain in a stone, not the stone. All but the ground's: it
 * is half of that picture, and lay bare for two or three seconds. So that one
 * layer, an eighth of the work, is made first and at once (`ground`, run 637).
 */
export class DetailMaker {
  private readonly texture: DataArrayTexture;
  private readonly steps: Generator<'ground' | void, void, void>;
  private made: DataArrayTexture | null = null;
  private grounded = false;

  constructor(anisotropy = 1, size = DETAIL_SIZE) {
    this.texture = blankTexture(anisotropy, size);
    this.steps = fillInSteps(this.texture, size);
  }

  /** The texture with the ground's layer in it, and the others still to come. */
  ground(): DataArrayTexture {
    while (!this.grounded && !this.made) this.step();
    return this.texture;
  }

  private step(): void {
    const step = this.steps.next();
    if (step.value === 'ground') this.grounded = true;
    if (step.done) this.made = this.texture;
    if (step.done || step.value === 'ground') this.texture.needsUpdate = true;
  }

  /** Work for about `budgetMs`, Infinity for all of it. The texture once it is done. */
  work(budgetMs: number, now: () => number = () => performance.now()): DataArrayTexture | null {
    const until = now() + budgetMs;
    while (!this.made) {
      this.step();
      if (now() >= until) break;
    }
    return this.made;
  }
}

/** The ground's layer is the first (`GROUND_LAYER` in the shader), and it says when it is in. */
function* fillInSteps(texture: DataArrayTexture, size: number): Generator<'ground' | void, void, void> {
  const data = texture.image.data as Uint8Array;
  for (let i = 0; i < DETAIL_LAYERS.length; i++) {
    data.set(yield* layerInSteps(DETAIL_LAYERS[i], size), i * size * size * 4);
    if (DETAIL_LAYERS[i] === 'soil') yield 'ground';
  }
}

function blankTexture(anisotropy: number, size: number): DataArrayTexture {
  const data = new Uint8Array(size * size * 4 * DETAIL_LAYERS.length);
  const texture = new DataArrayTexture(data, size, size, DETAIL_LAYERS.length);
  texture.format = RGBAFormat;
  texture.type = UnsignedByteType;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = anisotropy;
  return texture;
}
