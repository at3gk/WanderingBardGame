import { InstancedMesh, Matrix4, type Object3D, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { generateRoad, sampleRoad } from '../../core/road';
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

describe('puddles lie in the rut (run 482)', () => {
  it('each runs the way the road runs, so no end hangs over a wall', () => {
    const road = generateRoad(20261226, '2026-12-26');
    const streamer = new WorldStreamer(road, createPainterlyGlobals(), { foliageDensity: 1, castShadows: true });
    const matrix = new Matrix4();
    let seen = 0;
    for (const s of [0, 200, 400]) {
      streamer.update(s, true);
      for (const mesh of puddles(streamer.group)) {
        if (!(mesh instanceof InstancedMesh)) continue;
        for (let i = 0; i < mesh.count; i++) {
          mesh.getMatrixAt(i, matrix);
          const at = new Vector3().setFromMatrixPosition(matrix);
          const long = new Vector3().setFromMatrixColumn(matrix, 0).normalize();
          const { heading } = sampleRoad(road, at.z);
          expect(Math.abs(long.x * Math.sin(heading) + long.z * Math.cos(heading))).toBeGreaterThan(0.95);
          seen++;
        }
      }
    }
    expect(seen).toBeGreaterThan(5);
  });
});

describe('water says where it runs out (run 484)', () => {
  // The material believes this of every mesh it draws, and a mesh without it
  // reads whatever was last in the slot.
  it('a puddle thins to nothing at its rim, and a river never does', () => {
    const kinds = new Set<string>();
    for (let seed = 1; seed <= 12; seed++) {
      const road = generateRoad(seed, '2026-12-26');
      const streamer = new WorldStreamer(road, createPainterlyGlobals(), { foliageDensity: 1, castShadows: true });
      for (const s of [0, 300, 600]) {
        streamer.update(s, true);
        streamer.group.traverse((o) => {
          if (!(o instanceof InstancedMesh) || !/^(puddle|river)-/.test(o.name)) return;
          const puddle = o.name.startsWith('puddle-');
          kinds.add(puddle ? 'puddle' : 'river');
          const film = o.geometry.attributes.aFilm;
          expect(film.count).toBe(o.geometry.attributes.position.count);
          for (let i = 0; i < film.count; i++) {
            expect(film.getY(i)).toBe(puddle ? 1 : 0);
            expect(film.getX(i)).toBe(puddle && i % 3 !== 0 ? 0 : 1);
          }
        });
      }
    }
    expect([...kinds].sort()).toEqual(['puddle', 'river']);
    // Twelve roads built: about 2 s alone, over 5 on a busy machine.
  }, 20_000);
});
