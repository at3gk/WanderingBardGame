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
 * wandered the whole way is asked for what they played on it (run 528). Nobody walks thirteen campfires to be told their book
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
 * its distance since the last festival. Playing it sets the count back, so
 * ordinary fires resume, and thirteen of them later it comes round again (M98).
 */
export function isFestivalEve(state: JourneyState): boolean {
  return festivalReached(state);
}

/**
 * The set list: the songs genuinely carried (walk counts from
 * `scaffoldStorage.allSongWalks`), most-carried first, capped. The pinned
 * song leads if it was carried at all — the festival opens with tonight's
 * tune. `fallback` is the id the caller would play anyway (the rotation's
 * song) so an all-wandering player still performs one.
 *
 * `heard` is what the last festival heard: walk counts are lifetime ones, so
 * without it every festival would ask for the same three. `bookTwo` is the ids
 * of the second songbook; carried at all, one of them gets the last place, or a
 * month of the first book would keep it off the stage for good. `known` is
 * every song really played, the latest last: they follow the counted ones, which
 * are only the pinned.
 */
export function festivalSetList(
  walks: Readonly<Record<string, number>>,
  pinned: string | null,
  fallback: string,
  heard: readonly string[] = [],
  bookTwo: readonly string[] = [],
  known: readonly string[] = [],
): string[] {
  const byCount = Object.entries(walks)
    .filter(([, n]) => typeof n === 'number' && n > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => id);
  for (const id of [...known].reverse()) if (!byCount.includes(id)) byCount.push(id);
  const carried = [...byCount.filter((id) => !heard.includes(id)), ...byCount.filter((id) => heard.includes(id))];

  if (pinned && carried.includes(pinned)) {
    carried.splice(carried.indexOf(pinned), 1);
    carried.unshift(pinned);
  }
  const set = carried.slice(0, FESTIVAL_SET_MAX);
  const newer = carried.find((id) => bookTwo.includes(id));
  if (newer && !set.includes(newer)) set[FESTIVAL_SET_MAX - 1] = newer;
  return set.length > 0 ? set : [fallback];
}

/** The page's title, festival line and asking, the night the long way ends. Short: the picture came first (run 523). */
export function festivalArrival(titles: readonly string[], again = false): {
  title: string;
  festival: string;
  asked: string;
} {
  const last = titles[titles.length - 1] ?? '';
  const all = titles.length > 1 ? `${titles.slice(0, -1).join(', ')} and ${last}` : last;
  return {
    title: 'The Festival of the Long Road',
    festival: again
      ? 'Thirteen more fires, and here it is again, with new lanterns.'
      : 'Thirteen fires, and here it is. The stage has been waiting for you.',
    asked: `They ask for ${all}${last.endsWith('?') ? '' : '.'}`,
  };
}

/** How many people of the road come to the festival, beside the four who stop at any busk. */
export const FESTIVAL_FRIENDS_MAX = 4;

/**
 * Who does not stand well in a crowd: a cart, a boat, a wet sheet between two people.
 * The teacher sits on her stone and would be a second old woman on one.
 */
export const NOT_IN_A_CROWD: readonly CastPart[] = ['tinker', 'ferryman', 'washer', 'otherWasher', 'teacher'];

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
 * doors, none marked correct, each with a picture (run 526): a postcard of the
 * night, the second songbook until a tune from it has been carried, or the road. Copy only.
 */
export const FESTIVAL_CHOICE = {
  title: 'What next?',
  postcard: 'A postcard of tonight',
  bookTwo: 'A new songbook',
  walkOn: 'Walk on',
} as const;

/**
 * What Book Two teaches, heard and seen and not explained: F, then the F♯ just
 * above it, on the staff. Three paragraphs said it until run 526.
 */
export const HALF_STEP = {
  title: 'Book Two',
  again: 'Hear F, then F sharp',
  open: 'Open Book Two',
  back: 'Back',
} as const;

/** The journal's line for leaning toward Book Two. A leaning, never a lock. */
export const BOOK_TWO_JOURNAL_LINE =
  'At the festival’s edge, a page of Book Two: one raised note, heard once and kept.';
