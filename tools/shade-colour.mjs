// Is a shadow on the lane shade, or a puddle? (M179, run 601)
//
// On an upright phone at Medium, stands at each S and draws the same still frame with and
// without cast shadows. Of the ground a shadow darkens, prints lit and shaded colour,
// for brown ground and for grass, and how much of the shade is navy: blue
// a tenth or more over both red and green (less is slate, which low sun may have).
// Fails when over 5 per cent of either is navy by day; dusk and night are blue on purpose.
// AT=148,220 HOURS=0.35,0.5,0.7 (default: the walk's own hour), DAY=2026-12-31 (it picks
// the road), QUALITY=medium, SHOTS=<dir>. About 20 s. Low casts no shadows.
import fs from 'node:fs';
import { launch, BASE_URL } from './browser.mjs';

const env = process.env;
const now = Date.parse(`${env.DAY ?? '2026-12-31'}T16:00:00Z`);
const spots = (env.AT ?? '5,60,148,220,400,560').split(',').map(Number);
const hours = env.HOURS ? env.HOURS.split(',').map(Number) : [null];
if (env.SHOTS) fs.mkdirSync(env.SHOTS, { recursive: true });
const browser = await launch();
let bad = false;
let seen = 0;
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.addInitScript(([ms, quality]) => {
    const Real = Date;
    const ahead = ms - Real.now();
    globalThis.Date = class extends Real {
      constructor(...a) { a.length ? super(...a) : super(Real.now() + ahead); }
      static now() { return Real.now() + ahead; }
    };
    localStorage.setItem('wb.quality.v1', quality);
  }, [now, env.QUALITY ?? 'medium']);
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage?.world?.waterReady, null, { timeout: 60000 });
  for (const s of spots) for (const hour of hours) {
    const got = await page.evaluate(async ([s, hour]) => {
      const { stage: st, app } = window.bard;
      st.hud.putSignAway?.();
      st.pose({ s, dayFraction: hour ?? 0.278 + 0.622 * (s / st.road.lengthM), phase: 'walking' });
      st.walking = false;
      await new Promise((done) => setTimeout(done, 1200));
      const gl = app.renderer.getContext();
      const [w, h] = [gl.drawingBufferWidth, gl.drawingBufferHeight];
      const draw = () => {
        app.renderFrame(st.scene, st.camera);
        const px = new Uint8Array(w * h * 4);
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
        return px;
      };
      if (!app.sun?.castShadow) return null;
      draw();
      const shade = draw();
      app.sun.castShadow = false;
      draw();
      const lit = draw();
      app.sun.castShadow = true;
      const light = (p, i) => 0.2126 * p[i] + 0.7152 * p[i + 1] + 0.0722 * p[i + 2];
      const out = {};
      for (let i = 0; i < lit.length; i += 4) {
        const [r, g, b] = [lit[i], lit[i + 1], lit[i + 2]];
        if (light(shade, i) > light(lit, i) * 0.75 || b > g * 0.75) continue;
        const o = (out[r > g * 1.08 ? 'brown' : 'grass'] ??= { n: 0, lit: [0, 0, 0], shade: [0, 0, 0], navy: 0 });
        o.n += 1;
        for (const c of [0, 1, 2]) { o.lit[c] += lit[i + c]; o.shade[c] += shade[i + c]; }
        if (shade[i + 2] > 1.1 * Math.max(shade[i], shade[i + 1])) o.navy += 1;
      }
      return { hour: st.journey.dayFraction, px: w * h, out };
    }, [s, hour]);
    if (!got) { console.log('no cast shadows at this quality'); continue; }
    for (const [kind, o] of Object.entries(got.out)) {
      if (o.n < got.px * 0.001) continue;
      seen += 1;
      const mean = (v) => v.map((c) => Math.round(c / o.n)).join(',');
      const navy = o.navy / o.n;
      const fail = navy > 0.05 && got.hour > 0.25 && got.hour < 0.86;
      bad ||= fail;
      console.log(`${fail ? 'FAIL' : 'ok  '} ${s} m, hour ${got.hour.toFixed(2)}, ${kind}: ${(100 * o.n / got.px).toFixed(1)}% of the frame, ${mean(o.lit)} -> ${mean(o.shade)}, ${(navy * 100).toFixed(0)}% navy`);
    }
    if (env.SHOTS) await page.screenshot({ path: `${env.SHOTS}/${s}-${got.hour.toFixed(2)}.png` });
  }
} finally {
  await browser.close();
}
if (!seen) console.log('FAIL no shaded ground was found');
process.exit(bad || !seen ? 1 : 0);
