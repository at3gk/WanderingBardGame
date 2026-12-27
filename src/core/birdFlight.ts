/**
 * How a bird leaves (ROADMAP M91, run 520). Until then an owl, a nightingale and a
 * kingfisher slid backwards off the picture with their feet together: they had no
 * wings, and the camera had turned to the road before they were a stone's throw off.
 *
 * So they go where the camera is about to look: up off the post, in to the side of
 * the road ahead of the bard, and away over the fields again. Not across it: the
 * walk's camera has the road left of the middle, and there a bird was in the corner.
 * It is over before the tune's first note is at the line.
 *
 * Places are metres along the road, to its right, and above the ground.
 * Pure: no DOM, no audio, no Three.js.
 */

export type FlyingBird = 'owl' | 'nightingale' | 'kingfisher';

interface Wing {
  /** Its speed once it is going, m/s. */
  speed: number;
  /** How high over the road it goes, above the height of its post. */
  height: number;
  /** Climb once it is over the roadside, m/s. */
  climb: number;
}

export const FLIGHTS: Record<FlyingBird, Wing> = {
  // Slow and broad.
  owl: { speed: 7.5, height: 1, climb: 0.25 },
  nightingale: { speed: 8.5, height: 1.3, climb: 1.1 },
  // "Like a thrown stone": low, flat, and gone first.
  kingfisher: { speed: 13, height: 0.7, climb: 0 },
};

/** Up first, and on by degrees: any faster and it is off the left of the frame before the camera has turned. */
const PUSH_SEC = 1.5;
/** Seconds from the post to the roadside. */
const IN_SEC = 2.4;
/** How far from the middle of the road that is. */
const ROADSIDE_M = 1.8;
/** From then on it bends away from the road, m/s². */
const BEND = 1.6;
/** Out of sight by now, off the side of the frame or too small to see. */
export const FLOWN_SEC = 8;

const smooth = (x: number): number => x * x * (3 - 2 * x);

/**
 * Where it is `sec` after it left a post `right` metres to the right of the road:
 * how far on, how far to the right, how far up from where it sat.
 */
export function flightAt(bird: FlyingBird, right: number, sec: number): { on: number; right: number; up: number } {
  const t = Math.max(0, sec);
  const wing = FLIGHTS[bird];
  const side = right < 0 ? -1 : 1;
  const after = Math.max(0, t - IN_SEC);
  return {
    on: wing.speed * (t - PUSH_SEC * (1 - Math.exp(-t / PUSH_SEC))),
    right: right + (side * ROADSIDE_M - right) * smooth(Math.min(1, t / IN_SEC)) + side * 0.5 * BEND * after * after,
    up: wing.height * smooth(Math.min(1, t / 0.9)) + wing.climb * after,
  };
}
