// Whether the people met belong to the land in the picture (M133, run 563).
//
// Walks into every meeting on or beside the riverside on DAYS (days from today, default
// 0,2,15,35,38,42) at 360x740, and prints the land 4 m before it, at it and 30 m on, what
// was said, and how much of the picture is river. Fails if one of the river's own is met
// off its land, or if a meeting on its land has under 1% of river in the picture (M135). SHOTS=dir keeps pictures. About a minute. Needs `vite preview` on 4173.
import { launch, BASE_URL } from './browser.mjs';
const S = process.env.SHOTS;
const RIVERS_OWN = /ferryman|heron|linen|bargeman|kingfisher/i;
let failed = false;
const browser = await launch();
const jobs = (process.env.DAYS ?? '0,2,15,35,38,42').split(',').map(Number);
await Promise.all([0,1,2].map(async (lane) => {
  for (const d of jobs.filter((_, i) => i % 3 === lane)) {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
    await page.addInitScript((ms) => { const R = Date; globalThis.Date = class extends R { constructor(...a) { a.length ? super(...a) : super(R.now() + ms); } static now() { return R.now() + ms; } }; }, d * 864e5);
    await page.goto(BASE_URL);
    await page.waitForFunction(() => window.bard?.stage?.world?.waterReady, null, { timeout: 60000 });
    const stops = await page.evaluate(() => { const r = window.bard.stage.road; return r.stops.filter((s) => s.kind === 'encounter' || s.kind === 'crossroads').map((s) => ({ s: s.s, kind: s.kind, land: [-4, 0, 30].map((a) => r.bands.find((b) => s.s + a < b.endS).biomeId).join('>') })); });
    for (const { s, kind, land } of stops) {
      if (!land.includes('riverside')) continue;
      const r = await page.evaluate(async (s) => {
        const { stage: st, app } = window.bard;
        st.hud.putSignAway?.();
        st.pose({ s: s - 4, dayFraction: 0.45 });
        st.currentStop = st.road.stops.find((x) => x.s === s);
        st.setPhase('encounter');
        const said = st.hud.journalLine.textContent;
        st.holdSec = 600; st.rig.cut(); st.shownFacing = st.facing;
        await new Promise((ok) => setTimeout(ok, 2500));
        const gl = app.renderer.getContext(); const [w, h] = [gl.drawingBufferWidth, gl.drawingBufferHeight];
        const draw = (river) => { st.world.group.traverse((o) => { if (o.name.startsWith('river-')) o.visible = river; }); app.renderFrame(st.scene, st.camera); const px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); return px; };
        const dry = draw(false), wet = draw(true); let n = 0;
        for (let i = 0; i < wet.length; i += 4) if (Math.abs(wet[i] - dry[i]) + Math.abs(wet[i + 1] - dry[i + 1]) + Math.abs(wet[i + 2] - dry[i + 2]) > 24) n++;
        return { said, wet: +(n / w / h * 100).toFixed(2), strength: +st.world.riverStrengthAt(s).toFixed(2) };
      }, s);
      const onLand = land.split('>')[1] === 'riverside';
      const stray = onLand ? r.wet < 1 : RIVERS_OWN.test(r.said);
      if (stray) failed = true;
      console.log(stray ? 'FAIL' : 'ok  ', d, kind, s.toFixed(0), land, JSON.stringify(r));
      if (S) await page.screenshot({ path: `${S}/land-${d}-${s.toFixed(0)}.png` });
      await page.evaluate(() => window.bard.stage.resume());
    }
    await ctx.close();
  }
}));
await browser.close();
process.exit(failed ? 1 : 0);
