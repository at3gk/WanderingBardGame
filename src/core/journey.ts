/**
 * The day's journey — the state machine that sequences a walk, and the one
 * record the walk persists.
 *
 * ## The in-game day is the road, not the clock
 *
 * `dayFraction` advances with *distance walked*, never with wall time. You
 * set out at first light and reach the campfire at dusk, so the sky's colour
 * is a readout of how far you have come. That is the whole reason the
 * lighting is worth having: a player who walks for ten minutes and one who
 * dips in six times across an afternoon see the same golden hour at the same
 * bend in the road, and "it is getting late" means "you are nearly there"
 * rather than "you have been holding the phone a while". Tying it to the
 * clock instead would have made the sky drift out of sync with the road on
 * every interruption, and would have punished the player for putting the
 * game down — the opposite of what a cosy game should do.
 *
 * ## Lifetime totals are banked eagerly, never at dusk
 *
 * `totalMetres`, `totalCoins`, `totalEncounters` and `campfires` are updated
 * at the moment the thing happens, not when the day is closed out. This is
 * the single decision that makes the day rollover — the subtlest part of
 * this module — almost trivial: rolling over is a *reset of the daily
 * fields*, with nothing to reconcile or settle. The alternative, tallying
 * the day into lifetime totals when a new day is detected, means a player
 * who closes the tab mid-road and never returns loses everything they earned
 * that day, and it means the rollover path has to be correct for states it
 * has never seen (half-written, from a crashed tab, from a schema that has
 * since changed). Banking eagerly makes those cases uninteresting.
 *
 * The instrument catalogue is not imported here: this module is the spine of the
 * game and must stay loadable, and testable, without it, the road generator, or
 * anything else behind it.
 *
 * Pure apart from `saveJourney`/`loadJourney`, which are the only functions
 * that touch a browser global and which degrade to doing nothing when
 * storage is unavailable.
 *
 * Every exported function returns a *new* state object and never mutates its
 * argument, including when it declines to do anything. The render layer
 * diffs states, and a function that sometimes hands back the same reference
 * and sometimes does not is the shape of bug that only appears on the rare
 * path. Callers must therefore not read `next === previous` as "nothing
 * happened"; compare the fields they care about.
 */

import { HEARTS_REMEMBERED } from './byHeart';
import { keptLine, type KeptLine } from './fireLine';
import { CLOAKS, costOf, FIRST_CLOAK } from './cloaks';
import { bookmarkKey } from './profiles';
import { legRoadKey, legSeed, nextDayKey } from './rng';

export type Phase = 'waking' | 'walking' | 'busking' | 'encounter' | 'resting';

export interface JournalEntry {
  /** Where on the road it happened. */
  s: number;
  /** What the sky looked like when it happened, so the campfire recap can tint each line. */
  dayFraction: number;
  /** Free-form tag: 'busk', 'encounter', 'weather', 'idle'. Not an enum on purpose — see `recordEntry`. */
  kind: string;
  /** One sentence, already written. This module never composes prose. */
  line: string;
}

export interface JourneyState {
  /** The UTC day this walk belongs to, from `dayKey()` in `rng.ts`. */
  dayKey: string;
  /**
   * The day whose shared road is being walked. The same as `dayKey` for whoever
   * comes back the next day; an earlier one for whoever comes later, because the
   * road the last fire promised waits for them (`roadDayAfter`, run 594).
   */
  roadDay: string;
  phase: Phase;
  /** Arc distance along the day's road, in metres. Clamped to `[0, roadLengthM]`. */
  s: number;
  /** Time of day, derived from `s`. See `dayFractionAt`. */
  dayFraction: number;

  /** What is in the purse. Kept from day to day (run 505), and spent on cloaks; all ever earned is `totalCoins`. */
  coins: number;
  /** Today's audience delight. Reset at dawn. */
  delight: number;

  instrumentId: string;
  /** Every instrument the player may choose. Always contains `instrumentId`. */
  unlockedInstruments: string[];
  /** The cloak he is wearing, and those bought (`core/cloaks.ts`). The first is never listed. */
  cloakId: string;
  cloaks: string[];
  /**
   * The song pinned for the walk, or null to wander the songbook's rotation.
   *
   * A plain id rather than anything from the songbook, for the same reason
   * `instrumentId` is a plain string: this module must stay loadable without
   * the catalogue behind it. An id this build has never heard of is kept as
   * written and simply falls back to rotation downstream (`songForPass`),
   * so a save from a newer build does not lose the player's choice.
   */
  songChoice: string | null;
  /** Ids of road stops already played or resolved today, in the order they were reached. */
  visited: string[];
  /** Ids of the songs really played on this road, in order. The fire reads them back (M10). */
  tunes: string[];
  /**
   * Every song ever really played, once each, the latest last (run 528). Walk
   * counts are kept only for a pinned tune, so whoever wandered had carried
   * nothing: one song at the festival, and "New today" over a tune they knew.
   */
  known: string[];
  /**
   * On how many roads each was played (run 529): `core/byHeart.ts` asks for the
   * ones heard most. Never shown.
   */
  roads: Record<string, number>;
  /** The road tunes last asked for by heart, the latest last. */
  hearts: string[];
  /**
   * Who was met lately, by encounter id, the oldest first. Unlike `visited` it
   * outlives the day (run 497): the road held it in memory only, so one meeting
   * in four of a first week was with somebody just met. Never shown or counted.
   */
  met: string[];
  /**
   * Whose next meeting is told as somebody who knows him (`meetingAgain.ts`), by
   * encounter id. By turns: a second meeting takes the id out again. Never shown or counted.
   */
  toldOnce: string[];

  /**
   * Which leg of this calendar day's walking this is. 0 is the shared daily
   * road everyone walks; 1 and up are the moonlit roads an eager player
   * opens by walking on from the campfire (`startNextLeg`), seeded by
   * day+leg so they are deterministic without being communal. Reset to 0 by
   * the day rollover: every new dawn starts on the shared road.
   */
  legIndex: number;

  /**
   * Whether this leg's campfire rehearsal has been played (DESIGN.md: at
   * each campfire the player may attempt the carried song without the
   * notes — one attempt, so the fire's asking stays an occasion rather
   * than a grind loop). Road-shaped state: a new leg or a new day brings a
   * new fire, and the fire asks again.
   */
  rehearsed: boolean;
  /** The line this fire asked for, and how far it got. Null until it is taken up. */
  fireLine: KeptLine | null;

  totalMetres: number;
  totalCoins: number;
  totalEncounters: number;
  campfires: number;
  /** Festivals performed, lifetime. The first one is the v1.0 arc's summit. */
  festivals: number;
  /** `campfires` as it stood when the last festival was played, 0 before the first. The next is counted from here. */
  festivalAt: number;
  /** The songs that festival heard, by id, so the next one asks for others first. */
  festivalHeard: string[];

  /** Today's moments, oldest first. Capped — see `MAX_JOURNAL_ENTRIES`. */
  journal: JournalEntry[];
}

/**
 * First light and dusk as fractions of a 24-hour day.
 *
 * Not 0 and 1: a road that started at midnight would spend its first stretch
 * in the dark, and one that ended at midnight would spend its last stretch
 * there too, which wastes the two prettiest parts of the cycle on an empty
 * road. 0.278 is twenty to seven in the morning and 0.90 is a little
 * after nine at night, which puts the whole golden afternoon in the middle of
 * the walk where the busking spots are.
 *
 * It was 0.22 until run 524: the sun was still under the hill in the one
 * picture that waits for the first tap. Then 0.245 until run 589: up, but so
 * low that the lane was murky.
 */
export const DAWN_FRACTION = 0.278;
export const DUSK_FRACTION = 0.9;

/**
 * How many legs (nights by the fire) the Festival of the Long Road sits
 * from the first step. DESIGN.md's "The true goal" gives the band 12-15;
 * thirteen is the choice within it — about two weeks of one-leg days, or
 * meaningfully sooner for a household that walks moonlit roads, and it
 * keeps the arc long enough that the by-heart ladder has real nights to
 * climb. Counted against `campfires`, the lifetime nights figure: a night
 * by the fire is a leg of the pilgrimage wherever it was slept, including
 * every night walked before this constant existed.
 */
export const FESTIVAL_LEGS = 13;

/** The instrument every bard starts with. Duplicated from `instruments.ts` rather than imported — see the file header. */
export const DEFAULT_INSTRUMENT_ID = 'lute';

/**
 * A day holds perhaps thirty notable moments. The cap is not a design limit,
 * it is a guard: a caller stuck in a loop must not be able to grow the
 * persisted record without bound. When it bites, the *oldest* entries go,
 * because the campfire recap reads the end of the day.
 */
export const MAX_JOURNAL_ENTRIES = 80;

/** Same reasoning, for the two id lists. A day's road has far fewer stops than this. */
const MAX_VISITED = 256;
const MAX_UNLOCKED = 64;
const MAX_TUNES = 32;
/** About six days of meetings, at two a leg (run 525; it was 8 when a leg had one and a half). */
export const MET_REMEMBERED = 12;
/** More than there are people and animals to meet. */
export const MAX_TOLD_ONCE = 48;

/** More than any festival asks for (`FESTIVAL_SET_MAX`). */
const MAX_FESTIVAL_HEARD = 8;

/** Room for both songbooks and a family's shelf. */
const MAX_KNOWN = 64;

export const PHASES: readonly Phase[] = Object.freeze<Phase[]>([
  'waking',
  'walking',
  'busking',
  'encounter',
  'resting',
]);

/**
 * Which phase may follow which.
 *
 * The shape is deliberately a star around `walking`: the road is the hub and
 * everything else is a stop off it. You cannot go from a busking spot
 * straight into an encounter, because in the fiction you have to pick your
 * case up and walk on first, and in the code that rule is what guarantees
 * every side scene has exactly one exit to tear down against.
 *
 * `resting` has no successors. A day ends once; the way to the next day is
 * `startNewDay`, not a transition. Self-transitions are absent too, and that
 * matters for more than tidiness: re-entering `encounter` must not be able
 * to bump `totalEncounters` a second time.
 */
export const LEGAL_TRANSITIONS: Readonly<Record<Phase, readonly Phase[]>> = Object.freeze({
  waking: Object.freeze<Phase[]>(['walking']),
  walking: Object.freeze<Phase[]>(['busking', 'encounter', 'resting']),
  busking: Object.freeze<Phase[]>(['walking']),
  encounter: Object.freeze<Phase[]>(['walking']),
  resting: Object.freeze<Phase[]>([]),
});

/** The one key this module owns. Exported so a future "forget me" control has something to remove. */
export const JOURNEY_STORAGE_KEY = 'wb.journey.v1';

const SCHEMA_VERSION = 1;
const SAVE_THROTTLE_MS = 4000;

// ---------------------------------------------------------------------------
// Time of day
// ---------------------------------------------------------------------------

/**
 * Where on the dawn→dusk arc a position on the road falls.
 *
 * Linear, not eased. An eased curve would make the sky linger at dawn and at
 * dusk, which sounds nicer and is wrong here: the busking spots are spread
 * evenly along the road, so easing would give most of them the same light.
 * The road's own pacing — where the stops are, where the biomes change — is
 * what should make the day feel uneven, not a curve applied on top of it.
 *
 * A road of no length is a generator bug rather than a play state, so this
 * answers the leg's own first light for it: it is the least misleading
 * thing to say when we cannot know how far along you are.
 *
 * A moonlit leg (`legIndex` >= 1) walks the *other* arc of the same clock:
 * dusk through midnight to the next dawn. The span wraps past 1.0, so the
 * result is taken mod 1 — every consumer of `dayFraction` already treats
 * the value as a position on a circular day (the sky's own keyframes cover
 * the night), and dusk-to-dawn is exactly the stretch the daytime mapping
 * never visits. Every moonlit leg walks the same night arc rather than
 * pushing later into a second day: the fiction is "walking on into the
 * night", however many times the player does it, not an accelerating
 * calendar.
 */
export function dayFractionAt(s: number, roadLengthM: number, legIndex = 0): number {
  const moonlit = Math.max(0, Math.floor(finiteOr(legIndex, 0))) >= 1;
  if (!Number.isFinite(roadLengthM) || roadLengthM <= 0) {
    return moonlit ? DUSK_FRACTION : DAWN_FRACTION;
  }
  const t = clamp01(finiteOr(s, 0) / roadLengthM);
  if (!moonlit) return DAWN_FRACTION + (DUSK_FRACTION - DAWN_FRACTION) * t;
  const nightSpan = 1 - (DUSK_FRACTION - DAWN_FRACTION);
  return (DUSK_FRACTION + nightSpan * t) % 1;
}

/**
 * The hour on show, moved `share` (0..1) of the way to the hour it is, by the short
 * way round the clock. Straight across, a night walk's step past midnight (0.999 to
 * 0.001) ran the sky back through sunset, noon and morning in three seconds (run 511).
 */
export function towardHour(shown: number, hour: number, share: number): number {
  let gap = hour - shown;
  gap -= Math.round(gap);
  return (((shown + gap * share) % 1) + 1) % 1;
}

/**
 * Whether the campfire at the end of the road has been reached. Does not
 * itself end the day — sitting down is `enterPhase(state, 'resting')`, and
 * keeping the two apart is what lets a player linger at the last vista.
 *
 * A degenerate road length answers no. Saying yes would let a generator bug
 * end the day the instant it began, which is the failure that is hardest to
 * recognise from the outside.
 */
export function hasArrived(state: object, roadLengthM: number): boolean {
  if (!Number.isFinite(roadLengthM) || roadLengthM <= 0) return false;
  return normalize(state).s >= roadLengthM;
}

// ---------------------------------------------------------------------------
// The state machine
// ---------------------------------------------------------------------------

/** A fresh walk, at the roadside at first light, with no history at all. */
export function createJourney(dayKey: string, roadLengthM: number): JourneyState {
  return {
    dayKey: typeof dayKey === 'string' ? dayKey : '',
    roadDay: typeof dayKey === 'string' ? dayKey : '',
    phase: 'waking',
    s: 0,
    dayFraction: dayFractionAt(0, roadLengthM),
    coins: 0,
    delight: 0,
    instrumentId: DEFAULT_INSTRUMENT_ID,
    unlockedInstruments: [DEFAULT_INSTRUMENT_ID],
    cloakId: FIRST_CLOAK.id,
    cloaks: [],
    songChoice: null,
    visited: [],
    tunes: [],
    known: [],
    roads: {},
    hearts: [],
    met: [],
    toldOnce: [],
    legIndex: 0,
    rehearsed: false,
    fireLine: null,
    totalMetres: 0,
    totalCoins: 0,
    totalEncounters: 0,
    campfires: 0,
    festivals: 0,
    festivalAt: 0,
    festivalHeard: [],
    journal: [],
  };
}

/**
 * Walk `deltaMetres` further along the road.
 *
 * Distance only accrues while `walking`. Standing at a busking spot or
 * sitting at a fire does not move you down the road, and enforcing that here
 * rather than in the scene means the state machine alone decides when the
 * campfire becomes reachable — a scene that forgets to stop feeding the
 * walk cannot skip the player past a stop they are standing in.
 *
 * A negative delta is treated as zero rather than as walking backwards. In
 * practice it means a frame timer went backwards or a camera rig glitched,
 * and honouring it would un-reach stops and rewind the sky, which looks far
 * more broken than standing still for a frame does.
 *
 * `totalMetres` is credited with the distance *actually* covered, so walking
 * into the end of the road does not inflate the lifetime figure.
 */
export function advance(state: object, deltaMetres: number, roadLengthM: number): JourneyState {
  const next = normalize(state);

  // A road of no length is a generator bug rather than a play state, and the
  // safe reading of it is that there is nowhere to walk. Treating it as an
  // unbounded road — which is what falling back to an infinite limit here
  // would do — lets `s` and `totalMetres` climb for ever on a road that does
  // not exist, and lifetime metres are what unlock instruments. A bad road
  // should cost the player nothing and should not hand them the catalogue
  // either. This mirrors `hasArrived`, which refuses to end the day on one.
  if (!Number.isFinite(roadLengthM) || roadLengthM <= 0) {
    next.dayFraction = dayFractionAt(0, roadLengthM, next.legIndex);
    return next;
  }

  if (next.phase === 'walking') {
    const delta = Math.max(0, finiteOr(deltaMetres, 0));
    const moved = Math.min(next.s + delta, roadLengthM);
    // The credit is floored at zero, not taken as the bare difference. A
    // stored `s` can be *longer* than the road being walked — a deploy landed
    // a shorter road under a save made this morning, which is an ordinary
    // event in a game that ships several times a day. Pulling the bard back
    // onto the road is right; billing them for the walk back is not, and the
    // bare difference would do exactly that, eating metres they really walked
    // and possibly taking an instrument back out of the case.
    next.totalMetres += Math.max(0, moved - next.s);
    next.s = moved;
  } else {
    // Clamp anyway, for the same reason: standing still on a road that has
    // since got shorter should still put the bard somewhere on it.
    next.s = Math.min(next.s, roadLengthM);
  }

  next.dayFraction = dayFractionAt(next.s, roadLengthM, next.legIndex);
  return next;
}

/** Whether `phase` is a legal next phase from where the journey is now. */
export function canEnter(state: object, phase: string): boolean {
  const current = normalize(state).phase;
  return isPhase(phase) && LEGAL_TRANSITIONS[current].includes(phase);
}

/**
 * Move to `phase`, or return the journey unchanged if that move is not legal.
 *
 * Refusing rather than throwing is a considered choice. The callers are
 * scenes reacting to touch input and to a walk that is still running for a
 * frame or two after a transition has been requested; a double-tap on
 * "perform" arriving after the busk has already started is ordinary, not
 * exceptional. Callers that want to know first can ask `canEnter`.
 *
 * The two lifetime counters that key off a transition are bumped here, and
 * only on a legal one, which is why self-transitions are illegal.
 */
export function enterPhase(state: object, phase: string): JourneyState {
  const next = normalize(state);
  if (!isPhase(phase) || !LEGAL_TRANSITIONS[next.phase].includes(phase)) return next;

  next.phase = phase;
  if (phase === 'encounter') next.totalEncounters += 1;
  // A night by the fire counts wherever you made camp. If a scene ever lets a
  // tired bard stop short of the end, that is still a night by the fire.
  if (phase === 'resting') next.campfires += 1;
  return next;
}

/** The day is over once the bard has stopped for the night. Arriving at the campfire is not enough; sitting down is. */
export function isDayComplete(state: object): boolean {
  return normalize(state).phase === 'resting';
}

/** Tonight's line has got this far. */
export function noteFireLine(state: object, line: KeptLine): JourneyState {
  const next = normalize(state);
  next.fireLine = keptLine(line);
  return next;
}

/** The fire has heard this leg's rehearsal. One attempt per campfire — see the field's note. */
export function noteRehearsal(state: object, songId = ''): JourneyState {
  const next = normalize(state);
  next.rehearsed = true;
  if (songId) next.hearts = [...next.hearts.filter((id) => id !== songId), songId].slice(-HEARTS_REMEMBERED);
  return next;
}

/** The festival has heard these songs. Banked eagerly, like every lifetime figure. */
export function noteFestival(state: object, heard: readonly string[] = []): JourneyState {
  const next = normalize(state);
  next.festivals += 1;
  next.festivalAt = next.campfires;
  next.festivalHeard = stringList(heard, MAX_FESTIVAL_HEARD);
  return next;
}

// ---------------------------------------------------------------------------
// The pilgrimage
// ---------------------------------------------------------------------------

/**
 * Fires sat at since the last festival, or since setting out. The festival comes
 * round again (M98, run 528), counted from the night it was really played.
 */
export function firesToward(state: object): number {
  const { campfires, festivalAt } = normalize(state);
  return campfires - festivalAt;
}

/**
 * How many nights by the fire still stand between the bard and the next
 * Festival of the Long Road. Zero means the festival gate is in sight —
 * whether the arrival scene exists yet is the render layer's business.
 */
export function legsToFestival(state: object): number {
  return Math.max(0, FESTIVAL_LEGS - firesToward(state));
}

/** Whether the pilgrimage has covered its distance. */
export function festivalReached(state: object): boolean {
  return legsToFestival(state) === 0;
}

/**
 * Walk on from the campfire into the night — the moonlit road.
 *
 * Only a resting bard can do it (the campfire's craft is what makes
 * stopping feel complete; walking on is a choice made *at* the fire, not a
 * way to skip it), and it is deliberately not an `enterPhase` transition:
 * a new leg is a new road, so it resets everything that describes *this
 * road* — the walk, the itinerary, the journal page — exactly as the day
 * rollover does, while keeping the whole day's purse, because it is still
 * today. `legIndex` ticks up, which is what tells the road builder to lay
 * a moonlit road (`legSeed`/`legRoadKey` in rng.ts) instead of the shared
 * one, and the sky opens at dusk rather than dawn.
 *
 * Nothing gates it. An eager Saturday can walk as many legs as it likes;
 * each one still ends at a campfire that counts. The kindness constraint
 * lives in what is absent: no bonus for the extra legs beyond the walk
 * itself, so there is nothing here to feel behind on.
 */
export function startNextLeg(state: object): JourneyState {
  const previous = normalize(state);
  if (previous.phase !== 'resting') return previous;
  const legIndex = previous.legIndex + 1;
  return {
    dayKey: previous.dayKey,
    roadDay: previous.roadDay,
    phase: 'waking',
    s: 0,
    dayFraction: dayFractionAt(0, 1, legIndex),
    coins: previous.coins,
    delight: previous.delight,
    instrumentId: previous.instrumentId,
    unlockedInstruments: previous.unlockedInstruments.slice(),
    cloakId: previous.cloakId,
    cloaks: previous.cloaks.slice(),
    songChoice: previous.songChoice,
    visited: [],
    tunes: [],
    known: previous.known.slice(),
    roads: { ...previous.roads },
    hearts: previous.hearts.slice(),
    met: previous.met.slice(),
    toldOnce: previous.toldOnce.slice(),
    legIndex,
    // A new fire, a new asking.
    rehearsed: false,
    fireLine: null,
    totalMetres: previous.totalMetres,
    totalCoins: previous.totalCoins,
    totalEncounters: previous.totalEncounters,
    campfires: previous.campfires,
    festivals: previous.festivals,
    festivalAt: previous.festivalAt,
    festivalHeard: previous.festivalHeard.slice(),
    journal: [],
  };
}

// ---------------------------------------------------------------------------
// Things that happen along the way
// ---------------------------------------------------------------------------

/** Remember who was just met, so the next few meetings are with somebody else. */
export function noteMet(state: object, encounterId: string): JourneyState {
  const next = normalize(state);
  if (typeof encounterId !== 'string' || encounterId === '') return next;
  next.met = [...next.met.filter((id) => id !== encounterId), encounterId].slice(-MET_REMEMBERED);
  next.toldOnce = next.toldOnce.includes(encounterId)
    ? next.toldOnce.filter((id) => id !== encounterId)
    : [...next.toldOnce, encounterId].slice(-MAX_TOLD_ONCE);
  return next;
}

/**
 * Append a journal line.
 *
 * `s` and `dayFraction` default to wherever the journey currently is, so the
 * ordinary call is `recordEntry(state, { kind: 'busk', line })` and a caller
 * cannot accidentally stamp a moment with the wrong place. `kind` is a free
 * string rather than a union because the journal is a readout: a new kind of
 * moment should not require editing this file, and nothing here branches on
 * the value.
 *
 * An entry whose `line` is not a string is dropped. A journal line that is
 * not text is not a journal line, and quietly storing `undefined` would
 * surface as the word "undefined" in the campfire recap.
 */
export function recordEntry(state: object, entry: object): JourneyState {
  const next = normalize(state);
  const raw = asRecord(entry);
  if (typeof raw.line !== 'string') return next;

  // An overridden stamp is put through the same bounds `journalList` applies
  // on the way in from disk. Without that, an entry means one thing until the
  // state is next normalized and something else afterwards, and the recap
  // tints its lines from `dayFraction` — a value of 50 would light one line of
  // the campfire recap like nothing else on the page.
  next.journal = next.journal.concat({
    s: Math.max(0, finiteOr(raw.s, next.s)),
    dayFraction: clamp01(finiteOr(raw.dayFraction, next.dayFraction)),
    kind: typeof raw.kind === 'string' && raw.kind !== '' ? raw.kind : 'note',
    line: raw.line,
  });
  if (next.journal.length > MAX_JOURNAL_ENTRIES) {
    next.journal = next.journal.slice(next.journal.length - MAX_JOURNAL_ENTRIES);
  }
  return next;
}

/**
 * Mark a road stop as done, by its `RoadStop.id`.
 *
 * De-duplicating rather than counting is what makes the list safe to write
 * from a scene's teardown, which can run twice on a fast back-and-forth. The
 * order is preserved because the campfire recap walks it as an itinerary.
 */
export function visitStop(state: object, stopId: string): JourneyState {
  const next = normalize(state);
  if (typeof stopId !== 'string' || stopId === '' || next.visited.includes(stopId)) return next;
  next.visited = next.visited.concat(stopId).slice(-MAX_VISITED);
  return next;
}

/** Remember that a song was played on this road, by its id. Once each. */
export function noteTune(state: object, songId: string): JourneyState {
  const next = normalize(state);
  if (typeof songId !== 'string' || songId === '') return next;
  next.known = [...next.known.filter((id) => id !== songId), songId].slice(-MAX_KNOWN);
  if (next.tunes.includes(songId)) return next;
  next.tunes = next.tunes.concat(songId).slice(-MAX_TUNES);
  next.roads[songId] = Math.min(9999, (next.roads[songId] ?? 0) + 1);
  return next;
}

/**
 * Take payment for a performance or a gift.
 *
 * Adds to the purse and to the lifetime total in the same step, because
 * those two must never disagree — see the file header on eager banking.
 * Negative and non-finite amounts are ignored rather than clamped into
 * something: coins only ever leave by `wearCloak`, so a negative payout is a
 * caller's arithmetic bug.
 */
export function earn(state: object, coins: number, delight = 0): JourneyState {
  const next = normalize(state);
  const c = Math.max(0, finiteOr(coins, 0));
  const d = Math.max(0, finiteOr(delight, 0));
  next.coins += c;
  next.totalCoins += c;
  next.delight += d;
  return next;
}

/** Add an instrument to the case. Idempotent, so an unlock check can run every frame. */
export function unlockInstrument(state: object, instrumentId: string): JourneyState {
  const next = normalize(state);
  if (typeof instrumentId !== 'string' || instrumentId === '') return next;
  if (next.unlockedInstruments.includes(instrumentId)) return next;
  next.unlockedInstruments = next.unlockedInstruments.concat(instrumentId).slice(-MAX_UNLOCKED);
  return next;
}

/**
 * Pick up an instrument. Refuses one that is not unlocked, so a stale menu or
 * a hand-edited save cannot put an instrument in the player's hands that the
 * audio layer has no voice for.
 */
export function chooseInstrument(state: object, instrumentId: string): JourneyState {
  const next = normalize(state);
  if (!next.unlockedInstruments.includes(instrumentId)) return next;
  next.instrumentId = instrumentId;
  return next;
}

/**
 * Put a cloak on, paying for it the first time. Without the coins, or with an
 * id nobody sells, nothing changes.
 */
export function wearCloak(state: object, cloakId: string): JourneyState {
  const next = normalize(state);
  const cloak = CLOAKS.find(({ id }) => id === cloakId);
  if (!cloak) return next;
  const cost = costOf(cloak, next.cloaks);
  if (cost > next.coins) return next;
  next.coins -= cost;
  if (cost > 0) next.cloaks = next.cloaks.concat(cloak.id);
  next.cloakId = cloak.id;
  return next;
}

/**
 * Pin one song for the walk, or hand the rotation back with `null`.
 *
 * Unlike `chooseInstrument` there is no unlock list to check against — every
 * song in the book is the player's to learn from the first step, because
 * choosing what to learn is the point (DESIGN.md, "Choose a song"). Anything
 * that is not a non-empty string is read as "wander".
 */
export function chooseSong(state: object, songId: string | null): JourneyState {
  const next = normalize(state);
  next.songChoice = typeof songId === 'string' && songId !== '' ? songId : null;
  return next;
}

// ---------------------------------------------------------------------------
// The day rollover
// ---------------------------------------------------------------------------

/** Less far along than this and the road has been opened, not walked. */
export const SETTING_OUT_M = 50;

/**
 * Which day's road is walked by somebody who comes back on `dayKey`.
 *
 * The fire names tomorrow's road and draws its lands, and that road waits
 * however long they are away: with a road a day, whoever walks every other day
 * was promised one and given another every time (M172, run 594). A road opened
 * and not set out on goes on waiting. One left halfway does not: nothing was
 * promised there, and its start has been seen.
 */
function roadDayAfter(previous: JourneyState, dayKey: string): string {
  if (dayKey === previous.dayKey) return dayKey;
  // Any moonlit leg began at a fire that made the same promise.
  if (previous.phase === 'resting' || previous.legIndex > 0) {
    const promised = nextDayKey(previous.dayKey);
    return promised === previous.dayKey ? dayKey : promised;
  }
  const waiting = previous.campfires > 0 && previous.s < SETTING_OUT_M && previous.roadDay !== '';
  return waiting ? previous.roadDay : dayKey;
}

/** The seed of the road a journey is on, and the key its stops are named by. */
export function roadWalked({ dayKey, roadDay, legIndex }: Pick<JourneyState, 'dayKey' | 'roadDay' | 'legIndex'>): { seed: number; key: string } {
  const day = legIndex > 0 ? dayKey : roadDay;
  return { seed: legSeed(day, legIndex), key: legRoadKey(day, legIndex) };
}

/**
 * Close out a journey and open a fresh one for `dayKey`.
 *
 * Kept and reset by the same rule everywhere: anything that describes *this
 * road* is reset, anything that describes *this bard* is kept. So the walk,
 * the itinerary and the journal go; the purse, the lifetime totals, the
 * instrument in hand, the case and the cloaks stay.
 *
 * Unconditional — it does not check whether the day has actually changed.
 * The comparison belongs to the caller that knows which day it is asking
 * about (`loadJourney`), and keeping it out of here means "start this day
 * over" is expressible too.
 */
export function startNewDay(state: object, dayKey: string): JourneyState {
  const previous = normalize(state);
  return {
    dayKey: typeof dayKey === 'string' ? dayKey : '',
    roadDay: typeof dayKey === 'string' ? roadDayAfter(previous, dayKey) : '',
    phase: 'waking',
    s: 0,
    dayFraction: DAWN_FRACTION,
    coins: previous.coins,
    delight: 0,
    instrumentId: previous.instrumentId,
    unlockedInstruments: previous.unlockedInstruments.slice(),
    cloakId: previous.cloakId,
    cloaks: previous.cloaks.slice(),
    // The song being learnt describes the bard, not the road: repetition
    // across days is the whole mechanism, so a new dawn keeps the choice.
    songChoice: previous.songChoice,
    visited: [],
    tunes: [],
    known: previous.known.slice(),
    roads: { ...previous.roads },
    hearts: previous.hearts.slice(),
    met: previous.met.slice(),
    toldOnce: previous.toldOnce.slice(),
    // Every dawn is a shared daily road, however far last night's moonlit
    // walking went.
    legIndex: 0,
    rehearsed: false,
    fireLine: null,
    totalMetres: previous.totalMetres,
    totalCoins: previous.totalCoins,
    totalEncounters: previous.totalEncounters,
    campfires: previous.campfires,
    festivals: previous.festivals,
    festivalAt: previous.festivalAt,
    festivalHeard: previous.festivalHeard.slice(),
    journal: [],
  };
}

/** A walk left for less than this is still the same walk, whatever the date. */
export const SAME_WALK_MS = 4 * 3_600_000;
/** At the fire the leg is over, so only a glance away counts as the same visit. */
export const SAME_FIRE_MS = 10 * 60_000;

/**
 * Whether a bard left for `awayMs` stays on their road although the day has
 * changed. The day turns at midnight UTC, which is tea time in America, so
 * without this a phone call at the wrong minute cost a child half a walk.
 */
export function staysOnRoad(phase: Phase, awayMs: number): boolean {
  if (!(awayMs >= 0)) return false;
  return awayMs < (phase === 'resting' ? SAME_FIRE_MS : SAME_WALK_MS);
}

// ---------------------------------------------------------------------------
// Persistence
// ---------------------------------------------------------------------------

type StoredEntry = [s: number, dayFraction: number, kind: string, line: string];

interface Stored {
  v: number;
  day: string;
  /** `roadDay`, when it is not `day`. Absent in saves from before run 594 too. */
  road?: string;
  /** When this was written, epoch ms. Absent in saves from before run 430. */
  t?: number;
  phase: string;
  s: number;
  f: number;
  coins: number;
  delight: number;
  instrument: string;
  unlocked: string[];
  /** Absent in saves from before run 505, whose purse was emptied each morning. */
  cloak?: string;
  cloaks?: string[];
  /** Pinned song id, or null while wandering. Absent in pre-v0.8 saves, which reads as null. */
  song?: string | null;
  /** Which leg of the day this walk is. Absent in pre-v1.0 saves, which reads as 0 — the shared road. */
  leg?: number;
  /** 1 when this leg's rehearsal has been played. Absent reads as not yet — the fire asks. */
  rh?: 1;
  /** Tonight's line at the fire. Absent until it is taken up. */
  line?: KeptLine;
  /** Festivals performed, lifetime. Absent in pre-v1.0 saves, which reads as 0. */
  fests?: number;
  /** Absent in saves from before run 528: see `lastFestivalAt`. */
  festAt?: number;
  heard?: string[];
  visited: string[];
  /** Absent in saves from before run 431, which reads as none. */
  tunes?: string[];
  /** Absent in saves from before run 528, which reads as today's tunes. */
  known?: string[];
  /** Absent in saves from before run 529, which reads as one road for each tune known. */
  roads?: Record<string, number>;
  hearts?: string[];
  /** Absent in saves from before run 497, which reads as nobody. */
  met?: string[];
  once?: string[];
  metres: number;
  earned: number;
  encounters: number;
  campfires: number;
  journal: StoredEntry[];
}

let lastSaveMs = 0;

/**
 * Write the journey out.
 *
 * Throttled, because `s` changes every frame and a synchronous
 * `localStorage` write costs about a millisecond — sixty of those a second
 * is a visible stutter on a cheap phone for no benefit. `force` is for the
 * moments where the next chance may not come: a phase change, a payout, and
 * above all page-hide. The same `force`/`nowMs` shape as `saveScaffold` in
 * `scaffoldStorage.ts`, so there is one convention in the codebase rather
 * than two.
 *
 * Journal entries are stored as tuples. Field names would be about a third
 * of the payload at eighty entries, and this is the one record that can grow
 * during a day.
 */
export function saveJourney(state: object, force = false, nowMs: number = Date.now()): void {
  const now = finiteOr(nowMs, 0);
  // `now >= lastSaveMs` in the guard so a clock that jumps backwards (a
  // timezone change, an NTP correction) does not stall saving until it has
  // caught up again.
  if (!force && now >= lastSaveMs && now - lastSaveMs < SAVE_THROTTLE_MS) return;
  const store = storage();
  if (!store) return;
  lastSaveMs = now;

  try {
    const j = normalize(state);
    const record: Stored = {
      v: SCHEMA_VERSION,
      day: j.dayKey,
      ...(j.roadDay !== j.dayKey ? { road: j.roadDay } : {}),
      t: now,
      phase: j.phase,
      s: round(j.s, 1),
      f: round(j.dayFraction, 4),
      coins: round(j.coins, 2),
      delight: round(j.delight, 2),
      instrument: j.instrumentId,
      unlocked: j.unlockedInstruments,
      cloak: j.cloakId,
      cloaks: j.cloaks,
      song: j.songChoice,
      leg: j.legIndex,
      ...(j.rehearsed ? { rh: 1 as const } : {}),
      ...(j.fireLine ? { line: j.fireLine } : {}),
      visited: j.visited,
      tunes: j.tunes,
      known: j.known,
      roads: j.roads,
      hearts: j.hearts,
      met: j.met,
      once: j.toldOnce,
      metres: round(j.totalMetres, 1),
      earned: round(j.totalCoins, 2),
      encounters: Math.round(j.totalEncounters),
      campfires: Math.round(j.campfires),
      fests: Math.round(j.festivals),
      festAt: j.festivalAt,
      heard: j.festivalHeard,
      journal: j.journal.map((e): StoredEntry => [round(e.s, 1), round(e.dayFraction, 4), e.kind, e.line]),
    };
    store.setItem(bookmarkKey(JOURNEY_STORAGE_KEY), JSON.stringify(record));
  } catch {
    // Quota, private browsing, partitioned storage. The walk continues; the
    // player simply resumes at dawn next time, which is the honest failure.
  }
}

/**
 * Read the journey back for the day being asked about.
 *
 * Three outcomes, and the middle one is the whole point of the function:
 * there is no record (null — the caller calls `createJourney`); there is a
 * record from *another* day, in which case that day is closed out and a
 * fresh one is handed back carrying the lifetime totals; or there is today's
 * record, resumed as it stood.
 *
 * A record from a schema version this build does not know is discarded
 * rather than salvaged. Its field *names* might match while their meanings
 * have moved, and a lifetime total read out of the wrong field is worse than
 * a lost one. A future version bump therefore has to bring an explicit
 * migration with it; there is deliberately nothing here that would let one
 * be forgotten quietly.
 *
 * Reads never write. The rolled-over state is not persisted until the caller
 * saves it, so a player who opens the tab and closes it again has not yet
 * spent their previous day.
 */
/**
 * Whether a bookmark holds any journey at all (task 157). Read-only and
 * deliberately shallow — the road sign only needs to know whether the
 * other bench cushion is occupied, never anything about how far that
 * bookmark walked.
 */
/**
 * The other bookmark's journal, read without waking it (task 157 piece
 * 3). Raw and side-effect-free on purpose: `loadJourney` normalizes and
 * rolls the day over for the bookmark that is about to PLAY, and reading
 * a sibling's pages must never do either. Only the pages come back —
 * their day's name and their prose lines — never coins, metres, legs, or
 * anything else the record holds, which is the research's ethics rule
 * ("pages, not progress") enforced by the return type.
 */
export interface PeekedJournal {
  dayKey: string;
  roadDay: string;
  legIndex: number;
  entries: Array<{ line: string; dayFraction: number; kind: string }>;
}

export function peekJournal(bookmark: 0 | 1): PeekedJournal | null {
  const store = storage();
  if (!store) return null;
  try {
    const raw = store.getItem(bookmarkKey(JOURNEY_STORAGE_KEY, bookmark));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { day?: unknown; road?: unknown; leg?: unknown; journal?: unknown } | null;
    if (!parsed || typeof parsed.day !== 'string') return null;
    const journal = Array.isArray(parsed.journal) ? parsed.journal : [];
    const entries = journal
      .filter(
        (e): e is [number, number, string, string] =>
          Array.isArray(e) && typeof e[3] === 'string' && typeof e[2] === 'string',
      )
      .map((e) => ({
        line: e[3],
        dayFraction: typeof e[1] === 'number' && Number.isFinite(e[1]) ? e[1] : 0.5,
        kind: e[2],
      }));
    return {
      dayKey: parsed.day,
      roadDay: typeof parsed.road === 'string' ? parsed.road : parsed.day,
      legIndex: Math.max(0, Math.floor(finiteOr(parsed.leg, 0))),
      entries,
    };
  } catch {
    return null;
  }
}

export function hasJourneyRecord(bookmark: 0 | 1): boolean {
  const store = storage();
  if (!store) return false;
  try {
    return store.getItem(bookmarkKey(JOURNEY_STORAGE_KEY, bookmark)) !== null;
  } catch {
    return false;
  }
}

export function loadJourney(dayKey: string, nowMs?: number): JourneyState | null {
  const store = storage();
  if (!store) return null;

  try {
    const raw = store.getItem(bookmarkKey(JOURNEY_STORAGE_KEY));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Stored> | null;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    if (parsed.v !== SCHEMA_VERSION) return null;

    // Everything below is fed through `normalize`, the same validator every
    // other entry point uses. Two validators for one shape drift apart, and
    // the one that drifts is always the storage one because it is the one
    // nobody exercises by playing.
    const candidate = normalize({
      dayKey: parsed.day,
      roadDay: parsed.road,
      phase: parsed.phase,
      s: parsed.s,
      dayFraction: parsed.f,
      // A purse from before coins bought anything gets back all it ever held.
      coins: Array.isArray(parsed.cloaks) ? parsed.coins : Math.max(finiteOr(parsed.coins, 0), finiteOr(parsed.earned, 0)),
      delight: parsed.delight,
      instrumentId: parsed.instrument,
      unlockedInstruments: parsed.unlocked,
      cloakId: parsed.cloak,
      cloaks: parsed.cloaks,
      songChoice: parsed.song,
      legIndex: parsed.leg,
      rehearsed: parsed.rh === 1,
      fireLine: parsed.line,
      visited: parsed.visited,
      tunes: parsed.tunes,
      known: parsed.known,
      roads: parsed.roads,
      hearts: parsed.hearts,
      met: parsed.met,
      // A save from before run 530 has only those met lately.
      toldOnce: parsed.once ?? parsed.met,
      totalMetres: parsed.metres,
      totalCoins: parsed.earned,
      totalEncounters: parsed.encounters,
      campfires: parsed.campfires,
      festivals: parsed.fests,
      festivalAt: parsed.festAt,
      festivalHeard: parsed.heard,
      journal: Array.isArray(parsed.journal)
        ? parsed.journal.map((e) =>
            Array.isArray(e) ? { s: e[0], dayFraction: e[1], kind: e[2], line: e[3] } : e
          )
        : [],
    });

    if (candidate.dayKey === dayKey) return candidate;
    // `nowMs` is the caller offering to finish yesterday's road (M6).
    if (nowMs !== undefined && candidate.phase !== 'resting' && candidate.s > 0) {
      const awayMs = nowMs - finiteOr(parsed.t, Number.NEGATIVE_INFINITY);
      if (staysOnRoad(candidate.phase, awayMs)) return candidate;
    }
    return startNewDay(candidate, dayKey);
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/**
 * Turn anything at all into a usable `JourneyState`, repairing rather than
 * rejecting wherever a sensible repair exists.
 *
 * Every exported function starts here, which is why they all take `object`
 * instead of `JourneyState`. The states this module is handed come off disk,
 * out of a scene that may have been mid-edit when it reloaded, and out of
 * tests; making the boundary total once is cheaper and far more honest than
 * dotting optional chaining through the state machine.
 */
function normalize(input: unknown): JourneyState {
  const raw = asRecord(input);

  const unlocked = stringList(raw.unlockedInstruments, MAX_UNLOCKED);
  // An unknown or missing instrument falls back to the first one in the case
  // rather than straight to the lute: a save that lost its `instrumentId` but
  // kept its unlocks should put something the player has earned in their hands.
  let instrumentId = typeof raw.instrumentId === 'string' && raw.instrumentId !== '' ? raw.instrumentId : '';
  if (instrumentId === '') instrumentId = unlocked[0] ?? DEFAULT_INSTRUMENT_ID;
  if (!unlocked.includes(instrumentId)) {
    unlocked.unshift(instrumentId);
    // Forcing the chosen instrument back in must not push the list past its
    // own cap. If it did, every save/load cycle would grow the record by one
    // and `stringList` would trim the front on the way back in — which is
    // where the chosen instrument now sits — so a real unlock would be lost
    // each time round. The oldest of the rest goes instead, as above.
    if (unlocked.length > MAX_UNLOCKED) unlocked.splice(1, unlocked.length - MAX_UNLOCKED);
  }

  const s = Math.max(0, finiteOr(raw.s, 0));
  const cloaks = stringList(raw.cloaks, MAX_UNLOCKED);
  const campfires = Math.max(0, Math.floor(finiteOr(raw.campfires, 0)));
  const festivals = Math.max(0, Math.floor(finiteOr(raw.festivals, 0)));

  return {
    dayKey: typeof raw.dayKey === 'string' ? raw.dayKey : '',
    roadDay: typeof raw.roadDay === 'string' ? raw.roadDay : typeof raw.dayKey === 'string' ? raw.dayKey : '',
    // An unrecognised phase resolves to `walking`, not `waking`. Walking is
    // the hub every other phase is reachable from, so it is the state a
    // confused save recovers from without replaying the morning.
    phase: isPhase(raw.phase) ? raw.phase : 'walking',
    s,
    dayFraction: clamp01(finiteOr(raw.dayFraction, DAWN_FRACTION)),
    coins: Math.max(0, finiteOr(raw.coins, 0)),
    delight: Math.max(0, finiteOr(raw.delight, 0)),
    instrumentId,
    unlockedInstruments: unlocked,
    cloakId: typeof raw.cloakId === 'string' && cloaks.includes(raw.cloakId) ? raw.cloakId : FIRST_CLOAK.id,
    cloaks,
    songChoice:
      typeof raw.songChoice === 'string' && raw.songChoice !== '' ? raw.songChoice : null,
    visited: stringList(raw.visited, MAX_VISITED),
    tunes: stringList(raw.tunes, MAX_TUNES),
    known: stringList(raw.known ?? raw.tunes, MAX_KNOWN),
    roads: roadCounts(raw.roads, stringList(raw.known ?? raw.tunes, MAX_KNOWN)),
    hearts: stringList(raw.hearts, HEARTS_REMEMBERED),
    met: stringList(raw.met, MET_REMEMBERED),
    toldOnce: stringList(raw.toldOnce, MAX_TOLD_ONCE),
    legIndex: Math.max(0, Math.floor(finiteOr(raw.legIndex, 0))),
    rehearsed: raw.rehearsed === true,
    fireLine: keptLine(raw.fireLine),
    totalMetres: Math.max(0, finiteOr(raw.totalMetres, 0)),
    totalCoins: Math.max(0, finiteOr(raw.totalCoins, 0)),
    totalEncounters: Math.max(0, Math.floor(finiteOr(raw.totalEncounters, 0))),
    campfires,
    festivals,
    festivalAt: festivals > 0 ? lastFestivalAt(raw.festivalAt, campfires) : 0,
    festivalHeard: stringList(raw.festivalHeard, MAX_FESTIVAL_HEARD),
    journal: journalList(raw.journal),
  };
}

/**
 * The fire the last festival was played at. A save from before that was written
 * down is taken to have played one every thirteen fires, so whoever walked on
 * past the first is always partway to the next: never at it unawares, never late.
 */
function lastFestivalAt(value: unknown, campfires: number): number {
  const at = Math.floor(finiteOr(value, 0));
  return at > 0 && at <= campfires ? at : campfires - (campfires % FESTIVAL_LEGS);
}

/** Counts for the tunes still known, so the list can't outgrow that one. */
function roadCounts(value: unknown, known: readonly string[]): Record<string, number> {
  const raw = asRecord(value);
  const counts: Record<string, number> = {};
  for (const id of known) counts[id] = Math.max(1, Math.floor(finiteOr(raw[id], 1)));
  return counts;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}

function isPhase(value: unknown): value is Phase {
  return typeof value === 'string' && (PHASES as readonly string[]).includes(value);
}

function finiteOr(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

function round(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/** De-duplicated, order-preserving, string-only, bounded. Keeps the *newest* when it overflows. */
function stringList(value: unknown, cap: number): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    if (typeof item !== 'string' || item === '' || seen.has(item)) continue;
    seen.add(item);
    out.push(item);
  }
  return out.length > cap ? out.slice(out.length - cap) : out;
}

function journalList(value: unknown): JournalEntry[] {
  if (!Array.isArray(value)) return [];
  const out: JournalEntry[] = [];
  for (const item of value) {
    const e = asRecord(item);
    if (typeof e.line !== 'string') continue;
    out.push({
      s: Math.max(0, finiteOr(e.s, 0)),
      dayFraction: clamp01(finiteOr(e.dayFraction, DAWN_FRACTION)),
      kind: typeof e.kind === 'string' && e.kind !== '' ? e.kind : 'note',
      line: e.line,
    });
  }
  return out.length > MAX_JOURNAL_ENTRIES ? out.slice(out.length - MAX_JOURNAL_ENTRIES) : out;
}

function storage(): Storage | null {
  try {
    const s = globalThis.localStorage;
    return s ?? null;
  } catch {
    return null;
  }
}
