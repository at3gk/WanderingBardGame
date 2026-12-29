import { describe, expect, it } from 'vitest';
import { NAME_AFTER_HITS, TuneName } from './tuneName';

describe('the walk says which tune it plays (run 561)', () => {
  it('names a tune after a stop as its staff comes back, played or not', () => {
    const name = new TuneName();
    name.begin('mary', false);
    expect(name.ready(0, false, true)).toBe(false);
    expect(name.ready(0, true, true)).toBe(true);
  });

  it('lets the first tune of a visit be heard first', () => {
    const name = new TuneName();
    name.begin('mary', true);
    expect(name.ready(NAME_AFTER_HITS - 1, true, true)).toBe(false);
    expect(name.ready(NAME_AFTER_HITS, true, true)).toBe(true);
  });

  it('waits for another line to go', () => {
    const name = new TuneName();
    name.begin('mary', false);
    expect(name.ready(9, true, false)).toBe(false);
    expect(name.ready(9, true, true)).toBe(true);
  });

  it('says a tune once, and never the same one twice running', () => {
    const name = new TuneName();
    name.begin('mary', false);
    name.said('mary');
    expect(name.ready(9, true, true)).toBe(false);
    name.begin('mary', false);
    expect(name.ready(9, true, true)).toBe(false);
    name.begin('twinkle', false);
    expect(name.ready(9, true, true)).toBe(true);
    name.said('hush');
    name.begin('mary', false);
    expect(name.ready(9, true, true)).toBe(true);
  });

  it('says nothing for a tune that broke off, and tries again when it comes back', () => {
    const name = new TuneName();
    name.begin('mary', true);
    name.drop();
    expect(name.ready(9, true, true)).toBe(false);
    name.begin('mary', false);
    expect(name.ready(0, true, true)).toBe(true);
  });
});
