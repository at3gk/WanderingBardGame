// Are the people and animals of a meeting on the road before he gets to them? (M160, run 585; M161, run 586)
//
// They used to appear beside the bard on the frame he halted. On DAYS=3 days at 360x740 and one
// at 844x390 every meeting with somebody is walked up to: they are in the picture at 60, 30 and
// 12 m, nobody moves, turns or changes when he halts, an animal is where its sight lines say, and who they are stays settled.
//
// Usage: npm run build && npx vite preview &  node tools/meeting-ahead.mjs
// An animal is small at 60 m, and is asked for from 30 m. Prints the slowest frame spent finding its place.
// About 40 s. The game is stepped by hand. SHOTS=dir writes pictures. FROM=n starts n days on. LEG=n.
import fs from 'node:fs';
import { launch, BASE_URL } from './browser.mjs';

const DAYS = Number(process.env.DAYS ?? 3);
const FROM = Number(process.env.FROM ?? 0);
const LEG = Number(process.env.LEG ?? 0);
const SHOTS = process.env.SHOTS;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const browser = await launch();
const scenes = [...Array.from({ length: DAYS }, (_, d) => ({ d: d + FROM, size: [360, 740] })), { d: FROM, size: [844, 390] }];
let failed = 0;
let met = 0;

async function walk({ d, size: [width, height] }) {
  const ctx = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const bad = [];
  page.on('pageerror', (e) => bad.push(e.message));
  await page.clock.setFixedTime(new Date(Date.UTC(2026, 11, 30 + d, 15)));
  await page.addInitScript(() => {
    delete window.AudioContext;
    delete window.webkitAudioContext;
    localStorage.setItem('wb.quality.v1', 'low');
  });
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage?.world?.waterReady, null, { timeout: 60000 });
  const stops = await page.evaluate((leg) => {
    const { app, stage: st } = window.bard;
    app.stop();
    const clock = performance.now.bind(performance);
    let now = clock();
    performance.now = () => now;
    st.journey = { ...st.journey, legIndex: leg };
    window.step = (frames, draw = true) => {
      for (let k = 0; k < frames; k++) {
        now += 1000 / 60;
        if (st.performance) st.performance.meter = 1;
        app.frame(1 / 60, draw && k === frames - 1);
      }
    };
    window.here = () => {
      if (st.nextMet?.people.length) return st.nextMet.people.map((p) => p.person.group);
      const animal = st.nextMet?.animal;
      if (animal) return animal.spot ? [animal.creature.group] : [];
      if (st.shown.length) return st.shown.map((p) => p.group);
      const drift = st.creatureDrift;
      return drift && !drift.departing ? [st.creatures.get(drift.figure).group] : [];
    };
    window.seek = 0;
    const look = st.lookForSpot.bind(st);
    st.lookForSpot = (...of) => {
      const from = clock();
      look(...of);
      window.seek = Math.max(window.seek, clock() - from);
    };
    window.folk = () => window.here().map((g) => {
      const v = g.position.clone();
      v.y += st.nextMet?.animal ? 0.3 : 0.9;
      v.project(st.rig.camera);
      return { x: g.position.x, z: g.position.z, turn: g.rotation.y, scale: g.scale.x, seen: g.visible && Math.abs(v.x) < 0.98 && v.y < 1 && v.y > -0.3, at: [v.x.toFixed(2), v.y.toFixed(2)].join() };
    });
    return st.road.stops.filter((s) => s.kind === 'encounter' || s.kind === 'crossroads').map((s) => s.s);
  }, LEG);
  const ids = [];
  for (const s of stops) {
    let who = null;
    for (const m of [60, 30, 12]) {
      const saw = await page.evaluate(([to]) => {
        const st = window.bard.stage;
        window.bard.pose({ s: to });
        st.setPhase('walking');
        window.step(12);
        return { id: st.nextMet?.roll.def.id, animal: !!st.nextMet?.animal, folk: st.nextMet ? window.folk() : [] };
      }, [s - 4 - m]);
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/${width}-${d}-${Math.round(s)}-${String(m).padStart(2, '0')}m.png` });
      who ??= saw.id;
      if (!saw.id || saw.id !== who) bad.push(`${Math.round(s)}: ${who} became ${saw.id}`);
      if (saw.animal && !saw.folk.length) bad.push(`${Math.round(s)}: ${saw.id} not placed at ${m} m`);
      if (saw.folk.length && !(saw.animal && m > 30) && !saw.folk.some((f) => f.seen)) bad.push(`${Math.round(s)}: ${saw.id} not in the picture at ${m} m (${saw.folk.map((f) => f.at).join(' ')})`);
    }
    const { before, after, phase } = await page.evaluate(() => {
      const st = window.bard.stage;
      let before = [];
      for (let k = 0; k < 1500 && st.journey.phase === 'walking'; k++) {
        if (st.nextMet && st.nextMet.stop.s - 4 - st.journey.s < 0.2) before = window.folk();
        window.step(1, false);
      }
      window.step(1);
      return { before, after: window.folk(), phase: st.journey.phase };
    });
    if (phase !== 'encounter') bad.push(`${Math.round(s)}: never met (${phase})`);
    if (before.length !== after.length) bad.push(`${Math.round(s)}: ${before.length} waiting, ${after.length} met`);
    ids.push(who);
    met += after.length ? 1 : 0;
    before.forEach((b, i) => {
      const a = after[i];
      if (!a) return;
      const moved = Math.hypot(a.x - b.x, a.z - b.z);
      const turned = Math.abs(Math.atan2(Math.sin(a.turn - b.turn), Math.cos(a.turn - b.turn)));
      if (moved > 0.15 || turned > 0.1 || b.scale > 1.02) bad.push(`${Math.round(s)}: jumps ${moved.toFixed(2)} m, turns ${turned.toFixed(2)}, scale ${b.scale.toFixed(2)}`);
    });
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${width}-${d}-${Math.round(s)}-00.png` });
    // The place found from far off is the one he would have found standing there.
    const strayed = await page.evaluate((figureAt) => {
      const st = window.bard.stage;
      const drift = st.creatureDrift;
      if (!drift || drift.departing) return null;
      const again = st.animalMet({ id: figureAt }, drift.figure, st.currentStop.seed, st.knownHere);
      while (!again.spot) st.lookForSpot(again, st.subject);
      return Math.abs(again.spot.bearing - st.facing) > 0.01 ? `${st.facing.toFixed(2)} from afar, ${again.spot.bearing.toFixed(2)} from here` : null;
    }, who);
    if (strayed) bad.push(`${Math.round(s)}: ${who} ${strayed}`);
    await page.evaluate(() => window.bard.stage.resume());
  }
  const seek = await page.evaluate(() => window.seek);
  console.log(`${bad.length ? 'FAIL' : 'ok  '} day ${d} ${width}x${height}, ${stops.length} meetings (${ids.join(', ')}), ${seek.toFixed(1)} ms to look ${bad.join('; ')}`);
  failed += bad.length;
  await ctx.close();
}
const queue = [...scenes];
await Promise.all([0, 1, 2].map(async () => {
  while (queue.length) await walk(queue.shift());
}));
if (met === 0) failed++;
console.log(`${met} meetings with somebody`);
await browser.close();
process.exit(failed ? 1 : 0);
