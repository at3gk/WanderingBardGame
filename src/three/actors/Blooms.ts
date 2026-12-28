/**
 * Flowers that open beside the lane, one clump for every note played on the
 * walk (ROADMAP M101, run 532; the places are `bloomPlace`, `viewStaging.ts`).
 *
 * The first minute is the player's own doing, and only the staff used to say so
 * note by note. Now the road does: play, and it flowers ahead of him, taller for
 * a higher note, and he walks up through it. A note not played grows nothing, and
 * nothing is counted, kept or said.
 *
 * One instanced mesh in the meadow's own shader, so it is one draw and no new
 * program (run 432). The oldest clump, well behind the camera, is the next one moved.
 */

import { Color, InstancedMesh, Matrix4, Quaternion, type ShaderMaterial, Vector3 } from 'three';
import { createFoliageMaterial, type PainterlyGlobals } from '../painterly';
import { bloomGeometry } from '../world/geometry';

/** More than fit between where they open and the back of the camera. */
export const BLOOM_MOST = 32;
/** Seconds from bud to open. */
export const BLOOM_SEC = 0.55;

/** Pink, periwinkle, butter. The meadow's own accents are the lane's brown and orange, and were lost on it. */
export const BLOOM_COLORS = [0xff9db4, 0xa9aef5, 0xffd968];

/** How open it is, 0 to 1, a little over on the way: a spring, never a flash. */
export function bloomSize(age: number): number {
  if (age <= 0) return 0;
  if (age >= BLOOM_SEC) return 1;
  const t = age / BLOOM_SEC - 1;
  return 1 + 2.7 * t ** 3 + 1.7 * t ** 2;
}

interface Bloom {
  at: Vector3;
  turn: number;
  size: number;
  age: number;
}

export class Blooms {
  readonly mesh: InstancedMesh;
  private readonly material: ShaderMaterial;
  private readonly blooms: Bloom[] = [];
  private next = 0;
  private readonly matrix = new Matrix4();
  private readonly quaternion = new Quaternion();
  private readonly scale = new Vector3();
  private readonly up = new Vector3(0, 1, 0);
  private readonly color = new Color();

  constructor(globals: PainterlyGlobals) {
    this.material = createFoliageMaterial(globals, {
      color: 0xffffff,
      colorVariant: 0xffffff,
      grain: 0.08,
      sway: 0.2,
      swaySpeed: 1.5,
      matterAttribute: true,
      swayAttribute: true,
      vertexColors: true,
    });
    this.mesh = new InstancedMesh(bloomGeometry(), this.material, BLOOM_MOST);
    this.mesh.name = 'blooms';
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = false;
    // The colours must exist before the first draw, or this is another program.
    this.mesh.setColorAt(0, this.color.setHex(0xffffff));
    this.mesh.count = 0;
    this.mesh.visible = false;
  }

  get count(): number {
    return this.blooms.length;
  }

  open(at: Vector3, size: number, color: number): void {
    const i = this.next;
    this.next = (i + 1) % BLOOM_MOST;
    this.blooms[i] = { at: at.clone(), turn: i * 2.4, size, age: 0 };
    this.mesh.setColorAt(i, this.color.setHex(color));
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    this.write(i);
    this.mesh.count = this.blooms.length;
    this.mesh.visible = true;
  }

  update(dt: number): void {
    for (let i = 0; i < this.blooms.length; i++) {
      const bloom = this.blooms[i];
      if (bloom.age >= BLOOM_SEC) continue;
      bloom.age += dt;
      this.write(i);
    }
  }

  clear(): void {
    this.blooms.length = 0;
    this.next = 0;
    this.mesh.count = 0;
    this.mesh.visible = false;
  }

  private write(i: number): void {
    const { at, turn, size, age } = this.blooms[i];
    this.quaternion.setFromAxisAngle(this.up, turn);
    this.scale.setScalar(Math.max(0.001, size * bloomSize(age)));
    this.mesh.setMatrixAt(i, this.matrix.compose(at, this.quaternion, this.scale));
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.dispose();
    this.material.dispose();
  }
}
