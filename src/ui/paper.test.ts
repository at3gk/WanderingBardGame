import { describe, expect, it } from 'vitest';
import { BUTTON_WORDS, PAGE_EMBER, PAGE_INK, PAGE_INK_QUIET, PAGE_RULE, paperOutside, skyInk } from './paper';

const lin = (v: number) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
const lum = ([r, g, b]: number[]) => 0.2126 * lin(r!) + 0.7152 * lin(g!) + 0.0722 * lin(b!);
const channels = (css: string) => css.match(/\d+/g)!.map(Number);
const INK = [1, 3, 5].map((i) => parseInt(PAGE_INK.slice(i, i + 2), 16));

describe('paperOutside', () => {
  it('keeps the ink readable under any sky', () => {
    for (let r = 0; r <= 1; r += 0.25)
      for (let g = 0; g <= 1; g += 0.25)
        for (let b = 0; b <= 1; b += 0.25) {
          const ratio = (lum(channels(paperOutside(r, g, b))) + 0.05) / (lum(INK) + 0.05);
          expect(ratio, `${r} ${g} ${b}`).toBeGreaterThan(6);
        }
  });

  it("keeps every ink on tonight's page readable, at the hour the paper is darkest", () => {
    const night = Math.min(
      ...[0, 0.5, 1].flatMap((r) => [0, 0.5, 1].flatMap((g) => [0, 0.5, 1].map((b) => lum(channels(paperOutside(r, g, b)))))),
    );
    const hours = Array.from({ length: 101 }, (_, i) => i / 100);
    const quiet = [1, 3, 5].map((i) => parseInt(PAGE_INK_QUIET.slice(i, i + 2), 16));
    for (const ink of [quiet, ...hours.map((h) => channels(skyInk(h)))]) {
      expect((night + 0.05) / (lum(ink) + 0.05), String(ink)).toBeGreaterThan(4.5);
    }
  });

  it('shows the place asked for and the staff on the darkest paper, and the name on the ember', () => {
    const night = lum(channels(paperOutside(0, 0, 0)));
    const of = (hex: string) => lum([1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)));
    for (const mark of [PAGE_EMBER, PAGE_RULE]) expect((night + 0.05) / (of(mark) + 0.05), mark).toBeGreaterThan(3);
    expect((of(BUTTON_WORDS) + 0.05) / (of(PAGE_EMBER) + 0.05)).toBeGreaterThan(4.5);
  });

  it('is dimmer at night than at noon', () => {
    expect(lum(channels(paperOutside(0.08, 0.1, 0.2)))).toBeLessThan(lum(channels(paperOutside(0.7, 0.8, 0.9))) * 0.8);
  });

  it('survives a sky that is not a number', () => {
    expect(paperOutside(NaN, NaN, NaN)).not.toContain('NaN');
  });
});
