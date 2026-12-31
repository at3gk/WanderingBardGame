// Is the evening seen before the page covers it, and is nobody kept waiting? (M183, run 604)
//
// Sits down at the fire of four evenings and checks, on the game's own clock:
//  - "Walk on" is up within 2.5 s of sitting down, and works while the sky is still bare;
//  - with no tap, the paper stays away at least 1.5 s after the camera has settled (1.6 s), and is there by 4.5 s;
//  - a tap on the picture brings the paper at once, and does not fold it again.
// SHOTS=<dir> writes <fire>-{road,sky,page}.png. VIEWPORT=360x740.
// Usage: npm run build && npx vite preview &  node tools/dusk-seen.mjs   (half a minute)
import fs from 'node:fs';
import { launch, BASE_URL } from './browser.mjs';
const [width, height] = (process.env.VIEWPORT ?? '360x740').split('x').map(Number);
const { SHOTS } = process.env;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const browser = await launch();
let failed = 0;
// [fires behind him, what the thumb does]
const jobs = [[0, 'waits'], [1, 'waits'], [2, 'waits'], [3, 'waits'], [1, 'taps'], [1, 'walks on']];
async function evening(n, does) {
  const ctx = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const bad = [];
  page.on('pageerror', (e) => bad.push(`page error ${e.message}`));
  await page.addInitScript((fires) => {
    const t = Date.now() - 86_400_000;
    if (fires && !localStorage.length) localStorage.setItem('wb.journey.v1', JSON.stringify({ v: 1, day: new Date(t).toISOString().slice(0, 10), t, phase: 'resting', s: 600, f: 0.9, coins: 20, delight: 5, instrument: 'lute', unlocked: ['lute', 'reed-flute'], visited: [], tunes: ['mary'], metres: 630 * fires, earned: 90 * fires, encounters: 2 * fires, campfires: fires, journal: [] }));
  }, n);
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage?.world?.waterReady, null, { timeout: 60000 });
  const shot = async (what) => { if (SHOTS && does === 'waits') await page.screenshot({ path: `${SHOTS}/${n}-${what}.png` }); };
  if (SHOTS && does === 'waits') {
    await page.evaluate(() => { const s = window.bard.stage; s.hud.putSignAway(); s.pose({ s: s.road.lengthM - 60, dayFraction: 0.86 }); });
    await page.waitForTimeout(1500);
    await shot('road');
  }
  await page.evaluate(() => {
    const s = window.bard.stage;
    s.hud.putSignAway();
    s.pose({ s: s.road.lengthM - 3 });
    s.shownDayFraction = 0.89;
    window.__sat = 0;
    const update = s.hud.update.bind(s.hud);
    s.hud.update = (dt) => {
      if (s.journey.phase === 'resting') window.__sat += dt;
      update(dt);
      if (s.hud.isPageOpen) window.__doors ??= window.__sat;
      if (s.hud.paperLaidAt !== null) window.__paper ??= window.__sat;
    };
  });
  await page.waitForFunction(() => window.__doors, null, { timeout: 60000, polling: 50 });
  if (does === 'waits') await shot('sky');
  else {
    // From inside, so that a slow software frame is not taken for a slow game.
    const r = await page.evaluate(async (walks) => {
      const s = window.bard.stage;
      const wait = (ms) => new Promise((go) => setTimeout(go, ms));
      const tap = (el) => {
        const o = el.getBoundingClientRect();
        const at = { clientX: o.left + o.width / 2, clientY: o.top + o.height / 2, isPrimary: true, pointerType: 'touch', bubbles: true };
        document.elementFromPoint(at.clientX, at.clientY).dispatchEvent(new PointerEvent('pointerdown', at));
      };
      const leg = s.journey.legIndex;
      while (performance.now() - s.hud.pageShownAt < 920) await wait(10);
      const bare = s.hud.paperLaidAt === null;
      tap(walks ? s.hud.campDoor : s.hud.pageBox);
      const laid = s.hud.paperLaidAt !== null;
      tap(walks ? s.hud.campDoor : s.hud.pageBox);
      const open = s.hud.isPageOpen;
      if (walks) for (let i = 0; i < 100 && s.journey.legIndex === leg; i++) await wait(100);
      return { bare, laid, open, on: s.journey.legIndex > leg };
    }, does === 'walks on');
    if (!r.bare) bad.push('the sky was already covered');
    if (does === 'taps' && !(r.laid && r.open)) bad.push(`a tap: paper ${r.laid}, still open ${r.open}`);
    if (does === 'walks on' && !r.on) bad.push('"Walk on" did nothing');
  }
  if (does !== 'walks on') await page.waitForFunction(() => window.__paper, null, { timeout: 60000, polling: 50 });
  const { doors, paper } = await page.evaluate(() => ({ doors: window.__doors, paper: window.__paper ?? NaN }));
  if (doors > 2.5) bad.push('"Walk on" came late');
  if (does === 'waits') {
    if (paper < 3.1 || paper > 4.5) bad.push('the paper came at the wrong time');
    await page.waitForTimeout(SHOTS ? 2500 : 900);
    if (await page.evaluate(() => getComputedStyle(window.bard.stage.hud.pageBox).opacity !== '1')) bad.push('no paper to be seen');
    await shot('page');
  }
  if (bad.length) failed++;
  console.log(`${bad.length ? `FAILED (${bad.join('; ')})` : 'ok    '} ${n} fires behind him, ${does}: doors ${doors.toFixed(1)} s, paper ${paper.toFixed(1)} s`);
  await ctx.close();
}
await Promise.all([0, 1].map(async () => { for (let j; (j = jobs.shift()); ) await evening(...j); }));
await browser.close();
process.exit(failed ? 1 : 0);
