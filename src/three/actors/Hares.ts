/**
 * The hares' meeting (task 320): "Nine hares sit in a field in a rough
 * circle. They do not scatter, and they do not explain."
 *
 * One staged creature that is nine figures: the circle IS the identity, so
 * the group is the circle and RoadStage stands it like any single animal
 * (its centre where the animal would be). Each hare is a seated loaf with
 * the one mark that reads hare and not rabbit or cat at forty pixels: two
 * LONG ears held straight up, dark-tipped. They face the middle of the
 * circle, so from any camera some show backs, some faces, and the ring
 * reads as a gathering rather than nine animals that happen to be there.
 *
 * The circle is rough on purpose — radius and spacing jittered per hare
 * off the road's seed — because a perfect ring reads as a prop.
 *
 * Life: almost none ("they do not explain"). Each hare flicks an ear now
 * and then, on its own clock, so the field is alive without anything
 * happening. They do not leave either: RoadStage leaves the circle sat
 * where it was and walks the bard away from it ("they do not scatter").
 *
 * The nine share one set of geometries and materials: the meeting costs
 * one hare's worth of GPU state, not nine.
 */

import { Group, Mesh, type BufferGeometry, type ShaderMaterial } from 'three';
import type { PainterlyGlobals } from '../painterly';
import { boxPart } from './Bard';
import { Heard, solidFactory } from './creatureParts';
import type { StagedCreature } from './SmallCreatures';
import { mulberry32 } from '../../core/rng';
import { mergeGeometries } from '../world/geometry';

export const HARE_COUNT = 9;
/** The ring's mean radius, metres. Wide enough to read as a ring at 6 m. */
export const HARE_RING_RADIUS = 1.1;

interface HareFigure {
  readonly ear: Group;
  readonly period: number;
  readonly phase: number;
}

export class Hares implements StagedCreature {
  readonly group = new Group();
  readonly heard = new Heard();
  private readonly hares: HareFigure[] = [];
  private readonly materials: ShaderMaterial[] = [];
  private readonly geometries: BufferGeometry[] = [];
  private elapsed = 0;

  constructor(globals: PainterlyGlobals, seed = 0) {
    this.group.name = 'hares';
    const solid = solidFactory(globals, this.materials);
    // Tawny grey-brown: a field animal, quiet-valued like the fox, cooler.
    const coat = solid(0x8a7258, 0.45);
    const pale = solid(0xb8a68e, 0.55, 0.7);
    const dark = solid(0x2e2620, 0.3);
    const geo = (g: BufferGeometry) => {
      this.geometries.push(g);
      return g;
    };
    // Seated hare facing +z: a haunch loaf, a raised chest, a small head.
    // A narrow chest under a head as wide, and ears longer than the head
    // (run 518: all of one width, each was a stack of boxes). One mesh a
    // colour and hare: nine of everything is a lot to ask of a phone.
    const at = (g: BufferGeometry, x: number, y: number, z: number, tiltX = 0, tiltZ = 0) =>
      g.rotateX(tiltX).rotateZ(tiltZ).translate(x, y, z);
    const joined = (parts: BufferGeometry[]) => geo(mergeGeometries(parts));
    const body = joined([
      at(boxPart(0.19, 0.17, 0.25, 0.62), 0, 0, -0.03),
      at(boxPart(0.11, 0.2, 0.11, 0.62), 0, 0.1, 0.07, -0.2),
      at(boxPart(0.105, 0.1, 0.13, 0.78), 0, 0.27, 0.11),
    ]);
    const pales = joined([
      at(boxPart(0.065, 0.13, 0.02, 0.8), 0, 0.12, 0.128, -0.2),
      at(boxPart(0.06, 0.045, 0.03, 0.85), 0, 0.275, 0.18),
      at(boxPart(0.085, 0.085, 0.05, 0.7), 0, 0.06, -0.17),
    ]);
    const eyes = joined([-1, 1].map((side) => at(boxPart(0.012, 0.026, 0.026, 0.9), side * 0.05, 0.315, 0.12)));
    // The pair on one pivot, so that a flick moves them together.
    const earPair = joined([-1, 1].map((side) => at(boxPart(0.045, 0.175, 0.022, 0.55), side * 0.022, 0, 0, 0, side * -0.12)));
    const tips = joined([-1, 1].map((side) => at(boxPart(0.032, 0.045, 0.026, 0.4), side * 0.04, 0.15, 0, 0, side * -0.12)));

    const rand = mulberry32(seed ^ 0x4a7e5);
    const step = (Math.PI * 2) / HARE_COUNT;
    for (let i = 0; i < HARE_COUNT; i++) {
      const angle = i * step + (rand() - 0.5) * step * 0.5;
      const r = HARE_RING_RADIUS * (0.85 + rand() * 0.3);
      const hare = new Group();
      hare.position.set(Math.sin(angle) * r, 0, Math.cos(angle) * r);
      // Facing the middle, give or take: nobody in a real circle is square.
      hare.rotation.y = angle + Math.PI + (rand() - 0.5) * 0.5;
      const scale = 0.9 + rand() * 0.2;
      hare.scale.setScalar(scale);
      const add = (g: BufferGeometry, m: ShaderMaterial, parent: Group) => {
        const mesh = new Mesh(g, m);
        mesh.castShadow = true;
        parent.add(mesh);
      };
      add(body, coat, hare);
      add(pales, pale, hare);
      add(eyes, dark, hare);
      const ears = new Group();
      ears.position.set(0, 0.35, 0.08);
      add(earPair, coat, ears);
      add(tips, dark, ears);
      ears.rotation.x = -0.15;
      hare.add(ears);
      this.group.add(hare);
      this.hares.push({ ear: ears, period: 5 + rand() * 6, phase: rand() * 11 });
    }
  }

  setHeading(heading: number): void {
    this.group.rotation.y = heading;
  }

  update(dt: number): void {
    this.elapsed += dt;
    this.heard.update(dt);
    // Every other hare hears one note, the rest the next.
    this.hares.forEach((hare, i) => {
      // An ear-flick: a quick tilt back and return, once per period, the
      // only motion any of them makes.
      const cycle = ((this.elapsed + hare.phase) / hare.period) % 1;
      const flick = cycle < 0.06 ? Math.sin((cycle / 0.06) * Math.PI) : 0;
      const heard = (i % 2 === 0) === this.heard.side > 0 ? this.heard.shown : 0;
      hare.ear.rotation.x = -0.15 - Math.max(flick, heard) * 0.45;
    });
  }

  dispose(): void {
    for (const material of this.materials) material.dispose();
    for (const geometry of this.geometries) geometry.dispose();
    this.materials.length = 0;
    this.geometries.length = 0;
  }
}
