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

/** Where a note played `from` metres along the road flowers: `bloomPlace`, kept clear of the stops. Before a busk all are on the left, and while somebody comes by on the right (`keepRight`). */
export function bloomSpot(
  index: number,
  semitone: number,
  wide: boolean,
  from: number,
  stops: readonly { s: number; kind: string }[],
  keepRight = false,
): { u: number; s: number; size: number } {
  let place = bloomPlace(index, semitone, wide);
  const s = from + place.forward;
  const busk = stops.some((at) => at.kind === 'busk' && s > at.s - STOP_BEFORE_M && s < at.s + BUSK_RIGHT_M);
  if (place.u < 0 && (keepRight || busk)) {
    place = bloomPlace(index, semitone, wide, true);
  }
  return { u: place.u, s: clearOfStops(from + place.forward, stops), size: place.size };
}
