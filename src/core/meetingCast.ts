/**
 * Who stands there when a traveller is met (M38, run 467).
 *
 * The walker used to be drawn by chance from the four who come to a busk: "He
 * speaks to you" stood an old woman, the tinker had no pans, and three pilgrims
 * were one. A child who cannot read the line has only the picture, so the
 * picture is chosen by the line now. `three/actors/meetingLooks.ts` dresses them.
 *
 * Pure: no three in here, so a test can hold every line to its cast.
 */

export type CastPart =
  | 'tinker'
  | 'lamplighter'
  | 'baker'
  | 'bigChild'
  | 'smallChild'
  | 'burner'
  | 'fiddler'
  | 'ferryman'
  | 'washer'
  | 'otherWasher'
  | 'bargeman'
  | 'pilgrim'
  | 'pilgrimWoman'
  | 'oldPilgrim'
  | 'post'
  | 'teacher';

/** Who cannot turn where they stand: sat down, at a barrow, or with a sheet held between them. */
export const ROOTED: ReadonlySet<CastPart> = new Set<CastPart>([
  'tinker', 'fiddler', 'ferryman', 'teacher', 'washer', 'otherWasher',
]);

export type CastWho = 'he' | 'she' | 'child';

export const PART_WHO: Readonly<Record<CastPart, CastWho>> = {
  tinker: 'he',
  lamplighter: 'she',
  baker: 'he',
  bigChild: 'child',
  smallChild: 'child',
  burner: 'he',
  fiddler: 'he',
  ferryman: 'he',
  washer: 'she',
  otherWasher: 'she',
  bargeman: 'he',
  pilgrim: 'he',
  pilgrimWoman: 'she',
  oldPilgrim: 'he',
  post: 'he',
  teacher: 'she',
};

export interface CastMember {
  readonly part: CastPart;
  /**
   * Metres to their own left (+) of the spot where the meeting is, as they face
   * the bard. That is the side away from him in the picture, so a company leans
   * that way: centred, its first member stood behind his hat on a phone.
   */
  readonly side: number;
}

/** How far apart the two women stand: the wet sheet between them is this long. */
export const WASHING_SPAN_M = 0.96;

const alone = (part: CastPart): readonly CastMember[] => [{ part, side: 0 }];

/** The people of each traveller meeting, by encounter id. */
export const MEETING_CAST: Readonly<Record<string, readonly CastMember[]>> = {
  'pan-cart-tinker': alone('tinker'),
  lamplighter: alone('lamplighter'),
  'late-baker': alone('baker'),
  'upstairs-window': [
    { part: 'bigChild', side: -0.05 },
    { part: 'smallChild', side: 0.55 },
  ],
  'charcoal-burner': alone('burner'),
  'hedge-fiddler': alone('fiddler'),
  'ferryman-off-duty': alone('ferryman'),
  'late-washing': [
    { part: 'washer', side: -0.1 },
    { part: 'otherWasher', side: WASHING_SPAN_M - 0.1 },
  ],
  'barge-family': alone('bargeman'),
  'three-pilgrims': [
    { part: 'pilgrim', side: -0.25 },
    { part: 'pilgrimWoman', side: 0.37 },
    { part: 'oldPilgrim', side: 1.0 },
  ],
  'night-post': alone('post'),
  'old-teacher': alone('teacher'),
};

/** The cast of a meeting. One with no cast of its own (tests build some) is the burner, a plain man with a pack. */
export function castFor(id: string): readonly CastMember[] {
  return Object.prototype.hasOwnProperty.call(MEETING_CAST, id) ? MEETING_CAST[id] : alone('burner');
}
