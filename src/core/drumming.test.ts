import { describe, expect, it } from 'vitest';
import { BREATH_MS, Drumming } from './drumming';

const after = (...times: number[]): boolean => {
  const drumming = new Drumming();
  for (const at of times) drumming.touch(at);
  return drumming.going;
};
const run = (count: number, gapMs: number): number[] => Array.from({ length: count }, (_, i) => i * gapMs);

describe('Drumming', () => {
  it('takes one tap, or the first since a breath, as an answer', () => {
    expect(new Drumming().going).toBe(false);
    expect(after(0)).toBe(false);
    expect(after(...run(20, 300), 19 * 300 + BREATH_MS)).toBe(false);
  });

  it('takes a second try as an answer too: the first may have met the guard', () => {
    expect(after(...run(20, 600), 14_000, 14_500)).toBe(false);
  });

  it('knows a thumb that has not stopped, fast or gentle', () => {
    for (const gap of [150, 300, 600, 1000]) expect(after(...run(10, gap)), `${gap} ms`).toBe(true);
  });

  it('is not confused by a clock that says nothing', () => {
    expect(after(0, Number.NaN, Number.NaN, Number.NaN)).toBe(false);
  });
});
