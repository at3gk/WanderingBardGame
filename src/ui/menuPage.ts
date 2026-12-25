import { TEXT_SCALE, type } from './textScale';
import { bindRowActivation, BOOK_FACE } from './Hud';
import { bookPage, menuPageLayout, type HudChrome } from './hudLayout';

/**
 * A page held up in front of the road: the songbook, and the instrument case.
 *
 * The two used to be columns of faint type laid straight over the moving road
 * (ROADMAP M11). A thing somebody reads needs paper behind it, and somebody
 * reading must not be losing notes, so the page is solid, the stage holds the
 * tune while it is up, and it stays until it is put away: by a choice, by the
 * button at its foot, by the corner it came from, or by a tap on the road.
 */

const PAPER = '#f3e7cd';
export const PAGE_INK = '#38272b';
export const PAGE_INK_SOFT = '#6a5147';
/** A shadow, not a border: a border would come out of the 48 px a thumb is promised. */
const RULE = 'inset 0 -1px 0 rgba(90, 60, 50, 0.16)';

export type MenuSide = 'left' | 'right';

export interface MenuContent {
  /** What this page is, said to a screen reader and set at the top where there is room. */
  heading: string;
  side: MenuSide;
  rows: readonly HTMLElement[];
}

export class MenuPage {
  private readonly scrim: HTMLDivElement;
  private readonly page: HTMLDivElement;
  private readonly head: HTMLDivElement;
  private readonly list: HTMLDivElement;
  private readonly foot: HTMLDivElement;
  private readonly turn: HTMLDivElement;
  private content: MenuContent | null = null;
  private index = 0;

  constructor(parent: HTMLElement, onClose: () => void) {
    this.scrim = box({
      position: 'fixed',
      inset: '0',
      background: 'rgba(24, 16, 22, 0.4)',
      zIndex: '1',
      touchAction: 'none',
    });
    this.scrim.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      onClose();
    });
    this.page = box({
      position: 'absolute',
      zIndex: '1',
      boxSizing: 'border-box',
      display: 'flex',
      flexDirection: 'column',
      padding: '6px 12px',
      background: PAPER,
      color: PAGE_INK,
      borderRadius: '10px',
      boxShadow: '0 6px 28px rgba(20, 14, 18, 0.55), inset 0 0 26px rgba(150, 105, 60, 0.22)',
      font: `500 ${type(17)}/1.25 ${BOOK_FACE}`,
      touchAction: 'none',
    });
    this.page.setAttribute('role', 'dialog');
    this.page.setAttribute('aria-modal', 'true');
    this.head = box({ alignItems: 'center', color: PAGE_INK_SOFT, padding: '0 6px', flex: '0 0 auto' });
    this.list = box({ display: 'grid', gridAutoFlow: 'column', columnGap: '18px', flex: '1 1 auto' });
    this.foot = box({ display: 'flex', justifyContent: 'space-between', flex: '0 0 auto' });
    const button = (text: string, act: () => void): HTMLDivElement => {
      const node = box({
        display: 'flex',
        alignItems: 'center',
        padding: '0 12px',
        minWidth: '48px',
        boxSizing: 'border-box',
        fontWeight: '600',
        cursor: 'pointer',
      });
      node.textContent = text;
      onPress(node, act);
      return node;
    };
    this.turn = button('Turn the page  ›', () => {
      this.index += 1;
      this.draw();
    });
    this.turn.style.whiteSpace = 'pre';
    this.foot.append(button('Close', onClose), this.turn);
    this.page.append(this.head, this.list, this.foot);
    parent.append(this.scrim, this.page);
    this.hide();
  }

  /** Put a page up, or redraw the one that is up without losing the place. */
  show(content: MenuContent, chrome: HudChrome, fresh: boolean): void {
    this.content = content;
    if (fresh) this.index = 0;
    this.layout(chrome);
    for (const node of [this.scrim, this.page]) {
      node.style.visibility = 'visible';
      node.style.pointerEvents = 'auto';
    }
  }

  /** `visibility` and not only opacity, so nothing on it can be tabbed to. */
  hide(): void {
    this.content = null;
    for (const node of [this.scrim, this.page]) {
      node.style.visibility = 'hidden';
      node.style.pointerEvents = 'none';
    }
  }

  /** For somebody who opened it with a key. */
  focusFirst(): void {
    this.page.querySelector<HTMLElement>('[role="button"]')?.focus({ preventScroll: true });
  }

  get hasFocus(): boolean {
    return this.page.contains(document.activeElement);
  }

  private perPage = 1;

  layout(chrome: HudChrome): void {
    if (!this.content) return;
    const at = menuPageLayout(chrome, this.content.rows.length, this.content.side);
    this.perPage = at.rows * at.columns;
    Object.assign(this.page.style, {
      left: `${at.box.left}px`,
      top: `${at.box.top}px`,
      width: `${at.box.width}px`,
      height: `${at.box.height}px`,
    });
    this.head.style.display = at.head > 0 ? 'flex' : 'none';
    this.head.style.height = `${at.head}px`;
    this.foot.style.height = `${at.foot}px`;
    this.list.style.gridTemplateRows = `repeat(${at.rows}, ${at.row}px)`;
    this.list.style.gridTemplateColumns = `repeat(${at.columns}, minmax(0, 1fr))`;
    this.draw();
  }

  private draw(): void {
    if (!this.content) return;
    const { rows, heading } = this.content;
    this.page.setAttribute('aria-label', heading);
    this.head.textContent = heading;
    const { shown, pages } = bookPage(rows, this.perPage, this.index);
    this.list.replaceChildren(...shown);
    this.turn.style.display = pages > 1 ? 'flex' : 'none';
  }
}

/**
 * One line on a page. The words sit in their own span so a long title is cut
 * with an ellipsis at its end (run 309). `now` is the one in use.
 */
export function menuRow(text: string, options: { now?: boolean; soft?: boolean } = {}): HTMLDivElement {
  const row = box({
    display: 'flex',
    alignItems: 'center',
    boxSizing: 'border-box',
    height: '100%',
    minWidth: '0',
    boxShadow: RULE,
    borderRadius: options.now ? '6px' : '0',
    background: options.now ? 'rgba(222, 154, 62, 0.34)' : 'none',
    color: options.soft ? PAGE_INK_SOFT : PAGE_INK,
    whiteSpace: 'nowrap',
    cursor: 'pointer',
  });
  // The margin every title keeps, so the mark never pushes one along.
  const mark = box({ flex: '0 0 24px', textAlign: 'center', fontSize: type(15) });
  mark.textContent = options.now ? '♪' : '';
  mark.setAttribute('aria-hidden', 'true');
  row.append(mark, menuWords(text));
  if (options.now) row.setAttribute('aria-current', 'true');
  return row;
}

export function menuWords(text: string): HTMLSpanElement {
  const span = document.createElement('span');
  Object.assign(span.style, { overflow: 'hidden', textOverflow: 'ellipsis', minWidth: '0' });
  // Big type needs a second line sooner than it needs three dots.
  if (TEXT_SCALE > 1) Object.assign(span.style, { whiteSpace: 'normal', display: '-webkit-box', webkitBoxOrient: 'vertical', webkitLineClamp: '2' });
  span.textContent = text;
  return span;
}

/** A shelf's name. Not a choice, so it does not look like one. */
export function menuHeading(text: string): HTMLDivElement {
  const row = menuRow(text, { soft: true });
  Object.assign(row.style, { cursor: 'default', fontSize: type(15), fontWeight: '600', alignItems: 'flex-end', paddingBottom: '6px' });
  return row;
}

/** Pressed by a thumb or a key, and by nothing behind it. */
export function onPress(node: HTMLElement, act: () => void): void {
  node.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    event.stopPropagation();
    act();
  });
  node.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') event.stopPropagation();
  });
  bindRowActivation(node, true, act);
}

function box(style: Partial<Record<string, string>>): HTMLDivElement {
  const node = document.createElement('div');
  Object.assign(node.style, style);
  return node;
}
