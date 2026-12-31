// Can the busk's banner be read from the road (M117, run 547)?
//
// On DAYS days (default 6) from FROM, at each of HOURS (default 0.5,0.88), stands the bard
// 60 and 35 m short of the first busk. Fails if a tree, a house or anything else is between the
// eye and the banner's middle, or if its note and its cloth are less than 3 to 1 apart once
// it is 18 px wide (smaller than that, in haze, the figure is only told).
// Two more roads, after the first fire and the third, have their busk in a village: there no
// cottage may stand right behind the cloth and the lamp either (M190, run 609).
//
// Then the busk itself (M118, run 549), upright and on its side: the banner's cloth must be
// inside the picture, over the heads under it, with nothing in front of its middle.
//
// Usage: npm run build && npx vite preview &  node tools/busk-banner.mjs
// About 100 s; ONLY=road or ONLY=busk for half. SHOTS=<dir> writes pictures. VIEWPORT=360x740.
import { launch, BASE_URL } from './browser.mjs';

const SHOTS = process.env.SHOTS;
const DAYS = Number(process.env.DAYS ?? 6);
const HOURS = (process.env.HOURS ?? '0.5,0.88').split(',').map(Number);
const FROM = Date.parse(`${process.env.FROM ?? '2026-12-28'}T15:00:00Z`);
const [width, height] = (process.env.VIEWPORT ?? '360x740').split('x').map(Number);
const browser = await launch();
let failed = false;

async function look(d, fires = 0) {
  const context = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true });
  if (fires) {
    await context.addInitScript(({ fires, t }) => {
      localStorage.setItem('wb.journey.v1', JSON.stringify({
        v: 1, day: new Date(t).toISOString().slice(0, 10), t, phase: 'resting', s: 600, f: 0.9, coins: 50, delight: 5, instrument: 'lute', unlocked: ['lute'],
        visited: [], tunes: ['mary'], metres: 630 * fires, earned: 90 * fires, encounters: 2 * fires, campfires: fires, journal: [],
      }));
    }, { fires, t: FROM + (d - 1) * 86_400_000 });
  }
  const page = await context.newPage();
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
      // The cloth's corners and the lamp: how many have a cottage for their background.
      let roof = 0;
      for (const [x, y] of [[-0.9, 4.6], [-0.3, 4.6], [-0.6, 3.7], [-0.9, 2.8], [-0.3, 2.8], [0.6, 4.4]]) {
        const at = spot(x, y);
        ray.set(eye, at.clone().sub(eye).normalize());
        ray.near = eye.distanceTo(at) + 1;
        ray.far = 300;
        if (/^cottage/.test(ray.intersectObjects(solid, false)[0]?.object.name ?? '')) roof++;
      }
      const homes = st.world.cottages.filter((c) => c.s > pitch.position.z && c.s < pitch.position.z + 60).length;
      const px = (v) => { const p = v.project(camera); return [((p.x + 1) / 2) * innerWidth, ((1 - p.y) / 2) * innerHeight]; };
      return { roof, homes, hides: hit?.object.name ?? null, a: px(spot(-1.05, 4.7)), b: px(spot(-0.15, 2.7)) };
    });
    const name = `day ${d}${fires ? `, fire ${fires}` : ''}, ${back} m, hour ${hour}`;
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
    // One lone house a long way on may show past an edge. A village road without a village proves nothing.
    const ok = !at.hides && at.roof <= 3 && (!fires || at.homes > 0) && (clip.width < 18 || ratio >= 3);
    if (!ok) failed = true;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${at.hides ? `behind ${at.hides}` : 'in sight'}, ${ratio.toFixed(1)} to 1, ${clip.width.toFixed(0)} px wide${fires ? `, ${at.homes} houses past it, behind ${at.roof} points of 6` : ''}`);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${d}${fires ? `f${fires}` : ''}-${back}-${hour}.png`, clip: { x: 0, y: 0, width, height: Math.min(height, 420) } });
  }
  await page.context().close();
}

async function play(d, [width, height]) {
  const page = await (await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true })).newPage();
  await page.clock.setFixedTime(new Date(FROM + d * 86_400_000));
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage, null, { timeout: 60000 });
  await page.evaluate((hour) => {
    const st = window.bard.stage;
    st.hud.putSignAway?.();
    st.pose({ s: st.road.stops.find((x) => x.kind === 'busk').s, phase: 'busking', dayFraction: hour });
  }, HOURS[d % HOURS.length]);
  await page.waitForTimeout(2500);
  const at = await page.evaluate(() => {
    const st = window.bard.stage;
    const { camera, scene } = st;
    camera.updateMatrixWorld(true);
    const own = [];
    const solid = [];
    scene.traverseVisible((o) => {
      if (o.name === 'stop-busk') own.push(o);
      if (/^(tree|sentinel|cottage|landmark|vista)/.test(o.name)) solid.push(o);
    });
    const far = (o) => o.position.distanceTo(st.bardPosition);
    const pitch = own.sort((a, b) => far(a) - far(b))[0];
    if (!pitch) return null;
    const eye = camera.getWorldPosition(camera.position.clone());
    const spot = (x, y) => pitch.localToWorld(eye.clone().set(x, y, 0));
    const px = (v) => { const p = v.project(camera); return [(p.x + 1) / 2, (1 - p.y) / 2]; };
    const mid = spot(-0.6, 3.7);
    const ray = st.sightRay;
    ray.set(eye, mid.clone().sub(eye).normalize());
    ray.camera = camera;
    ray.near = 0.1;
    ray.far = eye.distanceTo(mid) - 0.5;
    const heads = st.listenerSlots.filter((l) => l.person.group.visible && !l.away)
      .map((l) => px(l.person.group.position.clone().setY(l.person.group.position.y + 1.9)));
    const c = [px(spot(-1.13, 5)), px(spot(-0.07, 5)), px(spot(-1.13, 2.4)), px(spot(-0.07, 2.4))];
    const x = [Math.min(...c.map((p) => p[0])), Math.max(...c.map((p) => p[0]))];
    const half = 14 / innerWidth; // half a hat
    return {
      hides: ray.intersectObjects(solid, false)[0]?.object.name ?? null,
      x,
      y: [Math.min(...c.map((p) => p[1])), Math.max(...c.map((p) => p[1]))],
      // The highest head that stands under the cloth; 1 if none does.
      heads: Math.min(1, ...heads.filter((h) => h[0] > x[0] - half && h[0] < x[1] + half).map((h) => h[1])),
    };
  });
  const f = (v) => v.map((n) => n.toFixed(2)).join('-');
  const why = !at ? 'no banner' : at.hides ? `behind ${at.hides}`
    : at.x[0] < 0.02 || at.x[1] > 0.98 || at.y[0] < 0.01 ? 'out of the picture'
    : at.y[1] > at.heads ? 'behind a head' : '';
  if (why) failed = true;
  console.log(`${why ? 'FAIL' : 'ok  '} day ${d}, playing, ${width}x${height}: ${why || 'over the crowd'}${at ? `, across ${f(at.x)}, down ${f(at.y)}, heads from ${at.heads.toFixed(2)}` : ''}`);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/play-${width}-${d}.png` });
  await page.context().close();
}

// Three at a time, each on its own page.
const days = Array.from({ length: DAYS }, (_, d) => d);
const jobs = [
  ...(process.env.ONLY === 'busk' ? [] : [() => look(0, 1), () => look(2, 3), ...days.map((d) => () => look(d))]),
  ...(process.env.ONLY === 'road' ? [] : days.flatMap((d) => [[390, 844], [844, 390]].map((screen) => () => play(d, screen)))),
];
await Promise.all([0, 1, 2].map(async () => { for (let job; (job = jobs.shift()); ) await job(); }));
await browser.close();
console.log(failed ? 'FAIL' : 'PASS');
process.exit(failed ? 1 : 0);
