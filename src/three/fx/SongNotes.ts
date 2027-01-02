/**
 * The staff: a sheet of paper laid flat to the glass, with the notes coming
 * from the right toward a barline on the left, the way music is read.
 *
 * It lives in the camera's own space, so it is level and still whatever the
 * camera does, and it is always drawn over the world. `flatStaff` says where
 * it lies on a frame; everything else here is placed against its answer.
 *
 * Four shapes came before it, all of them standing in the world: wires down
 * the road, a plank at the roadside, a ribbon running up the road, and that
 * ribbon on wide screens only. Each made the player read a staff in
 * perspective, and on a phone the lines came out bent and the heads on top of
 * each other (runs 427 and 458). The last of that code went in run 460; git has it.
 *
 * The notation is real and stays real. A glyph sits at its **true staff
 * step** (`core/notation.ts` owns that mapping and this file does not
 * second-guess it), wears its own stem direction by the engraving rule, gets
 * a ledger line when it needs one, and carries its letter name in the head.
 * If a choice would make a note prettier and wrong, the note stays right.
 *
 * How it draws, and why:
 *
 * - **The ink is geometry, not a texture.** Each rule and the barline are
 *   their own narrow bands of dark vertex colour with a shoulder either side,
 *   so they are crisp at any size.
 * - **One glyph atlas, generated on a canvas at construction.** Every step at
 *   every note value (`core/noteShape.ts`), the rests and the accidentals. No
 *   font file is fetched.
 * - **Masks, not pictures.** Alpha is the glyph, green its letter, blue the
 *   inside of an open head, red marks the whole of an open note. The head is
 *   tinted by the instrument and its letter is cream, the one colour DESIGN.md
 *   reserves for notation; an open head is the same two the other way round.
 * - **The imminent note is the boldest thing on the staff.** See `flatEnvelope`.
 * - **Lit by the world.** Neither the paper nor the glyphs can run
 *   `painterly.ts`'s material, so its lighting model is evaluated on the CPU
 *   from the scene's shared uniforms, with the shader's own constants read
 *   out of the shader source (see `painterlyConstant`), and handed to both.
 *   A head keeps a fixed ratio to its paper, which holds it legible from noon
 *   to dusk without a second set of colours.
 *
 * Nothing here flashes and nothing shakes. A hit blooms and scatters in the
 * instrument's colour along its own `noteMotion`; a miss softens toward paper
 * and fades. There is no red anywhere in this file, and there is not going to
 * be: missing a note in this game costs a little warmth and nothing else,
 * and the visuals are not allowed to say otherwise.
 */

import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DynamicDrawUsage,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  Mesh,
  Object3D,
  PerspectiveCamera,
  ShaderMaterial,
  Vector3,
  type IUniform,
} from 'three';
import { TRAVEL_TIME_MS, scrollProgress } from '../../core/beats';
import { HEAD_RY, NOTE_VALUES, noteShape, openHeadPath, paintNote, paintRest, valueIndex } from '../../core/noteShape';
import { CLEF_BOX, CLEF_HEIGHT, CLEF_STEP, CLEF_WIDTH, paintClef } from '../../core/clef';
import { isWideFrame } from '../../core/frameShape';
import type { Instrument } from '../../core/instruments';
import {
  FLAT_SIGNATURE_STEPS,
  SHARP_SIGNATURE_STEPS,
  alteredLetters,
  ledgerLineSteps,
  letterForStep,
  markInKey,
  solfegeAtStep,
  stepInKey,
  stemDown,
  type KeySignature,
} from '../../core/notation';
import type { Judgement } from '../../core/performance';
import { currentLabelStyle } from '../../core/scaffoldStorage';
import type { SongBeat } from '../../core/song';
import { ANSWER_MS, ANSWER_OUT_MS, answerAlpha, letterShown, owesAnswer } from '../../core/reveal';
import { staffPresence } from '../../core/staffReturn';
import {
  createPainterlyGlobals,
  createPainterlyMaterial,
  type PainterlyGlobals,
} from '../painterly';
import { NOTATION_LAYER } from '../render/notationPass';

/** What `currentLabelStyle()` answers — named here so the glyph code below reads. */
type LabelStyle = ReturnType<typeof currentLabelStyle>;

/**
 * One diatonic step, in metres. Two steps make a staff space, so the printed
 * staff (E4 to F5) is eight steps. `flatStaff` picks the depth at which a step
 * covers the wanted share of the screen, so this is only the unit the rest of
 * the file is sized in.
 */
const STEP_M = 0.082;

/** The five printed lines of the treble staff: E4 G4 B4 D5 F5. */
const LINE_STEPS = [2, 4, 6, 8, 10];

/** B4, the middle line — the step the whole stave is hung from. */
const MIDDLE_STEP = 6;

/**
 * How far a note drifts past the barline before it comes to rest. A bounded
 * drift rather than a speed: a gone-by note must stop short of the clef.
 */
const PAST_DRIFT_M = 0.25;

/**
 * How near a coming note may get to one that has gone by, middle to middle: a
 * head and a sliver of paper. The drift slows a gone-by note down, and an
 * eighth later the note to tap used to land half on top of it (run 616).
 */
const PAST_CLEAR_M = 0.235;
/** Pushed this far beyond the end of its drift, a gone-by note is out. */
const PAST_CROWDED_M = 0.12;

/** How long a note stays visible after its window has closed, drifting past. */
const PAST_MS = 620;

/**
 * How long an unstruck note keeps its full ink after the hit moment, before
 * it starts to fade toward gone-by.
 *
 * Zero was the urgency inversion the wave-2 critique named: the note AT the
 * barline — the one to tap NOW — began dissolving at the exact moment it
 * mattered most, so the most urgent mark on the ribbon was the least legible
 * one. The judge's own late tail runs about two good-windows past the beat
 * (`core/performance.ts`), and a note the player is still allowed to play is
 * a note that must still look playable. `soften` takes over the moment the
 * judge actually rules it missed; this grace only covers the gap before that
 * ruling, and the fade that follows still completes inside `PAST_MS`, which
 * is when `harvest` culls.
 */
const PAST_GRACE_MS = 260;

/** How long a struck note's bloom lasts. */
const STRIKE_MS = 420;

/**
 * A hollow note, two beats or more, stays on the paper for as long as it sounds
 * (M210, run 623). It used to be gone as fast as a short one, so after the long note
 * that ends a line the staff stood empty while the note was still to be heard.
 */
const HELD_BEATS = 2;
/** The end of a held note, in which it goes. At once when the next is struck. */
const HELD_OUT_MS = 260;
/** How much of its ink is left when it goes: it dies away as the string does. */
const HELD_LAST_INK = 0.5;

/** The waiting note's ring: how wide it grows, in staff metres, and how often one goes out. */
const RING_M = 0.95;
const RING_PERIOD_SEC = 1.5;
/** The outermost ring as a share of the quad's half width: 0.92, and half the ink it is drawn with. */
const RING_REACH = 0.94;
/** Never smaller than this, or it would be hidden behind the head it goes out from. */
const RING_LEAST_M = 0.48;

/** The ring's size in staff metres where the nearest button is `roomM` from the note (M157). */
export function ringSizeM(roomM: number): number {
  return clamp((roomM * 2) / RING_REACH, RING_LEAST_M, RING_M);
}

/**
 * The end of a note's flight, as shares of it: between the first two the ink
 * climbs to full, and from `SWELL_START` the glyph swells to `ARRIVAL_SWELL`, so
 * the note at the barline is the boldest mark on the staff. See `flatEnvelope`.
 * The swell is late, and a note shorter than a beat has none: quick notes stand
 * so close on a phone that swelling joined them up (run 651, `noteGap.test.ts`).
 */
const URGENCY_START = 0.45;
const URGENCY_END = 0.95;
const SWELL_START = 0.84;
const ARRIVAL_SWELL = 1.14;

/** Instances reserved for glyphs. A bar of eighths at this travel time needs ten. */
const MAX_GLYPHS = 28;

// --- Book Two: the key signature on the paper (task 165) -------------------
//
// A keyed song's staff carries its signature the way a printed line does:
// the accidentals at their fixed staff positions, staggered in the order they
// enter the key, between the clef and the place a gone-by note comes to rest.

/** The most accidentals a supported signature carries (±4 — see notation.ts). */
const SIGNATURE_MAX = 4;
const TOTAL_GLYPHS = MAX_GLYPHS + SIGNATURE_MAX;

/** The lowest and highest steps a song may write (songs.test.ts enforces it). */
const LOWEST_DRAWN_STEP = -2;
const HIGHEST_DRAWN_STEP = 12;
/** The atlas: every step at every length, then a rest of every length, then the accidentals. */
const NOTE_CELLS = (HIGHEST_DRAWN_STEP - LOWEST_DRAWN_STEP + 1) * NOTE_VALUES.length;
const FIRST_REST_CELL = NOTE_CELLS;
export const SHARP_CELL = FIRST_REST_CELL + NOTE_VALUES.length;
export const FLAT_CELL = SHARP_CELL + 1;
const NATURAL_CELL = SHARP_CELL + 2;
const SIGNATURE_SCALE = 0.72;

/**
 * The signature's marks for a key: which atlas cell, at which staff step, in
 * entry order. Pure, so the test can pin the engraving (G major = one sharp
 * on F5's line; flats descend from B4). Null or C answers none.
 */
export function signatureGlyphs(key: KeySignature | null): Array<{ cell: number; step: number }> {
  if (!key || !Number.isFinite(key.fifths) || key.fifths === 0) return [];
  const steps = key.fifths > 0 ? SHARP_SIGNATURE_STEPS : FLAT_SIGNATURE_STEPS;
  const cell = key.fifths > 0 ? SHARP_CELL : FLAT_CELL;
  return alteredLetters(key).map((_, i) => ({ cell, step: steps[i] }));
}

/**
 * Cream. Reserved for notation everywhere in this game, and used here for
 * the letters.
 *
 * It is the lightest albedo in this file and it is still only an albedo —
 * what it actually renders at is whatever the sky is giving the staff that
 * hour. `PAPER` is its near neighbour on purpose (run 620): an open head's
 * middle is the sheet showing through.
 */
const INK = 0xfaf1de;

/**
 * How far the note head is darkened from the instrument's own colour.
 *
 * A multiplier rather than a fixed dark brown so the six instruments still
 * differ from each other in hue — a bell's head is a cold dark blue-grey and
 * a drum's a warm near-black — while all of them are dark enough that the
 * cream letter reads. See `setInstrument`.
 */
const HEAD_INK = 0.3;

/**
 * The most light any head may give back, as linear luminance (run 537).
 *
 * One multiplier for every instrument left the pale ones pale: the lute,
 * which everybody starts with, and the reed flute gave back 0.093, and at
 * dusk stood a hair over 3 to 1 on their paper, under it on some days. The
 * drum and the hurdy-gurdy were always below this and are as they were.
 * `INSTRUMENT=reed-flute tools/staff-contrast.mjs`.
 */
export const HEAD_LUMINANCE = 0.055;

/** An instrument's note-head colour: its own hue, dark enough to be read on paper. */
export function headColor(hex: number, into = new Color()): Color {
  into.setHex(hex).multiplyScalar(HEAD_INK);
  const luminance = into.r * 0.2126 + into.g * 0.7152 + into.b * 0.0722;
  return luminance > HEAD_LUMINANCE ? into.multiplyScalar(HEAD_LUMINANCE / luminance) : into;
}

/**
 * A spark's colour on the paper (run 620): the instrument's hue, richer, and at
 * most `luminance`. Sparks were light added to the picture, and light added to
 * cream is cream: the answer to a note in time could hardly be seen.
 */
export function sparkColor(hex: number, luminance: number, into = new Color()): Color {
  into.setHex(hex);
  const grey = Math.min(into.r, into.g, into.b) * 0.8;
  into.setRGB(into.r - grey, into.g - grey, into.b - grey);
  const now = into.r * 0.2126 + into.g * 0.7152 + into.b * 0.0722;
  return now > luminance ? into.multiplyScalar(luminance / now) : into;
}

/**
 * What a softened note's *head* fades toward: the paper, not a warning colour.
 *
 * A missed note is a note that went past, which is a thing that happens
 * while you are learning a tune. It goes quiet and grey-cream and drifts on.
 */
const PALE = 0xa1927a;

/**
 * What a softened note's *letter* fades toward, and why there has to be a
 * second colour here at all.
 *
 * A live note is a cream letter inside a dark head. Fading only the head to
 * PALE keeps the letter cream, and cream on grey-cream is nothing: measured
 * on a golden-hour busk, the letter separated from its own head by a ratio of
 * 1.27 against the live note's 5.29. STATE's claim that a miss "costs a
 * dimmed note and never information" was not true — a letter at 1.27 is
 * information lost, and this file is not allowed to lose a pitch.
 *
 * THOSE TWO NUMBERS ARE NOT WCAG RATIOS AND HAVE COST A ROUND EACH. They are
 * recorded here without units, which is the fault; the ninth visual critique
 * read them as WCAG contrast, found 3.67 where this comment says 5.29, and
 * reported the project's number one rule broken. It was not. The metric that
 * lands on 5.25 for that frame is HSP perceived brightness. In WCAG, on the
 * same pixels: live 3.67 before `LIGHT_FLOOR` was raised and 5.93 after, and
 * a fully softened note 2.03 before and about 3.5 after. The argument is
 * unchanged and still correct — the failure it describes was a *ratio near
 * one*, which is a ratio near one in every metric. Quote units next time.
 *
 * Darkening PALE instead was measured and does not reach: PALE and INK are
 * only 1.36 apart as albedos, so no amount of head-darkening that still reads
 * as *faded* can put a cream letter clear of it.
 *
 * So the letter turns over with the head. A gone-past note stops being a
 * lit-up head with a bright letter and becomes ink on paper — which is what
 * notation printed in a book looks like, and is exactly as legible.
 */
const PALE_INK = 0x352d24;

/** A little over three staff spaces, so a stem is long enough to be one. */
const ATLAS_CELL_PX = 144;
export const ATLAS_COLS = 10;
export const ATLAS_ROWS = 10;
/** One staff step in atlas pixels. */
export const STEP_PX = 22.8;

/**
 * Half-thickness of a staff line, in diatonic steps.
 *
 * Engraving puts a staff line at about an eighth of a staff space, and a
 * space is two steps, so an eighth of a space is 0.125 steps across and this
 * is half of it.
 */
const LINE_HALF_STEPS = 0.062;

/** Half-thickness of the barline, same units. A thin barline is thicker than a rule. */
const BAR_HALF_STEPS = 0.17;

/**
 * How far the ink's edge is allowed to soften, in diatonic steps.
 *
 * Down from 0.10, and that is a fix rather than a taste change. At 0.10 the
 * shoulder was **one and a half times the rule's own half-thickness**: a
 * two-pixel core inside a six-pixel ramp, which is not a printed rule, it is
 * a smudge with a dark middle. Worse, a mark whose edge is mostly ramp has no
 * fixed apparent position — any variation in the value behind it slides the
 * perceived edge — so the plank's rules picked up a hand-drawn waver from the
 * material's own grain and read as damage at high pixel ratios.
 *
 * At 0.05 the ramp is about four fifths of the core, which still resolves the
 * one thing a shoulder is for: a hard edge on a near-horizontal line at this
 * range aliases into a dotted line, and a dotted staff line is worse than a
 * soft one. Written in steps rather than in metres so it keeps its proportion
 * to the rule.
 */
const INK_SOFT_STEPS = 0.05;

/**
 * The thin lines between bars (run 503). Each comes along with the first note of
 * its bar, this far in front of it: clear of that head, and of an eighth's tail
 * on the note before.
 *
 * It must never be taken for the line the notes are tapped at. That one is
 * thick and still. These are as thin as a rule, and are gone well before they
 * get there: a line meeting a line just ahead of the note would say "now" too soon.
 */
const BAR_LINE_BEFORE_M = 0.15;
/** How far an eighth's tail reaches right of its head: a quick tune on a narrow phone pushes the line closer. */
const TAIL_REACH_M = 0.14;
/** But never nearer than this to the head it belongs to. */
const BAR_LINE_NEAREST_M = 0.115;
const BAR_LINE_FADES_M = 0.62;
const BAR_LINE_GONE_M = 0.3;
/** More than a phone or a wide screen can hold at once: the shortest bar is three beats. */
const MAX_BAR_LINES = 3;

/**
 * The paper.
 *
 * A previous shape of this file stood a strip of pale manuscript behind the
 * stave and it was built and thrown away, correctly: a translucent card
 * cannot be seen against a pale background, so at sunset it vanished over its
 * top half and showed as a patch of fog over its bottom half. The lesson
 * taken from that was "no translucency", and the lesson was wrong twice over.
 *
 * What actually failed was a translucent card *whose ink was as translucent
 * as its paper*, standing face-on in front of a sky. This paper does not have
 * that problem: it is nearly solid, and its ink more so.
 *
 * It is the songbook's cream (run 620), the same sheet the tune's name, the
 * fire's page and the fire's own staff are on. It was a cool grey veil, chosen
 * when the staff lay in the world and had to part from a golden field by hue.
 * Flat to the glass and nearly solid it parts by value, and the grey was mud:
 * ruts and planks showed through between the lines, like lines of their own.
 */
const PAPER = 0xf1e6cd;

/**
 * Opacity of the paper and of the ink. The staff is what is being read, so its
 * paper is solid but for a breath (runs 444, 620): at half strength dark heads stood on dark
 * road, 1.1 to 1 at night. A floor at every hour: `tools/staff-contrast.mjs`.
 */
const PAPER_ALPHA = 0.94;
const INK_ALPHA = 0.96;

/**
 * The ink, as a multiplier on the paper rather than a colour of its own.
 *
 * Written this way because it is a stain in the paper, and a stain is not a
 * different hue from the thing it soaked into. Multiplying means the one
 * number that actually matters — how dark a rule is *relative to its paper* —
 * is stated directly instead of being the accident of two absolute colours.
 *
 * Three plain numbers rather than a hex, because these are linear reflectance
 * ratios and not a colour anyone should be tempted to read off a swatch. A
 * little cooler in blue than in red, which is what a dark stain does on warm
 * paper.
 */
const RULE_INK: readonly [number, number, number] = [0.06, 0.053, 0.056];

/**
 * How far the paper reaches past the notation it is carrying, and how much of
 * that reach is spent dissolving, in diatonic steps.
 *
 * This replaces the plank's `BOARD_MARGIN_STEPS`, and it replaces a whole
 * argument with it. The plank reserved 3.5 steps above the top line and below
 * the bottom one **at all times**, because it had a silhouette and the
 * silhouette had to be big enough for the highest and lowest notes the entire
 * songbook can ask for — Old MacDonald's A5 at step 12 and Mary's C4 at step
 * 0, each with a ledger line and half a note head and a bevel to clear. That
 * reserve was correct and it was also 45 per cent of the plank's height,
 * blank, in every frame where the tune sat inside the staff.
 *
 * A veil does not have that problem, because it has no silhouette to size. The
 * paper is full strength across whatever the tune *currently on the road* is
 * using, and fades to nothing over `PAPER_FADE_STEPS` beyond it. A tune in
 * the middle of the staff gets a narrow ribbon; Old MacDonald's top A gets
 * paper up there when it needs it, and the change between the two is invisible
 * because there is no edge to move — only the point where the paper has
 * already gone.
 *
 * `PAPER_CLEAR_STEPS` is the full-strength reach past the outermost printed
 * thing: half a note head (0.92 steps through `glyphWorldSize`) plus a little,
 * so a head and its ledger line never sit in the dissolving part where the
 * rule under them would be fading. `songNotes.test.ts` pins both against the
 * songbook's actual range.
 *
 * The fade's length is not a taste number — it is the answer to the sixth
 * staff line two critics pixel-counted and three could not see, and the
 * dispute was settled by measurement before this was changed. The ribbon's
 * geometry carries exactly five ink bands (the test below walks it), but at
 * 0.95 steps the dissolve was so short that the boundary where full-strength
 * paper meets the fade rendered as a crisp dark transition two to three
 * pixels tall — the same thickness as a rule, at both counting thresholds.
 * Worse, for a tune that reaches G5 the top boundary sits at step 12.15,
 * which is 2.1 steps above the F5 line: within a few per cent of exactly one
 * staff space. A rule-thick dark band, one rule-gap above the top rule, IS a
 * sixth line to any honest eye, and this is a music-teaching game. The
 * critics who counted five were looking at tunes or hours where the boundary
 * fell elsewhere or against a dim sky.
 *
 * At 2.5 steps, sampled through four intermediate rows, the steepest alpha
 * gradient anywhere in the margin is about 0.6 per step against the 18 per
 * step of a real rule's shoulder — a gradient, not a mark. The test pins the
 * ratio so nobody re-tightens the fade back into a line.
 */
const PAPER_CLEAR_STEPS = 1.15;
const PAPER_FADE_STEPS = 2.5;

/**
 * The bottom margin's own fade, shorter than the top's.
 *
 * The two margins dissolve over different worlds. The top dissolves into sky
 * and hills, where nothing has ink of its own and a long gradient is free.
 * The bottom dissolves toward the road, and the road carries genuine dark
 * strokes — ruts, edge shadow — that show through any translucent paper laid
 * over them and read as rules when they do. So the
 * bottom margin is as short as the no-counterfeit pin allows: at 2.2 steps
 * the steepest alpha gradient is just under the 0.65 per step the test holds.
 */
const PAPER_FADE_BOTTOM_STEPS = 2.2;

/** Where along the run the paper starts to dissolve: nothing recedes, so almost at its end. */
const FAR_FADE_START = 0.88;
/** The same on the left, where the clef has to stand on whole lines, as a share of the tail. */
const NEAR_FADE_SHARE = 0.08;

/**
 * The value the staff's own light is not allowed to fall below, as relative
 * luminance.
 *
 * This is the one concession in the file and it is worth stating exactly what
 * it is and what bought it.
 *
 * A surface stood on edge and turned across the road is never lit by the sun.
 * Not at dusk, when the sun is behind it; not at noon either, when the sun is
 * overhead and its face is edge-on to the light. Measured against the world's
 * own shared uniforms across the day, the light arriving on that face runs
 * from about 0.14 at midday down to 0.04 at last light, and it is essentially
 * all ambient. That is the correct answer and the rest of the world lives
 * with it — the bard's own front is dark in every one of these frames.
 *
 * The notation cannot. Shot at the dusk key with nothing but the world's
 * light, the contrast between a note's letter and its own head fell to 1.16,
 * with the letter sitting *below* the frame's median value: the pitch letters
 * were gone, and DESIGN's pedagogy section is not a thing that can be traded
 * for a nicer picture. So the light on the staff is given a floor, and the
 * shortfall is made up in the colour of lamplight.
 *
 * --- 0.17 to 0.30, and the arithmetic that forced it -------------------
 *
 * The ninth visual critique returned `pitchReadable: false` — the first false
 * in nine — with a letter-to-head contrast of 3.67:1 against a 7:1 hold.
 * Three things were measured before anything was changed, and all three
 * matter to whoever reads this next.
 *
 * FIRST, 3.67 WAS RIGHT. It is the WCAG ratio, `(L+0.05)/(L+0.05)` on
 * relative luminance, and it reproduced exactly, predicted from this file's
 * own albedos through `uLight`, ACES and the sRGB encode, agreeing to the
 * byte.
 *
 * SECOND, IT WAS NOT A REGRESSION. A control build of the commit whose
 * comment recorded "5.29" measured 3.67 too. There was no good state to
 * restore, which is why this had to be fixed forward rather than reverted.
 *
 * THIRD, 7:1 IS UNREACHABLE AND THE HOLD WAS WRONG, NOT THE GAME. Sweeping
 * the light through every value from a twentieth of today's to twelve times
 * it, the letter-to-head WCAG ratio PEAKS AT 6.46, at about three times the
 * old light, and falls away either side — below, because both terms sink
 * toward the 0.05 in the denominator; above, because ACES compresses the
 * letter into the shoulder while the head is still climbing. No light level
 * reaches 7:1 with a cream letter in a head at `HEAD_INK`. 7:1 is WCAG AAA
 * for *body* text; for large text — which a bold letter about 28 px tall on
 * the desktop frame is — AAA is 4.5:1, and this file is written against a
 * 5.5:1 hold, which is most of the way to the arithmetic ceiling.
 *
 * The plank shipped this at 0.30. The staff carries it at 0.34, and that is a
 * measurement rather than a nudge. With the shell frozen, one note left in
 * flight and the frame differenced against the same frame with the glyphs
 * hidden — so the pixels measured are provably the note's — the letter-to-head
 * WCAG ratio across the day reads:
 *
 *     0.30 floor:  noon 7.01  golden 5.55  dusk 5.50  midnight 5.85  morning 6.53
 *     0.34 floor:  noon 6.58  golden 6.22  dusk 5.74  midnight 6.24  morning 6.48
 *
 * The worst hour comes off the 5.5 hold it was sitting exactly on, and the
 * spread across the day tightens from 1.5 to 0.8 — which is the property this
 * floor exists for: the pitch letter is the same to read at every hour.
 *
 * Those figures run above the 6.46 ceiling quoted above at the top end because
 * they are percentile samples over a whole anti-aliased glyph rather than the
 * two single pixels the original number was read off. Compare them with each
 * other, not with the historical figures.
 *
 * The paper is lit the same way, so a head keeps its ratio to it (run 444).
 */
const LIGHT_FLOOR = 0.34;

/**
 * The same floor with the sun up (run 620). By day 0.34 left the sheet darker than
 * the grass beside it, and white paper in sunshine is the brightest thing there is.
 * At night the lower one holds: a lit page in a dark room should not glare.
 */
const DAY_LIGHT_FLOOR = 0.62;

/**
 * The colour the shortfall is made up in.
 *
 * Warm, and not negotiable: a grey lift would be a second light source of no
 * colour, and the standing rule is that shadows are coloured. DESIGN puts the
 * warmth of this game in the bard and in the music, which is what a staff with
 * a song written on it is lit by when there is nothing else.
 *
 * It is always paid out through `unitLuminance`, and that is not a detail.
 * `LIGHT_FLOOR` is quoted in relative luminance and this colour's own relative
 * luminance is 0.7196, so paying the debt in it straight settled it at 72
 * pence in the pound — worst at the darkest hours, which are the hours the
 * floor exists for. Two constants that had to be in the same units and never
 * were.
 */
export const FLOOR_WARMTH = 0xffd6a2;

/**
 * How much of the sun the staff takes: a face turned to the reader stands
 * half to the light at every hour, through `painterly.ts`'s three bands.
 */
const SUN_ON_STAFF = smoothstep(0.37, 0.55, 0.5) * 0.42;

const MOTION_INDEX: Record<Instrument['noteMotion'], number> = {
  drift: 0,
  spiral: 1,
  pulse: 2,
  cascade: 3,
};

/**
 * Where the staff lies on a tall frame and on a wide one.
 *
 * It stands at the depth where one `STEP_M` covers the wanted
 * share of the frame, which keeps every other size in this file (heads, ink,
 * sparks, drift) meaning what it already means.
 *
 * - A step is 3.2 per cent of the width: 12.5 px on a 390-wide phone, so
 *   lines are 25 px apart and a letter about 17 px tall. A squarer frame is
 *   held by its height instead, or the staff would climb the bard.
 * - The middle line sits 76.5 per cent down: under the bard's boots, above
 *   the corner buttons, with a strip below it for the thumb.
 * - The barline sits a quarter of the way in, or as far as the clef and a key
 *   signature need on its left (run 455): 29 per cent of a phone's width with
 *   the clef alone, 37 with one sharp, 44 with three.
 *
 * **On a wide frame** (a phone on its side, a tablet, a desktop) the same staff
 * lies along the foot, between the marks in the corners: there is no height to
 * lay it above them. It is a piece of paper with two ends, so a note does not
 * have the whole width to cross: over 844 px in one flight it would go at three
 * times the pace it has on the phone held upright.
 *
 * - A step is 2.25 per cent of the height, 8.8 px on a 390-high phone: lines 17.5
 *   apart, a letter about 12 px. A squarer frame is held by its width instead,
 *   so the paper stays clear of the marks.
 * - The middle line sits 79 per cent down. Middle C still clears the bottom edge
 *   and the paper's top is at the bard's knees.
 */
const WIDE_STEP_OF_HEIGHT = 0.0225;
const WIDE_STEP_OF_WIDTH = 0.0132;
const WIDE_MIDDLE_DOWN = 0.79;
/** The run from the paper's right end to the barline: 385 px on that phone. */
const WIDE_ARC_M = 3.6;
/** `LINE_HALF_STEPS` here: the steps are smaller, and a rule needs the same pixels to stay dark. */
const WIDE_LINE_HALF_STEPS = 0.088;
/** Paper left of the clef, so its near fade is over before the ink begins. */
const WIDE_CLEF_MARGIN_M = 0.12;
const FLAT_STEP_OF_WIDTH = 0.032;
const FLAT_STEP_OF_HEIGHT = 0.0158;
const FLAT_MIDDLE_DOWN = 0.765;
const FLAT_BAR_ACROSS = 0.25;
/** How far past the right edge a note is born, so it slides in rather than pops. */
export const FLAT_BORN_PAST_M = 0.13;
/** How far left of the barline a note has gone by the time it is out: its drift, half its head and its swell. */
const FLAT_GONE_BY_M = 0.31;
/** The signature's last mark, clear of that, and half a mark's width. */
const FLAT_SIGNATURE_ARC_M = -0.4;
const FLAT_SIGNATURE_STAGGER_M = 0.085;
const FLAT_SIGNATURE_HALF_M = 0.067;
/**
 * The clef (M28), at its engraved size: it has to curl round the G line and
 * reach past both ends of the staff, or it names nothing.
 */
const CLEF_SPACE_M = STEP_M * 2;
const CLEF_GAP_M = 0.04;
/** The staff steps its paper must reach at least, or the clef's ends are ink on the road. */
const CLEF_PAPER_LOW = 0.6;
const CLEF_PAPER_HIGH = 10.8;
/** A note the player can currently see. */
interface LiveNote {
  index: number;
  hitTimeMs: number;
  /** Shorter than a beat, so its neighbours are close: it does not swell. */
  quick: boolean;
  /** Diatonic step, or null for a rest (which is drawn on the middle line). */
  step: number | null;
  cell: number;
  state: 'travelling' | 'struck' | 'softened';
  /** Effects-clock time (`fxMs`) the state was entered. */
  changedMs: number;
  /**
   * Flight milliseconds before the hit at which the letter becomes
   * readable — the scaffold's dose for this note (core/reveal.ts). At or
   * above the full flight time the letter is simply always present, which
   * is both the new-player default and the pre-pedagogy behaviour.
   */
  revealLeadMs: number;
  /** Struck before its letter could be read, so it stays a moment to say it. */
  answers: boolean;
  /** How long it stays, in ms, if it is long: a hollow note struck, or a rest. Otherwise 0. */
  heldMs: number;
  /** Where it is this frame, in metres from the barline. */
  arc: number;
  /** How much of it is left when the note behind has no room for it, 0 to 1. */
  room: number;
  /** How long after the note before it, when a bar line stands between them; or null. */
  barAfterMs: number | null;
}

export interface SongNotesOptions {
  /** The camera the staff is laid flat to. */
  camera: PerspectiveCamera;
  /** Burst budget multiplier, from the app's quality tier. */
  particleDensity?: number;
}

export class SongNotes {
  readonly group = new Group();

  private readonly glyphs: Mesh;
  private readonly glyphMaterial: ShaderMaterial;
  private readonly clef: Mesh;
  private readonly clefGeometry = new BufferGeometry();
  private readonly clefMaterial: ShaderMaterial;
  private readonly clefAtlas: CanvasTexture;
  private readonly clefPos: BufferAttribute;
  private readonly glyphGeometry: InstancedBufferGeometry;
  private readonly aPos: InstancedBufferAttribute;
  private readonly aCell: InstancedBufferAttribute;
  private readonly aScale: InstancedBufferAttribute;
  private readonly aAlpha: InstancedBufferAttribute;
  private readonly aPale: InstancedBufferAttribute;
  private readonly aLetter: InstancedBufferAttribute;

  /** Per-beat letter reveal leads, parallel to `beats`. See `setBeats`. */
  private revealLeads: readonly number[] | null = null;

  /**
   * Book Two: the key whose signature the paper carries (task 165). Null is
   * Book One — no signature, and an accidental pitch is refused into a rest
   * exactly as before. Set, every head's step is spelt through the key.
   */
  private key: KeySignature | null = null;
  private signature: Array<{ cell: number; step: number }> = [];

  /**
   * The by-heart ladder's head fade (core/mastery.ts): the alpha the
   * travelling heads are settling toward, and where the settle currently
   * is. Only travelling notes take it — a struck bloom and a softened
   * gone-by are answers, and answers never fade. The approach is
   * asymmetric on purpose: help (more ink) arrives in a beat, the fade
   * (less ink) withdraws over seconds — the maxim "quick to help, slow to
   * withdraw", written as two rates.
   */
  private headTarget = 1;
  private headFade = 1;

  private readonly ribbon: Mesh;
  private readonly ribbonMaterial: ShaderMaterial;
  private ribbonGeometry = new BufferGeometry();
  private readonly barLines: Mesh;
  private readonly barLineGeometry = new BufferGeometry();
  private readonly barLinePos = dynamic(MAX_BAR_LINES * 8, 3);
  private readonly barLineAlpha = dynamic(MAX_BAR_LINES * 8, 1);
  /** The printed extent the current geometry was built for, in steps. */
  private printedLow = LINE_STEPS[0];
  private printedHigh = LINE_STEPS[LINE_STEPS.length - 1];

  /**
   * How present the staff is, 0..1: one uniform object shared by the paper,
   * the clef and the notes, so they come back as one thing (core/staffReturn.ts).
   */
  private readonly presence = { value: 1 };
  private arriving = false;

  /**
   * The lighting the world is running.
   *
   * Starts as a private daylight block and is repointed at the scene's shared
   * one the first time this draws; see `adoptWorldLight`. It is kept as a
   * field because both the ribbon and the glyphs read the same numbers on the
   * CPU.
   */
  private globals: PainterlyGlobals = createPainterlyGlobals();

  private readonly sparks: Mesh;
  private readonly sparkMaterial: ShaderMaterial;
  private readonly sparkGeometry: InstancedBufferGeometry;
  private readonly sparkOrigin: InstancedBufferAttribute;
  private readonly sparkBirth: InstancedBufferAttribute;
  private readonly sparkSeed: InstancedBufferAttribute;
  private readonly sparkSize: InstancedBufferAttribute;
  private readonly sparkLife: InstancedBufferAttribute;
  private readonly sparkKind: InstancedBufferAttribute;
  private sparkCursor = 0;
  private readonly sparksPerHit: number;

  private readonly atlas: CanvasTexture;
  /**
   * Which glyph set the atlas's note cells currently carry (task 191 piece
   * 3, closing the arc pieces 1/2a/2b left open). Not a settings mirror to
   * keep in sync — it is the *only* record of what is painted, read back
   * every frame in `update` against `currentLabelStyle()` so a toggle
   * flipped in free play (a separate screen, a separate `SongNotes`
   * instance's worth of state) is caught here too. See `repaintNoteGlyphs`
   * for why a mismatch means a repaint rather than a rebuild.
   */
  private atlasStyle: LabelStyle = 'letter';

  private beats: readonly SongBeat[] = [];
  /** Where in `beats` the visible window starts. Only ever moves forward. */
  private cursor = 0;
  private readonly live = new Map<number, LiveNote>();
  /** `live` in the order it is played, for `place`. */
  private readonly placed: LiveNote[] = [];
  /** `live` in the order it is drawn, bottom first. See `paintOrder`. */
  private readonly painted: LiveNote[] = [];

  private readonly camera: PerspectiveCamera;
  /** Where the staff lies on this frame. */
  private flat: FlatStaff;

  private readonly scratch = new Vector3();
  private readonly lightScratch = new Color();
  private readonly worldScratch = new Color();
  /**
   * The colour the light floor is paid in, scaled so a unit of it carries a
   * unit of *relative luminance*. See `FLOOR_WARMTH`.
   */
  private readonly floorColor = unitLuminance(new Color(FLOOR_WARMTH));
  private nowMs = 0;
  /**
   * Time for things that finish on their own: blooms, sparks, the ring. The
   * tune clock can stand still (core/tuneWait.ts) and a spark must not.
   */
  private fxMs = 0;
  private lastWallMs = 0;
  /** The note standing at the barline to be tapped, and since when. */
  private waitingIndex: number | null = null;
  private stoodMs = 0;
  private waitingSinceMs = 0;
  /**
   * How far the nearest button is from a point on the frame, both as shares:
   * the point across and down, the answer of the frame's height. The rings keep
   * inside it. Unset, they have all the room they like.
   */
  roomAt: ((across: number, down: number) => number) | null = null;
  private readonly ring: Mesh;
  private readonly ringMaterial: ShaderMaterial;
  private readonly ringGeometry = new BufferGeometry();

  /**
   * The painterly lighting model's own constants, read off a painterly
   * material's shader source at construction. See `painterlyConstant`.
   */
  private readonly painterly: Record<keyof typeof PAINTERLY_CONSTANTS, number> = {
    ...PAINTERLY_CONSTANTS,
  };

  private lightSought = false;

  constructor(options: SongNotesOptions) {
    this.camera = options.camera;
    this.flat = flatStaff(this.camera.aspect, this.camera.fov) ?? flatStaff(1, this.camera.fov)!;
    const density = clamp(options.particleDensity ?? 1, 0.25, 1);
    this.sparksPerHit = Math.max(4, Math.round(10 * density));

    this.group.name = 'song-notes';
    this.group.visible = false;
    // Every field here positions itself from world-space attributes rather
    // than from the group's matrix, so a bounding volume on the group could
    // only ever be wrong.
    this.group.frustumCulled = false;

    this.atlasStyle = currentLabelStyle();
    this.atlas = buildGlyphAtlas(this.atlasStyle);

    // The lighting model is read out of a painterly shader rather than copied
    // into this file. See `painterlyConstant` for the drift that cost.
    const probe = createPainterlyMaterial(createPainterlyGlobals(), { vertexColors: true });
    for (const name of Object.keys(this.painterly) as (keyof typeof PAINTERLY_CONSTANTS)[]) {
      this.painterly[name] = painterlyConstant(probe.fragmentShader, name, PAINTERLY_CONSTANTS[name]);
    }
    probe.dispose();

    // --- the ribbon -----------------------------------------------------
    this.ribbonMaterial = new ShaderMaterial({
      uniforms: {
        // The world's own light, exposed, with neither the foreground tier
        // nor the floor applied — both of those are per-fragment and live in
        // the shader. Starts neutral so a first frame drawn before the
        // world's uniforms have been found is merely unlit rather than black.
        uWorldLight: { value: new Color(1, 1, 1) },
        uFloorColor: { value: this.floorColor.clone() },
        uFloor: { value: LIGHT_FLOOR },
        uSunHeight: { value: 1 },
        uTierDepth: { value: this.painterly.FG_TIER_DEPTH },
        uTierNear: { value: this.painterly.FG_TIER_NEAR_M },
        uTierFar: { value: this.painterly.FG_TIER_FAR_M },
        uShown: this.presence,
      },
      vertexShader: RIBBON_VERTEX,
      fragmentShader: RIBBON_FRAGMENT,
      transparent: true,
      // On the glass: nothing in the world may cover the staff being read.
      depthWrite: false,
      depthTest: false,
    });
    this.ribbon = new Mesh(this.ribbonGeometry, this.ribbonMaterial);
    this.ribbon.frustumCulled = false;
    this.ribbon.renderOrder = 10;
    this.ribbon.name = 'song-paper';
    this.ribbon.layers.set(NOTATION_LAYER);
    // The ribbon is the first thing in this group to draw, which makes its
    // hook the cheapest place to pick up the scene's shared lighting.
    this.ribbon.onBeforeRender = (_renderer, scene) => {
      if (this.lightSought) return;
      this.lightSought = true;
      this.adoptWorldLight(scene);
    };
    this.group.add(this.ribbon);
    this.buildRibbon();

    // --- the bar lines --------------------------------------------------
    // The paper's own material, so there is no new program to compile.
    const barInk = new Color(PAPER);
    const barColors = new Float32Array(MAX_BAR_LINES * 24);
    const barIndex: number[] = [];
    for (let v = 0; v < MAX_BAR_LINES * 8; v++) {
      barColors.set([barInk.r * RULE_INK[0], barInk.g * RULE_INK[1], barInk.b * RULE_INK[2]], v * 3);
      // Four columns of two: soft, ink, ink, soft.
      if (v % 8 < 6 && v % 2 === 0) barIndex.push(v, v + 2, v + 3, v, v + 3, v + 1);
    }
    this.barLineGeometry.setAttribute('position', this.barLinePos);
    this.barLineGeometry.setAttribute('aColor', new BufferAttribute(barColors, 3));
    this.barLineGeometry.setAttribute('aAlpha', this.barLineAlpha);
    this.barLineGeometry.setIndex(barIndex);
    this.barLines = new Mesh(this.barLineGeometry, this.ribbonMaterial);
    this.barLines.frustumCulled = false;
    this.barLines.visible = false;
    // Over the paper, under the clef and the notes.
    this.barLines.renderOrder = 10.2;
    this.barLines.name = 'song-bar-lines';
    this.barLines.layers.set(NOTATION_LAYER);
    this.group.add(this.barLines);

    // --- the glyphs -----------------------------------------------------
    this.glyphGeometry = new InstancedBufferGeometry();
    this.glyphGeometry.setAttribute('position', quadPositions());
    this.aPos = instanced(TOTAL_GLYPHS, 3);
    this.aCell = instanced(TOTAL_GLYPHS, 2);
    this.aScale = instanced(TOTAL_GLYPHS, 1);
    this.aAlpha = instanced(TOTAL_GLYPHS, 1);
    this.aPale = instanced(TOTAL_GLYPHS, 1);
    this.aLetter = instanced(TOTAL_GLYPHS, 1);
    this.glyphGeometry.setAttribute('aPos', this.aPos);
    this.glyphGeometry.setAttribute('aCell', this.aCell);
    this.glyphGeometry.setAttribute('aScale', this.aScale);
    this.glyphGeometry.setAttribute('aAlpha', this.aAlpha);
    this.glyphGeometry.setAttribute('aPale', this.aPale);
    this.glyphGeometry.setAttribute('aLetter', this.aLetter);
    this.glyphGeometry.instanceCount = TOTAL_GLYPHS;
    this.glyphGeometry.boundingSphere = null;

    this.glyphMaterial = new ShaderMaterial({
      uniforms: {
        uAtlas: { value: this.atlas },
        uCellSize: { value: [1 / ATLAS_COLS, 1 / ATLAS_ROWS] },
        uColor: { value: headColor(0xc98a4b) },
        uInk: { value: new Color(INK) },
        uPale: { value: new Color(PALE) },
        uPaleInk: { value: new Color(PALE_INK) },
        uSize: { value: glyphWorldSize() },
        // Shared, term for term, with the ribbon's own material: one lighting
        // model in two shaders rather than two models.
        uWorldLight: { value: new Color(1, 1, 1) },
        uFloorColor: { value: this.floorColor.clone() },
        uFloor: { value: LIGHT_FLOOR },
        uSunHeight: { value: 1 },
        uTierDepth: { value: this.painterly.FG_TIER_DEPTH },
        uTierNear: { value: this.painterly.FG_TIER_NEAR_M },
        uTierFar: { value: this.painterly.FG_TIER_FAR_M },
        uShown: this.presence,
      },
      vertexShader: GLYPH_VERTEX,
      fragmentShader: GLYPH_FRAGMENT,
      transparent: true,
      depthWrite: false,
      depthTest: false,
    });
    // --- the ring round a waiting note ----------------------------------
    this.ringGeometry.setAttribute('position', quadPositions());
    this.ringMaterial = new ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uSize: { value: RING_M },
      },
      vertexShader: RING_VERTEX,
      fragmentShader: RING_FRAGMENT,
      transparent: true,
      depthWrite: false,
      depthTest: false,
    });
    this.ring = new Mesh(this.ringGeometry, this.ringMaterial);
    this.ring.frustumCulled = false;
    this.ring.visible = false;
    // Over the paper, under the note.
    this.ring.renderOrder = 10.5;
    this.ring.name = 'song-ring';
    this.ring.layers.set(NOTATION_LAYER);
    this.group.add(this.ring);

    // --- the clef --------------------------------------------------------
    // The notes' own program and uniforms (one lighting model, and no new
    // program to compile), with its own picture and the rules' ink.
    this.clefAtlas = buildClefTexture();
    const [inkR, inkG, inkB] = RULE_INK;
    const clefInk = new Color(PAPER);
    clefInk.setRGB(clefInk.r * inkR, clefInk.g * inkG, clefInk.b * inkB);
    this.clefMaterial = new ShaderMaterial({
      uniforms: {
        ...this.glyphMaterial.uniforms,
        uAtlas: { value: this.clefAtlas },
        uCellSize: { value: [1, 1] },
        uColor: { value: clefInk },
        uSize: { value: CLEF_CELL_SPACES * CLEF_SPACE_M },
      },
      vertexShader: GLYPH_VERTEX,
      fragmentShader: GLYPH_FRAGMENT,
      transparent: true,
      depthWrite: false,
      depthTest: false,
    });
    this.clefGeometry.setAttribute('position', quadPositions());
    const corners = (size: number, value: number) =>
      new BufferAttribute(new Float32Array(6 * size).fill(value), size);
    this.clefPos = corners(3, 0);
    this.clefGeometry.setAttribute('aPos', this.clefPos);
    this.clefGeometry.setAttribute('aCell', corners(2, 0));
    this.clefGeometry.setAttribute('aScale', corners(1, 1));
    this.clefGeometry.setAttribute('aAlpha', corners(1, INK_ALPHA));
    this.clefGeometry.setAttribute('aPale', corners(1, 0));
    this.clefGeometry.setAttribute('aLetter', corners(1, 0));
    this.clef = new Mesh(this.clefGeometry, this.clefMaterial);
    this.clef.frustumCulled = false;
    // Over the paper, under the ring and the notes.
    this.clef.renderOrder = 10.3;
    this.clef.name = 'song-clef';
    this.clef.layers.set(NOTATION_LAYER);
    this.group.add(this.clef);

    this.glyphs = new Mesh(this.glyphGeometry, this.glyphMaterial);
    this.glyphs.frustumCulled = false;
    this.glyphs.renderOrder = 11;
    this.glyphs.name = 'song-glyphs';
    this.glyphs.layers.set(NOTATION_LAYER);
    this.group.add(this.glyphs);

    // --- the burst ------------------------------------------------------
    const sparkCount = MAX_GLYPHS * (this.sparksPerHit + 1);
    this.sparkGeometry = new InstancedBufferGeometry();
    this.sparkGeometry.setAttribute('position', quadPositions());
    this.sparkOrigin = instanced(sparkCount, 3);
    this.sparkBirth = instanced(sparkCount, 1);
    this.sparkSeed = instanced(sparkCount, 4);
    this.sparkSize = instanced(sparkCount, 1);
    this.sparkLife = instanced(sparkCount, 1);
    this.sparkKind = instanced(sparkCount, 1);
    // Born long ago and already dead, so the first frame draws nothing
    // rather than a full field of sparks at the origin.
    this.sparkBirth.array.fill(-1000);
    this.sparkLife.array.fill(1);
    this.sparkGeometry.setAttribute('aOrigin', this.sparkOrigin);
    this.sparkGeometry.setAttribute('aBirth', this.sparkBirth);
    this.sparkGeometry.setAttribute('aSeed', this.sparkSeed);
    this.sparkGeometry.setAttribute('aSize', this.sparkSize);
    this.sparkGeometry.setAttribute('aLife', this.sparkLife);
    this.sparkGeometry.setAttribute('aKind', this.sparkKind);
    this.sparkGeometry.instanceCount = sparkCount;
    this.sparkGeometry.boundingSphere = null;

    this.sparkMaterial = new ShaderMaterial({
      uniforms: {
        uNow: { value: 0 },
        uColor: { value: new Color(0xc98a4b) },
        uAccent: { value: new Color(0xf2c98a) },
        uGlow: { value: new Color(0xffe9a8) },
        uMotion: { value: 2 },
      },
      vertexShader: SPARK_VERTEX,
      fragmentShader: SPARK_FRAGMENT,
      transparent: true,
      depthWrite: false,
      depthTest: false,
    });
    this.sparks = new Mesh(this.sparkGeometry, this.sparkMaterial);
    this.sparks.frustumCulled = false;
    this.sparks.renderOrder = 12;
    this.sparks.name = 'song-sparks';
    this.sparks.layers.set(NOTATION_LAYER);
    this.group.add(this.sparks);
  }

  /**
   * Colour and burst behaviour follow whatever is in the bard's hands.
   *
   * The *head* takes a heavily darkened version of the instrument's colour
   * rather than the colour itself. At full strength a lute's rust head sat on
   * a rust sunset with almost no contrast, and the note — the one thing in
   * the frame the player has to read — disappeared into the sky behind it. A
   * dark head carrying the cream letter holds against sky, road and grass
   * alike, which is the pairing engraved music has used for five hundred
   * years for exactly this reason.
   */
  setInstrument(instrument: Instrument): void {
    headColor(instrument.color, this.glyphMaterial.uniforms.uColor.value as Color);
    (this.sparkMaterial.uniforms.uColor.value as Color).copy(sparkColor(instrument.color, 0.14));
    (this.sparkMaterial.uniforms.uAccent.value as Color).copy(sparkColor(instrument.accent, 0.26));
    this.sparkMaterial.uniforms.uMotion.value = MOTION_INDEX[instrument.noteMotion] ?? 0;
  }

  /** Where the travelling heads should settle, 0..1. See `headTarget`. */
  setHeadsAlpha(target: number): void {
    this.headTarget = Math.min(1, Math.max(0, Number.isFinite(target) ? target : 1));
  }

  /** A point on the staff to the world's space, where the headless checks measure. */
  laneToWorld(point: Vector3): Vector3 {
    return point.applyMatrix4(this.camera.matrixWorld);
  }

  /**
   * The key whose signature the paper carries (task 165). Call before
   * `setBeats` for a keyed song; null (or C) takes the signature down and
   * restores Book One's contract whole. The barline moves to make room for
   * the marks: see `flatStaff`.
   */
  setKey(key: KeySignature | null): void {
    const fifths = key && Number.isFinite(key.fifths) ? Math.trunc(key.fifths) : 0;
    const next = fifths === 0 ? null : { fifths };
    if (next?.fifths !== this.key?.fifths) repaintNoteGlyphs(this.atlas, this.atlasStyle, next, this.key);
    this.key = next;
    this.signature = signatureGlyphs(next);
  }

  /**
   * A beat's staff step: spelt through the key when one is set (total — a
   * keyed song's F♯ has a real step), Book One's naturals-only refusal
   * otherwise. Null means "draw a rest", exactly as before.
   */
  private stepOf(beat: SongBeat): number | null {
    if (beat.rest) return null;
    return stepInKey(beat.semitone, this.key);
  }

  /**
   * The schedule for this busk or this stretch of walking. Windowed
   * internally; hand over the whole thing.
   *
   * The whole schedule is what lets the paper be sized to the tune rather
   * than to the songbook — see `PAPER_CLEAR_STEPS`. It is done here rather
   * than per frame from the live notes on purpose: sizing to what is in
   * flight would breathe the paper's extent in and out on every note, and a
   * staff that changes shape while a child is reading it is worse than a
   * little spare paper.
   *
   * `revealLeads`, when given, is parallel to `beats`: how many flight
   * milliseconds before its hit each note's letter becomes readable
   * (core/reveal.ts computes it from the scaffold). Omitted, every letter
   * is present for the whole flight — the pre-pedagogy behaviour, and the
   * behaviour every note falls back to when struck or missed (the answer
   * is never withheld; only the prompt fades).
   */
  setBeats(beats: readonly SongBeat[], revealLeads: readonly number[] | null = null): void {
    this.beats = beats;
    this.revealLeads = revealLeads;
    this.cursor = 0;
    this.live.clear();

    let lowest = Infinity;
    let highest = -Infinity;
    for (const beat of beats) {
      const step = this.stepOf(beat);
      if (step === null) continue;
      lowest = Math.min(lowest, step);
      highest = Math.max(highest, step);
    }
    const edges = paperEdges(lowest, highest);
    if (edges.low !== this.printedLow || edges.high !== this.printedHigh) {
      this.printedLow = edges.low;
      this.printedHigh = edges.high;
      this.buildRibbon();
    }
  }

  /** Called when the player lands a note. `late` still counts, and still blooms. */
  strike(index: number, judgement: Judgement): void {
    const note = this.live.get(index);
    if (!note || note.state !== 'travelling') return;
    for (const before of this.live.values()) {
      if (before.answers) before.changedMs = Math.min(before.changedMs, this.fxMs - (ANSWER_MS - ANSWER_OUT_MS));
      else if (before.state === 'struck' && before.heldMs > 0) before.heldMs = Math.min(before.heldMs, this.fxMs - before.changedMs + HELD_OUT_MS);
    }
    note.answers = note.heldMs === 0 && owesAnswer(note.revealLeadMs, note.index === this.waitingIndex ? this.stoodMs : 0);
    note.state = 'struck';
    note.changedMs = this.fxMs;
    this.burst(note, judgement);
  }

  /** Called when a note's window closed unplayed. It softens; nothing flashes. */
  soften(index: number): void {
    const note = this.live.get(index);
    if (!note || note.state !== 'travelling') return;
    note.state = 'softened';
    note.changedMs = this.fxMs;
  }

  /**
   * The note to ring at the barline, or null for none, and how long it has stood
   * there where its letter goes by that. Safe every frame.
   */
  setWaiting(index: number | null, stoodMs = 0): void {
    this.stoodMs = stoodMs;
    if (index === this.waitingIndex) return;
    this.waitingIndex = index;
    this.waitingSinceMs = this.fxMs;
  }

  /**
   * Show or hide the whole apparatus. Hidden costs a few draw calls, not thirty.
   * `arriving`, it comes softly, just ahead of the first note; if not, at once.
   */
  setActive(active: boolean, arriving = false): void {
    this.group.visible = active;
    this.arriving = arriving;
    this.presence.value = arriving ? 0 : 1;
    if (!active) this.live.clear();
    // A busk can begin before any of the world's chunks have been built, so
    // the search for the shared lighting is retried at the start of each one
    // rather than made a constructor-time question with one answer.
    if (active) this.lightSought = false;
  }

  /**
   * One frame. `nowMs` is the tune clock — the same clock the beats are
   * scheduled on, so a note is at the barline exactly when the judge says it
   * is. Feeding this a wall clock instead is the bug that makes a rhythm game
   * feel "off" without anyone being able to say why.
   */
  update(nowMs: number): void {
    // A read, not a subscription: `currentLabelStyle()` is a module-scope
    // variable behind a getter, so this costs one string compare a frame —
    // cheaper than plumbing a change event through free play, `RoadStage`
    // and this class for something that changes at most a few times a
    // session. See `repaintNoteGlyphs` for why this rewrites cells in place
    // rather than growing the atlas.
    const style = currentLabelStyle();
    if (style !== this.atlasStyle) {
      this.atlasStyle = style;
      repaintNoteGlyphs(this.atlas, style, this.key);
    }

    const dtMs = Math.min(100, Math.max(0, nowMs - this.nowMs));
    this.nowMs = nowMs;
    const wall = performance.now();
    this.fxMs += clamp(wall - this.lastWallMs, 0, 100);
    this.lastWallMs = wall;
    if (!this.group.visible) return;

    if (this.arriving) {
      this.presence.value = staffPresence(nowMs, this.beats);
      this.arriving = this.presence.value < 1;
    }

    // Settle the head fade toward its target: rising (help returning)
    // covers the whole range in ~0.3s, falling (ink withdrawing) in ~2s.
    const rate = this.headTarget > this.headFade ? 1 / 300 : 1 / 2000;
    const move = dtMs * rate;
    this.headFade =
      this.headTarget > this.headFade
        ? Math.min(this.headTarget, this.headFade + move)
        : Math.max(this.headTarget, this.headFade - move);

    this.placeStaff();
    this.placeClef();
    this.harvest(nowMs);
    this.writeGlyphs(nowMs);
    this.writeBarLines(nowMs);
    this.updateLight();
    this.sparkMaterial.uniforms.uNow.value = this.fxMs / 1000;
  }

  dispose(): void {
    this.glyphGeometry.dispose();
    this.glyphMaterial.dispose();
    this.sparkGeometry.dispose();
    this.clefGeometry.dispose();
    this.clefMaterial.dispose();
    this.clefAtlas.dispose();
    this.ringGeometry.dispose();
    this.ringMaterial.dispose();
    this.sparkMaterial.dispose();
    this.barLineGeometry.dispose();
    this.ribbonGeometry.dispose();
    this.ribbonMaterial.dispose();
    this.atlas.dispose();
  }

  // --- the staff ---------------------------------------------------------

  /**
   * Lay the staff on this frame. The paper is only rebuilt when its shape
   * changes (a turned phone, a new key); a lens that moves just moves it.
   */
  private placeStaff(): void {
    const was = this.flat;
    const now = flatStaff(this.camera.aspect, this.camera.fov, this.signature.length) ?? was;
    this.flat = now;
    this.ribbon.position.set(now.barX, now.middleY, -now.depth);
    if (Math.abs(was.arcM - now.arcM) > 1e-4 || was.tailM !== now.tailM || was.lineHalf !== now.lineHalf) {
      this.buildRibbon();
    }
  }

  /** The point on the middle line `arc` metres before the barline, in the camera's space. */
  private pointOnLane(arc: number, out: Vector3): void {
    out.set(this.flat.barX + arc, this.flat.middleY, -this.flat.depth);
  }

  /**
   * Rebuild the ribbon's rows, columns, colours and opacities.
   *
   * Called once at construction and again when the tune's printed extent or
   * the frame's shape changes. Positions are in metres from the barline and
   * the middle line; `placeStaff` stands the whole mesh on the frame.
   *
   * The face is an irregular grid rather than an even one, and that is the
   * whole idea. A row exists only where the drawing changes value: either
   * side of each staff line's ink, and a shoulder's width outside that. The
   * ink is then exact at every distance because it is a gradient in metres
   * rather than in texels. An evenly tessellated ribbon fine enough to
   * resolve a 7 mm rule would have needed some thousands of quads to say the
   * same thing worse.
   */
  private buildRibbon(): void {
    // The rows, columns, ink pattern and opacities are a pure function of
    // the printed extent and the arc — `ribbonLayout`, which the test walks
    // to assert the staff draws exactly five rules. This method only turns
    // that layout into buffers.
    const layout = ribbonLayout(
      Math.min(this.printedLow, CLEF_PAPER_LOW),
      Math.max(this.printedHigh, CLEF_PAPER_HIGH),
      this.flat.arcM,
      this.flat.tailM,
      this.flat.lineHalf,
    );
    const { rows, cols } = layout;
    const rowCount = rows.length;
    const colCount = cols.length;
    const count = rowCount * colCount;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const alphas = new Float32Array(count);
    const indices: number[] = [];

    const paper = new Color(PAPER);
    for (let r = 0; r < rowCount; r++) {
      const y = rows[r];
      for (let c = 0; c < colCount; c++) {
        const a = cols[c];
        const ink = layout.ink(r, c);
        const i = r * colCount + c;
        positions[i * 3] = a;
        positions[i * 3 + 1] = y * STEP_M;
        // A slow, shallow value drift along the ribbon so the paper is not a
        // dead flat field. It multiplies the paper, and the ink multiplies
        // that in turn, so a rule keeps exactly its ratio to the paper it is
        // drawn on at every point — the stave's legibility is a ratio, and a
        // multiplier cannot change a ratio.
        const tooth = 1 - 0.09 * (0.5 + 0.5 * Math.sin(a * 1.7 + y * 0.6));
        colors[i * 3] = paper.r * tooth * (ink ? RULE_INK[0] : 1);
        colors[i * 3 + 1] = paper.g * tooth * (ink ? RULE_INK[1] : 1);
        colors[i * 3 + 2] = paper.b * tooth * (ink ? RULE_INK[2] : 1);
        alphas[i] = layout.alpha(r, c);
      }
    }
    for (let r = 0; r + 1 < rowCount; r++) {
      for (let c = 0; c + 1 < colCount; c++) {
        const a = r * colCount + c;
        indices.push(a, a + 1, a + colCount + 1, a, a + colCount + 1, a + colCount);
      }
    }

    this.ribbonGeometry.dispose();
    this.ribbonGeometry = new BufferGeometry();
    this.ribbonGeometry.setAttribute('position', new BufferAttribute(positions, 3));
    this.ribbonGeometry.setAttribute('aColor', new BufferAttribute(colors, 3));
    this.ribbonGeometry.setAttribute('aAlpha', new BufferAttribute(alphas, 1));
    this.ribbonGeometry.setIndex(indices);
    this.ribbonGeometry.boundingSphere = null;
    this.ribbon.geometry = this.ribbonGeometry;
  }

  /** Stand the clef at the left of the flat staff, its curl round the G line. */
  private placeClef(): void {
    const x = this.flat.barX + clefSpanM(this.signature.length).left - CLEF_BOX.left * CLEF_SPACE_M;
    const y = this.flat.middleY + (CLEF_STEP - MIDDLE_STEP) * STEP_M + CLEF_MIDDLE_SPACES * CLEF_SPACE_M;
    if (this.clefPos.getX(0) === Math.fround(x) && this.clefPos.getY(0) === Math.fround(y)) return;
    for (let i = 0; i < 6; i++) this.clefPos.setXYZ(i, x, y, -this.flat.depth);
    this.clefPos.needsUpdate = true;
  }

  /**
   * Work out the light the staff is standing in, and give it to both shaders.
   *
   * The world's diffuse term is evaluated here on the CPU, from the scene's
   * shared uniforms, with the constants read out of the painterly shader
   * itself. That is one lighting model computed once and handed to two
   * shaders rather than two models: a note keeps a fixed ratio to the paper
   * it is printed on, so a head that reads at noon reads at dusk without a
   * second set of colours being tuned to make it.
   *
   * The foreground value tier and the light floor are left to the shaders,
   * which share one `staffLight`.
   */
  private updateLight(): void {
    const g = this.globals;
    // The staff stands upright, so the shader's sky-versus-bounce mix lands halfway.
    const skyFacing = 0.5;
    const ambient = this.lightScratch
      .copy(g.uGroundBounce.value)
      .lerp(g.uSkyColor.value, skyFacing)
      .lerp(g.uHorizonColor.value, 0.35)
      .multiplyScalar(this.painterly.AMBIENT_STRENGTH);

    const world = this.worldScratch
      .copy(g.uSunColor.value)
      .multiplyScalar(SUN_ON_STAFF * this.painterly.SUN_STRENGTH)
      .add(ambient)
      .multiplyScalar(g.uExposure.value);

    const sunHeight = smoothstep(-0.05, 0.32, g.uSunDirection.value.y);
    for (const material of [this.ribbonMaterial, this.glyphMaterial]) {
      (material.uniforms.uWorldLight.value as Color).copy(world);
      material.uniforms.uSunHeight.value = sunHeight;
      material.uniforms.uFloor.value = LIGHT_FLOOR + (DAY_LIGHT_FLOOR - LIGHT_FLOOR) * sunHeight;
    }
  }

  /** Bring newly-visible beats into `live`, and retire the ones that are done. */
  private harvest(nowMs: number): void {
    const spawnLead = TRAVEL_TIME_MS;
    while (this.cursor < this.beats.length) {
      const beat = this.beats[this.cursor];
      if (beat.hitTimeMs - spawnLead > nowMs) break;
      // Full means "wait", not "skip": advancing the cursor here would
      // silently drop a note the player is about to be asked to play.
      if (this.live.size >= MAX_GLYPHS) break;
      if (beat.hitTimeMs + PAST_MS > nowMs) {
        this.live.set(
          beat.index,
          makeLive(
            beat,
            this.beats[this.cursor - 1],
            this.revealLeads?.[this.cursor] ?? TRAVEL_TIME_MS,
            this.stepOf(beat),
            heldForMs(beat, this.beats[this.cursor - 1], this.beats[this.cursor + 1]),
          ),
        );
      }
      this.cursor++;
    }

    for (const [index, note] of this.live) {
      const done =
        note.state === 'struck'
          ? this.fxMs - note.changedMs > (note.heldMs || (note.answers ? ANSWER_MS : STRIKE_MS))
          : nowMs > note.hitTimeMs + (note.step === null ? Math.max(PAST_MS, note.heldMs) : PAST_MS);
      if (done) this.live.delete(index);
    }
  }

  private writeGlyphs(nowMs: number): void {
    const pos = this.aPos.array as Float32Array;
    const cell = this.aCell.array as Float32Array;
    const scale = this.aScale.array as Float32Array;
    const alpha = this.aAlpha.array as Float32Array;
    const pale = this.aPale.array as Float32Array;
    const letter = this.aLetter.array as Float32Array;

    let i = 0;
    // The signature first, so a crowded bar can never drop it: it is the
    // one mark on the paper that is true for every note at once. Fixed on
    // the paper's tail, staggered in entry order like a printed signature.
    for (const [order, mark] of this.signature.entries()) {
      this.pointOnLane(signatureArcM(order, this.signature.length), this.scratch);
      pos[i * 3] = this.scratch.x;
      pos[i * 3 + 1] = this.flat.middleY + (mark.step - MIDDLE_STEP) * STEP_M;
      pos[i * 3 + 2] = this.scratch.z;
      cell[i * 2] = (mark.cell % ATLAS_COLS) / ATLAS_COLS;
      cell[i * 2 + 1] = 1 - (Math.floor(mark.cell / ATLAS_COLS) + 1) / ATLAS_ROWS;
      scale[i] = SIGNATURE_SCALE;
      alpha[i] = 0.92;
      pale[i] = 0;
      letter[i] = 0;
      i++;
    }

    this.place(nowMs);
    this.painted.length = 0;
    this.painted.push(...this.live.values());
    this.painted.sort(paintOrder);
    this.ring.visible = false;
    for (const note of this.painted) {
      if (i >= TOTAL_GLYPHS) break;

      const progress = scrollProgress(note, nowMs, TRAVEL_TIME_MS);
      const step = note.step ?? MIDDLE_STEP;
      this.pointOnLane(note.arc, this.scratch);

      let y = this.flat.middleY + (step - MIDDLE_STEP) * STEP_M;

      const env = flatEnvelope(progress, note.quick);
      let a = env.alpha * note.room;
      let scaleMul = env.scale;
      let paleness = 0;

      if (note.state === 'struck' && note.answers) {
        // Its light goes up as any note's does; the note itself is ink on the
        // paper for a moment, with the letter it was struck without.
        const since = this.fxMs - note.changedMs;
        paleness = smoothstep(0, 150, since);
        a *= answerAlpha(since);
      } else if (note.state === 'struck' && note.heldMs > 0) {
        const since = this.fxMs - note.changedMs;
        // Struck, it jumps as any note does; then it stands there and sounds.
        scaleMul = 1 + (env.scale - 1 + 0.3) * (1 - smoothstep(0, 240, since));
        a *= heldAlpha(since, note.heldMs);
      } else if (note.state === 'struck') {
        const t = clamp((this.fxMs - note.changedMs) / STRIKE_MS, 0, 1);
        // Blooms outward and gives its light to the burst. Alpha falls
        // faster than the scale grows, so it reads as dissolving into the
        // sparks rather than as a balloon.
        scaleMul = env.scale * (1 + t * 0.85);
        a *= (1 - t) * (1 - t);
      } else if (note.state === 'softened') {
        const t = clamp((this.fxMs - note.changedMs) / PAST_MS, 0, 1);
        paleness = smoothstep(0, 0.35, t);
        a *= 1 - t * t;
        // Sinks a little as it goes past, the way a dropped note feels.
        y -= t * t * 0.22;
      } else if (note.step === null && note.heldMs > 0) {
        // A long rest is there for as long as it is quiet.
        a *= heldAlpha(nowMs - note.hitTimeMs, note.heldMs);
      } else if (nowMs > note.hitTimeMs + PAST_GRACE_MS) {
        // The fallback fade for a note the judge never ruled on. It starts
        // only after the grace — an unstruck note at the barline stays fully
        // lit through the moment it asks to be tapped. See PAST_GRACE_MS.
        a *= 1 - clamp((nowMs - note.hitTimeMs - PAST_GRACE_MS) / (PAST_MS - PAST_GRACE_MS), 0, 1);
      }

      if (note.index === this.waitingIndex && note.state === 'travelling') {
        const t = (this.fxMs - this.waitingSinceMs) / 1000;
        // It breathes, and rings go out from it: the one thing on a still
        // staff that is asking for something.
        scaleMul *= 1 + 0.07 * Math.sin((t * Math.PI * 2) / RING_PERIOD_SEC);
        this.ring.visible = true;
        this.ring.position.set(this.scratch.x, y, this.scratch.z);
        this.ringMaterial.uniforms.uTime.value = t;
        const heightM = STEP_M / this.flat.stepShare;
        const across = 0.5 + this.scratch.x / (heightM * this.camera.aspect);
        const room = this.roomAt?.(across, 0.5 - y / heightM) ?? Infinity;
        this.ringMaterial.uniforms.uSize.value = ringSizeM(room * heightM);
      }

      const col = note.cell % ATLAS_COLS;
      const row = Math.floor(note.cell / ATLAS_COLS);

      // The scaffold's dose. A travelling note keeps its letter hidden
      // until its reveal moment, then fades it in over ~150ms so recall's
      // answer arrives rather than pops. A full-flight lead is always-on
      // (the new-player default), and any judged note — struck or softened
      // — shows its letter unconditionally: fade the prompt, never the
      // answer.
      const letterA = this.letterOf(note, nowMs);

      // The by-heart fade: travelling heads thin toward the settled fade,
      // ghosting or clearing a well-carried song's staff. Judged notes
      // are exempt above by the same rule as the letters — the answer
      // never fades.
      if (note.state === 'travelling') a *= this.headFade;

      pos[i * 3] = this.scratch.x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = this.scratch.z;
      cell[i * 2] = col / ATLAS_COLS;
      // Row 0 of the canvas is the *top*, and texture V runs the other way.
      cell[i * 2 + 1] = 1 - (row + 1) / ATLAS_ROWS;
      scale[i] = scaleMul;
      alpha[i] = clamp(a, 0, 1);
      pale[i] = paleness;
      letter[i] = letterA;
      i++;
    }

    // Everything past the live notes is collapsed rather than left holding
    // last frame's values, which would leave a glyph frozen on the staff.
    for (; i < TOTAL_GLYPHS; i++) {
      alpha[i] = 0;
      scale[i] = 0;
    }

    this.aPos.needsUpdate = true;
    this.aCell.needsUpdate = true;
    this.aScale.needsUpdate = true;
    this.aAlpha.needsUpdate = true;
    this.aPale.needsUpdate = true;
    this.aLetter.needsUpdate = true;
  }

  /** The bar lines, each in front of the first note of its bar. */
  private writeBarLines(nowMs: number): void {
    let n = 0;
    for (const note of this.live.values()) {
      if (n >= MAX_BAR_LINES || note.barAfterMs === null) continue;
      const line = barLineAt(scrollProgress(note, nowMs, TRAVEL_TIME_MS), this.flat.arcM, note.barAfterMs);
      if (!line) continue;
      const half = this.flat.lineHalf * STEP_M;
      const soft = half + INK_SOFT_STEPS * STEP_M;
      const top = (LINE_STEPS[LINE_STEPS.length - 1] - MIDDLE_STEP + this.flat.lineHalf) * STEP_M;
      // By heart, the lines leave the paper with the heads.
      const ink = line.alpha * INK_ALPHA * this.headFade;
      for (const [c, dx] of [-soft, -half, half, soft].entries()) {
        for (let r = 0; r < 2; r++) {
          const v = n * 8 + c * 2 + r;
          this.barLinePos.setXYZ(v, line.arc + dx, r === 0 ? -top : top, 0);
          this.barLineAlpha.setX(v, c === 1 || c === 2 ? ink : 0);
        }
      }
      n++;
    }
    this.barLines.visible = n > 0;
    if (n === 0) return;
    this.barLines.position.copy(this.ribbon.position);
    this.barLineGeometry.setDrawRange(0, n * 18);
    this.barLinePos.needsUpdate = true;
    this.barLineAlpha.needsUpdate = true;
  }

  /** How much of a note's letter is to be seen. */
  private letterOf(note: LiveNote, nowMs: number): number {
    if (note.state !== 'travelling' || note.revealLeadMs >= TRAVEL_TIME_MS) return 1;
    const stood = note.index === this.waitingIndex ? this.stoodMs : 0;
    return letterShown(note.revealLeadMs, note.hitTimeMs - nowMs, stood);
  }

  /** Puts every note in its place for this frame, the last first: each gives way to the one behind it. */
  private place(nowMs: number): void {
    this.placed.length = 0;
    for (const note of this.live.values()) this.placed.push(note);
    let behind: LiveNote | null = null;
    for (let i = this.placed.length - 1; i >= 0; i--) {
      const note = this.placed[i];
      note.arc = this.arcAt(scrollProgress(note, nowMs, TRAVEL_TIME_MS));
      note.room = 1;
      if (note.step === null) continue;
      if (behind && note.arc < 0) {
        const apart = ((behind.hitTimeMs - note.hitTimeMs) / TRAVEL_TIME_MS) * this.flat.arcM;
        const given = giveWay(note.arc, behind.arc, apart);
        note.arc = given.arc;
        note.room = given.room;
      }
      behind = note;
    }
  }

  /** Where a note is by itself, in metres from the barline: before it, then a short drift past. */
  private arcAt(progress: number): number {
    if (progress <= 1) return this.flat.arcM * (1 - progress);
    return -PAST_DRIFT_M * (1 - Math.exp(-(progress - 1) * 4));
  }

  private burst(note: LiveNote, judgement: Judgement): void {
    const step = note.step ?? MIDDLE_STEP;
    this.pointOnLane(note.arc, this.scratch);
    const x = this.scratch.x;
    const y = this.flat.middleY + (step - MIDDLE_STEP) * STEP_M;
    const z = this.scratch.z;

    // A dead-centre note is worth a bigger bloom than one caught in the
    // tail. This is the only place in the game that grades anything, and it
    // grades it in light for half a second rather than in a number.
    const weight = judgement === 'perfect' ? 1 : judgement === 'good' ? 0.82 : 0.6;
    const now = this.fxMs / 1000;

    // Sizes are in metres and were set by looking at frames rather than by
    // taste: the first pass used sparks a third this size, and at the five
    // metres the barline sits from the camera they were two or three pixels
    // each and the hit read as nothing happening at all.
    this.emit(x, y, z, now, 0, 0.52 * weight, STRIKE_MS / 1000);
    const count = Math.round(this.sparksPerHit * weight);
    for (let n = 0; n < count; n++) {
      this.emit(x, y, z, now, 1, 0.1 + Math.random() * 0.07, 0.9 + Math.random() * 0.6);
    }
  }

  private emit(
    x: number,
    y: number,
    z: number,
    birthSec: number,
    kind: number,
    size: number,
    lifeSec: number,
  ): void {
    const i = this.sparkCursor;
    this.sparkCursor = (this.sparkCursor + 1) % this.sparkBirth.count;

    const origin = this.sparkOrigin.array as Float32Array;
    origin[i * 3] = x;
    origin[i * 3 + 1] = y;
    origin[i * 3 + 2] = z;
    (this.sparkBirth.array as Float32Array)[i] = birthSec;
    (this.sparkSize.array as Float32Array)[i] = size;
    (this.sparkLife.array as Float32Array)[i] = lifeSec;
    (this.sparkKind.array as Float32Array)[i] = kind;
    const seed = this.sparkSeed.array as Float32Array;
    seed[i * 4] = Math.random();
    seed[i * 4 + 1] = Math.random();
    seed[i * 4 + 2] = Math.random();
    seed[i * 4 + 3] = Math.random();

    this.sparkOrigin.needsUpdate = true;
    this.sparkBirth.needsUpdate = true;
    this.sparkSeed.needsUpdate = true;
    this.sparkSize.needsUpdate = true;
    this.sparkLife.needsUpdate = true;
    this.sparkKind.needsUpdate = true;
  }

  /**
   * Take the scene's own lighting, by reference.
   *
   * The staff has to be lit by the same sky as everything else — one lighting
   * model, no exceptions — and a copy would be a second one, wrong by a whole
   * time of day within a minute of walking. `createPainterlyMaterial` marks
   * every surface it builds and hands them all the *same* uniform objects, so
   * finding any one of them and rebinding to what it is already reading puts
   * the staff on the world's clock for the cost of one traversal per busk.
   *
   * It is done by search rather than by being handed the globals because the
   * alternative is a constructor parameter threaded through the stage for one
   * object's benefit, and because the search has to be repeated anyway: a
   * busk can start before any chunk of the world has been built, and the
   * uniforms only exist once one has.
   */
  private adoptWorldLight(scene: Object3D): void {
    let found: ShaderMaterial | undefined;
    scene.traverse((object) => {
      if (found) return;
      const material = (object as Mesh).material;
      const candidates = Array.isArray(material) ? material : [material];
      for (const candidate of candidates) {
        if (candidate?.userData?.painterly) found = candidate as ShaderMaterial;
      }
    });
    if (!found) return;

    // Repoint this object's own globals block at the world's uniforms, key
    // by key. Anything the world turns out not to have keeps the daylight
    // default it was built with, so a missing uniform is one term being stale
    // rather than a black ribbon.
    const shared = this.globals as unknown as Record<string, IUniform>;
    for (const key of Object.keys(shared)) {
      const uniform = found.uniforms[key];
      if (uniform) shared[key] = uniform;
    }
  }
}

// ---------------------------------------------------------------------------
// The staff's arithmetic
// ---------------------------------------------------------------------------

/**
 * The steps the paper is drawn at full strength between, for a tune that
 * reaches from `lowest` to `highest`.
 *
 * The five printed lines are always inside it: a treble staff with four lines
 * showing is not a treble staff, and a child reading pitch off line positions
 * needs all five whether or not this tune happens to visit them. Past that,
 * the paper reaches `PAPER_CLEAR_STEPS` beyond the outermost note so its head
 * and its ledger line sit on solid paper, and then dissolves.
 *
 * Exported so `songNotes.test.ts` can walk the songbook against it. That test
 * exists because the failure mode here is invisible in nine frames out of ten:
 * a tune sitting inside the staff looks fine on a ribbon that would clip the
 * one bar of the one song that reaches a ledger line, and clipping a pitch is
 * the mechanic failing.
 */
export function paperEdges(lowest: number, highest: number): { low: number; high: number } {
  const lo = Number.isFinite(lowest) ? lowest : LINE_STEPS[0];
  const hi = Number.isFinite(highest) ? highest : LINE_STEPS[LINE_STEPS.length - 1];
  // The clearance is added *outside* the max, not inside it, so the outermost
  // staff line always has clear paper past it too. Written the other way — a
  // `min` of the line and the note-plus-clearance — a tune sitting well above
  // the bottom line would have put the bottom rule exactly on the edge of the
  // dissolve, which reads as the staff running out of paper.
  return {
    low: Math.min(LINE_STEPS[0], lo) - PAPER_CLEAR_STEPS,
    high: Math.max(LINE_STEPS[LINE_STEPS.length - 1], hi) + PAPER_CLEAR_STEPS,
  };
}

/**
 * The ribbon's face, as data: where its rows and columns sit, which cells
 * carry ink, and how present the paper is at each.
 *
 * Pure, and exported, because of a dispute that could not be settled from
 * screenshots: two critics pixel-counted SIX staff lines on the shipped
 * build, three counted five, and both sides had coordinates. The truth
 * needed the geometry itself on the witness stand. The test walks this
 * layout and asserts exactly five contiguous ink bands, centred on the five
 * printed line steps — and separately that no paper fade anywhere is steep
 * enough to counterfeit a sixth (the actual culprit; see
 * `PAPER_FADE_STEPS`). `buildRibbon` consumes the same object, so the thing
 * tested is the thing drawn.
 *
 * The face is an irregular grid rather than an even one, and that is the
 * whole idea. A row exists only where the drawing changes value: either
 * side of each staff line's ink, a shoulder's width outside that, and a few
 * stations through each dissolving margin. The ink is then exact at every
 * distance because it is a gradient in metres rather than in texels. An
 * evenly tessellated ribbon fine enough to resolve a 7 mm rule would have
 * needed some thousands of quads to say the same thing worse.
 */
export interface RibbonLayout {
  /** Row heights, in diatonic steps from the middle line, ascending. */
  rows: number[];
  /** Column positions, in metres of arc from the barline, ascending. */
  cols: number[];
  /** Whether the cell at row r, column c is ink (a rule or the barline). */
  ink(r: number, c: number): boolean;
  /** The cell's opacity: ink or paper strength, through both fades. */
  alpha(r: number, c: number): number;
}

export function ribbonLayout(
  printedLow: number,
  printedHigh: number,
  arcM: number,
  /** The paper left of the barline, for the clef and the key. */
  tailM: number,
  inkHalf: number = LINE_HALF_STEPS,
): RibbonLayout {
  const soft = INK_SOFT_STEPS;

  // --- rows, in steps from the middle line ---
  const rowSet = new Set<number>();
  const bottom = printedLow - PAPER_FADE_BOTTOM_STEPS - MIDDLE_STEP;
  const top = printedHigh + PAPER_FADE_STEPS - MIDDLE_STEP;
  rowSet.add(bottom);
  rowSet.add(top);
  rowSet.add(printedLow - MIDDLE_STEP);
  rowSet.add(printedHigh - MIDDLE_STEP);
  for (const step of LINE_STEPS) {
    const y = step - MIDDLE_STEP;
    rowSet.add(y - inkHalf - soft);
    rowSet.add(y - inkHalf);
    rowSet.add(y + inkHalf);
    rowSet.add(y + inkHalf + soft);
  }
  // Four rows through each dissolving margin, so the fade is a smooth curve
  // rather than a few long linear ramps. They carry no ink — a dark band
  // anywhere out there would be read as a sixth rule, which is the one thing
  // the margin must not grow, and which its own boundary once did when the
  // fade was short. See PAPER_FADE_STEPS.
  for (let i = 1; i <= 4; i++) {
    const t = i / 5;
    rowSet.add(printedLow - MIDDLE_STEP + (bottom - (printedLow - MIDDLE_STEP)) * t);
    rowSet.add(printedHigh - MIDDLE_STEP + (top - (printedHigh - MIDDLE_STEP)) * t);
  }
  const rows = [...rowSet].sort((a, b) => a - b);

  // --- columns, in metres of arc from the barline ---
  const barHalf = BAR_HALF_STEPS * STEP_M;
  const softM = soft * STEP_M;
  const colSet = new Set<number>([-tailM, -barHalf - softM, -barHalf, barHalf, barHalf + softM]);
  // The rest of the run, biased toward the near end: that is where the
  // curvature is, where the paper is at full strength, and where a player
  // is reading. The far stretch is nearly straight and nearly gone.
  const forwardCols = 26;
  const start = barHalf + softM;
  for (let i = 1; i <= forwardCols; i++) {
    const t = i / forwardCols;
    colSet.add(start + (arcM - start) * (0.35 * t + 0.65 * t * t));
  }
  // A couple more through the tail, for the near dissolve.
  colSet.add(-tailM * 0.62);
  colSet.add(-tailM * 0.3);
  colSet.add(-tailM * (1 - NEAR_FADE_SHARE));
  const cols = [...colSet].sort((a, b) => a - b);

  // Slack on the band tests, because the rows and columns are *placed* at
  // the band edges and an exact comparison against a float that has been
  // through an addition is a coin toss.
  const eps = 1e-6;
  const staffLow = LINE_STEPS[0] - MIDDLE_STEP - inkHalf;
  const staffHigh = LINE_STEPS[LINE_STEPS.length - 1] - MIDDLE_STEP + inkHalf;

  /** How present the paper is at a height, in steps from the middle line. */
  const fadeV = (y: number): number => {
    const step = y + MIDDLE_STEP;
    if (step < printedLow) return smoothstep(printedLow - PAPER_FADE_BOTTOM_STEPS, printedLow, step);
    if (step > printedHigh) return 1 - smoothstep(printedHigh, printedHigh + PAPER_FADE_STEPS, step);
    return 1;
  };
  /** How present the paper is at an arc distance from the barline. */
  const fadeU = (arc: number): number => {
    const near = smoothstep(-tailM, -tailM * (1 - NEAR_FADE_SHARE), arc);
    const far = 1 - smoothstep(arcM * FAR_FADE_START, arcM, arc);
    return near * far;
  };
  const ink = (r: number, c: number): boolean => {
    const y = rows[r];
    const onRule = LINE_STEPS.some((step) => Math.abs(y - (step - MIDDLE_STEP)) <= inkHalf + eps);
    const inStaff = y >= staffLow - eps && y <= staffHigh + eps;
    return onRule || (inStaff && Math.abs(cols[c]) <= barHalf + eps);
  };

  return {
    rows,
    cols,
    ink,
    alpha: (r, c) => (ink(r, c) ? INK_ALPHA : PAPER_ALPHA) * fadeV(rows[r]) * fadeU(cols[c]),
  };
}

/**
 * Half a note head, in diatonic steps. Exported for the test that checks a head and
 * its ledger line land on full-strength paper.
 */
export function headHalfSteps(): number {
  return HEAD_RY * 2;
}

/**
 * Where a signature's mark stands, in metres of arc from the barline. The
 * first mark is the leftmost, as printed.
 */
export function signatureArcM(order: number, count: number): number {
  return FLAT_SIGNATURE_ARC_M - (count - 1 - order) * FLAT_SIGNATURE_STAGGER_M;
}

/**
 * The clef's edges on the flat staff, in metres of arc from the barline, left
 * of everything else: the notes that have gone by, then the key's `marks`.
 */
export function clefSpanM(marks: number): { left: number; right: number } {
  const right =
    marks > 0
      ? signatureArcM(0, marks) - FLAT_SIGNATURE_HALF_M - CLEF_GAP_M
      : -FLAT_GONE_BY_M;
  return { left: right - CLEF_WIDTH * CLEF_SPACE_M, right };
}

/** Where the flat staff lies, in the camera's own space, in metres. */
export interface FlatStaff {
  /** Distance in front of the camera. */
  depth: number;
  /** The barline, right of the frame's centre. */
  barX: number;
  /** The middle line, up from the frame's centre. */
  middleY: number;
  /** From the barline to where a note is born: just past the right edge, or the paper's right end. */
  arcM: number;
  /** From the barline to the paper's left end. */
  tailM: number;
  /** One diatonic step, as a share of the frame's height. */
  stepShare: number;
  /** Half a rule's thickness, in steps. */
  lineHalf: number;
}

/** The flat staff for a frame, or null when the frame has no shape yet. */
export function flatStaff(aspect: number, fovDeg: number, marks = 0): FlatStaff | null {
  if (!(aspect > 0)) return null;
  const wide = isWideFrame(aspect);
  const stepShare = wide
    ? Math.min(WIDE_STEP_OF_WIDTH * aspect, WIDE_STEP_OF_HEIGHT)
    : Math.min(FLAT_STEP_OF_WIDTH * aspect, FLAT_STEP_OF_HEIGHT);
  const height = STEP_M / stepShare;
  const width = height * aspect;
  const depth = height / (2 * Math.tan((fovDeg * Math.PI) / 360));
  if (wide) {
    const tailM = WIDE_CLEF_MARGIN_M - clefSpanM(marks).left;
    return {
      depth,
      barX: (tailM - WIDE_ARC_M) / 2,
      middleY: (0.5 - WIDE_MIDDLE_DOWN) * height,
      arcM: WIDE_ARC_M,
      tailM,
      stepShare,
      lineHalf: WIDE_LINE_HALF_STEPS,
    };
  }
  const bar = Math.max(FLAT_BAR_ACROSS, (CLEF_GAP_M - clefSpanM(marks).left) / width);
  return {
    depth,
    barX: (bar - 0.5) * width,
    middleY: (0.5 - FLAT_MIDDLE_DOWN) * height,
    arcM: (1 - bar) * width + FLAT_BORN_PAST_M,
    tailM: bar * width,
    stepShare,
    lineHalf: LINE_HALF_STEPS,
  };
}

/**
 * A travelling note's ink and size over its flight, `progress` running 0 at
 * birth to 1 at the barline, and holding past it. It is drawn at its engraved
 * size all the way and only swells as it lands: a head that changed size would
 * not sit in its space.
 */
export function flatEnvelope(progress: number, quick = false): { alpha: number; scale: number } {
  const p = Math.min(progress, 1);
  const urgency = smoothstep(URGENCY_START, URGENCY_END, p);
  return {
    alpha: smoothstep(0, 0.12, p) * (0.9 + 0.1 * urgency),
    scale: quick ? 1 : 1 + (ARRIVAL_SWELL - 1) * smoothstep(SWELL_START, 1, p),
  };
}

/**
 * How long a note or rest stays on the paper once it is struck or begun: as long as
 * it lasts, if that is two beats or more; 0 for a shorter one, which goes at once.
 * Read off the notes beside it, so it holds at any tempo.
 */
export function heldForMs(beat: SongBeat, before: SongBeat | undefined, after: SongBeat | undefined): number {
  if (beat.beats < HELD_BEATS) return 0;
  if (after) return after.hitTimeMs - beat.hitTimeMs;
  return before ? ((beat.hitTimeMs - before.hitTimeMs) / before.beats) * beat.beats : 0;
}

/** How much ink a held note has, `sinceMs` into the `heldMs` it stays. */
export function heldAlpha(sinceMs: number, heldMs: number): number {
  const through = clamp(sinceMs / heldMs, 0, 1);
  return (1 - (1 - HELD_LAST_INK) * through) * clamp((heldMs - sinceMs) / HELD_OUT_MS, 0, 1);
}

/**
 * Where a note that has gone by stands, and how much of it is left, when the
 * note behind it is at `behindM`. They are never nearer than `PAST_CLEAR_M`, or
 * than they are written (`apartM`), so a note before the barline is not moved.
 * It still stops short of the clef: with no room left there, it goes out.
 */
export function giveWay(arcM: number, behindM: number, apartM: number): { arc: number; room: number } {
  const wanted = Math.min(arcM, behindM - Math.min(PAST_CLEAR_M, Math.max(0, apartM)));
  const over = Math.max(0, -PAST_DRIFT_M - wanted);
  return { arc: Math.max(wanted, -PAST_DRIFT_M), room: 1 - smoothstep(0, PAST_CROWDED_M, over) };
}

/**
 * Where the bar line in front of a note stands, in metres before the barline,
 * and how present it is; null when it is not to be seen. See `BAR_LINE_BEFORE_M`.
 */
export function barLineAt(
  progress: number,
  arcM: number,
  afterMs = Infinity,
): { arc: number; alpha: number } | null {
  const room = (afterMs / TRAVEL_TIME_MS) * arcM - TAIL_REACH_M;
  const arc = arcM * (1 - progress) - clamp(room, BAR_LINE_NEAREST_M, BAR_LINE_BEFORE_M);
  const alpha = smoothstep(BAR_LINE_GONE_M, BAR_LINE_FADES_M, arc) * flatEnvelope(progress).alpha;
  return alpha > 0.004 ? { arc, alpha } : null;
}

/**
 * Which of two notes is drawn first, and so underneath.
 *
 * The glyphs write no depth, so where two heads overlap the later one drawn
 * wins. Notes already answered go to the bottom and the rest are drawn from
 * the far end in: the next note to tap is always whole.
 */
export function paintOrder(
  a: Pick<LiveNote, 'state' | 'hitTimeMs'>,
  b: Pick<LiveNote, 'state' | 'hitTimeMs'>,
): number {
  const waiting = Number(a.state === 'travelling') - Number(b.state === 'travelling');
  return waiting || b.hitTimeMs - a.hitTimeMs;
}

// ---------------------------------------------------------------------------
// The lighting model, read rather than copied
// ---------------------------------------------------------------------------

/**
 * Read a `#define`d constant out of the painterly fragment shader.
 *
 * The lighting model this staff's notes are lit by lives in `painterly.ts` as a
 * handful of `#define`s, and this file has to evaluate the same model because
 * neither a billboarded glyph nor a per-vertex-alpha veil can run that
 * material. For most of this project's life the numbers were *copied* here,
 * with a comment explaining that copying them was deliberate — and then one of
 * them drifted and stayed drifted: `AMBIENT_STRENGTH` came down from 0.32 to
 * 0.27 over there and the copy here never followed, so the notes spent every
 * dark hour predicting a world 19 per cent brighter than the shader was
 * painting, which made `LIGHT_FLOOR` fire later and smaller at exactly the
 * hours it exists for. That is the same class of fault as every structural bug
 * this project has found: two constants that had to agree and were never
 * compared.
 *
 * So they are not copied any more; they are read, once, out of the shader
 * source. That is the single source of truth by construction — the string this
 * parses is the string the GPU is running — and it cannot drift, because there
 * is only one of it.
 *
 * The anchor is `^\s*#define`, with the multiline flag. Deliberately, and for
 * a reason this project has already paid for once: three's own preprocessor
 * only substitutes an `#include` that STARTS a line, and a probe that ignored
 * that quietly measured nothing for a round. A directive that is not at the
 * start of a line is not a directive, and this must not match one.
 *
 * The fallbacks are the shader's current values, so a parse that ever fails
 * degrades to today's behaviour rather than to black — and `songNotes.test.ts`
 * asserts the parse actually finds every one of them in the real material, so
 * a rename over there fails a test here instead of silently falling back.
 */
export function painterlyConstant(source: string, name: string, fallback: number): number {
  const match = new RegExp(`^[ \\t]*#define[ \\t]+${name}[ \\t]+([0-9.eE+-]+)`, 'm').exec(source);
  const value = match ? Number(match[1]) : Number.NaN;
  return Number.isFinite(value) ? value : fallback;
}

/**
 * The names and fallbacks of every painterly constant the staff's own lighting
 * has to agree with. Exported so the test can walk them.
 */
export const PAINTERLY_CONSTANTS = {
  AMBIENT_STRENGTH: 0.27,
  SUN_STRENGTH: 0.92,
  FG_TIER_DEPTH: 0.3,
  FG_TIER_NEAR_M: 4.0,
  FG_TIER_FAR_M: 45.0,
} as const;

// ---------------------------------------------------------------------------
// Glyphs
// ---------------------------------------------------------------------------

/** The size of a cell in metres: `STEP_PX` of it is one step on the staff. */
function glyphWorldSize(): number {
  return (STEP_M * ATLAS_CELL_PX) / STEP_PX;
}

/**
 * Draw every glyph the songbook can ask for, once, onto one canvas.
 *
 * `style` picks what the letters say (task 191): `letterForStep` or
 * `solfegeAtStep`. Which note lives in which cell does not change with it; see
 * `repaintNoteGlyphs`.
 */
function buildGlyphAtlas(style: LabelStyle): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_COLS * ATLAS_CELL_PX;
  canvas.height = ATLAS_ROWS * ATLAS_CELL_PX;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('no 2d context for the note atlas');

  for (let cell = 0; cell < SHARP_CELL; cell++) {
    paintGlyphCell(ctx, cell, style, null);
  }

  // The three accidental marks (task 165).
  // Body channel only — an accidental carries no letter, so no label style
  // ever touches these three.
  const accidentals: Array<[number, 'sharp' | 'flat' | 'natural']> = [
    [SHARP_CELL, 'sharp'],
    [FLAT_CELL, 'flat'],
    [NATURAL_CELL, 'natural'],
  ];
  for (const [cell, kind] of accidentals) {
    const col = cell % ATLAS_COLS;
    const row = Math.floor(cell / ATLAS_COLS);
    ctx.save();
    ctx.translate(col * ATLAS_CELL_PX + ATLAS_CELL_PX / 2, row * ATLAS_CELL_PX + ATLAS_CELL_PX / 2);
    drawAccidental(ctx, kind);
    ctx.restore();
  }

  const texture = new CanvasTexture(canvas);
  // Linear without mipmaps: the glyphs are drawn at a wide range of sizes
  // and a mip chain built from a sparse atlas bleeds neighbouring cells into
  // each other at distance, which shows up as a faint second letter.
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.generateMipmaps = false;
  return texture;
}

/** The clef's square picture, in staff spaces a side: its height and a little air. */
const CLEF_CELL_SPACES = CLEF_HEIGHT + 0.4;
/** The middle of the clef, up from its G line. */
const CLEF_MIDDLE_SPACES = (CLEF_BOX.top + CLEF_BOX.bottom) / 2;
const CLEF_CELL_PX = 512;

/**
 * The clef has a picture of its own: it is seven spaces tall, and a note's
 * cell blown up to that is a blur. One mark a picture has no neighbour to
 * bleed into, so this one can have mipmaps.
 */
function buildClefTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = CLEF_CELL_PX;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('no 2d context for the clef');
  ctx.fillStyle = ctx.strokeStyle = 'rgb(255,0,0)';
  const space = CLEF_CELL_PX / CLEF_CELL_SPACES;
  paintClef(ctx, CLEF_CELL_PX / 2, CLEF_CELL_PX / 2 + CLEF_MIDDLE_SPACES * space, space);
  return new CanvasTexture(canvas);
}

/**
 * Paint one atlas cell (a pitched note or a rest) at its
 * fixed grid position. Shared by the initial build and by
 * `repaintNoteGlyphs`'s in-place redraw, so the two can never paint a cell
 * two different ways.
 *
 * `clearRect` first: on the initial build the canvas is already blank and
 * this is a no-op, but a redraw is painting over a previous letter's
 * pixels, still present in both channels this file uses (`lighter`
 * compositing adds the new letter's green rather than replacing it). Skip
 * the clear and a family that has toggled the style twice would be reading
 * two solfège syllables laid on top of each other.
 */
function paintGlyphCell(ctx: CanvasRenderingContext2D, cell: number, style: LabelStyle, key: KeySignature | null): void {
  const col = cell % ATLAS_COLS;
  const row = Math.floor(cell / ATLAS_COLS);
  ctx.clearRect(col * ATLAS_CELL_PX, row * ATLAS_CELL_PX, ATLAS_CELL_PX, ATLAS_CELL_PX);
  ctx.save();
  ctx.translate(col * ATLAS_CELL_PX + ATLAS_CELL_PX / 2, row * ATLAS_CELL_PX + ATLAS_CELL_PX / 2);
  if (cell >= FIRST_REST_CELL) {
    ctx.fillStyle = ctx.strokeStyle = 'rgb(0,0,0)';
    paintRest(ctx, NOTE_VALUES[cell - FIRST_REST_CELL], STEP_PX * 2);
  } else {
    drawNote(ctx, cell, style, key);
  }
  ctx.restore();
}

/**
 * Repaint the note cells in place when the family's label-style choice changes
 * mid-session (task 191), or a tune in another key comes up (run 582): in G an F's
 * letter is F♯. A change of key (`was` given) repaints only the places either key
 * alters. In place, and not a second set of cells, so that a
 * note already on its way changes its label too. The rests and accidentals
 * carry no letter.
 */
function repaintNoteGlyphs(
  atlas: CanvasTexture,
  style: LabelStyle,
  key: KeySignature | null,
  was?: KeySignature | null,
): void {
  const canvas = atlas.image as HTMLCanvasElement;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  for (let cell = 0; cell < NOTE_CELLS; cell++) {
    const step = stepOfCell(cell);
    if (was !== undefined && !markInKey(step, key) && !markInKey(step, was)) continue;
    paintGlyphCell(ctx, cell, style, key);
  }
  atlas.needsUpdate = true;
}

/** The staff step a note's cell is drawn for. */
function stepOfCell(cell: number): number {
  return LOWEST_DRAWN_STEP + Math.floor(cell / NOTE_VALUES.length);
}

function drawNote(ctx: CanvasRenderingContext2D, cell: number, style: LabelStyle, key: KeySignature | null): void {
  const step = stepOfCell(cell);
  const mark = markInKey(step, key);
  const shape = noteShape(NOTE_VALUES[cell % NOTE_VALUES.length]);
  const label = style === 'solfege' ? solfegeAtStep(step) : letterForStep(step);
  const space = STEP_PX * 2;

  ctx.fillStyle = shape.hollow ? 'rgb(255,0,0)' : 'rgb(0,0,0)';
  // Wider than the head on both sides, as engraved. A ledger that stops at the
  // head reads as a smudge.
  for (const offset of ledgerOffsets(step)) ctx.fillRect(-LEDGER_HALF_PX, -offset * STEP_PX - 2.75, LEDGER_HALF_PX * 2, 5.5);

  paintNote(ctx, shape, { space, down: stemDown(step), onLine: step % 2 === 0 });
  if (shape.hollow) {
    // Filled with cream, not cut out: a staff line through the middle would
    // strike out the letter.
    ctx.fillStyle = 'rgb(255,0,255)';
    openHeadPath(ctx, space);
    ctx.fill();
  }

  // The letter, in the green channel. `lighter` keeps the body's coverage
  // underneath instead of replacing it, which is what lets the shader tint
  // the head and the letter differently from one sample.
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = 'rgb(0,255,0)';
  // Filling more of the head than looks necessary in the atlas. At the size
  // a phone held sideways draws a note — about ten pixels of letter — a
  // third of the glyph's height is lost to the antialiasing at its edges,
  // and the letter is the scaffold the whole pedagogy rests on. Measured, a
  // letter at 36 rather than 33 is worth about a fifth of the contrast
  // between a letter and the head it sits in on that screen.
  //
  // The same 36px size serves solfège syllables too — deliberately not
  // shrunk to "make room". Measured in the real font stack (headless
  // Chromium, this exact font string): the widest syllable, "sol", sets at
  // 42px against a single letter's widest, "G", at 28px — both comfortably
  // inside the note head's own rotated footprint, which spans about 55px
  // (2x sqrt((HEAD_RX·cos34°)² + (HEAD_RY·sin34°)²)) horizontally, itself
  // well short of the cell. Shrinking the font to "fit" a syllable
  // that already fits would only have repeated the opacity-fade mistake
  // DESIGN.md's Pedagogy section rejects for the letters: smaller but still
  // legible teaches nothing extra and reads worse for no reason.
  const font = (px: number) => `bold ${px}px Georgia, "Times New Roman", serif`;
  ctx.font = font(36);
  // A sharp or flat stands close behind its letter, the pair centred. Only a
  // solfège syllable is too wide to have one beside it, and gives up some size.
  const room = mark ? LETTER_MARK_PX + 1 : 0;
  const most = (shape.hollow ? 44 : 50) - room;
  if (mark) ctx.font = font(Math.min(36, Math.floor((36 * most) / ctx.measureText(label).width)));
  const x = -room / 2;
  if (mark) drawLetterMark(ctx, mark, x + ctx.measureText(label).width / 2 + 1 + LETTER_MARK_PX / 2);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Optical centre, not geometric: capital letters in most serif faces sit
  // slightly high of the middle baseline.
  ctx.fillText(label, x, 1.5);
  if (shape.hollow) {
    // Dark on light looks thinner than light on dark, so it gets a little more.
    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineWidth = 1.6;
    ctx.strokeText(label, x, 1.5);
  }
  ctx.globalCompositeOperation = 'source-over';
}

/** How wide the sharp or flat behind a letter is, in atlas pixels. */
const LETTER_MARK_PX = 13;

/**
 * The sharp or flat behind a letter, centred on `x` and a little raised. Drawn,
 * not typed: a phone's serif face may have neither sign.
 */
function drawLetterMark(ctx: CanvasRenderingContext2D, kind: 'sharp' | 'flat', x: number): void {
  ctx.save();
  ctx.translate(x, -4);
  ctx.strokeStyle = ctx.fillStyle;
  ctx.beginPath();
  if (kind === 'sharp') {
    for (const side of [-2.6, 2.6]) {
      ctx.moveTo(side, -10);
      ctx.lineTo(side, 10);
      ctx.moveTo(-6.5, side * 1.4 + 1.3);
      ctx.lineTo(6.5, side * 1.4 - 1.3);
    }
  } else {
    ctx.moveTo(-4, -13);
    ctx.lineTo(-4, 9);
    ctx.bezierCurveTo(1, 7, 5, 3, 4, -1);
    ctx.bezierCurveTo(3, -4, -2, -3, -4, 1);
  }
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.restore();
}

/**
 * An accidental mark, drawn bold. These are read at signature size — about
 * three-quarters of a head — so every stroke is heavier than engraved print
 * would have it, to stay legible.
 */
function drawAccidental(ctx: CanvasRenderingContext2D, kind: 'sharp' | 'flat' | 'natural'): void {
  ctx.fillStyle = 'rgb(255,0,0)';
  if (kind === 'sharp') {
    // Two uprights, two slanted cross-strokes.
    ctx.fillRect(-13, -34, 7, 68);
    ctx.fillRect(6, -34, 7, 68);
    ctx.save();
    ctx.rotate(-0.16);
    ctx.fillRect(-26, -17, 52, 9);
    ctx.fillRect(-26, 8, 52, 9);
    ctx.restore();
    return;
  }
  if (kind === 'flat') {
    // A tall stem with a bowl on its lower right.
    ctx.fillRect(-14, -40, 7, 74);
    ctx.beginPath();
    ctx.moveTo(-7, 2);
    ctx.bezierCurveTo(14, -8, 22, 10, -7, 30);
    ctx.bezierCurveTo(2, 16, 2, 8, -7, 12);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(1, 14, 11, 13, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgb(0,0,0)';
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.ellipse(2, 15, 5, 6, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    return;
  }
  // Natural: two offset uprights joined by two horizontals.
  ctx.fillRect(-11, -34, 6.5, 52);
  ctx.fillRect(4.5, -18, 6.5, 52);
  ctx.save();
  ctx.rotate(-0.12);
  ctx.fillRect(-13, -12, 26, 8.5);
  ctx.fillRect(-13, 8, 26, 8.5);
  ctx.restore();
}

/** Half a ledger line, in atlas pixels: a fifth wider than its head each side, and no more, or two low Cs in a row are joined. */
export const LEDGER_HALF_PX = 36;

/** The ledger lines a note wears, in steps up from its head: `ledgerLineSteps`, seen from the note. */
export function ledgerOffsets(step: number): number[] {
  return ledgerLineSteps(step).map((line) => line - step);
}

/** Which atlas cell a written note wants. A step past the drawable range is drawn an octave in. */
export function cellFor(step: number, beats: number): number {
  let drawn = step;
  while (drawn < LOWEST_DRAWN_STEP) drawn += 7;
  while (drawn > HIGHEST_DRAWN_STEP) drawn -= 7;
  return (drawn - LOWEST_DRAWN_STEP) * NOTE_VALUES.length + valueIndex(beats);
}

/** And a rest. */
export function restCellFor(beats: number): number {
  return FIRST_REST_CELL + valueIndex(beats);
}

function makeLive(
  beat: SongBeat,
  before: SongBeat | undefined,
  revealLeadMs: number,
  step: number | null,
  heldMs: number,
): LiveNote {
  // The step arrives spelt (SongNotes.stepOf): through the key for a Book
  // Two song, naturals-only for Book One — where an accidental still answers
  // null, and guessing a spelling for one would be worse than drawing a
  // rest. In a key the letter in the head says what it sounds, F♯ and not
  // F (`repaintNoteGlyphs`, run 582); by the head there is no sign, because the
  // signature carries it, which is the notation being taught.
  return {
    index: beat.index,
    hitTimeMs: beat.hitTimeMs,
    step,
    cell: step === null ? restCellFor(beat.beats) : cellFor(step, beat.beats),
    state: 'travelling',
    changedMs: 0,
    revealLeadMs,
    answers: false,
    heldMs,
    quick: beat.beats < 1,
    arc: 0,
    room: 1,
    // A tune's very first bar has no line in front of it, as printed.
    barAfterMs: beat.opensBar && before ? beat.hitTimeMs - before.hitTimeMs : null,
  };
}

// ---------------------------------------------------------------------------
// Buffers and small maths
// ---------------------------------------------------------------------------

function quadPositions(): BufferAttribute {
  return new BufferAttribute(
    new Float32Array([
      -0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0,
      -0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0,
    ]),
    3,
  );
}

function dynamic(count: number, size: number): BufferAttribute {
  const attribute = new BufferAttribute(new Float32Array(count * size), size);
  attribute.setUsage(DynamicDrawUsage);
  return attribute;
}

function instanced(count: number, size: number): InstancedBufferAttribute {
  const attribute = new InstancedBufferAttribute(new Float32Array(count * size), size);
  attribute.setUsage(DynamicDrawUsage);
  return attribute;
}

/**
 * Scale a colour so one unit of it carries one unit of relative luminance,
 * leaving its hue exactly where it was.
 *
 * Used on `FLOOR_WARMTH`, because `LIGHT_FLOOR` is quoted in relative
 * luminance and a warm colour's own luminance is well under one — paying a
 * luminance debt in un-normalised lamplight settles it at 72 cents in the
 * pound. Mutates and returns the colour it is given; every caller here hands
 * it a fresh one.
 */
export function unitLuminance(color: Color): Color {
  const luma = 0.2126 * color.r + 0.7152 * color.g + 0.0722 * color.b;
  return luma > 1e-4 ? color.multiplyScalar(1 / luma) : color;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge0 === edge1) return x < edge0 ? 0 : 1;
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

// ---------------------------------------------------------------------------
// Shaders
// ---------------------------------------------------------------------------

/**
 * The light the paper and the notes share, as GLSL: one string in both
 * shaders, so a head keeps its ratio to the paper it is printed on.
 * `uWorldLight` arrives exposed. The tier is `painterly.ts`'s darkening close
 * to the camera, and the floor is worked out after it.
 */
const LIGHT_CHUNK = /* glsl */ `
uniform vec3 uWorldLight;
uniform vec3 uFloorColor;
uniform float uFloor;
uniform float uSunHeight;
uniform float uTierDepth;
uniform float uTierNear;
uniform float uTierFar;

vec3 staffLight(float depth) {
  float nearness = 1.0 - smoothstep(uTierNear, uTierFar, depth);
  vec3 lit = uWorldLight * (1.0 - uTierDepth * nearness * uSunHeight);
  float lum = dot(lit, vec3(0.2126, 0.7152, 0.0722));
  float lift = max(0.0, uFloor - lum);
  return lit + uFloorColor * lift;
}
`;

const RIBBON_VERTEX = /* glsl */ `
attribute vec3 aColor;
attribute float aAlpha;
uniform float uShown;

varying vec3 vColor;
varying float vAlpha;
varying float vDepth;
varying vec3 vWorld;

void main() {
  vColor = aColor;
  vAlpha = aAlpha * uShown;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vDepth = length(world.xyz);
  gl_Position = projectionMatrix * world;
}
`;

const RIBBON_FRAGMENT = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
varying float vDepth;
varying vec3 vWorld;

${LIGHT_CHUNK}

void main() {
  if (vAlpha < 0.004) discard;
  // The paper's own tooth: a cheap two-octave hash in world space, standing
  // in for the grain the shared material would have given this surface. It
  // multiplies the colour, so — like every other field on this object — it
  // cannot change the ratio between a rule and the paper it is drawn on.
  vec3 p = vWorld * 7.3;
  float tooth = fract(sin(dot(floor(p), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
  float toothB = fract(sin(dot(floor(p * 2.7), vec3(39.346, 11.135, 83.155))) * 24634.6345);
  float paper = 1.0 - 0.07 * (tooth * 0.6 + toothB * 0.4);

  vec3 color = vColor * paper * staffLight(vDepth);
  gl_FragColor = vec4(color, vAlpha);

  // The two chunks every other surface in this game ends with. Without them
  // this shader would be writing a linear-space colour straight into a
  // framebuffer that is read as sRGB — see the note in the glyph shader,
  // where getting this wrong once cost the pitch letters entirely.
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const GLYPH_VERTEX = /* glsl */ `
attribute vec3 aPos;
attribute vec2 aCell;
attribute float aScale;
attribute float aAlpha;
uniform float uShown;
attribute float aPale;
attribute float aLetter;

uniform float uSize;

varying vec2 vQuad;
varying vec2 vCell;
varying float vAlpha;
varying float vPale;
varying float vDepth;
varying float vLetter;

void main() {
  vQuad = position.xy;
  vCell = aCell;
  vAlpha = aAlpha * uShown;
  vPale = aPale;
  vLetter = aLetter;
  vec4 view = vec4(aPos, 1.0);
  vDepth = length(view.xyz);

  view.xy += position.xy * uSize * aScale;
  gl_Position = projectionMatrix * view;
}
`;

const GLYPH_FRAGMENT = /* glsl */ `
uniform sampler2D uAtlas;
uniform vec2 uCellSize;
uniform vec3 uColor;
uniform vec3 uInk;
uniform vec3 uPale;
uniform vec3 uPaleInk;

varying vec2 vQuad;
varying vec2 vCell;
varying float vAlpha;
varying float vPale;
varying float vDepth;
varying float vLetter;

${LIGHT_CHUNK}

void main() {
  if (vAlpha < 0.004) discard;
  vec2 uv = vCell + (vQuad + 0.5) * uCellSize;
  vec4 t = texture2D(uAtlas, uv);
  float cover = t.a;
  if (cover < 0.01) discard;
  // An open head is the same two inks the other way round: cream inside, and
  // its ring and letter dark. As it softens both stay on their own side.
  vec3 body = mix(uColor, mix(uPale, uPaleInk, t.r), vPale);
  // The letter is cream on the instrument's colour. Cream is the notation's
  // own colour everywhere in this game, so a note reads as ink on paper
  // rather than as a coloured shape with a hole in it.
  //
  // And it turns over with the head as the note softens, so the letter is
  // always the far end of the head's own value rather than always the light
  // one. See PALE_INK for the measurement that forced this.
  vec3 letter = mix(uInk, mix(uPaleInk, uPale, t.r), vPale);
  // vLetter is the scaffold's dose (core/scaffold.ts, via core/reveal.ts):
  // 0 hides the letter inside an intact head while recall is being asked
  // for, 1 is the letter as it always was. The head's coverage never
  // changes — the prompt fades, never the answer.
  float inked = clamp(t.g, 0.0, 1.0) * clamp(vLetter, 0.0, 1.0);
  vec3 color = mix(body, letter, mix(inked, 1.0 - inked, t.b));
  gl_FragColor = vec4(color * staffLight(vDepth), cover * vAlpha);

  // The two chunks the rest of the world's surfaces end with, and the reason
  // a note could not be lit before they were here.
  //
  // Without them this shader was writing a linear-space colour straight into
  // a framebuffer that is read as sRGB, and getting away with it: an unlit
  // cream at 0.87 linear was displayed as 0.87 sRGB, which is a bright cream
  // and looked deliberate. It was not. The moment the colour was multiplied
  // by a real lighting term the mistake became a twentieth of the brightness
  // it should have been — measured, the letter's contrast against its own
  // note head fell from 3.8 to 1.1 and the pitch letters became unreadable,
  // which is the one regression this file is not allowed to ship.
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const RING_VERTEX = /* glsl */ `
uniform float uSize;
varying vec2 vQuad;
void main() {
  vQuad = position.xy;
  vec4 view = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  view.xy += position.xy * uSize;
  gl_Position = projectionMatrix * view;
}
`;

const RING_FRAGMENT = /* glsl */ `
uniform float uTime;
varying vec2 vQuad;

float ringAt(float d, float t) {
  float r = mix(0.3, 0.92, 1.0 - (1.0 - t) * (1.0 - t));
  float w = mix(0.1, 0.045, t);
  return smoothstep(w, w * 0.35, abs(d - r)) * (1.0 - t) * smoothstep(0.0, 0.08, t);
}

void main() {
  float d = length(vQuad) * 2.0;
  float cycle = uTime / ${RING_PERIOD_SEC.toFixed(2)};
  // A steady glow behind the head, and two rings half a breath apart.
  float glow = smoothstep(0.62, 0.12, d) * 0.6;
  float a = max(glow, max(ringAt(d, fract(cycle)), ringAt(d, fract(cycle + 0.5))));
  a *= smoothstep(0.0, 0.25, uTime);
  if (a < 0.004) discard;
  // Ember, not gold: gold on cream is nothing (run 620).
  gl_FragColor = vec4(0.9, 0.27, 0.03, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const SPARK_VERTEX = /* glsl */ `
attribute vec3 aOrigin;
attribute float aBirth;
attribute vec4 aSeed;
attribute float aSize;
attribute float aLife;
attribute float aKind;

uniform float uNow;
uniform float uMotion;

varying vec2 vQuad;
varying float vAlpha;
varying float vTint;
varying float vBloom;

void main() {
  vQuad = position.xy;
  vTint = aSeed.z;
  vBloom = 1.0 - step(0.5, aKind);

  float t = clamp((uNow - aBirth) / max(aLife, 0.001), 0.0, 1.0);
  float alive = step(0.0, uNow - aBirth) * (1.0 - step(1.0, (uNow - aBirth) / max(aLife, 0.001)));

  vec3 offset = vec3(0.0);
  float size = aSize;

  if (aKind < 0.5) {
    // The bloom: no travel, just a soft swell where the note was struck.
    size *= 0.45 + t * 1.7;
    vAlpha = alive * (1.0 - t);
  } else {
    float ang = aSeed.x * 6.2831853;
    float rise = aSeed.y;
    if (uMotion < 0.5) {
      // drift — the flute. Outward and up, unhurried, barely a direction.
      offset = vec3(cos(ang) * 0.55, 0.5 + rise * 0.5, sin(ang) * 0.55) * t;
    } else if (uMotion < 1.5) {
      // spiral — hurdy-gurdy and bells. A wheel, and a bell's turning ring.
      float a = ang + t * 4.5;
      float r = 0.1 + t * 0.5;
      offset = vec3(cos(a) * r, t * (0.7 + rise * 0.6), sin(a) * r);
    } else if (uMotion < 2.5) {
      // pulse — lute and drum. Out hard, then nothing: a struck thing.
      float r = (1.0 - pow(1.0 - t, 3.0)) * 0.75;
      offset = vec3(cos(ang) * r, (rise - 0.4) * r * 1.2, sin(ang) * r);
    } else {
      // cascade — the harp. Thrown up a little and then let fall.
      offset = vec3(cos(ang) * 0.4 * t, 0.75 * t - 1.5 * t * t, sin(ang) * 0.4 * t);
    }
    size *= 1.0 - t * 0.35;
    vAlpha = alive * (1.0 - t) * (1.0 - t * 0.4);
  }

  vec4 view = vec4(aOrigin + offset, 1.0);
  view.xy += position.xy * size;
  gl_Position = projectionMatrix * view;
}
`;

const SPARK_FRAGMENT = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uAccent;
uniform vec3 uGlow;

varying vec2 vQuad;
varying float vAlpha;
varying float vTint;
varying float vBloom;

void main() {
  float d = length(vQuad) * 2.0;
  // A spark is a lit grain with an ember's edge, so it shows on pale paper, on
  // ink and on a dark road. The bloom is soft and has no middle: the letter that
  // has just been played is under it.
  float grain = smoothstep(1.0, 0.6, d);
  float bloom = smoothstep(1.0, 0.5, d) * 0.85;
  float a = mix(grain, bloom, vBloom) * vAlpha;
  if (a < 0.004) discard;
  vec3 edge = mix(uColor, uAccent, vTint);
  gl_FragColor = vec4(mix(edge, uGlow, (1.0 - vBloom) * smoothstep(0.62, 0.25, d)), a);
  #include <colorspace_fragment>
}
`;
