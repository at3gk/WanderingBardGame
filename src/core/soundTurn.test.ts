import { describe, expect, it } from 'vitest';
import { Turn } from './soundTurn';

describe('whose turn it is to be heard', () => {
  it('asks once, however many touches there are, and gives it back once', () => {
    const told: boolean[] = [];
    const turn = new Turn({ take: (on) => told.push(on) });
    turn.want(false);
    turn.want(true);
    turn.want(true);
    turn.want(false);
    turn.want(false);
    turn.want(true);
    expect(told).toEqual([true, false, true]);
  });

  it('is nothing at all in a browser, and a phone that refuses stops nothing', () => {
    expect(() => new Turn(undefined).want(true)).not.toThrow();
    const cross = new Turn({ take: () => { throw new Error('no'); } });
    expect(() => cross.want(true)).not.toThrow();
  });
});
