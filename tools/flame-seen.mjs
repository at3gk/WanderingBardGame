// Is the whole flame seen over tonight's page, on many roads? (M153, run 579)
//
// The ground differs under every camp, so one road proves little: this sits down at
// the end of seven (ALL=1: thirteen), with a full page (five tunes, a gift, a find), and measures the
// tip of the flame at its tallest and the page's foot. The tip must be clear of the
// paper, the tunes played must all be pictured, and told to a screen reader (not at the festival, whose page asks one thing).
//
// Usage: npm run build && npx vite preview &  node tools/flame-seen.mjs
// VIEWPORT=390x844, ALL=1, TEXT=1.5, OUT=<dir> for pictures. Exits 1 on any failure.
import fs from 'node:fs';
import { launch, BASE_URL } from './browser.mjs';

const [width, height] = (process.env.VIEWPORT ?? '360x740').split('x').map(Number);
// The steepest ground, each night that finds an instrument, and the festival's: a minute. ALL=1 is every fire to it.
const FIRES = process.env.ALL === '1' ? Array.from({ length: 13 }, (_, i) => i) : [0, 1, 3, 4, 6, 9, 12];
const OUT = process.env.OUT;
if (OUT) fs.mkdirSync(OUT, { recursive: true });
const browser = await launch();
let failed = 0;
const night = async (fires) => {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { failed++; console.log('PAGEERROR', e.message); });
  const t = Date.parse('2026-12-27T16:00:00Z') + fires * 86_400_000;
  await page.clock.setFixedTime(new Date(t));
  await ctx.addInitScript(({ fires, t }) => {
    const was = t - 86_400_000;
    localStorage.setItem('wb.journey.v1', JSON.stringify({ v: 1, day: new Date(was).toISOString().slice(0, 10), t: was, phase: 'resting', s: 600, f: 0.9, coins: 50, delight: 5, instrument: 'lute', unlocked: ['lute', 'reed-flute', 'hand-drum', 'harp', 'hurdy-gurdy', 'bells'].filter((_, i) => [0, 1, 2, 4, 7, 10][i] <= fires), visited: [], tunes: ['mary'], metres: 630 * fires, earned: 90 * fires, encounters: 2 * fires, campfires: fires, journal: [] }));
  }, { fires, t });
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage, null, { timeout: 60000 });
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    const s = window.bard.stage;
    s.hud.putSignAway();
    s.journey = { ...s.journey, tunes: ['mary', 'buns', 'frere', 'twinkle', 'mulberry'], journal: [
      { s: 1, dayFraction: 0.4, kind: 'busk', line: 'A few passers-by slowed down for the tune, and one of them stayed until the very end of it.' },
      { s: 2, dayFraction: 0.6, kind: 'memento', line: 'A cat decides. You come away with a tuft of grey fur caught on your sleeve.' },
    ] };
    s.pose({ s: s.road.lengthM - 3 });
  });
  await page.waitForFunction(() => window.bard.stage.hud.paperLaidAt !== null, null, { timeout: 60000, polling: 100 });
  await page.waitForTimeout(3000);
  const r = await page.evaluate(() => {
    const s = window.bard.stage;
    const V = s.camera.position.constructor;
    const g = s.campfire.group.position, f = s.campfire.layout.fire;
    const y = (m) => { const v = new V(g.x + f.x, g.y + m, g.z + f.z).project(s.camera); return Math.round(((1 - v.y) / 2) * innerHeight); };
    const box = s.hud.pageBox.getBoundingClientRect();
    const tunes = [...s.hud.pageBox.querySelectorAll('[data-tunes] svg')].filter((e) => {
      for (let up = e; up !== s.hud.pageBox; up = up.parentElement) if (up.style.clipPath) return false;
      return e.getBoundingClientRect().height >= 24;
    }).length;
    return { tip: y(s.campfire.flameTipM), foot: Math.round(box.bottom), top: Math.round(box.top), tunes, asked: s.hud.offered !== 'festival' ? 5 : 0, words: s.hud.pageBox.textContent.includes('You played') };
  });
  const bad = [r.foot > r.tip - 8 && 'the page is on the flame', r.asked && r.tunes !== r.asked && `${r.tunes} tunes pictured`, r.asked && !r.words && 'the tunes are not told', r.top < 0 && 'off the screen'].filter(Boolean);
  if (bad.length) failed++;
  console.log(`${bad.length ? `FAILED (${bad.join(', ')})` : 'ok    '} fire ${String(fires + 1).padStart(2)}: page ${r.top} to ${r.foot}, flame from ${r.tip}`);
  if (OUT) await page.screenshot({ path: `${OUT}/fire-${String(fires + 1).padStart(2, '0')}.png` });
  await ctx.close();
};
const queue = [...FIRES];
await Promise.all([1, 2, 3].map(async () => { while (queue.length) await night(queue.shift()); }));
await browser.close();
process.exit(failed ? 1 : 0);
