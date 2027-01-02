import { type } from './textScale';
import type { RoadSign } from '../core/roadSign';
import { bindRowActivation, fireRow, INK } from './Hud';
import { PAGE_INK, paperSlip } from './paper';
import type { HudChrome } from './hudLayout';
import { cloakById } from '../core/cloaks';
import { cloakMark, instrumentMark, landMarks } from './pageMarks';
import { tuneScrap } from './tuneMarks';

/** Something on the sign that is pressed: whose journey this is, or what was found last night. */
export interface SignDoor {
  label: string;
  open: () => void;
}

const FADE_MS = 500;
const DOOR_HEIGHT = 48;
/** Bare paper each side of the words, px. */
const SLIP_MARGIN = 16;
/** From the words' foot to the hat, px: the paper hangs 11 below the words. */
const HAT_GAP = 20;

/**
 * The road's sign (M15, run 438). On an upright phone it stands on the bare lane
 * over the bard's hat, so that the river, the roofs or the wood show above it (M181);
 * anywhere else up in the sky, where the journal speaks.
 * Taps go straight through it to the road, except on the bookmark, which is
 * there only when somebody else keeps a journey on this phone, and on the
 * instrument the last fire gave (M72, run 499).
 */
export class RoadSignBoard {
  private readonly box: HTMLDivElement;
  private readonly slip = paperSlip('-9px 0 -11px');
  private readonly name: HTMLDivElement;
  /** The one new thing's words, when they are not a button. */
  private words: HTMLElement | null = null;
  private readonly door: HTMLDivElement | null = null;
  private gone = false;

  constructor(parent: HTMLElement, sign: RoadSign, door?: SignDoor, take?: () => void) {
    this.box = div({
      position: 'absolute',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      textAlign: 'center',
      isolation: 'isolate',
      color: PAGE_INK,
      textShadow: 'none',
      opacity: '0',
      transition: `opacity ${FADE_MS}ms ease`,
      pointerEvents: 'none',
    });
    this.box.setAttribute('role', 'status');
    this.box.appendChild(this.slip);
    const row = (style: Partial<Record<string, string>>): HTMLDivElement => {
      const node = div({ position: 'relative', ...style });
      this.box.appendChild(node);
      return node;
    };
    // `layout` measures this and the door as it changes them: with motion reduced
    // every style is a very short transition, and a measurement reads the old one.
    this.name = row({ transition: 'none', lineHeight: '1.25', letterSpacing: '0.02em' });
    this.name.textContent = sign.name;
    /** A thing on the sign that is pressed. A finger on it is not a note. */
    const press = ({ label, open }: SignDoor, picture?: SVGSVGElement): HTMLDivElement => {
      const node = row({
        transition: 'none',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '9px',
        boxSizing: 'border-box',
        height: `${DOOR_HEIGHT}px`,
        whiteSpace: 'nowrap',
        padding: '0 22px',
        borderRadius: `${DOOR_HEIGHT / 2}px`,
        border: '1.5px solid rgba(243, 198, 143, 0.8)',
        background: 'rgba(43, 28, 34, 0.92)',
        color: INK,
        fontSize: type(17),
        fontWeight: '600',
        cursor: 'pointer',
        pointerEvents: 'auto',
        touchAction: 'none',
      });
      if (picture) node.appendChild(picture);
      node.appendChild(document.createTextNode(label));
      node.addEventListener('pointerdown', (event) => {
        event.preventDefault();
        event.stopPropagation();
        open();
      });
      bindRowActivation(node, true, open);
      return node;
    };
    if ((sign.offer || sign.cloak) && take) {
      // In the place of the line, as it is the one new thing today.
      const node = press({ label: sign.line, open: take }, sign.offer ? instrumentMark(sign.offer, '2em') : cloakMark(cloakById(sign.cloak!), '2em'));
      node.dataset.offer = sign.offer ?? 'cloak';
      // The longest name with the largest words still fits the narrowest phone.
      Object.assign(node.style, { margin: '6px 0 8px', padding: '0 16px 0 11px', gap: '8px', fontSize: `min(${type(17)}, 6.8vw)` });
    } else {
      const line = row({ display: 'flex', alignItems: 'center', gap: '9px', marginTop: sign.tune || sign.country ? '4px' : '0', fontSize: type(17), lineHeight: '1.4' });
      if (sign.tune) line.appendChild(tuneScrap([sign.tune], '2em'));
      if (sign.country) line.appendChild(landMarks(sign.country, '1.7em'));
      // A long title breaks in the middle, not before its last word.
      const words = document.createElement('span');
      words.style.setProperty('text-wrap', 'balance');
      words.textContent = sign.line;
      line.appendChild(words);
      this.words = words;
    }
    if (sign.fires) row({ width: '78%', maxWidth: '234px' }).appendChild(fireRow(sign.fires.lit, sign.fires.total, { onPaper: true }));
    if (door) this.door = press(door);
    parent.appendChild(this.box);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (!this.gone) this.box.style.opacity = '1';
      }),
    );
  }

  /** `foot`: where the bard's hat begins, px down the screen. */
  layout(chrome: HudChrome, foot: number | null = null): void {
    const { journal, compact } = chrome;
    let { width } = journal;
    Object.assign(this.box.style, { left: `${journal.left}px`, top: `${journal.top}px` });
    // On a phone held sideways the waiting note stands right under the words, so
    // the bookmark goes beside them, below the purse.
    const beside = journal.top < chrome.coins.top + chrome.coins.height;
    if (this.door) {
      Object.assign(this.door.style, {
        position: beside ? 'absolute' : 'relative',
        padding: beside ? '0 14px' : '0 22px',
        top: beside ? '64px' : '',
        marginTop: beside ? '0' : '10px',
      });
      // Never past the purse's own edge: on the shortest phones the words stop short of it.
      if (beside) {
        const usual = journal.width / 2 + parseFloat(type(150));
        const edge = chrome.coins.left + chrome.coins.width - journal.left - this.door.offsetWidth;
        this.door.style.left = `${Math.min(usual, edge)}px`;
        if (edge < usual) width = Math.min(width, edge - 8);
      } else this.door.style.left = '';
    }
    this.box.style.width = `${width}px`;
    // The name is large already, so where bigger words would break it over two
    // rows it grows only as far as one row lets it (run 483).
    const plain = compact ? 27 : 34;
    const { style } = this.name;
    style.fontSize = type(plain);
    style.whiteSpace = 'nowrap';
    const wanted = this.name.offsetWidth;
    style.whiteSpace = '';
    if (wanted > width) {
      const fits = Math.floor((parseFloat(style.fontSize) * (width - 2)) / wanted);
      if (fits >= plain) style.fontSize = `${fits}px`;
    }
    if (this.words) {
      // Bare lane shows each side of the paper: a title that only just fitted ran edge to edge (M204).
      const glass = width + 2 * journal.left;
      this.words.parentElement!.style.maxWidth = beside ? '' : `${glass - 4 * SLIP_MARGIN}px`;
      closeUp(this.words);
    }
    // The paper is as wide as the widest thing written on it. A bookmark that
    // stands beside it is a button of its own.
    let widest = 0;
    for (const node of this.box.children) {
      if (node === this.slip || (beside && node === this.door)) continue;
      widest = Math.max(widest, (node as HTMLElement).offsetWidth);
    }
    // Never to the screen's edge, nor under a bookmark that stands beside it.
    const most = beside && this.door ? 4 : Math.max(0, Math.min(SLIP_MARGIN, journal.left - 6));
    const side = Math.max(-most, (width - widest) / 2 - SLIP_MARGIN);
    this.slip.style.left = this.slip.style.right = `${side}px`;
    if (foot !== null && !beside) {
      this.box.style.top = `${signTop(journal.top, foot, this.box.offsetHeight)}px`;
    }
  }

  /** The colour of the paper in this light. */
  setPaper(colour: string): void {
    this.slip.style.background = colour;
  }

  putAway(): void {
    const { box } = this;
    this.gone = true;
    box.style.opacity = '0';
    // Fading, it is no longer a door.
    for (const node of box.querySelectorAll<HTMLElement>('[role="button"]')) {
      node.style.pointerEvents = 'none';
      node.tabIndex = -1;
    }
    window.setTimeout(() => box.remove(), FADE_MS + 100);
  }
}

/**
 * Broken words keep the box of the unbroken ones, so the paper ran to both edges of the
 * phone with the picture far off from them (M188, run 608). This fits the box to the rows.
 */
function closeUp(words: HTMLElement): void {
  words.style.width = '';
  const range = document.createRange();
  range.selectNodeContents(words);
  const rows = [...range.getClientRects()];
  const whole = words.getBoundingClientRect().width;
  if (rows.length < 2 || whole === 0) return;
  // Measured on the glass, set in the sheet's own px (`pageScale`).
  const share = Math.max(...rows.map((row) => row.width)) / whole;
  if (share < 1) words.style.width = `${Math.ceil(share * words.offsetWidth) + 1}px`;
}

/** The sign's top: its foot a little over the hat, but never up into the purse's row. */
export function signTop(sky: number, hat: number, height: number): number {
  return Math.max(sky, Math.round(hat - HAT_GAP - height));
}

function div(style: Partial<Record<string, string>>): HTMLDivElement {
  const node = document.createElement('div');
  Object.assign(node.style, style);
  return node;
}
