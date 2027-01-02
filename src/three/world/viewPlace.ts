/**
 * What a view looks at (M73, run 500).
 *
 * The stop looked up the same empty road every day. Now one large thing stands
 * on its skyline: a windmill, a castle, a gate with a great bell, a tower, old
 * arches. Each is told by its outline, by somebody who may not read, on a
 * screen as wide as a hand.
 *
 * They take turns by the leg (M173, run 597). They used to go by the land, and
 * one view in three was the last walk's again.
 *
 * This file says which and where; `viewPlaceGeometry.ts` says what shape.
 */
import { sampleRoad, terrainHeight, type DailyRoad } from '../../core/road';
import { mulberry32, subSeed } from '../../core/rng';

export type ViewPlaceKind = 'windmill' | 'castle' | 'belfry' | 'tower' | 'arches';

/** In the order they are met. The first two that move with the notes are both in the first three walks. */
export const VIEW_PLACE_ORDER: readonly ViewPlaceKind[] = ['windmill', 'castle', 'belfry', 'tower', 'arches'];

/** What stands at the view after this many fires. */
export function viewPlaceOfLeg(campfires: number): ViewPlaceKind {
  return VIEW_PLACE_ORDER[Math.max(0, Math.floor(campfires)) % VIEW_PLACE_ORDER.length];
}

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
export const VIEW_PLACE_AHEAD_M: Record<ViewPlaceKind, number> = { windmill: 52, castle: 52, belfry: 50, tower: 60, arches: 52 };
const SIZE: Record<ViewPlaceKind, number> = { windmill: 0.9, castle: 1, belfry: 1, tower: 0.84, arches: 1 };
export const VIEW_PLACE_RIGHT_M = 9;
/** Half as wide as the widest of them. */
export const VIEW_PLACE_HALF_M = 4.6;
/** It has an opening, and a house in that is neither one thing nor the other. */
export function isSeenThrough(kind: ViewPlaceKind): boolean {
  return kind === 'belfry' || kind === 'arches';
}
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
  kind: ViewPlaceKind = 'windmill',
): ViewPlace[] {
  return road.stops.flatMap((stop) => {
    if (stop.kind !== 'vista') return [];
    const eye = sampleRoad(road, stop.s);
    const sin = Math.sin(eye.heading);
    const cos = Math.cos(eye.heading);
    const rand = mulberry32(subSeed(road.seed, `view-place:${stop.id}`));
    const scale = SIZE[kind] * (0.95 + rand() * 0.15);
    // Which way each house is, seen from the view. A roof right behind a mill
    // makes one lump of the two.
    const roofs = houses
      .map(({ x, z }) => ({ ahead: (x - eye.x) * sin + (z - eye.s) * cos, right: (z - eye.s) * sin - (x - eye.x) * cos }))
      .filter(({ ahead }) => ahead > 30 && ahead < 140);
    // A few metres either way, so that two mills are not one mill.
    const wantAhead = VIEW_PLACE_AHEAD_M[kind] + (rand() - 0.5) * 8;
    const wantRight = VIEW_PLACE_RIGHT_M + (rand() - 0.5) * 2;
    const seenThrough = isSeenThrough(kind);
    let best: ViewPlace | null = null;
    let bestCost = Infinity;
    for (let ahead = 40; ahead <= 76; ahead += 3) {
      for (let right = -5; right <= 15; right += 1) {
        // The edges of an upright phone's picture. The left is for a road that bends right.
        if (right > ahead * 0.21 || right < ahead * -0.07) continue;
        const hidden = roofs.filter((roof) => Math.abs(roof.right / roof.ahead - right / ahead) < 4 / roof.ahead + 3 / ahead).length;
        const cost = Math.abs(ahead - wantAhead) * 0.12 + Math.abs(right - wantRight) + hidden * (seenThrough ? 12 : 5);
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

/** It is in the picture from this far off. */
const SEEN_FROM_M = 80;

/** Which side of the way ahead the building is on, from `s`, or null with none ahead (M236). */
export function viewSide(road: DailyRoad, places: readonly ViewPlace[], s: number): 'left' | 'right' | null {
  const place = places.find((each) => each.s > s && each.s - s < SEEN_FROM_M);
  if (!place) return null;
  const eye = sampleRoad(road, s);
  return (place.z - eye.s) * Math.sin(eye.heading) - (place.x - eye.x) * Math.cos(eye.heading) < 0 ? 'left' : 'right';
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
