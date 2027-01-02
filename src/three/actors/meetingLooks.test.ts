import { describe, expect, it } from 'vitest';
import { Box3, Mesh, Vector3, type ShaderMaterial } from 'three';
import { MEETING_CAST, type CastPart } from '../../core/meetingCast';
import { createPainterlyGlobals } from '../painterly';
import { Cat, CAT_WALL_M } from './SmallCreatures';
import { LOOKS, PASSERS, buildPart } from './meetingLooks';
import { BUSK_LOOKS } from './buskLooks';
import { PALETTES, TRAVELLER_KINDS } from './Traveller';

const parts = Object.keys(LOOKS) as CastPart[];
const built = (part: CastPart) => {
  const p = buildPart(createPainterlyGlobals(), part, 7);
  p.update(0);
  p.group.updateMatrixWorld(true);
  return p;
};

describe('the people met on the road (M38)', () => {
  for (const part of parts) {
    it(`${part}: whole, on the ground, a person's height, and still small enough to stand in the shot`, () => {
      const p = built(part);
      const box = new Box3().setFromObject(p.group);
      const size = box.getSize(new Vector3());
      for (const v of [...box.min.toArray(), ...box.max.toArray()]) expect(Number.isFinite(v)).toBe(true);
      expect(Math.abs(box.min.y)).toBeLessThan(0.08);
      expect(size.y).toBeGreaterThan(0.7);
      expect(size.y).toBeLessThan(2);
      expect(size.x).toBeLessThan(1.9);
      p.dispose();
    });
  }

  it('looks glad: every mouth turns up at the corners, further on a cheer, and settles again (M41)', () => {
    let mouths = 0;
    for (const part of parts) {
      const p = built(part);
      const found: Mesh[] = [];
      p.group.traverse((o) => { if (o instanceof Mesh && o.name === 'mouth') found.push(o); });
      expect(found.length, part).toBe(1);
      mouths++;
      const [mouth] = found;
      // How far the corners stand above the middle, as worn.
      const smile = () => {
        const at = mouth.geometry.getAttribute('position');
        let corner = -Infinity;
        let middle = -Infinity;
        for (let i = 0; i < at.count; i++) {
          if (Math.abs(at.getX(i)) < 1e-6) middle = Math.max(middle, at.getY(i));
          corner = Math.max(corner, at.getY(i));
        }
        return (corner - middle) * mouth.scale.y;
      };
      const calm = smile();
      expect(calm, part).toBeGreaterThan(0.005);
      p.setCheer(1);
      for (let i = 0; i < 60; i++) p.update(1 / 30);
      expect(smile(), part).toBeGreaterThan(calm * 1.5);
      p.setCheer(0, true);
      for (let i = 0; i < 120; i++) p.update(1 / 30);
      expect(smile(), part).toBeCloseTo(calm, 6);
      p.dispose();
    }
    expect(mouths).toBeGreaterThan(4);
  });

  it('keeps a seated listener\'s head on their neck while they look up (M41)', () => {
    const p = built('fiddler');
    p.setAttention(1);
    const find = (name: string) => {
      let found: Mesh | undefined;
      p.group.traverse((o) => { if (o instanceof Mesh && o.name === name) found = o; });
      return found!.getWorldPosition(new Vector3());
    };
    for (let i = 0; i < 300; i++) {
      p.update(1 / 30);
      p.group.updateMatrixWorld(true);
      const head = find('head');
      const neck = find('neck');
      expect(Math.hypot(head.x - neck.x, head.z - neck.z)).toBeLessThan(0.05);
    }
    p.dispose();
  });

  it('puts light on the side the camera sees, most on the face (M39)', () => {
    for (const part of parts) {
      const p = built(part);
      let face = 0;
      let least = Infinity;
      let eyes = 0;
      p.group.traverse((o) => {
        if (!(o instanceof Mesh)) return;
        const fill = (o.material as ShaderMaterial).uniforms.uFill.value as number;
        face = Math.max(face, fill);
        least = Math.min(least, fill);
        if (o.name === 'eye' || o.name === 'mouth') eyes++;
      });
      expect(least).toBeGreaterThan(0);
      expect(face).toBeGreaterThan(least);
      // What `who-is-met.mjs` finds a face by.
      expect(eyes).toBe(3);
      p.dispose();
    }
  });

  it('dresses no two of them alike', () => {
    const cloth = parts.map((p) => `${LOOKS[p].kind}/${LOOKS[p].look.palette?.cloth ?? 'own'}`);
    expect(new Set(cloth).size).toBe(parts.length);
  });

  describe('their clothes (M148)', () => {
    /** Of 255. Under this, in the shade they are always seen from, cloth is black. */
    const CLOTH_LIGHT = 130;
    const UNDER_LIGHT = 95;
    const rgb = (hex: number) => [(hex >> 16) & 0xff, (hex >> 8) & 0xff, hex & 0xff];
    const light = (hex: number) => {
      const [r, g, b] = rgb(hex);
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const worn = [
      ...Object.values(PALETTES),
      ...parts.map((p) => ({ ...PALETTES[LOOKS[p].kind], ...LOOKS[p].look.palette })),
      ...PASSERS.map((p) => ({ ...PALETTES[p.kind], ...p.look.palette })),
      ...BUSK_LOOKS.flatMap((looks) => TRAVELLER_KINDS.map((kind) => ({ ...PALETTES[kind], ...looks[kind].palette }))),
    ];

    it('are light enough to have a colour in the shade, over something darker', () => {
      for (const w of worn) {
        expect(light(w.cloth), w.cloth.toString(16)).toBeGreaterThan(CLOTH_LIGHT);
        expect(light(w.under), w.under.toString(16)).toBeGreaterThan(UNDER_LIGHT);
        expect(light(w.under)).toBeLessThan(light(w.cloth) - 15);
      }
    });

    it('leave red and orange to the bard', () => {
      for (const { cloth } of worn) {
        const [r, g] = rgb(cloth);
        expect(r / g, cloth.toString(16)).toBeLessThan(1.3);
      }
    });

    it('tell the four at a busk apart by colour as well as shape', () => {
      for (const looks of BUSK_LOOKS) {
        const cloths = TRAVELLER_KINDS.map((kind) => rgb(looks[kind].palette?.cloth ?? PALETTES[kind].cloth));
        cloths.forEach((a, i) => cloths.slice(i + 1).forEach((b) => {
          expect(Math.hypot(...a.map((v, k) => v - b[k]))).toBeGreaterThan(40);
        }));
      }
    });
  });

  it('gives every woman stood up a skirt and a scarf, and no man a scarf', () => {
    for (const part of ['lamplighter', 'washer', 'otherWasher', 'pilgrimWoman'] as const) {
      expect(LOOKS[part].look.skirt && LOOKS[part].look.head === 'scarf').toBe(true);
    }
    for (const part of ['tinker', 'baker', 'burner', 'bargeman', 'pilgrim', 'post'] as const) {
      expect(LOOKS[part].look.head).not.toBe('scarf');
    }
  });

  it('dresses whoever was sent to bed for bed: a gown, and nothing on the head but hair (M230)', () => {
    for (const { part } of MEETING_CAST['upstairs-window']!) {
      const { look } = LOOKS[part];
      expect(look.gown, part).toBe(true);
      expect(look.skirt, part).toBeUndefined();
      const p = built(part);
      const hair = p.group.getObjectByName('hair')!;
      expect(hair, part).toBeDefined();
      // No brim: nothing on the head reaches far past the ears, and the hair is the top of them.
      const wide = new Box3().setFromObject(hair.parent!).getSize(new Vector3()).x;
      expect(wide, part).toBeLessThan(0.35); // a brim is 0.44
      p.dispose();
    }
  });

  it('keeps the biggest company cheap to draw', () => {
    for (const cast of Object.values(MEETING_CAST)) {
      let meshes = 0;
      for (const { part } of cast) built(part).group.traverse((o) => void (o instanceof Mesh && meshes++));
      expect(meshes).toBeLessThanOrEqual(75);
    }
  });

  it('swings the pans, and nothing on anybody else flies apart', () => {
    for (const part of parts) {
      const p = built(part);
      for (let i = 0; i < 300; i++) p.update(0.1);
      p.group.updateMatrixWorld(true);
      const size = new Box3().setFromObject(p.group).getSize(new Vector3());
      expect(size.y).toBeLessThan(2.1);
    }
  });
});

describe('the wall cat', () => {
  it('sits up on its wall, clear of the grass', () => {
    const cat = new Cat(createPainterlyGlobals(), 3);
    const box = new Box3().setFromObject(cat.group);
    expect(box.min.y).toBeCloseTo(0);
    expect(box.max.y).toBeGreaterThan(CAT_WALL_M + 0.4);
    expect(CAT_WALL_M).toBeGreaterThanOrEqual(0.5);
  });
});
