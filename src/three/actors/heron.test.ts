/**
 * The standing heron's shape, pinned (task 318): what makes it read as a
 * heron and not a post is that it is tall, mostly legs and neck, and stands
 * side-on with the bill out level — measured off the built group, not the
 * constants, so a retune has to keep the silhouette.
 */
import { Box3, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { Heron } from './Birds';
import { createPainterlyGlobals } from '../painterly';

function bounds(heading: number): Box3 {
  const heron = new Heron(createPainterlyGlobals(), 7);
  heron.setHeading(heading);
  heron.update(0);
  heron.group.updateMatrixWorld(true);
  return new Box3().setFromObject(heron.group);
}

describe('Heron', () => {
  it('stands about knee-to-hip high on a person: tall for a bird, under a metre', () => {
    const size = bounds(0).getSize(new Vector3());
    expect(size.y).toBeGreaterThan(0.8);
    expect(size.y).toBeLessThan(1.05);
  });

  it('stands side-on to what it faces: its length runs across the line of sight', () => {
    // Facing +z (heading 0), a side-on bird is long in x and thin in z.
    const size = bounds(0).getSize(new Vector3());
    expect(size.x).toBeGreaterThan(size.z * 2);
  });

  it('is footed on the ground, not floating or sunk', () => {
    expect(Math.abs(bounds(0).min.y)).toBeLessThan(0.02);
  });
});
