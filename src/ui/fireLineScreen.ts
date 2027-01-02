/**
 * The fire's one line, on the practice staff (ROADMAP M8; the rules are in
 * `core/fireLine.ts`).
 *
 * Its own small file rather than another mode of `freePlayScreen.ts`: that
 * screen also records, names, hides its dot and switches labels, and none of
 * it belongs in front of someone at their first fire. The staff's geometry is
 * shared (`core/freePlay.ts`), so a place here is a place there.
 *
 * It is a sheet of the game's own paper held up at the fire (run 538), and the
 * fire's light moves on its foot.
 *
 * One ember disc says the note's name, one ember dot shows where it goes. When
 * the name comes without the dot, finding the place is the whole game. Tapping
 * the disc is asking for help, and always gets it. When the line is all there
 * the game plays it back in its own rhythm and goes back to the fire.
 */

import { wantsCalm } from '../core/calm';
import { TEXT_SCALE, type } from './textScale';
import {
  FREE_PLAY_HIGH_STEP,
  FREE_PLAY_LOW_STEP,
  SIGNATURE_MARK_SPACING,
  type FreePlayStaff,
  freePlayStaff,
  freePlayStepAt,
  freePlayStepY,
  practiceAccidentalAt,
  practiceKey,
  practiceSemitoneAt,
  practiceSignature,
} from '../core/freePlay';
import {
  LINE_START,
  type LineNote,
  type LineProgress,
  dotShown,
  helpLine,
  isAgain,
  lineFound,
  lineTap,
  nameWasEnough,
} from '../core/fireLine';
import type { InstrumentVoice } from '../core/instruments';
import { type KeySignature, STAFF_LINE_STEPS, ledgerLineSteps, letterForStep, solfegeAtStep } from '../core/notation';
import { currentLabelStyle } from '../core/scaffoldStorage';
import type { Song } from '../core/song';
import { touchTick } from '../core/touchTick';
import { semitoneToFrequency } from '../audio/baseLoop';
import { playVoiceNote } from '../audio/instrumentVoice';
import { AUDIO_MANIFEST } from '../audio/manifest';
import { BOOK_FACE, bindRowActivation } from './Hud';
import { CLEF_ROOM, clefMark } from './clefMark';
import { nameAside, noteMark } from './noteMark';
import { pageScale } from './bigScreen';
import { BUTTON_FACE, BUTTON_WORDS, PAGE_EMBER, PAGE_INK, PAGE_RULE } from './paper';
import { type HudChrome, practiceSoundBox, stillStaffWidth } from './hudLayout';

const DISC = 60;
const BUTTON = 52;
/** Shorter than this and the disc stands beside the staff, not above it. */
const SHORT_SCREEN = 480;
/** The words beside the staff need this much, at ordinary type; the staff gives it up. */
const SIDE_WORDS = 75;
const SIDE_GAP = 24;
/** The sheet's own edge, from the screen's, and past the staff's right end when it stops there. */
const SHEET_EDGE = 8;
const SHEET_PAST_STAFF = 16;
/** Playing the line back: ms a beat, and the breath before and after. */
const BEAT_MS = 520;
const BREATH_MS = 700;
/** A name nobody has answered for this long wears the ring itself: tapping it shows the place (M234). */
const STUCK_MS = 7000;

export interface FireLineOptions {
  song: Song;
  line: LineNote[];
  /** Where it was left, when the app was closed in the middle (M233). */
  from?: { progress: LineProgress; told: readonly number[] };
  voice: InstrumentVoice;
  /** Null when this device gave no sound: the line can still be read. */
  sound: { ctx: AudioContext; destination: AudioNode } | null;
  /** The sheet, in the colour the fire's own page has just now. */
  paper: string;
  /** Where the corners and the safe area are, asked for again on every resize. */
  chrome: () => HudChrome;
  /** A place was asked for by name: was the name enough? Told once a place, the first time it comes up. */
  onAsked: (step: number, found: boolean) => void;
  /** One more tap or asking for help: how the line stands now. */
  onProgress: (progress: LineProgress, told: number[]) => void;
  /** Played back, or left early. */
  onClose: () => void;
}

export class FireLineScreen {
  private readonly root: HTMLDivElement;
  private readonly sheet: HTMLDivElement;
  private readonly staffLayer: HTMLDivElement;
  private readonly heads: HTMLDivElement;
  private readonly asking: HTMLDivElement;
  private readonly title: HTMLDivElement;
  private readonly disc: HTMLDivElement;
  private readonly hint: HTMLDivElement;
  private readonly dot: HTMLDivElement;
  private readonly name: HTMLDivElement;
  private readonly leave: HTMLDivElement;
  private readonly key: KeySignature | null;
  private staff: FreePlayStaff = freePlayStaff(600, 60, 60);
  private progress: LineProgress;
  private playedBack = -1;
  private readonly told: Set<number>;
  private nameTimer = 0;
  private stuckTimer = 0;
  private timers: number[] = [];
  private readonly onResize = () => this.layout();

  constructor(host: HTMLElement, private readonly opts: FireLineOptions) {
    this.key = practiceKey(opts.song);
    this.progress = opts.from?.progress ?? LINE_START;
    this.told = new Set(opts.from?.told);
    this.root = box({
      inset: '0',
      zIndex: '5',
      pointerEvents: 'auto',
      touchAction: 'none',
      font: `400 ${type(17)}/1.35 ${BOOK_FACE}`,
      color: PAGE_INK,
      userSelect: 'none',
      WebkitUserSelect: 'none',
    });
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-modal', 'true');
    this.root.setAttribute('aria-label', `Find the tune: ${opts.song.title}`);
    this.sheet = box({
      background: opts.paper,
      borderRadius: '6px',
      boxShadow: '0 4px 20px rgba(20, 14, 18, 0.5), inset 0 0 26px rgba(150, 105, 60, 0.22)',
      overflow: 'hidden',
      pointerEvents: 'none',
    });
    const firelight = box({
      inset: '50% 0 0',
      background: 'radial-gradient(75% 100% at 50% 100%, rgba(255, 170, 80, 0.55), rgba(255, 170, 80, 0))',
      opacity: '0.85',
    });
    this.sheet.appendChild(firelight);
    if (!wantsCalm()) firelight.animate?.(
      [0.85, 0.6, 0.95, 0.7, 0.85].map((opacity) => ({ opacity })),
      { duration: 3400, iterations: Infinity, easing: 'ease-in-out' },
    );
    this.staffLayer = box({ inset: '0', pointerEvents: 'none' });
    this.heads = box({ inset: '0', pointerEvents: 'none' });
    this.dot = box({
      width: '22px',
      height: '16px',
      borderRadius: '50%',
      background: PAGE_EMBER,
      transform: 'translate(-50%, -50%) rotate(-20deg)',
      pointerEvents: 'none',
    });
    // The same "tap here" the first note of the walk wears.
    this.dot.appendChild(tapRing('-15px -12px'));
    this.name = box({
      fontSize: type(20),
      transform: 'translate(-50%, -50%)',
      opacity: '0',
      transition: 'opacity 160ms ease',
      pointerEvents: 'none',
    });

    this.asking = box({
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '6px',
      textAlign: 'center',
      pointerEvents: 'none',
    });
    this.title = plain({ fontStyle: 'italic', fontSize: type(16) });
    this.title.textContent = opts.song.title;
    this.disc = plain({
      width: `${DISC}px`,
      height: `${DISC}px`,
      borderRadius: '50%',
      background: PAGE_EMBER,
      color: BUTTON_WORDS,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: '32px',
      fontWeight: '700',
      lineHeight: '1',
      pointerEvents: 'auto',
      cursor: 'pointer',
      position: 'relative',
    });
    onPress(this.disc, () => this.help());
    this.hint = plain({});
    this.hint.setAttribute('aria-live', 'polite');
    this.asking.append(this.title, this.disc, this.hint);

    this.leave = box({
      minHeight: `${BUTTON}px`,
      boxSizing: 'border-box',
      padding: '6px 8px',
      textWrap: 'balance',
      textAlign: 'center',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: '26px',
      border: '1.5px solid rgba(243, 198, 143, 0.8)',
      boxShadow: '0 2px 14px rgba(20, 14, 18, 0.5)',
      background: BUTTON_FACE,
      color: BUTTON_WORDS,
      cursor: 'pointer',
    });
    this.leave.textContent = 'Back to the fire';
    onPress(this.leave, () => this.back());

    this.root.append(this.sheet, this.staffLayer, this.heads, this.dot, this.name, this.asking, this.leave);
    this.root.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      this.tap(freePlayStepAt((event.clientY - this.root.getBoundingClientRect().top) / pageScale(), this.staff));
    });
    this.root.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' && event.key !== 'Esc') return;
      event.preventDefault();
      this.back();
    });
    window.addEventListener('resize', this.onResize);
    host.appendChild(this.root);
    this.layout();
  }

  /** The phone's back button, Escape, or the button. */
  back(): void {
    this.opts.onClose();
  }

  destroy(): void {
    window.removeEventListener('resize', this.onResize);
    for (const timer of [...this.timers, this.nameTimer, this.stuckTimer]) window.clearTimeout(timer);
    this.root.remove();
  }

  private layout(): void {
    const width = this.root.clientWidth || window.innerWidth;
    const height = this.root.clientHeight || window.innerHeight;
    const chrome = this.opts.chrome();
    const { safe } = chrome;
    const foot = height - safe.top - safe.height;
    const short = height < SHORT_SCREEN;
    const side = Math.max(0, (width - this.staffWidth(width)) / 2 - safe.left - SIDE_GAP);
    put(this.asking, {
      left: `${safe.left + (short ? 12 : 0)}px`,
      top: `${safe.top + (short ? 24 : 12)}px`,
      width: `${short ? side : safe.width}px`,
    });
    const button = short ? Math.min(170, side) : 220;
    put(this.leave, {
      width: `${button}px`,
      bottom: `${foot + 12}px`,
      left: `${short ? safe.left + safe.width - button - 12 : safe.left + (safe.width - button) / 2}px`,
    });
    // Upright it stops above the button, sideways beside it: the fire shows past it.
    const staffRight = (width + this.staffWidth(width)) / 2;
    put(this.sheet, {
      left: `${safe.left + (short ? 0 : SHEET_EDGE)}px`,
      top: `${safe.top + SHEET_EDGE / 2}px`,
      right: `${short ? width - staffRight - SHEET_PAST_STAFF : width - safe.left - safe.width + SHEET_EDGE}px`,
      bottom: `${short ? foot + SHEET_EDGE / 2 : height - practiceSoundBox(chrome).top + 4}px`,
    });
    this.staff = short
      ? freePlayStaff(height, safe.top + 12, foot + 12)
      : freePlayStaff(height, safe.top + 152 + Math.round((TEXT_SCALE - 1) * 46), foot + BUTTON + 44);
    this.drawStaff();
    // Beside the staff the sound switch is under this column. Keep room for the
    // longest hint, two lines, and let the title go if it would push that onto it.
    this.hint.style.minHeight = short ? '2.7em' : '';
    this.title.style.display = '';
    this.render();
    const end = this.asking.offsetTop + this.asking.offsetHeight;
    if (short && end > practiceSoundBox(chrome).top) this.title.style.display = 'none';
  }

  private staffWidth(width = this.root.clientWidth): number {
    const height = this.root.clientHeight || window.innerHeight;
    const most = stillStaffWidth(width, height);
    if (height >= SHORT_SCREEN) return most;
    return Math.min(most, width - 2 * (this.opts.chrome().safe.left + SIDE_GAP + SIDE_WORDS * TEXT_SCALE));
  }

  /** Where the line's nth note is written, from the staff's centre. The whole line fits, whatever its length. */
  private noteX(index: number): number {
    const reserve = CLEF_ROOM + practiceSignature(this.key).width;
    const room = this.staffWidth() - reserve;
    return reserve - this.staffWidth() / 2 + (room * (index + 0.5)) / this.opts.line.length;
  }

  private drawStaff(): void {
    const width = this.staffWidth();
    this.staffLayer.replaceChildren(
      ...STAFF_LINE_STEPS.map((step) => this.rule(step, 0, width)),
      clefMark(this.staff, width, PAGE_RULE),
    );
    for (const mark of practiceSignature(this.key).marks) {
      const glyph = this.at(mark.step, CLEF_ROOM + mark.x - width / 2, {
        fontSize: `${SIGNATURE_MARK_SPACING * 2}px`,
        lineHeight: '1',
        // A flat's bowl, not its stem, is what sits on the line or space.
        transform: mark.glyph === '♭' ? 'translate(-50%, -68%)' : 'translate(-50%, -50%)',
      });
      glyph.textContent = mark.glyph;
      this.staffLayer.appendChild(glyph);
    }
  }

  private at(step: number, x: number, style: Style): HTMLDivElement {
    return box({ left: `calc(50% + ${x}px)`, top: `${freePlayStepY(step, this.staff)}px`, ...style });
  }

  private rule(step: number, x: number, width: number): HTMLDivElement {
    return this.at(step, x, {
      width: `${width}px`,
      height: '2px',
      background: PAGE_RULE,
      transform: 'translate(-50%, -50%)',
    });
  }

  private nameOf(step: number): string {
    const plainName = currentLabelStyle() === 'solfege' ? solfegeAtStep(step) : letterForStep(step);
    return plainName + practiceAccidentalAt(step, this.key);
  }

  private render(): void {
    const { line } = this.opts;
    const { progress } = this;
    this.heads.replaceChildren();
    for (const [i, note] of line.slice(0, progress.index).entries()) {
      const lit = i === this.playedBack;
      this.heads.append(
        ...ledgerLineSteps(note.step).map((ledger) => this.rule(ledger, this.noteX(i), 30)),
        noteMark({
          step: note.step,
          beats: note.value,
          color: lit ? PAGE_EMBER : PAGE_INK,
          left: `calc(50% + ${this.noteX(i)}px)`,
          top: `${freePlayStepY(note.step, this.staff)}px`,
          scale: lit ? 1.4 : 1,
        }),
      );
    }
    const note = line[progress.index];
    const shown = dotShown(progress, line);
    this.dot.style.display = shown ? 'block' : 'none';
    window.clearTimeout(this.stuckTimer);
    if (note && !shown) this.stuckTimer = window.setTimeout(() => this.disc.appendChild(tapRing('-9px')), STUCK_MS);
    this.disc.style.visibility = note ? 'visible' : 'hidden';
    if (!note) {
      this.hint.textContent = 'There it is. Listen.';
      return;
    }
    const name = this.nameOf(note.step);
    this.disc.textContent = name;
    this.disc.setAttribute('aria-label', `${name}. Show me where.`);
    this.hint.textContent = !shown ? `Where is ${name}?` : isAgain(progress.index, line) ? `${name} again` : 'Tap the dot';
    if (shown) {
      put(this.dot, {
        left: `calc(50% + ${this.noteX(progress.index)}px)`,
        top: `${freePlayStepY(note.step, this.staff)}px`,
      });
    }
    // The short lines above and below the staff, both of them and always in the
    // column being written, so there is somewhere to aim and no hint in it.
    this.heads.append(
      ...[...ledgerLineSteps(FREE_PLAY_LOW_STEP), ...ledgerLineSteps(FREE_PLAY_HIGH_STEP)].map((ledger) =>
        this.rule(ledger, this.noteX(progress.index), 40),
      ),
    );
  }

  private tap(step: number): void {
    const { line } = this.opts;
    if (lineFound(this.progress, line)) return;
    const column = this.progress.index;
    this.moveTo(lineTap(this.progress, step, line));
    this.sound(practiceSemitoneAt(step, this.key));
    if (this.progress.index > column) touchTick();
    this.showName(step, column);
    this.render();
    if (lineFound(this.progress, line)) this.playBack();
  }

  /** The disc was tapped: hear it, and see where it goes. */
  private help(): void {
    const note = this.opts.line[this.progress.index];
    if (!note) return;
    this.sound(note.semitone);
    this.moveTo(helpLine(this.progress));
    this.render();
  }

  private moveTo(next: LineProgress): void {
    const { line, onAsked, onProgress } = this.opts;
    const enough = nameWasEnough(this.progress, next, line);
    const step = line[this.progress.index].step;
    this.progress = next;
    if (enough !== null && !this.told.has(step)) {
      this.told.add(step);
      onAsked(step, enough);
    }
    onProgress(next, [...this.told]);
  }

  /** Every place touched says its name, the right one or not. */
  private showName(step: number, column: number): void {
    const y = freePlayStepY(step, this.staff);
    const below = step >= FREE_PLAY_HIGH_STEP - 2;
    this.name.textContent = this.nameOf(step);
    put(this.name, {
      left: `calc(50% + ${this.noteX(column) + nameAside(step, below)}px)`,
      top: `${y + (below ? 28 : -28)}px`,
      opacity: '1',
    });
    window.clearTimeout(this.nameTimer);
    this.nameTimer = window.setTimeout(() => (this.name.style.opacity = '0'), 900);
  }

  /** The line they just found, in its own rhythm, each note lit as it sounds. */
  private playBack(): void {
    let at = BREATH_MS;
    for (const [i, note] of this.opts.line.entries()) {
      this.after(at, () => {
        this.playedBack = i;
        this.sound(note.semitone);
        this.render();
      });
      at += note.beats * BEAT_MS;
    }
    this.after(at + BREATH_MS, () => this.opts.onClose());
  }

  private after(ms: number, run: () => void): void {
    this.timers.push(window.setTimeout(run, ms));
  }

  private sound(semitone: number): void {
    const { sound, voice } = this.opts;
    if (!sound) return;
    try {
      playVoiceNote(
        sound.ctx,
        sound.destination,
        voice,
        semitoneToFrequency(AUDIO_MANIFEST.rootFrequencyHz, semitone),
        sound.ctx.currentTime + 0.005,
        { holdSec: 0.7, gain: 0.22 },
      );
    } catch {
      // A silent tap is a smaller failure than a broken screen.
    }
  }
}

type Style = Partial<Record<string, string>>;

function put(node: HTMLElement, style: Style): void {
  Object.assign(node.style, style);
}

function plain(style: Style): HTMLDivElement {
  const node = document.createElement('div');
  put(node, style);
  return node;
}

function box(style: Style): HTMLDivElement {
  return plain({ position: 'absolute', ...style });
}

/** "Tap here", without a word. */
function tapRing(inset: string): HTMLDivElement {
  const ring = box({ inset, borderRadius: '50%', border: `3px solid ${PAGE_EMBER}`, pointerEvents: 'none' });
  if (!wantsCalm()) ring.animate?.(
    [
      { transform: 'scale(0.8)', opacity: 0.9 },
      { transform: 'scale(1.25)', opacity: 0.15 },
    ],
    { duration: 1100, iterations: Infinity, easing: 'ease-out' },
  );
  return ring;
}

function onPress(node: HTMLElement, press: () => void): void {
  node.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    event.stopPropagation();
    press();
  });
  bindRowActivation(node, true, press);
}
