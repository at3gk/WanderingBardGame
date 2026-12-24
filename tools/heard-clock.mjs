// Task 274 check: does the beat clock follow the ear?
//
// Fakes `AudioContext.outputLatency` at 0.2 s (a Bluetooth headset), lets
// the walk's tune start, then taps each note at the moment its beat is
// *heard*: audio-clock time minus the faked latency, worked out here from
// `ctx.currentTime` and the tune's anchor — not from `tuneNowMs`, so the
// check does not grade the game with its own answer. Before task 274 every
// one of those taps was judged 200 ms late — past the 120 ms perfect window,
// so a 'good' at best, and the note had crossed the line a fifth of a second
// before it sounded. Now they should land as perfects.
//
// Usage: npm run build && npx vite preview &  node tools/heard-clock.mjs
// Exits 1 if the game did not pick up the offset, the judge's clock is more
// than 5 ms off the ear, or fewer than 80% of the heard-beat taps were
// perfects.
import { launch, BASE_URL } from './browser.mjs';

const FAKE_LATENCY_SEC = 0.2;

const browser = await launch();
const page = await browser.newPage({ viewport: { width: 360, height: 740 } });
await page.addInitScript((latency) => {
  Object.defineProperty(AudioContext.prototype, 'outputLatency', {
    configurable: true,
    get: () => latency,
  });
}, FAKE_LATENCY_SEC);
await page.goto(BASE_URL);
await page.waitForFunction(() => !!window.bard?.stage);

const result = await page.evaluate(
  (latency) =>
    new Promise((resolve) => {
      const stage = window.bard.stage;
      const canvas = window.bard.app.renderer.domElement;
      const tap = () =>
        canvas.dispatchEvent(
          new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', bubbles: true }),
        );
      tap(); // bring the audio up
      stage.wait.cancel(); // timing is what is measured: let the tune run
      // Each note is tapped at its heard moment by spinning the main thread
      // through the last stretch before it (timers slip by tens of ms while
      // SwiftShader draws; the audio clock runs on its own thread, so the
      // spin does not stop it). The tap records how far off it fired.
      const done = new Set();
      let taps = 0;
      let perfects = 0;
      let worstOffMs = 0;
      let judgeLeadMs = 0;
      const heardMs = () => (stage.ctx.currentTime - stage.tuneAnchorSec - latency) * 1000;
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
            worstOffMs = Math.max(worstOffMs, Math.abs(heardMs() - beat.hitTimeMs));
            // What the judge reads vs the ear: ~0 now, +200 ms before 274.
            judgeLeadMs = Math.max(judgeLeadMs, Math.abs(stage.tuneNowMs() - heardMs()));
            const before = stage.performance.perfects;
            tap();
            taps += 1;
            if (stage.performance.perfects > before) perfects += 1;
          }
        }
        if (elapsed > 16500) {
          resolve({ offsetMs: stage.heardOffsetMs, taps, perfects, worstOffMs, judgeLeadMs, outputLatency: ctx?.outputLatency });
          return;
        }
        setTimeout(tick, 20);
      };
      tick();
    }),
  FAKE_LATENCY_SEC,
);
await browser.close();

console.log(JSON.stringify(result));
const okOffset = Math.abs(result.offsetMs - FAKE_LATENCY_SEC * 1000) < 1;
const rate = result.taps > 0 ? result.perfects / result.taps : 0;
console.log(`offset picked up: ${okOffset}; heard-beat taps ${result.perfects}/${result.taps} perfect (${Math.round(rate * 100)}%)`);
process.exit(okOffset && result.judgeLeadMs < 5 && result.taps >= 4 && rate >= 0.8 ? 0 : 1);
