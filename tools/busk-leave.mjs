// Is anybody left cut in half as he walks away from a busk? (M84, run 514.)
//
// Stands each day's busk crowd (two to four, by the day), sends him off, and steps the game by hand at 30 frames a second, so a slow
// machine sees what a phone does. For each listener it measures how much of their
// width the side of the frame leaves: "cut" is the time between 10% and 90%.
// Fails when somebody is cut for longer than MAX_CUT seconds (0.8), when anybody walks through
// the bard, or when somebody is gone from sight in one frame.
//
// Usage: npm run build && npx vite preview &  node tools/busk-leave.mjs
// ONLY=360x740 for one screen, DAYS=2026-12-27 for one day's crowd. SHOTS=<dir> writes a picture every
// EVERY (0.5) seconds.
//
// MEET=1 leaves each meeting with people in it instead (M121, run 551), ONE id at a time: MEET=three-pilgrims,late-baker for some.
// They stood in the middle of the picture and were gone in one frame.
import { build } from 'esbuild';
import { launch, BASE_URL } from './browser.mjs';

const SCREENS = (process.env.ONLY ?? '360x740,390x844,820x1180,844x390,1600x900').split(',');
const DAYS = (process.env.DAYS ?? '2026-12-27,2026-12-28,2026-12-29,2026-12-30').split(',');
const MAX_CUT = Number(process.env.MAX_CUT ?? 0.8);
const SECONDS = Number(process.env.FOR ?? 6);
const EVERY = Number(process.env.EVERY ?? 0.5);
const { SHOTS } = process.env;
let failed = false;
const { MEET } = process.env;
let people = [];
if (MEET) {
  const { outputFiles } = await build({
    stdin: { contents: 'export * from "./encounters"; export { MEETING_CAST } from "./meetingCast";', resolveDir: new URL('../src/core', import.meta.url).pathname },
    bundle: true, write: false, format: 'esm',
  });
  const { ENCOUNTERS, MEETING_CAST } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`);
  people = ENCOUNTERS.filter((d) => (MEET === '1' ? d.id in MEETING_CAST : MEET.split(',').includes(d.id)));
}
// What is left, one after another: a day's crowd at the busk, or somebody met.
const LEFT = MEET ? people.map((def) => ({ name: def.id, day: DAYS[0], def })) : DAYS.map((day) => ({ name: day, day, def: null }));

/** Everybody still on the road, as shares of the frame, after `n` steps of 1/30 s. */
function step([n, draw]) {
  const { app, stage: st } = window.bard;
  const out = [];
  for (let k = 0; k < n; k++) {
    app.frame(1 / 30, draw && k === n - 1);
    st.camera.updateMatrixWorld(true);
    out.push(window.__crowd.map((p) => {
      if (!p.group.visible) return null;
      p.group.updateMatrixWorld(true);
      let [x0, x1, y0, y1, behind] = [9, -9, 9, -9, false];
      const v = st.camera.position.clone();
      p.group.traverse((o) => {
        if (!o.isMesh || !o.visible || !o.castShadow) return;
        o.geometry.boundingBox ?? o.geometry.computeBoundingBox();
        const { min, max } = o.geometry.boundingBox;
        for (let c = 0; c < 8; c++) {
          v.set(c & 1 ? max.x : min.x, c & 2 ? max.y : min.y, c & 4 ? max.z : min.z).applyMatrix4(o.matrixWorld).project(st.camera);
          if (v.z > 1) behind = true;
          x0 = Math.min(x0, (v.x + 1) / 2);
          x1 = Math.max(x1, (v.x + 1) / 2);
          y0 = Math.min(y0, (1 - v.y) / 2);
          y1 = Math.max(y1, (1 - v.y) / 2);
        }
      });
      const b = st.subject.position;
      const off = Math.hypot(p.group.position.x - b.x, p.group.position.z - b.z);
      const seen = behind ? 0 : Math.max(0, Math.min(1, x1) - Math.max(0, x0)) / (x1 - x0);
      return { kind: p.kind, x0, x1, y0, y1, seen, off };
    }));
  }
  return out;
}

const browser = await launch();
await Promise.all(SCREENS.map(async (screen) => {
  const [width, height] = screen.split('x').map(Number);
  for (const { name, day, def } of LEFT) {
    const ctx = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => { failed = true; console.log('PAGEERROR', e.message); });
    await page.clock.setFixedTime(new Date(`${day}T15:00:00Z`));
    await page.goto(BASE_URL);
    await page.waitForFunction(() => window.bard?.stage, null, { timeout: 60000 });
    await page.evaluate((def) => {
      const { app, stage: st } = window.bard;
      app.stop();
      st.hud.putSignAway();
      if (def) {
        const stop = st.road.stops.find((o) => o.kind === 'encounter' || o.kind === 'crossroads');
        st.currentStop = stop;
        st.journey = { ...st.journey, visited: [...st.journey.visited, stop.id] };
        st.pose({ s: stop.s - 0.5, dayFraction: 0.5 });
        st.startEncounter = () => def;
        st.setPhase('encounter');
        window.__crowd = [...st.shown];
        for (let k = 0; k < 75; k++) app.frame(1 / 30, false);
        st.setPhase('walking');
        Object.defineProperty(st, 'pace', { get: () => 1, set: () => {} });
        return;
      }
      // The day's own busk, and its own crowd, done with.
      const stop = st.road.stops.find((o) => o.kind === 'busk');
      st.currentStop = stop;
      st.journey = { ...st.journey, visited: [...st.journey.visited, stop.id] };
      st.pose({ s: stop.s - 3, phase: 'busking', dayFraction: 0.5 });
      window.__crowd = st.listenerSlots.map((l) => l.person);
      st.thanks = 1;
      st.setPhase('walking');
      // A full stride: nobody here plays, and a tune nobody plays stops him.
      Object.defineProperty(st, 'pace', { get: () => 1, set: () => {} });
    }, def);
    const frames = [];
    const chunk = Math.round(EVERY * 30);
    for (let t = 0; t < SECONDS * 30; t += chunk) {
      frames.push(...(await page.evaluate(step, [chunk, !!SHOTS])));
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/leave-${screen}-${name}-${String(((t + chunk) / 30).toFixed(1)).padStart(4, '0')}.png` });
    }
    const lines = [];
    for (let i = 0; i < frames[0].length; i++) {
      const mine = frames.map((f) => f[i]);
      const first = mine.find(Boolean);
      if (!first) { failed = true; lines.push('gone as he set off VANISHED'); continue; }
      const cut = mine.filter((m) => m && m.seen > 0.1 && m.seen < 0.9).length / 30;
      const nearest = Math.min(...mine.filter(Boolean).map((m) => m.off));
      const last = mine.findLast(Boolean);
      const popped = mine.some((m, k) => k > 0 && !m && mine[k - 1] && mine[k - 1].seen > 0.02);
      const bad = [];
      if (cut > MAX_CUT) bad.push('CUT');
      if (nearest < 0.7) bad.push('WALKED THROUGH');
      if (popped) bad.push('VANISHED');
      if (bad.length) failed = true;
      const widest = Math.max(...mine.filter((m) => m && m.seen > 0.1 && m.seen < 0.9).map((m) => m.x1 - m.x0), 0);
      lines.push(`${first.kind} cut ${cut.toFixed(1)} s, ${Math.round(widest * 100)}% wide, near ${nearest.toFixed(1)} m${last.seen > 0.02 ? ', still there at the end' : ''}${bad.length ? ` ${bad.join(' ')}` : ''}`);
    }
    console.log(`${screen.padEnd(9)} ${name} ${lines.join(' | ')}`);
    await ctx.close();
  }
}));
await browser.close();
console.log(failed ? 'FAIL' : 'ok: nobody is left cut in half, or gone in one frame');
process.exit(failed ? 1 : 0);
