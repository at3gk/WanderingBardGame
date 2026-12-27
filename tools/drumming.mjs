// A child who never stops tapping, at a stop and at the fire (M45, run 476,
// src/core/drumming.ts).
//
// Real touches GAP ms apart, start to start (default 500; a slow machine may not keep
// up, and says so), from before the first meeting to after it:
// the meeting must last its own length, then end by itself. A reader, who stops and
// then taps, must be let go at once, and so must one whose first try met the guard.
// At the fire the drumming must not fold tonight's page or press its button for 3 s,
// and must not be kept there for ever. `SHOTS=dir` keeps a picture of each as a
// drumming child sees it. About 60 s.
//
// Usage: npm run build && npx vite preview --port 4173 &  node tools/drumming.mjs
import { launch, BASE_URL } from './browser.mjs';

const GAP = Number(process.env.GAP ?? 500);
const SHOTS = process.env.SHOTS;
const [width, height] = (process.env.VIEWPORT ?? '360x740').split('x').map(Number);
const browser = await launch();
let failed = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) failed++; };

const ctx = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
page.on('pageerror', (e) => check(false, `page error: ${e.message}`));
await page.goto(BASE_URL);
await page.waitForFunction(() => window.bard?.stage?.beats?.length, null, { timeout: 30000 });
// Where the walk-on button will be: the worst place for a thumb to be drumming.
const at = width < height ? [width * 0.7, height * 0.84] : [width * 0.61, height * 0.74];
let touchedAt = 0;
let slowest = 0;
const touch = async () => {
  touchedAt = Date.now();
  await page.touchscreen.tap(...at);
};
/** Waits out the rest of the beat, whatever the last look at the page cost. */
const beat = async () => {
  await page.waitForTimeout(Math.max(0, touchedAt + GAP - Date.now()));
  slowest = Math.max(slowest, Date.now() - touchedAt);
};
const state = () => page.evaluate(() => {
  const st = window.bard.stage;
  return { phase: st.journey.phase, hold: st.holdSec, guard: st.holdGuardSec, page: st.hud.isPageOpen, leg: st.journey.legIndex ?? 0 };
});
const meet = () => page.evaluate(() => {
  const st = window.bard.stage;
  const stop = st.road.stops.find((x) => x.kind === 'encounter');
  st.pose({ s: stop.s - 0.5 });
  st.journey = { ...st.journey, met: [] };
  st.currentStop = stop;
  st.setPhase('encounter');
  return { hold: st.holdSec, guard: st.holdGuardSec };
});
async function drum(until, limitMs) {
  const started = Date.now();
  let now = await state();
  while (!until(now) && Date.now() - started < limitMs) {
    await touch();
    now = { ...(await state()), before: now };
    await beat();
  }
  return now;
}

await drum(() => false, 2000);
let met = await meet();
check(met.guard > 2, `the first meeting is guarded longest (${met.guard} s of ${met.hold.toFixed(1)})`);
await drum((n) => n.hold < met.hold - 2.6, 60000);
if (SHOTS) await page.screenshot({ path: `${SHOTS}/drummed-meeting.png` });
const end = await drum((n) => n.phase === 'walking', 60000);
// The last look before it ended has to be near the end, by the game's own clock.
const left = end.before?.hold ?? Infinity;
check(end.phase === 'walking' && left < 1.2, `drummed on, it lasts its length (${left.toFixed(1)} s were left), then he walks on`);

met = await meet();
await drum((n) => n.guard <= 0, 60000);
check((await state()).phase === 'encounter', 'drummed past the guard, still there');
await page.waitForTimeout(1300);
await touch();
check((await state()).phase === 'walking', 'a breath and a tap walks on');

met = await meet();
await page.waitForTimeout(1300);
await page.evaluate(() => (window.bard.stage.holdGuardSec = 0.3));
await touch();
await page.waitForFunction(() => window.bard.stage.holdGuardSec <= 0, null, { timeout: 20000 });
await touch();
check((await state()).phase === 'walking', 'so does a second try');

await drum(() => false, 1500);
await page.evaluate(() => {
  const st = window.bard.stage;
  st.pose({ s: st.road.lengthM - 1 });
  st.setPhase('resting');
});
const up = await drum((n) => n.page, 60000);
check(up.page, "tonight's page opens under a drumming thumb");
const openedAt = await page.evaluate(() => window.bard.stage.hud.pageShownAt);
let shot = false;
let gone = 0;
for (let i = 0; i < 60 && !gone; i++) {
  const sent = await page.evaluate(() => performance.now());
  await touch();
  const now = await state();
  if (!now.page) gone = sent - openedAt;
  else if (SHOTS && !shot && sent - openedAt > 2000) {
    shot = true;
    await page.screenshot({ path: `${SHOTS}/drummed-page.png` });
  }
  await beat();
}
check(gone > 3000, `tonight's page is up for ${(gone / 1000).toFixed(1)} s of drumming, and is not for ever`);
if (slowest >= 1100) console.log(`NOTE this machine left ${slowest} ms between two taps: over 1.2 s is a breath, so a FAIL above may be its own`);
await browser.close();
process.exit(failed ? 1 : 0);
