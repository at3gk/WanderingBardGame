// How much of the picture is river, on the river's own part of the road (run 553).
//
// Every 30 m of the riverside, draws one frame with the river and one without and counts
// what differs. Upright and sideways at once, on today's road (DAY=1 for tomorrow's; a
// road without a riverside says so). SHOTS=<dir> keeps the best view of each. About 45 s.
// Run 553: at most 0.24% at 360x740 and 2.5% at 844x390. Run 554, coming up to the bridge: 4 to 7% and 13 to 18%. Always exits 0.
import { launch, BASE_URL } from './browser.mjs';

const later = Number(process.env.DAY ?? 0) * 86_400_000;
const browser = await launch();
try {
  await Promise.all([[360, 740], [390, 844], [844, 390]].map(async ([width, height]) => {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
    await page.addInitScript((ms) => {
      const Real = Date;
      globalThis.Date = class extends Real {
        constructor(...a) { a.length ? super(...a) : super(Real.now() + ms); }
        static now() { return Real.now() + ms; }
      };
    }, later);
    await page.goto(BASE_URL);
    await page.waitForFunction(() => window.bard?.stage?.world?.waterReady, null, { timeout: 60000 });
    const band = await page.evaluate(() => window.bard.stage.road.bands.find((b) => b.biomeId === 'riverside') ?? null);
    if (!band) return console.log(`${width}x${height} no riverside on this road`);
    const stand = (s) => page.evaluate(async (s) => {
      const { stage: st, app } = window.bard;
      st.hud.putSignAway?.();
      st.pose({ s, dayFraction: 0.4, phase: 'walking' });
      st.walking = false;
      await new Promise((done) => setTimeout(done, 900));
      const gl = app.renderer.getContext();
      const [w, h] = [gl.drawingBufferWidth, gl.drawingBufferHeight];
      const draw = (river) => {
        st.world.group.traverse((o) => { if (o.name.startsWith('river-')) o.visible = river; });
        app.renderFrame(st.scene, st.camera);
        const px = new Uint8Array(w * h * 4);
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
        return px;
      };
      const dry = draw(false);
      const wet = draw(true);
      let n = 0;
      for (let i = 0; i < wet.length; i += 4) {
        if (Math.abs(wet[i] - dry[i]) + Math.abs(wet[i + 1] - dry[i + 1]) + Math.abs(wet[i + 2] - dry[i + 2]) > 24) n++;
      }
      return (n / (w * h)) * 100;
    }, s);
    const seen = [];
    // And coming up to the bridge, where it is nearest. BRIDGE=1 looks at nothing else.
    const bridge = await page.evaluate(() => window.bard.stage.world.bridgeS);
    if (!process.env.BRIDGE) for (let s = band.startS + 10; s < band.endS - 10; s += 30) seen.push([s, await stand(s)]);
    if (bridge === null) console.log(`${width}x${height} no bridge on this road`);
    else {
      for (const d of [-40, -30, -20, -12, -6, 0, 8]) {
        seen.push([bridge + d, await stand(bridge + d)]);
        if (process.env.SHOTS && process.env.BRIDGE) await page.screenshot({ path: `${process.env.SHOTS}/bridge-${width}x${height}-${d}.png` });
      }
    }
    if (!seen.length) return context.close();
    seen.sort((a, b) => a[0] - b[0]);
    const best = seen.reduce((a, b) => (b[1] > a[1] ? b : a));
    console.log(`${width}x${height} ${seen.map(([s, f]) => `${s.toFixed(0)} m ${f.toFixed(2)}%`).join(', ')}`);
    if (process.env.SHOTS) {
      await stand(best[0]);
      await page.screenshot({ path: `${process.env.SHOTS}/river-${width}x${height}.png` });
    }
    await context.close();
  }));
} finally {
  await browser.close();
}
