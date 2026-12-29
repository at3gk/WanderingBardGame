import { describe, expect, it } from 'vitest';
import { Sphere } from 'three';
import type { InstancedMesh, Object3D } from 'three';
import { generateRoad } from '../../core/road';
import { createPainterlyGlobals } from '../painterly';
import { CHUNK_LENGTH, patchAt, WorldStreamer } from './WorldStreamer';

/** Run 564: a chunk's grass was one mesh a variant, 96 m across, and was drawn even behind the bard. */
describe('the grass is cut into patches', () => {
  it('puts every plant in one patch, of few variants', () => {
    const variants = new Map<number, Set<number>>();
    for (let along = -0.1; along <= 1.1; along += 0.05) {
      for (const u of [-48, -14.1, -13, -2, 2, 13, 14.1, 48]) {
        for (let v = 0; v < 4; v++) {
          const at = patchAt(along, u, v);
          expect(at.variant).toBeGreaterThanOrEqual(0);
          expect(at.variant).toBeLessThan(4);
          variants.set(at.patch, (variants.get(at.patch) ?? new Set()).add(at.variant));
        }
      }
    }
    expect([...variants.keys()].sort((a, b) => a - b)).toEqual(Array.from({ length: 12 }, (_, i) => i));
    for (const [patch, held] of variants) expect(held.size, `patch ${patch}`).toBe(patch % 2 === 1 ? 1 : 2);
  });

  it('gives each patch a sphere small enough to be out of the picture', () => {
    const world = new WorldStreamer(generateRoad(7, '2026-12-29'), createPainterlyGlobals(), {});
    world.update(CHUNK_LENGTH * 2.5);
    const grass: InstancedMesh[] = [];
    world.group.traverse((o: Object3D) => {
      if (/^grass-/.test(o.name)) grass.push(o as InstancedMesh);
    });
    expect(grass.length).toBeGreaterThan(12);
    for (const mesh of grass) expect((mesh.boundingSphere as Sphere).radius).toBeLessThan(CHUNK_LENGTH / 2);
  });
});
