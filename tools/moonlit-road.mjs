// The moon over a road walked by moonlight (M82, run 511), on four screens.
//
// Walks on from a third fire, puts the bard at six places down the night road and checks
// the whole moon is on the screen, clear of the sign, the journal's card and the
// purse; that it crosses a phone held upright from left to right; that it is there
// through the dark; that midnight never lights the sky by day; and that the first road of a day has none.
// SHOTS=1 writes moonlit-<screen>-<share>.png to OUT (or here).
//
// Usage: npm run build && npx vite preview &  node tools/moonlit-road.mjs   (60 s; ONLY=<screen>)
import { launch, BASE_URL } from './browser.mjs';
const OUT = process.env.OUT ?? '.';
const SCREENS = [['small', 360, 740], ['portrait', 390, 844], ['landscape', 844, 390], ['tablet', 820, 1180]]
  .filter(([n]) => !process.env.ONLY || n === process.env.ONLY);
const PLACES = [0.05, 0.25, 0.42, 0.6, 0.75, 0.9];
const browser = await launch();
let failed = 0;

const look = () => {
  const s = window.bard.stage;
  const cam = s.camera;
  cam.updateMatrixWorld();
  const sky = s.sky.uniforms;
  const p = s.roadMoonDir.clone().multiplyScalar(50).add(cam.position).project(cam);
  const box = (el) => { const o = el.getBoundingClientRect(); return [o.left, o.top, o.right, o.bottom].map(Math.round); };
  const up = (el) => el && +getComputedStyle(el).opacity > 0.05 && el.getBoundingClientRect().width > 0;
  return {
    x: Math.round(((p.x + 1) / 2) * innerWidth), y: Math.round(((1 - p.y) / 2) * innerHeight),
    // The disc is 0.38 of the ring it was drawn to fit (sky.ts).
    r: Math.round(0.38 * (Math.tan(s.roadMoonRing) / Math.tan((cam.fov * Math.PI) / 360)) * (innerHeight / 2)),
    amount: +sky.uMeetingMoon.value.w.toFixed(2), hour: +s.shownDayFraction.toFixed(3), mood: s.rig.currentMood,
    boxes: [s.hud.coinsBox, s.hud.sign?.box, s.hud.journalBox].filter(up).map(box),
    size: [innerWidth, innerHeight],
  };
};
const over = (m, [l, t, r, b]) => m.x + m.r > l && m.x - m.r < r && m.y + m.r > t && m.y - m.r < b;

async function screen(name, width, height) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const bad = [];
  page.on('pageerror', (e) => bad.push(`page error ${e.message}`));
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage, null, { timeout: 60000 });
  await page.waitForTimeout(500);
  if (await page.evaluate(() => window.bard.stage.sky.uniforms.uMeetingMoon.value.w) !== 0) bad.push('a moon over the morning');
  await page.evaluate(() => {
    const s = window.bard.stage;
    s.journey = { ...s.journey, campfires: 3, coins: 31 };
    s.hud.setCoins(31);
    s.pose({ s: s.road.lengthM - 3 });
  });
  await page.waitForFunction(() => window.bard.stage.journey.phase === 'resting', null, { timeout: 60000 });
  await page.evaluate(() => window.bard.stage.walkOn());
  const seen = [];
  // The first seconds, while the road is named: the sign or the line is up.
  for (const ms of [300, 1200]) {
    await page.waitForTimeout(ms);
    const m = await page.evaluate(look);
    if (m.y - m.r < 0 || m.boxes.some((b) => over(m, b))) bad.push(`at the start: ${m.x},${m.y} r${m.r}, words ${JSON.stringify(m.boxes)}`);
    if (process.env.SHOTS === '1') await page.screenshot({ path: `${OUT}/moonlit-${name}-start${ms}.png` });
  }
  for (const share of PLACES) {
    await page.evaluate((k) => {
      const s = window.bard.stage;
      // No stop on the way: a jump onto a meeting is its shot, not the walk's.
      s.journey = { ...s.journey, visited: s.road.stops.map((stop) => stop.id) };
      s.pose({ s: s.road.lengthM * k });
      s.shownDayFraction = s.journey.dayFraction = (0.9 + 0.345 * k) % 1;
      s.roadMoonLeg = 0; // hung afresh: a walker never jumps
    }, share);
    await page.waitForTimeout(2000);
    const m = await page.evaluate(look);
    seen.push(m);
    if (m.y - m.r < 0 || m.x - m.r < 0 || m.x + m.r > m.size[0]) bad.push(`off the screen at ${share}`);
    if (m.boxes.some((b) => over(m, b))) bad.push(`behind the words at ${share}`);
    if (share < 0.8 && m.amount < 0.95) bad.push(`only ${m.amount} of it at ${share}`);
    if (process.env.SHOTS === '1') await page.screenshot({ path: `${OUT}/moonlit-${name}-${share}.png` });
  }
  // Over midnight at a walk, watching every hour the sky shows.
  const lit = await page.evaluate(() => new Promise((done) => {
    const s = window.bard.stage;
    s.pose({ s: (s.road.lengthM * 0.1) / 0.345 - 0.3 });
    s.shownDayFraction = 0.9985;
    let day = 0;
    const end = performance.now() + 9000;
    const tick = () => {
      if (s.shownDayFraction > 0.25 && s.shownDayFraction < 0.89) day++;
      performance.now() < end && !(s.shownDayFraction < 0.1 && s.shownDayFraction > 0.00005) ? requestAnimationFrame(tick) : done({ day, hour: s.shownDayFraction });
    };
    tick();
  }));
  if (lit.day || lit.hour > 0.5) bad.push(`midnight: ${lit.day} frames of daylight, hour ${lit.hour.toFixed(3)}`);
  if (width < height && seen.at(-1).x - seen[0].x < width * 0.2) bad.push('it does not cross the sky');
  if (bad.length) failed++;
  console.log(`${bad.length ? `FAILED (${bad.join('; ')})` : 'ok    '} ${name.padEnd(9)} ${seen.map((m) => `${m.x},${m.y}r${m.r}:${m.amount}`).join('  ')}`);
  await ctx.close();
}
const jobs = [...SCREENS];
await Promise.all([0, 1].map(async () => { for (let j; (j = jobs.shift()); ) await screen(...j); }));
await browser.close();
process.exit(failed ? 1 : 0);
