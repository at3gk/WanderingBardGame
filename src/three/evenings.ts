/**
 * What kind of evening a road ends in (M182, run 603).
 *
 * The mornings differ (`mornings.ts`), but every road went down into the same
 * orange and the same magenta, and the fire is where a day is looked at longest.
 * There are four evenings, taken in turn by the fires behind him, so that no two
 * days running end alike and nobody misses one by staying away. The first road
 * keeps the sunset it always had. (Four against the five mornings: twenty days
 * before one comes back whole.)
 *
 * Each stands in for the `golden hour` and `dusk` keys of `sky.ts`. The sun, the
 * stars and the light's strength stay as they were: shadows, the fire's glow and
 * the staff are measured for them. Pure.
 */

import type { Phase } from '../core/journey';

export interface EveningLight {
  zenith: number;
  horizon: number;
  sun: number;
  bounce: number;
  fog: number;
  cloudiness: number;
  /** How near the haze comes: 1 is a clear day's reach, less is mist. */
  reach: number;
}

export interface Evening {
  name: string;
  golden: EveningLight;
  dusk: EveningLight;
}

/** The first is `null`: orange, then magenta, the keys as they stand. */
export const EVENINGS: readonly (Evening | null)[] = [
  null,
  {
    name: 'clear, then blue',
    golden: { zenith: 0x64a6da, horizon: 0xf6dccb, sun: 0xffc096, bounce: 0x86704e, fog: 0xd9c8c0, cloudiness: 0.16, reach: 1.1 },
    dusk: { zenith: 0x24487c, horizon: 0x7fb0bc, sun: 0xd49c90, bounce: 0x544858, fog: 0x64889c, cloudiness: 0.16, reach: 1.1 },
  },
  {
    name: 'red sky',
    golden: { zenith: 0x7c82bc, horizon: 0xffa8a0, sun: 0xffa88c, bounce: 0x806454, fog: 0xd4a4a8, cloudiness: 0.68, reach: 1 },
    dusk: { zenith: 0x3a3560, horizon: 0xb8604c, sun: 0xc88878, bounce: 0x4c404c, fog: 0x846670, cloudiness: 0.62, reach: 1 },
  },
  {
    name: 'haze',
    golden: { zenith: 0x9cacc8, horizon: 0xdcd2da, sun: 0xf0c8b4, bounce: 0x7c7068, fog: 0xc6c0cc, cloudiness: 0.74, reach: 0.5 },
    dusk: { zenith: 0x46527a, horizon: 0x8c90b8, sun: 0xd09a94, bounce: 0x564a5c, fog: 0x767c9c, cloudiness: 0.7, reach: 0.55 },
  },
];

/**
 * The evening of the day he is on. A fire counts as soon as he sits at it, and the
 * road by moonlight sets out from the same dusk, so both are counted back to the
 * fires this day began with: the sky must not turn as he sits down or gets up.
 */
export function eveningOf(state: { campfires: number; legIndex: number; phase: Phase }): Evening | null {
  const begun = state.campfires - state.legIndex - (state.phase === 'resting' ? 1 : 0);
  if (!Number.isFinite(begun)) return null;
  return EVENINGS[Math.max(0, Math.floor(begun)) % EVENINGS.length] ?? null;
}
