/**
 * The hares' meeting, pinned (task 320): nine seated figures in a rough
 * circle, long ears up, facing in — measured off the built group so a
 * retune has to keep the read.
 */
import { Box3, Mesh, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { HARE_COUNT, HARE_RING_RADIUS, Hares } from './Hares';
import { createPainterlyGlobals } from '../painterly';

function built(seed = 7): Hares {
  const hares = new Hares(createPainterlyGlobals(), seed);
  hares.update(0);
  hares.group.updateMatrixWorld(true);
  return hares;
}

describe('Hares', () => {
  it('is nine figures', () => {
    expect(built().group.children).toHaveLength(HARE_COUNT);
    expect(HARE_COUNT).toBe(9);
  });

  it('sits them in a rough circle round the group origin, none at the middle', () => {
    for (const seed of [1, 7, 12345]) {
      const radii = built(seed).group.children.map((h) => Math.hypot(h.position.x, h.position.z));
      for (const r of radii) {
        expect(r).toBeGreaterThan(HARE_RING_RADIUS * 0.8);
        expect(r).toBeLessThan(HARE_RING_RADIUS * 1.2);
      }
      // Rough, not a prop: the radii are not all the same.
      expect(Math.max(...radii) - Math.min(...radii)).toBeGreaterThan(0.02);
    }
  });

  it('turns each hare to face the middle, give or take', () => {
    for (const hare of built().group.children) {
      const facing = new Vector3(0, 0, 1).applyQuaternion(hare.quaternion);
      const toMiddle = new Vector3(-hare.position.x, 0, -hare.position.z).normalize();
      expect(facing.dot(toMiddle)).toBeGreaterThan(0.9);
    }
  });

  it('seats each hare low with its ears the tallest part: about 0.4-0.6 m', () => {
    for (const hare of built().group.children) {
      const size = new Box3().setFromObject(hare, true).getSize(new Vector3());
      expect(size.y).toBeGreaterThan(0.4);
      expect(size.y).toBeLessThan(0.6);
    }
  });

  it('is footed on the ground', () => {
    expect(Math.abs(new Box3().setFromObject(built().group).min.y)).toBeLessThan(0.02);
  });

  it('shares one set of geometries across all nine', () => {
    const geos = new Set<unknown>();
    built().group.traverse((o) => {
      if (o instanceof Mesh) geos.add(o.geometry);
    });
    expect(geos.size).toBeLessThanOrEqual(6);
  });

  it('moves nothing but ears', () => {
    const hares = built();
    const before = hares.group.children.map((h) => h.position.clone());
    for (let i = 0; i < 200; i++) hares.update(0.1);
    hares.group.children.forEach((h, i) => expect(h.position.equals(before[i])).toBe(true));
  });
});
