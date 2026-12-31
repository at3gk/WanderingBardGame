/**
 * Where a view's birds come from and where they hang, in metres right of, above
 * and ahead of the bard. The camera looks up the road over his shoulder with a
 * long lens, and an upright phone is only a few metres wide out there, so the
 * line is short and close under the top of the hills.
 */
export interface Place {
  right: number;
  up: number;
  forward: number;
}

const LINE_FORWARD_M = 15;
/** The whole line, first bird to last. */
const LINE_WIDTH_M = 5.8;
const LINE_CENTRE_M = 0.45;
const LINE_LOW_M = 3.4;
const LINE_RISE_M = 2.9;

/** Bird `index` of `count`; `height` is 0 to 1 (`birdHeight`). */
export function birdPath(index: number, count: number, height: number): { from: Place; to: Place } {
  const along = count > 1 ? index / (count - 1) - 0.5 : 0;
  const side = index % 2 === 0 ? 1 : -1;
  return {
    // Either side of the road, by turns, and never out of the road itself.
    from: { right: side * (2.6 + (index % 3) * 0.5), up: 0.1, forward: 7 + (index % 4) * 1.3 },
    to: { right: LINE_CENTRE_M + along * LINE_WIDTH_M, up: LINE_LOW_M + height * LINE_RISE_M, forward: LINE_FORWARD_M },
  };
}

/**
 * The birds that answer a line on the walk (`core/roadAnswer.ts`): out of the
 * grass on one side, across the road and up into the empty sky above the bard,
 * the first in front and the rest behind it on both sides. `side` is 1 or -1.
 */
export function answerPath(index: number, side: number): { from: Place; to: Place } {
  const rank = Math.ceil(index / 2);
  const wing = index % 2 === 0 ? 1 : -1;
  return {
    from: { right: side * (2.7 + (index % 3) * 0.45), up: 0.1, forward: 7 + (index % 4) * 0.8 },
    to: { right: 0.45 - side * 0.35 + wing * rank ** 0.5 * 1.05, up: 3.5 - rank * 0.4 + wing * 0.12, forward: 12 - rank * 0.6 },
  };
}

/** Where the notes of the walk flower: far enough ahead that both sides of the lane are in an
 * upright picture, clear of his hat, and that a verse makes a row to walk up to. */
const BLOOM_FORWARD_M = 10.5;
const BLOOM_VERGE_M = 1.75;
/** The camera stands to one side of him: on the left the near verge is out of an upright picture. */
const BLOOM_LEFT_M = 3.5;
/** On a wide frame the staff is a sheet in the middle of the foot, and a clump at the verge swelled up
 * behind the clef as he passed it (run 540). From here out it leaves the picture beside the paper. */
const BLOOM_WIDE_M = 3;
/** How far a clump of size 1 reaches from its middle. */
const BLOOM_REACH_M = 0.45;
/** The lowest note written, and how far it is to the highest, in semitones from middle C. */
const BLOOM_SPAN = 19;

/**
 * The clump for the `index`th note played on the walk. `u` is metres left of the
 * lane's middle, past the ruts, by turns, the first on the right; a higher note stands taller.
 * `wide` is `isWideFrame`'s answer.
 */
export function bloomPlace(
  index: number,
  semitone: number,
  wide = false,
  left = index % 2 === 1,
): { u: number; forward: number; size: number } {
  const height = Math.min(1, Math.max(0, semitone / BLOOM_SPAN));
  const size = 1 + height * 0.7;
  const verge = wide ? BLOOM_WIDE_M + BLOOM_REACH_M * size : BLOOM_VERGE_M;
  return {
    u: (left ? 1 : -1) * (verge + ((index * 0.618) % 1) * 0.35),
    forward: BLOOM_FORWARD_M + (left ? BLOOM_LEFT_M : 0) + ((index * 0.382) % 1) * 0.8,
    size,
  };
}

/** How far short of a stop's own mark he halts, and everybody there stands round him. */
export const STOP_HALT_M = 4;
/** From the mark: no clump behind this, or it fills the lens as the camera comes round, or stands
 * between it and whoever is met (run 550, `tools/meeting-flowers.mjs`); nor short of the last of them. */
const STOP_BEFORE_M = STOP_HALT_M + 4;
const STOP_PAST_M = 3;
/** The clumps that would have stood there make a bed just beyond, this much closer together. */
const STOP_BED = 0.5;

/** Where along the road a clump opens: one that would stand among the people at a stop, or in front of them, opens beyond. */
export function clearOfStops(s: number, stops: readonly { s: number }[]): number {
  const stop = stops.find((at) => s > at.s - STOP_BEFORE_M && s < at.s + STOP_PAST_M);
  return stop ? stop.s + STOP_PAST_M + (s - stop.s + STOP_BEFORE_M) * STOP_BED : s;
}

/** From a busk's mark: no clump on the right short of this. Seen from the busk that verge runs behind his hat and
 * then behind the listeners' heads, and a clump there grew out of them (M132, `tools/busk-flowers.mjs`). */
const BUSK_RIGHT_M = 10;

/** From the mark of somebody met: a clump on the right short of this crossed behind his hat as the camera swung back to
 * the road (M191, `tools/hat-flowers.mjs`). One due among them goes on the left; one due past them opens beyond this, closer together. */
const MEETING_RIGHT_M = 9;

/** The walk's camera, metres behind him, and half his brim, with a little air. */
const HAT_CAMERA_M = 5.17;
const HAT_HALF_M = 0.36;
/** How high the camera is over the top of his hat, on an upright and on a wide frame. */
const OVER_HAT_M = 0.85;
const OVER_HAT_WIDE_M = 0.4;
const HAT_TOP_M = 1.4;
/** Looked at while the clump is this far ahead of him. */
const HAT_FROM_M = 12;
const HAT_TO_M = 3;
/** Further out than this is no longer the lane's verge. */
const HAT_MOST_M = 3.2;
const HAT_MOST_WIDE_M = 4.9;

/** A road's middle, height and bearing at `s`. */
export type RoadAt = (s: number) => { x: number; y: number; heading: number };

/**
 * How far right of the lane's middle a clump at `s` must stand to stay out from behind his hat all the way up to it. The
 * camera is `side` metres to his left, so the line past his hat runs out over the right verge, and where the road
 * bends left it lies along it: each clump there grew out of his hat for a second or two (M191).
 * One whose foot is above his crown on the picture stands clear of him; where the lane goes down it is behind him from further off.
 */
export function rightOfHat(s: number, size: number, roadAt: RoadAt, side: number, wide: boolean): number {
  const there = roadAt(s);
  const slope = (side + HAT_HALF_M) / HAT_CAMERA_M;
  const over = wide ? OVER_HAT_WIDE_M : OVER_HAT_M;
  let most = 0;
  for (let ahead = HAT_TO_M; ahead <= HAT_FROM_M; ahead += 1) {
    const { x, y, heading } = roadAt(s - ahead);
    const sin = Math.sin(heading), cos = Math.cos(heading);
    // The lane's middle there, as he sees it from here.
    const right = -((there.x - x) * cos - ahead * sin);
    const forward = (there.x - x) * sin + ahead * cos;
    if ((y + HAT_TOP_M + over - there.y) / (forward + HAT_CAMERA_M) < over / HAT_CAMERA_M) continue;
    const need = (forward + HAT_CAMERA_M) * slope - side + 0.6 * BLOOM_REACH_M * size - right;
    most = Math.max(most, need / (cos + slope * sin));
  }
  return most;
}

/** Where a note played `from` metres along the road flowers: `bloomPlace`, kept clear of the stops and of his hat. Before a busk all are on the left, and while somebody comes by on the right (`keepRight`). */
export function bloomSpot(
  index: number,
  semitone: number,
  wide: boolean,
  from: number,
  stops: readonly { s: number; kind: string }[],
  keepRight = false,
  view?: { roadAt: RoadAt; side: number },
): { u: number; s: number; size: number } {
  const right = bloomPlace(index, semitone, wide);
  const left = bloomPlace(index, semitone, wide, true);
  const onLeft = { u: left.u, s: clearOfStops(from + left.forward, stops), size: left.size };
  if (right.u > 0 || keepRight) return onLeft;
  let s = from + right.forward;
  if (stops.some((at) => at.kind === 'busk' && s > at.s - STOP_BEFORE_M && s < at.s + BUSK_RIGHT_M)) return onLeft;
  const met = stops.find((at) => isMeeting(at.kind) && s > at.s - STOP_BEFORE_M && s < at.s + MEETING_RIGHT_M);
  if (met) {
    // On a wide frame there is no such place on the right, and the left is in the picture all the way.
    if (wide || s < met.s + STOP_PAST_M) return onLeft;
    s = met.s + MEETING_RIGHT_M + (s - met.s - STOP_PAST_M) * STOP_BED;
  }
  s = clearOfStops(s, stops);
  const out = Math.max(-right.u, view ? rightOfHat(s, right.size, view.roadAt, view.side, wide) : 0);
  if (out > (wide ? HAT_MOST_WIDE_M : HAT_MOST_M)) return onLeft;
  return { u: -out, s, size: right.size };
}

const isMeeting = (kind: string): boolean => kind === 'encounter' || kind === 'crossroads';
