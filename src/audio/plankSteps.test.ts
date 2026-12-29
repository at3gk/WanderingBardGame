import { describe, expect, it } from 'vitest';
import { WALK_SPEED } from '../core/walk';
import { crowdBeats, firstBarMs } from './crowdPart';
import { stepAtMs, stepBy } from './plankSteps';
import { MARY_HAD_A_LITTLE_LAMB } from '../core/songs';

const BPM = 92;
const BEAT_MS = 60000 / BPM;

describe('steps on the bridge (M126)', () => {
  it('fall on every beat of the tune, and halfway between', () => {
    const first = firstBarMs(MARY_HAD_A_LITTLE_LAMB, BPM);
    const steps = Array.from({ length: 200 }, (_, i) => stepAtMs(i, first, BEAT_MS));
    for (const beat of crowdBeats(MARY_HAD_A_LITTLE_LAMB, BPM, 1)) {
      if (beat.atMs < first) continue;
      expect(Math.min(...steps.filter((_, i) => i % 2 === 0).map((at) => Math.abs(at - beat.atMs)))).toBeLessThan(1e-6);
    }
  });

  it('are each due once, when their time comes', () => {
    for (const step of [-3, 0, 1, 8, 41]) {
      const at = stepAtMs(step, 652, BEAT_MS);
      expect(stepBy(at + 0.01, 652, BEAT_MS)).toBe(step);
      expect(stepBy(at - 0.01, 652, BEAT_MS)).toBe(step - 1);
    }
  });

  it('are about as many as his legs take', () => {
    const drawn = (WALK_SPEED / 0.72) * (BEAT_MS / 1000);
    expect(Math.abs(drawn - 2)).toBeLessThan(0.1);
  });
});
