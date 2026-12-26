import type { Object3D } from 'three';
import { describe, expect, it } from 'vitest';
import { generateRoad } from '../../core/road';
import { createPainterlyGlobals } from '../painterly';
import { WorldStreamer } from './WorldStreamer';

function puddles(root: Object3D): Object3D[] {
  const found: Object3D[] = [];
  root.traverse((o) => void (o.name.startsWith('puddle-') && found.push(o)));
  return found;
}
const world = () =>
  new WorldStreamer(generateRoad(20261127, '2026-11-27'), createPainterlyGlobals(), {
    foliageDensity: 1,
    castShadows: true,
  });

describe('puddles that wait for the first note (run 478)', () => {
  it('opens dry, then fills to exactly where they always stood', () => {
    const usual = world();
    usual.update(0, true);
    const wet = puddles(usual.group);
    expect(wet.length).toBeGreaterThan(0);
    expect(wet.every((p) => p.position.y === 0)).toBe(true);
    expect(usual.dryPuddle).toBeNull();

    const late = world();
    late.fillPuddles(0);
    late.update(0, true);
    expect(puddles(late.group)).toEqual([]);
    expect(late.dryPuddle).not.toBeNull();

    late.fillPuddles(0.5);
    expect(late.dryPuddle).toBeNull();
    expect(puddles(late.group).every((p) => p.position.y < 0)).toBe(true);
    late.fillPuddles(1);
    expect(puddles(late.group).map((p) => [p.name, p.position.y])).toEqual(wet.map((p) => [p.name, 0]));
  });
});
