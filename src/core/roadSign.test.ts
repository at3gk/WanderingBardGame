import { describe, expect, it } from 'vitest';
import { wordCount } from '../ui/readingHold';
import { createJourney, FESTIVAL_LEGS, type JourneyState } from './journey';
import { CLOAKS } from './cloaks';
import { generateRoad } from './road';
import { roadName } from './roadName';
import { INSTRUMENTS } from './instruments';
import { CLOAK_FIRES, CLOAK_LINE, countryOf, FESTIVAL_TONIGHT_LINE, FRESH_LINE, KEPT_LINE, newlyFound, newTuneOn, roadSign } from './roadSign';
import { dailySeed } from './rng';
import { songOnRoad } from './songChoice';
import { BOOK_TWO_SONGS, SONGS } from './songs';

const START = Date.UTC(2026, 11, 24);
const roadOf = (day: number) => {
  const date = new Date(START + day * 86_400_000);
  return generateRoad(dailySeed(date), date.toISOString().slice(0, 10));
};
const bard = (patch: Partial<JourneyState>): JourneyState => ({ ...createJourney('2026-12-24', 640), ...patch });
const ALL = Object.fromEntries(SONGS.map((s) => [s.id, 3]));

describe('the road sign (M15)', () => {
  it('promises only a new tune that this road will play', () => {
    for (let day = 0; day < 40; day++) {
      const road = roadOf(day);
      const campfires = 1 + (day % 12);
      const played: string[] = [];
      road.stops.forEach((_, passed) => played.push(songOnRoad(null, road, campfires, passed).title));
      expect(newTuneOn(road, campfires, null, {})).toMatchObject({ title: played[0] });
      const { [SONGS.find((s) => s.title === played[played.length - 1])!.id]: _, ...walks } = ALL;
      expect(played).toContain(newTuneOn(road, campfires, null, walks)?.title);
      expect(newTuneOn(road, campfires, null, ALL)).toBeNull();
    }
  });

  it('names the road, and says one short thing that is true today', () => {
    for (let day = 0; day < 40; day++) {
      const road = roadOf(day);
      for (const walks of [{}, ALL]) {
        const sign = roadSign(bard({ totalMetres: 900, campfires: 2 }), road, walks, true);
        expect(sign.name).toBe(roadName(road.seed));
        expect(wordCount(sign.line), sign.line).toBeLessThanOrEqual(10);
        if (walks === ALL) {
          expect(sign.tune).toBeUndefined();
          expect(sign.country).toEqual(countryOf(road));
          for (const word of countryOf(road)) expect(sign.line.toLowerCase()).toContain(word);
        } else expect(sign.line).toContain(SONGS.find((s) => s.id === sign.tune)!.title);
      }
    }
  });

  it('differs between two walks of the same week, even with nothing new to learn', () => {
    for (let day = 0; day < 40; day++) {
      const say = (d: number) => {
        const sign = roadSign(bard({ totalMetres: 900, campfires: 5 }), roadOf(d), ALL, true);
        return `${sign.name}|${sign.line}`;
      };
      expect(say(day)).not.toBe(say(day + 2));
    }
  });

  it('knows a walk half done, a fresh page and the last fire', () => {
    const road = roadOf(0);
    expect(roadSign(bard({ totalMetres: 300, s: 300 }), road, {}, false).line).toBe(KEPT_LINE);
    expect(roadSign(bard({}), road, {}, true).line).toBe(FRESH_LINE);
    const last = bard({ totalMetres: 8000, campfires: FESTIVAL_LEGS - 1 });
    expect(roadSign(last, road, {}, true).line).toBe(FESTIVAL_TONIGHT_LINE);
  });

  it('draws the fires from the first one until the festival, and never more than there are', () => {
    const road = roadOf(0);
    expect(roadSign(bard({ totalMetres: 300 }), road, {}, true).fires).toBeUndefined();
    expect(roadSign(bard({ totalMetres: 300, campfires: 4 }), road, {}, true).fires).toEqual({ lit: 4, total: 13 });
    expect(roadSign(bard({ totalMetres: 300, campfires: 40 }), road, {}, true).fires?.lit).toBe(13);
    expect(roadSign(bard({ totalMetres: 300, campfires: 13, festivals: 1 }), road, {}, true).fires).toBeUndefined();
    expect(roadSign(bard({ totalMetres: 300, campfires: 14, festivals: 1 }), road, {}, true).fires).toEqual({ lit: 1, total: 13 });
    const second = bard({ totalMetres: 300, campfires: 25, festivals: 1, festivalAt: 13 });
    expect(roadSign(second, road, {}, true)).toMatchObject({ line: FESTIVAL_TONIGHT_LINE, fires: { lit: 12, total: 13 } });
  });

  it('holds out what the last fire gave, on the road from that fire only', () => {
    const road = roadOf(0);
    const given: string[] = [];
    for (let campfires = 0; campfires <= FESTIVAL_LEGS + 3; campfires++) {
      const unlockedInstruments = INSTRUMENTS.filter((i) => i.fire <= campfires).map((i) => i.id);
      const walker = bard({ totalMetres: 640 * campfires + 1, campfires, unlockedInstruments });
      const sign = roadSign(walker, road, {}, true);
      if (!sign.offer) continue;
      given.push(sign.offer);
      const found = INSTRUMENTS.find((i) => i.id === sign.offer)!;
      expect(found.fire).toBe(campfires);
      expect(sign.line).toContain(found.name);
      expect(sign.tune).toBeUndefined();
      expect(newlyFound({ ...walker, instrumentId: found.id })).toBeNull();
      expect(newlyFound({ ...walker, unlockedInstruments: ['lute'] })).toBeNull();
      expect(roadSign({ ...walker, s: 300 }, road, {}, false).offer).toBeUndefined();
    }
    expect(given).toEqual(INSTRUMENTS.slice(1).map((i) => i.id));
  });

  it('says three times that a purse is for something, each on a road with no instrument to hold out', () => {
    const road = roadOf(0);
    const said: number[] = [];
    for (let campfires = 0; campfires <= FESTIVAL_LEGS + 3; campfires++) {
      const walker = bard({ totalMetres: 640 * campfires + 1, campfires, coins: 90 * campfires });
      const sign = roadSign(walker, road, {}, true);
      if (!sign.cloak) continue;
      said.push(campfires);
      expect(sign.line).toBe(CLOAK_LINE);
      // The dearest he can pay for and hasn't got: what has just come within reach.
      const held = CLOAKS.find(({ id }) => id === sign.cloak)!;
      expect(held.price).toBeLessThanOrEqual(walker.coins);
      expect(CLOAKS.filter(({ price }) => price > held.price && price <= walker.coins)).toEqual([]);
      expect(roadSign({ ...walker, cloaks: [held.id] }, road, {}, true).cloak).not.toBe(held.id);
      expect(roadSign({ ...walker, cloaks: CLOAKS.slice(1).map(({ id }) => id) }, road, {}, true).cloak).toBeUndefined();
      expect(roadSign({ ...walker, coins: 5 }, road, {}, true).cloak).toBeUndefined();
    }
    expect(said).toEqual(CLOAK_FIRES);
    expect(INSTRUMENTS.some((i) => CLOAK_FIRES.includes(i.fire))).toBe(false);
  });

  it('has a new tune every road for a week after the festival, one from Book Two', () => {
    const known = SONGS.map((song) => song.id);
    const told: (string | undefined)[] = [];
    for (let leg = 0; leg < 9; leg++) {
      const walker = bard({ totalMetres: 8300, campfires: FESTIVAL_LEGS + leg, festivals: 1, festivalAt: FESTIVAL_LEGS, known });
      const { tune, line } = roadSign(walker, roadOf(leg), {}, true);
      told.push(tune);
      expect(wordCount(line), line).toBeLessThanOrEqual(10);
      if (tune) known.push(tune);
    }
    expect(told).toEqual([...BOOK_TWO_SONGS.map((song) => song.id), undefined, undefined]);
  });

  it('calls no tune new that was played while wandering', () => {
    const road = roadOf(0);
    const walker = bard({ totalMetres: 900, campfires: 5 });
    const { tune } = roadSign(walker, road, {}, true);
    expect(tune).toBeDefined();
    expect(roadSign({ ...walker, known: [tune!] }, road, {}, true).tune).not.toBe(tune);
    expect(roadSign({ ...walker, known: Object.keys(ALL) }, road, {}, true).tune).toBeUndefined();
  });

  it('never measures the time away or what was missed', () => {
    for (const line of [KEPT_LINE, FRESH_LINE, FESTIVAL_TONIGHT_LINE]) {
      expect(line).not.toMatch(/\d|day|week|away|miss|last|streak|finally/i);
    }
  });
});
