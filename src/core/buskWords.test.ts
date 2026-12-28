import { describe, expect, it } from 'vitest';
import { crowdParts, type CrowdPart } from '../audio/crowdPart';
import { readingHoldSec, wordCount } from '../ui/readingHold';
import { buskThanks, type Listener, type ListenerKind, NOT_AGAIN_FIRES } from './buskWords';
import { FESTIVAL_LEGS } from './journey';
import {
  applyJudgement,
  createBuskCrowd,
  createPerformance,
  judge,
  lateWindowMs,
  performanceSummary,
  pickBeat,
  tickBuskCrowd,
  tickPerformance,
} from './performance';
import { dailySeed, dayKey, mulberry32 } from './rng';
import { biomeAt, generateRoad } from './road';
import { expandSong, songDurationMs } from './song';
import { rotationPass, songForPass } from './songChoice';

const KINDS: ListenerKind[] = ['walker', 'elder', 'child', 'pedlar'];
const PARTS: (CrowdPart | null)[] = ['foot', 'hands', 'low voice', 'voice', null];
const summaryOf = (hits: number, misses: number, peakWarmth: number) =>
  performanceSummary({ ...createPerformance(), hits, misses, peakWarmth, bestStreak: hits });
const SUMMARIES = [0, 0.2, 0.5, 0.7, 0.95].flatMap((warmth) => [[0, 0], [0, 12], [8, 14], [40, 2]].map(([h, m]) => summaryOf(h, m, warmth)));

describe('the words when a busk ends', () => {
  const all = SUMMARIES.flatMap((summary) =>
    [1, 2, 4].flatMap((present) =>
      PARTS.flatMap((part) =>
        KINDS.flatMap((_, turn) =>
          Array.from({ length: 24 }, (_, fires) => {
            const listeners: Listener[] = Array.from({ length: present }, (_, i) => ({ kind: KINDS[(i + turn) % 4], part }));
            return { summary, present, listeners, ...buskThanks(summary, { capacity: 4, present }, listeners, fires) };
          }),
        ),
      ),
    ),
  );

  it('are read before the bard walks on, and never a grade', () => {
    for (const { said } of all) {
      expect(wordCount(said), said).toBeLessThanOrEqual(8);
      expect(readingHoldSec(said, 3), said).toBeLessThan(3.6);
      expect(said).toMatch(/^[A-Z][ -~]*\.$/);
      expect(said).not.toMatch(/!|[0-9%]|fail|lose|lost|poor|score|perfect|amazing/i);
    }
  });

  it('never count one person as a crowd, or a crowd as nobody', () => {
    for (const { said, present } of all) {
      if (present === 1) expect(said).not.toMatch(/Everybody|crowd,|people|They|whole road/);
      expect(said).not.toMatch(/for yourself/);
    }
    expect(buskThanks(summaryOf(8, 14, 0), createBuskCrowd(0)).said).toMatch(/for yourself/);
  });

  it('say of somebody only what they really did', () => {
    const says: [RegExp, (CrowdPart | null)[]][] = [
      [/hum/, ['voice', 'low voice']],
      [/clapped/, ['hands']],
      [/stamped|kept time/, ['foot']],
    ];
    for (const { said, who, listeners } of all) {
      if (who === null) continue;
      const { kind, part } = listeners[who];
      expect(said).toMatch({ walker: /^The traveller/, elder: /^The old woman/, child: /^The child/, pedlar: /^The pedlar/ }[kind]);
      for (const [words, parts] of says) if (words.test(said)) expect(parts, said).toContain(part);
    }
  });

  it('thank nobody for a tune that never sounded', () => {
    for (const { summary, who } of all) if (summary.hits === 0) expect(who).toBeNull();
  });
});

/** Share of notes answered, how late, and how far either way, in ms. */
const PLAYERS = { good: [0.97, 0, 120], steady: [0.92, 0, 200], beginner: [0.6, 120, 400], child: [0.35, 150, 450], watcher: [0, 0, 0] } as const;

describe('a month of busks (M100)', () => {
  for (const [name, [share, late, spread]] of Object.entries(PLAYERS)) {
    it(`never tells a ${name} the same thing within ${NOT_AGAIN_FIRES} fires`, () => {
      const roll = mulberry32(5);
      let [named, busks] = [0, 0];
      for (let walker = 0; walker < 20; walker++) {
        const heard: string[] = [];
        for (let fires = 0; fires < FESTIVAL_LEGS * 2; fires++) {
          const date = new Date(Date.UTC(2026, 11, 28 + walker * 3 + fires));
          const road = generateRoad(dailySeed(date), dayKey(date));
          road.stops.forEach((stop, passed) => {
            if (stop.kind !== 'busk') return;
            const song = songForPass(null, biomeAt(road, stop.s), rotationPass(fires, passed));
            const pass = songDurationMs(song, 92);
            const beats = Array.from({ length: Math.ceil(30_000 / pass) }, (_, p) => expandSong(song, 92, pass * p, song.notes.length * p)).flat();
            const taps = beats
              .filter((beat) => !beat.rest && roll() < share)
              .map((beat) => beat.hitTimeMs + late + ((roll() + roll() + roll()) / 1.5 - 1) * spread)
              .sort((a, b) => a - b);
            const state = createPerformance();
            // Three or four people, in whatever order, as `buskCompany` picks them.
            const crowd = createBuskCrowd(3 + Math.floor(roll() * 2));
            const kinds = [...KINDS].sort(() => roll() - 0.5);
            const end = beats[beats.length - 1].hitTimeMs + lateWindowMs();
            for (let now = 0, next = 0; now < end; now += 16) {
              for (; taps[next] <= now; next++) {
                const beat = pickBeat(state, beats, taps[next]);
                if (beat) applyJudgement(state, judge(beat, taps[next]), undefined, { beatIndex: beat.index });
              }
              tickPerformance(state, now, beats);
              tickBuskCrowd(crowd, state.hits, now / beats[beats.length - 1].hitTimeMs);
            }
            const parts = crowdParts(kinds.map((kind) => ({ handsFree: kind === 'child' || kind === 'elder', child: kind === 'child' })));
            const listeners = kinds.slice(0, crowd.present).map((kind, i) => ({ kind, part: parts[i] }));
            const { said, who } = buskThanks(performanceSummary(state), crowd, listeners, fires);
            // Somebody who never taps has four lines, and hears them in turn.
            expect(heard.slice(share === 0 ? -3 : 1 - NOT_AGAIN_FIRES), `${name}, fire ${fires}`).not.toContain(said);
            heard.push(said);
            busks++;
            if (who !== null) named++;
          });
        }
      }
      expect(busks).toBeGreaterThan(500);
      if (share > 0) expect(named / busks).toBeCloseTo(0.5, 1);
    });
  }
});
