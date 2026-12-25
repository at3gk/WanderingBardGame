/**
 * Pages sized to the screen they are on (ROADMAP M31, run 461).
 *
 * Every page, mark and button is laid out in a phone's pixels, so a tablet
 * showed phone-sized words in one corner. Past `PAGE_EDGE` the whole of it is
 * now drawn larger instead: it is laid out as if the short side were
 * `PAGE_EDGE`, then scaled up to fill the glass. One rule, so no page needs a
 * tablet layout of its own.
 *
 * Anything that turns the glass's pixels into a page's (a finger, the fire's
 * place on screen, a notch) divides by `pageScale()`.
 */

/** A short side up to this is laid out as it is: every phone, and a phone opened out. */
export const PAGE_EDGE = 600;
/** The biggest tablet is 1032 across. A monitor needs no more than it gets. */
export const PAGE_SCALE_MAX = 1.72;

export function pageScaleOf(width: number, height: number): number {
  const edge = Math.min(width, height);
  return Number.isFinite(edge) ? Math.min(PAGE_SCALE_MAX, Math.max(1, edge / PAGE_EDGE)) : 1;
}

export function pageScale(): number {
  return pageScaleOf(window.innerWidth || 0, window.innerHeight || 0);
}

/** The screen in a page's pixels. */
export function pageViewport(): { width: number; height: number; scale: number } {
  const scale = pageScale();
  return { width: (window.innerWidth || 0) / scale, height: (window.innerHeight || 0) / scale, scale };
}

/**
 * The sheet everything made of words hangs on. Taps fall through it, so what
 * hangs on it and wants them says so (`pointerEvents: 'auto'`). A transform
 * also makes it what `position: fixed` measures from, so children need no change.
 */
export function pageHost(parent: HTMLElement): HTMLElement {
  const host = document.createElement('div');
  Object.assign(host.style, {
    position: 'fixed',
    left: '0',
    top: '0',
    zIndex: '3',
    pointerEvents: 'none',
    transformOrigin: '0 0',
  });
  const fit = () => {
    const { width, height, scale } = pageViewport();
    Object.assign(host.style, {
      width: `${width}px`,
      height: `${height}px`,
      transform: scale > 1 ? `scale(${scale})` : 'none',
    });
  };
  fit();
  // Before anything on it: they measure themselves on the same event.
  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', fit);
  parent.appendChild(host);
  return host;
}
