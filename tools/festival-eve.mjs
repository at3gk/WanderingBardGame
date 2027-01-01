// The night of the festival (M92, run 523), as a player meets it: the last steps of the
// thirteenth road, what stands there before any words, the button, and the whole set
// played. Prints how many have come at each song. Look at the pictures.
//
// Fails if the page is up before the grounds have been seen, if the button is missing,
// if the crowd does not grow while notes are played, or if the set never ends.
// Usage: npm run build && npx vite preview & OUT=<dir> node tools/festival-eve.mjs
// VIEWPORT=360x740, HITS=1 (share of notes answered), DATE=2027-01-08 (each day is another road).
// AGAIN=1 is the second festival (M98): fires 14 to 26, other songs, other lanterns.
// LOOK=1 stops once he is on the stage, with everybody come, and tries the ways out: a
// reload in the middle of the set, and "Walk on" after it.
import fs from 'node:fs';
import { launch, BASE_URL } from './browser.mjs';

const OUT = process.env.OUT ?? '/tmp/festival-eve';
fs.mkdirSync(OUT, { recursive: true });
const HITS = Number(process.env.HITS ?? 1);
const [width, height] = (process.env.VIEWPORT ?? '360x740').split('x').map(Number);
const NOW = Date.parse(`${process.env.DATE ?? '2027-01-08'}T16:00:00Z`);
const t = NOW - 86_400_000;
const save = {
  'wb.journey.v1': { v: 1, day: new Date(t).toISOString().slice(0, 10), t, phase: 'resting', s: 600, f: 0.9, coins: 50, delight: 5, instrument: 'lute', unlocked: ['lute', 'reed-flute', 'hand-drum', 'harp', 'hurdy-gurdy', 'bells'], visited: [], tunes: ['mary'], metres: 7560, earned: 1080, encounters: 18, campfires: 12, journal: [], met: ['old-teacher', 'upstairs-window', 'night-post', 'late-baker'] },
  'wb.learn.v1': { v: 1, t, p: {}, w: { mary: 6, buns: 5, row: 4 } },
};
const AGAIN = Boolean(process.env.AGAIN);
if (AGAIN) {
  Object.assign(save['wb.journey.v1'], { campfires: 25, fests: 1, festAt: 13, heard: ['mary', 'buns', 'row'], known: ['mary', 'buns', 'row', 'twinkle', 'frere', 'ode'], metres: 15100, encounters: 44, met: ['three-pilgrims', 'late-baker'] });
  save['wb.learn.v1'].w['yankee-doodle'] = 1;
}
const BEFORE = AGAIN ? 1 : 0;
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await ctx.addInitScript((records) => {
  if (!localStorage.length) for (const [k, v] of Object.entries(records)) localStorage.setItem(k, JSON.stringify(v));
}, save);
const page = await ctx.newPage();
const failed = [];
page.on('pageerror', (e) => failed.push(`page error: ${e.message}`));
await page.clock.setFixedTime(new Date(NOW));
await page.goto(BASE_URL);
await page.waitForFunction(() => window.bard?.stage, null, { timeout: 60000 });
await page.waitForTimeout(1500);
let n = 0;
const shot = (what) => page.screenshot({ path: `${OUT}/${String(++n).padStart(2, '0')}-${what}.png` });
await page.evaluate(() => {
  const st = window.bard.stage;
  const canvas = window.bard.app.renderer.domElement;
  window.__tap = () => canvas.dispatchEvent(new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', bubbles: true }));
  window.__tap();
  const s = st.road.lengthM - 6;
  st.journey = { ...st.journey, visited: st.road.stops.map((x) => x.id).filter((_, i, all) => i < all.length - 1) };
  st.pose({ s });
});
const state = () => page.evaluate(() => {
  const st = window.bard.stage;
  return { page: st.hud.isPageOpen, offer: st.hud.offered, crowd: st.listenerSlots.filter((slot) => !slot.away).length, songs: st.festivalPlayed, mode: st.tuneMode, phase: st.journey.phase, done: st.journey.festivals };
});
await page.waitForFunction(() => window.bard.stage.journey.phase === 'resting', null, { timeout: 40000, polling: 50 });
const arrived = Date.now();
for (const at of [700, 2000, 3600]) {
  await page.waitForTimeout(Math.max(0, arrived + at - Date.now()));
  const now = await state();
  if (now.page) failed.push(`the page is up at ${at} ms, before the grounds were seen`);
  await shot(`arrived-${at}`);
}
await page.waitForFunction(() => window.bard.stage.hud.isPageOpen, null, { timeout: 15000, polling: 50 });
console.log(`page up ${((Date.now() - arrived) / 1000).toFixed(1)} s after sitting down`);
await page.waitForTimeout(2500);
await shot('page');
let now = await state();
console.log('at the page', JSON.stringify(now));
const asked = await page.evaluate(() => window.bard.stage.festivalSongs().map((song) => song.id));
console.log('they ask for', asked.join(', '));
if (AGAIN && (asked.some((id) => ['mary', 'buns', 'row'].includes(id)) || !asked.includes('yankee-doodle'))) failed.push('the second festival asks for the first one’s songs, or for none of Book Two');
if (now.offer !== 'festival') failed.push(`no festival button (${now.offer})`);
const draws = () => page.evaluate(() => new Promise((done) => {
  const { info } = window.bard.app.renderer;
  const was = info.autoReset;
  info.autoReset = false;
  requestAnimationFrame(() => {
    info.reset();
    requestAnimationFrame(() => { const { calls, triangles } = info.render; info.autoReset = was; done({ calls, triangles }); });
  });
}));
const press = async () => {
  const b = await page.evaluate(() => { const r = window.bard.stage.hud.campOffer.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await page.touchscreen.tap(b.x, b.y);
};
if (process.env.LOOK && now.offer === 'festival') {
  console.log('drawn at the fire', JSON.stringify(await draws()));
  await press();
  await page.waitForTimeout(1500);
  await page.evaluate(() => {
    const st = window.bard.stage;
    st.buskCrowd.present = st.listenerSlots.length;
    for (const slot of st.listenerSlots) { slot.away = false; slot.shownRadius = slot.radius; }
  });
  await page.waitForTimeout(1500);
  await shot('stage');
  console.log('drawn on the stage', JSON.stringify(await draws()));
  await page.evaluate(() => window.bard.stage.persist());
  await page.reload();
  await page.waitForFunction(() => window.bard?.stage?.hud.isPageOpen, null, { timeout: 60000, polling: 100 });
  await page.waitForTimeout(1500);
  now = await state();
  if (now.offer !== 'festival' || now.done > BEFORE) failed.push(`closed in the middle of the set, the festival did not wait: ${JSON.stringify(now)}`);
  if (await page.evaluate(() => window.bard.stage.bard.sitting > 0)) failed.push('reopened, he sits on the air at the festival');
  await shot('reopened');
  await press();
  await page.waitForFunction(() => window.bard.stage.tuneMode === 'rehearsal', null, { timeout: 5000 }).catch(() => failed.push('the set would not start again'));
  await page.evaluate(() => { const st = window.bard.stage; st.festivalQueue.length = 1; st.rehearsalEndMs = 1; });
  const walkOn = page.getByText('Walk on', { exact: true });
  await walkOn.waitFor({ timeout: 20000 });
  await page.waitForTimeout(1200);
  await walkOn.dispatchEvent('pointerdown', { isPrimary: true, pointerType: 'touch', bubbles: true });
  await page.waitForTimeout(2500);
  now = await state();
  if (now.phase !== 'walking' || now.crowd !== 0) failed.push(`"Walk on" did not: ${JSON.stringify(now)}`);
  await shot('walked-on');
}
if (!process.env.LOOK && now.offer === 'festival') {
  await press();
  await page.evaluate((hits) => {
    const st = window.bard.stage;
    const done = new WeakMap();
    const tick = () => {
      if (st.performance && st.beats?.length && Number.isFinite(st.tuneAnchorSec)) {
        const heard = (st.ctx.currentTime - st.tuneAnchorSec) * 1000 - st.heardOffsetMs;
        const seen = done.get(st.beats) ?? new Set();
        done.set(st.beats, seen);
        for (const beat of st.beats) {
          if (beat.rest || seen.has(beat.hitTimeMs)) continue;
          const lead = beat.hitTimeMs - heard;
          if (lead < -200 && st.wait.beat?.index !== beat.index) { seen.add(beat.hitTimeMs); continue; }
          if (lead > 20) break;
          seen.add(beat.hitTimeMs);
          if (Math.random() < hits) window.__tap();
          break;
        }
      }
      setTimeout(tick, 12);
    };
    tick();
  }, HITS);
  const crowds = [];
  for (let k = 0; k < 40; k++) {
    await page.waitForTimeout(5000);
    now = await state();
    if (now.done > BEFORE) break;
    if (k === 0 || crowds.at(-1) !== now.crowd) await shot(`set-${now.songs + 1}-crowd-${now.crowd}`);
    crowds.push(now.crowd);
  }
  console.log('crowd every 5 s', crowds.join(' '), JSON.stringify(now));
  if (now.done <= BEFORE) failed.push('the set never ended');
  if (!(Math.max(...crowds) > crowds[0])) failed.push('nobody came while the notes were played');
  for (const at of [1500, 6000]) { await page.waitForTimeout(at); await shot(`after-${at}`); }
}
await browser.close();
for (const line of failed) console.log('FAIL', line);
console.log(failed.length ? 'FAILED' : 'ok');
process.exit(failed.length ? 1 : 0);
