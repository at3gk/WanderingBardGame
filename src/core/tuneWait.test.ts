import { describe, expect, it } from 'vitest';
import { PATIENT_NOTES, STAND_AFTER_MS, TuneWait } from './tuneWait';
import { WALK_PERFORMANCE_CONFIG, createPerformance, judge, pickBeat, tickPerformance } from './performance';

const beats = Array.from({ length: 12 }, (_, i) => ({
  index: i,
  hitTimeMs: 650 * (i + 1),
  ...(i === 2 ? { rest: true } : {}),
}));

describe('the tune waits for the player', () => {
  it('holds the clock at the first note for as long as nobody taps', () => {
    const wait = new TuneWait();
    wait.begin(beats, 0);
    const perf = createPerformance();
    for (let raw = 0; raw < 60_000; raw += 16) {
      const now = wait.clock(raw);
      wait.tick(raw, 16);
      expect(tickPerformance(perf, now, beats, WALK_PERFORMANCE_CONFIG).missed).toEqual([]);
    }
    expect(wait.clock(60_000)).toBe(650);
    expect(perf.misses).toBe(0);
    expect(pickBeat(perf, beats, wait.clock(60_000))?.index).toBe(0);
    expect(judge(beats[0], wait.clock(60_000))).toBe('perfect');
  });

  it('waits for a few notes, stepping over a rest, then lets the tune run', () => {
    const wait = new TuneWait();
    wait.begin(beats, 0);
    const asked: number[] = [];
    while (wait.beat) {
      asked.push(wait.beat.index);
      wait.played(beats, wait.beat.index);
    }
    expect(asked).toEqual([0, 1, 3, 4]);
    expect(asked).toHaveLength(PATIENT_NOTES);
    expect(wait.clock(99_999)).toBe(99_999);
  });

  it('never slows somebody who plays in time', () => {
    const wait = new TuneWait();
    wait.begin(beats, 0);
    expect(wait.tick(600, 16)).toBe(false);
    wait.played(beats, 0);
    expect(wait.clock(700)).toBe(700);
  });

  it('starts from the next note to come, not one already going by', () => {
    const wait = new TuneWait();
    wait.begin(beats, 660);
    expect(wait.beat?.index).toBe(1);
    // The one going by can still be caught, and does not use up the wait.
    wait.played(beats, 0);
    expect(wait.beat?.index).toBe(1);
  });

  it('stands the bard still at once for the first note, later only if it drags on', () => {
    const wait = new TuneWait();
    wait.begin(beats, 0);
    expect(wait.standing).toBe(false);
    wait.tick(650, 16);
    expect(wait.standing).toBe(true);
    wait.played(beats, 0);
    wait.tick(1300, 16);
    expect(wait.standing).toBe(false);
    wait.tick(1300, STAND_AFTER_MS);
    expect(wait.standing).toBe(true);
  });

  it('cancels', () => {
    const wait = new TuneWait();
    wait.begin(beats, 0);
    wait.cancel();
    expect(wait.beat).toBeNull();
    expect(wait.tick(9999, 16)).toBe(false);
  });

  it('has nothing to wait for in a tune of rests', () => {
    const wait = new TuneWait();
    wait.begin([{ index: 0, hitTimeMs: 5, rest: true }], 0);
    expect(wait.clock(50)).toBe(50);
  });
});

describe('pickUp, after an interruption', () => {
  const beats = [0, 500, 1000, 1500].map((hitTimeMs, index) => ({ index, hitTimeMs }));

  it('gives back the first unsettled note, however far the clock has run past it', () => {
    const wait = new TuneWait();
    wait.pickUp(beats, 2);
    expect(wait.beat?.index).toBe(2);
    expect(wait.clock(1700)).toBe(1000);
  });

  it('never asks again for a note already settled', () => {
    const wait = new TuneWait();
    wait.pickUp(beats, 3);
    expect(wait.beat?.index).toBe(3);
  });

  it('keeps the note that was already being waited for', () => {
    const wait = new TuneWait();
    wait.begin(beats, 0);
    wait.pickUp(beats, 2);
    expect(wait.beat?.index).toBe(0);
  });

  it('steps back to a note just gone past, when it was already waiting for the one after', () => {
    // The bard stopped 40 ms after note 1, which could still be tapped: he waits for
    // note 2. Leaving now must not let note 1 go by on the way back (run 473).
    const wait = new TuneWait();
    wait.begin(beats, 540);
    expect(wait.beat?.index).toBe(2);
    wait.pickUp(beats, 1);
    expect(wait.beat?.index).toBe(1);
    expect(wait.clock(5000)).toBe(500);
  });
});
