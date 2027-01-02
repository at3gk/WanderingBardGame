import { freePlayStaff } from '../core/freePlay';
import { describe, expect, it } from 'vitest';
import {
  buskNameBox,
  cornerNameBox,
  BOTTOM_KINDNESS,
  COMPACT_EDGE,
  HUD_TOUCH_TARGET,
  JOURNAL_MAX_WIDTH,
  JOURNAL_SKY_FRACTION,
  PAGE_HEAD_CLEAR,
  PAGE_TIP_CLEAR,
  PAGE_MAX_WIDTH,
  PAGE_MIN_WIDTH,
  PAGE_SIDE_CLEAR,
  contains,
  hudChrome,
  isTouchable,
  menuPageLayout,
  MENU_ROW,
  overlaps,
  tonightsPageBox,
  campDoorBox,
  campOfferBox,
  choiceCardLayout,
  PRACTICE_GAP,
  practiceLayout,
  practiceSoundBox,
  type HudBox,
  type HudViewport,
} from './hudLayout';

/**
 * The screens that actually break layouts: a desk, a tablet, a tall phone
 * with a notch, and the same phone rotated — which is the hardest of the
 * four, because it has less vertical room than anything else the game runs
 * on and an inset on the *side*.
 */
const SCREENS: Array<{ name: string; viewport: HudViewport }> = [
  { name: 'desktop', viewport: { width: 1600, height: 900 } },
  { name: 'tablet', viewport: { width: 1024, height: 768 } },
  {
    name: 'phone portrait',
    viewport: { width: 390, height: 844, insets: { top: 47, bottom: 34 } },
  },
  {
    name: 'phone landscape',
    viewport: { width: 844, height: 390, insets: { left: 47, right: 47, bottom: 21 } },
  },
  // The same screen without a notch, because that is the viewport the
  // postcard tool shoots shot 09 at and the one the collision was found in.
  { name: 'phone landscape, no notch', viewport: { width: 844, height: 390 } },
];

function boxes(chrome: ReturnType<typeof hudChrome>): Array<[string, HudBox]> {
  return [
    ['coins', chrome.coins],
    ['instrument', chrome.instrument],
    ['song', chrome.song],
    ['sound', chrome.sound],
    ['journal', chrome.journal],
  ];
}

describe('hudChrome', () => {
  it('keeps every box inside the safe rectangle on every screen', () => {
    for (const { name, viewport } of SCREENS) {
      const chrome = hudChrome(viewport);
      for (const [label, box] of boxes(chrome)) {
        expect(contains(chrome.safe, box), `${label} on ${name}`).toBe(true);
      }
    }
  });

  it('keeps the safe rectangle inside the viewport, insets and all', () => {
    for (const { name, viewport } of SCREENS) {
      const chrome = hudChrome(viewport);
      const screen: HudBox = { left: 0, top: 0, width: viewport.width, height: viewport.height };
      expect(contains(screen, chrome.safe), name).toBe(true);
      expect(chrome.safe.left, name).toBe(viewport.insets?.left ?? 0);
      expect(chrome.safe.top, name).toBe(viewport.insets?.top ?? 0);
    }
  });

  it('gives the corner readouts a full touch target', () => {
    // Not decoration: both corners are where a "tap the purse" and a "swap
    // instrument" control will land, and a control that arrives later must
    // not arrive at 30px because the readout was only ever meant to be read.
    for (const { name, viewport } of SCREENS) {
      const chrome = hudChrome(viewport);
      expect(isTouchable(chrome.coins), `coins on ${name}`).toBe(true);
      expect(isTouchable(chrome.instrument), `instrument on ${name}`).toBe(true);
      expect(isTouchable(chrome.song), `song on ${name}`).toBe(true);
    }
  });

  it('keeps the two bottom corners off each other on every screen', () => {
    for (const { name, viewport } of SCREENS) {
      const chrome = hudChrome(viewport);
      expect(overlaps(chrome.instrument, chrome.song), name).toBe(false);
    }
  });

  it('never lets the journal card sit on top of the corner chrome', () => {
    for (const { name, viewport } of SCREENS) {
      const chrome = hudChrome(viewport);
      expect(overlaps(chrome.journal, chrome.instrument), `instrument on ${name}`).toBe(false);
      expect(overlaps(chrome.journal, chrome.coins), `coins on ${name}`).toBe(false);
    }
  });

  it('keeps the card inside the band of sky the world never draws in', () => {
    // This used to say "the top half", which every screen passed and which
    // was not the constraint. The bard is in the lower half, but during a
    // busk the *staff* climbs well above him, and on a phone in landscape
    // the card was landing on the top note while comfortably clearing the
    // figure. The sky band is the real budget; half the screen was never it.
    for (const { name, viewport } of SCREENS) {
      const chrome = hudChrome(viewport);
      const bottom = chrome.journal.top + chrome.journal.height;
      expect(bottom, name).toBeLessThanOrEqual(viewport.height * JOURNAL_SKY_FRACTION + 0.001);
    }
  });

  it('leaves the card tall enough to hold the line it is for', () => {
    // The sky band is a ceiling, and a ceiling on its own can be satisfied by
    // squashing the card flat against it — which is what the first attempt at
    // the landscape fix did, and a 37px card clips its second line without
    // reporting anything. Two lines of the card's own type is 45px; 56 is
    // that with the wash's breathing room around it.
    for (const { name, viewport } of SCREENS) {
      expect(hudChrome(viewport).journal.height, name).toBeGreaterThanOrEqual(56);
    }
  });

  it('hangs the card under the purse where there is sky for it, and beside it where there is not', () => {
    // Both placements are correct; which one a screen gets is the whole
    // decision, so it is asserted rather than left to fall out of the maths.
    const tall = hudChrome({ width: 390, height: 844, insets: { top: 47, bottom: 34 } });
    expect(tall.journal.top).toBeGreaterThanOrEqual(tall.coins.top + tall.coins.height);
    expect(tall.journal.width).toBe(tall.safe.width - tall.gutter * 2);

    const short = hudChrome({ width: 844, height: 390 });
    expect(short.journal.top).toBeCloseTo(short.coins.top, 6);
    // Sharing the row means giving up the width the purse is standing in.
    expect(short.journal.left + short.journal.width).toBeLessThanOrEqual(short.coins.left);
  });

  it('never squeezes the words beside the purse on the smallest phones (M52)', () => {
    for (const [width, height] of [[320, 568], [320, 480], [360, 560], [568, 320], [480, 320]] as const) {
      for (const text of [1, 1.5]) {
        const { journal, coins } = hudChrome({ width, height, text });
        const what = `${width}x${height} at ${text}`;
        expect(journal.width, what).toBeGreaterThanOrEqual(220);
        expect(overlaps(journal, coins), what).toBe(false);
        // Held upright it has the whole width; held sideways it stays by the purse.
        expect(journal.top >= coins.top + coins.height, what).toBe(height > width);
      }
    }
  });

  it('leaves the middle of the screen empty', () => {
    // The whole point of the chrome is that it is not a dashboard. A box
    // that reaches the centre of a 16:9 screen is covering the scenery,
    // which is the thing the game is made of.
    const chrome = hudChrome({ width: 1600, height: 900 });
    const centre: HudBox = { left: 500, top: 250, width: 600, height: 300 };
    for (const [label, box] of boxes(chrome)) {
      expect(overlaps(centre, box), label).toBe(false);
    }
  });

  it('reads a phone in either orientation as compact, and a tablet as not', () => {
    expect(hudChrome({ width: 390, height: 844 }).compact).toBe(true);
    expect(hudChrome({ width: 844, height: 390 }).compact).toBe(true);
    expect(hudChrome({ width: 1024, height: 768 }).compact).toBe(false);
    // The boundary is the narrow edge, exactly, and it is exclusive.
    expect(hudChrome({ width: 2000, height: COMPACT_EDGE }).compact).toBe(false);
    expect(hudChrome({ width: 2000, height: COMPACT_EDGE - 1 }).compact).toBe(true);
  });

  it('caps the journal card so a wide screen does not get a banner', () => {
    const wide = hudChrome({ width: 2560, height: 1440 });
    expect(wide.journal.width).toBe(JOURNAL_MAX_WIDTH);
    // Centred in the safe rectangle, not pinned to a corner.
    const centre = wide.journal.left + wide.journal.width / 2;
    expect(centre).toBeCloseTo(wide.safe.left + wide.safe.width / 2, 6);
  });

  it('shrinks the card rather than the road on a short screen', () => {
    const landscape = hudChrome({ width: 844, height: 390, insets: { bottom: 21 } });
    expect(landscape.journal.height).toBeLessThanOrEqual(landscape.safe.height * 0.4);
    expect(landscape.journal.height).toBeGreaterThan(0);
  });

  it('moves the chrome by exactly the inset when a notch appears', () => {
    const plain = hudChrome({ width: 390, height: 844 });
    const notched = hudChrome({ width: 390, height: 844, insets: { top: 47, bottom: 34 } });
    expect(notched.coins.top - plain.coins.top).toBeCloseTo(47, 6);
    expect(notched.journal.top - plain.journal.top).toBeCloseTo(47, 6);
    // The bottom row moves by the inset LESS the gesture-strip kindness the
    // zero-inset phone was already given — a real inset replaces the
    // kindness, it does not stack on it.
    expect(plain.instrument.top - notched.instrument.top).toBeCloseTo(34 - BOTTOM_KINDNESS, 6);
    // A top-only inset must not move the bottom row, and vice versa.
    const topOnly = hudChrome({ width: 390, height: 844, insets: { top: 47 } });
    expect(topOnly.instrument.top).toBeCloseTo(plain.instrument.top, 6);
  });

  it('keeps the bottom corners clear of the phone gesture strip even with no inset', () => {
    // A browser tab reports zero bottom inset, but the thumb and the system
    // edge-swipe are there anyway — wave 8's mobile lens found the bottom
    // labels "pinned into the bottom-edge thumb strip" on every phone frame.
    for (const [width, height] of [[390, 844], [844, 390], [360, 900]] as const) {
      const chrome = hudChrome({ width, height });
      const instrumentFoot = chrome.instrument.top + chrome.instrument.height;
      const songFoot = chrome.song.top + chrome.song.height;
      expect(height - instrumentFoot, `${width}x${height}`).toBeGreaterThanOrEqual(BOTTOM_KINDNESS);
      expect(height - songFoot, `${width}x${height}`).toBeGreaterThanOrEqual(BOTTOM_KINDNESS);
    }
    // A desktop is not a phone: no kindness, the gutter is the clearance.
    const desktop = hudChrome({ width: 1600, height: 900 });
    expect(desktop.safe.height).toBe(900);
  });

  it('survives a viewport that makes no sense', () => {
    const nonsense: HudViewport[] = [
      { width: 0, height: 0 },
      { width: -100, height: -100 },
      { width: Number.NaN, height: 844 },
      { width: 390, height: Number.POSITIVE_INFINITY },
      { width: 100, height: 100, insets: { top: 400, bottom: 400, left: 400, right: 400 } },
    ];
    for (const viewport of nonsense) {
      const chrome = hudChrome(viewport);
      for (const [label, box] of boxes(chrome)) {
        for (const value of [box.left, box.top, box.width, box.height]) {
          expect(Number.isFinite(value), `${label} of ${JSON.stringify(viewport)}`).toBe(true);
        }
        expect(box.width, label).toBeGreaterThanOrEqual(0);
        expect(box.height, label).toBeGreaterThanOrEqual(0);
      }
      expect(chrome.gutter).toBeGreaterThanOrEqual(0);
    }
  });

  it('never asks for a touch target taller than the screen', () => {
    // A 40px-tall window is not a real device, but a browser mid-rotation
    // reports one for a frame, and chrome taller than its own safe area
    // would spend that frame hanging off the bottom of the page.
    const chrome = hudChrome({ width: 300, height: 40 });
    expect(chrome.coins.height).toBeLessThanOrEqual(chrome.safe.height);
    expect(chrome.instrument.height).toBeLessThanOrEqual(chrome.safe.height);
    expect(chrome.coins.height).toBeLessThanOrEqual(HUD_TOUCH_TARGET);
  });
});

// ---------------------------------------------------------------------------
// The paged songbook (task 165)
// ---------------------------------------------------------------------------

import { bookPage, chapterPage, orderBookRows } from './hudLayout';

describe('bookPage', () => {
  const rows = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];

  it('is one whole page when everything fits — no turn row', () => {
    expect(bookPage(rows, 7, 0)).toEqual({ shown: rows, pages: 1 });
    expect(bookPage(rows, 20, 3)).toEqual({ shown: rows, pages: 1 });
  });

  it('turns through whole pages, and past the end comes back to the start', () => {
    expect(bookPage(rows, 3, 0)).toEqual({ shown: ['a', 'b', 'c'], pages: 3 });
    expect(bookPage(rows, 3, 2).shown).toEqual(['g']);
    expect(bookPage(rows, 3, 3).shown).toEqual(['a', 'b', 'c']);
  });

  it('shows every row across a full cycle of pages, even at capacity one', () => {
    for (const cap of [1, 2, 3, 4, 5, 6]) {
      const seen: string[] = [];
      const pages = bookPage(rows, cap, 0).pages;
      for (let p = 0; p < pages; p++) seen.push(...bookPage(rows, cap, p).shown);
      expect(seen).toEqual(rows);
    }
  });
});

describe('chapterPage (M79)', () => {
  const book = [
    { heading: 'tunes', rows: ['a', 'b', 'c'] },
    { heading: 'keeping', rows: ['x', 'y', 'z'] },
  ];

  it('starts each chapter on its own page, under its own heading, and comes round again', () => {
    const at = (page: number) => chapterPage(book, 2, page);
    expect(at(0)).toEqual({ heading: 'tunes', shown: ['a', 'b'], pages: 4 });
    expect(at(1)).toEqual({ heading: 'tunes', shown: ['c'], pages: 4 });
    expect(at(2)).toEqual({ heading: 'keeping', shown: ['x', 'y'], pages: 4 });
    expect(at(3).shown).toEqual(['z']);
    expect(at(4)).toEqual(at(0));
  });

  it('never mixes two on a page that has room for both', () => {
    expect(chapterPage(book, 8, 0).shown).toEqual(['a', 'b', 'c']);
    expect(chapterPage(book, 8, 1).shown).toEqual(['x', 'y', 'z']);
    expect(chapterPage([], 8, 0)).toEqual({ heading: '', shown: [], pages: 1 });
  });
});

describe('choiceCardLayout (run 526)', () => {
  it('fits, clears the corner marks, and leaves the bard and the crowd in sight', () => {
    for (const { name, viewport } of [...SCREENS, { name: 'small', viewport: { width: 360, height: 740 } }]) {
      const chrome = hudChrome(viewport);
      for (const [doors, above] of [[3, 0], [2, 104]] as const) {
        const at = choiceCardLayout(chrome, doors, above);
        expect(contains(chrome.safe, at.box), name).toBe(true);
        for (const box of [chrome.instrument, chrome.sound, chrome.song]) expect(overlaps(at.box, box), name).toBe(false);
        expect(at.row, name).toBeGreaterThanOrEqual(48);
        expect(at.box.top, name).toBeGreaterThan(viewport.height * 0.45);
      }
    }
  });
});

describe('menuPageLayout (M11: a page to read, not a column over the road)', () => {
  const screens = [...SCREENS, { name: 'small', viewport: { width: 360, height: 740 } }];

  it('fits, stands clear of the bottom row, and keeps its buttons under the thumb', () => {
    for (const { name, viewport } of screens) {
      const chrome = hudChrome(viewport);
      for (const side of ['left', 'right'] as const) {
        for (const count of [1, 3, 15, 40]) {
          const at = menuPageLayout(chrome, count, side);
          const what = `${name}, ${count} ${side}`;
          expect(contains(chrome.safe, at.box), what).toBe(true);
          for (const box of [chrome.instrument, chrome.sound, chrome.song]) {
            expect(overlaps(at.box, box), what).toBe(false);
          }
          const footTop = at.box.top + at.box.height - at.foot;
          expect(footTop, what).toBeGreaterThan(viewport.height / 2);
          expect(at.foot, what).toBeGreaterThanOrEqual(48);
          // What is laid out is what there is room for.
          expect(at.head + at.rows * MENU_ROW + at.foot, what).toBeLessThanOrEqual(at.box.height);
        }
      }
    }
  });

  it('holds the whole first book in two pages on every phone', () => {
    // Twelve songs, the road's own choice and two doors.
    for (const { name, viewport } of screens) {
      const at = menuPageLayout(hudChrome(viewport), 15, 'right');
      expect(at.rows * at.columns, name).toBeGreaterThanOrEqual(8);
    }
  });

  it('is only as tall as what is on it', () => {
    const chrome = hudChrome({ width: 390, height: 844 });
    expect(menuPageLayout(chrome, 2, 'left').rows).toBe(2);
    expect(menuPageLayout(chrome, Number.NaN, 'left').rows).toBe(1);
  });
});

describe('orderBookRows (task 239)', () => {
  const songs = ['a', 'b', 'c'];
  it('wandering: the free-play door comes after every song, import last', () => {
    expect(orderBookRows(null, songs, 'make', 'import', false)).toEqual(['a', 'b', 'c', 'make', 'import']);
  });
  it('pinned but not practising: wander first, door still last', () => {
    expect(orderBookRows('wander', songs, 'make', null, false)).toEqual(['wander', 'a', 'b', 'c', 'make']);
  });
  it('practising a pinned tune: the door sits right under wander, on page one', () => {
    const rows = orderBookRows('wander', songs, 'practise', 'import', true);
    expect(rows).toEqual(['wander', 'practise', 'a', 'b', 'c', 'import']);
  });
  it('never invents a door that is not wired, nor moves it without a wander row', () => {
    expect(orderBookRows('wander', songs, null, null, true)).toEqual(['wander', 'a', 'b', 'c']);
    expect(orderBookRows(null, songs, 'practise', null, true)).toEqual(['a', 'b', 'c', 'practise']);
  });
});

describe('tonightsPageBox (task 290: the page keeps off the fire)', () => {
  // Content heights and projected points as measured headless in run 373
  // (tools/camp-page.mjs) at each profile's resting camera.
  const at = (width: number, height: number) => hudChrome({ width, height });

  it('keeps the usual column when nothing is in its way (desktop)', () => {
    const desktop = at(1280, 720);
    const placed = tonightsPageBox(desktop, 1280, 720, 246, [{ x: 601, y: 418 }, { x: 763, y: 382 }]);
    expect(placed.width).toBe(PAGE_MAX_WIDTH);
    expect(placed).toEqual(tonightsPageBox(desktop, 1280, 720, 246, []));
  });

  it('narrows the column to end short of the fire on a phone in landscape', () => {
    const chrome = at(844, 390);
    const fire = { x: 401, y: 227 };
    const placed = tonightsPageBox(chrome, 844, 390, 210, [fire, { x: 488, y: 206 }]);
    expect(placed.left + placed.width).toBeLessThanOrEqual(fire.x - PAGE_SIDE_CLEAR);
    expect(placed.width).toBeGreaterThanOrEqual(PAGE_MIN_WIDTH);
    expect(placed.bottom).toBe(tonightsPageBox(chrome, 844, 390, 210, []).bottom);
  });

  it('lifts the page above the fire on a phone in portrait, where a column would be too thin', () => {
    const chrome = at(390, 844);
    const fire = { x: 172, y: 475 };
    const bard = { x: 272, y: 474 };
    const placed = tonightsPageBox(chrome, 390, 844, 331, [fire, bard]);
    const footY = 844 - placed.bottom;
    expect(footY).toBeLessThanOrEqual(Math.min(fire.y, bard.y) - PAGE_HEAD_CLEAR);
    expect(footY).toBeGreaterThan(chrome.journal.top + chrome.journal.height);
    expect(placed.width).toBeGreaterThan(300);
    expect(placed.left + placed.width).toBeLessThanOrEqual(390);
  });

  it('gives up a strip of its room to the moon, and stands on the same foot (M184)', () => {
    const points = [{ x: 172, y: 475 }, { x: 272, y: 474 }];
    const plain = tonightsPageBox(at(390, 844), 390, 844, 331, points);
    expect(tonightsPageBox(at(390, 844), 390, 844, 331, points, 16)).toEqual({ ...plain, maxHeight: plain.maxHeight - 16 });
  });

  it('lays it above the fire on a tablet held upright, clear of the buttons (run 461)', () => {
    // An 820x1180 tablet, in the pixels its pages are laid out in.
    const chrome = at(600, 863);
    const placed = tonightsPageBox(chrome, 600, 863, 300, [{ x: 271, y: 487 }, { x: 393, y: 481 }]);
    expect(863 - placed.bottom).toBeLessThanOrEqual(481 - PAGE_HEAD_CLEAR);
    expect(863 - placed.bottom).toBeLessThan(campOfferBox(chrome).top);
    expect(placed.width).toBe(PAGE_MAX_WIDTH);
    expect(placed.maxHeight).toBeGreaterThan(300);
  });

  it('a point below the page foot (the flame under a short page) is not in the way', () => {
    const chrome = at(1280, 720);
    const usual = tonightsPageBox(chrome, 1280, 720, 200, []);
    const footY = 720 - usual.bottom;
    expect(tonightsPageBox(chrome, 1280, 720, 200, [{ x: 100, y: footY + 5 }])).toEqual(usual);
  });

  it('keeps off the tip of a flame that stands higher than his hat (M153)', () => {
    const bard = { x: 286, y: 403 };
    const fire = { x: 142, y: 405 };
    const tip = { x: 142, y: 361, clear: PAGE_TIP_CLEAR };
    const placed = tonightsPageBox(at(360, 740), 360, 740, 300, [fire, tip, bard]);
    expect(740 - placed.bottom).toBe(361 - PAGE_TIP_CLEAR);
    // On its side the page is a column beside the fire: a tip there changes nothing.
    const wide = at(844, 390);
    const low = [{ x: 401, y: 227 }, { x: 488, y: 206 }];
    expect(tonightsPageBox(wide, 844, 390, 210, [...low, { x: 401, y: 190, clear: PAGE_TIP_CLEAR }])).toEqual(tonightsPageBox(wide, 844, 390, 210, low));
  });

  it('falls back to the usual column when neither answer fits, and ignores non-finite points', () => {
    const chrome = at(390, 844);
    const usual = tonightsPageBox(chrome, 390, 844, 331, []);
    // Fire high and left: no column width, no room above it under the card.
    expect(tonightsPageBox(chrome, 390, 844, 331, [{ x: 60, y: chrome.coins.top + chrome.coins.height + 100 }])).toEqual(usual);
    expect(tonightsPageBox(chrome, 390, 844, 331, [{ x: Number.NaN, y: 500 }])).toEqual(usual);
  });
});

describe('campDoorBox (run 431: the one way on from the fire)', () => {
  it('is a full target in the lower half, off both corners, on every screen', () => {
    for (const { name, viewport } of [...SCREENS, { name: 'small', viewport: { width: 360, height: 740 } }]) {
      const chrome = hudChrome(viewport);
      const door = campDoorBox(chrome);
      expect(isTouchable(door), name).toBe(true);
      expect(contains(chrome.safe, door), name).toBe(true);
      expect(door.top, name).toBeGreaterThan(viewport.height / 2);
      for (const box of [chrome.instrument, chrome.song, chrome.sound]) {
        expect(overlaps(door, box), name).toBe(false);
      }
    }
  });
});

describe('the fire’s offer beside the way on (run 434)', () => {
  it('gives both a full target of their own, wide enough for their words', () => {
    for (const { name, viewport } of [...SCREENS, { name: 'small', viewport: { width: 360, height: 740 } }]) {
      const chrome = hudChrome(viewport);
      const pair = [campOfferBox(chrome), campDoorBox(chrome, true)];
      expect(overlaps(pair[0], pair[1]), name).toBe(false);
      for (const door of pair) {
        expect(door.width, name).toBeGreaterThanOrEqual(144);
        expect(door.height, name).toBeGreaterThanOrEqual(48);
        expect(contains(chrome.safe, door), name).toBe(true);
        expect(door.top, name).toBeGreaterThan(viewport.height / 2);
        for (const box of [chrome.instrument, chrome.song, chrome.sound]) {
          expect(overlaps(door, box), name).toBe(false);
        }
      }
    }
  });
});

describe('the fire of a phone on its side (run 544)', () => {
  it('keeps both buttons under the seat, which ends near 270 of 390 px', () => {
    const chrome = hudChrome({ width: 844, height: 390 });
    for (const door of [campOfferBox(chrome), campDoorBox(chrome, true), campDoorBox(chrome)]) {
      expect(door.top).toBeGreaterThan(290);
      expect(contains(chrome.safe, door)).toBe(true);
    }
  });
});

describe('the sound switch (run 433)', () => {
  it('keeps off the practice staff, whose lines take the middle 60% of the screen', () => {
    for (const { name, viewport } of [...SCREENS, { name: 'small', viewport: { width: 360, height: 740 } }]) {
      const chrome = hudChrome(viewport);
      const box = practiceSoundBox(chrome);
      expect(contains(chrome.safe, box), name).toBe(true);
      expect(box.left + box.width, name).toBeLessThanOrEqual(viewport.width * 0.2);
    }
  });

  it('is 48 px of its own in the lower half, in the row it shares, on every screen', () => {
    for (const { name, viewport } of [...SCREENS, { name: 'small', viewport: { width: 360, height: 740 } }]) {
      const { safe, instrument, song, sound } = hudChrome(viewport);
      expect(sound.width, name).toBeGreaterThanOrEqual(48);
      expect(sound.height, name).toBeGreaterThanOrEqual(48);
      expect(contains(safe, sound), name).toBe(true);
      expect(sound.top, name).toBeGreaterThan(viewport.height / 2);
      expect(overlaps(sound, instrument) || overlaps(sound, song), name).toBe(false);
      // The two marks either side are a whole thumb each as well.
      expect(Math.min(instrument.width, song.width, instrument.height, song.height), name).toBeGreaterThanOrEqual(48);
    }
  });
});

describe('the practice staff (M11, run 442)', () => {
  const PHONES = [
    ...SCREENS,
    { name: 'small', viewport: { width: 360, height: 740 } },
    { name: 'small sideways', viewport: { width: 740, height: 360 } },
    { name: 'oldest', viewport: { width: 320, height: 568 } },
  ];
  const each = (run: (at: ReturnType<typeof practiceLayout>, chrome: ReturnType<typeof hudChrome>, v: HudViewport, what: string) => void) => {
    for (const { name, viewport } of PHONES) {
      for (const tools of [2, 3]) {
        const chrome = hudChrome(viewport);
        run(practiceLayout(chrome, viewport.width, viewport.height, tools), chrome, viewport, `${name}, ${tools} tools`);
      }
    }
  };

  it('keeps every button a whole thumb, in the lower half, on screen and apart', () => {
    each((at, chrome, { height }, what) => {
      const tools = what.endsWith('3 tools') ? 3 : 2;
      const share = (at.beside ? at.tools.height : at.tools.width) - PRACTICE_GAP * (tools - 1);
      expect(share / tools, what).toBeGreaterThanOrEqual(48);
      expect(Math.min(at.back.width, at.back.height), what).toBeGreaterThanOrEqual(48);
      const boxes = [at.back, at.tools, practiceSoundBox(chrome)];
      for (const [i, box] of boxes.entries()) {
        expect(contains(chrome.safe, box), what).toBe(true);
        expect(box.top, what).toBeGreaterThanOrEqual(height / 2);
        for (const other of boxes.slice(i + 1)) expect(overlaps(box, other), what).toBe(false);
      }
    });
  });

  it('keeps every place on screen and clear of the buttons', () => {
    each((at, chrome, { width, height }, what) => {
      const staff = freePlayStaff(height, at.staffTop, at.staffBottom);
      const reach = staff.stepGap / 2;
      expect(staff.topY, what).toBeGreaterThanOrEqual(chrome.safe.top);
      expect(staff.bottomY, what).toBeLessThan(height);
      const ladder: HudBox = {
        left: (width - at.staffWidth) / 2,
        top: staff.topY,
        width: at.staffWidth,
        height: staff.bottomY - staff.topY + reach,
      };
      for (const box of [at.back, at.tools, practiceSoundBox(chrome)]) expect(overlaps(ladder, box), what).toBe(false);
      const line: HudBox = { ...at.hint, height: 23 };
      expect(overlaps(ladder, line), what).toBe(false);
    });
  });
});

describe('bigger words (M17, run 443)', () => {
  const phones = [[360, 740], [390, 844], [844, 390], [820, 1180]] as const;
  it.each(phones)('%ix%i: everything holding words grows and nothing leaves the screen', (width, height) => {
    const plain = hudChrome({ width, height });
    const big = hudChrome({ width, height, text: 1.5 });
    expect(plain.text).toBe(1);
    expect(big.journal.top).toBe(plain.journal.top);
    expect(big.journal.top + big.journal.height).toBeLessThanOrEqual(height * JOURNAL_SKY_FRACTION + 0.01);
    expect(overlaps(big.journal, big.coins)).toBe(false);
    const page = menuPageLayout(big, 14, 'right');
    expect(page.row).toBe(72);
    expect(page.rows * page.columns).toBeGreaterThanOrEqual(6);
    expect(contains(big.safe, page.box)).toBe(true);
    const [door, offer] = [campDoorBox(big, true), campOfferBox(big)];
    expect(door.height).toBeGreaterThan(campDoorBox(plain, true).height);
    for (const box of [door, offer]) {
      expect(contains(big.safe, box)).toBe(true);
      expect(overlaps(box, big.sound)).toBe(false);
    }
  });
});

describe('the name of a busk\u2019s tune (M192, run 611)', () => {
  it('goes above its usual place upright, and beside the banner and the purse on its side', () => {
    for (const text of [1, 1.5]) {
      for (const [width, height] of [[320, 568], [360, 740], [390, 844], [800, 1100]]) {
        const chrome = hudChrome({ width, height, text });
        const box = buskNameBox(chrome);
        expect(box.top).toBe(chrome.coins.top);
        expect(box.width).toBe(chrome.journal.width);
      }
      for (const [width, height] of [[667, 375], [844, 390], [1280, 800]]) {
        const chrome = hudChrome({ width, height, text });
        const box = buskNameBox(chrome);
        expect(box.left).toBeGreaterThanOrEqual(chrome.safe.left);
        expect(box.left + box.width).toBeLessThan(width * 0.45);
        expect(box.left + box.width).toBeLessThan(chrome.coins.left);
      }
    }
  });
});

describe('a tune named while a view stands ahead (M236)', () => {
  it('keeps to the corner it is given, on the glass and clear of the other edge', () => {
    for (const [width, height] of [[320, 568], [360, 740], [390, 844], [800, 1100]]) {
      const chrome = hudChrome({ width, height });
      const left = cornerNameBox(chrome, 'left');
      const right = cornerNameBox(chrome, 'right');
      for (const box of [left, right]) {
        expect(contains(chrome.safe, box)).toBe(true);
        expect(box.top).toBe(chrome.coins.top);
      }
      expect(left.left + left.width).toBeLessThan(width * 0.7);
      expect(right.left).toBeGreaterThan(width * 0.3);
    }
  });
});
