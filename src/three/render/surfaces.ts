/**
 * What things are made of (the physically based half of the material).
 *
 * One row per real-world material: how rough it is, whether it is a metal,
 * how strongly its detail map perturbs the normal, and which layer of the
 * detail array (detailMaps.ts) it reads. Call sites name a surface; nothing
 * outside this table picks its own roughness, for the same reason nothing in
 * the world picks its own light colour.
 *
 * Pure data, no three import, so the energy rules are testable headlessly.
 */

/** Layers of the detail texture array, in upload order. */
export const DETAIL_LAYERS = ['soil', 'stone', 'wood', 'cloth', 'smooth', 'leaf', 'water'] as const;
export type DetailLayer = (typeof DETAIL_LAYERS)[number];

export interface SurfaceSpec {
  /** Perceptual roughness, 0 mirror .. 1 chalk. */
  roughness: number;
  metalness: number;
  /** Reflectance at normal incidence for the dielectric part. */
  f0: number;
  detail: DetailLayer;
  /** Repeats of the detail map per metre. */
  detailScale: number;
  /** Height of the detail relief; 0 leaves the geometric normal alone. */
  relief: number;
}

export type SurfaceName =
  | 'soil'
  | 'stone'
  | 'wood'
  | 'varnish'
  | 'cloth'
  | 'fur'
  | 'skin'
  | 'foliage'
  | 'metal'
  | 'glass'
  | 'vapour'
  | 'water';

export const SURFACES: Record<SurfaceName, SurfaceSpec> = {
  soil: { roughness: 0.9, metalness: 0, f0: 0.02, detail: 'soil', detailScale: 0.9, relief: 0.14 },
  stone: { roughness: 0.78, metalness: 0, f0: 0.04, detail: 'stone', detailScale: 0.9, relief: 0.32 },
  wood: { roughness: 0.72, metalness: 0, f0: 0.04, detail: 'wood', detailScale: 1.4, relief: 0.32 },
  // A luthier's finish: the lute is the one polished thing on the road.
  varnish: { roughness: 0.32, metalness: 0, f0: 0.05, detail: 'wood', detailScale: 3, relief: 0.12 },
  cloth: { roughness: 0.88, metalness: 0, f0: 0.035, detail: 'cloth', detailScale: 5, relief: 0.3 },
  fur: { roughness: 0.82, metalness: 0, f0: 0.04, detail: 'leaf', detailScale: 5, relief: 0.3 },
  skin: { roughness: 0.55, metalness: 0, f0: 0.028, detail: 'smooth', detailScale: 4, relief: 0.08 },
  foliage: { roughness: 0.68, metalness: 0, f0: 0.025, detail: 'leaf', detailScale: 0.7, relief: 0.12 },
  metal: { roughness: 0.3, metalness: 1, f0: 0.04, detail: 'smooth', detailScale: 6, relief: 0.08 },
  glass: { roughness: 0.14, metalness: 0, f0: 0.05, detail: 'smooth', detailScale: 2, relief: 0.04 },
  // Smoke has no surface, so it gets no highlight and no relief.
  vapour: { roughness: 1, metalness: 0, f0: 0, detail: 'smooth', detailScale: 1, relief: 0 },
  water: { roughness: 0.07, metalness: 0, f0: 0.02, detail: 'water', detailScale: 0.32, relief: 0.2 },
};
