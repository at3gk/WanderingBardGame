import { InstancedMesh, Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import { PASSER_RIGHT_M } from '../../core/passerBy';
import { biomeAt, generateRoad, sampleRoad, type DailyRoad } from '../../core/road';
import { createPainterlyGlobals } from '../painterly';
import { BRIDGE_FROM_STOP_M, BRIDGE_HALF_M, BRIDGE_HALF_WIDTH_M, bridgeAt, laneRoom, onPlanks, riverHeard, riverSideAt } from './bridge';
import { MEETING_BEARING } from '../roadStaging';
import { CHUNK_LENGTH, WorldStreamer } from './WorldStreamer';

const roads = Array.from({ length: 200 }, (_, i) => generateRoad(i * 7919 + 3, '2026-12-29'));

/** Every vertex of the named meshes near the bridge, as metres along from it, across the lane, and up from the lane. */
function near(world: WorldStreamer, road: DailyRoad, at: number, name: string): { off: number; u: number; up: number }[] {
  const out: { off: number; u: number; up: number }[] = [];
  world.group.traverse((o) => {
    if (!(o instanceof Mesh) || !o.name.startsWith(name)) return;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i) + o.position.x, p.getY(i) + o.position.y, p.getZ(i) + o.position.z];
      if (Math.abs(z - at) > 40) continue;
      const lane = sampleRoad(road, z);
      out.push({ off: z - at, u: (x - lane.x) * Math.cos(lane.heading), up: y - lane.y });
    }
  });
  return out;
}

describe('where the river goes under the lane (M125)', () => {
  it('is on nearly every road with a riverside, and only there, clear of every stop', () => {
    const wet = roads.filter((road) => road.bands.some((band) => band.biomeId === 'riverside'));
    const crossed = wet.filter((road) => bridgeAt(road) !== null);
    expect(crossed.length / wet.length).toBeGreaterThan(0.9);
    for (const road of roads) {
      const at = bridgeAt(road);
      if (at === null) continue;
      expect(road.bands.find((band) => at >= band.startS && at < band.endS)?.biomeId).toBe('riverside');
      for (const stop of road.stops) expect(Math.abs(stop.s - at)).toBeGreaterThanOrEqual(BRIDGE_FROM_STOP_M);
    }
  });

  it('is where the river is loudest, and it is heard only where there is one', () => {
    for (let off = 0; off < 80; off++) expect(riverHeard(1, off + 1)).toBeLessThanOrEqual(riverHeard(1, off));
    expect(riverHeard(1, 0)).toBe(1);
    expect(riverHeard(1, Infinity)).toBeLessThan(0.5);
    expect(riverHeard(0, 0)).toBe(0);
    expect(onPlanks(-BRIDGE_HALF_M) && onPlanks(BRIDGE_HALF_M)).toBe(true);
    expect(onPlanks(BRIDGE_HALF_M + 0.1)).toBe(false);
  });

  it('has room between its rails for somebody passing', () => {
    expect(laneRoom(0)).toBeLessThan(BRIDGE_HALF_WIDTH_M);
    expect(laneRoom(0) - 0.3).toBeGreaterThanOrEqual(PASSER_RIGHT_M);
    expect(laneRoom(20)).toBeGreaterThan(4);
  });

  it('stands over water, with no ground through its planks and no hole at its ends', () => {
    for (const road of roads.filter((each) => bridgeAt(each) !== null).slice(0, 12)) {
      const at = bridgeAt(road) as number;
      const world = new WorldStreamer(road, createPainterlyGlobals(), { ahead: 1, behind: 1, foliageDensity: 0 });
      world.update(at);
      const bridges: InstancedMesh[] = [];
      world.group.traverse((o) => void (o.name.startsWith('bridge-') && bridges.push(o as InstancedMesh)));
      expect(bridges).toHaveLength(1);
      expect(bridges[0].name).toBe(`bridge-${Math.floor(at / CHUNK_LENGTH)}`);

      const ground = near(world, road, at, 'terrain-').filter(({ u }) => Math.abs(u) < BRIDGE_HALF_WIDTH_M);
      for (const { off, up } of ground) {
        expect(up).toBeLessThan(0.03);
        if (Math.abs(off) > BRIDGE_HALF_M - 0.4) expect(up).toBeGreaterThan(-0.12);
      }
      expect(Math.min(...ground.map(({ up }) => up))).toBeLessThan(-2);

      const water = near(world, road, at, 'river-').filter(({ off }) => Math.abs(off) < 5);
      expect(Math.max(...water.map(({ u }) => u))).toBeGreaterThan(5);
      expect(Math.min(...water.map(({ u }) => u))).toBeLessThan(-5);
      for (const { up } of water) expect(up).toBeLessThan(-0.7);
      world.dispose();
    }
  }, 60_000);
});

describe('the side the river keeps to (M133)', () => {
  it('is behind whoever is met on its land, once a road', () => {
    // Bearings run to his left, so his right, where the picture turns, is below zero.
    expect(Math.max(...MEETING_BEARING)).toBeLessThan(0);
    let met = 0;
    let behind = 0;
    for (const road of roads) {
      const at = bridgeAt(road);
      const wet = road.stops.filter((s) => ['encounter', 'crossroads'].includes(s.kind) && biomeAt(road, s.s) === 'riverside');
      if (wet.length === 0) continue;
      const sides = wet.map((s) => riverSideAt(road) * (at !== null && s.s > at ? -1 : 1));
      expect(sides).toContain(-1);
      met += sides.length;
      behind += sides.filter((side) => side < 0).length;
    }
    expect(met).toBeGreaterThan(40);
    // The rest have a meeting each side of the bridge, where the river must change over.
    expect(behind / met).toBeGreaterThan(0.8);
  });

  it('is chance where nobody is met there', () => {
    const sides = roads
      .filter((road) => !road.stops.some((s) => ['encounter', 'crossroads'].includes(s.kind) && biomeAt(road, s.s) === 'riverside'))
      .map((road) => riverSideAt(road));
    expect(new Set(sides).size).toBe(2);
  });
});
