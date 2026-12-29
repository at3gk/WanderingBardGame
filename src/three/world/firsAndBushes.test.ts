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

  it('shows a bush leaf by leaf: its leaves are of many tones, and brighter than the lump behind them (run 567)', () => {
    for (const g of bushes) {
      const c = g.attributes.color;
      const tones = Array.from({ length: c.count }, (_, i) => c.getX(i)).sort((a, b) => a - b);
      const at = (f: number): number => tones[Math.floor(f * (tones.length - 1))];
      expect(at(0.9) / at(0.1)).toBeGreaterThan(1.6);
      // Room above: a leaf at the very top of the scale can't be told from the next.
      expect(tones.filter((v) => v > 0.98).length / tones.length).toBeLessThan(0.1);
    }
  });

  it('stay cheap to draw: there are many of both', () => {
    for (const g of firs) expect(g.attributes.position.count / 3).toBeLessThan(120);
    for (const g of bushes) expect(g.attributes.position.count / 3).toBeLessThan(230);
  });
});
