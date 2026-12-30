// Does a clump of the lane's flowers grow out of his hat at a busk? (M132, run 562.)
// Sows a clump for every quarter metre he could have played at on the way to each day's
// busk, both sides of the lane, at the lowest and the highest note: a worst case no tune
// reaches. Then it raises the busk with its whole crowd, lets the camera settle, and asks which
// clumps lie over or behind a head on the picture, his or a listener's.
//
// Usage: npm run build && npx vite preview &  node tools/busk-flowers.mjs
// DAYS=3 VIEWPORT=360x740,844x390 FROM=2026-12-29. SHOTS=<dir> for pictures. Under a minute.
import fs from 'node:fs';
import { launch, BASE_URL } from './browser.mjs';

const DAYS = Number(process.env.DAYS ?? 3);
const SHOTS = process.env.SHOTS;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const from = Date.parse(`${process.env.FROM ?? new Date().toISOString().slice(0, 10)}T15:00:00Z`);
const screens = (process.env.VIEWPORT ?? '360x740,390x844,844x390,820x1180').split(',');
const browser = await launch();
let failed = 0;
let busks = 0;
await Promise.all(screens.map(async (screen) => {
  const [width, height] = screen.split('x').map(Number);
  for (let d = 0; d < DAYS; d++) {
    const ctx = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => { failed++; console.log('PAGEERROR', e.message); });
    await page.clock.setFixedTime(new Date(from + d * 86_400_000));
    await page.goto(BASE_URL);
    await page.waitForFunction(() => window.bard?.stage, null, { timeout: 30000 });
    await page.evaluate(() => {
      const st = window.bard.stage;
      st.hud.putSignAway();
      const stop = st.road.stops.find((x) => x.kind === 'busk');
      window.__stop = stop.s;
      st.pose({ s: stop.s - 4 });
      const s = st.journey.s;
      const sown = (window.__sown = []);
      const open = st.blooms.open.bind(st.blooms);
      st.blooms.open = (at, size, colour) => { sown.push({ at: at.clone(), size }); open(at, size, colour); };
      for (const semitone of [0, 19]) for (let back = 24; back >= 0; back -= 0.25) for (let side = 0; side < 2; side++) {
        st.journey.s = s - back;
        st.bloom({ semitone });
      }
      st.blooms.open = open;
      st.pose({ s, phase: 'busking' });
      st.bard.pluck(1);
    });
    busks++;
    await page.waitForTimeout(3500);
    const r = await page.evaluate(() => {
      const st = window.bard.stage, cam = st.camera;
      cam.updateMatrixWorld(true);
      const V = cam.position.constructor;
      const box = (points) => {
        const b = { l: 9, r: -9, b: 9, t: -9 };
        for (const p of points) {
          if (-p.clone().applyMatrix4(cam.matrixWorldInverse).z < 0.2) return null;
          p.project(cam);
          b.l = Math.min(b.l, p.x); b.r = Math.max(b.r, p.x); b.b = Math.min(b.b, p.y); b.t = Math.max(b.t, p.y);
        }
        return b;
      };
      const deep = (at) => -at.clone().applyMatrix4(cam.matrixWorldInverse).z;
      const vertices = (root) => {
        const points = [];
        root.updateMatrixWorld(true);
        root.traverseVisible((o) => {
          const at = o.isMesh && o.geometry.attributes.position;
          if (at) for (let i = 0; i < at.count; i++) points.push(new V().fromBufferAttribute(at, i).applyMatrix4(o.matrixWorld));
        });
        return points;
      };
      const of = (person) => ({ ...box(vertices(person.headPivot)), depth: deep(person.group.position) });
      // Everybody where they will stand, whoever has come over yet.
      for (const { person, angle, radius } of st.listenerSlots) {
        person.group.visible = true;
        st.standCreature(person, { bearing: angle - st.subject.heading, radius }, st.subject);
      }
      const heads = [['him', of(st.bard)], ...st.listenerSlots.map((l) => [l.person.kind, of(l.person)])];
      // A head measured as nothing would pass every clump.
      const lost = heads.filter(([, f]) => !(f.r > f.l && f.t > f.b)).map(([who]) => who);
      const hits = {};
      const right = new V().setFromMatrixColumn(cam.matrixWorld, 0);
      const meets = (b, f) => b.l < f.r && b.r > f.l && b.b < f.t && b.t > f.b;
      let seen = 0;
      for (const { at, size } of window.__sown) {
        const b = box([-0.42, 0.42].flatMap((dx) => [0, 0.5].map((dy) => at.clone().addScaledVector(right, dx * size).add(new V(0, dy * size, 0)))));
        if (!b) continue;
        const p = st.placeOnRoad(at.x, at.z);
        const name = `${(p.s - window.__stop).toFixed(1)}/${p.right.toFixed(1)}`;
        if (b.r > -1 && b.l < 1 && b.t > -1 && b.b < 1) seen++;
        for (const [who, f] of heads) if (meets(b, f)) (hits[`${deep(at) > f.depth ? 'behind' : 'in front of'} ${who}`] ??= new Set()).add(name);
      }
      return { hits: Object.entries(hits).map(([k, v]) => `${k}: ${[...v].join(' ')}`), lost, seen, sown: window.__sown.length, heads: heads.length };
    });
    const bad = r.hits.length || r.lost.length || r.heads < 4 || !r.sown;
    if (bad) failed++;
    console.log(`${bad ? 'FAIL' : 'ok  '} ${screen} day ${d}, ${r.heads} heads, ${r.seen} of ${r.sown} clumps in the picture${r.lost.length ? `; not measured: ${r.lost.join(' ')}` : ''}`);
    for (const hit of r.hits) console.log(`       ${hit} (m past the stop / m right)`);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${screen}-${d}.png` });
    await ctx.close();
  }
}));
await browser.close();
console.log(`${busks} busks, ${failed} with flowers in the way`);
process.exit(failed || !busks ? 1 : 0);
