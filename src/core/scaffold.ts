import { letterForStep } from './notation';

/**
 * The learning model (DESIGN.md "Pedagogy → Learning, not just exposure").
 *
 * A letter printed inside every note head forever is a crutch: a child can
 * read the letters and never learn the positions. So the letter is a
 * *scaffold*, and scaffolds have to fade or no memory is ever retrieved.
 *
 * It fades in TIME, not in opacity. As a staff position becomes familiar,
 * its letter arrives later and later in the note's flight — from present at
 * spawn, down to 350ms before the line (the floor, see `SUPPORT_LEAD_MS`).
 * A half-faded letter would still be readable and would teach nothing; a
 * letter that arrives 850ms late buys 850ms of genuine attempted recall.
 *
 * The governing safety rule is **fade the prompt, never the answer**: every
 * note shows its letter when it is struck *or* missed (see `core/reveal.ts`), so
 * a hidden letter is always answered and a miss never costs information.
 *
 * Honest about what it can measure: a tap proves timing, not reading — it's
 * confounded by melodic memory of a tune the child already knows. So this
 * is a *dosage* schedule driven by exposure, not an assessment. Which taps
 * count as exposure at all is `core/attention.ts`: drumming does not (run 445).
 * A note that goes by while somebody is playing takes back two of today's
 * steps (`passedBy`, runs 447 and 581), so a letter goes only from a place that is
 * caught more than two times in three. Below where the day began, only the fire, which asks for
 * a place by name, can bring a letter back.
 */

/**
 * How long before the hit line the letter becomes readable, per support
 * band. Band 4 = present for the whole 1800ms flight.
 *
 * Note the floor: even fully faded, the letter still arrives 350ms before
 * the tap. That is deliberate and load-bearing. A note only lives ~500ms
 * past the hit line before it fades out, so relying on an after-the-fact
 * reveal would leave a child roughly 400ms of *fading* letter to check
 * themselves against — which is answering the question by withholding the
 * answer. With the floor, the child still gets ~1450ms of blank flight to
 * recall in, and then always sees the answer in the same glance as the
 * tap. Retrieval, then confirmation, every single time.
 */
export const SUPPORT_LEAD_MS = [350, 600, 950, 1350, 1800];

/**
 * The same, for a line whose next note stands at the barline until it is tapped
 * (a meeting, `core/meetingStaff.ts`; M141, run 571). Below zero is after the
 * note has come to stand there.
 *
 * On the walk the letter has to be there before the tap, so all there is to
 * recall in is the flight, with a tune to keep up with. Here nothing hurries,
 * so a place at least half known stands a moment as a bare note. The answer still
 * always comes: it arrives by itself, and to somebody quicker than that the
 * struck note stays on the paper and says it (`ANSWER_MS` in `core/reveal.ts`).
 * The two bands of a beginner's first day are the walk's own.
 */
export const STANDING_LEAD_MS = [-1200, -700, -300, 1350, 1800];

export const MAX_SUPPORT = 4;
export const MAX_STRENGTH = 40;
/**
 * Most strength one sitting may add to a position, so a scaffold can't vanish
 * inside it. A place met for the first time gets half: its letter comes 450 ms
 * late by the end of the first leg and no later. A place that has been known
 * before comes back faster, up to the full cap (run 447).
 */
export const FIRST_SITTING_CAP = 6;
export const SESSION_GAIN_CAP = 12;
/** Peak strength that buys one more step a sitting. */
const PEAK_PER_STEP = 4;
const HIT_GAIN = 1;
/**
 * What a note that goes by takes back. Twice a hit, because a day never goes
 * below where it began: at one for one, somebody catching half the notes
 * still drifted up, and had half the places' letters coming late by the fourth
 * walk (M155, run 581). At two, a letter goes from a place caught more than two
 * times in three, and a steady player's month is the same as it was.
 */
const SLIP_LOSS = 2;
/** What needing the dot at the fire costs. */
const DOT_LOSS = 3;
/** Finding a place from its name, unshown, says more about reading than any tap in time. */
const FOUND_GAIN = 3;
/** Strength at which a position's letter is considered known well enough to transfer to the same letter elsewhere. */
const TRANSFER_STRENGTH = 20;
const TRANSFER_INIT = 6;
/**
 * Time away never takes a place below half its best, or below this if that is
 * less. Without it somebody who walks once a week would lose each week exactly
 * what a sitting gives, and stay where they were (run 447).
 */
const MOST_KEPT = 10;
const DECAY_PER_DAY = 1.5;
const DECAY_MAX_DAYS = 10;

/** Strength needed to *withdraw* support down to this band. */
const WITHDRAW_AT: Record<number, number> = { 3: 6, 2: 12, 1: 20, 0: 30 };
/**
 * Falling below this while in a band *restores* one band of support.
 *
 * Every gap here is wider than DOT_LOSS, so needing the dot once can never flip
 * a band on its own: a letter that comes and goes from one evening to the next
 * reads as the game being indecisive. Needing it twice brings help back.
 */
const RESTORE_BELOW: Record<number, number> = { 3: 3, 2: 8, 1: 15, 0: 26 };

export interface PositionState {
  strength: number;
  peak: number;
  /** Current support band, remembered so hysteresis has something to be hysteretic about. */
  band: number;
  /** Strength gained this sitting, never more than `cap`. */
  gained: number;
  /** What this sitting may add, set by how well the place was known when it began. */
  cap: number;
  /** Times it was found at the fire from its name alone. Absent is none. */
  found?: number;
  /** True when its name was not enough at the last fire that asked (`FireAnswers`), false when it was. Absent: never asked. */
  owed?: boolean;
  /** Its name was not enough the last time a fire asked, whether or not it is owed still (M234). */
  missed?: boolean;
}

export interface ScaffoldState {
  positions: Record<number, PositionState>;
  /** The lines the last twelve fires asked for (`rememberLine` in `core/fireLine.ts`), the oldest first. */
  lines?: string[];
}

export function createScaffold(): ScaffoldState {
  return { positions: {} };
}

/** What a sitting may add to a place whose best so far is `peak`. */
export function sittingCap(peak: number): number {
  return Math.min(SESSION_GAIN_CAP, FIRST_SITTING_CAP + Math.floor(peak / PEAK_PER_STEP));
}

/**
 * Reads (creating if needed) the state for a staff position. A position
 * seen for the first time starts one band in if the child already knows
 * that letter somewhere else on the staff — letter-name recall genuinely
 * transfers across octaves even though position recognition does not.
 */
export function positionState(state: ScaffoldState, step: number): PositionState {
  const existing = state.positions[step];
  if (existing) return existing;

  const letter = letterForStep(step);
  const knowsLetterElsewhere = Object.entries(state.positions).some(
    ([otherStep, p]) => p.strength >= TRANSFER_STRENGTH && letterForStep(Number(otherStep)) === letter
  );
  const strength = knowsLetterElsewhere ? TRANSFER_INIT : 0;
  const created: PositionState = { strength, peak: strength, band: MAX_SUPPORT, gained: 0, cap: sittingCap(strength) };
  created.band = bandFor(strength, MAX_SUPPORT);
  state.positions[step] = created;
  return created;
}

/** Support band for a strength, given the band currently held (hysteresis). Lower band = less help. */
function bandFor(strength: number, currentBand: number): number {
  let band = currentBand;
  while (band > 0 && strength >= WITHDRAW_AT[band - 1]) band--;
  while (band < MAX_SUPPORT && strength < RESTORE_BELOW[band]) band++;
  return band;
}

/**
 * Records one note played by somebody who was looking (`core/attention.ts`).
 *
 * Exposure is all a tap can honestly evidence, so it nudges by one, and no
 * place gains more than the cap in one sitting.
 */
export function encounter(state: ScaffoldState, step: number): ScaffoldState {
  const p = positionState(state, step);
  if (p.gained < p.cap) {
    const gain = Math.min(HIT_GAIN, p.cap - p.gained);
    p.strength = Math.min(MAX_STRENGTH, p.strength + gain);
    p.gained += gain;
  }
  p.peak = Math.max(p.peak, p.strength);
  p.band = bandFor(p.strength, p.band);
  return state;
}

/**
 * Records one note that went by while somebody was playing (`Attention.passed`),
 * or would have if the tune had not waited for it (`TuneWait.sought`, run 592).
 *
 * It takes back two of today's steps and nothing older: a slip is not a sign of
 * having forgotten. A beginner who misses four notes in ten keeps their letters,
 * and nobody is told either way.
 */
export function passedBy(state: ScaffoldState, step: number): ScaffoldState {
  const p = positionState(state, step);
  const loss = Math.min(SLIP_LOSS, p.gained, p.strength);
  if (loss <= 0) return state;
  p.gained -= loss;
  p.strength -= loss;
  p.band = bandFor(p.strength, p.band);
  return state;
}

/**
 * A place asked for by name at the fire (`core/fireLine.ts`, run 437).
 *
 * The one moment the game sees reading rather than timing, so it counts for
 * three taps and is not held back by the sitting's cap, which the walk has
 * usually used up by then. Needing the dot costs as much: that letter
 * comes a little earlier tomorrow. Neither is ever shown.
 */
export function askedByName(state: ScaffoldState, step: number, found: boolean): ScaffoldState {
  const p = positionState(state, step);
  p.strength = found ? Math.min(MAX_STRENGTH, p.strength + FOUND_GAIN) : Math.max(0, p.strength - DOT_LOSS);
  p.peak = Math.max(p.peak, p.strength);
  p.band = bandFor(p.strength, p.band);
  if (found) p.found = (p.found ?? 0) + 1;
  return state;
}

/**
 * One fire's answers (M232, run 645).
 *
 * A name that was not enough comes back at the next fire whose tunes can ask it:
 * shown one evening and recalled the next is when it sticks. Found later in the
 * same line is not that, as the dot was there a moment ago, so it still comes back.
 * It comes back once, then rests among the others, found or not: nobody is held
 * to the one note they find hard.
 */
export class FireAnswers {
  /** Places answered at this fire, and whether each was owed when it was asked. */
  private readonly tried = new Map<number, boolean>();

  constructor(private readonly state: ScaffoldState) {}

  answer(step: number, found: boolean): void {
    const p = positionState(this.state, step);
    const first = !this.tried.has(step);
    if (first) this.tried.set(step, p.owed === true);
    askedByName(this.state, step, found);
    if (this.tried.get(step)) p.owed = false;
    else p.owed = !found || p.owed === true;
    p.missed = !found || (!first && p.missed === true);
  }
}

/** What the next fire should ask for first: a name that was not enough last time, or one never asked. */
export function claimOf(state: ScaffoldState, step: number): 'owed' | 'new' | null {
  const p = state.positions[step];
  if (p?.owed) return 'owed';
  // A save from before run 645 knows only what was found.
  return p?.owed === undefined && !p?.found ? 'new' : null;
}

/** At this band or less the letter comes 600 ms before the line or later: the walk has all but taken it away. */
const LETTER_GONE = 1;

/** Whether the walk has all but taken this place's letter away. */
export function letterGone(state: ScaffoldState, step: number): boolean {
  return supportFor(state, step) <= LETTER_GONE;
}

/**
 * Whether the fire may ask for a place the first time it turns up in a line, with no dot
 * before it (M234, run 648): its letter has gone from the walk, or its name was enough the
 * last time a fire asked. Going by the letter alone, a child who found E last night was
 * shown E again tonight, and every night for two weeks; a beginner, all month. A name that
 * was not enough gets its dot first, as often as it takes.
 */
export function askOutright(state: ScaffoldState, step: number): boolean {
  const p = state.positions[step];
  return letterGone(state, step) || (!!p?.found && !p.owed && !p.missed);
}

/** The stored support band for a position — how much help it has earned its way out of. */
export function supportFor(state: ScaffoldState, step: number): number {
  return positionState(state, step).band;
}

/**
 * How well a place is known, for choosing what the fire asks next: times found
 * by name first, then the walk's strength between places that are level.
 */
export function readingOf(state: ScaffoldState, step: number): number {
  const { found = 0, strength } = positionState(state, step);
  return found + strength / (MAX_STRENGTH + 1);
}

/** Milliseconds before the hit line at which the letter becomes readable. */
export function leadMsFor(support: number, table: readonly number[] = SUPPORT_LEAD_MS): number {
  return table[Math.max(0, Math.min(MAX_SUPPORT, Math.round(support)))];
}

export interface DisplayContext {
  /** First time this position appears in the current pass of the tune. */
  firstInPass: boolean;
  /** The key's signature alters this place: it says F and sounds F♯. */
  altered?: boolean;
  /** Meter has fallen below the walking threshold. */
  struggling: boolean;
  /** Meter has been on the floor long enough that the child is plainly lost. */
  lost: boolean;
}

/**
 * The support actually used for one note, which is never written back.
 *
 * The first sighting of a position within a tune keeps its letter: these
 * songs are built of exact repeats, so labelling the first and hiding the
 * rest is textbook within-trial fading — the teacher points at the note,
 * then lets you try the next three. It also guarantees that even a fully
 * faded position is named at least once per tune, so there is structurally
 * no dead end. Struggling restores help immediately, which doubles as the
 * difficulty adjustment we are not allowed to put in a menu.
 *
 * A place the signature alters is named whole the first time in each pass,
 * however well its plain letter is known: somebody who reads that line as F has
 * still to be told that this tune makes it F♯. After that it fades with its place.
 */
export function displaySupport(storedBand: number, ctx: DisplayContext): number {
  if (ctx.lost || (ctx.altered && ctx.firstInPass)) return MAX_SUPPORT;
  let support = storedBand;
  if (ctx.firstInPass) support += 1;
  if (ctx.struggling) support += 1;
  return Math.max(0, Math.min(MAX_SUPPORT, support));
}

/**
 * Time away softens the fade, so returning after a week meets a little more
 * help than you left. A position that was ever properly learned never falls
 * all the way back to always-labelled — the game does not un-teach.
 */
export function decayForDaysAway(state: ScaffoldState, daysAway: number): ScaffoldState {
  if (daysAway <= 0) return state;
  const days = Math.min(daysAway, DECAY_MAX_DAYS);
  for (const p of Object.values(state.positions)) {
    const floor = Math.min(MOST_KEPT, p.peak / 2);
    // The fire may have put it below its floor already; time away never lifts it.
    p.strength = Math.max(Math.min(floor, p.strength), p.strength - DECAY_PER_DAY * days);
    p.band = bandFor(p.strength, p.band);
  }
  return state;
}

/** Starts a new sitting: nothing gained yet, and a cap from what is known by now. */
export function beginSession(state: ScaffoldState): ScaffoldState {
  for (const p of Object.values(state.positions)) {
    p.gained = 0;
    p.cap = sittingCap(p.peak);
  }
  return state;
}
