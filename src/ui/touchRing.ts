import { wantsCalm } from '../core/calm';
import { pageScale } from './bigScreen';

/**
 * "I felt that" (ROADMAP M43, run 475): a pale ring where the thumb landed.
 *
 * Between a fifth and a half of a drumming child's taps meet no note, and until
 * now nothing at all answered them. **Every** touch on the road gets the same
 * ring, whatever it met: a ring only on the empty ones would be a mark for a
 * wrong note, which this game does not give. What a note adds is the note.
 *
 * It is silent, and drawn by the browser: no frame of the road is spent on it.
 */

/** Wider than a thumb, which hides what is under it. */
export const RING_PX = 92;
const RING_MS = 480;
/** A child drumming with two hands has about this many in the air at once. */
export const RINGS = 4;

export class TouchRing {
  private readonly rings: HTMLElement[] = [];
  private next = 0;

  constructor(host: HTMLElement) {
    for (let i = 0; i < RINGS; i++) {
      const ring = document.createElement('div');
      ring.className = 'touch-ring';
      ring.setAttribute('aria-hidden', 'true');
      Object.assign(ring.style, {
        position: 'absolute',
        left: '0',
        top: '0',
        // Under the words and marks, which have a layer of their own.
        zIndex: '0',
        width: `${RING_PX}px`,
        height: `${RING_PX}px`,
        margin: `${-RING_PX / 2}px 0 0 ${-RING_PX / 2}px`,
        boxSizing: 'border-box',
        borderRadius: '50%',
        border: '3px solid rgba(255, 246, 224, 0.95)',
        // Dark on both sides, so it shows on the staff's paper and a noon sky.
        boxShadow: '0 0 5px rgba(40, 26, 12, 0.6), inset 0 0 5px rgba(40, 26, 12, 0.6)',
        opacity: '0',
        pointerEvents: 'none',
      });
      host.appendChild(ring);
      this.rings.push(ring);
    }
  }

  /** `x`, `y` are the finger's, in the glass's own pixels. */
  at(x: number, y: number): void {
    const ring = this.rings[this.next];
    this.next = (this.next + 1) % this.rings.length;
    const scale = pageScale();
    const place = `translate(${x / scale}px, ${y / scale}px)`;
    // With less motion asked for it only fades.
    const from = wantsCalm() ? 1 : 0.6;
    for (const old of ring.getAnimations()) old.cancel();
    ring.animate(
      [
        { transform: `${place} scale(${from})`, opacity: 0.8 },
        { transform: `${place} scale(1)`, opacity: 0 },
      ],
      { duration: RING_MS, easing: 'ease-out' },
    );
  }

  dispose(): void {
    for (const ring of this.rings) ring.remove();
  }
}
