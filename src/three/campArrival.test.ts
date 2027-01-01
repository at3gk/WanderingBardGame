/**
 * Since run 631 he walks to the seat (`scenes/toTheSeat.ts`); this is for when he
 * is put there: the festival, and a camp that came late.
 *
 * Reaching camp sits the bard on the camp's seat, five or six metres off
 * the road point he walked to, in one frame. Run 408 (task 325) measured
 * the camera damping after him from the road: frame 1 at camp on a
 * portrait phone had the bard at x -2.7 and the fire at -4.0, off the left
 * edge (`tools/camp-arrival.mjs`). `CameraRig.carry` steps the camera with
 * him, so the walk-to-fire swing starts with him in the picture.
 */
import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { CameraRig, roundTheBack } from './CameraRig';
import { campfireLayout } from './scenes/campfireLayout';

const DT = 1 / 60;
const ASPECTS: Record<string, [number, number]> = { portrait: [390, 844], landscape: [844, 390] };

/**
 * The seated bard as a capsule for sight lines: an upright segment from the
 * seat to the crown with shoulder-width radius. An approximation of his
 * meshes (camp-arrival.mjs casts against the real ones); sized so the
 * seated figure (~0.9 m seat to crown, ~0.45 m across the shoulders) is not
 * made smaller than it is.
 */
const BARD_CROWN_M = 0.9;
const BARD_RADIUS_M = 0.24;

/** Closest distance between segments p0-p1 and q0-q1. */
function segSegDist(p0: Vector3, p1: Vector3, q0: Vector3, q1: Vector3): number {
  const d1 = p1.clone().sub(p0);
  const d2 = q1.clone().sub(q0);
  const r = p0.clone().sub(q0);
  const a = d1.dot(d1);
  const e = d2.dot(d2);
  const f = d2.dot(r);
  const c = d1.dot(r);
  const b = d1.dot(d2);
  const den = a * e - b * b;
  let s = den > 1e-12 ? Math.min(1, Math.max(0, (b * f - c * e) / den)) : 0;
  let t = (b * s + f) / e;
  if (t < 0) {
    t = 0;
    s = Math.min(1, Math.max(0, -c / a));
  } else if (t > 1) {
    t = 1;
    s = Math.min(1, Math.max(0, (b - c) / a));
  }
  const cp = p0.clone().addScaledVector(d1, s);
  const cq = q0.clone().addScaledVector(d2, t);
  return cp.distanceTo(cq);
}

/**
 * Is the fire behind the bard? Three rays from the camera to the fire at
 * 0.2, 0.4 and 0.6 m up its centre line, as camp-arrival.mjs casts them;
 * hidden when two or more pass through the bard's capsule.
 */
function fireHidden(cam: Vector3, fireBase: Vector3, seat: Vector3): boolean {
  const foot = seat.clone();
  const crown = seat.clone();
  crown.y += BARD_CROWN_M;
  let blocked = 0;
  for (const h of [0.2, 0.4, 0.6]) {
    const target = fireBase.clone();
    target.y += h;
    if (segSegDist(cam, target, foot, crown) <= BARD_RADIUS_M) blocked++;
  }
  return blocked >= 2;
}

function ndcX(rig: CameraRig, p: Vector3): number {
  rig.camera.updateMatrixWorld();
  return p.clone().project(rig.camera).x;
}

/** Frames of a 60 fps arrival: bard and fire screen x for `sec` seconds. */
function arrive(seed: number, [w, h]: [number, number], carry: boolean, sec = 3) {
  const rig = new CameraRig(w / h);
  rig.applyAspect(w, h);
  const heading = 0.4;
  const anchor = new Vector3(10, 2, 200);
  const road = { position: anchor.clone(), heading };
  rig.setMood('walking', 0);
  for (let t = 0; t < 3; t += DT) rig.update(road, DT, null);
  const layout = campfireLayout(seed, heading);
  const seat = {
    position: new Vector3(anchor.x + layout.seat.x, anchor.y + 0.45, anchor.z + layout.seat.z),
    heading: layout.seat.heading,
  };
  const fire = new Vector3(anchor.x + layout.fire.x, anchor.y + 0.4, anchor.z + layout.fire.z);
  const fireBase = new Vector3(anchor.x + layout.fire.x, anchor.y, anchor.z + layout.fire.z);
  rig.setMood('resting', 1.6);
  if (carry) rig.carry(seat.position.clone().sub(road.position));
  const frames: { t: number; bard: number; fire: number; hidden: boolean }[] = [];
  for (let i = 0; i * DT < sec; i++) {
    rig.update(seat, DT, null);
    const head = seat.position.clone();
    head.y += 0.45;
    frames.push({
      t: i * DT,
      bard: ndcX(rig, head),
      fire: ndcX(rig, fire),
      hidden: fireHidden(rig.camera.position, fireBase, seat.position),
    });
  }
  return frames;
}

const firstSeen = (frames: { t: number; fire: number }[]) =>
  frames.find((f) => Math.abs(f.fire) <= 1)?.t ?? Infinity;

describe('arriving at camp', () => {
  const seeds = Array.from({ length: 24 }, (_, i) => 1000 + i * 7919);
  const bardOut = (frames: { bard: number }[]) => frames.filter((f) => Math.abs(f.bard) > 1).length;

  it('without the carry, a portrait phone loses the bard on the first frame (the bug)', () => {
    const lost = seeds.filter((s) => Math.abs(arrive(s, ASPECTS.portrait, false)[0].bard) > 1);
    expect(lost.length).toBeGreaterThan(seeds.length / 2);
  });

  it('with the carry, the bard is in the picture on every frame, both phones', () => {
    for (const aspect of Object.values(ASPECTS))
      for (const s of seeds) expect(bardOut(arrive(s, aspect, true))).toBe(0);
  });

  it('a landscape phone has the fire in the picture from the first frame', () => {
    for (const s of seeds) expect(firstSeen(arrive(s, ASPECTS.landscape, true))).toBe(0);
  });

  it('a portrait phone swings the fire in sooner than before, inside 1.5 s', () => {
    // Measured run 408 over these seeds: 0.80-1.30 s with the carry,
    // 1.22-2.23 s without. The rest is the walk-to-fire swing, watched with
    // the bard in frame. Since run 415 (task 332's wider portrait side) a
    // camp whose fire is already near the frame shows it at 0.15-0.18 s
    // either way, and one seed ties to the frame, so "never later".
    for (const s of seeds) {
      const now = firstSeen(arrive(s, ASPECTS.portrait, true));
      expect(now).toBeLessThan(1.5);
      expect(now).toBeLessThanOrEqual(firstSeen(arrive(s, ASPECTS.portrait, false)));
    }
  });

  it('settles where it would have anyway', () => {
    for (const s of [seeds[0], seeds[5]]) {
      const a = arrive(s, ASPECTS.portrait, true, 8).at(-1)!;
      const b = arrive(s, ASPECTS.portrait, false, 8).at(-1)!;
      expect(Math.abs(a.fire - b.fire)).toBeLessThan(0.02);
      expect(Math.abs(a.bard - b.bard)).toBeLessThan(0.02);
    }
  });

  it('before the first update there is nothing to carry', () => {
    const rig = new CameraRig(1);
    rig.carry({ x: 5, y: 0, z: 5 });
    rig.update({ position: new Vector3(), heading: 0 }, DT, null);
    const fresh = new CameraRig(1);
    fresh.update({ position: new Vector3(), heading: 0 }, DT, null);
    expect(rig.camera.position.distanceTo(fresh.camera.position)).toBeLessThan(1e-9);
  });

  // Task 327 (run 410): measure only. How long does the bard stand between
  // camera and fire in the first 5 s at camp, per seed and phone? Run 409's
  // browser probe saw ~1.2 s (portrait) and ~0.9 s (landscape) on one day.
  const hiddenSec = (frames: { hidden: boolean }[]) => frames.filter((f) => f.hidden).length * DT;
  const tally = (aspect: [number, number]) => seeds.map((s) => hiddenSec(arrive(s, aspect, true, 5)));

  it('records how long the bard hides the fire, per seed (measured runs 410-411)', () => {
    // Measured run 410 over these 24 seeds, 5 s from reaching camp:
    // portrait 1.93-2.07 s on 9 seeds, 0 on 15; landscape 0.97-1.03 s on
    // the same 9, 0 on the rest. The 9 are exactly the camps pitched on
    // the left of the road (layout.fire.x < 0 at this heading), whose swing
    // has to cross the line behind his back; every right-hand camp is clear.
    // Run 411 (task 328, `roundTheBack`): the swing hurries across, so the
    // same 9 read portrait 0.33-0.37 s and landscape 0.15-0.17 s, and the
    // right-hand camps are untouched at 0.
    // Run 415 (task 332): a portrait phone keeps resting's whole `side`,
    // so the swing has as far to go as landscape's: portrait 0.15-0.17 s.
    const left = seeds.filter((s) => campfireLayout(s, 0.4).fire.x < 0);
    expect(left.length).toBe(9);
    for (const [aspect, lo, hi] of [
      [ASPECTS.portrait, 0.1, 0.25],
      [ASPECTS.landscape, 0.1, 0.25],
    ] as const) {
      const xs = tally(aspect);
      seeds.forEach((s, i) => {
        if (left.includes(s)) {
          expect(xs[i]).toBeGreaterThan(lo);
          expect(xs[i]).toBeLessThan(hi);
        } else expect(xs[i]).toBe(0);
      });
    }
  });

  // Task 328's target, met run 411.
  it('the fire is behind the bard for at most 0.5 s on every seed, both phones (task 328)', () => {
    for (const aspect of Object.values(ASPECTS)) for (const x of tally(aspect)) expect(x).toBeLessThanOrEqual(0.5);
  });

  // Task 330 (run 413): do the bard and the fire read as two shapes once
  // settled? The browser answers on the real meshes (`tools/camp-gap.mjs`):
  // on a portrait phone the held instrument's neck and strings reach 37-44
  // px into the flame's box on 3 of 6 days, the hat 22 px on a fourth. This
  // capsule has no instrument and no brim, so it cannot see that; it records
  // what the seated body alone leaves at this test's road heading, so task
  // 332 knows the crossing comes from what sticks out of him (the held
  // instrument, the brim), and that a fix judged on this capsule alone would
  // pass while the phone still shows one shape.
  const SETTLED_SEC = 5;
  function settledGapPx(seed: number, [w, h]: [number, number]): number {
    const rig = new CameraRig(w / h);
    rig.applyAspect(w, h);
    const heading = 0.4;
    const anchor = new Vector3(10, 2, 200);
    rig.setMood('walking', 0);
    for (let t = 0; t < 3; t += DT) rig.update({ position: anchor.clone(), heading }, DT, null);
    const layout = campfireLayout(seed, heading);
    const seat = {
      position: new Vector3(anchor.x + layout.seat.x, anchor.y + 0.45, anchor.z + layout.seat.z),
      heading: layout.seat.heading,
    };
    rig.setMood('resting', 1.6);
    rig.carry(seat.position.clone().sub(anchor));
    for (let i = 0; i * DT < SETTLED_SEC; i++) rig.update(seat, DT, null);
    rig.camera.updateMatrixWorld();
    const span = (base: Vector3, r: number, top: number) => {
      let x0 = Infinity;
      let x1 = -Infinity;
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        for (const y of [0, top]) {
          const q = new Vector3(base.x + Math.cos(a) * r, base.y + y, base.z + Math.sin(a) * r).project(rig.camera);
          const px = ((q.x + 1) / 2) * w;
          x0 = Math.min(x0, px);
          x1 = Math.max(x1, px);
        }
      }
      return [x0, x1];
    };
    const [b0, b1] = span(seat.position, BARD_RADIUS_M, BARD_CROWN_M);
    // Campfire.ts's flame: widest segment 0.3 m, top of the last at 0.86 m.
    const [f0, f1] = span(new Vector3(anchor.x + layout.fire.x, anchor.y, anchor.z + layout.fire.z), 0.3, 0.86);
    return Math.max(f0 - b1, b0 - f1);
  }

  it('records the screen gap between the seated body and the flame (task 330)', () => {
    // Measured run 413 over these 24 seeds: portrait, the 9 left-of-road
    // camps -5..2 px (touching, not crossing), the 15 right-hand camps
    // 25-36 px; landscape 34-40 and 51-58 px. Run 415 (task 332, portrait
    // keeps resting's whole `side`): portrait 63-74 and 93-106 px,
    // landscape unchanged. The real meshes' answer is camp-gap.mjs STRICT.
    const left = seeds.filter((s) => campfireLayout(s, 0.4).fire.x < 0);
    for (const s of seeds) {
      const p = settledGapPx(s, ASPECTS.portrait);
      const l = settledGapPx(s, ASPECTS.landscape);
      if (left.includes(s)) {
        expect(p).toBeGreaterThan(55);
        expect(l).toBeGreaterThan(30);
      } else {
        expect(p).toBeGreaterThan(85);
        expect(l).toBeGreaterThan(45);
      }
    }
  });
});

describe('roundTheBack', () => {
  const back = 0.3;
  it('is 0 where the camera settles and on the near side', () => {
    expect(roundTheBack(-back, back)).toBe(0);
    expect(roundTheBack(-back - 0.5, back)).toBe(0);
    expect(roundTheBack(-1.4, back)).toBe(0);
  });
  it('is 1 from halfway back to the line and beyond', () => {
    expect(roundTheBack(-back / 2, back)).toBe(1);
    expect(roundTheBack(0, back)).toBe(1);
    expect(roundTheBack(1.2, back)).toBe(1);
  });
  it('eases continuously in between, and mirrors with the side', () => {
    let prev = 0;
    for (let r = -back; r <= -back / 2; r += 0.005) {
      const v = roundTheBack(r, back);
      expect(v).toBeGreaterThanOrEqual(prev);
      expect(v - prev).toBeLessThan(0.1);
      prev = v;
    }
    expect(roundTheBack(0.2, -back)).toBe(roundTheBack(-0.2, back));
  });
  it('wraps the bearing, and a framing with no side never hurries', () => {
    expect(roundTheBack(-back + Math.PI * 2, back)).toBeCloseTo(0, 9);
    expect(roundTheBack(0, 0)).toBe(0);
  });
});
