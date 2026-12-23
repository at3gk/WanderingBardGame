import { describe, expect, it } from 'vitest';
import { RESOLUTION_STEPS, ResolutionGovernor } from './resolution';

const FULL = 1;
const FLOOR = RESOLUTION_STEPS[RESOLUTION_STEPS.length - 1];

/** Runs a device for `seconds`; returns every scale it drew at, in order. */
function run(g: ResolutionGovernor, seconds: number, frame: (scale: number, i: number) => number) {
  const seen = [g.scale];
  for (let t = 0, i = 0; t < seconds; i++) {
    const dt = frame(g.scale, i);
    t += dt;
    g.sample(dt);
    if (g.scale !== seen[seen.length - 1]) seen.push(g.scale);
  }
  return seen;
}
/** A 60 Hz display in front of a GPU whose work goes with its pixels. */
const vsync = (fullMs: number, fixedMs = 2) => (scale: number) =>
  (Math.ceil((fixedMs + fullMs * scale * scale) / 16.7) * 16.7) / 1000;

describe('ResolutionGovernor', () => {
  it('leaves a device that keeps up alone, hitches included', () => {
    expect(run(new ResolutionGovernor(), 120, (_, i) => (i % 40 === 0 ? 0.09 : 1 / 60))).toEqual([FULL]);
    expect(run(new ResolutionGovernor(), 60, () => 1 / 120)).toEqual([FULL]);
  });

  it('drops until a slow GPU makes its refresh, and no further', () => {
    const g = new ResolutionGovernor();
    run(g, 20, vsync(17));
    expect(g.scale).toBe(0.88);
  });

  it('finds a saving the display hides until the last step', () => {
    const g = new ResolutionGovernor();
    // 88% still misses the refresh (20.6 ms); 76% makes it (15.9 ms).
    run(g, 20, vsync(24));
    expect(g.scale).toBe(FLOOR);
  });

  it('gives the pixels back when fewer do not help', () => {
    const g = new ResolutionGovernor();
    // Low-power mode: 30 fps whatever is drawn.
    run(g, 30, () => 1 / 30);
    expect(g.scale).toBe(FULL);
    // And asks less and less often: three tries in five minutes, not fifty.
    const seen = run(g, 300, () => 1 / 30);
    expect(seen.filter((s) => s === FLOOR).length).toBeLessThanOrEqual(3);
    expect(g.scale).toBe(FULL);
  });

  it('comes back once a hot phone has cooled', () => {
    const g = new ResolutionGovernor();
    run(g, 20, vsync(24));
    run(g, 120, vsync(10));
    expect(g.scale).toBe(FULL);
  });

  it('does not see-saw on a device that is steady one step down', () => {
    const g = new ResolutionGovernor();
    const seen = run(g, 600, vsync(17));
    expect(seen.length).toBeLessThanOrEqual(12);
  });

  it('ignores the first seconds, long gaps, and everything once held', () => {
    expect(run(new ResolutionGovernor(), 4.5, () => 1 / 20)).toEqual([FULL]);
    expect(run(new ResolutionGovernor(), 60, () => 0.4)).toEqual([FULL]);
    const g = new ResolutionGovernor();
    run(g, 20, vsync(24));
    g.hold();
    expect(run(g, 60, () => 1 / 20)).toEqual([FULL]);
  });
});
