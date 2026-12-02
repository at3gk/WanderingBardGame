// First-visit journal check (task 279): does a brand-new player read how to
// play? Run 361 found the walk's one instruction was replaced by the road's
// greeting in the same constructor frame, so it never showed.
//
// Usage: npm run build && npx vite preview &  node tools/first-words.mjs
// SECONDS=30 (default) sets how long to watch; task 280's audit used 180.
// RETURNING=1 (task 280) seeds a case left open three hours ago, so the
// visit is a *coming back* at the trailhead: the welcome-back line (retention
// rec 5) must show as well as the greeting. The walk's instruction is not
// required then — a player with an open case has played before.
//
// Every `hud.say` that replaces a line still inside its hold is logged as
// a REPLACED row (task 280). Lines said in the constructor, before
// `window.bard` exists, are not wrapped; the timeline above them shows
// those.
//
// Fresh context (cold storage: a first visit), phone viewport, built game.
// Polls the journal every 100 ms and logs each line as it becomes visible,
// with its time since `window.bard` appeared. Exits 1 if the walk's
// instruction ("Tap as each note reaches the barline …") never shows, or if
// the road's greeting never shows (the fix must not trade one for the
// other).
import { launch, BASE_URL } from './browser.mjs';

const SECONDS = Number(process.env.SECONDS ?? 30);
const INSTRUCTION = /^Tap as each note reaches the barline/;
const GREETING = /, (this morning|this afternoon|this evening|by moonlight)\.$/;
const RETURNING = process.env.RETURNING === '1';
// describeIdleYield's line always says how long the bard was away.
const WELCOME = /^You were (away|only gone)/;

const browser = await launch();
let failed = false;
try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  if (RETURNING) {
    await page.addInitScript(() => {
      if (sessionStorage.getItem('fw.seeded')) return;
      sessionStorage.setItem('fw.seeded', '1');
      const since = Date.now() - 3 * 60 * 60 * 1000;
      localStorage.setItem('wb.idle.v1', JSON.stringify({ v: 1, since, i: 'lute', q: 0.5 }));
    });
  }
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage, null, { timeout: 30000 });
  const seen = await page.evaluate(
    (seconds) =>
      new Promise((resolve) => {
        const t0 = performance.now();
        const log = [];
        let last = '';
        const hud = window.bard.stage.hud;
        const say = hud.say.bind(hud);
        hud.say = (line, holdSec) => {
          const left = hud.journal.holdLeft;
          const up = hud.journalLine.textContent ?? '';
          if (left > 0.5 && up && up !== line) {
            log.push({
              t: (performance.now() - t0) / 1000,
              line: `REPLACED (${left.toFixed(1)} s left) "${up}" -> "${line}"`,
            });
          }
          return say(line, holdSec);
        };
        const poll = () => {
          const hud = window.bard.stage.hud;
          const text = hud.journalLine.textContent ?? '';
          const shown = hud.journalBox.style.opacity !== '0';
          const key = shown ? text : '';
          if (key !== last) {
            last = key;
            log.push({ t: (performance.now() - t0) / 1000, line: key || '(card down)' });
          }
          if (performance.now() - t0 > seconds * 1000) resolve(log);
          else setTimeout(poll, 100);
        };
        poll();
      }),
    SECONDS,
  );
  for (const { t, line } of seen) console.log(`${t.toFixed(1).padStart(5)} s  ${line}`);
  const instruction = seen.find((e) => INSTRUCTION.test(e.line));
  const greeting = seen.find((e) => GREETING.test(e.line));
  if (!greeting) {
    console.log('FAIL: the road greeting never showed');
    failed = true;
  }
  if (RETURNING) {
    const welcome = seen.find((e) => !e.line.startsWith('REPLACED') && WELCOME.test(e.line));
    if (!welcome) {
      console.log('FAIL: the welcome-back line never showed');
      failed = true;
    }
    if (!failed) console.log('ok: greeting and welcome-back both read');
  } else {
    if (!instruction) {
      console.log('FAIL: the walk instruction never showed');
      failed = true;
    }
    if (!failed) console.log('ok: greeting, then instruction');
  }
  const replaced = seen.filter((e) => e.line.startsWith('REPLACED')).length;
  console.log(`${replaced} line(s) replaced inside their hold after boot`);
} finally {
  await browser.close();
}
process.exit(failed ? 1 : 0);
