import { describe, expect, it } from 'vitest';
import type { BufferGeometry } from 'three';
import { bloomGeometry, flowerGeometry, pebbleGeometry } from './geometry';
import { BIOME_PALETTES } from './palette';
import { PEBBLE_SEEDS, SCATTER_KINDS } from './WorldStreamer';

/**
 * M171, run 595: near-black edges on the stones and stalks at the bard's feet. The sun is low
 * and shines toward the camera, so what leans to the camera must borrow the ground's light.
 */
const leastUp = (g: BufferGeometry): number => {
  const n = g.attributes.normal;
  return Math.min(...Array.from({ length: n.count }, (_, i) => n.getY(i)));
};

describe('stones and flowers on the lane', () => {
  it('are lit as the ground is', () => {
    for (const seed of PEBBLE_SEEDS) expect(leastUp(pebbleGeometry(seed))).toBeGreaterThan(0.95);
    expect(leastUp(flowerGeometry(13))).toBeGreaterThan(0.85);
    expect(leastUp(bloomGeometry())).toBeGreaterThan(0.8);
  });

  it('are drawn with a material that heeds those normals', () => {
    for (const key of ['roadstone', 'flower']) expect(SCATTER_KINDS.find((k) => k.key === key)!.material, key).toBe('foliage');
  });

  it('are bedded: a stone\'s edge is under the ground', () => {
    for (const seed of PEBBLE_SEEDS) {
      const p = pebbleGeometry(seed).attributes.position;
      const ys = Array.from({ length: p.count }, (_, i) => p.getY(i));
      expect(Math.min(...ys)).toBeLessThan(0);
      // Six triangles a stone and no underside: two corners in three lie on the edge.
      expect(ys.filter((y) => y < 0).length).toBe((p.count * 2) / 3);
    }
  });

  it('have green stalks under any petal colour', () => {
    const c = flowerGeometry(13).attributes.color;
    const [r, g, b] = [c.getX(0), c.getY(0), c.getZ(0)];
    const linear = (v: number): number => (v / 255) ** 2.2;
    for (const p of Object.values(BIOME_PALETTES)) for (const hex of [p.accent, p.accentAlt]) {
      const red = r * linear(hex >> 16), green = g * linear((hex >> 8) & 0xff), blue = b * linear(hex & 0xff);
      expect(green).toBeGreaterThan(0.6 * red);
      expect(green).toBeGreaterThan(blue);
      expect(green, hex.toString(16)).toBeGreaterThan(0.1);
    }
  });
});
