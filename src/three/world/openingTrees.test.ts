import { describe, expect, it } from 'vitest';
import { openingTreeFit } from './WorldStreamer';

// A leg's first picture shows whole trees (M61, run 491). `tools/opening-frame.mjs`
// asks the same of the drawn frame.
describe('a tree in the opening picture', () => {
  it('is shrunk to stand under the top of the frame, whatever its size', () => {
    // A broadleaf is 5 m tall and a conifer 7.5; a sentinel is up to 2.2 times that.
    for (const height of [4, 5, 7.5, 11, 16.5]) {
      for (let distance = 6; distance < 120; distance += 3) {
        const fit = openingTreeFit(distance, 4, 0, height);
        // 0.164 a metre is the drawn frame's top edge, from an eye 2.28 m up.
        expect(height * fit).toBeLessThan(2.28 + distance * 0.164);
      }
    }
  });

  it('leaves alone a tree that already fits', () => {
    expect(openingTreeFit(40, 6, 0, 5)).toBe(1);
  });

  it('leaves alone a tree outside the frame, or behind', () => {
    expect(openingTreeFit(10, 30, 0, 16)).toBe(1);
    expect(openingTreeFit(-4, 5, 0, 16)).toBe(1);
  });

  it('leaves room for a tree that stands on a rise', () => {
    expect(openingTreeFit(24, 5, 1.5, 8)).toBeLessThan(openingTreeFit(24, 5, 0, 8));
  });

  it('leaves a tree out sooner than draw it as a bush on a stick', () => {
    expect(openingTreeFit(10, 4, 0, 16)).toBe(0);
    expect(openingTreeFit(20, 4, 6, 8)).toBe(0);
  });
});
