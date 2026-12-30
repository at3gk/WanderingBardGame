// Does the game hold up while its second download is missing? (run 577, src/late.ts)
//
//  - with a good connection it is there soon after the road;
//  - with it blocked: no errors, he can sit at the end of the road, the page
//    opens and "Walk on" is there, and a tap on the line says it needs a
//    connection; unblocked, the camp comes in round him by itself;
//  - a walk left at the fire opens with the camp already there.
// SHOTS=<folder> writes pictures.
//
// Usage: npm run build && npx vite preview &  node tools/late-part.mjs   (~30 s)
import { launch, BASE_URL } from './browser.mjs';
const browser = await launch();
const { SHOTS } = process.env;
let failed = 0;
const check = (ok, what) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); };
// No worker: it would fetch the file behind the block.
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
const open = async (page) => {
  page.on('pageerror', (e) => check(false, `page error: ${e.message}`));
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage, null, { timeout: 30000 });
};
const shot = (page, name) => SHOTS && page.screenshot({ path: `${SHOTS}/late-${name}.png` });
const has = (page) => page.evaluate(() => Boolean(window.bard.stage.campfire));

let page = await ctx.newPage();
const start = Date.now();
await open(page);
await page.waitForFunction(() => window.bard.stage.lateParts.here, null, { timeout: 15000 }).catch(() => {});
check(await page.evaluate(() => Boolean(window.bard.stage.lateParts.here)), `it is here ${Date.now() - start} ms after opening`);
await page.close();

page = await ctx.newPage();
let blocked = 0;
await page.route(/\/late-/, (route) => { blocked++; return route.abort(); });
await open(page);
await page.evaluate(() => {
  const s = window.bard.stage;
  s.journey = { ...s.journey, s: s.road.lengthM - 3 };
  s.setPhase('resting');
});
await page.waitForFunction(() => window.bard.stage.hud.isPageOpen ?? true, null, { timeout: 5000 }).catch(() => {});
await page.waitForTimeout(5000);
check(blocked > 0 && !(await has(page)), `blocked ${blocked} times, and no camp`);
await shot(page, 'blocked');
const words = () => page.evaluate(() => document.querySelector('#game').innerText);
check(/walk on/i.test(await words()), 'the way on is there without it');
await page.evaluate(() => window.bard.stage.openLine());
await page.waitForTimeout(900);
check(/needs a connection/.test(await words()), 'the line says it needs a connection');
await page.unroute(/\/late-/);
await page.waitForFunction(() => window.bard.stage.campfire, null, { timeout: 12000 }).catch(() => {});
check(await has(page), 'the camp comes in once it can');
await page.waitForTimeout(1500);
await shot(page, 'arrived');
await page.evaluate(() => window.bard.save());
await page.close();

page = await ctx.newPage();
await open(page);
check(await page.evaluate(() => window.bard.stage.journey.phase === 'resting' && Boolean(window.bard.stage.campfire)), 'left at the fire, it opens at the fire');
await page.waitForTimeout(1500);
await shot(page, 'resumed');
await browser.close();
process.exitCode = failed ? 1 : 0;
