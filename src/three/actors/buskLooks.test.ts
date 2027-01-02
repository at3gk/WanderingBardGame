import { describe, expect, it } from 'vitest';
import { Box3, Mesh, Vector3 } from 'three';
import { BUSK_COMPANIES, CALLED, buskCompanyOf } from '../../core/buskCompany';
import { createPainterlyGlobals } from '../painterly';
import { BUSK_LOOKS, buildBuskCompany } from './buskLooks';
import { LOOKS } from './meetingLooks';
import { CART_WHEEL_M, PALETTES, TRAVELLER_KINDS, tyreGeometry, type TravellerLook } from './Traveller';

const company = (fires: number) => buildBuskCompany(createPainterlyGlobals(), fires, 7);

describe('who stops at a busk (M180)', () => {
  it('is nobody who was there on the last three roads, and on the first road the four as built', () => {
    expect(BUSK_LOOKS.length).toBe(BUSK_COMPANIES);
    expect(CALLED.length).toBe(BUSK_COMPANIES);
    expect(BUSK_LOOKS[buskCompanyOf(0)]).toEqual({ walker: {}, elder: {}, child: {}, pedlar: {} });
    for (let fires = 0; fires < 30; fires++) {
      for (let back = 1; back < BUSK_COMPANIES; back++) expect(buskCompanyOf(fires + back)).not.toBe(buskCompanyOf(fires));
    }
    expect(buskCompanyOf(Number.NaN)).toBe(0);
    for (const kind of TRAVELLER_KINDS) {
      const cloth = BUSK_LOOKS.map((looks) => looks[kind].palette?.cloth ?? PALETTES[kind].cloth);
      expect(new Set(cloth).size, kind).toBe(BUSK_COMPANIES);
    }
  });

  it('has nobody who looks like somebody met on the road: another outline, or other cloth (M229)', () => {
    const rgb = (hex: number) => [(hex >> 16) & 0xff, (hex >> 8) & 0xff, hex & 0xff];
    const outline = (look: TravellerLook) => [look.skirt ?? false, look.head ?? 'own', look.beard !== undefined].join();
    for (const looks of BUSK_LOOKS) {
      for (const [part, met] of Object.entries(LOOKS)) {
        const here = looks[met.kind];
        if (outline(here) !== outline(met.look)) continue;
        const [a, b] = [here, met.look].map((look) => rgb(look.palette?.cloth ?? PALETTES[met.kind].cloth));
        const name = `${part} and the ${met.kind} in ${(here.palette?.cloth ?? PALETTES[met.kind].cloth).toString(16)}`;
        expect(Math.hypot(...a.map((v, i) => v - b[i])), name).toBeGreaterThan(45);
      }
    }
  });

  it('is one of each kind, on the ground, no wider than a place at a busk, and no dearer to draw than a big meeting', () => {
    for (let fires = 0; fires < BUSK_COMPANIES; fires++) {
      const people = company(fires);
      expect(people.map((p) => p.kind)).toEqual(TRAVELLER_KINDS);
      let meshes = 0;
      for (const p of people) {
        for (let i = 0; i < 200; i++) p.update(0.1);
        p.group.updateMatrixWorld(true);
        const box = new Box3().setFromObject(p.group);
        const size = box.getSize(new Vector3());
        expect(Math.abs(box.min.y), `${fires} ${p.kind}`).toBeLessThan(0.08);
        expect(size.y).toBeLessThan(2);
        expect(size.x).toBeLessThan(1.3);
        p.group.traverse((o) => void (o instanceof Mesh && meshes++));
        p.dispose();
      }
      expect(meshes, `${fires}`).toBeLessThanOrEqual(110);
    }
  });

  it('can clap: only the walker has a hand full', () => {
    for (let fires = 0; fires < BUSK_COMPANIES; fires++) {
      for (const p of company(fires)) expect(p.handsFree, `${fires} ${p.kind}`).toBe(p.kind !== 'walker');
    }
  });

  it('calls somebody by two words at most, and always the old woman and the pedlar', () => {
    for (const called of CALLED) {
      for (const name of Object.values(called)) expect(name.split(' ').length).toBeLessThanOrEqual(2);
      expect(called.elder ?? called.pedlar).toBeUndefined();
    }
  });

  it('brings a cart on two wheels that stand on the ground and turn as it goes (M225)', () => {
    for (let fires = 0; fires < BUSK_COMPANIES; fires++) {
      const pedlar = company(fires).find((p) => p.kind === 'pedlar')!;
      const axle = pedlar.group.getObjectByName('axle')!;
      expect(axle.position.y).toBeCloseTo(CART_WHEEL_M);
      expect(new Box3().setFromObject(axle).min.y, `${fires}`).toBeGreaterThan(-0.02);
      pedlar.rollCart(CART_WHEEL_M * Math.PI);
      expect(axle.rotation.x).toBeCloseTo(Math.PI);
      pedlar.walk(1);
      expect(axle.rotation.x).toBeGreaterThan(Math.PI + 1);
    }
  });

  it('seats her with two shoes on the ground, out from under her skirt, however she leans (M226)', () => {
    for (let fires = 0; fires < BUSK_COMPANIES; fires++) {
      const elder = company(fires).find((p) => p.kind === 'elder')!;
      elder.setAttention(1);
      for (let i = 0; i < 100; i++) {
        elder.update(0.1);
        elder.group.updateMatrixWorld(true);
        const shoes = new Box3().setFromObject(elder.group.getObjectByName('shoes')!);
        const knees = new Box3().setFromObject(elder.group.getObjectByName('knees')!, true);
        expect(shoes.min.y).toBeCloseTo(0);
        expect(knees.min.y, `${fires}`).toBeGreaterThan(0);
        expect(shoes.max.z - knees.max.z).toBeGreaterThan(0.03);
      }
    }
  });

  it('gives nobody a head, hair and shawl of one colour (M231)', () => {
    const rgb = (hex: number) => [(hex >> 16) & 0xff, (hex >> 8) & 0xff, hex & 0xff];
    for (const looks of BUSK_LOOKS) {
      const p = { ...PALETTES.elder, ...looks.elder.palette };
      const far = (a: number, b: number) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
      // A hood all but the colour of skin is no hood.
      if (!looks.elder.head) expect(far(p.crown, p.skin), p.cloth.toString(16)).toBeGreaterThan(45);
      expect(far(p.crown, p.cloth), p.cloth.toString(16)).toBeGreaterThan(30);
    }
  });

  it('stands everybody in two shoes that step with the legs (M231)', () => {
    for (let fires = 0; fires < BUSK_COMPANIES; fires++) {
      for (const p of company(fires).filter((q) => q.kind !== 'elder')) {
        const shoes: Mesh[] = [];
        p.group.traverse((o) => void (o.name === 'shoe' && shoes.push(o as Mesh)));
        expect(shoes.length).toBe(2);
        const ahead = () => {
          p.group.updateMatrixWorld(true);
          const [a, b] = shoes.map((shoe) => new Box3().setFromObject(shoe).getCenter(new Vector3()).z);
          return Math.abs(a - b);
        };
        expect(ahead()).toBeLessThan(0.01);
        p.walk(0.15);
        expect(ahead()).toBeGreaterThan(0.05);
      }
    }
  });

  it('has a tyre that faces out all round, and in at the spokes', () => {
    const { position, normal } = tyreGeometry(0.2, 0.15, 0.05).attributes;
    for (let i = 0; i < position.count; i += 3) {
      const [n, a] = [new Vector3().fromBufferAttribute(normal, i), new Vector3()];
      for (let k = 0; k < 3; k++) a.add(new Vector3().fromBufferAttribute(position, i + k).divideScalar(3));
      const r = Math.hypot(a.y, a.z);
      if (Math.abs(n.x) > 0.5) expect(Math.sign(n.x)).toBe(Math.sign(a.x));
      else expect(Math.sign(n.y * a.y + n.z * a.z)).toBe(r > 0.175 ? 1 : -1);
    }
  });
});
