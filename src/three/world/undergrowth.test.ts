import { describe, expect, it } from 'vitest';
import { fernGeometry, reedClumpGeometry } from './geometry';
import { BIOME_PALETTES } from './palette';
import { SCATTER_KINDS } from './WorldStreamer';

/** Run 559: in daylight a fern or a reed was a black speck on bright grass. */
const light = (hex: number): number =>
  0.2126 * ((hex >> 16) & 0xff) + 0.7152 * ((hex >> 8) & 0xff) + 0.0722 * (hex & 0xff);

describe('ferns and reeds', () => {
  it('are lit from above, whichever way a leaf was wound', () => {
    for (const g of [9, 13, 29, 37].map(fernGeometry).concat(reedClumpGeometry(21))) {
      const n = g.attributes.normal;
      for (let i = 0; i < n.count; i++) expect(n.getY(i)).toBeGreaterThan(0.6);
    }
  });

  it('are never the colour of the darkest shade', () => {
    for (const p of Object.values(BIOME_PALETTES)) for (const key of ['fern', 'reed', 'bankreed']) {
      const kind = SCATTER_KINDS.find((k) => k.key === key)!;
      for (const roll of [0, 0.5, 0.99]) {
        const of = light(kind.colorOf!(p, () => roll)) / light(p.grass);
        expect(of, key).toBeGreaterThan(0.5);
        expect(of, key).toBeLessThan(0.95);
      }
    }
  });
});
