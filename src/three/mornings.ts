/**
 * What kind of morning a road opens on (M181, run 602).
 *
 * The bard stands in a leg's first picture till the first note is tapped, and
 * until then every road's was the same pink dawn: seven days running, one sky.
 * There are five now, taken in turn by the fires behind him, so no morning looks
 * like the one before it, nobody misses one by staying away, and the first road
 * has the pink it always had. (Five against the busk's four companies: the two
 * don't come round together.)
 *
 * Each stands in for the `dawn` key of `sky.ts` alone, so it is gone by itself
 * as the day reaches `morning`. The sun stays where it was: the lane's ruts and
 * every shadow are measured for its height. Pure.
 */

export interface Morning {
  name: string;
  zenith: number;
  horizon: number;
  sun: number;
  bounce: number;
  fog: number;
  exposure: number;
  cloudiness: number;
  /** How near the haze comes: 1 is a clear day's reach, less is mist. */
  reach: number;
}

/** The pink one is `null`: the `dawn` key as it stands. */
export const MORNINGS: readonly (Morning | null)[] = [
  null,
  {
    name: 'clear blue',
    zenith: 0x6fb0e6,
    horizon: 0xcfe6f2,
    sun: 0xffdcae,
    bounce: 0x76704e,
    fog: 0xbcd3de,
    exposure: 1.4,
    cloudiness: 0.2,
    reach: 1.1,
  },
  {
    name: 'mist',
    zenith: 0xa9bccb,
    horizon: 0xe2e2dc,
    sun: 0xf6dcc4,
    bounce: 0x827864,
    fog: 0xd3d8d6,
    exposure: 1.35,
    cloudiness: 0.7,
    reach: 0.42,
  },
  {
    name: 'gold',
    zenith: 0x7fb4de,
    horizon: 0xffdcb6,
    sun: 0xffcd9a,
    bounce: 0x8a7252,
    fog: 0xe6d0b4,
    exposure: 1.42,
    cloudiness: 0.34,
    reach: 1,
  },
  {
    name: 'rose',
    zenith: 0x7c8cc4,
    horizon: 0xf8b0b0,
    sun: 0xffb49c,
    bounce: 0x7a6462,
    fog: 0xc8a8b8,
    exposure: 1.45,
    cloudiness: 0.6,
    reach: 1,
  },
];

/** A road walked on by moonlight ends at dawn, the pink one: its morning is not begun yet. */
export function morningOf(fires: number, legIndex: number): Morning | null {
  if (legIndex > 0 || !Number.isFinite(fires)) return null;
  return MORNINGS[Math.max(0, Math.floor(fires)) % MORNINGS.length] ?? null;
}
