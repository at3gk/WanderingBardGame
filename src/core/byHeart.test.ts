import { describe, expect, it } from 'vitest';
import { byHeartTune, HEARD_ROADS, LeavingInk, NOTES_A_STEP } from './byHeart';

const yes = () => true;
const play = (ink: LeavingInk, notes: number) => {
  for (let i = 0; i < notes; i++) ink.found(true);
};

describe('byHeartTune', () => {
  const roads = { mary: HEARD_ROADS, ode: HEARD_ROADS + 2, buns: HEARD_ROADS - 1 };

  it('asks for the chosen tune, whatever is known of it', () => {
    expect(byHeartTune('row', ['mary'], {}, () => false, ['row'])).toBe('row');
  });

  it("asks for today's most walked tune, when every place in it is easy", () => {
    expect(byHeartTune(null, ['mary', 'ode', 'buns'], roads, yes)).toBe('ode');
    expect(byHeartTune(null, ['mary', 'ode'], roads, (id) => id !== 'ode')).toBe('mary');
    expect(byHeartTune(null, ['mary', 'ode'], roads, () => false)).toBeNull();
    expect(byHeartTune(null, ['buns', 'new'], roads, yes)).toBeNull();
  });

  it('asks for another than the last few, or for none', () => {
    expect(byHeartTune(null, ['mary', 'ode'], roads, yes, ['ode'])).toBe('mary');
    expect(byHeartTune(null, ['mary', 'ode'], roads, yes, ['ode', 'mary'])).toBeNull();
  });
});

describe('LeavingInk', () => {
  it('starts written and leaves in two steps', () => {
    const ink = new LeavingInk();
    expect(ink.level).toBe(0);
    play(ink, NOTES_A_STEP);
    expect(ink.level).toBe(1);
    play(ink, NOTES_A_STEP);
    expect(ink.level).toBe(2);
  });

  it('stays for somebody late or drumming, though what sounds with it gone still counts', () => {
    const ink = new LeavingInk();
    for (let i = 0; i < 20; i++) ink.found(false);
    expect(ink.level).toBe(0);
    play(ink, 8);
    for (let i = 0; i < 12; i++) ink.found(false);
    expect(ink.share(20, 20)).toBe(1);
  });

  it('comes back a step at a stumble, and leaves again', () => {
    const ink = new LeavingInk();
    play(ink, NOTES_A_STEP * 2);
    ink.stumbled();
    expect(ink.level).toBe(1);
    play(ink, NOTES_A_STEP - 1);
    expect(ink.level).toBe(1);
    play(ink, 1);
    expect(ink.level).toBe(2);
    for (let i = 0; i < 5; i++) ink.stumbled();
    expect(ink.level).toBe(0);
  });

  it('goes no fainter than the tune has earned', () => {
    const ink = new LeavingInk(1);
    play(ink, 40);
    expect(ink.level).toBe(1);
    ink.most = 2;
    play(ink, NOTES_A_STEP);
    expect(ink.level).toBe(2);
    const learning = new LeavingInk(0);
    play(learning, 40);
    expect(learning.level).toBe(0);
  });

  it('shows the next note after a rest, and never takes ink away for one', () => {
    const ink = new LeavingInk();
    ink.breathed();
    expect(ink.level).toBe(0);
    play(ink, NOTES_A_STEP * 2);
    ink.breathed();
    expect(ink.level).toBe(1);
    play(ink, NOTES_A_STEP);
    expect(ink.level).toBe(2);
  });

  it('calls it from memory only for what was played with the notes gone', () => {
    const all = new LeavingInk();
    play(all, 26);
    expect(all.share(26, 26)).toBe(1);
    expect(new LeavingInk().share(26, 26)).toBe(0);
    expect(new LeavingInk().share(6, 6)).toBe(1);
  });
});
