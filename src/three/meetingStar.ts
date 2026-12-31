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
 * `minElevation`. Up is world +y, as three's `lookAt` assumes.
 */
export function meetingStarDirection(
  eye: Vec3Like,
  target: Vec3Like,
  fovDeg: number,
  aspect: number,
  ndc: { x: number; y: number } = meetingStarScreens(aspect)[0],
  minElevation = MEETING_STAR_MIN_ELEVATION,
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

  const minY = Math.sin(minElevation);
  if (dy < minY) {
    const flat = Math.hypot(dx, dz) || 1;
    const keep = Math.cos(minElevation) / flat;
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

/**
 * Where the ringed moon stands over the fire (task 314; the fire's since run
 * 509). On a tall screen it stands level with the purse, above tonight's page:
 * `row` is that height as a share of the screen's (`Hud.skyRow`). On a wide one
 * the page holds the left and the purse the right corner, so it stands between.
 * A tablet's strip above the page is a smaller share of it, so its ring is smaller.
 */
export function moonScreen(aspect: number, row: number): { x: number; y: number } {
  if (aspect >= 1) return { x: 0.3, y: 0.72 };
  return { x: TALL_SPOTS[0].x, y: 1 - 2 * row };
}

export function moonDirection(eye: Vec3Like, target: Vec3Like, fovDeg: number, aspect: number, row: number): Vec3Like {
  return meetingStarDirection(eye, target, fovDeg, aspect, moonScreen(aspect, row));
}

/** The camera is on the fire's own shot once it looks within this of it (cosine, 4 degrees). */
export const MOON_SETTLED_COS = Math.cos((4 * Math.PI) / 180);

/** A real 22-degree halo's angular radius, radians: the most it is ever drawn. */
export const MOON_HALO_RADIUS = (22 * Math.PI) / 180;

/**
 * How large the halo is drawn, as a share of the screen's shorter side
 * (radius / shorter side, about 27 px on a phone either way round, 37 on a tablet held upright).
 *
 * The real ring is 22 degrees, and the first look (run 397) drew it so: on a
 * landscape phone only one arc of it fell in the sky, out from behind the
 * journal card, and read as a scratch on the lens, not a ring; on a portrait
 * phone none of it showed at all. The sky a meeting has free is a small
 * corner beside or above the card, so the ring is drawn to fit in that
 * corner, whole: a ring you can see is a ring, which is what the line asks
 * you to look up at. The moon's disc is drawn in proportion to it (sky.ts).
 */
export const MOON_HALO_SCREEN = 0.07;
const MOON_HALO_TABLET = 0.045;

/** Upright, but wider than any phone. */
function isTallTablet(aspect: number): boolean {
  return aspect > 0.62 && aspect < 1;
}

/** The halo's drawn angular radius for this lens and screen shape, radians. */
export function moonHaloRadius(fovDeg: number, aspect: number): number {
  const tanV = Math.tan(((fovDeg * Math.PI) / 180) * 0.5);
  // Radius in NDC-y units: shorter side / height, times the share, times 2.
  const ndc = 2 * (isTallTablet(aspect) ? MOON_HALO_TABLET : MOON_HALO_SCREEN) * Math.min(1, aspect);
  return Math.min(MOON_HALO_RADIUS, Math.atan(ndc * tanV));
}

/**
 * The plain moon of a road walked by moonlight (M82, run 511): where it stands on
 * the walk's shot, `night` of the way (0..1) down the road. On a phone held
 * upright it crosses the strip above the journal's card as the road goes by, and
 * stops short of the purse. On a wide screen the card has the middle and the purse
 * the corner, so it keeps to the one gap between them.
 */
export function roadMoonScreen(aspect: number, night: number): { x: number; y: number } {
  if (aspect >= 1) return { x: WIDE_SPOTS[0].x, y: 0.84 };
  return { x: -0.42 + 0.72 * Math.min(1, Math.max(0, night)), y: TALL_SPOTS[0].y };
}

export function roadMoonDirection(
  eye: Vec3Like,
  target: Vec3Like,
  fovDeg: number,
  aspect: number,
  night: number,
): Vec3Like {
  return meetingStarDirection(eye, target, fovDeg, aspect, roadMoonScreen(aspect, night), ROAD_MOON_MIN_ELEVATION);
}

/** With no ring to leave room for, its disc is drawn this much larger than the fire's. */
export const ROAD_MOON_SIZE = 1.4;

/** How slowly it follows the walk's camera, seconds. */
export const ROAD_MOON_EASE_SEC = 1;

/** The walk's camera shows only about 9 degrees of sky, so the moon may stand lower than the star. */
const ROAD_MOON_MIN_ELEVATION = (4 * Math.PI) / 180;

/** How much of it is there: whole from dusk, paling as the stars do, gone by sunrise. */
export function roadMoonAmount(starness: number): number {
  const t = Math.min(1, Math.max(0, starness / 0.4));
  return t * t * (3 - 2 * t);
}

/**
 * Where the green light stands over the fire (task 315): "a green light
 * stands in the north". The game shows no compass, so north is honestly
 * wherever the settled shot looks past the bard: the horizontal of
 * the settled view's forward. The light is a wide, low curtain (sky.ts), so
 * it needs a bearing, not a screen spot; it spans the frame on any screen
 * and stands under the journal card's band rather than behind it.
 */
export function greenLightDirection(eye: Vec3Like, target: Vec3Like): Vec3Like {
  const fx = target.x - eye.x;
  const fz = target.z - eye.z;
  const l = Math.hypot(fx, fz);
  if (l < 1e-6) return { x: 0, y: 0, z: 1 };
  return { x: fx / l, y: 0, z: fz / l };
}
