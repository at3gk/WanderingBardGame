import { describe, expect, it } from 'vitest';
import {
  BOOK_TWO_JOURNAL_LINE,
  FESTIVAL_CHOICE,
  HALF_STEP,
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

const BANNED = /\bfail|\blose|\blost\b|\bwrong\b|\bmiss(ed)?\b|streak|score/i;

describe('isFestivalEve', () => {
  it('is the night the pilgrimage covers its distance, and again thirteen fires on', () => {
    const j = createJourney('2026-07-28', 1500);
    expect(isFestivalEve(j)).toBe(false);
    const arrived = { ...j, campfires: FESTIVAL_LEGS };
    expect(isFestivalEve(arrived)).toBe(true);
    const played = noteFestival(arrived);
    expect(isFestivalEve(played)).toBe(false);
    expect(isFestivalEve({ ...played, campfires: FESTIVAL_LEGS * 2 - 1 })).toBe(false);
    expect(isFestivalEve({ ...played, campfires: FESTIVAL_LEGS * 2 })).toBe(true);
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

  it('asks a second festival for songs the last one did not hear', () => {
    const walks = { a: 9, b: 8, c: 7, d: 2, e: 1 };
    expect(festivalSetList(walks, null, 'x', ['a', 'b', 'c'])).toEqual(['d', 'e', 'a']);
    expect(festivalSetList(walks, 'a', 'x', ['a', 'b', 'c'])).toEqual(['a', 'd', 'e']);
    expect(festivalSetList({ a: 1 }, null, 'x', ['a'])).toEqual(['a']);
  });

  it('keeps a place for Book Two once one of its tunes has been carried', () => {
    const walks = { a: 9, b: 8, c: 7, two: 1 };
    expect(festivalSetList(walks, null, 'x', [], ['two'])).toEqual(['a', 'b', 'two']);
    expect(festivalSetList({ a: 9 }, null, 'x', [], ['two'])).toEqual(['a']);
    expect(festivalSetList({ two: 9, a: 1 }, null, 'x', [], ['two'])).toEqual(['two', 'a']);
  });

  it('asks somebody who only wandered for what they played, the latest first', () => {
    expect(festivalSetList({}, null, 'x', [], [], ['a', 'b', 'c', 'd'])).toEqual(['d', 'c', 'b']);
    expect(festivalSetList({ a: 2 }, null, 'x', [], [], ['a', 'b'])).toEqual(['a', 'b']);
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
    expect(festivalArrival(['A', 'Are You Sleeping?']).asked).toBe('They ask for A and Are You Sleeping?');
    expect(festivalArrival(['A', 'B', 'C']).asked).toBe('They ask for A, B and C.');
    expect(festivalClosingLine(1)).toContain('one song');
    expect(festivalClosingLine(3)).toContain('3 songs');
  });

  it('never uses verdict vocabulary', () => {
    for (const text of [
      festivalArrival(['Mary']).festival,
      festivalArrival(['A', 'B', 'C']).asked,
      festivalArrival(['A'], true).festival,
      festivalClosingLine(1),
      festivalClosingLine(3),
      BOOK_TWO_JOURNAL_LINE,
      ...Object.values(HALF_STEP),
      ...Object.values(FESTIVAL_CHOICE),
    ]) {
      expect(text).not.toMatch(BANNED);
    }
  });

  it('asks in no more words than a picture needs beside it', () => {
    for (const text of [...Object.values(FESTIVAL_CHOICE), ...Object.values(HALF_STEP)]) {
      expect(text.split(' ').length).toBeLessThanOrEqual(5);
    }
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
