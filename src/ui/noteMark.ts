/**
 * A written note on the two still staves, the practice one and the fire's: its
 * head, and what says how long it is (run 501). Same drawing as the walk's.
 */
import { HEAD_RX, HEAD_RY, STEM_LENGTH, noteShape, openHeadPath, paintNote } from '../core/noteShape';
import { stemDown } from '../core/notation';
import { pageScale } from './bigScreen';

/** A head this tall: their staves are spread for a fingertip, so a true head would be a plate. */
const HEAD_PX = 16;
const SPACE = HEAD_PX / (HEAD_RY * 2);
const HALF_W = Math.ceil((HEAD_RX + 0.5) * SPACE);
const HALF_H = Math.ceil((STEM_LENGTH + 0.1) * SPACE);

/** Centred on `left`, `top`. */
export function noteMark(
  { step, beats, color, left, top, scale = 1 }: { step: number; beats: number; color: string; left: string; top: string; scale?: number },
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.dataset.mark = 'note';
  canvas.dataset.beats = String(beats);
  const ratio = Math.min(3, (window.devicePixelRatio || 1) * pageScale()) * scale;
  canvas.width = Math.round(HALF_W * 2 * ratio);
  canvas.height = Math.round(HALF_H * 2 * ratio);
  Object.assign(canvas.style, {
    position: 'absolute',
    left,
    top,
    width: `${HALF_W * 2}px`,
    height: `${HALF_H * 2}px`,
    transform: `translate(-50%, -50%) scale(${scale})`,
    pointerEvents: 'none',
  });
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.scale(ratio, ratio);
  ctx.translate(HALF_W, HALF_H);
  ctx.fillStyle = color;
  const shape = noteShape(beats);
  paintNote(ctx, shape, { space: SPACE, down: stemDown(step), onLine: step % 2 === 0 });
  if (shape.hollow) {
    ctx.globalCompositeOperation = 'destination-out';
    openHeadPath(ctx, SPACE);
    ctx.fill();
  }
  return canvas;
}

/** How far to the side a name over or under a written note stands, to miss its stem. */
export function nameAside(step: number, below: boolean): number {
  if (stemDown(step)) return below ? 10 : 0;
  return below ? 0 : -10;
}
