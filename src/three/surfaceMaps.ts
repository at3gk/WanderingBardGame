/**
 * Normal, roughness and cavity maps for every surface in the world.
 *
 * Baked at boot from tileable noise, not loaded: the assets rule is
 * procedural-or-CC0 and the bundle is a pillar, and eight 128px layers of
 * downloaded PBR maps would cost more than the whole game. They live in one
 * texture array, so a material picks a layer instead of binding its own maps
 * and every surface in the frame shares one sampler.
 *
 * A baked map does one thing the shader's own world-space noise cannot: it
 * has mipmaps. That is why fine relief can exist at all here. The same detail
 * written as per-fragment noise crawls as soon as the bard walks (the notes
 * beside SHADOW_FRAY in painterly.ts record it happening).
 *
 * Texel layout: R,G = height gradient along u and v (0.5 is flat), B =
 * roughness, A = cavity (1 open, lower in the pits).
 *
 * The maths is pure and tested; `createSurfaceMaps` is the only GPU half.
 */

import {
  DataArrayTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  RGBAFormat,
  UnsignedByteType,
} from 'three';

/** Array order. The index is what the shader receives. */
export const SURFACES = [
  'earth',
  'stone',
  'wood',
  'cloth',
  'leaf',
  'metal',
  'skin',
  'water',
] as const;
export type SurfaceKind = (typeof SURFACES)[number];

export const SURFACE_SIZE = 128;

export interface SurfaceSpec {
  /** Mean perceptual roughness, and how far the map swings around it. */
  roughness: number;
  roughnessSwing: number;
  /** Relief: scales the baked gradient into a normal tilt. */
  bump: number;
  /** Metres of world one tile covers. */
  tileM: number;
  metalness: number;
  /**
   * How much of the highlight gets out. 1 for a clean surface; far less for
   * foliage, where the neighbouring blades stand in most of the light a
   * smooth sheet of the same leaf would throw back.
   */
  specular: number;
}

/**
 * Measured-material ballpark figures. Dielectrics all share F0 = 0.04; only
 * `metal` is a conductor, and it is only partly one because the camp's kettle
 * and lantern caps are soot-blackened iron rather than polished plate.
 */
export const SURFACE_SPECS: Record<SurfaceKind, SurfaceSpec> = {
  earth: { roughness: 0.9, roughnessSwing: 0.16, bump: 0.55, tileM: 1.5, metalness: 0, specular: 0.55 },
  stone: { roughness: 0.78, roughnessSwing: 0.22, bump: 0.6, tileM: 1.5, metalness: 0, specular: 0.8 },
  wood: { roughness: 0.62, roughnessSwing: 0.24, bump: 0.4, tileM: 0.8, metalness: 0, specular: 1 },
  cloth: { roughness: 0.88, roughnessSwing: 0.1, bump: 0.35, tileM: 0.22, metalness: 0, specular: 0.5 },
  leaf: { roughness: 0.66, roughnessSwing: 0.2, bump: 0.2, tileM: 1.1, metalness: 0, specular: 0.22 },
  metal: { roughness: 0.38, roughnessSwing: 0.26, bump: 0.2, tileM: 0.4, metalness: 0.75, specular: 1 },
  skin: { roughness: 0.55, roughnessSwing: 0.1, bump: 0.14, tileM: 0.3, metalness: 0, specular: 0.8 },
  water: { roughness: 0.07, roughnessSwing: 0.04, bump: 0.16, tileM: 3.4, metalness: 0, specular: 1 },
};

function hash(x: number, y: number, seed: number): number {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

/** Value noise that repeats every `cx` × `cy` cells, so a tile has no seam. */
function tileNoise(u: number, v: number, cx: number, cy: number, seed: number): number {
  const x = u * cx;
  const y = v * cy;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  let fx = x - ix;
  let fy = y - iy;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  const x0 = ((ix % cx) + cx) % cx;
  const y0 = ((iy % cy) + cy) % cy;
  const x1 = (x0 + 1) % cx;
  const y1 = (y0 + 1) % cy;
  const a = hash(x0, y0, seed);
  const b = hash(x1, y0, seed);
  const c = hash(x0, y1, seed);
  const d = hash(x1, y1, seed);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

/** Height 0..1 of a surface at a point in its unit tile. */
export function surfaceHeight(kind: SurfaceKind, u: number, v: number): number {
  const n = (cx: number, cy: number, seed: number) => tileNoise(u, v, cx, cy, seed);
  switch (kind) {
    case 'earth': {
      // Packed soil with pebbles pressed into it.
      const pebble = Math.max(0, n(15, 15, 3) - 0.62) * 2.2;
      return n(5, 5, 1) * 0.4 + n(24, 24, 2) * 0.25 + pebble * 0.35;
    }
    case 'stone': {
      // Ridged noise: chipped planes meeting in creases.
      const ridge = 1 - Math.abs(n(6, 6, 11) * 2 - 1);
      return ridge * 0.55 + n(13, 13, 12) * 0.3 + n(34, 34, 13) * 0.15;
    }
    case 'wood': {
      // Grain runs along v, pulled off straight by a slow wander.
      const wander = n(3, 2, 21) * 1.4;
      const rings = 0.5 + 0.5 * Math.sin((u * 9 + wander) * Math.PI * 2);
      return rings * 0.5 + n(42, 3, 22) * 0.5;
    }
    case 'cloth': {
      // A plain weave: warp over weft, alternating.
      const wu = Math.sin(u * 16 * Math.PI * 2);
      const wv = Math.sin(v * 16 * Math.PI * 2);
      const over = Math.sin(u * 8 * Math.PI * 2) * Math.sin(v * 8 * Math.PI * 2) > 0;
      return 0.5 + 0.32 * (over ? wu : wv) + (n(20, 20, 31) - 0.5) * 0.3;
    }
    case 'leaf':
      return n(7, 7, 41) * 0.6 + n(20, 20, 42) * 0.4;
    case 'metal':
      // Hammered, with fine drawn scratches along one axis.
      return n(9, 9, 51) * 0.65 + n(4, 60, 52) * 0.35;
    case 'skin':
      return n(12, 12, 61) * 0.5 + n(36, 36, 62) * 0.5;
    case 'water':
      return n(4, 5, 71) * 0.6 + n(9, 8, 72) * 0.3 + n(19, 21, 73) * 0.1;
  }
}

const clampByte = (x: number): number => Math.max(0, Math.min(255, Math.round(x)));

/** How steep a gradient the 8-bit channels can hold, in height per tile. */
export const GRADIENT_RANGE = 24;

/** Bake one surface into RGBA bytes. */
export function bakeSurface(kind: SurfaceKind, size = SURFACE_SIZE): Uint8Array {
  const spec = SURFACE_SPECS[kind];
  const heights = new Float32Array(size * size);
  let mean = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const h = surfaceHeight(kind, x / size, y / size);
      heights[y * size + x] = h;
      mean += h;
    }
  }
  mean /= size * size;

  const at = (x: number, y: number) =>
    heights[((y + size) % size) * size + ((x + size) % size)];
  const out = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const du = ((at(x + 1, y) - at(x - 1, y)) * size) / 2;
      const dv = ((at(x, y + 1) - at(x, y - 1)) * size) / 2;
      const rel = at(x, y) - mean;
      out[i] = clampByte(127.5 + (du / GRADIENT_RANGE) * 127.5);
      out[i + 1] = clampByte(127.5 + (dv / GRADIENT_RANGE) * 127.5);
      // Raised, worn places are smoother; pits hold dust and are rougher.
      out[i + 2] = clampByte((spec.roughness - rel * spec.roughnessSwing * 2) * 255);
      out[i + 3] = clampByte((1 + Math.min(0, rel) * 0.9) * 255);
    }
  }
  return out;
}

/** All eight surfaces as one mipmapped texture array. */
export function createSurfaceMaps(): DataArrayTexture {
  const layer = SURFACE_SIZE * SURFACE_SIZE * 4;
  const data = new Uint8Array(layer * SURFACES.length);
  SURFACES.forEach((kind, i) => data.set(bakeSurface(kind), i * layer));
  const texture = new DataArrayTexture(data, SURFACE_SIZE, SURFACE_SIZE, SURFACES.length);
  texture.format = RGBAFormat;
  texture.type = UnsignedByteType;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.generateMipmaps = true;
  // Anisotropy is the quality tier's to set; see App.ts.
  texture.needsUpdate = true;
  return texture;
}
