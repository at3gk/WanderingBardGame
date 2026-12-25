// Is the bard seen playing while the player plays (run 454)? Taps every note in
// time on a fresh visit, then stops tapping, and asks the drawn figure where the
// instrument is and how much of it stands clear of the staff's paper.
//
// Usage: npm run build && npx vite preview &  node tools/walk-plays.mjs
// Takes about 40 s. VIEWPORT=390x844 plays another screen (default 360x740).
// SHOTS=1 writes walk-plays-NN.png (cwd). Exits 1 on a failure.
import { launch, BASE_URL } from './browser.mjs';
const [w, h] = (process.env.VIEWPORT ?? '360x740').split('x').map(Number);
const SHOTS = process.env.SHOTS === '1';
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
const faults = [];
page.on('pageerror', (e) => faults.push(`page error: ${e.message}`));
await page.goto(BASE_URL);
await page.waitForFunction(() => window.bard?.stage, null, { timeout: 30000 });
await page.evaluate(() => {
  const stage = window.bard.stage;
  const canvas = window.bard.app.renderer.domElement;
  window.__playing = true;
  window.__hits = 0;
  const pluck = stage.bard.pluck.bind(stage.bard);
  stage.bard.pluck = (k) => { window.__hits++; pluck(k); };
  const tap = () => canvas.dispatchEvent(new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', bubbles: true }));
  const heard = () => (stage.ctx.currentTime - stage.tuneAnchorSec) * 1000 - stage.heardOffsetMs;
  const done = new Set();
  tap();
  const tick = () => {
    if (window.__playing && stage.ctx && Number.isFinite(stage.tuneAnchorSec)) {
      for (const beat of stage.beats ?? []) {
        if (beat.rest || done.has(beat.index)) continue;
        const lead = beat.hitTimeMs - heard();
        if (lead < -150 && stage.wait.beat?.index !== beat.index) { done.add(beat.index); continue; }
        if (lead <= 25) { done.add(beat.index); tap(); }
        break;
      }
    }
    setTimeout(tick, 8);
  };
  tick();
});
let shot = 0;
const look = async () => {
  if (SHOTS) await page.screenshot({ path: `walk-plays-${String(++shot).padStart(2, '0')}.png` });
  return page.evaluate(() => {
    const { bard, rig } = window.bard.stage;
    const camera = window.bard.app.camera ?? rig.camera;
    bard.group.updateMatrixWorld(true);
    // The middle of the body, where the strings are, on the screen: 0 top, 1 foot.
    const p = bard.instrumentPivot.position.clone().set(0, -0.2, 0).applyMatrix4(bard.instrumentPivot.matrixWorld).project(camera);
    return { hits: window.__hits, front: bard.instrumentPivot.position.z > 0, down: (1 - p.y) / 2, across: (1 + p.x) / 2, walking: window.bard.stage.pace > 0.5 };
  });
};
const seen = [];
await page.waitForTimeout(4000);
for (let i = 0; i < 8; i++) { await page.waitForTimeout(900); seen.push(await look()); }
await page.evaluate(() => { window.__playing = false; });
await page.waitForTimeout(500);
const after = [];
for (let i = 0; i < 9; i++) { await page.waitForTimeout(900); after.push(await look()); }
await browser.close();
const strolling = seen.filter((s) => s.walking);
for (const s of seen) console.log(`tapping  hits ${s.hits} ${s.front ? 'in hand' : 'on back'} ${s.walking ? 'walking' : 'standing'} at ${s.across.toFixed(2)}, ${s.down.toFixed(3)}`);
for (const s of after) console.log(`left be  hits ${s.hits} ${s.front ? 'in hand' : 'on back'} ${s.walking ? 'walking' : 'standing'}`);
if (strolling.length < 5) faults.push(`walking in only ${strolling.length} of 8 looks`);
if (strolling.some((s) => !s.front)) faults.push('the instrument was on his back while notes were being hit');
// The phone's paper starts at 0.66 of the screen (FLAT_MIDDLE_DOWN less its margin).
if (w < h && strolling.some((s) => s.down > 0.66)) faults.push('the strings were behind the staff');
console.log(faults.length ? `FAIL\n${faults.join('\n')}` : 'PASS');
process.exit(faults.length ? 1 : 0);
