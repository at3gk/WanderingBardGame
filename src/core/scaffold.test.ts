import { describe, expect, it } from 'vitest';
import { TRAVEL_TIME_MS } from './beats';
import { DEFAULT_PERFORMANCE_CONFIG } from './performance';
import {
  askedByName,
  askOutright,
  claimOf,
  FireAnswers,
  beginSession,
  createScaffold,
  decayForDaysAway,
  displaySupport,
  encounter,
  FIRST_SITTING_CAP,
  leadMsFor,
  MAX_SUPPORT,
  passedBy,
  readingOf,
  SESSION_GAIN_CAP,
  sittingCap,
  SUPPORT_LEAD_MS,
  supportFor,
} from './scaffold';

/** Play a position `n` times cleanly, spread over enough sessions to beat the per-session cap. */
function practise(state: ReturnType<typeof createScaffold>, step: number, times: number) {
  for (let i = 0; i < times; i++) {
    const place = state.positions[step];
    if (place && place.gained >= place.cap) beginSession(state);
    encounter(state, step);
  }
  return state;
}

describe('a fresh scaffold behaves exactly like the game before it existed', () => {
  it('gives every unseen position full support', () => {
    const s = createScaffold();
    expect(supportFor(s, 0)).toBe(MAX_SUPPORT);
    expect(supportFor(s, 9)).toBe(MAX_SUPPORT);
  });

  it('full support means the letter is there for the whole flight', () => {
    expect(leadMsFor(MAX_SUPPORT)).toBe(1800);
  });

  it('even fully faded, the answer still arrives before the tap', () => {
    // The floor is the safety property: a note leaves the screen ~500ms
    // after the line, so without this the child would be left checking
    // themselves against a letter that is already fading away.
    expect(leadMsFor(0)).toBeGreaterThanOrEqual(300);
  });

  it('still leaves most of the flight blank for recall at full fade', () => {
    const TRAVEL_MS = 1800;
    expect(TRAVEL_MS - leadMsFor(0)).toBeGreaterThan(1200);
  });

  it('gives strictly more help at every higher band', () => {
    for (let band = 1; band <= MAX_SUPPORT; band++) {
      expect(leadMsFor(band)).toBeGreaterThan(leadMsFor(band - 1));
    }
  });
});

describe('support withdraws as a position is practised', () => {
  it('drops a band once, and only once, at the first threshold', () => {
    const s = createScaffold();
    practise(s, 2, 5);
    expect(supportFor(s, 2)).toBe(4);
    practise(s, 2, 1); // 6 encounters
    expect(supportFor(s, 2)).toBe(3);
  });

  it('reaches no-support only after sustained practice across sessions', () => {
    const s = createScaffold();
    practise(s, 2, 30);
    expect(supportFor(s, 2)).toBe(0);
    // Fully faded still means the answer arrives, just barely in time.
    expect(leadMsFor(supportFor(s, 2))).toBe(350);
  });

  it('moves a new place one step in its first sitting, however long that is', () => {
    const s = createScaffold();
    for (let i = 0; i < 400; i++) encounter(s, 2);
    expect(supportFor(s, 2)).toBe(3);
  });

  it('gives a place back faster the better it was once known, up to the full cap', () => {
    expect(sittingCap(0)).toBe(FIRST_SITTING_CAP);
    for (let peak = 1; peak <= 40; peak++) expect(sittingCap(peak)).toBeGreaterThanOrEqual(sittingCap(peak - 1));
    expect(sittingCap(40)).toBe(SESSION_GAIN_CAP);
  });
});

describe('a note that goes by', () => {
  it('takes back today, and never what was there before', () => {
    const s = practise(createScaffold(), 2, 6);
    beginSession(s);
    const before = s.positions[2].strength;
    encounter(s, 2);
    for (let i = 0; i < 10; i++) passedBy(s, 2);
    expect(s.positions[2].strength).toBe(before);
    expect(supportFor(s, 2)).toBe(3);
  });

  it('keeps the letter for someone who catches three in five, and not for someone who catches most', () => {
    const some = createScaffold();
    const most = createScaffold();
    for (let i = 0; i < 100; i++) {
      (i % 5 < 3 ? encounter : passedBy)(some, 2);
      (i % 5 ? encounter : passedBy)(most, 2);
    }
    expect(supportFor(some, 2)).toBe(MAX_SUPPORT);
    expect(supportFor(most, 2)).toBe(3);
  });
});

describe('support returns when a name is not found', () => {
  it('does not flip a band the first time', () => {
    const s = practise(createScaffold(), 2, 6);
    askedByName(s, 2, false);
    expect(supportFor(s, 2)).toBe(3); // one wobble is not evidence
  });

  it('walks back a band the second time', () => {
    const s = practise(createScaffold(), 2, 6);
    askedByName(s, 2, false);
    askedByName(s, 2, false);
    expect(supportFor(s, 2)).toBe(4);
  });
});

describe('letter knowledge transfers across octaves, position knowledge does not', () => {
  it('starts a never-seen position at full support by default', () => {
    const s = createScaffold();
    practise(s, 0, 6); // C4 only mildly known
    expect(supportFor(s, 7)).toBe(MAX_SUPPORT); // C5 still fully supported
  });

  it('starts the same letter an octave up one band in once the first is well known', () => {
    const s = createScaffold();
    practise(s, 0, 20); // C4 well known
    expect(supportFor(s, 7)).toBe(3); // C5 gets a head start, not a free pass
  });

  it('does not transfer to a different letter', () => {
    const s = createScaffold();
    practise(s, 0, 20);
    expect(supportFor(s, 1)).toBe(MAX_SUPPORT); // D4 unaffected
  });
});

describe('time away softens the fade without un-teaching', () => {
  it('returns some support after a week away', () => {
    const s = createScaffold();
    practise(s, 2, 30);
    expect(supportFor(s, 2)).toBe(0);
    decayForDaysAway(s, 7);
    expect(supportFor(s, 2)).toBeGreaterThan(0);
  });

  it('never falls back to always-labelled once a position was properly learned', () => {
    const s = createScaffold();
    practise(s, 2, 30);
    decayForDaysAway(s, 365);
    expect(supportFor(s, 2)).toBeLessThan(MAX_SUPPORT);
  });

  it('still gets somewhere for someone who walks once a week', () => {
    const s = createScaffold();
    const best: number[] = [];
    for (let week = 0; week < 10; week++) {
      if (week > 0) decayForDaysAway(s, 7);
      beginSession(s);
      for (let i = 0; i < 40; i++) encounter(s, 2);
      best.push(s.positions[2].strength);
    }
    best.slice(1).forEach((strength, i) => expect(strength).toBeGreaterThan(best[i]));
    expect(supportFor(s, 2)).toBeLessThanOrEqual(2);
  });

  it('never lifts a place the fire has already put below its floor', () => {
    const s = practise(createScaffold(), 2, 6);
    askedByName(s, 2, false);
    askedByName(s, 2, false);
    decayForDaysAway(s, 7);
    expect(s.positions[2].strength).toBe(0);
  });

  it('does nothing for a same-day return', () => {
    const s = createScaffold();
    practise(s, 2, 12);
    const before = supportFor(s, 2);
    decayForDaysAway(s, 0);
    expect(supportFor(s, 2)).toBe(before);
  });
});

describe('display support — help that is never written back', () => {
  it('keeps the letter on the first sighting of a position in each tune', () => {
    expect(displaySupport(0, { firstInPass: true, struggling: false, lost: false })).toBe(1);
    expect(displaySupport(2, { firstInPass: true, struggling: false, lost: false })).toBe(3);
  });

  it('gives help back the moment the meter drops', () => {
    expect(displaySupport(0, { firstInPass: false, struggling: true, lost: false })).toBe(1);
  });

  it('restores everything for a child who is plainly lost', () => {
    expect(displaySupport(0, { firstInPass: false, struggling: false, lost: true })).toBe(MAX_SUPPORT);
  });

  it('never exceeds full support however many modifiers stack', () => {
    expect(displaySupport(4, { firstInPass: true, struggling: true, lost: false })).toBe(MAX_SUPPORT);
  });

  it('leaves a faded position faded during ordinary good play', () => {
    expect(displaySupport(0, { firstInPass: false, struggling: false, lost: false })).toBe(0);
  });
});

describe('the answer always beats the tap', () => {
  // DESIGN.md's safety rule is "fade the prompt, never the answer". The code
  // reads as though the strike and miss handlers are what deliver on it —
  // both call revealLetter, and both are commented as the reason a faded
  // note is never a dead end.
  //
  // They are not what delivers on it, and instrumenting a real playthrough
  // proves it: over a 90s walk, 86 letters were revealed and every single
  // one came from the scheduled mid-flight reveal. The strike and miss paths
  // fired zero times, including through four seconds of deliberate missing
  // at a high meter (tools/reveal-check.mjs).
  //
  // The reason is arithmetic. The earliest a tap can register is the good
  // window *before* the note reaches the line (`pickBeat` credits nothing
  // further ahead than that); the latest a letter can
  // appear is the lead floor before the line. While the floor is the larger
  // number, the letter is always already showing, and both handlers are
  // unreachable backstops.
  //
  // That is the stronger guarantee — the answer lands on a bright, upright,
  // full-alpha note the child is still about to play, rather than on one
  // that is dimmed, scrolling away and fading out. But it holds only by
  // coincidence of two constants that live in different files, and lowering
  // the floor to make the game harder would silently downgrade it: reveals
  // would start arriving via the miss path, where a note is visible for
  // roughly 400ms at declining opacity. This test is what makes the
  // coincidence a contract.
  //
  // (Until run 328 this compared against beats.ts's HIT_WINDOW_MS, 90ms —
  // the old single-window scene's tolerance. The road judges taps with
  // performance.ts's wider windows, so the real earliest tap is 240ms early
  // and that is the number the contract has to hold against.)
  const floorMs = Math.min(...SUPPORT_LEAD_MS);
  const earliestTapMs = DEFAULT_PERFORMANCE_CONFIG.goodWindowMs;

  it('shows every letter before the earliest moment a tap could land', () => {
    expect(floorMs).toBeGreaterThanOrEqual(earliestTapMs);
  });

  it('holds at every support band, not just the most-faded one', () => {
    for (let support = 0; support <= MAX_SUPPORT; support++) {
      expect(leadMsFor(support), `support ${support}`).toBeGreaterThanOrEqual(earliestTapMs);
    }
  });

  it('never schedules a reveal before the note exists', () => {
    // A lead longer than the flight would mean revealAtMs lands before spawn.
    // Harmless today (the note is simply born lettered) but it would make the
    // most-supported band silently identical to the one below it.
    expect(Math.max(...SUPPORT_LEAD_MS)).toBeLessThanOrEqual(TRAVEL_TIME_MS);
  });
});

describe('a place asked for by name at the fire', () => {
  it('counts when the walk has used up the sitting', () => {
    const state = practise(createScaffold(), 4, FIRST_SITTING_CAP);
    encounter(state, 4);
    expect(state.positions[4].strength).toBe(FIRST_SITTING_CAP);
    askedByName(state, 4, true);
    expect(state.positions[4].strength).toBe(FIRST_SITTING_CAP + 3);
  });

  it('never moves a letter more than one step for needing the dot', () => {
    for (let times = 0; times <= 40; times++) {
      const state = practise(createScaffold(), 4, times);
      const before = supportFor(state, 4);
      askedByName(state, 4, false);
      expect(supportFor(state, 4)).toBeGreaterThanOrEqual(before);
      expect(supportFor(state, 4) - before).toBeLessThanOrEqual(1);
    }
  });

  it('puts a place found by name behind every place that has not been', () => {
    const state = practise(createScaffold(), 4, 60);
    askedByName(state, 1, true);
    expect(readingOf(state, 1)).toBeGreaterThan(readingOf(state, 4));
    expect(readingOf(state, 4)).toBeGreaterThan(readingOf(state, 2));
  });
});

describe('a name that was not enough comes back (M232, run 645)', () => {
  const fire = (state: ReturnType<typeof createScaffold>, ...found: boolean[]) => {
    const answers = new FireAnswers(state);
    for (const one of found) answers.answer(4, one);
    return claimOf(state, 4);
  };

  it('is asked for again, even when found once the dot had shown it', () => {
    expect(fire(createScaffold(), false)).toBe('owed');
    expect(fire(createScaffold(), false, true, true)).toBe('owed');
    expect(fire(createScaffold(), true, false)).toBe('owed');
  });

  it('rests after that, found or not, and may come back later', () => {
    for (const second of [[true], [false], [false, false]]) {
      const state = createScaffold();
      fire(state, false, false);
      expect(fire(state, ...second)).toBeNull();
      expect(fire(state, false)).toBe('owed');
    }
  });

  it('tells a place never asked from one that was enough, in older saves too', () => {
    const state = createScaffold();
    expect(claimOf(state, 4)).toBe('new');
    expect(fire(state, true)).toBeNull();
    askedByName(state, 1, true);
    expect(claimOf(state, 1)).toBeNull();
  });

  it('is asked with no dot first only when it was enough the last time (M234, run 648)', () => {
    const state = createScaffold();
    const after = (...found: boolean[]) => (fire(state, ...found), askOutright(state, 4));
    expect(askOutright(state, 4)).toBe(false);
    expect(after(true)).toBe(true);
    expect(after(false)).toBe(false);
    // Asked again and still not enough: it rests, and has its dot when it is next met.
    expect(after(false)).toBe(false);
    expect(claimOf(state, 4)).toBeNull();
    expect(after(true)).toBe(true);
    // A letter the walk has taken away is asked for whatever the fire has heard.
    expect(askOutright(practise(createScaffold(), 4, 60), 4)).toBe(true);
  });
});
