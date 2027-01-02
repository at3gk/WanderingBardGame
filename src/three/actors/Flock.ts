/**
 * The birds that go up at a view, one for every note the bard plays there
 * (ROADMAP M24, run 446; the rules are `core/viewTune.ts`).
 *
 * They come out of the grass ahead, climb to a place in the sky, and hang there
 * in the order they were played, higher for a higher note: the line of the tune,
 * drawn once without a staff. Then they fly on up the road.
 *
 * On the walk a few go up together when a line has been played, and do not stop
 * (`scatter`, run 448; the rules are `core/roadAnswer.ts`).
 *
 * One mesh for all of them, moved on the processor, so a flock is one draw. Both
 * faces of every triangle are in the mesh, because a double-sided material
 * would be a program of its own (run 432).
 */

import { BufferAttribute, BufferGeometry, Mesh, type ShaderMaterial, Vector3 } from 'three';
import { createPainterlyMaterial, type PainterlyGlobals } from '../painterly';

/** Seconds from the grass to a bird's place in the line. */
const CLIMB_SEC = 1.9;
/** Seconds after `leave` until the last is out of sight. */
const LEAVE_SEC = 6;
/** Seconds after `leave` until the last is over the top of the picture, as the camera comes down to the road. */
const OVERHEAD_SEC = 2.6;
/** Birds going up together leave the grass this far apart, and turn away this soon. */
const SCATTER_GAP_SEC = 0.14;
const SCATTER_TURN_SEC = 1.25;
/** They fly nose up: from straight behind, a level wing is a line of dots. */
const SCATTER_PITCH = 0.5;
/** Drawn a little larger than life, to read as birds on a phone. */
const SPAN = 1.3;
/** Nearer than a view's birds, so smaller: company, not eagles. */
const SCATTER_SPAN = 0.8;

interface Bird {
  from: Vector3;
  to: Vector3;
  age: number;
  phase: number;
}

/** Points of one bird, nose along +z: nose, tail, back, belly, then wing root pair and tip each side. */
const TRIANGLES: readonly (readonly [number, number, number])[] = [
  // body: a slim diamond
  [0, 2, 4], [0, 5, 2], [1, 4, 2], [1, 2, 5],
  [0, 4, 3], [0, 3, 5], [1, 3, 4], [1, 5, 3],
  // wings: inner panel and swept tip, each side
  [6, 7, 8], [7, 9, 8], [8, 9, 10],
  [11, 13, 12], [12, 13, 14], [13, 15, 14],
];
const POINTS = 16;
const VERTS = TRIANGLES.length * 6;

export class Flock {
  readonly mesh: Mesh;
  private readonly material: ShaderMaterial;
  private readonly geometry = new BufferGeometry();
  private readonly position: BufferAttribute;
  private readonly normal: BufferAttribute;
  private readonly birds: Bird[] = [];
  private readonly points = Array.from({ length: POINTS }, () => new Vector3());
  private readonly away = new Vector3();
  private leaving = -1;
  /** Seconds until a scattered flight turns away; infinite for birds that hang. */
  private turnIn = Number.POSITIVE_INFINITY;
  private scattered = false;

  constructor(globals: PainterlyGlobals, private readonly most: number) {
    this.position = new BufferAttribute(new Float32Array(most * VERTS * 3), 3);
    this.normal = new BufferAttribute(new Float32Array(most * VERTS * 3), 3);
    this.geometry.setAttribute('position', this.position);
    this.geometry.setAttribute('normal', this.normal);
    this.material = createPainterlyMaterial(globals, {
      color: 0x2b2630,
      colorVariant: 0xffffff,
      surface: 'fur',
      grain: 0,
      rim: 0.35,
      flatShading: true,
      // Small and far: the haze would take the only thing worth looking at.
      fogScale: 0.15,
      receiveShadow: false,
    });
    this.mesh = new Mesh(this.geometry, this.material);
    this.mesh.name = 'flock';
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = false;
    this.mesh.visible = false;
  }

  get count(): number {
    return this.birds.length;
  }

  /** A view's birds are still in the sky he is walking under: nothing is written there yet (M238). */
  get isOverhead(): boolean {
    return this.birds.length > 0 && !this.scattered && this.leaving < OVERHEAD_SEC;
  }

  /** One more, from `from` in the grass to `to` in the sky. */
  send(from: Vector3, to: Vector3): void {
    if (this.leaving >= 0) this.clear();
    if (this.birds.length >= this.most) return;
    this.birds.push({ from: from.clone(), to: to.clone(), age: 0, phase: this.birds.length * 1.7 });
    this.mesh.visible = true;
    this.write();
  }

  /** Several at once, up and away along `direction` without hanging. */
  scatter(paths: readonly { from: Vector3; to: Vector3 }[], direction: Vector3): void {
    this.clear();
    for (const { from, to } of paths) this.send(from, to);
    this.birds.forEach((bird, i) => { bird.age = -i * SCATTER_GAP_SEC; });
    this.away.copy(direction).normalize();
    this.turnIn = SCATTER_TURN_SEC;
    this.scattered = true;
    this.write();
  }

  /** The line is over: off they go, along `direction`. */
  leave(direction: Vector3): void {
    if (this.birds.length === 0 || this.leaving >= 0) return;
    this.leaving = 0;
    this.away.copy(direction).normalize();
  }

  clear(): void {
    this.birds.length = 0;
    this.leaving = -1;
    this.turnIn = Number.POSITIVE_INFINITY;
    this.scattered = false;
    this.mesh.visible = false;
  }

  update(dt: number): void {
    if (this.birds.length === 0) return;
    for (const bird of this.birds) bird.age += dt;
    this.turnIn -= dt;
    if (this.turnIn <= 0 && this.leaving < 0) this.leaving = 0;
    if (this.leaving >= 0) {
      this.leaving += dt;
      if (this.leaving > LEAVE_SEC) {
        this.clear();
        return;
      }
    }
    this.write();
  }

  private readonly at = new Vector3();
  private readonly heading = new Vector3();
  private readonly right = new Vector3();
  private readonly lift = new Vector3();
  private readonly up = new Vector3(0, 1, 0);
  private readonly ab = new Vector3();
  private readonly ac = new Vector3();

  private write(): void {
    let v = 0;
    this.birds.forEach((bird, i) => {
      if (bird.age < 0) return;
      const t = Math.min(1, bird.age / CLIMB_SEC);
      const ease = 1 - (1 - t) ** 3;
      this.at.lerpVectors(bird.from, bird.to, ease);
      // It leaves the ground before it goes anywhere.
      this.at.y = bird.from.y + (bird.to.y - bird.from.y) * Math.min(1, 1 - (1 - t) ** 4);
      this.at.y += Math.sin(bird.age * 1.3 + bird.phase) * 0.08 * t;
      this.heading.subVectors(bird.to, bird.from).setY(0).normalize();
      let gone = 0;
      if (this.leaving >= 0) {
        gone = Math.max(0, this.leaving - i * 0.08);
        this.at.addScaledVector(this.away, gone * gone * (this.scattered ? 1.1 : 1.6));
        this.heading.lerp(this.away, Math.min(1, gone)).normalize();
      }
      if (this.scattered) this.heading.setY(this.heading.y + SCATTER_PITCH).normalize();
      this.right.crossVectors(this.up, this.heading).normalize();
      this.lift.crossVectors(this.heading, this.right);
      // Hard work going up, then easy beats with a rest between them.
      const working = 1 - t + Math.min(1, gone) * 0.7;
      const beat = Math.sin(bird.age * (9 + (i % 3)) + bird.phase);
      const flap = beat * (0.35 + 0.5 * Math.min(1, working)) + 0.22;
      const size = (this.scattered ? SCATTER_SPAN : SPAN) * Math.min(1, 0.35 + bird.age * 3) * Math.max(0, 1 - Math.max(0, gone - 4) / 1.5);
      this.shape(flap, size);
      for (const [a, b, c] of TRIANGLES) {
        const pa = this.points[a], pb = this.points[b], pc = this.points[c];
        this.ab.subVectors(pb, pa);
        this.ac.subVectors(pc, pa);
        const n = this.ab.cross(this.ac).normalize();
        for (const p of [pa, pb, pc]) {
          this.position.setXYZ(v, p.x, p.y, p.z);
          this.normal.setXYZ(v++, n.x, n.y, n.z);
        }
        for (const p of [pa, pc, pb]) {
          this.position.setXYZ(v, p.x, p.y, p.z);
          this.normal.setXYZ(v++, -n.x, -n.y, -n.z);
        }
      }
    });
    this.geometry.setDrawRange(0, v);
    this.position.needsUpdate = true;
    this.normal.needsUpdate = true;
  }

  /** One bird, wings at `flap` radians, put at `at` in its own axes. */
  private shape(flap: number, size: number): void {
    const put = (i: number, x: number, y: number, z: number) =>
      this.points[i]
        .copy(this.at)
        .addScaledVector(this.right, x * size)
        .addScaledVector(this.lift, y * size)
        .addScaledVector(this.heading, z * size);
    put(0, 0, 0, 0.3);
    put(1, 0, 0.02, -0.34);
    put(2, 0, 0.08, 0.04);
    put(3, 0, -0.08, 0.06);
    put(4, -0.08, 0, 0.04);
    put(5, 0.08, 0, 0.04);
    // The outer half lags the inner, which is what makes it a wing and not a plank.
    const tip = flap * 0.5 - 0.12;
    const midX = Math.cos(flap) * 0.36, midY = Math.sin(flap) * 0.36;
    const tipX = midX + Math.cos(tip) * 0.42, tipY = midY + Math.sin(tip) * 0.42;
    for (const [first, side] of [[6, 1], [11, -1]] as const) {
      put(first, side * 0.05, 0.03, 0.16);
      put(first + 1, side * 0.05, 0.03, -0.1);
      put(first + 2, side * midX, midY, 0.2);
      put(first + 3, side * midX, midY, -0.06);
      put(first + 4, side * tipX, tipY, -0.12);
    }
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}
