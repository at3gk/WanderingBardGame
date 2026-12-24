// Shown, not told (ROADMAP M4): does the first note wait to be tapped, and
// does the tune then follow a player who has read nothing?
//
// Usage: npm run build && npx vite preview &  node tools/first-note.mjs
// VIEWPORT=390x844 (default). IDLE=12 (default) is how long step 1 waits, in
// seconds; 30 was run once for M4. SHOTS=1 writes fn-<name>.png at each step.
//
// One fresh visit, four players in turn, all read from the game's own state:
//   1. nobody touches it          -> no misses, no metres, the note rings,
//      the road says its name, then at most four words of hint;
//   2. one tap anywhere            -> it counts, the hint goes, the bard sets off;
//   3. a child tapping at random   -> notes land and he keeps walking;
//   4. the phone is put down       -> he stops, and the next note waits.
// Exits 1 if any of those is not so.
import { launch, BASE_URL } from './browser.mjs';

const [VW, VH] = (process.env.VIEWPORT ?? '390x844').split('x').map(Number);
const IDLE = Number(process.env.IDLE ?? 12);
const SHOTS = process.env.SHOTS === '1';
const browser = await launch();
const failures = [];
const check = (ok, what) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`);
  if (!ok) failures.push(what);
};
try {
  const context = await browser.newContext({
    viewport: { width: VW, height: VH }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
  });
  const page = await context.newPage();
  page.on('pageerror', (e) => check(false, `page error: ${e.message}`));
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage, null, { timeout: 30000 });
  await page.evaluate(() => {
    const seen = (window.__lines = []);
    setInterval(() => {
      const hud = window.bard.stage.hud;
      const text = hud.journalBox.style.opacity !== '0' ? (hud.journalLine.textContent ?? '') : '';
      if (text && seen.at(-1) !== text) seen.push(text);
    }, 100);
  });
  const read = () => page.evaluate(() => {
    const st = window.bard.stage;
    const hud = st.hud;
    return {
      hits: st.performance?.hits ?? -1, misses: st.performance?.misses ?? -1, s: st.journey.s,
      ringing: st.notes.ring.visible, held: st.wait.heldMs, halted: st.halted, mode: st.tuneMode,
      line: hud.journalBox.style.opacity !== '0' ? hud.journalLine.textContent : '', lines: window.__lines,
    };
  });
  const shot = async (name) => { if (SHOTS) await page.screenshot({ path: `fn-${name}.png` }); };
  const tap = () => page.touchscreen.tap(VW * 0.7, VH * 0.6);

  await page.waitForTimeout(1500);
  await shot('1-open');
  await page.waitForTimeout(IDLE * 1000 - 1500);
  const idle = await read();
  await shot('2-idle');
  check(idle.ringing && idle.held > 0, `after ${IDLE} s untouched the first note still waits, ringing`);
  check(idle.misses === 0 && idle.hits === 0, `nothing was missed (${idle.misses})`);
  check(idle.halted, 'the bard stands and waits');
  check(idle.lines.some((l) => /, (this morning|this afternoon|this evening|by moonlight)\.$/.test(l)), 'the road said its name');
  const words = idle.line ? idle.line.split(/\s+/).length : 0;
  check(words > 0 && words <= 4, `the hint is up and short: "${idle.line}"`);

  await tap();
  await page.waitForTimeout(700);
  const first = await read();
  await shot('3-tapped');
  check(first.hits === 1, `one tap counts (${first.hits})`);
  check(first.line === '', `the hint goes with the tap ("${first.line}")`);

  const t0 = Date.now();
  while (Date.now() - t0 < 15000) {
    await tap();
    await page.waitForTimeout(150 + Math.random() * 600);
  }
  const random = await read();
  await shot('4-random');
  check(random.hits >= 6, `tapping at random lands notes (${random.hits} hits, ${random.misses} misses)`);
  check(random.s > idle.s + 3, `and the bard walks (${(random.s - idle.s).toFixed(1)} m)`);

  let left = await read();
  for (let i = 0; i < 60 && !(left.halted && left.ringing); i++) {
    await page.waitForTimeout(500);
    left = await read();
  }
  await shot('5-put-down');
  check(left.halted && left.ringing, 'put down, he stops and the next note waits');
  await page.waitForTimeout(5000);
  const later = await read();
  check(later.misses === left.misses, `no note goes past him (${left.misses} -> ${later.misses})`);
  await tap();
  await page.waitForTimeout(2500);
  const again = await read();
  check(again.hits === later.hits + 1, 'one tap picks the tune up again');
} finally {
  await browser.close();
}
console.log(failures.length ? `FAIL: ${failures.length}` : 'PASS');
process.exitCode = failures.length ? 1 : 0;
