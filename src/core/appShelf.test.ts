import { describe, expect, it } from 'vitest';
import { copyToShelf, restoreFromShelf, STAMP_KEY, type Shelf } from './appShelf';

function storage(entries: Record<string, string> = {}): Storage {
  const map = new Map(Object.entries(entries));
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    key: (i) => [...map.keys()][i] ?? null,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

function shelf(text: string | null = null): Shelf {
  return { load: () => text, save: (t) => void (text = t) };
}

const copyOf = (s: Storage) =>
  storage(Object.fromEntries(Array.from({ length: s.length }, (_, i) => [s.key(i)!, s.getItem(s.key(i)!)!])));

describe('the app shelf', () => {
  it('puts back a save the web view had not written yet', () => {
    const kept = shelf();
    const live = storage({ 'wb.journey.v1': 'at 31 m', 'wb.idle.v1': 'x' });
    copyToShelf(kept, live);
    const onDisk = copyOf(live);
    live.setItem('wb.journey.v1', 'at 37 m');
    live.removeItem('wb.idle.v1');
    copyToShelf(kept, live);

    expect(restoreFromShelf(kept, onDisk)).toBe(true);
    expect(onDisk.getItem('wb.journey.v1')).toBe('at 37 m');
    expect(onDisk.getItem('wb.idle.v1')).toBeNull();
  });

  it('leaves storage alone when it already holds the last copy, or newer', () => {
    const kept = shelf();
    const live = storage({ 'wb.journey.v1': 'at 31 m' });
    copyToShelf(kept, live);
    live.setItem('wb.journey.v1', 'at 40 m');
    expect(restoreFromShelf(kept, live)).toBe(false);
    expect(live.getItem('wb.journey.v1')).toBe('at 40 m');
  });

  it('never puts back an older walk, as when a full phone could not write the last copies', () => {
    const live = storage({ 'wb.journey.v1': 'at 31 m' });
    const kept = shelf();
    copyToShelf(kept, live);
    live.setItem('wb.journey.v1', 'at 90 m');
    copyToShelf({ load: kept.load, save: () => {} }, live);
    expect(restoreFromShelf(kept, live)).toBe(false);
    expect(live.getItem('wb.journey.v1')).toBe('at 90 m');
  });

  it('goes on from a walk stamped with the time, as they were before', () => {
    const live = storage({ 'wb.journey.v1': 'at 31 m', [STAMP_KEY]: '1766000000000-k3x9' });
    const onDisk = copyOf(live);
    const kept = shelf();
    copyToShelf(kept, live);
    expect(restoreFromShelf(kept, onDisk)).toBe(true);
  });

  it('gives a cleared page its walk back, and the saves after that count too', () => {
    const kept = shelf();
    const live = storage({ 'wb.journey.v1': 'at 31 m' });
    for (let i = 0; i < 5; i++) copyToShelf(kept, live);
    const cleared = storage();
    expect(restoreFromShelf(kept, cleared)).toBe(true);
    const before = copyOf(cleared);
    cleared.setItem('wb.journey.v1', 'at 60 m');
    copyToShelf(kept, cleared);
    expect(restoreFromShelf(kept, before)).toBe(true);
    expect(before.getItem('wb.journey.v1')).toBe('at 60 m');
  });

  it('an update from before the shelf keeps its walk', () => {
    const live = storage({ 'wb.journey.v1': 'at 31 m' });
    expect(restoreFromShelf(shelf(null), live)).toBe(false);
    expect(restoreFromShelf(shelf('not json'), live)).toBe(false);
    expect(live.getItem('wb.journey.v1')).toBe('at 31 m');
  });

  it('does nothing in a browser', () => {
    const live = storage({ 'wb.journey.v1': 'at 31 m' });
    copyToShelf(undefined, live);
    expect(restoreFromShelf(undefined, live)).toBe(false);
    expect(live.length).toBe(1);
  });
});
