/**
 * The treble clef (M28, run 455): the mark that makes the second line G.
 *
 * One drawing for all three staves (the walk's, the fire's, the practice
 * one). No music font ships with the game and phones do not all have one, so
 * it is drawn here: a pen stroke that swells and thins, as points along its
 * middle with the pen's half-width at each.
 *
 * Measured in staff spaces from where it curls round the G line, y up, so a
 * caller only says how big a space is and where that line stands.
 */

/** The step the clef curls round: G4, the second line. */
export const CLEF_STEP = 4;

/** x, y, half-width. From the middle of the curl, out, up, over and down. */
const PEN: ReadonlyArray<readonly [number, number, number]> = [
  [-0.22, -0.42, 0.04],
  [-0.46, -0.08, 0.09],
  [-0.3, 0.42, 0.13],
  [0.18, 0.62, 0.16],
  [0.72, 0.36, 0.17],
  [0.9, -0.2, 0.16],
  [0.62, -0.8, 0.1],
  [0.02, -1.0, 0.08],
  [-0.66, -0.76, 0.13],
  [-1.06, -0.1, 0.18],
  [-0.96, 0.7, 0.2],
  [-0.46, 1.46, 0.18],
  [0.14, 2.1, 0.17],
  [0.5, 2.8, 0.14],
  [0.5, 3.5, 0.09],
  [0.28, 3.86, 0.05],
  [0.0, 3.5, 0.1],
  [-0.1, 2.8, 0.12],
  [0.02, 1.8, 0.08],
  [0.2, 0.6, 0.07],
  [0.38, -0.6, 0.07],
  [0.5, -1.5, 0.08],
  [0.32, -2.12, 0.08],
  [-0.14, -2.26, 0.09],
  [-0.42, -1.96, 0.14],
];
/** The ball the last stroke ends in. */
const BALL = { x: -0.32, y: -1.82, r: 0.25 } as const;

/** What it covers, in staff spaces from the G line and the stroke's own middle. */
export const CLEF_BOX = { left: -1.26, right: 1.08, top: 3.93, bottom: -2.36 } as const;
export const CLEF_WIDTH = CLEF_BOX.right - CLEF_BOX.left;
export const CLEF_HEIGHT = CLEF_BOX.top - CLEF_BOX.bottom;

const SMOOTH = 14;

/** The stroke as many small discs' centres and radii: a Catmull-Rom curve through `PEN`. */
export function clefStroke(): Array<[number, number, number]> {
  const out: Array<[number, number, number]> = [];
  const at = (i: number) => PEN[Math.min(PEN.length - 1, Math.max(0, i))];
  for (let i = 0; i + 1 < PEN.length; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < SMOOTH; k++) {
      const t = k / SMOOTH;
      const mix = (n: 0 | 1 | 2) =>
        0.5 *
        (2 * b[n] +
          (c[n] - a[n]) * t +
          (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t +
          (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t);
      out.push([mix(0), mix(1), Math.max(0.03, mix(2))]);
    }
  }
  const [x, y, r] = PEN[PEN.length - 1];
  out.push([x, y, r]);
  return out;
}

/**
 * Paint it in the context's own fill and stroke colour, which should be solid: the pen
 * crosses itself. `x` and `y` are where the G line meets the stroke's middle.
 */
export function paintClef(ctx: CanvasRenderingContext2D, x: number, y: number, spacePx: number, tall = 1): void {
  const stroke = clefStroke();
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(spacePx, -spacePx * tall);
  ctx.lineCap = 'round';
  for (let i = 0; i + 1 < stroke.length; i++) {
    const [ax, ay, ar] = stroke[i];
    const [bx, by, br] = stroke[i + 1];
    ctx.lineWidth = ar + br;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(BALL.x, BALL.y, BALL.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
