import { describe, expect, it } from 'vitest';
import { STALL_AFTER_MS, SoundWatch } from './soundWatch';

describe('SoundWatch', () => {
  it('says nothing while the audio clock moves', () => {
    const watch = new SoundWatch();
    for (let i = 0; i < 100; i++) expect(watch.look(i * 0.016, i * 16)).toBeNull();
    expect(watch.stopped).toBe(false);
  });

  it('forgives a clock that is slow to start, then reports a stop once', () => {
    const watch = new SoundWatch();
    expect(watch.look(0, 1000)).toBeNull();
    expect(watch.look(0, 1000 + STALL_AFTER_MS - 1)).toBeNull();
    expect(watch.look(0, 1000 + STALL_AFTER_MS)).toBe('stopped');
    expect(watch.look(0, 9000)).toBeNull();
    expect(watch.stopped).toBe(true);
  });

  it('several fixed steps in one frame are not a stop', () => {
    const watch = new SoundWatch();
    watch.look(1, 100);
    for (let i = 0; i < 15; i++) expect(watch.look(1, 100)).toBeNull();
  });

  it('waits for the clock to keep moving before trusting it again', () => {
    const watch = new SoundWatch();
    watch.look(1, 0);
    watch.stop(1);
    // The last breath before a suspend takes hold.
    expect(watch.look(1.01, 60_000)).toBeNull();
    expect(watch.look(1.01, 60_016)).toBeNull();
    expect(watch.look(1.03, 60_032)).toBe('back');
    expect(watch.look(1.05, 60_048)).toBeNull();
    expect(watch.stopped).toBe(false);
  });
});
