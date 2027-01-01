import { BufferAttribute, BufferGeometry, FrontSide, type Mesh, type ShaderMaterial } from 'three';
import { describe, expect, it } from 'vitest';
import { Bard, twoSided } from '../actors/Bard';
import { Sky } from '../sky';
import { createPainterlyGlobals, createPainterlyMaterial } from '../painterly';
import { buildDetailLayer, DETAIL_SIZE, DetailMaker } from './detailMaps';
import { isCameraCut, JITTER_PHASES, jitterAt, POST_BY_TIER, shutterFraction, SHUTTER_S } from './postSettings';
import { DETAIL_LAYERS, matterId, SURFACE_NAMES, SURFACES, type SurfaceName } from './surfaces';
import { generateRoad } from '../../core/road';
import { bridgeAt, bridgeGeometry } from '../world/bridge';
import { buskPitchGeometry, fallenLogGeometry, grassTuftGeometry, shrubGeometry, treeGeometry, waysideCairnGeometry } from '../world/geometry';

describe('surfaces', () => {
  it('keeps every material inside physical bounds', () => {
    for (const [name, s] of Object.entries(SURFACES)) {
      expect(s.roughness, name).toBeGreaterThan(0.04);
      expect(s.roughness, name).toBeLessThanOrEqual(1);
      expect([0, 1], name).toContain(s.metalness);
      // Real dielectrics reflect 2-5% head on.
      expect(s.f0, name).toBeLessThanOrEqual(0.05);
    }
  });

  it('reaches the material it is named on', () => {
    const globals = createPainterlyGlobals();
    for (const surface of Object.keys(SURFACES) as SurfaceName[]) {
      const m = createPainterlyMaterial(globals, { surface });
      expect(m.uniforms.uRoughness.value).toBe(SURFACES[surface].roughness);
      expect(DETAIL_LAYERS[m.uniforms.uDetailLayer.value]).toBe(SURFACES[surface].detail);
      // One capture lights everything: the uniform is shared, not copied.
      expect(m.uniforms.uEnvMap).toBe(globals.uEnvMap);
      expect('PAINTERLY_WATER' in m.defines!).toBe(surface === 'water');
      m.dispose();
    }
  });
});

describe('meshes merged from several materials', () => {
  const madeOf = (geometry: { attributes: Record<string, { array: ArrayLike<number> }> }) =>
    new Set(Array.from(geometry.attributes.aMatter.array, (id) => SURFACE_NAMES[id - 1] ?? 'own'));
  const tree = { trunkColor: 0x664422, canopyColor: 0x448844 };

  it('gives each part its own surface', () => {
    expect(madeOf(treeGeometry('conifer', tree) as never)).toEqual(new Set(['bark', 'canopy']));
    expect(madeOf(treeGeometry('broadleaf', tree) as never)).toEqual(new Set(['bark', 'canopy']));
    expect(madeOf(treeGeometry('willow', tree) as never)).toEqual(new Set(['bark', 'canopy', 'frond']));
    expect(madeOf(shrubGeometry() as never)).toEqual(new Set(['canopy']));
    expect(madeOf(fallenLogGeometry() as never)).toEqual(new Set(['felled', 'wood']));
    expect(madeOf(waysideCairnGeometry({ stone: 1, roof: 2 }) as never)).toEqual(new Set(['stone']));
    const pitch = buskPitchGeometry({ timber: 1, iron: 2, cloth: 3 } as never);
    expect(madeOf(pitch as never)).toEqual(new Set(['wood', 'iron', 'cloth']));
    // Unlabelled plants still carry the attribute, and keep the material's own.
    expect(madeOf(grassTuftGeometry() as never)).toEqual(new Set(['own']));
  });

  it('never mixes two surfaces in one face', () => {
    const id = treeGeometry('willow', tree).attributes.aMatter.array;
    for (let i = 0; i < id.length; i += 3) expect(id[i] === id[i + 1] && id[i] === id[i + 2]).toBe(true);
  });

  it('runs the grain the long way of whatever lies down (M224)', () => {
    const lying: [SurfaceName, SurfaceName, 'x' | 'z'][] = [['plank', 'wood', 'x'], ['rail', 'wood', 'z'], ['felled', 'bark', 'x']];
    for (const [name, upright, lies] of lying) expect(SURFACES[name]).toEqual({ ...SURFACES[upright], lies });
    const { defines } = createPainterlyMaterial(createPainterlyGlobals(), { matterAttribute: true });
    const turned = [...String(defines.MATTER_LOOKUP).matchAll(/matterId == (\d+)\) \{[^}]*lies = (\d);/g)].map((m) => [Number(m[1]), Number(m[2])]);
    expect(turned).toEqual(lying.map(([name, , lies]) => [matterId(name), lies === 'x' ? 1 : 2]));
    // Every board of the bridge is longest across the lane, and every rail along it.
    const road = Array.from({ length: 40 }, (_, i) => generateRoad(i * 7919 + 3, '2026-12-29')).find((r) => bridgeAt(r) !== null)!;
    const { position, aMatter } = bridgeGeometry(road, bridgeAt(road)!).attributes;
    const seen = new Map<number, [number, number]>();
    for (let i = 0; i < position.count; i += 3) {
      const span = (at: (i: number) => number) => Math.max(at(i), at(i + 1), at(i + 2)) - Math.min(at(i), at(i + 1), at(i + 2));
      const was = seen.get(aMatter.getX(i)) ?? [0, 0];
      seen.set(aMatter.getX(i), [Math.max(was[0], span((j) => position.getX(j))), Math.max(was[1], span((j) => position.getZ(j)))]);
    }
    const [plank, rail] = [seen.get(matterId('plank'))!, seen.get(matterId('rail'))!];
    expect(plank[0]).toBeGreaterThan(plank[1] * 2);
    expect(rail[1]).toBeGreaterThan(rail[0] * 2);
  });

  it('hands the shader the whole table in matterId order', () => {
    const m = createPainterlyMaterial(createPainterlyGlobals(), { surface: 'stone', matterAttribute: true });
    const lookup = String(m.defines.MATTER_LOOKUP);
    const rows = [...lookup.matchAll(/matterId == (\d+)\) \{ vMatter = (vec4\([^)]*\))/g)];
    expect(rows.map((row) => Number(row[1]))).toEqual(SURFACE_NAMES.map((name) => matterId(name)));
    expect(rows[matterId('stone') - 1][2]).toContain(SURFACES.stone.roughness.toFixed(4));
    // Android's emulator silently draws nothing for a shader with a constant array (run 460).
    expect(m.vertexShader + m.fragmentShader + lookup).not.toMatch(/\b(float|int|vec[234])\s*\[\w*\]\s*\(/);
    m.dispose();
  });
});

describe('shader programs (run 432)', () => {
  it('is one program for every ordinary surface, however its geometry is made', () => {
    const globals = createPainterlyGlobals();
    const own: SurfaceName[] = ['water'];
    const keys = new Set<string>();
    for (const surface of (Object.keys(SURFACES) as SurfaceName[]).filter((s) => !own.includes(s))) {
      for (const on of [false, true]) {
        const m = createPainterlyMaterial(globals, {
          surface, flatShading: on, vertexColors: on, swayAttribute: on, matterAttribute: on,
        });
        keys.add(JSON.stringify(m.defines));
        m.dispose();
      }
    }
    expect(keys.size).toBe(1);
  });

  it('photographs the sky with the program that draws it (run 477)', () => {
    const sky = new Sky();
    const [seen, capture] = [sky.mesh, sky.envMesh].map((m) => m.material as ShaderMaterial);
    expect(capture.defines).toEqual(seen.defines);
    expect(capture.fragmentShader).toBe(seen.fragmentShader);
    expect(capture.side).toBe(seen.side);
    expect(capture.uniforms.uCapture.value).toBe(1);
    expect(seen.uniforms.uCapture.value).toBe(0);
    // The hour is shared; a star or a moon met on the road lights nothing.
    expect(capture.uniforms.uZenith).toBe(seen.uniforms.uZenith);
    seen.uniforms.uMeetingMoon.value.w = 1;
    seen.uniforms.uStarness.value = 1;
    expect(capture.uniforms.uMeetingMoon.value.w).toBe(0);
    expect(capture.uniforms.uStarness.value).toBe(0);
  });

  it('gives the cloak a lining without a program of its own (run 477)', () => {
    const cloth = new BufferGeometry();
    cloth.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), 3));
    cloth.setAttribute('aSway', new BufferAttribute(new Float32Array([0, 0.5, 1]), 1));
    cloth.computeVertexNormals();
    twoSided(cloth);
    expect([...cloth.attributes.position.array]).toEqual([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0]);
    expect([...cloth.attributes.aSway.array]).toEqual([0, 0.5, 1, 1, 0.5, 0]);
    // Lit the same from both sides, as `DoubleSide` had it.
    expect(new Set(cloth.attributes.normal.array)).toEqual(new Set([0, 1]));
    let side: number | null = null;
    new Bard(createPainterlyGlobals()).group.traverse((o) => {
      if (o.name === 'bard-cloak') side = ((o as Mesh).material as ShaderMaterial).side;
    });
    expect(side).toBe(FrontSide);
  });

  it('refuses options a separate program would silently ignore', () => {
    const globals = createPainterlyGlobals();
    expect(() => createPainterlyMaterial(globals, { surface: 'water', flatShading: true })).toThrow();
  });
});

describe('detail maps', () => {
  it.each(DETAIL_LAYERS)('%s has relief but no overall tilt', (layer) => {
    const d = buildDetailLayer(layer);
    const n = DETAIL_SIZE * DETAIL_SIZE;
    let r = 0;
    let g = 0;
    let swing = 0;
    for (let i = 0; i < n; i++) {
      r += d[i * 4];
      g += d[i * 4 + 1];
      swing += Math.abs(d[i * 4] - 127.5);
    }
    // A mean slope would lean the whole world's light one way.
    expect(Math.abs(r / n - 127.5)).toBeLessThan(1);
    expect(Math.abs(g / n - 127.5)).toBeLessThan(1);
    expect(swing / n).toBeGreaterThan(1);
  });

  it('wraps without a seam', () => {
    const d = buildDetailLayer('soil');
    const row = DETAIL_SIZE * 4;
    let seam = 0;
    let inner = 0;
    for (let y = 0; y < DETAIL_SIZE; y++) {
      seam += Math.abs(d[y * row] - d[y * row + row - 4]);
      inner += Math.abs(d[y * row + row / 2] - d[y * row + row / 2 - 4]);
    }
    expect(seam).toBeLessThan(inner * 2);
  });
});

describe('post settings', () => {
  it('centres the jitter on the pixel', () => {
    const all = Array.from({ length: JITTER_PHASES }, (_, i) => jitterAt(i));
    expect(new Set(all.map(String)).size).toBe(JITTER_PHASES);
    for (const axis of [0, 1]) {
      expect(Math.abs(all.reduce((s, j) => s + j[axis], 0) / all.length)).toBeLessThan(0.1);
      for (const j of all) expect(Math.abs(j[axis])).toBeLessThanOrEqual(0.5);
    }
  });

  it('blurs by time, not by frame, and never through a hitch', () => {
    expect(shutterFraction(1 / 60) / 60).toBeCloseTo(SHUTTER_S);
    expect(shutterFraction(1 / 30) / 30).toBeCloseTo(SHUTTER_S);
    expect(shutterFraction(1 / 240)).toBe(1);
    expect(shutterFraction(0.5)).toBe(0);
    expect(shutterFraction(0)).toBe(0);
  });

  it('drops history on a cut and keeps it on a walk', () => {
    expect(isCameraCut(0.05, 0.9999)).toBe(false);
    expect(isCameraCut(40, 1)).toBe(true);
    expect(isCameraCut(0, 0.2)).toBe(true);
  });

  it('asks nothing of the low tier that needs depth', () => {
    const low = POST_BY_TIER.low;
    expect(low.temporal || low.reflections).toBe(false);
    expect(low.aoSamples + low.contactSteps + low.motionBlurTaps + low.shaftTaps).toBe(0);
  });
});

describe('grain made between frames (run 506)', () => {
  it('stops when its time is up and ends with the same maps', () => {
    const size = 16;
    const maker = new DetailMaker(1, size);
    let clock = 0;
    let frames = 1;
    // Every look at the clock is a millisecond later, so 3 ms is a few rows.
    while (!maker.work(3, () => clock++)) frames += 1;
    expect(frames).toBeGreaterThan(10);

    const texels = maker.work(0)!.image.data as Uint8Array;
    DETAIL_LAYERS.forEach((layer, i) => {
      const stride = size * size * 4;
      expect(texels.slice(i * stride, (i + 1) * stride), layer).toEqual(buildDetailLayer(layer, size));
    });
  });

  it('has the ground first, in the texture the rest then fills (run 637)', () => {
    const size = 16;
    const maker = new DetailMaker(1, size);
    const first = maker.ground();
    const sent = first.version;
    const layer = (i: number) => (first.image.data as Uint8Array).slice(i * size * size * 4, (i + 1) * size * size * 4);
    expect(DETAIL_LAYERS[0]).toBe('soil');
    expect(layer(0)).toEqual(buildDetailLayer('soil', size));
    expect(layer(1).every((b) => b === 0)).toBe(true);
    expect(maker.ground()).toBe(first);
    expect(first.version).toBe(sent);
    // The rest lands in the same texture, and is sent to the GPU once more.
    expect(maker.work(Infinity)).toBe(first);
    expect(layer(7)).toEqual(buildDetailLayer('water', size));
    expect(first.version).toBe(sent + 1);
  });

  it('can be finished at once, for a still', () => {
    expect(new DetailMaker(1, 16).work(Infinity)).not.toBeNull();
  });
});
