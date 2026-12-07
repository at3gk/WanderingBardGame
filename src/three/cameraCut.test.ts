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

  it('is play, not a pose: the mood blend carries on and nothing is held', () => {
    const rig = new CameraRig(390 / 844);
    rig.setMood('resting', 0);
    settle(rig, camp, 3);
    rig.setMood('walking', 1.6);
    rig.cut();
    expect(rig.isPosed).toBe(false);
    rig.update(newRoad, 1 / 60, null);
    const first = rig.camera.position.clone();
    settle(rig, newRoad, 3);
    // The resting→walking blend still moves the camera after the cut...
    expect(rig.camera.position.distanceTo(first)).toBeGreaterThan(0.2);
    // ...and it stays with the subject throughout.
    expect(rig.camera.position.distanceTo(newRoad.position)).toBeLessThan(15);
  });
});
