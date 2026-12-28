import { describe, expect, it } from 'vitest';
import { ANSWER_GAP_MS, birdPitchHz, FLIGHT_MOST, LINE_MIN_NOTES, RoadAnswer, songLines } from './roadAnswer';
import { beatIntervalMs } from './beats';
import { expandSong, songDurationMs } from './song';
import { BOOK_TWO_SONGS, HOT_CROSS_BUNS, MARY_HAD_A_LITTLE_LAMB, SONGS } from './songs';

const BPM = 92;
const all = [...SONGS, ...BOOK_TWO_SONGS];

/** Play `passes` of a song, answering the notes `plays` says yes to. */
function walk(song: (typeof all)[number], passes: number, plays: (i: number) => boolean) {
  const answer = new RoadAnswer();
  answer.begin(song);
  const got: { ms: number; birds: number }[] = [];
  for (let pass = 0; pass < passes; pass++) {
    const beats = expandSong(song, BPM, pass * songDurationMs(song, BPM), pass * song.notes.length);
    for (const beat of beats) {
      if (beat.rest || !plays(beat.index)) continue;
      const birds = answer.hit(beat.index, beat.hitTimeMs);
      if (birds > 0) got.push({ ms: beat.hitTimeMs, birds });
    }
  }
  return got;
}

describe('the lines of a tune', () => {
  it.each(all.map((s) => [s.id, s] as const))('%s: every note is in one line, in order', (_id, song) => {
    const lines = songLines(song);
    if (process.env.PRINT) console.log(song.id, lines.map((l) => l.length).join(' '));
    const sounding = song.notes.flatMap((n, i) => (n.rest ? [] : [i]));
    expect(lines.flat()).toEqual(sounding);
    for (const line of lines) expect(line.length).toBeGreaterThanOrEqual(Math.min(LINE_MIN_NOTES, sounding.length));
  });

  it('breathes where a singer would', () => {
    expect(songLines(MARY_HAD_A_LITTLE_LAMB).map((l) => l.length)).toEqual([7, 6, 13]);
  });
});

describe('the answer', () => {
  it.each(all.map((s) => [s.id, s] as const))('%s: comes in the first 20 s, and again before the busk', (_id, song) => {
    const got = walk(song, 12, () => true);
    expect(got[0].ms).toBeLessThan(20000);
    expect(got.filter((g) => g.ms < 100000).length).toBeGreaterThanOrEqual(3);
    got.slice(1).forEach((g, i) => expect(g.ms - got[i].ms).toBeGreaterThanOrEqual(ANSWER_GAP_MS));
    for (const { birds } of got) expect(birds).toBeLessThanOrEqual(FLIGHT_MOST);
  });

  it('forgives a missed note, and does not answer a line mostly missed', () => {
    expect(walk(MARY_HAD_A_LITTLE_LAMB, 1, (i) => i !== 2)).toHaveLength(1);
    expect(walk(MARY_HAD_A_LITTLE_LAMB, 4, (i) => i % 2 === 0)).toHaveLength(0);
    expect(walk(MARY_HAD_A_LITTLE_LAMB, 4, () => false)).toHaveLength(0);
  });

  it('does not count notes of an earlier line, or of the pass before', () => {
    const answer = new RoadAnswer();
    answer.begin(MARY_HAD_A_LITTLE_LAMB);
    for (let i = 0; i < 6; i++) answer.hit(i, i * beatIntervalMs(BPM));
    expect(answer.hit(MARY_HAD_A_LITTLE_LAMB.notes.length + 6, 30000)).toBe(0);
  });

  it('stays quiet when the road has something else coming, and may answer the next line', () => {
    const answer = new RoadAnswer();
    answer.begin(MARY_HAD_A_LITTLE_LAMB);
    for (let i = 0; i < 6; i++) answer.hit(i, i * 600);
    expect(answer.hit(6, 3600, false)).toBe(0);
    for (let i = 7; i < 12; i++) answer.hit(i, i * 600);
    expect(answer.hit(12, 7200)).toBeGreaterThan(0);
  });

  it('sings the same note, higher', () => {
    for (const hz of [261.63, 440, 783.99, 1046.5]) {
      const up = birdPitchHz(hz);
      expect(up).toBeGreaterThanOrEqual(1700);
      expect(up).toBeLessThan(3400);
      expect(Math.log2(up / hz) % 1).toBeCloseTo(0, 9);
    }
  });

  it('goes on with the lines of another tune, and keeps its gap across the change', () => {
    const answer = new RoadAnswer();
    answer.begin(MARY_HAD_A_LITTLE_LAMB);
    songLines(MARY_HAD_A_LITTLE_LAMB)[0].forEach((i) => answer.hit(i, 5000));
    const from = MARY_HAD_A_LITTLE_LAMB.notes.length * 2;
    const play = (line: number[], ms: number) => line.map((i) => answer.hit(from + i, ms)).at(-1);
    answer.change(HOT_CROSS_BUNS, from);
    const [first] = songLines(HOT_CROSS_BUNS);
    expect(play(first, 5000 + ANSWER_GAP_MS - 1)).toBe(0);
    expect(play(first, 5000 + ANSWER_GAP_MS)).toBeGreaterThan(0);
  });
});
