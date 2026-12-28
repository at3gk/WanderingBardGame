// The grey dog goes along with the bard (M89, run 519, src/core/escort.ts).
//
// Stands the escort dog at a village meeting, walks on with a thumb that plays every
// note, and follows him on the glass until he is out of the picture. Checks that
//   - from 3 s on, until he is sat and nearly passed, all of him is inside the frame,
//     his feet above the staff's paper and nothing of him behind the bard,
//   - he keeps it up for at least 14 s, then sits, and wags for notes on the way,
//   - his feet move (a sliding dog is a toy).
// SHOTS=dir keeps pictures (SCALE=2). VIEWPORTS=360x740,844x390. ROADS=2: how many meetings of the road.
// The light runs round to the hour in the first second: the tool set him down there, the game does not.
// Usage: npm run build && npx vite preview --port 4173 &  node tools/dog-walks.mjs
import { launch, BASE_URL } from './browser.mjs';

const VIEWPORTS = (process.env.VIEWPORTS ?? '360x740,844x390,820x1180').split(',').map((v) => v.split('x').map(Number));
const ROADS = Number(process.env.ROADS ?? 1);
const SHOTS = process.env.SHOTS;
const browser = await launch();
let failed = 0;

async function one([width, height], nth) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: Number(process.env.SCALE ?? 1), isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { failed++; console.log('PAGEERROR', e.message); });
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage?.beats?.length, null, { timeout: 60000 });
  await page.touchscreen.tap(width / 2, height * 0.75);
  const met = await page.evaluate((nth) => {
    const st = window.bard.stage;
    const start = st.startEncounter.bind(st);
    const stops = st.road.stops.filter((x) => x.kind === 'encounter' || x.kind === 'crossroads');
    let left = nth;
    for (const stop of stops) {
      st.pose({ s: stop.s - 0.5 });
      const kept = st.journey;
      let seed = -1;
      for (let i = 0; i < 4000 && seed < 0; i++) {
        st.currentStop = { ...stop, seed: i };
        st.journey = { ...kept, met: ['wall-cat'], totalEncounters: 6 };
        if (start().id === 'escort-dog') seed = i;
      }
      st.journey = kept;
      if (seed < 0 || left-- > 0) continue;
      stop.seed = seed;
      st.dropPay();
      st.startEncounter = () => {
        st.journey = { ...st.journey, met: ['wall-cat'], totalEncounters: 6 };
        const def = start();
        st.startEncounter = start;
        return def;
      };
      st.currentStop = stop;
      st.setPhase('encounter');
      return { s: stop.s, said: st.hud.journalLine.textContent };
    }
    return null;
  }, nth);
  if (!met) { console.log(`${width}x${height} no village meeting ${nth} on today's road`); await ctx.close(); return; }
  await page.waitForTimeout(2500);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/dog-${width}-${nth}-met.png` });
  await page.evaluate(() => {
    const st = window.bard.stage;
    const dog = st.creatures.get('dog');
    const cam = st.rig.camera;
    const V = cam.position.constructor;
    const v = new V();
    const box = (group) => {
      const b = { x0: 9, x1: -9, y0: 9, y1: -9, behind: false };
      group.updateMatrixWorld(true);
      group.traverse((o) => {
        if (!o.isMesh || !o.visible) return;
        o.geometry.computeBoundingBox();
        const g = o.geometry.boundingBox;
        for (let i = 0; i < 8; i++) {
          v.set(i & 1 ? g.max.x : g.min.x, i & 2 ? g.max.y : g.min.y, i & 4 ? g.max.z : g.min.z).applyMatrix4(o.matrixWorld).project(cam);
          if (v.z > 1) b.behind = true;
          b.x0 = Math.min(b.x0, (v.x + 1) / 2); b.x1 = Math.max(b.x1, (v.x + 1) / 2);
          b.y0 = Math.min(b.y0, (1 - v.y) / 2); b.y1 = Math.max(b.y1, (1 - v.y) / 2);
        }
      });
      return b;
    };
    const clock = () => st.app.globals.uTime.value;
    const t0 = clock();
    window.seen = [];
    // Counted, not watched for: a wag is a sixth of a second and this machine draws five frames in one.
    window.wags = 0;
    const note = dog.heard.note.bind(dog.heard);
    dog.heard.note = () => { window.wags++; note(); };
    let last = null;
    const look = () => {
      const drift = st.creatureDrift;
      if (!drift?.escort) { if (window.seen.length) window.over = true; else requestAnimationFrame(look); return; }
      const b = box(dog.group);
      const bard = box(st.bard.group);
      window.seen.push({
        t: clock() - t0, stage: drift.escort.stage, forward: drift.escort.forward, ...b, bx0: bard.x0, bx1: bard.x1, by1: bard.y1, by0: bard.y0,
        leg: dog.forelegs[0].rotation.x,
      });
      if (b.behind || drift.escort.forward < -2) { window.over = true; return; }
      requestAnimationFrame(look);
    };
    st.resume();
    // A thumb in time.
    const play = () => {
      const beat = st.performance && st.beats.find((x) => !x.rest && Math.abs(x.hitTimeMs - st.tuneNowMs()) < 60 && x !== last);
      if (beat) {
        last = beat;
        window.bard.app.renderer.domElement.dispatchEvent(new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', bubbles: true, clientX: 150, clientY: 300 }));
      }
      if (!window.over) requestAnimationFrame(play);
    };
    requestAnimationFrame(look);
    requestAnimationFrame(play);
  });
  for (let n = 0; n < 30 && !(await page.evaluate(() => window.over)); n++) {
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/dog-${width}-${nth}-${String(n).padStart(2, '0')}.png` });
    await page.waitForTimeout(1000);
  }
  const { seen, wags } = await page.evaluate(() => ({ seen: window.seen, wags: window.wags }));
  const bad = [];
  const settled = seen.filter((f) => f.t > 3 && f.stage !== 'sat');
  const out = settled.filter((f) => f.x0 < 0.02 || f.x1 > 0.98);
  if (out.length) bad.push(`${out.length} of ${settled.length} frames at the edge (x ${Math.min(...out.map((f) => f.x0)).toFixed(2)})`);
  const low = settled.filter((f) => f.y1 > 0.65);
  if (low.length) bad.push(`${low.length} frames behind the staff (feet ${Math.max(...low.map((f) => f.y1)).toFixed(2)})`);
  const hidden = settled.filter((f) => f.x1 > f.bx0 + (f.x1 - f.x0) * 0.35 && f.y1 > f.by0);
  // A swinging lute and a turned muzzle may touch for a frame; these are boxes, not outlines.
  if (hidden.length > settled.length * 0.03) bad.push(`${hidden.length} frames behind the bard (at ${hidden[0].t.toFixed(1)} s)`);
  const beside = seen.filter((f) => f.stage === 'beside');
  const besideSec = beside.length ? beside.at(-1).t : 0;
  if (besideSec < 14) bad.push(`with him for ${besideSec.toFixed(1)} s only`);
  if (!seen.some((f) => f.stage === 'sat')) bad.push('never sat down');
  if (!settled.some((f) => f.leg > 0.3) || !settled.some((f) => f.leg < -0.3)) bad.push('his legs are still');
  if (wags < 8) bad.push(`${wags} wags for a line and more of the tune`);
  failed += bad.length;
  const mid = settled[Math.floor(settled.length / 2)];
  console.log(`${bad.length ? 'FAIL' : 'ok  '} ${width}x${height} s=${Math.round(met.s)} "${met.said}" ${seen.length} frames, beside ${besideSec.toFixed(1)} s, all ${seen.at(-1)?.t.toFixed(1)} s; ${wags} wags; mid-walk x ${mid?.x0.toFixed(2)}-${mid?.x1.toFixed(2)} y ${mid?.y0.toFixed(2)}-${mid?.y1.toFixed(2)} (bard from ${mid?.bx0.toFixed(2)}) ${bad.join('; ')}`);
  await ctx.close();
}
for (const v of VIEWPORTS) for (let i = 0; i < ROADS; i++) await one(v, i);
await browser.close();
process.exit(failed ? 1 : 0);
