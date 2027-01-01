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
export const DETAIL_LAYERS = ['soil', 'stone', 'wood', 'cloth', 'smooth', 'leaf', 'crown', 'water'] as const;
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
  /**
   * Which of its own axes a piece lying down is long on. The grain is drawn for upright
   * things: on a board's top it ran across the board, and read as fur (M224).
   */
  lies?: 'x' | 'z';
}

export type SurfaceName =
  | 'soil'
  | 'stone'
  | 'wood'
  | 'bark'
  | 'varnish'
  | 'cloth'
  | 'leather'
  | 'fur'
  | 'skin'
  | 'foliage'
  | 'canopy'
  | 'frond'
  | 'metal'
  | 'iron'
  | 'glass'
  | 'vapour'
  | 'water'
  | 'plank'
  | 'rail'
  | 'felled';

export const SURFACES: Record<SurfaceName, SurfaceSpec> = {
  soil: { roughness: 0.9, metalness: 0, f0: 0.02, detail: 'soil', detailScale: 0.9, relief: 0.14 },
  stone: { roughness: 0.78, metalness: 0, f0: 0.04, detail: 'stone', detailScale: 0.9, relief: 0.32 },
  wood: { roughness: 0.72, metalness: 0, f0: 0.04, detail: 'wood', detailScale: 1.4, relief: 0.32 },
  // The same grain opened up into furrows a finger wide, and no polish.
  bark: { roughness: 0.9, metalness: 0, f0: 0.025, detail: 'wood', detailScale: 0.55, relief: 0.5 },
  // A luthier's finish: the lute is the one polished thing on the road.
  varnish: { roughness: 0.32, metalness: 0, f0: 0.05, detail: 'wood', detailScale: 3, relief: 0.12 },
  cloth: { roughness: 0.88, metalness: 0, f0: 0.035, detail: 'cloth', detailScale: 5, relief: 0.3 },
  leather: { roughness: 0.55, metalness: 0, f0: 0.04, detail: 'smooth', detailScale: 5, relief: 0.2 },
  fur: { roughness: 0.82, metalness: 0, f0: 0.04, detail: 'leaf', detailScale: 5, relief: 0.3 },
  skin: { roughness: 0.55, metalness: 0, f0: 0.028, detail: 'smooth', detailScale: 4, relief: 0.08 },
  foliage: { roughness: 0.68, metalness: 0, f0: 0.025, detail: 'leaf', detailScale: 0.7, relief: 0.12 },
  // A crown is clumps of leaves, not one leaf: 'foliage' is drawn out along the
  // blade for grass, and on a dome that streak reads as planking.
  canopy: { roughness: 0.7, metalness: 0, f0: 0.025, detail: 'crown', detailScale: 0.7, relief: 0.28 },
  // A willow's curtain does hang in strands, much finer than a grass blade.
  frond: { roughness: 0.68, metalness: 0, f0: 0.025, detail: 'leaf', detailScale: 2.2, relief: 0.3 },
  metal: { roughness: 0.3, metalness: 1, f0: 0.04, detail: 'smooth', detailScale: 6, relief: 0.08 },
  // A smith's black iron: a metal, but nobody has polished it.
  iron: { roughness: 0.55, metalness: 1, f0: 0.04, detail: 'smooth', detailScale: 6, relief: 0.2 },
  glass: { roughness: 0.14, metalness: 0, f0: 0.05, detail: 'smooth', detailScale: 2, relief: 0.04 },
  // Smoke has no surface, so it gets no highlight and no relief.
  vapour: { roughness: 1, metalness: 0, f0: 0, detail: 'smooth', detailScale: 1, relief: 0 },
  water: { roughness: 0.07, metalness: 0, f0: 0.02, detail: 'water', detailScale: 0.32, relief: 0.2 },
  // Wood lying across the lane, and along it.
  plank: { roughness: 0.72, metalness: 0, f0: 0.04, detail: 'wood', detailScale: 1.4, relief: 0.32, lies: 'x' },
  rail: { roughness: 0.72, metalness: 0, f0: 0.04, detail: 'wood', detailScale: 1.4, relief: 0.32, lies: 'z' },
  // A trunk on its side.
  felled: { roughness: 0.9, metalness: 0, f0: 0.025, detail: 'wood', detailScale: 0.55, relief: 0.5, lies: 'x' },
};

/**
 * The order `aMatter` counts in. A mesh merged from several materials (a trunk
 * and its crown, a post and its iron) says per vertex which row it is made of:
 * the row's place here plus one, with 0 left to mean "the material's own".
 */
export const SURFACE_NAMES = Object.keys(SURFACES) as SurfaceName[];

export function matterId(surface: SurfaceName): number {
  return SURFACE_NAMES.indexOf(surface) + 1;
}
