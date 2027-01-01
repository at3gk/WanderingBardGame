/**
 * The things about the staff that cannot be judged from a frame.
 *
 * Most properties of this object — whether it sits well in the light, whether
 * it dominates the composition, whether the ink reads — are questions a
 * screenshot answers, and the visual harness answers them. These are the ones
 * it cannot:
 *
 * - the paper is sized to the *tune currently on the road*, and most frames
 *   show a tune sitting comfortably inside the staff, so paper that has been
 *   trimmed too far looks fine until the one bar that needs a ledger line
 *   arrives. A clipped pitch is the mechanic failing.
 * - the notation's own spacing is set by the fastest bar the songbook can
 *   ask for on the hurrying-est instrument, and nobody poses that bar.
 * - where it lies has to work at every aspect ratio, and the frame that would
 *   show a violation is the frame nobody shoots.
 *
 * They are written against the songbook and against `core/scaffold.ts` rather
 * than against hardcoded numbers, so adding a tune that reaches higher — or
 * changing how long a letter is revealed for — fails here rather than in a
 * screenshot nobody takes.
 */
import { describe, expect, it } from 'vitest';
import { hudChrome } from '../../ui/hudLayout';
import { Color } from 'three';
import {
  FLOOR_WARMTH,
  HEAD_LUMINANCE,
  PAINTERLY_CONSTANTS,
  barLineAt,
  giveWay,
  heldAlpha,
  heldForMs,
  cellFor,
  flatEnvelope,
  headColor,
  FLAT_BORN_PAST_M,
  clefSpanM,
  flatStaff,
  ledgerOffsets,
  restCellFor,
  ATLAS_COLS,
  ATLAS_ROWS,
  FLAT_CELL,
  SHARP_CELL,
  headHalfSteps,
  painterlyConstant,
  paintOrder,
  paperEdges,
  ribbonLayout,
  signatureArcM,
  unitLuminance,
  sparkColor,
} from './SongNotes';
import { createPainterlyGlobals, createPainterlyMaterial } from '../painterly';
import { BOOK_TWO_SONGS, SONGS } from '../../core/songs';
import { expandSong, songKey, songLengthBeats } from '../../core/song';
import { spellInKey, staffStepAt } from '../../core/notation';
import { TRAVEL_TIME_MS, beatIntervalMs } from '../../core/beats';
import { INSTRUMENTS } from '../../core/instruments';
import { HEAD_RX, NOTE_VALUES } from '../../core/noteShape';
import { SUPPORT_LEAD_MS } from '../../core/scaffold';

/**
 * The tempo the tune runs at, which lives in `RoadStage.ts` as `BASE_BPM` and
 * is not exported. Restated here rather than imported because this file is
 * about the *staff*, and reaching into the stage for one number would couple
 * the notation's geometry to the scene that happens to drive it. If the tune
 * is ever re-pitched, this is the line that has to follow it — and the
 * assertions below carry enough margin to say so loudly rather than quietly.
 */
const BASE_BPM = 92;

/** The five printed lines of a treble staff, in diatonic steps. */
const LOWEST_LINE = 2;
const HIGHEST_LINE = 10;

function rangeOf(notes: readonly { semitone: number }[]): { lowest: number; highest: number } {
  let lowest = Infinity;
  let highest = -Infinity;
  for (const note of notes) {
    const step = staffStepAt(note.semitone);
    if (step === null) continue;
    lowest = Math.min(lowest, step);
    highest = Math.max(highest, step);
  }
  return { lowest, highest };
}

function songbookRange(): { lowest: number; highest: number } {
  return rangeOf(SONGS.flatMap((song) => song.notes));
}

describe("a note's head is dark whatever is in his hands", () => {
  const luminance = (c: Color) => c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722;

  it('gives back no more light than the measured limit, for every instrument', () => {
    for (const { id, color } of INSTRUMENTS) {
      expect(luminance(headColor(color)), id).toBeLessThanOrEqual(HEAD_LUMINANCE + 1e-9);
    }
  });

  it("keeps each instrument's own hue", () => {
    for (const { id, color } of INSTRUMENTS) {
      const own = new Color(color).getHSL({ h: 0, s: 0, l: 0 });
      expect(headColor(color).getHSL({ h: 0, s: 0, l: 0 }).h, id).toBeCloseTo(own.h, 2);
    }
  });
});

describe('the paper is sized to the tune, and never smaller than the tune', () => {
  for (const song of SONGS) {
    it(`carries every note of ${song.title}, head and ledger line and all`, () => {
      const { lowest, highest } = rangeOf(song.notes);
      const edges = paperEdges(lowest, highest);
      // Full-strength paper has to reach past the note's *head*, not just its
      // centre: half a head, and the ledger line a low or high note wears,
      // both live out there. Anything less and a pitch is read off a rule
      // that is already dissolving.
      expect(edges.low).toBeLessThanOrEqual(lowest - headHalfSteps());
      expect(edges.high).toBeGreaterThanOrEqual(highest + headHalfSteps());
    });
  }

  it('always prints all five lines, whatever the tune is doing', () => {
    // A treble staff with four lines showing is not a treble staff. A tune
    // that never leaves the middle of the stave must not shrink the paper
    // onto the notes it happens to use — the child reads pitch off line
    // positions, and that needs the lines it is *not* using too.
    const edges = paperEdges(LOWEST_LINE + 2, HIGHEST_LINE - 2);
    expect(edges.low).toBeLessThanOrEqual(LOWEST_LINE);
    expect(edges.high).toBeGreaterThanOrEqual(HIGHEST_LINE);
  });

  it('is narrower for a mid-staff tune than for the whole songbook', () => {
    // The point of the whole arrangement, and the thing a regression would
    // quietly undo by going back to one fixed reserve. The plank this
    // replaced sized its margins for Old MacDonald's A5 and Mary's C4 at all
    // times, which was 45 per cent of its height blank in most frames.
    const book = paperEdges(songbookRange().lowest, songbookRange().highest);
    const middling = paperEdges(LOWEST_LINE + 1, HIGHEST_LINE - 1);
    expect(middling.high - middling.low).toBeLessThan(book.high - book.low);
  });

  it('degrades to the bare staff when a schedule has no pitched notes at all', () => {
    // `setBeats` hands in ±Infinity when every beat is a rest, which is not a
    // schedule the songbook can produce today and is exactly the sort of
    // thing that reaches a shipped build as a NaN-shaped hole in the geometry.
    const edges = paperEdges(Infinity, -Infinity);
    expect(Number.isFinite(edges.low)).toBe(true);
    expect(Number.isFinite(edges.high)).toBe(true);
    expect(edges.low).toBeLessThan(LOWEST_LINE);
    expect(edges.high).toBeGreaterThan(HIGHEST_LINE);
  });
});

/**
 * `scaffold.ts` reveals a note's letter somewhere between 350 ms and the whole
 * 1800 ms flight before the hit. The letter is read *against the staff*, so the
 * paper has to be whole for as long as a letter can be waited for.
 */
describe('the paper is present for as much of the flight as the scaffold promises', () => {
  for (const aspect of [390 / 844, 844 / 390]) {
    it(`at full strength through the longest lead short of the whole flight, ${aspect > 1 ? 'wide' : 'tall'}`, () => {
      const f = flatStaff(aspect, 60)!;
      const layout = ribbonLayout(0, 12, f.arcM, f.tailM, f.lineHalf);
      const middle = layout.rows.findIndex((y, r) => Math.abs(y) < 0.1 && layout.ink(r, 0));
      const whole = Math.max(...layout.cols.map((_, c) => layout.alpha(middle, c)));
      const leadM = (SUPPORT_LEAD_MS[3] / TRAVEL_TIME_MS) * f.arcM;
      const read = layout.cols.map((arc, c) => ({ arc, c })).filter(({ arc }) => arc >= 0 && arc <= leadM);
      expect(read.length).toBeGreaterThan(5);
      for (const { c } of read) expect(layout.alpha(middle, c)).toBeCloseTo(whole, 6);
    });
  }
});

/**
 * The staff draws exactly five rule lines. Not four, and not six.
 *
 * This exists to settle a dispute no screenshot could: two visual critics
 * pixel-counted SIX staff lines on the shipped build, with coordinates, and
 * three counted five. Both were looking at real pixels. The geometry was the
 * only witness that could rule — so it is walked here, for every tune the
 * songbook can put on the road, at EVERY column of the ribbon and through
 * both margins, and asserted to carry exactly five ink bands, each centred
 * on a printed line step.
 *
 * The sixth "line" has now been settled twice, and the two verdicts differ,
 * which is why this block grew:
 *
 * - At the TOP it was the paper's own dissolve boundary rendered crisp
 *   enough to counterfeit a rule (for a G5 tune it sat almost exactly one
 *   staff space above the top line). The slope test keeps any fade from
 *   ever being that steep again.
 * - At the BOTTOM it was the road's dark wheel-rut showing through a paper
 *   that stood in the world. The staff is on the glass now, nearly solid.
 */
describe('the ribbon prints exactly five staff lines', () => {
  /** B4, the middle line — rows are measured in steps from it. */
  const MIDDLE = 6;
  const LINE_STEPS = [2, 4, 6, 8, 10];
  const { arcM, tailM, lineHalf } = flatStaff(390 / 844, 60)!;

  const cases: Array<[string, { low: number; high: number }]> = [
    ['the bare staff', paperEdges(Infinity, -Infinity)],
    ...SONGS.map((song): [string, { low: number; high: number }] => {
      const { lowest, highest } = rangeOf(song.notes);
      return [song.title, paperEdges(lowest, highest)];
    }),
  ];

  /** Contiguous runs of ink rows at a column, as [firstRow, lastRow] heights. */
  function inkBands(layout: ReturnType<typeof ribbonLayout>, c: number): Array<[number, number]> {
    const bands: Array<[number, number]> = [];
    let start: number | null = null;
    for (let r = 0; r < layout.rows.length; r++) {
      if (layout.ink(r, c)) {
        if (start === null) start = layout.rows[r];
      } else if (start !== null) {
        bands.push([start, layout.rows[r - 1]]);
        start = null;
      }
    }
    if (start !== null) bands.push([start, layout.rows[layout.rows.length - 1]]);
    return bands;
  }

  /** The column nearest a given share of the arc. */
  function colNear(cols: number[], arc: number): number {
    let best = 0;
    for (let c = 0; c < cols.length; c++) if (Math.abs(cols[c] - arc) < Math.abs(cols[best] - arc)) best = c;
    return best;
  }

  for (const [name, edges] of cases) {
    it(`draws five rules and only five for ${name}, at every column of the run`, () => {
      // Every column, not a sampled one: the wave-3 bottom stroke taught
      // that a test which walks less than the eye sees settles nothing.
      // Each column is either open run — exactly five bands, each centred
      // on a printed line — or the barline, one band spanning the staff
      // and stopping at its outer lines. There is no third shape a column
      // is allowed to have.
      const layout = ribbonLayout(edges.low, edges.high, arcM, tailM, lineHalf);
      for (let c = 0; c < layout.cols.length; c++) {
        const bands = inkBands(layout, c);
        if (bands.length === 1) {
          // The barline. Ink past the outer lines would BE a sixth line.
          expect(bands[0][0]).toBeGreaterThanOrEqual(LINE_STEPS[0] - MIDDLE - 0.2);
          expect(bands[0][1]).toBeLessThanOrEqual(LINE_STEPS[4] - MIDDLE + 0.2);
          expect(bands[0][0]).toBeLessThanOrEqual(LINE_STEPS[0] - MIDDLE + 0.2);
          expect(bands[0][1]).toBeGreaterThanOrEqual(LINE_STEPS[4] - MIDDLE - 0.2);
        } else {
          expect(bands.length).toBe(5);
          for (let b = 0; b < 5; b++) {
            const centre = (bands[b][0] + bands[b][1]) / 2 + MIDDLE;
            expect(centre).toBeCloseTo(LINE_STEPS[b], 5);
          }
        }
      }
    });

    it(`dissolves its margins too gently to counterfeit a rule, for ${name}`, () => {
      // A rule's shoulder climbs about 18 units of alpha per step; the fade
      // that once read as a sixth line climbed 1.2. Everything outside the
      // ink must stay an order of magnitude below the shoulder — a gradient
      // the eye reads as dissolve, never as mark. Checked at every column,
      // both margins: the bottom fade is shorter than the top's and has to
      // clear the same pin.
      const layout = ribbonLayout(edges.low, edges.high, arcM, tailM, lineHalf);
      for (let c = 0; c < layout.cols.length; c++) {
        for (let r = 0; r + 1 < layout.rows.length; r++) {
          if (layout.ink(r, c) || layout.ink(r + 1, c)) continue;
          const dy = layout.rows[r + 1] - layout.rows[r];
          if (dy < 1e-6) continue;
          const slope = Math.abs(layout.alpha(r + 1, c) - layout.alpha(r, c)) / dy;
          expect(slope).toBeLessThanOrEqual(0.65);
        }
      }
    });

    it(`fades both margins monotonically for ${name} — no structure out there to count`, () => {
      // A margin that dipped and recovered would put a dark band over a
      // bright sky, or a bright band over dark ground — either is a mark,
      // and a mark parallel to the staff is a line. Above the top rule the
      // paper may only ever get thinner going up; below the bottom rule,
      // only thinner going down.
      const layout = ribbonLayout(edges.low, edges.high, arcM, tailM, lineHalf);
      const c = colNear(layout.cols, arcM * 0.3);
      const topRule = LINE_STEPS[4] - MIDDLE;
      const bottomRule = LINE_STEPS[0] - MIDDLE;
      for (let r = 0; r + 1 < layout.rows.length; r++) {
        if (layout.rows[r] >= topRule) {
          expect(layout.alpha(r + 1, c)).toBeLessThanOrEqual(layout.alpha(r, c) + 1e-9);
        }
        if (layout.rows[r + 1] <= bottomRule) {
          expect(layout.alpha(r, c)).toBeLessThanOrEqual(layout.alpha(r + 1, c) + 1e-9);
        }
      }
    });
  }
});

describe('the imminent note is the boldest thing on the staff', () => {
  it('only ever grows on the way in, and is full at the barline', () => {
    let prev = flatEnvelope(0);
    for (let p = 0.01; p <= 1.0001; p += 0.01) {
      const env = flatEnvelope(p);
      expect(env.alpha).toBeGreaterThanOrEqual(prev.alpha - 1e-9);
      expect(env.scale).toBeGreaterThanOrEqual(prev.scale - 1e-9);
      prev = env;
    }
    expect(flatEnvelope(1).alpha).toBeCloseTo(1, 6);
    expect(flatEnvelope(1).scale).toBeGreaterThan(flatEnvelope(0.5).scale);
  });

  it('holds its arrival strength past the barline rather than snapping back', () => {
    expect(flatEnvelope(1.2)).toEqual(flatEnvelope(1));
  });
});

/**
 * Whether the two halves of this object are lit by the same model.
 *
 * The paper and the notes run two different shaders — one needs per-vertex
 * opacity, the other needs a glyph atlas, and `painterly.ts`'s material offers
 * neither — so the world's lighting model is evaluated here rather than there.
 * For most of the project's life the constants were copied across, and one of
 * them drifted and stayed drifted: `AMBIENT_STRENGTH` came down to 0.27 in
 * `painterly.ts` while the copy here stayed at 0.32, so the notes predicted a
 * world 19 per cent brighter than the shader was painting and `LIGHT_FLOOR`
 * fired late and small at exactly the dark hours it exists for. Nothing
 * failed, nothing looked obviously wrong, and it survived a wave of visual
 * critique.
 *
 * They are read out of the shader source now rather than copied. These tests
 * are what makes that safe.
 */
describe('the staff reads its lighting model rather than copying it', () => {
  const source = createPainterlyMaterial(createPainterlyGlobals(), {
    vertexColors: true,
  }).fragmentShader;

  for (const [name, recorded] of Object.entries(PAINTERLY_CONSTANTS)) {
    it(`finds ${name} in the painterly shader, and the fallback still matches it`, () => {
      // A sentinel no shader constant would ever be, so "found" and "fell
      // back" cannot be confused — the failure this whole arrangement is
      // guarding against is a silent fallback.
      const sentinel = -12345;
      const found = painterlyConstant(source, name, sentinel);
      expect(found).not.toBe(sentinel);
      expect(found).toBeCloseTo(recorded, 6);
    });
  }

  it('will not match a #define that does not start a line', () => {
    // Three's own preprocessor only substitutes an `#include` that starts a
    // line, and a probe in this project that ignored that quietly measured
    // nothing for a round. A directive mid-line is not a directive, and a
    // reader that matched one would happily pick up a number out of a
    // comment or a string.
    expect(painterlyConstant('float x = 1.0; #define SUN_STRENGTH 9.5', 'SUN_STRENGTH', 0.92)).toBe(
      0.92,
    );
    expect(painterlyConstant('// see #define SUN_STRENGTH 9.5 above', 'SUN_STRENGTH', 0.92)).toBe(
      0.92,
    );
    // …and it must still see its own success case, indented or not.
    expect(painterlyConstant('#define SUN_STRENGTH 9.5', 'SUN_STRENGTH', 0.92)).toBe(9.5);
    expect(painterlyConstant('  #define SUN_STRENGTH 9.5\n', 'SUN_STRENGTH', 0.92)).toBe(9.5);
  });
});

/**
 * The floor is quoted in relative luminance, so it has to be *paid* in
 * relative luminance.
 *
 * It was not. The lift was added as `FLOOR_WARMTH * lift`, and `FLOOR_WARMTH`
 * carries 0.7196 of a unit of luminance per unit of itself, so the surface
 * received 72 per cent of the light `LIGHT_FLOOR` promised — worst at the
 * darkest hours, where the lift is nearly all of the light there is. This is
 * the arithmetic that says so.
 */
describe('the light floor is paid in the units it is quoted in', () => {
  const luma = (c: Color) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;

  it('records the shortfall that made this necessary', () => {
    // The bug, preserved as a number so nobody has to rediscover it.
    expect(luma(new Color(FLOOR_WARMTH))).toBeCloseTo(0.7196, 3);
  });

  it('normalises the lamplight to carry exactly one unit of luminance', () => {
    expect(luma(unitLuminance(new Color(FLOOR_WARMTH)))).toBeCloseTo(1, 6);
  });

  it('leaves the hue exactly where it was — this is a scale, not a tint', () => {
    const raw = new Color(FLOOR_WARMTH);
    const paid = unitLuminance(new Color(FLOOR_WARMTH));
    expect(paid.r / paid.g).toBeCloseTo(raw.r / raw.g, 9);
    expect(paid.g / paid.b).toBeCloseTo(raw.g / raw.b, 9);
  });

  it('cannot divide by a black lamp', () => {
    const black = unitLuminance(new Color(0x000000));
    expect(Number.isFinite(black.r + black.g + black.b)).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Book Two: the signature on the paper (task 165)
// ---------------------------------------------------------------------------

import { CLEF_WIDTH } from '../../core/clef';
import { signatureGlyphs } from './SongNotes';
import { majorKey } from '../../core/notation';

describe('the key signature is engraved, not improvised', () => {
  it('draws nothing for Book One — null or C major', () => {
    expect(signatureGlyphs(null)).toEqual([]);
    expect(signatureGlyphs({ fifths: 0 })).toEqual([]);
  });

  it('engraves G major as one sharp on the F5 line', () => {
    expect(signatureGlyphs(majorKey('G'))).toEqual([{ cell: SHARP_CELL, step: 10 }]);
  });

  it('engraves the sharps in entry order at the standard treble steps', () => {
    const steps = signatureGlyphs(majorKey('E')).map((m) => m.step);
    expect(steps).toEqual([10, 7, 11, 8]); // F5 C5 G5 D5
    expect(new Set(signatureGlyphs(majorKey('E')).map((m) => m.cell))).toEqual(new Set([SHARP_CELL]));
  });

  it('engraves the flats in entry order, all with the flat mark', () => {
    const marks = signatureGlyphs(majorKey('Ab'));
    expect(marks.map((m) => m.step)).toEqual([6, 9, 5, 8]); // B4 E5 A4 D5
    expect(new Set(marks.map((m) => m.cell))).toEqual(new Set([FLAT_CELL]));
  });

  it('never carries more marks than the paper reserves instances for', () => {
    for (const name of ['C', 'G', 'D', 'A', 'E', 'F', 'Bb', 'Eb', 'Ab']) {
      expect(signatureGlyphs(majorKey(name)).length).toBeLessThanOrEqual(4);
    }
  });
});

describe('ledger lines in the note atlas (run 310)', () => {
  it('draws the ledger through middle C and A5 but above B3', () => {
    expect(ledgerOffsets(0)).toEqual([0]); // C4 on its ledger
    expect(ledgerOffsets(12)).toEqual([0]); // A5 on its ledger
    expect(ledgerOffsets(-1)).toEqual([1]); // B3 hangs under middle C
    expect(ledgerOffsets(-2)).toEqual([2, 0]); // A3: middle C's and its own
  });

  it('paints no ledger on a note on or around the staff', () => {
    for (let step = 1; step <= 11; step++) expect(ledgerOffsets(step), `step ${step}`).toEqual([]);
  });

  it('every song note below middle C that the books write gets a ledger above its head', () => {
    for (const song of [...SONGS, ...BOOK_TWO_SONGS]) {
      const key = songKey(song);
      for (const note of song.notes) {
        if (note.rest) continue;
        const step = key ? spellInKey(note.semitone, key).step : staffStepAt(note.semitone)!;
        if (step !== -1) continue;
        expect(ledgerOffsets(step), song.id).toEqual([1]);
      }
    }
  });
});

describe('the flat staff on a phone held upright (run 427)', () => {
  const PHONES = [
    [360, 740],
    [390, 844],
    [412, 915],
    [320, 568],
    [820, 1180],
  ] as const;

  it('keeps staff lines at least 10 px apart, whatever the lens', () => {
    for (const [w, h] of PHONES) {
      for (const fov of [40, 60, 75]) {
        const f = flatStaff(w / h, fov)!;
        const pxPerM = h / (2 * f.depth * Math.tan((fov * Math.PI) / 360));
        // STEP_M, through the one exported number that carries it.
        expect(f.stepShare * h * 2).toBeGreaterThanOrEqual(10);
        expect((f.stepShare * h) / pxPerM).toBeCloseTo(0.082, 5);
      }
    }
  });

  it('keeps every note either book writes in the lower half, clear of the corner buttons', () => {
    for (const [w, h] of PHONES) {
      const f = flatStaff(w / h, 60)!;
      const step = f.stepShare * h;
      const middle = h / 2 - (f.middleY * step) / 0.082;
      for (const song of [...SONGS, ...BOOK_TWO_SONGS]) {
        const key = songKey(song);
        for (const note of song.notes) {
          if (note.semitone === null || note.semitone === undefined) continue;
          const at = key ? spellInKey(note.semitone, key).step : staffStepAt(note.semitone);
          if (at === null) continue;
          const y = middle - (at - 6) * step;
          expect(y - step).toBeGreaterThan(h / 2);
          expect(y + step).toBeLessThan(h - 40);
        }
      }
    }
  });

  it('never lets two heads touch, even in the fastest bar', () => {
    let shortest = Infinity;
    for (const song of [...SONGS, ...BOOK_TWO_SONGS]) {
      for (const note of song.notes) shortest = Math.min(shortest, note.beats);
    }
    const fastest = Math.max(...INSTRUMENTS.map((i) => i.tempoFeel));
    const gapMs = shortest * beatIntervalMs(BASE_BPM * fastest);
    const headM = headHalfSteps() * 0.082 * 2 * (28 / 21) * flatEnvelope(1).scale;
    for (const [w, h] of PHONES) {
      for (const marks of [0, 1, 2, 3, 4]) {
        const f = flatStaff(w / h, 60, marks)!;
        expect((f.arcM * gapMs) / TRAVEL_TIME_MS).toBeGreaterThan(headM);
      }
    }
  });

  it('prints a signature in order from the left, on the paper', () => {
    // Left on the flat staff is further before the barline.
    for (let i = 1; i < 4; i++) {
      expect(signatureArcM(i, 4)).toBeGreaterThan(signatureArcM(i - 1, 4));
    }
    const f = flatStaff(390 / 844, 60, 4)!;
    expect(-signatureArcM(0, 4)).toBeLessThan(f.tailM);
  });

  it('has room at the left for a whole clef, clear of the key and of notes gone by (M28)', () => {
    for (const [w, h] of PHONES) {
      for (const marks of [0, 1, 2, 3, 4]) {
        const f = flatStaff(w / h, 60, marks)!;
        const clef = clefSpanM(marks);
        expect(clef.left).toBeGreaterThan(-f.tailM);
        // Seven spaces tall means 2.3 wide: engraved size, never squeezed.
        expect(clef.right - clef.left).toBeCloseTo(CLEF_WIDTH * 2 * 0.082, 5);
        // A mark of the key is 0.13 m across.
        if (marks) expect(clef.right).toBeLessThan(signatureArcM(0, marks) - 0.065);
        // The last a gone-by note is seen: how far it has drifted, and half its head.
        expect(Math.max(clef.right, marks ? signatureArcM(marks - 1, marks) + 0.065 : -9)).toBeLessThan(-0.3);
      }
    }
  });

  it('still shows a note a second and a half before its beat, with a clef and three flats (M28)', () => {
    for (const [w, h] of PHONES) {
      for (const marks of [0, 1, 2, 3]) {
        const f = flatStaff(w / h, 60, marks)!;
        const toEdge = f.arcM - FLAT_BORN_PAST_M - headHalfSteps() * 0.082 * (28 / 21);
        expect((toEdge / f.arcM) * TRAVEL_TIME_MS).toBeGreaterThan(1500);
      }
    }
  });

  it('draws a head at its engraved size until it lands', () => {
    for (let p = 0; p <= 0.45; p += 0.05) expect(flatEnvelope(p).scale).toBe(1);
    expect(flatEnvelope(1).alpha).toBe(1);
    // Dark enough to read while it is still coming (tools/staff-contrast.mjs).
    expect(flatEnvelope(0.4).alpha).toBeGreaterThanOrEqual(0.9);
  });

  it('draws the next note to tap last, over the ones behind it and the ones answered', () => {
    const order = [
      { state: 'struck', hitTimeMs: 0 },
      { state: 'travelling', hitTimeMs: 300 },
      { state: 'travelling', hitTimeMs: 600 },
    ] as const;
    expect([...order].sort(paintOrder).map((n) => n.hitTimeMs)).toEqual([0, 600, 300]);
  });
});

describe('the flat staff on a wide screen (run 458, M30)', () => {
  /** Phones on their side with their notches, a tablet, a folding phone's edge, desktops. */
  const WIDE = [
    [740, 360, 40],
    [844, 390, 59],
    [667, 375, 0],
    [915, 412, 40],
    [568, 320, 0],
    [1024, 768, 0],
    [1180, 820, 0],
    [1280, 720, 0],
    [1920, 1080, 0],
  ] as const;

  /** The staff in CSS pixels. */
  const onScreen = (w: number, h: number, marks: number) => {
    const f = flatStaff(w / h, 50, marks)!;
    const px = (f.stepShare * h) / 0.082;
    const x = (m: number) => w / 2 + m * px;
    return { f, px, step: f.stepShare * h, left: x(f.barX - f.tailM), right: x(f.barX + f.arcM), middle: h / 2 - f.middleY * px };
  };

  it('stands between the marks in the corners, notch or none, in any key', () => {
    for (const [w, h, side] of WIDE) {
      const chrome = hudChrome({ width: w, height: h, insets: { left: side, right: side, bottom: side ? 21 : 0 } });
      for (const marks of [0, 1, 2, 3, 4]) {
        const at = onScreen(w, h, marks);
        for (const box of [chrome.sound, chrome.instrument]) {
          expect(at.left, `${w}x${h}, ${marks} marks`).toBeGreaterThanOrEqual(box.left + box.width);
        }
        expect(at.right, `${w}x${h}, ${marks} marks`).toBeLessThanOrEqual(chrome.song.left);
      }
    }
  });

  it('keeps lines 14 px apart or more, and every note of both books on the screen', () => {
    for (const [w, h] of WIDE) {
      const at = onScreen(w, h, 0);
      expect(at.step * 2, `${w}x${h}`).toBeGreaterThanOrEqual(14);
      for (const song of [...SONGS, ...BOOK_TWO_SONGS]) {
        const key = songKey(song);
        for (const note of song.notes) {
          if (note.semitone === null || note.semitone === undefined) continue;
          const step = key ? spellInKey(note.semitone, key).step : staffStepAt(note.semitone);
          if (step === null) continue;
          const y = at.middle - (step - 6) * at.step;
          expect(y - at.step).toBeGreaterThan(h / 2);
          expect(y + at.step).toBeLessThan(h - 6);
        }
      }
    }
  });

  it('never lets two heads touch, even in the fastest bar', () => {
    let shortest = Infinity;
    for (const song of [...SONGS, ...BOOK_TWO_SONGS]) {
      for (const note of song.notes) shortest = Math.min(shortest, note.beats);
    }
    const gapMs = shortest * beatIntervalMs(BASE_BPM * Math.max(...INSTRUMENTS.map((i) => i.tempoFeel)));
    const headM = headHalfSteps() * 0.082 * 2 * (28 / 21) * flatEnvelope(1).scale;
    expect((flatStaff(844 / 390, 50)!.arcM * gapMs) / TRAVEL_TIME_MS).toBeGreaterThan(headM);
  });
});

describe('note values in the atlas (run 501)', () => {
  it('gives every step at every length a cell of its own, inside the picture', () => {
    const cells = [SHARP_CELL, FLAT_CELL, ...NOTE_VALUES.map(restCellFor)];
    for (let step = -2; step <= 12; step++) for (const beats of NOTE_VALUES) cells.push(cellFor(step, beats));
    expect(new Set(cells).size).toBe(cells.length);
    for (const cell of cells) expect(cell).toBeLessThan(ATLAS_COLS * ATLAS_ROWS);
  });

  it('draws a step past the range as the same letter, an octave in', () => {
    expect(cellFor(13, 2)).toBe(cellFor(6, 2));
    expect(cellFor(-3, 1)).toBe(cellFor(4, 1));
  });
});

describe('bar lines (run 503)', () => {
  const songs = [...SONGS, ...BOOK_TWO_SONGS];
  const FOV = 50;
  const SHAPES = [360 / 740, 390 / 844, 844 / 390];
  /** Half a head, in metres of arc, and an eighth's tail, which reaches a space right of its head. */
  const HEAD_M = HEAD_RX * 2 * 0.082;
  const TAIL_M = 0.164;
  /** Three pixels at 360 wide: what the tip may lap in the tightest tune, three flats on the quickest instrument. */
  const TIP_M = 0.024;

  it('stands in front of the first note of every bar, and nowhere else', () => {
    for (const song of songs) {
      const pickup = song.pickupBeats ?? 0;
      const interval = beatIntervalMs(BASE_BPM);
      const opened = expandSong(song, BASE_BPM).filter((b) => b.opensBar);
      const expected: number[] = [];
      for (let at = pickup; at < songLengthBeats(song); at += song.beatsPerBar) expected.push(at);
      expect(opened.map((b) => Math.round((b.hitTimeMs / interval - 1) * 100) / 100), song.id).toEqual(expected);
    }
  });

  it('touches neither the note after it nor the one before', () => {
    const fastest = Math.max(...INSTRUMENTS.map((i) => i.tempoFeel));
    for (const song of songs) {
      const beats = expandSong(song, BASE_BPM * fastest);
      beats.forEach((beat, i) => {
        if (!beat.opensBar || i === 0) return;
        for (const aspect of SHAPES) {
          const staff = flatStaff(aspect, FOV, Math.abs(songKey(song)?.fifths ?? 0))!;
          const gapMs = beat.hitTimeMs - beats[i - 1].hitTimeMs;
          const line = barLineAt(0.3, staff.arcM, gapMs)!;
          const after = staff.arcM * 0.7 - line.arc;
          const before = (gapMs / TRAVEL_TIME_MS) * staff.arcM - after;
          expect(after, song.id).toBeGreaterThan(HEAD_M);
          expect(before, song.id).toBeGreaterThan(beats[i - 1].beats === 0.5 ? TAIL_M - TIP_M : HEAD_M);
        }
      });
    }
  });

  it('is gone before it reaches the line the notes are tapped at', () => {
    for (const aspect of SHAPES) {
      const { arcM } = flatStaff(aspect, FOV)!;
      let seen = 0;
      for (let p = 0; p <= 1.4; p += 0.005) {
        const line = barLineAt(p, arcM);
        if (!line) continue;
        seen = Math.max(seen, line.alpha);
        // Two heads clear of it, at the least.
        expect(line.arc).toBeGreaterThan(HEAD_M * 2);
      }
      expect(seen).toBeGreaterThan(0.85);
    }
  });
});

describe('a note that has gone by gives way to the one behind it (run 616)', () => {
  const EIGHTH = 0.35;
  it('keeps a head clear of the note to tap', () => {
    // Left to itself it would stand 0.13 m past the barline when the next eighth is on it.
    const { arc, room } = giveWay(-0.13, 0, EIGHTH);
    expect(arc).toBeLessThanOrEqual(-0.21);
    expect(room).toBe(1);
  });
  it('moves nothing that already has room', () => {
    expect(giveWay(-0.13, 0.4, EIGHTH)).toEqual({ arc: -0.13, room: 1 });
  });
  it('never moves a note further than it was written', () => {
    expect(giveWay(-0.01, 0.09, 0.1).arc).toBeCloseTo(-0.01);
    expect(giveWay(-0.05, -0.05, 0).arc).toBeCloseTo(-0.05);
  });
  it('stops short of the clef, and goes out there when it is crowded', () => {
    const { arc, room } = giveWay(-0.2, -0.24, EIGHTH);
    expect(arc).toBe(-0.25);
    expect(room).toBe(0);
  });
});

describe('a note in time is seen to be answered on pale paper (run 620)', () => {
  const luminance = (c: Color) => c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722;
  it('every instrument throws sparks with an edge well under the paper, in its own hue', () => {
    for (const { id, color, accent } of INSTRUMENTS) {
      for (const [hex, most] of [[color, 0.14], [accent, 0.26]] as const) {
        const spark = sparkColor(hex, most);
        expect(luminance(spark), id).toBeLessThanOrEqual(most + 1e-9);
        const was = new Color(hex);
        const order = (c: Color) => [c.r, c.g, c.b].map((v, i) => [v, i] as const).sort((a, b) => b[0] - a[0]).map(([, i]) => i);
        expect(order(spark), id).toEqual(order(was));
      }
    }
  });
});

describe('a hollow note stays while it sounds (run 623)', () => {
  const beat = (index: number, hitTimeMs: number, beats: number) => ({ index, hitTimeMs, beats, semitone: 0 });
  it('lasts as long as it is written, and a short note does not stay', () => {
    expect(heldForMs(beat(1, 650, 4), beat(0, 0, 1), beat(2, 3250, 1))).toBe(2600);
    expect(heldForMs(beat(1, 650, 1), beat(0, 0, 1), beat(2, 1300, 1))).toBe(0);
  });
  it("a tune's last note goes by the one before it", () => {
    expect(heldForMs(beat(1, 650, 4), beat(0, 0, 1), undefined)).toBe(2600);
  });
  it('can be read until near its end, never grows darker, and is gone when it ends', () => {
    let last = Infinity;
    for (let t = 0; t <= 2600; t += 20) {
      const a = heldAlpha(t, 2600);
      expect(a).toBeLessThanOrEqual(last);
      if (t <= 2300) expect(a).toBeGreaterThan(0.5);
      last = a;
    }
    expect(last).toBe(0);
  });
});
