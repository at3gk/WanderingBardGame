// Where the puddles lie in the opening shot (M50, run 482): one behind his hat
// reads as a saucer floating over it. Opens the game on DAYS days (default 14)
// from FROM (default today) and measures every puddle on the picture. One wholly
// over his hat, and twice as wide as it is tall, is a plate in the air.
//
// Usage: npm run build && npx vite preview &  node tools/first-puddles.mjs
// VIEWPORT=390x844, SHOTS=<dir> for a picture of each day. 14 days take a
// minute. Exits 1 on a plate.
import { launch, BASE_URL } from './browser.mjs';

const [width, height] = (process.env.VIEWPORT ?? '390x844').split('x').map(Number);
const DAYS = Number(process.env.DAYS ?? 14);
const from = process.env.FROM ? Date.parse(`${process.env.FROM}T12:00:00Z`) : Date.now();
const browser = await launch();
let failed = 0;
try {
  // Three at a time: each waits on its own opening more than on the machine.
  const days = Array.from({ length: DAYS }, (_, d) => d);
  await Promise.all([0, 1, 2].map(async () => { for (let d; (d = days.shift()) !== undefined; ) await look(d); }));

  async function look(d) {
    const offset = Math.round(from - Date.now() + d * 86_400_000);
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    await page.addInitScript((ms) => {
      const Real = Date;
      globalThis.Date = class extends Real {
        constructor(...a) { a.length ? super(...a) : super(Real.now() + ms); }
        static now() { return Real.now() + ms; }
      };
    }, offset);
    await page.goto(BASE_URL);
    await page.waitForFunction(() => window.bard?.stage?.world?.puddleFill === 1, null, { timeout: 60000 });
    await page.waitForTimeout(600);
    const seen = await page.evaluate(({ width, height }) => {
      const stage = window.bard.stage;
      const camera = stage.camera ?? stage.rig.camera;
      camera.updateMatrixWorld();
      const V = camera.position.constructor;
      const M = camera.matrixWorld.constructor;
      const at = (v) => { v.project(camera); return { x: (v.x + 1) / 2 * width, y: (1 - v.y) / 2 * height, z: v.z }; };
      const box = () => ({ l: Infinity, r: -Infinity, t: Infinity, b: -Infinity });
      const grow = (b, p) => { b.l = Math.min(b.l, p.x); b.r = Math.max(b.r, p.x); b.t = Math.min(b.t, p.y); b.b = Math.max(b.b, p.y); };
      const bard = box();
      stage.bard.group.updateMatrixWorld(true);
      stage.bard.group.traverse((o) => {
        if (!o.isMesh || !o.visible) return;
        const pos = o.geometry.attributes.position;
        for (let i = 0; i < pos.count; i += 5) grow(bard, at(new V().fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld)));
      });
      const puddles = [];
      stage.world.group.traverse((o) => {
        if (!o.name.startsWith('puddle-')) return;
        const pos = o.geometry.attributes.position;
        for (let i = 0; i < o.count; i++) {
          const m = new M(); o.getMatrixAt(i, m); m.premultiply(o.matrixWorld);
          const b = box(); let behind = false;
          for (let k = 0; k < pos.count; k++) { const p = at(new V().fromBufferAttribute(pos, k).applyMatrix4(m)); if (p.z > 1) behind = true; grow(b, p); }
          const w = new V().setFromMatrixPosition(m);
          if (!behind && b.r > 0 && b.l < width && b.b > 0 && b.t < height) puddles.push({ ...b, wx: w.x, wz: w.z });
        }
      });
      return { bardZ: stage.bard.group.position.z, bard, puddles };
    }, { width, height });
    const f = (b) => `x ${b.l.toFixed(0)}..${b.r.toFixed(0)} y ${b.t.toFixed(0)}..${b.b.toFixed(0)}`;
    const date = new Date(from + d * 86_400_000).toISOString().slice(0, 10);
    console.log(`${date} bard ${f(seen.bard)}`);
    for (const p of seen.puddles) {
      const wide = p.r - p.l;
      const plate = wide > 20 && wide > 2 * (p.b - p.t) && p.r > seen.bard.l && p.l < seen.bard.r && p.b < seen.bard.t;
      if (plate) failed++;
      console.log(`    ${f(p)}  ${(p.wz - seen.bardZ).toFixed(0)} m ahead${plate ? '  FAIL: a plate over his hat' : ''}`);
    }
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${date}.png` });
    await context.close();
  }
} finally {
  await browser.close();
}
console.log(failed ? `${failed} FAILED` : 'PASS');
process.exit(failed ? 1 : 0);
