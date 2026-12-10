import { describe, expect, it } from 'vitest';
import {
  SIGHT_MIN_RADIUS,
  SIGHT_STEP,
  clearestSpot,
  sightCandidates,
  type StagedSpot,
} from './roadStaging';

describe('sightCandidates (task 302)', () => {
  it('tries the drawn spot first, so a clear meeting is unchanged', () => {
    const spot = { bearing: -1, radius: 7 };
    expect(sightCandidates(spot)[0]).toEqual(spot);
  });

  it('steps the bearing toward the road and pulls the radius in', () => {
    const c = sightCandidates({ bearing: -1, radius: 7 });
    expect(c.length).toBe(6);
    for (const s of c) {
      expect(s.bearing).toBeGreaterThanOrEqual(-1);
      expect(s.bearing).toBeLessThan(0);
      expect(s.radius).toBeLessThanOrEqual(7);
      expect(s.radius).toBeGreaterThanOrEqual(SIGHT_MIN_RADIUS);
    }
    expect(c).toContainEqual({ bearing: -1 + SIGHT_STEP.bearing, radius: 7 });
    expect(c).toContainEqual({ bearing: -1, radius: 7 - SIGHT_STEP.radius });
  });

  it('mirrors for a spot on the left', () => {
    const c = sightCandidates({ bearing: 1, radius: 5 });
    for (const s of c) expect(s.bearing).toBeLessThanOrEqual(1);
  });

  it('never stands anyone inside the minimum radius', () => {
    const c = sightCandidates({ bearing: -1, radius: 3 });
    for (const s of c) expect(s.radius).toBeGreaterThanOrEqual(SIGHT_MIN_RADIUS);
    expect(new Set(c.map((s) => `${s.bearing},${s.radius}`)).size).toBe(c.length);
  });

  it('never crosses the road centre line', () => {
    for (const s of sightCandidates({ bearing: -0.2, radius: 5 })) expect(s.bearing).toBeLessThan(0);
  });
});

describe('clearestSpot (task 302)', () => {
  const c: StagedSpot[] = sightCandidates({ bearing: -1, radius: 7 });

  it('returns the first clear spot, asking no further', () => {
    const asked: StagedSpot[] = [];
    const got = clearestSpot(c, (s) => {
      asked.push(s);
      return s === c[2] ? 0 : 2;
    });
    expect(got).toBe(c[2]);
    expect(asked.length).toBe(3);
  });

  it('keeps the drawn spot when it is clear', () => {
    expect(clearestSpot(c, () => 0)).toBe(c[0]);
  });

  it('falls back to the fewest blocked, earliest on a tie', () => {
    const counts = [3, 2, 1, 3, 1, 2];
    expect(clearestSpot(c, (s) => counts[c.indexOf(s)])).toBe(c[2]);
  });
});

describe('CameraRig.settledPosition (task 302)', async () => {
  const { CameraRig } = await import('./CameraRig');
  const { Vector3 } = await import('three');
  it('is where the posed encounter camera rests, on wide and tall screens', () => {
    for (const [w, h] of [
      [1600, 900],
      [390, 844],
    ]) {
      const rig = new CameraRig(w / h);
      rig.applyAspect(w, h);
      const subject = { position: new Vector3(3, 1, -4), heading: 0.7 };
      rig.setMood('encounter', 0.0001);
      rig.reset();
      rig.update(subject, 1 / 60, null);
      const at = rig.settledPosition('encounter', subject, new Vector3());
      expect(rig.camera.position.distanceTo(at)).toBeLessThan(0.05);
    }
  });
});
