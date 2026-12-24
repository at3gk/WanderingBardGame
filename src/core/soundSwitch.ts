/**
 * Whether the game may be heard (ROADMAP M9).
 *
 * One setting for the device, not one per bookmark: it is about the room the
 * phone is in, not about who is walking. Sound is on unless somebody turned it
 * off, and an unreadable record means on, because a game that is silent for no
 * visible reason looks broken.
 */

export const SOUND_KEY = 'wb.sound.v1';

function storage(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function loadSoundOn(store: Storage | null = storage()): boolean {
  try {
    return store?.getItem(SOUND_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function saveSoundOn(on: boolean, store: Storage | null = storage()): void {
  try {
    if (on) store?.removeItem(SOUND_KEY);
    else store?.setItem(SOUND_KEY, 'off');
  } catch {
    // Storage refused: the switch still works until the game is closed.
  }
}
