/**
 * How long a journal line should stay up (task 284, found in task 283).
 *
 * Journal holds were fixed per call site, so a 48-word busk closing line
 * (five lines on a phone card) went in 9 s — ~330 words a minute, while
 * the walk's tune was already asking for taps. `readingHoldSec` gives the
 * caller's floor or enough time to read the line while tapping, whichever
 * is longer: ~1 s to find the card, then words at a slow, divided-attention
 * rate. The reading part is capped so a runaway string can't pin the card;
 * a floor the caller asked for is never cut.
 *
 * A longer hold is not a wait (retention check): nothing blocks on the
 * card, the walk goes on under it. Pure, so it is tested headless.
 */

/** Seconds to notice the card and start reading. */
export const READING_FIND_SEC = 1;
/** Words a minute while also keeping a beat — well under a silent-reading pace. */
export const READING_WPM = 200;
/** The longest a line's length alone can hold the card. */
export const READING_CAP_SEC = 16;

/**
 * The most words a line may have if it can be up while notes are moving
 * (M21, run 436). The full telling goes in the journal, which is read at the
 * fire; the road only says the short of it.
 */
export const ROAD_LINE_WORDS = 12;

/** Words in a line: whitespace-separated runs (a "♪" on its own counts). */
export function wordCount(line: unknown): number {
  if (typeof line !== 'string') return 0;
  const trimmed = line.trim();
  return trimmed === '' ? 0 : trimmed.split(/\s+/).length;
}

/**
 * The hold for `line`: `floorSec`, or the time to read it, whichever is
 * longer. Empty or non-string lines get the floor; a bad floor reads 0.
 */
export function readingHoldSec(line: unknown, floorSec: number): number {
  const floor = Number.isFinite(floorSec) && floorSec > 0 ? floorSec : 0;
  const words = wordCount(line);
  if (words === 0) return floor;
  const reading = Math.min(READING_CAP_SEC, READING_FIND_SEC + (words * 60) / READING_WPM);
  return Math.max(floor, reading);
}
