import { describe, expect, it } from 'vitest';
import { ANSWER_MS, answerAlpha, letterShown, owesAnswer, revealLeads } from './reveal';
import {
  createScaffold,
  encounter,
  leadMsFor,
  MAX_SUPPORT,
  STANDING_LEAD_MS,
  SUPPORT_LEAD_MS,
  supportFor,
} from './scaffold';

const CALM = { struggling: false, lost: false };

/** A scaffold that has genuinely learned one position. */
function learned(step: number, hits: number) {
  const s = createScaffold();
  for (let i = 0; i < hits; i++) encounter(s, step);
  return s;
}

describe('revealLeads', () => {
  it('a brand-new scaffold labels every note for its whole flight — the old behaviour, by arithmetic', () => {
    const leads = revealLeads(createScaffold(), [0, 2, 4, 2, 0], 5, CALM);
    for (const lead of leads) expect(lead).toBe(leadMsFor(MAX_SUPPORT));
  });

  it('an earned position reveals later, but its first sighting each pass keeps a band more help', () => {
    const s = learned(2, 12); // enough to leave full support
    expect(supportFor(s, 2)).toBeLessThan(MAX_SUPPORT);
    const leads = revealLeads(s, [2, 2, 2], 3, CALM);
    expect(leads[1]).toBe(leads[2]);
    expect(leads[0]).toBeGreaterThan(leads[1]); // the teacher points at the first one
  });

  it('pass boundaries reset the first-sighting help — exact repeats are re-pointed-at', () => {
    const s = learned(2, 12);
    const leads = revealLeads(s, [2, 2, 2, 2], 2, CALM);
    expect(leads[0]).toBe(leads[2]);
    expect(leads[1]).toBe(leads[3]);
    expect(leads[0]).toBeGreaterThan(leads[1]);
  });

  it('lost restores full help regardless of strength', () => {
    const s = learned(2, 40);
    const leads = revealLeads(s, [2, 2], 2, { struggling: false, lost: true });
    for (const lead of leads) expect(lead).toBe(leadMsFor(MAX_SUPPORT));
  });

  it('struggling buys one band of help', () => {
    const s = learned(2, 12);
    const calm = revealLeads(s, [2, 2], 2, CALM)[1];
    const strained = revealLeads(s, [2, 2], 2, { struggling: true, lost: false })[1];
    expect(strained).toBeGreaterThan(calm);
  });

  it('rests carry the full lead so nothing downstream special-cases them', () => {
    const leads = revealLeads(learned(2, 40), [null, 2], 2, CALM);
    expect(leads[0]).toBe(leadMsFor(MAX_SUPPORT));
  });

  it('every lead is one of the model’s own bands', () => {
    const s = learned(2, 25);
    for (const lead of revealLeads(s, [2, 4, null, 2, 6], 5, CALM)) {
      expect(SUPPORT_LEAD_MS).toContain(lead);
    }
  });

  it('never writes back: computing leads does not change the scaffold', () => {
    const s = learned(2, 12);
    const before = JSON.stringify(s);
    revealLeads(s, [2, 4, 6, 2], 4, CALM);
    // `supportFor` creates untouched positions at full support on read; the
    // learned position itself must be unmoved.
    expect(JSON.parse(JSON.stringify(s)).positions[2]).toEqual(JSON.parse(before).positions[2]);
  });
});

describe('a line whose next note stands to be tapped (M141)', () => {
  it("gives a beginner's first day the letters of the walk", () => {
    expect(STANDING_LEAD_MS.slice(3)).toEqual(SUPPORT_LEAD_MS.slice(3));
    const s = learned(2, 40); // as much as one sitting can teach
    const steps = [2, 4, 2, 4, 2];
    expect(revealLeads(s, steps, 5, CALM, STANDING_LEAD_MS)).toEqual(revealLeads(s, steps, 5, CALM));
  });

  it('lets a half-known place stand bare, and names it by itself soon after', () => {
    for (const lead of STANDING_LEAD_MS.slice(0, 3)) {
      expect(letterShown(lead, 0, 0)).toBe(0);
      expect(letterShown(lead, 0, 250)).toBe(0);
      // Before anybody could think that nothing will come, and well inside a watcher's stop.
      expect(letterShown(lead, 0, 1500)).toBe(1);
    }
  });

  it('asks more of a place the better it is known', () => {
    expect([...STANDING_LEAD_MS].sort((a, b) => a - b)).toEqual(STANDING_LEAD_MS);
  });

  it('owes the letter to whoever taps before it, or just as it comes, and never on the walk', () => {
    for (const lead of STANDING_LEAD_MS.slice(0, 3)) {
      expect(owesAnswer(lead, 0)).toBe(true);
      expect(owesAnswer(lead, 200 - lead)).toBe(true);
      expect(owesAnswer(lead, 700 - lead)).toBe(false);
    }
    for (const lead of SUPPORT_LEAD_MS) expect(owesAnswer(lead, 0)).toBe(false);
  });

  it('keeps the answer up long enough to be read, whoever was quicker than the letter', () => {
    expect(answerAlpha(0)).toBe(1);
    expect(answerAlpha(700)).toBe(1);
    expect(answerAlpha(ANSWER_MS)).toBe(0);
  });
});

describe('a place the key alters (M156, run 582)', () => {
  const G = { fifths: 1 };
  it('is named whole the first time in each pass, however well its letter is known', () => {
    const s = learned(10, 40);
    const [first, second, again] = revealLeads(s, [10, 10, 10, 10], 2, { ...CALM, key: G });
    expect(first).toBe(leadMsFor(4));
    expect(second).toBe(leadMsFor(supportFor(s, 10)));
    expect(second).toBeLessThan(first);
    expect(again).toBe(leadMsFor(4));
  });
  it('changes nothing for the places the key leaves alone', () => {
    const s = learned(2, 40);
    expect(revealLeads(s, [2, 2], 2, { ...CALM, key: G })).toEqual(revealLeads(s, [2, 2], 2, CALM));
  });
});
