// Is anybody behind the bard while a meeting's shot comes round? (M213, run 627.)
// `meeting-clear.mjs` looks at the settled shot; this one walks him up to everybody in turn and looks at each of them,
// every quarter of a second from the halt to AFTER=5 s past it. Counts the seconds that the bard covers
// more than a quarter of anybody, and that more than a quarter of anybody is over the edge of the picture;
// and, from the walk up to them on, that any of his own hat or elbow is (M218, run 633).
//
// Usage: npm run build && npx vite preview &  node tools/meeting-halt.mjs
// BUSK=1: whoever waits at a busk instead (M222, run 636): each of the four of every company, at both ends of the
// jitter and its middle. DATE=2026-12-30: another day's road. ONLY=elder-0.
// About 40 s. The game is stepped by hand, and he plays from 0.5 s. VIEWPORT=360x740,390x844,844x390
// ONLY=three-pilgrims INSTRUMENT=harp HID=0.3 LOST=1: the most seconds of each (the last of nine hares, and a deer, touch the edge as he halts). LOG=1: every look. SHOTS=<dir>: a picture AT=2 s.
import fs from 'node:fs';
import { build } from 'esbuild';
import { launch, BASE_URL } from './browser.mjs';

const { outputFiles } = await build({
  stdin: { contents: 'export { ENCOUNTERS, meetingFigureFor } from "./core/encounters";', resolveDir: new URL('../src', import.meta.url).pathname },
  bundle: true, write: false, format: 'esm',
});
const { ENCOUNTERS, meetingFigureFor } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`);
const { ONLY, SHOTS, LOG, INSTRUMENT, BUSK, DATE } = process.env;
const HID = Number(process.env.HID ?? 0.3);
const LOST = Number(process.env.LOST ?? 1);
/** The most seconds that a fiftieth of his hat, or of him, may be over the edge, from one second into the last 19 m. */
const CUT = Number(process.env.CUT ?? 0.25);
/** The furthest his hat's middle may be from the picture's: 1 is the edge. */
const BARD = 0.88;
const AFTER = Number(process.env.AFTER ?? 5);
const firsts = [0, 1, 2, 3].flatMap((company) => ['elder', 'walker', 'child', 'pedlar'].flatMap((kind) =>
  [-1, 0, 1].map((jitter) => ({ id: `${kind}-${company}${['-', '', '+'][jitter + 1]}`, kind, company, jitter }))));
const defs = (BUSK ? firsts : ENCOUNTERS.filter((d) => meetingFigureFor(d))).filter((d) => !ONLY || ONLY.split(',').includes(d.id));
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const staged = await build({ entryPoints: [new URL('../src/three/roadStaging.ts', import.meta.url).pathname], bundle: true, write: false, format: 'esm' });
const { buskListenerSlots, buskSlotJitter, BUSK_TALL_FROM } = await import(`data:text/javascript;base64,${Buffer.from(staged.outputFiles[0].contents).toString('base64')}`);
const table = (tallness) => ({ from: BUSK_TALL_FROM, slot: buskListenerSlots(tallness)[0], jitter: buskSlotJitter(tallness) });
const screens = (process.env.VIEWPORT ?? '360x740,390x844,844x390').split(',');
const browser = await launch();
let failed = defs.length === 0;

function setUp(instrument) {
  const { app, stage: st } = window.bard;
  app.stop();
  let now = performance.now();
  performance.now = () => now;
  if (instrument) st.bard.setInstrument({ id: instrument, color: 0xc98a4b, accent: 0xf2c98a });
  /** How much of the bard's hat, and of all of him, is over the edge of the picture. */
  window.cutOff = (st) => {
    const count = (root) => {
      let [all, off] = [0, 0];
      root.traverseVisible((o) => {
        const at = o.isMesh && o.geometry.attributes.position;
        if (!at) return;
        for (let i = 0; i < at.count; i++) {
          all++;
          if (Math.abs(o.localToWorld(st.camera.position.clone().fromBufferAttribute(at, i)).project(st.camera).x) > 1) off++;
        }
      });
      return off / all;
    };
    return { hat: count(st.bard.headPivot), him: count(st.bard.group) };
  };
  window.step = (frames) => {
    for (let k = 0; k < frames; k++) {
      now += 1000 / 60;
      st.passersDue.length = 0;
      if (st.performance) st.performance.meter = 1;
      app.frame(1 / 60, false);
    }
  };
}

/** Walk up to this one, halt, and look. */
function halt({ def, after, shotAt }) {
  const { stage: st } = window.bard;
  const atBusk = def.company !== undefined;
  const [kind, phase] = atBusk ? ['busk', 'busking'] : ['encounter', 'encounter'];
  const stop = st.road.stops.find((x) => x.kind === kind);
  if (st.journey.phase === phase) st.setPhase('walking');
  if (atBusk) {
    if (window.company !== def.company) {
      st.sendWaitingHome();
      for (const p of st.people) st.actors.remove(p.group);
      st.people.length = 0;
      st.journey = { ...st.journey, campfires: def.company };
      st.buildPeople();
      window.company = def.company;
    }
    const person = st.people.find((p) => p.kind === def.kind);
    const { slot, jitter } = window.slots;
    const where = { bearing: slot.bearing + def.jitter * jitter.bearing, radius: slot.radius + def.jitter * jitter.radius };
    person.setMirrored(false);
    st.buskCompany = () => [{ person, ...where }];
  } else st.rollMeeting = () => ({ roll: { ...window.rolled, def }, known: false });
  st.journey = { ...st.journey, visited: [] };
  st.disperse();
  st.nextMet = null;
  window.bard.pose({ s: stop.s - 19, dayFraction: 0.45 });
  st.setPhase('walking');
  const cuts = [];
  for (let i = 0; i < 1500 && st.journey.phase !== phase; i++) {
    window.step(1);
    if (i >= 60 && i % 15 === 0) cuts.push(window.cutOff(st));
  }
  if (st.journey.phase !== phase) return null;
  const looks = [];
  const ray = st.sightRay;
  for (let sec = 0; sec <= after; sec += 0.25) {
    if (sec === 0.5) st.bard.setPose('playing', 0.5);
    st.holdSec = 9;
    st.actors.updateMatrixWorld(true);
    st.camera.updateMatrixWorld(true);
    const drift = st.creatureDrift;
    const who = atBusk ? [st.listenerSlots[0].person] : st.shown.length ? st.shown : drift ? [st.creatures.get(drift.figure)] : [];
    looks.push(who.map(({ group }) => {
      let [all, behind, off] = [0, 0, 0];
      group.traverseVisible((o) => {
        const at = o.isMesh && o.geometry.attributes.position;
        if (!at) return;
        for (let i = 0; i < at.count; i += 7) {
          const point = o.localToWorld(st.camera.position.clone().fromBufferAttribute(at, i));
          all++;
          if (Math.abs(point.clone().project(st.camera).x) > 1) { off++; continue; }
          const to = point.sub(st.camera.position);
          ray.near = 0;
          ray.far = to.length();
          ray.set(st.camera.position, to.normalize());
          if (ray.intersectObject(st.bard.group, true).length) behind++;
        }
      });
      return { behind: behind / all, off: off / all };
    }));
    // And he himself, by his hat.
    const hat = st.bard.headPivot.getWorldPosition(st.camera.position.clone()).project(st.camera);
    looks.at(-1).bard = Math.abs(hat.x);
    cuts.push(window.cutOff(st));
    if (sec === shotAt) { window.bard.app.renderFrame(st.scene, st.camera); window.picture = window.bard.app.renderer.domElement.toDataURL('image/png'); }
    window.step(15);
  }
  return { looks, cuts, bard: Math.max(...looks.map((l) => l.bard)) };
}

await Promise.all(screens.map(async (screen) => {
  const [width, height] = screen.split('x').map(Number);
  const ctx = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { failed = true; console.log('PAGEERROR', e.message); });
  await page.addInitScript(() => {
    delete window.AudioContext;
    delete window.webkitAudioContext;
    localStorage.setItem('wb.quality.v1', 'low');
  });
  if (DATE) await page.clock.setFixedTime(new Date(`${DATE}T16:00:00Z`));
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage?.world?.waterReady, null, { timeout: 60000 });
  await page.evaluate(setUp, INSTRUMENT);
  await page.evaluate(() => { const st = window.bard.stage; const stop = st.road.stops.find((x) => x.kind === 'encounter'); window.rolled = st.rollMeeting(stop.seed, stop.s, 1).roll; });
  if (BUSK) {
    await page.evaluate(({ tall, wide }) => {
      window.slots = window.bard.stage.rig.screenTallness >= tall.from ? tall : wide;
    }, { tall: table(1), wide: table(0) });
  }
  const lines = [];
  for (const def of defs) {
    const { looks, bard, cuts } = (await page.evaluate(halt, { def, after: AFTER, shotAt: SHOTS ? Number(process.env.AT ?? 2) : -1 })) ?? {};
    if (!looks || looks.some((l) => l.length === 0)) { failed = true; lines.push(`FAIL ${screen} ${def.id}: nobody was met`); continue; }
    const sec = (is) => looks.filter((l) => l.some(is)).length / 4;
    const hid = sec((p) => p.behind > 0.25);
    const lost = sec((p) => p.off > 0.25);
    const cut = Math.max(...cuts.map((c) => Math.max(c.hat, c.him)));
    const cutSec = cuts.filter((c) => Math.max(c.hat, c.him) > 0.02).length / 4;
    const ok = hid <= HID && lost <= LOST && bard < BARD && cutSec <= CUT;
    if (!ok) failed = true;
    const worst = Math.max(...looks.flat().map((p) => p.behind));
    lines.push(`${ok ? 'ok  ' : 'FAIL'} ${screen.padEnd(8)} ${def.id.padEnd(18)} behind him ${hid.toFixed(2)} s (at most ${worst.toFixed(2)}), over the edge ${lost.toFixed(2)} s; his hat at ${bard.toFixed(2)}, he is cut ${cutSec.toFixed(2)} s (at most ${cut.toFixed(2)})`);
    if (LOG) looks.forEach((l, i) => lines.push(`       ${(i / 4).toFixed(2)}  ${l.map((p) => `${p.behind.toFixed(2)}${p.off ? ` (${p.off.toFixed(2)} off)` : ''}`).join('  ')}`));
    if (SHOTS) fs.writeFileSync(`${SHOTS}/halt-${screen}-${def.id}.png`, Buffer.from((await page.evaluate(() => window.picture)).split(',')[1], 'base64'));
  }
  const good = lines.filter((l) => l.startsWith('ok')).length;
  // Forty-eight at a busk: only what is wrong with them, unless it is a few or every look that was asked for.
  console.log((BUSK && !LOG && !ONLY ? [...lines.filter((l) => !l.startsWith('ok')), `     ${screen}: ${good} of ${defs.length} ok`] : lines).join('\n'));
  await ctx.close();
}));
await browser.close();
console.log(failed ? 'FAIL' : 'PASS');
process.exit(failed ? 1 : 0);
