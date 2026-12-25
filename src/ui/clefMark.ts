/**
 * The treble clef on the two still staves: the practice one and the fire's (M28).
 *
 * Their lines are spread for a fingertip, three times as far apart as a note
 * head is tall, so a clef in true proportion would take half the page. This one
 * is drawn narrow and stretched, as far as it still looks like itself; what it
 * must keep is the curl on the G line.
 */
import { CLEF_BOX, CLEF_STEP, CLEF_WIDTH, paintClef } from '../core/clef';
import { pageScale } from './bigScreen';
import { type FreePlayStaff, freePlayStepY } from '../core/freePlay';

/** Its width, and the room it takes at the staff's left end: marks and notes start after this. */
const CLEF_PX = 50;
export const CLEF_ROOM = 58;
const CLEF_INSET = 2;
const TALLEST = 3.2;

/** `width` is the staff's own; the staff is centred on the host. */
export function clefMark(staff: FreePlayStaff, width: number, color: string): HTMLCanvasElement {
  const space = CLEF_PX / CLEF_WIDTH;
  const tall = Math.min(TALLEST, Math.max(1, (staff.stepGap * 2) / space));
  const up = Math.ceil((CLEF_BOX.top + 0.1) * space * tall);
  const down = Math.ceil((-CLEF_BOX.bottom + 0.1) * space * tall);
  const ratio = Math.min(3, (window.devicePixelRatio || 1) * pageScale());
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.dataset.mark = 'clef';
  canvas.width = Math.round(CLEF_PX * ratio);
  canvas.height = Math.round((up + down) * ratio);
  Object.assign(canvas.style, {
    position: 'absolute',
    left: `calc(50% + ${CLEF_INSET - width / 2}px)`,
    top: `${freePlayStepY(CLEF_STEP, staff) - up}px`,
    width: `${CLEF_PX}px`,
    height: `${up + down}px`,
    pointerEvents: 'none',
  });
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.scale(ratio, ratio);
    ctx.fillStyle = ctx.strokeStyle = color;
    paintClef(ctx, -CLEF_BOX.left * space, up, space, tall);
  }
  return canvas;
}
