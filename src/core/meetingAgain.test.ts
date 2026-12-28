import { describe, expect, it } from 'vitest';
import { ROAD_LINE_WORDS, wordCount } from '../ui/readingHold';
import { ENCOUNTERS, keepsCompany, rollEncounter, wantsCompany } from './encounters';
import { giftToldIn } from './gifts';
import { createJourney, dayFractionAt, FESTIVAL_LEGS, noteMet, startNewDay } from './journey';
import { AGAIN, bringsYoung, knowsHim, metAgain, partFor } from './meetingAgain';
import { castFor, PART_WHO } from './meetingCast';
import { meetingPart } from './meetingTune';
import { biomeAt, generateRoad } from './road';
import { dailySeed, dayKey } from './rng';

const COMPANY = ENCOUNTERS.filter(keepsCompany);

describe('the words of a second meeting (M97)', () => {
  it('are written for everybody who can be stood there, and for no weather', () => {
    expect(Object.keys(AGAIN).sort()).toEqual(COMPANY.map((d) => d.id).sort());
  });

  for (const def of COMPANY) {
    it(`${def.id}: short on the road, told in full at the fire, and not what was said before`, () => {
      const { said, line } = metAgain(def);
      expect(wordCount(said), said).toBeLessThanOrEqual(ROAD_LINE_WORDS);
      expect(line.length, line).toBeLessThanOrEqual(120);
      expect(`${said}${line}`).not.toContain('!');
      expect(giftToldIn(line)).toBeNull();
      expect(said).not.toBe(def.said);
      expect(line).not.toBe(def.line);
    });

    it(`${def.id}: is still the same person`, () => {
      if (def.kind !== 'traveller') return;
      const words = `${metAgain(def).line} ${metAgain(def).said}`.toLowerCase();
      const who = castFor(def.id).map((c) => PART_WHO[c.part]);
      if (/\b(he|his|him)\b/.test(words)) expect(who).toEqual(['he']);
      if (/\b(she|her|hers)\b/.test(words)) expect(who).toEqual(['she']);
      expect(words).not.toMatch(/\b(rider|horse|window)\b/);
    });
  }

  it('promise a young one only where one is stood', () => {
    for (const def of COMPANY) {
      expect(bringsYoung(def.id), def.id).toBe(/\b(kitten|cub|fawn|small one)\b/.test(metAgain(def).said));
    }
  });

  it('leave weather as it is', () => {
    const rain = ENCOUNTERS.find((d) => d.id === 'sun-shower')!;
    expect(metAgain(rain)).toBe(rain);
    expect(knowsHim('sun-shower', ['sun-shower'])).toBe(false);
    expect(knowsHim('constructor', ['constructor'])).toBe(false);
  });

  it('are kept to by the tune: the owl is in tune, the teacher corrects nothing', () => {
    expect(partFor('answering-owl', false).back?.shift).toBe(-2);
    expect(partFor('answering-owl', true).back?.shift).toBe(0);
    expect(partFor('old-teacher', true).back).toBeUndefined();
    expect(partFor('kingfisher', true).back?.notes).toBe(2);
    expect(partFor('hedge-fiddler', true)).toBe(meetingPart('hedge-fiddler'));
  });
});

describe('who has met him', () => {
  it('knows him the second time, and is told the first way again the third', () => {
    let j = createJourney('2026-12-28', 600);
    const told: boolean[] = [];
    for (let i = 0; i < 4; i++) {
      told.push(knowsHim('wall-cat', j.toldOnce));
      j = noteMet(j, 'wall-cat');
    }
    expect(told).toEqual([false, true, false, true]);
  });

  it('nobody he has met says the same thing twice on the way to the festival', () => {
    let [twice, again] = [0, 0];
    for (let start = 0; start < 60; start++) {
      let j = createJourney('2026-12-28', 600);
      const said: string[] = [];
      let count = 0;
      for (let leg = 0; leg < FESTIVAL_LEGS; leg++) {
        const date = new Date(Date.UTC(2026, 11, 28 + start * 3 + leg * 2));
        const road = generateRoad(dailySeed(date), dayKey(date));
        j = startNewDay(j, dayKey(date));
        for (const stop of road.stops) {
          if (stop.kind !== 'encounter' && stop.kind !== 'crossroads') continue;
          count++;
          const { def } = rollEncounter(stop.seed, biomeAt(road, stop.s), dayFractionAt(stop.s, road.lengthM), {
            exclude: j.met,
            company: wantsCompany(j.met, count),
          });
          const known = knowsHim(def.id, j.toldOnce);
          j = noteMet(j, def.id);
          if (!keepsCompany(def)) continue;
          const words = known ? metAgain(def).said : def.said;
          if (known) again++;
          if (said.includes(words)) twice++;
          said.push(words);
        }
      }
    }
    // A few a journey know him by then. Until run 530 every one of them was a stranger again.
    expect(again / 60).toBeGreaterThan(4);
    // Once in some ten journeys somebody is met a third time.
    expect(twice / 60).toBeLessThan(0.1);
  });
});
