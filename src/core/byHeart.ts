import type { HeadsLevel } from './mastery';

/**
 * By heart, at the fire (run 529): whose tune it is, and how the ink leaves.
 *
 * The offer used to need a tune pinned in the songbook, so whoever only walked
 * never met it. Now the road's own tunes earn it: heard on enough roads, with
 * every place in them known well enough to be asked for by name.
 *
 * And it began on an empty staff, with the first note already on its way and
 * two misses bringing everything back for good. Now the tune starts written,
 * the notes leave as they are played, and a stumble only brings them back until
 * a few more have been found. The walk and the festival still did it the old way
 * until run 617; now all three go by this, as far as the tune has earned (core/mastery.ts).
 *
 * Pure: no DOM, no audio, no Three.js.
 */

/** Roads a tune must have been played on before the fire asks for it. */
export const HEARD_ROADS = 3;
/** Fires before the same road tune may be asked for again. */
export const HEARTS_REMEMBERED = 2;

/**
 * The tune the fire asks for, or null. The one somebody chose, whatever is
 * known of it: choosing it said they are learning it. Otherwise one of today's,
 * still in the ear, that has been played on the most roads; the later of two
 * alike. Never one of the last few asked for (`lately`): another, or none.
 * `easy` says whether every place in it is known.
 */
export function byHeartTune(
  chosen: string | null,
  today: readonly string[],
  roads: Readonly<Record<string, number>>,
  easy: (id: string) => boolean,
  lately: readonly string[] = [],
): string | null {
  if (chosen) return chosen;
  let best: string | null = null;
  for (const id of today) {
    const n = roads[id] ?? 0;
    if (n >= HEARD_ROADS && !lately.includes(id) && n >= (best === null ? 0 : roads[best]) && easy(id)) best = id;
  }
  return best;
}

/** Notes found in time, in a row, before the ink goes a step fainter. */
export const NOTES_A_STEP = 4;
const CLEAN = 2;

/** How much of the tune is still written, while it is played by heart. */
export class LeavingInk {
  /** 0 is written, 1 is faint, 2 is gone. */
  level: HeadsLevel = 0;
  private row = 0;
  /** Notes found on an empty staff. */
  private kept = 0;

  /** `most`: how faint it may get. */
  constructor(public most: HeadsLevel = CLEAN) {}

  /**
   * A note that sounded. On an empty staff any of them was from memory; only
   * one in time, by somebody not just drumming (`sure`), sends the ink away.
   */
  found(sure: boolean): void {
    if (this.level === CLEAN) this.kept += 1;
    if (!sure) return;
    this.row += 1;
    if (this.row < NOTES_A_STEP || this.level >= this.most) return;
    this.row = 0;
    this.level = (this.level + 1) as HeadsLevel;
  }

  /** A note missed, or gone by, or looked for: the ink is a step darker at once. */
  stumbled(): void {
    this.row = 0;
    this.level = Math.max(0, this.level - 1) as HeadsLevel;
  }

  /**
   * The tune has rested a bar. On an empty staff nothing says when it goes on, so
   * the next notes are there, faintly, to come in on.
   */
  breathed(): void {
    this.row = 0;
    this.level = Math.min(this.level, 1) as HeadsLevel;
  }

  /**
   * How much of what could be played from memory was, 0 to 1. A tune too short
   * for its ink to leave is judged by its notes.
   */
  share(hits: number, notes: number): number {
    const unwritten = notes - CLEAN * NOTES_A_STEP;
    return Math.min(1, unwritten > 0 ? this.kept / unwritten : hits / Math.max(1, notes));
  }
}
