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
 * Both copies carry the same stamp. At the next start, a different stamp means
 * `localStorage` missed the last copy, and the shelf's is put back. The same
 * stamp means `localStorage` is as new or newer, and it is left alone. Nothing
 * here compares clocks. In a browser there is no shelf and this does nothing.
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

/** Copy every save onto the shelf. Call after writing them. */
export function copyToShelf(shelf = appShelf(), store?: Storage): void {
  if (!shelf) return;
  try {
    const from = store ?? globalThis.localStorage;
    from.setItem(STAMP_KEY, `${Date.now()}-${Math.random().toString(36).slice(2)}`);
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
    if (typeof kept[STAMP_KEY] !== 'string' || kept[STAMP_KEY] === to.getItem(STAMP_KEY)) return false;
    for (const key of ourKeys(to)) if (!(key in kept)) to.removeItem(key);
    for (const [key, value] of Object.entries(kept)) {
      if (key.startsWith(OURS) && typeof value === 'string') to.setItem(key, value);
    }
    return true;
  } catch {
    return false;
  }
}
