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
 * way. The staff lies along the foot of the frame, under everybody's boots;
 * `busk-frame.mjs STRICT=1` checks that live.
 */
import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { CameraRig, tallFrame } from './CameraRig';
import {
  BUSK_LISTENER_SLOTS,
  BUSK_LISTENER_SLOTS_TALL,
  BUSK_SLOT_JITTER_TALL,
  buskListenerSlots,
  buskPlaces,
  buskRank,
  buskSlotJitter,
  cartOutward,
  GREET_COMPANY,
  GREET_LISTENER,
  GREET_MET,
  type Greeting,
  greetTurn,
  type StagedSpot,
} from './roadStaging';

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
  return { bard: at({ bearing: 0, radius: 0 }), at, slots: buskListenerSlots(rig.screenTallness), jitter: buskSlotJitter(rig.screenTallness) };
}

function corners(spot: StagedSpot): StagedSpot[] {
  const out: StagedSpot[] = [];
  for (const db of [-BUSK_SLOT_JITTER_TALL.bearing, 0, BUSK_SLOT_JITTER_TALL.bearing]) {
    for (const dr of [-BUSK_SLOT_JITTER_TALL.radius, 0, BUSK_SLOT_JITTER_TALL.radius]) {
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
        expect(f.slots).toBe(BUSK_LISTENER_SLOTS_TALL);
        expect(f.jitter).toBe(BUSK_SLOT_JITTER_TALL);
        f.slots.forEach((slot, i) => {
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

  it('two stand each side of him, and all four are clear of each other (M40)', () => {
    // Slots 0 and 2 to his right, 1 and 3 to his left. At every jitter corner the
    // two on a side stay further apart than a head is wide (0.05 on a phone).
    for (const [w, h] of TALL_VIEWPORTS) {
      for (const heading of HEADINGS) {
        const f = busk(w, h, heading);
        const xs = f.slots.map((slot) => corners(slot).map((spot) => f.at(spot).x));
        const where = `${w}x${h} heading ${heading}`;
        for (const side of [xs[0], xs[2]]) expect(Math.min(...side), where).toBeGreaterThan(f.bard.x + 0.05);
        for (const side of [xs[1], xs[3]]) expect(Math.max(...side), where).toBeLessThan(f.bard.x - 0.05);
        expect(Math.min(...xs[2]) - Math.max(...xs[0]), where).toBeGreaterThan(0);
        expect(Math.min(...xs[1]) - Math.max(...xs[3]), where).toBeGreaterThan(0);
        const mid = f.slots.map((slot) => f.at(slot).x);
        expect(mid[2] - mid[0], where).toBeGreaterThan(0.1);
        expect(mid[1] - mid[3], where).toBeGreaterThan(0.08);
      }
    }
  });

  it('a wide screen keeps the wide table, and a crowd is the same size on every device', () => {
    for (const [w, h] of [
      [1600, 900],
      [844, 390],
      [1024, 768],
    ]) {
      expect(busk(w, h, 0).slots, `${w}x${h}`).toBe(BUSK_LISTENER_SLOTS);
    }
    expect(BUSK_LISTENER_SLOTS_TALL.length).toBe(BUSK_LISTENER_SLOTS.length);
  });

  it('on a wide screen the first two listeners stand one either side of the bard', () => {
    // The wide table's own rule (roadStaging): a two-listener busk is one
    // either side of him. Landscape has the room for it.
    for (const heading of HEADINGS) {
      const f = busk(1600, 900, heading);
      const a = f.at(BUSK_LISTENER_SLOTS[0]).x - f.bard.x;
      const b = f.at(BUSK_LISTENER_SLOTS[1]).x - f.bard.x;
      expect(Math.sign(a)).not.toBe(Math.sign(b));
    }
  });
});

describe('buskPlaces', () => {
  it('fills the slots in order when no pedlar comes', () => {
    expect(buskPlaces(['elder', 'child', 'walker'])).toEqual([0, 1, 2]);
  });

  it('gives a cart room on the outside, and hides nobody small behind it', () => {
    expect(buskPlaces(['pedlar', 'child', 'walker'])).toEqual([0, 3, 1]);
    expect(buskPlaces(['elder', 'child', 'pedlar'])).toEqual([0, 2, 1]);
    expect(buskPlaces(['walker', 'pedlar', 'child'])).toEqual([0, 1, 2]);
    expect(buskPlaces(['elder', 'child', 'walker', 'pedlar'])).toEqual([0, 2, 4, 1]);
    expect(cartOutward('pedlar', 1)).toBe(true);
    expect(cartOutward('pedlar', 0)).toBe(false);
    expect(cartOutward('walker', 3)).toBe(true);
    expect(cartOutward('walker', 4)).toBe(true);
    expect(cartOutward('child', 3)).toBe(false);
    // Behind the gardener's basket on the right, his goose goes to the far side (M219).
    expect(cartOutward('child', 2)).toBe(true);
  });

  it('the elder is there first, and the cart comes before whoever stands behind it (M216)', () => {
    const order = (kinds: string[]) => [...kinds].sort((a, b) => buskRank(a, kinds) - buskRank(b, kinds));
    expect(order(['walker', 'pedlar', 'child', 'elder'])).toEqual(['elder', 'pedlar', 'child', 'walker']);
    expect(order(['walker', 'pedlar', 'child'])).toEqual(['walker', 'pedlar', 'child']);
  });

  it('stands whoever is behind a cart well back from it on a tall screen (M216)', () => {
    const places = buskPlaces(['elder', 'child', 'walker', 'pedlar']);
    const [walker, pedlar] = [2, 3].map((at) => BUSK_LISTENER_SLOTS_TALL[places[at]]);
    expect(walker.radius - pedlar.radius).toBeGreaterThan(1.5);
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

describe('greetTurn', () => {
  it('turns toward whoever waits over the last steps only, never all the way, and not on a wide screen', () => {
    expect(greetTurn(-0.3, 6, 1)).toBeCloseTo(0);
    expect(greetTurn(-0.5, 2, 1)).toBeLessThan(0);
    expect(greetTurn(-0.5, 0, 1)).toBeCloseTo(-0.3);
    expect(greetTurn(-0.5, 0, 0)).toBeCloseTo(0);
    for (let m = 5; m > 0; m -= 0.5) expect(Math.abs(greetTurn(-0.5, m - 0.5, 1))).toBeGreaterThanOrEqual(Math.abs(greetTurn(-0.5, m, 1)));
  });

  it('starts sooner for somebody met, and never turns all the way', () => {
    expect(greetTurn(-1, 6, 1, GREET_MET)).toBeLessThan(-0.05);
    expect(greetTurn(-1, 0, 1, GREET_MET)).toBeCloseTo(-GREET_MET.turn);
    expect(greetTurn(-1, 0, 0, GREET_MET)).toBeCloseTo(0);
    expect(GREET_MET.turn).toBeLessThan(0.7);
  });

  it('mostly only looks round at whoever waits at a busk, or he stands in front of them (M222)', () => {
    expect(GREET_LISTENER.swing).toBeLessThanOrEqual(0.25);
    expect(GREET_LISTENER.back).toBeGreaterThan(0);
  });

  it('a glance looks round without carrying the camera as far, where asked (M213)', () => {
    const at = (glance: number, swing: number) => {
      const rig = new CameraRig(360 / 740);
      rig.applyAspect(360, 740);
      rig.glance = glance;
      rig.glanceSwing = swing;
      rig.setMood('walking', 0);
      rig.update({ position: new Vector3(0, 0, 0), heading: 0 }, 0, null);
      const eye = rig.camera.getWorldDirection(new Vector3());
      return { stands: Math.atan2(-rig.camera.position.x, -rig.camera.position.z), looks: Math.atan2(eye.x, eye.z) };
    };
    const [none, whole, part] = [at(0, 1), at(-0.5, 1), at(-0.5, 0)];
    expect(whole.stands - none.stands).toBeCloseTo(-0.5, 1);
    expect(part.stands).toBeCloseTo(none.stands, 1);
    expect(part.looks).toBeLessThan(none.looks - 0.1);
  });

  it('a turn to whoever is met falls back to keep him whole, and not once it is over (M218)', () => {
    const at = (glance: number, { swing, back }: Greeting) => {
      const rig = new CameraRig(390 / 844);
      rig.applyAspect(390, 844);
      Object.assign(rig, { glance, glanceSwing: swing, glanceBack: back });
      rig.setMood('walking', 0);
      rig.update({ position: new Vector3(0, 0, 0), heading: 0 }, 0, null);
      rig.camera.updateMatrixWorld(true);
      // The outer edge of his hat: a quarter of a metre from its middle, whichever way the shot has come round.
      const edge = new Vector3(-0.25, 0, 0).applyQuaternion(rig.camera.quaternion).add(new Vector3(0, 1.3, 0));
      return { off: Math.hypot(rig.camera.position.x, rig.camera.position.z), edge: edge.project(rig.camera).x };
    };
    for (const how of [GREET_MET, GREET_COMPANY]) {
      const turned = -how.turn * 1.05;
      expect(at(turned, how).edge).toBeGreaterThan(-1);
      expect(at(turned, how).edge).toBeGreaterThan(at(turned, { ...how, back: 0 }).edge);
      expect(at(0, how).off).toBeCloseTo(at(0, GREET_LISTENER).off);
    }
  });
});
