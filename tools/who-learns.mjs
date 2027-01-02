// Does a letter fade for playing and stay for drumming? (run 445, core/attention.ts)
//
// Plays the first stretch of the built game three times on a 360x740 phone, 20 s
// each, from a fresh save: answering each note as it reaches the barline, tapping
// at random about four times a second, and answering one note in three (a
// beginner; the rest go by). All should hit notes; only the first should take
// letters away, and closing and opening the game must not start its day's
// fading again (run 447). Exits 1 if not. About 80 s.
//
// Usage: npm run build && npx vite preview --port 4173 &  node tools/who-learns.mjs
// SHOTS=<dir> also writes a picture of each.
import { launch, BASE_URL } from './browser.mjs';

const SECONDS = Number(process.env.SECONDS ?? 20);
const browser = await launch();
const out = {};
for (const mode of ['plays', 'drums', 'third']) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage?.beats?.length, null, { timeout: 30000 });
  await page.evaluate((how) => {
    const stage = window.bard.stage;
    const canvas = window.bard.app.renderer.domElement;
    // `lateMs`: how long ago the finger landed. This container can sleep through a note by a
    // fifth of a second; a real touch carries its own time, and the game judges by that.
    const tap = (lateMs = 0) => {
      const touch = new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', bubbles: true });
      const at = performance.now() - lateMs;
      Object.defineProperty(touch, 'timeStamp', { get: () => at });
      canvas.dispatchEvent(touch);
    };
    window.__taps = 0;
    const done = new Set();
    let nextAt = performance.now() + 500;
    const tick = () => {
      if (how === 'drums') {
        if (performance.now() >= nextAt) { tap(); window.__taps++; nextAt = performance.now() + 120 + Math.random() * 260; }
      } else {
        const waiting = stage.wait.beat?.index;
        const now = stage.tuneNowMs();
        for (const beat of stage.beats) {
          if (beat.rest || done.has(beat.index)) continue;
          const lead = beat.hitTimeMs - now;
          if (lead > 20) break;
          done.add(beat.index);
          if (lead < -230 && waiting !== beat.index) continue;
          // A note that is being waited for has to be played, or nothing moves.
          if (how === 'third' && waiting !== beat.index && beat.index % 3) continue;
          tap(waiting === beat.index ? 0 : Math.max(0, -lead)); window.__taps++; break;
        }
      }
      setTimeout(tick, 10);
    };
    tick();
  }, mode);
  await page.waitForTimeout(SECONDS * 1000);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${mode}.png` });
  out[mode] = await page.evaluate(() => {
    const { scaffold, performance: p } = window.bard.stage;
    const places = Object.values(scaffold.positions);
    return { taps: window.__taps, hits: p?.hits ?? 0, missed: p?.misses ?? 0, learned: places.reduce((n, at) => n + at.gained, 0), bands: places.map((at) => at.band).join('') };
  });
  if (mode === 'plays') {
    const gained = () => page.evaluate(() => Object.values(window.bard.stage.scaffold.positions).reduce((n, at) => n + at.gained, 0));
    out.plays.learned = await gained();
    await page.reload();
    await page.waitForFunction(() => window.bard?.stage?.beats?.length, null, { timeout: 30000 });
    out.plays.reopened = await gained();
  }
  console.log(mode, JSON.stringify(out[mode]));
  await ctx.close();
}
await browser.close();
const share = ({ hits, learned }) => learned / Math.max(1, hits);
const ok = Object.values(out).every((o) => o.hits >= 5) && out.third.missed >= 5
  && share(out.plays) > 0.6 && share(out.drums) < 0.3 && share(out.third) < 0.5 // about 12 notes, so one is 0.08
  && out.plays.reopened >= out.plays.learned - 1; // a tap may land after the count
console.log(ok ? 'ok: only playing takes letters away' : 'FAIL');
process.exit(ok ? 0 : 1);
