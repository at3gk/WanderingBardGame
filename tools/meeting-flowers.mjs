// Do the lane's flowers stand in front of whoever is met? (M120, run 550.)
// Sows a clump for every half metre the bard could have played at on the way to each
// day's first meetings, both sides of the lane and at the tallest, a worst case no tune reaches.
// Then it raises the meeting, lets the camera settle and asks which clumps lie nearer than
// a figure and over it on the picture, and which are so near the lens that they fill a
// fifth of it. Exits 1 if any does.
//
// Usage: npm run build && npx vite preview &  node tools/meeting-flowers.mjs
// DAYS=3 STOPS=2 VIEWPORT=360x740,844x390 FROM=2026-12-29. SHOTS=<dir> for pictures. Under a minute.
import fs from 'node:fs';
import { launch, BASE_URL } from './browser.mjs';

const DAYS = Number(process.env.DAYS ?? 3);
const STOPS = Number(process.env.STOPS ?? 2);
const SHOTS = process.env.SHOTS;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const from = Date.parse(`${process.env.FROM ?? new Date().toISOString().slice(0, 10)}T15:00:00Z`);
const screens = (process.env.VIEWPORT ?? '360x740,390x844,844x390,820x1180').split(',');
const browser = await launch();
let failed = 0;
let met = 0;
await Promise.all(screens.map(async (screen) => {
  const [width, height] = screen.split('x').map(Number);
  for (let d = 0; d < DAYS; d++) {
    const ctx = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => { failed++; console.log('PAGEERROR', e.message); });
    await page.clock.setFixedTime(new Date(from + d * 86_400_000));
    await page.goto(BASE_URL);
    await page.waitForFunction(() => window.bard?.stage, null, { timeout: 30000 });
    for (let n = 0; n < STOPS; n++) {
      const stood = await page.evaluate((n) => {
        const st = window.bard.stage;
        const stop = st.road.stops.filter((x) => x.kind === 'encounter' || x.kind === 'crossroads')[n];
        if (!stop) return false;
        for (const c of st.creatures.values()) c.group.visible = false;
        st.creatureDrift = null;
        st.shown.length = 0;
        // Where he really halts: ARRIVE_RADIUS short of the stop's own mark.
        st.pose({ s: stop.s - 4 });
        const s = st.journey.s;
        const sown = (window.__sown = []);
        const open = st.blooms.open.bind(st.blooms);
        st.blooms.open = (at, size, colour) => { sown.push({ at: at.clone(), size }); open(at, size, colour); };
        for (let back = 22; back >= 0; back -= 0.5) for (let side = 0; side < 2; side++) {
          st.journey.s = s - back;
          st.bloom({ semitone: 19 });
        }
        st.blooms.open = open;
        st.journey.s = s;
        window.__stop = stop.s;
        st.currentStop = stop;
        st.setPhase('encounter');
        return Boolean(st.creatureDrift || st.shown.length);
      }, n);
      if (!stood) continue;
      met++;
      await page.waitForTimeout(3500);
      const r = await page.evaluate(() => {
        const st = window.bard.stage, cam = st.camera;
        cam.updateMatrixWorld(true);
        const V = cam.position.constructor;
        const box = (points) => {
          const b = { l: 9, r: -9, b: 9, t: -9, near: 1e9 };
          for (const p of points) {
            const z = -p.clone().applyMatrix4(cam.matrixWorldInverse).z;
            if (z < 0.2) return null;
            b.near = Math.min(b.near, z);
            p.project(cam);
            b.l = Math.min(b.l, p.x); b.r = Math.max(b.r, p.x); b.b = Math.min(b.b, p.y); b.t = Math.max(b.t, p.y);
          }
          return b;
        };
        const groups = st.creatureDrift ? [st.creatures.get(st.creatureDrift.figure).group] : st.shown.map((p) => p.group);
        const figures = groups.map((group) => {
          const points = [];
          group.updateMatrixWorld(true);
          group.traverse((o) => {
            if (!o.isMesh || !o.visible) return;
            o.geometry.computeBoundingBox();
            const { min, max } = o.geometry.boundingBox;
            for (let i = 0; i < 8; i++) points.push(new V(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z).applyMatrix4(o.matrixWorld));
          });
          const depth = -group.position.clone().applyMatrix4(cam.matrixWorldInverse).z;
          return { ...box(points), depth };
        });
        const over = [];
        const lens = [];
        for (const { at, size } of window.__sown) {
          const right = new V().setFromMatrixColumn(cam.matrixWorld, 0);
          const b = box([-0.42, 0.42].flatMap((dx) => [0, 0.5].map((dy) => at.clone().addScaledVector(right, dx * size).add(new V(0, dy * size, 0)))));
          if (!b) continue;
          const side = st.placeOnRoad(at.x, at.z);
          const where = `${(side.s - window.__stop).toFixed(1)}/${side.right.toFixed(1)}`;
          const seen = (Math.min(1, b.r) - Math.max(-1, b.l)) / 2;
          if (seen > 0.2 && b.t > -1 && b.b < 1) lens.push(where);
          if (figures.some((f) => b.near < f.depth && b.l < f.r && b.r > f.l && b.b < f.t && b.t > f.b)) over.push(where);
        }
        return { over, lens, line: st.hud.journalLine.textContent.slice(0, 40), who: st.creatureDrift?.figure ?? `${groups.length} people` };
      });
      const bad = r.over.length || r.lens.length;
      if (bad) failed++;
      console.log(`${bad ? 'FAIL' : 'ok  '} ${screen} day ${d} stop ${n} ${r.who} "${r.line}" ${r.over.length ? `over them (m past the stop / m right): ${r.over.join(' ')}` : ''} ${r.lens.length ? `in the lens: ${r.lens.join(' ')}` : ''}`);
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/${screen}-${d}-${n}.png` });
      await page.evaluate(() => window.bard.stage.resume());
      await page.waitForTimeout(200);
    }
    await ctx.close();
  }
}));
await browser.close();
console.log(`${met} meetings, ${failed} with flowers in the way`);
process.exit(failed || !met ? 1 : 0);
