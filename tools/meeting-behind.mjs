// Does a rock, a log, reeds or a bush grow out of whoever is met? (M214, run 628.)
// Walks him up to every meeting on DAYS=16 days' roads, lets the shot settle, and looks for a big thing
// within NEAR=10 m behind them whose outline meets theirs on the screen: a grey rock on a grey dog's back.
// Low ground cover (grass, ferns, flowers) is left out: it stands at everybody's feet.
//
// Usage: npm run build && npx vite preview &  node tools/meeting-behind.mjs
// About 60 s. FROM=0 VIEWPORT=360x740 (844x390 is a wider shot, and only told). SHOTS=<dir>: a picture of each.
import fs from 'node:fs';
import { launch, BASE_URL } from './browser.mjs';

const DAYS = Number(process.env.DAYS ?? 16);
const FROM = Number(process.env.FROM ?? 0);
const NEAR = Number(process.env.NEAR ?? 10);
const [width, height] = (process.env.VIEWPORT ?? '360x740').split('x').map(Number);
const { SHOTS } = process.env;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const queue = Array.from({ length: DAYS }, (_, d) => d + FROM);
const browser = await launch();
let meetings = 0;
let bad = 0;
let errors = 0;

function lookAt([s, NEAR]) {
  const { app, stage: st } = window.bard;
  app.stop();
  window.now ??= performance.now();
  performance.now = () => window.now;
  const step = (n) => {
    for (let k = 0; k < n; k++) {
      window.now += 1000 / 60;
      if (st.performance) st.performance.meter = 1;
      app.frame(1 / 60, false);
    }
  };
  // Who it is settles on the way there, so they are walked up to.
  for (const m of [60, 40, 20, 8]) {
    window.bard.pose({ s: s - 4 - m });
    st.setPhase('walking');
    step(12);
  }
  for (let k = 0; k < 300 && st.journey.phase === 'walking'; k++) step(1);
  step(150);
  const drift = st.creatureDrift;
  const who = st.shown.length ? st.shown.map((p) => p.group) : drift && !drift.departing ? [st.creatures.get(drift.figure).group] : [];
  const cam = st.camera;
  cam.updateMatrixWorld(true);
  const V = cam.position.constructor;
  const M = cam.matrixWorld.constructor;
  const p = new V(), m = new M();
  const frame = () => ({ l: 9, r: -9, b: 9, t: -9 });
  const add = (box) => {
    p.applyMatrix4(cam.matrixWorldInverse);
    if (p.z > -0.1) return;
    p.applyMatrix4(cam.projectionMatrix);
    box.l = Math.min(box.l, p.x); box.r = Math.max(box.r, p.x); box.b = Math.min(box.b, p.y); box.t = Math.max(box.t, p.y);
  };
  const people = who.map((g) => {
    g.updateMatrixWorld(true);
    const box = frame();
    g.traverseVisible((o) => {
      const at = o.isMesh && !o.isInstancedMesh && o.geometry.attributes.position;
      if (!at || o.material.transparent) return;
      for (let k = 0; k < at.count; k++) add((p.fromBufferAttribute(at, k).applyMatrix4(o.matrixWorld), box));
    });
    return { ...box, far: Math.hypot(g.position.x - cam.position.x, g.position.z - cam.position.z) };
  });
  const found = [];
  const half = Math.tan((cam.fov * Math.PI) / 360) * cam.aspect;
  const where = people.map((w) => `${w.far.toFixed(1)}m ${(w.l * half).toFixed(2)}..${(w.r * half).toFixed(2)}`).join(', ');
  let root = st.bard.group;
  while (root.parent) root = root.parent;
  root.traverseVisible((o) => {
    if (!o.isInstancedMesh || !/^(rock|log|shrub|bush|reed|bankreed)/.test(o.name)) return;
    o.updateWorldMatrix(true, false);
    const at = o.geometry.attributes.position;
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m);
      m.premultiply(o.matrixWorld);
      p.setFromMatrixPosition(m);
      const far = Math.hypot(p.x - cam.position.x, p.z - cam.position.z);
      const near = people.find((who) => far > who.far - 1 && far < who.far + NEAR);
      if (!near) continue;
      const box = frame();
      for (let k = 0; k < at.count; k++) add((p.fromBufferAttribute(at, k).applyMatrix4(m), box));
      for (const who of people) {
        const w = Math.min(box.r, who.r) - Math.max(box.l, who.l);
        const h = Math.min(box.t, who.t) - Math.max(box.b, who.b);
        // A sliver is nothing: a tenth of their breadth, and above their knees.
        if (w > (who.r - who.l) * 0.1 && h > 0 && box.t > who.b + (who.t - who.b) * 0.3) {
          found.push(`${o.name} ${(far - who.far).toFixed(1)} m behind, ${Math.round((100 * w) / (who.r - who.l))}% of their breadth`);
          break;
        }
      }
    }
  });
  app.frame(1 / 1000, true);
  const stood = people.length;
  st.resume();
  return { found, stood, where };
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
    const { found, stood, where } = await page.evaluate(lookAt, [s, NEAR]);
    if (!stood) continue;
    meetings++;
    if (process.env.ALL) console.log(d, Math.round(s), where);
    if (!found.length) continue;
    bad++;
    console.log(`day ${d} at ${Math.round(s)} (stands ${where}): ${found.join('; ')}`);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${d}-${Math.round(s)}.png` });
  }
  await ctx.close();
}
await Promise.all([0, 1, 2].map(async () => {
  while (queue.length) await day(queue.shift());
}));
await browser.close();
const ok = meetings > 0 && !errors && (bad === 0 || width > height);
console.log(`${bad} of ${meetings} meetings have something growing out of whoever is met. ${ok ? 'PASS' : 'FAIL'}`);
process.exit(ok ? 0 : 1);
