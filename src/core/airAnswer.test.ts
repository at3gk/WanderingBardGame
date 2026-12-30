import { describe, expect, it } from 'vitest';
import { AirRings, MEETING_AIR_RATE, RINGS, RING_SEC, RING_SPEED, ringStrength, STAR_NOTE_SEC, starFlare } from './airAnswer';
import { MEETING_FIRST_MS } from './meetingStaff';

describe('a ring through the air', () => {
  it('starts with the note, pales all the way, and is gone', () => {
    expect(ringStrength(0)).toBe(1);
    expect(ringStrength(0.5)).toBeGreaterThan(ringStrength(0.9));
    expect(ringStrength(RING_SEC)).toBe(0);
    expect(ringStrength(-1)).toBe(0);
  });

  it('goes past the bard into the picture before it is gone', () => {
    expect(RING_SPEED * RING_SEC).toBeGreaterThan(9);
  });

  it('is never cut off while it can still be seen well, at three taps a second', () => {
    expect(ringStrength(RINGS / 3)).toBeLessThan(0.05);
  });

  it('keeps the newest notes', () => {
    const rings = new AirRings();
    for (let i = 1; i <= RINGS + 2; i++) rings.note(i);
    expect([...rings.at].sort((a, b) => a - b)).toEqual([3, 4, 5, 6]);
  });
});

describe('the first star', () => {
  it('flares when the note gets there, not when it is played', () => {
    expect(starFlare([10], 10.2)).toBe(0);
    expect(starFlare([10], 10 + STAR_NOTE_SEC + 0.1)).toBeGreaterThan(1);
    expect(starFlare([10], 13)).toBe(0);
  });

  it('does not pile up', () => {
    const one = starFlare([10], 11.1);
    expect(starFlare([10, 10, 10], 11.1)).toBe(one);
  });
});

it('a meeting has most of its air by the first note', () => {
  expect(1 - Math.exp((-MEETING_AIR_RATE * MEETING_FIRST_MS) / 1000)).toBeGreaterThan(0.7);
});
