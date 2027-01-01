import { describe, expect, it } from 'vitest';
import { InstancedMesh, Matrix4, Mesh, Raycaster, Vector3 } from 'three';
import { generateRoad, sampleRoad, terrainHeight } from '../../core/road';
import { createPainterlyGlobals } from '../painterly';
import { Campfire } from '../scenes/Campfire';
import { campfireLayout } from '../scenes/campfireLayout';
import { WorldStreamer } from './WorldStreamer';

/** Run 641 (M227): green blades stood inside the ring of stones, in the picture every leg ends on. */
describe('the ground round the fire', () => {
  it('is bare out to the log, and has grass beyond it', () => {
    let meadow = 0;
    const inTheWay: string[] = [];
    for (let day = 1; day <= 8; day++) {
      const road = generateRoad(7, `2026-12-${String(day).padStart(2, '0')}`);
      const stop = road.stops.find(({ kind }) => kind === 'campfire')!;
      const at = sampleRoad(road, stop.s);
      const { fire, seat, props } = campfireLayout(stop.seed, at.heading);
      const world = new WorldStreamer(road, createPainterlyGlobals(), { ahead: 1, behind: 1 });
      world.update(stop.s);
      const m = new Matrix4();
      const p = new Vector3();
      world.group.traverse((o) => {
        if (!(o instanceof InstancedMesh)) return;
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, m);
          p.setFromMatrixPosition(m).applyMatrix4(o.matrixWorld);
          const x = p.x - at.x;
          const z = p.z - at.s;
          const toFire = Math.hypot(x - fire.x, z - fire.z);
          if (toFire > 8) continue;
          if (toFire < Math.hypot(seat.x - fire.x, seat.z - fire.z) + 0.5) inTheWay.push(`${o.name} by the fire, day ${day}`);
          for (const prop of props) {
            if (prop.kind !== 'pebble' && Math.hypot(x - prop.x, z - prop.z) < prop.footprint) inTheWay.push(`${o.name} in the ${prop.kind}, day ${day}`);
          }
          if (toFire < 6 && /^grass/.test(o.name)) meadow++;
        }
      });
      world.dispose();
    }
    expect(inTheWay).toEqual([]);
    expect(meadow).toBeGreaterThan(20);
  });

  it('lies under the firelight, not over it', () => {
    const down = new Vector3(0, -1, 0);
    let over = -Infinity;
    for (let day = 1; day <= 6; day++) {
      const road = generateRoad(7, `2026-12-${String(day).padStart(2, '0')}`);
      const stop = road.stops.find(({ kind }) => kind === 'campfire')!;
      const at = sampleRoad(road, stop.s);
      const globals = createPainterlyGlobals();
      const world = new WorldStreamer(road, globals, { ahead: 1, behind: 1, foliageDensity: 0.01 });
      world.update(stop.s);
      const ground: Mesh[] = [];
      world.group.updateMatrixWorld(true);
      world.group.traverse((o) => void (/^terrain-/.test(o.name) && ground.push(o as Mesh)));
      const camp = new Campfire(globals, stop.seed, {
        heading: at.heading,
        groundHeightAt: (x, z) => terrainHeight(road, at.x + x, at.s + z) - at.y,
      });
      camp.group.position.set(at.x, at.y, at.s);
      camp.group.updateMatrixWorld(true);
      const pool = camp.group.getObjectByName('campfire-glow') as Mesh;
      const p = pool.geometry.attributes.position;
      const lit = pool.geometry.attributes.aFalloff;
      const corner = new Vector3();
      const middle = new Vector3();
      for (let i = 0; i < p.count; i += 9) {
        if (lit.getX(i) < 0.02) continue;
        middle.set(0, 0, 0);
        for (let k = 0; k < 3; k++) middle.add(corner.fromBufferAttribute(p, i + k));
        middle.divideScalar(3).applyMatrix4(pool.matrixWorld);
        const hit = new Raycaster(corner.copy(middle).setY(middle.y + 50), down).intersectObjects(ground)[0];
        over = Math.max(over, hit.point.y - middle.y);
      }
      camp.dispose();
      world.dispose();
    }
    expect(over).toBeLessThan(-0.01);
  });
});
