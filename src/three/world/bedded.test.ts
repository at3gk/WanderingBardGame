import { DoubleSide, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { generateRoad, sampleRoad } from '../../core/road';
import { createPainterlyGlobals } from '../painterly';
import { CHUNK_LENGTH, WorldStreamer } from './WorldStreamer';

/**
 * M187, run 608: how far the underside of each fallen log stands off the ground as drawn,
 * at the worst place along it, in metres. Rays go down onto the ground's own triangles.
 */
function clearances(kind: string, seeds: number[]): number[] {
  const out: number[] = [];
  const plain = new MeshBasicMaterial({ side: DoubleSide });
  const matrix = new Matrix4();
  const ray = new Raycaster();
  const down = new Vector3(0, -1, 0);
  for (const seed of seeds) {
    const road = generateRoad(seed, '2026-12-31');
    const world = new WorldStreamer(road, createPainterlyGlobals(), { ahead: 1, behind: 1 });
    for (let s = CHUNK_LENGTH * 1.5; s < road.lengthM; s += CHUNK_LENGTH * 3) {
      world.update(s, true);
      world.group.updateMatrixWorld(true);
      const ground: Mesh[] = [];
      const lying: InstancedMesh[] = [];
      world.group.traverse((o) => {
        if (o.name.startsWith('terrain-')) {
          const bare = new Mesh((o as Mesh).geometry, plain);
          bare.matrixWorld.copy(o.matrixWorld);
          ground.push(bare);
        }
        if (o.name.startsWith(`${kind}-`)) lying.push(o as InstancedMesh);
      });
      for (const mesh of lying) {
        const p = mesh.geometry.attributes.position;
        const xs = Array.from({ length: p.count }, (_, i) => p.getX(i));
        const [from, to] = [Math.min(...xs), Math.max(...xs)];
        for (let i = 0; i < mesh.count; i++) {
          mesh.getMatrixAt(i, matrix);
          matrix.premultiply(mesh.matrixWorld);
          let worst = -Infinity;
          for (let k = 0; k <= 6; k++) {
            const at = new Vector3(from + ((to - from) * k) / 6, 0, 0).applyMatrix4(matrix);
            ray.set(new Vector3(at.x, at.y + 20, at.z), down);
            const hit = ray.intersectObjects(ground, false)[0];
            if (hit) worst = Math.max(worst, at.y - hit.point.y);
          }
          const lane = sampleRoad(road, matrix.elements[14]).x;
          // Farther off the ground is drawn in coarse strips, and nobody sees under a log.
          if (worst > -Infinity && Math.abs(matrix.elements[12] - lane) < 30) out.push(worst);
        }
      }
    }
    world.dispose();
  }
  return out;
}

describe('what lies on the ground', () => {
  it('fallen logs touch it from end to end', () => {
    const logs = clearances('log', [3, 7922, 15841, 23760, 31679, 39598]);
    logs.sort((a, b) => a - b);
    const at = (q: number) => logs[Math.floor(q * (logs.length - 1))];
    expect(logs.length).toBeGreaterThan(40);
    // Before: 14 cm at one in twenty, 92 cm at the worst.
    expect(at(0.95)).toBeLessThan(-0.05);
    expect(at(1)).toBeLessThan(0.05);
    // And not swallowed: a log is about half a metre through.
    expect(at(0.02)).toBeGreaterThan(-0.22);
  }, 60_000);
});
