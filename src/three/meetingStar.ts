/**
 * Where the first-star meeting puts its star (task 313).
 *
 * "The first star arrives while you are tuning": one star, arriving, where
 * the eye already is. The sky's own star field is a field — it fades in
 * everywhere at once and not before golden hour is nearly over — so the
 * meeting draws a single brighter star of its own, and it has to land in the
 * sky of the shot the player is actually looking at. A world-fixed direction
 * would be behind the camera half the time, so the direction is taken from
 * the encounter camera's *settled* view (eye, look target, lens, aspect),
 * which is what the screen shows once the blend into the meeting is done.
 *
 * Pure: plain vectors in, a unit direction out, so it is tested without a
 * renderer.
 */

export interface Vec3Like {
  x: number;
  y: number;
  z: number;
}

/**
 * Where on the settled screen the star may sit, in normalised device
 * coordinates (-1..1, +y up), by the screen's width/height.
 *
 * The sky band is also where the journal card hangs (`hudLayout`: the card
 * keeps inside the top 28 %, and the meeting's own line is written there),
 * and the first look (run 396) put the star straight behind the words. So
 * the point is chosen where the card is not:
 * - a tall screen gives the card its whole width under the purse row, so
 *   the star goes above it, in the top-left of the purse row's band (the
 *   purse is in the right-hand corner);
 * - a wide screen keeps the card to 520 px, centred or beside the purse,
 *   so the star stands to the right of it, short of the purse.
 * `meetingStar.test.ts` checks both against `hudChrome` on the four
 * viewports the tools shoot.
 */
export function meetingStarScreens(aspect: number): ReadonlyArray<{ x: number; y: number }> {
  return aspect < 1 ? TALL_SPOTS : WIDE_SPOTS;
}

/**
 * A tall screen has one free spot (the purse holds the other top corner).
 * A wide one has two, either side of the card: left needs to clear a card
 * pushed to the leading side beside the purse (landscape phone, ~125 px in).
 */
const TALL_SPOTS = [{ x: -0.45, y: 0.9 }] as const;
const WIDE_SPOTS = [
  { x: 0.66, y: 0.72 },
  { x: -0.8, y: 0.72 },
] as const;

/**
 * The lowest the star may stand, radians above the horizon. The sky's
 * distant ridges stand a few degrees up; a star that rose behind one would
 * arrive invisible. If the screen point falls below this (a camera pitched
 * hard down), the star is lifted to it rather than hidden.
 */
export const MEETING_STAR_MIN_ELEVATION = (9 * Math.PI) / 180;

/**
 * The world direction (unit, from the eye) that projects to `ndc` in a
 * perspective camera at `eye` looking at `target` with vertical field of
 * view `fovDeg` and width/height `aspect`, then lifted to at least
 * `MEETING_STAR_MIN_ELEVATION`. Up is world +y, as three's `lookAt` assumes.
 */
export function meetingStarDirection(
  eye: Vec3Like,
  target: Vec3Like,
  fovDeg: number,
  aspect: number,
  ndc: { x: number; y: number } = meetingStarScreens(aspect)[0],
): Vec3Like {
  let fx = target.x - eye.x;
  let fy = target.y - eye.y;
  let fz = target.z - eye.z;
  const fl = Math.hypot(fx, fy, fz) || 1;
  fx /= fl;
  fy /= fl;
  fz /= fl;
  // The camera's right is forward x worldUp = (-fz, 0, fx).
  let rx = -fz;
  let rz = fx;
  const rl = Math.hypot(rx, rz) || 1;
  rx /= rl;
  rz /= rl;
  // camera up = right x forward.
  const ux = -rz * fy;
  const uy = rz * fx - rx * fz;
  const uz = rx * fy;

  const tanV = Math.tan(((fovDeg * Math.PI) / 180) * 0.5);
  const sx = ndc.x * tanV * aspect;
  const sy = ndc.y * tanV;
  let dx = fx + rx * sx + ux * sy;
  let dy = fy + uy * sy;
  let dz = fz + rz * sx + uz * sy;
  const dl = Math.hypot(dx, dy, dz) || 1;
  dx /= dl;
  dy /= dl;
  dz /= dl;

  const minY = Math.sin(MEETING_STAR_MIN_ELEVATION);
  if (dy < minY) {
    const flat = Math.hypot(dx, dz) || 1;
    const keep = Math.cos(MEETING_STAR_MIN_ELEVATION) / flat;
    dx *= keep;
    dz *= keep;
    dy = minY;
  }
  return { x: dx, y: dy, z: dz };
}

/**
 * The star's direction for this settled view: of the free spots, the one
 * farthest from the sun. A first star is the one in the darker half of the
 * sky, away from where the light went down — and the first look (run 396)
 * found a star beside a golden-hour sun all but lost in its glow.
 */
export function firstStarDirection(
  eye: Vec3Like,
  target: Vec3Like,
  fovDeg: number,
  aspect: number,
  sun: Vec3Like,
): Vec3Like {
  let best: Vec3Like | null = null;
  let bestDot = Infinity;
  for (const spot of meetingStarScreens(aspect)) {
    const dir = meetingStarDirection(eye, target, fovDeg, aspect, spot);
    const d = dir.x * sun.x + dir.y * sun.y + dir.z * sun.z;
    if (d < bestDot) {
      bestDot = d;
      best = dir;
    }
  }
  return best!;
}

/**
 * How fast the star arrives and goes, per second of a linear ramp: about
 * three seconds in, which is a star arriving rather than a lamp being lit,
 * and still well inside the meeting's hold.
 */
export const MEETING_STAR_RATE = 1 / 3;
