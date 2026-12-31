import { describe, expect, it } from 'vitest';
import { signTop } from './roadSign';

describe('where the sign stands on an upright phone', () => {
  it('ends a little over the hat, whatever its height', () => {
    for (const height of [100, 148]) {
      const foot = signTop(68, 345, height) + height;
      expect(foot).toBeLessThan(345 - 11);
      expect(foot).toBeGreaterThan(345 - 30);
    }
  });
  it('is never pushed up into the purse', () => {
    expect(signTop(68, 200, 180)).toBe(68);
  });
});
