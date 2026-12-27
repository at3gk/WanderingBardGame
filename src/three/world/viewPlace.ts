/**
 * What a view looks at (M73, run 500).
 *
 * The stop looked up the same empty road every day. Now one large thing stands
 * on its skyline, a different one for each land: a windmill over a village, a
 * tall tower in a wood, a castle by the river. Each is told by its outline, by
 * somebody who may not read, on a screen as wide as a hand.
 *
 * This file says which and where; `viewPlaceGeometry.ts` says what shape.
 */
import { biomeAt, sampleRoad, terrainHeight, type DailyRoad } from '../../core/road';
import { mulberry32, subSeed } from '../../core/rng';

export type ViewPlaceKind = 'windmill' | 'tower' | 'castle';

const KIND_OF: Record<string, ViewPlaceKind> = { village: 'windmill', forest: 'tower', riverside: 'castle' };

export interface ViewPlace {
  kind: ViewPlaceKind;
  /** Metres along the road, for the chunk that holds it. */
  s: number;
  x: number;
  y: number;
  z: number;
  /** Turns its front (+Z) to whoever stands at the view. */
  rotation: number;
  scale: number;
  /** Ground nothing else may stand on. */
  radius: number;
}

/** Where it looks best from the bard: ahead, and to the open side of an upright phone. A tower stands back, to keep its top in the picture. */
export const VIEW_PLACE_AHEAD_M: Record<ViewPlaceKind, number> = { windmill: 52, tower: 60, castle: 52 };
const SIZE: Record<ViewPlaceKind, number> = { windmill: 0.9, tower: 0.84, castle: 1 };
export const VIEW_PLACE_RIGHT_M = 9;
/** Half as wide as the widest of them. */
export const VIEW_PLACE_HALF_M = 4.6;
const CLEAR_OF_LANE_M = 1.4;
const CLEAR_OF_STOP_M = 15;
const CLEAR_OF_HOUSE_M = 9;
/** More fall than this under it and one side would hang in the air. */
const MAX_FALL_M = 2.2;

/**
 * The place at each of a day's views. `wet` says where the river is. A view with
 * no good ground for one goes without: its birds are still there.
 */
export function viewPlaces(
  road: DailyRoad,
  wet: (x: number, z: number) => boolean,
  houses: ReadonlyArray<{ x: number; z: number }> = [],
): ViewPlace[] {
  return road.stops.flatMap((stop) => {
    if (stop.kind !== 'vista') return [];
    const eye = sampleRoad(road, stop.s);
    const sin = Math.sin(eye.heading);
    const cos = Math.cos(eye.heading);
    const rand = mulberry32(subSeed(road.seed, `view-place:${stop.id}`));
    const kind = KIND_OF[biomeAt(road, stop.s + VIEW_PLACE_AHEAD_M.castle)] ?? 'tower';
    const scale = SIZE[kind] * (0.95 + rand() * 0.15);
    // Which way each house is, seen from the view. A roof right behind a mill
    // makes one lump of the two.
    const roofs = houses
      .map(({ x, z }) => ({ ahead: (x - eye.x) * sin + (z - eye.s) * cos, right: (z - eye.s) * sin - (x - eye.x) * cos }))
      .filter(({ ahead }) => ahead > 30 && ahead < 140);
    // A few metres either way, so that two mills are not one mill.
    const wantAhead = VIEW_PLACE_AHEAD_M[kind] + (rand() - 0.5) * 8;
    const wantRight = VIEW_PLACE_RIGHT_M + (rand() - 0.5) * 2;
    let best: ViewPlace | null = null;
    let bestCost = Infinity;
    for (let ahead = 40; ahead <= 76; ahead += 3) {
      for (let right = -5; right <= 15; right += 1) {
        // The edges of an upright phone's picture. The left is for a road that bends right.
        if (right > ahead * 0.21 || right < ahead * -0.07) continue;
        const hidden = roofs.filter((roof) => Math.abs(roof.right / roof.ahead - right / ahead) < 4 / roof.ahead + 3 / ahead).length;
        const cost = Math.abs(ahead - wantAhead) * 0.12 + Math.abs(right - wantRight) + hidden * 5;
        if (cost >= bestCost) continue;
        const x = eye.x + sin * ahead - cos * right;
        const z = eye.s + cos * ahead + sin * right;
        if (z > road.lengthM - 30) continue;
        if (houses.some((house) => Math.hypot(house.x - x, house.z - z) < CLEAR_OF_HOUSE_M)) continue;
        const y = ground(road, x, z, wet);
        if (y === null) continue;
        bestCost = cost;
        best = {
          kind,
          s: z, x, y, z, scale,
          rotation: Math.atan2(eye.x - x, eye.s - z),
          radius: VIEW_PLACE_HALF_M + 3,
        };
      }
    }
    return best ? [best] : [];
  });
}

/** The lowest ground under it, or null where it cannot stand. */
function ground(road: DailyRoad, x: number, z: number, wet: (x: number, z: number) => boolean): number | null {
  for (const stop of road.stops) {
    if (Math.hypot(x - sampleRoad(road, stop.s).x, z - stop.s) < CLEAR_OF_STOP_M) return null;
  }
  for (let dz = -VIEW_PLACE_HALF_M; dz <= VIEW_PLACE_HALF_M; dz += VIEW_PLACE_HALF_M) {
    const lane = sampleRoad(road, z + dz);
    if (Math.abs(x - lane.x) * Math.cos(lane.heading) < VIEW_PLACE_HALF_M + CLEAR_OF_LANE_M) return null;
  }
  let low = Infinity;
  let high = -Infinity;
  for (const [dx, dz] of [[0, 0], [-3, -3], [3, -3], [-3, 3], [3, 3]]) {
    if (wet(x + dx, z + dz)) return null;
    const y = terrainHeight(road, x + dx, z + dz);
    low = Math.min(low, y);
    high = Math.max(high, y);
  }
  return high - low > MAX_FALL_M ? null : low;
}
