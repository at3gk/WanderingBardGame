import { describe, expect, it } from 'vitest';
import { matterId } from '../render/surfaces';
import { treeGeometry } from './geometry';
import { TREE_VARIANTS, treeSeed } from './WorldStreamer';

/** Run 474: the willow was a bucket. These are the things that make it a tree. */
describe('the willow', () => {
  const variants = Array.from({ length: TREE_VARIANTS }, (_, v) =>
    treeGeometry('willow', { trunkColor: 0x746459, canopyColor: 0x436248, seed: treeSeed('willow', v) }));

  it('hangs in points of many lengths, clear of the ground, with the trunk showing below', () => {
    for (const g of variants) {
      const p = g.attributes.position;
      const sway = g.attributes.aSway;
      const tips = new Set<number>();
      let lowest = Infinity;
      let reach = 0;
      let top = 0;
      for (let i = 0; i < p.count; i++) {
        top = Math.max(top, p.getY(i));
        if (sway.getX(i) < 0.1) continue; // trunk
        reach = Math.max(reach, Math.hypot(p.getX(i), p.getZ(i)));
        lowest = Math.min(lowest, p.getY(i));
        if (p.getY(i) < 1.7) tips.add(Math.round(p.getY(i) * 10));
      }
      expect(lowest).toBeGreaterThan(0.15);
      expect(lowest).toBeLessThan(1.2);
      expect(tips.size).toBeGreaterThan(4);
      // As wide as it is tall, near enough, and never out over the wheel ruts.
      expect((reach * 2) / top).toBeGreaterThan(0.85);
      expect(reach).toBeLessThan(2.45);
    }
  });

  it('is lit as one soft curtain, lighter at the ends, not as dark blades (run 552)', () => {
    for (const g of variants) {
      const { position: p, normal: n, color: c, aMatter: m } = g.attributes;
      const light = { high: [] as number[], low: [] as number[] };
      for (let i = 0; i < p.count; i++) {
        if (m.getX(i) !== matterId('frond')) continue;
        // No strand turns its face to the ground, whichever way it hangs.
        expect(n.getY(i)).toBeGreaterThan(0.2);
        if (p.getY(i) < 1.4) light.low.push(c.getY(i));
        else if (p.getY(i) > 3) light.high.push(c.getY(i));
      }
      const mean = (v: number[]): number => v.reduce((a, b) => a + b, 0) / v.length;
      expect(mean(light.low)).toBeGreaterThan(mean(light.high) * 1.15);
    }
  });

  it('stays a cheap thing to draw', () => {
    for (const g of variants) expect(g.attributes.position.count / 3).toBeLessThan(420);
  });
});
