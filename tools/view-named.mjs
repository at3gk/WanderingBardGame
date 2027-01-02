// After a view, does the next tune's name leave what was looked at alone? (M236, run 650)
// Stops at each of the five views, walks on, and watches until the name has gone up and come down:
// it may not lie over the building (its box on the screen, base to top) while it is in the frame.
// Usage: npm run build && npx vite preview &  node tools/view-named.mjs
// About a minute for all ten cases. VIEWPORT=390x844 for one screen, FIRES=0,3 for some views, TEXT=1.5, OUT=dir for pictures.
import fs from 'node:fs';
import { launch, BASE_URL } from './browser.mjs';

const OUT = process.env.OUT;
if (OUT) fs.mkdirSync(OUT, { recursive: true });
const browser = await launch();
let failed = false;

async function look(fires, screen) {
  const [width, height] = screen.split('x').map(Number);
  const ctx = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true });
  const day = `2026-12-${24 + fires}`;
  await ctx.addInitScript(([day, fires]) => {
    if (localStorage.length || fires === 0) return;
    const t = Date.parse(`${day}T15:00:00Z`) - 86_400_000;
    localStorage.setItem('wb.journey.v1', JSON.stringify({ v: 1, day: new Date(t).toISOString().slice(0, 10), t, phase: 'resting', s: 600, f: 0.9, coins: 50, delight: 5, instrument: 'lute', unlocked: ['lute'], visited: [], tunes: ['mary'], metres: 630 * fires, earned: 90 * fires, encounters: 2 * fires, campfires: fires, journal: [] }));
  }, [day, fires]);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { failed = true; console.log('PAGEERROR', e.message); });
  await page.clock.setFixedTime(new Date(`${day}T15:00:00Z`));
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage, null, { timeout: 60000 });
  await page.evaluate(() => {
    const st = window.bard.stage;
    // Well into a walk: the sign is down, and the first tune has been played.
    st.hud.putSignAway();
    st.hud.clearSay();
    st.tuneOpened = true;
    const canvas = window.bard.app.renderer.domElement;
    let tried = -1;
    let beats = null;
    setInterval(() => {
      if (st.viewTune || !st.performance) return;
      if (st.beats !== beats) { beats = st.beats; tried = -1; }
      const from = st.performance.noteIndex;
      const beat = beats.find((b) => !b.rest && b.index >= from && b.index > tried);
      if (beat && st.tuneNowMs() >= beat.hitTimeMs - 10) {
        tried = beat.index;
        canvas.dispatchEvent(new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', bubbles: true }));
      }
    }, 8);
    const view = st.road.stops.find((stop) => stop.kind === 'vista');
    st.pose({ s: view.s - 5, dayFraction: Number(view.s / st.road.lengthM) });
  });
  await page.waitForFunction(() => window.bard.stage.viewTune, null, { timeout: 30000, polling: 30 });
  // The road's own greeting, said because this page has only just opened, is not what is judged.
  await page.evaluate(() => { window.bard.stage.hud.clearSay(); window.bard.stage.resume(); });
  const watch = page.evaluate(async () => {
    const st = window.bard.stage;
    const place = st.world.viewPlaces[0];
    const cam = st.rig.camera;
    const W = innerWidth;
    const H = innerHeight;
    const t0 = st.app.globals.uTime.value;
    const now = () => +(st.app.globals.uTime.value - t0).toFixed(1);
    const out = { kind: place.kind, named: null, gone: null, seenTill: 0, worst: 0, at: null };
    const V = st.subject.position.constructor;
    while (now() < 12 && out.gone === null) {
      let box = null;
      let front = true;
      const [lo, hi] = [[1, 1], [0, 0]];
      let mesh = null;
      st.scene.traverse((o) => { if (/^viewplace-/.test(o.name)) mesh = o; });
      if (!mesh) { front = false; }
      else if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
      const b = mesh?.geometry.boundingBox;
      if (b) for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) {
        const p = new V(x, y, 0).applyMatrix4(mesh.matrixWorld).project(cam);
        if (p.z > 1) front = false;
        const at = [p.x / 2 + 0.5, 0.5 - p.y / 2];
        for (const k of [0, 1]) { lo[k] = Math.min(lo[k], at[k]); hi[k] = Math.max(hi[k], at[k]); }
      }
      if (front && hi[0] > 0.03 && lo[0] < 0.97) { box = [lo[0] * W, lo[1] * H, hi[0] * W, hi[1] * H]; out.seenTill = now(); }
      const el = st.hud.journalLine;
      const up = st.hud.journalHoldLeft > 0;
      if (up && out.named === null) out.named = now();
      if (!up && out.named !== null && out.gone === null) out.gone = now();
      if (up && box && el) {
        const r = el.getBoundingClientRect();
        const w = Math.min(r.right, box[2]) - Math.max(r.left, box[0]);
        const h = Math.min(r.bottom, box[3]) - Math.max(r.top, box[1]);
        const share = w > 0 && h > 0 ? (w * h) / ((box[2] - box[0]) * (box[3] - box[1])) : 0;
        if (share > out.worst) { out.worst = +share.toFixed(2); out.at = { t: now(), box: box.map(Math.round), name: [r.left, r.top, r.right, r.bottom].map(Math.round) }; }
      }
      await new Promise((r) => setTimeout(r, 60));
    }
    return out;
  });
  let done = false;
  watch.finally(() => { done = true; });
  for (let n = 0; OUT && !done && n < 16; n++) {
    await page.screenshot({ path: `${OUT}/${fires}-${screen}-${String(n).padStart(2, '0')}.png` });
    await page.waitForTimeout(900);
  }
  const got = await watch;
  const bad = [];
  if (got.named === null) bad.push('the tune was never named');
  // Its box is looser than the building: the air beside a roof counts.
  // Big words take more rows, and may reach the edge of a roof.
  if (got.worst > (process.env.TEXT ? 0.1 : 0.03)) bad.push('its name lay over the view');
  if (bad.length) failed = true;
  console.log(`${bad.length ? 'FAIL' : 'ok  '} ${screen} fires ${fires} ${JSON.stringify(got)} ${bad.join('; ')}`);
  await ctx.close();
}

const fires = (process.env.FIRES ?? '0,1,2,3,4').split(',').map(Number);
const screens = (process.env.VIEWPORT ?? '360x740,844x390').split(',');
// Three at a time: more and the frames come too slowly to judge by.
const cases = screens.flatMap((screen) => fires.map((f) => [f, screen]));
await Promise.all([0, 1, 2].map(async () => { for (let c; (c = cases.shift()); ) await look(...c); }));
await browser.close();
console.log(failed ? 'FAIL' : 'PASS');
process.exit(failed ? 1 : 0);
