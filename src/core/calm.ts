/**
 * Somebody who has asked their phone for less motion (ROADMAP M17, run 451):
 * Android's "Remove animations", iOS's "Reduce Motion". A browser says it the
 * same way. There is no switch of our own, and nothing says it is on.
 *
 * What answers it is the camera (`CameraRig.calm`), because a view that swings
 * round is what makes people ill. The walk, the notes and the small lives in
 * the grass go on. The setting can change mid-walk, so ask this each time.
 *
 * Android's web view tells a page only when the app starts (run 512), so there
 * the shell is asked too (`BardMotion`, MainActivity.java; run 515): at the start
 * and as the game comes back to the screen, never once a frame. It reads the
 * phone's setting afresh, so its word wins both ways: on, and off again.
 */
let query: MediaQueryList | null | undefined;
let phone: boolean | null | undefined;

function askPhone(): boolean | null {
  try {
    const less = (globalThis as { BardMotion?: { less(): unknown } }).BardMotion?.less();
    return typeof less === 'boolean' ? less : null;
  } catch {
    return null;
  }
}

export function wantsCalm(): boolean {
  if (phone === undefined) {
    phone = askPhone();
    // `focus` too: a settings panel can lie over the game without hiding it.
    const again = () => { phone = askPhone(); };
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', again);
    if (typeof window !== 'undefined') window.addEventListener('focus', again);
  }
  if (phone !== null) return phone;
  query ??= (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)')) || null;
  return query?.matches ?? false;
}
