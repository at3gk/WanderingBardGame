// Does a clump of the lane's flowers stand on his hat as he walks on from a meeting? (M191, run 610.)
// Sows a clump for every half metre he could have played at on the way there and as he goes, both sides of the lane,
// raises the meeting, sends him off, and steps the game by hand at 30 frames a second. For each clump:
// how long it lies behind his hat on the picture, where it seems to grow out of it (over the brim, its
// foot hidden by the crown and its flowers above). Fails when any does for longer than MOST seconds.
//
// Usage: npm run build && npx vite preview &  node tools/hat-flowers.mjs
// DAYS=3 STOPS=2 VIEWPORT=360x740 FROM=2026-12-29 MOST=0.4. PLAIN=1: the open road instead, for comparison. VIEW=1: a view.
// SHOTS=<dir>: a picture every half second, sown as a tune would (one clump a metre).
import fs from 'node:fs';
import { launch, BASE_URL } from './browser.mjs';

const DAYS = Number(process.env.DAYS ?? 3);
const STOPS = Number(process.env.STOPS ?? 2);
const MOST = Number(process.env.MOST ?? 0.4);
const PLAIN = Boolean(process.env.PLAIN);
const VIEW = Boolean(process.env.VIEW);
const { SHOTS } = process.env;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const from = Date.parse(`${process.env.FROM ?? new Date().toISOString().slice(0, 10)}T15:00:00Z`);
const screens = (process.env.VIEWPORT ?? '360x740,390x844,844x390,820x1180').split(',');
const browser = await launch();
let failed = 0;
let met = 0;

/** Sends him to meeting `n` past a sown verge, and off again. */
function setOut([n, plain, thin, view]) {
  const { app, stage: st } = window.bard;
  app.stop();
  st.hud.putSignAway();
  const stop = st.road.stops.filter((x) => (view ? x.kind === 'vista' : x.kind === 'encounter' || x.kind === 'crossroads'))[n];
  if (!stop) return false;
  const s = plain ? stop.s - 45 : stop.s - 4;
  st.passer = null;
  st.pose({ s });
  st.blooms.clear();
  const sown = (window.__sown = []);
  const open = st.blooms.open.bind(st.blooms);
  st.blooms.open = (at, size, colour) => { sown.push({ at: at.clone(), size, sec: 0, first: null }); if (thin) open(at, size, colour); };
  st.bloomed = 0;
  // Two notes at every step, so both sides are tried; a picture gets one, as a tune gives.
  const play = (window.__play = () => { for (let side = 0; side < (thin ? 1 : 2); side++) st.bloom({ semitone: [0, 7, 12, 19][st.bloomed % 4] }); });
  for (let back = 22; back >= 0; back -= thin ? 1 : 0.5) {
    st.journey.s = s - back;
    play();
  }
  st.journey.s = s;
  if (!plain) {
    st.currentStop = stop;
    st.journey = { ...st.journey, visited: [...st.journey.visited, stop.id] };
    st.setPhase(view ? 'vista' : 'encounter');
    for (let k = 0; k < 105; k++) app.frame(1 / 30, false);
    if (st.journey.phase !== 'walking') st.resume();
  }
  window.__stop = stop.s;
  window.__t = 0;
  window.__next = s + 1;
  window.__gap = thin ? 1 : 0.5;
  Object.defineProperty(st, 'pace', { get: () => 1, set: () => {}, configurable: true });
  return true;
}

function step([frames, draw]) {
  const { app, stage: st } = window.bard;
  const cam = st.camera;
  const V = cam.position.constructor;
  for (let k = 0; k < frames; k++) {
    app.frame(1 / 30, draw && k === frames - 1);
    window.__t += 1 / 30;
    // And the notes he plays as he goes.
    if (st.journey.s > window.__next) { window.__next += window.__gap; window.__play(); }
    cam.updateMatrixWorld(true);
    st.bard.group.updateMatrixWorld(true);
    let l = 9, r = -9, t = -9, b = 9;
    const p = new V();
    st.bard.headPivot.traverseVisible((o) => {
      const at = o.isMesh && o.geometry.attributes.position;
      if (at) for (let i = 0; i < at.count; i++) {
        p.fromBufferAttribute(at, i).applyMatrix4(o.matrixWorld).project(cam);
        l = Math.min(l, p.x); r = Math.max(r, p.x); t = Math.max(t, p.y); b = Math.min(b, p.y);
      }
    });
    if (!(r > l)) throw new Error('no hat to measure');
    const his = -st.bard.group.position.clone().applyMatrix4(cam.matrixWorldInverse).z;
    const right = new V().setFromMatrixColumn(cam.matrixWorld, 0);
    for (const c of window.__sown) {
      const deep = -c.at.clone().applyMatrix4(cam.matrixWorldInverse).z;
      if (deep < his) continue;
      const foot = c.at.clone().project(cam);
      const top = c.at.clone().add(new V(0, 0.5 * c.size, 0)).project(cam);
      const side = c.at.clone().addScaledVector(right, 0.42 * c.size).project(cam);
      const half = Math.abs(side.x - foot.x);
      // Some of it over the brim, and its flowers above the crown but its foot below it: it grows there.
      if (foot.x + half * 0.6 > l && foot.x - half * 0.6 < r && top.y > t && foot.y < t) {
        c.sec += 1 / 30;
        c.first ??= window.__t;
      }
    }
  }
  return st.journey.s - window.__stop;
}

await Promise.all(screens.map(async (screen) => {
  const [width, height] = screen.split('x').map(Number);
  for (let d = 0; d < DAYS; d++) for (let n = 0; n < STOPS; n++) {
    const ctx = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => { failed++; console.log('PAGEERROR', e.message); });
    await page.clock.setFixedTime(new Date(from + d * 86_400_000));
    await page.goto(BASE_URL);
    await page.waitForFunction(() => window.bard?.stage, null, { timeout: 60000 });
    if (await page.evaluate(setOut, [n, PLAIN, Boolean(SHOTS), VIEW])) {
      met++;
      for (let i = 0; i < 16; i++) {
        await page.evaluate(step, [15, Boolean(SHOTS)]);
        if (SHOTS) await page.screenshot({ path: `${SHOTS}/${screen}-${d}-${n}-${String(i).padStart(2, '0')}.png` });
      }
      const on = await page.evaluate(() => window.__sown.map((c) => {
        const at = window.bard.stage.placeOnRoad(c.at.x, c.at.z);
        return { s: at.s - window.__stop, right: at.right, sec: c.sec, first: c.first };
      }).filter((c) => c.sec > 0));
      const bad = on.filter((c) => c.sec > MOST);
      if (bad.length) failed++;
      const say = (c) => `${c.s.toFixed(1)}/${c.right.toFixed(1)} ${c.sec.toFixed(1)}s@${c.first.toFixed(1)}`;
      console.log(`${bad.length ? 'FAIL' : 'ok  '} ${screen} day ${d} stop ${n}: ${on.length} on his hat, ${bad.length} too long${on.length ? ` (m past the stop / m right, how long @ when): ${on.sort((a, b) => b.sec - a.sec).slice(0, 12).map(say).join(', ')}` : ''}`);
    }
    await ctx.close();
  }
}));
await browser.close();
console.log(`${met} ${PLAIN ? 'roads' : 'meetings'}, ${failed} with flowers on his hat`);
process.exit(failed || !met ? 1 : 0);
