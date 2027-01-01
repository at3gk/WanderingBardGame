/**
 * Whoever the bard meets is in the picture on every screen shape (task 297).
 * Run 379's `tools/meeting-frame.mjs` found the met animal off the right
 * edge on a phone held upright (x 1.50-1.83 of the width) and a tablet
 * (1.13-1.34): the encounter's yaw was narrowed on a tall screen like a
 * one-person shot. These drive the real rig into the encounter on each
 * viewport and project a figure stood anywhere in the meeting's band.
 */
import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { CameraRig, encounterMood, tallFrame, type CameraMood } from './CameraRig';
import { MEETING_BEARING, MEETING_RADIUS, companyBearing, meetingBearing } from './roadStaging';
import { MEETING_CAST } from '../core/meetingCast';

const VIEWPORTS: [number, number][] = [
  [390, 844],
  [844, 390],
  [820, 1180],
  [1600, 900],
];

// The animals stand further out than people (RoadStage.placeMeeting): the
// cat, dog and kingfisher from 3.5 m, the fox, owl and heron 5-7, the deer to 9.
const RADII = [MEETING_RADIUS[0], MEETING_RADIUS[1], 3.5, 5, 7, 9];
const BEARINGS = [MEETING_BEARING[0], (MEETING_BEARING[0] + MEETING_BEARING[1]) / 2, MEETING_BEARING[1]];

function framedAt(w: number, h: number, mood: CameraMood = 'encounter') {
  const rig = new CameraRig(w / h);
  rig.applyAspect(w, h);
  const bard = { position: new Vector3(0, 0, 0), heading: 0.4 };
  rig.setMood(mood, 0.5);
  for (let t = 0; t < 8; t += 1 / 60) rig.update(bard, 1 / 60, null);
  // No drift in the measurement: pose the camera where it settled.
  const cam = rig.camera;
  cam.updateMatrixWorld(true);
  const x = (p: Vector3) => {
    const v = p.clone().setY(0.4).project(cam);
    return { x: (v.x + 1) / 2, behind: v.z > 1 };
  };
  return {
    tallness: rig.screenTallness,
    bard: x(bard.position),
    // Where the road goes: a point 60 m on along his heading.
    road: x(new Vector3(Math.sin(bard.heading) * 60, 0, Math.cos(bard.heading) * 60)),
    // `side`: metres to their own left, as `RoadStage.stand` places a company.
    figure: (bearing: number, radius: number, side = 0) => {
      const a = bard.heading + bearing;
      return x(
        new Vector3(
          Math.sin(a) * radius - Math.cos(a) * side,
          0,
          Math.cos(a) * radius + Math.sin(a) * side,
        ),
      );
    },
  };
}

describe('the meeting frame', () => {
  for (const [w, h] of VIEWPORTS) {
    it(`${w}x${h}: the bard and whoever he meets are both in the picture`, () => {
      const f = framedAt(w, h);
      expect(f.bard.behind).toBe(false);
      expect(f.bard.x).toBeGreaterThan(0.04);
      expect(f.bard.x).toBeLessThan(0.96);
      for (const b of BEARINGS) {
        for (const r of RADII) {
          const p = f.figure(b, r);
          expect(p.behind).toBe(false);
          expect(p.x, `bearing ${b} radius ${r}`).toBeGreaterThan(0.04);
          expect(p.x, `bearing ${b} radius ${r}`).toBeLessThan(0.96);
          // Beside him on the side the line says, not stood in front of him.
          expect(p.x, `bearing ${b} radius ${r}`).toBeGreaterThan(f.bard.x + 0.05);
        }
      }
    });
  }
});

describe('where a meeting stands on a tall screen (M206)', () => {
  const [far, near] = MEETING_BEARING;

  it('is where it always was on a wide screen', () => {
    for (const b of BEARINGS) expect(meetingBearing(b, 0)).toBeCloseTo(b, 9);
  });

  it('keeps the far end, and stays off the bard at the near one', () => {
    expect(meetingBearing(far, 1)).toBeCloseTo(far, 9);
    const [w, h] = [360, 740];
    const f = framedAt(w, h);
    for (const r of MEETING_RADIUS) {
      // His hat and the elbow he plays with reach this far from his middle.
      expect(f.figure(meetingBearing(near, f.tallness), r).x).toBeGreaterThan(f.bard.x + 0.2);
    }
  });
});

describe('a company met together (M38)', () => {
  for (const [w, h] of [[360, 740], ...VIEWPORTS]) {
    it(`${w}x${h}: every one of them is in the picture, wherever they were drawn`, () => {
      const f = framedAt(w, h);
      const { tallness } = f;
      for (const [id, cast] of Object.entries(MEETING_CAST)) {
        if (cast.length < 2) continue;
        for (const drawn of BEARINGS) {
          for (const r of MEETING_RADIUS) {
            for (const { part, side } of cast) {
              const p = f.figure(companyBearing(drawn, cast.length, tallness), r, side);
              const where = `${id} ${part} bearing ${drawn} radius ${r}`;
              expect(p.behind, where).toBe(false);
              // Room for a robe and a staff beyond their middle.
              expect(p.x, where).toBeLessThan(0.86);
              expect(p.x, where).toBeGreaterThan(f.bard.x + 0.05);
            }
          }
        }
      }
    });
  }
});

describe('tallFrame', () => {
  const plain = { side: 1.2, lookYaw: 0, distance: 4 };
  const met = { side: 1.5, lookYaw: -0.22, distance: 3.6, tall: { side: 2, lookYaw: 5, distance: 0.5 } };

  it('a one-person framing keeps the general rule: side and yaw narrowed, distance kept', () => {
    expect(tallFrame(plain, 0.5, 1)).toEqual({ side: 0.6, lookYaw: 0, distance: 4 });
  });

  it('a framing with its own tall answer ignores sideNarrow and reaches its values at full tallness', () => {
    expect(tallFrame(met, 0.5, 0)).toEqual({ side: 1.5, lookYaw: -0.22, distance: 3.6 });
    const full = tallFrame(met, 0.5, 1);
    expect(full.side).toBeCloseTo(3);
    expect(full.lookYaw).toBeCloseTo(-1.1);
    expect(full.distance).toBeCloseTo(4.1);
    const half = tallFrame(met, 0.5, 0.5);
    expect(half.side).toBeCloseTo(2.25);
    expect(half.lookYaw).toBeCloseTo(-0.66);
  });

  it('clamps tallness so nothing past a phone held upright overshoots', () => {
    expect(tallFrame(met, 0.5, 3)).toEqual(tallFrame(met, 0.5, 1));
  });
});

describe('a meeting with nobody stood (task 305)', () => {
  it('stands someone only when the meeting has a figure', () => {
    expect(encounterMood(true)).toBe('encounter');
    expect(encounterMood(false)).toBe('encounterUnstood');
  });

  for (const [w, h] of VIEWPORTS) {
    it(`${w}x${h}: keeps the bard and the road in the picture`, () => {
      const f = framedAt(w, h, 'encounterUnstood');
      expect(f.bard.behind).toBe(false);
      expect(f.bard.x).toBeGreaterThan(0.3);
      expect(f.bard.x).toBeLessThan(0.7);
      expect(f.road.behind).toBe(false);
      expect(f.road.x).toBeGreaterThan(0.04);
      expect(f.road.x).toBeLessThan(0.96);
    });
  }

  it('on a wide screen is the same shot as a meeting with someone stood', () => {
    const met = framedAt(1600, 900, 'encounter');
    const alone = framedAt(1600, 900, 'encounterUnstood');
    expect(alone.bard.x).toBeCloseTo(met.bard.x, 6);
    expect(alone.road.x).toBeCloseTo(met.road.x, 6);
  });

  it('on a phone held upright does not turn toward the empty side as the met shot does', () => {
    const met = framedAt(390, 844, 'encounter');
    const alone = framedAt(390, 844, 'encounterUnstood');
    // The met shot gives the road up for two figures; the unstood one keeps it.
    expect(met.road.x < 0.04 || met.road.x > 0.96 || met.road.behind).toBe(true);
    expect(alone.bard.x).toBeGreaterThan(met.bard.x + 0.1);
  });
});
