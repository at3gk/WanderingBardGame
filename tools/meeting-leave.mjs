// Does the bard stay in the picture as a meeting begins and ends? (run 386,
// task 303.) For each viewport it poses a fresh visit at the day's first
// `STOPS` (3) encounter stops, raises the encounter, samples the bard's
// screen x (0.9 m up) over the first 4 s, then calls `resume()` and samples
// the first 6 s of the walk that follows. Exits 1 if any sample puts the
// bard outside `MIN_X`..`MAX_X` (0.08-0.92 of the width).
//
// Run 386, before any fix: phone portrait (390x844) leaves every meeting
// with the bard swinging *left* from 0.19 to 0.00 at 0.6 s, under 0.1 from
// ~0.25 s to ~1.2 s, before settling at ~0.55 by 4 s; tablet portrait dips
// 0.33 -> 0.21; landscape phone holds 0.50-0.54. Entering is smooth on all.
//
// Run 387 (task 304): the cause was the bard striding off at full speed on
// the first frame while the camera still looked toward the meeting. He now
// sets off over 1.5 s (`settingOffPace`); phone portrait leaves 0.19 -> 0.17
// -> 0.59, never under 0.17. Exits 0 on all four viewports.
//
// Usage: npm run build && npx vite preview &  node tools/meeting-leave.mjs
// VIEWPORTS=390x844,844x390 narrows the set.
import { launch, BASE_URL } from './browser.mjs';

const VIEWPORTS = process.env.VIEWPORTS
  ? process.env.VIEWPORTS.split(',').map((v) => v.split('x').map(Number))
  : [[390, 844], [844, 390], [820, 1180], [1600, 900]];
const STOPS = Number(process.env.STOPS ?? 3);
const MIN_X = 0.08;
const MAX_X = 0.92;

const sample = (times) => async (ts) => {
  const st = window.bard.stage;
  const cam = st.camera;
  const V = cam.position.constructor;
  const px = () => {
    cam.updateMatrixWorld(true);
    const b = new V();
    st.bard.group.getWorldPosition(b);
    b.y += 0.9;
    return (b.project(cam).x + 1) / 2;
  };
  const t0 = performance.now();
  const out = [];
  for (const t of ts) {
    while ((performance.now() - t0) / 1000 < t) await new Promise((r) => requestAnimationFrame(r));
    out.push([t, px()]);
  }
  return out;
};

const browser = await launch();
let failed = false;
try {
  for (const [w, h] of VIEWPORTS) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: w < h, hasTouch: true });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
    await page.goto(BASE_URL);
    await page.waitForFunction(() => window.bard?.stage, null, { timeout: 30000 });
    // The sampler is shipped as source so it runs in the page.
    await page.evaluate(`window.__sample = (${sample.toString()})()`);
    const stops = await page.evaluate(() =>
      window.bard.stage.road.stops.filter((s) => s.kind === 'encounter').map((s) => s.s),
    );
    for (const s of stops.slice(0, STOPS)) {
      const said = await page.evaluate((s) => {
        const st = window.bard.stage;
        for (const c of st.creatures.values()) c.group.visible = false;
        for (const p of st.people) p.group.visible = false;
        st.creatureDrift = null;
        st.shown.length = 0;
        st.pose({ s: s - 0.5 });
        st.currentStop = st.road.stops.find((x) => Math.abs(x.s - s) < 0.01);
        st.setPhase('encounter');
        return (st.hud.journalLine.textContent ?? '').slice(0, 40);
      }, s);
      const enter = await page.evaluate(() => window.__sample([0.1, 0.3, 0.6, 1, 1.5, 2, 3, 4]));
      await page.evaluate(() => window.bard.stage.resume());
      const leave = await page.evaluate(() => window.__sample([0.1, 0.3, 0.6, 1, 1.5, 2, 3, 4, 6]));
      const bad = [...enter, ...leave].some(([, x]) => x < MIN_X || x > MAX_X);
      if (bad) failed = true;
      const row = (xs) => xs.map(([t, x]) => `${t}s ${x.toFixed(2)}`).join(' ');
      console.log(`${w}x${h} s=${s.toFixed(0).padStart(5)} ${bad ? 'OUT ' : 'ok  '} "${said}"`);
      console.log(`   enter: ${row(enter)}`);
      console.log(`   leave: ${row(leave)}`);
    }
    await ctx.close();
  }
} finally {
  await browser.close();
}
console.log(failed ? `FAIL: the bard left ${MIN_X}-${MAX_X} of the width entering or leaving a meeting` : 'OK: the bard stays in the picture through every meeting');
process.exit(failed ? 1 : 0);
