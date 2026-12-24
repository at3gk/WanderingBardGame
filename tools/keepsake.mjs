// The saved copy of a walk and the postcard (ROADMAP M16): can a thumb reach them,
// does the right file reach the phone, and does a saved walk come back?
//
// Usage: npm run build && npx vite preview &  node tools/keepsake.mjs
// VIEWPORT=390x844 (default). SHOTS=1 writes keepsake-<name>.png. Exits 1 on failure.
//
// The first part plays the browser, which downloads. The second puts a stand-in
// for the Android shell's `BardFiles` in the page and reads what it was handed.
// The shell's own half is checked by android-smoke.mjs.
import { readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { launch, BASE_URL } from './browser.mjs';

const [VW, VH] = (process.env.VIEWPORT ?? '390x844').split('x').map(Number);
const SAVE = 'Save a copy of my walk';
const RESTORE = 'Bring back a saved walk';
const browser = await launch();
const failures = [];
const check = (ok, what) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`);
  if (!ok) failures.push(what);
};

async function open(asApp) {
  const context = await browser.newContext({
    viewport: { width: VW, height: VH }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, acceptDownloads: true,
  });
  const page = await context.newPage();
  page.on('pageerror', (e) => check(false, `page error: ${e.message}`));
  if (asApp) {
    await page.addInitScript(() => {
      window.handed = [];
      window.BardFiles = {
        keep: (name, data) => window.handed.push({ how: 'keep', name, data }),
        send: (name, type, data) => window.handed.push({ how: 'send', name, type, data }),
      };
    });
  }
  await page.goto(BASE_URL);
  await ready(page);
  return page;
}
const ready = (page) =>
  page.waitForFunction(() => window.bard?.app.renderer.info.render.frame > 2, null, { timeout: 60000 });
const shot = async (page, name) => {
  if (process.env.SHOTS === '1') await page.screenshot({ path: `keepsake-${name}.png` });
};
/** Something to press with these words on it, turning the book's pages to find it. */
async function find(page, words) {
  const row = page.locator('[role="button"]', { hasText: words }).filter({ visible: true }).first();
  for (let i = 0; i < 8 && !(await row.count()); i++) await press(page, 'Turn the page');
  return row;
}
async function press(page, words, readForMs = 0) {
  const row = words === 'Turn the page'
    ? page.locator('[role="button"]', { hasText: words }).filter({ visible: true }).first()
    : await find(page, words);
  await page.waitForTimeout(readForMs);
  const box = await row.boundingBox();
  if (!box) throw new Error(`no "${words}" to press`);
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  return box;
}
async function openBook(page) {
  const b = await page.locator('[aria-label^="Songbook"]').boundingBox();
  await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
  await page.waitForTimeout(300);
}
const words = (page) => page.evaluate(() => document.body.innerText);
const walk = (page, coins) =>
  page.evaluate((n) => {
    const st = window.bard.stage;
    st.journey = { ...st.journey, coins: n, totalMetres: 4321 };
    st.persist();
  }, coins);

try {
  const web = await open(false);
  await walk(web, 77);
  check((await web.locator('[aria-label^="Instrument case"]').getAttribute('aria-disabled')) === 'true',
    'a new player is shown no instrument case');
  await openBook(web);
  const downloading = web.waitForEvent('download', { timeout: 15000 }).catch(() => null);
  const row = await press(web, SAVE);
  check(row.height >= 48, `the row is a thumb tall (${row.height} px)`);
  const file = join(tmpdir(), `keepsake-${process.pid}.json`);
  const download = await downloading;
  if (!download) throw new Error('browser: nothing was downloaded');
  await download.saveAs(file);
  check(JSON.parse(readFileSync(file, 'utf8')).records['wb.journey.v1'].coins === 77, 'browser: the walk is downloaded');
  // Somebody who reads the page first: a browser forgets the last tap after 5 s.
  await openBook(web);
  const picking = web.waitForEvent('filechooser', { timeout: 15000 }).catch(() => null);
  await press(web, 'Import a song', 5500);
  check((await picking) !== null, 'the file picker opens for a slow reader');
  await web.context().close();

  const app = await open(true);
  await walk(app, 88);
  await openBook(app);
  await find(app, RESTORE);
  await shot(app, 'rows');
  await press(app, SAVE);
  await app.waitForFunction(() => window.handed.length > 0, null, { timeout: 15000 });
  const [kept] = await app.evaluate(() => window.handed);
  const text = Buffer.from(kept.data, 'base64').toString('utf8');
  check(kept.how === 'keep' && JSON.parse(text).records['wb.journey.v1'].coins === 88, 'app: the walk is handed to the phone');
  check(!(await words(app)).includes('Saved.'), 'app: nothing says it is saved before it is');
  await app.evaluate(() => window.bard.kept(true));
  await app.waitForTimeout(1200);
  check((await words(app)).includes('Saved.'), 'app: and it says so once it is');
  await shot(app, 'saved');

  await walk(app, 5);
  await openBook(app);
  writeFileSync(file, text);
  const choosing = app.waitForEvent('filechooser', { timeout: 15000 }).catch(() => null);
  await press(app, RESTORE, 5500);
  const chooser = await choosing;
  if (!chooser) throw new Error('app: no file picker opened');
  const reloaded = app.waitForEvent('load', { timeout: 60000 });
  await chooser.setFiles(file);
  await reloaded;
  await ready(app);
  check((await app.evaluate(() => window.bard.stage.journey.coins)) >= 88, 'app: the saved walk comes back');

  await app.evaluate(() => {
    const st = window.bard.stage;
    window.bard.pose({ s: st.road.stops.at(-1).s, dayFraction: 0.95, phase: 'resting' });
  });
  await app.waitForTimeout(6000);
  await shot(app, 'camp');
  const card = await press(app, 'postcard');
  check(card.height >= 44, `the postcard row is a thumb tall (${Math.round(card.height)} px)`);
  await app.waitForFunction(() => window.handed.length > 0, null, { timeout: 60000 });
  const [sent] = await app.evaluate(() => window.handed);
  const png = Buffer.from(sent.data, 'base64');
  check(sent.how === 'send' && sent.type === 'image/png' && png.subarray(1, 4).toString() === 'PNG' && png.length > 50_000,
    `app: the postcard is handed over as a picture (${Math.round(png.length / 1024)} KB)`);
  if (process.env.SHOTS === '1') writeFileSync('keepsake-card.png', png);
} catch (error) {
  check(false, error.message);
} finally {
  await browser.close();
}
if (failures.length) { console.error(`\n${failures.length} problem(s)`); process.exit(1); }
console.log('\nA walk can be saved and brought back, and a postcard sent.');
