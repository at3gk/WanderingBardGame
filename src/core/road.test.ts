import { describe, expect, it } from 'vitest';
import { BIOMES } from './biome';
import { hashString } from './rng';
import {
  CORRIDOR_FALLOFF_M,
  CORRIDOR_HALF_WIDTH_M,
  CURVE_AMPLITUDE_M,
  MAX_STOP_SPACING_M,
  MIN_STOP_SPACING_M,
  ROAD_MAX_LENGTH_M,
  ROAD_MIN_LENGTH_M,
  biomeAt,
  generateRoad,
  nextStop,
  sampleRoad,
  terrainHeight,
  terrainSlope,
  type DailyRoad,
  type RoadSample,
} from './road';

const DAY = '2026-07-28';

/** A spread of roads that is itself deterministic, so a sweep failure is reproducible. */
function sweep(count: number): DailyRoad[] {
  const roads: DailyRoad[] = [];
  for (let i = 0; i < count; i++) {
    roads.push(generateRoad(hashString(`sweep/${i}`), DAY));
  }
  return roads;
}

const road = generateRoad(hashString('wandering-bard/2026-07-28'), DAY);

describe('generateRoad determinism', () => {
  it('produces identical output for the same seed and day', () => {
    const a = generateRoad(4242, DAY);
    const b = generateRoad(4242, DAY);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it('produces a different road for a different seed', () => {
    const a = generateRoad(4242, DAY);
    const b = generateRoad(4243, DAY);
    expect(JSON.stringify(a.stops)).not.toBe(JSON.stringify(b.stops));
  });

  it('keeps geometry tied to the seed and identity tied to the day', () => {
    // Geometry from the seed alone is what lets free play dial up an
    // arbitrary road; ids from the day are what make save data self-dating.
    const monday = generateRoad(99, '2026-07-27');
    const tuesday = generateRoad(99, '2026-07-28');
    expect(tuesday.lengthM).toBe(monday.lengthM);
    expect(tuesday.stops.map((s) => s.s)).toEqual(monday.stops.map((s) => s.s));
    expect(tuesday.bands).toEqual(monday.bands);
    expect(tuesday.stops[0].id).not.toBe(monday.stops[0].id);
    expect(tuesday.stops[0].seed).not.toBe(monday.stops[0].seed);
  });

  it('samples the same points no matter which road was sampled last', () => {
    // The internal seed memo is keyed on road.seed; if it ever failed to
    // invalidate, the second road would silently inherit the first's terrain.
    const a = generateRoad(11, DAY);
    const b = generateRoad(12, DAY);
    const first = terrainHeight(a, 3, 400);
    terrainHeight(b, 3, 400);
    expect(terrainHeight(a, 3, 400)).toBe(first);
    expect(terrainHeight(b, 3, 400)).not.toBe(first);
    expect(sampleRoad(a, 250).x).toBe(sampleRoad(a, 250).x);
  });
});

describe('road length', () => {
  it('stays inside the designed range', () => {
    for (const r of sweep(200)) {
      expect(r.lengthM).toBeGreaterThanOrEqual(ROAD_MIN_LENGTH_M);
      expect(r.lengthM).toBeLessThanOrEqual(ROAD_MAX_LENGTH_M);
      expect(r.lengthM % 10).toBe(0);
    }
  });

  it('actually varies from day to day', () => {
    const lengths = new Set(sweep(40).map((r) => r.lengthM));
    expect(lengths.size).toBeGreaterThan(10);
  });
});

describe('centreline', () => {
  it('never drifts beyond the noise amplitude', () => {
    // The reason for noise over a random walk. A walk would fail this.
    for (const r of sweep(60)) {
      for (let s = -200; s <= r.lengthM + 200; s += 7) {
        expect(Math.abs(sampleRoad(r, s).x)).toBeLessThanOrEqual(CURVE_AMPLITUDE_M + 1e-9);
      }
    }
  });

  it('bends gently — a country lane, not a switchback', () => {
    // Both ends of this are load-bearing. The upper bound is what makes
    // `s` usable as a stand-in for arc length (see the module header): the
    // stretch factor is sqrt(1 + steepest^2), so 0.45 caps the speed error at
    // about 10%. The mean is the number the header's "about 0.4% typically"
    // claim actually rests on, so it is asserted rather than assumed. And the
    // lower bounds are there because a dead straight road passes every upper
    // bound trivially.
    let steepest = 0;
    let total = 0;
    let samples = 0;
    for (const r of sweep(40)) {
      let previous = sampleRoad(r, 0).x;
      for (let s = 0.5; s <= r.lengthM; s += 0.5) {
        const x = sampleRoad(r, s).x;
        const slope = Math.abs(x - previous) / 0.5;
        steepest = Math.max(steepest, slope);
        total += slope;
        samples++;
        previous = x;
      }
    }
    expect(steepest).toBeLessThan(0.45);
    expect(steepest).toBeGreaterThan(0.25);
    expect(total / samples).toBeLessThan(0.12);
    expect(total / samples).toBeGreaterThan(0.04);
  });

  it('reports the real tangent, not merely its own epsilon back again', () => {
    // Measured at a different baseline from the implementation's on purpose.
    // Comparing against the same +/-0.5 m central difference the function
    // uses would pass for any heading at all as long as the epsilon matched,
    // and fail for a perfectly good heading whenever that constant was
    // retuned — precisely backwards. An 8 m baseline is an independent
    // estimate of the same derivative; at this curvature the two agree to a
    // few thousandths.
    let worst = 0;
    for (const r of sweep(20)) {
      for (let s = 0; s <= r.lengthM; s += 11) {
        const here = sampleRoad(r, s);
        const coarse = (sampleRoad(r, s + 4).x - sampleRoad(r, s - 4).x) / 8;
        worst = Math.max(worst, Math.abs(Math.tan(here.heading) - coarse));
        expect(Math.abs(here.heading)).toBeLessThan(Math.PI / 4);
      }
    }
    expect(worst).toBeLessThan(0.02);
  });

  it('points the heading the way the road actually goes', () => {
    // Sign, not just magnitude: a heading with the wrong sign passes every
    // tolerance test above and turns the bard to face across the road.
    for (let s = 20; s < road.lengthM - 20; s += 7) {
      const here = sampleRoad(road, s);
      const drift = sampleRoad(road, s + 6).x - sampleRoad(road, s - 6).x;
      if (Math.abs(drift) < 0.5) continue;
      expect(Math.sign(here.heading)).toBe(Math.sign(drift));
    }
  });

  it('is defined beyond both ends so the mesh can overhang', () => {
    for (const s of [-300, -1, 0, road.lengthM, road.lengthM + 300]) {
      const sample = sampleRoad(road, s);
      expect(Number.isFinite(sample.x)).toBe(true);
      expect(Number.isFinite(sample.y)).toBe(true);
      expect(Number.isFinite(sample.heading)).toBe(true);
      expect(sample.s).toBe(s);
    }
  });

  it('fills a caller-supplied sample instead of allocating', () => {
    const scratch: RoadSample = { s: 0, x: 0, y: 0, heading: 0 };
    const returned = sampleRoad(road, 512, scratch);
    expect(returned).toBe(scratch);
    const fresh = sampleRoad(road, 512);
    expect(scratch).toEqual(fresh);
  });
});

describe('terrainHeight', () => {
  it('agrees with the centreline sample it is supposed to share', () => {
    // A prop placed by terrain height and a bard placed by road sample must
    // stand on the same ground, or everything floats.
    for (let s = 0; s <= road.lengthM; s += 17) {
      const sample = sampleRoad(road, s);
      expect(terrainHeight(road, sample.x, s)).toBeCloseTo(sample.y, 9);
    }
  });

  it('is exactly flat across the carriageway', () => {
    for (let s = 0; s <= road.lengthM; s += 53) {
      const cx = sampleRoad(road, s).x;
      const centre = terrainHeight(road, cx, s);
      for (const d of [-CORRIDOR_HALF_WIDTH_M, -3, -1, 0, 1, 3, CORRIDOR_HALF_WIDTH_M]) {
        expect(terrainHeight(road, cx + d, s)).toBe(centre);
      }
    }
  });

  it('has no cliff anywhere across the corridor falloff', () => {
    const step = 0.25;
    for (const r of sweep(20)) {
      for (let s = 100; s < r.lengthM; s += 211) {
        const cx = sampleRoad(r, s).x;
        let previous = terrainHeight(r, cx, s);
        for (let d = step; d <= CORRIDOR_HALF_WIDTH_M + CORRIDOR_FALLOFF_M + 40; d += step) {
          const h = terrainHeight(r, cx + d, s);
          expect(Math.abs(h - previous)).toBeLessThan(0.25);
          previous = h;
        }
      }
    }
  });

  it('has no crease at either end of the corridor falloff', () => {
    // The cliff test above only checks the height is continuous, which a
    // linear ramp satisfies just as well as a smoothstep — swapping one for
    // the other passes it untouched. What a linear ramp gets wrong is the
    // *slope*: it jumps by (lane - natural) / falloff at the edge of the
    // verge and again where the falloff ends, and low-poly flat shading draws
    // those two jumps as a pair of hard lines running the length of the road.
    //
    // This used to be asserted as an absolute second difference at a half
    // metre step, under 0.02, and that gate went stale without failing.
    // Its own comment recorded "smoothstep peaks around 0.005 here"; by
    // 2026-07-30 the shipped generator measured 0.0177 against the 0.02
    // gate, because the landform retune of 2026-07-28 doubled the surface
    // hummocks and the metric cannot tell ground curvature from a crease —
    // wild ground the corridor never touches reads 0.007 on the same metric.
    // So the gate was 89% spent on something it was not testing, and it
    // forbade curvature the renderer cannot even draw: the terrain mesh
    // samples this band at 1.7 to 3.0 m and shades from normals taken at a
    // metre, so a half-metre wiggle is below its resolution.
    //
    // What is asserted instead is the property itself, through how the
    // second difference *scales* with the step. It approximates h^2 * f'',
    // so on a surface whose slope is continuous, halving the step quarters
    // it and the ratio is 4. A slope *jump* of size j contributes j * h
    // instead, which only halves, and the ratio falls to 2. That is exactly
    // the difference between a smoothstep and a linear ramp, it needs no
    // tuned magnitude, and unlike the old gate it does not move an inch when
    // the landform amplitude is retuned. Measured: smoothstep 3.6-3.9 across
    // every falloff from 6 m to 18 m; the linear-ramp mutation 1.98-2.02.
    const worstSecondDifference = (step: number): number => {
      let worst = 0;
      for (const r of sweep(20)) {
        for (let s = 200; s < r.lengthM; s += 173) {
          const cx = sampleRoad(r, s).x;
          const at = (d: number): number => terrainHeight(r, cx + d, s);
          for (let d = step; d < CORRIDOR_HALF_WIDTH_M + CORRIDOR_FALLOFF_M + 10; d += step) {
            worst = Math.max(worst, Math.abs(at(d - step) - 2 * at(d) + at(d + step)));
          }
        }
      }
      return worst;
    };
    expect(worstSecondDifference(0.5) / worstSecondDifference(0.25)).toBeGreaterThan(3);
  });

  it('keeps the bank inside the angle a bank of earth can hold', () => {
    // The other half of what the old absolute gate was doing by accident:
    // stopping the corridor from becoming a wall. Stated as a grade because
    // that is a thing about the world rather than about a sampling step —
    // soil stands at an angle of repose of roughly 30-35 degrees, 0.58 to
    // 0.70, and slumps past it, so a grass bank steeper than the top of that
    // range is a cliff face wearing grass.
    //
    // Measured at the falloffs either side of the shipped one: 0.36 at 18 m,
    // 0.52 at 9 m, 0.64 at 7 m, 0.74 at 6 m. The gate is set at the physics
    // and not at the shipped value, so it has real margin in one direction
    // and genuinely bites in the other — a falloff of 6 fails it.
    let worst = 0;
    for (const r of sweep(20)) {
      for (let s = 200; s < r.lengthM; s += 71) {
        const cx = sampleRoad(r, s).x;
        for (let d = CORRIDOR_HALF_WIDTH_M; d <= CORRIDOR_HALF_WIDTH_M + CORRIDOR_FALLOFF_M; d += 0.25) {
          for (const side of [1, -1]) {
            const x = cx + side * d;
            worst = Math.max(worst, Math.abs(terrainHeight(r, x + 0.5, s) - terrainHeight(r, x - 0.5, s)));
          }
        }
      }
    }
    expect(worst).toBeLessThan(0.7);
  });

  it('leaves the gradient the player actually walks alone', () => {
    // The lane's height is `hills` at the centreline and never consults the
    // corridor, so no corridor retune can steepen the walk. Asserted rather
    // than assumed because it is the standing reason a falloff change is
    // cheap, and because the two earlier terrain retunes that this suite
    // caught were both caught on the walk.
    let total = 0;
    let n = 0;
    let steepest = 0;
    for (const r of sweep(12)) {
      let previous = terrainHeight(r, sampleRoad(r, 0).x, 0);
      for (let s = 0.5; s <= r.lengthM; s += 0.5) {
        const h = terrainHeight(r, sampleRoad(r, s).x, s);
        const grade = Math.abs(h - previous) / 0.5;
        total += grade;
        steepest = Math.max(steepest, grade);
        n++;
        previous = h;
      }
    }
    // Measured at both an 18 m and a 7 m falloff, identical to three
    // decimals: mean 0.029, worst 0.119. A country lane climbs at a few per
    // cent and tops out near twelve; anything approaching 0.3 is the 30%
    // grade an earlier along-road retune produced and this suite rejected.
    expect(total / n).toBeLessThan(0.05);
    expect(steepest).toBeLessThan(0.2);
  });

  it('has no cliff along the direction of travel either', () => {
    let previous = terrainHeight(road, sampleRoad(road, 0).x, 0);
    for (let s = 0.5; s <= road.lengthM; s += 0.5) {
      const h = terrainHeight(road, sampleRoad(road, s).x, s);
      expect(Math.abs(h - previous)).toBeLessThan(0.2);
      previous = h;
    }
  });

  it('releases the ground back to natural well away from the road', () => {
    // Two things at once: the far ground is not clamped to the lane height,
    // and the surface detail the corridor suppresses is present out there.
    let laneDeviation = 0;
    let farRoughness = 0;
    let laneRoughness = 0;
    for (let s = 0; s <= road.lengthM; s += 23) {
      const cx = sampleRoad(road, s).x;
      const lane = terrainHeight(road, cx, s);
      const far = terrainHeight(road, cx + 200, s);
      laneDeviation = Math.max(laneDeviation, Math.abs(far - lane));
      farRoughness += Math.abs(terrainHeight(road, cx + 201, s) - far);
      laneRoughness += Math.abs(terrainHeight(road, cx, s + 1) - lane);
    }
    expect(laneDeviation).toBeGreaterThan(2);
    expect(farRoughness).toBeGreaterThan(laneRoughness);
  });

  it('is finite for coordinates far outside the playable world', () => {
    for (const [x, z] of [
      [0, 0],
      [-1e5, 1e5],
      [1e6, -1e6],
      [0.5, 1e9],
    ]) {
      expect(Number.isFinite(terrainHeight(road, x, z))).toBe(true);
    }
  });
});

describe('bands', () => {
  it('cover the whole road with no gap, overlap or zero-length stretch', () => {
    for (const r of sweep(300)) {
      expect(r.bands.length).toBeGreaterThanOrEqual(2);
      expect(r.bands.length).toBeLessThanOrEqual(3);
      expect(r.bands[0].startS).toBe(0);
      expect(r.bands[r.bands.length - 1].endS).toBe(r.lengthM);
      for (let i = 0; i < r.bands.length; i++) {
        expect(r.bands[i].endS).toBeGreaterThan(r.bands[i].startS);
        if (i > 0) expect(r.bands[i].startS).toBe(r.bands[i - 1].endS);
      }
    }
  });

  it('only ever names a biome that exists', () => {
    const ids = new Set(BIOMES.map((b) => b.id));
    for (const r of sweep(200)) {
      for (const band of r.bands) expect(ids.has(band.biomeId)).toBe(true);
    }
  });

  it('never repeats a biome back to back', () => {
    // Two identical bands in a row is a transition the player cannot see,
    // which reads as the biome system being broken.
    for (const r of sweep(300)) {
      for (let i = 1; i < r.bands.length; i++) {
        expect(r.bands[i].biomeId).not.toBe(r.bands[i - 1].biomeId);
      }
    }
  });

  it('gives every band a walkable share of the day', () => {
    for (const r of sweep(200)) {
      for (const band of r.bands) {
        expect(band.endS - band.startS).toBeGreaterThan(100);
      }
    }
  });
});

describe('biomeAt', () => {
  it('matches the band a point sits in', () => {
    for (const band of road.bands) {
      expect(biomeAt(road, (band.startS + band.endS) / 2)).toBe(band.biomeId);
    }
  });

  it('hands a seam to the band being walked into', () => {
    for (let i = 1; i < road.bands.length; i++) {
      expect(biomeAt(road, road.bands[i].startS)).toBe(road.bands[i].biomeId);
    }
  });

  it('clamps outside the road rather than returning nothing', () => {
    expect(biomeAt(road, -500)).toBe(road.bands[0].biomeId);
    expect(biomeAt(road, road.lengthM)).toBe(road.bands[road.bands.length - 1].biomeId);
    expect(biomeAt(road, road.lengthM + 500)).toBe(road.bands[road.bands.length - 1].biomeId);
  });
});

describe('stops', () => {
  it('are sorted, on the road, and never crowd each other', () => {
    for (const r of sweep(300)) {
      for (let i = 0; i < r.stops.length; i++) {
        const stop = r.stops[i];
        expect(Number.isFinite(stop.s)).toBe(true);
        expect(stop.s).toBeGreaterThanOrEqual(0);
        expect(stop.s).toBeLessThanOrEqual(r.lengthM);
        if (i > 0) {
          // The spacing rule is the one thing that keeps a busk from opening
          // on top of the encounter the player is still in the middle of.
          expect(stop.s - r.stops[i - 1].s).toBeGreaterThanOrEqual(MIN_STOP_SPACING_M - 1e-9);
        }
      }
    }
  });

  it('end the day at exactly one campfire, and end there', () => {
    for (const r of sweep(300)) {
      const campfires = r.stops.filter((s) => s.kind === 'campfire');
      expect(campfires).toHaveLength(1);
      expect(campfires[0].s).toBe(r.lengthM);
      expect(r.stops[r.stops.length - 1]).toBe(campfires[0]);
    }
  });

  it('give every leg one busk, one view and one or two meetings', () => {
    for (const r of sweep(300)) {
      const count = (kind: string): number => r.stops.filter((s) => s.kind === kind).length;
      expect(count('busk')).toBe(1);
      expect(count('vista')).toBe(1);
      // Somebody to meet on every leg, and never a crowd of them.
      expect(count('encounter') + count('crossroads')).toBeGreaterThanOrEqual(1);
      expect(count('encounter') + count('crossroads')).toBeLessThanOrEqual(2);
      expect(count('crossroads')).toBeLessThanOrEqual(1);
    }
  });

  it('open the leg with the busk, once the tapping has had a minute', () => {
    // The first stop a new player reaches is the crowd, and they reach it.
    for (const r of sweep(300)) {
      expect(r.stops[0].kind).toBe('busk');
      expect(r.stops[0].s).toBeGreaterThan(115);
      expect(r.stops[0].s).toBeLessThan(205);
    }
  });

  it('put crossroads on a biome seam', () => {
    for (const r of sweep(200)) {
      const seams = r.bands.slice(1).map((b) => b.startS);
      for (const stop of r.stops) {
        if (stop.kind === 'crossroads') expect(seams).toContain(stop.s);
      }
    }
  });

  it('give every stop a unique id and its own seed', () => {
    for (const r of sweep(100)) {
      const ids = new Set(r.stops.map((s) => s.id));
      const seeds = new Set(r.stops.map((s) => s.seed));
      expect(ids.size).toBe(r.stops.length);
      expect(seeds.size).toBe(r.stops.length);
      for (const stop of r.stops) {
        expect(stop.id.startsWith(`${DAY}/${stop.kind}/`)).toBe(true);
        expect(Number.isInteger(stop.seed)).toBe(true);
        expect(stop.seed).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('number each kind from zero in the order the player meets them', () => {
    const busks = road.stops.filter((s) => s.kind === 'busk');
    busks.forEach((stop, i) => expect(stop.id).toBe(`${DAY}/busk/${i}`));
  });

  it('never leave a long wait once the crowd has been played to (M94, run 525)', () => {
    // One leg played through had 75 seconds of plain road right after its busk; the worst day had 156.
    for (const r of sweep(1500)) {
      for (let i = 1; i < r.stops.length; i++) {
        expect(r.stops[i].s - r.stops[i - 1].s).toBeLessThanOrEqual(MAX_STOP_SPACING_M);
      }
    }
  });

  it('nearly always have two meetings, a crossroads among them on one road in four', () => {
    // DESIGN.md's first day: one or two meetings, never a crowd of new ideas.
    const roads = sweep(300);
    const mean = (kinds: string[]): number =>
      roads.reduce((n, r) => n + r.stops.filter((s) => kinds.includes(s.kind)).length, 0) / roads.length;
    expect(mean(['encounter', 'crossroads'])).toBeGreaterThan(1.9);
    expect(mean(['crossroads'])).toBeGreaterThan(0.2);
  });

  it('do not come in the same order every day', () => {
    const orders = sweep(300).map((r) => r.stops.map((s) => (s.kind === 'crossroads' ? 'encounter' : s.kind)).join(' '));
    // The view may be the first, second or third thing after the crowd.
    for (const order of new Set(orders)) expect(orders.filter((o) => o === order).length).toBeLessThan(200);
    expect(new Set(orders).size).toBeGreaterThanOrEqual(3);
  });

  it('reuse ids across roads that share a day key, which is why the two must travel together', () => {
    // Not a nicety: RoadStage persists `stop.id` into the journey's `visited`
    // list. Two different roads under one day key hand the same id to
    // different places, so a saved visit on one would silently mark a stop on
    // the other as already played. Anything overriding the seed has to
    // override the day key with it, and this test is here so that a change to
    // the id format is a deliberate act rather than a surprise.
    const a = generateRoad(1, DAY);
    const b = generateRoad(2, DAY);
    expect(b.stops[0].id).toBe(a.stops[0].id);
    expect(b.stops[0].seed).not.toBe(a.stops[0].seed);
    expect(generateRoad(2, '2026-07-29').stops[0].id).not.toBe(a.stops[0].id);
  });
});

describe('nextStop', () => {
  it('finds the first stop strictly beyond a position', () => {
    const first = nextStop(road, -1);
    expect(first).toBe(road.stops[0]);
    expect(nextStop(road, road.stops[0].s - 0.001)).toBe(road.stops[0]);
  });

  it('never hands back the stop you are standing on', () => {
    // Otherwise a scene that resumes the walk at the stop it just finished
    // gets that stop again, forever.
    road.stops.forEach((stop, i) => {
      // Asserting the exact successor rather than "not this one": at the
      // campfire `nextStop` returns null, and `null !== stop` would have
      // satisfied a weaker assertion no matter what the function did there.
      const expected = i + 1 < road.stops.length ? road.stops[i + 1] : null;
      expect(nextStop(road, stop.s)).toBe(expected);
    });
  });

  it('walks the whole road in order and then stops', () => {
    const seen: string[] = [];
    let s = -1;
    for (;;) {
      const stop = nextStop(road, s);
      if (stop === null) break;
      seen.push(stop.id);
      s = stop.s;
    }
    expect(seen).toEqual(road.stops.map((st) => st.id));
    expect(nextStop(road, road.lengthM)).toBeNull();
    expect(nextStop(road, road.lengthM + 1000)).toBeNull();
  });

  it('filters by kind', () => {
    const busk = nextStop(road, 0, 'busk');
    expect(busk?.kind).toBe('busk');
    expect(busk).toBe(road.stops.find((s) => s.kind === 'busk' && s.s > 0));
    expect(nextStop(road, road.lengthM - 1, 'campfire')).toBe(road.stops[road.stops.length - 1]);
    expect(nextStop(road, 0, 'campfire')?.kind).toBe('campfire');
    expect(nextStop(road, road.lengthM, 'busk')).toBeNull();
  });
});

describe('the road is the same road', () => {
  // Everything above checks that generation obeys its rules. None of it
  // notices if the rules stay satisfied while the output changes: renaming a
  // sub-seed label, reordering two draws, retuning a constant. Each of those
  // silently hands every player a different road from the one the last build
  // shipped, which for a game whose whole premise is a shared daily walk is
  // the worst failure it has. Three deliberate mutations — renaming
  // 'road/shape', dropping the encounter chance from 0.8 to 0.05, and
  // replacing the corridor smoothstep with a linear ramp — passed the entire
  // suite before this block existed.
  //
  // These numbers were read off the implementation, so they prove nothing
  // about correctness; the tests above are what argue the road is good. This
  // one only asks whether it is the *same* road, and a deliberate change to
  // the generator is expected to update it in the same commit.
  //
  // Updated a fifth time on 2026-12-28 (run 525), deliberately: the busk comes
  // sooner and nothing after it is more than 150 m apart, so stops moved and
  // most legs gained a meeting. The length, the bands and the ground did not.
  //
  // Updated a fourth time on 2026-12-23, deliberately: a leg became five to
  // seven minutes long, so the length, the bands and every stop moved. The
  // ground did not: bends and hills come from their own streams.
  //
  // Updated a third time on 2026-07-30, deliberately: `CORRIDOR_FALLOFF_M`
  // came in from 18 m to 7 m, so the ground within twenty metres of the road
  // is no longer graded flat and every player's road changes shape beside
  // the lane. The lane itself is untouched — `laneHeight` never reads the
  // corridor — so the stop placement above, which is derived from the
  // elevation profile of the lane, did not move a metre and is unchanged
  // from the entry below.
  //
  // Updated twice on 2026-07-28. The second time: a frame-by-frame critique
  // found the land reading as a plate with no midground, so the cross-road
  // hills went from 9 m to 15 m and the surface hummocks roughly doubled.
  // The along-road amplitude was deliberately NOT raised — see the note on
  // the constants — and the roughness test above caught two attempts that
  // did raise it before either reached a screenshot.
  //
  // The first time, and this is what that looks like in practice: the
  // 3D world went in and the land it was built on was too flat to see. The
  // corridor falloff came in from 30 m to 18 m and the cross-road hills
  // shortened from a 520 m wavelength to 190 m, so the ground now rises
  // within sight of the road instead of a quarter-kilometre from it. The
  // hills *along* the road were left long on purpose — an earlier attempt
  // shortened them to 165 m and turned a country lane into a 30% climb,
  // which the roughness test above caught before any of it was seen.
  const pinned = generateRoad(20260728, '2026-07-28');

  it('lays out the pinned day exactly as it did', () => {
    expect(pinned.lengthM).toBe(600);
    expect(pinned.bands.map((b) => [b.startS, b.endS, b.biomeId])).toEqual([
      [0, 195.83885531558462, 'riverside'],
      [195.83885531558462, 405.8155012694923, 'village'],
      [405.8155012694923, 600, 'riverside'],
    ]);
    expect(pinned.stops.map((s) => [s.s, s.kind, s.id, s.seed])).toEqual([
      [159.18010569177568, 'busk', '2026-07-28/busk/0', 3514572248],
      [298.0812547897636, 'encounter', '2026-07-28/encounter/0', 1699331970],
      [425, 'vista', '2026-07-28/vista/0', 1387528194],
      [512.7703880320769, 'encounter', '2026-07-28/encounter/1', 1716109813],
      [600, 'campfire', '2026-07-28/campfire/0', 4175580662],
    ]);
  });

  it('puts the ground in the pinned day exactly where it did', () => {
    // Geometry is pinned separately from placement because they come from
    // different seed streams and can break independently.
    expect([0, 137.5, 600, 1201.25].map((s) => {
      const p = sampleRoad(pinned, s);
      return [p.x, p.y, p.heading];
    })).toEqual([
      [19.981959401363778, -0.5369609510896687, -0.00029478312836629775],
      [11.213712036576762, -1.6283862908394964, -0.11911369426792423],
      [7.949019031112194, -9.873596482697042, 0.06080879867127515],
      [-6.453527006656186, -9.099596530541028, -0.2522464440326799],
    ]);
    expect([[0, 0], [40, 250], [-120, 900], [12, 1500]].map(([x, z]) => terrainHeight(pinned, x, z))).toEqual([
      -1.4645869882622113, -9.307262736356128, 3.5418769765363303, -9.977719550029818,
    ]);
    // Three of those four probes sit on wild ground, and the 2026-07-30
    // falloff change moved only the first — which is a pin that would sleep
    // through most of what this file can get wrong. These are stated as
    // offsets from the centreline instead, one on the carriageway and two on
    // the bank, so the corridor's own shape is pinned and not merely the
    // noise underneath it. Not 8 m: that is the exact midpoint of the
    // falloff, where a smoothstep and a linear ramp both weigh 0.5 and agree
    // to the last bit — a pin placed there sleeps through the one mutation
    // this file most wants to catch.
    const cx = sampleRoad(pinned, 600).x;
    expect([2, 7, 11].map((d) => terrainHeight(pinned, cx + d, 600))).toEqual([
      -9.873596482697042, -10.393452566715732, -12.005888379150749,
    ]);
  });
});

describe('no hidden state between roads', () => {
  it('generates the same roads whatever order they are asked for in', () => {
    // The module keeps a one-slot memo of the per-road field seeds, and vista
    // placement reads the elevation profile through it during generation. If
    // that memo ever failed to invalidate, a road's vistas would depend on
    // which road was generated before it — a determinism bug that no
    // single-road test can see, because every road is self-consistent.
    const forward: string[] = [];
    for (let i = 0; i < 40; i++) forward.push(JSON.stringify(generateRoad(hashString(`order/${i}`), DAY)));

    const backward: string[] = [];
    for (let i = 39; i >= 0; i--) {
      const r = generateRoad(hashString(`order/${i}`), DAY);
      // Churn the memo between generations, the way a real frame loop would.
      terrainHeight(r, 900, 900);
      backward[i] = JSON.stringify(r);
    }
    expect(backward).toEqual(forward);
  });

  it('hands out fresh arrays and leaves the biome table alone', () => {
    const before = JSON.stringify(BIOMES);
    const a = generateRoad(5150, DAY);
    const b = generateRoad(5150, DAY);
    expect(a.bands).not.toBe(b.bands);
    expect(a.stops).not.toBe(b.stops);
    expect(a.stops[0]).not.toBe(b.stops[0]);
    a.stops.length = 0;
    a.bands[0].endS = -1;
    expect(b.stops.length).toBeGreaterThan(0);
    expect(b.bands[0].endS).toBeGreaterThan(0);
    expect(JSON.stringify(BIOMES)).toBe(before);
  });
});

describe('a few hundred days', () => {
  it('never produce a NaN in the geometry', () => {
    for (const r of sweep(300)) {
      for (let s = 0; s <= r.lengthM; s += 97) {
        const sample = sampleRoad(r, s);
        expect(Number.isNaN(sample.x)).toBe(false);
        expect(Number.isNaN(sample.y)).toBe(false);
        expect(Number.isNaN(sample.heading)).toBe(false);
        expect(Number.isNaN(terrainHeight(r, sample.x + 40, s))).toBe(false);
      }
    }
  });

  it('keep the ground within a walkable range of elevations', () => {
    for (const r of sweep(100)) {
      for (let s = 0; s <= r.lengthM; s += 31) {
        expect(Math.abs(sampleRoad(r, s).y)).toBeLessThan(25);
      }
    }
  });
});

describe('terrainSlope', () => {
  it('is the four height samples it stands for, on the lane, its banks and open ground', () => {
    const out = { dx: 0, dz: 0 };
    let worst = 0;
    for (const road of sweep(12)) {
      for (let z = 0; z < 700; z += 13.7) {
        const lane = sampleRoad(road, z).x;
        for (let u = -168; u <= 168; u += 1.3) {
          const x = lane + u;
          terrainSlope(road, x, z, out);
          const dx = (terrainHeight(road, x + 1, z) - terrainHeight(road, x - 1, z)) / 2;
          const dz = (terrainHeight(road, x, z + 1) - terrainHeight(road, x, z - 1)) / 2;
          worst = Math.max(worst, Math.abs(out.dx - dx), Math.abs(out.dz - dz));
        }
      }
    }
    expect(worst).toBeLessThan(1e-9);
  });

  it('never skips the corridor: open ground starts past the lane at its furthest swing', () => {
    const past = CURVE_AMPLITUDE_M + CORRIDOR_HALF_WIDTH_M + CORRIDOR_FALLOFF_M;
    for (const road of sweep(40)) {
      for (let z = 0; z < 2000; z += 9) {
        expect(Math.abs(sampleRoad(road, z).x) + CORRIDOR_HALF_WIDTH_M + CORRIDOR_FALLOFF_M).toBeLessThanOrEqual(past);
      }
    }
  });
});
