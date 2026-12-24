// Does a letter fade for playing and stay for drumming? (run 445, core/attention.ts)
//
// Plays the first stretch of the built game twice on a 360x740 phone, 20 s each,
// from a fresh save: once answering each note as it reaches the barline, once
// tapping at random about four times a second. Both should hit notes; only the
// first should take letters away. Exits 1 if not. About 50 s.
//
// Usage: npm run build && npx vite preview --port 4173 &  node tools/who-learns.mjs
// SHOTS=<dir> also writes a picture of each.
import { launch, BASE_URL } from './browser.mjs';

const SECONDS = Number(process.env.SECONDS ?? 20);
const browser = await launch();
const out = {};
for (const mode of ['plays', 'drums']) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage?.beats?.length, null, { timeout: 30000 });
  await page.evaluate((how) => {
    const stage = window.bard.stage;
    const canvas = window.bard.app.renderer.domElement;
    const tap = () => canvas.dispatchEvent(new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', bubbles: true }));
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
          if (lead < -200 && waiting !== beat.index) continue;
          tap(); window.__taps++; break;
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
  console.log(mode, JSON.stringify(out[mode]));
  await ctx.close();
}
await browser.close();
const share = ({ hits, learned }) => learned / Math.max(1, hits);
const ok = out.plays.hits >= 5 && out.drums.hits >= 5 && share(out.plays) > 0.7 && share(out.drums) < 0.3;
console.log(ok ? 'ok: only playing takes letters away' : 'FAIL');
process.exit(ok ? 0 : 1);
