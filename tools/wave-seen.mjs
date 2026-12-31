// Is whoever waits at the busk in sight all the way up to them, or behind the bard's hat? (M193, run 612.)
// Plays the last 22 m to the busk in real time, every note as it reaches the barline (he looks another
// way round when nobody plays: the lute is on his back and the hat is lower), and counts the seconds the
// waiting person's face is under his hat's outline on the picture, and how far anything of theirs (a
// pedlar's cart) is over the edge of it, as he halts and in the two seconds while the busk's shot comes round.
// It is never the hat: 60 roads, run 612. It was the edge, on an upright phone.
//
// Usage: npm run build && npx vite preview &  node tools/wave-seen.mjs
// About 50 s. DAYS=2 VIEWPORT=360x740,844x390 FROM=2026-12-30 MOST=0.7 EDGE=1. SHOTS=<dir>: a picture every 0.8 s.
import fs from 'node:fs';
import { launch, BASE_URL } from './browser.mjs';

const DAYS = Number(process.env.DAYS ?? 2);
const MOST = Number(process.env.MOST ?? 0.7);
/** The furthest out anything of theirs may be: 1 is the edge of the picture. */
const EDGE = Number(process.env.EDGE ?? 1);
const { SHOTS } = process.env;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const from = Date.parse(`${process.env.FROM ?? new Date().toISOString().slice(0, 10)}T15:00:00Z`);
const screens = (process.env.VIEWPORT ?? '360x740,844x390').split(',');
const browser = await launch();
let failed = 0;

/** Plays every note in time, and watches the picture. */
function play() {
  const { app, stage: st } = window.bard;
  const canvas = app.renderer.domElement;
  const tap = () => canvas.dispatchEvent(new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', bubbles: true }));
  const w = (window.__w = { hid: 0, out: 0, outAt: 0, over: 0, at: [], log: [], left: 99, after: 0, done: false });
  const V = st.camera.position.constructor;
  let tried = -1;
  let beats = null;
  setInterval(() => {
    if (st.beats !== beats) { beats = st.beats; tried = -1; }
    const beat = beats?.find((b) => !b.rest && b.index >= (st.performance?.noteIndex ?? 0) && b.index > tried);
    if (beat && st.tuneNowMs() >= beat.hitTimeMs - 10) { tried = beat.index; tap(); }
  }, 8);
  let last = performance.now();
  const look = () => {
    requestAnimationFrame(look);
    const now = performance.now();
    const sec = Math.min(0.2, (now - last) / 1000);
    last = now;
    if (!window.__halt || w.done) return;
    w.left = window.__halt - st.journey.s;
    if (st.journey.phase !== 'walking') w.after += sec;
    if (w.after > 2) w.done = true;
    const person = st.listenerSlots[0]?.person ?? st.waiting?.person;
    // The first few metres are the camera catching up with where this put him.
    if (!person || w.left > 13) return;
    const cam = st.camera;
    cam.updateMatrixWorld(true);
    const p = new V();
    const outline = (part) => {
      let l = 9, r = -9, t = -9;
      part.updateWorldMatrix(true, true);
      part.traverseVisible((o) => {
        const at = o.isMesh && o.geometry.attributes.position;
        if (at) for (let i = 0; i < at.count; i++) {
          p.fromBufferAttribute(at, i).applyMatrix4(o.matrixWorld).project(cam);
          l = Math.min(l, p.x); r = Math.max(r, p.x); t = Math.max(t, p.y);
        }
      });
      return [l, r, t];
    };
    const [l, r, t] = outline(st.bard.headPivot);
    if (!(r > l)) throw new Error('no hat to measure');
    w.who = person.kind;
    const face = person.group.position.clone();
    face.y += (person.kind === 'child' || person.kind === 'elder' ? 1 : 1.4) * person.group.scale.x;
    face.project(cam);
    const [, far] = outline(person.group);
    if (far > w.out) { w.out = far; w.outAt = w.left; w.outAfter = w.after; }
    if (far > 1) w.over += sec;
    w.log.push(`${w.left.toFixed(1)} m +${w.after.toFixed(1)} s: hat ${l.toFixed(2)} to ${r.toFixed(2)}, face ${face.x.toFixed(2)}, outermost ${far.toFixed(2)}`);
    if (face.x > l && face.x < r && face.y < t) {
      w.hid += sec;
      w.at.push(w.left);
    }
  };
  look();
}

await Promise.all(screens.flatMap((screen) => Array.from({ length: DAYS }, async (_, d) => {
  const [width, height] = screen.split('x').map(Number);
  const ctx = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { failed++; console.log('PAGEERROR', e.message); });
  await page.clock.setFixedTime(new Date(from + d * 86_400_000));
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage, null, { timeout: 60000 });
  await page.evaluate(play);
  await page.waitForFunction(() => window.bard.stage.performance?.hits > 4, null, { timeout: 60000 });
  await page.evaluate(() => {
    const st = window.bard.stage;
    window.__halt = st.road.stops.find((x) => x.kind === 'busk').s - 4;
    st.passersDue.length = 0;
    st.journey.s = window.__halt - 22;
  });
  for (let i = 0; i < 60 && !(await page.evaluate(() => window.__w.done)); i++) {
    if (SHOTS && i > 3) {
      const left = await page.evaluate(() => window.__w.left);
      await page.screenshot({ path: `${SHOTS}/${screen}-${d}-${String(99 - i)}-${left.toFixed(1)}.png` });
    }
    await page.waitForTimeout(800);
  }
  const w = await page.evaluate(() => window.__w);
  const bad = !w.done || w.log.length < 20 || w.hid > MOST || w.out > EDGE;
  if (bad) failed++;
  if (process.env.LOG) console.log(w.log.filter((_, i) => i % 5 === 0).join('\n'));
  const span = w.at.length ? `, from ${Math.max(...w.at).toFixed(1)} to ${Math.min(...w.at).toFixed(1)} m` : '';
  console.log(`${bad ? 'FAIL' : 'ok  '} ${screen} day ${d} ${w.who}: hidden ${w.hid.toFixed(1)} s${span}; furthest out ${w.out.toFixed(2)}, ${w.outAt.toFixed(1)} m short + ${w.outAfter.toFixed(1)} s, over the edge ${w.over.toFixed(1)} s (${w.log.length} looks${w.done ? '' : ', never got there'})`);
  await ctx.close();
})));
await browser.close();
console.log(failed ? 'FAIL' : 'PASS');
process.exit(failed ? 1 : 0);
