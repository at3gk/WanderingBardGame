import type { Object3D } from 'three';
import { InstancedMesh } from 'three';
import { expect, it } from 'vitest';
import { generateRoad } from '../../core/road';
import { createPainterlyGlobals } from '../painterly';
import { WorldStreamer } from './WorldStreamer';

it('the speck that builds the water program is made as a river is, and is put away (run 553)', () => {
  const river = (streamer: WorldStreamer): InstancedMesh | null => {
    let found: Object3D | null = null;
    for (let s = 0; s < 1200 && !found; s += 150) {
      streamer.update(s, true);
      streamer.group.traverse((o) => void (o.name.startsWith('river-') && (found = o)));
    }
    return found;
  };
  let seen = 0;
  for (let seed = 1; seed <= 6 && !seen; seed++) {
    const world = new WorldStreamer(generateRoad(seed, '2026-12-29'), createPainterlyGlobals(), {
      foliageDensity: 0.2,
      castShadows: true,
    });
    const speck = world.waterSample;
    expect(speck.parent).toBeNull();
    world.warmWater(0.001);
    expect(speck.parent).toBe(world.group);
    expect(world.waterReady).toBe(false);
    world.warmWater(1);
    expect(speck.parent).toBeNull();
    expect(world.waterReady).toBe(true);

    const water = river(world);
    if (!water) continue;
    seen++;
    // What decides a program in three: the material, and what the mesh carries.
    expect(speck.material).toBe(water.material);
    expect(speck.receiveShadow).toBe(water.receiveShadow);
    expect(!!speck.instanceColor).toBe(!!water.instanceColor);
    expect(Object.keys(speck.geometry.attributes).sort()).toEqual(Object.keys(water.geometry.attributes).sort());
  }
  expect(seen).toBe(1);
}, 20_000);
