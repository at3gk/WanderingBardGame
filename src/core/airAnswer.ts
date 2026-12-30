/**
 * What is in the air takes up the tune (ROADMAP M149, run 576).
 *
 * One late meeting in six is weather: nobody is there, and until now each note
 * went out to an empty road. Now a note goes out through the seed-fluff, the
 * mist, the rain or the snow as a ring from where he stands: what it passes
 * lifts, and catches the light. The first star is too far for a ring, so the
 * note flies up to it, and it flares when the note gets there.
 *
 * Pure: no DOM, no audio, no Three.js. The ring itself is drawn by the shader in
 * `fx/Particles.ts`, from these numbers.
 */

/** Metres a second: from his feet to the trees behind in about a second. */
export const RING_SPEED = 6.5;
/** How long a ring is seen, seconds. It pales all the way. */
export const RING_SEC = 1.5;
/** Half its thickness, metres: wide enough for a dozen motes at once. */
export const RING_WIDTH_M = 2;
/** Rings in the air at once. With one more, the oldest makes room: at any tapping speed worth the name it has all but gone. */
export const RINGS = 4;

/** How bright a ring is so long after its note, 0..1. */
export function ringStrength(ageSec: number): number {
  if (ageSec < 0 || ageSec >= RING_SEC) return 0;
  return (1 - ageSec / RING_SEC) ** 2;
}

/** When the last few notes were played, on the picture's clock: the oldest gives up its place. */
export class AirRings {
  readonly at: number[] = new Array<number>(RINGS).fill(-1000);
  private next = 0;

  note(nowSec: number): void {
    this.at[this.next] = nowSec;
    this.next = (this.next + 1) % RINGS;
  }
}

/** The note takes this long to fly to the star (`ui/driftNote.ts`), nearly: it flares as the note goes in. */
export const STAR_NOTE_SEC = 0.95;
const FLARE_SEC = 0.9;
/** How much brighter than itself the star gets. */
export const STAR_FLARE = 2.2;

/** What to add to the star's own brightness, with notes played `at`. */
export function starFlare(at: readonly number[], nowSec: number): number {
  let most = 0;
  for (const t of at) {
    const age = nowSec - t - STAR_NOTE_SEC;
    if (age < 0 || age >= FLARE_SEC) continue;
    // Up in a blink, and down slowly.
    most = Math.max(most, Math.min(1, age / 0.08) * (1 - age / FLARE_SEC) ** 2);
  }
  return most * STAR_FLARE;
}

/** How fast a meeting's air comes, a second. It used to take the whole of a meeting to be there. */
export const MEETING_AIR_RATE = 1.6;
