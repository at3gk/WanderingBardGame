import { describe, expect, it } from 'vitest';
import { DOOR_PICTURES } from './doorMarks';
import { TUNE_PICTURES } from './tuneMarks';

describe('the pictures beside the rows that are not tunes (M79)', () => {
  it('are all different, and none is a tune', () => {
    const drawn = [...Object.values(DOOR_PICTURES), ...Object.values(TUNE_PICTURES)].map((p) => JSON.stringify(p));
    expect(new Set(drawn).size).toBe(drawn.length);
  });

  it('draws a staff with five lines, in a game about reading one', () => {
    expect(DOOR_PICTURES.practise[0][0].match(/M/g)).toHaveLength(5);
  });
});
