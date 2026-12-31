// The sky over the fire (M75, run 509): fires 3 and 5 on five screens.
//
// Walks the last 3 m to each fire and checks:
//  - before the page opens the moon stands on the screen, or the green light is
//    up, and the page then opens by itself within 7 s of sitting down (1.6 s of
//    camera, 4 s of sky, and a slow software frame or two);
//  - the moon and its whole ring stay clear of the page and the purse through 15 s of
//    the camera's breath (M184): one moment can pass by luck;
//  - the page has the sky's picture, in view;
//  - a phone turned on its side at the fire still has its moon in the sky;
//  - closing the game at the fire and opening it again keeps the moon;
//  - an ordinary fire (4) has nothing up there.
// SHOTS=1 writes fire-sky-<screen>-<fire>-{before,page}.png to OUT (or here).
//
// Usage: npm run build && npx vite preview &  node tools/fire-sky.mjs   (2 min; ONLY=<screen> 40 s)
import { launch, BASE_URL } from './browser.mjs';
const OUT = process.env.OUT ?? '.';
const SCREENS = [['small', 360, 740], ['portrait', 390, 844], ['landscape', 844, 390], ['tablet', 820, 1180], ['tablet-big', 1032, 1376]]
  .filter(([n]) => !process.env.ONLY || n === process.env.ONLY);
const browser = await launch();
let failed = 0;

/** Where the moon is, in CSS px, with its ring's radius, and what it must keep off. */
const look = () => {
  const s = window.bard.stage;
  const cam = s.camera;
  cam.updateMatrixWorld();
  const p = s.metStarDir.clone().multiplyScalar(50).add(cam.position).project(cam);
  const H = innerHeight;
  const box = (el) => { const o = el.getBoundingClientRect(); return [o.left, o.top, o.right, o.bottom].map(Math.round); };
  return {
    kind: s.campSky, shown: s.metStarShown, open: s.hud.isPageOpen,
    x: Math.round(((p.x + 1) / 2) * innerWidth), y: Math.round(((1 - p.y) / 2) * H),
    r: Math.round((Math.tan(s.metMoonRing) / Math.tan((cam.fov * Math.PI) / 360)) * (H / 2)),
    page: box(s.hud.pageBox), purse: box(s.hud.coinsBox),
    pictures: [...s.hud.pageBox.querySelectorAll('[data-kept="gift"] svg, svg[data-tucked]')].filter((g) => g.getBoundingClientRect().height >= 20).length,
    size: [innerWidth, H],
  };
};
const over = (m, [l, t, r, b]) => m.x + m.r > l && m.x - m.r < r && m.y + m.r > t && m.y - m.r < b;
const inFrame = (m) => m.x - m.r > 0 && m.x + m.r < m.size[0] && m.y - m.r > 0;

async function fire(name, width, height, n) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const bad = [];
  page.on('pageerror', (e) => bad.push(`page error ${e.message}`));
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage, null, { timeout: 40000 });
  await page.waitForTimeout(1000);
  await page.evaluate((fires) => {
    const s = window.bard.stage;
    s.journey = { ...s.journey, coins: 31, totalCoins: 90, campfires: fires - 1, tunes: ['mary', 'twinkle'], unlockedInstruments: ['lute', 'reed-flute', 'hand-drum', 'harp'] };
    s.hud.setCoins(31);
    s.pose({ s: s.road.lengthM - 3 });
    s.shownDayFraction = 0.89; // the sky a walker brings to the fire, not this jump's morning
    window.__clock = 0;
    const tick = s.updateCampPage.bind(s);
    s.updateCampPage = (dt) => { if (s.journey.phase === 'resting' && s.hud.paperLaidAt === null) window.__clock += dt; tick(dt); };
    // Just before the page opens by itself, what is up there?
    const lay = s.hud.layPaper.bind(s.hud);
    s.hud.layPaper = () => { window.__before ??= { shown: s.metStarShown, clock: window.__clock }; lay(); };
  }, n);
  if (process.env.SHOTS === '1' && n !== 4) {
    await page.waitForFunction(() => window.bard.stage.metStarShown > 0.85, null, { timeout: 60000, polling: 50 });
    await page.screenshot({ path: `${OUT}/fire-sky-${name}-${n}-before.png` });
  }
  await page.waitForFunction(() => window.bard.stage.hud.isPageOpen && window.__before, null, { timeout: 60000, polling: 100 });
  await page.waitForTimeout(3000);
  const m = await page.evaluate(look);
  let ring = '';
  if (n === 3) {
    const t0 = await page.evaluate(() => window.bard.stage.rig.elapsed);
    const ys = [];
    const tops = [];
    let hidden = 0;
    for (let now = t0; now < t0 + 15; ) {
      const at = await page.evaluate(look);
      ys.push(at.y);
      tops.push(at.page[1]);
      if (!inFrame(at) || over(at, at.page) || over(at, at.purse)) hidden++;
      await page.waitForTimeout(400);
      now = await page.evaluate(() => window.bard.stage.rig.elapsed);
    }
    if (hidden) bad.push(`the moon is covered or off the screen in ${hidden} of ${ys.length} looks`);
    ring = ` over 15 s y ${Math.min(...ys)}-${Math.max(...ys)}, page top ${Math.min(...tops)}-${Math.max(...tops)}`;
  }
  const before = await page.evaluate(() => window.__before);
  if (n === 4) {
    if (m.kind || m.shown > 0) bad.push('something in the sky of an ordinary fire');
  } else {
    if (m.kind !== (n === 3 ? 'moon' : 'green')) bad.push(`wrong sky ${m.kind}`);
    if (before.shown < 0.9) bad.push(`only ${before.shown.toFixed(2)} there when the page opened`);
    if (before.clock > 7) bad.push(`the page took ${before.clock.toFixed(1)} s`);
    if (m.pictures !== 1) bad.push('no picture on the page');
  }
  if (process.env.SHOTS === '1') await page.screenshot({ path: `${OUT}/fire-sky-${name}-${n}-page.png` });
  if (n === 3 && name === 'portrait') {
    await page.reload();
    await page.waitForFunction(() => window.bard?.stage?.metStarShown > 0.9, null, { timeout: 30000, polling: 100 }).catch(() => bad.push('gone after closing the app at the fire'));
  }
  if (n === 3 && name === 'small') {
    await page.setViewportSize({ width: height, height: width });
    await page.waitForTimeout(4000);
    const t = await page.evaluate(look);
    if (!inFrame(t) || over(t, t.page) || over(t, t.purse)) bad.push(`turned on its side: moon at ${t.x},${t.y} r ${t.r}, page ${t.page}`);
  }
  if (bad.length) failed++;
  console.log(`${bad.length ? `FAILED (${bad.join('; ')})` : 'ok    '} ${name.padEnd(10)} fire ${n} ${m.kind ?? 'nothing'} at ${m.x},${m.y} r ${m.r} page=${m.page} purse=${m.purse} waited ${before.clock.toFixed(1)} s${ring}`);
  await ctx.close();
}
const jobs = SCREENS.flatMap(([n, w, h]) => (n.startsWith('tablet') && !process.env.ONLY ? [3] : [3, 5]).map((f) => [n, w, h, f]));
if (!process.env.ONLY) jobs.push(['portrait', 390, 844, 4]);
// Two at a time: more, and the software drawing starves the clock being measured.
await Promise.all([0, 1].map(async () => { for (let j; (j = jobs.shift()); ) await fire(...j); }));
await browser.close();
process.exit(failed ? 1 : 0);
