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
import { createPainterlyMaterial, type PainterlyGlobals } from '../painterly';
import { boxPart } from './Bard';
import type { StagedCreature } from './SmallCreatures';
import { mulberry32 } from '../../core/rng';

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
  private readonly hares: HareFigure[] = [];
  private readonly materials: ShaderMaterial[] = [];
  private readonly geometries: BufferGeometry[] = [];
  private elapsed = 0;

  constructor(globals: PainterlyGlobals, seed = 0) {
    this.group.name = 'hares';
    const solid = (color: number, rim: number, shadowDepth = 0.6) => {
      const material = createPainterlyMaterial(globals, {
        color,
        colorVariant: 0xf0e0cc,
        grain: 0.3,
        grainScale: 1.8,
        rim,
        rimPower: 2.1,
        bandSoftness: 0.09,
        surface: 'skin',
        detailSpace: 'local',
        flatShading: true,
        swayAttribute: false,
        sway: 0,
        shadowDepth,
      });
      this.materials.push(material);
      return material;
    };
    // Tawny grey-brown: a field animal, quiet-valued like the fox, cooler.
    const coat = solid(0x8a7258, 0.45);
    const pale = solid(0xb8a68e, 0.55, 0.7);
    const dark = solid(0x2e2620, 0.3);
    const geo = (g: BufferGeometry) => {
      this.geometries.push(g);
      return g;
    };
    // Seated hare facing +z: a haunch loaf, a raised chest, a small head.
    const haunch = geo(boxPart(0.17, 0.17, 0.26, 0.75));
    const chest = geo(boxPart(0.12, 0.2, 0.12, 0.8));
    const head = geo(boxPart(0.09, 0.09, 0.12, 0.8));
    const ear = geo(boxPart(0.035, 0.17, 0.02, 0.6));
    const tip = geo(boxPart(0.026, 0.04, 0.018, 0.5));
    const scut = geo(boxPart(0.06, 0.06, 0.04, 0.7));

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
      const add = (g: BufferGeometry, m: ShaderMaterial, x: number, y: number, z: number, parent: Group = hare) => {
        const mesh = new Mesh(g, m);
        mesh.position.set(x, y, z);
        mesh.castShadow = true;
        parent.add(mesh);
        return mesh;
      };
      add(haunch, coat, 0, 0, -0.03);
      const c = add(chest, coat, 0, 0.1, 0.07);
      c.rotation.x = -0.2;
      add(head, coat, 0, 0.27, 0.11);
      add(scut, pale, 0, 0.06, -0.17);
      // Ears on one pivot so a flick moves the pair together.
      const ears = new Group();
      ears.position.set(0, 0.34, 0.08);
      const left = add(ear, coat, -0.022, 0, 0, ears);
      left.rotation.z = 0.12;
      const right = add(ear, coat, 0.022, 0, 0, ears);
      right.rotation.z = -0.12;
      add(tip, dark, -0.04, 0.155, 0, ears).rotation.z = 0.12;
      add(tip, dark, 0.04, 0.155, 0, ears).rotation.z = -0.12;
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
    for (const hare of this.hares) {
      // An ear-flick: a quick tilt back and return, once per period, the
      // only motion any of them makes.
      const cycle = ((this.elapsed + hare.phase) / hare.period) % 1;
      const flick = cycle < 0.06 ? Math.sin((cycle / 0.06) * Math.PI) : 0;
      hare.ear.rotation.x = -0.15 - flick * 0.45;
    }
  }

  dispose(): void {
    for (const material of this.materials) material.dispose();
    for (const geometry of this.geometries) geometry.dispose();
    this.materials.length = 0;
    this.geometries.length = 0;
  }
}
