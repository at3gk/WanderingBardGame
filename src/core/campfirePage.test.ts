import { describe, expect, it } from 'vitest';
import {
  FESTIVAL_LEGS,
  PAGE_MOMENTS_MAX,
  WELCOME_KIND,
  campfirePage,
  festivalLine,
  fireOffer,
  offerLeads,
  UNLOCK_KIND,
  otherBookmarkPage,
  playedLine,
} from './campfirePage';
import { MEMENTO_KIND } from './encounters';
import { leftThing } from './caseLeft';
import { IDLE_JOURNAL_KIND } from './idle';
import { INSTRUMENTS } from './instruments';
import { INSTRUMENT_PICTURES } from '../ui/pageMarks';
import { createJourney, enterPhase, recordEntry, type JourneyState } from './journey';
import { roadName } from './roadName';
import { legSeed, nextDayKey } from './rng';

const DAY = '2026-07-28';
const LENGTH = 1500;

/** A bard at the fire with `campfires` nights behind them (tonight included). */
function atFire(campfires: number, entries: string[] = []): JourneyState {
  let j: JourneyState = {
    ...createJourney(DAY, LENGTH),
    phase: 'walking',
    s: LENGTH,
    campfires: Math.max(0, campfires - 1),
  };
  for (const line of entries) j = recordEntry(j, { kind: 'busk', line });
  return enterPhase(j, 'resting');
}

/**
 * The same bard, on a day that opened with the case standing open — the
 * boot's own journal line, kind and all, exactly as `collectIdle` writes it.
 * Its prose is deliberately the real thing, numbers included, so the tests
 * below prove the welcome is composed from the *tag* and not from anything
 * countable sitting next to it.
 */
function returnedToFire(campfires: number, entries: string[] = [], left = leftThing(campfires - 1).line): JourneyState {
  let j: JourneyState = {
    ...createJourney(DAY, LENGTH),
    phase: 'walking',
    s: LENGTH,
    campfires: Math.max(0, campfires - 1),
  };
  j = recordEntry(j, {
    kind: IDLE_JOURNAL_KIND,
    dayFraction: 0.25,
    line: left,
  });
  for (const line of entries) j = recordEntry(j, { kind: 'busk', line });
  return enterPhase(j, 'resting');
}

describe('festivalLine', () => {
  it('names the festival in full at the first fire a bard ever sits at', () => {
    const line = festivalLine(atFire(1));
    expect(line).toContain('Festival of the Long Road');
    // First fire: one leg walked, the rest still to come, said in words.
    expect(line).toMatch(/^Twelve fires/);
  });

  it('keeps the count warm in one line at later fires', () => {
    const line = festivalLine(atFire(5));
    expect(line).toBe('Eight more fires to the Festival.');
  });

  it('says one more fire, singular, at the second-to-last fire', () => {
    expect(festivalLine(atFire(FESTIVAL_LEGS - 1))).toContain('One more fire to');
  });

  it('goes anticipatory at the gate without promising a scene', () => {
    const line = festivalLine(atFire(FESTIVAL_LEGS));
    expect(line).toContain('festival');
    // The arrival belongs to the festival scene; this line must read true
    // before that scene exists, so it names no arrival and no tomorrow.
    expect(line).not.toMatch(/tomorrow|arrive|gate opens/i);
  });

  it('measures in distance, never in time — no calendar vocabulary anywhere', () => {
    for (let fires = 1; fires <= FESTIVAL_LEGS + 3; fires++) {
      expect(festivalLine(atFire(fires))).not.toMatch(/\bday\b|\bdays\b|week|left|remaining|hurry|behind/i);
    }
  });
});

describe('campfirePage', () => {
  it('tells one story of the day, however many there were', () => {
    const lines = Array.from({ length: PAGE_MOMENTS_MAX + 4 }, (_, i) => `moment ${i}`);
    const page = campfirePage(atFire(4, lines));
    // One story in words, the newest. The rest of the page is drawn (run 456).
    expect(page.moments.map((m) => m.text)).toEqual([`moment ${PAGE_MOMENTS_MAX + 3}`]);
  });

  it('gives a quiet day a page too', () => {
    const page = campfirePage(atFire(2));
    expect(page.moments).toHaveLength(1);
    expect(page.moments[0].text).toContain('quiet road');
  });

  it('carries each moment’s own sky, so the page can tint it', () => {
    const page = campfirePage(atFire(2, ['a', 'b']));
    for (const moment of page.moments) {
      expect(moment.dayFraction).toBeGreaterThanOrEqual(0);
      expect(moment.dayFraction).toBeLessThanOrEqual(1);
    }
  });

  it('always names the festival', () => {
    expect(campfirePage(atFire(1)).festival).toContain('Festival of the Long Road');
    expect(campfirePage(atFire(FESTIVAL_LEGS)).festival).toContain('festival');
  });

  it('offers one thing at a time: the line, then by heart if a tune is carried', () => {
    expect(fireOffer({ line: false, heart: false }, false)).toBe('line');
    expect(fireOffer({ line: false, heart: false }, true)).toBe('line');
    expect(fireOffer({ line: true, heart: false }, true)).toBe('heart');
    expect(fireOffer({ line: true, heart: false }, false)).toBeUndefined();
    expect(fireOffer({ line: true, heart: true }, true)).toBeUndefined();
    expect(campfirePage(atFire(2), 'line').offer).toBe('line');
    expect(campfirePage(atFire(2)).offer).toBeUndefined();
  });

  it('is the bright button while there is a line to find, and then the road is', () => {
    expect(offerLeads(fireOffer({ line: false, heart: false }, true))).toBe(true);
    expect(offerLeads('festival')).toBe(true);
    expect(offerLeads(fireOffer({ line: true, heart: false }, true))).toBe(false);
    expect(offerLeads(fireOffer({ line: true, heart: true }, true))).toBe(false);
  });

  it('heads the page with the road, when the road has been named', () => {
    const named = campfirePage(atFire(2), undefined, 'Larchwind Road');
    expect(named.title).toBe('Larchwind Road');

    expect(campfirePage(atFire(2), undefined, null).title).toBe("Tonight's page");
    expect(campfirePage(atFire(2)).title).toBe("Tonight's page");
  });

  it('always offers the moonlit road — walking on is never gated', () => {
    // DESIGN.md's hybrid pacing: nothing gates an eager Saturday. The door
    // stands whether the rehearsal has been played, whatever leg it is,
    // however far the pilgrimage has come. (The festival eve's page drops
    // it, but that is the caller's edit — the composer always offers.)
    for (const j of [atFire(1), { ...atFire(2), rehearsed: true }, { ...atFire(4), legIndex: 2 }]) {
      const page = campfirePage(j);
      expect(page.walkOn).toMatch(/^walk on/i);
      // A button's worth of words, and stopping is always said to be fine.
      expect(page.walkOn!.split(' ').length).toBeLessThanOrEqual(4);
      expect(page.rest).toContain('Stop here whenever you like');
    }
  });

  it('never uses the vocabulary the journal bans — the page is journal, out loud', () => {
    // Same rule encounters.ts pins for its lines: nothing on this page may
    // read as a verdict. Checked across the whole pilgrimage span.
    const banned = /\bfail|\blose|\blost\b|\bwrong\b|\bmiss(ed)?\b|streak|score/i;
    for (let fires = 1; fires <= FESTIVAL_LEGS + 2; fires++) {
      const page = campfirePage(atFire(fires, ['a fine tune by the bridge']));
      expect(page.title).not.toMatch(banned);
      expect(page.festival).not.toMatch(banned);
      expect(page.walkOn).not.toMatch(banned);
      // Distance, never deadline, on the door too: no calendar words, no urgency.
      expect(page.walkOn).not.toMatch(/\bday\b|\bdays\b|week|left|remaining|hurry|behind|now or/i);
      for (const moment of page.moments) expect(moment.text).not.toMatch(banned);
    }
  });
});

describe('mementos on the page', () => {
  it('carries a lovely meeting through under its own kind, and marks nothing else', () => {
    // The page does not decide what was lovely — the encounter did, hours
    // ago, when it was written down (`leavesMemento`). All this pins is that
    // the word survives the trip to the fire, since the mark is drawn from
    // it and a dropped `kind` would fail silently as a page with no flowers.
    let j = atFire(4);
    j = recordEntry(j, { kind: 'busk', line: 'a square, and a hat that filled' });
    j = recordEntry(j, { kind: MEMENTO_KIND, line: 'nine hares sat in a circle' });
    const kinds = campfirePage(j).moments.map((m) => m.kind);
    expect(kinds).toEqual([MEMENTO_KIND]);
    // And it is the story told, whatever came after it.
    j = recordEntry(j, { kind: 'busk', line: 'another square' });
    expect(campfirePage(j).moments.map((m) => m.kind)).toEqual([MEMENTO_KIND]);
  });

  it('gives the quiet day no mark at all', () => {
    expect(campfirePage(atFire(2)).moments.map((m) => m.kind)).toEqual(['note']);
  });
});

describe('campfirePage — the welcome back', () => {
  it('opens the page with a welcome when the day began with a coming back', () => {
    const page = campfirePage(returnedToFire(3, ['a fine tune by the bridge']));
    expect(page.moments[0].kind).toBe(WELCOME_KIND);
    expect(page.moments[0]).toMatchObject({ text: leftThing(2).line, gift: leftThing(2).picture });
  });

  it('gives a thing, not a count, to a save from before there were any', () => {
    const page = campfirePage(returnedToFire(3, [], 'You were away three days; the case has forty coins in it.'));
    expect(page.moments[0]).toMatchObject({ text: leftThing(2).line, gift: leftThing(2).picture });
  });

  it('says nothing of the sort on an ordinary day', () => {
    const page = campfirePage(atFire(3, ['a fine tune by the bridge']));
    expect(page.moments.some((m) => m.kind === WELCOME_KIND)).toBe(false);
  });

  it('still welcomes after a full day, when the dawn line has scrolled off the page', () => {
    // The regression this guards: the coming-back is written at dawn, so a
    // day with more moments than the page holds drops it from the window.
    // The fact is looked for in the whole journal, or the welcome would
    // only ever appear on days too quiet to have one.
    const lines = Array.from({ length: PAGE_MOMENTS_MAX + 4 }, (_, i) => `moment ${i}`);
    const page = campfirePage(returnedToFire(3, lines));
    expect(page.moments[0].text).toBe(leftThing(2).line);
    expect(page.moments.filter((m) => m.text === leftThing(2).line)).toHaveLength(1);
  });

  it('takes a moment’s room rather than making the page longer', () => {
    const lines = Array.from({ length: PAGE_MOMENTS_MAX + 4 }, (_, i) => `moment ${i}`);
    expect(campfirePage(returnedToFire(4, lines)).moments).toHaveLength(1);
    expect(campfirePage(atFire(4, lines)).moments).toHaveLength(1);
  });

  it('carries the sky the return happened under', () => {
    const moment = campfirePage(returnedToFire(3, ['a fine tune'])).moments[0];
    expect(moment.dayFraction).toBeGreaterThanOrEqual(0);
    expect(moment.dayFraction).toBeLessThanOrEqual(1);
  });

  it('never reads as debt, guilt, or a verdict', () => {
    const banned =
      /\bfail|\blose|\blost\b|\bwrong\b|\bmiss(ed|ing)?\b|streak|score|you were gone|finally|at last|\bowe|catch up|behind/i;
    const page = campfirePage(returnedToFire(4, ['a fine tune']));
    expect(page.title).not.toMatch(banned);
    expect(page.festival).not.toMatch(banned);
  });
});

describe('otherBookmarkPage', () => {
  it('carries only pages: prose moments, no festival, no doors', () => {
    const page = otherBookmarkPage(
      {
        dayKey: '2026-08-07',
        entries: [
          { line: 'A fox sat down to listen.', dayFraction: 0.4, kind: 'encounter' },
          { line: 'Two stayed to the end.', dayFraction: 0.8, kind: 'busk' },
        ],
      },
      'Barleymow Path',
    );
    expect(page.title).toContain('Barleymow Path');
    expect(page.title).toContain("other bookmark's page");
    expect(page.moments.map((m) => m.text)).toEqual([
      'A fox sat down to listen.',
      'Two stayed to the end.',
    ]);
    // The ethics rule enforced by shape: no festival distance (their
    // progress), no invitation, no walk-on door onto their road.
    expect(page.festival).toBe('');
    expect(page.offer).toBeUndefined();
    expect(page.walkOn).toBeUndefined();
  });

  it('caps at the page window and keeps the newest', () => {
    const entries = Array.from({ length: 10 }, (_, i) => ({
      line: `moment ${i}`,
      dayFraction: 0.5,
      kind: 'busk',
    }));
    const page = otherBookmarkPage({ dayKey: 'd', entries });
    expect(page.moments).toHaveLength(PAGE_MOMENTS_MAX);
    expect(page.moments[page.moments.length - 1].text).toBe('moment 9');
  });

  it('gives an empty day the quiet line, not an empty page', () => {
    const page = otherBookmarkPage({ dayKey: 'd', entries: [] });
    expect(page.moments).toHaveLength(1);
    expect(page.moments[0].text.length).toBeGreaterThan(0);
  });
});

describe('campfirePage — the evening in three things (run 431)', () => {
  const named = (...titles: string[]) => titles.map((title) => ({ id: title.toLowerCase(), title }));

  it('names what was played', () => {
    const page = campfirePage(atFire(1), undefined, 'Larchwind Road', named('A', 'B'));
    expect(page.played).toBe('You played A and B.');
    expect(page.tunes).toEqual(['a', 'b']);
    // Something was played, so the day was not "a quiet road".
    expect(page.moments).toEqual([]);
    // Three are named. More are counted, and every one of them is drawn (M144).
    expect(campfirePage(atFire(1), undefined, null, named('A', 'B', 'C')).played).toBe('You played A, B and C.');
    const long = campfirePage(atFire(1), undefined, null, named('A', 'B', 'C', 'D'));
    expect(long.played).toBe('You played four tunes, from A to D.');
    expect(long.tunes).toEqual(['a', 'b', 'c', 'd']);
    expect(playedLine(['A', 'B', 'C', 'Are You Sleeping?'])).toBe('You played four tunes, from A to Are You Sleeping?');
    expect(campfirePage(atFire(1)).played).toBeUndefined();
    expect(campfirePage(atFire(1)).tunes).toBeUndefined();
  });

  it('never drops something found, however much came after it', () => {
    let j = recordEntry(atFire(4), { kind: UNLOCK_KIND, line: 'A Reed Flute travels with you now.' });
    for (let i = 0; i < 6; i++) j = recordEntry(j, { kind: 'busk', line: `moment ${i}` });
    const texts = campfirePage(j).moments.map((m) => m.text);
    expect(texts).toEqual(['A Reed Flute travels with you now.', 'moment 5']);
    expect(campfirePage(j).moments[0].instrument).toBe('reed-flute');
    // The rest of what is said of it is apart, so a short screen can drop only that.
    const { name, character } = INSTRUMENTS[1];
    const told = recordEntry(atFire(3), { kind: UNLOCK_KIND, line: `A ${name} travels with you now. ${character}` });
    expect(campfirePage(told).moments[0]).toMatchObject({ text: `A ${name} travels with you now.`, more: character });
  });

  it('draws the way to the festival, and starts again at the fire after it', () => {
    expect(campfirePage(atFire(3)).fires).toEqual({ lit: 3, total: FESTIVAL_LEGS });
    const after = (fires: number) => campfirePage({ ...atFire(FESTIVAL_LEGS + fires), festivals: 1, festivalAt: FESTIVAL_LEGS });
    expect(after(0).fires).toBeUndefined();
    expect(after(0).festival).not.toMatch(/cannot be far|more fires/);
    expect(after(1)).toMatchObject({ fires: { lit: 1, total: FESTIVAL_LEGS }, festival: 'The Festival comes round again. Twelve more fires.' });
    expect(after(5).festival).toBe('Eight more fires to the Festival.');
    expect(after(12).festival).toBe('One more fire to the Festival.');
    // Fire 26 would have a moon to look up at, but the lanterns are there.
    expect(after(13).moments.some((m) => m.kind === 'sky')).toBe(false);
  });

  it("names the road that is really walked tomorrow, whichever leg tonight is", () => {
    const next = nextDayKey(DAY);
    const line = campfirePage(atFire(2)).tomorrow;
    expect(line?.text).toContain(roadName(legSeed(next, 0)));
    expect(line?.country.length).toBeGreaterThan(0);
    expect(campfirePage({ ...atFire(2), legIndex: 3 }).tomorrow).toEqual(line);
  });

  it('keeps the thing somebody gave, however much happened after (M22)', () => {
    let j = createJourney(DAY, LENGTH);
    const gift = 'A cat decides. You come away with a tuft of grey fur caught on your sleeve.';
    j = recordEntry(j, { kind: MEMENTO_KIND, line: gift });
    for (let i = 0; i < 9; i++) j = recordEntry(j, { kind: 'busk', line: `tune ${i}` });
    // As its picture and its name: the sentence was told on the road.
    expect(campfirePage(j).moments[0]).toMatchObject({ text: 'A tuft of fur', gift: 'greyFur' });
  });

  it('has a drawing for every instrument that can be found (M29)', () => {
    for (const { id } of INSTRUMENTS) expect(INSTRUMENT_PICTURES[id], id).toBeDefined();
  });

  it('asks nobody to read much: a first fire is under 35 words (M29)', () => {
    const page = campfirePage(atFire(1), 'line', 'Larchwind Way', named('Mary Had a Little Lamb'));
    const said = [page.title, page.played, page.festival, page.tomorrow?.text, page.rest].join(' ');
    expect(said.split(/\s+/).length).toBeLessThan(35);
  });
});
