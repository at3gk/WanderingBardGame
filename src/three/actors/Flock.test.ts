import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { createPainterlyGlobals } from '../painterly';
import { Flock } from './Flock';

const flock = () => new Flock(createPainterlyGlobals(), 4);
const up = new Vector3(0, 5, 15);
const grass = new Vector3(2, 0, 8);

describe('a flock overhead (M238)', () => {
  it('is overhead from the first bird until they have flown on', () => {
    const birds = flock();
    expect(birds.isOverhead).toBe(false);
    birds.send(grass, up);
    birds.update(5);
    expect(birds.isOverhead).toBe(true);
    birds.leave(new Vector3(0, 0.3, 1));
    birds.update(1.5);
    expect(birds.isOverhead).toBe(true);
    birds.update(1.5);
    expect(birds.isOverhead).toBe(false);
  });

  it('does not count the few that answer a line on the walk', () => {
    const birds = flock();
    birds.scatter([{ from: grass, to: up }], new Vector3(0, 0, 1));
    expect(birds.isOverhead).toBe(false);
  });
});
