// Is the grey dog in the picture as they set off? (M215, run 629.)
// `dog-walks.mjs` follows him from 3 s on, in real time; this one steps the game by hand and looks at him ten times a
// second from the end of his meeting to AFTER=5 s past it, at every meeting on DAYS=3 roads. Counts the seconds that more
// than OFF=0.1 of him is over the edge of the picture, or more than HID=0.3 of him behind the bard (EDGE=0.1, BEHIND=0.6 s allowed).
//
// Usage: npm run build && npx vite preview &  node tools/dog-sets-off.mjs
// CALM=1: with less motion, where the shot cuts. VIEWPORT=360x740,390x844,844x390,820x1180 LOG=1: every look. SHOTS=<dir>: a strip of pictures at each look of 0.5 s.
import fs from 'node:fs';
import { build } from 'esbuild';
import { launch, BASE_URL } from './browser.mjs';

const { outputFiles } = await build({
  entryPoints: [new URL('../src/core/encounters.ts', import.meta.url).pathname], bundle: true, write: false, format: 'esm',
});
const { ENCOUNTERS } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`);
const def = ENCOUNTERS.find((d) => d.id === 'escort-dog');
const { LOG, SHOTS } = process.env;
const AFTER = Number(process.env.AFTER ?? 5);
const OFF = Number(process.env.OFF ?? 0.1);
const HID = Number(process.env.HID ?? 0.3);
const EDGE = Number(process.env.EDGE ?? 0.1);
const BEHIND = Number(process.env.BEHIND ?? 0.6);
const DAYS = Number(process.env.DAYS ?? 3);
const screens = (process.env.VIEWPORT ?? '360x740,390x844,844x390,820x1180').split(',');
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const browser = await launch();
let failed = false;

function setUp() {
  const { app, stage: st } = window.bard;
  app.stop();
  let now = performance.now();
  performance.now = () => now;
  window.step = (frames) => {
    for (let k = 0; k < frames; k++) {
      now += 1000 / 60;
      st.passersDue.length = 0;
      if (st.performance) st.performance.meter = 1;
      app.frame(1 / 60, false);
    }
  };
}

/** Meet him at this stop, stand 4 s, walk on, and look. */
function setOff({ def, nth, after, shots }) {
  const { stage: st, app } = window.bard;
  const stop = st.road.stops.filter((x) => x.kind === 'encounter')[nth];
  if (!stop) return null;
  if (st.journey.phase === 'encounter') st.setPhase('walking');
  const roll = st.rollMeeting.bind(st);
  st.rollMeeting = (...args) => ({ roll: { ...roll(...args).roll, def }, known: false });
  st.journey = { ...st.journey, visited: [] };
  st.disperse();
  st.nextMet = null;
  window.bard.pose({ s: stop.s - 19, dayFraction: 0.45 });
  st.setPhase('walking');
  for (let i = 0; i < 1500 && st.journey.phase !== 'encounter'; i++) window.step(1);
  delete st.rollMeeting;
  if (st.journey.phase !== 'encounter') return null;
  for (let i = 0; i < 16; i++) { st.holdSec = 9; window.step(15); }
  const dog = st.creatures.get('dog');
  const ray = st.sightRay;
  const [looks, pics] = [[], []];
  st.resume();
  for (let n = 0; n <= after * 10; n++) {
    st.actors.updateMatrixWorld(true);
    st.camera.updateMatrixWorld(true);
    let [all, hid, off, x0, x1] = [0, 0, 0, 9, -9];
    dog.group.traverseVisible((o) => {
      const at = o.isMesh && o.geometry.attributes.position;
      if (!at) return;
      for (let i = 0; i < at.count; i += 7) {
        const point = o.localToWorld(st.camera.position.clone().fromBufferAttribute(at, i));
        all++;
        const x = (point.clone().project(st.camera).x + 1) / 2;
        x0 = Math.min(x0, x); x1 = Math.max(x1, x);
        if (x < 0 || x > 1) { off++; continue; }
        const to = point.sub(st.camera.position);
        ray.near = 0;
        ray.far = to.length();
        ray.set(st.camera.position, to.normalize());
        if (ray.intersectObject(st.bard.group, true).length) hid++;
      }
    });
    const e = st.creatureDrift?.escort;
    looks.push({ t: n / 10, off: off / all, hid: hid / all, x0, x1, right: e?.right, forward: e?.forward });
    if (shots && n % 5 === 0) {
      app.renderFrame(st.scene, st.camera);
      const el = app.renderer.domElement;
      const c = document.createElement('canvas');
      [c.width, c.height] = [Math.round((400 * el.width) / el.height), 400];
      c.getContext('2d').drawImage(el, 0, 0, c.width, 400);
      pics.push(c.toDataURL('image/png'));
    }
    window.step(6);
  }
  return { looks, pics, s: stop.s };
}

await Promise.all(screens.map(async (screen) => {
  const [width, height] = screen.split('x').map(Number);
  for (let day = 0; day < DAYS; day++) {
    const ctx = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, reducedMotion: process.env.CALM ? 'reduce' : 'no-preference' });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => { failed = true; console.log('PAGEERROR', e.message); });
    await page.addInitScript((ms) => {
      delete window.AudioContext;
      delete window.webkitAudioContext;
      localStorage.setItem('wb.quality.v1', 'low');
      const Real = Date;
      // eslint-disable-next-line no-global-assign
      Date = class extends Real {
        constructor(...args) { if (args.length) super(...args); else super(ms); }
        static now() { return ms; }
      };
    }, Date.UTC(2027, 0, 1 + day, 12));
    await page.goto(BASE_URL);
    await page.waitForFunction(() => window.bard?.stage?.world?.waterReady, null, { timeout: 60000 });
    await page.evaluate(setUp);
    for (let nth = 0; nth < 8; nth++) {
      const met = await page.evaluate(setOff, { def, nth, after: AFTER, shots: Boolean(SHOTS) });
      if (!met) { if (nth === 0) { failed = true; console.log(`FAIL ${screen} day ${day}: nobody was met`); } break; }
      const { looks, pics, s } = met;
      const off = looks.filter((l) => l.off > OFF);
      const hid = looks.filter((l) => l.hid > HID);
      const ok = off.length / 10 <= EDGE && hid.length / 10 <= BEHIND;
      if (!ok) failed = true;
      console.log(`${ok ? 'ok  ' : 'FAIL'} ${screen.padEnd(8)} day ${day} s=${Math.round(s)} over the edge ${(off.length / 10).toFixed(1)} s${off.length ? ` (${off[0].t} to ${off.at(-1).t}, at most ${Math.max(...off.map((l) => l.off)).toFixed(2)})` : ''}, behind him ${(hid.length / 10).toFixed(1)} s${hid.length ? ` (${hid[0].t} to ${hid.at(-1).t})` : ''}`);
      if (LOG) for (const l of looks) console.log(`       ${l.t.toFixed(1)} x ${l.x0.toFixed(2)}-${l.x1.toFixed(2)} off ${l.off.toFixed(2)} hid ${l.hid.toFixed(2)} right ${l.right?.toFixed(2)} on ${l.forward?.toFixed(2)}`);
      if (SHOTS) {
        const sheet = await ctx.newPage();
        await sheet.setViewportSize({ width: 1200, height: 820 });
        await sheet.setContent(`<body style="margin:0;display:flex;flex-wrap:wrap;gap:4px">${pics.map((p) => `<img src="${p}">`).join('')}`);
        await sheet.screenshot({ path: `${SHOTS}/dog-${screen}-${day}-${Math.round(s)}.png` });
        await sheet.close();
      }
    }
    await ctx.close();
  }
}));
await browser.close();
console.log(failed ? 'FAIL' : 'PASS');
process.exit(failed ? 1 : 0);
