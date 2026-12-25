import { describe, expect, it } from 'vitest';
import { isHelperClick, SAME_TOUCH_MS } from './helperTap';

describe('isHelperClick', () => {
  it('leaves a finger its own click, so no note is played twice', () => {
    expect(isHelperClick(5000, 4990)).toBe(false);
    expect(isHelperClick(5000, 5000 - SAME_TOUCH_MS)).toBe(false);
  });

  it('answers a click nobody touched the glass for', () => {
    expect(isHelperClick(5000, -Infinity)).toBe(true);
    expect(isHelperClick(5000, 3000)).toBe(true);
  });
});
