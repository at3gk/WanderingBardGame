/**
 * What every animal is made of (run 486: four copies of this became one).
 *
 * `COAT_FILL` is the people's own light (`fill` in painterly.ts, run 469): an
 * animal faces the bard as they do, so all afternoon the camera saw its shaded
 * side, and a fox at the edge of the grass was a dark lump on dark grass.
 */
import { BufferAttribute, BufferGeometry, Group, Mesh, type Object3D, type ShaderMaterial } from 'three';
import { createPainterlyMaterial, type PainterlyGlobals } from '../painterly';
import type { SurfaceName } from '../render/surfaces';
import { boxPart } from './Bard';

export const COAT_FILL = 1.1;

/**
 * How far a deer or a dog stands turned from whoever it looks at (run 494).
 * Head-on, a long animal is one brown box on two legs; turned, it has a back,
 * four legs and a tail, and its face is still toward the bard.
 */
export const GLANCE = 0.95;

/** Something it does once for every note it hears (run 504): up at once, and gone in a third of a second. */
export class Heard {
  /** 1 on the note, 0 when it is over. */
  shown = 0;
  /** -1 and 1 by turns, for an animal that has two sides to do it with. */
  side = 1;
  /** The same for a note of its own, a little longer: an open bill has to be seen (run 521). */
  sung = 0;

  note(): void {
    this.shown = 1;
    this.side = -this.side;
  }

  sing(): void {
    this.note();
    this.sung = 1;
  }

  update(dt: number): void {
    this.shown *= Math.exp(-dt * 6);
    this.sung *= Math.exp(-dt * 3.5);
  }
}

/**
 * A round part (run 521): eight flat sides through `rings` of [height, radius],
 * lowest first, closed at both ends, and squashed to `wide` and `deep`. A bird
 * made of boxes is a brick with a bill.
 */
export function roundPart(rings: readonly (readonly [number, number])[], wide = 1, deep = 1): BufferGeometry {
  const SIDES = 8;
  const at = ([y, r]: readonly [number, number], k: number): number[] => {
    // Half a side round, so that a flat one faces front.
    const a = ((k + 0.5) / SIDES) * Math.PI * 2;
    return [Math.sin(a) * r * wide, y, Math.cos(a) * r * deep];
  };
  const [first, last] = [rings[0], rings[rings.length - 1]];
  const verts: number[] = [];
  for (let k = 0; k < SIDES; k++) {
    for (let i = 1; i < rings.length; i++) {
      const [a, b, c, d] = [at(rings[i - 1], k), at(rings[i - 1], k + 1), at(rings[i], k + 1), at(rings[i], k)];
      verts.push(...a, ...b, ...c, ...a, ...c, ...d);
    }
    verts.push(0, first[0], 0, ...at(first, k + 1), ...at(first, k));
    verts.push(0, last[0], 0, ...at(last, k), ...at(last, k + 1));
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(verts), 3));
  geometry.computeVertexNormals();
  return geometry;
}

/** Makes coats, and puts each in `materials` for the animal to dispose of. */
export function solidFactory(globals: PainterlyGlobals, materials: ShaderMaterial[]) {
  // The travellers' own lifted floor: small in frame and often met at dusk, a
  // crushed-black deer is a hole, not an animal.
  return (color: number, rim = 0.4, shadowDepth = 0.6, surface: SurfaceName = 'fur') => {
    const material = createPainterlyMaterial(globals, {
      color,
      surface,
      colorVariant: 0xf0e0cc,
      grain: 0.3,
      grainScale: 1.8,
      rim,
      rimPower: 2.1,
      bandSoftness: 0.09,
      flatShading: true,
      swayAttribute: false,
      sway: 0,
      shadowDepth,
      // The cat's wall and the birds' posts too (M185, run 606): without it they were
      // black slabs on sunlit grass, darker than anybody sitting on them.
      fill: COAT_FILL,
    });
    materials.push(material);
    return material;
  };
}

/** Puts parts on `parent`. */
export function adder(parent: Object3D) {
  return (geometry: BufferGeometry, material: ShaderMaterial, x: number, y: number, z: number) => {
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  };
}

/** How high a small bird's fence post stands. */
export const PERCH_M = 0.62;

/**
 * The post a small bird sits on (run 486), the cat's wall over again: a
 * nightingale in the verge was 21 px of brown behind a grass tuft. Not part of
 * the bird, because the bird flies and the post does not.
 */
export function perchPost(globals: PainterlyGlobals, materials: ShaderMaterial[]): Group {
  const post = new Group();
  post.name = 'perch';
  const add = adder(post);
  const wood = solidFactory(globals, materials);
  // Sunk a little, so a slope never shows its foot.
  add(boxPart(0.17, PERCH_M + 0.11, 0.17, 0.86), wood(0x82796a, 0.4, 0.6, 'wood'), 0, -0.15, 0);
  add(boxPart(0.2, 0.04, 0.2, 0.9), wood(0x9a9080, 0.4, 0.6, 'wood'), 0, PERCH_M - 0.04, 0);
  return post;
}
