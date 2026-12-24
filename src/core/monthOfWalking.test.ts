import { describe, expect, it } from 'vitest';
import { FESTIVAL_LEGS } from './journey';
import { mostUsefulLine } from './fireLine';
import { staffStepAt } from './notation';
import { dailySeed } from './rng';
import { biomeAt, generateRoad } from './road';
import { askedByName, beginSession, createScaffold, decayForDaysAway, encounter, readingOf, supportFor } from './scaffold';
import type { Song } from './song';
import { rotationPass, songForPass } from './songChoice';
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

interface Player {
  /** Out of 100 notes: tapped in time, and tapped badly. The rest go by untapped. */
  hit: number;
  miss: number;
  /** Out of 100 names at the fire, how many are found with no dot. */
  finds: number;
}

interface Month {
  met: number[];
  asked: number[];
  /** Whose letter now comes late, 950 ms before the line or less. */
  faded: boolean[];
  openings: string[];
}

function walkAMonth(firstDay: number, player: Player): Month {
  const month: Month = { met: Array(PLACES).fill(0), asked: Array(PLACES).fill(0), faded: [], openings: [] };
  const scaffold = createScaffold();
  let dice = firstDay * 31 + 7;
  const roll = () => (dice = (dice * 48271 + 11) % 2147483647) % 100;
  const play = (song: Song, ms: number) => {
    const tune = startWalkTune(song, BPM);
    extendWalkTune(tune, ms);
    for (const beat of tune.beats) {
      if (beat.rest || beat.hitTimeMs > ms) continue;
      const step = staffStepAt(beat.semitone) as number;
      const landed = roll();
      if (landed < player.hit) {
        encounter(scaffold, step, 'hit', true);
        month.met[step] += 1;
      } else if (landed < player.hit + player.miss) {
        encounter(scaffold, step, 'miss', true);
      }
    }
  };

  let day = firstDay;
  for (let leg = 0; leg < FESTIVAL_LEGS; leg++) {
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
      const songAt = (s: number) => songForPass(null, biomeAt(road, s), rotationPass(leg, passed));
      const song = songAt(from);
      if (passed === 0) month.openings.push(song.id);
      tonight.add(song);
      play(song, ((stop.s - from) / WALK_SPEED) * 1000);
      if (stop.kind === 'busk') {
        tonight.add(songAt(stop.s));
        play(songAt(stop.s), BUSK_MS);
      }
      from = stop.s;
    });
    const line = mostUsefulLine(
      [...tonight].reverse(),
      (step) => supportFor(scaffold, step) <= 1,
      (step) => readingOf(scaffold, step),
    )!.line;
    for (const step of new Set(line.filter((note) => note.asked).map((note) => note.step))) {
      if (step < PLACES) month.asked[step] += 1;
      askedByName(scaffold, step, roll() < player.finds);
    }
  }
  month.faded = month.met.map((_, step) => supportFor(scaffold, step) <= 2);
  return month;
}

const monthsOf = (player: Player) => Array.from({ length: WALKERS }, (_, i) => walkAMonth(i * 3, player));
const steady = monthsOf({ hit: 90, miss: 3, finds: 70 });
const beginner = monthsOf({ hit: 55, miss: 15, finds: 40 });
const share = (months: Month[], test: (month: Month) => boolean) => months.filter(test).length / months.length;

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

  it('asks for every one of them by name at the fire', () => {
    for (let step = 0; step < PLACES; step++) {
      expect(share(steady, (month) => month.asked[step] > 0), NAMES[step]).toBeGreaterThan(0.97);
    }
  });

  it('leaves a beginner their letters for longer, and still asks', () => {
    for (let step = 0; step < PLACES; step++) {
      expect(share(beginner, (month) => month.faded[step]), NAMES[step]).toBeLessThan(0.85);
      expect(share(beginner, (month) => month.asked[step] > 0), NAMES[step]).toBeGreaterThan(0.8);
    }
  });
});
