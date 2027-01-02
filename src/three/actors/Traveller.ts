/**
 * The people you meet.
 *
 * Until this file existed the road was empty: an "encounter" printed a line
 * of prose about somebody over a bare field, and a busk was a performance to
 * nobody. That is the difference between a place and a backdrop, and no
 * amount of light or foliage closes it. So there are figures now.
 *
 * The rules they are built under, and why each one:
 *
 * - **Same primitive as the bard.** Every part is `boxPart` from `Bard.ts`
 *   and every surface is the same painterly material. A second figure
 *   builder with its own idea of how a limb is made reads as two games
 *   standing next to each other.
 * - **Four silhouettes, one skeleton.** A walker with a pack, a seated
 *   elder, a child, a pedlar behind a handcart. They differ in *outline* —
 *   height, width, what breaks the top of the shape — because at the forty
 *   pixels these occupy on a phone, outline is all that survives. Colour
 *   variation on identical geometry would have been cheaper and would have
 *   read as one person recoloured four times.
 * - **Cooler and flatter than the bard.** DESIGN.md reserves warmth for the
 *   bard and the music, and it is a rule worth defending precisely here: a
 *   crowd painted in the bard's rust would take the frame off him. They wear
 *   blue, plum, white and straw — clearly people, clearly not the subject.
 * - **They sway and they do not walk.** A standing figure with no motion at
 *   all reads as a statue within about two seconds. A full walk cycle is not
 *   worth it for something seen from twenty metres for six seconds, so they
 *   get a slow weight shift, a breath, and a head that turns to follow the
 *   playing. Nothing here is on a beat: the music is the bard's.
 *
 * Local +Z is forward, matching `Bard` and the road's heading convention.
 */

import { Box3, BufferAttribute, BufferGeometry, Group, Mesh, Vector3, type Object3D, type ShaderMaterial } from 'three';
import { createPainterlyMaterial, type PainterlyGlobals } from '../painterly';
import type { SurfaceName } from '../render/surfaces';
import { mergeGeometries } from '../world/geometry';
import { boxPart, faceMarkGeometry, smileGeometry } from './Bard';

/** Move a colour's value without moving its hue. */
function scaleHex(hex: number, k: number): number {
  const ch = (shift: number) => Math.min(255, Math.round(((hex >> shift) & 0xff) * k)) << shift;
  return ch(16) | ch(8) | ch(0);
}

/**
 * Light on the side the camera sees (`fill` in painterly.ts; M39, run 469). The
 * face gets more than the clothes: it is what says somebody is there.
 */
const FACE_FILL = 1.3;
/** Where the seated elder's head joins her neck, metres up. */
const ELDER_NECK_Y = 0.67;
const PERSON_FILL = 0.8;
/** Everybody's shoes. */
const SHOE = 0x5e4636;

export type TravellerKind = 'walker' | 'elder' | 'child' | 'pedlar';

/** The four kinds, in the order a seeded pick walks them. */
export const TRAVELLER_KINDS: readonly TravellerKind[] = [
  'walker',
  'elder',
  'child',
  'pedlar',
];

export interface TravellerPalette {
  /** The main garment. The largest area on the figure and the one that reads. */
  cloth: number;
  /** Legs, or a skirt. Always darker than `cloth` so the figure has a base. */
  under: number;
  skin: number;
  /** Hair, hood or cap — whatever breaks the top of the silhouette. */
  crown: number;
  /**
   * Pack, satchel, staff, cart. Written as the colour the *thing* wants; what
   * is actually used is `carriedTone`, which forces it off the figure's own
   * value. See that function for why it cannot be left to taste.
   */
  carried: number;
  /**
   * What the elder is sitting on, and the reason it is not `carried`.
   *
   * A stone is not a thing she is carrying, and the one-stop rule that pulls a
   * load away from its owner is wrong for it: applied to the stone it produced
   * a dark seat under a dark figure, which is the opposite of what a seat is
   * for. Only the elder has one.
   */
  seat?: number;
}

/**
 * Force a value break between a traveller and whatever they carry.
 *
 * Measured on a golden-hour busk, the pedlar's cloth and his handcart were at
 * luminance 115 and 118 — three levels apart out of 255. At that separation
 * the man and the cart are one lump with no silhouette between them, and a
 * pedlar whose cart is not a separate shape is not a pedlar, he is a
 * rectangular blob beside a road. The bard reads instantly at the same size
 * because every part of him is a stop off its neighbour.
 *
 * The break is always taken *downward*. A load is a dusty thing in the shade
 * of the person carrying it, so darker is what it looks like anyway; and this
 * file has already learned twice (see the elder's `cloth` and `crown` notes)
 * that lightening a traveller's part turns it into the brightest object on its
 * side of the frame, which takes the picture off the bard.
 *
 * Hue is preserved: the three channels are scaled together, so a warm cart
 * stays warm and only its value moves.
 */
function carriedTone(cloth: number, carried: number): number {
  const lum = (hex: number) =>
    0.2126 * ((hex >> 16) & 0xff) + 0.7152 * ((hex >> 8) & 0xff) + 0.0722 * (hex & 0xff);
  const ceiling = lum(cloth) / 2;
  const own = lum(carried);
  if (own <= ceiling) return carried;
  const k = ceiling / own;
  const ch = (shift: number) => Math.round(((carried >> shift) & 0xff) * k) << shift;
  return ch(16) | ch(8) | ch(0);
}

/**
 * Palettes, one per kind, each with a colour of its own.
 *
 * Until run 575 they were slate, slate, moss and dust in one narrow band of
 * value, so as not to take the picture off the bard. The side of them the camera
 * sees is the shaded one, and there it all came out as near black: at noon a
 * pedlar and his cart were one lump. The bard needs no such help. He is the
 * largest thing in the frame and the only red one, so the rule that is left is
 * that nobody else wears red or orange, and nobody is as strong a colour as he is.
 * `CLOTH_LIGHT` in `meetingLooks.test.ts` holds the floor.
 */
export const PALETTES: Record<TravellerKind, TravellerPalette> = {
  walker: {
    // A blue coat and a brown hat.
    cloth: 0x86a9cc,
    under: 0x65758e,
    skin: 0xc59a76,
    crown: 0x96734a,
    carried: 0xa88758,
  },
  elder: {
    // Plum. The shawl was once a pale grey and stood on that side of the busk like
    // a chess piece on a plinth; a colour is seen without being the lightest thing.
    cloth: 0xa184b0,
    under: 0x786689,
    skin: 0xc7a488,
    // The hood is a shade off the shawl. As pale hair it was a lamp, not a person.
    crown: 0x8d7f9a,
    carried: 0x8a7a5c,
    seat: 0x8b8579,
  },
  child: {
    // A white shirt over teal. In sea green this was the riverbank's own colour (M212); in pink, bare skin.
    cloth: 0xf4f6ff,
    under: 0x467886,
    skin: 0xd3a882,
    crown: 0x8a6844,
    carried: 0x7f9a86,
  },
  pedlar: {
    // Straw over plum (moss was the grass, M212), with a cart of plain wood behind it.
    cloth: 0xfcec9c,
    under: 0x6c6484,
    skin: 0xc2996f,
    crown: 0x97794e,
    carried: 0xa07c50,
  },
};

/**
 * A limb that grows *downward* from its origin, so a rotation on it is an
 * aim rather than a correction to an aim.
 *
 * `boxPart` grows along +Y, and these figures used to hang an arm by rolling
 * the mesh a half turn about X and then dialling a roll on top. That composed
 * two rotations whose signs nobody could read, and the signs were wrong: with
 * the flip in place a positive roll carries the hand toward **+x**, so the
 * left arm's -0.12 and the right arm's +0.12 both pulled the hand *into* the
 * chest. Four centimetres of arm, tucked against a torso of exactly its own
 * colour, on a figure forty pixels tall — which is the whole of why the blind
 * critique reported these as "armless cones". Built hanging, the rotation
 * means what it says and `aimLimb` can solve it.
 */
export function hangingLimb(width: number, length: number, depth: number, taper: number): BufferGeometry {
  const geometry = boxPart(width, length, depth, taper, taper);
  const position = geometry.attributes.position as BufferAttribute;
  for (let i = 0; i < position.count; i++) position.setY(i, -position.getY(i));
  // Mirroring one axis reverses the winding, and `boxPart` is wound outward.
  const array = position.array as Float32Array;
  for (let i = 0; i < position.count; i += 3) {
    for (let k = 0; k < 3; k++) {
      const a = (i + 1) * 3 + k;
      const b = (i + 2) * 3 + k;
      const swap = array[a];
      array[a] = array[b];
      array[b] = swap;
    }
  }
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Point a hanging limb from a shoulder at a target, and answer where its far
 * end lands so a hand can be put there.
 *
 * These figures have no elbows, exactly like the bard, so a hand can only lie
 * on a sphere of the limb's length about the shoulder: the target sets the
 * *direction* and the length sets the distance. Written as a solve rather
 * than as two dialled Euler angles because the gestures below are described
 * in the same space as the props they touch — the walker's staff, the
 * elder's lap — and a pair of angles tuned against today's prop separates
 * from it the moment the prop moves, which is a trap `Bard.gripLine`'s note
 * already records from the other side of it.
 *
 * The inverse is the same one `Bard.gripLine` derives: with the limb hanging
 * along local -Y and Euler order XYZ with no yaw, the direction is
 * `(sin z, -cos z·cos x, -cos z·sin x)`, so `z = asin(dx)` and
 * `x = atan2(-dz, -dy)`.
 */
function aimLimb(
  limb: Object3D,
  shoulder: readonly [number, number, number],
  target: readonly [number, number, number],
  length: number,
): [number, number, number] {
  const dx = target[0] - shoulder[0];
  const dy = target[1] - shoulder[1];
  const dz = target[2] - shoulder[2];
  const d = Math.hypot(dx, dy, dz) || 1;
  const ux = dx / d;
  const uy = dy / d;
  const uz = dz / d;
  limb.position.set(shoulder[0], shoulder[1], shoulder[2]);
  limb.rotation.set(Math.atan2(-uz, -uy), 0, Math.asin(Math.min(1, Math.max(-1, ux))));
  return [shoulder[0] + ux * length, shoulder[1] + uy * length, shoulder[2] + uz * length];
}

/** An arm a cheer may lift, and where the constructor left it pointing. */
interface FreeArm {
  readonly arm: Object3D;
  readonly hand: Object3D;
  readonly shoulder: readonly [number, number, number];
  readonly rest: readonly [number, number, number];
  readonly up: readonly [number, number, number];
  readonly length: number;
  readonly handDrop: number;
}

/** A flat-ish low-poly disc, for cart wheels. Eight sides is plenty at this size. */
export function wheelGeometry(radius: number, thickness: number): BufferGeometry {
  const sides = 8;
  const verts: number[] = [];
  const half = thickness / 2;
  for (let i = 0; i < sides; i++) {
    const a0 = (i / sides) * Math.PI * 2;
    const a1 = ((i + 1) / sides) * Math.PI * 2;
    const c0 = [Math.cos(a0) * radius, Math.sin(a0) * radius];
    const c1 = [Math.cos(a1) * radius, Math.sin(a1) * radius];
    // Rim.
    verts.push(c0[0], c0[1], -half, c1[0], c1[1], -half, c1[0], c1[1], half);
    verts.push(c0[0], c0[1], -half, c1[0], c1[1], half, c0[0], c0[1], half);
    // Both faces, so the wheel has a side whichever way the cart is turned.
    verts.push(0, 0, half, c0[0], c0[1], half, c1[0], c1[1], half);
    verts.push(0, 0, -half, c1[0], c1[1], -half, c0[0], c0[1], -half);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(verts), 3));
  geometry.computeVertexNormals();
  return geometry;
}

/** How big the cart's wheels are, metres. */
export const CART_WHEEL_M = 0.22;
const CART_TYRE = 0x6a4c34;

/** A cart wheel's tyre: a flat ring about the x axis, with daylight through the middle. */
export function tyreGeometry(radius: number, inner: number, thickness: number): BufferGeometry {
  const sides = 12;
  const verts: number[] = [];
  const half = thickness / 2;
  const at = (i: number, r: number, x: number) => {
    const a = (i / sides) * Math.PI * 2;
    return [x, Math.cos(a) * r, Math.sin(a) * r];
  };
  const quad = (a: number[], b: number[], c: number[], d: number[]) => verts.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let i = 0; i < sides; i++) {
    const j = i + 1;
    quad(at(i, radius, -half), at(j, radius, -half), at(j, radius, half), at(i, radius, half));
    quad(at(i, inner, half), at(j, inner, half), at(j, inner, -half), at(i, inner, -half));
    quad(at(i, inner, half), at(i, radius, half), at(j, radius, half), at(j, inner, half));
    quad(at(i, inner, -half), at(j, inner, -half), at(j, radius, -half), at(i, radius, -half));
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(verts), 3));
  geometry.computeVertexNormals();
  return geometry;
}

/** The hub and six spokes that fill a tyre, about the same axis. */
function spokesGeometry(reach: number): BufferGeometry {
  const parts = [wheelGeometry(0.055, 0.1).rotateY(Math.PI / 2)];
  for (let i = 0; i < 6; i++) parts.push(boxPart(0.034, reach, 0.036, 0.9).rotateX((i * Math.PI) / 3));
  return mergeGeometries(parts);
}

/** What a look's own props are built with. */
export interface PropKit {
  readonly palette: TravellerPalette;
  /** Everything that leans and breathes with the figure. */
  readonly body: Group;
  /** The head; its origin is the chin of a standing figure, the ground of a seated one. */
  readonly head: Group;
  /** The pedlar's barrow, if there is one; its tray's floor is hidden from 0.52 up. */
  readonly cart: Group | null;
  solid(color: number, surface?: SurfaceName, glow?: number): ShaderMaterial;
  add(parent: Group, geometry: BufferGeometry, material: ShaderMaterial, x: number, y: number, z: number): Mesh;
}

type Point = readonly [number, number, number];

/**
 * How somebody met differs from the figure of that kind who comes to a busk
 * (M38, run 467): their colours, their hat, and what they carry. A busk's crowd
 * has its own (`buskLooks.ts`); the first road's passes none.
 */
export interface TravellerLook {
  readonly palette?: Partial<TravellerPalette>;
  /** A long skirt or robe over the legs. Standing figures only. */
  readonly skirt?: boolean;
  /** A nightgown: one cloth from the shoulders to bare shins, banded in `under` at the hem. Instead of `skirt`. */
  readonly gown?: boolean;
  /**
   * `scarf` is a cloth tied over the hair, `cap` a hat with no brim; `hair` is a bare head, short and
   * on end, `longHair` one to the shoulders, both in `crown`. An elder with none keeps her hood;
   * `bun` is hers alone: her hair put up.
   */
  readonly head?: 'hat' | 'scarf' | 'cap' | 'hair' | 'longHair' | 'bun';
  readonly beard?: number;
  /** Standing figures' sleeves, for a shirt of one cloth. Theirs are `under` without it. */
  readonly sleeves?: number;
  /** What of the kind's own load to keep. `staff` is the walker's staff without his pack. */
  readonly load?: 'own' | 'staff' | 'none';
  /** False takes the bundle off the pedlar's barrow, for props that load it. */
  readonly bundle?: boolean;
  readonly leftHand?: Point;
  readonly rightHand?: Point;
  /** The hand (-1 left, 1 right) that keeps hold of what they carry while the other waves. */
  readonly holds?: -1 | 1;
  /** Builds the rest. What it returns, if anything, is called every frame with the time. */
  readonly props?: (kit: PropKit) => ((t: number) => void) | void;
}

export class Traveller {
  readonly group = new Group();

  readonly kind: TravellerKind;

  private readonly body = new Group();
  private readonly headPivot = new Group();
  private readonly mouth: Mesh;
  private readonly materials: ShaderMaterial[] = [];

  /**
   * Where the constructor left the body's forward tilt and the head's height,
   * so run 132's listening posture can be added *on top of* a kind's built-in
   * pose rather than overwriting it. Only the elder has a non-zero lean (she
   * is built hunched at 0.12).
   */
  private baseLeanX = 0;
  private baseHeadY = 0;

  /** Phase offset so a row of listeners does not breathe in unison. */
  private readonly phase: number;
  private elapsed = 0;
  /** How much the figure is attending to something: turns the head. */
  private attention = 0;
  /** Thanks at the end of a busk (run 436): what was asked for, and what shows. */
  private cheerTarget = 0;
  private cheerShown = 0;
  /** Keeping time at a busk (run 471): hands up to clap, and how lately a beat fell. */
  private clapTarget = 0;
  private clapShown = 0;
  private beatShown = 0;
  /** The hands that are free to go up. The walker keeps one on his staff. */
  private readonly freeArms: FreeArm[] = [];
  private applauding = false;
  private gladShown = 0;
  private readonly legs: Mesh[] = [];
  private hip = 0;
  /** Radians through a stride, for somebody walking (run 541). */
  private stride = 0;
  /** The pedlar's two wheels, on their axle. */
  private wheels: Group | null = null;

  private propsUpdate: ((t: number) => void) | null = null;

  constructor(globals: PainterlyGlobals, kind: TravellerKind, seed = 0, look: TravellerLook = {}) {
    this.kind = kind;
    this.phase = (seed % 97) * 0.647;
    this.group.name = `traveller-${kind}`;

    const palette: TravellerPalette = { ...PALETTES[kind], ...look.palette };
    const load = look.load ?? 'own';
    let barrow: Group | null = null;
    const solid = (
      color: number,
      rim = 0.4,
      shadowDepth = 0.55,
      surface: SurfaceName = 'cloth',
      glow = 0,
    ) => {
      const material = createPainterlyMaterial(globals, {
        surface,
        color,
        colorVariant: 0xf0e0cc,
        grain: 0.3,
        grainScale: 1.8,
        rim,
        rimPower: 2.1,
        bandSoftness: 0.09,
        flatShading: true,
        swayAttribute: false,
        sway: 0,
        emissive: color,
        emissiveStrength: glow,
        // The same lifted shadow floor the bard's head uses. These figures
        // are small in frame and a crushed-black one is a hole, not a person.
        shadowDepth,
        fill: surface === 'skin' ? FACE_FILL : PERSON_FILL,
      });
      this.materials.push(material);
      return material;
    };

    const cloth = solid(palette.cloth, 0.45);
    const under = solid(palette.under, 0.32);
    /**
     * The face, and it gets its own settings rather than the general ones.
     *
     * Every moment in this game that puts a traveller on screen turns them to
     * face the bard, and every camera in the game stands behind the bard — so
     * the side of these figures the lens sees is always the front, and the
     * front is always the side away from a sun that is low and behind. Shot
     * and measured, the head came back as a black box under a lit brim: the
     * ranked complaint against them is that they read as rocks, and a person
     * whose head is a hole is a rock. A lifted shadow floor and a harder rim
     * are what put light back on a face that no `dot(N,L)` term will ever
     * reach at this hour.
     */
    const skin = solid(palette.skin, 0.72, 0.72, 'skin');
    const crown = solid(palette.crown, 0.45);
    const carried = solid(carriedTone(palette.cloth, palette.carried), 0.4, 0.55, 'wood');
    const seat = solid(palette.seat ?? palette.carried, 0.4, 0.55, 'wood');
    /**
     * Eyes. Two dark facets, and they are the whole difference between a
     * figure and a prop at the distance these are seen.
     *
     * Set five millimetres proud of the face so they catch their own edge,
     * and taken off the figure's own skin rather than painted black, so a
     * traveller in shade keeps a warm dark face rather than gaining two
     * punched holes.
     */
    const gaze = solid(scaleHex(palette.skin, 0.24), 0.14, 0.55, 'glass');

    const add = (geometry: BufferGeometry, material: ShaderMaterial, x: number, y: number, z: number) => {
      const mesh = new Mesh(geometry, material);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      return mesh;
    };

    if (kind === 'elder') {
      // Seated and hunched, so the outline is a low wide triangle — the one
      // shape in the set that cannot be mistaken for any of the others even
      // in silhouette at eighty metres.
      // A low stone, not a stool. Sat on a tall box the figure reads as
      // enthroned; sat almost on the ground she reads as resting.
      const stone = add(boxPart(0.46, 0.17, 0.4, 0.88), seat, 0, 0, 0);
      // The shawl widens downward and the head sits clear above it, so the
      // outline is a triangle with a pale dot on top — the one shape in the
      // set that cannot be confused with a standing figure.
      const torso = add(boxPart(0.24, 0.44, 0.22, 1.55, 1.5), cloth, 0, 0.6, 0.02);
      torso.rotation.x = Math.PI;
      // Two knees and a skirt that falls from them, and the toes of two shoes (M226): as
      // one slab her lap was the foot of a chess piece. No wider than the slab was, for the triangle.
      const knees = add(
        mergeGeometries([-1, 1].flatMap((side) => [
          boxPart(0.172, 0.125, 0.36, 0.84, 0.94).translate(side * 0.097, 0.185, 0.12),
          boxPart(0.178, 0.18, 0.13, 0.9, 0.8).translate(side * 0.099, 0.09, 0.235),
        ])),
        under, 0, 0, 0,
      );
      knees.name = 'knees';
      // The cloth that hangs between them, in their shade.
      const fold = add(boxPart(0.3, 0.17, 0.3, 0.8), solid(scaleHex(palette.under, 0.66), 0.2), 0, 0.09, 0.12);
      const shoes = add(
        mergeGeometries([-1, 1].map((side) => boxPart(0.09, 0.07, 0.17, 0.82, 0.8).rotateY(side * 0.16).translate(side * 0.1, 0, 0.345))),
        solid(SHOE, 0.4, 0.6, 'leather'), 0, 0, 0,
      );
      shoes.name = 'shoes';
      // Not on the body: her feet stay on the ground while she leans and sways.
      this.group.add(shoes);
      // Hooded, and only the face shows. Left bare, the head was a skin-
      // coloured box as wide as the shoulders with white hair on top, and at
      // three metres from the busking camera that is not an old woman — it is
      // a pale lump, and the brightest thing on its side of the frame. A hood
      // keeps the top of the silhouette in cloth and lets the face be the one
      // small light note it should be.
      const hooded = !look.head;
      // The hood takes the neck too: bare, it read as a second chin (run 473).
      const neck = add(boxPart(0.11, 0.09, 0.11, 1), hooded ? crown : skin, 0, 0.6, 0.02);
      const head = add(boxPart(0.185, 0.19, 0.18, 0.86), hooded ? crown : skin, 0, 0.67, 0.01);
      /**
       * The face is the elder's ONE light note, and it was not reading.
       *
       * Her palette notes record two rejected lightenings (shawl, hood) —
       * both turned a dark seated figure into the brightest object on her
       * side of the frame. The design that survived is "a dark mass with
       * one small light note at the top", and measured against the golden
       * busk that note did not exist: the face patch sat nearly flush with
       * the hood (front at z 0.110 on eyes at 0.114), a tenth of the head's
       * area, in the hood's own shade, on the shared skin material — at
       * postcard distance she was the panel's "rock with a hood on" while
       * the standing kinds read as people. So the patch is a fifth larger,
       * stands a centimetre prouder of the hood so the low sun can find its
       * edge, and takes its own material with the rim and floor pushed one
       * step past the shared skin's — the same argument that material's
       * comment already makes, applied to the one face that sits inside a
       * hood. The hood, shawl and every palette value are untouched.
       */
      const faceSkin = solid(palette.skin, 0.85, 0.8, 'skin');
      const face = add(boxPart(0.12, 0.1, 0.06, 0.95), faceSkin, 0, 0.725, 0.092);
      // The same rounded eye the standing kinds get, and set further proud:
      // at z 0.106 on a face whose front is at 0.110 these stood two
      // millimetres out, which under the brim's shade is not enough relief to
      // catch an edge. See `faceMarkGeometry`.
      const eyes = [-1, 1].map((side) =>
        add(faceMarkGeometry(0.028, 0.019, 0.014), gaze, side * 0.024, 0.786, 0.127),
      );
      const mouth = (this.mouth = add(smileGeometry(0.054, 0.01, 0.011, 0.012), gaze, 0, 0.75, 0.126));
      this.headPivot.add(head, face, mouth, ...eyes);
      mouth.name = 'mouth';
      for (const eye of eyes) eye.name = 'eye';
      if (look.head === 'bun') {
        // Drawn back over the ears, with a knot on top that breaks the outline (M231). Every top
        // but two ends inside the crown: a sliver of one showing is a white speck.
        const locks = [
          boxPart(0.226, 0.07, 0.25, 0.78).translate(0, 0.813, 0.004),
          boxPart(0.1, 0.1, 0.1, 0.72).translate(0, 0.875, -0.03),
          boxPart(0.2, 0.165, 0.1, 0.95).translate(0, 0.665, -0.055),
          ...[-1, 1].map((side) => boxPart(0.034, 0.135, 0.13, 0.95).translate(side * 0.09, 0.69, 0.005)),
        ];
        const hair = add(mergeGeometries(locks), crown, 0, 0, 0);
        hair.name = 'hair';
        this.headPivot.add(hair);
      } else if (!hooded) {
        this.headPivot.add(
          add(boxPart(0.2, 0.1, 0.2, 0.8), crown, 0, 0.83, 0),
          add(boxPart(0.36, 0.022, 0.33, 1), crown, 0, 0.825, 0.01),
        );
      }
      if (look.beard !== undefined) {
        this.headPivot.add(add(boxPart(0.1, 0.12, 0.07, 1.25), solid(look.beard, 0.4), 0, 0.62, 0.1));
      }
      // The staff. Everything else about this figure is horizontal — a low
      // wide triangle is the whole idea — and a shape made only of horizontals
      // has nothing that reads at distance except its width, which is the one
      // measurement that changes with the camera. One long vertical leaning
      // past the head fixes that, and it costs twelve triangles. It reaches a
      // third of her own height above her: level with the head it would only
      // have thickened the head, which is the mistake this is the fix for.
      // It leans *in*, over her shoulder, not out. Tilted the other way it
      // stood clear of the figure and read as a fence post that happened to be
      // behind an old woman rather than as something she is holding.
      const staff = add(boxPart(0.05, 1.06, 0.05, 0.84), carried, 0.33, 0, 0.05);
      staff.rotation.z = 0.19;
      /**
       * Both hands, clasped in her lap — the gesture, and the first arms
       * this figure has ever had.
       *
       * She was built as a shawl, a lap and a head, on the reasoning that a
       * low wide triangle is the whole read at eighty metres. That is true
       * of the *outline* and it is why the outline is untouched here; what
       * it missed is that a seated shape with nothing human inside it is a
       * rock with a hood on, which is the word three critiques have used.
       * Two forearms running down into a pair of hands that meet costs
       * forty-eight triangles and is the single clearest "this person is
       * attending to something" a still frame can carry.
       *
       * The hands stop just above the lap rather than on it, and just apart
       * rather than merged: two blocks that intersect read as one lump, and
       * the point of a clasp is that you can see it is two hands.
       */
      const elderArm = hangingLimb(0.072, 0.26, 0.08, 0.82);
      const elderHand = boxPart(0.078, 0.072, 0.082, 0.92);
      const hands: Mesh[] = [];
      for (const side of [-1, 1]) {
        const arm = new Mesh(elderArm, under);
        arm.castShadow = true;
        // Forward of the shawl, not inside it. The shawl flares to a half
        // depth of 0.14 by the time it reaches lap height, so hands clasped
        // at z 0.16 — which is where they went first — are buried in the
        // cloth and the gesture is invisible. Five centimetres proud of the
        // front face is what puts them in the picture.
        const at = aimLimb(arm, [side * 0.115, 0.56, 0.055], [side * 0.035, 0.34, 0.235], 0.26);
        const hand = add(elderHand, skin, at[0], at[1] - 0.036, at[2]);
        hands.push(arm, hand);
        this.freeArms.push({
          arm,
          hand,
          shoulder: [side * 0.115, 0.56, 0.055],
          rest: [side * 0.035, 0.34, 0.235],
          up: [side * 0.24, 0.86, 0.2],
          length: 0.26,
          handDrop: 0.036,
        });
      }
      // Everything above is placed from the ground; her head turns at the neck. Turned
      // about the ground, looking up at the bard slid it 15 cm off her shoulders (run 473).
      for (const part of this.headPivot.children) part.position.y -= ELDER_NECK_Y;
      this.headPivot.position.y = ELDER_NECK_Y;
      neck.name = 'neck';
      head.name = 'head';
      this.body.add(stone, torso, knees, fold, neck, ...hands, this.headPivot);
      if (load !== 'none') this.body.add(staff);
      // Leaning forward toward whatever she is listening to.
      this.body.rotation.x = 0.12;
    } else {
      // The child is six tenths of an adult, not two thirds. At 0.66 the head
      // came out at three quarters of adult height, and three quarters of a
      // grown person standing next to a grown person is a short adult. The
      // head does not scale with this — it is set flat below — so shrinking
      // the body is also what makes the head read as a child's head.
      const tall = kind === 'child' ? 0.6 : 1;
      const hip = 0.42 * tall;
      const shoulder = 0.82 * tall;
      // Narrower legs, set further apart. They used to be two 0.11 boxes four
      // centimetres apart, which at any distance the camera holds closes up
      // into one block, and a figure with one block for a base has no base:
      // the whole thing reads as a slab standing on the ground. Eight and a
      // half centimetres of daylight between them is what buys the legs back.
      const legGeo = boxPart(0.085 * tall, hip, 0.115 * tall, 0.9);
      this.hip = hip;
      const legCloth = look.gown ? skin : under;
      this.legs.push(add(legGeo, legCloth, -0.088 * tall, 0, 0), add(legGeo, legCloth, 0.088 * tall, 0, 0));
      this.body.add(...this.legs);
      // Shoes, turned out a little, that step with the legs; whoever is sent to bed is barefoot (M231).
      const shoeCloth = look.gown ? skin : solid(SHOE, 0.4, 0.6, 'leather');
      this.legs.forEach((leg, i) => {
        const side = i === 0 ? -1 : 1;
        const shoe = add(boxPart(0.108 * tall, 0.085 * tall, 0.2 * tall, 0.84, 0.78).rotateY(side * 0.16), shoeCloth, 0, 0, 0.04 * tall);
        shoe.name = 'shoe';
        leg.add(shoe);
      });
      if (look.skirt) {
        // Wide at the hem and in at the waist: with a scarf, the outline that
        // says a woman at forty pixels, where a face says nothing.
        this.body.add(add(boxPart(0.42 * tall, hip * 0.98, 0.36 * tall, 0.52), under, 0, 0.05 * tall, 0));
      }
      // Narrow at the waist and broad at the shoulders, and narrower at the
      // waist than the legs are wide. That last part is the point: it puts a
      // notch in the outline at the hip, which is the only thing that tells
      // you where a torso ends and a pair of legs begins once the figure is
      // forty pixels tall and every part of it is the same value.
      const torso = add(
        boxPart(0.19 * tall, shoulder - hip + 0.1 * tall, 0.15 * tall, 1.52, 1.24),
        cloth,
        0,
        hip,
        0,
      );
      if (look.gown) {
        // From the shoulders straight out to the hem, with no waist: the outline that says bedtime.
        const hem = 0.13 * tall;
        const band = 0.07 * tall;
        this.body.add(
          add(boxPart(0.44 * tall, band, 0.38 * tall, 0.97), under, 0, hem, 0),
          add(boxPart(0.425 * tall, shoulder + 0.06 * tall - hem - band, 0.365 * tall, 0.64, 0.5), cloth, 0, hem + band, 0),
        );
      } else {
        this.body.add(torso);
      }
      /**
       * Arms, and one gesture that says the figure is *listening*.
       *
       * Two separate faults are being fixed here and they compound. The arms
       * were pressed inward against the torso (see `hangingLimb`), and they
       * were painted in `cloth` — the torso's own colour — so even the part
       * that did clear the body had nothing to separate it from what was
       * behind it. Between them the standing kinds read as columns: "plank
       * easels and armless cones", three critiques running.
       *
       * So the sleeves take `under`, which the palettes already keep a stop
       * below `cloth` for exactly this kind of job, and every arm ends in a
       * `skin` hand. Sleeve, then hand, is two values and a joint in the
       * outer twelve centimetres of the silhouette — the cheapest mark there
       * is that says *arm* rather than *edge of a box*.
       *
       * And each kind gets one gesture, aimed at a real point on a real prop
       * rather than dialled: the walker leans a hand on his staff, the child
       * has one hand up, the pedlar rests one on his load. A person who
       * has *stopped and turned to something* is what a listener looks like,
       * and none of these figures had a single line of that.
       */
      const armLen = 0.34 * tall;
      const armGeo = hangingLimb(0.076 * tall, armLen, 0.086 * tall, 0.84);
      const handGeo = boxPart(0.08 * tall, 0.078 * tall, 0.086 * tall, 0.92);
      const shoulderX = 0.158 * tall;
      const sleeve = look.gown ? cloth : look.sleeves === undefined ? under : solid(look.sleeves, 0.32);
      const reach = (side: -1 | 1, target: readonly [number, number, number]) => {
        const arm = new Mesh(armGeo, sleeve);
        arm.castShadow = true;
        // A hand's width short of the sleeve's end, so the two overlap: a
        // butt joint between two boxes opens into a visible seam the moment
        // the figure sways, which is the "loose blocks" fault the bard's own
        // wrist cuff exists to close.
        const at = aimLimb(arm, [side * shoulderX, shoulder, 0.012], target, armLen - 0.03 * tall);
        const hand = add(handGeo, skin, at[0], at[1] - 0.039 * tall, at[2]);
        hand.castShadow = false;
        this.body.add(arm, hand);
        if (look.holds === side || (kind === 'walker' && side === 1 && load !== 'none')) return;
        this.freeArms.push({
          arm,
          hand,
          shoulder: [side * shoulderX, shoulder, 0.012],
          rest: target,
          // A child's go out wide: straight up they are behind that head (run 541).
          up: [side * (kind === 'child' ? 0.7 : 0.34) * tall, shoulder + 0.5 * tall, 0.1],
          length: armLen - 0.03 * tall,
          handDrop: 0.039 * tall,
        });
      };

      // Where each hand goes. Directions rather than reachable points: the
      // limb is rigid, so only the bearing matters and the length decides
      // the rest. See each kind's own note for what it is holding.
      let leftTarget: readonly [number, number, number] = [-0.34 * tall, shoulder - 0.5, 0.06];
      let rightTarget: readonly [number, number, number] = [0.34 * tall, shoulder - 0.5, 0.06];
      if (kind === 'walker' && load !== 'none') {
        // Halfway up the staff, which leans in at 0.16 rad off vertical from
        // a foot at x 0.33 — so at hip height it has come in to x 0.25. The
        // hand meets it there rather than the staff being a post he happens
        // to stand beside, which is the failure the elder's own staff note
        // records from the other end and which this figure had too: the old
        // pose rolled the arm *away* from the staff by eight centimetres.
        rightTarget = [0.2496, 0.4985, 0.0702];
      } else if (kind === 'child') {
        // One hand up beside the head. The clearest of the three gestures at
        // twenty pixels, and the right one for the child: an adult listens,
        // a child points.
        rightTarget = [0.42 * tall, shoulder + 0.42, 0.3 * tall];
      } else if (kind === 'pedlar') {
        // A hand on the load, as a man stands who has stopped pushing it. It was up
        // at his brow until run 470, which put his own sleeve across his
        // mouth for whoever he was facing. The grip itself is out of his reach.
        rightTarget = [0.44, 0.66, -0.06];
      }
      leftTarget = look.leftHand ?? leftTarget;
      rightTarget = look.rightHand ?? rightTarget;
      reach(-1, leftTarget);
      reach(1, rightTarget);

      // The head is proportionally larger on the child, which is the entire
      // difference between a child and a distant adult.
      const headSize = kind === 'child' ? 0.23 : 0.21;
      const head = add(boxPart(headSize, headSize * 1.05, headSize * 0.92, 0.94), skin, 0, 0, 0);
      const hair = add(
        boxPart(headSize * 1.05, headSize * 0.42, headSize * 0.98, 1.0),
        crown,
        0,
        headSize * 0.86,
        -0.01,
      );
      // A brim, and it is the single most valuable twelve triangles in this
      // file, because it is the one mark the bard has that these did not.
      //
      // The critique's suggestion was a shoulder cape instead, and a cape was
      // built and thrown away, correctly. These figures are a column of boxes
      // and every box's top face catches a light-value edge, so the outline
      // already reads as a ladder of horizontal rungs; a cape at the shoulder
      // adds a rung, and in the re-shot frame it made the walker *more* of a
      // totem, not less. The head-to-shoulder step the critique blamed is not
      // the fault either — the torso tapers out to 1.52 of its waist, so the
      // shoulders are already wider than the head.
      //
      // What was actually missing is a mark that says "person" before any
      // proportion is read at all, and at twenty pixels that mark is a hat.
      // Twice the head's width, a tenth of its height, and set just above the
      // eye line so the face sits under it in shade — which is how a brim
      // works and why the bard's is the first thing anyone sees of him. All
      // three standing kinds get one; the four silhouettes stay distinct on
      // what is *above* and *beside* them (a bedroll standing proud, a
      // satchel, a handcart) rather than on having no head.
      //
      // Raised from 0.66 to 0.82 of a head, because the mark had started
      // eating the thing it was meant to mark. Set at 0.66 the brim's
      // underside sat level with the eye line, so the one band of the head
      // with anything in it was permanently in the brim's own shade, and the
      // measured result was a lit plank with a black box under it — the
      // "headless box stack" the critique named. A brim belongs *above* the
      // eyes; it shades them, it does not replace them.
      const brim = add(
        boxPart(headSize * 1.9, headSize * 0.1, headSize * 1.72, 1),
        crown,
        0,
        headSize * 0.82,
        -0.005,
      );
      /**
       * A face. Two eyes and a nose, twenty-four triangles between them.
       *
       * These figures were built to be legible as people and then to stop
       * asking for attention, and the first half quietly failed: a column of
       * boxes with a hat on it is a scarecrow, and every critique of this
       * game has said so — the busk audience "reads as rocks", the dusk
       * encounter as "a headless box stack". Nothing about the silhouette was
       * wrong. What was missing is the mark that says *person* rather than
       * *object*, and it is the same two dots the bard just got.
       */
      // Smaller than they were, and rounded. At 0.19 by 0.16 of a head each,
      // set 0.21 apart, the pair covered better than a fifth of the face in
      // two hard rectangles — a mark loud enough that the panel stopped
      // reading these as people and started reading them as lanterns. Two
      // thirds the width and two thirds the height puts them back at the size
      // a pair of eyes is on a face, and `faceMarkGeometry` takes the corners off.
      // The relief is unchanged, because relief is what makes them survive
      // the shade under the brim.
      const eyeGeo = faceMarkGeometry(headSize * 0.165, headSize * 0.125, headSize * 0.05);
      // `faceMarkGeometry` is centred on its own origin where `boxPart` grows up
      // from it, so the height here is the eye's *centre* — the old 0.53 was
      // a box base whose middle sat at 0.61.
      const eyes = [-1, 1].map((side) =>
        add(eyeGeo, gaze, side * headSize * 0.19, headSize * 0.605, headSize * 0.465),
      );
      const nose = add(
        boxPart(headSize * 0.13, headSize * 0.13, headSize * 0.1, 0.55),
        skin,
        0,
        headSize * 0.36,
        headSize * 0.465,
      );
      // A mouth, on the same argument the bard's got one: two dots and a beak
      // reads as a face at a glance and as a mask on inspection, and the busk
      // audience is the one set of figures a player has time to inspect. The
      // same dark, turned up at the ends and as wide as the eyes are apart:
      // short and straight it read as a frown (run 473).
      const mouth = (this.mouth = add(
        smileGeometry(headSize * 0.42, headSize * 0.06, headSize * 0.09, headSize * 0.04),
        gaze,
        0,
        headSize * 0.28,
        headSize * 0.462,
      ));
      this.headPivot.position.y = shoulder + 0.06 * tall;
      this.headPivot.add(head, nose, mouth, ...eyes);
      mouth.name = 'mouth';
      for (const eye of eyes) eye.name = 'eye';
      if (look.head === 'scarf') {
        // Over the top, down both cheeks and tied behind: cloth all round the face.
        const scarf = add(boxPart(headSize * 1.16, headSize * 0.42, headSize * 1.1, 0.8), crown, 0, headSize * 0.8, -0.012);
        const back = add(boxPart(headSize * 1.2, headSize * 1.05, headSize * 0.62, 0.96), crown, 0, -headSize * 0.12, -headSize * 0.24);
        const tail = add(boxPart(headSize * 0.5, headSize * 0.7, headSize * 0.16, 0.6), crown, 0, -headSize * 0.55, -headSize * 0.58);
        this.headPivot.add(scarf, back, tail);
      } else if (look.head === 'cap') {
        this.headPivot.add(add(boxPart(headSize * 1.1, headSize * 0.5, headSize * 1.04, 1.22), crown, 0, headSize * 0.84, -0.008));
      } else if (look.head === 'hair' || look.head === 'longHair') {
        const long = look.head === 'longHair';
        const h = headSize;
        // Over the top with a fringe, and down the back: as far as the shoulders, or the nape.
        const locks = [
          boxPart(h * 1.1, h * 0.3, h * 1.06, 0.8).translate(0, h * 0.86, -h * 0.02),
          boxPart(h * 0.96, h * 0.17, h * 0.12, 1.08).translate(0, h * 0.79, h * 0.46),
          boxPart(h * 1.12, h * (long ? 1.15 : 0.66), h * 0.5, 0.96).translate(0, h * (long ? -0.24 : 0.26), -h * 0.3),
        ];
        if (long) {
          // Down both cheeks as well: from in front the back of it hardly shows.
          for (const side of [-1, 1]) locks.push(boxPart(h * 0.15, h * 1.15, h * 0.5, 0.9).translate(side * h * 0.53, -h * 0.24, h * 0.1));
        } else {
          // One lick on end, as a pillow leaves it, and a smaller. Three in a row were a crown.
          locks.push(
            boxPart(h * 0.3, h * 0.34, h * 0.3, 0.35).rotateZ(-0.75).translate(h * 0.2, h * 1.06, -h * 0.1),
            boxPart(h * 0.3, h * 0.2, h * 0.3, 0.5).rotateZ(-0.35).translate(-h * 0.08, h * 1.1, -h * 0.05),
          );
        }
        const bare = add(mergeGeometries(locks), crown, 0, 0, 0);
        bare.name = 'hair';
        this.headPivot.add(bare);
      } else {
        this.headPivot.add(hair, brim);
      }
      if (look.beard !== undefined) {
        this.headPivot.add(
          add(boxPart(headSize * 0.62, headSize * 0.5, headSize * 0.34, 1.35), solid(look.beard, 0.4), 0, -headSize * 0.24, headSize * 0.34),
        );
      }
      this.body.add(this.headPivot);

      if (kind === 'walker' && load === 'own') {
        // A tall pack, and a bedroll lashed across the top of it that stands
        // clear above the head.
        //
        // The pack alone was the previous answer and it did nothing, for two
        // reasons that only show up in a frame. It topped out level with the
        // head rather than above it, so it added width to the head instead of
        // height to the figure; and it sits behind the shoulders, while every
        // moment in the game that puts a traveller on screen has them turned
        // to face the bard — so the camera, which is behind the bard, was
        // looking at the one side of this figure the pack cannot be seen from.
        // A roll standing proud of the head reads from every side there is.
        const pack = add(boxPart(0.26, 0.5, 0.19, 0.9), carried, 0, hip + 0.14, -0.15);
        pack.rotation.x = -0.06;
        const roll = add(boxPart(0.36, 0.13, 0.15, 1), under, 0, hip + 0.72, -0.12);
        roll.rotation.z = 0.13;
        this.body.add(pack, roll);
      }

      if (kind === 'walker' && load !== 'none') {
        // A walking staff, and the point of it is that it is on ONE side.
        //
        // Measured before it existed: reduced to twenty pixels the walker is
        // twenty cells wide and forty-four tall, and its width per row runs
        // 9,9,9,9,9,10,10,11,11,12,12,12 — the same nine to twelve cells from
        // the boots to the shoulders, with a straight left edge at cell 4-6 on
        // thirty-eight of forty-four rows. That is a bar, and the pack and the
        // bedroll cannot fix it: both sit on the centreline, so the pack adds
        // depth the camera cannot see and the roll adds height, and neither
        // adds a side.
        //
        // A staff does, for twelve triangles. It stands outboard of the boots,
        // leans its head back in over the shoulder, and passes the hanging
        // hand on the way — so it reads as *held* rather than as a post the
        // figure happens to be standing next to, which is the failure the
        // elder's staff note already records from the other direction.
        //
        // Deliberately not a second vertical of the same height: it finishes
        // above the hat, so the top of the silhouette gains a notch on one
        // side as well as a bump at the hip.
        const staff = add(boxPart(0.038, 1.26, 0.038, 0.86), carried, 0.33, 0, 0.05);
        staff.rotation.z = 0.16;
        staff.rotation.x = -0.04;
        this.body.add(staff);
        // The hand that goes out to meet it is solved above, in `reach`.
      }

      if (kind === 'child' && load === 'own') {
        // A satchel slung across, hanging well outside the body box, and the
        // strap that explains it. This is the only part of the child that
        // leaves the silhouette, and it is deliberately too big for the
        // wearer: a bag the right size for a child is, at this distance, a
        // slightly wider hip.
        const satchel = add(boxPart(0.17, 0.15, 0.11, 0.92), carried, 0.155, hip - 0.02, 0.03);
        satchel.rotation.z = -0.1;
        // The strap runs *down* from the shoulder to the bag, which is not
        // what it did. `boxPart` grows along +Y from its origin, so a strap
        // placed at the shoulder and merely rolled stood forty centimetres
        // straight up out of it — clear over the top of the child's head and,
        // shot from the front, drawn as a diagonal plank across the face. It
        // has been in every encounter frame this project has taken, and it is
        // half of why these figures read as scarecrows.
        const strap = add(boxPart(0.04, 0.31, 0.025, 1), crown, 0.02, shoulder + 0.02, 0.05);
        strap.rotation.x = Math.PI;
        strap.rotation.z = -0.45;
        this.body.add(satchel, strap);
      }

      if (kind === 'pedlar' && load === 'own') {
        // The cart is the silhouette. It sits beside and slightly behind, so
        // the figure keeps its own outline and the two together read as a
        // wider, busier shape than anything else on the road.
        // A barrow, not a waggon. The first pass built a box 0.6 by 0.86 and
        // it read as a garden bench standing next to a man: bigger than the
        // person pushing it, and squarer. Two thirds of that, set low and
        // half a metre out, reads as luggage on wheels — which is the point,
        // because a pedlar without a load is just a man.
        const cart = new Group();
        cart.position.set(0.46, 0, -0.16);
        cart.add(add(boxPart(0.4, 0.3, 0.56, 1.14, 1), carried, 0, 0.24, 0));
        // The load: one bundle standing proud of the tray, so the cart has a
        // top edge that is not a straight line.
        if (look.bundle !== false) cart.add(add(boxPart(0.28, 0.17, 0.24, 0.86), cloth, 0, 0.53, -0.06));
        // Timber of its own, not his trousers (M225, run 639): a paler wood than the
        // tray for what is thin, and a dark tyre round it, so a wheel shows on any ground.
        const pole = solid(palette.carried, 0.4, 0.6, 'wood');
        const tyre = solid(CART_TYRE, 0.4, 0.6, 'wood');
        const pair = (geometry: BufferGeometry) =>
          mergeGeometries([-1, 1].map((side) => geometry.clone().translate(side * 0.25, 0, 0)));
        const axle = new Group();
        axle.name = 'axle';
        axle.position.set(0, CART_WHEEL_M, -0.04);
        axle.add(
          add(pair(tyreGeometry(CART_WHEEL_M, CART_WHEEL_M - 0.045, 0.05)), tyre, 0, 0, 0),
          add(pair(spokesGeometry(CART_WHEEL_M - 0.035)), pole, 0, 0, 0),
        );
        cart.add(axle);
        this.wheels = axle;
        // Two shafts and the cross grip between them, running forward out of
        // the tray to the pedlar's hand.
        //
        // One shaft was there before and it was tucked inside the cart's own
        // footprint, where it did nothing an outline could see. Handles are
        // the only part of a barrow that leaves the box the barrow is, and at
        // the size these figures occupy the outline is the object: a tray on
        // wheels beside a man is a crate, a tray on wheels with two poles
        // running forward to a grip is unmistakably being pulled.
        const shaftGeo = boxPart(0.04, 0.5, 0.04, 1);
        for (const side of [-1, 1]) {
          const shaft = add(shaftGeo, pole, side * 0.15, 0.38, 0.22);
          shaft.rotation.x = Math.PI / 2 - 0.22;
          cart.add(shaft);
        }
        cart.add(add(boxPart(0.34, 0.04, 0.045, 1), pole, 0, 0.49, 0.71));
        // The cart toes in toward its owner, which brings the grip to his hand
        // instead of leaving it pointing off into the field.
        cart.rotation.y = -0.26;
        this.body.add(cart);
        barrow = cart;
      }
    }

    this.propsUpdate =
      look.props?.({
        palette,
        body: this.body,
        head: this.headPivot,
        cart: barrow,
        solid: (color, surface = 'cloth', glow = 0) => solid(color, 0.4, 0.6, surface, glow),
        add: (parent, geometry, material, x, y, z) => {
          const mesh = add(geometry, material, x, y, z);
          parent.add(mesh);
          return mesh;
        },
      }) ?? null;

    this.group.add(this.body);
    this.baseLeanX = this.body.rotation.x;
    this.baseHeadY = this.headPivot.position.y;
  }

  /** Left for right, load and hand together, for whoever stands on the other side of a crowd (M164). */
  setMirrored(on: boolean): void {
    this.body.scale.x = on ? -1 : 1;
  }

  /** How far over the ground the top of the hat is, whatever else they carry. */
  get headTop(): number {
    this.group.updateWorldMatrix(true, true);
    return new Box3().setFromObject(this.headPivot).max.y - this.group.getWorldPosition(new Vector3()).y;
  }

  /** Face a heading, in the same convention the road uses. */
  setHeading(heading: number): void {
    this.group.rotation.y = heading;
  }

  /** 0 is minding their own business, 1 is watching the bard play. */
  setAttention(attention: number): void {
    this.attention = Math.min(1, Math.max(0, attention));
  }

  /**
   * Arms up and a hop, 0 to 1. Zero puts them straight back to listening, or
   * lets them down over half a second when `gently`, for somebody in view.
   */
  setCheer(cheer: number, gently = false): void {
    this.cheerTarget = Math.min(1, Math.max(0, cheer));
    if (this.cheerTarget === 0 && this.cheerShown > 0 && !gently) {
      this.cheerShown = 0;
      this.liftArms(0, 0);
    }
  }

  /** `metres` further along on their own feet. Call before `update`. */
  walk(metres: number): void {
    this.stride += (metres * Math.PI) / (this.hip * 1.7);
    this.rollCart(metres);
    this.legs.forEach((leg, i) => {
      // The leg is built up from the ground, so it is moved to turn about the hip.
      const swing = Math.sin(this.stride + i * Math.PI) * 0.46;
      leg.rotation.x = swing;
      leg.position.set(leg.position.x, this.hip * (1 - Math.cos(swing)), -this.hip * Math.sin(swing));
    });
  }

  /** Turns the cart's wheels, if there is a cart, for so many metres of road. */
  rollCart(metres: number): void {
    if (this.wheels) this.wheels.rotation.x += metres / CART_WHEEL_M;
  }

  /** Both hands free to clap with. */
  get handsFree(): boolean {
    return this.freeArms.length === 2;
  }

  /** Hands brought up in front, ready to clap, or let down again. */
  setClapping(clapping: boolean): void {
    this.clapTarget = clapping && this.handsFree ? 1 : 0;
  }

  /** Clapping of their own accord, at their own pace, once a tune is over. A full hand only nods. */
  setApplauding(applauding: boolean): void {
    this.applauding = applauding;
    this.setClapping(applauding);
  }

  /** The beat this person has just stamped, clapped or hummed. */
  onBeat(): void {
    this.beatShown = 1;
  }

  private liftArms(up: number, wave: number): void {
    // Palms apart between claps, together on one.
    const palms = 0.035 + 0.15 * (1 - this.beatShown);
    for (const free of this.freeArms) {
      const side = Math.sign(free.shoulder[0]);
      const ready = this.clapShown;
      const from = [
        free.rest[0] + (side * palms - free.rest[0]) * ready,
        free.rest[1] + (free.shoulder[1] - free.length * 0.5 - free.rest[1]) * ready,
        free.rest[2] + (free.shoulder[2] + free.length * 0.8 - free.rest[2]) * ready,
      ];
      const at = aimLimb(
        free.arm,
        free.shoulder,
        [
          from[0] + (free.up[0] + side * wave - from[0]) * up,
          from[1] + (free.up[1] - from[1]) * up,
          from[2] + (free.up[2] - from[2]) * up,
        ],
        free.length,
      );
      // A raised hand sits past the end of the sleeve, not below it.
      const above = at[1] > free.shoulder[1] ? 0.3 : 1;
      free.hand.position.set(at[0], at[1] - free.handDrop * above, at[2]);
    }
  }

  /**
   * Advance the idle.
   *
   * Deliberately tiny. Everything here is under two centimetres or two
   * degrees; the point is only that the figure is not a prop, and anything
   * larger starts competing with the bard for the eye.
   *
   * That budget is for somebody merely standing about, and it stays. The
   * terms multiplied by `attention` are exempt, and run 132 is where the
   * exemption was cashed in.
   *
   * The finding it answers was measured twice: during a busk the listeners
   * ARE placed facing the bard at `setAttention(1)`, and two blind panels
   * still read the crowd as "mannequins, none turned toward the bard".
   * Facing does not render on a box figure. Front and back share a
   * silhouette, the face marks are sub-pixel at five to eight metres, and
   * the attention head-tilt was 3.4 degrees — a number no frame can carry.
   * The only lever that survives at that size is *posture*: what the outline
   * is doing, and how it moves. So the attention-gated terms below are sized
   * to read as a shape, not as a detail.
   */
  update(dt: number): void {
    this.elapsed += dt;
    const t = this.elapsed + this.phase;
    const breathe = Math.sin(t * 1.1);
    this.propsUpdate?.(t);
    this.body.position.y = breathe * 0.008 + (1 - Math.cos(this.stride * 2)) * 0.012;
    if (this.cheerTarget === 0 && this.cheerShown > 0 && this.cheerShown < 0.02) this.setCheer(0);
    this.beatShown *= Math.exp(-dt * 9);
    if (this.applauding) {
      const every = 0.27 + (this.phase % 5) * 0.012;
      if (Math.floor(t / every) !== Math.floor((t - dt) / every)) this.beatShown = 1;
    }
    const moved = this.clapTarget - this.clapShown;
    this.clapShown += Math.sign(moved) * Math.min(Math.abs(moved), dt * 3);
    // Dips on their own beat. She is sitting down, so hers is all in the nod.
    if (this.kind !== 'elder') this.body.position.y -= this.beatShown * 0.022;
    if (this.cheerTarget === 0 && this.cheerShown === 0 && (this.clapShown > 0 || moved !== 0)) {
      this.liftArms(0, 0);
    }
    if (this.cheerTarget > 0 || this.cheerShown > 0) {
      // Ease in, each at their own moment, so a crowd is not a chorus line.
      this.cheerShown += (this.cheerTarget - this.cheerShown) * Math.min(1, dt * (5 + (this.phase % 3)));
      this.liftArms(this.cheerShown, Math.sin(t * 11) * 0.09);
      // The child jumps. The elder is sitting down, and stays there.
      const hop = this.kind === 'child' ? 0.13 : this.kind === 'elder' ? 0 : 0.045;
      this.body.position.y += Math.abs(Math.sin(t * 6.2)) * hop * this.cheerShown;
    }
    // The smile widens as the arms go up, and while clapping, and comes back after.
    this.gladShown += ((this.applauding ? 1 : 0) - this.gladShown) * Math.min(1, dt * 5);
    const smile = Math.max(this.cheerShown, this.gladShown);
    this.mouth.scale.set(1 + smile * 0.2, 1 + smile * 0.7, 1);
    /**
     * Leaning into the performance — the whole body, not the head.
     *
     * Six hundredths of a radian is three and a half degrees of forward tilt,
     * which on a figure a metre and a half tall moves the top of the hat
     * about nine centimetres: an outline change, visible before any part of
     * the figure is resolved, and the one posture cue that survives the
     * front/back ambiguity because a lean has a direction the silhouette can
     * show. The elder is already built hunched at 0.12 and this adds to it
     * rather than replacing it.
     *
     * The pivot needed checking and it is safe: `this.body`'s origin is at
     * the feet — the legs are `boxPart`s added at y 0 growing up, and the
     * elder's stone likewise — so this rotation tips the figure about the
     * ground plane rather than sinking it. What it does cost is the rear
     * bottom corner of each foot: at half a leg-depth (0.058) behind the
     * pivot, a 0.06 rotation drops it 3.4 mm below zero. That is a third of
     * the breath's own travel and well under a pixel at any distance these
     * are seen from, so no pivot compensation is bought for it.
     */
    this.body.rotation.x = this.baseLeanX + this.attention * 0.06;
    // Weight shifts between the feet on a much slower cycle than the breath,
    // so the two never line up into a single bounce.
    //
    // The second term only exists while somebody is listening, and it is
    // deliberately the largest thing this file does. A crowd standing
    // perfectly square while a bard plays is the reason these figures were
    // called rocks: a still frame has no way to tell a person who is not
    // moving from a stone that cannot. Rocking does not need to be big to
    // read — it needs to be *off vertical*, and four degrees is enough for
    // that while staying under the two-degree-per-figure budget the rest of
    // this idle keeps for anyone merely standing about.
    //
    // Raised from 0.038 to 0.055 in run 132 — three degrees of extra roll,
    // and only for a listener. The standing-about term beside it (0.035) is
    // untouched, which is the point: the two now differ by enough that a
    // listening figure and a loitering one are telling apart by their motion
    // alone, which is the only channel left once the panels established that
    // facing itself does not render at this size.
    this.body.rotation.z =
      Math.sin(t * 0.37) * 0.035 + Math.sin(t * 0.93 + this.phase) * 0.055 * this.attention;
    this.headPivot.rotation.y = Math.sin(t * 0.29 + 1.3) * 0.14 * (1 - this.attention * 0.7);
    /**
     * A head bob, one centimetre, and it exists because the arms cannot move.
     *
     * The gesture that would say "listening" loudest is the arms, and they
     * are solved statically in the constructor by `aimLimb` against fixed
     * props — there is no rig to animate and building one for six seconds of
     * screen time is the wrong trade. A vertical head bob is the cheapest
     * honest substitute: it breaks the head away from the shoulder line, so
     * the top of the silhouette moves independently of the body under it,
     * which is the one thing a stack of boxes never does.
     *
     * Deliberately off the breath. The breath runs at 1.1 and lifts the whole
     * body; this runs at 0.61 with its own phase offset, so the head and the
     * chest are never at the top of their travel together — in step they
     * would just have made the breath bigger.
     */
    this.headPivot.position.y =
      this.baseHeadY + Math.sin(t * 0.61 + 2.1) * 0.010 * this.attention;
    // A nod, on a slower cycle than the rock so the two do not lock into one
    // bob. Only `beatShown` is on the beat, and only for somebody who is heard on
    // it (run 471): a sound with nobody seen making it belongs to nobody.
    //
    // The first term is the head-UP tilt of a person attending to something,
    // and run 132 took it from 0.06 to 0.22 — 3.4 degrees to 12.6. The old
    // value was chosen against the standing-about budget it does not belong
    // to, and 3.4 degrees on a head 20 cm tall moves its top face by a single
    // centimetre: measurably present, visually absent, which is exactly what
    // two blind panels reported. At 12.6 the chin clears the brim's shade and
    // the head reads as *lifted*, which is a posture rather than a detail.
    // The two additive sway terms are unchanged.
    this.headPivot.rotation.x =
      -this.attention * 0.22 +
      Math.sin(t * 0.83) * 0.012 +
      Math.sin(t * 1.37 + this.phase * 0.6) * 0.05 * this.attention +
      this.beatShown * 0.16;
  }

  dispose(): void {
    for (const material of this.materials) material.dispose();
    this.materials.length = 0;
    this.group.traverse((child) => {
      if (child instanceof Mesh) child.geometry.dispose();
    });
  }
}
