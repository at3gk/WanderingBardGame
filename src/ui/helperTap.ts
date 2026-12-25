/**
 * Taps made by a screen reader or a switch (ROADMAP M17, run 451).
 *
 * Everything here answers the finger landing (`pointerdown`), so that a note
 * sounds when it is touched. TalkBack, VoiceOver and switch access press a
 * thing by *clicking* it, and not every web view puts a pointer event in front
 * of that click. So a click that no finger came before is turned into a touch,
 * in one place, and every button and the road itself answer it.
 */

/** A click this long after a touch is that touch's own. */
export const SAME_TOUCH_MS = 1000;

/** Whether a click arrived with no finger behind it. Times in ms. */
export function isHelperClick(clickAt: number, lastTouchAt: number): boolean {
  return clickAt - lastTouchAt > SAME_TOUCH_MS;
}

/** The browser's own controls already answer a click. */
const NATIVE = 'input, textarea, select, button, a, label';

export function listenForHelperTaps(host: HTMLElement): void {
  let lastTouchAt = -Infinity;
  const touched = () => {
    lastTouchAt = performance.now();
  };
  for (const type of ['pointerdown', 'pointerup', 'pointercancel']) window.addEventListener(type, touched, true);
  host.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element) || target.closest(NATIVE)) return;
    if (!isHelperClick(performance.now(), lastTouchAt)) return;
    const box = target.getBoundingClientRect();
    const touch = {
      isPrimary: true,
      pointerType: 'touch',
      bubbles: true,
      cancelable: true,
      clientX: box.left + box.width / 2,
      clientY: box.top + box.height / 2,
    };
    target.dispatchEvent(new PointerEvent('pointerdown', touch));
    // The answer may have taken the target away; the lift still has to be heard.
    (target.isConnected ? target : window).dispatchEvent(new PointerEvent('pointerup', touch));
    // Two quick presses are two presses.
    lastTouchAt = -Infinity;
  });
}
