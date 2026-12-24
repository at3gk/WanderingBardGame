// Task 277 check: is a tap judged where the finger landed?
//
// A pointerdown that arrives while a frame is rendering waits in the event
// queue; its handler runs late, and before task 277 the judge read the tune
// clock at that late moment. This check builds each tap's PointerEvent at
// the note's heard moment (so `event.timeStamp` is "when the finger
// landed"), then holds the main thread for QUEUE_MS — a busy frame — and
// only then dispatches it, exactly what a queued touch looks like to the
// handler. The heard moment is worked out here from `ctx.currentTime`, the
// tune's anchor and the game's heard offset, not from the judge's clock.
//
// Before 277 every such tap was judged QUEUE_MS late (150 ms: past the
// perfect window, so 'good' at best). Now the judge subtracts the queue time
// and they should land as perfects.
//
// Usage: npm run build && npx vite preview &  node tools/input-lag.mjs
// Exits 1 if fewer than 80% of the queued taps were perfects.
import { launch, BASE_URL } from './browser.mjs';

const QUEUE_MS = 150;

const browser = await launch();
const page = await browser.newPage({ viewport: { width: 360, height: 740 } });
await page.goto(BASE_URL);
await page.waitForFunction(() => !!window.bard?.stage);

const result = await page.evaluate(
  (queueMs) =>
    new Promise((resolve) => {
      const stage = window.bard.stage;
      const canvas = window.bard.app.renderer.domElement;
      const makeTap = () =>
        new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', bubbles: true });
      canvas.dispatchEvent(makeTap()); // bring the audio up
      stage.wait.cancel(); // timing is what is measured: let the tune run
      const done = new Set();
      let taps = 0;
      let perfects = 0;
      let worstLagSeenMs = 0;
      const heardMs = () =>
        (stage.ctx.currentTime - stage.tuneAnchorSec) * 1000 - stage.heardOffsetMs;
      const t0 = performance.now();
      const tick = () => {
        const ctx = stage.ctx;
        const perf = stage.performance;
        const elapsed = performance.now() - t0;
        if (ctx && perf && Number.isFinite(stage.tuneAnchorSec) && elapsed > 1500) {
          for (const beat of stage.beats) {
            if (beat.rest || done.has(beat.index)) continue;
            const lead = beat.hitTimeMs - heardMs();
            if (lead < -20) {
              done.add(beat.index); // slipped past it; not graded
              continue;
            }
            if (lead > 400) continue;
            done.add(beat.index);
            while (heardMs() < beat.hitTimeMs) {
              /* spin to the heard beat */
            }
            const event = makeTap(); // the finger lands now
            const landed = performance.now();
            while (performance.now() - landed < queueMs) {
              /* a busy frame: the event waits in the queue */
            }
            worstLagSeenMs = Math.max(worstLagSeenMs, performance.now() - event.timeStamp);
            const before = stage.performance.perfects;
            canvas.dispatchEvent(event);
            taps += 1;
            if (stage.performance?.perfects > before) perfects += 1;
            break; // one tap per tick, so the frame loop gets to run between
          }
        }
        if (elapsed > 16500) {
          resolve({ taps, perfects, worstLagSeenMs });
          return;
        }
        setTimeout(tick, 20);
      };
      tick();
    }),
  QUEUE_MS,
);
await browser.close();

console.log(JSON.stringify(result));
const rate = result.taps > 0 ? result.perfects / result.taps : 0;
console.log(`queued taps (${QUEUE_MS} ms): ${result.perfects}/${result.taps} perfect (${Math.round(rate * 100)}%)`);
process.exit(result.taps >= 4 && rate >= 0.8 ? 0 : 1);
