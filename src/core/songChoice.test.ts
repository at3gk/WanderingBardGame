import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { bookTwoTune, songForPass, songOnRoad, tuneOnTheWay } from './songChoice';
import { SONGS_BY_BIOME, SONGS } from './songs';
import { FESTIVAL_LEGS } from './journey';
import { dailySeed, dayKey } from './rng';
import { biomeAt, generateRoad, type DailyRoad } from './road';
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

/** Sixty days of roads. */
const ROADS = Array.from({ length: 60 }, (_, day) => {
  const date = new Date(Date.UTC(2026, 11, 24 + day));
  return generateRoad(dailySeed(date), dayKey(date));
});
/** Everything a leg plays, in order: the two on the way to the busk, then one for each stretch. */
const leg = (road: DailyRoad, fires: number): string[] => {
  const [first, ...rest] = road.stops.map((_, passed) => songOnRoad(null, road, fires, passed));
  const other = tuneOnTheWay(first, null, road, fires, 0);
  return [first, ...(other ? [other] : []), ...rest].map((song) => song.id);
};

describe('the second tune of a morning (M113)', () => {
  it('never comes to a chosen tune, nor after the busk', () => {
    const twinkle = SONGS.find((s) => s.id === 'twinkle')!;
    expect(tuneOnTheWay(twinkle, 'twinkle', ROADS[0], 0, 0)).toBeNull();
    expect(tuneOnTheWay(twinkle, null, ROADS[0], 0, 1)).toBeNull();
    expect(tuneOnTheWay(twinkle, null, ROADS[0], 0, 0)?.id).toBe('buns');
  });
});

describe('the first three legs (M152, M159)', () => {
  it('climb the staff on every road, and the first ends on the tune heard once', () => {
    for (const road of ROADS) {
      const five = road.stops.length + 1;
      expect(leg(road, 0)).toEqual(['mary', 'buns', 'oldman', 'buns', 'row', 'oldman'].slice(0, five));
      expect(leg(road, 1)).toEqual(['oldman', 'row', 'frere', 'mulberry', 'twinkle', 'london'].slice(0, five));
      expect(leg(road, 2)).toEqual(['frere', 'twinkle', 'spider', 'ode', 'jingle', 'macdonald'].slice(0, five));
    }
  });
});

describe('whose turn it is (M174)', () => {
  const legs = (fires: number, day: number) => leg(ROADS[day], fires);

  it('plays no tune twice on a leg, and none on two legs running, whatever roads they are', () => {
    for (let day = 0; day < ROADS.length; day++) {
      for (let fires = 3; fires < FESTIVAL_LEGS * 3; fires++) {
        const tonight = legs(fires, day);
        expect(new Set(tonight).size, `day ${day}, fire ${fires}: ${tonight}`).toBe(tonight.length);
        const next = legs(fires + 1, (day * 7 + fires) % ROADS.length);
        expect(tonight.filter((id) => next.includes(id)), `day ${day}, fire ${fires}`).toEqual([]);
      }
    }
  });

  it('brings every one of them back on the next leg but one, until the festival', () => {
    for (const road of ROADS) {
      if (road.stops.length < 5) continue;
      for (let fires = 3; fires + 2 < FESTIVAL_LEGS; fires++) expect(legs(fires + 2, fires).sort()).toEqual(leg(road, fires).sort());
    }
  });

  it('lets the land it sets out in choose, and not the same way two turns running', () => {
    for (const road of ROADS) {
      const home = SONGS_BY_BIOME[biomeAt(road, 0)].map((song) => song.id);
      for (let fires = 3; fires + 2 < FESTIVAL_LEGS; fires++) {
        expect(home).toContain(leg(road, fires)[0]);
        expect(leg(road, fires + 2)[0]).not.toBe(leg(road, fires)[0]);
      }
    }
  });

  it('gives way to a chosen tune everywhere, and is there past the last stop', () => {
    for (const passed of [0, 1, 4]) expect(songOnRoad('twinkle', ROADS[0], 5, passed).id).toBe('twinkle');
    for (const fires of [0, 5, FESTIVAL_LEGS]) expect(songOnRoad(null, ROADS[0], fires, 9)).toBeDefined();
  });
});

describe('Book Two on the road, after the festival (M154)', () => {
  it('sets out with one of its tunes each leg, and plays the first book after the busk', () => {
    const book = BOOK_TWO_SONGS.map((song) => song.id);
    const opened: string[] = [];
    for (let fires = FESTIVAL_LEGS; fires < FESTIVAL_LEGS + 14; fires++) {
      const road = ROADS[fires];
      const first = songOnRoad(null, road, fires, 0);
      opened.push(first.id);
      expect(tuneOnTheWay(first, null, road, fires, 0), 'it is played as far as the busk').toBeNull();
      for (const passed of [1, 2, 3]) expect(SONGS).toContain(songOnRoad(null, road, fires, passed));
    }
    expect(opened).toEqual([...book, ...book]);
  });

  it('waits for the festival, and never takes the place of a chosen tune', () => {
    for (let fires = 0; fires < FESTIVAL_LEGS; fires++) expect(bookTwoTune(fires, 0)).toBeNull();
    expect(songOnRoad('twinkle', ROADS[0], FESTIVAL_LEGS, 0).id).toBe('twinkle');
    expect(songOnRoad('a-song-that-was-cut', ROADS[0], FESTIVAL_LEGS, 0).id).toBe(BOOK_TWO_SONGS[0].id);
  });
});
