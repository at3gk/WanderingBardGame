/**
 * Taps made by a screen reader or a switch (ROADMAP M17, run 451).
 *
 * Everything here answers the finger landing (`pointerdown`), so that a note
 * sounds when it is touched. TalkBack, VoiceOver and switch access press a
 * thing by *clicking* it, and not every web view puts a pointer event in front
 * of that click. So a click that no finger came before is turned into a touch,
 * in one place, and every button and the road itself answer it.
 */

/** A click made this soon after a touch is that touch's own. */
export const SAME_TOUCH_MS = 1000;

/** `at` is when the finger did it (`timeStamp`, ms), not when the page got round to hearing. */
export interface Press {
  at: number;
  /** The browser's number for the finger. A click with none has 0 or -1. */
  id?: number;
}

/**
 * Whether a click arrived with no finger behind it.
 *
 * Asked of the events, never of the clock on the wall: a phone that stalls for
 * a second after a tap delivers the finger's own click late, and by the clock
 * that was a second tap nobody made (run 453).
 */
export function isHelperClick(click: Press, touch: Press): boolean {
  if (click.id !== undefined && click.id > 0 && click.id === touch.id) return false;
  return click.at - touch.at > SAME_TOUCH_MS;
}

const NO_TOUCH: Press = { at: -Infinity };

/** The browser's own controls already answer a click. */
const NATIVE = 'input, textarea, select, button, a, label';

export function listenForHelperTaps(host: HTMLElement): void {
  let lastTouch = NO_TOUCH;
  const touched = (event: PointerEvent) => {
    lastTouch = { at: event.timeStamp, id: event.pointerId };
  };
  for (const type of ['pointerdown', 'pointerup', 'pointercancel'] as const) window.addEventListener(type, touched, true);
  host.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element) || target.closest(NATIVE)) return;
    // Older web views send a plain mouse event, with no finger's number on it.
    if (!isHelperClick({ at: event.timeStamp, id: (event as PointerEvent).pointerId }, lastTouch)) return;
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
    lastTouch = NO_TOUCH;
  });
}
