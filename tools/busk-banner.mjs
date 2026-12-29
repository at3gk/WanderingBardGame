// Can the busk's banner be read from the road (M117, run 547)?
//
// On DAYS days (default 6) from FROM, at each of HOURS (default 0.5,0.88), stands the bard
// 60 and 35 m short of the first busk. Fails if a tree, a house or anything else is between the
// eye and the banner's middle, or if its note and its cloth are less than 3 to 1 apart once
// it is 18 px wide (smaller than that, in haze, the figure is only told).
//
// Usage: npm run build && npx vite preview &  node tools/busk-banner.mjs
// About 40 s. SHOTS=<dir> writes pictures. VIEWPORT=360x740.
import { launch, BASE_URL } from './browser.mjs';

const SHOTS = process.env.SHOTS;
const DAYS = Number(process.env.DAYS ?? 6);
const HOURS = (process.env.HOURS ?? '0.5,0.88').split(',').map(Number);
const FROM = Date.parse(`${process.env.FROM ?? '2026-12-28'}T15:00:00Z`);
const [width, height] = (process.env.VIEWPORT ?? '360x740').split('x').map(Number);
const browser = await launch();
let failed = false;

async function look(d) {
  const page = await (await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true })).newPage();
  await page.clock.setFixedTime(new Date(FROM + d * 86_400_000));
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage, null, { timeout: 60000 });
  await page.evaluate(() => {
    const { hud } = window.bard.stage;
    hud.say = () => {};
    hud.putSignAway?.();
    hud.journalLine.style.visibility = 'hidden';
  });
  for (const hour of HOURS) for (const back of [60, 35]) {
    await page.evaluate(({ back, hour }) => {
      const st = window.bard.stage;
      st.pose({ s: st.road.stops.find((x) => x.kind === 'busk').s - back, dayFraction: hour });
    }, { back, hour });
    await page.waitForTimeout(1000);
    const at = await page.evaluate(() => {
      const st = window.bard.stage;
      const { camera, scene } = st;
      const own = [];
      scene.traverse((o) => { if (o.name === 'stop-busk') own.push(o); });
      const eye = camera.getWorldPosition(camera.position.clone());
      const pitch = own.sort((a, b) => a.position.distanceTo(eye) - b.position.distanceTo(eye))[0];
      if (!pitch) return null;
      const spot = (x, y) => pitch.localToWorld(eye.clone().set(x, y, 0));
      const mid = spot(-0.6, 3.7);
      const ray = st.sightRay;
      ray.set(eye, mid.clone().sub(eye).normalize());
      ray.camera = camera;
      ray.near = 5; // not the bard himself
      ray.far = eye.distanceTo(mid) - 0.5;
      const solid = [];
      scene.traverseVisible((o) => { if (/^(tree|sentinel|cottage|landmark|vista)/.test(o.name)) solid.push(o); });
      const hit = ray.intersectObjects(solid, false)[0];
      const px = (v) => { const p = v.project(camera); return [((p.x + 1) / 2) * innerWidth, ((1 - p.y) / 2) * innerHeight]; };
      return { hides: hit?.object.name ?? null, a: px(spot(-1.05, 4.7)), b: px(spot(-0.15, 2.7)) };
    });
    const name = `day ${d}, ${back} m, hour ${hour}`;
    if (!at) { failed = true; console.log(`FAIL ${name}: no banner`); continue; }
    const x = Math.min(at.a[0], at.b[0]);
    const clip = { x: Math.max(0, x), y: Math.min(at.a[1], at.b[1]), width: Math.max(3, Math.abs(at.a[0] - at.b[0])), height: Math.abs(at.a[1] - at.b[1]) };
    const png = (await page.screenshot({ clip })).toString('base64');
    const ratio = await page.evaluate(async (png) => {
      const img = new Image();
      img.src = `data:image/png;base64,${png}`;
      await img.decode();
      const c = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height }).getContext('2d');
      c.drawImage(img, 0, 0);
      const { data } = c.getImageData(0, 0, img.width, img.height);
      const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
      const all = [];
      for (let i = 0; i < data.length; i += 4) all.push(0.2126 * lin(data[i]) + 0.7152 * lin(data[i + 1]) + 0.0722 * lin(data[i + 2]));
      all.sort((p, q) => p - q);
      return (all[Math.floor(all.length * 0.85)] + 0.05) / (all[Math.floor(all.length * 0.06)] + 0.05);
    }, png);
    const ok = !at.hides && (clip.width < 18 || ratio >= 3);
    if (!ok) failed = true;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${at.hides ? `behind ${at.hides}` : 'in sight'}, ${ratio.toFixed(1)} to 1, ${clip.width.toFixed(0)} px wide`);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${d}-${back}-${hour}.png`, clip: { x: 0, y: 0, width, height: Math.min(height, 420) } });
  }
  await page.context().close();
}
// Three at a time, each on its own page.
const days = Array.from({ length: DAYS }, (_, d) => d);
await Promise.all([0, 1, 2].map(async () => { for (let d; (d = days.shift()) !== undefined; ) await look(d); }));
await browser.close();
console.log(failed ? 'FAIL' : 'PASS');
process.exit(failed ? 1 : 0);
