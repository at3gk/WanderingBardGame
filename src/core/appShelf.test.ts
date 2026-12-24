import { describe, expect, it } from 'vitest';
import { copyToShelf, restoreFromShelf, type Shelf } from './appShelf';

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
