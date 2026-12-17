/**
 * Reaching camp sits the bard on the camp's seat, five or six metres off
 * the road point he walked to, in one frame. Run 408 (task 325) measured
 * the camera damping after him from the road: frame 1 at camp on a
 * portrait phone had the bard at x -2.7 and the fire at -4.0, off the left
 * edge (`tools/camp-arrival.mjs`). `CameraRig.carry` steps the camera with
 * him, so the walk-to-fire swing starts with him in the picture.
 */
import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { CameraRig } from './CameraRig';
import { campfireLayout } from './scenes/campfireLayout';

const DT = 1 / 60;
const ASPECTS: Record<string, [number, number]> = { portrait: [390, 844], landscape: [844, 390] };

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
  rig.setMood('resting', 1.6);
  if (carry) rig.carry(seat.position.clone().sub(road.position));
  const frames: { t: number; bard: number; fire: number }[] = [];
  for (let i = 0; i * DT < sec; i++) {
    rig.update(seat, DT, null);
    const head = seat.position.clone();
    head.y += 0.45;
    frames.push({ t: i * DT, bard: ndcX(rig, head), fire: ndcX(rig, fire) });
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
    // the bard in frame.
    for (const s of seeds) {
      const now = firstSeen(arrive(s, ASPECTS.portrait, true));
      expect(now).toBeLessThan(1.5);
      expect(now).toBeLessThan(firstSeen(arrive(s, ASPECTS.portrait, false)));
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
});
