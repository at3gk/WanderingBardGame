// Do ferns, reeds, flowers and stones sit in the grass or lie on it as black litter? (M129, run 559; stones, 593)
//
// On an upright phone, draws the road with and without each kind and compares the
// brightness of every pixel it covers with what it covers. Prints the middle ratio and
// the share under half as bright. Fails when over MAX_DARK (18) per cent are.
// Bushes, whose far side is in shade, may have 30 (M176, run 598: up to 39 before, 23 after, in a wood).
// Stones on the lane and flowers lie right before the bard: 2 (M171, run 595: 5 before, 0 after).
// For daylight: at midnight ferns, reeds and red petals are rightly darker than the ground.
// SHOTS=<dir>, DAY=1, HOURS=0.4,0.75. About 40 s; each hour is a page of its own.
import { launch, BASE_URL } from './browser.mjs';

const later = Number(process.env.DAY ?? 0) * 86_400_000;
const hours = (process.env.HOURS ?? '0.4').split(',').map(Number);
const MAX_DARK = Number(process.env.MAX_DARK ?? 18);
const browser = await launch();
let bad = false;
try {
  // One page to each hour, side by side.
  await Promise.all(hours.map(async (hour) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  page.on('pageerror', (e) => { bad = true; console.log('PAGEERROR', e.message); });
  await page.addInitScript((ms) => {
    const Real = Date;
    globalThis.Date = class extends Real {
      constructor(...a) { a.length ? super(...a) : super(Real.now() + ms); }
      static now() { return Real.now() + ms; }
    };
  }, later);
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage?.world?.waterReady, null, { timeout: 60000 });
  const bands = await page.evaluate(() => window.bard.stage.road.bands.map((b) => [b.biomeId, b.startS, b.endS]));
  for (const [land, from, to] of bands) {
    const sum = {};
    for (const part of [0.3, 0.5, 0.7]) {
      const s = from + (to - from) * part;
      const found = await page.evaluate(async ([s, hour]) => {
        const { stage: st, app } = window.bard;
        st.hud.putSignAway?.();
        st.pose({ s, dayFraction: hour, phase: 'walking' });
        st.walking = false;
        await new Promise((done) => setTimeout(done, 900));
        const gl = app.renderer.getContext();
        const [w, h] = [gl.drawingBufferWidth, gl.drawingBufferHeight];
        const draw = () => {
          app.renderFrame(st.scene, st.camera);
          const px = new Uint8Array(w * h * 4);
          gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
          return px;
        };
        const light = (p, i) => 0.2126 * p[i] + 0.7152 * p[i + 1] + 0.0722 * p[i + 2];
        const kinds = {};
        st.world.group.traverse((o) => {
          const kind = /(^|[^a-z])(fern|reed|bankreed|shrub|roadstone|flower)([^a-z]|$)/.exec(o.name)?.[2];
          if (o.isMesh && kind && o.visible) (kinds[kind] ??= []).push(o);
        });
        const out = {};
        draw();
        const all = draw();
        for (const [kind, meshes] of Object.entries(kinds)) {
          for (const m of meshes) m.visible = false;
          draw();
          const without = draw();
          for (const m of meshes) m.visible = true;
          out[kind] = [];
          for (let i = 0; i < all.length; i += 4) {
            const [a, b] = [light(all, i), light(without, i)];
            if (Math.abs(a - b) > 6) out[kind].push(Math.round((a / Math.max(1, b)) * 100) / 100);
          }
        }
        return out;
      }, [s, hour]);
      if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/under-${land}-${hour}-${part}.png` });
      for (const [kind, ratios] of Object.entries(found)) (sum[kind] ??= []).push(...ratios);
    }
    for (const [kind, ratios] of Object.entries(sum)) {
      if (ratios.length < 200) continue;
      ratios.sort((a, b) => a - b);
      const dark = (ratios.filter((r) => r < 0.5).length / ratios.length) * 100;
      const fails = dark > (kind === 'shrub' ? 30 : kind === 'roadstone' || kind === 'flower' ? 2 : MAX_DARK);
      bad ||= fails;
      console.log(`${fails ? 'FAIL' : 'ok  '} ${land} ${hour} ${kind}: ${ratios[ratios.length >> 1]} of what it covers, ${dark.toFixed(0)}% under half (${ratios.length} px)`);
    }
  }
  }));
} finally {
  await browser.close();
}
process.exit(bad ? 1 : 0);
