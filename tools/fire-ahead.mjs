// The last minute before the fire (M103, run 535): is it seen from far off,
// and does its light come out along the road to meet him?
//
// Puts the bard AT metres short of the camp, on the first road and on one by
// moonlight, lets him walk a moment and says where in the picture the fire is.
// Exits 1 if it is out of the picture, or if the camp made three.js link the world's
// shaders again (more than SPARE new programs).
// SHOTS=<dir> writes <road>-<screen>-<metres>.png.
//
// Usage: npm run build && npx vite preview &  node tools/fire-ahead.mjs
import { launch, BASE_URL } from './browser.mjs';
const AT = (process.env.AT ?? '75,45,25,12,5').split(',').map(Number);
const SCREENS = [['portrait', 390, 844], ['small', 360, 740], ['landscape', 844, 390]]
  .filter(([n]) => !process.env.ONLY || n === process.env.ONLY);
const ROADS = (process.env.ROADS ?? 'day,moon').split(',');
const SPARE = 6;
let failed = 0;
const browser = await launch();
const jobs = SCREENS.flatMap((s) => ROADS.map((r) => [r, ...s])).reverse();
await Promise.all([0, 1, 2].map(async () => { for (let j; (j = jobs.shift()); ) await walk(...j); }));
await browser.close();
process.exit(failed ? 1 : 0);

async function walk(road, name, width, height) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log(`page error ${e.message}`));
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage, null, { timeout: 60000 });
  if (road === 'moon') {
    await page.evaluate(() => {
      const s = window.bard.stage;
      s.journey = { ...s.journey, campfires: 3 };
      s.pose({ s: s.road.lengthM - 3 });
    });
    await page.waitForFunction(() => window.bard.stage.journey.phase === 'resting', null, { timeout: 60000 });
    await page.evaluate(() => window.bard.stage.walkOn());
    await page.waitForTimeout(500);
  }
  const before = await page.evaluate(() => window.bard.stage.app.renderer.info.programs.length);
  for (const m of AT) {
    await page.evaluate(({ m, road }) => {
      const s = window.bard.stage;
      s.journey = { ...s.journey, visited: s.road.stops.slice(0, -1).map((stop) => stop.id) };
      const at = s.road.stops.at(-1).s - m;
      s.pose({ s: at });
      if (road === 'moon') s.shownDayFraction = s.journey.dayFraction = (0.9 + 0.345 * (at / s.road.lengthM)) % 1;
      s.roadMoonLeg = 0;
    }, { m, road });
    await page.waitForTimeout(2500);
    const seen = await page.evaluate(() => {
      const s = window.bard.stage;
      const fire = ({ campfire, camera }) => {
        if (!campfire) return { fire: 'none' };
        const at = campfire.fireGroup.getWorldPosition(camera.position.clone());
        at.y += 0.5;
        const away = Math.round(at.distanceTo(camera.position));
        at.project(camera);
        return { fire: [Math.round((at.x + 1) / 2 * innerWidth), Math.round((1 - at.y) / 2 * innerHeight)], away };
      };
      return { s: +(s.road.stops.at(-1).s - s.journey.s).toFixed(1), hour: +s.shownDayFraction.toFixed(3), phase: s.journey.phase, programs: s.app.renderer.info.programs.length, ...fire(s) };
    });
    const [x, y] = Array.isArray(seen.fire) ? seen.fire : [-1, -1];
    const bad = x < 0 || x > width || y < 0 || y > height || seen.programs > before + SPARE;
    if (bad) failed++;
    console.log(bad ? 'FAILED' : 'ok    ', road, name, m, JSON.stringify(seen), `programs before ${before}`);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${road}-${name}-${m}.png` });
  }
  await ctx.close();
}
