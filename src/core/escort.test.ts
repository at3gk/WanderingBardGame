import { describe, expect, it } from 'vitest';
import { BESIDE, beginEscort, CROSS_AFTER_SEC, ESCORT_M, type Escort, looksBack, stepEscort, STREET_END } from './escort';
import { WALK_SPEED } from './walk';

const DT = 1 / 60;
function walk(e: Escort, sec: number, toStop = Infinity, speed = WALK_SPEED): void {
  for (let t = 0; t < sec; t += DT) stepEscort(e, DT, speed * DT, toStop);
}

describe('the grey dog walks with him (M89)', () => {
  it('crosses in front of him, never through him, and is in step within four seconds', () => {
    // Every place a meeting can stand him, near and far.
    for (const [right, forward] of [[2, 1.8], [2.9, 1.3], [3.4, 2.4]]) {
      const e = beginEscort(right, forward);
      for (let t = 0; t < 4; t += DT) {
        stepEscort(e, DT, WALK_SPEED * DT, Infinity);
        if (Math.abs(e.right) < 0.6) expect(e.forward).toBeGreaterThan(1.5);
      }
      expect(e.right).toBeCloseTo(BESIDE.right, 1);
      expect(e.forward).toBeCloseTo(BESIDE.forward, 1);
    }
  });

  it('draws ahead on his own side until the shot has begun to come round (M215)', () => {
    const e = beginEscort(2.6, 1.5);
    walk(e, CROSS_AFTER_SEC - 2 * DT);
    expect(e.right).toBe(2.6);
    expect(e.forward).toBeGreaterThan(2.8);
    walk(e, 0.5);
    expect(e.right).toBeLessThan(2);
  });

  it('comes for a line of the tune, then runs on, sits, and is walked past', () => {
    const e = beginEscort(2, 2);
    walk(e, (ESCORT_M - 1) / WALK_SPEED);
    expect(e.stage).toBe('beside');
    walk(e, 4);
    expect(e.stage).toBe('sat');
    const at = e.forward;
    expect(at).toBeGreaterThan(STREET_END.forward - 4);
    walk(e, 1);
    expect(e.forward).toBeCloseTo(at - WALK_SPEED, 1);
    expect(e.right).toBeCloseTo(STREET_END.right, 1);
  });

  it('is sitting before the next stop, not standing in it', () => {
    const e = beginEscort(2, 2);
    let toStop = 60;
    while (e.stage !== 'sat') {
      stepEscort(e, DT, WALK_SPEED * DT, toStop);
      toStop -= WALK_SPEED * DT;
    }
    expect(toStop - e.forward).toBeGreaterThan(8);
  });

  it('waits, looking round, for a bard who has stopped', () => {
    const e = beginEscort(2, 2);
    walk(e, 60, Infinity, 0);
    expect(e.stage).toBe('beside');
    expect(looksBack(e, true)).toBe(true);
    let looks = 0;
    for (let i = 0; i < 600; i++) {
      stepEscort(e, DT, 0, Infinity);
      if (looksBack(e, false)) looks++;
    }
    expect(looks / 600).toBeGreaterThan(0.15);
    expect(looks / 600).toBeLessThan(0.35);
  });
});
