import { describe, expect, it } from 'vitest';
import {
  BOOK_TWO_INVITATION,
  BOOK_TWO_JOURNAL_LINE,
  FESTIVAL_CHOICE,
  FESTIVAL_BREATH_SEC,
  FESTIVAL_LINE_HOLD_SEC,
  FESTIVAL_SET_MAX,
  festivalArrival,
  festivalBreathAfter,
  festivalClosingLine,
  festivalFriends,
  FESTIVAL_FRIENDS_MAX,
  festivalSetList,
  isFestivalEve,
} from './festival';
import { FESTIVAL_LEGS, createJourney, noteFestival } from './journey';
import { BOOK_TWO_SONGS } from './songs';

const BANNED = /\bfail|\blose|\blost\b|\bwrong\b|\bmiss(ed)?\b|streak|score/i;

describe('isFestivalEve', () => {
  it('is the night the pilgrimage covers its distance, once', () => {
    const j = createJourney('2026-07-28', 1500);
    expect(isFestivalEve(j)).toBe(false);
    const arrived = { ...j, campfires: FESTIVAL_LEGS };
    expect(isFestivalEve(arrived)).toBe(true);
    expect(isFestivalEve(noteFestival(arrived))).toBe(false);
  });
});

describe('festivalSetList', () => {
  it('plays the most-carried songs, capped as an occasion', () => {
    const set = festivalSetList({ a: 3, b: 9, c: 5, d: 1 }, null, 'x');
    expect(set).toEqual(['b', 'c', 'a']);
    expect(set.length).toBeLessThanOrEqual(FESTIVAL_SET_MAX);
  });

  it('opens with tonight’s pinned tune when it was carried at all', () => {
    expect(festivalSetList({ a: 9, b: 1 }, 'b', 'x')[0]).toBe('b');
  });

  it('a pinned song never carried does not jump the queue', () => {
    expect(festivalSetList({ a: 9 }, 'b', 'x')).toEqual(['a']);
  });

  it('meets an all-wandering player with the tune they arrived humming', () => {
    expect(festivalSetList({}, null, 'rotation-song')).toEqual(['rotation-song']);
  });
});

describe('the festival’s words', () => {
  it('arrive warm, name what is asked for, and close in any direction', () => {
    const one = festivalArrival(['Mary']);
    expect(one.title).toContain('Festival of the Long Road');
    expect(one.asked).toBe('They ask for Mary.');
    expect(festivalArrival(['A', 'B', 'C']).asked).toBe('They ask for A, B and C.');
    expect(festivalClosingLine(1)).toContain('one song');
    expect(festivalClosingLine(3)).toContain('3 songs');
  });

  it('never uses verdict vocabulary', () => {
    for (const text of [
      festivalArrival(['Mary']).festival,
      festivalArrival(['A', 'B', 'C']).asked,
      festivalClosingLine(1),
      festivalClosingLine(3),
      BOOK_TWO_JOURNAL_LINE,
      ...BOOK_TWO_INVITATION.lines,
      ...Object.values(FESTIVAL_CHOICE),
    ]) {
      expect(text).not.toMatch(BANNED);
    }
  });

  it('the invitation shows a real sharp and points at the shelf that exists', () => {
    expect(BOOK_TWO_INVITATION.glyph).toContain('♯');
    const text = BOOK_TWO_INVITATION.lines.join(' ');
    // Run 305 retired "still being written": the shelf is real the same night.
    expect(text).not.toContain('still being written');
    expect(text).toContain('shelf');
  });

  it('the invitation counts the shelf truthfully', () => {
    const text = BOOK_TWO_INVITATION.lines.join(' ');
    const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
    const keys = new Set(BOOK_TWO_SONGS.map((s) => s.key));
    expect(text).toContain(`${words[BOOK_TWO_SONGS.length]} tunes`);
    expect(text).toContain(`${words[keys.size]} true keys`);
  });
});

describe('who comes to the festival (run 523)', () => {
  it('is people met on the way, the latest first, and one of each', () => {
    expect(festivalFriends(['late-baker', 'night-post'])).toEqual(['post', 'baker']);
    expect(festivalFriends(['night-post', 'night-post'])).toEqual(['post']);
  });

  it('takes one from each meeting before a second', () => {
    const friends = festivalFriends(['late-baker', 'upstairs-window', 'three-pilgrims']);
    expect(friends).toHaveLength(FESTIVAL_FRIENDS_MAX);
    expect(friends.slice(0, 3)).toEqual(['pilgrim', 'bigChild', 'baker']);
  });

  it('asks nobody who is an animal, weather, unknown, has a cart, or is the elder', () => {
    expect(festivalFriends(['constructor', 'no-such-meeting', 'pan-cart-tinker', 'old-teacher'])).toEqual([]);
    expect(festivalFriends([])).toEqual([]);
  });
});

describe('the breath between festival songs (task 282)', () => {
  it('is never shorter than the line it waits on, so the next title follows the line', () => {
    expect(FESTIVAL_LINE_HOLD_SEC).toBeGreaterThan(0);
    expect(FESTIVAL_BREATH_SEC).toBeGreaterThanOrEqual(FESTIVAL_LINE_HOLD_SEC);
  });

  it('stays a breath, not a wait: under ten seconds', () => {
    expect(FESTIVAL_BREATH_SEC).toBeLessThan(10);
  });

  it('follows the line\'s real hold when a long line reads past the usual hold (task 285)', () => {
    expect(festivalBreathAfter(FESTIVAL_LINE_HOLD_SEC)).toBe(FESTIVAL_BREATH_SEC);
    expect(festivalBreathAfter(11.5)).toBe(11.5);
    expect(festivalBreathAfter(2)).toBe(FESTIVAL_BREATH_SEC);
    expect(festivalBreathAfter(Number.NaN)).toBe(FESTIVAL_BREATH_SEC);
    expect(festivalBreathAfter(-3)).toBe(FESTIVAL_BREATH_SEC);
  });
});
