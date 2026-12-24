// Play a stretch of the built game as a first-time player would (task 283):
// a fresh visit on a phone viewport, a tapper that answers every note as it
// reaches the barline, and a log of every journal line (with its word count),
// every phase change, and the performance's hits/misses/perfects when each
// line went up. Read the log the way a player reads the card: is each line
// up long enough to read, does anything arrive on top of something else?
//
// Usage: npm run build && npx vite preview &  node tools/play-stretch.mjs
// SECONDS=120 (default) sets how long to play. SHOTS=1 also writes a
// screenshot (jNN.png, cwd) ~0.6 s after each journal change. NEAR_CAMP=<m>
// (task 286) poses the bard that many metres short of the campfire 2 s in,
// via the stage's `pose` handle, so the fire can be reached in a short run
// (a whole leg takes about 460 s here, since the harness misses notes).
//
// RETURNING=1 (task 303) seeds a case left open three hours ago (as
// first-words.mjs does), so the stretch is a coming-back visit.
// VIEWPORT=844x390 plays another screen (default 390x844).
//
// Not a pass/fail check: it always exits 0. Caveat: under headless
// SwiftShader a frame can hold the main thread past a note's window, so the
// tapper misses notes a person would not (run 283 saw ~35 misses to ~25
// hits on the first busk). The *taps it makes* land perfect; treat the
// miss count as harness noise, not a judging finding.
import { launch, BASE_URL } from './browser.mjs';
const SHOTS = process.env.SHOTS === '1';
const SECONDS = Number(process.env.SECONDS ?? 120);
const RETURNING = process.env.RETURNING === '1';
const [VW, VH] = (process.env.VIEWPORT ?? '390x844').split('x').map(Number);
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
page.on('console', m => { if (m.type()==='error'||m.type()==='warning') console.log('CONSOLE', m.type(), m.text()); });
page.on('pageerror', e => console.log('PAGEERROR', e.message));
if (RETURNING) {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('ps.seeded')) return;
    sessionStorage.setItem('ps.seeded', '1');
    const since = Date.now() - 3 * 60 * 60 * 1000;
    localStorage.setItem('wb.idle.v1', JSON.stringify({ v: 1, since, i: 'lute', q: 0.5 }));
  });
}
await page.goto(BASE_URL);
await page.waitForFunction(() => window.bard?.stage, null, { timeout: 30000 });
await page.evaluate((nc) => { window.__nearCamp = nc; }, Number(process.env.NEAR_CAMP ?? 0));
await page.evaluate(() => {
  const stage = window.bard.stage; const canvas = window.bard.app.renderer.domElement;
  const tap = () => canvas.dispatchEvent(new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', bubbles: true }));
  window.__log = []; const t0 = performance.now(); window.__t0 = t0;
  const L = (s) => window.__log.push(`${((performance.now()-t0)/1000).toFixed(1).padStart(6)} ${s}`);
  window.__L = L;
  tap(); L('tap (audio up)');
  let last = '', lastPhase = '', lastWalking = null, lastTapAt = performance.now(), quietSince = performance.now();
  const doneBy = new WeakMap();
  const heardMs = () => (stage.ctx.currentTime - stage.tuneAnchorSec) * 1000 - stage.heardOffsetMs;
  const tick = () => {
    const hud = stage.hud;
    const text = hud.journalBox.style.opacity !== '0' ? (hud.journalLine.textContent ?? '') : '';
    if (text !== last) { last = text; window.__shotWanted = (text||'down').slice(0,20); L(`JOURNAL ${text ? `(${text.split(/\s+/).length} words) "${text}"` : '(down)'} perf=${window.__pk ?? '-'}`); }
    const pageOpen = hud.isPageOpen;
    if (pageOpen !== window.__pageOpen) { window.__pageOpen = pageOpen; L(`PAGE ${pageOpen ? 'open' : 'closed'} journal=${text ? 'up' : 'down'}`); }
    const ph = stage.journey.phase;
    if (ph !== lastPhase || stage.walking !== lastWalking) { lastPhase = ph; lastWalking = stage.walking; L(`PHASE ${ph} walking=${stage.walking} s=${stage.journey.s.toFixed(1)} stop=${stage.currentStop?.kind ?? '-'}`); }
    let tapped = false;
    if (stage.ctx && Number.isFinite(stage.tuneAnchorSec) && stage.beats?.length) {
      let done = doneBy.get(stage.beats); if (!done) { done = new Set(); doneBy.set(stage.beats, done); }
      for (const beat of stage.beats) {
        if (beat.rest || done.has(beat.hitTimeMs)) continue;
        const lead = beat.hitTimeMs - heardMs();
        // A note the tune is waiting on (core/tuneWait.ts) is never too late.
        if (lead < -30 && stage.wait.beat?.index !== beat.index) { done.add(beat.hitTimeMs); continue; }
        if (lead > 25) continue;
        done.add(beat.hitTimeMs);
        tap(); tapped = true; lastTapAt = performance.now(); break;
      }
    }
    if (stage.performance) { const p = stage.performance; const k=`${p.hits ?? ''}/${p.misses}/${p.perfects}`; if (k!==window.__pk){window.__pk=k;} }
    window.__state = { s: stage.journey.s, phase: ph, walking: stage.walking, perf: !!stage.performance };
    setTimeout(tick, 10);
  };
  tick();
  const nearCamp = Number(window.__nearCamp);
  if (nearCamp > 0) setTimeout(() => { stage.pose({ s: stage.road.lengthM - nearCamp }); L(`POSED ${nearCamp} m short of the campfire`); }, 2000);
});
const tEnd = Date.now() + SECONDS*1000; let n=0;
while (Date.now() < tEnd) {
  await page.waitForTimeout(400);
  const want = await page.evaluate(() => { const w = window.__shotWanted; window.__shotWanted = null; return w; });
  if (want && SHOTS) { await page.waitForTimeout(600); await page.screenshot({ path: `j${String(++n).padStart(2,'0')}.png` }); }
}
const log = await page.evaluate(() => window.__log);
console.log(log.join('\n'));
await browser.close();
