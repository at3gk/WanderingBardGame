/**
 * How a note's length is written (run 501).
 *
 * DESIGN.md's pedagogy asks for note values "drawn correctly and felt as the
 * time until the next note". The 3D staff never had them: every note was drawn
 * as a quarter, so the long note at the end of a line looked like the short
 * ones before it. This says what each length looks like, and paints it, for the
 * walk's staff and for the two still ones.
 *
 * Nothing explains it to the player. The long note is hollow, and the next one
 * takes longer to come.
 */

/** Every length a song may write (`LEGAL_DURATIONS` in customSongs.ts), in beats. */
export const NOTE_VALUES = [0.5, 1, 1.5, 2, 3, 4] as const;

export interface NoteShape {
  /** An open head: two beats or more. */
  hollow: boolean;
  /** All but the whole note. */
  stem: boolean;
  /** An eighth's tail. */
  flag: boolean;
  /** Half as long again. */
  dot: boolean;
}

/** Which of `NOTE_VALUES` a length is, or is nearest to. */
export function valueIndex(beats: number): number {
  let best = 1;
  if (!Number.isFinite(beats)) return best;
  NOTE_VALUES.forEach((value, i) => {
    if (Math.abs(value - beats) < Math.abs(NOTE_VALUES[best] - beats)) best = i;
  });
  return best;
}

export function noteShape(beats: number): NoteShape {
  const value = NOTE_VALUES[valueIndex(beats)];
  return { hollow: value >= 2, stem: value < 4, flag: value === 0.5, dot: value === 1.5 || value === 3 };
}

/** Half a head, and its lean, in staff spaces: 0.92 of a space tall, as engraved. */
export const HEAD_RX = 0.6133;
export const HEAD_RY = 0.46;
const HEAD_LEAN = -0.34;
/** The ring of an open head. Even all round and heavy, so it holds at phone size. */
const RING = 0.13;
/** Shorter than engraved (3.5): long enough to be a stem, short enough to stay clear of its neighbours. */
export const STEM_LENGTH = 1.48;
const STEM_WIDTH = 0.115;

/**
 * Paints the head, stem, tail and dot in the context's own fill, with the head
 * centred on 0, 0. An open head is painted solid: its middle is
 * `openHeadPath`, for the caller to fill or cut out.
 */
export function paintNote(
  ctx: CanvasRenderingContext2D,
  shape: NoteShape,
  { space, down, onLine }: { space: number; down: boolean; onLine: boolean },
): void {
  ctx.save();
  ctx.scale(space, space);
  const way = down ? 1 : -1;
  const stemX = down ? -(HEAD_RX - 0.066) : HEAD_RX - 0.066;
  if (shape.stem) {
    ctx.fillRect(stemX - STEM_WIDTH / 2, down ? 0 : -STEM_LENGTH, STEM_WIDTH, STEM_LENGTH);
  }
  if (shape.flag) {
    // Always on the right of the stem, from its tip back toward the head.
    const tip = way * STEM_LENGTH;
    const back = -way;
    ctx.beginPath();
    ctx.moveTo(stemX - STEM_WIDTH / 2, tip);
    ctx.bezierCurveTo(stemX + 0.06, tip + back * 0.36, stemX + 0.44, tip + back * 0.46, stemX + 0.24, tip + back * 1.12);
    ctx.bezierCurveTo(stemX + 0.28, tip + back * 0.76, stemX + 0.14, tip + back * 0.62, stemX - STEM_WIDTH / 2, tip + back * 0.52);
    ctx.closePath();
    ctx.fill();
  }
  if (shape.dot) {
    // In a space, always: a dot on a line would be lost in it.
    ctx.beginPath();
    ctx.arc(HEAD_RX + 0.3, onLine ? -0.5 : 0, 0.14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(0, 0, HEAD_RX, HEAD_RY, HEAD_LEAN, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The inside of an open head, as the current path. */
export function openHeadPath(ctx: CanvasRenderingContext2D, space: number): void {
  ctx.beginPath();
  ctx.ellipse(0, 0, (HEAD_RX - RING) * space, (HEAD_RY - RING) * space, HEAD_LEAN, 0, Math.PI * 2);
}

/** Paints a silence of this length, with the staff's middle line at 0. */
export function paintRest(ctx: CanvasRenderingContext2D, beats: number, space: number): void {
  const { hollow, stem, flag, dot } = noteShape(beats);
  ctx.save();
  ctx.scale(space, space);
  if (!stem) {
    // A whole rest hangs from the line above the middle one.
    ctx.fillRect(-0.55, -1, 1.1, 0.46);
  } else if (hollow) {
    // A half rest sits on the middle line.
    ctx.fillRect(-0.55, -0.46, 1.1, 0.46);
  } else if (flag) {
    ctx.beginPath();
    ctx.arc(-0.26, -0.45, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 0.13;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-0.26, -0.28);
    ctx.quadraticCurveTo(0.16, -0.2, 0.38, -0.56);
    ctx.lineTo(-0.02, 0.95);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-0.2, -1.4);
    ctx.lineTo(0.36, -0.66);
    ctx.quadraticCurveTo(-0.02, -0.2, 0.42, 0.52);
    ctx.bezierCurveTo(-0.06, 0.3, -0.24, 0.72, 0.16, 1.3);
    ctx.bezierCurveTo(-0.58, 0.88, -0.5, 0.2, 0.02, 0.28);
    ctx.lineTo(-0.36, -0.22);
    ctx.quadraticCurveTo(0.08, -0.72, -0.2, -1.4);
    ctx.closePath();
    ctx.fill();
  }
  if (dot) {
    ctx.beginPath();
    ctx.arc(hollow ? 0.85 : 0.66, -0.5, 0.14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
