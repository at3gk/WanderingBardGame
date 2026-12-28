// The first picture of a leg, on DAYS days (default 12) from FROM (default
// today): is a tree's crown cut off by the top of the frame (M61, run 491)?
//
// The road opens with the bard standing still while the first note waits, so
// this one frame is looked at longest. A crown that hangs in from above with
// no trunk under it reads as a floating rock. For every tree near the start it
// projects the crown (everything above 45% of the tree's height) and fails if
// one covers more than 2% of the picture while running well off its top (a whole
// tree that brushes the edge is fine).
// It also reads how light the land is between the words and the staff (run 524):
// the middle value there, 0 to 255, must reach MIN_LAND (default 65; it was
// 47 on a forest road). Every leg opens at the darkest hour of the day.
// SHOTS=<dir> writes opening-<day>.png. VIEWPORT=390x844 (default).
// Needs `vite preview` on 4173. About 40 s for 12 days.
import { launch, BASE_URL } from './browser.mjs';

const [width, height] = (process.env.VIEWPORT ?? '390x844').split('x').map(Number);
const DAYS = Number(process.env.DAYS ?? 12);
const MIN_LAND = Number(process.env.MIN_LAND ?? 65);
const SHOTS = process.env.SHOTS;
const from = process.env.FROM ? Date.parse(`${process.env.FROM}T12:00:00Z`) : Date.now();
const browser = await launch();
let bad = 0;
try {
  const days = Array.from({ length: DAYS }, (_, d) => d);
  await Promise.all([0, 1, 2].map(async () => { for (let d; (d = days.shift()) !== undefined; ) await look(d); }));

  async function look(d) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    page.on('pageerror', (e) => { bad += 1; console.log('PAGEERROR', e.message); });
    await page.addInitScript((ms) => {
      const Real = Date;
      globalThis.Date = class extends Real {
        constructor(...a) { a.length ? super(...a) : super(Real.now() + ms); }
        static now() { return Real.now() + ms; }
      };
    }, Math.round(from - Date.now() + d * 86_400_000));
    await page.goto(BASE_URL);
    await page.waitForFunction(() => window.bard?.stage?.world?.puddleFill === 1, null, { timeout: 60000 });
    await page.waitForTimeout(1200);
    const found = await page.evaluate(() => {
      const { stage: st } = window.bard;
      const camera = st.camera;
      camera.updateMatrixWorld();
      const V = camera.position.constructor;
      const p = new V();
      const m = camera.matrixWorld.clone();
      const out = [];
      st.world.group.updateMatrixWorld(true);
      st.world.group.traverse((o) => {
        if (!o.isInstancedMesh || !o.name.startsWith('tree-')) return;
        const at = o.geometry.attributes.position;
        o.geometry.computeBoundingBox();
        const crownFrom = o.geometry.boundingBox.max.y * 0.45;
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, m);
          m.premultiply(o.matrixWorld);
          p.setFromMatrixPosition(m);
          const away = p.distanceTo(camera.position);
          if (away > 60) continue;
          let l = 9, r = -9, b = 9, t = -9;
          for (let v = 0; v < at.count; v++) {
            if (at.getY(v) < crownFrom) continue;
            p.fromBufferAttribute(at, v).applyMatrix4(m).applyMatrix4(camera.matrixWorldInverse);
            if (p.z > -0.3) continue;
            p.applyMatrix4(camera.projectionMatrix);
            l = Math.min(l, p.x); r = Math.max(r, p.x); b = Math.min(b, p.y); t = Math.max(t, p.y);
          }
          const w = Math.min(1, r) - Math.max(-1, l);
          const h = Math.min(1, t) - Math.max(-1, b);
          if (w <= 0 || h <= 0 || t <= 1.06) continue;
          const share = (w * h) / 4;
          if (share > 0.004) {
            const x = m.elements[12], z = m.elements[14];
            out.push({ name: o.name, share, away, dx: x - st.bard.group.position.x, dz: z - st.bard.group.position.z });
          }
        }
      });
      const { app } = window.bard;
      app.renderFrame(st.scene, camera);
      const el = app.renderer.domElement;
      const pic = document.createElement('canvas');
      pic.width = el.width; pic.height = el.height;
      const g = pic.getContext('2d');
      g.drawImage(el, 0, 0);
      const px = g.getImageData(0, Math.round(el.height * 0.28), el.width, Math.round(el.height * 0.36)).data;
      const light = [];
      for (let i = 0; i < px.length; i += 4) light.push(0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]);
      light.sort((a, b) => a - b);
      return { s: st.journey.s, out, land: light[light.length >> 1] };
    });
    const date = new Date(from + d * 86_400_000).toISOString().slice(0, 10);
    const cut = found.out.filter((o) => o.share > 0.02);
    const dark = found.land < MIN_LAND;
    if (cut.length || dark) bad += 1;
    console.log(date, `s=${found.s.toFixed(1)}`, `land ${found.land.toFixed(0)}`, cut.length ? 'CUT OFF' : dark ? 'DARK' : 'ok', found.out.map((o) => `${o.name} ${(o.share * 100).toFixed(1)}% at ${o.away.toFixed(0)} m (${o.dx.toFixed(1)}, ${o.dz.toFixed(1)})`).join('; '));
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/opening-${date}.png` });
    await context.close();
  }
} finally {
  await browser.close();
}
console.log(bad ? `${bad} of ${DAYS} days open dark or with a cut-off crown` : `all ${DAYS} days open clear`);
process.exit(bad ? 1 : 0);
