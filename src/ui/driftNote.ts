import { wantsCalm } from '../core/calm';
import { pageViewport } from './bigScreen';
import { noteMark } from './noteMark';

/**
 * A note going across from the one who played it to the one who hears it (M78,
 * run 504). It is the written note, head and stem, with its own length: what
 * was just on the staff is what is in the air. A higher note goes over higher.
 *
 * Drawn by the browser, like the ring under the thumb.
 */

const DRIFT_MS = 1100;
/** How far over the straight way the lowest note goes, and how much more the highest does. */
const ARC_PX = 26;
const ARC_HIGH_PX = 64;

export interface Glass {
  readonly x: number;
  readonly y: number;
}

/** `from` and `to` in the page's own pixels; `high` is 0 for the line's lowest note, 1 for its highest. */
export function driftNote(host: HTMLElement, from: Glass, to: Glass, beats: number, high: number): void {
  const note = document.createElement('div');
  note.className = 'drift-note';
  note.setAttribute('aria-hidden', 'true');
  Object.assign(note.style, {
    position: 'absolute',
    left: '0',
    top: '0',
    // Under the words and marks, which have a layer of their own.
    zIndex: '0',
    opacity: '0',
    pointerEvents: 'none',
    // Dark all round, so it shows on a noon sky.
    filter: 'drop-shadow(0 0 1.5px rgba(40, 26, 12, 0.9)) drop-shadow(0 0 3px rgba(40, 26, 12, 0.6))',
  });
  note.appendChild(noteMark({ step: 0, beats, color: '#fff3d6', left: '0', top: '0' }));
  host.appendChild(note);
  const at = (x: number, y: number, scale: number) => `translate(${x}px, ${y}px) scale(${scale})`;
  // Lower on a phone held sideways, where the words are not far above his hat.
  const low = Math.min(1, pageViewport().height / 740);
  const top = Math.max(34, Math.min(from.y, to.y) - (ARC_PX + ARC_HIGH_PX * high) * low);
  const middle = (from.x + to.x) / 2;
  // With less motion asked for, it is seen halfway and fades there.
  const frames: Keyframe[] = wantsCalm()
    ? [
        { transform: at(middle, top, 1), opacity: 0.95 },
        { transform: at(middle, top, 1), opacity: 0 },
      ]
    : [
        { transform: at(from.x, from.y, 0.6), opacity: 0.95, easing: 'ease-out' },
        { transform: at(middle, top, 1.15), opacity: 1, offset: 0.45, easing: 'ease-in' },
        { transform: at(to.x, to.y, 0.8), opacity: 0 },
      ];
  note.animate(frames, { duration: DRIFT_MS }).finished.then(
    () => note.remove(),
    () => note.remove(),
  );
}
