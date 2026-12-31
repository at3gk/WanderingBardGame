// What each day's afternoon and evening look like (M182, run 603): DAYS days (default 5) from
// FROM, posed on that day's own road where he stands at the view, half way on from it to the
// fire, and at the fire itself. Look at the pictures side by side: is each day its own, and does
// the fire still glow? It fails only if a page errs. FIRES=3 (behind him on the first of them).
// SHOTS=<dir>. VIEWPORT=360x740. Needs `vite preview` on 4173. About a minute.
import fs from 'node:fs';
import { launch, BASE_URL } from './browser.mjs';

const [width, height] = (process.env.VIEWPORT ?? '360x740').split('x').map(Number);
const DAYS = Number(process.env.DAYS ?? 5);
const FIRES = Number(process.env.FIRES ?? 3);
const SHOTS = process.env.SHOTS ?? '/tmp/evenings';
fs.mkdirSync(SHOTS, { recursive: true });
const from = Date.parse(`${process.env.FROM ?? new Date().toISOString().slice(0, 10)}T12:00:00Z`);
const browser = await launch();
let bad = 0;
const days = Array.from({ length: DAYS }, (_, d) => d);
async function look(d) {
  const at = from + d * 86_400_000;
  const fires = FIRES + d;
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  page.on('pageerror', (e) => { bad += 1; console.log('PAGEERROR', e.message); });
  await page.clock.setFixedTime(new Date(at));
  const t = at - 86_400_000;
  await page.addInitScript((save) => { if (!localStorage.length) localStorage.setItem('wb.journey.v1', JSON.stringify(save)); }, { v: 1, day: new Date(t).toISOString().slice(0, 10), t, phase: 'resting', s: 600, f: 0.9, coins: 20, delight: 5, instrument: 'lute', unlocked: ['lute'], visited: [], tunes: ['mary'], metres: 630 * fires, earned: 90 * fires, encounters: 2 * fires, campfires: fires, journal: [] });
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage?.world?.waterReady, null, { timeout: 60000 });
  await page.evaluate(() => window.bard.app.renderer.domElement.dispatchEvent(new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', bubbles: true })));
  await page.waitForTimeout(1500);
  const { view, length } = await page.evaluate(() => { const { road } = window.bard.stage; return { view: road.stops.find((s) => s.kind === 'vista').s - 4, length: road.lengthM }; });
  const said = [];
  for (const [what, s, phase] of [['view', view, 'vista'], ['late', (view + length) / 2, 'vista'], ['fire', length, 'resting']]) {
    // The hour he is there at: `dayFractionAt` in core/journey.ts.
    const hour = 0.278 + ((0.9 - 0.278) * s) / length;
    await page.evaluate((to) => window.bard.stage.pose(to), { s, phase, dayFraction: hour });
    await page.waitForTimeout(what === 'fire' ? 6000 : 2200);
    said.push(`${what} ${hour.toFixed(2)}`);
    await page.screenshot({ path: `${SHOTS}/${d}-${what}.png` });
  }
  console.log(new Date(at).toISOString().slice(0, 10), `fires=${fires}`, said.join(' '));
  await context.close();
}
await Promise.all([0, 1, 2].map(async () => { for (let d; (d = days.shift()) !== undefined; ) await look(d); }));
await browser.close();
process.exit(bad ? 1 : 0);
