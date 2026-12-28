/**
 * What next, asked in pictures (M96, run 526): the card that comes up when the
 * festival has cheered itself out. It lies where the staff lay a moment ago, so
 * the bard and everybody who came stay in the picture. The road behind it can
 * still be tapped, and nothing on it has to be read.
 */

import { CLEF_BOX, paintClef } from '../core/clef';
import { pageScale } from './bigScreen';
import { choiceCardLayout, type HudChrome } from './hudLayout';
import { MENU_PICTURE, menuRow, onPress } from './menuPage';
import { BOOK_FACE } from './Hud';
import { PAGE_INK } from './paper';
import { type } from './textScale';

export interface Choice {
  label: string;
  picture: (size: string) => Element;
  pick: () => void;
}

/** Two notes to hear before the doors: F, and the F♯ just above it. */
export interface HalfStep {
  label: string;
  /** Sound both. The card lights each as it is heard. */
  play: () => void;
}

const FADE_MS = 400;
/** The thumb is still going from the tune: a door that has just come up is not pressed by it. */
const ARRIVING_MS = 900;
/** Nobody who never pauses is kept longer than this. */
const DRUMMED_MS = 4000;
/** From one note of the half step to the next. `RoadStage` sounds them by it. */
export const HALF_STEP_SEC = 0.9;
const STAFF_ROW = 104;
/** The lit head, dark enough to stand 3 to 1 against the paper at night. */
const LIT = '#a8480c';

export class ChoiceCard {
  private readonly box: HTMLDivElement;
  private readonly timers: number[] = [];
  private staff: HTMLCanvasElement | null = null;
  private doors: HTMLElement[] = [];
  private chrome: HudChrome;
  private settled = false;
  private readonly upSince = performance.now();

  constructor(parent: HTMLElement, chrome: HudChrome, private readonly drumming: () => boolean) {
    this.chrome = chrome;
    this.box = document.createElement('div');
    Object.assign(this.box.style, {
      position: 'absolute',
      boxSizing: 'border-box',
      display: 'grid',
      padding: '6px 10px',
      columnGap: '10px',
      color: PAGE_INK,
      borderRadius: '10px',
      boxShadow: '0 4px 18px rgba(20, 14, 18, 0.5), inset 0 0 26px rgba(150, 105, 60, 0.22)',
      font: `500 ${type(17)}/1.2 ${BOOK_FACE}`,
      opacity: '0',
      transition: `opacity ${FADE_MS}ms ease`,
      pointerEvents: 'auto',
      touchAction: 'none',
    });
    this.box.setAttribute('role', 'group');
    this.box.dataset.card = 'choice';
    // Bare paper is not the road: a thumb that lands between two doors plays nothing.
    this.box.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      event.stopPropagation();
    });
    parent.appendChild(this.box);
    requestAnimationFrame(() => requestAnimationFrame(() => (this.box.style.opacity = '1')));
  }

  /** Put these doors on it, in place of any that were there. */
  show(name: string, choices: readonly Choice[], halfStep?: HalfStep): void {
    const hadFocus = this.box.contains(document.activeElement);
    this.hush();
    this.box.setAttribute('aria-label', name);
    this.doors = choices.map(({ label, picture, pick }) => {
      const row = menuRow(label, { picture: picture(MENU_PICTURE) });
      row.style.boxShadow = 'none';
      onPress(row, () => this.ready && pick());
      return row;
    });
    this.staff = null;
    if (halfStep) {
      this.staff = document.createElement('canvas');
      this.staff.style.cursor = 'pointer';
      this.staff.setAttribute('aria-label', halfStep.label);
      onPress(this.staff, () => this.sound(halfStep));
    }
    this.box.replaceChildren(...(this.staff ? [this.staff] : []), ...this.doors);
    this.layout(this.chrome);
    if (halfStep) this.sound(halfStep);
    if (hadFocus) this.doors[0]?.focus({ preventScroll: true });
  }

  layout(chrome: HudChrome): void {
    this.chrome = chrome;
    const at = choiceCardLayout(chrome, this.doors.length, this.staff ? STAFF_ROW : 0);
    Object.assign(this.box.style, {
      left: `${at.box.left}px`,
      top: `${at.box.top}px`,
      width: `${at.box.width}px`,
      height: `${at.box.height}px`,
      gridTemplateColumns: `repeat(${at.columns}, minmax(0, 1fr))`,
      gridTemplateRows: `${this.staff ? `${STAFF_ROW}px ` : ''}repeat(${at.rows}, ${at.row}px)`,
    });
    for (const [i, door] of this.doors.entries()) {
      // A rule between two rows, none under the last.
      door.style.boxShadow = i + at.columns < this.doors.length ? 'inset 0 -1px 0 rgba(90, 60, 50, 0.16)' : 'none';
    }
    if (this.staff) {
      this.staff.style.gridColumn = '1 / -1';
      this.draw(-1);
    }
  }

  setPaper(colour: string): void {
    this.box.style.background = colour;
  }

  putAway(): void {
    this.hush();
    this.box.style.opacity = '0';
    this.box.style.pointerEvents = 'none';
    this.box.setAttribute('aria-hidden', 'true');
    for (const node of this.box.querySelectorAll<HTMLElement>('[role="button"]')) node.tabIndex = -1;
    window.setTimeout(() => this.box.remove(), FADE_MS + 100);
  }

  /** Asked once: whoever has pressed one door may go on as fast as they like. */
  private get ready(): boolean {
    const up = performance.now() - this.upSince;
    this.settled ||= up > DRUMMED_MS || (up > ARRIVING_MS && !this.drumming());
    return this.settled;
  }

  private hush(): void {
    for (const timer of this.timers.splice(0)) window.clearTimeout(timer);
  }

  private sound(halfStep: HalfStep): void {
    this.hush();
    halfStep.play();
    this.draw(0);
    this.timers.push(
      window.setTimeout(() => this.draw(1), HALF_STEP_SEC * 1000),
      window.setTimeout(() => this.draw(-1), HALF_STEP_SEC * 2000),
    );
  }

  /** F and F♯ in the first space, each with its name. `lit` is the one sounding. */
  private draw(lit: number): void {
    const { staff } = this;
    const ctx = staff?.getContext('2d');
    if (!staff || !ctx) return;
    const width = Math.max(1, parseFloat(this.box.style.width) - 20);
    const ratio = Math.min(3, (window.devicePixelRatio || 1) * pageScale());
    staff.width = Math.round(width * ratio);
    staff.height = Math.round(STAFF_ROW * ratio);
    Object.assign(staff.style, { width: `${width}px`, height: `${STAFF_ROW}px` });
    ctx.scale(ratio, ratio);
    const space = 12;
    const top = 18;
    const foot = top + space * 4;
    const span = Math.min(width - 8, 320);
    const left = (width - span) / 2;
    ctx.strokeStyle = ctx.fillStyle = PAGE_INK;
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(left, top + i * space);
      ctx.lineTo(left + span, top + i * space);
      ctx.stroke();
    }
    paintClef(ctx, left + 6 - CLEF_BOX.left * space, foot - space, space);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const [i, name] of ['F', 'F♯'].entries()) {
      const x = left + span * (i === 0 ? 0.45 : 0.8);
      const y = foot - space / 2;
      ctx.strokeStyle = ctx.fillStyle = i === lit ? LIT : PAGE_INK;
      ctx.beginPath();
      ctx.ellipse(x, y, space * 0.64, space * 0.47, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x + space * 0.58, y - 2);
      ctx.lineTo(x + space * 0.58, y - space * 3.2);
      ctx.stroke();
      ctx.font = `600 ${type(18)} ${BOOK_FACE}`;
      ctx.fillText(name, x, foot + 21);
      if (i === 1) this.sharp(ctx, x - space * 1.7, y, space);
    }
  }

  /** Drawn and not typed: no phone promises a ♯ that looks like one. */
  private sharp(ctx: CanvasRenderingContext2D, x: number, y: number, space: number): void {
    const line = (x0: number, y0: number, x1: number, y1: number, width: number) => {
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(x + x0 * space, y + y0 * space);
      ctx.lineTo(x + x1 * space, y + y1 * space);
      ctx.stroke();
    };
    line(-0.2, -1.2, -0.2, 1.35, 1.5);
    line(0.2, -1.35, 0.2, 1.2, 1.5);
    line(-0.5, -0.3, 0.5, -0.6, 3.2);
    line(-0.5, 0.6, 0.5, 0.3, 3.2);
  }
}
