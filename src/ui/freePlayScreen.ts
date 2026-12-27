/**
 * Free play as an actual screen — task 176 piece 3's first slice, plus
 * piece 4's recording door (2026-09-04, run 150).
 *
 * `core/freePlay.ts` has held the staff-ladder geometry (`freePlayStaff`,
 * `freePlayStepY`, `freePlayStepAt`) since ROADMAP task 41, and
 * `core/customSongs.ts` has held a recording session's state machine since
 * run 147 — but nothing drew the ladder or let a finger reach it, and
 * nothing called the state machine. This file is that draw: a full-screen
 * ladder of the fourteen positions free play offers (B3 under the
 * middle-C ledger up to A5 on the ledger above the staff, per
 * `FREE_PLAY_LOW_STEP`/`FREE_PLAY_HIGH_STEP`), five real staff lines at
 * `STAFF_LINE_STEPS` so the spaces read as spaces, a tap anywhere on the
 * ladder plays that pitch and shows its letter — "position → sound →
 * name", per `freePlay.ts`'s own header — and now the record toggle and
 * name-prompt dialog that turn a run of taps into a saved `Song`.
 *
 * The record button reuses `customSongs.ts`'s own documented semantics
 * rather than inventing new ones: pressing it while idle calls
 * `startRecording` (a fresh take); pressing it while recording calls
 * `stopRecording` (freezes the take). A frozen take that still has a
 * problem (`recordingProblem`: the save gate's verdict, said in tapping
 * words — "tap more notes — a tune needs 16", "tap 2 more to finish
 * the bar") shows that message and a single "Go on"
 * button — `resumeRecording`, the module's own declined-kindly path — with
 * no separate "discard" concept: pressing record again from that state
 * calls `startRecording` again, which the module already documents as a
 * silent discard of the earlier take. A frozen take with no problem opens
 * the name dialog automatically; "Cancel" there also calls
 * `resumeRecording` rather than losing the take.
 *
 * The "my songs" shelf that lets a saved tune actually be walked with lives
 * in `RoadStage.ts`'s `refreshSongbook` (task 176's last piece, run 151),
 * not here — this file only makes the tune, `songChoice.ts`'s `songForPass`
 * and the songbook resolve it.
 *
 * The label-style toggle (ROADMAP task 191 piece 2b, run 171) lives here
 * rather than behind a settings screen this game doesn't have: free play is
 * already the "position → sound → name" teaching screen, so a family
 * choosing how names are spoken is choosing it exactly where they are
 * reading them. It changes `scaffoldStorage.ts`'s one saved field
 * (piece 2a), which `RoadStage.ts`'s walk staff will also read once
 * `SongNotes.ts`'s fixed single-character glyph cells get the layout
 * change multi-letter syllables need — deliberately not attempted here,
 * since this DOM label has no such constraint and the walk staff does.
 */
import { TEXT_SCALE, type } from './textScale';
import {
  FREE_PLAY_LOW_STEP,
  FREE_PLAY_HIGH_STEP,
  freePlayStaff,
  freePlayStepY,
  freePlayStepAt,
  FreePlayStaff,
  practiceSequence,
  practiceValues,
  practiceTap,
  practiceKey,
  practiceSemitoneAt,
  practiceAccidentalAt,
  practiceLine,
  practiceSignature,
  byHeartTap,
  NO_HELP,
  pipShown,
} from '../core/freePlay';
import type { ByHeartHelp } from '../core/freePlay';
import type { Song } from '../core/song';
import { type KeySignature, STAFF_LINE_STEPS, ledgerLineSteps, letterForStep, solfegeAtStep } from '../core/notation';
import { semitoneToFrequency } from '../audio/baseLoop';
import { playVoiceNote } from '../audio/instrumentVoice';
import type { InstrumentVoice } from '../core/instruments';
import { AUDIO_MANIFEST } from '../audio/manifest';
import { BOOK_FACE } from './Hud';
import {
  RecordingSession,
  EMPTY_RECORDING,
  startRecording,
  recordTap,
  stopRecording,
  resumeRecording,
  recordingProblem,
  finishRecording,
} from '../core/customSongs';
import { currentLabelStyle, setLabelStyle } from '../core/scaffoldStorage';
import type { ScaffoldState } from '../core/scaffold';
import { touchTick } from '../core/touchTick';
import { pageScale } from './bigScreen';
import { PRACTICE_BUTTON, PRACTICE_GAP, practiceLayout, type HudBox, type HudChrome, type PracticeLayout } from './hudLayout';
import { onPress } from './menuPage';
import { CLEF_ROOM, clefMark } from './clefMark';
import { nameAside, noteMark } from './noteMark';

const INK = '#f0e2c6';
const STAFF_LINE_COLOR = 'rgba(240, 226, 198, 0.5)';
/** The clef: the lines' tone, but solid, since its stroke crosses itself. */
const CLEF_COLOR = '#94877a';
const LEDGER_COLOR = 'rgba(240, 226, 198, 0.65)';
/** Solid: at 95% the walk's own staff and letters showed through behind this one (run 442). */
const BACKDROP = '#1c1419';
const RECORD_RED = '#d1503a';

/** The name a tune gets if none is typed: a child who can't write yet can still press Save. */
const UNNAMED = 'My song';

const BUTTON_FACE = 'rgba(43, 28, 34, 0.9)';
const BUTTON_RULE = 'inset 0 0 0 1.5px rgba(240, 226, 198, 0.62)';

const DEFAULT_HINT = 'Tap a line or a space to hear it';
/** Practice's resting hint: the instruction, not the tune's name (titles run long on a 320px phone). */
const PRACTICE_HINT = 'Tap the line or space by the dot';
/** By heart's resting hint (task 235): the dot is away, the tune is the child's to find. */
const BY_HEART_HINT = 'Find the tune by heart';
/** The pip: a warm note head where the next note of the chosen tune is written. */
const PIP_COLOR = '#e8b85a';
/** The found notes written out (task 234): ink heads, a touch softer than the tapped letter. */
const WRITTEN_COLOR = 'rgba(240, 226, 198, 0.88)';
/** A practised note's letter sits this far above (or, near the top, below) its head, so it never covers it. */
const PRACTICE_LABEL_LIFT = 26;
/** From this step up, the practice letter goes under the head instead — above A5 is the hint line. */
const PRACTICE_LABEL_FLIP_STEP = 9;
/** The key signature's marks (task 237): a little taller than a written head, in the same soft ink. */
const SIGNATURE_FONT_PX = 22;

export interface FreePlayScreenOptions {
  /** Which instrument's voice a tap sounds through — the one currently in hand, once wired. */
  voice: InstrumentVoice;
  /** The saved scaffold record, so the label-style toggle can persist through it (scaffoldStorage.ts). */
  scaffold: ScaffoldState;
  /**
   * The tune pinned in the songbook, if any (task 233). With one, the ladder
   * becomes practice: a pip on the next note's position, a right tap moves
   * it on, a wrong tap just sounds. Null/absent is plain free play.
   */
  practice?: Song | null;
  /** Where the HUD stands, asked for again on every resize. */
  chrome: () => HudChrome;
  onClose: () => void;
}

/** The staff-ladder screen. `mount()`ed onto a host element; call `destroy()` to remove it. */
export class FreePlayScreen {
  private readonly root: HTMLDivElement;
  private readonly staffLayer: HTMLDivElement;
  private readonly noteLabel: HTMLDivElement;
  private readonly hint: HTMLDivElement;
  /** The buttons, all in the thumb's half (`practiceLayout`): the way out, and the rest. */
  private readonly backButton: HTMLDivElement;
  private readonly tools: HTMLDivElement;
  private readonly recordButton: HTMLDivElement;
  private readonly heartButton: HTMLDivElement;
  private readonly keepButton: HTMLDivElement;
  private readonly nameScrim: HTMLDivElement;
  private readonly nameInput: HTMLInputElement;
  private readonly nameError: HTMLDivElement;
  private readonly labelToggle: HTMLDivElement;
  private readonly ctx: AudioContext;
  private readonly destination: AudioNode;
  private readonly opts: FreePlayScreenOptions;
  private staff: FreePlayStaff = freePlayStaff(600, 60, 60);
  private at!: PracticeLayout;
  private labelTimer: ReturnType<typeof setTimeout> | null = null;
  private hintTimer: ReturnType<typeof setTimeout> | null = null;
  private session: RecordingSession = EMPTY_RECORDING;
  private naming = false;
  private readonly pip: HTMLDivElement;
  private readonly writtenLayer: HTMLDivElement;
  private readonly practiceSteps: number[];
  /** How long each of them is written. */
  private readonly practiceBeats: number[];
  /** A keyed tune's signature (task 236): while practising it, every rung sounds and names its letter in that key. */
  private readonly practiceKeySig: KeySignature | null;
  private practiceIndex = 0;
  /** By heart (task 235): the pip stays away unless a few misses in a row call it back. */
  private byHeart = false;
  private help: ByHeartHelp = NO_HELP;
  private pipPulseTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly onResize = () => this.layout();

  constructor(host: HTMLElement, ctx: AudioContext, destination: AudioNode, opts: FreePlayScreenOptions) {
    this.ctx = ctx;
    this.destination = destination;
    this.opts = opts;

    this.root = element('div', {
      position: 'fixed',
      inset: '0',
      zIndex: '5',
      pointerEvents: 'auto',
      background: BACKDROP,
      touchAction: 'none',
      font: `400 ${type(17)}/1.35 ${BOOK_FACE}`,
      color: INK,
      userSelect: 'none',
      WebkitUserSelect: 'none',
      WebkitTapHighlightColor: 'transparent',
    });

    this.hint = element('div', {
      position: 'absolute',
      textAlign: 'center',
      fontStyle: 'italic',
      letterSpacing: '0.02em',
      pointerEvents: 'none',
    });
    this.hint.textContent = DEFAULT_HINT;
    this.hint.setAttribute('aria-live', 'polite');
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-modal', 'true');
    this.root.setAttribute('aria-label', 'Practice staff');
    this.root.appendChild(this.hint);

    this.backButton = button('Back', () => this.back());
    this.backButton.style.position = 'absolute';
    this.tools = element('div', { position: 'absolute', display: 'flex', gap: `${PRACTICE_GAP}px` });
    this.heartButton = button('', () => this.onToggleByHeart());
    this.keepButton = button('Go on', () => this.onKeepTapping());
    this.labelToggle = button('', () => this.onToggleLabelStyle());
    this.recordButton = button('', () => this.onRecordButton());

    this.staffLayer = element('div', { position: 'absolute', inset: '0', pointerEvents: 'none' });
    this.root.appendChild(this.staffLayer);

    // Practice's pip (task 233): a filled, slightly tilted note head where
    // the next note of the pinned tune is written, left of centre so the
    // letter a tap shows (centred) never sits on it. Nothing else marks
    // progress — no count, no score; the pip moving on is the whole reply.
    this.practiceSteps = practiceSequence(opts.practice);
    this.practiceBeats = practiceValues(opts.practice);
    this.practiceKeySig = this.practiceSteps.length ? practiceKey(opts.practice) : null;
    // The found notes (task 234): every right tap writes its note head into
    // the next column, left to right, so the phrase builds across the staff
    // the way it reads on paper. The pip waits in the column after the last
    // one written — where the next note will go.
    this.writtenLayer = element('div', { position: 'absolute', inset: '0', pointerEvents: 'none' });
    this.writtenLayer.setAttribute('aria-hidden', 'true');
    this.root.appendChild(this.writtenLayer);
    this.pip = element('div', {
      position: 'absolute',
      left: '50%',
      width: '22px',
      height: '16px',
      borderRadius: '50%',
      background: PIP_COLOR,
      boxShadow: '0 0 10px rgba(232, 184, 90, 0.55)',
      pointerEvents: 'none',
      transform: 'translate(-50%, -50%) rotate(-20deg) scale(1)',
      transition: 'top 180ms ease, left 180ms ease, transform 140ms ease',
      display: 'none',
    });
    this.pip.setAttribute('aria-hidden', 'true');
    this.root.appendChild(this.pip);

    this.noteLabel = element('div', {
      position: 'absolute',
      left: '50%',
      pointerEvents: 'none',
      fontStyle: 'italic',
      fontSize: type(22),
      transform: 'translate(-50%, -50%)',
      opacity: '0',
      transition: 'opacity 160ms ease',
      textShadow: '0 1px 2px rgba(20, 14, 18, 0.85)',
    });
    this.root.appendChild(this.noteLabel);

    this.root.append(this.backButton, this.tools);

    // The name dialog: a scrim (blocks staff taps underneath, per its own
    // pointerdown stop below) plus a centered panel. Hidden by default —
    // `renderRecordUI` toggles `display` rather than this ever being built
    // twice.
    this.nameScrim = element('div', {
      position: 'absolute',
      inset: '0',
      display: 'none',
      // High up: a phone's keyboard takes the lower half.
      alignItems: 'flex-start',
      justifyContent: 'center',
      background: 'rgba(0, 0, 0, 0.6)',
    });
    this.nameScrim.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      event.stopPropagation();
    });

    const panel = element('div', {
      width: 'min(320px, 84vw)',
      background: '#241a1f',
      border: `1px solid ${STAFF_LINE_COLOR}`,
      borderRadius: '10px',
      padding: '18px 20px',
      textAlign: 'center',
    });
    const panelTitle = element('div', { fontStyle: 'italic', marginBottom: '10px' });
    panelTitle.textContent = 'Name your song';
    panel.appendChild(panelTitle);

    this.nameInput = document.createElement('input');
    this.nameInput.type = 'text';
    this.nameInput.maxLength = 30;
    this.nameInput.placeholder = UNNAMED;
    this.nameInput.setAttribute('aria-label', 'Name your song');
    Object.assign(this.nameInput.style, {
      width: '100%',
      boxSizing: 'border-box',
      minHeight: `${PRACTICE_BUTTON}px`,
      font: `400 ${type(17)}/1.35 ${BOOK_FACE}`,
      color: INK,
      background: 'rgba(240, 226, 198, 0.1)',
      border: `1px solid ${STAFF_LINE_COLOR}`,
      borderRadius: '6px',
      padding: '8px 10px',
    } satisfies Partial<CSSStyleDeclaration>);
    this.nameInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') this.onSaveName();
    });
    panel.appendChild(this.nameInput);

    this.nameError = element('div', {
      color: '#ec8a72',
      marginTop: '6px',
      minHeight: '23px',
    });
    panel.appendChild(this.nameError);

    const buttonRow = element('div', { display: 'flex', gap: `${PRACTICE_GAP}px`, marginTop: '6px' });
    buttonRow.append(button('Cancel', () => this.onCancelName()), button('Save', () => this.onSaveName()));
    panel.appendChild(buttonRow);
    panel.addEventListener('pointerdown', (event) => event.stopPropagation());

    this.nameScrim.appendChild(panel);
    this.root.appendChild(this.nameScrim);

    // `freePlayStepAt` clamps to the nearest step across the whole ladder
    // (see its own header: a tap short of the top or bottom note should
    // still play that note, not nothing) — so one listener on the root,
    // not fourteen per-row hit targets, is the correct shape here.
    this.root.addEventListener('pointerdown', (event) => this.tap(event));

    // Keyboard/screen-reader reach, matching Hud.ts's veil pattern (task
    // 195 piece 2d) and importSongDialog.ts's overlay (task 198): Escape
    // dismisses this screen from any focused child, since it bubbles here.
    // While the name dialog is open, Escape cancels naming (resuming the
    // take, same as the Cancel button) rather than leaving free play
    // outright — the take shouldn't vanish on one stray keypress.
    this.root.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' && event.key !== 'Esc') return;
      event.preventDefault();
      this.back();
    });

    window.addEventListener('resize', this.onResize);

    host.appendChild(this.root);
    this.renderLabelToggle();
    this.renderRecordUI();
  }

  /** Escape, or the phone's back button: out of naming first, then out of the screen. */
  back(): void {
    if (this.naming) this.onCancelName();
    else this.opts.onClose();
  }

  destroy(): void {
    window.removeEventListener('resize', this.onResize);
    if (this.labelTimer !== null) clearTimeout(this.labelTimer);
    if (this.hintTimer !== null) clearTimeout(this.hintTimer);
    if (this.pipPulseTimer !== null) clearTimeout(this.pipPulseTimer);
    this.root.remove();
  }

  /** Measured again whenever the screen turns or a button comes or goes. */
  private layout(): void {
    const w = this.root.clientWidth || window.innerWidth;
    const h = this.root.clientHeight || window.innerHeight;
    const chrome = this.opts.chrome();
    this.at = practiceLayout(chrome, w, h, this.tools.childElementCount);
    const { hint, beside, back, tools, staffTop, staffBottom } = this.at;
    Object.assign(this.hint.style, { left: `${hint.left}px`, top: `${hint.top}px`, width: `${hint.width}px` });
    place(this.backButton, back);
    place(this.tools, tools);
    this.tools.style.flexDirection = beside ? 'column' : 'row';
    this.nameScrim.style.paddingTop = `${chrome.safe.top + 24}px`;
    this.staff = freePlayStaff(h, staffTop, staffBottom);
    this.drawStaffLines();
    this.renderPip();
  }

  /** Practice is live whenever a tune came with the ladder and no take is being recorded or named. */
  private get practising(): boolean {
    return this.practiceSteps.length > 0 && !this.session.recording && !this.naming;
  }

  private ladderWidth(): number {
    return this.at.staffWidth;
  }

  /** The written line, leaving the staff's left end to the clef and a keyed tune's signature (task 237). */
  private currentLine() {
    const reserve = CLEF_ROOM + practiceSignature(this.practiceKeySig).width;
    return practiceLine(this.practiceIndex, this.practiceSteps, this.ladderWidth(), undefined, reserve);
  }

  /**
   * A keyed tune's signature at the staff's left end while practising (task
   * 237), so the F line sounding F♯ has its reason written where sheet music
   * writes it. Soft ink like the written notes; gone while recording, since
   * a take is written in naturals.
   */
  private renderSignature(): void {
    const sig = practiceSignature(this.practiceKeySig);
    const left = CLEF_ROOM - this.ladderWidth() / 2;
    for (const mark of sig.marks) {
      const glyph = element('div', {
        position: 'absolute',
        left: `calc(50% + ${left + mark.x}px)`,
        top: `${freePlayStepY(mark.step, this.staff)}px`,
        fontSize: `${SIGNATURE_FONT_PX}px`,
        lineHeight: '1',
        color: WRITTEN_COLOR,
        // A flat's bowl, not its stem, is what sits on the line or space.
        transform: mark.glyph === '♭' ? 'translate(-50%, -68%)' : 'translate(-50%, -50%)',
      });
      glyph.textContent = mark.glyph;
      this.writtenLayer.appendChild(glyph);
    }
  }

  /**
   * The practice page, all from `practiceIndex`: the notes found so far on
   * this line written in ink, and the pip in the next column. Hidden
   * (both) while a take is being recorded or named.
   */
  private renderPip(): void {
    this.writtenLayer.replaceChildren();
    if (!this.practising) {
      this.pip.style.display = 'none';
      return;
    }
    this.renderSignature();
    const line = this.currentLine();
    for (const note of line.written) {
      const x = line.offsetX(note.column);
      this.writtenLayer.appendChild(this.noteLedgers(note.step, x));
      const beats = this.practiceBeats[this.practiceIndex - line.written.length + note.column];
      const head = noteMark({ step: note.step, beats, color: WRITTEN_COLOR, left: `calc(50% + ${x}px)`, top: `${freePlayStepY(note.step, this.staff)}px` });
      this.writtenLayer.appendChild(head);
    }
    const pipX = line.offsetX(line.pipColumn);
    // Both, always, so by heart there is no hint in them.
    this.writtenLayer.append(this.noteLedgers(FREE_PLAY_LOW_STEP, pipX), this.noteLedgers(FREE_PLAY_HIGH_STEP, pipX));
    if (!pipShown(this.byHeart, this.help)) {
      this.pip.style.display = 'none';
      return;
    }
    const pipStep = this.practiceSteps[this.practiceIndex];
    this.pip.style.display = 'block';
    this.pip.style.left = `calc(50% + ${pipX}px)`;
    this.pip.style.top = `${freePlayStepY(pipStep, this.staff)}px`;
  }

  /** A written note's own short ledger lines (middle C, B3, A5), so a head at the line's ends isn't left floating past the centred ones. */
  private noteLedgers(step: number, x: number): DocumentFragment {
    const out = document.createDocumentFragment();
    for (const ledger of ledgerLineSteps(step)) {
      out.appendChild(element('div', {
        position: 'absolute',
        left: `calc(50% + ${x}px)`,
        top: `${freePlayStepY(ledger, this.staff)}px`,
        width: '30px',
        height: '2px',
        transform: 'translate(-50%, -50%)',
        background: LEDGER_COLOR,
      }));
    }
    return out;
  }

  /** A right tap: the pip swells for a moment, so a repeated note (E E E) still visibly moves on. */
  private pulsePip(): void {
    this.pip.style.transform = 'translate(-50%, -50%) rotate(-20deg) scale(1.35)';
    if (this.pipPulseTimer !== null) clearTimeout(this.pipPulseTimer);
    this.pipPulseTimer = setTimeout(() => {
      this.pipPulseTimer = null;
      this.pip.style.transform = 'translate(-50%, -50%) rotate(-20deg) scale(1)';
    }, 140);
  }

  private drawStaffLines(): void {
    this.staffLayer.replaceChildren();
    const width = this.ladderWidth();
    for (const step of STAFF_LINE_STEPS) {
      this.staffLayer.appendChild(this.ledgerMark(step, width, STAFF_LINE_COLOR));
    }
    this.staffLayer.appendChild(clefMark(this.staff, width, CLEF_COLOR));
    // The short lines above and below the staff, so the outer places have
    // somewhere to aim. Practising, they belong to the column being written
    // (`renderPip`): one left in the middle of the page read as a stray.
    if (this.practising) return;
    const ledgers = [...ledgerLineSteps(FREE_PLAY_LOW_STEP), ...ledgerLineSteps(FREE_PLAY_HIGH_STEP)];
    for (const step of ledgers) {
      this.staffLayer.appendChild(this.ledgerMark(step, Math.min(78, width * 0.3), LEDGER_COLOR));
    }
  }

  private ledgerMark(step: number, width: number, color: string): HTMLDivElement {
    const y = freePlayStepY(step, this.staff);
    return element('div', {
      position: 'absolute',
      left: '50%',
      top: `${y}px`,
      width: `${width}px`,
      height: '2px',
      transform: 'translate(-50%, -50%)',
      background: color,
    });
  }

  private tap(event: PointerEvent): void {
    const rect = this.root.getBoundingClientRect();
    const step = freePlayStepAt((event.clientY - rect.top) / pageScale(), this.staff);
    this.sound(step);
    // In practice the letter belongs to the column being written (the pip's,
    // before this tap moves it), lifted clear of the head; otherwise centred.
    this.showLabel(step, this.practising ? this.currentLine() : null);
    if (this.session.recording) {
      this.session = recordTap(this.session, step);
      this.renderRecordUI();
    } else if (this.practising) {
      const before = this.practiceIndex;
      const result = practiceTap(this.practiceIndex, step, this.practiceSteps);
      this.practiceIndex = result.index;
      const right = result.index !== before || result.finished;
      const wasShown = pipShown(this.byHeart, this.help);
      if (this.byHeart) this.help = byHeartTap(this.help, right);
      if (right) touchTick();
      if (right && wasShown) this.pulsePip();
      if (result.finished) this.chime();
      this.renderPip();
    }
  }

  /**
   * The end of the tune in practice: two soft notes above its first one,
   * as the pip wraps home. A chime, not a grade — it says "from the top",
   * never how well.
   */
  private chime(): void {
    const home = practiceSemitoneAt(this.practiceSteps[0], this.practiceKeySig) + 12;
    const t = this.ctx.currentTime + 0.35;
    try {
      for (const [offset, at] of [[0, 0], [7, 0.16]] as const) {
        playVoiceNote(
          this.ctx,
          this.destination,
          this.opts.voice,
          semitoneToFrequency(AUDIO_MANIFEST.rootFrequencyHz, home + offset),
          t + at,
          { holdSec: 0.9, gain: 0.1 },
        );
      }
    } catch {
      // A missing chime is a smaller failure than a broken screen.
    }
  }

  private sound(step: number): void {
    try {
      playVoiceNote(
        this.ctx,
        this.destination,
        this.opts.voice,
        semitoneToFrequency(AUDIO_MANIFEST.rootFrequencyHz, this.semitoneOf(step)),
        this.ctx.currentTime + 0.005,
        { holdSec: 0.7, gain: 0.22 },
      );
    } catch {
      // A silent tap is a smaller failure than a broken screen.
    }
  }

  /**
   * The key the ladder is tuned to right now: the practised tune's, but
   * only while practising — a take being recorded is written in naturals
   * (core/customSongs.ts), so it must sound in naturals too.
   */
  private get tunedKey(): KeySignature | null {
    return this.practising ? this.practiceKeySig : null;
  }

  private semitoneOf(step: number): number {
    return practiceSemitoneAt(step, this.tunedKey);
  }

  private showLabel(step: number, line: ReturnType<typeof practiceLine> | null): void {
    const y = freePlayStepY(step, this.staff);
    if (line) {
      const below = step >= PRACTICE_LABEL_FLIP_STEP;
      this.noteLabel.style.left = `calc(50% + ${line.offsetX(line.pipColumn) + nameAside(step, below)}px)`;
      this.noteLabel.style.top = `${below ? y + PRACTICE_LABEL_LIFT : y - PRACTICE_LABEL_LIFT}px`;
    } else {
      this.noteLabel.style.left = '50%';
      this.noteLabel.style.top = `${y}px`;
    }
    this.noteLabel.textContent =
      (currentLabelStyle() === 'solfege' ? solfegeAtStep(step) : letterForStep(step)) +
      practiceAccidentalAt(step, this.tunedKey);
    this.noteLabel.style.opacity = '1';
    if (this.labelTimer !== null) clearTimeout(this.labelTimer);
    this.labelTimer = setTimeout(() => {
      this.noteLabel.style.opacity = '0';
    }, 900);
  }

  /** Switches and saves how notes are named, and says so: nothing else shows it until the next tap. */
  private onToggleLabelStyle(): void {
    setLabelStyle(currentLabelStyle() === 'solfege' ? 'letter' : 'solfege', this.opts.scaffold);
    this.renderLabelToggle();
    this.flashHint(currentLabelStyle() === 'solfege' ? 'Notes are do, re, mi' : 'Notes are A, B, C');
  }

  /** Names the style tapping it would switch to. */
  private renderLabelToggle(): void {
    const solfege = currentLabelStyle() === 'solfege';
    this.labelToggle.textContent = solfege ? 'A B C' : 'do re mi';
    this.labelToggle.setAttribute('aria-label', solfege ? 'Name notes A B C' : 'Name notes do re mi');
  }

  /** The record button: starts a fresh take, or freezes the one in progress. */
  private onRecordButton(): void {
    if (this.naming) return;
    if (this.session.recording) {
      this.session = stopRecording(this.session);
      if (recordingProblem(this.session.steps) === null) this.openNaming();
    } else {
      // Per `customSongs.ts`'s own doc comment on `startRecording`: any
      // earlier take not yet saved is simply gone. Pressing record again
      // from the "stopped, still has a problem" state IS the discard.
      this.session = startRecording();
    }
    this.renderRecordUI();
  }

  /** By heart's way in and out (task 235). */
  private onToggleByHeart(): void {
    this.byHeart = !this.byHeart;
    this.help = NO_HELP;
    this.renderRecordUI();
  }

  /** "Not yet, keep tapping" — the declined-kindly path back into capture, nothing already tapped lost. */
  private onKeepTapping(): void {
    this.session = resumeRecording(this.session);
    this.renderRecordUI();
  }

  private openNaming(): void {
    this.naming = true;
    this.nameInput.value = '';
    this.nameError.textContent = '';
    this.renderRecordUI();
    this.nameInput.focus();
  }

  private onCancelName(): void {
    this.naming = false;
    this.session = resumeRecording(this.session);
    this.renderRecordUI();
  }

  private onSaveName(): void {
    const result = finishRecording(this.session, this.nameInput.value.trim() || UNNAMED);
    if ('error' in result) {
      this.nameError.textContent = result.error;
      return;
    }
    this.naming = false;
    this.session = EMPTY_RECORDING;
    this.renderRecordUI();
    this.flashHint(`Saved "${result.song.title}" — find it in your songbook.`);
  }

  /** Shows a temporary message in the hint line, then reverts to whatever `renderRecordUI` would otherwise show. */
  private flashHint(message: string): void {
    this.hint.textContent = message;
    if (this.hintTimer !== null) clearTimeout(this.hintTimer);
    this.hintTimer = setTimeout(() => {
      this.hintTimer = null;
      this.renderRecordUI();
    }, 2600);
  }

  /** Redraws the buttons and the hint from `session`/`naming`, the one place that state becomes pixels. */
  private renderRecordUI(): void {
    const { recording, steps } = this.session;
    const practice = this.practiceSteps.length > 0;
    this.nameScrim.style.display = this.naming ? 'flex' : 'none';
    // Behind the name dialog nothing else can be reached, by a key either.
    for (const node of [this.backButton, this.tools]) node.style.visibility = this.naming ? 'hidden' : 'visible';

    const mark = element('span', { color: RECORD_RED, marginRight: '7px' });
    mark.textContent = recording ? '■' : '●';
    this.recordButton.replaceChildren(mark, recording ? 'Stop' : 'Record');
    this.recordButton.setAttribute('aria-label', recording ? 'Stop and save recording' : 'Start recording');
    this.heartButton.textContent = this.byHeart ? 'Show dot' : 'By heart';

    // Stopped with a take that can't be saved yet: `onRecordButton` has
    // already sent a clean one to the name dialog.
    const unfinished = !recording && !this.naming && steps.length > 0;
    const tools = [this.labelToggle, this.recordButton];
    if (unfinished) tools.unshift(this.keepButton);
    else if (practice && !recording) tools.unshift(this.heartButton);
    // Only when they differ: taking a button out of the page drops its focus.
    if (tools.length !== this.tools.childElementCount || tools.some((node, i) => this.tools.children[i] !== node)) {
      this.tools.replaceChildren(...tools);
    }
    this.layout();

    if (this.hintTimer !== null) return; // a flashed message is still showing itself out
    const problem = recordingProblem(steps)?.replace(/^./, (first) => first.toUpperCase());
    if (this.naming) this.hint.textContent = '';
    else if (recording) {
      this.hint.textContent =
        steps.length === 0 ? 'Tap notes to make a tune' : problem ?? `${steps.length} notes. Tap ■ to save`;
    } else if (unfinished) this.hint.textContent = problem ?? DEFAULT_HINT;
    else this.hint.textContent = !practice ? DEFAULT_HINT : this.byHeart ? BY_HEART_HINT : PRACTICE_HINT;
  }
}

type Style = Partial<Record<string, string>>;

function element<K extends keyof HTMLElementTagNameMap>(tag: K, style: Style): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  Object.assign(node.style, style);
  return node;
}

function place(node: HTMLElement, at: HudBox): void {
  Object.assign(node.style, {
    left: `${at.left}px`,
    top: `${at.top}px`,
    width: `${at.width}px`,
    height: `${at.height}px`,
  });
}

/** A whole thumb high, sharing its row equally. */
function button(text: string, press: () => void): HTMLDivElement {
  const node = element('div', {
    flex: '1 1 0',
    minWidth: '0',
    height: `${PRACTICE_BUTTON}px`,
    boxSizing: 'border-box',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    whiteSpace: 'nowrap',
    // Three of these share a 360 px row, so their words stop growing sooner.
    fontSize: `${17 * Math.min(TEXT_SCALE, 1.3)}px`,
    borderRadius: '24px',
    background: BUTTON_FACE,
    boxShadow: BUTTON_RULE,
    cursor: 'pointer',
  });
  node.textContent = text;
  onPress(node, press);
  return node;
}
