// Can the bard be seen while the next tune comes onto the staff after a stop? (M35, run 466.)
// Poses a fresh visit at a meeting, a view and the busk, plays the line there to its
// end (a busk is left as it is), and as he walks on follows the staff's paper and the drawn figure for 5 s of
// game time. How much of him stands behind the paper, and is his hat ever under it?
//
// Usage: npm run build && npx vite preview &  node tools/staff-return.mjs
// About 25 s a screen. VIEWPORT=390x844,844x390 narrows the set (default 360x740,
// 390x844, 844x390). Also how long the thumb has nothing to do, from the stop's last
// note to the next tune's first (M239, run 653): at most IDLE seconds (4.4). LOG=1 prints every sample. SHOTS=<dir> writes pictures.
// Exits 1 on a failure.
import fs from 'node:fs';
import { launch, BASE_URL } from './browser.mjs';

const screens = (process.env.VIEWPORT ?? '360x740,390x844,844x390').split(',');
const SHOTS = process.env.SHOTS;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
/** Of his height, hat to boots, how much the paper may hide on the way back. */
const MOST_HIDDEN = Number(process.env.MOST ?? 0.4);
/** The first note must still be seen coming for this long, seconds. */
const LEAST_NOTICE_SEC = 1.7;
/** From the last note of a stop to the next that can be played. */
const MOST_IDLE_SEC = Number(process.env.IDLE ?? 4.4);

function follow() {
  const stage = window.bard.stage;
  const clock = window.bard.app.globals.uTime;
  const t0 = clock.value;
  window.__idleBefore = t0 - (window.__lastNote ?? t0);
  const log = (window.__log = []);
  const V = stage.camera.position.constructor;
  const at = (up) => {
    const v = new V();
    stage.bard.group.getWorldPosition(v);
    v.y += up;
    v.project(stage.camera);
    return { x: (v.x + 1) / 2, y: (1 - v.y) / 2 };
  };
  const tick = () => {
    const t = clock.value - t0;
    if (t > 5) { window.__followed = true; return; }
    const { notes, camera } = stage;
    camera.updateMatrixWorld(true);
    let paper = null;
    if (notes.group.visible) {
      // Where the paper is solid, not where its edge fades out.
      const v = new V(0, (notes.printedHigh - 6) * 0.082, -notes.flat.depth);
      v.y += notes.ribbon.position.y;
      // One step of the staff is 0.082 m (`STEP_M`).
      paper = (1 - v.applyMatrix4(camera.projectionMatrix).y) / 2;
    }
    const hat = at(1.45);
    const feet = at(0);
    const first = stage.tuneMode === 'walk' ? stage.beats.find((b) => !b.rest) : null;
    log.push({
      t, paper, hat: hat.y, feet: feet.y, x: hat.x,
      shown: notes.presence?.value ?? 1,
      note: first ? (first.hitTimeMs - stage.tuneNowMs()) / 1000 : null,
    });
    requestAnimationFrame(tick);
  };
  window.__followed = false;
  tick();
}

const browser = await launch();
let failed = 0;
for (const screen of screens) {
  const [width, height] = screen.split('x').map(Number);
  await Promise.all(['encounter', 'vista', 'busk'].map(async (kind) => {
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => { failed++; console.log('PAGEERROR', e.message); });
    await page.clock.setFixedTime(new Date('2026-12-25T15:00:00Z'));
    await page.goto(BASE_URL);
    await page.waitForFunction(() => window.bard?.stage, null, { timeout: 30000 });
    await page.evaluate((kind) => {
      const st = window.bard.stage;
      const stop = st.road.stops.find((s) => s.kind === kind);
      st.pose({ s: stop.s - 0.5, dayFraction: stop.s / st.road.lengthM });
      window.__until = window.bard.app.globals.uTime.value + 4;
    }, kind);
    await page.waitForFunction(() => window.bard.stage.currentStop, null, { timeout: 20000, polling: 30 });
    // Long enough for the stop's own camera to settle, short of its own end.
    await page.waitForFunction(() => window.bard.app.globals.uTime.value > window.__until, null, { timeout: 30000, polling: 30 });
    // The line played at an easy pace, each note as it stands at the barline.
    if (kind !== 'busk') {
      await page.evaluate(() => {
        const st = window.bard.stage;
        const canvas = window.bard.app.renderer.domElement;
        const time = window.bard.app.globals.uTime;
        let sounded = 0;
        const timer = setInterval(() => {
          const line = st.viewTune ?? st.meetingTune;
          // Some of a view's are the bard's own.
          if (line && line.played !== sounded) { sounded = line.played; window.__lastNote = time.value; }
          if (!line || line.played >= line.notes.length) { clearInterval(timer); return; }
          if (st.standingStaff.waiting(line.played) === null) return;
          canvas.dispatchEvent(new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', bubbles: true }));
        }, 30);
      });
    }
    await page.evaluate(`new Promise((done) => {
      const st = window.bard.stage;
      const go = () => { (${follow.toString()})(); done(); };
      if (${kind === 'busk'}) { go(); st.resume(); return; }
      const resume = st.resume.bind(st);
      st.resume = () => { st.resume = resume; go(); resume(); };
    })`);
    let n = 0;
    while (!(await page.evaluate(() => window.__followed))) {
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/${screen}-${kind}-${String(n++).padStart(2, '0')}.png` });
      await page.waitForTimeout(150);
    }
    const log = await page.evaluate(() => window.__log);
    const rows = log.map((r) => ({
      ...r,
      hidden: r.paper === null || r.shown < 0.5 ? 0 : Math.max(0, Math.min(1, (r.feet - r.paper) / (r.feet - r.hat))),
    }));
    if (process.env.LOG === '1') {
      for (let t = 0; t < 5; t += 0.25) {
        const r = rows.find((q) => q.t >= t);
        if (r) console.log(`   ${r.t.toFixed(2)} hidden ${r.hidden.toFixed(2)} shown ${r.shown.toFixed(2)} hat ${r.hat.toFixed(2)} feet ${r.feet.toFixed(2)} x ${r.x.toFixed(2)} paper ${r.paper?.toFixed(2)} note in ${r.note?.toFixed(2)}`);
      }
    }
    const worst = rows.reduce((a, b) => (b.hidden > a.hidden ? b : a));
    const last = rows[rows.length - 1];
    // The first frames still show the stop's own line.
    const back = rows.find((r) => r.note !== null && r.paper !== null && r.shown >= 0.5);
    // After a stop the staff is up all along: the note is seen coming from the moment he walks on.
    const stayed = kind !== 'busk' && back && rows.every((r) => r.paper !== null && r.shown >= 0.99);
    const notice = back && back.note + (stayed ? back.t : 0);
    const idle = back && kind !== 'busk' ? (await page.evaluate(() => window.__idleBefore)) + back.t + back.note : null;
    const bad = [];
    if (idle !== null && idle > MOST_IDLE_SEC) bad.push(`nothing to play for ${idle.toFixed(1)} s`);
    if (rows.length < 20) bad.push(`only ${rows.length} frames seen`);
    if (!back) bad.push('the staff never came back');
    if (worst.hidden > Math.max(MOST_HIDDEN, last.hidden + 0.08)) bad.push(`the staff hid ${Math.round(worst.hidden * 100)}% of him at ${worst.t.toFixed(1)} s`);
    if (kind !== 'busk' && !stayed) bad.push('the staff went away');
    if (back && notice < LEAST_NOTICE_SEC) bad.push(`the first note was ${notice.toFixed(1)} s off when the staff came`);
    if (bad.length) failed++;
    console.log(`${bad.length ? 'FAIL' : 'ok  '} ${screen} after ${kind.padEnd(9)} staff back at ${back?.t.toFixed(1)} s, first note ${notice?.toFixed(1)} s off, most hidden ${worst.hidden.toFixed(2)} at ${worst.t.toFixed(1)} s, settled ${last.hidden.toFixed(2)}${idle === null ? '' : `, nothing to play ${idle.toFixed(1)} s`} ${bad.join('; ')}`);
    await ctx.close();
  }));
}
await browser.close();
process.exit(failed ? 1 : 0);
