import { describe, expect, it } from 'vitest';
import { Box3, Mesh, Vector3 } from 'three';
import { BUSK_COMPANIES, CALLED, buskCompanyOf } from '../../core/buskCompany';
import { createPainterlyGlobals } from '../painterly';
import { BUSK_LOOKS, buildBuskCompany } from './buskLooks';
import { PALETTES, TRAVELLER_KINDS } from './Traveller';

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
});
