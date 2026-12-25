/**
 * A second copy of the save, in the phone app's own storage (ROADMAP M6).
 *
 * A web view writes `localStorage` to disk when it gets round to it, and less
 * often the longer a session runs. Killed before then, the walk goes back to
 * wherever it last did: on the emulator, two seconds after leaving, that cost
 * six metres. The app (`MainActivity.java`, `BardViewController.swift`) offers a
 * shelf that is written at once, so every save is copied there. On an iPhone it
 * is also what is left if iOS clears the page's own storage.
 *
 * Both copies carry the same stamp, whose number goes up by one with every save.
 * At the next start the shelf is put back only if its number is the higher one,
 * or the page has none left. A lower one is a copy the phone failed to write, as
 * when it is full: until run 463 that old walk replaced the newer one. Nothing here
 * compares clocks. In a browser there is no shelf and this does nothing.
 */

export const STAMP_KEY = 'wb.shelf.v1';
const OURS = 'wb.';

export interface Shelf {
  load(): string | null;
  save(text: string): void;
}

export function appShelf(): Shelf | null {
  return (globalThis as { BardShelf?: Shelf }).BardShelf ?? null;
}

function ourKeys(store: Storage): string[] {
  const keys: string[] = [];
  for (let i = 0; i < store.length; i++) {
    const key = store.key(i);
    if (key?.startsWith(OURS)) keys.push(key);
  }
  return keys;
}

/** How many saves a stamp has seen. Before run 463 it was a time, which only goes on from there. */
const count = (stamp: unknown): number => (typeof stamp === 'string' && Number.parseInt(stamp, 10)) || 0;

/** Copy every save onto the shelf. Call after writing them. */
export function copyToShelf(shelf = appShelf(), store?: Storage): void {
  if (!shelf) return;
  try {
    const from = store ?? globalThis.localStorage;
    from.setItem(STAMP_KEY, `${count(from.getItem(STAMP_KEY)) + 1}`);
    shelf.save(JSON.stringify(Object.fromEntries(ourKeys(from).map((k) => [k, from.getItem(k)]))));
  } catch {
    // `localStorage` still has the save, as it always did.
  }
}

/** Before anything reads a save: put back what the last session lost. True if it did. */
export function restoreFromShelf(shelf = appShelf(), store?: Storage): boolean {
  if (!shelf) return false;
  try {
    const to = store ?? globalThis.localStorage;
    const kept = JSON.parse(shelf.load() || '{}') as Record<string, unknown>;
    if (count(kept[STAMP_KEY]) <= count(to.getItem(STAMP_KEY))) return false;
    for (const key of ourKeys(to)) if (!(key in kept)) to.removeItem(key);
    for (const [key, value] of Object.entries(kept)) {
      if (key.startsWith(OURS) && typeof value === 'string') to.setItem(key, value);
    }
    return true;
  } catch {
    return false;
  }
}
