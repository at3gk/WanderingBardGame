import { describe, expect, it } from 'vitest';
import { expandSong, songDurationMs } from '../core/song';
import { SONGS } from '../core/songs';
import { nextBarAt } from './adaptive';
import { crowdBeats, crowdParts, firstBarMs, joinsAt, soundsOn } from './crowdPart';

describe('crowdParts', () => {
  const free = { handsFree: true, child: false };
  const full = { handsFree: false, child: false };
  const child = { handsFree: true, child: true };

  it('gives everybody something of their own', () => {
    expect(crowdParts([free, free, full, child])).toEqual(['foot', 'hands', 'low voice', 'voice']);
    expect(crowdParts([])).toEqual([]);
  });

  it('never has a full pair of hands clapping, and keeps the part for free ones', () => {
    expect(crowdParts([free, full, free])).toEqual(['foot', 'low voice', 'hands']);
    expect(crowdParts([full, full])).toEqual(['foot', 'low voice']);
  });

  it('gives the high voice to a child and the low one to anybody grown', () => {
    expect(crowdParts([full, free, child, full])).toEqual(['foot', 'hands', 'voice', 'low voice']);
    expect(crowdParts([full, free, full, full])).toEqual(['foot', 'hands', 'low voice', 'low voice']);
  });
});

describe('crowdBeats', () => {
  it('starts with the first note and ends before the last one is over', () => {
    for (const song of SONGS) {
      const beats = crowdBeats(song, 92, 2);
      const notes = [...expandSong(song, 92), ...expandSong(song, 92, songDurationMs(song, 92))];
      expect(beats[0].atMs).toBeCloseTo(notes[0].hitTimeMs);
      const interval = 60000 / 92;
      expect(beats[beats.length - 1].atMs).toBeLessThan(
        notes[notes.length - 1].hitTimeMs + notes[notes.length - 1].beats * interval,
      );
    }
  });

  it('stamps where the bar begins, after any pickup, on every pass', () => {
    for (const song of SONGS) {
      const pickup = song.pickupBeats ?? 0;
      const beats = crowdBeats(song, 60, 3);
      beats.forEach((beat, k) => {
        const fromBar = k - pickup;
        expect(beat.inBar).toBe(((fromBar % song.beatsPerBar) + song.beatsPerBar) % song.beatsPerBar);
      });
      expect(beats.filter((b) => b.inBar === 0).every((b) => b.strong)).toBe(true);
    }
  });

  it('gives each beat to the foot or the hands, never both', () => {
    for (const beat of crowdBeats(SONGS[0], 92, 1)) {
      expect(soundsOn('foot', beat)).not.toBe(soundsOn('hands', beat));
      expect(soundsOn('voice', beat)).toBe(false);
    }
  });
});

it('people come in on a bar, and not at all when none is left', () => {
  const beats = crowdBeats(SONGS[0], 92, 1);
  const at = joinsAt(beats, 1000);
  expect(at).toBeGreaterThan(1000);
  expect(beats.find((b) => b.atMs === at)?.inBar).toBe(0);
  expect(joinsAt(beats, 1e9)).toBe(Infinity);
});

it('the backing comes in on the same bars as the people, pass after pass (run 472)', () => {
  for (const song of SONGS) {
    const barSec = (60 / 92) * song.beatsPerBar;
    for (const beat of crowdBeats(song, 92, 3).filter((b) => b.inBar === 0)) {
      const justBefore = beat.atMs / 1000 - 0.05;
      expect(nextBarAt(justBefore, firstBarMs(song, 92) / 1000, barSec), song.id).toBeCloseTo(beat.atMs / 1000, 6);
    }
  }
});
