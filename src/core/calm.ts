/**
 * Somebody who has asked their phone for less motion (ROADMAP M17, run 451):
 * Android's "Remove animations", iOS's "Reduce Motion". A browser says it the
 * same way. There is no switch of our own, and nothing says it is on.
 *
 * What answers it is the camera (`CameraRig.calm`), because a view that swings
 * round is what makes people ill. The walk, the notes and the small lives in
 * the grass go on. Asked afresh every time: the setting can change mid-walk.
 */
let query: MediaQueryList | null | undefined;

export function wantsCalm(): boolean {
  query ??= (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)')) || null;
  return query?.matches ?? false;
}
