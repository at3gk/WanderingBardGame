/**
 * The crowd is in the picture when the bard busks on a phone held upright
 * (task 335). Run 416 played a portrait busk and saw one listener of two,
 * behind the staff ribbon and the bard's hat brim, and the other off the
 * right edge; `tools/busk-frame.mjs` measured it live at x 1.37 (run 417).
 * Landscape framed both. The busk had no `tall`, so a tall screen took the
 * general rule and narrowed a shot of a crowd like a shot of one person.
 *
 * These drive the real rig into the busk on each tall viewport and project
 * every listener slot, at every corner of its jitter, on roads running every
 * way. The staff ribbon is not here: it is drawn from a live tune, so
 * `busk-frame.mjs STRICT=1` is what checks a listener stands clear of it
 * (still red on tall screens, task 337).
 */
import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { CameraRig, tallFrame } from './CameraRig';
import { BUSK_LISTENER_SLOTS, BUSK_SLOT_JITTER, type StagedSpot } from './roadStaging';

const TALL_VIEWPORTS: [number, number][] = [
  [390, 844],
  [820, 1180],
];
const HEADINGS = [0, 0.4, -0.4, 1.1, -1.1, 2.9, -2.9, Math.PI];

function busk(w: number, h: number, heading: number) {
  const rig = new CameraRig(w / h);
  rig.applyAspect(w, h);
  const bard = { position: new Vector3(0, 0, 0), heading };
  rig.setMood('busking', 0);
  for (let i = 0; i < 360; i++) rig.update(bard, 1 / 60, null);
  const cam = rig.camera;
  cam.updateMatrixWorld(true);
  const at = (spot: StagedSpot) => {
    const a = heading + spot.bearing;
    const v = new Vector3(Math.sin(a) * spot.radius, 0.85, Math.cos(a) * spot.radius).project(cam);
    return { x: (v.x + 1) / 2, behind: v.z > 1 };
  };
  return { bard: at({ bearing: 0, radius: 0 }), at };
}

function corners(spot: StagedSpot): StagedSpot[] {
  const out: StagedSpot[] = [];
  for (const db of [-BUSK_SLOT_JITTER.bearing, 0, BUSK_SLOT_JITTER.bearing]) {
    for (const dr of [-BUSK_SLOT_JITTER.radius, 0, BUSK_SLOT_JITTER.radius]) {
      out.push({ bearing: spot.bearing + db, radius: spot.radius + dr });
    }
  }
  return out;
}

describe('the busk frame on a tall screen', () => {
  for (const [w, h] of TALL_VIEWPORTS) {
    it(`${w}x${h}: every listener slot is in the picture and clear of the bard`, () => {
      for (const heading of HEADINGS) {
        const f = busk(w, h, heading);
        expect(f.bard.x).toBeGreaterThan(0.2);
        expect(f.bard.x).toBeLessThan(0.8);
        BUSK_LISTENER_SLOTS.forEach((slot, i) => {
          for (const spot of corners(slot)) {
            const p = f.at(spot);
            const where = `heading ${heading} slot ${i} (${spot.bearing.toFixed(2)}, ${spot.radius.toFixed(2)})`;
            expect(p.behind, where).toBe(false);
            expect(p.x, where).toBeGreaterThan(0.05);
            expect(p.x, where).toBeLessThan(0.95);
            expect(Math.abs(p.x - f.bard.x), where).toBeGreaterThan(0.08);
          }
        });
      }
    });
  }

  it('the first two listeners stand one either side of the bard', () => {
    // The arrangement's own rule (roadStaging): a two-listener busk is one
    // either side of him, and the tall shot must not fold them onto one side.
    for (const heading of HEADINGS) {
      const f = busk(390, 844, heading);
      const a = f.at(BUSK_LISTENER_SLOTS[0]).x - f.bard.x;
      const b = f.at(BUSK_LISTENER_SLOTS[1]).x - f.bard.x;
      expect(Math.sign(a)).not.toBe(Math.sign(b));
    }
  });
});

describe('tallFrame turn', () => {
  it('adds its radians to the look, eased by tallness, where a multiplier cannot turn a zero', () => {
    const f = { side: 2.7, lookYaw: 0, distance: 3.9, tall: { side: 2, lookYaw: 1, distance: 2.5, turn: -0.8 } };
    expect(tallFrame(f, 0.5, 0)).toEqual({ side: 2.7, lookYaw: 0, distance: 3.9 });
    const full = tallFrame(f, 0.5, 1);
    expect(full.side).toBeCloseTo(5.4);
    expect(full.lookYaw).toBeCloseTo(-0.8);
    expect(full.distance).toBeCloseTo(6.4);
    expect(tallFrame(f, 0.5, 0.5).lookYaw).toBeCloseTo(-0.4);
  });
});
