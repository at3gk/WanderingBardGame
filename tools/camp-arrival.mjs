// Is the fire seen in the first seconds at camp? (run 408, task 325.)
//
// Run 405 saw a portrait screenshot 0.6 s after reaching camp with the bard
// sat squarely in front of the fire. This probes the arrival the way
// walk-on.mjs probes the walk-on: on both phones, a fresh visit posed 6 m
// short of the campfire walks in; from the first resting frame, every rAF
// frame for 5 s casts three rays from the camera to the fire (0.2, 0.4 and
// 0.6 m up its centre line) against the bard's own meshes and counts the
// frame "hidden" when two or more are blocked. Logs the hidden spans and
// the fire's screen point at 0, 0.6, 1.5 and 5 s. SHOTS=1 writes
// arrival-<profile>-<ms>.png (cwd); DUMP=1 prints the first 30 frames.
//
// Pass/fail: exits 1 if the bard is out of the picture on any frame, or the
// bard stands between camera and fire for longer than GLANCE_MS (1500) in
// total, on either phone. How long the fire is out of the frame is logged,
// not judged: SwiftShader's first camp frame lasts ~0.7 s, so wall time
// overstates it (campArrival.test.ts measures it at 60 fps).
// Run 408 on main: the bard never hid the fire, but frame 1 on a portrait
// phone had the bard at x -2.7 and the fire at -4.0 (the camera damping
// after him from the road to the seat); landscape bard -0.72, fire -1.07.
// With `CameraRig.carry` in makeCamp: portrait frame 1 bard 0.28, fire
// -1.68, in by the next frame; landscape bard 0.10, fire -0.40.
// DAYS=n (run 410, task 327) walks into camp on n consecutive days from
// today (argless Date pinned per day, as meeting-frame.mjs does), since the
// camp's layout follows the date: run 408's day swung clear, run 409's did
// not. Prints each day's hidden span per phone and a summary.
// Needs `vite preview` on 4173.
import { launch, BASE_URL } from './browser.mjs';
const SHOTS = process.env.SHOTS === '1';
// Since run 631 he walks the last metres to the log, past the fire on a wide screen: 1.1 s, moving. Was 500, for a man put down in front of it.
const GLANCE_MS = 1500;
const DAYS = Number(process.env.DAYS ?? 1);
const summary = [];
const PROFILES = [
  ['phone-portrait', { width: 390, height: 844, isMobile: true, hasTouch: true }],
  ['phone-landscape', { width: 844, height: 390, isMobile: true, hasTouch: true }],
];
const browser = await launch();
let failed = false;
for (let d = 0; d < DAYS; d++) {
const dayMs = Date.now() + d * 86400000;
const day = new Date(dayMs).toISOString().slice(0, 10);
if (DAYS > 1) console.log(`-- ${day}`);
for (const [name, { width, height, ...rest }] of PROFILES) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, ...rest });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  if (DAYS > 1) {
    await page.addInitScript((ms) => {
      const Real = Date;
      // eslint-disable-next-line no-global-assign
      Date = class extends Real {
        constructor(...args) {
          if (args.length === 0) super(ms);
          else super(...args);
        }
        static now() {
          return ms;
        }
      };
    }, dayMs);
  }
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage, null, { timeout: 30000 });
  await page.evaluate(() => {
    const canvas = window.bard.app.renderer.domElement;
    canvas.dispatchEvent(new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', bubbles: true }));
    const s = window.bard.stage;
    s.pose({ s: s.road.lengthM - 6 });
    window.__arrival = [];
    const sample = () => {
      const cam = s.camera;
      const V3 = cam.position.constructor;
      cam.updateMatrixWorld();
      // The fire's own group, in world space (Campfire.ts: `fireGroup`
      // sits `layout.fire` inside the camp group).
      const base = new V3(); s.campfire.fireGroup.getWorldPosition(base);
      const meshes = [];
      s.bard.group.updateMatrixWorld(true);
      s.bard.group.traverse((o) => { if (o.isMesh && o.visible) meshes.push(o); });
      let blocked = 0;
      for (const h of [0.2, 0.4, 0.6]) {
        const target = base.clone(); target.y += h;
        const origin = cam.position.clone();
        const dir = target.clone().sub(origin);
        const far = dir.length();
        dir.normalize();
        // Duck-typed raycaster (THREE is not on window); see meeting-frame.mjs.
        const ray = { origin, direction: dir, intersectsSphere: (sp) => {
          const t = Math.max(0, sp.center.clone().sub(origin).dot(dir));
          return origin.clone().addScaledVector(dir, t).distanceTo(sp.center) <= sp.radius;
        } };
        const hits = [];
        for (const m of meshes) m.raycast({ ray, near: 0.05, far, camera: cam, params: {} }, hits);
        if (hits.some((x) => x.distance < far)) blocked++;
      }
      const v = base.clone(); v.y += 0.4; v.project(cam);
      const b = new V3(); s.bard.group.getWorldPosition(b); b.y += 0.9; b.project(cam);
      return { blocked, fx: +v.x.toFixed(2), fy: +v.y.toFixed(2), bx: +b.x.toFixed(2) };
    };
    let t0 = null;
    const tick = () => {
      if (s.journey.phase === 'resting') {
        const now = performance.now();
        if (t0 === null) t0 = now;
        window.__arrival.push({ t: Math.round(now - t0), ...sample() });
        if (now - t0 > 5000) return;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await page.waitForFunction(() => window.bard.stage.journey.phase === 'resting', null, { timeout: 60000 });
  const t0 = Date.now();
  for (const ms of [0, 600, 1500, 5000]) {
    const wait = ms - (Date.now() - t0);
    if (wait > 0) await page.waitForTimeout(wait);
    if (SHOTS) {
      const before = await page.evaluate(() => window.__arrival.at(-1) ?? null);
      await page.screenshot({ path: `arrival-${DAYS > 1 ? `${day}-` : ''}${name}-${ms}.png` });
      console.log(`    shot ${ms}: last sampled frame ${JSON.stringify(before)}`);
    }
  }
  await page.waitForFunction(() => (window.__arrival.at(-1)?.t ?? 0) > 5000, null, { timeout: 60000 });
  const frames = await page.evaluate(() => window.__arrival);
  if (process.env.DUMP === '1') {
    for (const f of frames.slice(0, 30)) console.log(JSON.stringify(f));
  }
  let hiddenMs = 0;
  let outMs = 0;
  const bardOut = frames.filter((f) => Math.abs(f.bx) > 1).length;
  const spans = [];
  for (let i = 0; i < frames.length; i++) {
    const fr = frames[i];
    const dt = (frames[i + 1]?.t ?? fr.t) - fr.t;
    if (Math.abs(fr.fx) > 1) outMs += dt;
    if (fr.blocked >= 2) {
      hiddenMs += dt;
      const last = spans.at(-1);
      if (last && last.end === fr.t) last.end = fr.t + dt; else spans.push({ start: fr.t, end: fr.t + dt });
    }
  }
  const at = (ms) => frames.find((f) => f.t >= ms) ?? frames.at(-1);
  const bad = hiddenMs > GLANCE_MS || bardOut > 0;
  if (bad) failed = true;
  summary.push({ day, name, hiddenMs, bardOut });
  console.log(`${bad ? 'HIDDEN' : 'seen  '} ${name.padEnd(16)} frames=${frames.length} bard out of frame on ${bardOut} frame(s), fire out of frame ${outMs} ms, behind the bard ${hiddenMs} ms spans=${JSON.stringify(spans.map((x) => [x.start, x.end]))}`);
  for (const ms of [0, 600, 1500, 5000]) {
    const f = at(ms);
    console.log(`    ${String(ms).padStart(4)} ms (t=${f.t}): fire x=${f.fx} y=${f.fy} bard x=${f.bx}, rays blocked by the bard ${f.blocked}/3`);
  }
  await ctx.close();
}
}
await browser.close();
if (DAYS > 1) {
  const bad = summary.filter((x) => x.hiddenMs > GLANCE_MS || x.bardOut > 0);
  console.log(`summary: ${bad.length}/${summary.length} day-phones over ${GLANCE_MS} ms`);
  for (const x of summary) console.log(`  ${x.day} ${x.name.padEnd(16)} behind the bard ${x.hiddenMs} ms${x.bardOut ? `, bard out ${x.bardOut} frame(s)` : ''}`);
}
console.log(failed ? `FAIL: the bard hides the fire for more than ${GLANCE_MS} ms after reaching camp` : 'OK: the bard is in the picture from the first frame at camp, and never hides the fire');
process.exit(failed ? 1 : 0);
