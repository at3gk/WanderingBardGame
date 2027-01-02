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

import { wantsCalm } from '../core/calm';
import { isWideFrame } from '../core/frameShape';
import { TEXT_SCALE, type } from './textScale';
import type { RoadSign } from '../core/roadSign';
import { RoadSignBoard, type SignDoor } from './roadSign';
import { ChoiceCard, type Choice, type HalfStep } from './choiceCard';
import { MEMENTO_KIND } from '../core/encounters';
import type { GiftPicture, GiftShown } from '../core/gifts';
import { MAKE_A_SONG_LABEL, PRACTISE_LABEL } from '../core/freePlay';
import { LET_GO_YES_LABEL, letGoArmed, letGoQuestion } from '../core/customSongs';
import { offerLeads, PAGE_TUNES_MAX } from '../core/campfirePage';
import type { FireOffer, TomorrowRoad } from '../core/campfirePage';
import { pageScale, pageViewport } from './bigScreen';
import type { HudBox, HudChrome, SafeAreaInsets, ScreenPoint } from './hudLayout';
import {
  buskNameBox,
  cornerNameBox,
  campDoorBox,
  campOfferBox,
  practiceSoundBox,
  hudChrome,
  orderBookRows,
  PAGE_MAX_WIDTH,
  roomByMarks,
  tonightsPageBox,
} from './hudLayout';
import { passagesOf } from '../core/privacyWords';
import { menuHeading, MENU_PICTURE, MenuPage, menuReading, menuRow, menuWords, onPress } from './menuPage';
import { BUTTON_FACE, DUSK_PAPER, PAGE_INK, PAGE_INK_QUIET, PAGE_INK_SOFT, paperOutside, paperSlip, skyInk } from './paper';
import { coinMark } from './coinMark';
import { purseOpacity } from './purseShown';
import type { Glass } from './driftNote';
import { giftMark, INK_EDGE } from './giftMark';
import { CLOAKS, costOf, FIRST_CLOAK, cloakById, type Cloak } from '../core/cloaks';
import type { PictureChoice } from '../core/pictureChoice';
import { cloakMark, instrumentMark, landMarks, postcardMark } from './pageMarks';
import { doorMark, type DoorPicture } from './doorMarks';
import { tuneMark, tuneScrap } from './tuneMarks';
import { JournalSlot, type JournalChange } from './journalSlot';

type Side = 'left' | 'right';

/**
 * The keepsake mark. A six-petalled thing at text size — a pressed flower,
 * not an icon and not a badge, because the moment it looks like a badge the
 * page has started keeping score. It leads the line and says only "this one".
 */
const MEMENTO_MARK = '✽';

/** From the line coming up to the gift being held out. */
const GIFT_DELAY_SEC = 1.1;

/** The marks along the bottom, when they are not the thing being used. */
const MARK_OPACITY = 0.9;
/** Seconds a change stays bright before easing back down. */
const ATTENTION_SEC = 3.5;
/** How long a page that has just opened ignores taps. */
const PAGE_ARRIVING_MS = 900;
/** And for this long to a thumb that has not stopped since the tune (core/drumming.ts). */
const PAGE_DRUMMED_MS = 4000;
/** How long a journal line stays up if nobody replaces it. */
const DEFAULT_HOLD_SEC = 7.5;
/** The picture beside a tune's name on the road: as big as two rows of it allow. */
const TUNE_PICTURE = '2.2em';
const TUNE_PICTURE_GAP_PX = 10;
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
  /** The gift this row is about, or the instrument found: drawn beside it. */
  gift?: GiftPicture;
  instrument?: string;
  /** More about it, where there is room. */
  more?: string;
}

/** Tonight's page, composed by `core/campfirePage.ts`. */
export interface PageContent {
  title: string;
  /** What was played today, and the ids of those tunes. */
  played?: string;
  /** The same in a few words, for a short screen: the picture beside it says which tune. */
  playedBrief?: string;
  tunes?: string[];
  moments: PageMoment[];
  festival: string;
  /** The way to the festival as a row of fires, for a reader too young for the line. */
  fires?: { lit: number; total: number };
  /** Tomorrow's road, named, with its lands to be drawn. */
  tomorrow?: TomorrowRoad;
  /** Said last: stopping here is fine. */
  rest?: string;
  /** The fire's offer: the button beside the way on. */
  offer?: FireOffer;
  heart?: string;
  /** The moonlit road's door: the button at the foot of the screen. */
  walkOn?: string;
}

/** A row of the book that is not a tune, and its picture. */
export interface BookDoor extends SignDoor {
  picture: DoorPicture;
}

/** The row that hands the tunes back to the road. */
const WANDER_ROW_LABEL = 'Any tune, as we go';
const BOOK_HEADING = 'Which tune shall we walk to?';
/** The book's last page: whose walk this is, its copy, the picture (M79). */
const BOOK_TWO_HEADING = 'Book Two: sharps and flats';
const KEEPING_HEADING = 'Looking after your walk';
/** The last row of the book, and the top of the page it opens (M27). */
const PRIVACY_LABEL = 'Privacy';
/** The row that opens the pictures' page, and the top of it (M81). */
const PICTURE_LABEL = 'Picture quality';
const PICTURE_HEADING = 'How fine a picture?';
const PICTURE_NOTE = 'A new one starts the game again, right here.';
const PICTURE_COMING = 'Painting the road again…';
/** Long enough for the words above to be drawn before the page goes. */
const PICTURE_COMING_MS = 450;
const PICTURE_MARKS = { auto: 'pictureAuto', low: 'pictureLow', medium: 'pictureMedium', high: 'pictureHigh' } as const;
const CLOAK_HEADING = 'What shall he wear?';
const CASE_HEADING = 'Which instrument shall we play?';
/** The row that opens the MIDI file picker (task 177 piece 4's last slice). */
const IMPORT_SONG_LABEL = 'Import a song';

/**
 * The page's second door: press today's road into a small painted card. It
 * says "make", never "share": a postcard is for a shelf as often as for
 * anyone else. Worded here rather than arriving in `PageContent`
 * because the row exists only when a host wired a handler, which is a fact
 * about this HUD's wiring and not about the day the page describes.
 */
const POSTCARD_ROW_LABEL = 'Make a postcard';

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
export const INK = '#f0e2c6';

/** Behind a mark at the foot of the screen, which stands on grass or road and not on sky. */
const MARK_SHADE =
  'radial-gradient(50% 50% at 50% 50%, rgba(30, 20, 28, 0.72) 0%, rgba(30, 20, 28, 0.68) 62%, rgba(30, 20, 28, 0) 100%)';

/** The offer's words, short enough for half a phone's width. */
const OFFER_LABEL: Readonly<Record<FireOffer, string>> = { line: 'Find the tune', heart: 'Play by heart', festival: 'Play for them' };

/** The pages that can be held up: the case, the songbook, the cloaks, and the four pictures. */
type Menu = 'case' | 'book' | 'cloaks' | 'pictures';

export type HudMode = 'walking' | 'busking' | 'encounter' | 'resting';

export class Hud {
  private readonly root: HTMLDivElement;
  private readonly probe: HTMLDivElement;
  private readonly coinsBox: HTMLDivElement;
  /** The coin and its number, and the slip of paper that fits them. */
  private readonly coinsTag: HTMLDivElement;
  /** The colour of the paper outdoors just now. */
  private paper = DUSK_PAPER;
  private readonly coinsSlip = paperSlip('-6px -10px');
  private readonly lineSlip = paperSlip('-9px -12px');
  private readonly pageSlip = paperSlip('2px 8px 0');
  private readonly giftSlip = paperSlip('0');
  private readonly coinsValue: HTMLSpanElement;
  private readonly instrumentBox: HTMLDivElement;
  private readonly songBox: HTMLDivElement;
  /** The solid page the case and the songbook are both read on (M11). */
  private readonly menuPage: MenuPage;
  private menu: Menu | null = null;
  /** The privacy words, while the book is open at them. */
  private privacy: HTMLElement | null = null;
  private menuCb: ((open: boolean) => void) | null = null;
  private readonly journalBox: HTMLDivElement;
  private readonly journalLine: HTMLParagraphElement;
  private giftBox: HTMLElement | null = null;
  private readonly pageBox: HTMLDivElement;
  /** The one button at the fire, at the foot of the screen (run 431). */
  private readonly campDoor: HTMLDivElement;
  /** The fire's offer, beside it (run 434). */
  private readonly campOffer: HTMLDivElement;
  private offered: FireOffer | null = null;
  private offerCb: ((offer: FireOffer) => void) | null = null;
  /** Moments on the page, oldest first: what goes when the screen is short. */
  private pageMoments: HTMLElement[] = [];
  /** The words of the festival's line, when the row of fires is there to say it too. */
  private pageFestival: HTMLElement | null = null;
  /** More tunes than can be named beside their pictures: only a screen reader is told. */
  private playedDrawnOnly = false;
  private playedWords: { full: string; brief: string | null } = { full: '', brief: null };
  /** The names of the tunes played, beside their pictures. */
  private pagePlayed: HTMLElement | null = null;
  /** The postcard's row. */
  private pagePress: HTMLElement | null = null;
  private pageRest: HTMLElement | null = null;
  private pageShown = false;
  /** When the page went up (performance.now ms). See `isPageArriving`. */
  private pageShownAt = 0;
  /** When its paper started to appear, or null while the doors stand under a bare sky (M183). */
  private paperLaidAt: number | null = null;
  private skySec = 0;
  private pageRows: readonly HTMLElement[] = [];
  /** Where the fire and the seated bard are on screen (task 290); the page keeps off them. */
  private pageTitle: HTMLElement | null = null;
  private pageAvoid: readonly ScreenPoint[] = [];
  /** The points the page was last laid out against, so a settling camera relays it only when they really move. */
  private pageAvoidUsed: readonly ScreenPoint[] = [];

  /**
   * The sound switch (M9). It hangs on the host rather than in `root`, above
   * the menus and the practice staff: there is no screen in this game on
   * which a parent may not want it quiet.
   */
  private readonly soundBox: HTMLElement;
  private soundCb: ((on: boolean) => void) | null = null;
  private soundOn = true;
  private practising = false;

  private chrome: HudChrome;
  /** The screen it was laid out for, in the sheet's own pixels. */
  private sheet = { width: 0, height: 0 };
  private coins = -1;
  private mode: HudMode = 'walking';

  /** Everything the bard could take out, the one in hand included. */
  private caseEntries: CaseEntry[] = [];
  private heldId = '';
  private chosen: ((id: string) => void) | null = null;
  private wornId = FIRST_CLOAK.id;
  private ownedCloaks: readonly string[] = [];
  private cloakChosen: ((id: string) => void) | null = null;

  /** Every song the road could play, and which one is pinned (or null). */
  private songEntries: SongEntry[] = [];
  private pinnedSongId: string | null = null;
  private songChosen: ((id: string | null) => void) | null = null;
  private walkOnCb: (() => void) | null = null;
  private postcardCb: (() => void) | null = null;
  private otherPageCb: (() => void) | null = null;
  private freePlayCb: (() => void) | null = null;
  /**
   * What the free-play row says: "Make a song", or "Practise this tune"
   * while the pinned tune will open as practice (task 238). The host
   * decides via `freePlayRowLabel`; the HUD only shows it.
   */
  private freePlayLabel: string = MAKE_A_SONG_LABEL;
  private importMidiCb: (() => void) | null = null;
  private letGoCb: ((id: string) => void) | null = null;
  private setupDoors: () => readonly BookDoor[] = () => [];
  private pictures: () => readonly PictureChoice[] = () => [];
  private pictureChosen: ((choice: PictureChoice) => void) | null = null;
  /** The picture the game is about to start again with. */
  private pictureComing: PictureChoice | null = null;
  /** The Your songs row currently asking "let … go?", and when it asked (performance.now ms). */
  private letGoAsk: { id: string; at: number } | null = null;

  /** Seconds of brightness left on each piece. */
  private coinsAttention = 0;
  /** A busk's tune is being named, clear of its banner. */
  private nameHigh = false;
  /** Which corner a high name keeps to: the other one from what it must not cover. */
  private nameCorner: Side | null = null;
  /** A coin is held out to him, or on its way. */
  private coinsAwaited = false;
  /** The fires already lit when the page was last open, so tonight's catches only once. */
  private firesSeen = 0;
  private readonly journal = new JournalSlot();
  private sign: RoadSignBoard | null = null;
  /** Where the bard's hat begins on the screen, px down, for the sign to stand over. */
  private signFoot: number | null = null;
  /** Last sky colour the wash was built from, quantised. See `setTone`. */
  private toneKey = -1;

  private readonly onResize = () => this.resize();

  constructor(
    host: HTMLElement,
    private readonly stillDrumming: () => boolean = () => false,
    /** The privacy page's own html, or null while it is on its way: then the row does nothing yet. */
    private readonly privacyPage: () => string | null = () => null,
  ) {
    this.root = element('div', {
      position: 'fixed',
      inset: '0',
      // The tap surface is the whole window and belongs to the game. Chrome
      // that ate a tap would eat a note, which is the one thing this
      // interface must never do.
      pointerEvents: 'none',
      zIndex: '3',
      font: `400 ${type(16)}/1.45 ${BOOK_FACE}`,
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
      transition: 'opacity 900ms ease',
      color: PAGE_INK,
      textShadow: 'none',
      // Weight, not size: wave 16 called the counter "thin cream with no
      // weight" — the one persistent stat should hold its line without
      // growing into a badge.
      fontWeight: '600',
    });
    this.coinsTag = element('div', {
      display: 'flex',
      alignItems: 'center',
      gap: '7px',
      lineHeight: '1.2',
      position: 'relative',
      isolation: 'isolate',
    });
    this.coinsTag.append(this.coinsSlip, coinMark());
    this.coinsValue = element('span', { letterSpacing: '0.02em' });
    this.coinsValue.textContent = '0';
    this.coinsTag.appendChild(this.coinsValue);
    this.coinsBox.appendChild(this.coinsTag);
    this.coinsBox.setAttribute('aria-label', '0 coins');
    this.coinsBox.setAttribute('aria-hidden', 'true');
    this.coinsBox.setAttribute('aria-haspopup', 'dialog');
    onPress(this.coinsBox, () => (this.menu === 'cloaks' ? this.closeMenu() : this.openMenu('cloaks')));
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
        background: MARK_SHADE,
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
      pointerEvents: 'auto',
      zIndex: '6',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      cursor: 'pointer',
      transition: 'opacity 300ms ease',
      background: MARK_SHADE,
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
      // A fraction of a degree off square, so the line sits on the page the
      // way handwriting does rather than the way a caption does.
      transform: 'rotate(-0.35deg)',
      opacity: '0',
      transition: 'opacity 700ms ease',
    });
    this.journalLine = element('p', {
      margin: '0 18px',
      padding: '0 6px',
      position: 'relative',
      isolation: 'isolate',
      // Two even lines, and paper no wider than they are.
      textWrap: 'balance',
      fontStyle: 'italic',
      // 500, not the face's default 400: the mobile lens's exact word was
      // "hairline". A book serif's italic at 400 thins to threads at
      // phone sizes; one weight step keeps the voice and holds the stroke.
      fontWeight: '500',
      // Three lines have to fit in the sky at any size.
      lineHeight: TEXT_SCALE > 1 ? '1.3' : '1.5',
      textAlign: 'center',
      color: PAGE_INK,
      textShadow: 'none',
    });
    // Read aloud as it is written, for somebody who has their phone read to them.
    this.journalLine.setAttribute('role', 'status');
    this.journalBox.appendChild(this.journalLine);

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
      isolation: 'isolate',
      color: PAGE_INK,
      opacity: '0',
      transition: 'opacity 700ms ease',
      pointerEvents: 'none',
      cursor: 'pointer',
    });
    this.pageBox.setAttribute('role', 'region');
    this.pageBox.setAttribute('aria-label', "Tonight's page");
    this.pageBox.setAttribute('aria-live', 'polite');
    this.pageBox.setAttribute('aria-hidden', 'true');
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
    // Over the page: "the postcard is pressed" is said while the page is up.
    this.root.appendChild(this.journalBox);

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
        textAlign: 'center',
        padding: '0 8px',
        fontSize: type(17),
        lineHeight: '1.15',
        fontWeight: '600',
        opacity: '0',
        transition: 'opacity 500ms ease',
        pointerEvents: 'none',
        cursor: 'pointer',
      });
    this.campDoor = door();
    this.campOffer = door();
    const takeWalkOn = () => {
      if (!this.pageShown || this.areDoorsArriving) return;
      this.hidePage();
      this.walkOnCb?.();
    };
    this.campDoor.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      takeWalkOn();
    });
    bindRowActivation(this.campDoor, false, takeWalkOn);
    const takeOffer = () => {
      if (!this.pageShown || this.areDoorsArriving || !this.offered) return;
      const offer = this.offered;
      this.hidePage();
      this.offerCb?.(offer);
    };
    this.campOffer.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      takeOffer();
    });
    bindRowActivation(this.campOffer, false, takeOffer);
    setDoor(this.campDoor, false);
    setDoor(this.campOffer, false);
    this.root.append(this.campOffer, this.campDoor);

    host.appendChild(this.root);

    this.chrome = hudChrome({ width: 0, height: 0 });
    this.resize();
    window.addEventListener('resize', this.onResize);
    window.addEventListener('orientationchange', this.onResize);
  }

  /** The middle of the purse's coin, for one on its way there. */
  get purseAt(): Glass {
    return middleOf(this.coinsTag.querySelector('svg') ?? this.coinsTag);
  }

  /** Coins that were seen to land here. */
  coinsLand(coins: number): void {
    this.setCoins(coins);
    this.awaitCoins(false);
    this.nudgePurse();
  }

  /** A coin is held out, or about to fly: the purse is there before it is. */
  awaitCoins(on: boolean): void {
    if (on === this.coinsAwaited) return;
    this.coinsAwaited = on;
    this.applyPickable();
  }

  private get purseShown(): number {
    return purseOpacity({
      mode: this.mode,
      coins: this.coins,
      lately: this.coinsAttention > 0,
      awaited: this.coinsAwaited,
      sign: this.sign !== null,
      cloaks: this.menu === 'cloaks',
      covered: this.nameHigh && !this.nameBeside,
    });
  }

  private nudgePurse(): void {
    this.coinsTag.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-in-out' });
  }

  /** Today's takings. Fractional coins are the economy's business, not the player's. */
  setCoins(coins: number): void {
    const whole = Math.max(0, Math.floor(Number.isFinite(coins) ? coins : 0));
    if (whole === this.coins) return;
    this.coins = whole;
    this.coinsValue.textContent = String(whole);
    this.coinsBox.setAttribute('aria-label', whole === 1 ? '1 coin' : `${whole} coins`);
    this.coinsAttention = ATTENTION_SEC;
    this.applyPickable();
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

  /** Which cloak he has on, and which are paid for. */
  setCloaks(wornId: string, owned: readonly string[]): void {
    this.wornId = wornId;
    this.ownedCloaks = owned;
    this.drawMenu();
  }

  /** Called with a cloak's id when it is chosen, paid for or not. */
  onCloakChosen(handler: (id: string) => void): void {
    this.cloakChosen = handler;
  }

  /** Open the cloaks as if the purse had been tapped. */
  openCloaks(): void {
    this.openMenu('cloaks');
  }

  /**
   * The songbook, and which tune is pinned for the walk (null while
   * wandering). `freePlayLabel` names the ladder row (task 238); hosts that
   * omit it keep "Make a song".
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
   * Called when the player takes the page's walk-on door — the moonlit
   * road. Registering the handler is what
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

  /** Where everything stands now, for a screen laid over this one. */
  get layout(): HudChrome {
    return this.chrome;
  }

  /** How far a point is from the nearest bottom mark. All shares: see `SongNotes.roomAt`. */
  roomAt(across: number, down: number): number {
    const { width, height } = this.sheet;
    return roomByMarks(this.chrome, across * width, down * height) / Math.max(1, height);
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

  /** The rows at the very back of the songbook: whose book it is, and the picture. */
  setSetupDoors(doors: () => readonly BookDoor[]): void {
    this.setupDoors = doors;
  }

  /** The pictures there are, read as the page opens, and what to do with the one chosen. */
  setPictures(pictures: () => readonly PictureChoice[], chosen: (choice: PictureChoice) => void): void {
    this.pictures = pictures;
    this.pictureChosen = chosen;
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
    return this.pageShown && (this.paperLaidAt === null || this.justUp(this.paperLaidAt));
  }

  /** The same for the two doors, which do not wait for the paper. */
  private get areDoorsArriving(): boolean {
    return this.pageShown && this.justUp(this.pageShownAt);
  }

  private justUp(since: number): boolean {
    return performance.now() - since < (this.stillDrumming() ? PAGE_DRUMMED_MS : PAGE_ARRIVING_MS);
  }

  /**
   * Open tonight's page — the campfire's read-back of the day. The rows
   * reveal one by one, the way a page is read aloud, and each moment is
   * inked in the light it happened under. A tap folds it away; `strikeCamp`
   * folds it away too, so it cannot outlive the fire.
   *
   * With `skySec` the doors come at once and the paper that much later, so the
   * evening is seen and nobody is kept (M183). A tap brings it sooner: `hurryPage`.
   */
  showPage(page: PageContent, skySec = 0): void {
    this.pageShown = true;
    this.pageShownAt = performance.now();
    // A line from before the page would lie across its first words.
    this.clearSay();
    this.pageBox.replaceChildren();
    this.pageBox.setAttribute('aria-hidden', 'false');
    // The purse is part of the evening; let it be seen.
    this.coinsAttention = ATTENTION_SEC * 2;

    // The same paper as everything else there is to read (run 507).
    this.pageBox.appendChild(this.pageSlip);

    const rows: HTMLElement[] = [];
    const line = (text: string, style: Style): HTMLElement => {
      const row = element('div', { position: 'relative', ...style });
      row.appendChild(document.createTextNode(text));
      rows.push(row);
      return row;
    };

    /** A row led by its picture. The words are only what the picture is called. */
    const drawn = (picture: Element, text: string, style: Style): HTMLElement => {
      const row = line('', { display: 'flex', alignItems: 'center', gap: '0.6em', lineHeight: '1.25', ...style });
      const words = element('span', { minWidth: '0' });
      words.textContent = text;
      row.replaceChildren(picture, words);
      return row;
    };

    this.pageTitle = line(page.title, { fontSize: '1.2em', lineHeight: '1.3' });
    // First, and as wide as the page: how far it is to the festival is the one
    // thing here that a child asks about (run 456). Empty means no festival line
    // at all: the other bookmark's page (task 157) reads pages, never progress.
    this.pageFestival = null;
    if (page.festival) {
      if (page.fires) {
        const { lit, total } = page.fires;
        // A little into the page's margins: at their width a small phone held sideways drew it too low to read (M221).
        const row = line('', { margin: '4px -7px 0' });
        row.replaceChildren(fireRow(lit, total, { wide: true, onPaper: true, catching: lit !== this.firesSeen }));
        this.firesSeen = lit;
      }
      const words = line(page.festival, { marginTop: page.fires ? '2px' : '6px' });
      this.pageFestival = page.fires ? words : null;
    }
    this.pagePlayed = null;
    if (page.played) {
      const tunes = page.tunes ?? [];
      const row = drawn(tuneScrap(tunes, '1.7em'), page.played, { marginTop: '10px' });
      // A long row of them leaves no room beside it, and two lines under it only said
      // the pictures over again, at the cost of the fire: those are for a screen reader (M153).
      if (page.tunes?.length) this.pagePlayed = row.lastElementChild as HTMLElement;
      this.playedDrawnOnly = tunes.length > PAGE_TUNES_MAX;
      this.playedWords = { full: page.played, brief: page.playedBrief ?? null };
    }

    this.pageMoments = page.moments.flatMap((moment) => {
      const picture = moment.gift
        ? giftMark(moment.gift, '2.3em')
        : moment.instrument
          ? instrumentMark(moment.instrument, '2.8em', true)
          : null;
      if (picture) {
        const row = drawn(picture, moment.text, { marginTop: '6px', color: skyInk(moment.dayFraction) });
        row.dataset.kept = moment.gift ? 'gift' : 'found';
        if (!moment.more) return row;
        const color = skyInk(moment.dayFraction);
        return [row, line(moment.more, { marginTop: '4px', fontStyle: 'italic', fontSize: '0.94em', color })];
      }
      const row = line(moment.text, {
        marginTop: '6px',
        fontStyle: 'italic',
        fontSize: '0.94em',
        color: skyInk(moment.dayFraction),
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

    if (page.tomorrow) {
      const { text, country } = page.tomorrow;
      drawn(landMarks(country, '2em'), text, { marginTop: '8px' });
    }
    this.pageRest = null;
    if (page.rest) this.pageRest = line(page.rest, { marginTop: '8px', fontSize: '0.94em', color: PAGE_INK_QUIET });

    const door = page.walkOn && this.walkOnCb ? page.walkOn : '';
    this.campDoor.textContent = door;
    setDoor(this.campDoor, door !== '');
    this.offered = (this.offerCb && page.offer) || null;
    if (this.offered) {
      this.campOffer.replaceChildren(OFFER_LABEL[this.offered]);
      if (this.offered === 'line') this.campOffer.prepend(lineGlyph());
      if (this.offered === 'festival') this.campOffer.prepend(stageGlyph());
      if (this.offered === 'heart' && page.heart) this.campOffer.prepend(tuneScrap([page.heart], '26px'));
    }
    setDoor(this.campOffer, this.offered !== null);
    // The places never change, only which is bright: a thumb that knows the way on still finds it.
    const leads = offerLeads(this.offered);
    lightDoor(this.campOffer, leads);
    lightDoor(this.campDoor, !leads);

    // The other door, and the only one that leaves the page standing: a
    // postcard is a souvenir of the evening, not a way out of it, and
    // folding the page to press one would read as though the offer had
    // ended the night. Soft ink rather than full — it sits a shade quieter
    // than the road on, because it is optional in a way the road is not.
    // Not on the night of the festival, where one thing is asked.
    this.pagePress = null;
    if (this.postcardCb && page.festival && page.offer !== 'festival') {
      const press = element('div', {
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        gap: '0.6em',
        // A thumb tall, without taking more of the page than its words do.
        minHeight: '48px',
        margin: '-2px 0 -12px',
        color: PAGE_INK_QUIET,
        cursor: 'pointer',
      });
      const label = element('span', {});
      label.textContent = POSTCARD_ROW_LABEL;
      press.append(postcardMark('2em'), label);
      press.setAttribute('aria-label', POSTCARD_ROW_LABEL);
      this.pagePress = press;
      const pressPostcard = () => {
        if (!this.isPageArriving) this.postcardCb?.();
      };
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
        color: PAGE_INK_QUIET,
        cursor: 'pointer',
      });
      other.textContent = "Turn to the other bookmark's page.";
      const turnToOther = () => {
        if (!this.isPageArriving) this.otherPageCb?.();
      };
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

    this.pageRows = rows;
    this.layoutPage();
    this.paperLaidAt = null;
    this.skySec = skySec;
    if (skySec <= 0) this.layPaper();
  }

  /** A tap under the bare sky: the paper comes now. Not for a thumb still going from the tune. */
  hurryPage(): void {
    if (!this.areDoorsArriving) this.layPaper();
  }

  private layPaper(): void {
    if (!this.pageShown || this.paperLaidAt !== null) return;
    this.paperLaidAt = performance.now();
    this.pageBox.style.opacity = '1';
    this.pageBox.style.pointerEvents = 'auto';
    const rows = this.pageRows;
    // Two frames, so the rows' transitions start from their styled zero
    // rather than being collapsed into the same style flush.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        for (const row of rows) row.style.opacity = '1';
      }),
    );
  }

  /** Go dark for a moment, change the scene behind it, and come back. */
  curtain(change: () => void): void {
    const cloth = element('div', {
      position: 'fixed',
      inset: '0',
      background: '#140d12',
      opacity: '0',
      transition: 'opacity 320ms ease',
      pointerEvents: 'auto',
      zIndex: '50',
    });
    this.root.appendChild(cloth);
    // Laid out once at nothing, so that there is something to fade from.
    void cloth.offsetWidth;
    cloth.style.opacity = '1';
    setTimeout(() => {
      change();
      // A frame or two of the new place drawn before it is shown.
      setTimeout(() => (cloth.style.opacity = '0'), 120);
      setTimeout(() => cloth.remove(), 500);
    }, 340);
  }

  /** Somebody flipped the sound switch. */
  onSoundSwitch(cb: (on: boolean) => void): void {
    this.soundCb = cb;
  }

  /** A still staff is up: the switch steps off its lowest note, and the other marks go. */
  setPractising(on: boolean): void {
    this.practising = on;
    // Behind a sheet of paper nothing else may be reached or half seen.
    const under = [this.pageBox, this.campDoor, this.campOffer, this.coinsBox, this.instrumentBox, this.songBox];
    for (const node of under) node.style.visibility = on ? 'hidden' : '';
    this.placeSound();
    // On paper the switch is one more dark button, not a mark on grass.
    this.soundBox.style.background = on ? BUTTON_FACE : MARK_SHADE;
    this.soundBox.style.borderRadius = on ? '50%' : '';
  }

  /** What paper looks like under this sky. */
  get paperNow(): string {
    return this.paper;
  }

  private placeSound(): void {
    place(this.soundBox, this.practising ? practiceSoundBox(this.chrome) : this.chrome.sound);
  }

  /** Draw the switch. Off is an amber cross: silence should explain itself. */
  setSoundOn(on: boolean): void {
    this.soundOn = on;
    this.soundBox.replaceChildren(soundMark(on));
    this.soundBox.setAttribute('aria-checked', String(on));
    this.soundBox.style.opacity = on ? String(MARK_OPACITY) : '1';
  }

  /** Open the songbook as if its corner had been tapped. */
  openBook(): void {
    this.openMenu('book');
  }

  /** Open it at Book Two, once that is on the shelf. */
  openBookTwo(): void {
    this.openMenu('book', this.songEntries.some((entry) => entry.keyName) ? 1 : 0);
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
   * The card that asks what next, or new doors on the one that is up (run 526).
   * It blocks nothing but the paper it lies on, and stays until `putChoiceAway`.
   */
  showChoice(name: string, choices: readonly Choice[], halfStep?: HalfStep): void {
    if (!this.choice) {
      this.choice = new ChoiceCard(this.root, this.chrome, this.stillDrumming);
      this.choice.setPaper(this.paper);
    }
    this.choice.show(name, choices, halfStep);
  }

  putChoiceAway(): void {
    this.choice?.putAway();
    this.choice = null;
  }

  get isChoiceUp(): boolean {
    return this.choice !== null;
  }

  /**
   * The sign at the side of the road for somebody coming back (M15). It covers
   * nothing that is tapped: the next tap plays the waiting note and puts it
   * away, so coming back costs no tap at all.
   */
  showSign(sign: RoadSign, door?: SignDoor, take?: () => void): void {
    this.sign?.putAway();
    this.sign = new RoadSignBoard(this.root, sign, door, take);
    this.sign.setPaper(this.paper);
    this.sign.layout(this.chrome, this.signFoot);
    // Told now, so the words about it need not be.
    this.applyPickable();
  }

  /** The sign has been read, or something else needs its place. */
  putSignAway(): void {
    if (!this.sign) return;
    this.sign.putAway();
    this.sign = null;
    // It goes a little after the sign does, not with it.
    this.coinsAttention = ATTENTION_SEC;
    this.applyPickable();
  }

  /** He breathes and the camera settles: only a real move is worth laying it out again. */
  setSignFoot(y: number): void {
    if (!Number.isFinite(y) || (this.signFoot !== null && Math.abs(y - this.signFoot) < 8)) return;
    this.signFoot = y;
    this.sign?.layout(this.chrome, y);
  }

  get isSignUp(): boolean {
    return this.sign !== null;
  }

  private choice: ChoiceCard | null = null;

  /**
   * Close whatever is open on top, one thing per call; false when nothing is.
   * The phone's back button (M6). The road sign does not count: it blocks nothing.
   */
  closeTop(): boolean {
    if (this.privacy) this.readPrivacy(false);
    else if (this.menu) this.closeMenu();
    else if (this.choice) this.putChoiceAway();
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
    this.pageBox.setAttribute('aria-hidden', 'true');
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
    const { width, height } = pageViewport();
    // 17 even on a phone: this is the one thing in the game meant to be read
    // sitting still, and often aloud.
    this.pageBox.style.fontSize = type(this.chrome.compact ? 17 : 18);
    this.pageBox.style.lineHeight = '1.35';
    place(this.campDoor, campDoorBox(this.chrome, this.offered !== null));
    place(this.campOffer, campOfferBox(this.chrome));
    const rest = this.pageRest ? [this.pageRest] : [];
    for (const row of [...this.pageMoments, ...rest]) row.style.display = row.dataset.kept ? 'flex' : '';
    for (const tucked of this.pageBox.querySelectorAll('[data-tucked]')) tucked.remove();
    this.setPlayedNamed(true);
    this.setPlayedUp(false);
    this.setFestivalNamed(true);
    this.setPressInCorner(false);
    this.pageBox.style.width = `${Math.min(PAGE_MAX_WIDTH, 0.52 * width)}px`;
    const contentHeight = this.pageShown ? this.pageBox.offsetHeight : 0;
    const placed = tonightsPageBox(this.chrome, width, height, contentHeight, this.pageAvoid, this.pageSkyClear);
    this.pageBox.style.left = `${placed.left}px`;
    this.pageBox.style.bottom = `${placed.bottom}px`;
    this.pageBox.style.width = `${placed.width}px`;
    // Too long for this screen: words give way before pictures (run 456). The
    // stories go first, then being told again that stopping is safe, then the
    // type drops a step, then gifts, then what was found. Never what was
    // played, the festival or tomorrow's road.
    if (this.pageShown) {
      const fits = () => this.pageBox.offsetHeight <= placed.maxHeight;
      const hide = (row: HTMLElement) => {
        if (!fits()) row.style.display = 'none';
      };
      const kept = (what?: string) => this.pageMoments.filter((row) => row.dataset.kept === what);
      const pictures = [...kept('gift'), ...kept('found')];
      const stories = kept();
      stories.forEach(hide);
      if (pictures.length > 0) rest.forEach(hide);
      // Somebody who asked for big words gets fewer of them, not smaller ones.
      if (TEXT_SCALE > 1) rest.forEach(hide);
      // Big type comes down only as far as it must, and for a picture's sake no
      // lower than the size everybody else reads.
      const shrink = (from: number, to: number) => {
        for (let px = from; px >= to && !fits(); px--) this.pageBox.style.fontSize = `${px}px`;
      };
      shrink(Math.max(15, Math.ceil(17 * TEXT_SCALE) - 2), TEXT_SCALE > 1 ? 17 : 15);
      rest.forEach(hide);
      // A gift and a find on one night: the gift gives up its name, not its
      // picture, which moves in beside what was found.
      const [beside] = kept('found');
      for (const row of beside ? kept('gift') : []) {
        if (fits()) break;
        row.style.display = 'none';
        const picture = row.querySelector('svg')?.cloneNode(true) as SVGElement | undefined;
        if (!picture) continue;
        picture.dataset.tucked = '';
        beside.append(picture);
      }
      shrink(16, 15);
      // What was found keeps its words before the postcard keeps a row, and before
      // tunes already drawn are named as well (run 545).
      if (!fits()) this.setPressInCorner(true);
      if (!fits()) this.setPlayedNamed('brief');
      if (!fits()) this.setPlayedNamed(false);
      // Smaller still: the tunes' pictures go up beside the road's name, then the
      // row of fires says alone how far the festival is.
      if (!fits() && pictures.length > 0 && !this.setPlayedUp(true)) this.setPlayedUp(false);
      if (!fits() && pictures.length > 0) this.setFestivalNamed(false);
      const told = fits();
      if (!told) {
        this.setPlayedUp(false);
        this.setFestivalNamed(true);
      }
      // Last, on a phone held sideways: the row goes, and its pictures move up
      // beside the road's name, which costs the page no line (run 461).
      for (const row of pictures) {
        if (fits() || row.style.display === 'none') continue;
        row.style.display = 'none';
        for (const picture of row.querySelectorAll('svg')) {
          const small = picture.cloneNode(true) as SVGElement;
          small.dataset.tucked = '';
          Object.assign(small.style, { height: '1.4em', width: 'auto', marginLeft: '0.5em', verticalAlign: '-0.35em' });
          this.pageTitle?.append(small);
        }
      }
      // That made room: the tunes may be named again.
      if (!told) this.setPlayedNamed(true);
      if (!fits()) this.setPlayedNamed('brief');
      if (!fits()) this.setPlayedNamed(false);
    }
    this.pageAvoidUsed = this.pageAvoid;
  }

  /**
   * The tunes' names beside their pictures, or only said to a screen reader. In between,
   * what was done at the fire without the tune's name: a long title takes a second row,
   * and used to leave the picture alone with nothing said of it (M189, run 608).
   */
  private setPlayedNamed(how: boolean | 'brief'): void {
    const at = this.pagePlayed;
    if (!at) return;
    const { full, brief } = this.playedWords;
    if (how === 'brief' && brief === null) return;
    at.textContent = how === 'brief' ? brief : full;
    setWritten(at, how !== false && !this.playedDrawnOnly);
  }

  private setFestivalNamed(on: boolean): void {
    if (this.pageFestival) setWritten(this.pageFestival, on);
  }

  /**
   * The tunes' pictures beside the road's name, their own row gone; or back where
   * they were. False when a long name leaves them no room on its line.
   */
  private setPlayedUp(up: boolean): boolean {
    const row = this.pagePlayed?.parentElement;
    if (!row) return true;
    setWritten(row, !up);
    const scrap = row.firstElementChild;
    if (!up || !scrap) {
      this.pageTitle?.querySelector('[data-played-up]')?.remove();
      return true;
    }
    const small = scrap.cloneNode(true) as HTMLElement;
    small.dataset.playedUp = '';
    small.setAttribute('aria-hidden', 'true');
    Object.assign(small.style, { fontSize: '0.8em', marginLeft: '0.5em', verticalAlign: 'middle', display: 'inline-flex', maxWidth: 'none' });
    this.pageTitle?.append(small);
    return (this.pageTitle?.offsetHeight ?? 0) < small.offsetHeight * 1.5;
  }

  /** The postcard as a row of its own, or as its picture in the page's top corner. */
  private setPressInCorner(on: boolean): void {
    const press = this.pagePress;
    if (!press) return;
    Object.assign(press.style, on
      ? { position: 'absolute', top: '2px', right: '14px', width: '56px', margin: '0', justifyContent: 'center' }
      : { position: 'relative', top: '', right: '', width: '', margin: '-2px 0 -12px', justifyContent: '' });
    (press.lastElementChild as HTMLElement).style.display = on ? 'none' : '';
    // The road's name never runs under it.
    if (this.pageTitle) this.pageTitle.style.paddingRight = on ? '56px' : '';
  }

  private pageSkyClear = 0;

  /** The middle of the purse's row, as a share of the screen's height: the sky an upright page leaves bare. */
  get skyRow(): number {
    const { top, height } = this.chrome.coins;
    return (top + height / 2) / Math.max(1, pageViewport().height);
  }

  /**
   * Tell the page where the fire and the bard are on screen (task 290). The
   * stage calls this every resting frame; the page is relaid only when it is
   * up and a point has moved more than a few pixels since it was placed.
   */
  setPageAvoid(points: readonly ScreenPoint[], skyClear = 0): void {
    this.pageAvoid = points;
    this.pageSkyClear = skyClear;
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
   * `performanceSummary`, an encounter's own text. This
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
   * A line that names a tune, with the tune's picture beside it (M128): the
   * songbook's own, so whoever can't read the name still knows which it is.
   */
  sayTune(id: string, line: string, holdSec = DEFAULT_HOLD_SEC): number {
    const hold = this.say(line, holdSec);
    if (hold > 0) this.showTunePicture(id);
    return hold;
  }

  /** The same as a busk begins: up out of the way of its banner (`buskNameBox`), until the line goes. */
  nameBusk(id: string, line: string, holdSec = DEFAULT_HOLD_SEC): void {
    if (this.sayTune(id, line, holdSec) <= 0) return;
    this.setNameHigh(true);
    this.fitLine();
  }

  /** The same while a view's building stands ahead (M236): high, in the corner it is not in. */
  nameClearOf(building: Side, id: string, line: string, holdSec = DEFAULT_HOLD_SEC): void {
    if (this.sayTune(id, line, holdSec) <= 0) return;
    this.nameCorner = building === 'left' ? 'right' : 'left';
    this.setNameHigh(true);
    this.fitLine();
  }

  private setNameHigh(on: boolean): void {
    if (!on) this.nameCorner = null;
    if (on !== this.nameHigh) {
      this.nameHigh = on;
      this.applyPickable();
    }
    if (on) this.placeLine();
  }

  /** On its side there is room for the name and the purse both. */
  private get nameBeside(): boolean {
    return isWideFrame(this.chrome.safe.width / Math.max(1, this.chrome.safe.height));
  }

  /** Where the line's card is: its own place, or a busk's name's. */
  private placeLine(): void {
    const high = this.nameHigh;
    this.journalBox.style.alignItems = high ? 'flex-start' : 'center';
    // On its side the left corner is clear of a building on either hand.
    const beside = this.nameBeside;
    const corner = beside ? 'left' : this.nameCorner;
    place(
      this.journalBox,
      !high ? this.chrome.journal : corner && !beside ? cornerNameBox(this.chrome, corner) : buskNameBox(this.chrome),
    );
    this.journalBox.style.justifyContent = !high || corner === null ? 'center' : corner === 'left' ? 'flex-start' : 'flex-end';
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

  /**
   * A gift, held up under the line that is on the card: the picture, and its
   * short name. It belongs to that line and leaves with it. At a meeting it
   * waits for the camera to turn: first who, then what they gave. `walking`:
   * at once, and on a phone held sideways beside the words, not over the bard.
   */
  showGift(gift: GiftShown, walking = false): void {
    this.dropGift();
    const box = element('div', {
      position: 'absolute',
      top: '100%',
      left: '50%',
      width: type(132),
      marginLeft: `-${type(66)}`,
      padding: '10px 0 12px',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      marginTop: '16px',
      isolation: 'isolate',
      color: PAGE_INK,
      fontStyle: 'italic',
      fontWeight: '500',
      fontSize: type(15),
      lineHeight: '1.3',
      textAlign: 'center',
    });
    const picture = giftMark(gift.picture, '64px');
    box.append(this.giftSlip, picture, document.createTextNode(gift.name));
    const { width, height } = pageViewport();
    if (walking && width > height) {
      const words = this.journalLine;
      const room = (): number => this.journalBox.offsetLeft + words.offsetLeft - 20;
      const wanted = parseFloat(type(132));
      // The words stand in the middle: where they leave the picture no room, they take two rows.
      if (room() < wanted) words.style.width = `${Math.ceil(words.offsetWidth * 0.6)}px`;
      const wide = Math.min(wanted, room());
      Object.assign(box.style, { top: '0', left: `${words.offsetLeft}px`, width: `${wide}px`, marginTop: '0', marginLeft: `${-14 - wide}px` });
    } else if (height > width && (walking || TEXT_SCALE > 1 || height < width * 2)) {
      // Its name goes beside it, or on the walk it hides his hat, and at a meeting, with big
      // words or a short phone, the face of whoever gave it (M151, run 575).
      picture.style.width = picture.style.height = '54px';
      Object.assign(box.style, { flexDirection: 'row', justifyContent: 'center', gap: '10px', left: '0', right: '0', width: 'fit-content', marginLeft: 'auto', marginRight: 'auto', padding: '4px 18px 4px 12px', marginTop: '10px' });
    }
    this.journalBox.appendChild(box);
    this.giftBox = box;
    const still = wantsCalm();
    box.animate?.(
      [
        { opacity: 0, transform: still ? 'none' : 'translateY(-14px) scale(0.6)' },
        { opacity: 1, transform: still ? 'none' : 'translateY(2px) scale(1.06)', offset: 0.7 },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 520, delay: (walking ? 0.35 : GIFT_DELAY_SEC) * 1000, easing: 'ease-out', fill: 'backwards' },
    );
  }

  /** The middle of the picture held up, in the page's own pixels. */
  get giftAt(): Glass {
    return middleOf(this.giftBox?.querySelector('svg') ?? this.journalBox);
  }

  /**
   * The corners a coin goes by from that picture to the purse, off the words (M228,
   * run 642): under both cards, or over them where the name is under the picture.
   */
  get roundTheGift(): Glass[] {
    const { giftBox, giftAt, purseAt } = this;
    if (!giftBox) return [];
    const beside = giftBox.style.flexDirection === 'row';
    const y = beside
      ? giftBox.getBoundingClientRect().bottom / pageScale() + COIN_CLEAR_PX
      : Math.max(COIN_HIGH_PX, this.journalLine.getBoundingClientRect().top / pageScale() - COIN_CLEAR_PX - SLIP_PX);
    return [{ x: giftAt.x, y }, { x: purseAt.x, y }];
  }

  private dropGift(): void {
    this.giftBox?.remove();
    this.giftBox = null;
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
    this.putSignAway();
    this.dropGift();
    this.setNameHigh(false);
    this.placeLine();
    this.journalLine.replaceChildren(this.lineSlip, line);
    this.journalLine.style.display = '';
    this.fitLine();
    this.journalBox.style.opacity = '1';
  }

  private showTunePicture(id: string): void {
    const picture = tuneScrap([id], TUNE_PICTURE);
    picture.style.marginRight = `${TUNE_PICTURE_GAP_PX}px`;
    // One box for the words, so the picture stands beside both rows of a long name.
    const words = element('span', {});
    words.textContent = this.journalLine.lastChild?.textContent ?? '';
    this.journalLine.replaceChildren(this.lineSlip, picture, words);
    Object.assign(this.journalLine.style, { display: 'flex', alignItems: 'center' });
    this.fitLine();
  }

  /** Draw the line's box in to its longest row, and any picture beside it: wrapped text fills the card however short its rows are. */
  private fitLine(): void {
    const { style } = this.journalLine;
    const picture = this.journalLine.querySelector<HTMLElement>('[data-tunes]');
    const beside = picture ? picture.offsetWidth + TUNE_PICTURE_GAP_PX : 0;
    style.width = '';
    const words = document.createRange();
    words.selectNodeContents(this.journalLine.lastChild ?? this.journalLine);
    const rows = Array.from(words.getClientRects(), (row) => row.width / pageScale());
    if (rows.length > 0) style.width = `${Math.ceil(Math.max(...rows) + beside) + 2}px`;
  }

  private applyJournal(change: JournalChange): void {
    if (!change) return;
    if (change.kind === 'show') this.showJournalLine(change.line);
    else this.putLineAway();
  }

  /** It fades where it stands; the next line finds its own place. */
  private putLineAway(): void {
    this.journalBox.style.opacity = '0';
    this.setNameHigh(false);
  }

  /**
   * Tell the card what colour the sky is.
   *
   * Takes the world's current horizon colour, in 0..1 channels; `paperOutside`
   * mixes it into the paper.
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
    this.paper = paperOutside(quantise(r) / 60, quantise(g) / 60, quantise(b) / 60);
    this.lineSlip.style.background = this.paper;
    this.coinsSlip.style.background = this.paper;
    this.pageSlip.style.background = this.paper;
    this.giftSlip.style.background = this.paper;
    this.sign?.setPaper(this.paper);
    this.choice?.setPaper(this.paper);
  }

  /** Take the card down early, when the moment it described has passed. */
  clearSay(): void {
    this.journal.clear();
    this.putLineAway();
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
    if (this.coinsAttention > 0) {
      this.coinsAttention = Math.max(0, this.coinsAttention - step);
      if (this.coinsAttention === 0) this.applyPickable();
    }

    if (this.pageShown && this.paperLaidAt === null && (this.skySec -= step) <= 0) this.layPaper();

    this.applyJournal(this.journal.tick(step));
  }

  /** Re-measure and re-place. Cheap enough to call on every resize event. */
  resize(): void {
    const insets = this.readInsets();
    const { width, height } = pageViewport();
    this.sheet = { width, height };
    this.chrome = hudChrome({ width, height, insets, text: TEXT_SCALE });

    place(this.coinsBox, this.chrome.coins);
    place(this.instrumentBox, this.chrome.instrument);
    place(this.songBox, this.chrome.song);
    this.placeSound();
    this.placeLine();

    const scale = this.chrome.compact ? 0.88 : 1;
    this.coinsBox.style.fontSize = type(Math.round(20 * scale));
    // The caption shrinks less than the chrome: corners can afford 0.88,
    // but the one line of prose the game speaks is read at arm's length.
    this.journalLine.style.fontSize = type(Math.round(17 * (this.chrome.compact ? 0.94 : 1)));
    this.fitLine();
    this.menuPage.layout(this.chrome);
    this.sign?.layout(this.chrome, this.signFoot);
    this.choice?.layout(this.chrome);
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
      const row = menuRow(entry.name, { now: entry.id === this.heldId, picture: instrumentMark(entry.id, MENU_PICTURE, true) });
      onPress(row, () => {
        this.closeMenu();
        if (entry.id !== this.heldId) this.chosen?.(entry.id);
      });
      return row;
    });
    const cloaks = menuRow('His cloak', { picture: cloakMark(cloakById(this.wornId), MENU_PICTURE, true) });
    onPress(cloaks, () => this.turnTo('cloaks'));
    rows.push(cloaks);
    return rows;
  }

  /** From one page to another, with the road still held. */
  private turnTo(which: Menu): void {
    const hadFocus = this.menuPage.hasFocus;
    this.openMenu(which);
    if (hadFocus) this.menuPage.focusFirst();
  }

  /** The four pictures, and what taking one does (M81). */
  private pictureMenu(): HTMLElement[] {
    const coming = this.pictureComing;
    const rows = this.pictures().map((choice) => {
      const now = coming ? choice.tier === coming.tier : choice.now;
      const row = menuRow(choice.label, { now, picture: doorMark(PICTURE_MARKS[choice.tier ?? 'auto'], MENU_PICTURE) });
      onPress(row, () => this.takePicture(choice));
      return row;
    });
    const note = menuHeading(coming ? PICTURE_COMING : PICTURE_NOTE);
    note.setAttribute('role', 'status');
    return [...rows, note];
  }

  private takePicture(choice: PictureChoice): void {
    if (this.pictureComing) return;
    if (!choice.restarts || choice.now) {
      this.closeMenu();
      if (!choice.now) this.pictureChosen?.(choice);
      return;
    }
    this.pictureComing = choice;
    this.drawMenu();
    setTimeout(() => this.pictureChosen?.(choice), PICTURE_COMING_MS);
  }

  /** Every cloak there is, with what it costs until it is his. */
  private cloakMenu(): HTMLElement[] {
    return CLOAKS.map((cloak) => this.cloakRow(cloak));
  }

  private cloakRow(cloak: Cloak): HTMLElement {
    const cost = costOf(cloak, this.ownedCloaks);
    const short = cost > this.coins;
    const row = menuRow(cloak.name, { now: cloak.id === this.wornId, soft: short, picture: cloakMark(cloak, MENU_PICTURE, true) });
    if (cost > 0) {
      const price = element('span', { display: 'flex', alignItems: 'center', gap: '6px', flex: 'none', marginLeft: 'auto', padding: '0 10px', fontWeight: '600' });
      price.append(coinMark(), String(cost));
      if (short) price.style.opacity = '0.75';
      row.append(price);
      row.setAttribute('aria-label', `${cloak.name}, ${cost} coins`);
    }
    if (short) row.setAttribute('aria-disabled', 'true');
    onPress(row, () => {
      // Not yet: the purse answers, beside the page, and nothing is lost.
      if (short) return this.showPurse();
      this.closeMenu();
      if (cloak.id !== this.wornId) this.cloakChosen?.(cloak.id);
    });
    return row;
  }

  private showPurse(): void {
    if (wantsCalm()) return;
    this.nudgePurse();
  }

  /** The page is only ever drawn while it is up. */
  private drawMenu(fresh = false, chapter = 0): void {
    if (!this.menu) return;
    const book = this.menu === 'book';
    const second = this.songEntries.filter((entry) => entry.keyName);
    const cloaks = this.menu === 'cloaks';
    const pictures = this.menu === 'pictures';
    this.menuPage.show(
      {
        side: book || pictures ? 'right' : 'left',
        chapters: book
          ? [
              { heading: BOOK_HEADING, rows: this.bookMenu() },
              ...(second.length > 0 ? [{ heading: BOOK_TWO_HEADING, rows: second.map((entry) => this.songRow(entry)) }] : []),
              { heading: KEEPING_HEADING, rows: this.keepingMenu() },
            ]
          : [
              cloaks
                ? { heading: CLOAK_HEADING, rows: this.cloakMenu() }
                : pictures
                  ? { heading: PICTURE_HEADING, rows: this.pictureMenu() }
                  : { heading: CASE_HEADING, rows: this.caseMenu() },
            ],
        ...(this.privacy && { reading: { heading: PRIVACY_LABEL, words: this.privacy, back: () => this.readPrivacy(false) } }),
      },
      this.chrome,
      fresh,
      chapter,
    );
  }

  private openMenu(which: Menu, chapter = 0): void {
    if (this.pictureComing) return;
    if (which === 'book' || which === 'pictures' ? !this.bookPickable() : !this.pickable()) return;
    const already = this.menu !== null;
    this.putSignAway();
    this.menu = which;
    this.privacy = null;
    this.letGoAsk = null;
    this.drawMenu(true, chapter);
    this.showMenuState();
    if (!already) this.menuCb?.(true);
  }

  private closeMenu(): void {
    // On its way: nothing stops it now, so the words stay up until it does.
    if (!this.menu || this.pictureComing) return;
    const corner = this.menu === 'book' || this.menu === 'pictures' ? this.songBox : this.menu === 'cloaks' ? this.coinsBox : this.instrumentBox;
    const hadFocus = this.menuPage.hasFocus;
    this.menu = null;
    this.privacy = null;
    // A question left open when the book folds is a keep.
    this.letGoAsk = null;
    this.menuPage.hide();
    // What is left is there to be seen, and to go back to.
    if (corner === this.coinsBox) this.coinsAttention = ATTENTION_SEC;
    this.applyPickable();
    this.showMenuState();
    if (hadFocus) corner.focus({ preventScroll: true });
    this.menuCb?.(false);
  }

  private showMenuState(): void {
    this.instrumentBox.setAttribute('aria-expanded', String(this.menu === 'case'));
    this.coinsBox.setAttribute('aria-expanded', String(this.menu === 'cloaks'));
    // What there is to spend stays in the light while it is being spent.
    this.coinsBox.style.zIndex = this.menu === 'cloaks' ? '2' : '';
    this.songBox.setAttribute('aria-expanded', String(this.menu === 'book' || this.menu === 'pictures'));
    this.applyOpacity();
  }

  /**
   * Whether there is a case to open just now. Never for one instrument alone:
   * a new player gets no mark that leads to a page with one thing on it.
   */
  private pickable(): boolean {
    if (this.caseEntries.length < 2) return false;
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
      [this.coinsBox, this.pickable() && this.coins > 0 && this.purseShown > 0],
    ] as const) {
      node.style.pointerEvents = live ? 'auto' : 'none';
      node.style.cursor = live ? 'pointer' : 'default';
      node.tabIndex = live ? 0 : -1;
      // Faded out, it is not there for anybody.
      node.setAttribute('aria-hidden', String(!live));
    }
    // The count can be read where it can't be pressed.
    this.coinsBox.setAttribute('aria-hidden', String(this.purseShown === 0));
    this.applyOpacity();
  }

  /**
   * What the open book lists: the road's own choice, then every song in its
   * place with the one being learnt marked, then the doors to the free-play
   * staff and the file picker. While a pinned tune can be practised, that door
   * comes up under the first row (task 239, `orderBookRows`).
   */
  private bookMenu(): HTMLElement[] {
    const wander = menuRow(WANDER_ROW_LABEL, { now: this.pinnedSongId === null, picture: tuneMark(null, MENU_PICTURE) });
    onPress(wander, () => this.takeSong(null));
    const practising = this.freePlayLabel === PRACTISE_LABEL;
    return orderBookRows<HTMLElement>(
      wander,
      this.songEntries.filter((entry) => !entry.keyName).map((entry) => this.songRow(entry)),
      this.freePlayCb && this.door({ label: this.freePlayLabel, picture: practising ? 'practise' : 'make', open: this.freePlayCb }),
      this.importMidiCb && this.door({ label: IMPORT_SONG_LABEL, picture: 'bringTune', open: this.importMidiCb }),
      this.pinnedSongId !== null && practising,
    );
  }

  /** The book's last page, for whoever looks after it. */
  private keepingMenu(): HTMLElement[] {
    const privacy = menuRow(PRIVACY_LABEL, { picture: doorMark('privacy', MENU_PICTURE) });
    onPress(privacy, () => this.readPrivacy(true));
    const picture = menuRow(PICTURE_LABEL, { picture: doorMark('quality', MENU_PICTURE) });
    onPress(picture, () => this.turnTo('pictures'));
    return [...this.setupDoors().map((door) => this.door(door)), picture, privacy];
  }

  /** A row that puts the book away and opens something. */
  private door({ label, picture, open }: BookDoor): HTMLElement {
    const row = menuRow(label, { picture: doorMark(picture, MENU_PICTURE) });
    onPress(row, () => {
      this.closeMenu();
      open();
    });
    return row;
  }

  /** Open the book at the privacy words, or turn back to the page that led there. */
  private readPrivacy(open: boolean): void {
    const page = open ? this.privacyPage() : null;
    if (open && !page) return;
    const hadFocus = this.menuPage.hasFocus;
    this.privacy = page ? menuReading(passagesOf(page)) : null;
    this.drawMenu();
    if (hadFocus) this.menuPage.focusFirst();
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
      const name = menuWords(entry.name);
      // One line, so the quotation marks stand against it.
      if (TEXT_SCALE === 1) Object.assign(name.style, { display: 'block', whiteSpace: 'nowrap' });
      row.append(fixed(before), name, fixed(after), yes);
      onPress(row, () => {
        this.letGoAsk = null;
        this.drawMenu();
      });
      return row;
    }

    const row = menuRow(entry.name, { now: entry.id === this.pinnedSongId, picture: tuneMark(entry.id, MENU_PICTURE) });
    row.setAttribute('aria-label', entry.keyName ? `${entry.name}, in ${entry.keyName}` : entry.name);
    const after = (text: string) => {
      const span = element('span', { flex: '0 0 auto', marginLeft: '8px', fontSize: type(15), color: PAGE_INK_SOFT });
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
    this.coinsBox.style.opacity = String(this.purseShown);
    // A mark that opens nothing just now is not drawn at all.
    this.instrumentBox.style.opacity = !this.pickable() ? '0' : this.menu === 'case' ? '1' : String(MARK_OPACITY);
    this.songBox.style.opacity = !this.bookPickable() ? '0' : this.menu === 'book' || this.menu === 'pictures' ? '1' : String(MARK_OPACITY);
  }

  private readInsets(): Partial<SafeAreaInsets> {
    try {
      const style = window.getComputedStyle(this.probe);
      const scale = pageScale();
      return {
        top: (parseFloat(style.paddingTop) || 0) / scale,
        right: (parseFloat(style.paddingRight) || 0) / scale,
        bottom: (parseFloat(style.paddingBottom) || 0) / scale,
        left: (parseFloat(style.paddingLeft) || 0) / scale,
      };
    } catch {
      // A detached or display:none probe measures as zero, which is exactly
      // what a browser with no safe area reports anyway.
      return {};
    }
  }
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
 * `applyPickable` already does for the corners themselves). A door on
 * a sheet or a sign exists only while that does, so it always passes `true`.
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

/** How long tonight's fire waits before it catches: the page has opened and been looked at. */
const CATCH_DELAY_MS = 900;

/**
 * The way to the festival, drawn: a small fire for every night on the road,
 * the ones already sat at lit, and the festival's tent at the end. Distance
 * only. No fire ever goes out, so there is nothing here to keep up.
 *
 * `wide` fills the page. `catching` lights the newest fire in front of you,
 * which is how somebody who can't read learns that a fire is a night.
 */
export function fireRow(lit: number, total: number, { wide = false, catching = false, onPaper = false } = {}): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const step = 18;
  const tent = 34;
  const width = (total - 1) * step + tent;
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', `0 0 ${width} 26`);
  svg.setAttribute('aria-hidden', 'true');
  Object.assign(svg.style, {
    display: 'block',
    width: '100%',
    maxWidth: `${width * (wide ? 1.5 : 1)}px`,
    marginTop: '6px',
    overflow: 'visible',
  });
  const ink = (d: string, fill: string, stroke: string, strokeWidth = 1.3): SVGPathElement => {
    const mark = document.createElementNS(ns, 'path');
    for (const [name, value] of Object.entries({ d, fill, stroke, 'stroke-width': strokeWidth, 'stroke-linejoin': 'round' })) {
      mark.setAttribute(name, String(value));
    }
    svg.appendChild(mark);
    return mark;
  };
  for (let i = 0; i < total - 1; i++) {
    const x = i * step + step / 2;
    const flame = `M${x} 7c1 4 5 6 5 10a5 5 0 0 1-10 0c0-3 3-4 5-10z`;
    const tonight = catching && i === lit - 1;
    if (i >= lit || tonight) ink(flame, 'none', onPaper ? 'rgba(56, 39, 43, 0.6)' : 'rgba(240, 226, 198, 0.6)');
    if (i >= lit) continue;
    const fire = ink(flame, onPaper ? '#f08a24' : '#ffb454', onPaper ? '#7a3d12' : '#ffd9a0');
    if (!tonight) continue;
    // It grows from its foot, a little too far, and settles.
    fire.style.transformBox = 'fill-box';
    fire.style.transformOrigin = '50% 100%';
    const still = wantsCalm();
    const size = (scale: number) => (still ? 'none' : `scale(${scale})`);
    fire.animate?.(
      [
        { opacity: 0, transform: size(0.2) },
        { opacity: 1, transform: size(1.7), offset: 0.45 },
        { opacity: 1, transform: size(0.95), offset: 0.75 },
        { opacity: 1, transform: size(1) },
      ],
      { duration: 1100, delay: CATCH_DELAY_MS, easing: 'ease-out', fill: 'backwards' },
    );
  }
  // The tent: striped, a pennant on its pole, and a light on inside.
  const x = width - tent / 2;
  const edge = onPaper ? INK_EDGE : '#f0e2c6';
  ink(`M${x} 7V0l7 2.4l-7 2.4`, '#ffb454', edge, 1);
  ink(`M${x} 6C${x - 3} 11 ${x - 9} 13 ${x - 14} 14L${x - 12} 24H${x + 12}L${x + 14} 14C${x + 9} 13 ${x + 3} 11 ${x} 6Z`, '#c4574a', edge, 1.1);
  ink(`M${x} 7C${x - 1} 11 ${x - 4} 13 ${x - 7} 14.5L${x - 6} 23.5H${x + 6}L${x + 7} 14.5C${x + 4} 13 ${x + 1} 11 ${x} 7Z`, '#f3dcae', 'none');
  ink(`M${x} 13L${x - 3.4} 24H${x + 3.4}Z`, '#ffb454', '#8a4a3c', 0.8);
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
  lines.setAttribute('stroke', DOOR_DARK);
  lines.setAttribute('stroke-opacity', '0.65');
  const head = document.createElementNS(ns, 'ellipse');
  for (const [name, value] of Object.entries({ cx: 13, cy: 11, rx: 5, ry: 3.6, fill: '#8a3f10' })) {
    head.setAttribute(name, String(value));
  }
  svg.append(lines, head);
  return svg;
}

/** The festival's button: a small stage under a string of lamps. */
function stageGlyph(): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 30 24');
  svg.setAttribute('aria-hidden', 'true');
  Object.assign(svg.style, { width: '30px', height: '24px', flex: 'none' });
  const draw = (d: string, style: Record<string, string>) => {
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', d);
    for (const [name, value] of Object.entries(style)) path.setAttribute(name, value);
    svg.append(path);
  };
  const wood = DOOR_DARK;
  draw('M3 21V2M27 21V2', { stroke: wood, 'stroke-width': '2', fill: 'none' });
  draw('M3 3Q15 12 27 3', { stroke: wood, 'stroke-width': '1', fill: 'none' });
  draw('M1 18h28v5H1z', { fill: wood });
  for (const [x, y] of [[8, 7], [15, 9], [22, 7]]) draw(`M${x - 2} ${y}h4v4h-4z`, { fill: '#a8480f' });
  return svg;
}

/** From the edge of a card to the middle of a coin going past it. */
const COIN_CLEAR_PX = 19;
/** As high as one goes: its rim just off the glass, over a line in two rows of big words. */
const COIN_HIGH_PX = 10;
/** How far a line's paper reaches past its words. */
const SLIP_PX = 10;

/** The middle of something on the glass, in the page's own pixels. */
function middleOf(node: Element): Glass {
  const { left, top, width, height } = node.getBoundingClientRect();
  return { x: (left + width / 2) / pageScale(), y: (top + height / 2) / pageScale() };
}

/** Words on the page, or gone from it and still read aloud. */
function setWritten(node: HTMLElement, on: boolean): void {
  Object.assign(node.style, on
    ? { position: 'relative', clipPath: '', width: '', height: '', overflow: '' }
    : { position: 'absolute', clipPath: 'inset(50%)', width: '1px', height: '1px', overflow: 'hidden' });
}

/** The dark of the fire's buttons: the bright one's ink, and the quiet one's ground. */
const DOOR_DARK = '#2b1c22';

/** The fire's bright button is the one to press; the other is dark with a bright edge. */
function lightDoor(node: HTMLElement, bright: boolean): void {
  node.style.background = bright ? 'rgba(243, 198, 143, 0.94)' : 'rgba(43, 28, 34, 0.92)';
  node.style.border = `1.5px solid ${bright ? 'transparent' : 'rgba(243, 198, 143, 0.8)'}`;
  node.style.color = bright ? DOOR_DARK : INK;
}

function setDoor(node: HTMLElement, open: boolean): void {
  node.style.opacity = open ? '1' : '0';
  node.style.pointerEvents = open ? 'auto' : 'none';
  node.tabIndex = open ? 0 : -1;
  node.setAttribute('aria-hidden', String(!open));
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
