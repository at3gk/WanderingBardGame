// A whole first leg, nothing skipped, played by a thumb that is a beginner's: late
// or early by up to LOOSE ms, and one note in MISS missed. Writes a picture every
// EVERY seconds and a time line of what was said, played and seen (M138, run 568).
// Look and read: it is not a pass/fail check.
//
// Usage: npm run build && npx vite preview &  OUT=<dir> node tools/whole-leg.mjs
// About 8 minutes. VIEWPORT=360x740, EVERY=6, LOOSE=110, MISS=0.12, DATE=.
// SECONDS=60 stops early. A slow child is MISS=0.4 LOOSE=180. `learn` at the end says what each place gained today.
// The save is left in OUT/save.json. SAVE=<that file> plays on from it, so a second day
// is really the day after the first (M146): SAVE=<dir>/save.json DATE=2026-12-30.
import fs from 'node:fs';
import { launch, BASE_URL } from './browser.mjs';

const OUT = process.env.OUT ?? '/tmp/whole-leg';
fs.mkdirSync(OUT, { recursive: true });
const EVERY = Number(process.env.EVERY ?? 6);
const [width, height] = (process.env.VIEWPORT ?? '360x740').split('x').map(Number);
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
await page.clock.setFixedTime(new Date(`${process.env.DATE ?? '2026-12-29'}T16:00:00Z`));
if (process.env.SAVE) {
  await page.addInitScript((records) => {
    if (!localStorage.length) for (const [k, v] of Object.entries(records)) localStorage.setItem(k, v);
  }, JSON.parse(fs.readFileSync(process.env.SAVE, 'utf8')));
}
await page.goto(BASE_URL);
await page.waitForFunction(() => window.bard?.stage?.beats?.length, null, { timeout: 60000 });
await page.evaluate(({ loose, miss }) => {
  const st = window.bard.stage;
  const canvas = window.bard.app.renderer.domElement;
  const log = (window.__log = []);
  const t0 = performance.now();
  const note = (kind, text) => log.push(`${((performance.now() - t0) / 1000).toFixed(0).padStart(4)}s ${String(Math.round(st.journey.s)).padStart(4)}m ${kind.padEnd(6)} ${text}`);
  for (const name of ['say', 'sayAfter', 'sayTune']) {
    const was = st.hud[name].bind(st.hud);
    st.hud[name] = (...a) => { note(name, a.map((x) => (typeof x === 'object' ? '' : x)).join(' | ')); return was(...a); };
  }
  window.__sum = { taps: 0, sounded: 0 };
  const strike = st.notes.strike.bind(st.notes);
  st.notes.strike = (...a) => { window.__sum.sounded++; return strike(...a); };
  const tap = () => { window.__sum.taps++; canvas.dispatchEvent(new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', bubbles: true })); };
  const plans = new WeakMap();
  let was = '';
  let seenAt = null;
  const tick = () => {
    if (Math.floor((performance.now() - t0) / 30000) > (window.__sum.at ?? 0)) { window.__sum.at = Math.floor((performance.now() - t0) / 30000); note('known', Object.entries(st.scaffold.positions).map(([k, p]) => `${'CDEFGABcdefgab'[k]}${p.strength}`).join(' ') + ` hits ${st.performance?.hits} misses ${st.performance?.misses}`); }
    const now = `${st.journey.phase} ${st.tuneMode ?? ''} ${st.playingId ?? ''} ${st.walking ? 'walks' : 'stands'}`;
    if (now !== was) { note('phase', now); was = now; }
    // A note that waits at a meeting or a view, or anywhere the tune has no clock: found a moment after it is seen.
    const ring = st.meetingTune || st.viewTune ? st.notes.waitingIndex : null;
    if (ring === null) seenAt = null;
    else if (seenAt?.ring !== ring) seenAt = { ring, at: performance.now() + 150 + Math.random() * 350 };
    else if (performance.now() >= seenAt.at) { tap(); seenAt = { ring, at: Infinity }; }
    if (st.beats?.length && st.journey.phase !== 'resting') {
      const at = st.tuneNowMs();
      const plan = plans.get(st.beats) ?? new Map();
      plans.set(st.beats, plan);
      for (const b of st.beats) {
        if (b.rest) continue;
        if (!plan.has(b.index)) plan.set(b.index, Math.random() < miss ? null : (Math.random() * 2 - 1) * loose);
        const off = plan.get(b.index);
        if (off === 'done') continue;
        const waited = st.wait.beat?.index === b.index;
        // A note they would have missed, but the tune waits for: found late, not at once (run 592).
        if (off === null && waited && st.wait.heldMs < 350 + (b.index * 137) % 500) break;
        if (off === null && !waited) { if (at > b.hitTimeMs + 260) plan.set(b.index, 'done'); if (at > b.hitTimeMs - 200) break; continue; }
        if (at < b.hitTimeMs - 200) break;
        if (at >= b.hitTimeMs + (waited ? 0 : off)) { plan.set(b.index, 'done'); if (at < b.hitTimeMs + 400 || waited) tap(); }
        break;
      }
    }
    setTimeout(tick, 10);
  };
  tick();
}, { loose: Number(process.env.LOOSE ?? 110), miss: Number(process.env.MISS ?? 0.12) });
const from = Date.now();
let printed = 0;
let atFire = 0;
for (let i = 0; Date.now() - from < Number(process.env.SECONDS ?? 900) * 1000 && atFire < 3; i++) {
  await page.screenshot({ path: `${OUT}/${String(i * EVERY).padStart(3, '0')}s.png` });
  const at = await page.evaluate(() => ({ log: window.__log, page: window.bard.stage.hud.isPageOpen }));
  for (; printed < at.log.length; printed++) console.log(at.log[printed]);
  if (at.page) atFire++;
  await page.waitForTimeout(Math.max(0, from + (i + 1) * EVERY * 1000 - Date.now()));
}
console.log(JSON.stringify(await page.evaluate(() => ({ ...window.__sum, learn: Object.fromEntries(Object.entries(window.bard.stage.scaffold.positions).map(([k, p]) => ['CDEFGABcdefgab'[k] ?? k, `${p.strength} band ${p.band} today ${p.gained}`])) }))));
// Put away, as a phone does it, so what is only written on leaving is in the save too.
await page.evaluate(() => window.bard.stage.leave());
fs.writeFileSync(`${OUT}/save.json`, JSON.stringify(await page.evaluate(() => ({ ...localStorage })), null, 1));
await browser.close();
