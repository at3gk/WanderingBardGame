import { describe, expect, it } from 'vitest';
import { loadSoundOn, saveSoundOn, SOUND_KEY } from './soundSwitch';
import { touchTick } from './touchTick';

function fakeStore(): Storage {
  const kept = new Map<string, string>();
  return {
    getItem: (k: string) => kept.get(k) ?? null,
    setItem: (k: string, v: string) => void kept.set(k, v),
    removeItem: (k: string) => void kept.delete(k),
  } as unknown as Storage;
}
const refusing = {
  getItem: () => { throw new Error('no'); },
  setItem: () => { throw new Error('no'); },
  removeItem: () => { throw new Error('no'); },
} as unknown as Storage;

describe('the sound switch', () => {
  it('is on for a new player, and remembers being turned off and on', () => {
    const store = fakeStore();
    expect(loadSoundOn(store)).toBe(true);
    saveSoundOn(false, store);
    expect(loadSoundOn(store)).toBe(false);
    saveSoundOn(true, store);
    expect(loadSoundOn(store)).toBe(true);
  });

  it('stays on when the record is nonsense or storage refuses', () => {
    const store = fakeStore();
    store.setItem(SOUND_KEY, '???');
    expect(loadSoundOn(store)).toBe(true);
    expect(loadSoundOn(refusing)).toBe(true);
    expect(loadSoundOn(null)).toBe(true);
    expect(() => saveSoundOn(false, refusing)).not.toThrow();
  });

  it('is copied to the app shelf with the other saves', () => {
    // `copyToShelf` takes every key that starts with this.
    expect(SOUND_KEY.startsWith('wb.')).toBe(true);
  });
});

describe('touchTick', () => {
  it('asks the shell for one tick, and is nothing at all in a browser', () => {
    let ticks = 0;
    touchTick({ tick: () => void ticks++ });
    expect(ticks).toBe(1);
    expect(() => touchTick(undefined)).not.toThrow();
    expect(() => touchTick({ tick: () => { throw new Error('gone'); } })).not.toThrow();
  });
});
