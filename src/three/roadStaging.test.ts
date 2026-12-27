/**
 * The staging, checked through the camera that actually shoots it.
 *
 * A placement test that only asserts things about bearings and radii would
 * have passed every version of this arrangement that has ever been wrong,
 * because every one of them was defensible in metres and broken in pixels.
 * So this drives the real `CameraRig` into the real mood, settles it, and
 * projects each staged figure through the real projection matrix.
 *
 * The screen constant below is a measurement off the live game, taken
 * with `tools/staging-probe.mjs` at the poses `tools/postcard.mjs` shoots
 * (`05-golden-busk`, s = 940, and `06-dusk-encounter`, s = 1120).
 */
import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { CameraRig, type CameraMood } from './CameraRig';
import {
  BUSK_FACING_OFFSET,
  BUSK_LISTENER_SLOTS,
  BUSK_LISTENER_SLOTS_TALL,
  BUSK_SLOT_JITTER,
  DOG_ESCORT_DISTANCE_M,
  farFigureScale,
  hailing,
  MEETING_BEARING,
  MEETING_RADIUS,
  nextDogTrailRadius,
  homewardSpeed,
  stepAside,
  withinBand,
  type StagedSpot,
} from './roadStaging';
import { WALK_SPEED } from '../core/walk';

/** The shot every busk framing decision in this project has been judged on. */
const VIEWPORT = { width: 1600, height: 900 };

/** Half the width of the bard's own column in the frame, measured. */
const BARD_COLUMN_HALF = 0.055;

/**
 * Settle the rig into a mood over a subject standing still on flat ground.
 *
 * Six seconds at 60 Hz is far past the slowest smoothing in the file (1.6 s)
 * and matches what the postcard harness gets after `rig.reset()`. `posed` is
 * not available from here, so the drift and sway are still running; they are
 * under 0.15 m and 0.05 rad and every margin asserted below is far larger.
 */
function settled(mood: CameraMood, heading: number) {
  const rig = new CameraRig();
  rig.applyAspect(VIEWPORT.width, VIEWPORT.height);
  const subject = { position: new Vector3(0, 0, 0), heading };
  rig.setMood(mood, 0);
  for (let i = 0; i < 360; i++) rig.update(subject, 1 / 60, null);
  rig.camera.updateMatrixWorld(true);
  return rig.camera;
}

/** Where a figure standing at `spot` lands in the frame, 0..1 from top left. */
function screen(
  camera: ReturnType<typeof settled>,
  heading: number,
  spot: StagedSpot,
  height: number,
) {
  const angle = heading + spot.bearing;
  const v = new Vector3(
    Math.sin(angle) * spot.radius,
    height,
    Math.cos(angle) * spot.radius,
  );
  v.project(camera);
  return { x: (v.x + 1) / 2, y: (1 - v.y) / 2, depth: v.z };
}

/** Every corner of a slot's jitter box, plus its centre. */
function corners(spot: StagedSpot): StagedSpot[] {
  const out: StagedSpot[] = [];
  for (const db of [-BUSK_SLOT_JITTER.bearing, 0, BUSK_SLOT_JITTER.bearing]) {
    for (const dr of [-BUSK_SLOT_JITTER.radius, 0, BUSK_SLOT_JITTER.radius]) {
      out.push({ bearing: spot.bearing + db, radius: spot.radius + dr });
    }
  }
  return out;
}

/**
 * Headings covering both signs and the wrap. The whole arrangement is stated
 * relative to the bard, so nothing here may depend on which way the road runs
 * — and an arrangement that only composes on a north-south road is a bug that
 * would show up as "the crowd is wrong on some days".
 */
const HEADINGS = [0, 0.4, -0.4, 1.1, -1.1, 2.9, -2.9, Math.PI];

describe('the busk crowd, through the busking camera', () => {
  it('stands every listener inside the frame with a margin', () => {
    for (const heading of HEADINGS) {
      const camera = settled('busking', heading);
      for (const slot of BUSK_LISTENER_SLOTS) {
        for (const spot of corners(slot)) {
          const chest = screen(camera, heading, spot, 0.85);
          const feet = screen(camera, heading, spot, 0);
          const head = screen(camera, heading, spot, 1.5);
          expect(chest.depth).toBeLessThan(1);
          expect(chest.x).toBeGreaterThan(0.05);
          expect(chest.x).toBeLessThan(0.95);
          expect(head.y).toBeGreaterThan(0.05);
          expect(feet.y).toBeLessThan(0.95);
        }
      }
    }
  });

  it('never hides a listener behind the bard', () => {
    for (const heading of HEADINGS) {
      const camera = settled('busking', heading);
      const bard = screen(camera, heading, { bearing: 0, radius: 0 }, 0.85);
      for (const slot of BUSK_LISTENER_SLOTS) {
        for (const spot of corners(slot)) {
          const chest = screen(camera, heading, spot, 0.85);
          expect(Math.abs(chest.x - bard.x)).toBeGreaterThan(BARD_COLUMN_HALF);
        }
      }
    }
  });

  it('separates the slots from each other on screen', () => {
    // Two figures at the same screen position are one figure. Depth is what
    // makes slot 3 legal at a smaller horizontal gap than the rest: it stands
    // a metre and a half further back than its neighbours, so it reads as a
    // second rank rather than as an overlap.
    const heading = 0.4;
    const camera = settled('busking', heading);
    for (let i = 0; i < BUSK_LISTENER_SLOTS.length; i++) {
      for (let j = i + 1; j < BUSK_LISTENER_SLOTS.length; j++) {
        const a = BUSK_LISTENER_SLOTS[i];
        const b = BUSK_LISTENER_SLOTS[j];
        const gap = Math.abs(
          screen(camera, heading, a, 0.85).x - screen(camera, heading, b, 0.85).x,
        );
        const depth = Math.abs(a.radius - b.radius);
        expect(gap > 0.09 || depth > 1).toBe(true);
      }
    }
  });

  it('grows the arc outward as listeners arrive', () => {
    // The crowd model fills slots in order, so the *first* two have to be the
    // pair that composes on their own — one either side of the bard — and
    // every later one has to widen the group rather than move it.
    const heading = 0;
    const camera = settled('busking', heading);
    const bard = screen(camera, heading, { bearing: 0, radius: 0 }, 0.85).x;
    const first = screen(camera, heading, BUSK_LISTENER_SLOTS[0], 0.85).x;
    const second = screen(camera, heading, BUSK_LISTENER_SLOTS[1], 0.85).x;
    expect(Math.sign(first - bard)).not.toBe(Math.sign(second - bard));
  });

  it('turns the bard toward the arc without putting the camera behind him', () => {
    // The busking camera stands this far round from the bard's forward. The
    // turn must not carry it to pi, which is where the instrument he is
    // playing disappears into his own silhouette.
    const cameraBearing = Math.atan2(2.7, -3.9);
    const behind = Math.abs(cameraBearing - BUSK_FACING_OFFSET);
    expect(behind).toBeLessThan(Math.PI - 0.25);
    // And it has to be a turn *into* the group, not away from it.
    const centre =
      BUSK_LISTENER_SLOTS.reduce((sum, s) => sum + s.bearing, 0) / BUSK_LISTENER_SLOTS.length;
    expect(Math.sign(BUSK_FACING_OFFSET)).toBe(Math.sign(centre));
    expect(Math.abs(BUSK_FACING_OFFSET)).toBeLessThan(Math.abs(centre));
  });
});

describe('somebody met, through the encounter camera', () => {
  const band = (t: number): StagedSpot => ({
    bearing: withinBand(MEETING_BEARING, t),
    radius: withinBand(MEETING_RADIUS, t),
  });
  /** Both ends of each band and the unlucky corners where they disagree. */
  const CASES: StagedSpot[] = [
    band(0),
    band(0.5),
    band(1),
    { bearing: MEETING_BEARING[0], radius: MEETING_RADIUS[1] },
    { bearing: MEETING_BEARING[1], radius: MEETING_RADIUS[0] },
  ];

  it('stands them where the frame is already looking', () => {
    // `CameraRig`'s encounter framing swings its look target toward negative
    // bearings. A traveller placed on the other side is a traveller the shot
    // was composed to exclude.
    for (const spot of CASES) expect(spot.bearing).toBeLessThan(0);
  });

  it('puts them in frame, clear of the bard, at a legible size', () => {
    for (const heading of HEADINGS) {
      const camera = settled('encounter', heading);
      const bard = screen(camera, heading, { bearing: 0, radius: 0 }, 0.85);
      for (const spot of CASES) {
        const feet = screen(camera, heading, spot, 0);
        const head = screen(camera, heading, spot, 1.5);
        const chest = screen(camera, heading, spot, 0.85);
        expect(chest.depth).toBeLessThan(1);
        expect(chest.x).toBeGreaterThan(0.08);
        expect(chest.x).toBeLessThan(0.94);
        expect(head.y).toBeGreaterThan(0.05);
        expect(feet.y).toBeLessThan(0.95);
        // Two people in a frame, not a person and a speck: a metre and a half
        // of figure has to be worth at least a quarter of the frame's height.
        expect(feet.y - head.y).toBeGreaterThan(0.25);
        // And they must not be standing on him.
        expect(Math.abs(chest.x - bard.x)).toBeGreaterThan(0.09);
      }
    }
  });

  it('is a conversational distance rather than a wave across a field', () => {
    expect(MEETING_RADIUS[0]).toBeGreaterThan(2.2);
    expect(MEETING_RADIUS[1]).toBeLessThan(3.6);
  });
});

describe('the escort dog, walking beside before he falls behind', () => {
  it('holds the meeting radius exactly while ground covered is under the escort distance', () => {
    for (const radius of [3.5, 4.2, 5]) {
      let r = radius;
      for (let i = 0; i < 120; i++) {
        r = nextDogTrailRadius(r, i * 0.3, 1 / 60, 0.8);
      }
      expect(r).toBe(radius);
    }
  });

  it('starts growing the instant the escort distance is crossed, from wherever it was held', () => {
    const held = 4.1;
    const justUnder = nextDogTrailRadius(held, DOG_ESCORT_DISTANCE_M - 0.01, 1 / 60, 0.8);
    const justOver = nextDogTrailRadius(held, DOG_ESCORT_DISTANCE_M + 0.01, 1 / 60, 0.8);
    expect(justUnder).toBe(held);
    expect(justOver).toBeGreaterThan(held);
    expect(justOver - held).toBeCloseTo(0.8 / 60, 5);
  });

  it('keeps growing frame over frame once past the escort distance, same rate as every other creature', () => {
    let r = 4;
    const dt = 1 / 60;
    for (let i = 0; i < 60; i++) {
      r = nextDogTrailRadius(r, DOG_ESCORT_DISTANCE_M + 1, dt, 0.8);
    }
    expect(r).toBeCloseTo(4 + 0.8 * 1, 5);
  });

  it('is a real stretch of road, not a token distance', () => {
    // "To the end of his street" is a walk. A handful of metres would be
    // indistinguishable from the standing depart every other creature does.
    expect(DOG_ESCORT_DISTANCE_M).toBeGreaterThan(20);
  });
});

describe('the busk seen from down the road (M36)', () => {
  it('calls him over from far off and is still, and life size, by the time he is there', () => {
    const metres = Array.from({ length: 130 }, (_, i) => 129.5 - i);
    expect(metres.filter((m) => m > 40 && hailing(m) > 0).length).toBeGreaterThan(5);
    for (const m of metres.filter((m) => m < 9)) {
      expect(hailing(m)).toBe(0);
      expect(farFigureScale(m)).toBe(1);
    }
    // It never grows as he comes closer.
    for (let i = 1; i < metres.length; i++) {
      expect(farFigureScale(metres[i])).toBeLessThanOrEqual(farFigureScale(metres[i - 1]));
    }
  });

  it('gets everybody out of his way before he walks past them', () => {
    for (const table of [BUSK_LISTENER_SLOTS, BUSK_LISTENER_SLOTS_TALL]) {
      for (const { bearing, radius } of table) {
        let right = -Math.sin(bearing) * radius;
        const side = Math.sign(right);
        // At a full stride from the first frame, which is faster than he sets off.
        const seconds = (Math.cos(bearing) * radius) / WALK_SPEED;
        for (let t = 0; t < seconds; t += 1 / 60) right = stepAside(right, 1 / 60);
        expect(right * side).toBeGreaterThan(1.1);
      }
    }
  });

  it('sends everybody home as he leaves: soon, without a jerk, and not for ever (M84)', () => {
    expect(homewardSpeed(0, 0)).toBe(0);
    let gone = 0;
    let at = 0;
    for (let t = 0; t < 1; t += 1 / 60) {
      const speed = homewardSpeed(t, gone);
      expect(speed - at).toBeLessThan(0.15);
      at = speed;
      gone += speed / 60;
    }
    // Two people's width in the second the camera takes to close in.
    expect(gone).toBeGreaterThan(1.3);
    for (let t = 1; t < 10; t += 1 / 60) gone += homewardSpeed(t, gone) / 60;
    expect(gone).toBeLessThan(5.1);
  });
});
