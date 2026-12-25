import { describe, expect, it } from 'vitest';
import { CLEF_BOX, CLEF_STEP, clefStroke } from './clef';
import { STAFF_LINE_STEPS, letterForStep } from './notation';

describe('the treble clef (M28)', () => {
  it('names the second line, G', () => {
    expect(STAFF_LINE_STEPS[1]).toBe(CLEF_STEP);
    expect(letterForStep(CLEF_STEP)).toBe('G');
  });

  it('curls round that line: it crosses it either side of the stem, and turns between its neighbours', () => {
    const curl = clefStroke().slice(0, 14 * 9);
    expect(Math.max(...curl.map(([, y]) => y))).toBeLessThan(1);
    expect(Math.min(...curl.map(([, y]) => y))).toBeGreaterThan(-1.1);
    expect(Math.max(...curl.map(([x]) => x))).toBeGreaterThan(0.8);
    expect(Math.min(...curl.map(([x]) => x))).toBeLessThan(-0.9);
  });

  it('reaches past both ends of the staff, and its box holds all of it', () => {
    expect(CLEF_BOX.top).toBeGreaterThan(3);
    expect(CLEF_BOX.bottom).toBeLessThan(-1);
    for (const [x, y, r] of clefStroke()) {
      expect(x - r).toBeGreaterThan(CLEF_BOX.left - 0.02);
      expect(x + r).toBeLessThan(CLEF_BOX.right + 0.02);
      expect(y + r).toBeLessThan(CLEF_BOX.top + 0.02);
      expect(y - r).toBeGreaterThan(CLEF_BOX.bottom - 0.02);
    }
  });
});
