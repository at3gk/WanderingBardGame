/**
 * Walking on from the fire lays a new road far from the old camp in world
 * space (run 376 measured the camera 1213 m from the bard 0.2 s after the
 * door). `CameraRig.cut()` lands the next frame on the subject instead.
 */
import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { CameraRig } from './CameraRig';

const settle = (rig: CameraRig, subject: { position: Vector3; heading: number }, sec: number) => {
  for (let t = 0; t < sec; t += 1 / 60) rig.update(subject, 1 / 60, null);
};

describe('CameraRig.cut', () => {
  const camp = { position: new Vector3(0, 0, 0), heading: 0 };
  const newRoad = { position: new Vector3(900, 4, -800), heading: 2.1 };

  it('without a cut, a leap leaves the camera far from the subject (the bug)', () => {
    const rig = new CameraRig(390 / 844);
    rig.setMood('resting', 0);
    settle(rig, camp, 3);
    rig.setMood('walking', 1.6);
    rig.update(newRoad, 1 / 60, null);
    expect(rig.camera.position.distanceTo(newRoad.position)).toBeGreaterThan(100);
  });

  it('after a cut, the very next frame is within a few metres of the subject', () => {
    const rig = new CameraRig(390 / 844);
    rig.setMood('resting', 0);
    settle(rig, camp, 3);
    rig.setMood('walking', 1.6);
    rig.cut();
    rig.update(newRoad, 1 / 60, null);
    expect(rig.camera.position.distanceTo(newRoad.position)).toBeLessThan(15);
    // ...and it looks toward the subject, not away from it.
    const toSubject = newRoad.position.clone().sub(rig.camera.position).normalize();
    const forward = new Vector3();
    rig.camera.getWorldDirection(forward);
    expect(forward.dot(toSubject)).toBeGreaterThan(0.7);
  });

  it('is play, not a pose: nothing is held, and it lands on the mood it cuts to', () => {
    const rig = new CameraRig(390 / 844);
    rig.setMood('resting', 0);
    settle(rig, camp, 3);
    rig.setMood('walking', 1.6);
    rig.cut();
    expect(rig.isPosed).toBe(false);
    rig.update(newRoad, 1 / 60, null);
    const first = rig.camera.position.clone();
    const firstFov = rig.camera.fov;
    settle(rig, newRoad, 3);
    // Frame 1 is already the walking framing (run 381: it used to be the
    // fire's, off the left edge of a phone); only drift and sway move it now.
    expect(rig.camera.position.distanceTo(first)).toBeLessThan(0.3);
    expect(Math.abs(rig.camera.fov - firstFov)).toBeLessThan(0.05);
    // ...and it stays with the subject throughout.
    expect(rig.camera.position.distanceTo(newRoad.position)).toBeLessThan(15);
  });

  it('frame 1 after a cut matches a walk that was never at a fire', () => {
    const cutRig = new CameraRig(390 / 844);
    cutRig.setMood('resting', 0);
    settle(cutRig, camp, 3);
    cutRig.setMood('walking', 1.6);
    cutRig.cut();
    cutRig.update(newRoad, 1 / 60, null);

    const walkRig = new CameraRig(390 / 844);
    walkRig.setMood('walking', 0);
    walkRig.update(newRoad, 1 / 60, null);

    // Only the idle drift differs: the cut rig has been running 3 s longer.
    expect(cutRig.camera.position.distanceTo(walkRig.camera.position)).toBeLessThan(0.2);
  });
});

describe('CameraRig snap', () => {
  it('a first frame is built on the subject heading, not the one the camera last had', () => {
    // Run 382: a snap placed frame 1 off the previous heading and then swung
    // ~7 m round over the next seconds. A fresh rig (heading 0) facing a
    // subject at 2.1 rad is the same fault without a fire.
    const rig = new CameraRig(390 / 844);
    const subject = { position: new Vector3(900, 4, -800), heading: 2.1 };
    rig.update(subject, 1 / 60, null);
    const first = rig.camera.position.clone();
    settle(rig, subject, 3);
    expect(rig.camera.position.distanceTo(first)).toBeLessThan(0.3);
  });
});

describe('CameraRig.calm', () => {
  const at = { position: new Vector3(0, 0, 0), heading: 0.4 };

  it('holds still on a still subject, where the usual camera breathes', () => {
    const travelled = (calm: boolean) => {
      const rig = new CameraRig(390 / 844);
      rig.calm = calm;
      rig.update(at, 1 / 60, null);
      const from = rig.camera.position.clone();
      let far = 0;
      for (let t = 0; t < 20; t += 1 / 30) {
        rig.update(at, 1 / 30, null);
        far = Math.max(far, rig.camera.position.distanceTo(from));
      }
      return far;
    };
    expect(travelled(false)).toBeGreaterThan(0.05);
    expect(travelled(true)).toBeLessThan(1e-6);
  });

  it('goes to a new framing in one frame and stays there', () => {
    for (const mood of ['encounter', 'busking', 'vista', 'resting'] as const) {
      const rig = new CameraRig(390 / 844);
      rig.calm = true;
      settle(rig, at, 1);
      rig.setMood(mood, 1.6);
      rig.update(at, 1 / 60, null);
      const first = rig.camera.position.clone();
      expect(first.distanceTo(rig.settledPosition(mood, at, new Vector3()))).toBeLessThan(0.01);
      settle(rig, at, 3);
      expect(rig.camera.position.distanceTo(first)).toBeLessThan(0.01);
    }
  });
});
