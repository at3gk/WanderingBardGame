import { describe, expect, it } from 'vitest';
import { wordCount } from '../ui/readingHold';
import { buskFriends, FRIEND_NAMES, joinCrowd } from './buskFriends';
import { buskThanks } from './buskWords';
import { rollEncounter, wantsCompany } from './encounters';
import { NOT_IN_A_CROWD } from './festival';
import { noteMet, createJourney } from './journey';
import { MEETING_CAST } from './meetingCast';
import { createPerformance, performanceSummary } from './performance';
import { dailySeed, dayKey } from './rng';
import { biomeAt, generateRoad } from './road';

const FOUR = ['walker', 'elder', 'child', 'pedlar'].map((kind) => ({ kind }));

/** Who comes to each busk of a month of walks, met as the road really deals them. */
function month(walker: number): { fires: number; first: string | null; second: string | null }[] {
  let journey = createJourney('2026-12-01', 600);
  const busks = [];
  let count = 0;
  for (let fires = 0; fires < 26; fires++) {
    busks.push({ fires, ...buskFriends(journey.met, fires) });
    const date = new Date(Date.UTC(2026, 11, 1 + walker * 7 + fires));
    const road = generateRoad(dailySeed(date), dayKey(date));
    for (const stop of road.stops) {
      if (stop.kind !== 'encounter' && stop.kind !== 'crossroads') continue;
      const { def } = rollEncounter(stop.seed, biomeAt(road, stop.s), 0.5, { exclude: journey.met, company: wantsCompany(journey.met, ++count) });
      journey = noteMet(journey, def.id);
    }
  }
  return busks;
}

describe('friends at a busk (M180)', () => {
  const months = Array.from({ length: 20 }, (_, walker) => month(walker));

  it('nobody comes on the first day, and somebody nearly always after the second', () => {
    for (const busks of months) expect(busks[0]).toEqual({ fires: 0, first: null, second: null });
    const later = months.flatMap((busks) => busks.slice(2));
    expect(later.filter(({ first, second }) => first || second).length / later.length).toBeGreaterThan(0.95);
  });

  it('is seldom who came last time', () => {
    let same = 0;
    let all = 0;
    for (const busks of months) {
      for (let i = 2; i < busks.length; i++) {
        const last = [busks[i - 1].first, busks[i - 1].second];
        for (const part of [busks[i].first, busks[i].second]) {
          if (!part) continue;
          all++;
          if (last.includes(part)) same++;
        }
      }
    }
    expect(same / all).toBeLessThan(0.15);
  });

  it('only brings people who can stand in a crowd, each with a name', () => {
    for (const { first, second } of months.flat()) {
      if (first && second) expect(first).not.toBe(second);
      expect(second).not.toBe('fiddler');
      for (const part of [first, second]) if (part) expect(FRIEND_NAMES[part as keyof typeof FRIEND_NAMES]).toBeTruthy();
    }
    for (const { part } of Object.values(MEETING_CAST).flat()) {
      expect(!!FRIEND_NAMES[part], part).toBe(!NOT_IN_A_CROWD.includes(part));
    }
  });

  it('leaves the first place to the old woman every third fire', () => {
    expect(buskFriends(['late-baker', 'night-post'], 3)).toEqual({ first: null, second: 'post' });
    expect(buskFriends(['late-baker', 'night-post'], 4)).toEqual({ first: 'post', second: 'baker' });
    expect(buskFriends(['wall-cat', 'rain'], 4)).toEqual({ first: null, second: null });
  });

  it('takes the place of whoever is most like them, and whoever sits is first', () => {
    const friend = { kind: 'walker', friend: true };
    const child = { kind: 'child', friend: true };
    expect(joinCrowd(FOUR, null, null, 4).map(({ kind }) => kind)).toEqual(['elder', 'walker', 'child', 'pedlar']);
    expect(joinCrowd(FOUR, null, friend, 4)).toEqual([{ kind: 'elder' }, friend, { kind: 'child' }, { kind: 'pedlar' }]);
    expect(joinCrowd(FOUR, friend, child, 4)).toEqual([friend, child, { kind: 'walker' }, { kind: 'pedlar' }]);
    expect(joinCrowd(FOUR, friend, child, 3)).toEqual([friend, child, { kind: 'walker' }]);
  });

  it('is named when the busk ends, in eight words, and for what they did', () => {
    const summary = performanceSummary({ ...createPerformance(), hits: 30, misses: 2, peakWarmth: 0.9, bestStreak: 30 });
    for (const name of new Set(Object.values(FRIEND_NAMES))) {
      for (const part of ['foot', 'hands', 'low voice', 'voice', null] as const) {
        for (let fires = 1; fires < 12; fires += 2) {
          const { said, who } = buskThanks(summary, { capacity: 3, present: 2 }, [{ kind: 'pedlar', part: 'foot' }, { kind: 'walker', part, name }], fires);
          expect(who).toBe(1);
          expect(said.startsWith(name)).toBe(true);
          expect(wordCount(said), said).toBeLessThanOrEqual(8);
        }
      }
    }
  });
});
