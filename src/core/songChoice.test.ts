import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { bookTwoTune, songForPass, songOnRoad, tuneOnTheWay } from './songChoice';
import { SONGS_BY_BIOME, SONGS } from './songs';
import { FESTIVAL_LEGS } from './journey';
import { dailySeed, dayKey } from './rng';
import { biomeAt, generateRoad } from './road';
import { MIN_CUSTOM_SONG_NOTES, saveCustomSong } from './customSongs';

// Same in-memory localStorage stub customSongs.test.ts uses — the node test
// environment has none.
function memoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (k: string) => map.get(k) ?? null,
    key: (i: number) => [...map.keys()][i] ?? null,
    removeItem: (k: string) => void map.delete(k),
    setItem: (k: string, v: string) => void map.set(k, String(v)),
  };
}

/** Sixteen quarter notes, in range, filling exactly 4 bars of 4/4 — a minimal valid tune (same shape customSongs.test.ts uses). */
function validSteps(): number[] {
  const steps: number[] = [];
  for (let i = 0; i < MIN_CUSTOM_SONG_NOTES; i++) steps.push(i % 8);
  return steps;
}

describe('choosing one song to learn', () => {
  it('plays the chosen song on every pass, whatever the biome says', () => {
    // The whole point: repetition is how the letters come off its notes.
    for (let pass = 0; pass < 6; pass++) {
      for (const biomeId of Object.keys(SONGS_BY_BIOME)) {
        expect(songForPass('twinkle', biomeId, pass).id).toBe('twinkle');
      }
    }
  });

  it('wanders when nothing is chosen — the original rotation, untouched', () => {
    const village = SONGS_BY_BIOME.village;
    for (let pass = 0; pass < village.length * 2; pass++) {
      expect(songForPass(null, 'village', pass).id).toBe(village[pass % village.length].id);
    }
  });

  it('falls back to wandering for a song id that no longer exists', () => {
    // A saved choice outlives the songbook; dropping a song must not brick
    // a returning child's game.
    expect(songForPass('a-song-that-was-cut', 'village', 0).id).toBe(SONGS_BY_BIOME.village[0].id);
  });
});

describe('Book Two resolution (task 165)', () => {
  it('resolves a pinned Book Two song like any other, in every biome the road passes', () => {
    const bonnie = BOOK_TWO_SONGS[0];
    for (const biomeId of Object.keys(SONGS_BY_BIOME)) {
      expect(songForPass(bonnie.id, biomeId, 0).id).toBe(bonnie.id);
    }
  });

  it('keeps the rotation itself Book One — wandering never deals a keyed song', () => {
    for (const biome of ['village', 'forest', 'riverside']) {
      for (let pass = 0; pass < 8; pass++) {
        expect(songForPass(null, biome, pass).key).toBeUndefined();
      }
    }
  });
});

describe('a family\'s own song resolves too (task 176)', () => {
  beforeEach(() => {
    (globalThis as { localStorage?: Storage }).localStorage = memoryStorage();
  });

  afterEach(() => {
    delete (globalThis as { localStorage?: Storage }).localStorage;
  });

  it('plays a saved custom song on every pass, whatever the biome says', () => {
    const result = saveCustomSong('Test Tune', validSteps());
    if ('error' in result) throw new Error(result.error);
    for (const biomeId of Object.keys(SONGS_BY_BIOME)) {
      expect(songForPass(result.song.id, biomeId, 0).id).toBe(result.song.id);
    }
  });

  it('falls back to wandering for a custom id that is no longer saved', () => {
    expect(songForPass('custom:gone', 'village', 0).id).toBe(SONGS_BY_BIOME.village[0].id);
  });

});

import { BOOK_TWO_SONGS } from './songs';

describe('the second tune of a morning (M113)', () => {
  it('is neither the one before it nor the one after the busk', () => {
    for (const biome of Object.keys(SONGS_BY_BIOME)) {
      for (let fires = 0; fires < 8; fires++) {
        const first = songOnRoad(null, biome, fires, 0, biome);
        const other = tuneOnTheWay(first, null, biome, fires, 0);
        expect(other).not.toBeNull();
        expect([first.id, songOnRoad(null, biome, fires, 1, biome).id]).not.toContain(other!.id);
      }
    }
  });

  it('never comes to a chosen tune, nor after the busk', () => {
    const twinkle = SONGS.find((s) => s.id === 'twinkle')!;
    expect(tuneOnTheWay(twinkle, 'twinkle', 'village', 0, 0)).toBeNull();
    expect(tuneOnTheWay(twinkle, null, 'village', 0, 1)).toBeNull();
  });
});

describe('Book Two on the road, after the festival (M154)', () => {
  it('sets out with one of its tunes each leg, and plays the land\'s after the busk', () => {
    const opened: string[] = [];
    for (let fires = FESTIVAL_LEGS; fires < FESTIVAL_LEGS + 14; fires++) {
      const first = songOnRoad(null, 'forest', fires, 0, 'forest');
      opened.push(first.id);
      expect(tuneOnTheWay(first, null, 'forest', fires, 0), 'it is played as far as the busk').toBeNull();
      for (const passed of [1, 2, 3]) expect(SONGS_BY_BIOME.forest).toContain(songOnRoad(null, 'forest', fires, passed, 'forest'));
    }
    const book = BOOK_TWO_SONGS.map((song) => song.id);
    expect(opened).toEqual([...book, ...book]);
  });

  it('waits for the festival, and never takes the place of a chosen tune', () => {
    for (let fires = 0; fires < FESTIVAL_LEGS; fires++) expect(bookTwoTune(fires, 0)).toBeNull();
    expect(songOnRoad('twinkle', 'village', FESTIVAL_LEGS, 0, 'village').id).toBe('twinkle');
    expect(songOnRoad('a-song-that-was-cut', 'village', FESTIVAL_LEGS, 0, 'village').id).toBe(BOOK_TWO_SONGS[0].id);
  });
});

describe('the end of a leg (M159)', () => {
  it('never comes back to the tune it set out with, on any road before Book Two', () => {
    let longLegs = 0;
    for (let day = 0; day < 60; day++) {
      const date = new Date(Date.UTC(2026, 11, 24 + day));
      const road = generateRoad(dailySeed(date), dayKey(date));
      const home = biomeAt(road, 0);
      for (let fires = 0; fires < FESTIVAL_LEGS; fires++) {
        let from = 0;
        const played = road.stops.map((stop, passed) => {
          const id = songOnRoad(null, biomeAt(road, from), fires, passed, home).id;
          from = stop.s;
          return id;
        });
        if (played.length > 4) longLegs++;
        expect(played.slice(1), `day ${day}, fire ${fires}`).not.toContain(played[0]);
        // Nor the same one twice running, which is what leaving one out could do.
        played.slice(1).forEach((id, i) => expect(id).not.toBe(played[i]));
      }
    }
    expect(longLegs).toBeGreaterThan(0);
  });

  it('ends the first leg on the tune heard once, right after the busk', () => {
    const first = [0, 1, 2, 3, 4].map((passed) => songOnRoad(null, 'forest', 0, passed, 'riverside').id);
    expect(first).toEqual(['mary', 'oldman', 'buns', 'row', 'oldman']);
  });

  it('takes nothing out where the land has changed, after Book Two, or from a chosen tune', () => {
    expect(songOnRoad(null, 'forest', 4, 4, 'village')).toBe(SONGS_BY_BIOME.forest[0]);
    expect(songOnRoad(null, 'forest', FESTIVAL_LEGS, 4, 'forest')).toBe(SONGS_BY_BIOME.forest[(FESTIVAL_LEGS + 4) % 4]);
    expect(songOnRoad('twinkle', 'village', 0, 4, 'village').id).toBe('twinkle');
  });
});
