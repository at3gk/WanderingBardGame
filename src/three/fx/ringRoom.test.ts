import { describe, expect, it } from 'vitest';
import { flatStaff, ringSizeM } from './SongNotes';
import { hudChrome, roomByMarks } from '../../ui/hudLayout';
import { pageScaleOf } from '../../ui/bigScreen';

const STEP_M = 0.082;
const SCREENS = [
  [360, 640], [360, 740], [360, 800], [390, 844], [412, 915], [430, 932], [600, 960], [768, 1024], [740, 360], [844, 390], [1180, 820],
] as const;

/** Where a waiting note on `step` stands and what is round it, in the sheet's pixels. */
function waiting(w: number, h: number, bottom: number, step: number) {
  const scale = pageScaleOf(w, h);
  const [width, height] = [w / scale, h / scale];
  const f = flatStaff(w / h, 60)!;
  const pxPerM = (height * f.stepShare) / STEP_M;
  const x = width / 2 + f.barX * pxPerM;
  const y = height / 2 - (f.middleY + (step - 6) * STEP_M) * pxPerM;
  const chrome = hudChrome({ width, height, insets: { bottom } });
  const room = roomByMarks(chrome, x, y);
  return { room, ring: (ringSizeM(room / pxPerM) / 2) * 0.94 * pxPerM, y, stepPx: height * f.stepShare, chrome };
}

describe('the rings round a waiting note (M157)', () => {
  it('keep off every button, from the lowest note either book writes', () => {
    for (const [w, h] of SCREENS) {
      for (const bottom of [0, 24, 34]) {
        for (let step = -2; step <= 12; step++) {
          const { ring, room } = waiting(w, h, bottom, step);
          expect(ring, `${w}x${h}+${bottom} step ${step}`).toBeLessThanOrEqual(room + 0.01);
        }
      }
    }
  });

  it('are whole for the first note of the game, on every phone from 360x740', () => {
    for (const [w, h] of SCREENS.filter(([, h]) => h >= 740)) {
      const { ring, stepPx } = waiting(w, h, 24, 2);
      expect(ring / stepPx, `${w}x${h}`).toBeGreaterThan(4.9);
    }
  });

  it('and a middle C passes over the row, never under a button', () => {
    for (const [w, h] of SCREENS.filter(([w, h]) => h >= 740 && w < h)) {
      const { y, stepPx, chrome } = waiting(w, h, 24, 0);
      expect(y + stepPx, `${w}x${h}`).toBeLessThanOrEqual(chrome.sound.top);
    }
  });
});
