/**
 * When the walk says which tune it is playing (M131, run 561).
 *
 * The busk said its tune and so did the second one, but the tunes after the busk
 * came up unnamed: a player learned at the fire that the last three minutes had
 * been *Old MacDonald*. Now every tune says its name once, with its picture.
 *
 * The first tune of a visit is played a little first: it is a tune a child knows,
 * and the picture then answers what they have just heard. A later one is named as its
 * staff comes back. Never over another line, and never the same tune twice running.
 *
 * Pure: no DOM, no audio, no Three.js.
 */

/** Notes played of a tune that opened waiting, before its name goes up. */
export const NAME_AFTER_HITS = 5;

export class TuneName {
  private last: string | null = null;
  private due: { id: string; hits: number } | null = null;

  /** A tune begins on the walk. `opening`: its first note waits for a tap. */
  begin(id: string, opening: boolean): void {
    this.due = id === this.last ? null : { id, hits: opening ? NAME_AFTER_HITS : 0 };
  }

  /** Its name went up, whoever put it there. */
  said(id: string): void {
    this.last = id;
    this.due = null;
  }

  /** The tune broke off before there was a moment to say it. */
  drop(): void {
    this.due = null;
  }

  /** Now? `staffBack`: the staff has arrived. `quiet`: nothing else is up, or waiting to be. */
  ready(hits: number, staffBack: boolean, quiet: boolean): boolean {
    return this.due !== null && staffBack && quiet && hits >= this.due.hits;
  }
}
