// The first week, played (M70, run 497). One save, one leg a day, days in a row:
// the sign, every stop, the fire, its line and its page, then the app is closed and
// opened tomorrow. Prints what each day said and gave, and at the end what was
// said on more than one day. Look at the pictures: it is not a pass/fail check.
//
// The roads between stops are skipped (the metres are credited, the walk's coins are not),
// so a day takes 2 to 3 minutes. Usage: npm run build && npx vite preview &
// OUT=<dir> node tools/week.mjs
// FIRES=3 starts as somebody with three legs behind them, so that two halves of a
// week can run side by side. From 13 on the festival is behind them (run 580): every tune of
// the first book known and its letters gone (strength runs to 40, core/scaffold.ts), BOOK=1 with the second one opened at the festival, cloaks bought. DAYS=7, START=2026-12-27, GAP=1 (days between walks), VIEWPORT=360x740, FINDS=0.7 (of names, at the fire).
import fs from 'node:fs';
import { launch, BASE_URL } from './browser.mjs';

const OUT = process.env.OUT ?? '/tmp/week';
fs.mkdirSync(OUT, { recursive: true });
const DAYS = Number(process.env.DAYS ?? 7);
const GAP = Number(process.env.GAP ?? 1);
const FIRES = Number(process.env.FIRES ?? 0);
const FINDS = Number(process.env.FINDS ?? 0.7);
const START = Date.parse(`${process.env.START ?? '2026-12-27'}T16:00:00Z`) + FIRES * GAP * 86_400_000;
const [width, height] = (process.env.VIEWPORT ?? '360x740').split('x').map(Number);
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
if (FIRES > 0) {
  // The tunes and the instruments they would have: twelve tunes are about two weeks' worth.
  const songs = ['mary', 'twinkle', 'ode', 'buns', 'row', 'macdonald', 'london', 'frere', 'jingle', 'oldman', 'spider', 'mulberry'];
  const found = ['lute', 'reed-flute', 'hand-drum', 'harp', 'hurdy-gurdy', 'bells'].filter((_, i) => [0, 1, 2, 4, 7, 10][i] <= FIRES);
  const t = START - GAP * 86_400_000;
  // About twelve people in by the seventh fire: met once each, so whoever comes round knows him.
  const MET = ['escort-dog', 'wall-cat', 'late-baker', 'lamplighter', 'listening-fox', 'pan-cart-tinker', 'night-post', 'charcoal-burner', 'upstairs-window', 'nightingale', 'standing-heron', 'still-deer', 'ferryman-off-duty', 'three-pilgrims', 'hedge-fiddler', 'late-washing', 'old-teacher', 'barge-family', 'kingfisher', 'hares-meeting', 'answering-owl'].slice(0, 2 * FIRES);
  const past = FIRES >= 13;
  // The first three legs play all twelve of the first book.
  const known = songs.slice(0, 4 * FIRES);
  const pinned = past && process.env.BOOK ? 'my-bonnie' : undefined;
  const save = {
    'wb.journey.v1': {
      v: 1, day: new Date(t).toISOString().slice(0, 10), t, phase: 'resting', s: 600, f: 0.9, coins: 50, delight: 5, instrument: 'lute', unlocked: found, visited: [], tunes: ['mary'], metres: 630 * FIRES, earned: 90 * FIRES, encounters: 2 * FIRES, campfires: FIRES, journal: [], met: MET.slice(-12), once: MET,
      ...(past ? { fests: 1, festAt: 13, heard: ['mary', 'row', 'twinkle'], known, roads: Object.fromEntries(known.map((id) => [id, 5])), hearts: ['mary', 'buns', 'row'], cloaks: ['marigold', 'river'], cloak: 'river', ...(pinned ? { song: pinned } : {}) } : {}),
    },
    'wb.idle.v1': { v: 1, since: t, i: 'lute', q: 0.5 },
    'wb.learn.v1': { v: 1, t, p: past ? Object.fromEntries(Array.from({ length: 12 }, (_, step) => [step, [36, 36, 0]])) : {}, w: past ? {} : Object.fromEntries(known.map((id) => [id, 1])), ...(pinned ? { s: pinned } : {}) },
  };
  await ctx.addInitScript((records) => {
    if (!localStorage.length) for (const [k, v] of Object.entries(records)) localStorage.setItem(k, JSON.stringify(v));
  }, save);
}
const heard = new Map(); // words -> the days they were said on
const say = (day, kind, text) => {
  if (!text) return;
  console.log(`  ${kind.padEnd(8)} ${text}`);
  const days = heard.get(text) ?? [];
  if (!days.includes(day)) heard.set(text, [...days, day]);
};

for (let day = FIRES + 1; day <= FIRES + DAYS; day++) {
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  const date = new Date(START + (day - 1 - FIRES) * GAP * 86_400_000);
  await page.clock.setFixedTime(date);
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage, null, { timeout: 60000 });
  await page.waitForTimeout(2000);
  let n = 0;
  const shot = (what) => page.screenshot({ path: `${OUT}/d${day}-${String(++n).padStart(2, '0')}-${what}.png` });
  console.log(`\nDAY ${day}, ${date.toISOString().slice(0, 10)}`);
  await shot('sign');
  const start = await page.evaluate(() => {
    const st = window.bard.stage;
    const { hud } = st;
    const said = (window.__said = []);
    for (const name of ['say', 'sayAfter']) {
      const was = hud[name].bind(hud);
      hud[name] = (line, ...rest) => { said.push(line); return was(line, ...rest); };
    }
    // A thumb that answers every note as it is heard at the barline.
    const canvas = window.bard.app.renderer.domElement;
    window.__tap = () => canvas.dispatchEvent(new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', bubbles: true }));
    const done = new WeakMap();
    const tick = () => {
      if (st.journey.phase !== 'resting' && st.ctx && st.beats?.length && Number.isFinite(st.tuneAnchorSec)) {
        const heard = (st.ctx.currentTime - st.tuneAnchorSec) * 1000 - st.heardOffsetMs;
        const seen = done.get(st.beats) ?? new Set();
        done.set(st.beats, seen);
        for (const beat of st.beats) {
          if (beat.rest || seen.has(beat.hitTimeMs)) continue;
          const lead = beat.hitTimeMs - heard;
          if (lead < -200 && st.wait.beat?.index !== beat.index) { seen.add(beat.hitTimeMs); continue; }
          if (lead > 20) break;
          seen.add(beat.hitTimeMs);
          window.__tap();
          break;
        }
      }
      setTimeout(tick, 12);
    };
    const sign = [...(hud.sign?.box?.children ?? [])].slice(1).map((c) => c.textContent).filter(Boolean).join(' | ');
    window.__tap();
    tick();
    return { sign, stops: st.road.stops.map((s) => ({ s: s.s, kind: s.kind })), length: st.road.lengthM, bands: st.road.bands.map((b) => b.biomeId) };
  });
  say(day, 'sign', start.sign);
  console.log(`  road     ${Math.round(start.length)} m, ${start.bands.join(' ')}, ${start.stops.map((s) => `${s.kind}@${Math.round(s.s)}`).join(' ')}`);
  await page.waitForTimeout(5000);
  await shot('walk');

  const skipTo = (s) => page.evaluate((s) => {
    const st = window.bard.stage;
    if (s <= st.journey.s) return;
    st.journey = { ...st.journey, totalMetres: st.journey.totalMetres + s - st.journey.s };
    st.pose({ s });
  }, s);
  for (const stop of start.stops.filter((s) => s.kind !== 'campfire')) {
    await skipTo(stop.s - 14);
    const reached = await page.waitForFunction(() => !window.bard.stage.walking, null, { timeout: 40000, polling: 50 }).catch(() => null);
    if (!reached) { console.log(`  ???      never stopped at the ${stop.kind}`); continue; }
    await page.waitForTimeout(stop.kind === 'busk' ? 9000 : 2500);
    await shot(stop.kind);
    await page.waitForFunction(() => window.bard.stage.walking, null, { timeout: 120000, polling: 100 }).catch(() => console.log(`  ???      stuck at the ${stop.kind}`));
    await page.waitForTimeout(1500);
    await shot(`${stop.kind}-after`);
  }
  await skipTo(start.length - 12);
  await page.waitForFunction(() => window.bard.stage.hud.isPageOpen, null, { timeout: 90000, polling: 100 });
  await page.waitForTimeout(3500);
  await shot('fire');
  for (const line of await page.evaluate(() => window.__said)) say(day, 'said', line);
  const fire = () => page.evaluate(() => {
    const { hud, journey } = window.bard.stage;
    const rows = [...hud.pageBox.children].filter((r) => r.offsetHeight > 0 && getComputedStyle(r).display !== 'none').map((r) => r.textContent.trim()).filter(Boolean);
    return { rows, offer: hud.offered, journal: journey.journal.map((j) => `${j.kind}: ${j.line}`), case: journey.unlockedInstruments, tunes: journey.tunes, coins: Math.round(journey.coins), all: Math.round(journey.totalCoins), met: journey.totalEncounters, fires: journey.campfires, metres: Math.round(journey.totalMetres) };
  });
  let at = await fire();
  for (const line of at.journal) say(day, 'journal', line);
  for (const row of at.rows) say(day, 'page', row);

  // The fire's offers, until it has none.
  for (let k = 0; k < 2 && at.offer; k++) {
    const offer = await page.evaluate(() => {
      const b = window.bard.stage.hud.campOffer.getBoundingClientRect();
      return { x: b.left + b.width / 2, y: b.top + b.height / 2, text: window.bard.stage.hud.campOffer.textContent, what: window.bard.stage.hud.offered };
    });
    await page.waitForTimeout(1200);
    await page.touchscreen.tap(offer.x, offer.y);
    say(day, 'offer', `${offer.what}: ${offer.text}`);
    const line = await page.waitForFunction(() => window.bard.stage.lineScreen, null, { timeout: 5000 }).catch(() => null);
    if (!line) { await page.waitForTimeout(6000); await shot('heart'); break; }
    await page.waitForTimeout(800);
    await shot('line');
    const found = await page.evaluate(async (finds) => {
      const st = window.bard.stage;
      const screen = st.lineScreen;
      const line = screen.opts.line;
      const names = 'CDEFGABCDEFGABC';
      for (let i = 0; i < line.length; i++) {
        const box = screen.root.getBoundingClientRect();
        const k = box.height / screen.root.clientHeight;
        const tap = (step) => {
          const x = innerWidth / 2, y = (screen.staff.bottomY - (step + 1) * screen.staff.stepGap) * k;
          const to = document.elementFromPoint(x, y);
          to.dispatchEvent(new PointerEvent('pointerdown', { clientX: x, clientY: y, isPrimary: true, pointerType: 'touch', bubbles: true }));
        };
        if (line[i].asked && Math.random() > finds) { tap(line[i].step + 1); tap(line[i].step + 1); }
        await new Promise((r) => setTimeout(r, 350));
        tap(line[i].step);
      }
      return { line: line.map((l) => names[l.step] + (l.asked ? '?' : '')).join(' ') };
    }, FINDS);
    say(day, 'line', found.line);
    await page.waitForFunction(() => !window.bard.stage.lineScreen && window.bard.stage.hud.isPageOpen, null, { timeout: 30000 }).catch(() => console.log('  ???      the line never ended'));
    await page.waitForTimeout(2500);
    await shot('fire-after');
    const now = await fire();
    for (const row of now.rows) if (!at.rows.includes(row)) say(day, 'page', row);
    at = now;
  }
  console.log(`  kept     ${at.case.join(' ')}; tunes ${at.tunes.join(' ')}; ${at.coins} coins, ${at.all} in all; met ${at.met}; ${at.fires} fires; ${at.metres} m`);
  await page.evaluate(() => window.bard.stage.persist());
  await page.close({ runBeforeUnload: false });
}
console.log('\nON MORE THAN ONE DAY');
for (const [text, days] of [...heard].sort((a, b) => b[1].length - a[1].length)) if (days.length > 1) console.log(`  ${days.join(',').padEnd(14)} ${text}`);
await browser.close();
