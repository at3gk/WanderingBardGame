// Is the busk something you see coming, and does its crowd stay when he leaves? (M36, run 468)
//
// The person waiting at a busk used to appear on the frame the bard stopped, and
// the whole crowd vanished on the frame he set off. On DAYS=2 days at 360x740 this
// checks that the first listener is stood in frame at 100, 50 and 20 m, that they do
// not move when he arrives, that the crowd is still there after he walks on, that
// nobody is in his way, and that they are gone once behind the camera.
//
// Usage: npm run build && npx vite preview &  node tools/busk-ahead.mjs
// About 40 s. SHOTS=dir writes pictures. VIEWPORT=360x740. FROM=n starts n days on.
import { launch, BASE_URL } from './browser.mjs';

const DAYS = Number(process.env.DAYS ?? 2);
const FROM = Number(process.env.FROM ?? 0);
const SHOTS = process.env.SHOTS;
const [width, height] = (process.env.VIEWPORT ?? '360x740').split('x').map(Number);
const browser = await launch();
let failed = false;
const check = (what, ok, saw = '') => {
  if (!ok) failed = true;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${saw === '' ? '' : ` (${saw})`}`);
};

async function day(d) {
  const page = await (await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true })).newPage();
  page.on('pageerror', (e) => check('no page error', false, e.message));
  await page.addInitScript((off) => {
    const Real = Date;
    // eslint-disable-next-line no-global-assign
    Date = class extends Real {
      constructor(...a) {
        super(...(a.length ? a : [Real.now() + off]));
      }
      static now() {
        return Real.now() + off;
      }
    };
  }, d * 86_400_000);
  const shot = (name) => SHOTS && page.screenshot({ path: `${SHOTS}/ahead-${d}-${name}.png` });
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage, null, { timeout: 60000 });
  // Nobody is tapping, and he would stop for want of a tune.
  await page.evaluate(() => {
    const st = window.bard.stage;
    const keepOn = () => {
      if (st.tuneMode === 'walk' && st.performance) st.performance.meter = 1;
      requestAnimationFrame(keepOn);
    };
    keepOn();
  });
  const seen = [];
  for (const m of [100, 50, 20]) {
    await page.evaluate((m) => {
      const st = window.bard.stage;
      st.pose({ s: st.road.stops.find((x) => x.kind === 'busk').s - 4 - m });
    }, m);
    await page.waitForTimeout(700);
    seen.push(await page.evaluate(() => {
      const st = window.bard.stage;
      const g = st.waiting?.person.group;
      if (!g?.visible) return null;
      const v = g.position.clone();
      v.y += 0.8;
      v.project(st.camera);
      return [(v.x + 1) / 2, (1 - v.y) / 2];
    }));
    await shot(m);
  }
  const at = seen.map((p) => (p ? p.map((v) => v.toFixed(2)).join(',') : 'nobody')).join(' ');
  check(`day ${d}: somebody is in sight from 100 m`, seen.every((p) => p && p[0] > 0.04 && p[0] < 0.96 && p[1] > 0 && p[1] < 0.65), at);

  await page.evaluate(() => {
    const st = window.bard.stage;
    st.pose({ s: st.road.stops.find((x) => x.kind === 'busk').s - 4.6 });
    const step = () => {
      const w = st.waiting?.person;
      if (w) window.__before = { kind: w.kind, x: w.group.position.x, z: w.group.position.z };
      if (st.journey.phase !== 'busking') requestAnimationFrame(step);
    };
    step();
  });
  await page.waitForFunction(() => window.bard.stage.listenerSlots.length > 0, null, { timeout: 15000 });
  const [before, after] = await page.evaluate(() => {
    const { person } = window.bard.stage.listenerSlots[0];
    return [window.__before, { kind: person.kind, x: person.group.position.x, z: person.group.position.z, scale: person.group.scale.x }];
  });
  const moved = Math.hypot(before.x - after.x, before.z - after.z);
  check(`day ${d}: it is them he plays to, and they do not jump`, before.kind === after.kind && moved < 0.25 && after.scale === 1, `${after.kind}, ${moved.toFixed(2)} m`);

  // Everybody has come over and the tune is done: walk on.
  const crowd = await page.evaluate(() => {
    const st = window.bard.stage;
    for (const slot of st.listenerSlots) {
      slot.away = false;
      slot.shownRadius = slot.radius;
    }
    st.updateListeners(0);
    const n = st.listenerSlots.length;
    st.finishBusk();
    st.resume();
    const nearest = (window.__near = { m: 99 });
    const step = () => {
      const b = st.bardPosition;
      for (const { person: p } of st.farewell) nearest.m = Math.min(nearest.m, Math.hypot(p.group.position.x - b.x, p.group.position.z - b.z));
      if (st.farewell.length) requestAnimationFrame(step);
    };
    step();
    return { n, stayed: st.farewell.filter(({ person }) => person.group.visible).length };
  });
  check(`day ${d}: the crowd stays when he sets off`, crowd.stayed === crowd.n, `${crowd.stayed} of ${crowd.n}`);
  for (const ms of [50, 50, 300]) {
    await page.waitForTimeout(ms);
    await shot(`bye-${ms}-${seen.push(0)}`);
  }
  await page.waitForFunction(() => window.bard.stage.farewell.length === 0, null, { timeout: 15000 }).catch(() => {});
  const end = await page.evaluate(() => ({ left: window.bard.stage.people.filter((p) => p.group.visible).length, near: window.__near.m }));
  check(`day ${d}: nobody was in his way, and nobody is left behind the camera`, end.near > 0.95 && end.left === 0, `nearest ${end.near.toFixed(2)} m, ${end.left} left`);
  await page.context().close();
}
for (let d = FROM; d < FROM + DAYS; d++) await day(d);
await browser.close();
console.log(failed ? 'FAIL' : 'PASS');
process.exit(failed ? 1 : 0);
