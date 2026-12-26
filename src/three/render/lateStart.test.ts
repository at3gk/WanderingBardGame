import { describe, expect, it } from 'vitest';
import { EASE_S, LateStart, type LateStep } from './lateStart';

/** Steps until the full chain, the browser linking for `linkFrames` frames. */
function boot(passes: number, linkFrames = 0): LateStep[] {
  const late = new LateStart(passes);
  const steps: LateStep[] = [];
  let since = -1;
  while (steps[steps.length - 1] !== 'full' && steps.length < 500) {
    const step = late.step();
    steps.push(step);
    if (step === 'link') since = 0;
    if (since >= 0 && since++ === linkFrames) late.ready();
  }
  return steps;
}

describe('passes that wait for the first note (run 478)', () => {
  it('builds nothing in the first frames', () => {
    expect(boot(6).slice(0, 2)).toEqual(['plain', 'plain']);
  });

  it('builds each pass once, never two in neighbouring frames, then draws in full', () => {
    const steps = boot(6);
    expect(steps.filter((s) => typeof s === 'number')).toEqual([0, 1, 2, 3, 4, 5]);
    expect(steps.filter((s) => s === 'link')).toHaveLength(1);
    steps.forEach((s, i) => {
      if (typeof s === 'number') expect(typeof steps[i + 1]).not.toBe('number');
    });
    expect(steps[steps.length - 1]).toBe('full');
  });

  it('is over within a second at 60 frames a second', () => {
    expect(boot(6).length).toBeLessThan(60);
  });

  it('keeps drawing plain frames while the browser links', () => {
    const steps = boot(6, 40);
    expect(steps.slice(3, 40).every((s) => s === 'plain')).toBe(true);
    expect(steps[steps.length - 1]).toBe('full');
  });

  it('eases in from nothing, without a jump after a stall, and stays', () => {
    const late = new LateStart(0);
    expect(late.step()).toBe('full');
    expect(late.ease(0)).toBe(0);
    let last = 0;
    for (let t = 0; t < EASE_S + 0.1; t += 1 / 60) {
      const now = late.ease(1 / 60);
      expect(now - last).toBeLessThan(0.03);
      last = now;
    }
    expect(last).toBe(1);
    expect(new LateStart(0).ease(30)).toBeLessThan(0.03);
  });
});
