// Does a near tree hang over a meeting's picture? (M195, run 614.)
// Stands the settled shot of every meeting on DAYS=16 days' roads and looks for a tree within NEAR=26 m
// of the eye that is in the frame and cut by its top edge: a bough with no tree to it.
// Before run 614, at 360x740: 2 of 31 meetings, both in the first three days.
//
// Usage: npm run build && npx vite preview &  node tools/meeting-sky.mjs
// About 60 s. FROM=0 VIEWPORT=360x740 (844x390 cuts trees by the side as well, and is only told). ALLOW=0. SHOTS=<dir>: a picture of each one found.
import fs from 'node:fs';
import { launch, BASE_URL } from './browser.mjs';

const DAYS = Number(process.env.DAYS ?? 16);
const FROM = Number(process.env.FROM ?? 0);
const NEAR = Number(process.env.NEAR ?? 26);
const ALLOW = Number(process.env.ALLOW ?? 0);
const [width, height] = (process.env.VIEWPORT ?? '360x740').split('x').map(Number);
const { SHOTS } = process.env;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const queue = Array.from({ length: DAYS }, (_, d) => d + FROM);
const browser = await launch();
let meetings = 0;
let cut = 0;
let errors = 0;

function lookAt([s, NEAR]) {
  const { app, stage: st } = window.bard;
  app.stop();
  window.now ??= performance.now();
  performance.now = () => window.now;
  const step = (n, draw = false) => {
    for (let k = 0; k < n; k++) {
      window.now += 1000 / 30;
      app.frame(1 / 30, draw && k === n - 1);
    }
  };
  window.bard.pose({ s: s - 4 });
  st.setPhase('walking');
  step(20);
  st.rig.setMood('encounter', 0.01);
  for (let k = 0; k < 60; k++) st.rig.update(st.subject, 1 / 10, () => -99);
  const cam = st.camera;
  cam.updateMatrixWorld(true);
  const V = cam.position.constructor;
  const M = cam.matrixWorld.constructor;
  const p = new V(), m = new M();
  const found = [];
  st.scene?.updateMatrixWorld?.(true);
  let root = st.bard.group;
  while (root.parent) root = root.parent;
  root.traverseVisible((o) => {
    if (!o.isInstancedMesh || !o.name.startsWith('tree-')) return;
    o.updateWorldMatrix(true, false);
    const at = o.geometry.attributes.position;
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m);
      m.premultiply(o.matrixWorld);
      p.setFromMatrixPosition(m);
      const far = Math.hypot(p.x - cam.position.x, p.z - cam.position.z);
      if (far > NEAR) continue;
      let over = 0, inside = 0, low = 1;
      for (let k = 0; k < at.count; k++) {
        p.fromBufferAttribute(at, k).applyMatrix4(m).applyMatrix4(cam.matrixWorldInverse);
        if (p.z > -0.1) continue;
        p.applyMatrix4(cam.projectionMatrix);
        if (Math.abs(p.x) > 1) continue;
        if (p.y > 1) over++;
        else if (p.y > -1) { inside++; low = Math.min(low, p.y); }
      }
      if (over && inside) {
        found.push(`${o.name} ${far.toFixed(1)} m, down to ${low.toFixed(2)}`);
      }
    }
  });
  app.frame(1 / 1000, true);
  return found;
}

async function day(d) {
  const ctx = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { errors++; console.log('PAGEERROR', e.message); });
  await page.clock.setFixedTime(new Date(Date.UTC(2026, 11, 30 + d, 15)));
  await page.addInitScript(() => {
    delete window.AudioContext;
    delete window.webkitAudioContext;
    localStorage.setItem('wb.quality.v1', 'low');
  });
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage?.world?.waterReady, null, { timeout: 60000 });
  const stops = await page.evaluate(() => window.bard.stage.road.stops
    .filter((s) => s.kind === 'encounter' || s.kind === 'crossroads').map((s) => s.s));
  for (const s of stops) {
    const found = await page.evaluate(lookAt, [s, NEAR]);
    meetings++;
    if (!found.length) continue;
    cut++;
    console.log(`day ${d} at ${Math.round(s)}: ${found.join('; ')}`);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${d}-${Math.round(s)}.png` });
  }
  await ctx.close();
}
await Promise.all([0, 1, 2].map(async () => {
  while (queue.length) await day(queue.shift());
}));
await browser.close();
const ok = meetings > 0 && !errors && (cut <= ALLOW || width > height);
console.log(`${cut} of ${meetings} meetings have a cut tree over them. ${ok ? 'PASS' : 'FAIL'}`);
process.exit(ok ? 0 : 1);
