/**
 * The way a coin goes across the glass (M228, run 642): from corner to corner,
 * the corners rounded off, setting out and landing gently. Straight to the
 * purse it lay on the words for three quarters of a second. Pure.
 */

export interface Spot {
  readonly x: number;
  readonly y: number;
}

const STEPS = 48;
/** Steps either side that a place is averaged over: what rounds the corners. */
const SOFT = 3;

/** Places at even times along `corners`, the first and the last exactly kept. */
export function coinFlight(corners: readonly Spot[]): Spot[] {
  const far = [0];
  for (let i = 1; i < corners.length; i++) {
    far.push(far[i - 1] + Math.hypot(corners[i].x - corners[i - 1].x, corners[i].y - corners[i - 1].y));
  }
  const whole = far[far.length - 1];
  const along = (share: number): Spot => {
    const d = share * whole;
    let i = 1;
    while (i < corners.length - 1 && far[i] < d) i++;
    const a = corners[i - 1];
    const b = corners[i] ?? a;
    const t = far[i] > far[i - 1] ? (d - far[i - 1]) / (far[i] - far[i - 1]) : 1;
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  };
  const sharp = Array.from({ length: STEPS + 1 }, (_, i) => along((1 - Math.cos((Math.PI * i) / STEPS)) / 2));
  return sharp.map((_, i) => {
    const reach = Math.min(SOFT, i, STEPS - i);
    const near = sharp.slice(i - reach, i + reach + 1);
    return { x: near.reduce((sum, p) => sum + p.x, 0) / near.length, y: near.reduce((sum, p) => sum + p.y, 0) / near.length };
  });
}
