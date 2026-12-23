import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { fitLightFrame, snapToTexels, SunShadowClock } from './figureShadow';

describe('the figure shadow frame', () => {
  it('has nothing to draw when nobody casts', () => {
    expect(fitLightFrame([])).toBeNull();
  });

  it('holds every figure whole', () => {
    const spheres = [
      { x: 0, y: 1, z: 0, r: 0.5 },
      { x: 4, y: -2, z: 9, r: 0.7 },
      { x: -3, y: 0.3, z: -6, r: 0.2 },
    ];
    const f = fitLightFrame(spheres)!;
    for (const s of spheres) {
      expect(Math.abs(s.x - f.x) + s.r).toBeLessThan(f.halfWidth);
      expect(Math.abs(s.y - f.y) + s.r).toBeLessThan(f.halfHeight);
      expect(s.z - s.r).toBeGreaterThan(f.min);
      expect(s.z + s.r).toBeLessThan(f.max);
    }
  });

  it('gives a lone figure texels far finer than a shin', () => {
    const f = fitLightFrame([{ x: 0, y: 0, z: 0, r: 0.9 }])!;
    expect((f.halfWidth * 2) / 1024).toBeLessThan(0.005);
  });
});

describe('when the sun map is redrawn', () => {
  const sun = new Vector3(0.4, 0.4, 0.8).normalize();
  const settled = () => {
    const clock = new SunShadowClock();
    expect(clock.due(new Vector3(), sun, 0)).toBe(true);
    return clock;
  };

  it('leaves it alone while the bard walks a step', () => {
    const clock = settled();
    expect(clock.due(new Vector3(0.02, 0, 0), sun, 1 / 60)).toBe(false);
  });

  it('is not fooled by a sun direction short of unit length', () => {
    const clock = settled();
    expect(clock.due(new Vector3(), sun.clone().multiplyScalar(0.99), 1 / 60)).toBe(false);
  });

  it('redraws after a walk, a turn of the sun, a while, or on demand', () => {
    expect(settled().due(new Vector3(3, 0, 0), sun, 0)).toBe(true);
    expect(settled().due(new Vector3(), sun.clone().applyAxisAngle(new Vector3(0, 1, 0), 0.02), 0)).toBe(true);
    expect(settled().due(new Vector3(), sun, 0.6)).toBe(true);
    expect(settled().due(new Vector3(), sun, 0, true)).toBe(true);
  });

  it('keeps the old angle until it matters, so edges hold still', () => {
    const clock = settled();
    const slight = sun.clone().applyAxisAngle(new Vector3(0, 1, 0), 0.002);
    expect(clock.due(new Vector3(3, 0, 0), slight, 0)).toBe(true);
    expect(clock.heldDirection.distanceTo(sun)).toBeLessThan(1e-9);
  });
});

describe('the sun map grid', () => {
  it('moves by whole texels as seen from the sun, and by less than one', () => {
    const sun = new Vector3(0.4, 0.4, 0.8).normalize();
    const right = new Vector3(sun.z, 0, -sun.x).normalize();
    const up = new Vector3().crossVectors(sun, right);
    const from = new Vector3(-9.6, -9, 622.2);
    const a = snapToTexels(from.clone(), sun, 0.1);
    const b = snapToTexels(from.clone().add(new Vector3(0.6, 0, 2.03)), sun, 0.1);
    for (const axis of [right, up]) {
      const texels = b.clone().sub(a).dot(axis) / 0.1;
      expect(Math.abs(texels - Math.round(texels))).toBeLessThan(1e-6);
    }
    expect(a.distanceTo(from)).toBeLessThan(0.1);
  });
});
