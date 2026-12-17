import { describe, expect, it } from 'vitest';
import { CAMP_PAGE_CAP_SEC, campPageDue } from './campPageTiming';
import { JournalSlot } from './journalSlot';
import { READING_CAP_SEC } from './readingHold';

describe('campPageDue', () => {
  it('waits while the camp line is up', () => {
    expect(campPageDue(0, 14, false)).toBe(false);
    expect(campPageDue(13.9, 0.1, false)).toBe(false);
  });

  it('opens once the journal is quiet', () => {
    expect(campPageDue(14, 0, false)).toBe(true);
    expect(campPageDue(0, 0, false)).toBe(true);
  });

  it('waits for a line queued behind the camp line', () => {
    expect(campPageDue(14, 0, true)).toBe(false);
  });

  it('never waits past the cap, however much the journal says', () => {
    expect(campPageDue(CAMP_PAGE_CAP_SEC, 9, true)).toBe(true);
  });

  it('reads a non-finite hold as quiet and a non-finite wait as not yet capped', () => {
    expect(campPageDue(1, Number.NaN, false)).toBe(true);
    expect(campPageDue(Number.NaN, 5, false)).toBe(false);
  });

  it('leaves room for a camp line and a welcome-back line at their floors', () => {
    // 14 s camp line, 11 s welcome-back: both read before the cap opens it.
    expect(CAMP_PAGE_CAP_SEC).toBeGreaterThanOrEqual(14 + 11);
    expect(CAMP_PAGE_CAP_SEC).toBeLessThanOrEqual(2 * READING_CAP_SEC);
  });

  it('follows a JournalSlot: camp line, then welcome-back, then the page', () => {
    const slot = new JournalSlot();
    const camp = slot.say(14, 'Camp, and twelve coins in the case. The road will still be there in the morning.');
    slot.sayAfter('Welcome back.', 11);
    let waited = 0;
    let openedAt = -1;
    for (let i = 0; i < 400 && openedAt < 0; i++) {
      slot.tick(0.1);
      waited += 0.1;
      if (campPageDue(waited, slot.holdLeft, slot.pending !== null)) openedAt = waited;
    }
    expect(openedAt).toBeGreaterThanOrEqual(camp + 11 - 0.2);
    expect(openedAt).toBeLessThanOrEqual(CAMP_PAGE_CAP_SEC + 0.1);
  });
});
