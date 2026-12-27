import { describe, expect, it } from 'vitest';
import { ROAD_LINE_WORDS, wordCount } from '../ui/readingHold';
import { LEFT_THINGS, leftThing, leftToldIn } from './caseLeft';
import { GIFT_NAME_WORDS } from './gifts';
import { FESTIVAL_LEGS } from './journey';

describe('what was left in the case (M87)', () => {
  it('is another thing on every leg to the festival', () => {
    const seen = Array.from({ length: FESTIVAL_LEGS }, (_, fires) => leftThing(fires));
    expect(new Set(seen.map((thing) => thing.picture)).size).toBe(FESTIVAL_LEGS);
    expect(new Set(seen.map((thing) => thing.line)).size).toBe(FESTIVAL_LEGS);
  });

  it('is short enough for the road, and shorter still at the fire', () => {
    for (const { said, name, line } of LEFT_THINGS) {
      expect(wordCount(`${said} ${name}`), said).toBeLessThanOrEqual(ROAD_LINE_WORDS);
      expect(wordCount(name), name).toBeLessThanOrEqual(GIFT_NAME_WORDS);
      expect(wordCount(line), line).toBeLessThanOrEqual(10);
    }
  });

  it('measures nothing and blames nobody', () => {
    const banned = /\d|\bday|\bweek|\bmonth|\bhour|since|\bago\b|while you|away|\blos[et]|miss|streak|at last|finally/i;
    for (const { said, name, line } of LEFT_THINGS) expect(`${said} ${name} ${line}`).not.toMatch(banned);
  });

  it('is known again from its own line', () => {
    for (const thing of LEFT_THINGS) expect(leftToldIn(thing.line)).toBe(thing);
    expect(leftToldIn('You were away a day; the case has forty-four coins in it.')).toBeNull();
  });

  it('answers any number of fires', () => {
    for (const fires of [-1, 0, 13, 400, 2.5, Number.NaN]) expect(LEFT_THINGS).toContain(leftThing(fires));
  });
});
