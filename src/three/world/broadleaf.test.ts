import { describe, expect, it } from 'vitest';
import { matterId } from '../render/surfaces';
import { treeGeometry } from './geometry';
import { TREE_VARIANTS, treeSeed } from './WorldStreamer';

/** Run 555: the oak overhead was a dark cut block. These are what make it leaves. */
describe('the broadleaf', () => {
  const variants = Array.from({ length: TREE_VARIANTS }, (_, v) =>
    treeGeometry('broadleaf', { trunkColor: 0x746459, canopyColor: 0x436248, seed: treeSeed('broadleaf', v) }));

  it('turns no leaf to the ground, so from below it is not a slab', () => {
    for (const g of variants) {
      const { normal: n, aMatter: m } = g.attributes;
      for (let i = 0; i < n.count; i++) if (m.getX(i) === matterId('canopy')) expect(n.getY(i)).toBeGreaterThan(0.15);
    }
  });

  it('keeps its darkest leaf well off black', () => {
    for (const g of variants) {
      const { color: c, aMatter: m } = g.attributes;
      for (let i = 0; i < c.count; i++) if (m.getX(i) === matterId('canopy')) expect(c.getY(i)).toBeGreaterThan(0.1);
    }
  });

  it('stays a cheap thing to draw', () => {
    for (const g of variants) expect(g.attributes.position.count / 3).toBeLessThan(430);
  });
});
