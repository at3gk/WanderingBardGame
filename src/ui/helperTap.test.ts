import { describe, expect, it } from 'vitest';
import { isHelperClick, SAME_TOUCH_MS } from './helperTap';

describe('isHelperClick', () => {
  it('leaves a finger its own click, so no note is played twice', () => {
    expect(isHelperClick({ at: 5000 }, { at: 5000 })).toBe(false);
    expect(isHelperClick({ at: 5000 + SAME_TOUCH_MS }, { at: 5000 })).toBe(false);
  });

  it('knows the finger by its number, however late the click is made', () => {
    expect(isHelperClick({ at: 9000, id: 7 }, { at: 5000, id: 7 })).toBe(false);
  });

  it('answers a click no finger came before', () => {
    expect(isHelperClick({ at: 10, id: -1 }, { at: -Infinity })).toBe(true);
    expect(isHelperClick({ at: 9000, id: -1 }, { at: 5000, id: 7 })).toBe(true);
    expect(isHelperClick({ at: 9000, id: 0 }, { at: 5000, id: 0 })).toBe(true);
    expect(isHelperClick({ at: 9000 }, { at: 5000, id: 7 })).toBe(true);
  });
});
