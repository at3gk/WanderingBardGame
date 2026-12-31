import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import {
  MEETING_STAR_MIN_ELEVATION,
  MEETING_STAR_RATE,
  meetingStarDirection,
  firstStarDirection,
  greenLightDirection,
  meetingStarScreens,
  moonDirection,
  moonHaloRadius,
  moonScreen,
  MOON_HALO_RADIUS,
  roadMoonAmount,
  roadMoonDirection,
  roadMoonScreen,
} from './meetingStar';
import { skyStateAt } from './sky';
import { fireSky } from '../core/fireSky';
import { dayFractionAt } from '../core/journey';
import { hudChrome, PAGE_MOON_CLEAR, type HudBox } from '../ui/hudLayout';

/** Project a direction from the camera's eye back to NDC with three itself. */
function project(cam: PerspectiveCamera, dir: { x: number; y: number; z: number }): Vector3 {
  return new Vector3(dir.x, dir.y, dir.z).multiplyScalar(50).add(cam.position).project(cam);
}

function camera(eye: Vector3, target: Vector3, fov: number, aspect: number): PerspectiveCamera {
  const cam = new PerspectiveCamera(fov, aspect, 0.1, 700);
  cam.position.copy(eye);
  cam.lookAt(target);
  cam.updateMatrixWorld();
  return cam;
}

describe('meetingStarDirection', () => {
  // Roughly the settled encounter shots run 394 measured: pitched 7-11
  // degrees down, a wide lens on a portrait phone and a narrower one wide.
  const cases = [
    { name: 'landscape phone', eye: new Vector3(3, 2.4, -6), target: new Vector3(1, 1.5, 4), fov: 46, aspect: 2.16 },
    { name: 'portrait phone', eye: new Vector3(-1, 3.2, -7), target: new Vector3(0.5, 1.4, 3), fov: 74, aspect: 0.46 },
    { name: 'desktop, facing -x', eye: new Vector3(10, 2.2, 0), target: new Vector3(0, 1.3, 1), fov: 46, aspect: 1.78 },
  ];

  for (const c of cases) {
    it(`lands where it was asked, in the upper third (${c.name})`, () => {
      const dir = meetingStarDirection(c.eye, c.target, c.fov, c.aspect);
      expect(Math.hypot(dir.x, dir.y, dir.z)).toBeCloseTo(1, 6);
      const p = project(camera(c.eye, c.target, c.fov, c.aspect), dir);
      const want = meetingStarScreens(c.aspect)[0];
      expect(p.x).toBeCloseTo(want.x, 3);
      expect(p.y).toBeCloseTo(want.y, 3);
      expect(p.y).toBeGreaterThan(1 / 3);
      expect(p.z).toBeLessThan(1); // in front of the camera
      expect(Math.asin(dir.y)).toBeGreaterThan(MEETING_STAR_MIN_ELEVATION);
    });
  }

  it('keeps clear of the journal card and the purse, inside the sky band, on every viewport the tools shoot', () => {
    const inside = (b: HudBox, x: number, y: number, pad: number) =>
      x > b.left - pad && x < b.left + b.width + pad && y > b.top - pad && y < b.top + b.height + pad;
    for (const [width, height] of [
      [390, 844],
      [844, 390],
      [820, 1180],
      [1600, 900],
    ]) {
      const chrome = hudChrome({ width, height });
      for (const ndc of meetingStarScreens(width / height)) {
        const x = ((ndc.x + 1) / 2) * width;
        const y = ((1 - ndc.y) / 2) * height;
        const where = `${width}x${height} at ${x.toFixed(0)},${y.toFixed(0)}`;
        // A star's glow is a few pixels; 12 px keeps it off the card's wash.
        expect(inside(chrome.journal, x, y, 12), `journal, ${where}`).toBe(false);
        expect(inside(chrome.coins, x, y, 12), `purse, ${where}`).toBe(false);
        expect(x, where).toBeGreaterThan(chrome.safe.left + 12);
        expect(x, where).toBeLessThan(chrome.safe.left + chrome.safe.width - 12);
        expect(y / height, where).toBeLessThan(0.28);
      }
    }
  });

  it('stands in the half of the sky away from the sun on a wide screen', () => {
    const eye = new Vector3(0, 2, -5);
    const target = new Vector3(0, 1, 5);
    const cam = camera(eye, target, 46, 1.78);
    // Looking down +z, camera right is -x. A sun low on the right of the
    // screen sends the star left, and the other way round.
    const sunRight = { x: -0.9, y: 0.1, z: 0.42 };
    const sunLeft = { x: 0.9, y: 0.1, z: 0.42 };
    expect(project(cam, firstStarDirection(eye, target, 46, 1.78, sunRight)).x).toBeLessThan(0);
    expect(project(cam, firstStarDirection(eye, target, 46, 1.78, sunLeft)).x).toBeGreaterThan(0);
    // A tall screen has one spot and keeps it whatever the sun does.
    const tall = camera(eye, target, 70, 0.46);
    const a = project(tall, firstStarDirection(eye, target, 70, 0.46, sunRight));
    const b = project(tall, firstStarDirection(eye, target, 70, 0.46, sunLeft));
    expect(a.x).toBeCloseTo(b.x, 6);
  });

  it('is lifted clear of the ridges when the shot looks hard down', () => {
    const eye = new Vector3(0, 6, -4);
    const target = new Vector3(0, 0, 0);
    const dir = meetingStarDirection(eye, target, 40, 1.5);
    expect(Math.asin(dir.y)).toBeCloseTo(MEETING_STAR_MIN_ELEVATION, 6);
    expect(Math.hypot(dir.x, dir.y, dir.z)).toBeCloseTo(1, 6);
    // Still on the side of the screen it was asked for.
    const p = project(camera(eye, target, 40, 1.5), dir);
    expect(p.x).toBeGreaterThan(0);
  });

  it('follows the shot round: a camera facing the other way gets the opposite sky', () => {
    const a = meetingStarDirection(new Vector3(0, 2, -5), new Vector3(0, 1, 5), 46, 1.78);
    const b = meetingStarDirection(new Vector3(0, 2, 5), new Vector3(0, 1, -5), 46, 1.78);
    expect(a.z).toBeGreaterThan(0);
    expect(b.z).toBeLessThan(0);
  });

  it('arrives over a few seconds, not at once and not slower than the meeting', () => {
    expect(1 / MEETING_STAR_RATE).toBeGreaterThanOrEqual(2);
    expect(1 / MEETING_STAR_RATE).toBeLessThanOrEqual(4);
  });
});

describe('the moon ring (task 314)', () => {
  it('draws a ring that fits whole in the free sky corner on every viewport the tools shoot', () => {
    for (const [width, height, fov] of [
      [390, 844, 52],
      [844, 390, 46],
      [820, 1180, 50],
      [1600, 900, 46],
    ]) {
      const aspect = width / height;
      const r = moonHaloRadius(fov, aspect);
      expect(r).toBeLessThanOrEqual(MOON_HALO_RADIUS);
      // Angular radius back to pixels at the screen's centre scale.
      const px = (Math.tan(r) / Math.tan(((fov * Math.PI) / 180) / 2)) * (height / 2);
      const where = `${width}x${height}`;
      expect(px, where).toBeGreaterThan(25);
      {
        const coins = hudChrome({ width, height }).coins;
        const ndc = moonScreen(aspect, (coins.top + coins.height / 2) / height);
        // The page keeps its top this far down on a moon's night, upright (M184).
        if (aspect < 1) {
          expect(((1 - ndc.y) / 2) * height + px, where).toBeLessThan(coins.top + coins.height + PAGE_MOON_CLEAR);
        }
        const x = ((ndc.x + 1) / 2) * width;
        const y = ((1 - ndc.y) / 2) * height;
        expect(x - px, where).toBeGreaterThan(0);
        expect(x + px, where).toBeLessThan(width);
        expect(y - px, where).toBeGreaterThan(0);
        const chrome = hudChrome({ width, height });
        // Not round the purse: the ring's box stays clear of it.
        const c = chrome.coins;
        const overlapsPurse =
          x + px > c.left && x - px < c.left + c.width && y + px > c.top && y - px < c.top + c.height;
        expect(overlapsPurse, `purse, ${where}`).toBe(false);
      }
    }
  });

  it('puts the moon where it was asked', () => {
    const eye = new Vector3(3, 2.4, -6);
    const target = new Vector3(1, 1.5, 4);
    for (const aspect of [2.16, 0.46]) {
      const fov = aspect < 1 ? 52 : 46;
      const want = moonScreen(aspect, 0.045);
      const p = project(camera(eye, target, fov, aspect), moonDirection(eye, target, fov, aspect, 0.045));
      expect(p.x).toBeCloseTo(want.x, 3);
      expect(p.y).toBeCloseTo(want.y, 3);
    }
  });
});

describe('the green light (task 315)', () => {
  it('has a dark sky to stand in at every fire that has one', () => {
    for (let fire = 1; fire <= 30; fire++) {
      for (const legIndex of [0, 1]) {
        if (!fireSky({ campfires: fire, legIndex })) continue;
        const s = skyStateAt(dayFractionAt(600, 600, legIndex));
        expect(s.starness).toBeGreaterThan(0.1);
        expect(s.sunDirection.y).toBeLessThan(0.1);
      }
    }
  });

  it('stands on the horizon the settled shot looks out to, past the bard', () => {
    const eye = new Vector3(3, 2.4, -6);
    const target = new Vector3(1, 1.5, 4);
    const d = greenLightDirection(eye, target);
    expect(d.y).toBe(0);
    expect(Math.hypot(d.x, d.z)).toBeCloseTo(1, 6);
    // Straight ahead in the frame: the bearing projects to the screen's
    // horizontal centre on every shape of screen.
    for (const aspect of [0.46, 0.69, 1.78, 2.16]) {
      const p = project(camera(eye, target, 50, aspect), { x: d.x, y: 0.05, z: d.z });
      expect(Math.abs(p.x)).toBeLessThan(1e-3);
      expect(p.z).toBeLessThan(1);
    }
  });

  it('falls back to a bearing rather than NaN when the shot looks straight down', () => {
    const d = greenLightDirection({ x: 0, y: 5, z: 0 }, { x: 0, y: 0, z: 0 });
    expect([d.x, d.y, d.z].every(Number.isFinite)).toBe(true);
    expect(Math.hypot(d.x, d.z)).toBeCloseTo(1, 6);
  });
});

describe('the moon of a road by moonlight (M82, run 511)', () => {
  const night = (share: number) => skyStateAt(dayFractionAt(share, 1, 1));

  it('is whole from the first step to the small hours, and gone by sunrise', () => {
    for (const share of [0, 0.25, 0.5, 0.75]) expect(roadMoonAmount(night(share).starness)).toBeGreaterThan(0.95);
    expect(roadMoonAmount(night(1).starness)).toBeLessThan(roadMoonAmount(night(0.9).starness));
    expect(roadMoonAmount(skyStateAt(0.28).starness)).toBe(0);
  });

  it('crosses an upright screen from left to right, and lands where it was asked', () => {
    const eye = new Vector3(1, 2.3, -4);
    const look = new Vector3(0, 1.2, 2.4);
    let last = -1;
    for (const share of [0, 0.5, 1]) {
      const at = roadMoonScreen(0.46, share);
      const p = project(camera(eye, look, 48, 0.46), roadMoonDirection(eye, look, 48, 0.46, share));
      expect(p.x).toBeCloseTo(at.x, 3);
      expect(p.y).toBeCloseTo(at.y, 3);
      expect(at.x).toBeGreaterThan(last);
      last = at.x;
    }
  });

  it('lights a night a bard can be seen in: only this road is ever out at that hour', () => {
    expect(night(0.32).exposure).toBeGreaterThan(1.15);
  });
});
