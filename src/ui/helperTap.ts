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
/** How long a finger's own click is waited for. A stalled phone has taken over a second. */
export const OWED_MS = 5000;

/** `at` is when the finger did it (`timeStamp`, ms), not when the page got round to hearing. */
export interface Press {
  at: number;
  /** The browser's number for the finger. A click with none has 0 or -1. */
  id?: number;
}

/**
 * Tells a finger's own click from one no finger made.
 *
 * Every touch is owed one click, and the click takes it, however late it comes
 * and whatever was touched since. Comparing a click with the latest touch
 * alone, as this did until run 455, let a stalled phone's late click pass for a
 * second tap nobody made: twice in two runs on the iPhone simulator.
 */
export class TouchLedger {
  private owed: Press[] = [];
  private last = -Infinity;

  /** A finger landed. */
  down(touch: Press): void {
    this.last = touch.at;
    this.owed = this.owed.filter((each) => touch.at - each.at <= OWED_MS);
    this.owed.push({ ...touch });
  }

  /** It lifted; the click is made from here. */
  up(touch: Press): void {
    this.last = touch.at;
    const mine = [...this.owed].reverse().find((each) => each.id === touch.id);
    if (mine) mine.at = touch.at;
  }

  /** The browser took the touch for something else. No click will come. */
  cancel(touch: Press): void {
    this.last = touch.at;
    this.owed = this.owed.filter((each) => each.id !== touch.id);
  }

  /** Two quick presses by a helper are two presses. */
  clear(): void {
    this.owed = [];
    this.last = -Infinity;
  }

  /** Whether this click arrived with no finger behind it. */
  isHelperClick(click: Press): boolean {
    const numbered = click.id !== undefined && click.id > 0;
    let mine = numbered ? this.owed.findIndex((each) => each.id === click.id) : -1;
    if (mine < 0) mine = this.owed.findIndex((each) => click.at - each.at <= OWED_MS);
    if (mine >= 0) {
      this.owed.splice(mine, 1);
      return false;
    }
    return click.at - this.last > SAME_TOUCH_MS;
  }
}

/** The browser's own controls already answer a click. */
const NATIVE = 'input, textarea, select, button, a, label';

export function listenForHelperTaps(host: HTMLElement): void {
  const touches = new TouchLedger();
  const press = (event: PointerEvent): Press => ({ at: event.timeStamp, id: event.pointerId });
  window.addEventListener('pointerdown', (event) => touches.down(press(event)), true);
  window.addEventListener('pointerup', (event) => touches.up(press(event)), true);
  window.addEventListener('pointercancel', (event) => touches.cancel(press(event)), true);
  host.addEventListener('click', (event) => {
    // Asked first, so a click on a control still settles its touch.
    // Older web views send a plain mouse event, with no finger's number on it.
    if (!touches.isHelperClick(press(event as PointerEvent))) return;
    const target = event.target;
    if (!(target instanceof Element) || target.closest(NATIVE)) return;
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
    touches.clear();
  });
}
