// Does whoever is met stay in the picture as the bard halts for them? (M194, run 613.)
// Walks the last 13 m to every meeting with somebody, and AFTER=3.5 seconds past the halt, while the
// meeting's shot comes round. Counts the seconds the middle of anybody (or of an animal) is over the
// edge, how long their middle is under the bard's hat, and how far the shot turns in a second.
//
// The third of three pilgrims touches the edge for half a second. Before run 613: everybody, 1.4 to 4.1 s.
//
// Usage: npm run build && npx vite preview &  node tools/meeting-seen.mjs
// About 60 s. The game is stepped by hand. DAYS=3 FROM=0 LEG=0 VIEWPORT=360x740,844x390
// LOST=0.7 HID=0.3: the most seconds of each. BACK=0.1: the most radians it may turn back again. LOG=1: every fifth look. SHOTS=<dir>: a picture each half second.
import fs from 'node:fs';
import { launch, BASE_URL } from './browser.mjs';

const DAYS = Number(process.env.DAYS ?? 3);
const FROM = Number(process.env.FROM ?? 0);
const LEG = Number(process.env.LEG ?? 0);
const LOST = Number(process.env.LOST ?? 0.7);
const HID = Number(process.env.HID ?? 0.3);
const BACK = Number(process.env.BACK ?? 0.1);
const AFTER = Number(process.env.AFTER ?? 3.5);
const { SHOTS } = process.env;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const screens = (process.env.VIEWPORT ?? '360x740,844x390').split(',');
const queue = screens.flatMap((screen) => Array.from({ length: DAYS }, (_, d) => ({ screen, d: d + FROM })));
const browser = await launch();
let failed = 0;
let met = 0;

/** Everything the page needs to be walked by hand and looked at. */
function setUp(leg) {
  const { app, stage: st } = window.bard;
  app.stop();
  let now = performance.now();
  performance.now = () => now;
  st.journey = { ...st.journey, legIndex: leg };
  st.passersDue.length = 0;
  window.step = (frames, draw = false) => {
    for (let k = 0; k < frames; k++) {
      now += 1000 / 60;
      if (st.performance) st.performance.meter = 1;
      app.frame(1 / 60, draw && k === frames - 1);
    }
  };
  const V = st.camera.position.constructor;
  const p = new V();
  const box = (part) => {
    let l = 9, r = -9, b = 9, t = -9;
    part.updateWorldMatrix(true, true);
    part.traverseVisible((o) => {
      const at = o.isMesh && o.geometry.attributes.position;
      if (at) for (let i = 0; i < at.count; i += 3) {
        p.fromBufferAttribute(at, i).applyMatrix4(o.matrixWorld).project(st.camera);
        l = Math.min(l, p.x); r = Math.max(r, p.x); b = Math.min(b, p.y); t = Math.max(t, p.y);
      }
    });
    return { l, r, b, t };
  };
  window.look = () => {
    const near = st.nextMet;
    const drift = st.creatureDrift;
    const met = st.journey.phase === 'encounter';
    const who = met
      ? st.shown.length ? st.shown.map((x) => x.group) : drift ? [st.creatures.get(drift.figure).group] : []
      : near?.people.length ? near.people.map((x) => x.person.group) : near?.animal?.spot ? [near.animal.creature.group] : [];
    st.camera.updateMatrixWorld(true);
    const hat = box(st.bard.headPivot);
    const eye = new V();
    st.camera.getWorldDirection(eye);
    return {
      phase: st.journey.phase,
      yaw: Math.atan2(eye.x, eye.z),
      folk: who.map((g) => {
        const o = box(g);
        const x = (o.l + o.r) / 2, y = (o.b + o.t) / 2;
        return { x, r: o.r, l: o.l, hid: x > hat.l && x < hat.r && y > hat.b && y < hat.t };
      }),
    };
  };
  return st.road.stops.filter((s) => s.kind === 'encounter' || s.kind === 'crossroads').map((s) => s.s);
}

async function walk({ screen, d }) {
  const [width, height] = screen.split('x').map(Number);
  const ctx = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { failed++; console.log('PAGEERROR', e.message); });
  await page.clock.setFixedTime(new Date(Date.UTC(2026, 11, 30 + d, 15)));
  await page.addInitScript(() => {
    delete window.AudioContext;
    delete window.webkitAudioContext;
    localStorage.setItem('wb.quality.v1', 'low');
  });
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage?.world?.waterReady, null, { timeout: 60000 });
  const stops = await page.evaluate(setUp, LEG);
  for (const s of stops) {
    const who = await page.evaluate((to) => {
      const st = window.bard.stage;
      window.bard.pose({ s: to });
      st.setPhase('walking');
      window.step(90);
      return st.nextMet?.people.length || st.nextMet?.animal ? st.nextMet.roll.def.id : null;
    }, s - 4 - 15);
    if (who) {
      met++;
      const looks = [];
      for (let half = 0; half < 60; half++) {
        const more = await page.evaluate(() => {
          const out = [];
          for (let i = 0; i < 15; i++) { window.step(2, i === 14); out.push(window.look()); }
          return out;
        });
        looks.push(...more);
        if (SHOTS) await page.screenshot({ path: `${SHOTS}/${screen}-${d}-${Math.round(s)}-${String(half).padStart(2, '0')}-${more.at(-1).phase}.png` });
        const after = looks.findIndex((l) => l.phase === 'encounter');
        if (after < 0) continue;
        const over = looks.findIndex((l, i) => i > after && (l.phase !== 'encounter' || i > after + 30 * AFTER));
        if (over > 0) {
          looks.length = over;
          break;
        }
      }
      const halt = looks.findIndex((l) => l.phase === 'encounter');
      const sec = (is) => looks.filter(is).length / 30;
      const lost = sec((l) => l.folk.some((f) => Math.abs(f.x) > 1));
      // Far off on a bend he is in front of everybody; it is the last three seconds that count.
      const hid = sec((l) => looks.indexOf(l) > halt - 90 && l.folk.length > 0 && l.folk.every((f) => f.hid));
      const far = Math.max(...looks.flatMap((l) => l.folk.map((f) => Math.abs(f.x))));
      let turn = 0;
      for (let i = 1; i < looks.length; i++) {
        const by = looks[i].yaw - looks[i - 1].yaw;
        turn = Math.max(turn, Math.abs(Math.atan2(Math.sin(by), Math.cos(by))) * 30);
      }
      // A shot that goes past them and comes back is two movements.
      const round = looks.map((l) => l.yaw - looks[0].yaw).map((y) => Math.atan2(Math.sin(y), Math.cos(y)));
      const back = round.at(-1) - Math.min(...round);
      const bad = back > BACK || halt < 0 || lost > LOST || hid > HID;
      if (bad) failed++;
      const lastOut = looks.map((l) => l.folk.some((f) => Math.abs(f.x) > 1));
      const span = lost ? `, from ${((lastOut.indexOf(true) - halt) / 30).toFixed(1)} to ${((lastOut.lastIndexOf(true) - halt) / 30).toFixed(1)} s off the halt` : '';
      console.log(`${bad ? 'FAIL' : 'ok  '} ${screen} day ${d} at ${Math.round(s)} ${who} (${looks[0].folk.length}): lost ${lost.toFixed(1)} s${span}; furthest ${far.toFixed(2)}; under the hat ${hid.toFixed(1)} s; turns ${turn.toFixed(2)} a second, back ${back.toFixed(2)}`);
      if (process.env.LOG) looks.forEach((l, i) => i % 5 || console.log(`   ${((i - halt) / 30).toFixed(1)}: yaw ${l.yaw.toFixed(2)} ${l.folk.map((f) => `${f.l.toFixed(2)} [${f.x.toFixed(2)}] ${f.r.toFixed(2)}${f.hid ? ' hid' : ''}`).join('  ')}`));
    }
    await page.evaluate(() => { const st = window.bard.stage; if (st.journey.phase === 'encounter') st.resume(); });
  }
  await ctx.close();
}
await Promise.all([0, 1, 2].map(async () => {
  while (queue.length) await walk(queue.shift());
}));
if (!met) failed++;
await browser.close();
console.log(`${met} meetings with somebody. ${failed ? 'FAIL' : 'PASS'}`);
process.exit(failed ? 1 : 0);
