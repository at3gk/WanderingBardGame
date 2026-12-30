// Does the standing stone at a stop hide whoever is met there? (M162, run 587)
//
// Everybody who waits for him on DAYS days (16) at 360x740 is walked up to. From 40 m off to where
// he halts, and in the meeting's own shot, five sight lines go to each of them, and it is asked how many the
// stone cuts. A meeting is bad when it hides half of everybody there at any step. The stone itself must be
// in the picture from 60 or 40 m off, or it announces nothing.
//
// Usage: npm run build && npx vite preview &  node tools/meeting-stone.mjs
// FROM=n starts n days on. LEG=n. SIZE=844x390. SHOTS=dir writes the bad ones.
// GRID="along,out;..." tries the stone at other places too (metres on from the stop, metres left of the lane).
import fs from 'node:fs';
import { launch, BASE_URL } from './browser.mjs';

const DAYS = Number(process.env.DAYS ?? 16);
const FROM = Number(process.env.FROM ?? 0);
const LEG = Number(process.env.LEG ?? 0);
const [width, height] = (process.env.SIZE ?? '360x740').split('x').map(Number);
const SHOTS = process.env.SHOTS;
const GRID = (process.env.GRID ?? '').split(';').filter(Boolean).map((p) => p.split(',').map(Number));
const STEPS = [60, 40, 30, 20, 16, 12, 9, 6, 3, 1, 0];
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const browser = await launch();
const tally = [null, ...GRID].map(() => ({ met: 0, bad: 0, shot: 0, seen: 0, by: STEPS.map(() => 0) }));
let stones = 0;
let animals = 0;
const errors = [];

async function walk(d) {
  const ctx = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.clock.setFixedTime(new Date(Date.UTC(2026, 11, 30 + d, 15)));
  await page.addInitScript(() => {
    delete window.AudioContext;
    delete window.webkitAudioContext;
    localStorage.setItem('wb.quality.v1', 'low');
  });
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage?.world?.waterReady, null, { timeout: 60000 });
  const stops = await page.evaluate(([leg, grid]) => {
    const { app, stage: st } = window.bard;
    app.stop();
    let now = performance.now();
    performance.now = () => now;
    st.journey = { ...st.journey, legIndex: leg };
    window.step = (frames) => {
      for (let k = 0; k < frames; k++) {
        now += 1000 / 60;
        if (st.performance) st.performance.meter = 1;
        app.frame(1 / 60, false);
      }
    };
    const figures = () => {
      if (st.nextMet?.people.length) return st.nextMet.people.map((p) => p.person.group);
      if (st.nextMet?.animal) return st.nextMet.animal.spot ? [st.nextMet.animal.creature.group] : [];
      if (st.shown.length) return st.shown.map((p) => p.group);
      const drift = st.creatureDrift;
      return drift && !drift.departing ? [st.creatures.get(drift.figure).group] : [];
    };
    // How far on each tried place stands from the built one, in world terms, by the lane's own line.
    const placeAt = (s, out) => {
      const at = st.placeOnRoad(0, s);
      const side = { ...st.escortSample };
      return { x: side.x - Math.cos(side.heading) * out, z: side.s + Math.sin(side.heading) * out, at };
    };
    /** For the built stone, then each place in the grid: is it seen, and the share of everybody it hides. */
    window.asked = (stopS) => {
      let stone = null;
      st.world.group.traverse((o) => {
        if (o.name === 'stop-wayside' && Math.abs(o.position.z - stopS) < 30) stone = o;
      });
      if (!stone) return null;
      const { camera } = st.rig;
      camera.updateMatrixWorld(true);
      const V = stone.position.constructor;
      const eye = new V().setFromMatrixPosition(camera.matrixWorld);
      const people = figures().map((g) => {
        g.updateMatrixWorld(true);
        const box = st.sightBox.setFromObject(g);
        const mid = box.getCenter(new V());
        const wide = Math.min(box.max.x - box.min.x, box.max.z - box.min.z) * 0.3;
        const tall = box.max.y - box.min.y;
        const right = new V().setFromMatrixColumn(camera.matrixWorld, 0);
        return [[0, 0.3], [0, 0.55], [0, 0.85], [-wide, 0.55], [wide, 0.55]].map(([x, k]) =>
          mid.clone().addScaledVector(right, x).setY(box.min.y + tall * k + right.y * x));
      });
      const ray = st.sightRay;
      const kept = stone.position.clone();
      const answers = [null, ...grid].map((place) => {
        if (place) {
          const { x, z } = placeAt(stopS + place[0], place[1]);
          stone.position.set(x, kept.y, z);
        }
        stone.updateMatrixWorld(true);
        const top = stone.position.clone();
        top.y += 1.6;
        top.project(camera);
        const hid = people.map((points) => points.filter((p) => {
          const far = p.distanceTo(eye);
          ray.set(eye, p.clone().sub(eye).normalize());
          ray.near = 0.05;
          ray.far = far;
          return ray.intersectObject(stone, true).length > 0;
        }).length / points.length);
        return { seen: Math.abs(top.x) < 0.95 && Math.abs(top.y) < 0.95 && top.z < 1, hid: hid.length ? Math.min(...hid) : 0, met: hid.length > 0 };
      });
      stone.position.copy(kept);
      stone.updateMatrixWorld(true);
      return answers;
    };
    // On the ground as drawn: not in the river, nor over its bank.
    window.afloat = st.world.dressings.filter((d) => d.shape === 'wayside').map((d) => {
      const middle = st.placeOnRoad(0, d.z) && st.escortSample.x;
      return { s: Math.round(d.s), off: st.world.drawnHeight(d.z, d.x - middle) - d.y };
    }).filter((d) => Math.abs(d.off) > 0.3);
    return st.road.stops.filter((s) => s.kind === 'encounter' || s.kind === 'crossroads').map((s) => s.s);
  }, [LEG, GRID]);
  for (const at of await page.evaluate(() => window.afloat)) errors.push(`day ${d}, ${at.s}: the ground is ${at.off.toFixed(2)} m off the stone's foot`);
  for (const s of stops) {
    const rows = [];
    let who = null;
    let animal = false;
    for (const m of STEPS) {
      const saw = await page.evaluate(([to, stopS, halt]) => {
        const st = window.bard.stage;
        if (halt) {
          for (let k = 0; k < 200 && st.journey.phase === 'walking'; k++) window.step(1);
          window.step(150);
        } else {
          window.bard.pose({ s: to });
          st.setPhase('walking');
          window.step(12);
        }
        return { id: st.nextMet?.roll.def.id, animal: !!(st.nextMet?.animal || st.creatureDrift), answers: window.asked(stopS) };
      }, [s - 4 - m, s, m === 0]);
      who ??= saw.id;
      animal ||= m === 0 && saw.animal;
      rows.push(saw.answers);
      if (SHOTS && saw.answers?.[0].hid >= 0.5) await page.evaluate(() => window.bard.app.frame(0, true)), await page.screenshot({ path: `${SHOTS}/${d}-${Math.round(s)}-${String(m).padStart(2, '0')}m.png` });
    }
    await page.evaluate(() => window.bard.stage.resume());
    if (rows.some((r) => r)) stones++;
    if (animal) animals++;
    tally.forEach((t, i) => {
      if (rows[0]?.[i].seen || rows[1]?.[i].seen) t.seen++;
      if (!rows.some((r) => r?.[i].met)) return;
      t.met++;
      const bad = rows.map((r) => (r?.[i].hid ?? 0) >= 0.5);
      bad.forEach((b, k) => (t.by[k] += b ? 1 : 0));
      if (bad.some(Boolean)) t.bad++;
      if (bad.at(-1)) t.shot++;
      if (i === 0 && bad.some(Boolean)) console.log(`day ${d}, ${Math.round(s)}: ${who} hidden at ${STEPS.filter((_, k) => bad[k]).join(', ')} m`);
    });
  }
  await ctx.close();
}
const queue = Array.from({ length: DAYS }, (_, d) => d + FROM);
await Promise.all([0, 1, 2].map(async () => {
  while (queue.length) await walk(queue.shift());
}));
console.log(`${animals} of them animals`);
console.log(`metres to go:                         ${STEPS.map((m) => String(m).padStart(3)).join('')}`);
tally.forEach((t, i) => console.log(
  `${(i ? GRID[i - 1].join(' on, ') + ' left' : 'as built').padEnd(20)} ${String(t.bad).padStart(3)} of ${t.met} hidden  ${t.by.map((n) => String(n).padStart(3)).join('')}   stone seen coming ${t.seen} of ${stones}`));
const [built] = tally;
const ok = built.met > 0 && built.bad === 0 && built.seen >= stones * 0.95 && errors.length === 0;
if (errors.length) console.log(errors.join('\n'));
console.log(ok ? 'ok' : 'FAIL');
await browser.close();
process.exit(ok ? 0 : 1);
