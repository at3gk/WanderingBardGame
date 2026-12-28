/**
 * What the road says to somebody coming back (ROADMAP M15, run 438).
 *
 * It used to be a menu: a title, a line that never changed and four doors, over
 * a road too dim to see, while the road's name was said unread behind it. Now
 * the road stands there ready to play and a sign gives its name and the *one*
 * thing that is new, because one is what gets read.
 *
 * Nothing here may measure the time away or what was missed.
 *
 * Pure: no DOM, no storage, no clock.
 */

import { CLOAKS } from './cloaks';
import { INSTRUMENTS, type InstrumentId } from './instruments';
import { FESTIVAL_LEGS, firesToward, legsToFestival, type JourneyState } from './journey';
import { biomeAt, type DailyRoad } from './road';
import { roadName } from './roadName';
import { rotationPass, songForPass } from './songChoice';
import { BOOK_TWO_SONGS } from './songs';

export interface RoadSign {
  name: string;
  line: string;
  /** The id of the tune the line is about, so its picture can be drawn beside it. */
  tune?: string;
  /** The instrument found at the last fire, held out. The line is then what its button says. */
  offer?: InstrumentId;
  /** The first cloak can be bought. As with `offer`, the line is what its button says. */
  cloak?: true;
  /** The second songbook, on the road after the festival. As with `offer`. */
  book?: true;
  /** The way to the festival, once a fire has been reached since the last one. */
  fires?: { lit: number; total: number };
}

export const KEPT_LINE = 'The road kept your place.';
export const FRESH_LINE = 'Tap the note to begin.';
export const FESTIVAL_TONIGHT_LINE = "Tonight's fire is the festival.";

export const CLOAK_LINE = 'Choose a new cloak';
export const BOOK_LINE = 'Open Book Two';

/**
 * The road from this fire is the first with no instrument to hold out, and by
 * then a purse holds enough. Said on that road only, to somebody who has not
 * found the cloaks already.
 */
export const CLOAK_FIRE = 3;

export type Country = 'village' | 'forest' | 'river';

const COUNTRY: Readonly<Record<string, Country>> = {
  village: 'village',
  forest: 'forest',
  riverside: 'river',
};

export function andList(items: readonly string[]): string {
  if (items.length < 2) return items[0] ?? '';
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

/** The kinds of country a road goes through, in the order it does. */
export function countryOf(road: DailyRoad): Country[] {
  const country: Country[] = [];
  for (const band of road.bands) {
    const word = COUNTRY[band.biomeId];
    if (word && !country.includes(word)) country.push(word);
  }
  return country;
}

/**
 * The first tune this road will play that has never been carried,
 * or null. Asked of the same rotation the walk uses, so it is kept.
 */
export function newTuneOn(
  road: DailyRoad,
  campfires: number,
  choice: string | null,
  walks: Readonly<Record<string, number>>,
): { id: string; title: string } | null {
  let from = 0;
  for (const [passed, stop] of road.stops.entries()) {
    const song = songForPass(choice, biomeAt(road, from), rotationPass(campfires, passed));
    if (!walks[song.id]) return song;
    from = stop.s;
  }
  return null;
}

/**
 * What the last fire gave, on the one road that starts from it, or null when it
 * is already in his hands. Offered and never put there: a drum in place of the
 * lute, unasked, takes the tune away (M72, run 499). It isn't kept anywhere that
 * somebody walked past it, because the next fire moves on by itself.
 */
export function newlyFound(journey: JourneyState): { id: InstrumentId; name: string } | null {
  const { campfires, unlockedInstruments, instrumentId } = journey;
  const found = INSTRUMENTS.find((i) => i.fire > 0 && i.fire === campfires);
  return found && found.id !== instrumentId && unlockedInstruments.includes(found.id) ? found : null;
}

/** Whether a tune from the second songbook has been carried, or chosen. */
export function openedBookTwo({ songChoice, known }: JourneyState, walks: Readonly<Record<string, number>>): boolean {
  return BOOK_TWO_SONGS.some(({ id }) => walks[id] > 0 || songChoice === id || known.includes(id));
}

export function roadSign(
  journey: JourneyState,
  road: DailyRoad,
  walks: Readonly<Record<string, number>>,
  /** At the start of the road, rather than partway along it. */
  setting: boolean,
): RoadSign {
  const sign: RoadSign = { name: roadName(road.seed), line: KEPT_LINE };
  const lit = Math.min(FESTIVAL_LEGS, firesToward(journey));
  if (lit > 0) {
    sign.fires = { lit, total: FESTIVAL_LEGS };
  }
  if (!setting) return sign;
  if (journey.totalMetres <= 0) {
    sign.line = FRESH_LINE;
  } else if (legsToFestival(journey) <= 1) {
    sign.line = FESTIVAL_TONIGHT_LINE;
  } else {
    const found = newlyFound(journey);
    const tune = newTuneOn(road, journey.campfires, journey.songChoice, { ...Object.fromEntries(journey.known.map((id) => [id, 1])), ...walks });
    const country = andList(countryOf(road));
    if (found) {
      sign.line = `Try the ${found.name}`;
      sign.offer = found.id;
    } else if (journey.campfires === CLOAK_FIRE && journey.cloaks.length === 0 && journey.coins >= CLOAKS[1]!.price) {
      sign.line = CLOAK_LINE;
      sign.cloak = true;
    } else if (journey.festivals > 0 && lit === 0 && !openedBookTwo(journey, walks)) {
      sign.line = BOOK_LINE;
      sign.book = true;
    } else if (tune) {
      sign.line = `New today: ${tune.title}`;
      sign.tune = tune.id;
    } else if (country) {
      sign.line = `${country[0].toUpperCase()}${country.slice(1)} today.`;
    }
  }
  return sign;
}
