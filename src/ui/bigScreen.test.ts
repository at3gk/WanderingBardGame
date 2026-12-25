import { describe, expect, it } from 'vitest';
import { PAGE_EDGE, pageScaleOf } from './bigScreen';
import { hudChrome, menuPageLayout, practiceLayout } from './hudLayout';

describe('pages on a big screen (run 461)', () => {
  it('leaves every phone as it was, either way up', () => {
    for (const [w, h] of [[320, 568], [360, 740], [390, 844], [440, 956], [956, 440], [600, 700]]) {
      expect(pageScaleOf(w, h)).toBe(1);
    }
  });

  it('draws a tablet larger, the same either way up', () => {
    expect(pageScaleOf(1032, 1376)).toBeCloseTo(1.72);
    expect(pageScaleOf(1376, 1032)).toBe(pageScaleOf(1032, 1376));
    expect(pageScaleOf(744, 1133)).toBeCloseTo(1.24);
    expect(pageScaleOf(3840, 2160)).toBe(1.72);
  });

  it('survives a window that has no size yet', () => {
    expect(pageScaleOf(0, 0)).toBe(1);
    expect(pageScaleOf(Number.NaN, 700)).toBe(1);
  });

  it('gives the songbook and the practice staff most of a tablet held upright', () => {
    for (const [w, h] of [[744, 1133], [834, 1194], [1032, 1376], [800, 1280]]) {
      const scale = pageScaleOf(w, h);
      const width = w / scale;
      const height = h / scale;
      expect(Math.min(width, height)).toBeCloseTo(PAGE_EDGE);
      const chrome = hudChrome({ width, height });
      expect(menuPageLayout(chrome, 40, 'right').box.width / width).toBeGreaterThan(0.65);
      expect(practiceLayout(chrome, width, height, 3).staffWidth / width).toBeGreaterThan(0.65);
    }
  });
});
