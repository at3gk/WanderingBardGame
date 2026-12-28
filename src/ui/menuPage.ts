import { type } from './textScale';
import { bindRowActivation, BOOK_FACE } from './Hud';
import { wantsCalm } from '../core/calm';
import type { Passage } from '../core/privacyWords';
import { PAGE_INK, PAGE_INK_SOFT, PAPER } from './paper';
import { chapterPage, menuPageLayout, type HudChrome } from './hudLayout';

/**
 * A page held up in front of the road: the songbook, and the instrument case.
 *
 * The two used to be columns of faint type laid straight over the moving road
 * (ROADMAP M11). A thing somebody reads needs paper behind it, and somebody
 * reading must not be losing notes, so the page is solid, the stage holds the
 * tune while it is up, and it stays until it is put away: by a choice, by the
 * button at its foot, by the corner it came from, or by a tap on the road.
 */

/** A shadow, not a border: a border would come out of the 48 px a thumb is promised. */
const RULE = 'inset 0 -1px 0 rgba(90, 60, 50, 0.16)';

/** As big as a 48 px row lets a picture be with air round it. */
export const MENU_PICTURE = type(36);
const PICTURE_COLUMN = type(46);

export type MenuSide = 'left' | 'right';

export interface MenuChapter {
  /** What its pages are, said to a screen reader and set at the top where there is room. */
  heading: string;
  rows: readonly HTMLElement[];
}

export interface MenuContent {
  side: MenuSide;
  /** Each starts on a page of its own. */
  chapters: readonly MenuChapter[];
  /** Words to read instead of rows to choose from (M27), and the way back to the rows. */
  reading?: { heading: string; words: HTMLElement; back: () => void };
}

/** Enough rows to be given the tallest page the screen has. */
const READING_ROWS = 99;

export class MenuPage {
  private readonly scrim: HTMLDivElement;
  private readonly page: HTMLDivElement;
  private readonly head: HTMLDivElement;
  private readonly list: HTMLDivElement;
  private readonly foot: HTMLDivElement;
  private readonly turn: HTMLDivElement;
  private readonly leave: HTMLDivElement;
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
      const reading = this.content?.reading;
      if (reading) return this.readOn(reading.words);
      this.index += 1;
      this.draw();
    });
    this.turn.style.whiteSpace = 'pre';
    this.leave = button('Close', () => (this.content?.reading?.back ?? onClose)());
    this.foot.append(this.leave, this.turn);
    this.page.append(this.head, this.list, this.foot);
    parent.append(this.scrim, this.page);
    this.hide();
  }

  /** Put a page up, or redraw the one that is up without losing the place. */
  show(content: MenuContent, chrome: HudChrome, fresh: boolean, chapter = 0): void {
    this.content = content;
    if (fresh) this.index = 0;
    this.layout(chrome);
    if (fresh && chapter > 0) {
      // Only now is it known how many rows a page of it holds.
      this.index = chapterPage(content.chapters.slice(0, chapter), this.perPage, 0).pages;
      this.draw();
    }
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
    const { reading, chapters, side } = this.content;
    // The longest one's, so the foot and its buttons stay put as the page turns.
    const rows = reading ? READING_ROWS : Math.max(...chapters.map((chapter) => chapter.rows.length));
    const at = menuPageLayout(chrome, rows, side);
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

  private words: HTMLElement | null = null;

  /** One screenful on, less a line, so the eye has something to find its place by. */
  private readOn(words: HTMLElement): void {
    const line = parseFloat(getComputedStyle(words).lineHeight) || 24;
    words.scrollBy({ top: Math.max(line, words.clientHeight - line * 1.5), behavior: wantsCalm() ? 'auto' : 'smooth' });
  }

  /** "Read on" goes when there is nothing further to read. */
  private markEnd(words: HTMLElement): void {
    const more = words.scrollTop + words.clientHeight < words.scrollHeight - 2;
    if (!more && this.turn === document.activeElement) words.focus({ preventScroll: true });
    this.turn.style.display = more ? 'flex' : 'none';
  }

  private draw(): void {
    if (!this.content) return;
    const { chapters, reading } = this.content;
    const { heading: chapter, shown, pages } = chapterPage(chapters, this.perPage, this.index);
    const heading = reading?.heading ?? chapter;
    this.page.setAttribute('aria-label', heading);
    this.head.textContent = heading;
    this.leave.textContent = reading ? 'Back' : 'Close';
    this.turn.textContent = reading ? 'Read on  ›' : 'Turn the page  ›';
    this.list.style.display = reading ? 'none' : 'grid';
    if (this.words !== reading?.words) {
      this.words?.remove();
      this.words = reading?.words ?? null;
      if (reading) {
        this.list.after(reading.words);
        reading.words.scrollTop = 0;
        reading.words.onscroll = () => this.markEnd(reading.words);
      }
    }
    if (reading) {
      this.markEnd(reading.words);
      return;
    }
    this.list.replaceChildren(...shown);
    this.turn.style.display = pages > 1 ? 'flex' : 'none';
  }
}

/**
 * One row on a page. The words sit in their own span so a very long title is cut
 * with an ellipsis at the end of its second line (runs 309, 480). `now` is the
 * one in use. `picture` stands before the words, for somebody who can't read
 * them yet (M49); a page that has any passes `null` for a row without, so that
 * its words stay in line.
 */
export function menuRow(
  text: string,
  options: { now?: boolean; soft?: boolean; picture?: Element | null } = {},
): HTMLDivElement {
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
  // The margin every title keeps, so neither the note nor a picture pushes one along.
  const pictured = options.picture !== undefined;
  const margin = box({ flex: `0 0 ${pictured ? PICTURE_COLUMN : '24px'}`, display: 'flex', justifyContent: 'center' });
  margin.setAttribute('aria-hidden', 'true');
  const note = box({ flex: 'none', fontSize: type(15) });
  note.setAttribute('aria-hidden', 'true');
  note.textContent = options.now ? '♪' : '';
  if (options.picture) margin.append(options.picture);
  row.append(margin, menuWords(text));
  // A picture takes the margin, so the note of the one in use goes to the far edge.
  if (!pictured) margin.append(note);
  else if (options.now) {
    Object.assign(note.style, { marginLeft: 'auto', padding: '0 10px', fontSize: type(19) });
    row.append(note);
  }
  if (options.now) row.setAttribute('aria-current', 'true');
  return row;
}

export function menuWords(text: string): HTMLSpanElement {
  const span = document.createElement('span');
  // A long title takes a second line, which a 48 px row has room for, before it takes three dots.
  Object.assign(span.style, {
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    minWidth: '0',
    whiteSpace: 'normal',
    display: '-webkit-box',
    webkitBoxOrient: 'vertical',
    webkitLineClamp: '2',
  });
  span.textContent = text;
  return span;
}

/** Passages to read, scrolled by a thumb. Put it on a page as `reading`. */
export function menuReading(passages: readonly Passage[]): HTMLDivElement {
  const words = box({
    flex: '1 1 auto',
    minHeight: '0',
    overflowY: 'auto',
    overscrollBehavior: 'contain',
    touchAction: 'pan-y',
    overflowWrap: 'anywhere',
    padding: '0 6px',
    lineHeight: '1.45',
  });
  words.tabIndex = 0;
  for (const { kind, text } of passages) {
    // The page's own heading already says what this is.
    if (kind === 'title') continue;
    const node = document.createElement(kind === 'heading' ? 'h2' : 'p');
    const heading = kind === 'heading';
    Object.assign(node.style, { font: 'inherit', fontWeight: heading ? '700' : '500', margin: heading ? '18px 0 4px' : '0 0 10px' });
    node.textContent = text;
    words.append(node);
  }
  words.addEventListener('keydown', (event) => {
    if (event.key === ' ') event.stopPropagation();
  });
  return words;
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
