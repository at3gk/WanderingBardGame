/**
 * Normal and roughness maps, generated in code.
 *
 * The no-binary-assets rule stands, so these are built at boot from tileable
 * noise: one texture array, one layer per kind of matter. Each texel packs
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

type Field = (u: number, v: number) => number;

/**
 * Value noise on a lattice that wraps every `px` by `py` cells. The lattice is
 * thrown once, not four times a texel: this runs before the first frame.
 */
function tileNoise(px: number, py: number, seed: number): Field {
  const at = new Float64Array(px * py);
  for (let y = 0; y < py; y++) for (let x = 0; x < px; x++) at[y * px + x] = hash(x, y, seed);
  return (u, v) => {
    const x = u * px;
    const y = v * py;
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    let fx = x - xi;
    let fy = y - yi;
    fx = fx * fx * (3 - 2 * fx);
    fy = fy * fy * (3 - 2 * fy);
    const x0 = xi % px;
    const x1 = (x0 + 1) % px;
    const row0 = (yi % py) * px;
    const row1 = ((yi + 1) % py) * px;
    const a = at[row0 + x0] * (1 - fx) + at[row0 + x1] * fx;
    const b = at[row1 + x0] * (1 - fx) + at[row1 + x1] * fx;
    return a * (1 - fy) + b * fy;
  };
}

function fbm(px: number, py: number, seed: number, octaves: number): Field {
  const layers = Array.from({ length: octaves }, (_, o) => tileNoise(px << o, py << o, seed + o * 17));
  return (u, v) => {
    let sum = 0;
    let amp = 0.5;
    let total = 0;
    for (let o = 0; o < octaves; o++) {
      sum += amp * layers[o](u, v);
      total += amp;
      amp *= 0.5;
    }
    return sum / total;
  };
}

/**
 * Leaves in clumps: one tilted dome per jittered cell, the highest one wins, so
 * they overlap like shingles and leave dark gaps. Has no direction of its own.
 */
function clumps(cells: number, seed: number): Field {
  // Per cell: where its dome stands (x, y), how it tilts (x, y), how tall it is.
  const domes = new Float64Array(cells * cells * 5);
  for (let y = 0, k = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++, k += 5) {
      domes[k] = 0.7 * hash(x, y, seed);
      domes[k + 1] = 0.7 * hash(x, y, seed + 1);
      domes[k + 2] = hash(x, y, seed + 2) - 0.5;
      domes[k + 3] = hash(x, y, seed + 3) - 0.5;
      domes[k + 4] = 0.6 + 0.4 * hash(x, y, seed + 4);
    }
  }
  return (u, v) => {
    const x = u * cells;
    const y = v * cells;
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    let top = 0;
    for (let j = -1; j <= 1; j++) {
      for (let i = -1; i <= 1; i++) {
        const k = (((yi + j + cells) % cells) * cells + ((xi + i + cells) % cells)) * 5;
        const dx = x - (xi + i + 0.15 + domes[k]);
        const dy = y - (yi + j + 0.15 + domes[k + 1]);
        const tilt = domes[k + 2] * dx + domes[k + 3] * dy;
        top = Math.max(top, domes[k + 4] + tilt * 0.6 - (dx * dx + dy * dy) * 0.9);
      }
    }
    return Math.min(1, top);
  };
}

/** Height 0..1 at a texel, periodic in both axes. Called once a layer. */
const HEIGHT: Record<DetailLayer, () => Field> = {
  soil: () => {
    const clods = fbm(6, 6, 11, 4);
    const grit = tileNoise(48, 48, 29);
    return (u, v) => {
      const g = grit(u, v);
      return clods(u, v) * 0.8 + g * g * 0.2;
    };
  },
  // Ridged noise: rock breaks along creases, it does not roll.
  stone: () => {
    const creases = fbm(4, 4, 41, 4);
    const grain = fbm(12, 12, 53, 3);
    return (u, v) => {
      const r = 1 - Math.abs(creases(u, v) * 2 - 1);
      return r * r * 0.65 + grain(u, v) * 0.35;
    };
  },
  // Grain runs along v, drawn out eight to one.
  wood: () => {
    const bend = tileNoise(3, 2, 67);
    const grain = fbm(32, 4, 71, 2);
    const boards = fbm(8, 3, 83, 2);
    return (u, v) => grain(u + bend(u, v) * 0.06, v) * 0.8 + boards(u, v) * 0.2;
  },
  cloth: () => {
    const slub = fbm(5, 5, 97, 3);
    return (u, v) => {
      const warp = Math.sin(u * Math.PI * 2 * 24);
      const weft = Math.sin(v * Math.PI * 2 * 24);
      const weave = 0.5 + 0.25 * (warp * warp - weft * weft) * Math.sign(warp * weft || 1);
      return weave * 0.5 + slub(u, v) * 0.5;
    };
  },
  smooth: () => fbm(10, 10, 113, 2),
  leaf: () => fbm(14, 6, 131, 3),
  crown: () => {
    const sprays = clumps(7, 167);
    const leaves = clumps(22, 181);
    return (u, v) => sprays(u, v) * 0.4 + leaves(u, v) * 0.6;
  },
  water: () => fbm(5, 5, 149, 3),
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

/** One layer's texels. Exported for the tests. */
export function buildDetailLayer(layer: DetailLayer, size = DETAIL_SIZE): Uint8Array {
  const heights = new Float32Array(size * size);
  const height = HEIGHT[layer]();
  let mean = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const h = height(x / size, y / size);
      heights[y * size + x] = h;
      mean += h;
    }
  }
  mean /= size * size;

  const swing = ROUGHNESS_SWING[layer];
  const out = new Uint8Array(size * size * 4);
  // Rounded and held to a byte by the array itself.
  const texels = new Uint8ClampedArray(out.buffer);
  // Central difference in height per tile, over a nominal eight features, so
  // the stored slope does not depend on the map's resolution.
  const perTexel = size / 2 / 8;
  for (let y = 0; y < size; y++) {
    const row = y * size;
    const above = ((y + size - 1) % size) * size;
    const below = ((y + 1) % size) * size;
    for (let x = 0; x < size; x++) {
      const i = (row + x) * 4;
      const dx = (heights[row + ((x + 1) % size)] - heights[row + ((x + size - 1) % size)]) * perTexel;
      const dy = (heights[below + x] - heights[above + x]) * perTexel;
      const h = heights[row + x] - mean;
      texels[i] = 127.5 + (dx / DETAIL_SLOPE_RANGE) * 127.5;
      texels[i + 1] = 127.5 + (dy / DETAIL_SLOPE_RANGE) * 127.5;
      // Worn high points are smoother than the dirt between them.
      texels[i + 2] = 127.5 - h * 2 * swing * 127.5;
      texels[i + 3] = 255 * Math.min(1, 1 + Math.min(0, h) * 1.6);
    }
  }
  return out;
}

export function createDetailTexture(anisotropy = 1): DataArrayTexture {
  const stride = DETAIL_SIZE * DETAIL_SIZE * 4;
  const data = new Uint8Array(stride * DETAIL_LAYERS.length);
  DETAIL_LAYERS.forEach((layer, i) => data.set(buildDetailLayer(layer), i * stride));
  const texture = new DataArrayTexture(data, DETAIL_SIZE, DETAIL_SIZE, DETAIL_LAYERS.length);
  texture.format = RGBAFormat;
  texture.type = UnsignedByteType;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = anisotropy;
  texture.needsUpdate = true;
  return texture;
}
