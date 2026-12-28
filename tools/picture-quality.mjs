// Choosing how fine the picture is (M81, run 510): one page, one choice, one restart.
//
// VIEWPORT=390x844 (default). SHOTS=1 writes picture-<name>.png. TEXT=1.5 works.
// About 40 s. Exits 1 on failure.
//
// Usage: npm run build && npx vite preview &  node tools/picture-quality.mjs
import { launch, BASE_URL } from './browser.mjs';
const [VW, VH] = (process.env.VIEWPORT ?? '390x844').split('x').map(Number);
const browser = await launch();
let failed = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) failed++; };
try {
  const context = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  page.on('pageerror', (e) => check(false, `page error: ${e.message}`));
  let starts = 0;
  page.on('domcontentloaded', () => starts++);
  const ready = async () => {
    await page.waitForFunction(() => window.bard?.app.renderer.info.render.frame > 2, null, { timeout: 60000 });
    await page.waitForTimeout(1000);
  };
  const shot = async (name) => { if (process.env.SHOTS === '1') await page.screenshot({ path: `picture-${name}.png` }); };
  const state = () => page.evaluate(() => {
    const { stage, app } = window.bard;
    return { tier: app.quality.tier, chosen: localStorage.getItem('wb.quality.v1'), menu: stage.hud.menu, s: stage.journey.s, hits: stage.performance?.hits ?? 0 };
  });
  const rows = () => page.evaluate(() => [...document.querySelectorAll('[role="dialog"] [role="button"]')].filter((n) => n.offsetParent).map((n) => {
    const b = n.getBoundingClientRect();
    return { text: n.textContent, x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width, h: b.height, now: n.getAttribute('aria-current') === 'true',
      cut: [...n.querySelectorAll('span')].some((w) => w.scrollWidth > w.clientWidth + 1 || w.scrollHeight > w.clientHeight + 2) };
  }));
  const press = async (text, wait = 400) => {
    for (let turn = 0; turn < 9; turn++) {
      const all = await rows();
      const at = all.find((r) => r.text.startsWith(text)) ?? all.find((r) => r.text.includes('Turn'));
      if (!at) break;
      await page.touchscreen.tap(at.x, at.y);
      await page.waitForTimeout(at.text.startsWith(text) ? wait : 300);
      if (at.text.startsWith(text)) return;
    }
    throw new Error(`no "${text}" on the page`);
  };
  const open = async () => {
    const at = await page.evaluate(() => { const b = document.querySelector('[aria-label^="Songbook"]').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; });
    await page.touchscreen.tap(...at);
    await page.waitForTimeout(300);
    await press('Picture quality');
  };
  const words = () => page.evaluate(() => document.querySelector('[role="dialog"] [role="status"]')?.textContent ?? '');

  await page.goto(BASE_URL);
  await ready();
  for (let n = 0; n < 12; n++) { await page.touchscreen.tap(VW * 0.7, VH * 0.4); await page.waitForTimeout(250); }
  await open();
  const a = await state();
  const list = await rows();
  await shot('page');
  check(a.menu === 'pictures' && a.s > 0, `the page opens on the road (${a.s.toFixed(1)} m along)`);
  const four = list.filter((r) => /^(Auto|Low|Medium|High)/.test(r.text));
  check(four.length === 4 && list.every((r) => r.h >= 48 && r.w >= 48 && !r.cut), `all four on one page, a whole thumb each, no words cut (${list.map((r) => `${r.text} ${r.w | 0}x${r.h | 0}${r.cut ? ' CUT' : ''}`).join(' / ')})`);
  check(four.filter((r) => r.now).length === 1 && four[0].now, 'Auto is marked');
  check((await words()).includes('starts the game again'), 'it says beforehand that the game starts again');

  await press('Auto');
  check((await state()).menu === null && starts === 1, 'the one in use only shuts the page');

  const drawn = a.tier[0].toUpperCase() + a.tier.slice(1);
  await open();
  await press(drawn);
  const b = await state();
  check(b.menu === null && b.chosen === a.tier && starts === 1, `${drawn} looks the same, so it is kept with no restart`);

  const other = a.tier === 'high' ? 'Low' : 'High';
  await open();
  await press(other, 60);
  check((await words()).includes('Painting'), 'taking another says what is happening');
  await shot('coming');
  await page.waitForFunction((t) => window.bard?.app.quality.tier === t, other.toLowerCase(), { timeout: 60000 }).catch(() => undefined);
  await ready();
  const c = await state();
  await shot('after');
  check(c.tier === other.toLowerCase() && c.chosen === c.tier && starts === 2, `${other} is one restart away (${starts - 1})`);
  check(Math.abs(c.s - b.s) < 1, `and he stands where he stood (${b.s.toFixed(1)} and ${c.s.toFixed(1)} m)`);
  await open();
  check((await rows()).find((r) => r.now)?.text.startsWith(other), 'and the page marks it');
  await press('Auto');
  await page.waitForFunction((t) => window.bard?.app.quality.tier === t, a.tier, { timeout: 60000 }).catch(() => undefined);
  await ready();
  const d = await state();
  check(d.tier === a.tier && d.chosen === null, 'Auto takes it back');
} finally {
  await browser.close();
}
if (failed) { console.error(`\n${failed} problem(s)`); process.exit(1); }
console.log('\nOne choice, one restart, and the walk is where it was.');
