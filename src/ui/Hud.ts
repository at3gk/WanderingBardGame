/**
 * The heads-up chrome: a purse, an instrument, and a journal that speaks
 * when there is something to say.
 *
 * The governing constraint is that this game is *looked at*. A dashboard
 * would be a confession that the scenery is not worth watching, so there is
 * no meter, no combo counter, no score, no streak, and nothing at all in the
 * middle of the screen. Three small things sit in two corners and fade back
 * to almost nothing whenever they have not changed recently; the road gets
 * the rest of the glass.
 *
 * It is DOM rather than drawn into the scene, and that is a considered
 * choice rather than the easy one. Text drawn in WebGL at this size needs a
 * glyph atlas and a font, and the game has neither and does not want either
 * (`fx/SongNotes.ts` generates its own letters precisely to avoid shipping
 * one). A DOM layer gets the device's own serif, subpixel-accurate at any
 * density, for nothing — and it is the one part of the interface that is
 * allowed not to be diegetic, because a player who cannot read their own
 * takings is being kept in the dark for style.
 *
 * Everything positional comes from `hudLayout.ts`, which is pure and tested.
 * Nothing in this file computes a coordinate.
 */

import { MEMENTO_KIND } from '../core/encounters';
import { MAKE_A_SONG_LABEL, PRACTISE_LABEL } from '../core/freePlay';
import { LET_GO_YES_LABEL, letGoArmed, letGoQuestion } from '../core/customSongs';
import type { FireOffer } from '../core/campfirePage';
import type { HudBox, HudChrome, SafeAreaInsets, ScreenPoint } from './hudLayout';
import {
  campDoorBox,
  campOfferBox,
  practiceSoundBox,
  hudChrome,
  orderBookRows,
  PAGE_MAX_WIDTH,
  tonightsPageBox,
} from './hudLayout';
import { menuHeading, MenuPage, menuRow, menuWords, onPress, PAGE_INK_SOFT } from './menuPage';
import { JournalSlot, type JournalChange } from './journalSlot';

/**
 * The keepsake mark. A six-petalled thing at text size — a pressed flower,
 * not an icon and not a badge, because the moment it looks like a badge the
 * page has started keeping score. It leads the line and says only "this one".
 */
const MEMENTO_MARK = '✽';

/** Where the chrome rests when nothing has happened for a while. */
const IDLE_OPACITY = 0.36;
/** Seconds a change stays bright before easing back down. */
const ATTENTION_SEC = 3.5;
/** How long a page that has just opened ignores taps. */
const PAGE_ARRIVING_MS = 900;
/** How long a journal line stays up if nobody replaces it. */
const DEFAULT_HOLD_SEC = 7.5;
/** What the case can hold: an instrument's id and what it is called. */
export interface CaseEntry {
  id: string;
  name: string;
}

/** A song the book can offer: its id and its title. */
export interface SongEntry {
  id: string;
  name: string;
  /** A shelf label between volumes (task 165), not a song: never tappable. */
  heading?: true;
  /**
   * How thumbed this page looks, from `core/pageWear.ts` — walks only, never
   * the scaffold. Absent reads as untouched.
   */
  wear?: 0 | 1 | 2 | 3;
  /**
   * The key a Book Two page is in, as a reader writes it ('B♭', 'A') — set
   * small after the title on the open book's row only, never in the corner
   * label. Absent for Book One and a family's own tunes, which carry none.
   */
  keyName?: string;
  /**
   * A family's own tune (task 247): the open book sets a small × beside it,
   * the way to let it go. Never set for Book One or Two.
   */
  letGo?: true;
}

/** The songbook's endpaper actions: press the journey into a keepsake file, or unfold one. */
export type KeepsakeAction = 'save' | 'restore';

/** One moment on tonight's page, with the sky it happened under. */
export interface PageMoment {
  text: string;
  dayFraction: number;
  /**
   * The journal kind the moment was written under. Optional because most
   * rows do not care and a host composing a page by hand should not have to
   * name one; only `MEMENTO_KIND` changes how a row is set.
   */
  kind?: string;
}

/** Tonight's page, composed by `core/campfirePage.ts`. */
export interface PageContent {
  title: string;
  /** What was played today. */
  played?: string;
  moments: PageMoment[];
  festival: string;
  /** The way to the festival as a row of fires, for a reader too young for the line. */
  fires?: { lit: number; total: number };
  /** Tomorrow's road, named. */
  tomorrow?: string;
  /** Said last: stopping here is fine. */
  rest?: string;
  /** The festival eve's asking. */
  invitation?: string;
  /** The fire's offer: the button beside the way on. */
  offer?: FireOffer;
  /** The moonlit road's door: the button at the foot of the screen. */
  walkOn?: string;
}

/**
 * Ink for a moment, tinted by the sky it happened under: moonlight blue
 * through dawn rose, day cream, golden amber, dusk, and back to moonlight.
 * The page's one indulgence — a day read back in its own light — and cheap,
 * because the journal already stamps every entry with its `dayFraction`
 * precisely so a recap could do this (journey.ts said so before any recap
 * existed).
 */
const PAGE_INK_STOPS: ReadonlyArray<readonly [number, readonly [number, number, number]]> = [
  [0.0, [174, 184, 216]],
  [0.22, [240, 203, 166]],
  [0.5, [240, 226, 198]],
  [0.82, [243, 198, 143]],
  [0.95, [217, 163, 160]],
  [1.0, [174, 184, 216]],
];

function pageInk(dayFraction: number): string {
  const f = Number.isFinite(dayFraction) ? Math.min(1, Math.max(0, dayFraction)) : 0.5;
  for (let i = 1; i < PAGE_INK_STOPS.length; i++) {
    const [f1, c1] = PAGE_INK_STOPS[i];
    if (f > f1) continue;
    const [f0, c0] = PAGE_INK_STOPS[i - 1];
    const t = f1 === f0 ? 0 : (f - f0) / (f1 - f0);
    const ch = (k: 0 | 1 | 2) => Math.round(c0[k] + (c1[k] - c0[k]) * t);
    return `rgb(${ch(0)}, ${ch(1)}, ${ch(2)})`;
  }
  return INK;
}

/** The row that hands the tunes back to the road. */
const WANDER_ROW_LABEL = 'Any tune, as we go';
const BOOK_HEADING = 'Which tune shall we walk to?';
const CASE_HEADING = 'Which instrument shall we play?';
/** The row that opens the MIDI file picker (task 177 piece 4's last slice). */
const IMPORT_SONG_LABEL = 'Import a song ♪';

/**
 * The page's second door: press today's road into a small painted card.
 * "To keep or to send" is the whole offer — a postcard is for a shelf as
 * often as for anyone else, and naming both keeps the row from reading as
 * a nudge to share. Worded here rather than arriving in `PageContent`
 * because the row exists only when a host wired a handler, which is a fact
 * about this HUD's wiring and not about the day the page describes.
 */
const POSTCARD_ROW_LABEL = 'Press a postcard, to keep or to send.';

/**
 * The face stack.
 *
 * Local families only, in the order a device is likeliest to have something
 * good: a book serif if there is one, then the platform serif, then whatever
 * `serif` resolves to. No webfont is fetched — see the file header.
 */
export const BOOK_FACE =
  "'Iowan Old Style', 'Palatino Linotype', Palatino, 'Book Antiqua', Georgia, serif";

/** Ink. Cream, the game's notation colour, at two strengths. */
const INK = '#f0e2c6';
// 0.72 for two waves of critique; both read the corner labels as
// low-contrast against bright ground. The wash behind them arrived in the
// same pass as this lift, so the softness the alpha was buying (labels that
// defer to the world) now comes from the wash's quiet instead.
const INK_SOFT = 'rgba(240, 226, 198, 0.84)';

/**
 * What sits behind a journal line.
 *
 * A soft radial smudge rather than a panel. The first version was a
 * rounded rectangle with a border and a backdrop blur, and against a bright
 * dawn sky it read as a grey dialog box dropped on top of a painting — the
 * one hard edge in a frame that has none.
 *
 * The radii are the whole trick and they are easy to get wrong: a
 * radial-gradient is *clipped* by its element, so an ellipse wider than the
 * box has its sides cut off at whatever opacity it had reached there, and
 * the result is a rectangle again. Just under half the width and half the
 * height put the transparent stop right on every edge, so there is nothing
 * to clip and no edge to see.
 *
 * What it is *made of* is the second half of the problem and it was wrong
 * for longer. It was a fixed rgba(28, 21, 26) — a neutral grey-purple, and
 * the only neutral grey in a game whose standing rule is that shadows are
 * never grey. Floating in a pink dusk sky it read as a smear on the lens.
 * So the wash now takes its hue from the sky the card is sitting in (see
 * `setTone`) and its peak alpha has come down from 0.55 to 0.34, with the
 * two-layer text shadow underneath doing more of the contrast work. The card
 * should read as the sky going quiet behind the words, not as a panel.
 */
function journalWash(
  r: number,
  g: number,
  b: number,
  atX = 50,
  radiusX = 49,
  alphaScale = 1,
): string {
  const stop = (alpha: number) =>
    `rgba(${r}, ${g}, ${b}, ${Math.min(0.68, alpha * alphaScale).toFixed(3)})`;
  // Peak 0.44: down from the original 0.55 (a panel), up from the 0.34
  // retreat — four waves running read the card as "unbacked hairline
  // italic that fails the moment the sky is light", judged on phones in
  // a bright room, which is exactly the case the shadow alone cannot
  // carry. Still radial, still sky-toned, still nothing to clip.
  // radiusX exists for the purse (wave 16): an ellipse spanning a box much
  // wider than its right-justified content reads as "a stray unlit quad"
  // floating beside the words — the backing must hug the thing it backs.
  return (
    `radial-gradient(${radiusX}% 50% at ${atX}% 50%, ${stop(0.44)} 0%, ${stop(0.26)} 46%, ${stop(0)} 100%)`
  );
}

/** Before the sky has said anything: a warm dusk, not a grey. */
const JOURNAL_WASH = journalWash(34, 22, 24);

// The purse's own wash: the coin mark + digits sit right-justified in a
// box sized for the longest possible readout, so the general trailing
// ellipse peaked in empty space — wave 16's mobile lens read it as "a
// soft grey elliptical smudge... a stray unlit quad" in three frames.
// Tighter and pushed to the content's end, it reads as the sky going
// quiet behind the numbers, which was always the design.
const CORNER_WASH_PURSE = journalWash(34, 22, 24, 78, 34);

/** The corners' text shadow: the journal's two-layer, not the old single. */
const CORNER_SHADOW = '0 1px 2px rgba(20, 14, 18, 0.85), 0 0 12px rgba(20, 14, 18, 0.7)';

/** The offer's words, short enough for half a phone's width. */
const OFFER_LABEL: Readonly<Record<FireOffer, string>> = { line: 'Find the tune', heart: 'Play by heart' };

export type HudMode = 'walking' | 'busking' | 'encounter' | 'resting';

export class Hud {
  private readonly root: HTMLDivElement;
  private readonly probe: HTMLDivElement;
  private readonly coinsBox: HTMLDivElement;
  private readonly coinsValue: HTMLSpanElement;
  private readonly instrumentBox: HTMLDivElement;
  private readonly songBox: HTMLDivElement;
  /** The solid page the case and the songbook are both read on (M11). */
  private readonly menuPage: MenuPage;
  private menu: 'case' | 'book' | null = null;
  private menuCb: ((open: boolean) => void) | null = null;
  private readonly journalBox: HTMLDivElement;
  private readonly journalLine: HTMLParagraphElement;
  private readonly pageBox: HTMLDivElement;
  /** The one button at the fire, at the foot of the screen (run 431). */
  private readonly campDoor: HTMLDivElement;
  /** The fire's offer, beside it (run 434). */
  private readonly campOffer: HTMLDivElement;
  private offered: FireOffer | null = null;
  private offerCb: ((offer: FireOffer) => void) | null = null;
  /** Moments on the page, oldest first: what goes when the screen is short. */
  private pageMoments: HTMLElement[] = [];
  private pageRest: HTMLElement | null = null;
  private pageShown = false;
  /** When the page went up (performance.now ms). See `isPageArriving`. */
  private pageShownAt = 0;
  /** Where the fire and the seated bard are on screen (task 290); the page keeps off them. */
  private pageAvoid: readonly ScreenPoint[] = [];
  /** The points the page was last laid out against, so a settling camera relays it only when they really move. */
  private pageAvoidUsed: readonly ScreenPoint[] = [];

  /**
   * The sound switch (M9). It hangs on the host rather than in `root`, above
   * the title card and the practice staff: there is no screen in this game on
   * which a parent may not want it quiet.
   */
  private readonly soundBox: HTMLElement;
  private soundCb: ((on: boolean) => void) | null = null;
  private soundOn = true;
  private practising = false;

  private chrome: HudChrome;
  private coins = -1;
  private mode: HudMode = 'walking';

  /** Everything the bard could take out, the one in hand included. */
  private caseEntries: CaseEntry[] = [];
  private heldId = '';
  private chosen: ((id: string) => void) | null = null;

  /** Every song the road could play, and which one is pinned (or null). */
  private songEntries: SongEntry[] = [];
  private pinnedSongId: string | null = null;
  private songChosen: ((id: string | null) => void) | null = null;
  private keepsakeCb: ((action: KeepsakeAction) => void) | null = null;
  private walkOnCb: (() => void) | null = null;
  private postcardCb: (() => void) | null = null;
  private otherPageCb: (() => void) | null = null;
  private freePlayCb: (() => void) | null = null;
  /**
   * What the free-play row says: "Make a song ♪", or "Practise this tune ♪"
   * while the pinned tune will open as practice (task 238). The host
   * decides via `freePlayRowLabel`; the HUD only shows it.
   */
  private freePlayLabel: string = MAKE_A_SONG_LABEL;
  private importMidiCb: (() => void) | null = null;
  private letGoCb: ((id: string) => void) | null = null;
  /** The Your songs row currently asking "let … go?", and when it asked (performance.now ms). */
  private letGoAsk: { id: string; at: number } | null = null;

  /** Seconds of brightness left on each piece. */
  private coinsAttention = 0;
  private readonly journal = new JournalSlot();
  /** Last sky colour the wash was built from, quantised. See `setTone`. */
  private toneKey = -1;

  private readonly onResize = () => this.resize();

  constructor(host: HTMLElement) {
    this.root = element('div', {
      position: 'fixed',
      inset: '0',
      // The tap surface is the whole window and belongs to the game. Chrome
      // that ate a tap would eat a note, which is the one thing this
      // interface must never do.
      pointerEvents: 'none',
      zIndex: '3',
      font: `400 16px/1.45 ${BOOK_FACE}`,
      color: INK,
      // A tap that lands on the HUD must not select the text under it.
      userSelect: 'none',
      WebkitUserSelect: 'none',
    });

    // A zero-sized probe whose padding is the safe-area insets. They cannot
    // be read from script any other way — `env()` only resolves in CSS.
    this.probe = element('div', {
      position: 'fixed',
      left: '0',
      top: '0',
      width: '0',
      height: '0',
      visibility: 'hidden',
      pointerEvents: 'none',
      paddingTop: 'env(safe-area-inset-top, 0px)',
      paddingRight: 'env(safe-area-inset-right, 0px)',
      paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      paddingLeft: 'env(safe-area-inset-left, 0px)',
    });
    this.root.appendChild(this.probe);

    // --- the purse ------------------------------------------------------
    this.coinsBox = element('div', {
      position: 'absolute',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: '7px',
      transition: 'opacity 900ms ease',
      textShadow: CORNER_SHADOW,
      background: CORNER_WASH_PURSE,
      // Weight, not size: wave 16 called the counter "thin cream with no
      // weight" — the one persistent stat should hold its line without
      // growing into a badge.
      fontWeight: '600',
    });
    this.coinsBox.appendChild(coinMark());
    this.coinsValue = element('span', { letterSpacing: '0.02em' });
    this.coinsValue.textContent = '0';
    this.coinsBox.appendChild(this.coinsValue);
    this.root.appendChild(this.coinsBox);

    // --- the case and the songbook ------------------------------------------
    //
    // Two marks in the bottom corners, each opening a page. They are not live
    // during a busk, where a swallowed tap is a missed note.
    this.menuPage = new MenuPage(this.root, () => this.closeMenu());
    const corner = (which: 'case' | 'book', mark: SVGSVGElement): HTMLDivElement => {
      const node = element('div', {
        position: 'absolute',
        zIndex: '2',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        transition: 'opacity 300ms ease',
        background: journalWash(44, 36, 48, 50, 50),
        touchAction: 'none',
      });
      node.appendChild(mark);
      node.setAttribute('aria-haspopup', 'dialog');
      node.setAttribute('aria-expanded', 'false');
      const toggle = () => (this.menu === which ? this.closeMenu() : this.openMenu(which));
      onPress(node, toggle);
      node.addEventListener('keydown', (event) => {
        if (event.key !== 'Tab' && this.menu === which) this.menuPage.focusFirst();
      });
      return node;
    };
    this.instrumentBox = corner('case', luteMark());
    this.songBox = corner('book', bookMark());
    this.songBox.setAttribute('aria-label', 'Songbook');
    this.root.append(this.instrumentBox, this.songBox);

    // --- the sound switch ---------------------------------------------------
    this.soundBox = element('div', {
      position: 'fixed',
      zIndex: '6',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      cursor: 'pointer',
      transition: 'opacity 300ms ease',
      background: journalWash(44, 36, 48, 50, 50),
      touchAction: 'none',
      userSelect: 'none',
      WebkitUserSelect: 'none',
      WebkitTapHighlightColor: 'transparent',
    });
    this.soundBox.setAttribute('role', 'switch');
    this.soundBox.setAttribute('aria-label', 'Sound');
    this.soundBox.tabIndex = 0;
    const flip = (event: Event) => {
      event.preventDefault();
      // Not a note: the road must not hear it.
      event.stopPropagation();
      this.setSoundOn(!this.soundOn);
      this.soundCb?.(this.soundOn);
    };
    this.soundBox.addEventListener('pointerdown', flip);
    this.soundBox.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') flip(event);
    });
    host.appendChild(this.soundBox);
    this.setSoundOn(true);

    // --- the journal ------------------------------------------------------
    this.journalBox = element('div', {
      position: 'absolute',
      display: 'flex',
      alignItems: 'center',
      boxSizing: 'border-box',
      justifyContent: 'center',
      background: JOURNAL_WASH,
      // A fraction of a degree off square, so the line sits on the page the
      // way handwriting does rather than the way a caption does.
      transform: 'rotate(-0.35deg)',
      opacity: '0',
      transition: 'opacity 700ms ease',
    });
    this.journalLine = element('p', {
      margin: '0',
      padding: '0 24px',
      fontStyle: 'italic',
      // 500, not the face's default 400: the mobile lens's exact word was
      // "hairline". A book serif's italic at 400 thins to threads at
      // phone sizes; one weight step keeps the voice and holds the stroke.
      fontWeight: '500',
      lineHeight: '1.5',
      textAlign: 'center',
      // Two shadows: a tight one for edge contrast and a wide soft one that
      // does the work when the line falls over a bright sky.
      textShadow: '0 1px 2px rgba(20, 14, 18, 0.85), 0 0 14px rgba(20, 14, 18, 0.7)',
    });
    this.journalBox.appendChild(this.journalLine);
    this.root.appendChild(this.journalBox);

    // --- tonight's page ---------------------------------------------------
    //
    // The campfire's read-back of the day (core/campfirePage.ts composes it;
    // this only sets it in type). A column above the instrument corner:
    // growing from the corner keeps it in the same family as the case and
    // the book — the HUD's one idiom, a corner opened. At 16:9 the fire and
    // the seated bard hold the frame's centre and right, so the left margin
    // is free; on a phone it is not, and `layoutPage` keeps the page off
    // them (task 290). Tap to fold it away.
    this.pageBox = element('div', {
      position: 'absolute',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'flex-end',
      boxSizing: 'border-box',
      padding: '14px 22px',
      opacity: '0',
      transition: 'opacity 700ms ease',
      pointerEvents: 'none',
      cursor: 'pointer',
    });
    this.pageBox.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      if (!this.isPageArriving) this.hidePage();
    });
    // Keyboard/screen-reader reach, task 195 piece 2d: the three door rows
    // inside the page (piece 2c) are Tab-reachable now, but there was still
    // no keyboard equivalent of tapping empty page background to fold it
    // away. Escape does that, whichever row (if any) currently has focus —
    // it bubbles up from any child to this same listener.
    this.pageBox.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' && event.key !== 'Esc') return;
      event.preventDefault();
      this.hidePage();
    });
    this.root.appendChild(this.pageBox);

    // The way on. A lit button and not another line of prose, where the thumb
    // already is. Beside it, unlit, the fire's one offer: the same size and
    // plainly there, but walking on stays the bright one.
    const door = (): HTMLDivElement =>
      element('div', {
        position: 'absolute',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '8px',
        boxSizing: 'border-box',
        borderRadius: '26px',
        boxShadow: '0 2px 14px rgba(20, 14, 18, 0.5)',
        fontSize: '17px',
        fontWeight: '600',
        opacity: '0',
        transition: 'opacity 500ms ease',
        pointerEvents: 'none',
        cursor: 'pointer',
      });
    this.campDoor = door();
    this.campDoor.style.background = 'rgba(243, 198, 143, 0.94)';
    this.campDoor.style.color = '#2b1c22';
    this.campOffer = door();
    this.campOffer.style.background = 'rgba(43, 28, 34, 0.92)';
    this.campOffer.style.border = '1.5px solid rgba(243, 198, 143, 0.8)';
    this.campOffer.style.color = INK;
    const takeWalkOn = () => {
      if (!this.pageShown || this.isPageArriving) return;
      this.hidePage();
      this.walkOnCb?.();
    };
    this.campDoor.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      takeWalkOn();
    });
    bindRowActivation(this.campDoor, false, takeWalkOn);
    const takeOffer = () => {
      if (!this.pageShown || this.isPageArriving || !this.offered) return;
      const offer = this.offered;
      this.hidePage();
      this.offerCb?.(offer);
    };
    this.campOffer.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      takeOffer();
    });
    bindRowActivation(this.campOffer, false, takeOffer);
    this.root.append(this.campOffer, this.campDoor);

    host.appendChild(this.root);

    this.chrome = hudChrome({ width: 0, height: 0 });
    this.resize();
    window.addEventListener('resize', this.onResize);
    window.addEventListener('orientationchange', this.onResize);
  }

  /** Today's takings. Fractional coins are the economy's business, not the player's. */
  setCoins(coins: number): void {
    const whole = Math.max(0, Math.floor(Number.isFinite(coins) ? coins : 0));
    if (whole === this.coins) return;
    this.coins = whole;
    this.coinsValue.textContent = String(whole);
    this.coinsAttention = ATTENTION_SEC;
  }

  setInstrument(name: string): void {
    this.instrumentBox.setAttribute('aria-label', `Instrument case, holding the ${name}`);
  }

  /**
   * What is in the case, and which one is in the bard's hands.
   *
   * With one instrument and nothing else to offer there is no case to open.
   */
  setCase(entries: readonly CaseEntry[], heldId: string): void {
    this.caseEntries = Array.isArray(entries)
      ? entries.filter((e) => e && typeof e.id === 'string' && typeof e.name === 'string')
      : [];
    this.heldId = typeof heldId === 'string' ? heldId : '';
    this.drawMenu();
    this.applyPickable();
  }

  /** Called with an instrument id when the player takes one out of the case. */
  onInstrumentChosen(handler: (id: string) => void): void {
    this.chosen = handler;
  }

  /**
   * The songbook, and which tune is pinned for the walk (null while
   * wandering). `freePlayLabel` names the ladder row (task 238); hosts that
   * omit it keep "Make a song ♪".
   */
  setSongbook(entries: readonly SongEntry[], pinnedId: string | null, freePlayLabel?: string): void {
    this.freePlayLabel =
      typeof freePlayLabel === 'string' && freePlayLabel !== '' ? freePlayLabel : MAKE_A_SONG_LABEL;
    this.songEntries = Array.isArray(entries)
      ? entries.filter((e) => e && typeof e.id === 'string' && typeof e.name === 'string')
      : [];
    this.pinnedSongId = typeof pinnedId === 'string' && pinnedId !== '' ? pinnedId : null;
    this.drawMenu();
    this.applyPickable();
  }

  /** Called with a song id when the player pins one, or null for wander. */
  onSongChosen(handler: (id: string | null) => void): void {
    this.songChosen = handler;
  }

  /**
   * Called when the player presses the journey into a keepsake file or
   * unfolds one back into the game. Registering the handler is also what
   * makes the endpaper rows appear at all — a book with nobody listening
   * offers no keepsake, so tests and any host that never wires it see the
   * songbook exactly as it always was.
   */
  onKeepsake(handler: (action: KeepsakeAction) => void): void {
    this.keepsakeCb = handler;
    this.applyPickable();
  }

  /**
   * Called when the player takes the page's walk-on door — the moonlit
   * road. Same contract as `onKeepsake`: registering the handler is what
   * makes the door render at all, so a host that never wires it (tests,
   * the proof sheets) sees the page exactly as it always was.
   */
  onWalkOn(handler: () => void): void {
    this.walkOnCb = handler;
  }

  /** Called when the player takes the fire's offer. No handler, no button. */
  onOffer(handler: (offer: FireOffer) => void): void {
    this.offerCb = handler;
  }

  /** The part of the screen clear of notches and gesture bars. */
  get safeBox(): HudBox {
    return this.chrome.safe;
  }

  /**
   * Called when the player presses tonight's road into a postcard. Same
   * contract again: no handler, no row. The postcard is a file operation
   * and belongs to whoever owns the canvas, so the HUD only ever offers it.
   */
  /**
   * Called when the player opens the other bookmark's page from tonight's
   * (task 157 piece 3). Same contract as the rows above: no handler, no
   * row — a single-bookmark bench never sees the offer.
   */
  onOtherPage(handler: () => void): void {
    this.otherPageCb = handler;
  }

  onPostcard(handler: () => void): void {
    this.postcardCb = handler;
  }

  /**
   * Called when the player opens the free-play staff from the songbook's
   * "Make a song" row (task 176 piece 4). Same no-handler-no-row contract
   * as the rows above — a host that never wires this (tests, the proof
   * sheets) sees the book exactly as it always was.
   */
  onFreePlay(handler: () => void): void {
    this.freePlayCb = handler;
  }

  /**
   * Called when the player opens the MIDI file picker from the songbook's
   * "Import a song" row (task 177, piece 4's last slice). Same
   * no-handler-no-row contract as `onFreePlay` — a host that never wires
   * this (tests, the proof sheets) sees the book exactly as it always was.
   */
  onImportMidi(handler: () => void): void {
    this.importMidiCb = handler;
  }

  /**
   * Called with a family tune's id once its row's "let … go?" has been
   * answered yes (task 247). Same no-handler-no-door contract: until a host
   * wires this, Your songs rows carry no × at all.
   */
  onLetGo(handler: (id: string) => void): void {
    this.letGoCb = handler;
  }

  /** Whether tonight's page is open. The stage re-opens it on a tap at the fire. */
  get isPageOpen(): boolean {
    return this.pageShown;
  }

  /**
   * True for the first moment the page is up. A thumb that was still playing
   * must not fold it, or walk on, before anybody has seen it.
   */
  get isPageArriving(): boolean {
    return this.pageShown && performance.now() - this.pageShownAt < PAGE_ARRIVING_MS;
  }

  /**
   * Open tonight's page — the campfire's read-back of the day. The rows
   * reveal one by one, the way a page is read aloud, and each moment is
   * inked in the light it happened under. A tap folds it away; `strikeCamp`
   * folds it away too, so it cannot outlive the fire.
   */
  showPage(page: PageContent): void {
    this.pageShown = true;
    this.pageShownAt = performance.now();
    this.pageBox.replaceChildren();
    // The purse is part of the evening; let it be seen.
    this.coinsAttention = ATTENTION_SEC * 2;

    // Behind the words, one soft dark shape. The radial wash the page used to
    // share with the journal faded to nothing at its ends, which is where the
    // first and last lines are. Blurred so it still has no edge.
    this.pageBox.appendChild(
      element('div', {
        position: 'absolute',
        inset: '2px -6px',
        background: 'rgba(30, 20, 28, 0.74)',
        filter: 'blur(14px)',
        pointerEvents: 'none',
      }),
    );

    const shadow = '0 1px 2px rgba(20, 14, 18, 0.85)';
    const rows: HTMLElement[] = [];
    const line = (text: string, style: Style): HTMLElement => {
      const row = element('div', { position: 'relative', textShadow: shadow, ...style });
      row.appendChild(document.createTextNode(text));
      rows.push(row);
      return row;
    };

    line(page.title, { fontSize: '1.2em', lineHeight: '1.3', color: INK });
    if (page.played) line(page.played, { marginTop: '6px', color: INK });

    this.pageMoments = page.moments.map((moment) => {
      const row = line(moment.text, {
        marginTop: '6px',
        fontStyle: 'italic',
        fontSize: '0.94em',
        color: pageInk(moment.dayFraction),
      });
      // A memento is the same row with a small thing pressed at its edge —
      // the page's own ink, a shade faded, the way a kept flower is. It says
      // nothing about how many there are because there is nothing to count:
      // no slot it fills, no set it belongs to, no page it is missing from.
      if (moment.kind === MEMENTO_KIND) {
        const mark = element('span', {
          marginRight: '0.5em',
          fontStyle: 'normal',
          fontSize: '0.85em',
          opacity: '0.85',
        });
        mark.textContent = MEMENTO_MARK;
        row.prepend(mark);
      }
      return row;
    });

    // Empty means the page carries no festival line at all — the other
    // bookmark's page (task 157) reads pages, never their progress.
    if (page.festival) {
      const festival = line(page.festival, { marginTop: '12px', color: INK });
      if (page.fires) festival.appendChild(fireRow(page.fires.lit, page.fires.total));
    }
    if (page.tomorrow) line(page.tomorrow, { marginTop: '8px', color: INK });
    if (page.invitation) line(page.invitation, { marginTop: '8px', fontStyle: 'italic', color: INK });
    this.pageRest = null;
    if (page.rest) this.pageRest = line(page.rest, { marginTop: '8px', fontSize: '0.94em', color: INK_SOFT });

    const door = page.walkOn && this.walkOnCb ? page.walkOn : '';
    this.campDoor.textContent = door;
    setDoor(this.campDoor, door !== '');
    this.offered = (this.offerCb && page.offer) || null;
    if (this.offered) {
      this.campOffer.replaceChildren(OFFER_LABEL[this.offered]);
      if (this.offered === 'line') this.campOffer.prepend(lineGlyph());
    }
    setDoor(this.campOffer, this.offered !== null);

    // The other door, and the only one that leaves the page standing: a
    // postcard is a souvenir of the evening, not a way out of it, and
    // folding the page to press one would read as though the offer had
    // ended the night. Soft ink rather than full — it sits a shade quieter
    // than the road on, because it is optional in a way the road is not.
    if (this.postcardCb && page.festival) {
      const press = element('div', {
        position: 'relative',
        padding: '12px 0 2px',
        fontStyle: 'italic',
        fontSize: '0.9em',
        lineHeight: '1.45',
        color: INK_SOFT,
        textShadow: shadow,
        cursor: 'pointer',
      });
      press.textContent = POSTCARD_ROW_LABEL;
      const pressPostcard = () => this.postcardCb?.();
      press.addEventListener('pointerdown', (event) => {
        event.preventDefault();
        event.stopPropagation();
        pressPostcard();
      });
      bindRowActivation(press, true, pressPostcard);
      rows.push(press);
    }

    // The other bookmark's page (task 157): the quietest row of all, and
    // only on TONIGHT's page — a festival line is the tell that this page
    // is the fire's own, so the doors never recurse onto the sibling's
    // page. Reading it replaces the sheet; folding returns to the fire.
    if (this.otherPageCb && page.festival) {
      const other = element('div', {
        position: 'relative',
        padding: '12px 0 2px',
        fontStyle: 'italic',
        fontSize: '0.85em',
        lineHeight: '1.45',
        color: INK_SOFT,
        textShadow: shadow,
        cursor: 'pointer',
      });
      other.textContent = "Turn to the other bookmark's page.";
      const turnToOther = () => this.otherPageCb?.();
      other.addEventListener('pointerdown', (event) => {
        event.preventDefault();
        event.stopPropagation();
        turnToOther();
      });
      bindRowActivation(other, true, turnToOther);
      rows.push(other);
    }

    for (const [i, row] of rows.entries()) {
      row.style.opacity = '0';
      row.style.transition = 'opacity 500ms ease';
      row.style.transitionDelay = `${150 + i * 140}ms`;
      this.pageBox.appendChild(row);
    }

    this.layoutPage();
    this.pageBox.style.opacity = '1';
    this.pageBox.style.pointerEvents = 'auto';
    // Two frames, so the rows' transitions start from their styled zero
    // rather than being collapsed into the same style flush.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        for (const row of rows) row.style.opacity = '1';
      }),
    );
  }

  /** Somebody flipped the sound switch. */
  onSoundSwitch(cb: (on: boolean) => void): void {
    this.soundCb = cb;
  }

  /** The practice staff is up: the switch steps off its lowest note. */
  setPractising(on: boolean): void {
    this.practising = on;
    this.placeSound();
  }

  private placeSound(): void {
    place(this.soundBox, this.practising ? practiceSoundBox(this.chrome) : this.chrome.sound);
  }

  /** Draw the switch. Off is brighter than on: silence should explain itself. */
  setSoundOn(on: boolean): void {
    this.soundOn = on;
    this.soundBox.replaceChildren(soundMark(on));
    this.soundBox.setAttribute('aria-checked', String(on));
    this.soundBox.style.opacity = on ? '0.55' : '1';
  }

  /** Open the songbook as if its corner had been tapped. For the title card's second door. */
  openBook(): void {
    this.openMenu('book');
  }

  /** A page is up, and the road should hold still for it. */
  get isMenuOpen(): boolean {
    return this.menu !== null;
  }

  /** Called when a page goes up and when it is put away. */
  onMenu(handler: (open: boolean) => void): void {
    this.menuCb = handler;
  }

  /**
   * A quiet sheet in the title card's family: a veil, a heading, optional
   * body lines, and doors. Tap on the veil (outside any door) dismisses.
   * Serves the post-festival choice and Book Two's invitation — the two
   * moments the game asks a question instead of taking a tap.
   */
  showSheet(options: {
    title: string;
    glyph?: string;
    lines?: readonly string[];
    doors?: ReadonlyArray<{ label: string; onPick?: () => void }>;
  }): void {
    const veil = element('div', {
      position: 'fixed',
      inset: '0',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '8px',
      background:
        'radial-gradient(120% 90% at 50% 40%, rgba(26, 22, 33, 0.62) 0%, rgba(26, 22, 33, 0.88) 100%)',
      pointerEvents: 'auto',
      cursor: 'pointer',
      opacity: '0',
      transition: 'opacity 500ms ease',
      zIndex: '4',
      font: `400 17px/1.55 ${BOOK_FACE}`,
      textAlign: 'center',
      padding: '0 24px',
    });
    const shadow = '0 1px 2px rgba(20, 14, 18, 0.85), 0 0 14px rgba(20, 14, 18, 0.7)';
    const dismiss = () => {
      if (this.dismissSheet === dismiss) this.dismissSheet = null;
      veil.style.opacity = '0';
      veil.style.pointerEvents = 'none';
      window.setTimeout(() => veil.remove(), 600);
    };
    this.dismissSheet = dismiss;
    veil.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      dismiss();
    });

    // Keyboard/screen-reader reach, task 195 piece 2d: a door row (below)
    // already answers Enter/Space once it exists, but a sheet with NO doors
    // at all (Book Two's invitation) leaves a keyboard user nothing to land
    // on. Escape dismisses either way — the keyboard equivalent of the
    // pointerdown handler above, which already treats any tap on the veil
    // as "leave" — and when there are no doors the veil itself becomes the
    // one focusable thing, taking Enter/Space too, so it reads and behaves
    // like the door a mouse user taps on bare background.
    const hasDoors = (options.doors?.length ?? 0) > 0;
    veil.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' || event.key === 'Esc') {
        event.preventDefault();
        dismiss();
        return;
      }
      if (!hasDoors && (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar')) {
        event.preventDefault();
        dismiss();
      }
    });
    if (!hasDoors) {
      veil.setAttribute('role', 'button');
      veil.tabIndex = 0;
      veil.setAttribute('aria-label', `${options.title}. Press Enter to continue.`);
    }

    const rows: HTMLElement[] = [];
    const title = element('div', { fontSize: '24px', color: INK, textShadow: shadow });
    title.textContent = options.title;
    rows.push(title);
    if (options.glyph) {
      const glyph = element('div', { fontSize: '64px', color: INK, textShadow: shadow, margin: '6px 0' });
      glyph.textContent = options.glyph;
      rows.push(glyph);
    }
    for (const text of options.lines ?? []) {
      const line = element('div', {
        fontStyle: 'italic',
        color: INK_SOFT,
        textShadow: shadow,
        maxWidth: '560px',
      });
      line.textContent = text;
      rows.push(line);
    }
    for (const [i, door] of (options.doors ?? []).entries()) {
      const row = element('div', {
        fontStyle: 'italic',
        fontSize: i === 0 ? '20px' : '16px',
        color: i === 0 ? INK : INK_SOFT,
        textShadow: shadow,
        padding: '12px 26px',
        cursor: 'pointer',
        marginTop: i === 0 ? '18px' : '0',
      });
      row.textContent = door.label;
      const pick = () => {
        dismiss();
        door.onPick?.();
      };
      row.addEventListener('pointerdown', (event) => {
        event.preventDefault();
        event.stopPropagation();
        pick();
      });
      bindRowActivation(row, true, pick);
      rows.push(row);
    }

    for (const [i, row] of rows.entries()) {
      row.style.opacity = '0';
      row.style.transition = 'opacity 700ms ease';
      row.style.transitionDelay = `${180 + i * 220}ms`;
      veil.appendChild(row);
    }
    this.root.appendChild(veil);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        veil.style.opacity = '1';
        for (const row of rows) row.style.opacity = '1';
        if (!hasDoors) veil.focus();
      }),
    );
  }

  /**
   * The title card (DESIGN.md, "A small title card"): one warm sheet for a
   * returning player — continue with a tap anywhere, or step into the
   * songbook. A brand-new player never sees it, and the game is loading
   * and live underneath it the whole time, so playable-in-five-seconds
   * holds either way: the card costs exactly one tap.
   */
  showTitleCard(
    onSongbook: () => void,
    /**
     * The other bench cushion (task 157): a third, quietest door that
     * switches bookmarks. Label is the card's business only — the ethics
     * rule is pages-not-progress, so it never says anything about how far
     * either bookmark has walked.
     */
    bookmarkDoor?: { label: string; open: () => void },
    /** True when THIS bookmark has never walked — the card greets a fresh page. */
    fresh = false,
    /**
     * The hand-picked quality toggle (task 192 piece 2, mobile-friendly.md
     * recommendation 6): a device-level door, not a bookmark one, so it
     * shows every time regardless of `fresh`. One tap cycles Auto → Low →
     * Medium → High → Auto and reloads — the only way a boot-time tier
     * decision can actually be re-applied — so a playtest iPad can walk
     * this door until the picture looks right, with no dev tools.
     */
    qualityDoor?: { label: string; cycle: () => void },
  ): void {
    const veil = element('div', {
      position: 'fixed',
      inset: '0',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '10px',
      // The game's own dark plum, deep enough to read as a book cover but
      // thin enough that the dawn road glows through — the card should
      // feel like a bookmark lifted, not a menu.
      background:
        'radial-gradient(120% 90% at 50% 40%, rgba(26, 22, 33, 0.62) 0%, rgba(26, 22, 33, 0.88) 100%)',
      pointerEvents: 'auto',
      cursor: 'pointer',
      opacity: '0',
      transition: 'opacity 600ms ease',
      zIndex: '4',
      font: `400 17px/1.5 ${BOOK_FACE}`,
      textAlign: 'center',
    });

    const shadow = '0 1px 2px rgba(20, 14, 18, 0.85), 0 0 14px rgba(20, 14, 18, 0.7)';
    const rows: HTMLElement[] = [];

    const title = element('div', {
      fontSize: '34px',
      letterSpacing: '0.04em',
      color: INK,
      textShadow: shadow,
    });
    title.textContent = 'The Wandering Bard';
    rows.push(title);

    const sub = element('div', {
      fontStyle: 'italic',
      color: INK_SOFT,
      textShadow: shadow,
      marginBottom: '26px',
    });
    sub.textContent = fresh ? 'A fresh page on the same bench.' : 'The road kept your place.';
    rows.push(sub);

    const doorStyle = {
      fontStyle: 'italic',
      color: INK,
      textShadow: shadow,
      padding: '12px 26px',
      cursor: 'pointer',
    } as const;

    const go = element('div', { ...doorStyle, fontSize: '21px' });
    go.textContent = fresh ? 'Begin the walk' : 'Continue the journey';
    rows.push(go);

    const book = element('div', { ...doorStyle, fontSize: '16px', color: INK_SOFT });
    book.textContent = 'The songbook';
    rows.push(book);

    // The quietest door, last: the other bookmark. It reads a step
    // smaller and softer than the songbook because it is the door taken
    // least often — but it must exist HERE, because a fresh second
    // bookmark has no other surface at all.
    const bookmark = bookmarkDoor
      ? element('div', { ...doorStyle, fontSize: '14px', color: INK_SOFT })
      : null;
    if (bookmark && bookmarkDoor) {
      bookmark.textContent = bookmarkDoor.label;
      rows.push(bookmark);
    }

    // Quieter still: a picture-quality toggle is a settings knob, not a
    // door into the world, and reads that way — smallest text on the card.
    const quality = qualityDoor
      ? element('div', { ...doorStyle, fontSize: '13px', color: INK_SOFT, opacity: '0.85' })
      : null;
    if (quality && qualityDoor) {
      quality.textContent = qualityDoor.label;
      rows.push(quality);
    }

    const dismiss = () => {
      veil.style.opacity = '0';
      veil.style.pointerEvents = 'none';
      window.setTimeout(() => veil.remove(), 700);
    };
    // The whole sheet is the default door — one tap, anywhere.
    veil.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      dismiss();
    });
    book.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      event.stopPropagation();
      dismiss();
      onSongbook();
    });
    if (bookmark && bookmarkDoor) {
      bookmark.addEventListener('pointerdown', (event) => {
        event.preventDefault();
        event.stopPropagation();
        // No dismiss: the switch reloads the page, and a veil that
        // lifted first would flash the wrong bookmark's road.
        bookmarkDoor.open();
      });
    }
    if (quality && qualityDoor) {
      quality.addEventListener('pointerdown', (event) => {
        event.preventDefault();
        event.stopPropagation();
        // No dismiss, same reasoning as the bookmark door: the new tier
        // only takes hold on the reload cycling triggers.
        qualityDoor.cycle();
      });
    }

    // Keyboard/screen-reader reach (task 195 piece 2b): the same
    // role="button"/tabIndex/keydown treatment piece 1 gave the two
    // corners and piece 2a gave the case/book rows, reused as-is —
    // every door here is interactive for as long as the card exists at
    // all, so `initiallyOpen` (bindRowActivation's own name for "start
    // tabbable") is always `true`, unlike a case/book row's stack-tied
    // state.
    bindRowActivation(go, true, () => dismiss());
    bindRowActivation(book, true, () => {
      dismiss();
      onSongbook();
    });
    if (bookmark && bookmarkDoor) {
      bindRowActivation(bookmark, true, () => bookmarkDoor.open());
    }
    if (quality && qualityDoor) {
      bindRowActivation(quality, true, () => qualityDoor.cycle());
    }

    for (const [i, row] of rows.entries()) {
      row.style.opacity = '0';
      row.style.transition = 'opacity 800ms ease';
      row.style.transitionDelay = `${200 + i * 260}ms`;
      veil.appendChild(row);
    }
    this.root.appendChild(veil);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        veil.style.opacity = '1';
        for (const row of rows) row.style.opacity = '1';
      }),
    );
  }

  /** Puts away the sheet that is up, if one is. */
  private dismissSheet: (() => void) | null = null;

  /**
   * Close whatever is open on top, one thing per call; false when nothing is.
   * The phone's back button (M6). The title card does not count: it is the
   * front door, and back from there leaves.
   */
  closeTop(): boolean {
    if (this.dismissSheet) this.dismissSheet();
    else if (this.menu) this.closeMenu();
    else if (this.pageShown) this.hidePage();
    else return false;
    return true;
  }

  /** Fold tonight's page away. */
  hidePage(): void {
    if (!this.pageShown) return;
    this.pageShown = false;
    this.pageBox.style.opacity = '0';
    this.pageBox.style.pointerEvents = 'none';
    setDoor(this.campDoor, false);
    setDoor(this.campOffer, false);
    // The door rows (walkOn/postcard/other-bookmark) were built with
    // `tabIndex` 0 by `bindRowActivation` when the page opened, and nothing
    // removes them from the DOM until the next `showPage` call — without
    // this, a folded (invisible, unpickable) page would still catch Tab,
    // the same trap `setCaseOpen`/`setBookOpen` already guard against.
    for (const row of Array.from(this.pageBox.children)) {
      if ((row as HTMLElement).getAttribute('role') === 'button') (row as HTMLElement).tabIndex = -1;
    }
  }

  /**
   * Above the instrument corner, flush with its left edge (minus the pad,
   * so the type aligns with the corner's own), growing upward — unless that
   * would lay it over the fire or the seated bard, which on a phone it did
   * (task 290): then `tonightsPageBox` narrows it or lifts it above the
   * fire. The height it is placed by is measured at the usual width.
   */
  private layoutPage(): void {
    const width = window.innerWidth || 0;
    const height = window.innerHeight || 0;
    // 17 even on a phone: this is the one thing in the game meant to be read
    // sitting still, and often aloud.
    this.pageBox.style.fontSize = `${this.chrome.compact ? 17 : 18}px`;
    this.pageBox.style.lineHeight = '1.35';
    place(this.campDoor, campDoorBox(this.chrome, this.offered !== null));
    place(this.campOffer, campOfferBox(this.chrome));
    const rest = this.pageRest ? [this.pageRest] : [];
    for (const row of [...this.pageMoments, ...rest]) row.style.display = '';
    this.pageBox.style.width = `${Math.min(PAGE_MAX_WIDTH, 0.52 * width)}px`;
    const contentHeight = this.pageShown ? this.pageBox.offsetHeight : 0;
    const placed = tonightsPageBox(this.chrome, width, height, contentHeight, this.pageAvoid);
    this.pageBox.style.left = `${placed.left}px`;
    this.pageBox.style.bottom = `${placed.bottom}px`;
    this.pageBox.style.width = `${placed.width}px`;
    // Too long for this screen: the older moments give way first, then the
    // type drops a step, then the last moment goes. Never what was played,
    // the festival or tomorrow's road.
    if (this.pageShown) {
      const fits = () => this.pageBox.offsetHeight <= placed.maxHeight;
      const hide = (row: HTMLElement) => {
        if (!fits()) row.style.display = 'none';
      };
      this.pageMoments.slice(0, -1).forEach(hide);
      if (!fits()) this.pageBox.style.fontSize = '15px';
      [...this.pageMoments.slice(-1), ...rest].forEach(hide);
    }
    this.pageAvoidUsed = this.pageAvoid;
  }

  /**
   * Tell the page where the fire and the bard are on screen (task 290). The
   * stage calls this every resting frame; the page is relaid only when it is
   * up and a point has moved more than a few pixels since it was placed.
   */
  setPageAvoid(points: readonly ScreenPoint[]): void {
    this.pageAvoid = points;
    if (!this.pageShown) return;
    const used = this.pageAvoidUsed;
    const moved =
      used.length !== points.length ||
      points.some((p, i) => Math.abs(p.x - used[i].x) > 12 || Math.abs(p.y - used[i].y) > 12);
    if (moved) this.layoutPage();
  }

  /**
   * Put a line in the journal.
   *
   * The line is written by whoever knows what happened —
   * `describeIdleYield`, `performanceSummary`, an encounter's own text. This
   * class never composes prose; a UI layer that starts writing sentences is
   * a UI layer that will eventually disagree with the game about what
   * occurred.
   *
   * `holdSec` is a floor: a long line stays up long enough to read while
   * tapping (task 285). Returns the hold actually used (0 if nothing was
   * said), so a caller timing something to follow the line can follow it.
   */
  say(line: string, holdSec = DEFAULT_HOLD_SEC): number {
    if (typeof line !== 'string' || line === '') return 0;
    const hold = this.journal.say(holdSec, line);
    this.showJournalLine(line);
    return hold;
  }

  /**
   * Put a line in the journal *after* the one that is up (task 279): shown
   * now if the card is down, otherwise when the current line's hold runs
   * out. A later `say` that replaces the current line leaves it waiting
   * rather than lost. One waiting slot, not a queue (see `JournalSlot`).
   */
  sayAfter(line: string, holdSec = DEFAULT_HOLD_SEC): void {
    if (typeof line !== 'string' || line === '') return;
    this.applyJournal(this.journal.sayAfter(line, holdSec));
  }

  /** Seconds the journal's current line has left (0 when the card is down). */
  get journalHoldLeft(): number {
    return this.journal.holdLeft;
  }

  /** True while a `sayAfter` line is waiting behind the current one. */
  get hasWaitingLine(): boolean {
    return this.journal.pending !== null;
  }

  private showJournalLine(line: string): void {
    this.journalLine.textContent = line;
    this.journalBox.style.opacity = '1';
  }

  private applyJournal(change: JournalChange): void {
    if (!change) return;
    if (change.kind === 'show') this.showJournalLine(change.line);
    else this.journalBox.style.opacity = '0';
  }

  /**
   * Tell the card what colour the sky is.
   *
   * Takes the world's current horizon colour, in 0..1 channels, and darkens
   * it hard to make the wash. Darkening rather than tinting a fixed grey:
   * the card has to read as *this* sky at a lower brightness, so at dusk it
   * is a deep plum and at noon a cool slate, and it never becomes the one
   * neutral in the frame.
   *
   * The string is only rebuilt when the colour has actually moved a step,
   * because assigning `style.background` is a style recalculation and the
   * sky moves by a hundredth of a channel per frame.
   */
  setTone(r: number, g: number, b: number): void {
    const quantise = (v: number) => Math.max(0, Math.min(60, Math.round(v * 60)));
    const key = (quantise(r) << 16) | (quantise(g) << 8) | quantise(b);
    if (key === this.toneKey) return;
    this.toneKey = key;
    // The scrim ruling (run 127), settling four waves of the same mobile
    // verdict — "contrast is a lottery decided by time of day". The
    // no-panel idiom STANDS; what changes is that the wash now enforces
    // its own premise: "the sky going quiet behind the words" means a
    // BRIGHT sky must go quieter. Peak alpha scales with the sky's own
    // luma — up to ~1.45x (0.44 → 0.64) under a noon-white sky, exactly
    // 1x at the dusk/night tones every previous calibration was judged
    // against, so the hours that already read keep their tuning to the
    // byte. Contrast stops being a lottery without a single hard edge.
    const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const alphaScale = 1 + 0.45 * Math.max(0, Math.min(1, (luma - 0.25) / 0.5));
    const wr = quantise(r) + 8;
    const wg = quantise(g) + 6;
    const wb = quantise(b) + 8;
    const wash = journalWash(wr, wg, wb, 50, 49, alphaScale);
    this.journalBox.style.background = wash;
    // The purse follows the same sky.
    // The purse keeps its own tighter ellipse (run 117 — this line used to
    // clobber it with the generic trailing wash on the first sky change).
    this.coinsBox.style.background = journalWash(wr, wg, wb, 78, 34, alphaScale);
  }

  /** Take the card down early, when the moment it described has passed. */
  clearSay(): void {
    this.journal.clear();
    this.journalBox.style.opacity = '0';
  }

  /**
   * What the player is doing.
   *
   * Busking is the one mode that gets its own treatment: the corners go all
   * the way down, because during a busk the player is reading notation in
   * the world and a number in the corner is a second thing to look at.
   */
  setMode(mode: HudMode): void {
    if (mode === this.mode) return;
    this.mode = mode;
    // Whatever else changes, the case shuts. Starting a tune with the case
    // open would leave a column of names over the road for as long as the
    // timer had left, and it is the wrong moment to be choosing anyway.
    this.closeMenu();
    this.applyPickable();
    this.applyOpacity();
  }

  update(dt: number): void {
    const step = Number.isFinite(dt) && dt > 0 ? dt : 0;
    const before = this.coinsAttention > 0;
    this.coinsAttention = Math.max(0, this.coinsAttention - step);
    if (before) this.applyOpacity();

    this.applyJournal(this.journal.tick(step));
  }

  /** Re-measure and re-place. Cheap enough to call on every resize event. */
  resize(): void {
    const insets = this.readInsets();
    const width = window.innerWidth || 0;
    const height = window.innerHeight || 0;
    this.chrome = hudChrome({ width, height, insets });

    place(this.coinsBox, this.chrome.coins);
    place(this.instrumentBox, this.chrome.instrument);
    place(this.songBox, this.chrome.song);
    this.placeSound();
    place(this.journalBox, this.chrome.journal);

    const scale = this.chrome.compact ? 0.88 : 1;
    this.coinsBox.style.fontSize = `${Math.round(20 * scale)}px`;
    // The caption shrinks less than the chrome: corners can afford 0.88,
    // but the one line of prose the game speaks is read at arm's length.
    this.journalLine.style.fontSize = `${Math.round(17 * (this.chrome.compact ? 0.94 : 1))}px`;
    this.menuPage.layout(this.chrome);
    this.layoutPage();
    this.applyOpacity();
  }

  dispose(): void {
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('orientationchange', this.onResize);
    this.root.remove();
    this.soundBox.remove();
  }

  /** What the open case lists: every instrument in it, the one in hand marked. */
  private caseMenu(): HTMLElement[] {
    const rows = this.caseEntries.map((entry) => {
      const row = menuRow(entry.name, { now: entry.id === this.heldId });
      onPress(row, () => {
        this.closeMenu();
        if (entry.id !== this.heldId) this.chosen?.(entry.id);
      });
      return row;
    });
    // The case's lining: pressing the whole journey into a keepsake file and
    // unfolding one again. The bard's own luggage is where a family keeps the
    // things it cannot lose.
    if (this.keepsakeCb) {
      for (const [action, label] of [
        ['save', 'Press a keepsake'],
        ['restore', 'Unfold a keepsake'],
      ] as const) {
        const row = menuRow(label, { soft: true });
        onPress(row, () => {
          this.closeMenu();
          this.keepsakeCb?.(action);
        });
        rows.push(row);
      }
    }
    return rows;
  }

  /** The page is only ever drawn while it is up. */
  private drawMenu(fresh = false): void {
    if (!this.menu) return;
    const book = this.menu === 'book';
    this.menuPage.show(
      {
        heading: book ? BOOK_HEADING : CASE_HEADING,
        side: book ? 'right' : 'left',
        rows: book ? this.bookMenu() : this.caseMenu(),
      },
      this.chrome,
      fresh,
    );
  }

  private openMenu(which: 'case' | 'book'): void {
    if (which === 'book' ? !this.bookPickable() : !this.pickable()) return;
    const already = this.menu !== null;
    this.menu = which;
    this.letGoAsk = null;
    this.drawMenu(true);
    this.showMenuState();
    if (!already) this.menuCb?.(true);
  }

  private closeMenu(): void {
    if (!this.menu) return;
    const corner = this.menu === 'book' ? this.songBox : this.instrumentBox;
    const hadFocus = this.menuPage.hasFocus;
    this.menu = null;
    // A question left open when the book folds is a keep.
    this.letGoAsk = null;
    this.menuPage.hide();
    this.showMenuState();
    if (hadFocus) corner.focus({ preventScroll: true });
    this.menuCb?.(false);
  }

  private showMenuState(): void {
    this.instrumentBox.setAttribute('aria-expanded', String(this.menu === 'case'));
    this.songBox.setAttribute('aria-expanded', String(this.menu === 'book'));
    this.applyOpacity();
  }

  /**
   * Whether there is a case to open just now. Never for one instrument alone:
   * a new player gets no mark that leads to a page with one thing on it.
   */
  private pickable(): boolean {
    if (this.caseEntries.length < 2 && !this.keepsakeCb) return false;
    return this.mode === 'walking' || this.mode === 'resting';
  }

  /** The same moments for the book, and always then: there is always a tune to choose. */
  private bookPickable(): boolean {
    return this.songEntries.length > 0 && (this.mode === 'walking' || this.mode === 'resting');
  }

  private applyPickable(): void {
    for (const [node, live] of [
      [this.instrumentBox, this.pickable()],
      [this.songBox, this.bookPickable()],
    ] as const) {
      node.style.pointerEvents = live ? 'auto' : 'none';
      node.style.cursor = live ? 'pointer' : 'default';
      node.tabIndex = live ? 0 : -1;
      node.setAttribute('aria-disabled', String(!live));
    }
    this.applyOpacity();
  }

  /**
   * What the open book lists: the road's own choice, then every song in its
   * place with the one being learnt marked, then the doors to the free-play
   * staff and the file picker. While a pinned tune can be practised, that door
   * comes up under the first row (task 239, `orderBookRows`).
   */
  private bookMenu(): HTMLElement[] {
    const wander = menuRow(WANDER_ROW_LABEL, { now: this.pinnedSongId === null });
    onPress(wander, () => this.takeSong(null));
    const door = (label: string, act: (() => void) | null): HTMLElement | null => {
      if (!act) return null;
      // Practising the tune in hand is the reading itself, so it is not the quiet kind.
      const row = menuRow(label, { soft: label !== PRACTISE_LABEL });
      onPress(row, () => {
        this.closeMenu();
        act();
      });
      return row;
    };
    return orderBookRows<HTMLElement>(
      wander,
      this.songEntries.map((entry) => this.songRow(entry)),
      door(this.freePlayLabel, this.freePlayCb),
      door(IMPORT_SONG_LABEL, this.importMidiCb),
      this.pinnedSongId !== null && this.freePlayLabel === PRACTISE_LABEL,
    );
  }

  private takeSong(id: string | null): void {
    this.closeMenu();
    if (id !== this.pinnedSongId) this.songChosen?.(id);
  }

  private songRow(entry: SongEntry): HTMLElement {
    if (entry.heading) return menuHeading(entry.name);
    // A family tune asking "let … go?" (task 247): the same row, in place, so
    // nothing a finger is aimed at moves. Only the title may shorten. The yes
    // waits at the far edge and only counts once the question has stood for
    // `LET_GO_ARM_MS`, so a double tap on the × cannot answer itself. Anywhere
    // else on the row is a keep, and so is the book folding.
    const ask = this.letGoAsk;
    if (ask && entry.letGo && entry.id === ask.id && this.letGoCb) {
      const row = menuRow('');
      row.setAttribute('aria-label', `Keep ${entry.name}`);
      const [before, after] = letGoQuestion('\u0000').split('\u0000');
      const fixed = (text: string) => {
        const span = menuWords(text);
        Object.assign(span.style, { flex: '0 0 auto', whiteSpace: 'pre' });
        return span;
      };
      const yes = rowButton(LET_GO_YES_LABEL, `Yes, let ${entry.name} go`, () => {
        if (!letGoArmed(ask.at, performance.now())) return;
        this.letGoAsk = null;
        this.letGoCb?.(entry.id);
      });
      row.append(fixed(before), menuWords(entry.name), fixed(after), yes);
      onPress(row, () => {
        this.letGoAsk = null;
        this.drawMenu();
      });
      return row;
    }

    const row = menuRow(entry.name, { now: entry.id === this.pinnedSongId });
    row.setAttribute('aria-label', entry.keyName ? `${entry.name}, in ${entry.keyName}` : entry.name);
    const after = (text: string) => {
      const span = element('span', { flex: '0 0 auto', marginLeft: '8px', fontSize: '15px', color: PAGE_INK_SOFT });
      span.textContent = text;
      row.appendChild(span);
    };
    // The key, pencilled after a Book Two title, and never the part cut off.
    if (entry.keyName) after(`in ${entry.keyName}`);
    // A page wears where it has been carried (task 154): a scribe's mark after
    // the title. No count and no badge; missing it loses nothing.
    const wear = entry.wear ?? 0;
    if (wear >= 2) after(wear >= 3 ? '❧' : '·');
    if (entry.letGo && this.letGoCb) {
      row.appendChild(
        rowButton('×', `Let ${entry.name} go`, () => {
          this.letGoAsk = { id: entry.id, at: performance.now() };
          this.drawMenu();
        }),
      );
    }
    onPress(row, () => this.takeSong(entry.id));
    return row;
  }

  private applyOpacity(): void {
    // During a busk the corners get out of the way entirely but do not
    // vanish: a player checking their takings mid-tune should not have to
    // wonder whether the game has stopped keeping count.
    const floor = this.mode === 'busking' ? IDLE_OPACITY * 0.5 : IDLE_OPACITY;
    this.coinsBox.style.opacity = String(this.coinsAttention > 0 ? 1 : floor);
    // A mark that opens nothing just now is not drawn at all.
    this.instrumentBox.style.opacity = !this.pickable() ? '0' : this.menu === 'case' ? '1' : '0.7';
    this.songBox.style.opacity = !this.bookPickable() ? '0' : this.menu === 'book' ? '1' : '0.7';
  }

  private readInsets(): Partial<SafeAreaInsets> {
    try {
      const style = window.getComputedStyle(this.probe);
      return {
        top: parseFloat(style.paddingTop) || 0,
        right: parseFloat(style.paddingRight) || 0,
        bottom: parseFloat(style.paddingBottom) || 0,
        left: parseFloat(style.paddingLeft) || 0,
      };
    } catch {
      // A detached or display:none probe measures as zero, which is exactly
      // what a browser with no safe area reports anyway.
      return {};
    }
  }
}

/**
 * The coin.
 *
 * Drawn as a path with none of its arcs quite matching, so it reads as
 * something inked by hand in a margin rather than as an icon. Inline SVG
 * rather than a glyph because there is no font here to take one from.
 */
function coinMark(): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 22 22');
  svg.setAttribute('width', '18');
  svg.setAttribute('height', '18');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.flex = '0 0 auto';
  svg.style.opacity = '0.9';

  const rim = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  // Four asymmetric arcs. A perfect circle here is instantly a UI icon.
  rim.setAttribute(
    'd',
    'M11 2.2 C15.6 2.1 19.9 5.9 19.8 11.2 C19.7 16.1 15.9 19.9 10.8 19.8 C6.1 19.7 2.2 15.8 2.3 10.9 C2.4 6.2 6.3 2.3 11 2.2 Z',
  );
  rim.setAttribute('fill', 'none');
  rim.setAttribute('stroke', '#e6c98a');
  rim.setAttribute('stroke-width', '1.7');
  rim.setAttribute('stroke-linecap', 'round');

  const face = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  face.setAttribute('d', 'M8.4 11.4 C9.6 8.6 12.6 8.4 13.8 10.6 C12.9 13.6 9.6 13.9 8.4 11.4 Z');
  face.setAttribute('fill', '#e6c98a');
  face.setAttribute('opacity', '0.75');

  svg.appendChild(rim);
  svg.appendChild(face);
  return svg;
}

/**
 * A small horn with the sound coming out of it, or a cross where the sound was.
 * The one mark here that is a plain icon on purpose: it has to be known at a
 * glance by somebody who has never read a word of this game.
 */
function soundMark(on: boolean): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '24');
  svg.setAttribute('height', '24');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.pointerEvents = 'none';
  const horn = document.createElementNS(ns, 'path');
  horn.setAttribute('d', 'M3.2 9.4 L6.9 9.2 L11.8 5 L12 19.1 L7 14.9 L3 14.7 Z');
  horn.setAttribute('fill', '#f0e2c6');
  const air = document.createElementNS(ns, 'path');
  air.setAttribute(
    'd',
    on
      ? 'M15 9 C16.5 10.6 16.5 13.3 14.9 15 M17.8 6.3 C21 9.4 20.9 14.7 17.6 17.8'
      : 'M15.4 9.2 L21 14.9 M21.1 9 L15.3 15',
  );
  air.setAttribute('fill', 'none');
  air.setAttribute('stroke', on ? '#f0e2c6' : '#ffb454');
  air.setAttribute('stroke-width', on ? '1.7' : '2.2');
  air.setAttribute('stroke-linecap', 'round');
  svg.append(horn, air);
  return svg;
}

function mark(paths: ReadonlyArray<readonly [d: string, fill: string]>): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  for (const [name, value] of Object.entries({ viewBox: '0 0 32 32', width: '32', height: '32', 'aria-hidden': 'true' })) {
    svg.setAttribute(name, value);
  }
  svg.style.pointerEvents = 'none';
  for (const [d, fill] of paths) {
    const path = document.createElementNS(ns, 'path');
    for (const [name, value] of Object.entries({
      d, fill, stroke: '#f0e2c6', 'stroke-width': '1.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
    })) {
      path.setAttribute(name, value);
    }
    svg.appendChild(path);
  }
  return svg;
}

/** An open book with a note on its page: the tunes are in here. */
function bookMark(): SVGSVGElement {
  return mark([
    ['M16 8.6 C12.4 5.9 7.6 5.5 3.4 6.4 L3.2 24.4 C7.7 23.5 12.3 24 16 26.6 C19.8 24 24.4 23.6 28.7 24.5 L28.6 6.3 C24.4 5.4 19.6 5.9 16 8.6 Z', 'rgba(240, 226, 198, 0.2)'],
    ['M16 8.6 L16 26.4 M7 11.4 L12 12.2 M7 15.6 L12 16.4', 'none'],
    ['M23.6 18.4 L23.4 11', 'none'],
    ['M23.6 18.2 C23.6 20.4 19.6 20.8 19.6 18.7 C19.6 16.8 23.6 16.2 23.6 18.2 Z', '#f0e2c6'],
  ]);
}

/** A lute, leaning. */
function luteMark(): SVGSVGElement {
  return mark([
    ['M17.6 13.4 C13 10.6 5.6 14 4.9 20.3 C4.4 25 7.7 27.6 11.9 27 C18 26.2 21.4 18.9 18.7 14.4 Z', 'rgba(240, 226, 198, 0.2)'],
    ['M11 21 L25 7.2 M23.2 4.8 L27.4 9', 'none'],
    ['M14.2 19.6 C14.2 21.4 11.4 21.4 11.4 19.6 C11.4 17.9 14.2 17.9 14.2 19.6 Z', '#f0e2c6'],
  ]);
}

/**
 * A button inside a book row (the × and the yes of task 247), a whole thumb
 * wide at the far edge. It keeps its press, so the row under it does nothing.
 */
function rowButton(text: string, label: string, act: () => void): HTMLElement {
  const button = element('span', {
    flex: '0 0 auto',
    alignSelf: 'stretch',
    minWidth: '48px',
    marginLeft: 'auto',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: '600',
    color: PAGE_INK_SOFT,
    cursor: 'pointer',
  });
  button.textContent = text;
  button.setAttribute('aria-label', label);
  onPress(button, act);
  return button;
}

/**
 * Wires a row or door for the same keyboard/screen-reader reach task 195
 * piece 1 gave the two corners: a role, Enter/Space answering the row's own
 * pointerdown, and a starting `tabIndex` that matches whether it's
 * interactive right now — `initiallyOpen` rather than a live getter because
 * case/book rows are rebuilt from scratch on every `buildCase`/`buildBook`
 * call, always with the box's current open state already decided by then
 * (`setCaseOpen`/`setBookOpen` keep it in sync afterwards, the same way
 * `applyPickable` already does for the corners themselves). A veil door
 * (the title card's `go`/`book`/bookmark/quality rows, piece 2b) has no
 * such stack to track — it exists only while the veil does — so it always
 * passes `true`.
 */
export function bindRowActivation(row: HTMLElement, initiallyOpen: boolean, activate: () => void): void {
  row.setAttribute('role', 'button');
  row.tabIndex = initiallyOpen ? 0 : -1;
  row.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ' && event.key !== 'Spacebar') return;
    event.preventDefault();
    activate();
  });
}

/**
 * The way to the festival, drawn: a small fire for every night on the road,
 * the ones already sat at lit, and the festival's flag at the end. Distance
 * only. No fire ever goes out, so there is nothing here to keep up.
 */
function fireRow(lit: number, total: number): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const step = 18;
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', `0 0 ${total * step} 22`);
  svg.setAttribute('aria-hidden', 'true');
  Object.assign(svg.style, { display: 'block', width: '100%', maxWidth: `${total * step}px`, marginTop: '6px' });
  for (let i = 0; i < total; i++) {
    const mark = document.createElementNS(ns, 'path');
    const x = i * step + step / 2;
    const last = i === total - 1;
    mark.setAttribute(
      'd',
      last
        ? `M${x - 5} 20V3l11 4.5l-11 4.5`
        : `M${x} 4c1 4 5 6 5 10a5 5 0 0 1-10 0c0-3 3-4 5-10z`,
    );
    const on = i < lit;
    mark.setAttribute('fill', on ? '#ffb454' : last ? '#d9a3a0' : 'none');
    mark.setAttribute('stroke', on ? '#ffd9a0' : last ? '#f0e2c6' : 'rgba(240, 226, 198, 0.6)');
    mark.setAttribute('stroke-width', '1.3');
    svg.appendChild(mark);
  }
  return svg;
}

/** A short staff with a note on it: what the offer is, for someone who can't read the words. */
function lineGlyph(): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 26 22');
  svg.setAttribute('aria-hidden', 'true');
  Object.assign(svg.style, { width: '26px', height: '22px', flex: 'none' });
  const lines = document.createElementNS(ns, 'path');
  lines.setAttribute('d', 'M0 3h26M0 7h26M0 11h26M0 15h26M0 19h26');
  lines.setAttribute('stroke', 'rgba(240, 226, 198, 0.7)');
  const head = document.createElementNS(ns, 'ellipse');
  for (const [name, value] of Object.entries({ cx: 13, cy: 11, rx: 5, ry: 3.6, fill: '#e8b85a' })) {
    head.setAttribute(name, String(value));
  }
  svg.append(lines, head);
  return svg;
}

function setDoor(node: HTMLElement, open: boolean): void {
  node.style.opacity = open ? '1' : '0';
  node.style.pointerEvents = open ? 'auto' : 'none';
  node.tabIndex = open ? 0 : -1;
}

function place(node: HTMLElement, box: HudBox): void {
  node.style.left = `${box.left}px`;
  node.style.top = `${box.top}px`;
  node.style.width = `${box.width}px`;
  node.style.height = `${box.height}px`;
}

type Style = Partial<Record<string, string>>;

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  style: Style,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  Object.assign(node.style, style);
  return node;
}
