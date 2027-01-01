// How does he come to be sitting at the fire? (M217, run 631.)
// Walks him into camp, stepped by hand, and looks at him every twentieth of a second for eight seconds.
// Fails if a boot is ever over the seat, if he goes further between two looks than he can walk, if his hat's middle
// leaves the picture (from 25 m down the lane on), or if the fire is out of it for longer than AWAY seconds.
//
// FIRES=12 is the festival (M220): there he ends on his feet, looking up at the stage, clear of everything in the camp.
//
// Usage: npm run build && npx vite preview &  node tools/fire-sits.mjs
// DAYS=0,1,2: the same on other days' roads (the camp is on either side). VIEWPORT=360x740,844x390  FIRES=0,1,4  LOG=1: every look. SHOTS=<dir>: a picture every AT=-0.1,0,0.15,... seconds.
import fs from 'node:fs';
import { launch, BASE_URL } from './browser.mjs';

const { LOG, SHOTS } = process.env;
const screens = (process.env.VIEWPORT ?? '360x740,844x390').split(',');
const nights = (process.env.FIRES ?? '0,1,4,12').split(',').map(Number);
const days = (process.env.DAYS ?? '0').split(',').map(Number);
const at = (process.env.AT ?? '-0.1,0,0.15,0.3,0.5,0.7,1,1.5,3').split(',').map(Number);
/** How far he may go in a twentieth of a second, metres: his walk is 2.2 m a second. */
const JUMP = 0.16;
/** The furthest his hat's middle may be from the picture's: 1 is the edge. */
const EDGE = 0.9;
/** Seconds the fire may be out of the picture as he comes round to it, on an upright phone. */
const AWAY = 1.5;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const browser = await launch();
let failed = false;

function setUp() {
  const { app } = window.bard;
  app.stop();
  let now = performance.now();
  performance.now = () => now;
  window.step = (frames) => {
    for (let k = 0; k < frames; k++) {
      now += 1000 / 60;
      const st = window.bard.stage;
      st.passersDue.length = 0;
      if (st.performance) st.performance.meter = 1;
      app.frame(1 / 60, false);
    }
  };
  window.look = () => {
    const st = window.bard.stage;
    const V = st.camera.position.constructor;
    st.actors.updateMatrixWorld(true);
    const camp = st.campfire;
    const seat = camp.seat;
    const o = camp.group.position;
    const boots = st.bard.boots.map((boot) => {
      let low = new V(0, Infinity, 0);
      boot.traverse((m) => {
        const p = m.isMesh && m.geometry.attributes.position;
        for (let i = 0; p && i < p.count; i++) {
          const v = m.localToWorld(new V().fromBufferAttribute(p, i));
          if (v.y < low.y) low = v;
        }
      });
      const mid = boot.getWorldPosition(new V());
      // The ground under the seat itself: 0.2 m below its top (`SITTING_SEAT_HEIGHT_M`).
      const ground = o.y + seat.y - 0.2;
      // Along the way he faces at the seat, and across it.
      const [dx, dz] = [mid.x - o.x - seat.x, mid.z - o.z - seat.z];
      const ahead = dx * Math.sin(seat.heading) + dz * Math.cos(seat.heading);
      const across = dx * Math.cos(seat.heading) - dz * Math.sin(seat.heading);
      return { lift: low.y - ground, ahead, across, x: mid.x, z: mid.z };
    });
    const root = st.bard.headPivot.getWorldPosition(new V());
    const hat = root.clone().project(st.camera);
    const f = camp.layout.fire;
    const fire = new V(o.x + f.x, o.y + 0.4, o.z + f.z).project(st.camera).x;
    // How near his middle comes to anything he would walk into: under 0 he is in it.
    const near = camp.layout.props.filter(({ kind }) => kind !== 'pebble')
      .map((p) => ({ kind: p.kind, m: Math.hypot(root.x - o.x - p.x, root.z - o.z - p.z) - p.footprint }))
      .reduce((a, b) => (b.m < a.m ? b : a));
    const going = Boolean(st.toSeat);
    const stage = st.festivalGrounds ? st.stageAt.clone().setY(st.stageAt.y + 0.5).project(st.camera).x : null;
    return { near, going, stage, boots, fire, x: root.x, y: root.y, z: root.z, hat: hat.x, doors: st.hud.isPageOpen, sitting: st.bard.sitting, };
  };
}

const walkIn = async (screen, fires, day) => {
  const [width, height] = screen.split('x').map(Number);
  const ctx = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { failed = true; console.log('PAGEERROR', e.message); });
  const t = Date.parse('2026-12-27T16:00:00Z') + (fires + day) * 86_400_000;
  await page.clock.setFixedTime(new Date(t));
  await page.addInitScript(({ fires, t }) => {
    delete window.AudioContext;
    delete window.webkitAudioContext;
    localStorage.setItem('wb.quality.v1', 'low');
    if (!fires) return;
    const was = t - 86_400_000;
    localStorage.setItem('wb.journey.v1', JSON.stringify({ v: 1, day: new Date(was).toISOString().slice(0, 10), t: was, phase: 'resting', s: 600, f: 0.9, coins: 50, delight: 5, instrument: 'lute', unlocked: ['lute'], visited: [], tunes: ['mary'], metres: 630 * fires, earned: 90 * fires, encounters: 2 * fires, campfires: fires, journal: [] }));
  }, { fires, t });
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage?.world?.waterReady && window.bard.stage.lateParts.here, null, { timeout: 60000 });
  await page.evaluate(setUp);
  const { looks, way, from } = await page.evaluate(async ({ at, shots }) => {
    const st = window.bard.stage;
    st.hud.putSignAway();
    window.bard.pose({ s: st.road.lengthM - 25, dayFraction: 0.86 });
    st.setPhase('walking');
    const way = [];
    const take = (sec) => {
      if (!shots) return;
      window.bard.app.renderFrame(st.scene, st.camera);
      (window.pictures ??= {})[sec] = window.bard.app.renderer.domElement.toDataURL('image/png');
    };
    for (let i = 0; i < 2400 && st.journey.phase !== 'resting'; i++) {
      const left = st.road.lengthM - st.journey.s;
      if (at.includes(-0.1) && left < 2 && !window.pictures?.[-0.1]) take(-0.1);
      const { x, y, z } = st.bard.headPivot.getWorldPosition(new st.camera.position.constructor());
      window.before = { x, y, z };
      window.step(1);
      if (i % 15 === 0 && st.campfire) way.push(window.look());
    }
    if (st.journey.phase !== 'resting') return {};
    const looks = [];
    const from = window.before;
    for (let k = 0; k <= 160; k++) {
      const sec = k / 20;
      looks.push({ sec, ...window.look() });
      if (at.includes(sec)) take(sec);
      window.step(3);
    }
    return { looks, way, from };
  }, { at, shots: !!SHOTS }).catch((e) => { console.log(String(e)); return {}; });
  if (SHOTS) for (const [sec, url] of Object.entries(await page.evaluate(() => window.pictures ?? {})))
    fs.writeFileSync(`${SHOTS}/sits-${screen}-${fires}${day ? `-day${day}` : ''}-${sec}.png`, Buffer.from(url.split(',')[1], 'base64'));
  if (LOG && way) console.log('on the lane, his hat at', way.map((l) => `${l.hat.toFixed(2)}`).join(' '));
  if (LOG && looks) for (const l of looks) console.log(l.sec.toFixed(2), l.boots.map((b) => `lift ${b.lift.toFixed(2)} ahead ${b.ahead.toFixed(2)} across ${b.across.toFixed(2)}`).join('  '), 'head', l.y.toFixed(2), 'hat x', l.hat.toFixed(2), 'fire', l.fire.toFixed(2), 'stage', l.stage?.toFixed(2), 'near', l.near.kind, l.near.m.toFixed(2));
  if (!looks) { failed = true; console.log('FAIL never got there'); await ctx.close(); return; }
  // The first looks are the camera's, put down 25 m off by the tool.
  const hat = Math.max(...[...way.slice(4), ...looks].map((l) => Math.abs(l.hat)));
  const onLog = looks.filter((l) => l.boots.some((b) => Math.abs(b.ahead) < 0.13 && Math.abs(b.across) < 0.45)).length;
  const path = [from, ...looks];
  const jump = Math.max(...looks.map((l, i) => Math.hypot(l.x - path[i].x, l.y - path[i].y, l.z - path[i].z)));
  const away = looks.filter((l) => Math.abs(l.fire) > 1).length / 20;
  const festival = fires % 13 === 12;
  const near = looks.reduce((a, b) => (b.near.m < a.near.m ? b : a)).near;
  const there = looks.find((l) => (festival ? !l.going : l.sitting === 1))?.sec ?? 'never';
  const ends = festival ? looks.at(-1).sitting === 0 && Math.abs(looks.at(-1).stage) < EDGE : looks.at(-1).sitting === 1;
  const ok = hat < EDGE && !onLog && jump < JUMP && away <= AWAY && near.m > 0 && ends && there !== 'never';
  if (!ok) failed = true;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${screen.padEnd(8)} fire ${fires + 1}${day ? ` day ${day}` : ''}: hat at most ${hat.toFixed(2)}, on the log ${onLog / 20} s, furthest step ${jump.toFixed(2)} m, fire out of the picture ${away.toFixed(2)} s, nearest the ${near.kind}, ${near.m.toFixed(2)} m, ${festival ? 'stands' : 'sits'} at ${there} s, doors at ${looks.find((l) => l.doors)?.sec ?? "never"} s`);
  await ctx.close();
};
const queue = screens.flatMap((screen) => nights.flatMap((fires) => days.map((day) => [screen, fires, day])));
await Promise.all([1, 2, 3].map(async () => { while (queue.length) await walkIn(...queue.shift()); }));
await browser.close();
process.exit(failed ? 1 : 0);
