import { describe, expect, it } from 'vitest';
import { Box3 } from 'three';
import { createPainterlyGlobals } from '../painterly';
import { Kingfisher, Nightingale, Owl } from './Birds';
import { PERCH_M } from './creatureParts';

describe('the small birds (run 486)', () => {
  for (const Bird of [Owl, Nightingale, Kingfisher]) {
    it(`${Bird.name} sits on its post, big enough to know, and leaves the post behind`, () => {
      const bird = new Bird(createPainterlyGlobals(), 5);
      bird.update(0.1);
      const box = new Box3().setFromObject(bird.group);
      expect(Math.abs(box.min.y - PERCH_M)).toBeLessThan(0.05);
      expect(box.max.y - box.min.y).toBeGreaterThan(0.55);
      let inside = false;
      bird.group.traverse((o) => (inside ||= o === bird.perch));
      expect(inside).toBe(false);
      bird.dispose();
    });
  }
});
