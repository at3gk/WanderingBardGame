// Is an oak by the lane leaves, or a dark slab? (M178, run 599)
//
// On an upright phone, stands every STEP metres down a road, at the hour the walk has
// there, and draws it with and without its trees. Prints how much of the frame
// they are, how bright beside what they hide, and the share of them that is near black.
// Fails when, in daylight, trees over 8 per cent of the frame have a middle light under 88
// (73 to 84 before, 91 and up after).
// DAY=2026-12-28 (it picks the road), FROM=0, TO=600, STEP=10, HOUR=, LAND=, QUALITY=medium, SHOTS=<dir>.
// TREE=broadleaf, conifer or willow for one kind (its share alone). FILL=2 tries another amount of light through the leaves without a build.
// About 60 s a road; several roads can run side by side.
import fs from 'node:fs';
import { launch, BASE_URL } from './browser.mjs';

const env = process.env;
const now = Date.parse(`${env.DAY ?? '2026-12-28'}T16:00:00Z`);
const [FROM, TO, STEP] = [Number(env.FROM ?? 0), Number(env.TO ?? 600), Number(env.STEP ?? 10)];
if (env.SHOTS) fs.mkdirSync(env.SHOTS, { recursive: true });
const browser = await launch();
let bad = false;
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.addInitScript((ms) => {
    const Real = Date;
    const ahead = ms - Real.now();
    globalThis.Date = class extends Real {
      constructor(...a) { a.length ? super(...a) : super(Real.now() + ahead); }
      static now() { return Real.now() + ahead; }
    };
  }, now);
  if (env.QUALITY) await page.addInitScript((q) => localStorage.setItem('wb.quality.v1', q), env.QUALITY);
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage?.world?.waterReady, null, { timeout: 60000 });
  const bands = await page.evaluate(() => window.bard.stage.road.bands.map((b) => [b.biomeId, b.startS, b.endS]));
  console.log(bands.map(([l, a, b]) => `${l} ${Math.round(a)}-${Math.round(b)}`).join(', '));
  for (let s = FROM; s <= TO; s += STEP) {
    const land = bands.find(([, a, b]) => s >= a && s < b)?.[0];
    if (!land || (env.LAND && env.LAND !== land)) continue;
    const got = await page.evaluate(async ([s, hour, fill, tree]) => {
      const { stage: st, app } = window.bard;
      st.hud.putSignAway?.();
      st.pose({ s, dayFraction: hour ?? 0.278 + 0.622 * (s / st.road.lengthM), phase: 'walking' });
      st.walking = false;
      await new Promise((done) => setTimeout(done, 700));
      const gl = app.renderer.getContext();
      const [w, h] = [gl.drawingBufferWidth, gl.drawingBufferHeight];
      const draw = () => {
        app.renderFrame(st.scene, st.camera);
        const px = new Uint8Array(w * h * 4);
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
        return px;
      };
      const light = (p, i) => 0.2126 * p[i] + 0.7152 * p[i + 1] + 0.0722 * p[i + 2];
      const trees = [];
      st.world.group.traverse((o) => { if (o.isMesh && o.visible && o.name.startsWith(tree)) trees.push(o); });
      if (!trees.length) return null;
      if (fill !== null) for (const m of trees) m.material.uniforms.uFill.value = fill;
      draw();
      const all = draw();
      for (const m of trees) m.visible = false;
      draw();
      const bare = draw();
      for (const m of trees) m.visible = true;
      const ls = []; const sum = [0, 0, 0]; let under = 0;
      for (let i = 0; i < all.length; i += 4) {
        if (Math.abs(all[i] - bare[i]) + Math.abs(all[i + 1] - bare[i + 1]) + Math.abs(all[i + 2] - bare[i + 2]) < 24) continue;
        const l = light(all, i); ls.push(l); under += light(bare, i);
        for (const c of [0, 1, 2]) sum[c] += all[i + c];
      }
      if (ls.length < w * h * 0.03) return null;
      ls.sort((a, b) => a - b);
      const at = (q) => Math.round(ls[Math.floor(q * (ls.length - 1))]);
      return { share: ls.length / (w * h), p: [0.1, 0.5, 0.9].map(at), behind: under / ls.length, rgb: sum.map((v) => Math.round(v / ls.length)), black: ls.filter((l) => l < 45).length / ls.length, hour: st.journey.dayFraction };
    }, [s, env.HOUR ? Number(env.HOUR) : null, env.FILL ? Number(env.FILL) : null, `tree-${env.TREE ?? ''}`]);
    if (!got) continue;
    const slab = got.share >= 0.08 && got.hour > 0.35 && got.hour < 0.65 && got.p[1] < 88;
    bad ||= slab;
    console.log(`${slab ? 'FAIL' : 'ok  '} ${land} ${s} m, hour ${got.hour?.toFixed(2)}: ${(got.share * 100).toFixed(0)}% of the frame, light ${got.p.join('/')} on ${got.behind.toFixed(0)}, rgb ${got.rgb}, ${(got.black * 100).toFixed(0)}% near black`);
    if (env.SHOTS) await page.screenshot({ path: `${env.SHOTS}/${String(s).padStart(3, '0')}.png` });
  }
} finally {
  await browser.close();
}
process.exit(bad ? 1 : 0);
