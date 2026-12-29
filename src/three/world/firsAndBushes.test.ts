import { describe, expect, it } from 'vitest';
import { matterId } from '../render/surfaces';
import { shrubGeometry, treeGeometry } from './geometry';
import { SHRUB_SEEDS, TREE_VARIANTS, treeSeed } from './WorldStreamer';

/** Run 558: beside leafy oaks, a bush was a dark flat hexagon and a fir three flat triangles. */
const firs = Array.from({ length: TREE_VARIANTS }, (_, v) =>
  treeGeometry('conifer', { trunkColor: 0x746459, canopyColor: 0x436248, seed: treeSeed('conifer', v) }));
const bushes = SHRUB_SEEDS.map((seed) => shrubGeometry(seed));

describe('the fir and the bush', () => {
  it('turn no leaf to the ground', () => {
    for (const g of [...firs, ...bushes]) {
      const { normal: n, aMatter: m } = g.attributes;
      for (let i = 0; i < n.count; i++) if (m.getX(i) === matterId('canopy')) expect(n.getY(i)).toBeGreaterThan(0.15);
    }
  });

  it('gives a fir a ragged hem: its lowest skirt reaches out to tips, not to a rim', () => {
    for (const g of firs) {
      const { position: p, aMatter: m } = g.attributes;
      const reach: number[] = [];
      for (let i = 0; i < 9 * 6; i++) {
        const at = i + p.count - 3 * 2 * (3 * 9 + 3 * 7);
        expect(m.getX(at)).toBe(matterId('canopy'));
        reach.push(Math.hypot(p.getX(at), p.getZ(at)));
      }
      const out = reach.filter((r) => r > 0.5);
      expect(Math.max(...out) / Math.min(...out)).toBeGreaterThan(1.5);
    }
  });

  it('stay cheap to draw: there are many of both', () => {
    for (const g of firs) expect(g.attributes.position.count / 3).toBeLessThan(120);
    for (const g of bushes) expect(g.attributes.position.count / 3).toBeLessThan(230);
  });
});
