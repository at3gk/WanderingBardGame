import { describe, expect, it } from 'vitest';
import { BIOMES } from './biome';
import { readingHoldSec } from '../ui/readingHold';
import {
  ANY_BIOME,
  ASK_CHANCE,
  ASK_NEEDED,
  ASK_NOTES,
  ENCOUNTERS,
  ENCOUNTER_GIFTS,
  GIFTS,
  giftsFor,
  giftSentence,
  ENCOUNTER_HOLD_CAP_SEC,
  ENCOUNTER_HOLD_SEC,
  encounterHoldSec,
  meetingFigureFor,
  meetingAir,
  meetingSky,
  MEETING_AIR_IDS,
  MEETING_AIR_PENDING,
  CREATURE_PENDING,
  withMeetingAir,
  EncounterAsk,
  EncounterDef,
  EncounterKind,
  EncounterRoll,
  GIFT_CHANCE,
  PAYOUTS,
  RARITY_WEIGHT,
  Rarity,
  RollOptions,
  MEMENTO_KIND,
  VARIANT_COUNT,
  ROAD_ASIDE_CHANCE,
  candidatesFor,
  keepsCompany,
  wantsCompany,
  isSeen,
  COMPANY_AFTER_WEATHER,
  encounterLine,
  leavesMemento,
  matchesBiome,
  matchesWindow,
  resolveAsk,
  rollAsk,
  rollEncounter,
} from './encounters';
import { giftShown } from './gifts';
import { createJourney, dayFractionAt, MET_REMEMBERED, noteMet, startNewDay } from './journey';
import { biomeAt, generateRoad } from './road';
import { dailySeed, dayKey } from './rng';

const BIOME_IDS = BIOMES.map((b) => b.id);
const RARITIES: Rarity[] = ['common', 'uncommon', 'rare', 'wondrous'];
const KINDS: EncounterKind[] = ['traveller', 'creature', 'weather'];

/** A spread of seeds walking a mixed road, so no test leans on one biome's table. */
function rollMany(count: number, opts?: RollOptions, dayFraction = 0.5): EncounterRoll[] {
  const out: EncounterRoll[] = [];
  for (let i = 0; i < count; i++) {
    out.push(rollEncounter(i, BIOME_IDS[i % BIOME_IDS.length], dayFraction, opts));
  }
  return out;
}

function mean(values: number[]): number {
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function quantile(values: number[], q: number): number {
  const sorted = values.slice().sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))];
}

describe('the encounter table', () => {
  it('is big enough to keep a week of walking varied', () => {
    expect(ENCOUNTERS.length).toBeGreaterThanOrEqual(24);
    expect(ENCOUNTERS.length).toBeLessThanOrEqual(36);
  });

  it('has unique ids and unique names', () => {
    const ids = new Set(ENCOUNTERS.map((d) => d.id));
    const names = new Set(ENCOUNTERS.map((d) => d.name));
    expect(ids.size).toBe(ENCOUNTERS.length);
    expect(names.size).toBe(ENCOUNTERS.length);
  });

  it('uses kebab-case ids', () => {
    for (const def of ENCOUNTERS) expect(def.id).toMatch(/^[a-z][a-z0-9-]*$/);
  });

  it('has lines that fit on a phone and keep their voice', () => {
    for (const def of ENCOUNTERS) {
      expect(def.line.length).toBeGreaterThan(40);
      expect(def.line.length).toBeLessThanOrEqual(120);
      expect(def.line).not.toContain('!');
      expect(def.line.trim()).toBe(def.line);
      expect(def.line.endsWith('.')).toBe(true);
      expect(def.name.length).toBeGreaterThan(2);
      expect(def.name.endsWith('.')).toBe(false);
    }
  });

  it('only names biomes that exist', () => {
    for (const def of ENCOUNTERS) {
      expect(def.biomes.length).toBeGreaterThan(0);
      for (const biome of def.biomes) {
        if (biome === ANY_BIOME) continue;
        expect(BIOME_IDS).toContain(biome);
      }
      // A wildcard alongside a specific biome would be a contradiction the
      // filter silently resolves in the wildcard's favour.
      if (def.biomes.includes(ANY_BIOME)) expect(def.biomes).toEqual([ANY_BIOME]);
    }
  });

  it('has sane windows', () => {
    for (const def of ENCOUNTERS) {
      if (!def.window) continue;
      expect(def.window).toHaveLength(2);
      for (const edge of def.window) {
        expect(edge).toBeGreaterThanOrEqual(0);
        expect(edge).toBeLessThanOrEqual(1);
      }
      expect(def.window[0]).toBeLessThan(def.window[1]);
    }
  });

  it('covers every rarity and every kind, and every kind reaches wondrous', () => {
    for (const rarity of RARITIES) {
      expect(ENCOUNTERS.some((d) => d.rarity === rarity)).toBe(true);
    }
    for (const kind of KINDS) {
      expect(ENCOUNTERS.filter((d) => d.kind === kind).length).toBeGreaterThanOrEqual(5);
      expect(ENCOUNTERS.some((d) => d.kind === kind && d.rarity === 'wondrous')).toBe(true);
    }
  });

  it('records where a kind-filtered scene can and cannot reach wondrous', () => {
    // The test above proves a wondrous row *exists* per kind, which is not
    // the same as a kind-filtered scene being able to draw one — the row
    // still has to survive the biome and window filters. It mostly does not
    // for creatures, and that gap is worth stating out loud rather than
    // leaving for someone to find in playtest.
    const reachable = (kind: EncounterKind, biomeId: string, t: number) =>
      candidatesFor(biomeId, t, kind).some((d) => d.rarity === 'wondrous');

    // Travellers and weather carry an unwindowed wildcard wondrous, so they
    // can surprise anywhere, at any hour.
    for (const biomeId of BIOME_IDS) {
      for (const t of [0, 0.25, 0.5, 0.75, 1]) {
        expect(reachable('traveller', biomeId, t)).toBe(true);
        expect(reachable('weather', biomeId, t)).toBe(true);
      }
    }

    // Creatures cannot, and this is the shape of the hole: the only wondrous
    // creature is windowed to the first third of the day and is not written
    // for riverside. Writing one wondrous riverside creature closes it, and
    // will flip these expectations — that is the intended way to fail here.
    expect(ENCOUNTERS.filter((d) => d.kind === 'creature' && d.rarity === 'wondrous')).toHaveLength(1);
    expect(reachable('creature', 'village', 0.1)).toBe(true);
    expect(reachable('creature', 'forest', 0.1)).toBe(true);
    expect(reachable('creature', 'riverside', 0.1)).toBe(false);
    for (const biomeId of BIOME_IDS) {
      expect(reachable('creature', biomeId, 0.5)).toBe(false);
      expect(reachable('creature', biomeId, 0.9)).toBe(false);
    }
  });

  it('leaves enough unwindowed entries that any hour has something to show', () => {
    for (const biomeId of BIOME_IDS) {
      for (let t = 0; t <= 1.0001; t += 0.05) {
        for (const kind of KINDS) {
          const set = candidatesFor(biomeId, t, kind);
          expect(set.length).toBeGreaterThan(0);
          // The relaxation ladder should not be load-bearing in normal play:
          // every kind has a genuine, in-window, in-biome option all day.
          expect(set.every((d) => d.kind === kind)).toBe(true);
          expect(set.every((d) => matchesWindow(d, t))).toBe(true);
        }
      }
    }
  });
});

describe('rarity tuning', () => {
  it('gets rarer and more generous in the same direction', () => {
    for (let i = 1; i < RARITIES.length; i++) {
      const lower = RARITIES[i - 1];
      const higher = RARITIES[i];
      expect(RARITY_WEIGHT[higher]).toBeLessThan(RARITY_WEIGHT[lower]);
      expect(PAYOUTS[higher].floor).toBeGreaterThan(PAYOUTS[lower].floor);
      expect(PAYOUTS[higher].tailChance).toBeGreaterThan(PAYOUTS[lower].tailChance);
      expect(GIFT_CHANCE[higher]).toBeGreaterThan(GIFT_CHANCE[lower]);
    }
  });

  it('gives a higher tier a floor above the tier below its ordinary ceiling', () => {
    // What makes a rare feel rare: its worst result beats the tier below's
    // best ordinary one, so tiers do not overlap except through the tail.
    for (let i = 1; i < RARITIES.length; i++) {
      const lower = PAYOUTS[RARITIES[i - 1]];
      const higher = PAYOUTS[RARITIES[i]];
      expect(higher.floor).toBeGreaterThanOrEqual(lower.floor + lower.spread);
    }
  });
});

describe('filtering', () => {
  it('keeps a biome to its own cast plus the wildcards', () => {
    // Checking the roll against the biome it was actually asked for. The
    // obvious version of this loop — asserting every result has a non-empty
    // `biomes` — is true of every row in the table by construction and so
    // cannot fail whatever the filter does.
    for (const biomeId of BIOME_IDS) {
      const seen = new Set<string>();
      for (let i = 0; i < 400; i++) {
        const roll = rollEncounter(i, biomeId, 0.5);
        expect(matchesBiome(roll.def, biomeId)).toBe(true);
        seen.add(roll.def.id);
      }
      // And the filter is doing work rather than letting everything through:
      // each biome should be missing the other biomes' exclusive cast.
      const foreign = ENCOUNTERS.filter((d) => !matchesBiome(d, biomeId));
      expect(foreign.length).toBeGreaterThan(0);
      for (const def of foreign) expect(seen.has(def.id)).toBe(false);
    }
  });

  it('honours the time-of-day window', () => {
    const owl = ENCOUNTERS.find((d) => d.id === 'answering-owl');
    expect(owl).toBeDefined();
    expect(owl?.window).toBeDefined();

    const morning = new Set<string>();
    for (let i = 0; i < 800; i++) morning.add(rollEncounter(i, 'forest', 0.05).def.id);
    expect(morning.has('answering-owl')).toBe(false);

    // And is reachable at all — a window test that only proves absence would
    // also pass if the entry were unreachable everywhere.
    const night = new Set<string>();
    for (let i = 0; i < 4000; i++) night.add(rollEncounter(i, 'forest', 0.9).def.id);
    expect(night.has('answering-owl')).toBe(true);
  });

  it('reads a backwards window as wrapping past the campfire', () => {
    const wrapping: EncounterDef = {
      id: 'x',
      kind: 'weather',
      rarity: 'common',
      name: 'x',
      line: 'x',
      said: 'x',
      biomes: [ANY_BIOME],
      window: [0.9, 0.1],
    };
    expect(matchesWindow(wrapping, 0.95)).toBe(true);
    expect(matchesWindow(wrapping, 0.05)).toBe(true);
    expect(matchesWindow(wrapping, 0.5)).toBe(false);
  });

  it('clamps a day fraction outside 0..1 rather than throwing', () => {
    const owl = ENCOUNTERS.find((d) => d.id === 'answering-owl') as EncounterDef;
    expect(matchesWindow(owl, -3)).toBe(matchesWindow(owl, 0));
    expect(matchesWindow(owl, 4)).toBe(matchesWindow(owl, 1));
    expect(matchesWindow(owl, Number.NaN)).toBe(matchesWindow(owl, 0));
    expect(rollEncounter(7, 'forest', -3)).toEqual(rollEncounter(7, 'forest', 0));
    expect(rollEncounter(7, 'forest', 9)).toEqual(rollEncounter(7, 'forest', 1));
    expect(rollEncounter(7, 'forest', Number.NaN)).toEqual(rollEncounter(7, 'forest', 0));
    // A whole walk's worth, not one seed: a NaN that only survives on some
    // seeds is the kind of thing a single spot check misses.
    for (let i = 0; i < 200; i++) {
      const roll = rollEncounter(i, BIOME_IDS[i % BIOME_IDS.length], Number.NaN);
      expect(Number.isInteger(roll.coins)).toBe(true);
      expect(Number.isInteger(roll.delight)).toBe(true);
      expect(roll.variant).toBeLessThan(VARIANT_COUNT);
    }
  });

  it('restricts to a requested kind', () => {
    for (const kind of KINDS) {
      for (const roll of rollMany(300, { kind })) expect(roll.def.kind).toBe(kind);
    }
  });
});

describe('the fallback ladder', () => {
  const table: EncounterDef[] = [
    {
      id: 'a',
      kind: 'traveller',
      rarity: 'common',
      name: 'a',
      line: 'a',
      said: 'x',
      biomes: ['village'],
      window: [0, 0.2],
    },
    { id: 'b', kind: 'traveller', rarity: 'common', name: 'b', line: 'b', said: 'x', biomes: ['village'], window: [0.8, 1] },
    { id: 'c', kind: 'creature', rarity: 'common', name: 'c', line: 'c', said: 'x', biomes: ['forest'] },
  ];

  it('takes the exact match when there is one', () => {
    expect(candidatesFor('village', 0.1, 'traveller', table).map((d) => d.id)).toEqual(['a']);
  });

  it('drops the window before it drops the biome', () => {
    const set = candidatesFor('village', 0.5, 'traveller', table);
    expect(set.map((d) => d.id)).toEqual(['a', 'b']);
  });

  it('drops the biome before it drops the kind', () => {
    const set = candidatesFor('riverside', 0.5, 'traveller', table);
    expect(set.map((d) => d.id)).toEqual(['a', 'b']);
  });

  it('drops the kind only when the kind is empty, and returns everything', () => {
    const set = candidatesFor('riverside', 0.5, 'weather', table);
    expect(set.map((d) => d.id)).toEqual(['a', 'b', 'c']);
  });

  it('never returns an empty set for any biome, hour or kind', () => {
    const biomes = [...BIOME_IDS, 'nowhere-at-all', ''];
    for (const biomeId of biomes) {
      for (let t = -0.5; t <= 1.5; t += 0.1) {
        expect(candidatesFor(biomeId, t).length).toBeGreaterThan(0);
        for (const kind of KINDS) expect(candidatesFor(biomeId, t, kind).length).toBeGreaterThan(0);
      }
    }
  });

  it('still rolls something in a biome nobody wrote for', () => {
    for (let i = 0; i < 200; i++) {
      const roll = rollEncounter(i, 'nowhere-at-all', 0.5);
      expect(roll.def.biomes).toEqual([ANY_BIOME]);
    }
    // Creatures are all place-specific, so this exercises the biome rung.
    for (let i = 0; i < 200; i++) {
      expect(rollEncounter(i, 'nowhere-at-all', 0.5, { kind: 'creature' }).def.kind).toBe('creature');
    }
  });

  it('does not mutate the shared table', () => {
    const before = ENCOUNTERS.length;
    candidatesFor('forest', 0.5).push(ENCOUNTERS[0]);
    expect(ENCOUNTERS.length).toBe(before);
  });

  it('hands back a fresh array on every rung, not the table it filtered', () => {
    // The rung that returns everything is the one that could plausibly return
    // the input by reference, and a caller that then sorted or pushed to it
    // would corrupt the table for the rest of the session.
    const tiny: EncounterDef[] = [
      { id: 'z', kind: 'weather', rarity: 'common', name: 'z', line: 'z', said: 'x', biomes: ['village'] },
    ];
    expect(candidatesFor('village', 0.5, 'traveller', tiny)).not.toBe(tiny); // kind rung
    expect(candidatesFor('nowhere', 0.5, 'weather', tiny)).not.toBe(tiny); // biome rung
    expect(candidatesFor('village', 0.5, 'weather', tiny)).not.toBe(tiny); // exact match
    expect(candidatesFor('forest', 0.5)).not.toBe(ENCOUNTERS);

    const length = tiny.length;
    candidatesFor('village', 0.5, 'traveller', tiny).push(tiny[0]);
    expect(tiny.length).toBe(length);
  });
});

describe('determinism', () => {
  it('gives the same roll for the same seed', () => {
    for (const seed of [0, 1, 99, 123456, 0xffffffff]) {
      expect(rollEncounter(seed, 'forest', 0.4)).toEqual(rollEncounter(seed, 'forest', 0.4));
    }
  });

  it('gives the same roll for the same options object contents', () => {
    const a = rollEncounter(42, 'village', 0.6, { luck: 2, exclude: ['listening-fox'] });
    const b = rollEncounter(42, 'village', 0.6, { luck: 2, exclude: ['listening-fox'] });
    expect(a).toEqual(b);
  });

  it('does not collapse to one answer across seeds', () => {
    const ids = new Set(rollMany(300).map((r) => r.def.id));
    expect(ids.size).toBeGreaterThan(8);
    const coins = new Set(rollMany(300).map((r) => r.coins));
    expect(coins.size).toBeGreaterThan(6);
  });

  it('varies the presentation variant within range', () => {
    const variants = new Set<number>();
    for (const roll of rollMany(400)) {
      expect(Number.isInteger(roll.variant)).toBe(true);
      expect(roll.variant).toBeGreaterThanOrEqual(0);
      expect(roll.variant).toBeLessThan(VARIANT_COUNT);
      variants.add(roll.variant);
    }
    expect(variants.size).toBe(VARIANT_COUNT);
  });
});

describe('payouts', () => {
  const rolls = rollMany(30000);
  const byRarity = (rarity: Rarity) => rolls.filter((r) => r.def.rarity === rarity);

  it('always pays a whole, non-negative, finite amount', () => {
    // Collected then asserted once, rather than five expects per roll across
    // the whole sample: the assertion is the expensive part, and a failure
    // that names the offending roll is more use than one that names the
    // twelve-thousandth iteration of a loop.
    const bad = rolls.filter(
      (r) =>
        !Number.isInteger(r.coins) ||
        !Number.isInteger(r.delight) ||
        r.coins < 0 ||
        r.delight < 0 ||
        !Number.isFinite(r.coins + r.delight)
    );
    expect(bad).toEqual([]);
  });

  it('never actually pays a bare zero, even at the worst kind tilt', () => {
    // The contract only promises non-negative, and the `Math.max(0, ...)` in
    // the roll is there to keep that promise. But the promise the *scene*
    // needs is stronger: an encounter that pays literally nothing reads as a
    // dropped frame, not as a quiet moment. The thinnest case in the table is
    // a common weather moment (floor 2, coins tilt 0.35, jitter down to
    // 0.85 — about 0.6, which rounds to 1), so the floor holds by a hair. If
    // a future tilt or floor edit breaks it, this is where it shows up.
    expect(Math.min(...rolls.map((r) => r.coins))).toBeGreaterThan(0);
    expect(Math.min(...rolls.map((r) => r.delight))).toBeGreaterThan(0);
  });

  it('draws the rarer tiers rarer', () => {
    const counts = RARITIES.map((r) => byRarity(r).length);
    for (let i = 1; i < counts.length; i++) expect(counts[i]).toBeLessThan(counts[i - 1]);
    expect(counts[3]).toBeGreaterThan(0);
  });

  it('pins what the tiers actually come up at, not what the weights suggest', () => {
    // RARITY_WEIGHT is per definition, not per tier, so the realised share of
    // a tier is its weight times how many of its rows survived the biome and
    // window filters.
    //
    // Pinned in a band rather than asserted loosely: a `< 0.09` bound would
    // have passed at one in eleven and at one in a thousand alike, so it
    // could not tell anyone the balance had moved. These bounds are tight
    // enough that retuning the weights or adding rows to the table fails this
    // test on purpose — that is a conversation, not a regression.
    const share = (rarity: Rarity) => byRarity(rarity).length / rolls.length;
    expect(share('common')).toBeGreaterThan(0.68);
    expect(share('common')).toBeLessThan(0.79);
    expect(share('uncommon')).toBeGreaterThan(0.19);
    expect(share('uncommon')).toBeLessThan(0.28);
    expect(share('rare')).toBeGreaterThan(0.015);
    expect(share('rare')).toBeLessThan(0.032);
    expect(share('wondrous')).toBeGreaterThan(0.003);
    expect(share('wondrous')).toBeLessThan(0.011);
  });

  it('pays the rarer tiers better on average', () => {
    const means = RARITIES.map((r) => mean(byRarity(r).map((x) => x.coins + x.delight)));
    for (let i = 1; i < means.length; i++) expect(means[i]).toBeGreaterThan(means[i - 1]);
    // Not a flat multiplier: the gap between tiers widens as you go up.
    expect(means[3] - means[2]).toBeGreaterThan(means[1] - means[0]);
  });

  it('keeps commons tight and lets the top tiers run', () => {
    const value = (r: EncounterRoll) => r.coins + r.delight;
    const common = byRarity('common').map(value);
    const rare = byRarity('rare').map(value);
    const wondrous = byRarity('wondrous').map(value);

    // A common's good day should not reach a rare's ordinary one.
    expect(quantile(common, 0.9)).toBeLessThan(quantile(rare, 0.5));

    // And each tier above should have a tail: the top of the sample well
    // clear of its own median, which a uniform band could not produce.
    expect(Math.max(...rare)).toBeGreaterThan(quantile(rare, 0.5) * 2.5);
    expect(Math.max(...wondrous)).toBeGreaterThan(quantile(wondrous, 0.5) * 2);

    // The tail is capped, so no single roll can wreck a save.
    expect(Math.max(...wondrous)).toBeLessThan(600);
  });

  it('is not a flat multiplier across kinds either', () => {
    const travellers = rolls.filter((r) => r.def.kind === 'traveller');
    const weather = rolls.filter((r) => r.def.kind === 'weather');
    expect(mean(travellers.map((r) => r.coins))).toBeGreaterThan(mean(travellers.map((r) => r.delight)));
    expect(mean(weather.map((r) => r.delight))).toBeGreaterThan(mean(weather.map((r) => r.coins)) * 2);
  });

  it('raises coins with rarity within a single kind', () => {
    const travellers = rollMany(20000, { kind: 'traveller' });
    const coinsAt = (rarity: Rarity) =>
      mean(travellers.filter((r) => r.def.rarity === rarity).map((r) => r.coins));
    expect(coinsAt('uncommon')).toBeGreaterThan(coinsAt('common'));
    expect(coinsAt('rare')).toBeGreaterThan(coinsAt('uncommon'));
    expect(coinsAt('wondrous')).toBeGreaterThan(coinsAt('rare'));
  });

  it('gives gifts rarely, and more often the rarer the encounter', () => {
    const rate = (rarity: Rarity) => {
      const set = byRarity(rarity);
      return set.filter((r) => r.gift !== null).length / set.length;
    };
    expect(rate('common')).toBeLessThan(0.12);
    expect(rate('common')).toBeLessThan(rate('uncommon'));
    expect(rate('uncommon')).toBeLessThan(rate('rare'));
    expect(rate('rare')).toBeLessThan(rate('wondrous'));
    expect(rate('wondrous')).toBeGreaterThan(0.5);
  });

  it('never hands out a gift that belongs to another kind of moment', () => {
    // Checked against the whole per-kind vocabulary rather than by spotting a
    // couple of banned words. Two `not.toContain` probes would still pass if
    // a rain shower started handing out spare fiddle strings.
    const gifted = rolls.filter((r) => r.gift !== null);
    expect(gifted.length).toBeGreaterThan(100);

    const vocabulary = new Map<EncounterKind, Set<string>>();
    for (const kind of KINDS) vocabulary.set(kind, new Set());
    for (const roll of gifted) vocabulary.get(roll.def.kind)?.add(roll.gift as string);

    // Every kind has its own pool and the pools are disjoint.
    for (const kind of KINDS) {
      const own = vocabulary.get(kind) as Set<string>;
      expect(own.size).toBeGreaterThanOrEqual(5);
      for (const other of KINDS) {
        if (other === kind) continue;
        for (const gift of vocabulary.get(other) as Set<string>) expect(own.has(gift)).toBe(false);
      }
    }

    for (const roll of gifted) {
      expect(typeof roll.gift).toBe('string');
      expect((roll.gift as string).length).toBeGreaterThan(10);
      expect(roll.gift).not.toContain('!');
      expect((roll.gift as string).trim()).toBe(roll.gift);
    }
  });
});

describe('roll options', () => {
  it('luck lifts the top tiers and leaves the bottom alone', () => {
    const share = (opts: RollOptions) => {
      const set = rollMany(8000, opts);
      return set.filter((r) => r.def.rarity === 'rare' || r.def.rarity === 'wondrous').length / set.length;
    };
    const plain = share({});
    const lucky = share({ luck: 4 });
    expect(lucky).toBeGreaterThan(plain * 2);
  });

  it('luck of zero is an ordinary day, not an empty one', () => {
    const set = rollMany(2000, { luck: 0 });
    expect(set.length).toBe(2000);
    expect(set.every((r) => r.def.rarity === 'common' || r.def.rarity === 'uncommon')).toBe(true);
  });

  it('clamps absurd luck instead of trusting it', () => {
    // The clamp is what stops a charm stacking bug turning every encounter
    // wondrous: even at the ceiling the commons still outweigh the top tiers.
    const share = (luck: number) => {
      const set = rollMany(4000, { luck });
      return set.filter((r) => r.def.rarity === 'rare' || r.def.rarity === 'wondrous').length / set.length;
    };
    expect(share(8)).toBeGreaterThan(share(4));
    expect(share(1e9)).toBeLessThan(0.5);
    for (let i = 0; i < 50; i++) {
      expect(rollEncounter(i, 'forest', 0.5, { luck: 8 })).toEqual(rollEncounter(i, 'forest', 0.5, { luck: 1e9 }));
      expect(rollEncounter(i, 'forest', 0.5, { luck: 0 })).toEqual(rollEncounter(i, 'forest', 0.5, { luck: -5 }));
    }
  });

  it('reads a NaN luck as an ordinary day instead of collapsing the table', () => {
    // Regression. NaN survived the old `Math.max(0, Math.min(8, luck))`
    // clamp, poisoned the rare/wondrous weights, and made weightedPick's
    // running total NaN — so every `roll <= 0` test failed and the loop fell
    // through to the last candidate. Every roll returned the same encounter,
    // and the last row of this table is wondrous, so it paid like one too.
    // The failure was silent and deterministic, which is the bad kind.
    const spoiled = rollMany(400, { luck: Number.NaN });
    const ids = new Set(spoiled.map((r) => r.def.id));
    expect(ids.size).toBeGreaterThan(8);
    expect(spoiled.some((r) => r.def.rarity === 'common')).toBe(true);
    for (const roll of spoiled) {
      expect(Number.isInteger(roll.coins)).toBe(true);
      expect(Number.isFinite(roll.delight)).toBe(true);
    }
    // Specifically luck 1, not luck 0 — an unreadable value should not
    // quietly switch the top two tiers off either.
    for (let i = 0; i < 60; i++) {
      expect(rollEncounter(i, 'forest', 0.5, { luck: Number.NaN })).toEqual(rollEncounter(i, 'forest', 0.5));
    }
  });

  it('treats the infinities as the ends of the luck range, not as errors', () => {
    for (let i = 0; i < 60; i++) {
      expect(rollEncounter(i, 'forest', 0.5, { luck: Infinity })).toEqual(
        rollEncounter(i, 'forest', 0.5, { luck: 8 })
      );
      expect(rollEncounter(i, 'forest', 0.5, { luck: -Infinity })).toEqual(
        rollEncounter(i, 'forest', 0.5, { luck: 0 })
      );
    }
  });

  it('keeps the shared roll unless it is somebody met lately, then sends somebody else', () => {
    const met = ['listening-fox', 'glow-beetles', 'wall-cat'];
    let redrawn = 0;
    for (let i = 0; i < 600; i++) {
      const shared = rollEncounter(i, 'village', 0.6);
      const mine = rollEncounter(i, 'village', 0.6, { exclude: met });
      expect(met).not.toContain(mine.def.id);
      if (!met.includes(shared.def.id)) expect(mine).toEqual(shared);
      else redrawn += 1;
    }
    expect(redrawn).toBeGreaterThan(10);
  });

  it('meets nobody twice within a first week of roads (run 497)', () => {
    // Before the road remembered, a week had 2.4 repeats and often on the next day.
    let repeats = 0;
    let meetings = 0;
    for (let week = 0; week < 60; week++) {
      let journey = createJourney('', 600);
      const seen = new Set<string>();
      for (let day = 0; day < 7; day++) {
        const date = new Date(Date.UTC(2027, 0, 1 + week * 7 + day));
        const road = generateRoad(dailySeed(date), dayKey(date));
        journey = startNewDay(journey, dayKey(date));
        for (const stop of road.stops) {
          if (stop.kind !== 'encounter' && stop.kind !== 'crossroads') continue;
          const { def } = rollEncounter(stop.seed, biomeAt(road, stop.s), dayFractionAt(stop.s, road.lengthM), {
            exclude: journey.met,
            company: wantsCompany(journey.met, meetings + 1),
          });
          expect(journey.met.slice(-3)).not.toContain(def.id);
          journey = noteMet(journey, def.id);
          if (seen.has(def.id)) repeats += 1;
          seen.add(def.id);
          meetings += 1;
        }
      }
    }
    expect(meetings / 60).toBeGreaterThan(9);
    expect(repeats / 60).toBeLessThan(0.5);
  });

  it('still rolls when every encounter has already been met', () => {
    const all = ENCOUNTERS.map((d) => d.id);
    for (let i = 0; i < 300; i++) {
      const roll = rollEncounter(i, 'village', 0.5, { exclude: all });
      expect(ENCOUNTERS).toContain(roll.def);
      expect(roll.coins).toBeGreaterThanOrEqual(0);
    }
  });

  it('treats an empty exclude list as no exclusion at all', () => {
    expect(rollEncounter(11, 'riverside', 0.7, { exclude: [] })).toEqual(rollEncounter(11, 'riverside', 0.7));
  });
});

describe("a traveller's ask (stakes, not failure)", () => {
  const travellers = ENCOUNTERS.filter((d) => d.kind === 'traveller');

  /** Every ask the first `seeds` seeds produce, across the whole traveller table. */
  function allAsks(seeds: number): Array<{ def: EncounterDef; ask: EncounterAsk }> {
    const out: Array<{ def: EncounterDef; ask: EncounterAsk }> = [];
    for (let seed = 0; seed < seeds; seed++) {
      for (const def of travellers) {
        const ask = rollAsk(seed, def);
        if (ask) out.push({ def, ask });
      }
    }
    return out;
  }

  it('is deterministic: the same stop asks the same thing forever', () => {
    for (let seed = 0; seed < 100; seed++) {
      for (const def of travellers) {
        expect(rollAsk(seed, def)).toEqual(rollAsk(seed, def));
      }
    }
  });

  it('only travellers ever ask', () => {
    for (const def of ENCOUNTERS) {
      if (def.kind === 'traveller') continue;
      for (let seed = 0; seed < 50; seed++) expect(rollAsk(seed, def)).toBeNull();
    }
  });

  it('turns up on roughly a third of travellers, not all of them', () => {
    // A missable moment on every meeting stops being a moment. The share is
    // pinned loosely so a retune of ASK_CHANCE is a decision, not a drift.
    let asks = 0;
    let met = 0;
    for (let seed = 0; seed < 600; seed++) {
      for (const def of travellers) {
        met += 1;
        if (rollAsk(seed, def)) asks += 1;
      }
    }
    const share = asks / met;
    expect(share).toBeGreaterThan(ASK_CHANCE - 0.08);
    expect(share).toBeLessThan(ASK_CHANCE + 0.08);
  });

  it('asks for a window a child can actually play', () => {
    for (const { ask } of allAsks(200)) {
      expect(ask.notes).toBe(ASK_NOTES);
      expect(ask.needed).toBe(ASK_NEEDED);
      expect(ask.needed).toBeLessThan(ask.notes);
      expect(ask.needed).toBeGreaterThan(0);
      expect(ask.coins).toBeGreaterThanOrEqual(1);
      expect(ask.delight).toBeGreaterThanOrEqual(1);
    }
  });

  it('keeps the table voice, and the no-fail language, in every line', () => {
    for (const { ask } of allAsks(200)) {
      for (const line of [ask.line, ask.fulfilledLine, ask.passedLine, ask.fulfilledSaid, ask.passedSaid]) {
        expect(line.length).toBeLessThanOrEqual(120);
        expect(line).not.toContain('!');
        expect(line.endsWith('.')).toBe(true);
        expect(line).not.toMatch(/fail|lose|lost|wrong|penalt/i);
      }
    }
  });

  it('pays a rarer traveller better for the same request', () => {
    const byRarity = new Map<Rarity, number[]>();
    for (const { def, ask } of allAsks(800)) {
      const list = byRarity.get(def.rarity) ?? [];
      list.push(ask.coins);
      byRarity.set(def.rarity, list);
    }
    const avg = (r: Rarity) => mean(byRarity.get(r) ?? [0]);
    expect(avg('uncommon')).toBeGreaterThan(avg('common'));
    expect(avg('rare')).toBeGreaterThan(avg('uncommon'));
    expect(avg('wondrous')).toBeGreaterThan(avg('rare'));
  });

  it('settles fulfilled at the bar and passed below it, and the lines match', () => {
    const { ask } = allAsks(50)[0];
    const passed = resolveAsk(ask, ask.needed - 1);
    expect(passed.fulfilled).toBe(false);
    expect(passed.line).toBe(ask.passedLine);
    const landed = resolveAsk(ask, ask.needed);
    expect(landed.fulfilled).toBe(true);
    expect(landed.coins).toBe(ask.coins);
    expect(landed.delight).toBe(ask.delight);
    expect(landed.line).toBe(ask.fulfilledLine);
  });

  it('a passed ask pays nothing and takes nothing, whatever the input', () => {
    // Item 8's contract: a child can lose a chance, never progress. Zero,
    // negative and unreadable hit counts all resolve to the kind zero.
    const { ask } = allAsks(50)[0];
    for (const hits of [0, -3, Number.NaN, Number.NEGATIVE_INFINITY]) {
      const outcome = resolveAsk(ask, hits);
      expect(outcome.fulfilled).toBe(false);
      expect(outcome.coins).toBe(0);
      expect(outcome.delight).toBe(0);
      expect(outcome.line).toBe(ask.passedLine);
    }
  });

  it('drawing an ask does not disturb who you meet at the stop', () => {
    // The ask reads its own sub-stream. If it shared the roll's, adding it
    // would silently reshuffle every encounter in the shipped game.
    for (let seed = 0; seed < 60; seed++) {
      const before = rollEncounter(seed, 'village', 0.5);
      rollAsk(seed, before.def);
      expect(rollEncounter(seed, 'village', 0.5)).toEqual(before);
    }
  });
});

describe('mementos', () => {
  it('writes lovely meetings under their own journal kind', () => {
    // Two files agree on this word; a rename that touched only one would
    // silently stop the page marking anything, with no test to notice.
    expect(MEMENTO_KIND).toBe('memento');
  });

  it('presses one for the top two rarities, whatever they left behind', () => {
    const rolls = rollMany(600);
    const top = rolls.filter((r) => r.def.rarity === 'rare' || r.def.rarity === 'wondrous');
    expect(top.length).toBeGreaterThan(0);
    for (const roll of top) expect(leavesMemento(roll)).toBe(true);
  });

  it('presses one for a gift at any rarity, because the gift is the keepsake', () => {
    const rolls = rollMany(600);
    const gifted = rolls.filter(
      (r) => r.gift !== null && (r.def.rarity === 'common' || r.def.rarity === 'uncommon'),
    );
    // The branch has to be reachable, or this rule is decoration.
    expect(gifted.length).toBeGreaterThan(0);
    for (const roll of gifted) expect(leavesMemento(roll)).toBe(true);
  });

  it('leaves an ordinary meeting unmarked', () => {
    const rolls = rollMany(600);
    const ordinary = rolls.filter(
      (r) => r.gift === null && (r.def.rarity === 'common' || r.def.rarity === 'uncommon'),
    );
    expect(ordinary.length).toBeGreaterThan(0);
    for (const roll of ordinary) expect(leavesMemento(roll)).toBe(false);
  });

  it('keeps the mark scarce enough to stay a surprise', () => {
    // Not a target the game shows anyone — a page holds six moments, and a
    // mark on most of them is wallpaper rather than a kept flower. If a
    // table edit or a GIFT_CHANCE retune pushes this share up, that should
    // be an intentional edit here rather than a drift nobody saw.
    const rolls = rollMany(1200);
    const marked = rolls.filter(leavesMemento).length / rolls.length;
    expect(marked).toBeGreaterThan(0.02);
    expect(marked).toBeLessThan(0.3);
  });
});

describe('the road, spoken', () => {
  const NAME = 'Bramblegate Way';
  /** Rolls that can carry an aside at all: travellers, the one kind with news. */
  const travellers = rollMany(1200).filter((r) => r.def.kind === 'traveller');

  const named = (i: number, roll: EncounterRoll, name: string | null = NAME) =>
    encounterLine(i, roll, name);

  it('names the road for a minority of meetings, and never for most', () => {
    const rolls = rollMany(1200);
    const spoken = rolls.filter((r, i) => named(i, r).includes(NAME));
    // A share of the *whole* day's meetings: travellers are only part of the
    // table, and only some of those speak. Wide band on purpose — the point
    // is that the road is mentioned sometimes and is quiet most of the time.
    const share = spoken.length / rolls.length;
    expect(share).toBeGreaterThan(0.02);
    expect(share).toBeLessThan(0.25);
  });

  it('is a seeded minority among travellers, near ROAD_ASIDE_CHANCE', () => {
    const spoken = travellers.filter((r, i) => named(i, r).includes(NAME)).length;
    const share = spoken / travellers.length;
    expect(travellers.length).toBeGreaterThan(200);
    expect(share).toBeGreaterThan(ROAD_ASIDE_CHANCE - 0.1);
    expect(share).toBeLessThan(ROAD_ASIDE_CHANCE + 0.1);
  });

  it('keeps the same seed saying the same thing', () => {
    for (let i = 0; i < 60; i++) {
      const roll = rollEncounter(i, BIOME_IDS[i % BIOME_IDS.length], 0.5);
      expect(encounterLine(i, roll, NAME)).toBe(encounterLine(i, roll, NAME));
    }
  });

  it('gives back the nameless line byte for byte when there is no road name', () => {
    const rolls = rollMany(600);
    rolls.forEach((roll, i) => {
      expect(named(i, roll, null)).toBe(roll.def.line);
      expect(named(i, roll, '')).toBe(roll.def.line);
      expect(named(i, roll, '   ')).toBe(roll.def.line);
    });
  });

  it('leaves the encounter its own opening words, always', () => {
    const rolls = rollMany(600);
    rolls.forEach((roll, i) => {
      expect(named(i, roll).startsWith(roll.def.line)).toBe(true);
    });
  });

  it('does not let a fox or a rain shower carry the news', () => {
    const others = rollMany(900).filter((r) => r.def.kind !== 'traveller');
    expect(others.length).toBeGreaterThan(100);
    others.forEach((roll, i) => expect(encounterLine(i, roll, NAME)).toBe(roll.def.line));
  });

  it('speaks the road the way the journal speaks', () => {
    // The journal's bans, plus the two this line could invent on its own:
    // an obligation ("you should") and a comparison ("everyone else already").
    const banned = /\bfail|\blose|\blost\b|\bwrong\b|\bmiss(ed)?\b|streak|score|!/i;
    const pressure = /\bshould\b|\bmust\b|\bahead of\b|\bbehind\b|\belse already\b|\bonly you\b|\d/i;

    const lines = new Set<string>();
    const rolls = rollMany(2000);
    rolls.forEach((roll, i) => {
      const line = named(i, roll);
      if (line !== roll.def.line) lines.add(line.slice(roll.def.line.length).trim());
    });
    // Every aside in the pool gets swept, not just the ones a short run drew.
    expect(lines.size).toBeGreaterThanOrEqual(5);

    for (const aside of lines) {
      expect(aside).not.toMatch(banned);
      expect(aside).not.toMatch(pressure);
      expect(aside).toContain(NAME);
      expect(aside.length).toBeLessThan(120);
    }
  });
});

describe('meetingFigureFor', () => {
  it('stands a person for travellers, each staged creature for its own line, nothing else', () => {
    const staged: Record<string, string> = {
      'still-deer': 'deer',
      'listening-fox': 'fox',
      'wall-cat': 'cat',
      'escort-dog': 'dog',
      'answering-owl': 'owl',
      nightingale: 'nightingale',
      kingfisher: 'kingfisher',
      'standing-heron': 'heron',
      'hares-meeting': 'hares',
    };
    for (const def of ENCOUNTERS) {
      const figure = meetingFigureFor(def);
      if (def.kind === 'traveller') expect(figure).toBe('person');
      else if (staged[def.id]) expect(figure).toBe(staged[def.id]);
      // A creature without its own figure stands NOTHING: for most of the
      // game's life every encounter stood a random human, so a deer day
      // showed a walker playing understudy. Unstaged is honest; mis-staged
      // contradicts the caption. Unstaged creatures (run 403): the glow-
      // beetles (drawn as a field of lights instead, see meetingAir, task
      // 317) and the following otter (decided unshown, task 319).
      else expect(figure).toBeNull();
    }
  });
});

describe('a gift belongs to its meeting (task 324)', () => {
  it('gives every encounter its own list, drawn from its kind', () => {
    const ids = ENCOUNTERS.map((d) => d.id).sort();
    expect(Object.keys(ENCOUNTER_GIFTS).sort()).toEqual(ids);
    for (const def of ENCOUNTERS) {
      const own = ENCOUNTER_GIFTS[def.id];
      expect(own.length, def.id).toBeGreaterThan(0);
      expect(new Set(own).size, def.id).toBe(own.length);
      for (const gift of own) expect(GIFTS[def.kind], `${def.id}: ${gift}`).toContain(gift);
      expect(giftsFor(def)).toBe(own);
    }
  });

  it('leaves no gift in a kind that no meeting can hand over', () => {
    const used = new Set(Object.values(ENCOUNTER_GIFTS).flat());
    for (const gifts of Object.values(GIFTS)) for (const gift of gifts) expect(used.has(gift), gift).toBe(true);
  });

  it('only ever rolls a meeting one of its own gifts', () => {
    let gifted = 0;
    for (let seed = 1; seed <= 4000; seed++) {
      for (const biome of BIOMES) {
        const roll = rollEncounter(seed, biome.id, (seed % 97) / 97);
        if (roll.gift === null) continue;
        gifted++;
        expect(ENCOUNTER_GIFTS[roll.def.id], roll.def.id).toContain(roll.gift);
      }
    }
    expect(gifted).toBeGreaterThan(100);
  });

  it('keeps the old mismatches out: no fish scale from the hares, no frost-lace from the green light', () => {
    expect(ENCOUNTER_GIFTS['hares-meeting']).not.toContain('a fish scale the size of a thumbnail');
    expect(ENCOUNTER_GIFTS['green-light']).not.toContain('frost-lace peeled off the songbook in one piece');
    expect(ENCOUNTER_GIFTS['standing-heron']).not.toContain('a pinecone opened by a fire long ago');
  });

  it('falls back to the kind for a def with no list of its own', () => {
    const made = { ...ENCOUNTERS[0], id: 'made-up-for-a-test' };
    expect(giftsFor(made)).toBe(GIFTS[made.kind]);
    expect(giftsFor({ ...made, id: 'constructor' })).toBe(GIFTS[made.kind]);
  });
});

describe('giftSentence', () => {
  it('turns every gift of every kind into one sentence that keeps the gift unchanged', () => {
    for (const [kind, gifts] of Object.entries(GIFTS)) {
      expect(gifts.length, kind).toBeGreaterThan(0);
      for (const gift of gifts) {
        const s = giftSentence(gift);
        expect(s, gift).toMatch(/^[A-Z]/);
        expect(s, gift).toMatch(/[^.]\.$/);
        expect(s).toContain(gift);
        // One sentence: the only full stop is the last character.
        expect(s.slice(0, -1)).not.toContain('.');
      }
    }
  });

  it('reads "You come away with" and never says the gift was earned', () => {
    expect(giftSentence('a stone the rain washed clean')).toBe('You come away with a stone the rain washed clean.');
    for (const gifts of Object.values(GIFTS)) {
      for (const gift of gifts) expect(giftSentence(gift)).not.toMatch(/earn|reward|won\b/i);
    }
  });

  it('reads no gift as no sentence', () => {
    expect(giftSentence(null)).toBe('');
    expect(giftSentence('')).toBe('');
    expect(giftSentence('   ')).toBe('');
  });

  it('does not double a full stop a gift already carries', () => {
    expect(giftSentence('a pear.')).toBe('You come away with a pear.');
  });
});

describe('encounterHoldSec (task 288)', () => {
  it('is never shorter than the usual stop', () => {
    expect(encounterHoldSec(0)).toBe(ENCOUNTER_HOLD_SEC);
    expect(encounterHoldSec(3)).toBe(ENCOUNTER_HOLD_SEC);
    expect(encounterHoldSec(NaN)).toBe(ENCOUNTER_HOLD_SEC);
    expect(encounterHoldSec(-4)).toBe(ENCOUNTER_HOLD_SEC);
  });

  it('follows a line that takes longer to read', () => {
    expect(encounterHoldSec(6.2)).toBe(6.2);
  });

  it('is short: a meeting is a look and a few words, whoever it is and whatever they give (M22)', () => {
    expect(ENCOUNTER_HOLD_CAP_SEC).toBeLessThanOrEqual(7);
    expect(encounterHoldSec(40)).toBe(ENCOUNTER_HOLD_CAP_SEC);
    expect(encounterHoldSec(Infinity)).toBe(ENCOUNTER_HOLD_SEC);
    for (const def of ENCOUNTERS) {
      expect(encounterHoldSec(readingHoldSec(def.said, 0))).toBe(ENCOUNTER_HOLD_SEC);
      for (const gift of giftsFor(def)) {
        const words = `${def.said} ${giftShown(gift)?.name}`;
        // Never cut off before it can be read.
        expect(encounterHoldSec(readingHoldSec(words, 0))).toBeGreaterThanOrEqual(readingHoldSec(words, 0));
      }
    }
  });
});

describe('meetingAir (task 307)', () => {
  it('has looked at every weather line, and only weather lines', () => {
    const weather = ENCOUNTERS.filter((d) => d.kind === 'weather').map((d) => d.id);
    expect([...MEETING_AIR_IDS].sort()).toEqual([...weather].sort());
  });

  it('lifts the seed-fluff and the knee mist for their meetings and nothing for anyone else yet', () => {
    for (const def of ENCOUNTERS) {
      const air = meetingAir(def);
      if (def.id === 'seed-fluff') expect(air).toEqual({ fluff: 1, tide: 1 });
      else if (def.id === 'knee-mist') expect(air).toEqual({ mist: 1 });
      else if (def.id === 'sun-shower') expect(air).toEqual({ rain: 1 });
      else if (def.id === 'unseasonal-snow') expect(air).toEqual({ snow: 1 });
      else if (def.id === 'glow-beetles') expect(air).toEqual({ beetles: 1 });
      else expect(air).toEqual({});
    }
  });

  it('lifts the glow-beetles\' own green lights, and stands no figure for them (task 317)', () => {
    const def = ENCOUNTERS.find((d) => d.id === 'glow-beetles')!;
    expect(def.kind).toBe('creature');
    expect(meetingAir(def)).toEqual({ beetles: 1 });
    expect(meetingFigureFor(def)).toBeNull();
    // Still not on the weather checklist.
    expect(MEETING_AIR_IDS).not.toContain('glow-beetles');
  });

  it('leaves no weather line undrawn: the three sky lines are drawn in the sky (tasks 311, 313-315)', () => {
    expect([...MEETING_AIR_PENDING]).toEqual([]);
  });

  it('leaves no creature line undecided (tasks 317-320)', () => {
    expect([...CREATURE_PENDING]).toEqual([]);
  });

  it('draws one star for the first star, a ringed moon for the moon ring, a green curtain for the green light, and nothing on anyone else\'s (tasks 313-315)', () => {
    const want: Record<string, string> = { 'first-star': 'star', 'moon-ring': 'moon', 'green-light': 'green' };
    for (const def of ENCOUNTERS) {
      expect(meetingSky(def)).toBe(want[def.id] ?? null);
    }
  });

  it('only rolls the first star from golden hour\'s approach, never under afternoon blue (task 313)', () => {
    const def = ENCOUNTERS.find((d) => d.id === 'first-star')!;
    expect(def.window).toEqual([0.78, 1]);
    // Afternoon key is at 0.70; golden hour at 0.82 (sky.ts SKY_KEYS).
    expect(def.window![0]).toBeGreaterThan(0.7);
    expect(def.window![0]).toBeLessThan(0.82);
  });

  it('only ever adds air, and leaves the targets alone when nothing is met', () => {
    const base = { fluff: 0, leaf: 0.75, dust: 0.3, firefly: 0, tide: 0, mist: 0, rain: 0, snow: 0, beetles: 0 };
    expect(withMeetingAir(base, null)).toBe(base);
    expect(withMeetingAir(base, { fluff: 1 })).toEqual({ ...base, fluff: 1 });
    expect(withMeetingAir({ ...base, fluff: 0.85 }, { fluff: 0.5 }).fluff).toBe(0.85);
    expect(withMeetingAir(base, { fluff: 1 })).not.toBe(base);
    expect(base.fluff).toBe(0);
  });
});

describe('the first meeting of a journey (M34)', () => {
  const FIRST = Array.from({ length: 730 }, (_, i) => {
    const road = generateRoad(dailySeed(new Date(Date.UTC(2026, 11, 25) + i * 86_400_000)), 'day');
    const stop = road.stops.find((s) => s.kind === 'encounter' || s.kind === 'crossroads')!;
    return [stop.seed, biomeAt(road, stop.s), dayFractionAt(stop.s, road.lengthM)] as const;
  });

  it('is somebody who can be seen, every day for two years', () => {
    for (const at of FIRST) expect(keepsCompany(rollEncounter(...at, { company: true }).def)).toBe(true);
  });

  it("is the shared day's own meeting whenever that is somebody", () => {
    let kept = 0;
    for (const at of FIRST) {
      const shared = rollEncounter(...at);
      if (!keepsCompany(shared.def)) continue;
      kept++;
      expect(rollEncounter(...at, { company: true })).toEqual(shared);
    }
    expect(kept).toBeGreaterThan(200);
  });

  it('keeps its biome and hour, and is many different ones', () => {
    const met = new Set<string>();
    for (const [seed, biome, hour] of FIRST) {
      const { def } = rollEncounter(seed, biome, hour, { company: true });
      expect(matchesBiome(def, biome) && matchesWindow(def, hour)).toBe(true);
      met.add(def.id);
    }
    expect(met.size).toBeGreaterThanOrEqual(10);
  });

  it('never leaves a biome with nobody to meet, at any hour', () => {
    for (const biome of BIOME_IDS) {
      for (let h = 0; h <= 1; h += 0.05) expect(candidatesFor(biome, h).some(keepsCompany)).toBe(true);
    }
  });

  it('still answers where there is nobody to be had', () => {
    expect(ENCOUNTERS).toContain(rollEncounter(3, 'nowhere-at-all', 0.2, { company: true, kind: 'weather' }).def);
  });
});

describe('a meeting is with somebody (M71)', () => {
  /** A month of days from 40 starts: whether each meeting was with somebody. */
  const months = Array.from({ length: 40 }, (_, m) => {
    let met: string[] = [];
    const company: boolean[] = [];
    for (let day = 0; day < 30; day++) {
      const date = new Date(Date.UTC(2027, 0, 1 + m * 30 + day));
      const road = generateRoad(dailySeed(date), dayKey(date));
      for (const stop of road.stops) {
        if (stop.kind !== 'encounter' && stop.kind !== 'crossroads') continue;
        const { def } = rollEncounter(stop.seed, biomeAt(road, stop.s), dayFractionAt(stop.s, road.lengthM), {
          exclude: met,
          company: wantsCompany(met, company.length + 1),
        });
        met = [...met.filter((id) => id !== def.id), def.id].slice(-MET_REMEMBERED);
        company.push(keepsCompany(def));
      }
    }
    return company;
  });

  it('puts something in the picture every time', () => {
    for (const def of ENCOUNTERS) expect(isSeen(def), def.id).toBe(true);
  });

  it('is weather or lights at most two times in ten, but still sometimes', () => {
    const all = months.flat();
    const alone = all.filter((c) => !c).length / all.length;
    expect(alone).toBeLessThanOrEqual(0.2);
    expect(alone).toBeGreaterThan(0.08);
  });

  it('is never weather twice within five meetings', () => {
    for (const month of months) {
      month.forEach((c, i) => {
        if (!c) expect(month.slice(i + 1, i + 1 + COMPANY_AFTER_WEATHER)).not.toContain(false);
      });
    }
  });

  it('counts a meeting that has been cut since as nobody', () => {
    expect(wantsCompany(['far-bells'], 9)).toBe(true);
    expect(wantsCompany(['far-bells', 'wall-cat', 'still-deer', 'lamplighter', 'late-baker'], 9)).toBe(false);
    expect(wantsCompany([], 1)).toBe(true);
    expect(wantsCompany([], 9)).toBe(false);
  });
});
