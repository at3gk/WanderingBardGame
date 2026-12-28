// The village as somebody walking up to it sees it (M55, run 485).
//
// Stands the bard BACK metres (default 34) short of each cottage on DAYS days
// (default 3) from FROM (default today), at each of HOURS (default 0.5,0.88),
// and says how wide the house is on the screen and what the frame costs in draws,
// with the houses and without. Fails if most houses on the camera's
// side are out of the picture (the others are seen from further off, or held sideways).
// Then the wall on the side the camera sees: a cream wall in shade must not come out
// navy (M116, run 546), so its blue may be at most 1.45 times its red by day.
// SHOTS=<dir> writes village-<day>-<s>-<hour>.png. VIEWPORT=360x740.
// Needs `vite preview` on 4173. About 60 s.
import { launch, BASE_URL } from './browser.mjs';

const [width, height] = (process.env.VIEWPORT ?? '360x740').split('x').map(Number);
const DAYS = Number(process.env.DAYS ?? 3);
const BACK = Number(process.env.BACK ?? 34);
const HOURS = (process.env.HOURS ?? '0.5,0.88').split(',').map(Number);
const SHOTS = process.env.SHOTS;
const from = process.env.FROM ? Date.parse(`${process.env.FROM}T12:00:00Z`) : Date.now();
const browser = await launch();
let seen = 0;
let all = 0;
let failed = false;
try {
  // Three days at a time, each on its own page.
  const days = Array.from({ length: DAYS }, (_, d) => d);
  await Promise.all([0, 1, 2].map(async () => { for (let d; (d = days.shift()) !== undefined; ) await look(d); }));

  async function look(d) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    page.on('pageerror', (e) => { failed = true; console.log('PAGEERROR', e.message); });
    await page.addInitScript((ms) => {
      const Real = Date;
      globalThis.Date = class extends Real {
        constructor(...a) { a.length ? super(...a) : super(Real.now() + ms); }
        static now() { return Real.now() + ms; }
      };
    }, Math.round(from - Date.now() + d * 86_400_000));
    await page.goto(BASE_URL);
    await page.waitForFunction(() => window.bard?.stage?.world?.puddleFill === 1, null, { timeout: 60000 });
    const road = await page.evaluate(() => {
      const st = window.bard.stage;
      return { bands: st.road.bands.map((b) => `${b.biomeId} ${b.startS.toFixed(0)}-${b.endS.toFixed(0)}`), homes: st.world.cottages.map((c) => c.s) };
    });
    const date = new Date(from + d * 86_400_000).toISOString().slice(0, 10);
    console.log(date, road.bands.join(', '), '| cottages at', road.homes.map((s) => s.toFixed(0)).join(' ') || 'none');
    for (const s of road.homes) {
      for (const hour of HOURS) {
        const r = await page.evaluate(async ({ s, hour, back }) => {
          const { stage: st, app } = window.bard;
          st.hud.putSignAway?.();
          st.pose({ s: Math.max(0, s - back), dayFraction: hour, phase: 'walking' });
          // Stood still, or the sun goes back to this metre's own hour.
          st.walking = false;
          await new Promise((done) => setTimeout(done, 1500));
          const camera = st.camera;
          const site = st.world.cottages.find((c) => c.s === s);
          const V = camera.position.constructor;
          let l = 1; let r = -1;
          for (const [x, z] of [[-2.8, -1.9], [2.8, -1.9], [-2.8, 1.9], [2.8, 1.9]]) {
            const p = new V(
              site.x + (Math.cos(site.rotation) * x + Math.sin(site.rotation) * z) * site.scale,
              site.y + 2,
              site.z + (-Math.sin(site.rotation) * x + Math.cos(site.rotation) * z) * site.scale,
            ).project(camera);
            l = Math.min(l, Math.max(-1, p.x)); r = Math.max(r, Math.min(1, p.x));
          }
          const draws = (homes) => {
            const off = [];
            if (!homes) st.world.group.traverse((o) => { if (o.name.startsWith('cottage') && o.visible) { o.visible = false; off.push(o); } });
            app.renderer.info.autoReset = false;
            app.renderer.info.reset();
            app.renderFrame(st.scene, camera);
            const n = app.renderer.info.render.calls;
            for (const o of off) o.visible = true;
            app.renderer.info.autoReset = true;
            return n;
          };
          // The end wall that faces the camera, at spots clear of its windows.
          const gl = app.renderer.getContext();
          const end = Math.sign(
            (camera.position.x - site.x) * Math.cos(site.rotation) - (camera.position.z - site.z) * Math.sin(site.rotation),
          );
          app.renderFrame(st.scene, camera);
          const wall = [];
          for (const [y, z] of [[1.2, 1.3], [1.2, -1.3], [1.8, 1.3], [1.8, -1.3], [1.5, 1.3], [1.5, -1.3]]) {
            const x = 2.6 * end;
            const p = new V(
              site.x + (Math.cos(site.rotation) * x + Math.sin(site.rotation) * z) * site.scale,
              site.y + y * site.scale,
              site.z + (-Math.sin(site.rotation) * x + Math.cos(site.rotation) * z) * site.scale,
            ).project(camera);
            if (Math.abs(p.x) > 1 || Math.abs(p.y) > 1) continue;
            const px = new Uint8Array(4);
            gl.readPixels((p.x * 0.5 + 0.5) * gl.drawingBufferWidth, (p.y * 0.5 + 0.5) * gl.drawingBufferHeight, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
            wall.push([px[0], px[1], px[2]]);
          }
          wall.sort((a, b) => a[2] / (a[0] + 1) - b[2] / (b[0] + 1));
          return { wall: wall[wall.length >> 1] ?? null, wide: Math.max(0, r - l) / 2, near: site.u < 0, without: draws(false), with: draws(true) };
        }, { s, hour, back: BACK });
        if (hour === HOURS[0] && r.near) { all += 1; if (r.wide > 0.08) seen += 1; }
        console.log(`  ${s.toFixed(0)} m ${r.near ? 'near side' : 'far side'} at ${hour}: ${(r.wide * 100).toFixed(0)}% of the width, draws ${r.without} -> ${r.with}`);
        if (r.wall && r.near) {
          const navy = hour > 0.25 && hour < 0.8 && r.wall[2] > (r.wall[0] + 1) * 1.45;
          console.log(`    its wall is rgb ${r.wall.join(' ')}${navy ? '  NAVY' : ''}`);
          if (navy) failed = true;
        }
        if (SHOTS) await page.screenshot({ path: `${SHOTS}/village-${date}-${s.toFixed(0)}-${hour}.png` });
      }
    }
    await context.close();
  }
} finally {
  await browser.close();
}
console.log(`${seen} of ${all} cottages in the picture on the near side, from ${BACK} m`);
process.exit(failed || (all > 0 && seen < all * 0.6) ? 1 : 0);
