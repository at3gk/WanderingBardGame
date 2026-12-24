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
