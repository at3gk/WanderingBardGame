/**
 * The tune waits for the player (ROADMAP M4: shown, not told).
 *
 * A newcomer used to get a sentence to read while notes went past. Now the
 * note to play stands at the barline until it is tapped, and the tune moves
 * because they tapped it. The same rule covers a bard who has stopped: there
 * is always a note waiting to start him again, never a tune running past
 * someone who has put the phone down.
 *
 * It waits for a few notes in a row, not one, so the first bar follows the
 * player however slowly they find it. Somebody already in time never sees it:
 * a note tapped on its beat has nothing to wait for.
 *
 * And it goes on waiting for whoever goes on needing it (run 513). Somebody who
 * answers each note half a second after it arrives never drains the meter, so
 * the bard never stopped for them; but by then the next note was nearer, and
 * that is what sounded. They heard half a tune, and most of it was not the note
 * they were looking at. `OutOfStep` notices, `follow` waits, and the waiting
 * ends by itself after a few notes in a row found in time.
 *
 * A held note cannot lapse, because the clock never passes its beat. That is
 * all this module does: hold a clock. Judging stays in `performance.ts`.
 *
 * Pure: no DOM, no audio, no Three.js.
 */

/** Notes in a row that wait to be tapped, each time the waiting begins. */
export const PATIENT_NOTES = 4;

/** Held longer than this, the bard stops walking until the note is played. */
export const STAND_AFTER_MS = 1500;

/**
 * A note found within this long of arriving was found in time. A little under half
 * a beat: past that, in a running tune, the next note is the nearer one.
 */
export const IN_STEP_MS = 300;

/** Nobody has answered for this long: a tune that has an end goes on to it. */
export const GIVE_UP_MS = 6000;

export interface WaitableBeat {
  index: number;
  hitTimeMs: number;
  rest?: boolean;
}

export class TuneWait {
  private left = 0;
  private target: WaitableBeat | null = null;
  private held = 0;
  /** Waiting because somebody is slow, not because the tune has just begun or stopped. */
  private gentle = false;
  /** Nothing played since the waiting began. */
  private first = false;
  private needed = false;

  /** The note the tune will stop for, or null when it runs freely. */
  get beat(): WaitableBeat | null {
    return this.target;
  }

  /** How long the tune has been held on this note, in ms. */
  get heldMs(): number {
    return this.held;
  }

  /** True while the bard should stand still for the note at the barline. */
  get standing(): boolean {
    return this.held > 0 && ((this.first && !this.gentle) || this.held > STAND_AFTER_MS);
  }

  /** True from the first sign that they need the tune to wait until they don't. Outlives a tune. */
  get following(): boolean {
    return this.needed;
  }

  /** A slow player has put the phone down, in a tune that has to end some time. */
  get abandoned(): boolean {
    return this.gentle && this.held > GIVE_UP_MS;
  }

  /** The note was at the barline for a while before it was found. */
  get foundLate(): boolean {
    return this.held > IN_STEP_MS;
  }

  /**
   * The tune had to wait for this note, and not because it had only just begun or
   * stopped: without the waiting it would have gone by (run 592).
   */
  get sought(): boolean {
    return this.foundLate && !this.first;
  }

  /**
   * Wait for the first playable note at or after `fromMs`, and the few after it.
   * Notes before `settledBefore` are done with, even one still to come: tapped a
   * little early, it would be waited for and never come.
   */
  begin(beats: readonly WaitableBeat[], fromMs: number, settledBefore = 0): void {
    this.held = 0;
    this.left = PATIENT_NOTES;
    this.gentle = false;
    this.first = true;
    this.target =
      beats.find((b) => !b.rest && b.hitTimeMs >= fromMs && b.index >= settledBefore) ?? null;
  }

  /** Go at their pace from the next note on, without the bard stopping for it. */
  follow(beats: readonly WaitableBeat[], fromMs: number, settledBefore = 0): void {
    this.begin(beats, fromMs, settledBefore);
    this.gentle = true;
    this.needed = true;
  }

  /** Let the tune run on to its end; see `abandoned`. */
  giveUp(): void {
    this.cancel();
    this.needed = false;
  }

  /**
   * Wait again after an interruption, for the first note not yet settled,
   * however late the clock says it is: on a slow phone the last frame drawn
   * can be well behind the clock, and that note was still theirs to play. If a
   * note was being waited for, it still is, unless one before it could still be
   * tapped: that one would go by on the way back.
   */
  pickUp(beats: readonly WaitableBeat[], settledBefore: number): void {
    this.gentle = false;
    const open = beats.filter((b) => !b.rest && b.index >= settledBefore);
    if (this.target && !(open.length > 0 && open[0].index < this.target.index)) return;
    this.begin(open, Number.NEGATIVE_INFINITY);
  }

  cancel(): void {
    this.left = 0;
    this.target = null;
    this.held = 0;
  }

  /** The tune clock, which never passes the note being waited for. */
  clock(rawMs: number): number {
    return this.target ? Math.min(rawMs, this.target.hitTimeMs) : rawMs;
  }

  /** One frame. Returns true while the clock is being held. */
  tick(rawMs: number, dtMs: number): boolean {
    if (!this.target || rawMs < this.target.hitTimeMs) return false;
    this.held += Math.max(0, dtMs);
    return true;
  }

  /**
   * A note was played. If it was the one waited for, wait for the next. Found
   * late, the count starts again; the first after a stop is always late, and
   * says nothing about them.
   */
  played(beats: readonly WaitableBeat[], index: number): void {
    if (!this.target || index < this.target.index) return;
    if (this.foundLate && !(this.first && !this.gentle)) {
      this.left = PATIENT_NOTES;
      this.gentle = true;
      this.needed = true;
    } else {
      this.left -= 1;
      if (this.left === 0) this.needed = false;
    }
    this.first = false;
    this.held = 0;
    this.target =
      this.left > 0 ? (beats.find((b) => !b.rest && b.index > index) ?? null) : null;
  }
}

/** What the last few notes and taps say. About a line of a tune. */
const REMEMBERED = 8;
/** Of each kind; see `OutOfStep`. */
const SIGNS = 2;
/** Notes gone by one at a time, between notes that sounded. */
const EVERY_OTHER = 3;

/**
 * Is somebody trying to follow, and not managing?
 *
 * It takes two signs together. Notes going by alone is a person looking at the
 * view, who plays one in three and is welcome to. Taps landing late or on
 * nothing alone is a thumb drumming, or somebody relaxed who still gets every
 * note. Both within a line is a person looking for the notes and finding them
 * too late.
 *
 * One kind of slow shows neither: about a beat behind, every tap lands neatly on
 * the next note, and what is left is every other note gone by. That is followed
 * too. If it was somebody tapping a slow pulse on purpose, each tap is now the
 * tune's next note, which is no loss.
 *
 * Pure: no DOM, no audio, no Three.js.
 */
export class OutOfStep {
  private recent: ('found' | 'astray' | 'gone')[] = [];

  /** A tap: in time with a note, or late, or on no note at all. */
  tapped(inTime: boolean): void {
    this.remember(inTime ? 'found' : 'astray');
  }

  /** A note that nobody tapped, while somebody was playing. */
  wentBy(): void {
    this.remember('gone');
  }

  get lost(): boolean {
    const count = (kind: string) => this.recent.filter((r) => r === kind).length;
    if (count('astray') >= SIGNS && count('gone') >= SIGNS) return true;
    const twoTogether = this.recent.some((r, i) => r === 'gone' && this.recent[i + 1] === 'gone');
    return !twoTogether && count('gone') >= EVERY_OTHER && count('found') >= EVERY_OTHER;
  }

  forget(): void {
    this.recent = [];
  }

  private remember(what: 'found' | 'astray' | 'gone'): void {
    this.recent.push(what);
    if (this.recent.length > REMEMBERED) this.recent.shift();
  }
}
