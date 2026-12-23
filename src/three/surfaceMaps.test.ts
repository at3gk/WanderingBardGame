import { describe, expect, it } from 'vitest';
import { bakeSurface, surfaceHeight, SURFACES, SURFACE_SPECS } from './surfaceMaps';
import { createPainterlyGlobals, createPainterlyMaterial } from './painterly';

describe('surface maps', () => {
  it('tile without a seam', () => {
    // The step across the wrap must look like any other step.
    for (const kind of SURFACES) {
      const n = 256;
      let worst = 0;
      let seam = 0;
      for (let i = 0; i < n; i++) {
        const v = i / n;
        for (let x = 0; x < n - 1; x += 5) {
          worst = Math.max(worst, Math.abs(surfaceHeight(kind, (x + 1) / n, v) - surfaceHeight(kind, x / n, v)));
        }
        seam = Math.max(seam, Math.abs(surfaceHeight(kind, 0, v) - surfaceHeight(kind, (n - 1) / n, v)));
      }
      expect(seam, kind).toBeLessThanOrEqual(worst * 1.25 + 0.02);
    }
  });

  it('are flat on average, so relief never tilts a whole surface', () => {
    for (const kind of SURFACES) {
      const data = bakeSurface(kind, 64);
      let r = 0;
      let g = 0;
      for (let i = 0; i < data.length; i += 4) {
        r += data[i];
        g += data[i + 1];
      }
      const n = data.length / 4;
      expect(Math.abs(r / n - 127.5), `${kind} u`).toBeLessThan(2);
      expect(Math.abs(g / n - 127.5), `${kind} v`).toBeLessThan(2);
    }
  });

  it('carry the roughness their spec names', () => {
    for (const kind of SURFACES) {
      const data = bakeSurface(kind, 64);
      let sum = 0;
      for (let i = 2; i < data.length; i += 4) sum += data[i] / 255;
      expect(sum / (data.length / 4), kind).toBeCloseTo(SURFACE_SPECS[kind].roughness, 1);
    }
  });

  it('are the same on every bake', () => {
    expect(bakeSurface('wood', 32)).toEqual(bakeSurface('wood', 32));
  });

  it('reach every material, whether or not it asked for one', () => {
    const globals = createPainterlyGlobals();
    const plain = createPainterlyMaterial(globals);
    expect(plain.uniforms.uSurfaceMaps).toBe(globals.uSurfaceMaps);
    expect(plain.uniforms.uEnvMap).toBe(globals.uEnvMap);
    const metal = createPainterlyMaterial(globals, { surface: 'metal' });
    expect(metal.uniforms.uSurface.value.x).toBe(SURFACES.indexOf('metal'));
    expect(metal.uniforms.uSurface.value.w).toBeGreaterThan(0);
  });
});
