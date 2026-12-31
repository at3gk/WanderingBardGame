/**
 * Tonight's page — what the campfire reads back from the day.
 *
 * The journal has been written all day (`recordEntry`), and until this
 * module nothing ever read it back: the fire said one line about coins and
 * the day's story stayed in storage. This composes the page the campfire
 * opens — the day's last moments, and the festival named with the legs
 * that remain — as pure data for the HUD to set in type. No DOM here, and
 * no prose invented here either beyond the fixed frame lines: the moments
 * themselves were already written by whoever lived them.
 *
 * The festival line is the pilgrimage's public face (DESIGN.md, "The true
 * goal": the first campfire is where the festival is named), so its
 * vocabulary is bound by the same kindness rules as the journal: distance,
 * never deadline; anticipation, never debt. There is deliberately no
 * calendar in it — legs are walked days, and a family that stays away a
 * month comes back the same number of campfires from the gate.
 */

import { leftThing, leftToldIn } from './caseLeft';
import { FIRE_SKY_LINES, fireSky } from './fireSky';
import { giftToldIn, type GiftPicture } from './gifts';
import { IDLE_JOURNAL_KIND } from './idle';
import { INSTRUMENTS } from './instruments';
import { MEMENTO_KIND } from './encounters';
import { FESTIVAL_LEGS, festivalReached, firesToward, legsToFestival, type JourneyState, type PeekedJournal } from './journey';
import { nextDayKey, legSeed } from './rng';
import { generateRoad } from './road';
import { roadName } from './roadName';
import { andList, countryOf, type Country } from './roadSign';

export interface CampfirePageLine {
  text: string;
  /** The sky the moment happened under, so the page can tint it. */
  dayFraction: number;
  kind: string;
  /** The gift it tells of, to be drawn. The words are then only its name. */
  gift?: GiftPicture;
  /** The instrument found, by id, to be drawn. */
  instrument?: string;
  /** More about it, for a screen with room: the first thing a short one drops. */
  more?: string;
}

/** Tomorrow's road: its name, and its lands in the order they are walked. */
export interface TomorrowRoad {
  text: string;
  country: Country[];
}

/**
 * What the fire offers. `line`: find a line of a tune on the staff
 * (`fireLine.ts`). `heart`: play a tune from memory (`byHeart.ts` says which).
 */
export type FireOffer = 'line' | 'heart' | 'festival';

/**
 * Tonight's offer, one at a time: the line first, because finding a tune comes
 * before knowing it, then by heart when there is a tune for it. Leaving either one
 * counts as an answer; the fire does not ask again.
 */
export function fireOffer(answered: { line: boolean; heart: boolean }, carrying: boolean): FireOffer | undefined {
  if (!answered.line) return 'line';
  return carrying && !answered.heart ? 'heart' : undefined;
}

/**
 * Which of the fire's two buttons is the bright one. The line leads while there
 * is one to find, for it is the only place the game asks for reading (run 569),
 * and so does the festival. By heart stays the quiet one, so a fire presses for
 * one thing at most and then for the road.
 */
export function offerLeads(offer: FireOffer | null | undefined): boolean {
  return offer === 'line' || offer === 'festival';
}

export interface CampfirePage {
  title: string;
  /** What was played on this road. The purse, just above, says what it earned. */
  played?: string;
  /** The same in a few words, for a short screen: the picture beside it says which tune. */
  playedBrief?: string;
  /** The ids of every tune that line is about, for their pictures. */
  tunes?: string[];
  /** The moments kept from the day, oldest first. */
  moments: CampfirePageLine[];
  /** The festival, named. Always present — the destination is standing. */
  festival: string;
  /**
   * The same distance as a picture, for a child who does not read yet: a
   * row of fires, the ones sat at lit. Absent on
   * the night a festival has been played, and it starts again at the next fire.
   */
  fires?: { lit: number; total: number };
  /** Tomorrow's road, by name, with its country to be drawn. */
  tomorrow?: TomorrowRoad;
  /** The line that lets the player go: nothing is lost by stopping. */
  rest?: string;
  /** The fire's offer: the button beside the way on. One at a time (run 434). */
  offer?: FireOffer;
  /** The tune a `heart` offer is about, by id, for its picture on the button. */
  heart?: string;
  /**
   * The moonlit road's door (DESIGN.md, "The true goal": hybrid pacing) —
   * walking on past the campfire opens another leg tonight. Always offered
   * at an ordinary fire; the caller removes it on the festival eve, where
   * the page's one asking is the performance. The wording carries the whole
   * mechanic — more road tonight, under the moon — and nothing beyond the
   * walk itself is promised, because nothing beyond the walk is given.
   */
  walkOn?: string;
}

/**
 * How many moments the page keeps. Three since run 431 (was six): the page is
 * read on a phone, beside what was played, the festival and tomorrow's road,
 * and a page of small print was being skipped. The end of the day reads best,
 * except that something found is always kept. A short screen shows fewer still
 * (`Hud.layoutPage`).
 */
export const PAGE_MOMENTS_MAX = 3;

/**
 * How many of those may be a story in words. One since run 456: the page leads
 * with pictures, for a child who does not read yet, and one line is what a
 * parent will read aloud.
 */
export const PAGE_STORIES_MAX = 1;

/** The kind an instrument found at the fire is written under. */
export const UNLOCK_KIND = 'unlock';

/** The most tunes the played line names one by one. With more it says how many: a list is not a line. */
export const PAGE_TUNES_MAX = 3;

/** The quiet-day line. A day with no moments still deserves a page. */
const QUIET_LINE = 'A quiet road, walked the whole way.';

/** The mark a welcome moment carries, so a caller can tell it from a lived one. */
export const WELCOME_KIND = 'welcome';

/** The walk-on button. The one clear way on, so it says only that. */
export const WALK_ON_LINE = 'Walk on';

/**
 * Said beside the button, because a lone button reads as an instruction.
 * Stopping has to look every bit as finished as walking on.
 */
export const REST_LINE = 'Your walk is kept. Stop here whenever you like.';

/**
 * Small numbers in a storybook voice. Digits past the festival's own span,
 * which the page never reaches — but a defensive caller should still get
 * something readable.
 */
const SMALL_WORDS = [
  'no',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
] as const;

function words(n: number): string {
  return n >= 0 && n < SMALL_WORDS.length ? SMALL_WORDS[n] : String(n);
}

function capital(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * The festival, named for tonight.
 *
 * One register per stage of the pilgrimage:
 * - The first fire a bard ever sits at is the naming, in full. The row of
 *   fires under the title does the revealing (run 456); this says its name.
 * - Every later fire keeps the count warm in one short line. Distance, not
 *   time: "more fires", never "days left".
 * - The night a festival has been played, nothing is counted. The next fire says
 *   that it comes round again, and the count goes on from there (M98).
 * - At the gate the line goes anticipatory and stays general — the
 *   arrival itself belongs to the festival scene (ROADMAP task 163), and
 *   this line must read true whether that scene ships tomorrow or later.
 */
export function festivalLine(state: JourneyState): string {
  const since = firesToward(state);
  const remaining = legsToFestival(state);
  if (state.festivals > 0 && since === 0) return 'The Festival is still humming your songs. Every road is yours now.';
  if (remaining === 0) {
    return 'The road hums with festival talk tonight. The gate cannot be far now.';
  }
  if (state.festivals > 0 && since === 1) {
    return `The Festival comes round again. ${capital(words(remaining))} more fires.`;
  }
  if (state.campfires <= 1) {
    return `${capital(words(remaining))} fires to the Festival of the Long Road.`;
  }
  if (remaining === 1) {
    return 'One more fire to the Festival.';
  }
  return `${capital(words(remaining))} more fires to the Festival.`;
}

/** A tune, as this page needs it. */
export interface PlayedTune {
  id: string;
  title: string;
}

/**
 * What was played, true of the whole road. A few tunes are named; more are
 * counted, with the first and the last for the parent to say. Until run 573 the
 * middle ones were left out without a word, and a child who had played five
 * was told of three. The pictures beside it are of every one.
 */
export function playedLine(titles: readonly string[]): string {
  const said =
    titles.length > PAGE_TUNES_MAX
      ? `${words(titles.length)} tunes, from ${titles[0]} to ${titles[titles.length - 1]}`
      : andList(titles);
  return `You played ${said}.`.replace('?.', '?');
}

/**
 * Tomorrow's road, read off its real seed like the skyline behind the fire
 * (`skyline.ts`), so the promise is kept. Always the next *day's* shared road,
 * whichever leg tonight is.
 */
export function tomorrowRoad(todayKey: string): TomorrowRoad | undefined {
  const key = nextDayKey(todayKey);
  if (key === todayKey) return undefined;
  const road = generateRoad(legSeed(key, 0), key);
  return { text: `Tomorrow: ${roadName(road.seed)}`, country: countryOf(road) };
}

/**
 * What was found or given today, newest `room` of it, and with any room left one
 * story: a meeting if there was one, because its full telling is written for the
 * fire, and a busk's line has already been read on the road.
 */
function keepMoments<T extends { kind: string; line: string }>(entries: readonly T[], room: number, storyRoom: number): T[] {
  const kept = new Set(entries.filter((e) => e.kind === UNLOCK_KIND || giftToldIn(e.line)).slice(-room));
  const left = Math.min(storyRoom, room - kept.size);
  const rank = (e: T) => (e.kind === MEMENTO_KIND ? 2 : e.kind === 'encounter' ? 1 : 0);
  const stories = entries.filter((e) => !kept.has(e)).reverse();
  stories.sort((a, b) => rank(b) - rank(a));
  for (const story of stories.slice(0, Math.max(0, left))) kept.add(story);
  return entries.filter((e) => kept.has(e));
}

/** A journal entry as the page sets it. A gift is its picture and its name; the rest keep their words. */
function pageLine(entry: { line: string; dayFraction: number; kind: string }): CampfirePageLine {
  const { line, dayFraction, kind } = entry;
  const left = kind === IDLE_JOURNAL_KIND ? leftToldIn(line) : null;
  if (left) return { text: left.line, dayFraction, kind, gift: left.picture };
  const gift = giftToldIn(line);
  if (gift) return { text: capital(gift.name), dayFraction, kind, gift: gift.picture };
  const found = kind === UNLOCK_KIND ? INSTRUMENTS.find((i) => line.includes(i.name)) : undefined;
  if (!found) return { text: line, dayFraction, kind };
  const text = line.replace(found.character, '').trim();
  return { text, dayFraction, kind, instrument: found.id, more: found.character };
}

/**
 * The welcome: on a day that began with a coming back, the page opens with what
 * was found in the case that morning (retention-design.md, recommendation 5:
 * absence becomes story, not debt). A save from before run 517 has a line that
 * counts hours and coins there, and is given a thing instead.
 */
function welcome(entry: { line: string; dayFraction: number }, campfires: number): CampfirePageLine {
  // The fire just reached is counted already; the morning's was one fewer.
  const { line, picture } = leftToldIn(entry.line) ?? leftThing(campfires - 1);
  return { text: line, dayFraction: entry.dayFraction, kind: WELCOME_KIND, gift: picture };
}

/**
 * Compose tonight's page from the journey as it sits at the fire.
 *
 * `offer` is what the fire offers tonight (`fireOffer`), decided by the caller.
 *
 * `roadNameText` is the day's road, named (`roadName.ts`), and when it is
 * given the page is headed with it — the page a bard closes is the page of
 * a *place*, and that place is the one everyone else walked today. Passed
 * in rather than derived here for the same boundary reason: this module
 * knows the journey, not which seed built it. `today` is today's tunes,
 * resolved by the caller: this module loads without the songbook.
 */
export function campfirePage(
  state: JourneyState,
  offer: FireOffer | undefined = undefined,
  roadNameText: string | null = null,
  today: readonly PlayedTune[] = [],
): CampfirePage {
  const journal = Array.isArray(state.journal) ? state.journal : [];

  // Searched across the whole journal rather than the page window: the
  // coming-back is written at dawn, and a day with any life in it will have
  // pushed that line off the end long before the fire. Only its existence
  // is read — the entry's own numbers are never consulted, which is what
  // makes it impossible for a day count to leak into the welcome.
  const returned = journal.find((entry) => entry && entry.kind === IDLE_JOURNAL_KIND);

  // The welcome takes a moment's room rather than adding one, and is that
  // night's story, so the page stays what a child gets read at a real fire.
  const room = returned ? PAGE_MOMENTS_MAX - 1 : PAGE_MOMENTS_MAX;
  // What stands in the sky is that night's story too. It never costs a found thing its row.
  // On the night of a festival the sky is the lanterns'.
  const sky = festivalReached(state) ? null : fireSky(state);
  // The coming-back line is left out: the welcome above already says it.
  const kept = keepMoments(
    journal.filter((entry) => entry && entry.kind !== IDLE_JOURNAL_KIND),
    room,
    returned || sky ? 0 : PAGE_STORIES_MAX,
  );
  const played = today.length > 0;
  const lived: CampfirePageLine[] =
    kept.length > 0
      ? kept.map(pageLine)
      : returned || played || sky
        ? []
        : [{ text: QUIET_LINE, dayFraction: state.dayFraction, kind: 'note' }];

  // Under the sky the return happened under, which is the dawn one — the
  // fire says hello about the morning, then reads the day it opened.
  const moments: CampfirePageLine[] = returned ? [welcome(returned, state.campfires), ...lived] : lived;
  if (sky) moments.push({ text: FIRE_SKY_LINES[sky], dayFraction: state.dayFraction, kind: 'sky', gift: sky });

  const page: CampfirePage = {
    title: roadNameText ?? "Tonight's page",
    ...(played ? { played: playedLine(today.map((t) => t.title)), tunes: today.map((t) => t.id) } : {}),
    moments,
    festival: festivalLine(state),
    walkOn: WALK_ON_LINE,
    rest: REST_LINE,
  };
  const lit = Math.min(FESTIVAL_LEGS, firesToward(state));
  if (lit > 0 || state.festivals === 0) {
    page.fires = { lit, total: FESTIVAL_LEGS };
  }
  const tomorrow = tomorrowRoad(state.dayKey);
  if (tomorrow) page.tomorrow = tomorrow;
  if (offer) page.offer = offer;
  return page;
}


/**
 * The other bookmark's page (task 157 piece 3) — what one bench cushion
 * may read of the other. Composed from a `peekJournal` result, so by
 * construction it can only ever hold the day's name and the prose lines:
 * no festival distance (that is THEIR progress), no invitation, no
 * walk-on door (their road is not yours to walk), no welcome logic. A
 * bookmark with no moments yet still gets the quiet line — an empty page
 * would read as a verdict on a day that simply had no audience.
 */
export function otherBookmarkPage(
  peeked: Pick<PeekedJournal, 'dayKey' | 'entries'>,
  roadNameText: string | null = null,
): CampfirePage {
  const kept = peeked.entries.slice(Math.max(0, peeked.entries.length - PAGE_MOMENTS_MAX));
  const moments: CampfirePageLine[] =
    kept.length > 0
      ? kept.map(pageLine)
      : [{ text: QUIET_LINE, dayFraction: 0.5, kind: 'note' }];
  return {
    title: roadNameText
      ? `${roadNameText} — the other bookmark's page`
      : "The other bookmark's page",
    moments,
    festival: '',
  };
}

/**
 * Re-exported so the one place that words the pilgrimage and the one
 * place that measures it cannot drift apart silently in a caller's eyes.
 */
export { FESTIVAL_LEGS };
