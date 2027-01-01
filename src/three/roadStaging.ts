/**
 * Where the people stand when the road stops for something.
 *
 * `RoadStage` owns *when* a crowd gathers and *who* is in it; this owns
 * **where they stand**, and it is a separate file for the same reason
 * `campfireLayout` is: an arrangement that only exists inside a scene class
 * can only be judged by looking at a screenshot, and every wave of critique
 * this game has had about its figures has been a placement fault rather than
 * a modelling one.
 *
 * Everything here is stated as a **bearing off the bard's own heading** and a
 * **radius in metres**, which is how you would describe an arrangement out
 * loud — "one at three metres, half a turn to the right". `RoadStage.stand`
 * turns that into world space and, critically, puts each figure's feet on
 * `roadSurfaceHeight` **at that figure's own x and z**, so a listener who
 * stops on a slope stands on the slope.
 *
 * ## The one thing that makes these numbers non-obvious
 *
 * The camera is not behind the bard. It is behind him *and off to one side* —
 * `CameraRig`'s `busking.side` is 2.7 m and `encounter.side` is 1.5 m, both
 * positive — and that single fact inverts the intuition about which bearing
 * lands where on screen. Working it through for the busk: the camera sits at
 * lateral +2.7 m, 3.9 m back, looking at a point 1.6 m *ahead* of the bard on
 * his own centreline. Its screen-right axis therefore points toward lateral
 * **negative**. So:
 *
 * - a listener at a **positive** bearing (the camera's own side) projects to
 *   the **left** of the frame, and
 * - a listener at a **negative** bearing projects to the **right**, into the
 *   half of the frame that has nothing in it.
 *
 * That is the whole of what was wrong before. The old slot list ran
 * `[-0.62, 0.72, -1.15, 1.25]` with the comment "left of the road first: that
 * is the side of the frame the camera's own offset leaves empty" — the
 * reasoning was right and the sign was not.
 *
 * The second failure is quieter and cost a whole listener: the bard himself
 * sits at x 0.60, and the projection is compressed enough that **every**
 * bearing from about -0.45 to -0.75 lands on top of him at every radius. The
 * old `-0.62` slot was in that band, so on a three-listener busk one of the
 * three was simply invisible behind the performer.
 *
 * ## What replaces it
 *
 * A loose arc through the bard's front-right quadrant, chosen against the
 * measured projection rather than by feel, so that every slot is
 *
 * - inside the frame with a margin,
 * - clear of the bard's own column (x 0.57..0.64), and
 * - at a *different distance* from its neighbours, so the group has depth
 *   instead of being a chorus line.
 *
 * Facing is not a decision this file has to make: a figure standing at a
 * bearing faces the bard by turning back down that same bearing, which
 * `RoadStage.stand` does for every one of them.
 */

/** One place to stand, relative to the bard. */
export interface StagedSpot {
  /** Radians off the bard's forward direction. Negative is his right. */
  bearing: number;
  /** Metres from the bard. */
  radius: number;
}

/**
 * Where the busk's listeners stand, in the order the crowd model counts.
 *
 * Index 0 has stopped before a note is played, so it gets the plainest spot;
 * the last entry is the last to come over, so it gets the one the frame can
 * most afford to wait for. A two-person crowd is
 * therefore one either side of the bard (on a wide screen; a tall one uses
 * `BUSK_LISTENER_SLOTS_TALL` below), and each further listener widens the
 * arc rather than rearranging it.
 *
 * The screen positions in the table are the figure's feet, measured through
 * the live busking camera at 1600x900 with the rig posed and settled and the
 * jitter below applied — the numbers a shipped frame actually produced, not
 * the ones the centres would produce. The bard's own feet land at x 0.60, which
 * every row has to clear. The staff lies along the foot, under all of them.
 *
 * | # | bearing | radius | feet x | feet y | reads as                    |
 * | - | ------- | ------ | ------ | ------ | --------------------------- |
 * | 0 |  -0.95  |  3.40  |  0.70  |  0.64  | nearest, right of the bard  |
 * | 1 |  -0.16  |  3.30  |  0.47  |  0.62  | in front of him, frame left |
 * | 2 |  -1.35  |  2.90  |  0.82  |  0.70  | downstage, largest in frame |
 * | 3 |   0.25  |  3.70  |  0.34  |  0.59  | far left, a step further off |
 *
 * Slot 3 stood between 0 and 2, a metre and a half behind them, until run 470:
 * in some orders its face was behind their packs and staffs. It balances the
 * other side of the bard now. `tools/busk-faces.mjs` counts hidden faces.
 * Slot 1 is clear of the bard on a 4:3 tablet too (M150, run 578).
 * The fifth row is `BEHIND_CART`: the same place as slot 3, since a wide frame has room for both.
 */
export const BUSK_LISTENER_SLOTS: readonly StagedSpot[] = [
  { bearing: -0.95, radius: 3.4 },
  { bearing: -0.16, radius: 3.3 },
  { bearing: -1.35, radius: 2.9 },
  { bearing: 0.28, radius: 3.7 },
  { bearing: 0.28, radius: 3.7 },
];

/**
 * The same four listeners on a screen held upright (tasks 337 and 336).
 *
 * Two each side of the bard, and a different distance off. Until run 470 all
 * four stood to his right, in a third of the frame, with the left half empty,
 * and one face in eight was behind somebody's hat, cart or staff. Now none is, in
 * any order of who stands where (`tools/busk-faces.mjs`).
 *
 * All are ahead of him, so their faces are turned to the player. Slots 1
 * and 3 are close to the middle of the road: `stepAside` clears them. Who
 * takes which is `buskPlaces`.
 * `buskFrame.test.ts` sweeps both tall viewports, eight road headings and every
 * jitter corner. The fifth row is `BEHIND_CART`. Slot 0 stands wide enough that a tablet's bard doesn't hide the elder (run 495).
 */
export const BUSK_LISTENER_SLOTS_TALL: readonly StagedSpot[] = [
  { bearing: -0.55, radius: 2.5 },
  { bearing: 0.04, radius: 2.6 },
  { bearing: -0.67, radius: 3.6 },
  { bearing: 0.305, radius: 3 },
  { bearing: 0.16, radius: 4.7 },
];

/**
 * From how tall the screen is (the camera rig's `tallness`: 0 at 16:9 or
 * wider, 1 on a phone held upright), which table the busk stands its crowd
 * on. Chosen once, when the crowd gathers; a phone turned mid-busk keeps the
 * crowd where it stood. The threshold sits between a 4:3 tablet held sideways
 * (0.36, where the wide frame still has room left of the bard) and one held
 * upright (0.88). Both tables are the same length, so a crowd's size never
 * depends on the device.
 */
export const BUSK_TALL_FROM = 0.5;
export function buskListenerSlots(tallness: number): readonly StagedSpot[] {
  return tallness >= BUSK_TALL_FROM ? BUSK_LISTENER_SLOTS_TALL : BUSK_LISTENER_SLOTS;
}

/**
 * Where the walker stands when the pedlar's cart is in front of him (M216, run 630): further up the
 * road on a tall screen, so that he is above the cart. In slot 3 it was parked across his legs, and the two
 * read as one lump. A small child there would be lost, so crowds without a cart on that side use slot 3.
 */
const BEHIND_CART = 4;

/**
 * Which slot each of a busk's crowd takes, given who they are in the order they come (M164).
 *
 * They fill the slots in that order, unless there is a pedlar, whose cart needs room beside
 * him: behind the bard only his face showed. If he was first he is on the right in slot 0,
 * the cart outward, and slot 2 behind it stays empty. If not he is on the left in slot 1, turned
 * about (`cartOutward`) so that the cart is outward there too, and behind it is
 * nobody, or the walker in `BEHIND_CART`, who is tall enough. Whoever was first stays on the right: the
 * elder keeps her seat when he leaves, and on the left the frame cut her in half for two seconds.
 */
export function buskPlaces(kinds: readonly string[]): number[] {
  const pedlar = kinds.indexOf('pedlar');
  if (pedlar < 0) return kinds.map((_, i) => i);
  if (pedlar === 0) return kinds.map((_, i) => [0, 3, 1, 2][i]);
  const full = kinds.length > 3;
  return kinds.map((kind, i) => (i === 0 ? 0 : kind === 'pedlar' ? 1 : full && kind === 'walker' ? BEHIND_CART : 2));
}

/**
 * Who comes before whom, lowest first; the rest as the stop's seed has it. The elder sits on a stone, so
 * she was here first: she cannot walk up. Whoever stands behind the cart comes last (M216): a cart
 * that came down the lane after him would roll through him.
 */
export function buskRank(kind: string, kinds: readonly string[]): number {
  if (kind === 'elder') return 0;
  return kind === 'walker' && kinds.length > 3 && kinds.includes('pedlar') ? 2 : 1;
}

/** Whether somebody in this slot carries their load on the other hand: on the bard's left, so it is not behind him. The walker's too (M180): next to the cart, a basket or a skirt hid it. A child's in slot 2 (M219): the gardener's basket in slot 0 hid the goose. */
export function cartOutward(kind: string, slot: number): boolean {
  if (kind === 'child') return slot === 2;
  return (kind === 'pedlar' || kind === 'walker') && (slot % 2 === 1 || slot === BEHIND_CART);
}

/**
 * How far a slot is allowed to wander, so the same square does not draw the
 * same photograph twice.
 *
 * Deliberately small. The jitter used to be ±0.14 rad on a bearing and a
 * radius drawn independently over a 1.8 m range, which meant a slot's screen
 * position varied by more than the gap between two slots — an arrangement
 * that is only true on average is not an arrangement. At these amounts the
 * worst corner of every slot is still clear of the bard's
 * column and of the frame edge; see `roadStaging.test.ts`, which sweeps them.
 */
export const BUSK_SLOT_JITTER = { bearing: 0.07, radius: 0.25 } as const;

/**
 * Less than half that on a tall screen, where two people share the third of the frame
 * either side of the bard and the full wander stands one in another.
 */
export const BUSK_SLOT_JITTER_TALL = { bearing: 0.025, radius: 0.1 } as const;
export function buskSlotJitter(tallness: number): { bearing: number; radius: number } {
  return tallness >= BUSK_TALL_FROM ? BUSK_SLOT_JITTER_TALL : BUSK_SLOT_JITTER;
}

/**
 * Where somebody met at a crossroads stands.
 *
 * Two changes from the band this replaced (-0.95..-0.7 rad, 4.2..5.2 m), and
 * only the second is a change of *kind*.
 *
 * The bearing band is widened slightly and re-centred, which is cosmetic: the
 * encounter camera swings its look 0.22 rad toward negative bearings, so this
 * side is already the side the frame is pointed at, and the old band was
 * pointed at correctly.
 *
 * The distance is the real fix. At 4.2 to 5.2 m the figure came out 0.23 of
 * the frame's height with four metres of empty ground between the two of
 * them, which is not a meeting — it is somebody visible in the same field.
 * Three metres is the distance two people actually stop at to talk, and it
 * takes the figure to 0.28 of frame height without moving them across the
 * frame at all (measured: x 0.71 before, x 0.73 after).
 */
export const MEETING_BEARING: readonly [number, number] = [-1.15, -0.85];
export const MEETING_RADIUS: readonly [number, number] = [2.7, 3.2];

/**
 * How far the bard turns off the road toward whoever he is with.
 *
 * This is a rotation of the *figure* and not of the camera's subject, and the
 * distinction is the whole reason it works. The rig derives its whole pose
 * from the subject's heading, so turning the subject rotates the camera, the
 * road and the figure together and changes nothing at all about how the frame
 * reads. Turning the model alone is what puts his shoulders square to the
 * person he is talking to.
 *
 * **The encounter takes the full turn**, and the reason is not obvious. The
 * encounter camera stands 2.75 rad round from the bard's forward — already
 * most of the way behind him — so turning him *part* of the way toward a
 * traveller at about -1 rad walks that number toward pi, which is the one
 * value where the camera is dead behind him and the instrument he is carrying
 * disappears into his own silhouette. Turning him the *whole* way carries it
 * past pi and out the other side to 3.75 rad, which is the same three-quarter
 * view he had before, mirrored. So the full turn is both the honest one and
 * the one that costs nothing.
 *
 * **The busk takes a small one.** The same arithmetic runs the other way
 * there: the busking camera is 2.54 rad round, so any turn toward the arc's
 * centre at about -0.8 rad moves toward dead-behind, and the busk is the one
 * frame in the game whose subject is the instrument being played. A tenth of
 * a turn angles his shoulders into the group without spending the lute on it.
 */
export const BUSK_FACING_OFFSET = -0.24;

/** Uniformly pick inside a band, given a 0..1 sample. */
export function withinBand(band: readonly [number, number], t: number): number {
  return band[0] + (band[1] - band[0]) * t;
}

/**
 * How far off an animal stands on this screen, given the distance it keeps on a
 * wide one. On a phone held upright it comes about a third nearer (run 465): a
 * fox six metres off was 45 px tall there, and the camera's turn did not reach
 * it until 2 s into a 5 s stop. Never nearer than a person stands.
 */
export function animalRadius(wideRadius: number, tallness: number): number {
  return Math.max(MEETING_RADIUS[0], wideRadius * (1 - 0.35 * tallness));
}

/**
 * The near end of `MEETING_BEARING` on a phone held upright (M206, run 619). Any nearer the road, his
 * hat and the elbow he plays with were over the baker's tray and a quarter of a child.
 */
const TALL_NEAR_BEARING = -1.02;
/** Two or three abreast stand no further round than this, on a wide screen and on a tall one. */
const COMPANY_BEARING = -0.95;
const TALL_COMPANY_BEARING = -0.98;

/** Which way the meeting is, given the bearing drawn for it: clear of the bard on a tall screen. The far end stays. */
export function meetingBearing(drawn: number, tallness: number): number {
  const [far, near] = MEETING_BEARING;
  const nearHere = near + (TALL_NEAR_BEARING - near) * tallness;
  return far + ((drawn - far) * (nearHere - far)) / (near - far);
}

/**
 * Which way a company of `count` stands, given the bearing drawn for one. Two or
 * three abreast are up to 1.4 m wide and reach away from the bard, so at the far
 * end of the band the last of them left a phone's frame (run 467): they keep to
 * the near end.
 */
export function companyBearing(drawn: number, count: number, tallness: number): number {
  const bearing = meetingBearing(drawn, tallness);
  return count > 1 ? Math.max(bearing, COMPANY_BEARING + (TALL_COMPANY_BEARING - COMPANY_BEARING) * tallness) : bearing;
}

/**
 * How far one step of the sight-line search moves a met creature (task 302).
 *
 * Run 383's occlusion measure found 5 of 38 meetings hidden — a deer behind
 * a broadleaf tree, an owl behind the wayside cairn, a cat in a grass tuft:
 * in the frame, and not seen. The placement now tries a short list of spots
 * near the one it drew and stands the creature at the first the camera can
 * see. A bearing step turns it toward the far half of `MEETING_BEARING`, so it
 * stays where every screen's frame was tested: until run 465 it always turned
 * toward the road, which on a phone held upright is behind the bard. A radius step
 * brings it closer, which shortens the sight line past whatever stood in it.
 */
export const SIGHT_STEP = { bearing: 0.15, radius: 0.9 } as const;
/** Nobody is stood closer than this, however crowded the verge. */
export const SIGHT_MIN_RADIUS = 2.6;

/**
 * The spots to try, in order: the drawn spot first, so a clear meeting is
 * exactly the meeting it always was, then a bearing step and a pull-in, each
 * alone and together, then a second bearing step. Never out of the band
 * and never inside `SIGHT_MIN_RADIUS`. It may step to the band's near end on a phone
 * too (`meetingBearing` draws nobody there): partly behind his hat beats behind a tree.
 */
export function sightCandidates(spot: StagedSpot): StagedSpot[] {
  const side = spot.bearing < 0 ? -1 : 1;
  const [far, close] = [-MEETING_BEARING[0], -MEETING_BEARING[1]];
  const off = Math.abs(spot.bearing);
  const outward = off < (far + close) / 2 ? 1 : -1;
  const turn = (k: number): number =>
    side * Math.max(close, Math.min(far, off + outward * SIGHT_STEP.bearing * k));
  const near = Math.max(SIGHT_MIN_RADIUS, Math.min(spot.radius, spot.radius - SIGHT_STEP.radius));
  const out: StagedSpot[] = [];
  const add = (bearing: number, radius: number): void => {
    if (!out.some((s) => s.bearing === bearing && s.radius === radius)) out.push({ bearing, radius });
  };
  add(spot.bearing, spot.radius);
  add(turn(1), spot.radius);
  add(spot.bearing, near);
  add(turn(1), near);
  add(turn(2), spot.radius);
  add(turn(2), near);
  return out;
}

/**
 * The first candidate with nothing in the way, or failing that the one with
 * the fewest blocked sight lines (earliest on a tie, so the least moved).
 * `blocked` is the scene's answer: how many of the figure's sight lines a
 * spot leaves blocked.
 */
export function clearestSpot(
  candidates: readonly StagedSpot[],
  blocked: (spot: StagedSpot) => number,
): StagedSpot {
  let best = candidates[0];
  let bestCount = Infinity;
  for (const spot of candidates) {
    const n = blocked(spot);
    if (n === 0) return spot;
    if (n < bestCount) {
      best = spot;
      bestCount = n;
    }
  }
  return best;
}

/**
 * The person already waiting at a busk is stood there from this far off, so that
 * they walk into view with the road and are never seen to appear (M36, run 468).
 */
export const WAITING_SEEN_M = 130;
/** And the people of a meeting (M160, run 585): about forty seconds of walking toward somebody. */
export const MET_SEEN_M = 90;

/** They call him over between these distances, in metres still to walk. */
const HAIL_FROM_M = 64;
const HAIL_TO_M = 9;
/** One wave, and then one rest as long: about two and a half seconds each. */
const HAIL_BOUT_M = 5.5;

/** How high the waiting person's hands are, with `toGo` metres left to walk. */
export function hailing(toGo: number): number {
  if (toGo > HAIL_FROM_M || toGo < HAIL_TO_M) return 0;
  return Math.floor((HAIL_FROM_M - toGo) / HAIL_BOUT_M) % 2 === 0 ? 1 : 0;
}

/**
 * How much bigger than life they are drawn with `toGo` metres left. A person
 * 45 m off is 30 px tall on a phone, and a wave at that size is nothing. Life
 * size well before he is near enough to compare them with himself.
 */
export function farFigureScale(toGo: number): number {
  const t = Math.max(0, Math.min(1, (toGo - 10) / 35));
  return 1 + 0.6 * t * t * (3 - 2 * t);
}

/**
 * How the walk's shot turns to somebody he is coming to: from `from` metres short of the halt, all there by
 * `full`, and `turn` of the way round to them. Then it lets go as the stop's own shot arrives.
 */
export interface Greeting {
  readonly from: number;
  readonly full: number;
  readonly turn: number;
  /**
   * How much of that carries the camera round him, where the rest only turns its look (M213). All of it, added
   * to the meeting's own way round, stood him in front of the first of a company for three seconds of five.
   */
  readonly swing: number;
  /**
   * Metres the camera falls back for each radian of it (M218). A look turned further than the camera is carried
   * left his hat and elbow over the picture's edge as he halted; from a metre further off, both of them are in it.
   */
  readonly back: number;
}

/**
 * Whoever waits at a busk. More of a turn, and they are behind his hat. The look turns, hardly the camera (M222): carried
 * round with it, he hid whoever sits or is small for up to three seconds as the busk began (`BUSK=1 meeting-halt.mjs`).
 */
export const GREET_LISTENER: Greeting = { from: 5, full: 1, turn: 0.6, swing: 0.2, back: 2 };
/** Whoever is met stands further round: it starts sooner. An animal may be six metres off, or nine hares wide. */
export const GREET_MET: Greeting = { from: 9, full: 1, turn: 0.67, swing: 0.6, back: 2 };
/** Two or three abreast: the last of them is further round still. Any more of a turn and he leaves the picture himself. */
export const GREET_COMPANY: Greeting = { from: 9, full: 1, turn: 0.58, swing: 0.45, back: 2.5 };

/**
 * How far to turn the walk's shot to somebody `bearing` off his heading (M193, run 612; M194, run 613).
 * He halts about three metres from them, and an upright phone had them swing out over its edge there,
 * before the stop's own shot fetched them back. It turns the way that shot goes, so
 * the two are one movement. A wide screen (`tallness` 0) has the room.
 */
export function greetTurn(bearing: number, toGo: number, tallness: number, how: Greeting = GREET_LISTENER): number {
  const t = Math.max(0, Math.min(1, (how.from - toGo) / (how.from - how.full)));
  return bearing * how.turn * t * t * (3 - 2 * t) * tallness;
}

/** How long a crowd goes on waving after the bard sets off. */
export const FAREWELL_SEC = 4;
/** They are taken off the road once he is this far past, behind the camera. */
export const FAREWELL_GONE_M = 7;
/** Nobody stands nearer to the middle of the road than this while he walks by. */
const WALK_PAST_M = 1.25;
const STEP_ASIDE_MPS = 0.9;

/** A brisk step home, reached over the first moment. */
const HOMEWARD_MPS = 1.9;
const HOMEWARD_EASE_SEC = 0.35;
/** Nobody walks further than this into the field. */
const HOMEWARD_M = 5;

/**
 * How fast somebody who listened walks off, `sinceSec` after the bard set off and
 * `gone` metres from where they stood (M84, run 514). The camera closes in on him
 * then, and whoever stood still hung in the edge of a phone's picture, cut in half,
 * for up to two seconds. Going home, they are through the edge in a step.
 */
export function homewardSpeed(sinceSec: number, gone: number): number {
  if (gone >= HOMEWARD_M) return 0;
  return HOMEWARD_MPS * Math.max(0, Math.min(1, sinceSec / HOMEWARD_EASE_SEC));
}

/**
 * Where across the road somebody stands as the bard leaves, one frame on.
 * `right` is metres to his right. Whoever is in his way steps back to the verge.
 */
export function stepAside(right: number, dt: number): number {
  const side = right < 0 ? -1 : 1;
  const off = Math.abs(right);
  return off >= WALK_PAST_M ? right : side * Math.min(WALK_PAST_M, off + STEP_ASIDE_MPS * dt);
}

/** As far as somebody turns on the spot to watch the bard go, in radians. */
export const WATCH_TURN = 1.2;

/** The way somebody met faces as he walks off: toward him, by the shorter way, up to `WATCH_TURN` from how they stood. */
export function watchHeading(from: number, toHim: number): number {
  const turn = Math.atan2(Math.sin(toHim - from), Math.cos(toHim - from));
  return from + Math.max(-WATCH_TURN, Math.min(WATCH_TURN, turn));
}

/**
 * Where the festival's crowd stands (run 523): in front of the stage, off the bard's own
 * heading. A front row of four, then a back row in its gaps. Nobody stands
 * behind his hat, as the camera behind him sees it. Checked by `tools/festival-eve.mjs`.
 */
export const FESTIVAL_SLOTS_TALL: readonly StagedSpot[] = [
  { bearing: 0.08, radius: 2.9 },
  { bearing: -0.46, radius: 2.9 },
  { bearing: 0.32, radius: 3.1 },
  { bearing: -0.74, radius: 3.0 },
  { bearing: 0.17, radius: 4.8 },
  { bearing: -0.46, radius: 4.7 },
  { bearing: -0.03, radius: 4.9 },
  { bearing: -0.62, radius: 4.6 },
];
export const FESTIVAL_SLOTS: readonly StagedSpot[] = [
  { bearing: -0.15, radius: 3.0 },
  { bearing: -0.95, radius: 3.0 },
  { bearing: 0.3, radius: 3.4 },
  { bearing: -1.3, radius: 3.2 },
  { bearing: 0.05, radius: 4.6 },
  { bearing: -0.78, radius: 4.5 },
  { bearing: 0.4, radius: 4.9 },
  { bearing: -1.1, radius: 4.7 },
];
export function festivalSlots(tallness: number): readonly StagedSpot[] {
  return tallness >= BUSK_TALL_FROM ? FESTIVAL_SLOTS_TALL : FESTIVAL_SLOTS;
}
