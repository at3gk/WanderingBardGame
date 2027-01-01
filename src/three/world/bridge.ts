/**
 * Where the river goes under the lane (M125, run 554).
 *
 * The river ran beside the road, twenty metres off. An upright phone sees ten
 * degrees either side, so a new player walked the whole riverside and saw at
 * most a quarter of one percent of a picture of it. Now it passes from one side of
 * the lane to the other, once a road, under a plank bridge.
 *
 * The planks lie on the lane's own height (`terrainHeight`): the bard, the camera
 * and everybody met walk on them without knowing. Only the drawn ground is cut.
 */
import { type BufferGeometry, MathUtils } from 'three';
import { mulberry32, subSeed } from '../../core/rng';
import { biomeAt, sampleRoad, terrainHeight, type DailyRoad, type RoadStop } from '../../core/road';
import type { SurfaceName } from '../render/surfaces';
import { box, made, mergeGeometries, paint, rotateY, translateXZ, translateY } from './geometry';

/** Half the planks' length along the lane. The ground is whole again before their end. */
export const BRIDGE_HALF_M = 8.6;
/** Half their width. Any more, and an upright phone sees planks where the water is. */
export const BRIDGE_HALF_WIDTH_M = 2.15;
/** The water under it, below the lane. */
export const BRIDGE_CLEAR_M = 1.05;
/** From here to a stop. People, camp and a view's open ground all fit in less. */
export const BRIDGE_FROM_STOP_M = 32;
/** The river is leaving any nearer than this to its land's end, and somebody may be met at its start. */
const FROM_BAND_EDGE_M = 45;
/** Not in the first seconds: the opening draws no water. */
const FROM_START_M = 55;

/** Whoever is met on the river's own land, at its first metre too. */
export function meetingsByRiver(road: DailyRoad): RoadStop[] {
  return road.stops.filter((stop) => (stop.kind === 'encounter' || stop.kind === 'crossroads') && biomeAt(road, stop.s) === 'riverside');
}

/**
 * Metres along the road, or null where no riverside has room for one. The first that
 * has, and early in it, but not between two meetings if it can be elsewhere: the
 * river changes sides there, and is behind only one of them.
 */
export function bridgeAt(road: DailyRoad): number | null {
  const met = meetingsByRiver(road);
  let first: number | null = null;
  for (const band of road.bands) {
    if (band.biomeId !== 'riverside') continue;
    const from = Math.max(band.startS + FROM_BAND_EDGE_M, FROM_START_M);
    for (let s = Math.ceil(from); s <= band.endS - FROM_BAND_EDGE_M; s++) {
      if (road.stops.every((stop) => Math.abs(stop.s - s) >= BRIDGE_FROM_STOP_M)) {
        first ??= s;
        if (met.every((stop) => stop.s < s) || met.every((stop) => stop.s > s)) return s;
      }
    }
  }
  return first;
}

/**
 * Which side of the lane the river keeps to before its bridge (1 is his left).
 *
 * At a meeting the picture turns to his right (`MEETING_BEARING`), so the water has
 * to be there, or a heron in the shallows stands in a dry field. The first meeting
 * on the river's land decides. With none there it is chance, once a road.
 */
export function riverSideAt(road: DailyRoad, bridge = bridgeAt(road)): -1 | 1 {
  const stop = meetingsByRiver(road)[0];
  if (stop) return bridge !== null && stop.s > bridge ? 1 : -1;
  return mulberry32(subSeed(road.seed, 'river/side'))() < 0.5 ? -1 : 1;
}

/**
 * How far from the lane's middle there is something to stand on: between the
 * rails on the bridge (`off` is metres from its middle), and more the farther from it.
 */
export function laneRoom(off: number): number {
  return BRIDGE_HALF_WIDTH_M - 0.3 + Math.max(0, Math.abs(off) - BRIDGE_HALF_M - 0.5) * 0.25;
}

/** The river beside the lane, as a share of the river under it. */
const HEARD_BESIDE = 0.42;

/**
 * How loud the river is, 0..1, `off` metres from the bridge's middle. `strength` is how
 * much river there is here, so it is heard arriving as it is seen arriving.
 */
export function riverHeard(strength: number, off: number): number {
  const near = 1 - MathUtils.smoothstep(Math.abs(off), 5, 45);
  return strength * (HEARD_BESIDE + (1 - HEARD_BESIDE) * near);
}

/** Is there wood under him? */
export function onPlanks(off: number): boolean {
  return Math.abs(off) <= BRIDGE_HALF_M;
}

const PLANK_M = 0.46;
const POST_EVERY_M = 2.15;
const RAIL_M = 0.86;

/** In world directions, about the lane's middle at `at`. */
export function bridgeGeometry(road: DailyRoad, at: number): BufferGeometry {
  const rand = mulberry32(subSeed(road.seed, 'bridge'));
  const middle = sampleRoad(road, at);
  const parts: BufferGeometry[] = [];
  /** Stands a part at `s` along and `u` across the lane, `up` from its surface. */
  const put = (part: BufferGeometry, s: number, u: number, up: number, hex: number, jitter = 0.08, grain: SurfaceName = 'wood'): void => {
    const { x, heading } = sampleRoad(road, s);
    // Laid to the lane's slope, or every plank on a hill is a step.
    const slope = terrainHeight(road, sampleRoad(road, s + 0.5).x, s + 0.5) - terrainHeight(road, sampleRoad(road, s - 0.5).x, s - 0.5);
    const { position } = part.attributes;
    for (let i = 0; i < position.count; i++) position.setY(i, position.getY(i) + position.getZ(i) * slope);
    rotateY(part, heading);
    const px = x + Math.cos(heading) * u;
    const pz = s - Math.sin(heading) * u;
    translateXZ(part, px - middle.x, pz - at);
    translateY(part, terrainHeight(road, x, s) - middle.y + up);
    parts.push(made(grain, paint(part, hex, jitter, rand)));
  };

  const planks = Math.round((BRIDGE_HALF_M * 2) / PLANK_M);
  for (let i = 0; i < planks; i++) {
    const s = at - BRIDGE_HALF_M + (i + 0.5) * PLANK_M;
    // Ends a little uneven, and a shade apart: that is what says planks from above.
    const width = BRIDGE_HALF_WIDTH_M * 2 + rand() * 0.22;
    put(box(width, 0.1, PLANK_M - 0.05), s, (rand() - 0.5) * 0.1, -0.09, i % 3 === 1 ? 0x6f4e33 : 0x7f5b3b, 0.1, 'plank');
  }
  const spans = Math.round((BRIDGE_HALF_M * 2) / POST_EVERY_M);
  for (const side of [-1, 1]) {
    const u = side * (BRIDGE_HALF_WIDTH_M - 0.1);
    for (let i = 0; i <= spans; i++) {
      const s = at + BRIDGE_HALF_M * ((i / spans) * 2 - 1);
      // Down through the planks and into the bed.
      put(box(0.2, RAIL_M + 3, 0.2), s, u, -3, 0x5f432c);
    }
    const long = (BRIDGE_HALF_M * 2) / spans + 0.06;
    for (let i = 0; i < spans; i++) {
      const s = at + BRIDGE_HALF_M * (((i + 0.5) / spans) * 2 - 1);
      put(box(0.15, 0.13, long), s, u, RAIL_M - 0.06, 0x94704a, 0.08, 'rail');
      put(box(0.24, 0.34, long), s, side * (BRIDGE_HALF_WIDTH_M - 0.35), -0.42, 0x523823, 0.08, 'rail');
    }
  }
  const merged = mergeGeometries(parts);
  merged.computeVertexNormals();
  return merged;
}
