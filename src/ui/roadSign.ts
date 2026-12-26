import { type } from './textScale';
import type { RoadSign } from '../core/roadSign';
import { bindRowActivation, fireRow, INK } from './Hud';
import type { HudChrome } from './hudLayout';
import { tuneScrap } from './tuneMarks';

/** The one thing on the sign that is pressed: whose journey this is. */
export interface SignDoor {
  label: string;
  open: () => void;
}

const FADE_MS = 500;
const DOOR_HEIGHT = 48;

/**
 * The road's sign, up in the sky where the journal speaks (M15, run 438).
 * Taps go straight through it to the road, except on the bookmark, which is
 * there only when somebody else keeps a journey on this phone.
 */
export class RoadSignBoard {
  private readonly box: HTMLDivElement;
  private readonly name: HTMLDivElement;
  private readonly door: HTMLDivElement | null = null;
  private gone = false;

  constructor(parent: HTMLElement, sign: RoadSign, door?: SignDoor) {
    this.box = div({
      position: 'absolute',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      textAlign: 'center',
      color: INK,
      textShadow: '0 1px 2px rgba(20, 14, 18, 0.9), 0 0 12px rgba(20, 14, 18, 0.7)',
      opacity: '0',
      transition: `opacity ${FADE_MS}ms ease`,
      pointerEvents: 'none',
    });
    this.box.setAttribute('role', 'status');
    // One soft dark shape behind the words, as on tonight's page: the sky can be
    // any brightness.
    this.box.appendChild(
      div({ position: 'absolute', inset: '-4px 2%', background: 'rgba(30, 20, 28, 0.78)', filter: 'blur(14px)' }),
    );
    const row = (style: Partial<Record<string, string>>): HTMLDivElement => {
      const node = div({ position: 'relative', ...style });
      this.box.appendChild(node);
      return node;
    };
    this.name = row({ lineHeight: '1.25', letterSpacing: '0.02em' });
    this.name.textContent = sign.name;
    const line = row({ display: 'flex', alignItems: 'center', gap: '9px', marginTop: sign.tune ? '4px' : '0', fontSize: type(17), lineHeight: '1.4' });
    if (sign.tune) line.appendChild(tuneScrap([sign.tune], '2em'));
    line.appendChild(document.createTextNode(sign.line));
    if (sign.fires) row({ width: '78%', maxWidth: '234px' }).appendChild(fireRow(sign.fires.lit, sign.fires.total));
    if (door) {
      const node = row({
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxSizing: 'border-box',
        height: `${DOOR_HEIGHT}px`,
        whiteSpace: 'nowrap',
        padding: '0 22px',
        borderRadius: `${DOOR_HEIGHT / 2}px`,
        border: '1.5px solid rgba(243, 198, 143, 0.8)',
        background: 'rgba(43, 28, 34, 0.92)',
        fontSize: type(17),
        fontWeight: '600',
        cursor: 'pointer',
        pointerEvents: 'auto',
        touchAction: 'none',
      });
      node.textContent = door.label;
      node.addEventListener('pointerdown', (event) => {
        event.preventDefault();
        event.stopPropagation();
        door.open();
      });
      bindRowActivation(node, true, door.open);
      this.door = node;
    }
    parent.appendChild(this.box);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (!this.gone) this.box.style.opacity = '1';
      }),
    );
  }

  layout(chrome: HudChrome): void {
    const { journal, compact } = chrome;
    Object.assign(this.box.style, { left: `${journal.left}px`, top: `${journal.top}px`, width: `${journal.width}px` });
    // On a phone held sideways the waiting note stands right under the words, so
    // the bookmark goes beside them, below the purse.
    const beside = journal.top < chrome.coins.top + chrome.coins.height;
    if (this.door) {
      Object.assign(this.door.style, {
        position: beside ? 'absolute' : 'relative',
        left: beside ? `calc(50% + ${type(150)})` : '',
        top: beside ? '64px' : '',
        marginTop: beside ? '0' : '10px',
      });
    }
    this.name.style.fontSize = type(compact ? 27 : 34);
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

function div(style: Partial<Record<string, string>>): HTMLDivElement {
  const node = document.createElement('div');
  Object.assign(node.style, style);
  return node;
}
