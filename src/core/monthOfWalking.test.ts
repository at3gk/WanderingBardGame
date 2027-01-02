import { describe, expect, it } from 'vitest';
import { Attention } from './attention';
import { byHeartTune, HEARTS_REMEMBERED } from './byHeart';
import { FESTIVAL_LEGS } from './journey';
import { practiceKey } from './freePlay';
import { LINES_REMEMBERED, lineKey, mostUsefulLine, rememberLine } from './fireLine';
import { markInKey, stepInKey } from './notation';
import { WALK_PERFORMANCE_CONFIG, applyJudgement, createPerformance, judge, lateWindowMs, pickBeat } from './performance';
import { dailySeed } from './rng';
import { generateRoad } from './road';
import { askOutright, beginSession, createScaffold, decayForDaysAway, encounter, claimOf, FireAnswers, passedBy, readingOf, supportFor } from './scaffold';
import type { Song } from './song';
import { songOnRoad, tuneOnTheWay } from './songChoice';
import { WALK_SPEED, extendWalkTune, startWalkTune } from './walk';

/**
 * Does a month cover the staff? (ROADMAP M13, run 437.)
 *
 * DESIGN.md claims that someone who walks to the festival, three days a week
 * and one leg a day, can name every note from middle C to the G above the
 * staff. No test can show that they can. This one shows that they have had the
 * chance: each place seen often, and each asked for by name.
 *
 * It assumes the player wanders. Someone who chooses one tune for the whole
 * month has chosen that tune's places.
 */

const PLACES = 12; // middle C is 0, the G above the staff is 11
const NAMES = 'CDEFGABCDEFG';
const BPM = 92;
const BUSK_MS = 38_000;
const START = Date.UTC(2026, 11, 24);
/** Days between walks, three a week. */
const GAPS = [2, 2, 3];
const WALKERS = 120;

/**
 * Taps go through the game's own judge (run 445): a walk of tap times, in, and
 * whatever the judge and `attention.ts` make of them, out.
 */
interface Player {
  /** When this player touches the screen, given when the notes are due. */
  taps: (due: number[], untilMs: number, roll: () => number) => number[];
  /** Out of 100 names at the fire, how many are found with no dot. */
  finds: number;
}

interface Month {
  /** Notes hit, whether or not they counted as learning. */
  met: number[];
  asked: number[];
  /** Names that were not enough for the first time running, and how many fires later each was asked again. */
  back: number[];
  /** Whose letter now comes late, 950 ms before the line or less. */
  faded: boolean[];
  /** The leg on which that first happened, counting from 1. One past the last is never. */
  fadedOn: number[];
  /** The leg on which its letter first reached the floor, 350 ms before the line. */
  goneOn: number[];
  /** Places whose letter already came 850 ms late or more after the first leg. */
  fadedOnFirst: number;
  openings: string[];
  /** What each fire asked for. */
  lines: string[];
  /** Places each fire asked for outright, the first time they turned up in its line (M234). */
  recalled: number[];
  /** And those it showed first. */
  shown: number[];
  /** Whether it asked for a sharp or a flat. */
  marked: boolean[];
  /** How many places had been met by the end of each leg. */
  known: number[];
  /** The tune each fire offers by heart, or null (run 529). */
  hearts: (string | null)[];
}

/** Where a note of this tune is written: an F♯ has a place only in its key. */
const placeOf = (semitone: number, song: Song) => stepInKey(semitone, practiceKey(song)) as number;

function walkAMonth(firstDay: number, player: Player, legs = FESTIVAL_LEGS): Month {
  const month: Month = { met: Array(PLACES).fill(0), asked: Array(PLACES).fill(0), back: [], faded: [], fadedOn: Array(PLACES).fill(FESTIVAL_LEGS + 1), goneOn: Array(PLACES).fill(FESTIVAL_LEGS + 1), fadedOnFirst: 0, openings: [], lines: [], recalled: [], shown: [], marked: [], known: [], hearts: [] };
  const scaffold = createScaffold();
  const missedOn = new Map<number, number>();
  let dice = firstDay * 31 + 7;
  const roll = () => (dice = (dice * 48271 + 11) % 2147483647) % 100;
  const attention = new Attention();
  let clock = 0;
  const play = (song: Song, ms: number, other?: Song | null) => {
    const tune = startWalkTune(song, BPM, other ? { song: other, roadMs: ms } : undefined);
    const change = tune.next?.song;
    const placeIn = (beat: { index: number; semitone: number }) => placeOf(beat.semitone, tune.next && beat.index >= tune.next.fromIndex ? tune.next.song : song);
    extendWalkTune(tune, ms);
    const beats = tune.beats.filter((beat) => !beat.rest && beat.hitTimeMs <= ms);
    const performance = createPerformance();
    let first = 0;
    let unpassed = 0;
    /** Everything whose window has closed by `now` went by. */
    const goBy = (now: number) => {
      for (; unpassed < beats.length; unpassed++) {
        const beat = beats[unpassed];
        const closed = beat.hitTimeMs + lateWindowMs(WALK_PERFORMANCE_CONFIG);
        if (closed >= now) break;
        if (beat.index < performance.noteIndex) continue;
        applyJudgement(performance, 'miss', WALK_PERFORMANCE_CONFIG, { beatIndex: beat.index });
        if (attention.passed(clock + closed)) passedBy(scaffold, placeIn(beat));
      }
    };
    for (const at of player.taps(beats.map((beat) => beat.hitTimeMs), ms, roll).sort((x, y) => x - y)) {
      goBy(at);
      while (first < beats.length && beats[first].hitTimeMs < at - 1000) first++;
      const beat = pickBeat(performance, beats.slice(first, first + 8), at);
      if (!beat) {
        attention.stray(clock + at);
        continue;
      }
      const judgement = judge(beat, at);
      applyJudgement(performance, judgement, WALK_PERFORMANCE_CONFIG, { beatIndex: beat.index });
      const step = placeIn(beat);
      month.met[step] += 1;
      if (attention.hit(judgement, clock + at)) encounter(scaffold, step);
    }
    goBy(ms);
    clock += ms;
    return change;
  };

  const roads: Record<string, number> = {};
  let asked: string[] = [];
  let day = firstDay;
  for (let leg = 0; leg < legs; leg++) {
    if (leg > 0) {
      const gap = GAPS[leg % GAPS.length];
      day += gap;
      decayForDaysAway(scaffold, gap);
    }
    beginSession(scaffold);
    const road = generateRoad(dailySeed(new Date(START + day * 86_400_000)), 'day');
    const tonight = new Set<Song>();
    let from = 0;
    road.stops.forEach((stop, passed) => {
      const song = songOnRoad(null, road, leg, passed);
      if (passed === 0) month.openings.push(song.id);
      tonight.add(song);
      const change = play(song, ((stop.s - from) / WALK_SPEED) * 1000, tuneOnTheWay(song, null, road, leg, passed));
      if (change) tonight.add(change);
      if (stop.kind === 'busk') {
        play(song, BUSK_MS);
      }
      from = stop.s;
    });
    month.known.push(month.met.filter((times) => times > 0).length);
    const { song, line } = mostUsefulLine(
      [...tonight].reverse(),
      (step) => askOutright(scaffold, step),
      (step) => readingOf(scaffold, step),
      scaffold.lines,
      (step) => claimOf(scaffold, step),
    )!;
    month.lines.push(lineKey(line));
    month.marked.push(line.some((note) => note.asked && markInKey(note.step, practiceKey(song)) !== null));
    scaffold.lines = rememberLine(scaffold.lines ?? [], line);
    month.recalled.push(line.filter((note, i) => note.asked && line.findIndex((one) => one.step === note.step) === i).length);
    month.shown.push(line.filter((note, i) => !note.asked && line.findIndex((one) => one.step === note.step) === i).length);
    const answers = new FireAnswers(scaffold);
    for (const step of new Set(line.filter((note) => note.asked).map((note) => note.step))) {
      if (step < PLACES) month.asked[step] += 1;
      answers.answer(step, roll() < player.finds);
      if (missedOn.has(step)) month.back.push(leg - missedOn.get(step)!);
      missedOn.delete(step);
      if (claimOf(scaffold, step) === 'owed') missedOn.set(step, leg);
    }
    for (const song of tonight) roads[song.id] = (roads[song.id] ?? 0) + 1;
    const easy = (id: string) =>
      [...tonight].filter((song) => song.id === id).every((song) => song.notes.every((note) => note.rest || supportFor(scaffold, placeOf(note.semitone, song)) <= 1));
    month.hearts.push(byHeartTune(null, [...tonight].map((song) => song.id), roads, easy, asked));
    if (month.hearts.at(-1)) asked = [...asked, month.hearts.at(-1)!].slice(-HEARTS_REMEMBERED);
    month.fadedOn.forEach((on, step) => {
      if (on > leg + 1 && supportFor(scaffold, step) <= 2) month.fadedOn[step] = leg + 1;
      if (month.goneOn[step] > leg + 1 && supportFor(scaffold, step) === 0) month.goneOn[step] = leg + 1;
    });
    if (leg === 0) month.fadedOnFirst = month.fadedOn.filter((on) => on === 1).length;
  }
  for (const leg of missedOn.values()) if (leg < legs - 4) month.back.push(legs);
  month.faded = month.met.map((_, step) => supportFor(scaffold, step) <= 2);
  return month;
}

const monthsOf = (player: Player) => Array.from({ length: WALKERS }, (_, i) => walkAMonth(i * 3, player));
/** Near 0, and within `spread` either way; three rolls make the middle likeliest. */
const about = (spread: number, roll: () => number) => ((roll() + roll() + roll()) / 148.5 - 1) * spread;
/** Answers notes one at a time: this many in 100, about this late. */
const answering = (share: number, late: number, spread: number): Player['taps'] => (due, _until, roll) =>
  due.filter(() => roll() < share).map((at) => at + late + about(spread, roll));
/** Taps this many times a second and never looks. */
const drumming = (perSec: number): Player['taps'] => (_due, until, roll) => {
  const taps: number[] = [];
  for (let at = 0; at < until; at += (1000 / perSec) * (1 + about(0.5, roll))) taps.push(at);
  return taps;
};

const STEADY: Player = { taps: answering(92, 0, 200), finds: 70 };
const BEGINNER: Player = { taps: answering(60, 120, 400), finds: 40 };
const steady = monthsOf(STEADY);
const beginner = monthsOf(BEGINNER);
/** A slow child: on the beat when they tap, but four notes in ten go by (M155). */
const slow = monthsOf({ taps: answering(60, 0, 250), finds: 40 });
const drummer = monthsOf({ taps: drumming(3), finds: 10 });
const share = (months: Month[], test: (month: Month) => boolean) => months.filter(test).length / months.length;
/** The leg on which a letter first comes late, over every place and walker. */
const firstFade = (months: Month[]) =>
  months.reduce((sum, month) => sum + month.fadedOn.reduce((a, b) => a + b) / PLACES, 0) / months.length;

describe('a month of walking', () => {
  it('never opens two legs running on the same tune', () => {
    for (const { openings } of steady) {
      openings.slice(1).forEach((id, i) => expect(id).not.toBe(openings[i]));
    }
  });

  it('shows every place from middle C to the G above the staff, often', () => {
    for (let step = 0; step < PLACES; step++) {
      // Low F is the rarest: two tunes of twelve have it.
      expect(Math.min(...steady.map((month) => month.met[step])), NAMES[step]).toBeGreaterThanOrEqual(30);
      expect(share(steady, (month) => month.faded[step]), NAMES[step]).toBeGreaterThan(0.95);
    }
  });

  it('climbs the staff over the first three legs, and never shows it all on the first (M152)', () => {
    for (const { known } of steady) {
      expect(known[0]).toBeLessThanOrEqual(7);
      expect(known[1]).toBeLessThanOrEqual(11);
      expect(known[2]).toBe(PLACES);
    }
  });

  it('asks for every one of them by name at the fire', () => {
    for (let step = 0; step < PLACES; step++) {
      expect(share(steady, (month) => month.asked[step] > 0), NAMES[step]).toBeGreaterThan(0.97);
    }
  });

  it('asks again soon for a name that was not enough (M232)', () => {
    for (const months of [steady, beginner, slow]) {
      const back = months.flatMap((month) => month.back);
      const within = (fires: number) => back.filter((after) => after <= fires).length / back.length;
      // By the least known alone a slow child's was 0.28 and 0.41.
      expect(within(1)).toBeGreaterThan(0.45);
      expect(within(2)).toBeGreaterThan(0.6);
    }
  });

  it('has a name that was enough recalled on a later evening, not shown again (M234)', () => {
    const at = (months: Month[], fire: number, key: 'recalled' | 'shown') => months.reduce((sum, month) => sum + month[key][fire - 1], 0) / months.length;
    // Going by the letters alone these were 0.4 of 3.5 places and 2.1 of 3.6.
    expect(at(beginner, FESTIVAL_LEGS, 'recalled')).toBeGreaterThan(1.2);
    expect(at(slow, FESTIVAL_LEGS, 'recalled')).toBeGreaterThan(at(slow, FESTIVAL_LEGS, 'shown') * 1.5);
    // The first fire shows everything once, and whoever finds nothing goes on being shown.
    for (const months of [steady, beginner, slow, drummer]) expect(at(months, 1, 'recalled')).toBe(0);
    expect(at(drummer, FESTIVAL_LEGS, 'shown')).toBeGreaterThan(2.5);
  });

  it('asks for a line nobody has been asked before, at every fire to the festival (M186)', () => {
    for (const { lines } of [...steady, ...beginner, ...slow, ...drummer]) {
      expect(new Set(lines).size).toBe(FESTIVAL_LEGS);
    }
  });

  it('goes on finding other lines in the second month, and asks for the sharps of its new tunes', () => {
    for (const [player, atLeast] of [[STEADY, 7], [BEGINNER, 6]] as const) {
      for (let i = 0; i < 40; i++) {
        const { lines, marked } = walkAMonth(i * 3, player, 2 * FESTIVAL_LEGS);
        // None from the last twelve fires.
        lines.forEach((line, at) => expect(lines.slice(Math.max(0, at - LINES_REMEMBERED), at)).not.toContain(line));
        // One new tune a leg for seven legs. A beginner is shown a flat that a line has only once, not asked.
        expect(marked.slice(FESTIVAL_LEGS, FESTIVAL_LEGS + 7).filter(Boolean).length).toBeGreaterThanOrEqual(atLeast);
      }
    }
  });

  it('takes no letter far on the first leg, and the last step from no place before the fourth', () => {
    expect(steady.every((month) => month.fadedOnFirst === 0)).toBe(true);
    expect(share(steady, (month) => Math.min(...month.goneOn) >= 4)).toBeGreaterThan(0.95);
  });

  it('has most letters at the floor by the festival for a steady player', () => {
    expect(share(steady, (month) => month.goneOn.filter((on) => on <= FESTIVAL_LEGS).length > PLACES / 2)).toBeGreaterThan(0.95);
  });

  it('leaves a beginner their letters for longer, and still asks', () => {
    expect(firstFade(beginner)).toBeGreaterThan(firstFade(steady) + 2);
    for (let step = 0; step < PLACES; step++) {
      expect(share(beginner, (month) => month.asked[step] > 0), NAMES[step]).toBeGreaterThan(0.97);
    }
  });

  it('leaves a slow child their letters through the first week, and hardly any to the floor in the month (M155)', () => {
    const late = (leg: number) => slow.reduce((sum, month) => sum + month.fadedOn.filter((on) => on <= leg).length, 0) / slow.length;
    expect(late(3)).toBeLessThan(1);
    expect(late(4)).toBeLessThan(3);
    // Not for ever: by the festival most places have begun to go.
    expect(late(FESTIVAL_LEGS)).toBeGreaterThan(PLACES / 2);
    expect(slow.reduce((sum, month) => sum + month.goneOn.filter((on) => on <= FESTIVAL_LEGS).length, 0) / slow.length).toBeLessThan(2);
  });

  it('leaves every letter to someone who only drums, though every note sounds', () => {
    for (let step = 0; step < PLACES; step++) {
      expect(Math.min(...drummer.map((month) => month.met[step])), NAMES[step]).toBeGreaterThanOrEqual(30);
      expect(share(drummer, (month) => month.faded[step]), NAMES[step]).toBeLessThan(0.2);
    }
  });

  it('asks somebody who only wanders to play by heart, once the letters have gone and never before', () => {
    // Leg 4 is the soonest and rare; by the seventh fire a steady player has been asked.
    expect(steady.every(({ hearts }) => hearts.slice(0, 3).every((id) => id === null))).toBe(true);
    expect(share(steady, ({ hearts }) => hearts.slice(0, 7).some(Boolean))).toBeGreaterThan(0.97);
    expect(share(beginner, ({ hearts }) => hearts.slice(0, 6).some(Boolean))).toBeLessThan(0.05);
    expect(drummer.every(({ hearts }) => hearts.every((id) => id === null))).toBe(true);
  });
});
