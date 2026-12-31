import { describe, expect, it } from 'vitest';
import { Box3, Mesh, Vector3, type Object3D, type ShaderMaterial } from 'three';
import { createPainterlyGlobals } from '../painterly';
import { Kingfisher, Nightingale, Owl } from './Birds';
import { PERCH_M, roundPart } from './creatureParts';

describe('the small birds (run 486)', () => {
  for (const Bird of [Owl, Nightingale, Kingfisher]) {
    it(`${Bird.name} sits on its post, big enough to know, and leaves the post behind`, () => {
      const bird = new Bird(createPainterlyGlobals(), 5);
      bird.update(0.1);
      // What is seen: its wings and the owl's fan are put away.
      const box = new Box3();
      bird.group.updateMatrixWorld(true);
      bird.group.traverseVisible((o) => { if (o instanceof Mesh) box.union(new Box3().setFromObject(o)); });
      expect(Math.abs(box.min.y - PERCH_M)).toBeLessThan(0.05);
      expect(box.max.y - box.min.y).toBeGreaterThan(0.55);
      let inside = false;
      bird.group.traverse((o) => (inside ||= o === bird.perch));
      expect(inside).toBe(false);
      // The post has the bird's own light: without it, a black bar on sunlit grass (run 606).
      bird.perch.traverse((o) => { if (o instanceof Mesh) expect((o.material as ShaderMaterial).uniforms.uFill.value).toBeGreaterThan(1); });
      bird.dispose();
    });

    it(`${Bird.name} has wings in the air and none on the post (run 520)`, () => {
      const bird = new Bird(createPainterlyGlobals(), 5);
      const wings: Object3D[] = [];
      bird.group.traverse((o) => { if (o.name === 'wing') wings.push(o); });
      expect(wings).toHaveLength(2);
      bird.update(0.1);
      expect(wings.some((w) => w.visible)).toBe(false);
      bird.leaving = true;
      const tips: number[] = [];
      for (let i = 0; i < 60; i++) {
        bird.update(1 / 60);
        bird.group.updateMatrixWorld(true);
        if (i > 20) tips.push(new Box3().setFromObject(wings[1]).getCenter(new Vector3()).y);
      }
      expect(wings.every((w) => w.visible)).toBe(true);
      // They beat: up past the shoulder and down past it.
      expect(Math.max(...tips) - Math.min(...tips)).toBeGreaterThan(0.2);
      // Both the same way at once, or it rolls.
      const [a, b] = wings.map((w) => new Box3().setFromObject(w));
      expect(Math.abs(a.max.y - b.max.y)).toBeLessThan(0.02);
      // Met again another day, it sits.
      bird.leaving = false;
      bird.update(1 / 60);
      expect(wings.some((w) => w.visible)).toBe(false);
      bird.group.updateMatrixWorld(true);
      bird.dispose();
    });
  }

  it('the nightingale opens its bill for its own note, not for the player\'s (run 521)', () => {
    const bird = new Nightingale(createPainterlyGlobals(), 5);
    const gape = (): number => bird['lower'].rotation.x - bird['upper'].rotation.x;
    bird.update(0.02);
    expect(gape()).toBeCloseTo(0);
    bird.heard.note();
    bird.update(0.02);
    expect(gape()).toBeCloseTo(0);
    bird.heard.sing();
    bird.update(0.02);
    expect(gape()).toBeGreaterThan(0.6);
    for (let i = 0; i < 120; i++) bird.update(1 / 60);
    expect(gape()).toBeLessThan(0.05);
    bird.dispose();
  });

  it('a round part shows its outside', () => {
    const { position, normal } = roundPart([[0, 1], [1, 2], [2, 1]]).attributes;
    for (let i = 0; i < position.count; i++) {
      const out = position.getX(i) * normal.getX(i) + (position.getY(i) - 1) * normal.getY(i) + position.getZ(i) * normal.getZ(i);
      expect(out).toBeGreaterThan(0);
    }
  });
});
