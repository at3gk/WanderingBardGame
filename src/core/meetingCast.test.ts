import { describe, expect, it } from 'vitest';
import { ENCOUNTERS } from './encounters';
import { MEETING_CAST, PART_WHO, castFor } from './meetingCast';

const TRAVELLERS = ENCOUNTERS.filter((d) => d.kind === 'traveller');
const COUNT: Record<string, number> = { two: 2, three: 3 };

describe('who is met is who the words say (M38)', () => {
  it('casts every traveller meeting, and nothing else', () => {
    expect(Object.keys(MEETING_CAST).sort()).toEqual(TRAVELLERS.map((d) => d.id).sort());
  });

  for (const def of TRAVELLERS) {
    it(`${def.id}: he, she and how many`, () => {
      const words = `${def.line} ${def.said}`.toLowerCase();
      const cast = castFor(def.id);
      const who = cast.map((c) => PART_WHO[c.part]);
      if (/\b(he|his|him)\b/.test(words)) expect(who).toEqual(['he']);
      if (/\b(she|her|hers)\b/.test(words)) expect(who).toEqual(['she']);
      if (/\bwomen\b/.test(words)) expect(new Set(who)).toEqual(new Set(['she']));
      if (/\bchildren\b/.test(words)) expect(new Set(who)).toEqual(new Set(['child']));
      const many = /^(two|three)\b/.exec(def.line.toLowerCase());
      expect(cast.length).toBe(many ? COUNT[many[1]] : 1);
    });
  }

  it('never stands the same person twice, or two people in one place', () => {
    for (const cast of Object.values(MEETING_CAST)) {
      expect(new Set(cast.map((c) => c.part)).size).toBe(cast.length);
      const sides = cast.map((c) => c.side).sort((a, b) => a - b);
      for (let i = 1; i < sides.length; i++) expect(sides[i] - sides[i - 1]).toBeGreaterThanOrEqual(0.55);
      // Leaning out of the bard's way, and never so far as to leave the shot.
      expect(sides[0]).toBeGreaterThanOrEqual(-0.3);
      expect(sides[sides.length - 1]).toBeLessThanOrEqual(1.1);
    }
  });

  it('says nothing the stage cannot show: no horse, no barge going by, no window', () => {
    for (const def of TRAVELLERS) expect(`${def.line} ${def.said}`).not.toMatch(/\b(rider|horse|slides past|window)\b/i);
  });

  it('still answers for a meeting nobody cast', () => {
    expect(castFor('constructor')).toHaveLength(1);
  });
});
