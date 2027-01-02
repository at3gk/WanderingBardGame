// The phone rings in the middle of the fire's line (M233, run 647).
//
// Sits down at a fourth fire, takes up the line with real touches, and has the app
// killed (a new browser with only what was on disk) at four moments. Checks:
//  - killed half way: the same line is offered, and opens with the notes already found on it;
//  - killed as the line plays back: the page says it was found, and does not ask again;
//  - killed after leaving early: not asked again, and nothing said;
//  - the next road's fire asks afresh, and another line.
// VIEWPORT=360x740 (default). SHOTS=<dir> writes kept-<n>.png.
//
// Usage: npm run build && npx vite preview &  node tools/line-kept.mjs
import { launch, BASE_URL } from './browser.mjs';
const [width, height] = (process.env.VIEWPORT ?? '360x740').split('x').map(Number);
const browser = await launch();
const bad = [];
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); ok || bad.push(what); };
let page;
let n = 0;
const shot = async () => process.env.SHOTS && (await page.waitForTimeout(1500), page.screenshot({ path: `${process.env.SHOTS}/kept-${++n}.png` }));
const open = async (disk = {}) => {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  page = await ctx.newPage();
  page.on('pageerror', (e) => check(false, `page error: ${e.message}`));
  await page.addInitScript((saved) => { for (const [k, v] of Object.entries(saved)) localStorage.setItem(k, v); }, disk);
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage, null, { timeout: 30000 });
};
// What is on disk this instant: no page is told that it is being killed.
const kill = async () => {
  const disk = await page.evaluate(() => ({ ...localStorage }));
  await page.context().close();
  await open(disk);
  await pageUp();
};
const pageUp = () => page.waitForFunction(() => window.bard.stage.hud.isPageOpen && !window.bard.stage.hud.isPageArriving, null, { timeout: 40000, polling: 100 });
const fire = () => page.evaluate(() => ({ offer: window.bard.stage.hud.offered, found: window.bard.stage.hud.pageBox.textContent.includes('You found') }));
const take = async () => {
  const at = await page.evaluate(() => { const b = window.bard.stage.hud.campOffer.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; });
  await page.touchscreen.tap(...at);
  await page.waitForFunction(() => window.bard.stage.lineScreen, null, { timeout: 5000 }).catch(() => check(false, 'the line opens'));
};
const line = () => page.evaluate(() => {
  const s = window.bard.stage.lineScreen;
  return { index: s.progress.index, song: s.opts.song.id, steps: s.opts.line.map((l) => l.step), y: s.staff.bottomY, gap: s.staff.stepGap };
});
const find = async (count) => {
  for (let i = 0; i < count; i++) {
    const { index, steps, y, gap } = await line();
    await page.touchscreen.tap(width / 2, y - (steps[index] + 1) * gap);
  }
};
const key = ({ song, steps }) => `${song}: ${steps.join(' ')}`;
const sit = async () => {
  await page.evaluate(() => {
    const s = window.bard.stage;
    s.journey = { ...s.journey, campfires: 4, tunes: ['oldman', 'mary', 'buns'] };
    s.pose({ s: s.road.lengthM - 1 });
  });
  await pageUp();
};

await open();
await sit();
await take();
await find(3);
const first = await line();
await shot();
await kill();
check((await fire()).offer === 'line', 'killed half way: the line is offered');
await shot();
await take();
const back = await line();
check(key(back) === key(first), `the same line: ${key(first)}, then ${key(back)}`);
check(back.index === 3, `with the 3 found notes on it: ${back.index}`);
await shot();
await find(back.steps.length - back.index);
await kill();
let now = await fire();
check(now.found && now.offer !== 'line', `killed as it plays back: found ${now.found}, offers ${now.offer}`);
await shot();

// On to the next road, and its fire.
await page.evaluate(() => window.bard.stage.walkOn());
await page.waitForFunction(() => window.bard.stage.journey.phase === 'walking', null, { timeout: 20000 });
await sit();
now = await fire();
check(now.offer === 'line' && !now.found, 'the next fire asks afresh');
await take();
const second = await line();
check(second.index === 0 && key(second) !== key(first), `for another line: ${key(second)}`);
await find(1);
await page.evaluate(() => window.bard.stage.back());
await pageUp();
await kill();
now = await fire();
check(now.offer !== 'line' && !now.found, `killed after leaving: offers ${now.offer}, found ${now.found}`);
await browser.close();
process.exit(bad.length ? 1 : 0);
