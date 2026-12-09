// What the screen shows in the first seconds after walking on from the fire
// (run 376, the check for task 294). Fresh visit on the phone profile
// (390x844 touch), posed 5 m short of the campfire, waits for camp, then
// calls the stage's walkOn() and screenshots at 0.1, 0.4, 1, 2 and 4 s
// (walkon_<ms>.png, cwd; walkon_before.png is the fire). Logs per shot the
// rAF frames run, the phase, s, the world group's child count, whether the
// bard (0.9 m up) projects inside the viewport, and the camera's distance
// to that point.
//
// Pass/fail since run 377 (task 294): exits 1 if any shot has the bard out
// of view or the camera more than 15 m from it. Run 376, before the fix,
// on SwiftShader: 0.1 s and 0.4 s showed an empty fogged plane, 1-2 s a low
// sideways view without the bard, and only ~4 s the walking framing — the
// camera 1213 m from the bard at 0.2 s, 82 m at 2 s, 3 m at 4 s, because
// the new leg's road starts elsewhere in world space and the rig damped
// across the gap. `CameraRig.cut()` in walkOn lands it on the new road.
// Run 381 (task 298): also logs the bard's screen x at the fire and on each
// of the first ten frames after walking on, and fails if any is out of
// view. Phone portrait on main: camp x=0.64, frame 1 x=-1.04 (off the left
// edge), back to ~0 by frame 4 — the cut snaps onto the *resting* framing
// on a road with no fire, and the blend swings it to the walk (task 299).
// Run 382 (task 299): exits 0. `cut()` completes the mood blend and the
// rig's snap now builds frame 1 on the subject's heading (it used the
// camp's): camp x=0.63, frame 1 x=0.27, easing to 0.15 by frame 10.
// Needs `vite preview` on 4173.
import { launch, BASE_URL } from './browser.mjs';
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
await page.goto(BASE_URL);
await page.waitForFunction(() => window.bard?.stage, null, { timeout: 30000 });
await page.evaluate(() => { const s = window.bard.stage; s.pose({ s: s.road.lengthM - 5 }); });
await page.waitForFunction(() => window.bard.stage.journey.phase === 'resting', null, { timeout: 60000 });
await page.waitForTimeout(3000);
await page.screenshot({ path: 'walkon_before.png' });
let failed = false;
const t0 = Date.now();
// Per-frame probe (run 381, task 298): where the bard projects at the fire
// and on each of the first ten frames after the cut. The timed samples
// below land several frames in under SwiftShader; on a phone the first
// frames are the ones a player sees during the turn of the page.
await page.evaluate(() => {
  window.__frames = 0;
  window.__early = [];
  const s = window.bard.stage;
  const at = () => {
    const cam = s.camera; const V = cam.position.constructor;
    const b = new V(); s.bard.group.getWorldPosition(b); b.y += 0.9;
    cam.updateMatrixWorld();
    const v = b.clone().project(cam);
    return { x: +v.x.toFixed(2), y: +v.y.toFixed(2), inView: Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1 && v.z < 1 };
  };
  window.__early.push({ frame: 'camp', ...at() });
  const count = () => {
    window.__frames++;
    if (window.__frames <= 10) window.__early.push({ frame: window.__frames, ...at() });
    requestAnimationFrame(count);
  };
  requestAnimationFrame(count);
  s.walkOn();
});
for (const ms of [100, 400, 1000, 2000, 4000]) {
  const wait = ms - (Date.now() - t0);
  if (wait > 0) await page.waitForTimeout(wait);
  const info = await page.evaluate(() => {
    const s = window.bard.stage;
    const cam = s.camera;
    const V = cam.position.constructor;
    const b = new V(); s.bard.group.getWorldPosition(b); b.y += 0.9;
    const v = b.clone().project(cam);
    const bardInView = Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1 && v.z < 1;
    const camToBardM = +cam.position.distanceTo(b).toFixed(1);
    return { frames: window.__frames, phase: s.journey.phase, s: +s.journey.s.toFixed(1), worldChildren: s.world.group.children.length, bardInView, camToBardM };
  });
  console.log(`${String(Date.now() - t0).padStart(5)} ms ${JSON.stringify(info)}`);
  if (!info.bardInView || info.camToBardM > 15) failed = true;
  await page.screenshot({ path: `walkon_${ms}.png` });
}
const early = await page.evaluate(() => window.__early);
for (const e of early) {
  console.log(`  frame ${String(e.frame).padStart(4)}: bard x=${e.x} y=${e.y}${e.inView ? '' : '  OUT OF VIEW'}`);
  if (e.frame !== 'camp' && !e.inView) failed = true;
}
await browser.close();
console.log(failed ? 'FAIL: bard out of frame or camera far from it after walking on' : 'OK: bard in frame, camera near it, from the first shot');
process.exit(failed ? 1 : 0);
