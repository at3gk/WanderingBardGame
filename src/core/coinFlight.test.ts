import { describe, expect, it } from 'vitest';
import { coinFlight } from './coinFlight';

describe('the way a coin goes', () => {
  // Measured on a 360x740 phone: the picture, under the cards, the purse.
  const corners = [{ x: 123, y: 205 }, { x: 123, y: 258 }, { x: 311, y: 258 }, { x: 311, y: 36 }];
  const way = coinFlight(corners);

  it('leaves the picture and lands on the purse', () => {
    expect(way[0]).toEqual(corners[0]);
    expect(way[way.length - 1].x).toBeCloseTo(311);
    expect(way[way.length - 1].y).toBeCloseTo(36);
  });

  it('stays clear of the gift\'s name and the line over it', () => {
    const over = (p: { x: number; y: number }, l: number, t: number, r: number, b: number) =>
      p.x + 15 > l && p.x - 15 < r && p.y + 15 > t && p.y - 15 < b;
    for (const p of way) {
      expect(over(p, 160, 194, 259, 214)).toBe(false);
      expect(over(p, 82, 107, 278, 129)).toBe(false);
    }
  });

  it('has nowhere to jump', () => {
    for (let i = 1; i < way.length; i++) expect(Math.hypot(way[i].x - way[i - 1].x, way[i].y - way[i - 1].y)).toBeLessThan(25);
  });

  it('stands still when there is no way to go', () => {
    for (const p of coinFlight([corners[0], corners[0]])) expect(p).toEqual(corners[0]);
  });
});
