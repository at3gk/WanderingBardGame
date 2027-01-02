/**
 * Where the heads-up chrome sits, in a file with no DOM in it.
 *
 * The 2D game had `core/hud.ts` for the same job and the lesson from that
 * file stands: the moment two pieces of chrome are positioned by two
 * different rules, one of them ends up drawn on top of the other on exactly
 * the device nobody tested. So there is one rule here for the whole overlay
 * — a safe rectangle, a gutter, and boxes pinned to its corners — and
 * `Hud.ts` is not allowed to have an opinion about pixels.
 *
 * What is different from `core/hud.ts` is the *shape* of the problem. That
 * file laid out a dashboard across the top of a canvas. This game does not
 * have a dashboard: it is a walk you look at, and the chrome is three small
 * things tucked into corners plus a card that appears when the road has
 * something to say. So the maths here is mostly about staying out of the
 * way — of a notch, of a home indicator, and of the scenery.
 *
 * Insets come in as numbers rather than being read from `env(safe-area-inset-*)`
 * here, because CSS environment variables cannot be read from script without
 * a layout pass and this file has to stay testable. `Hud.ts` measures them
 * once with a probe element and hands them over.
 */

import { isWideFrame } from '../core/frameShape';
import { HUD_TOUCH_TARGET } from '../core/hud';

export { HUD_TOUCH_TARGET };

export interface SafeAreaInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface HudViewport {
  width: number;
  height: number;
  /** Safe-area insets in CSS pixels. Missing sides are zero. */
  insets?: Partial<SafeAreaInsets>;
  /** How much bigger than usual the words are (`textScale.ts`). */
  text?: number;
}

/** A box in CSS pixels from the top-left of the viewport. */
export interface HudBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface HudChrome {
  /** The rectangle everything is laid inside: the viewport less its insets. */
  safe: HudBox;
  /** Breathing room between a box and the edge of the safe rectangle. */
  gutter: number;
  /** How much bigger than usual the words are: 1 to 1.5. Whatever holds words grows by it. */
  text: number;
  /** A phone, roughly. Drives type size and how much the card may take. */
  compact: boolean;
  /** The purse. Top trailing corner, and a touch target because it will be one. */
  coins: HudBox;
  /** The instrument case. Bottom leading corner, or just above it on a wide screen. */
  instrument: HudBox;
  /** The songbook. Bottom trailing corner, mirroring the case. */
  song: HudBox;
  /** The sound switch: between the other two, or in the left corner on a wide screen. */
  sound: HudBox;
  /** The journal card: what the road just said. Up in the sky — see `hudChrome`. */
  journal: HudBox;
}

/**
 * Below this, in the *narrow* dimension, the screen is a phone and the
 * chrome has to give ground: smaller type, a narrower card, tighter gutters.
 * 480 rather than a width-only test so a phone held in landscape — 844x390,
 * the widest screen in the postcard set and the tightest vertically — is
 * still treated as a phone.
 */
export const COMPACT_EDGE = 480;

const GUTTER_ROOMY = 22;
const GUTTER_TIGHT = 14;

/** Widest the journal card is allowed to get. Past this a line stops scanning. */
export const JOURNAL_MAX_WIDTH = 520;
/** Narrowest it may be beside the purse, at the usual type size: four or five words a line. */
export const JOURNAL_MIN_WIDTH = 220;

/**
 * How tall the card is, by type size rather than by share of the screen.
 *
 * A share of the height was the first version and it was wrong in the way
 * that matters here: on a 900px screen it produced a 300px card for two
 * sentences, which is a panel across the middle of the scenery. The card
 * holds a line or two of prose and nothing else, so its height is a property
 * of the prose. The screen only gets to make it *smaller*.
 */
const JOURNAL_HEIGHT_ROOMY = 112;
const JOURNAL_HEIGHT_TIGHT = 92;

/**
 * The share of the frame that is reliably sky, measured from the top.
 *
 * Every camera framing keeps the horizon low and the figure lower, so the
 * top of the picture is the one region the world does not draw in — with one
 * exception, and it is the important one: during a busk the staff climbs up
 * out of the road toward the vanishing point, and its top note is the highest
 * thing the game ever puts on screen. Just under three tenths of the way down
 * is where that note sits on the shortest screen the game runs on, and it is
 * therefore the line the card has to stay above.
 *
 * Stated as a fraction of the *viewport* rather than of the safe rectangle,
 * because the staff is drawn into the canvas and the canvas does not know
 * about notches.
 */
export const JOURNAL_SKY_FRACTION = 0.28;

/** Room for the longest purse readout the game can produce, at either type size. */
const COINS_WIDTH_ROOMY = 132;
const COINS_WIDTH_TIGHT = 108;

/** Each thing on the bottom row: a whole thumb, square. */
export const SOUND_SIZE = 48;

/**
 * The gesture-strip kindness: on a phone-sized screen that reports NO bottom
 * safe-area inset, the bottom corners still get this much clearance.
 *
 * A browser tab and an uninstalled web app both report zero — the inset only
 * turns real once the game is installed to the home screen — but the thumb
 * and the system's edge-swipe are there either way, and wave 8's mobile lens
 * found the bottom labels "pinned into the bottom-edge thumb strip" on every
 * phone frame. Where a genuine inset arrives it wins (it is larger).
 */
export const BOTTOM_KINDNESS = 12;

/**
 * Under the bottom row on a phone held upright, over the clearance above: less
 * than the side gutter, because every pixel here is one the low notes need. At
 * 14 a middle C passed under the sound switch on a short phone (M157, run 583).
 */
const ROW_FOOT = 4;

export function hudChrome(viewport: HudViewport): HudChrome {
  const width = size(viewport?.width);
  const height = size(viewport?.height);
  const insets = resolveInsets(viewport?.insets, width, height);
  const text = Math.max(1, size(viewport?.text));
  const compact = Math.min(width, height) < COMPACT_EDGE;
  if (compact) insets.bottom = Math.min(Math.max(insets.bottom, BOTTOM_KINDNESS), height);

  const safe: HudBox = {
    left: insets.left,
    top: insets.top,
    width: Math.max(0, width - insets.left - insets.right),
    height: Math.max(0, height - insets.top - insets.bottom),
  };
  // The gutter is clamped to the safe rectangle so that a viewport smaller
  // than two gutters degrades into overlapping boxes rather than into boxes
  // with negative width, which is the difference between chrome that looks
  // cramped and chrome that disappears.
  const gutter = Math.min(
    compact ? GUTTER_TIGHT : GUTTER_ROOMY,
    Math.max(0, Math.min(safe.width, safe.height) / 4),
  );

  const innerLeft = safe.left + gutter;
  const innerTop = safe.top + gutter;
  const innerWidth = Math.max(0, safe.width - gutter * 2);
  const innerHeight = Math.max(0, safe.height - gutter * 2);
  const innerRight = innerLeft + innerWidth;
  const innerBottom = innerTop + innerHeight;

  // Every box is at least a touch target in both directions even when it is
  // currently only a readout. A purse that becomes tappable later must not
  // need this file edited to become tappable *fairly*, and a box that is
  // already the right size cannot be given the wrong one by accident.
  const rowHeight = Math.min(HUD_TOUCH_TARGET, innerHeight);

  const coinsWidth = Math.min((compact ? COINS_WIDTH_TIGHT : COINS_WIDTH_ROOMY) * text, innerWidth);
  const coins: HudBox = {
    left: innerRight - coinsWidth,
    top: innerTop,
    width: coinsWidth,
    height: rowHeight,
  };

  // Three things on the bottom row, a whole thumb each: the case, the sound
  // switch and the songbook. The two corners were labels until run 435, which
  // took half the row's taps away from the road to say very little.
  const cell = Math.max(0, Math.min(SOUND_SIZE, innerWidth / 3, innerHeight));
  // On a wide screen the staff lies along the foot, so the switch gives up the
  // middle and takes the left corner, with the case on top of it (run 458). That
  // way round because a new player has no case, and the right thumb is the one
  // that taps.
  const wide = isWideFrame(width / Math.max(1, height));
  const rowBottom = compact && !wide ? Math.max(innerBottom, safe.top + safe.height - ROW_FOOT) : innerBottom;
  const onRow = (left: number): HudBox => ({ left, top: rowBottom - cell, width: cell, height: cell });
  const instrument = onRow(innerLeft);
  if (wide) instrument.top = Math.max(innerTop, instrument.top - cell);
  const sound = onRow(wide ? innerLeft : innerLeft + (innerWidth - cell) / 2);
  const song = onRow(innerRight - cell);

  // The card lives in the sky, and how much sky there is decides which of two
  // places it takes.
  //
  // It was at the bottom of the screen first, which is where a game usually
  // puts its narration, and that put a 92px card straight over the bard
  // during a busk — the one moment the player has to be able to see him. So
  // it moved to the top, hanging under the purse row, and that is still the
  // right answer wherever there is room for it: full width, centred, clear of
  // both corners without having to know anything about them.
  //
  // On a phone held sideways there is no such room, and a nudge would not
  // have found any. That screen is 390 tall; the purse row and two gutters
  // spend the first 72 of it, the card wants 92 more, and the staff's top
  // note is already there at about 109. The card and the notation were being
  // asked to share the same forty pixels, and one of them has a fixed height
  // while the other is drawn by the camera.
  //
  // So the rule is stated once, about the sky, and the placement follows from
  // it: the card's bottom edge stays inside the sky band. Where the roomy
  // placement would break that, the card moves up *into* the purse row and
  // sits beside the purse rather than under it — the only band of the frame
  // left that the world does not use. What it gives up is the full width,
  // which is the honest trade: on that screen there was never a full-width
  // slot, only one that had not been measured against the notation.
  const journalWanted = compact ? JOURNAL_HEIGHT_TIGHT : JOURNAL_HEIGHT_ROOMY;
  const skyBottom = height * JOURNAL_SKY_FRACTION;
  const belowRowTop = coins.top + rowHeight + gutter;
  // Only where what the purse leaves is wide enough to read across: on the
  // smallest upright phone it was one word a line (M52, run 483). There the staff
  // is low, under the bard, so the card may hang a little below the sky band.
  const besidePurse = Math.max(0, innerWidth - coinsWidth - gutter);
  const inRow = belowRowTop + journalWanted > skyBottom && (wide || besidePurse >= JOURNAL_MIN_WIDTH * text);

  const journalTop = inRow ? innerTop : belowRowTop;
  // Beside the purse, the card's span is what the purse has left over. Under
  // it, the card owns the width and the purse is out of its way vertically.
  const journalSpan = inRow ? besidePurse : innerWidth;
  const journalWidth = Math.min(JOURNAL_MAX_WIDTH, journalSpan);
  const journalHeight = Math.max(
    0,
    Math.min(
      journalWanted * text,
      skyBottom - journalTop,
      // And never taller than the room the corners have left it, whichever
      // placement it took.
      inRow ? innerHeight : innerHeight - rowHeight - gutter,
    ),
  );
  const journal: HudBox = {
    // Centred in its own span, not in the screen. Under the purse row those
    // are the same thing; beside the purse the card sits a little to the
    // leading side, which is where the space actually is.
    left: innerLeft + (journalSpan - journalWidth) / 2,
    top: journalTop,
    width: journalWidth,
    height: journalHeight,
  };

  return { safe, gutter, text, compact, coins, instrument, song, sound, journal };
}

/** How far across a wide screen the name of a busk's tune may reach: his banner hangs near the middle. */
const BUSK_NAME_WIDE = 0.4;

/**
 * Where a busk's tune is named (M192, run 611). The card's usual place is right over the
 * busk's banner as he walks up to it. Upright, the name goes in the purse's row, over the banner,
 * and the purse waits for it; on its side, into the left corner, beside it.
 */
export function buskNameBox(chrome: HudChrome): HudBox {
  const { safe, gutter, coins, journal } = chrome;
  if (!isWideFrame(safe.width / Math.max(1, safe.height))) return { ...journal, top: coins.top };
  return { ...journal, left: safe.left + gutter, top: coins.top, width: Math.min(journal.width, safe.width * BUSK_NAME_WIDE) };
}

/** How far across an upright screen a name in a corner may reach before it takes a second row. */
const CORNER_NAME_WIDE = 0.64;

/** Where a tune is named while a view's building stands ahead (M236): the top corner it is not in. */
export function cornerNameBox(chrome: HudChrome, corner: 'left' | 'right'): HudBox {
  const { safe, gutter, coins, journal } = chrome;
  const width = safe.width * CORNER_NAME_WIDE;
  const left = corner === 'left' ? safe.left + gutter : safe.left + safe.width - gutter - width;
  return { ...journal, left, top: coins.top, width };
}

/** How far a point on the screen is from the nearest mark on the bottom row, px. */
export function roomByMarks(chrome: HudChrome, x: number, y: number): number {
  const to = (b: HudBox): number =>
    Math.hypot(Math.max(b.left - x, 0, x - b.left - b.width), Math.max(b.top - y, 0, y - b.top - b.height));
  return Math.min(to(chrome.instrument), to(chrome.sound), to(chrome.song));
}

/** A row on a menu page: a whole thumb, and 17 px type with air around it. */
export const MENU_ROW = 48;
const MENU_HEAD = 38;
const MENU_FOOT = 48;
/** The page's own top and bottom margins together. */
const MENU_PAD = 12;
const MENU_GAP = 8;
/** More rows than this and the top one is out of a thumb's reach. */
const MENU_ROWS_MAX = 8;
const MENU_WIDTH = 420;
const MENU_WIDTH_TWO = 690;

export interface MenuPageLayout {
  box: HudBox;
  /** Rows in a column, columns on the page, and how tall a row is. */
  rows: number;
  columns: number;
  row: number;
  /** Heights of the heading (0 where there is no room for one) and the foot. */
  head: number;
  foot: number;
}

/**
 * The page the songbook and the case are read on (M11). It stands on the
 * bottom row, so the corner that opened it still closes it, and grows up from
 * there: the buttons at its foot are always under the thumb. A phone on its
 * side has no height to spare, so it gives up the heading and takes a second
 * column instead.
 */
export function menuPageLayout(chrome: HudChrome, count: number, side: 'left' | 'right'): MenuPageLayout {
  const { sound, instrument, text } = chrome;
  // On a wide screen the case stands above the switch, beside the page.
  const column = instrument.top < sound.top ? instrument.left + instrument.width + MENU_GAP - chrome.safe.left : 0;
  const safe = { ...chrome.safe, left: chrome.safe.left + column, width: Math.max(0, chrome.safe.width - column) };
  const row = MENU_ROW * text;
  const foot = MENU_FOOT * text;
  const wanted = Math.max(1, Math.floor(Number.isFinite(count) ? count : 0));
  const bottom = sound.top - MENU_GAP;
  const room = Math.max(0, bottom - safe.top - MENU_GAP);
  const short = room < 360;
  const head = short ? 0 : MENU_HEAD * text;
  const columns = short && safe.width >= 560 ? 2 : 1;
  const fit = Math.floor((room - head - foot - MENU_PAD) / row);
  const most = Math.max(1, Math.min(MENU_ROWS_MAX, fit));
  const rows = Math.min(most, Math.ceil(wanted / columns));
  const height = Math.min(room, head + rows * row + foot + MENU_PAD);
  const width = Math.max(0, Math.min(safe.width - MENU_GAP * 2, columns === 2 ? MENU_WIDTH_TWO : MENU_WIDTH));
  // Centred where it all but fills the screen, else in its own corner.
  const spare = safe.width - width;
  const edge = spare < 120 ? spare / 2 : chrome.gutter;
  const left = side === 'left' ? safe.left + edge : safe.left + safe.width - width - edge;
  return { box: { left, top: bottom - height, width, height }, rows, columns, row, head, foot };
}

/** Between the corner marks only where three doors can stand abreast. */
const CHOICE_ABREAST_MIN = 540;
const CHOICE_ABREAST_MAX = 680;

/**
 * The card that asks what next (run 526): just over the bottom marks and as wide
 * as the staff's paper on a phone held upright, or between the marks on a wide
 * screen. `above` is what stands over its doors, px.
 */
export function choiceCardLayout(
  chrome: HudChrome,
  doors: number,
  above = 0,
): { box: HudBox; rows: number; columns: number; row: number } {
  const { sound, instrument, song, safe, gutter } = chrome;
  const row = MENU_ROW * chrome.text;
  const from = Math.max(sound.left + sound.width, instrument.left + instrument.width) + gutter;
  const gap = song.left - gutter - from;
  const abreast = gap >= CHOICE_ABREAST_MIN;
  const columns = abreast ? Math.max(1, doors) : 1;
  const rows = Math.max(1, Math.ceil(doors / columns));
  const height = above + rows * row + MENU_PAD;
  const width = abreast ? Math.min(CHOICE_ABREAST_MAX, gap) : Math.max(0, Math.min(MENU_WIDTH, safe.width - MENU_GAP * 2));
  const left = abreast ? from + (gap - width) / 2 : safe.left + (safe.width - width) / 2;
  const bottom = abreast ? song.top + song.height : Math.min(sound.top, instrument.top, song.top) - MENU_GAP;
  return { box: { left, top: bottom - height, width, height }, rows, columns, row };
}

/**
 * Where the free-play door sits in the open book (task 239). Wandering, it
 * comes last ("Make a song"), so paging to it never bumps a song off the
 * first page. While a tune is pinned and can be practised, the door is
 * about *that* tune, so it sits right under the wander row at the top of
 * page one — a child holding a tune finds "Practise this tune" without
 * turning a page. Pure so the order is a unit test, not a screenshot.
 */
export function orderBookRows<T>(
  wander: T | null,
  songs: readonly T[],
  freePlay: T | null,
  importRow: T | null,
  practising: boolean,
): T[] {
  const rows: T[] = [];
  if (wander !== null) rows.push(wander);
  const early = practising && wander !== null && freePlay !== null;
  if (early) rows.push(freePlay);
  rows.push(...songs);
  if (freePlay !== null && !early) rows.push(freePlay);
  if (importRow !== null) rows.push(importRow);
  return rows;
}

/**
 * Which of the rows this page shows. `page` wraps, so turning the page goes
 * round the whole book on any screen.
 */
export function bookPage<T>(
  rows: readonly T[],
  capacity: number,
  page: number,
): { shown: T[]; pages: number } {
  const size = Math.max(1, Math.floor(Number.isFinite(capacity) ? capacity : 1));
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const p = ((Math.trunc(page) % pages) + pages) % pages;
  return { shown: rows.slice(p * size, p * size + size), pages };
}

/**
 * The same over chapters (M79): each starts on a page of its own, under its own
 * heading, so the tunes and the book's keeping never share one.
 */
export function chapterPage<T>(
  chapters: readonly { heading: string; rows: readonly T[] }[],
  capacity: number,
  page: number,
): { heading: string; shown: T[]; pages: number } {
  const all = chapters.flatMap(({ heading, rows }) => {
    const { pages } = bookPage(rows, capacity, 0);
    return Array.from({ length: pages }, (_, p) => ({ heading, shown: bookPage(rows, capacity, p).shown }));
  });
  if (all.length === 0) return { heading: '', shown: [], pages: 1 };
  return { ...bookPage(all, 1, page).shown[0], pages: all.length };
}

/** Whether a box could be tapped fairly by a thumb. */
export function isTouchable(box: HudBox): boolean {
  return box.width >= HUD_TOUCH_TARGET && box.height >= HUD_TOUCH_TARGET;
}

/** Whether a box lies entirely inside another, to a pixel of slack. */
export function contains(outer: HudBox, inner: HudBox): boolean {
  const slack = 0.001;
  return (
    inner.left >= outer.left - slack &&
    inner.top >= outer.top - slack &&
    inner.left + inner.width <= outer.left + outer.width + slack &&
    inner.top + inner.height <= outer.top + outer.height + slack
  );
}

/** Whether two boxes share any area. Used by the tests, and by nothing else. */
export function overlaps(a: HudBox, b: HudBox): boolean {
  return (
    a.left < b.left + b.width &&
    b.left < a.left + a.width &&
    a.top < b.top + b.height &&
    b.top < a.top + a.height
  );
}

/**
 * Insets are clamped against the viewport they claim to be inside.
 *
 * A browser reporting a 200px bottom inset on a 100px-tall window is not a
 * hypothetical — it is what a mid-rotation layout pass can hand back — and
 * the honest reading is that there is no safe area left, not that the safe
 * rectangle has negative height.
 */
function resolveInsets(
  raw: Partial<SafeAreaInsets> | undefined,
  width: number,
  height: number,
): SafeAreaInsets {
  const top = size(raw?.top);
  const bottom = size(raw?.bottom);
  const left = size(raw?.left);
  const right = size(raw?.right);
  return {
    top: Math.min(top, height),
    bottom: Math.min(bottom, Math.max(0, height - top)),
    left: Math.min(left, width),
    right: Math.min(right, Math.max(0, width - left)),
  };
}

function size(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0;
}

/** A point on screen, CSS pixels from the viewport's top-left. */
export interface ScreenPoint {
  x: number;
  y: number;
  /** Room a page laid above it keeps, where that is not `PAGE_HEAD_CLEAR`. */
  clear?: number;
}

/** Where tonight's page goes: a column pinned by its foot (`bottom` is CSS `bottom`). */
export interface PagePlacement {
  left: number;
  width: number;
  bottom: number;
  /** Room between the page's foot and the purse row. A longer page has to give up lines. */
  maxHeight: number;
}

/** Widest tonight's page gets; past this a line stops scanning. */
export const PAGE_MAX_WIDTH = 430;
/** Narrower than this and the page reads as a strip of words, not a page. */
export const PAGE_MIN_WIDTH = 170;
/** Room kept between the page's right edge and a point it must not cover (a flame is ~40 px wide on a phone). */
export const PAGE_SIDE_CLEAR = 36;
/** Room kept above a point the page must not cover (the bard's hat rises ~20 px over his projected head). */
export const PAGE_HEAD_CLEAR = 44;
/** The same above the flame's very tip: dark enough to see it burn against (M153). */
export const PAGE_TIP_CLEAR = 20;
/** More than the purse row kept bare over an upright page, on a night with a moon to look up at (M184). */
export const PAGE_MOON_CLEAR = 16;
/** A page laid above the fire needs at least this much room under the journal card, or it stays where it was. */
const PAGE_MIN_BAND = 120;
/** On an upright screen, room enough above the fire to go there without trying a column first. */
const PAGE_GOOD_BAND = 240;

/**
 * Tonight's page, kept off the fire (task 290).
 *
 * The page grows up from the instrument corner in the frame's left margin,
 * on the old reasoning that the fire and the seated bard hold the centre and
 * right. That holds at 16:9 only: on a phone the fire sits left of centre
 * and the page was laid straight over it. `avoid` is where the fire and the
 * bard project to (the stage knows; this file only takes numbers), and
 * `contentHeight` is the page's height at its usual width.
 *
 * An upright screen with room above the fire lays the page there (answer 3):
 * a column would stand under the buttons, tablets included (run 461).
 * Otherwise three answers, in order of preference:
 *  1. Nothing to avoid inside the usual column (desktop): the usual column.
 *  2. The column narrowed to end short of the leftmost point, if that still
 *     leaves a page's width (phone landscape).
 *  3. A full-width band laid *above* the fire, its foot clear of the flame
 *     and the bard's hat, if there is room under the journal card (phone
 *     portrait, where the fire sits too near the left edge for a column).
 * If none fits, the usual column: covering the fire is the old behaviour,
 * not a new failure.
 */
export function tonightsPageBox(
  chrome: HudChrome,
  viewportWidth: number,
  viewportHeight: number,
  contentHeight: number,
  avoid: readonly ScreenPoint[],
  skyClear = 0,
): PagePlacement {
  const { instrument, safe, coins } = chrome;
  const left = Math.max(0, instrument.left - 22);
  const usualWidth = Math.min(PAGE_MAX_WIDTH, 0.52 * viewportWidth);
  // Big type makes the buttons taller, and a sideways phone stands them beside the page's foot.
  const offer = campOfferBox(chrome);
  const footY = Math.min(instrument.top - 10, left + usualWidth > offer.left ? offer.top : Infinity);
  // The purse row, not the journal card: the card is down while the page is up.
  const ceiling = coins.top + coins.height;
  // A column that ends short of the purse may stand beside it.
  const top = (width: number) => (left + width <= coins.left ? safe.top : ceiling);
  const usual: PagePlacement = {
    left,
    width: usualWidth,
    bottom: viewportHeight - footY,
    maxHeight: Math.max(0, footY - top(usualWidth)),
  };
  const points = avoid.filter(
    (p) => Number.isFinite(p.x) && Number.isFinite(p.y) && p.y <= footY,
  );
  const bandFoot = Math.min(...points.map((p) => p.y - (p.clear ?? PAGE_HEAD_CLEAR)));
  const band: PagePlacement = {
    left,
    width: Math.min(PAGE_MAX_WIDTH, safe.left + safe.width - left),
    bottom: viewportHeight - bandFoot,
    maxHeight: bandFoot - ceiling,
  };
  // Upright, the buttons stand above the bottom row, where a column's foot would be.
  if (points.length > 0 && !isWideFrame(viewportWidth / Math.max(1, viewportHeight)) && band.maxHeight >= PAGE_GOOD_BAND) return { ...band, maxHeight: band.maxHeight - skyClear };

  const height = Number.isFinite(contentHeight) && contentHeight > 0 ? contentHeight : 0;
  const topY = footY - height;
  const inTheWay = points.some(
    (p) => p.y >= topY - PAGE_HEAD_CLEAR && p.x < usual.left + usual.width + PAGE_SIDE_CLEAR,
  );
  if (!inTheWay) return usual;

  // A narrower column is a taller one, so every point above its foot counts.
  const nearest = Math.min(...points.map((p) => p.x));
  const width = Math.min(usual.width, nearest - PAGE_SIDE_CLEAR - left);
  if (width >= PAGE_MIN_WIDTH) return { ...usual, width, maxHeight: footY - top(width) };

  return band.maxHeight < PAGE_MIN_BAND ? usual : band;
}

/** Height of the campfire's one button. */
export const CAMP_DOOR_HEIGHT = 52;
/**
 * Where the sound switch goes while the practice staff is up: the left edge,
 * above the label link. In its usual place it sits on the staff's lowest note.
 */
export function practiceSoundBox(chrome: HudChrome): HudBox {
  return { ...chrome.sound, left: chrome.safe.left + 4, top: chrome.sound.top - 12 };
}

/** Where the practice staff's own things go (run 442). */
export interface PracticeLayout {
  /** Held sideways: the words and buttons stand beside the staff, not above and below it. */
  beside: boolean;
  back: HudBox;
  /** The other buttons: a row of equal shares, or beside the staff a stack. */
  tools: HudBox;
  hint: { left: number; top: number; width: number };
  staffWidth: number;
  /** Room kept above the highest place and below the lowest. */
  staffTop: number;
  staffBottom: number;
}

/** How wide the still staves are drawn, here and at the fire: a hand's width on a phone, more of a tablet. */
export function stillStaffWidth(width: number, height: number): number {
  return Math.min(Math.max(340, Math.min(width, height) * 0.72), width * 0.86);
}

export const PRACTICE_BUTTON = 48;
export const PRACTICE_GAP = 8;
const PRACTICE_EDGE = 12;
const PRACTICE_ROW_WIDTH = 420;
/** Less height than this and the staff needs all of it. */
const PRACTICE_SHORT = 540;

/**
 * The practice staff, with every button in the thumb's half. Upright: the staff,
 * a row of `tools` under it, and the way back beside the sound switch at the
 * foot. Sideways there is no height to spare, so the staff takes all of it, the
 * tools stack on the right and the way back stays on the left.
 */
export function practiceLayout(chrome: HudChrome, width: number, height: number, tools: number): PracticeLayout {
  const { safe } = chrome;
  const sound = practiceSoundBox(chrome);
  const right = safe.left + safe.width;
  const foot = safe.top + safe.height;
  const backLeft = sound.left + sound.width + PRACTICE_GAP;
  if (safe.height < PRACTICE_SHORT && width > height) {
    const staffWidth = Math.min(260, width * 0.6);
    const staffLeft = (width - staffWidth) / 2 - PRACTICE_EDGE;
    const staffRight = (width + staffWidth) / 2 + PRACTICE_EDGE;
    const toolsWidth = Math.min(170, right - PRACTICE_EDGE - staffRight);
    const stack = tools * PRACTICE_BUTTON + (tools - 1) * PRACTICE_GAP;
    const hintLeft = safe.left + PRACTICE_EDGE;
    return {
      beside: true,
      back: { left: backLeft, top: sound.top, width: Math.min(170, staffLeft - backLeft), height: PRACTICE_BUTTON },
      tools: { left: right - PRACTICE_EDGE - toolsWidth, top: foot - PRACTICE_GAP - stack, width: toolsWidth, height: stack },
      hint: { left: hintLeft, top: safe.top + 24, width: staffLeft - hintLeft },
      staffWidth,
      staffTop: safe.top + PRACTICE_EDGE,
      staffBottom: height - foot + PRACTICE_EDGE,
    };
  }
  const rowWidth = Math.min(PRACTICE_ROW_WIDTH, safe.width - PRACTICE_EDGE * 2);
  const rowLeft = safe.left + (safe.width - rowWidth) / 2;
  const row = { left: rowLeft, top: sound.top - PRACTICE_GAP - PRACTICE_BUTTON, width: rowWidth, height: PRACTICE_BUTTON };
  const left = Math.max(rowLeft, backLeft);
  return {
    beside: false,
    back: { left, top: sound.top, width: rowLeft + rowWidth - left, height: PRACTICE_BUTTON },
    tools: row,
    hint: { left: safe.left + PRACTICE_EDGE, top: safe.top + 16, width: safe.width - PRACTICE_EDGE * 2 },
    staffWidth: stillStaffWidth(width, height),
    // Big type sets the hint on two lines.
    staffTop: safe.top + 64 + Math.round((chrome.text - 1) * 60),
    staffBottom: height - row.top + 28,
  };
}

/** Widest it gets, and the narrowest gap it will sit in between the corners. */
const CAMP_DOOR_WIDTH = 280;
const CAMP_DOOR_GAP_MIN = 240;
/** The same for the two side by side. */
const CAMP_PAIR_WIDTH = 360;
const CAMP_PAIR_GAP_MIN = 300;
const CAMP_PAIR_GAP = 12;

/**
 * The way on from the fire: centred at the bottom, in the thumb's reach.
 * In the bottom row where the sound switch and the songbook leave room for it,
 * above the row where they do not (any phone held upright). With the fire's
 * offer beside it (run 434) the two share a wider place, half each.
 */
export function campDoorBox(chrome: HudChrome, offering = false): HudBox {
  const { instrument, sound, song, safe, gutter } = chrome;
  // Big words take a second line.
  const height = CAMP_DOOR_HEIGHT + Math.round((chrome.text - 1) * 32);
  const soundRight = sound.left + sound.width;
  const gap = song.left - soundRight - gutter * 2;
  const beside = gap >= (offering ? CAMP_PAIR_GAP_MIN : CAMP_DOOR_GAP_MIN);
  const widest = offering ? CAMP_PAIR_WIDTH : CAMP_DOOR_WIDTH;
  const width = Math.min(widest, beside ? gap : safe.width - gutter * 2);
  const centre = beside
    ? (soundRight + song.left) / 2
    : safe.left + safe.width / 2;
  const both: HudBox = {
    left: centre - width / 2,
    // On the lowest mark's foot: a mark higher and it lies over the fire of a
    // phone on its side (run 544).
    top: beside
      ? Math.max(...[instrument, sound, song].map((mark) => mark.top + mark.height)) - height
      : sound.top - gutter - height,
    width,
    height,
  };
  if (!offering) return both;
  const half = (width - CAMP_PAIR_GAP) / 2;
  return { ...both, left: both.left + half + CAMP_PAIR_GAP, width: half };
}

/** The fire's offer, on the left of the way on and the same size. */
export function campOfferBox(chrome: HudChrome): HudBox {
  const door = campDoorBox(chrome, true);
  return { ...door, left: door.left - CAMP_PAIR_GAP - door.width };
}
