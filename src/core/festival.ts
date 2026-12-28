/**
 * The Festival of the Long Road — the arithmetic and the words of arriving
 * (DESIGN.md, "The true goal": the destination the whole pilgrimage walks
 * toward, where the bard performs the songs the player actually carried).
 *
 * The set list is the honest heart of it. DESIGN says the festival is
 * performed "from the by-heart book", and the kind reading — the only one
 * consistent with no-fail — is that the festival hears what was CARRIED,
 * as it stands: a song at the clean-staff tier is performed from memory,
 * one still wearing its ink is performed with its ink, and a player who
 * wandered the whole way is still met at the gate with the tune they
 * arrived humming. Nobody walks thirteen campfires to be told their book
 * is too thin.
 */

import { festivalReached, type JourneyState } from './journey';
import { MEETING_CAST, type CastPart } from './meetingCast';

/** The most songs one festival evening asks for. An occasion, not a recital. */
export const FESTIVAL_SET_MAX = 3;

/**
 * How long one song's line stays on the journal card between festival
 * songs, and how long the fire waits before the next is raised (task 282).
 * The breath is never shorter than the hold, so the next song's title
 * follows the line rather than cutting it off: a player learns how each
 * song went at the time, not only on the closing page. A tap during the
 * breath raises the next song at once — the player's own "go on".
 */
export const FESTIVAL_LINE_HOLD_SEC = 6;
export const FESTIVAL_BREATH_SEC = 6;

/**
 * The breath after a song's line, given the hold the journal actually gave
 * that line (task 285: holds are reading holds, so a long line can outlast
 * `FESTIVAL_LINE_HOLD_SEC`). Never shorter than the line, never shorter
 * than the usual breath; a bad hold reads as the usual breath.
 */
export function festivalBreathAfter(lineHoldSec: number): number {
  const hold = Number.isFinite(lineHoldSec) && lineHoldSec > 0 ? lineHoldSec : 0;
  return Math.max(FESTIVAL_BREATH_SEC, hold);
}

/**
 * Whether tonight's fire is the festival's own: the pilgrimage has covered
 * its distance and no festival has been performed yet. (After the first
 * festival the arc belongs to the post-festival choice — ROADMAP 163's
 * later pieces — and ordinary fires resume.)
 */
export function isFestivalEve(state: JourneyState): boolean {
  return festivalReached(state) && state.festivals === 0;
}

/**
 * The set list: the songs genuinely carried (walk counts from
 * `scaffoldStorage.allSongWalks`), most-carried first, capped. The pinned
 * song leads if it was carried at all — the festival opens with tonight's
 * tune. `fallback` is the id the caller would play anyway (the rotation's
 * song) so an all-wandering player still performs one.
 */
export function festivalSetList(
  walks: Readonly<Record<string, number>>,
  pinned: string | null,
  fallback: string,
): string[] {
  const carried = Object.entries(walks)
    .filter(([, n]) => typeof n === 'number' && n > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => id);

  if (pinned && carried.includes(pinned)) {
    carried.splice(carried.indexOf(pinned), 1);
    carried.unshift(pinned);
  }
  const set = carried.slice(0, FESTIVAL_SET_MAX);
  return set.length > 0 ? set : [fallback];
}

/** The page's title, festival line and asking, the night the long way ends. Short: the picture came first (run 523). */
export function festivalArrival(titles: readonly string[]): {
  title: string;
  festival: string;
  asked: string;
} {
  return {
    title: 'The Festival of the Long Road',
    festival: 'Thirteen fires, and here it is. The stage has been waiting for you.',
    asked: titles.length === 1 ? `They ask for ${titles[0]}.` : `They ask for ${titles.slice(0, -1).join(', ')} and ${titles[titles.length - 1]}.`,
  };
}

/** How many people of the road come to the festival, beside the four who stop at any busk. */
export const FESTIVAL_FRIENDS_MAX = 4;

/**
 * Who does not stand well in a crowd: a cart, a boat, a wet sheet between two people.
 * The teacher is drawn as the elder, who is there already.
 */
const NOT_IN_A_CROWD: readonly CastPart[] = ['tinker', 'ferryman', 'washer', 'otherWasher', 'teacher'];

/**
 * Who has come to hear him: the people met on the way here, the latest met
 * first (run 523). One from each meeting before a second from any.
 */
export function festivalFriends(met: readonly string[]): CastPart[] {
  const casts = [...met]
    .reverse()
    .map((id) => (Object.prototype.hasOwnProperty.call(MEETING_CAST, id) ? MEETING_CAST[id] : []))
    .map((cast) => cast.map(({ part }) => part).filter((part) => !NOT_IN_A_CROWD.includes(part)));
  const friends: CastPart[] = [];
  for (let turn = 0; turn < 3; turn++) {
    for (const cast of casts) {
      const part = cast[turn];
      if (part && !friends.includes(part)) friends.push(part);
    }
  }
  return friends.slice(0, FESTIVAL_FRIENDS_MAX);
}

/** The closing line, written to the journal when the set has been played. */
export function festivalClosingLine(songsPlayed: number): string {
  const count = Math.max(1, Math.floor(Number.isFinite(songsPlayed) ? songsPlayed : 1));
  const songs = count === 1 ? 'one song, carried the whole way' : `${count} songs, carried the whole way`;
  return `The Festival of the Long Road heard ${songs}. The lanterns burned late, and the road is yours now, in any direction.`;
}

/**
 * The choice after the festival (DESIGN.md: autonomy is the design). Three
 * doors, none marked correct: hear what Book Two would teach, wander the
 * songbook at will, or simply walk on. Copy only — the doors' work belongs
 * to the scene.
 */
export const FESTIVAL_CHOICE = {
  title: 'The road, after the festival',
  bookTwo: 'Hear what Book Two would teach',
  songbook: 'Wander the songbook',
  walkOn: 'Walk on',
} as const;

/**
 * Book Two's invitation, honest about both halves: it SHOWS what it
 * teaches (a real sharp, exactly sounded — the demonstration is the
 * caller's, since sounding is the point), and it says plainly where the
 * volume's pages are: already on the songbook's own shelf, taken the same
 * night (run 305 retired the old "still being written" line once the shelf
 * held five tunes; it holds seven since run 307 — a promise of pages-to-come had become untrue the moment
 * the pages were there). Growth is a new book, not a pressure.
 */
export const BOOK_TWO_INVITATION = {
  glyph: 'F♯',
  lines: [
    'The same letter, raised a half step — listen: F, then F♯.',
    'Book Two teaches these: real key signatures, sharps and flats, engraved right and sounded exactly.',
    'Its first seven tunes are on the songbook’s own shelf now, in six true keys. Open them whenever you like.',
  ],
} as const;

/** The journal's line for leaning toward Book Two. A leaning, never a lock. */
export const BOOK_TWO_JOURNAL_LINE =
  'At the festival’s edge, a page of Book Two: one raised note, heard once and kept.';
