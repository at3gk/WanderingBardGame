import { describe, expect, it } from 'vitest';
import { GIVE_UP_MS, IN_STEP_MS, OutOfStep, PATIENT_NOTES, TuneWait } from './tuneWait';
import {
  DEFAULT_PERFORMANCE_CONFIG,
  WALK_PERFORMANCE_CONFIG,
  applyJudgement,
  createPerformance,
  judge,
  pickBeat,
  tickPerformance,
} from './performance';
import { extendWalkTune, startWalkTune } from './walk';
import { SONGS } from './songs';
import { staffStepAt } from './notation';
import { createScaffold, encounter, passedBy } from './scaffold';

/**
 * Somebody who looks at a note, sees it reach the barline, and only then taps
 * (run 513). Joined up as RoadStage joins it: tap, judge, wait, a tune at 92.
 */
function play(songId: string, opts: { delayMs: number; busk?: boolean; follows?: boolean; plays?: (n: number) => boolean; seeks?: (n: number) => boolean; costs?: boolean }) {
  const song = SONGS.find((s) => s.id === songId)!;
  const config = opts.busk ? DEFAULT_PERFORMANCE_CONFIG : WALK_PERFORMANCE_CONFIG;
  const tune = startWalkTune(song, 92);
  const perf = createPerformance();
  const wait = new TuneWait();
  const step = new OutOfStep();
  const scaffold = createScaffold();
  if (!opts.busk) wait.begin(tune.beats, 0);
  let seed = 7;
  const wobble = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed / 2 ** 32 - 0.5) * opts.delayMs * 0.6;
  };
  let raw = 0;
  let tapAt = -1;
  let looked = -1;
  let lastTap = Number.NEGATIVE_INFINITY;
  let asked = 0;
  let meant = 0;
  let everFollowed = false;
  const follow = () => {
    if (opts.follows === false || !step.lost || wait.beat) return;
    step.forget();
    wait.follow(tune.beats, wait.clock(raw), perf.noteIndex);
    everFollowed = true;
  };
  for (let t = 0; t < 60_000; t += 16) {
    raw += 16;
    const now = wait.clock(raw);
    if (wait.tick(raw, 16)) raw = now;
    extendWalkTune(tune, now);
    if (tapAt < 0) {
      const next = tune.beats.find(
        (b) => !b.rest && b.index >= perf.noteIndex && b.index > looked && b.hitTimeMs >= now - 200,
      );
      if (next && now >= next.hitTimeMs) {
        looked = next.index;
        const n = asked++;
        const slow = opts.seeks?.(n) ? 700 : 0;
        if (opts.plays?.(n) !== false) tapAt = t + Math.max(0, opts.delayMs + slow + wobble());
      }
    }
    if (tapAt >= 0 && t >= tapAt) {
      tapAt = -1;
      lastTap = t;
      const beat = pickBeat(perf, tune.beats, now, config);
      if (!beat) step.tapped(false);
      else {
        const how = judge(beat, now, config);
        applyJudgement(perf, how, config, { beatIndex: beat.index });
        const inTime = !wait.foundLate && (how === 'perfect' || how === 'good');
        step.tapped(inTime);
        const place = staffStepAt(beat.semitone) as number;
        if (inTime) encounter(scaffold, place);
        else if (wait.sought && opts.costs !== false) passedBy(scaffold, place);
        wait.played(tune.beats, beat.index);
        if (beat.index === looked) meant += 1;
        looked = Math.max(looked, beat.index);
      }
      follow();
    }
    const { missed } = tickPerformance(perf, now, tune.beats, config);
    if (t - lastTap < 4000) {
      for (const index of missed) {
        step.wentBy();
        passedBy(scaffold, staffStepAt(tune.beats.find((b) => b.index === index)!.semitone) as number);
      }
    }
    follow();
  }
  return { hits: perf.hits, meant, misses: perf.misses, everFollowed, today: Object.values(scaffold.positions).reduce((sum, p) => sum + p.gained, 0) };
}

describe('the tune goes at the pace of whoever is playing', () => {
  it('used to sound the wrong note for somebody half a second slow', () => {
    // Kept as the reason for all this: without following, most taps that sound
    // sound a note the player was not looking at.
    const before = play('mary', { delayMs: 600, busk: true, follows: false });
    expect(before.meant / before.hits).toBeLessThan(0.3);
    expect(before.misses).toBeGreaterThan(before.hits / 2);
  });

  for (const songId of ['mary', 'oldman', 'row']) {
    for (const delayMs of [450, 600, 800, 1100]) {
      it(`plays the note they look at: ${songId}, ${delayMs} ms slow`, () => {
        const walk = play(songId, { delayMs });
        expect(walk.meant).toBe(walk.hits);
        expect(walk.misses).toBe(0);
        // A busk starts at the tune's own pace, so it has to notice first.
        const busk = play(songId, { delayMs, busk: true });
        expect(busk.everFollowed).toBe(true);
        expect(busk.meant / busk.hits).toBeGreaterThan(0.8);
      });
    }
  }

  it('never touches the tune of somebody in time, or a little behind it', () => {
    for (const delayMs of [0, 100, 200]) {
      for (const busk of [true, false]) {
        const out = play('mary', { delayMs, busk });
        expect(out.everFollowed).toBe(false);
        // Sixty seconds at 92, all of it at full speed but the first note.
        expect(out.hits).toBeGreaterThan(70);
      }
    }
  });

  it('lets somebody look at the view and play one note in three', () => {
    const out = play('mary', { delayMs: 60, busk: true, plays: (n) => n % 3 === 0 });
    expect(out.everFollowed).toBe(false);
  });
});

describe('a letter goes from a place found in time, not from one the tune waited for (M169, run 592)', () => {
  /** What a minute of every tune in the first book takes off the letters, for somebody who finds `inFive` notes of five in time. */
  const today = (inFive: number, costs: boolean) =>
    SONGS.reduce((sum, { id }) => sum + play(id, { delayMs: 40, seeks: (n) => (n * 7) % 5 >= inFive, costs }).today, 0);

  it('took letters from a child finding three notes in five nearly as fast as from anybody', () => {
    // Kept as the reason: a note found only because the tune stood still cost nothing.
    expect(today(3, false) / today(5, true)).toBeGreaterThan(0.75);
  });

  it('now leaves that child most of them', () => {
    expect(today(3, true) / today(5, true)).toBeLessThan(0.4);
  });

  it('changes nothing for somebody who finds four in five', () => {
    expect(today(4, true)).toBe(today(4, false));
  });
});

const beats = Array.from({ length: 30 }, (_, i) => ({ index: i, hitTimeMs: 650 * (i + 1) }));

describe('following', () => {
  it('goes on while notes are found late, and ends a few notes after they are not', () => {
    const wait = new TuneWait();
    wait.follow(beats, 0);
    for (let i = 0; i < 10; i++) {
      wait.tick(beats[i].hitTimeMs, IN_STEP_MS + 1);
      wait.played(beats, i);
      expect(wait.beat?.index).toBe(i + 1);
    }
    for (let i = 10; i < 10 + PATIENT_NOTES; i++) {
      expect(wait.following).toBe(true);
      wait.played(beats, i);
    }
    expect(wait.beat).toBeNull();
    expect(wait.following).toBe(false);
  });

  it('never waits for a note already played a little early', () => {
    const wait = new TuneWait();
    wait.follow(beats, 600, 1);
    expect(wait.beat?.index).toBe(1);
  });

  it('keeps the bard walking through a short wait', () => {
    const wait = new TuneWait();
    wait.follow(beats, 0);
    wait.tick(650, 700);
    expect(wait.standing).toBe(false);
    wait.tick(650, 900);
    expect(wait.standing).toBe(true);
  });

  it('is not started by the first note of a visit, which is late for everybody', () => {
    const wait = new TuneWait();
    wait.begin(beats, 0);
    wait.tick(650, 5000);
    wait.played(beats, 0);
    expect(wait.following).toBe(false);
  });

  it('knows a note it had to wait for from one found in time, and from a first one (run 592)', () => {
    // Only the first kind takes back a step: without the waiting it would have gone by.
    const wait = new TuneWait();
    wait.follow(beats, 0);
    wait.tick(650, IN_STEP_MS + 1);
    expect(wait.sought).toBe(false);
    wait.played(beats, 0);
    wait.tick(1300, IN_STEP_MS - 50);
    expect(wait.sought).toBe(false);
    wait.tick(1300, 100);
    expect(wait.sought).toBe(true);
    wait.played(beats, 1);
    expect(wait.sought).toBe(false);
  });

  it('outlives the tune it began in, unless the phone was put down', () => {
    const wait = new TuneWait();
    wait.follow(beats, 0);
    wait.cancel();
    expect(wait.following).toBe(true);
    wait.follow(beats, 0);
    wait.tick(650, GIVE_UP_MS + 1);
    expect(wait.abandoned).toBe(true);
    wait.giveUp();
    expect(wait.beat).toBeNull();
    expect(wait.following).toBe(false);
  });

  it('never gives up on a note waiting after an interruption', () => {
    const wait = new TuneWait();
    wait.follow(beats, 0);
    wait.pickUp(beats, 0);
    wait.tick(650, GIVE_UP_MS * 10);
    expect(wait.abandoned).toBe(false);
  });
});

describe('OutOfStep', () => {
  it('needs both signs: notes gone by, and taps that missed them', () => {
    const gone = new OutOfStep();
    for (let i = 0; i < 8; i++) gone.wentBy();
    expect(gone.lost).toBe(false);
    const drumming = new OutOfStep();
    for (let i = 0; i < 8; i++) drumming.tapped(i % 2 === 0);
    expect(drumming.lost).toBe(false);
    const both = new OutOfStep();
    both.wentBy();
    both.tapped(false);
    both.wentBy();
    expect(both.lost).toBe(false);
    both.tapped(false);
    expect(both.lost).toBe(true);
    both.forget();
    expect(both.lost).toBe(false);
  });

  it('sees somebody a whole beat behind, whose every tap lands on the next note', () => {
    const step = new OutOfStep();
    for (let i = 0; i < 3; i++) {
      step.tapped(true);
      step.wentBy();
    }
    expect(step.lost).toBe(true);
    const oneInThree = new OutOfStep();
    for (let i = 0; i < 12; i++) {
      if (i % 3 === 0) oneInThree.tapped(true);
      else oneInThree.wentBy();
      expect(oneInThree.lost).toBe(false);
    }
  });

  it('forgets a fumble once the next line goes well', () => {
    const step = new OutOfStep();
    step.wentBy();
    step.tapped(false);
    step.wentBy();
    for (let i = 0; i < 7; i++) step.tapped(true);
    step.tapped(false);
    expect(step.lost).toBe(false);
  });
});
