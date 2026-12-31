import { InstancedMesh, Matrix4, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { createPainterlyGlobals } from '../painterly';
import { bloomPlace, bloomSpot, clearOfStops, rightOfHat, type RoadAt } from '../viewStaging';
import { ROAD_HALF_WIDTH } from '../world/WorldStreamer';
import { BLOOM_COLORS, BLOOM_MOST, BLOOM_SEC, bloomSize, Blooms } from './Blooms';

const sizeOf = (mesh: InstancedMesh, i: number): number => {
  const m = new Matrix4();
  mesh.getMatrixAt(i, m);
  return new Vector3().setFromMatrixScale(m).x;
};

describe('the lane flowers for a note played (run 532)', () => {
  it('stands beside the lane by turns, never in it', () => {
    for (let i = 0; i < 40; i++) {
      const { u, forward } = bloomPlace(i, 7);
      expect(Math.abs(u)).toBeGreaterThanOrEqual(ROAD_HALF_WIDTH);
      expect(Math.sign(u)).toBe(i % 2 === 0 ? -1 : 1);
      expect(forward).toBeGreaterThan(9);
      expect(forward).toBeLessThan(16);
    }
  });

  it('stands further out on a wide frame, a big clump furthest, and in the same order', () => {
    for (let i = 0; i < 40; i++) {
      const tall = bloomPlace(i, i % 20);
      const wide = bloomPlace(i, i % 20, true);
      // Measured: a clump whose near edge is past 2.9 m never goes behind the paper.
      expect(Math.abs(wide.u) - 0.45 * wide.size).toBeGreaterThan(2.9);
      expect(Math.abs(wide.u)).toBeLessThan(4.2);
      expect({ ...wide, u: 0 }).toEqual({ ...tall, u: 0 });
      expect(Math.sign(wide.u)).toBe(Math.sign(tall.u));
    }
  });

  it('stands taller for a higher note, and no taller than that', () => {
    const sizes = [0, 4, 7, 12, 19, 30].map((semitone) => bloomPlace(0, semitone).size);
    expect([...sizes].sort((a, b) => a - b)).toEqual(sizes);
    expect(sizes[4]).toBe(sizes[5]);
  });

  it('never opens among the people at a stop, nor between them and the camera', () => {
    const stops = [{ s: 100 }, { s: 180 }];
    for (let s = 80; s < 200; s += 0.5) {
      const at = clearOfStops(s, stops);
      expect(at).toBeGreaterThanOrEqual(s);
      for (const stop of stops) expect(at > stop.s - 8 && at < stop.s + 3).toBe(false);
      // Never sent so far on that it is lost to sight.
      expect(at - s).toBeLessThan(11.01);
    }
  });

  it('keeps to the left at a busk, where the right verge is behind his hat and the listeners', () => {
    for (const wide of [false, true]) {
      for (let from = 70; from < 120; from += 0.5) {
        for (let i = 0; i < 8; i++) {
          const right = (stops: { s: number; kind: string }[]) => {
            const { u, s } = bloomSpot(i, 7, wide, from, stops);
            // As far as a left clump was ever sent on, and still in the picture as it opens.
            expect(s - from).toBeLessThan(26);
            return u < 0 && s > 92 && s < 110;
          };
          expect(right([{ s: 100, kind: 'busk' }])).toBe(false);
          // Anywhere else both sides flower, by turns.
          expect(bloomSpot(i, 7, wide, from, [{ s: 100, kind: 'vista' }]).u < 0).toBe(i % 2 === 0);
          expect(bloomSpot(i, 7, wide, from, [], true).u).toBeGreaterThan(0);
        }
      }
    }
  });

  /** A road that bends by `bend` radians a metre; positive is to his left. */
  const curve = (bend: number, climb = 0): RoadAt => (s) => ({ x: (bend * s * s) / 2, y: climb * s, heading: Math.atan(bend * s) });

  it('stands out from behind his hat where the road bends left, and goes on the left where it cannot (run 610)', () => {
    const size = 1.3;
    const [right, straight, left, sharp] = [-0.01, 0, 0.008, 0.03].map((bend) => rightOfHat(9, size, curve(bend), 0.63, false));
    expect(right).toBeLessThan(straight);
    expect(straight).toBeLessThan(left);
    expect(left).toBeLessThan(sharp);
    // Where the lane goes down its foot is behind the hat from further off, so it stands further out.
    expect(rightOfHat(9, size, curve(0, -0.04), 0.63, false)).toBeGreaterThan(straight);
    const at = (bend: number) => bloomSpot(0, 7, false, 0, [], false, { roadAt: curve(bend), side: 0.63 });
    expect(at(0).u).toBeLessThan(-1.7);
    expect(at(0).u).toBeGreaterThan(-2.6);
    expect(at(0.045).u).toBeGreaterThan(0);
    const across = bloomSpot(0, 7, true, 0, [], false, { roadAt: curve(0), side: 1.2 });
    expect(across.u).toBeLessThan(-3.4);
    // Always on one verge or the other, wherever the lane goes.
    for (let bend = -0.03; bend <= 0.03; bend += 0.002) {
      expect(Math.abs(at(bend).u)).toBeGreaterThanOrEqual(ROAD_HALF_WIDTH);
      expect(Math.abs(at(bend).u)).toBeLessThanOrEqual(3.21);
    }
  });

  it('opens nothing on the right just past somebody met: it crossed behind his hat as he left (run 610)', () => {
    const stops = [{ s: 100, kind: 'encounter' }];
    for (const wide of [false, true]) {
      let onRight = 0;
      for (let from = 70; from < 110; from += 0.5) {
        const { u, s } = bloomSpot(0, 7, wide, from, stops);
        if (u > 0) continue;
        onRight++;
        expect(s > 92 && s < 109).toBe(false);
        expect(s - from).toBeLessThan(17);
      }
      expect(onRight).toBeGreaterThan(20);
    }
  });

  it('opens from nothing to full, with a small spring', () => {
    expect(bloomSize(0)).toBe(0);
    expect(bloomSize(0.0001)).toBeLessThan(0.02);
    expect(bloomSize(BLOOM_SEC)).toBe(1);
    const most = Math.max(...Array.from({ length: 50 }, (_, i) => bloomSize((i / 50) * BLOOM_SEC)));
    expect(most).toBeGreaterThan(1.02);
    expect(most).toBeLessThan(1.25);
  });

  it('draws nothing until a note is played, and reuses the oldest clump', () => {
    const blooms = new Blooms(createPainterlyGlobals());
    expect(blooms.mesh.visible).toBe(false);
    for (let i = 0; i < BLOOM_MOST + 3; i++) blooms.open(new Vector3(0, 0, i), 1, BLOOM_COLORS[i % 3]);
    expect(blooms.count).toBe(BLOOM_MOST);
    expect(blooms.mesh.count).toBe(BLOOM_MOST);
    const m = new Matrix4();
    blooms.mesh.getMatrixAt(2, m);
    expect(new Vector3().setFromMatrixPosition(m).z).toBe(BLOOM_MOST + 2);
    for (let i = 0; i < 60; i++) blooms.update(1 / 60);
    expect(sizeOf(blooms.mesh, 2)).toBeCloseTo(1);
    blooms.clear();
    expect(blooms.mesh.visible).toBe(false);
    blooms.dispose();
  });
});
