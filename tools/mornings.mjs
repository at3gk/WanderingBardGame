// What somebody coming back sees each morning: DAYS days (default 8) from FROM, three
// or more fires behind them, the first picture with its sign up (M181, run 602).
// Look at the pictures side by side: is each road its own? It fails only if a page errs.
// SHOTS=<dir>. VIEWPORT=360x740. WAIT=<ms after the world is ready>, default 1500.
// Needs `vite preview` on 4173. About 40 s.
import fs from 'node:fs';
import { launch, BASE_URL } from './browser.mjs';

const [width, height] = (process.env.VIEWPORT ?? '360x740').split('x').map(Number);
const DAYS = Number(process.env.DAYS ?? 8);
const WAIT = Number(process.env.WAIT ?? 1500);
const SHOTS = process.env.SHOTS ?? '/tmp/mornings';
fs.mkdirSync(SHOTS, { recursive: true });
const from = Date.parse(`${process.env.FROM ?? new Date().toISOString().slice(0, 10)}T12:00:00Z`);
const browser = await launch();
let bad = 0;
const days = Array.from({ length: DAYS }, (_, d) => d);
async function look(d) {
  const at = from + d * 86_400_000;
  const fires = 3 + d;
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  page.on('pageerror', (e) => { bad += 1; console.log('PAGEERROR', e.message); });
  const t = at - 86_400_000;
  const songs = ['mary', 'twinkle', 'ode', 'buns', 'row', 'macdonald', 'london', 'frere', 'jingle', 'oldman', 'spider', 'mulberry'].slice(0, 3 * fires);
  await page.addInitScript(({ ms, records }) => {
    const Real = Date;
    globalThis.Date = class extends Real {
      constructor(...a) { a.length ? super(...a) : super(Real.now() + ms); }
      static now() { return Real.now() + ms; }
    };
    for (const [k, v] of Object.entries(records)) localStorage.setItem(k, JSON.stringify(v));
  }, {
    ms: at - Date.now(),
    records: {
      'wb.journey.v1': { v: 1, day: new Date(t).toISOString().slice(0, 10), t, phase: 'resting', s: 600, f: 0.9, coins: 20, delight: 5, instrument: 'lute', unlocked: ['lute'], visited: [], tunes: ['mary'], metres: 630 * fires, earned: 90 * fires, encounters: 2 * fires, campfires: fires, journal: [], met: [], once: [], known: songs },
      'wb.learn.v1': { v: 1, t, p: {}, w: Object.fromEntries(songs.map((id) => [id, 1])) },
    },
  });
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage?.world?.waterReady, null, { timeout: 60000 });
  await page.waitForTimeout(WAIT);
  const date = new Date(at).toISOString().slice(0, 10);
  console.log(date, await page.evaluate(() => `${window.bard.stage.road.bands.map((b) => b.biomeId).join(' ')} f=${window.bard.stage.journey.dayFraction.toFixed(3)}`));
  await page.screenshot({ path: `${SHOTS}/morning-${date}.png` });
  await context.close();
}
await Promise.all([0, 1, 2].map(async () => { for (let d; (d = days.shift()) !== undefined; ) await look(d); }));
await browser.close();
process.exit(bad ? 1 : 0);
