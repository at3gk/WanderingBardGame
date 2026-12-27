/**
 * The seated pose, pinned.
 *
 * These exist because the seated bard has been re-diagnosed three times off
 * screenshots and twice re-tuned in the wrong place, and nothing in the
 * project could tell anyone what the rig was actually doing. Both facts
 * below were measured off a live frame before they were written down here:
 * the thighs come out within seven degrees of horizontal, and the left hand
 * lands on the neck of the instrument to within two centimetres.
 *
 * They are written against the *world* transform of the parts rather than
 * against the constants, so a change to `SIT_PELVIS`, `SIT_THIGH`, the knee
 * derivation or the pivot hierarchy has to keep the result rather than keep
 * the arithmetic. That is the whole point: an earlier wave changed a camera
 * angle to fix a pose problem that a check like this would have shown was
 * not there.
 */
import { Box3, BufferAttribute, BufferGeometry, Matrix4, Mesh, Object3D, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { Bard, HANDS_HOLD_SEC, INSTRUMENT_SHAPES, SITTING_SEAT_HEIGHT_M, cloakGeometry, hairGeometry, instrumentGeometry, instrumentShape } from './Bard';
import { INSTRUMENTS, instrumentById } from '../../core/instruments';
import { BOOK_TWO_SONGS, SONGS } from '../../core/songs';
import { startWalkTune } from '../../core/walk';
import { createPainterlyGlobals } from '../painterly';

/** A bard, settled into a pose, with every matrix up to date. */
function seated(pose: 'sitting' | 'walking' | 'playing' = 'sitting'): Bard {
  const bard = new Bard(createPainterlyGlobals());
  bard.setPose(pose, 0.01);
  bard.settlePose();
  // One update to run the pose maths, then again so nothing depends on the
  // very first frame's zeroed state.
  bard.update(1 / 60, 0);
  bard.update(1 / 60, 0);
  bard.object.updateMatrixWorld(true);
  return bard;
}

/** Anything private on the rig, read by name. Tests are allowed to look. */
function part(bard: Bard, name: string): Object3D {
  const found = (bard as unknown as Record<string, unknown>)[name];
  return found as Object3D;
}

function worldPoint(object: Object3D, local: Vector3): Vector3 {
  return local.clone().applyMatrix4(object.matrixWorld);
}

/** `BASE_BPM` in RoadStage.ts. */
const BASE_BPM = 92;

const ORIGIN = new Vector3(0, 0, 0);

describe('the seated bard', () => {
  it('carries both thighs within ten degrees of horizontal', () => {
    const bard = seated();
    const knees = part(bard, 'knees') as unknown as Object3D[];
    const hips = [part(bard, 'leftLeg'), part(bard, 'rightLeg')];
    for (let i = 0; i < 2; i++) {
      const hip = worldPoint(hips[i], ORIGIN);
      const knee = worldPoint(knees[i], ORIGIN);
      const thigh = knee.clone().sub(hip);
      const degreesOffHorizontal = Math.abs((Math.asin(thigh.y / thigh.length()) * 180) / Math.PI);
      expect(degreesOffHorizontal).toBeLessThan(10);
    }
  });

  it('stands the thighs up when he is not sitting, so the check can fail', () => {
    const bard = seated('walking');
    const knees = part(bard, 'knees') as unknown as Object3D[];
    const hip = worldPoint(part(bard, 'leftLeg'), ORIGIN);
    const knee = worldPoint(knees[0], ORIGIN);
    const thigh = knee.clone().sub(hip);
    const degreesOffHorizontal = Math.abs((Math.asin(thigh.y / thigh.length()) * 180) / Math.PI);
    expect(degreesOffHorizontal).toBeGreaterThan(60);
  });

  it('drops the boots to the seat height the campfire builds its log to', () => {
    const bard = seated();
    const knees = part(bard, 'knees') as unknown as Object3D[];
    let lowest = Infinity;
    for (const knee of knees) lowest = Math.min(lowest, worldPoint(knee, new Vector3(0, -0.32, 0)).y);
    // The group origin is the seat surface, so the boots hang below it by
    // about the seat's own height. A hand's width of tolerance: the pose is
    // deliberately asymmetric.
    expect(lowest).toBeLessThan(-SITTING_SEAT_HEIGHT_M * 0.6);
    expect(lowest).toBeGreaterThan(-SITTING_SEAT_HEIGHT_M * 1.9);
  });

  it('puts the left hand on the neck of the instrument', () => {
    const bard = seated();
    const arm = part(bard, 'leftArm');
    const pivot = part(bard, 'instrumentPivot');
    const hand = worldPoint(arm, new Vector3(0, -0.43, 0));
    // Nearest point on the neck segment to the hand, in the instrument's own
    // frame: the neck runs up local +Y from -0.065 to 0.245.
    let best = Infinity;
    for (let t = -0.065; t <= 0.245; t += 0.005) {
      best = Math.min(best, hand.distanceTo(worldPoint(pivot, new Vector3(0, t, 0))));
    }
    expect(best).toBeLessThan(0.05);
  });

  /**
   * The lute rests *on* the lap rather than *in* it.
   *
   * Two waves of critique in a row reported the seated instrument sinking
   * into a knee, and both times it was diagnosed off a screenshot, where the
   * only thing visible is a notch bitten out of the bowl and no way to tell
   * whether the fault is the carry, the pose or the camera. It was the
   * carry, by a centimetre. This measures it directly: every vertex of the
   * instrument, in each leg mesh's own space, against that mesh's own box.
   * A screenshot cannot answer this and a constant cannot be trusted to, so
   * the check is the geometry.
   */
  it('rests the instrument clear of both legs', () => {
    const bard = seated();
    let lute: Mesh | null = null;
    bard.object.traverse((child) => {
      if (child instanceof Mesh && child.name === 'bard-instrument') lute = child;
    });
    expect(lute).not.toBeNull();
    const instrument = lute as unknown as Mesh;
    const legs: Mesh[] = [];
    for (const name of ['knees', 'leftLeg', 'rightLeg']) {
      const found = part(bard, name) as unknown as Object3D | Object3D[];
      for (const root of Array.isArray(found) ? found : [found]) {
        root.traverse((child) => {
          if (child instanceof Mesh) legs.push(child);
        });
      }
    }
    const point = new Vector3();
    const toLeg = new Matrix4();
    let inside = 0;
    const position = instrument.geometry.attributes.position as BufferAttribute;
    for (const leg of legs) {
      const box = new Box3().setFromBufferAttribute(
        leg.geometry.attributes.position as BufferAttribute,
      );
      toLeg.copy(leg.matrixWorld).invert().multiply(instrument.matrixWorld);
      for (let i = 0; i < position.count; i++) {
        point
          .set(position.getX(i), position.getY(i), position.getZ(i))
          .applyMatrix4(toLeg);
        if (box.containsPoint(point)) inside++;
      }
    }
    expect(inside).toBe(0);
  });

  it('leaves the walking arms alone', () => {
    const walking = seated('walking');
    const arm = part(walking, 'leftArm') as unknown as { rotation: { x: number; z: number } };
    // The slung carry's own numbers, with no walk swing at zero speed:
    // rotation.x = -0.1, rotation.z = -ARM_SPLAY. If a grip solve ever starts
    // running outside the sitting and playing blends, these move.
    expect(arm.rotation.x).toBeCloseTo(-0.1, 5);
    expect(arm.rotation.z).toBeCloseTo(-0.26, 5);
  });
});

/**
 * The arms, pinned as *"the cloak is not in front of them"*.
 *
 * This is the check that would have caught the fault three rounds of critique
 * reported and two waves of work missed: the bard had no visible arms in the
 * walking frame, the busking frame or the encounter frame, while a close-up
 * at the campfire showed hands and a strum working perfectly. Nothing was
 * wrong with the arms. They were inside the cloak.
 *
 * Every camera this game has stands behind the bard and off to his right
 * (`CameraRig`'s `side` is positive in all five moods), which is inside the
 * arc of cloth the cloak covers. So for those cameras there is one question
 * that decides whether an arm is in the picture at all: is the arm further
 * from the spine than the cloak is, at the arm's own height? If it is, the
 * cloth cannot be between it and a camera outside the cone. If it is not,
 * no amount of colour, thickness or animation will help.
 *
 * The cloak's radius is measured off the shipped geometry rather than off the
 * constants that built it, and through the mesh's live scale and offset —
 * the sitting pose gathers the skirt by scaling it, so the constants alone
 * would answer for a pose the bard is not in.
 */
describe('the arms clear the cloak', () => {
  /** The cloak's outer radius about the torso axis at a height, in torso space. */
  function cloakRadiusAt(bard: Bard, y: number): number {
    let mesh: Mesh | null = null;
    part(bard, 'group').traverse((child) => {
      if (child instanceof Mesh && child.name === 'bard-cloak') mesh = child;
    });
    if (!mesh) throw new Error('no cloak mesh');
    const cloak = mesh as Mesh;
    const position = cloak.geometry.attributes.position as BufferAttribute;
    const point = new Vector3();
    // The widest ring of cloth within a hand's width of the height asked
    // about: the hem is ragged and the panels are flat, so a single exact
    // height would sample whichever panel edge happened to land there.
    let radius = 0;
    for (let i = 0; i < position.count; i++) {
      point
        .set(position.getX(i), position.getY(i), position.getZ(i))
        .applyMatrix4(cloak.matrix);
      if (Math.abs(point.y - y) > 0.06) continue;
      radius = Math.max(radius, Math.hypot(point.x, point.z));
    }
    return radius;
  }

  for (const pose of ['walking', 'playing', 'sitting'] as const) {
    it(`keeps the hand outside the cloth when ${pose}`, () => {
      const bard = seated(pose);
      for (const side of ['leftArm', 'rightArm']) {
        // The hand's own centre, in torso space. Both the arm pivot and the
        // cloak are direct children of the torso, so their own local
        // matrices put the two in one frame with no world transforms and no
        // dependence on which way the bard happens to be facing.
        const hand = new Vector3(0, -0.43, 0).applyMatrix4(part(bard, side).matrix);
        const reach = Math.hypot(hand.x, hand.z);
        expect(reach).toBeGreaterThan(cloakRadiusAt(bard, hand.y) + 0.02);
      }
    });
  }
});

/**
 * The playing pose, pinned — and pinned as a *fact about which side of him
 * the instrument is on*, not as the Euler angles that put it there.
 *
 * The failure these exist to catch is the one the busking postcards had for
 * four rounds: the instrument brought round to the front of his chest, where
 * the busking camera — which stands behind him and off to his right — cannot
 * see it. Measured on the shipped build before the fix, 18.6 per cent of the
 * instrument's own footprint changed a single pixel of the frame. So what is
 * pinned is that the body of the lute sits well out on the camera's side of
 * the spine and the pegbox does not, which is the geometry that makes it
 * visible; any angles that keep that are free to change.
 */
describe('the playing bard', () => {
  const pivotPoint = (bard: Bard, t: number): Vector3 =>
    worldPoint(part(bard, 'instrumentPivot'), new Vector3(0, t, 0));

  it('carries the instrument out on his strumming side, not across his chest', () => {
    const bard = seated('playing');
    // The widest ring of the body, and the pegbox. See `instrumentGeometry`:
    // the shape spans local y -0.31 to 0.31 about the pivot.
    const body = pivotPoint(bard, -0.185);
    const pegbox = pivotPoint(bard, 0.31);
    // Out past the shoulder joint (0.172) rather than on the centreline.
    expect(body.x).toBeGreaterThan(0.22);
    // The big end of the shape is the outboard end. Flip the carry and this
    // goes negative: the old pose put the body at x -0.14 and the pegbox at
    // +0.18, which is the arrangement that hid it.
    expect(body.x - pegbox.x).toBeGreaterThan(0.18);
    // Being played, not slung: forward of the spine rather than behind it.
    expect(body.z).toBeGreaterThan(0.08);
  });

  it('shows the lute on both sides of his back, straight from behind (run 495)', () => {
    const bard = seated('walking');
    bard.pluck(1);
    for (let i = 0; i < 90; i++) bard.update(1 / 60, 1.4 / 60);
    bard.object.updateMatrixWorld(true);
    // His shoulders are 0.172 out. With the neck behind his back it was a paddle.
    expect(pivotPoint(bard, -0.185).x).toBeGreaterThan(0.22);
    expect(pivotPoint(bard, 0.31).x).toBeLessThan(-0.25);
  });

  it('puts both hands on it', () => {
    const bard = seated('playing');
    const nearest = (arm: string, from: number, to: number): number => {
      const hand = worldPoint(part(bard, arm), new Vector3(0, -0.43, 0));
      let best = Infinity;
      for (let t = from; t <= to; t += 0.005) {
        best = Math.min(best, hand.distanceTo(pivotPoint(bard, t)));
      }
      return best;
    };
    // The fretting hand on the neck, the strumming hand on the belly.
    expect(nearest('leftArm', -0.065, 0.245)).toBeLessThan(0.05);
    expect(nearest('rightArm', -0.25, -0.11)).toBeLessThan(0.06);
  });

  /**
   * The strumming hand has to *move*, and by enough to see.
   *
   * The gesture is made by lifting and dropping the shoulder, because a
   * rigid arm with its hand solved onto the strings physically cannot travel
   * otherwise (see the long note on the strum). That means the whole
   * gesture is one step removed from anything a reader of this file can
   * check by eye, and it has already been silently cancelled once: an
   * earlier version added the swing *after* the grip solve had pinned the
   * hand, so the arm did not move at all and every busking postcard showed a
   * musician not playing.
   *
   * So: play two notes, a stroke each way, and measure how far the hand actually goes.
   * The bard is 1.4 m tall and reads about 380 px in the busking frame, so a
   * centimetre is roughly two and a half pixels; eight centimetres of travel
   * is a stroke you can see in a still.
   */
  it('rakes the strumming hand across the soundboard', () => {
    const bard = seated('playing');
    const low = new Vector3(Infinity, Infinity, Infinity);
    const high = new Vector3(-Infinity, -Infinity, -Infinity);
    // A kick on the arm rides on top of the stroke, so let each one die away:
    // what is measured is the hand crossing the strings.
    for (let i = 0; i < 120; i++) {
      if (i % 60 === 0) bard.pluck(1);
      bard.update(1 / 60, 0);
      if (i % 60 < 30) continue;
      bard.object.updateMatrixWorld(true);
      const hand = worldPoint(part(bard, 'rightArm'), new Vector3(0, -0.43, 0));
      low.min(hand);
      high.max(hand);
    }
    expect(high.distanceTo(low)).toBeGreaterThan(0.08);
  });

  it('keeps the hand still while nobody plays', () => {
    const bard = seated('playing');
    const hand = () => {
      bard.object.updateMatrixWorld(true);
      return worldPoint(part(bard, 'rightArm'), new Vector3(0, -0.43, 0));
    };
    const before = hand();
    for (let i = 0; i < 30; i++) bard.update(1 / 60, 0);
    // The body still breathes; the hand does not stroke.
    expect(hand().distanceTo(before)).toBeLessThan(0.02);
  });

  it('keeps the pegbox below the brim of his hat', () => {
    const bard = seated('playing');
    // The hat sits at HAT_Y = 1.19 and its brim dips about 0.1 below that.
    // A pegbox that climbs past it reads as a stick growing out of the hat,
    // which this project already shipped once at the campfire.
    expect(pivotPoint(bard, 0.31).y).toBeLessThan(1.05);
  });

  /**
   * The strumming hand is on the **strings**, not merely near the instrument.
   *
   * The check that was here measured the hand against the instrument's own
   * *axis*, which runs down the middle of a body 0.17 m thick — so a hand
   * buried in the bowl and a hand laid on the soundboard score the same, and
   * so does a hand up at the neck junction where there is no soundboard at
   * all. Measured at the busk camera before this wave, the hand owned 203
   * pixels and not one of them was over the rose or the courses: for half of
   * every stroke the grip band walked it up past the shoulders of the body.
   *
   * So this measures the thing the frame is judged on: the distance from the
   * middle of the hand to the nearest point on the *string plane* — the line
   * the three courses actually lie along, 0.0376 off the axis toward the
   * soundboard — over the stretch between the bridge and the rose. The hand
   * is a 0.1 m block, so anything under half of that has string running
   * through the grip.
   */
  it('lands the strumming hand on the courses, not beside them', () => {
    const bard = seated('playing');
    const pivot = part(bard, 'instrumentPivot');
    let worst = 0;
    // Before a note, and where a stroke each way comes to rest: the failure this
    // replaces was at one end of the stroke rather than at both.
    for (let step = 0; step < 180; step++) {
      if (step === 60 || step === 120) bard.pluck(1);
      bard.update(1 / 60, 0);
      if (step % 60 < 30) continue;
      bard.object.updateMatrixWorld(true);
      const hand = worldPoint(part(bard, 'rightArm'), new Vector3(0, -0.43, 0));
      let best = Infinity;
      for (let t = -0.285; t <= -0.165; t += 0.004) {
        best = Math.min(best, hand.distanceTo(worldPoint(pivot, new Vector3(0, t, 0.0376))));
      }
      worst = Math.max(worst, best);
    }
    expect(worst).toBeLessThan(0.04);
  });
});

/**
 * The shoulder, pinned as *"the joint is inside the body and the arm has no
 * cap on it"*.
 *
 * The report was a forward-swinging arm that reads detached, and it had two
 * causes that no screenshot separates. Both are geometry, both are checkable,
 * and both were true for the whole life of the file — invisible until the
 * winding fix made near walls draw.
 */
/**
 * Walking and playing (run 454). Most of the game is the walk, and until then he
 * strolled through every note of it with the lute on his back and his arms
 * swinging. Now a note brings it round, and only nobody playing puts it away.
 */
describe('the bard plays while he walks', () => {
  const STEP = 1 / 60;
  const lute = (bard: Bard) => part(bard, 'instrumentPivot').position.z;
  const walk = (bard: Bard, seconds: number) => {
    for (let t = 0; t < seconds; t += STEP) bard.update(STEP, 1.4 * STEP);
  };

  it('brings the instrument round on the first note, and keeps his legs walking', () => {
    const bard = seated('walking');
    walk(bard, 1);
    expect(lute(bard)).toBeLessThan(-0.3);
    bard.pluck(1);
    walk(bard, 0.4);
    expect(lute(bard)).toBeGreaterThan(0.2);
    const leg = part(bard, 'leftLeg').rotation;
    let most = 0;
    for (let i = 0; i < 60; i++) {
      walk(bard, STEP);
      most = Math.max(most, Math.abs(leg.x));
    }
    expect(most).toBeGreaterThan(0.5);
  });

  it('swings it round his side on the way, not through him (run 495)', () => {
    const bard = seated('walking');
    walk(bard, 1);
    bard.pluck(1);
    let beside = 0;
    for (let i = 0; i < 40; i++) {
      walk(bard, STEP);
      const at = part(bard, 'instrumentPivot').position;
      // Level with his spine is where it used to come out of the cloak.
      if (Math.abs(at.z) > 0.12) continue;
      beside++;
      expect(at.x).toBeGreaterThan(0.35);
    }
    expect(beside).toBeGreaterThan(0);
  });

  it('puts it on his back again when nobody plays', () => {
    const bard = seated('walking');
    bard.pluck(1);
    walk(bard, HANDS_HOLD_SEC + 1.2);
    expect(lute(bard)).toBeLessThan(-0.3);
  });

  it('does not dip toward his back as he sets off from the first note', () => {
    const bard = seated('playing');
    walk(bard, 1);
    bard.pluck(1);
    bard.setPose('walking', 0.8);
    for (let i = 0; i < 60; i++) {
      walk(bard, STEP);
      expect(lute(bard)).toBeGreaterThan(0.2);
    }
  });

  it('never puts it away between two notes of a tune, nor over the turn of a pass', () => {
    const slowest = BASE_BPM * Math.min(...INSTRUMENTS.map((i) => i.tempoFeel));
    for (const song of [...SONGS, ...BOOK_TWO_SONGS]) {
      const tune = startWalkTune(song, slowest);
      const notes = tune.beats.filter((b) => !b.rest).map((b) => b.hitTimeMs);
      notes.push(notes[0] + tune.passLengthMs);
      for (let i = 1; i < notes.length; i++) {
        expect((notes[i] - notes[i - 1]) / 1000, song.id).toBeLessThan(HANDS_HOLD_SEC);
      }
    }
  });
});

describe('the arm is joined to the shoulder', () => {
  /** The torso mesh's own half-extent in x and z at a height, in torso space. */
  function torsoHalfAt(bard: Bard, y: number): { x: number; z: number } {
    let mesh: Mesh | null = null;
    part(bard, 'group').traverse((child) => {
      if (child instanceof Mesh && child.name === 'bard-torso') mesh = child;
    });
    if (!mesh) throw new Error('no torso mesh');
    const torso = mesh as Mesh;
    const position = torso.geometry.attributes.position as BufferAttribute;
    const point = new Vector3();
    // A tapered box has vertices only on its two rings, so the half-extent at
    // any height between them has to be interpolated rather than sampled —
    // sampling returns nothing and the check passes vacuously.
    let low = Infinity;
    let high = -Infinity;
    for (let i = 0; i < position.count; i++) {
      point
        .set(position.getX(i), position.getY(i), position.getZ(i))
        .applyMatrix4(torso.matrix);
      low = Math.min(low, point.y);
      high = Math.max(high, point.y);
    }
    const ring = (at: number) => {
      let x = 0;
      let z = 0;
      for (let i = 0; i < position.count; i++) {
        point
          .set(position.getX(i), position.getY(i), position.getZ(i))
          .applyMatrix4(torso.matrix);
        if (Math.abs(point.y - at) > 1e-4) continue;
        x = Math.max(x, Math.abs(point.x));
        z = Math.max(z, Math.abs(point.z));
      }
      return { x, z };
    };
    const bottom = ring(low);
    const top = ring(high);
    const t = Math.min(1, Math.max(0, (y - low) / (high - low)));
    return {
      x: bottom.x + (top.x - bottom.x) * t,
      z: bottom.z + (top.z - bottom.z) * t,
    };
  }

  it('puts both shoulder joints inside the torso', () => {
    const bard = seated('walking');
    for (const side of ['leftArm', 'rightArm'] as const) {
      const pivot = part(bard, side) as unknown as { position: Vector3 };
      const half = torsoHalfAt(bard, pivot.position.y);
      // A joint outside the body is a limb hanging off a wall, and it opens a
      // wedge of background every time the arm swings. The torso taper was
      // widened to 1.46 by 1.20 to close this; at 1.28 by 1.08 the x check
      // below failed by a centimetre.
      expect(Math.abs(pivot.position.x)).toBeLessThan(half.x);
      expect(Math.abs(pivot.position.z)).toBeLessThan(half.z);
    }
  });

  it('domes the arm over its own pivot instead of capping it', () => {
    const bard = seated('walking');
    let arm: Mesh | null = null;
    (part(bard, 'leftArm') as unknown as Object3D).traverse((child) => {
      if (child instanceof Mesh && !child.name) arm = arm ?? child;
    });
    expect(arm).not.toBeNull();
    const mesh = arm as unknown as Mesh;
    const position = mesh.geometry.attributes.position as BufferAttribute;
    let top = -Infinity;
    for (let i = 0; i < position.count; i++) top = Math.max(top, position.getY(i));
    // The hull closes *above* the joint it hangs from, in the arm pivot's own
    // space. A mesh that stops at y 0 — which is what a `boxPart` arm hung at
    // -0.36 did — presents a flat upward face exactly at the shoulder, and an
    // exposed upward cap is the brightest surface this lighting model makes.
    expect(top).toBeGreaterThan(0.02);
    // And that closing ring has to be small enough to live inside the torso,
    // or the fix is a bright plate three centimetres higher up.
    let widest = 0;
    for (let i = 0; i < position.count; i++) {
      if (position.getY(i) < top - 0.005) continue;
      widest = Math.max(widest, Math.abs(position.getX(i)), Math.abs(position.getZ(i)));
    }
    expect(widest).toBeLessThan(0.03);
  });

  it('gives the thigh mass at the hip and a real taper into the knee', () => {
    const bard = seated('walking');
    /** A leg part's half-extents at its widest and at its narrowest ring. */
    const spanOf = (name: string) => {
      let mesh: Mesh | null = null;
      part(bard, 'group').traverse((child) => {
        if (child instanceof Mesh && child.name === name) mesh = child;
      });
      const found = mesh as unknown as Mesh;
      const position = found.geometry.attributes.position as BufferAttribute;
      let low = Infinity;
      let high = -Infinity;
      for (let i = 0; i < position.count; i++) {
        low = Math.min(low, position.getY(i));
        high = Math.max(high, position.getY(i));
      }
      const ring = (at: number) => {
        let x = 0;
        let z = 0;
        for (let i = 0; i < position.count; i++) {
          if (Math.abs(position.getY(i) - at) > 1e-4) continue;
          x = Math.max(x, Math.abs(position.getX(i)));
          z = Math.max(z, Math.abs(position.getZ(i)));
        }
        return { x, z };
      };
      // `boxPart` grows along +Y and the thigh hangs from the hip, so its
      // base ring is the hip and its top ring is the knee; the shin is built
      // the other way up, knee at the top.
      return { base: ring(low), top: ring(high) };
    };
    const thigh = spanOf('bard-thigh-left');
    const shin = spanOf('bard-shin-left');
    // A thigh is the widest part of a leg and narrows to the knee. Without
    // that taper it is a post the same width as the shin below it, and a
    // seated figure whose leg is one parallel column has no lap in it — the
    // "no thigh mass, reads as a hover-squat" report.
    expect(thigh.base.x / thigh.top.x).toBeGreaterThan(1.15);
    expect(thigh.base.z / thigh.top.z).toBeGreaterThan(1.15);
    // And the knee end still buries the shin's own top ring, which is the
    // rule `BOOT_RINGS` sets and the reason no upward cap is ever seen.
    expect(thigh.top.x).toBeGreaterThan(shin.top.x);
    expect(thigh.top.z).toBeGreaterThan(shin.top.z);
  });
});

/**
 * The face, pinned as *"the marks are outside the head"*.
 *
 * This is the check that would have saved two waves. The eyes were added in
 * wave 1, graded in wave 3, and reported as "a flat featureless beige panel"
 * in the blind panel — and the reason is that they were **2.7 mm inside the
 * skull**. The head tapers, so its front face is not at a fixed z; the eyes
 * were placed against the nominal depth instead of the tapered one, and every
 * frame since has drawn them and culled them. Nothing about a screenshot can
 * tell that apart from flat lighting, which is exactly how it survived.
 */
describe('the face is on the outside of the head', () => {
  /**
   * How far forward the head's own front face reaches at a height.
   *
   * Interpolated between the box's two rings rather than sampled near the
   * height asked about, and that is the whole point: **the head has no
   * vertices in the middle**, so a sampling version of this helper finds
   * nothing, compares against -Infinity, and passes for an eye buried
   * anywhere at all. The first draft of this file did exactly that and the
   * mutation run caught it — which is the same class of mistake as the bug
   * being pinned, one level up.
   */
  function headFrontAt(bard: Bard, y: number): number {
    let mesh: Mesh | null = null;
    part(bard, 'group').traverse((child) => {
      if (child instanceof Mesh && child.name === 'bard-head') mesh = child;
    });
    const head = mesh as unknown as Mesh;
    const position = head.geometry.attributes.position as BufferAttribute;
    const point = new Vector3();
    let low = Infinity;
    let high = -Infinity;
    for (let i = 0; i < position.count; i++) {
      point
        .set(position.getX(i), position.getY(i), position.getZ(i))
        .applyMatrix4(head.matrix);
      low = Math.min(low, point.y);
      high = Math.max(high, point.y);
    }
    const ringFront = (at: number) => {
      let front = -Infinity;
      for (let i = 0; i < position.count; i++) {
        point
          .set(position.getX(i), position.getY(i), position.getZ(i))
          .applyMatrix4(head.matrix);
        if (Math.abs(point.y - at) > 1e-4) continue;
        front = Math.max(front, point.z);
      }
      return front;
    };
    const bottom = ringFront(low);
    const top = ringFront(high);
    const t = Math.min(1, Math.max(0, (y - low) / (high - low)));
    return bottom + (top - bottom) * t;
  }

  for (const name of ['bard-eye-left', 'bard-eye-right', 'bard-nose', 'bard-mouth']) {
    it(`stands ${name} proud of the face`, () => {
      const bard = seated('sitting');
      let mesh: Mesh | null = null;
      part(bard, 'group').traverse((child) => {
        if (child instanceof Mesh && child.name === name) mesh = child;
      });
      expect(mesh).not.toBeNull();
      const mark = mesh as unknown as Mesh;
      const position = mark.geometry.attributes.position as BufferAttribute;
      const point = new Vector3();
      let front = -Infinity;
      let midY = 0;
      for (let i = 0; i < position.count; i++) {
        point
          .set(position.getX(i), position.getY(i), position.getZ(i))
          .applyMatrix4(mark.matrix);
        front = Math.max(front, point.z);
        midY += point.y / position.count;
      }
      // Five millimetres, which is the point at which a mark has an edge of
      // its own to catch light on. The failure was negative.
      expect(front - headFrontAt(bard, midY)).toBeGreaterThan(0.005);
    });
  }

  it('turns the seated face far enough round to be seen from behind him', () => {
    const bard = seated('sitting');
    const head = part(bard, 'headPivot');
    // The head's own forward axis against the bard's heading, in degrees.
    // Every camera in this game stands behind him, so a seated head pointing
    // down the heading shows the side of a skull: probed at the real resting
    // camera before this wave, the face sat 116 degrees off the direction to
    // the lens and its eyes, nose and mouth owned ZERO pixels between them.
    // The turn is split between a waist twist and the neck, so the check is
    // written against the total rather than against either one.
    const forward = new Vector3(0, 0, 1).transformDirection(head.matrixWorld);
    const degrees = (Math.atan2(forward.x, forward.z) * 180) / Math.PI;
    expect(degrees).toBeGreaterThan(70);
    // And not so far that his neck is on backwards.
    expect(degrees).toBeLessThan(105);
  });

  it('leaves the walking head pointed down the road', () => {
    const bard = seated('walking');
    const head = part(bard, 'headPivot');
    const forward = new Vector3(0, 0, 1).transformDirection(head.matrixWorld);
    expect(Math.abs((Math.atan2(forward.x, forward.z) * 180) / Math.PI)).toBeLessThan(10);
  });
});

/**
 * The slung carry, pinned as *"the pegbox is not level with the head"*.
 *
 * Projected at the real walking camera, the top of the neck overlapped the
 * head-and-hat's own screen box by 33 pixels — the "headstock interpenetrates
 * the head" report. In space it never touched: the pegbox stood 19 cm behind
 * the back of the head, and the camera is behind him, so *behind* reads as
 * *through*. The body-space property that makes the overlap impossible from
 * any camera in that arc is simply that the pegbox is below the head, so that
 * is what is pinned rather than the screen measurement it came from.
 */
describe('the slung instrument', () => {
  it('carries the pegbox below the base of the head', () => {
    const bard = seated('walking');
    const pegbox = worldPoint(part(bard, 'instrumentPivot'), new Vector3(0, 0.31, 0));
    // HEAD_Y is 0.97, and the head runs up from there.
    expect(pegbox.y).toBeLessThan(0.95);
    // But still up near the shoulders rather than down at the hem, or the
    // strap across his chest stops explaining anything.
    expect(pegbox.y).toBeGreaterThan(0.78);
  });

  it('still lays the instrument across the frame rather than along the view', () => {
    const bard = seated('walking');
    const pivot = part(bard, 'instrumentPivot');
    const foot = worldPoint(pivot, new Vector3(0, -0.31, 0));
    const pegbox = worldPoint(pivot, new Vector3(0, 0.31, 0));
    // The instrument is 0.62 m long; a carry that points it at a camera
    // standing behind the bard collapses it to a blob, and the way that shows
    // up in body space is that the neck stops having lateral run. Rolling it
    // flatter to clear the head is exactly the change that could overdo this.
    // 0.38 of lateral run out of a 0.62 m instrument, which is a roll of
    // rather more than a third of a radian. It is also the half of the
    // pegbox clearance that dropping the carry does not buy: at the old
    // 0.52 rad the run is 0.31, and the top of the neck sits back inside the
    // hat brim's screen box however far down the bowl has gone.
    expect(Math.abs(pegbox.x - foot.x)).toBeGreaterThan(0.38);
    expect(pegbox.y - foot.y).toBeGreaterThan(0.3);
  });
});

describe('the carried body matches the instrument', () => {
  it('gives every instrument in the game an intended shape', () => {
    for (const instrument of INSTRUMENTS) {
      expect(INSTRUMENT_SHAPES[instrument.id], instrument.id).toBeDefined();
    }
  });

  it('draws the reed flute as a flute and the hand drum as a drum', () => {
    expect(instrumentShape('reed-flute')).toBe('flute');
    expect(instrumentShape('hand-drum')).toBe('drum');
    expect(instrumentShape('lute')).toBe('lute');
  });

  it('draws the small harp as an open-framed harp, not a lute', () => {
    expect(instrumentShape('harp')).toBe('harp');
    const parts = instrumentGeometry('harp');
    parts.body.computeBoundingBox();
    const size = parts.body.boundingBox!.getSize(new Vector3());
    // A frame standing in one plane: tall, a hand-span and more wide, shallow.
    expect(size.y).toBeGreaterThan(0.5);
    expect(size.x).toBeGreaterThan(0.22);
    expect(size.z).toBeLessThan(0.08);
    // The open middle is what reads as a harp. Looking straight at the face,
    // no timber triangle may cover the points around the frame's centre.
    const pos = parts.body.attributes.position;
    const inside = (px: number, py: number): boolean => {
      for (let i = 0; i < pos.count; i += 3) {
        const [ax, ay, bx, by, cx, cy] = [
          pos.getX(i), pos.getY(i), pos.getX(i + 1), pos.getY(i + 1), pos.getX(i + 2), pos.getY(i + 2),
        ];
        const d1 = (px - bx) * (ay - by) - (ax - bx) * (py - by);
        const d2 = (px - cx) * (by - cy) - (bx - cx) * (py - cy);
        const d3 = (px - ax) * (cy - ay) - (cx - ax) * (py - ay);
        const neg = d1 < 0 || d2 < 0 || d3 < 0;
        const posi = d1 > 0 || d2 > 0 || d3 > 0;
        if (!(neg && posi)) return true;
      }
      return false;
    };
    // The frame's centroid, in the built (centred) coordinates.
    for (const [dx, dy] of [[0, 0], [0.03, 0], [-0.03, 0], [0, 0.06], [0, -0.06]]) {
      expect(inside(0.017 + dx, 0.057 + dy), `${dx},${dy}`).toBe(false);
    }
    // And strung: six strings in the bright tier, each standing upright.
    expect(parts.bright).not.toBeNull();
    parts.bright!.computeBoundingBox();
    const strung = parts.bright!.boundingBox!.getSize(new Vector3());
    expect(strung.x).toBeGreaterThan(0.15);
    expect(strung.y).toBeGreaterThan(0.3);
    expect(parts.dark).not.toBeNull();
  });

  it('draws the hurdy-gurdy with a crank at the tail and keys along the face', () => {
    expect(instrumentShape('hurdy-gurdy')).toBe('gurdy');
    const parts = instrumentGeometry('gurdy');
    const box = (g: BufferGeometry): Box3 => {
      g.computeBoundingBox();
      return g.boundingBox!.clone();
    };
    const body = box(parts.body);
    const size = body.getSize(new Vector3());
    // A box a lap wide and deeper than the harp's frame: a body, not a frame.
    expect(size.y).toBeGreaterThan(0.45);
    expect(size.x).toBeGreaterThan(0.22);
    expect(size.z).toBeGreaterThan(0.09);
    // Waisted like a fiddle: the timber is narrower across the waist than
    // across either bout. Measured as the widest vertex in a slice.
    const pos = parts.body.attributes.position;
    const widthAt = (lo: number, hi: number): number => {
      let w = 0;
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i) - body.min.y;
        if (y >= lo && y <= hi) w = Math.max(w, Math.abs(pos.getX(i)));
      }
      return w;
    };
    // Measured up from the timber's tail: the lower bout is widest 7 cm up,
    // the waist 16 cm up.
    expect(widthAt(0.065, 0.075)).toBeGreaterThan(0.12);
    expect(widthAt(0.155, 0.165)).toBeLessThan(0.1);
    // The crank: pale iron reaching below the timber's tail and out to the side.
    const crank = box(parts.bright!);
    expect(crank.min.y).toBeLessThan(body.min.y - 0.04);
    // The keys: a row of dark blocks standing out past the keybox on one side,
    // spread along most of the neck, not bunched at one end.
    const dark = parts.dark!;
    const dpos = dark.attributes.position;
    const keyYs = new Set<number>();
    for (let i = 0; i < dpos.count; i++) {
      if (dpos.getX(i) > 0.055 && dpos.getZ(i) > 0.05) keyYs.add(Math.round(dpos.getY(i) * 100));
    }
    const ys = [...keyYs];
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(20);
  });

  it('draws the bells as a bell tree: bells hung wide off a handle, not a lute', () => {
    expect(instrumentShape('bells')).toBe('bells');
    // No instrument in the game is left on the lute's body by default.
    for (const instrument of INSTRUMENTS) {
      if (instrument.id !== 'lute') expect(instrumentShape(instrument.id), instrument.id).not.toBe('lute');
    }
    const parts = instrumentGeometry('bells');
    const box = (g: BufferGeometry): Box3 => {
      g.computeBoundingBox();
      return g.boundingBox!.clone();
    };
    const body = box(parts.body);
    const size = body.getSize(new Vector3());
    // A stick with crossbars: tall, a hand-span and more across, thin.
    expect(size.y).toBeGreaterThan(0.5);
    expect(size.x).toBeGreaterThan(0.3);
    expect(size.z).toBeLessThan(0.06);
    // The handle is a handle: the bottom fifth of the timber is narrow.
    const pos = parts.body.attributes.position;
    let lowWidth = 0;
    for (let i = 0; i < pos.count; i++) {
      if (pos.getY(i) - body.min.y < 0.12) lowWidth = Math.max(lowWidth, Math.abs(pos.getX(i)));
    }
    expect(lowWidth).toBeLessThan(0.03);
    // The bells are the pale tier, hung out at both sides and deeper than the
    // frame's 3 cm post (round bodies, not plates), at two heights.
    const bells = box(parts.bright!);
    expect(bells.min.x).toBeLessThan(-0.15);
    expect(bells.max.x).toBeGreaterThan(0.15);
    expect(bells.getSize(new Vector3()).z).toBeGreaterThan(0.07);
    const bpos = parts.bright!.attributes.position;
    const rows = new Set<number>();
    for (let i = 0; i < bpos.count; i++) {
      if (Math.abs(bpos.getX(i)) > 0.12) rows.add(Math.round(bpos.getY(i) * 20));
    }
    expect(rows.size).toBeGreaterThan(1);
    // Each bell has a dark mouth and clapper, lowest of all its parts.
    const mouths = box(parts.dark!);
    expect(mouths.min.y).toBeLessThan(bells.min.y);
  });

  it('puts that body in the bard\'s hands when the instrument is swapped', () => {
    const bard = new Bard(createPainterlyGlobals());
    const size = (): Vector3 => {
      let body: Mesh | null = null;
      bard.object.traverse((child) => {
        if (child instanceof Mesh && child.name === 'bard-instrument') body = child;
      });
      const mesh = body as unknown as Mesh;
      mesh.geometry.computeBoundingBox();
      return mesh.geometry.boundingBox!.getSize(new Vector3());
    };
    bard.setInstrument(instrumentById('reed-flute'));
    const flute = size();
    // A pipe: long and thin in both other directions.
    expect(flute.y).toBeGreaterThan(0.6);
    expect(Math.max(flute.x, flute.z)).toBeLessThan(0.08);
    bard.setInstrument(instrumentById('hand-drum'));
    const drum = size();
    // A frame drum: wide and flat, its skin facing the way a lute's strings do.
    expect(Math.min(drum.x, drum.y)).toBeGreaterThan(0.3);
    expect(drum.z).toBeLessThan(0.15);
    bard.dispose();
  });
});

/**
 * The flute is played at the lips (run 350, task 267).
 *
 * Run 349 put a pipe in his hands and busking showed it held at the hip in
 * the lute's strumming carry. These pin the flute's own carry against world
 * positions, the same way the lute's is pinned: the mouthpiece at the mouth,
 * both hands on the pipe through a whole strum cycle (a flute is not
 * strummed, so they must not slide off it), and nothing up past the brim.
 */
describe('the flute is played at the lips', () => {
  function fluting(): Bard {
    const bard = new Bard(createPainterlyGlobals());
    bard.setInstrument(instrumentById('reed-flute'));
    bard.setPose('playing', 0.01);
    bard.settlePose();
    bard.update(1 / 60, 0);
    bard.update(1 / 60, 0);
    bard.object.updateMatrixWorld(true);
    return bard;
  }

  function mouthOf(bard: Bard): Vector3 {
    let mouth: Mesh | null = null;
    bard.object.traverse((child) => {
      if (child instanceof Mesh && child.name === 'bard-mouth') mouth = child;
    });
    expect(mouth).not.toBeNull();
    return (mouth as unknown as Mesh).getWorldPosition(new Vector3());
  }

  /** Nearest distance from a hand to the pipe's axis, and where on it. */
  function onPipe(bard: Bard, arm: string): { distance: number; t: number } {
    const pivot = part(bard, 'instrumentPivot');
    const hand = worldPoint(part(bard, arm), new Vector3(0, -0.43, 0));
    let distance = Infinity;
    let at = 0;
    for (let t = -0.33; t <= 0.33; t += 0.005) {
      const d = hand.distanceTo(worldPoint(pivot, new Vector3(0, t, 0)));
      if (d < distance) {
        distance = d;
        at = t;
      }
    }
    return { distance, t: at };
  }

  it('puts the mouthpiece at his mouth', () => {
    const bard = fluting();
    const mouthpiece = worldPoint(part(bard, 'instrumentPivot'), new Vector3(0, 0.31, 0));
    expect(mouthpiece.distanceTo(mouthOf(bard))).toBeLessThan(0.06);
    bard.dispose();
  });

  it('does not put the lute at his mouth, so the check can fail', () => {
    const bard = seated('playing');
    const top = worldPoint(part(bard, 'instrumentPivot'), new Vector3(0, 0.31, 0));
    // The lute's pegbox rises past his face on the strumming side, 15 cm
    // off the mouth: well outside the flute's 6 cm, which is what matters.
    expect(top.distanceTo(mouthOf(bard))).toBeGreaterThan(0.12);
    bard.dispose();
  });

  it('keeps both hands on the pipe through a whole cycle, left above right', () => {
    const bard = fluting();
    for (let step = 0; step < 24; step++) {
      if (step % 8 === 0) bard.pluck(0.75);
      bard.update(1 / 2.1 / 24, 0);
      bard.object.updateMatrixWorld(true);
      const left = onPipe(bard, 'leftArm');
      const right = onPipe(bard, 'rightArm');
      expect(left.distance).toBeLessThan(0.05);
      expect(right.distance).toBeLessThan(0.05);
      // Left hand up by the mouthpiece, right among the lower holes, a
      // hand's width apart at least.
      expect(left.t - right.t).toBeGreaterThan(0.12);
    }
    bard.dispose();
  });

  it('runs the pipe down and away from his face, clear of the hat brim', () => {
    const bard = fluting();
    const pivot = part(bard, 'instrumentPivot');
    const mouthpiece = worldPoint(pivot, new Vector3(0, 0.33, 0));
    const foot = worldPoint(pivot, new Vector3(0, -0.33, 0));
    expect(mouthpiece.y).toBeLessThan(1.05);
    expect(foot.y).toBeLessThan(mouthpiece.y);
    // Out from the body rather than straight down his chest: the foot is
    // at least a forearm's length from the mouthpiece across the ground.
    const across = Math.hypot(foot.x - mouthpiece.x, foot.z - mouthpiece.z);
    expect(across).toBeGreaterThan(0.3);
    bard.dispose();
  });
});

describe('the back of him, which is what a player sees', () => {
  // The middle of what is played stands clear of his shoulder (0.172) by the length
  // of a hand, and the strumming hand is on it through every stroke (run 496).
  it.each(
    ['hand-drum', 'harp', 'hurdy-gurdy', 'bells'].flatMap((id) => (['walking', 'playing'] as const).map((pose) => [id, pose] as const)),
  )('holds the %s out beside him, a hand on it, %s', (id, pose) => {
    const bard = new Bard(createPainterlyGlobals());
    bard.setInstrument(instrumentById(id));
    bard.setPose(pose, 0.01);
    for (let i = 0; i < 150; i++) {
      if (i % 30 === 0) bard.pluck(1);
      bard.update(1 / 60, pose === 'walking' ? 1.4 / 60 : 0);
      // The kick of a note throws the hand for a moment, as it does on the lute.
      if (i < 90 || i % 30 < 20) continue;
      bard.object.updateMatrixWorld(true);
      const pivot = part(bard, 'instrumentPivot');
      expect(worldPoint(pivot, new Vector3()).x).toBeGreaterThan(0.33);
      const hand = pivot.worldToLocal(worldPoint(part(bard, 'rightArm'), new Vector3(0, -0.43, 0)));
      expect(Math.abs(hand.x)).toBeLessThan(0.1);
      expect(Math.abs(hand.z)).toBeLessThan(0.1);
      if (id === 'bells') expect(hand.y).toBeLessThan(-0.13);
    }
    bard.dispose();
  });

  it('turns every piece of the cloak, collar included, away from his body', () => {
    // The collar was wound inward and glowed at sunset (run 489). The second
    // half of the mesh is `twoSided`'s copy, which keeps the first's normals.
    const geometry = cloakGeometry();
    const at = geometry.attributes.position as BufferAttribute;
    const normal = geometry.attributes.normal as BufferAttribute;
    for (let v = 0; v < at.count; v++) {
      const outward = at.getX(v) * normal.getX(v) + at.getZ(v) * normal.getZ(v);
      expect(outward, `vertex ${v} at y ${at.getY(v).toFixed(3)}`).toBeGreaterThan(0);
    }
  });
});

describe('his hair (run 492)', () => {
  const geometry = hairGeometry();
  const at = geometry.attributes.position as BufferAttribute;
  const normal = geometry.attributes.normal as BufferAttribute;

  it('shows its outside, all the way round', () => {
    for (let v = 0; v < at.count; v++) {
      // The two edges by the ears face forward; everything else faces out.
      const outward = at.getX(v) * normal.getX(v) + at.getZ(v) * normal.getZ(v);
      expect(outward > 0 || normal.getZ(v) > 0.9, `vertex ${v}`).toBe(true);
    }
  });

  it('stops at the ear, and covers the back corners of his head', () => {
    let corner = 0;
    for (let v = 0; v < at.count; v++) {
      expect(at.getZ(v)).toBeLessThan(0.02);
      // How far the shell reaches toward the head's own back corner.
      corner = Math.max(corner, (at.getX(v) * 0.125 - at.getZ(v) * 0.1125) / Math.hypot(0.125, 0.1125));
    }
    expect(corner).toBeGreaterThan(Math.hypot(0.125, 0.1125));
  });
});
