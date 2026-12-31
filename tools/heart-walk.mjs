// Does the ink leave a chosen tune on the walk, and come back when it is needed? (M201, run 617)
//
// Somebody who has walked with Twinkle for weeks, its letters gone. A thumb plays every note but the
// 20th. Checks, in the order they happen:
//  - the tune sets out written, and is gone from the staff after ten notes;
//  - one note missed brings it back a step, and it goes again within the same verse;
//  - after the bar's rest the next notes are there, faintly, to come in on;
//  - WALKS=7, a tune carried for less long, goes faint and no further;
//  - the phone's back button does not take the walk for the fire's asking.
// About 45 s a run. OUT=<dir> writes a picture every 3 s. Usage: npm run build && npx vite preview &  node tools/heart-walk.mjs
import fs from 'node:fs';
import { launch, BASE_URL } from './browser.mjs';

const WALKS = Number(process.env.WALKS ?? 20);
const MOST = WALKS >= 14 ? 2 : 1;
const { OUT } = process.env;
if (OUT) fs.mkdirSync(OUT, { recursive: true });
const NOW = Date.parse('2027-01-07T16:00:00Z');
const t = NOW - 86_400_000;
const save = {
  'wb.journey.v1': { v: 1, day: '2027-01-06', t, phase: 'resting', s: 600, f: 0.9, coins: 50, delight: 5, instrument: 'lute', unlocked: ['lute'], visited: [], tunes: ['twinkle'], metres: 5000, earned: 700, encounters: 16, campfires: 8, journal: [], song: 'twinkle' },
  'wb.learn.v1': { v: 1, t, p: Object.fromEntries(Array.from({ length: 13 }, (_, step) => [step, [36, 36, 0]])), w: { twinkle: WALKS }, s: 'twinkle' },
};
const browser = await launch();
const page = await (await browser.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true })).newPage();
const bad = [];
page.on('pageerror', (e) => bad.push(e.message));
await page.clock.setFixedTime(new Date(NOW));
await page.addInitScript((records) => {
  if (!localStorage.length) for (const [k, v] of Object.entries(records)) localStorage.setItem(k, JSON.stringify(v));
}, save);
await page.goto(BASE_URL);
await page.waitForFunction(() => window.bard?.stage?.beats?.length, null, { timeout: 60000 });
await page.evaluate(() => {
  const st = window.bard.stage;
  const canvas = window.bard.app.renderer.domElement;
  // What the staff was asked to show, note by note.
  const seen = (window.__seen = []);
  const done = new Set();
  let n = 0;
  const tick = () => {
    if (st.tuneMode === 'walk') {
      const at = st.tuneNowMs();
      for (const b of st.beats) {
        if (b.rest || done.has(b.index)) continue;
        if (at < b.hitTimeMs - 5) break;
        done.add(b.index);
        n += 1;
        const rested = st.beats.some((r) => r.breath && r.index === b.index - 1);
        seen.push({ n, rested, level: st.ink?.level ?? 0, alpha: st.notes.headTarget });
        if (n !== 20) canvas.dispatchEvent(new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', bubbles: true }));
        break;
      }
    }
    setTimeout(tick, 5);
  };
  tick();
});
const from = Date.now();
let seen = [];
for (let i = 0; Date.now() - from < 60_000; i++) {
  if (OUT) await page.screenshot({ path: `${OUT}/${String(i * 3).padStart(2, '0')}s.png` });
  await page.waitForTimeout(3000);
  seen = await page.evaluate(() => window.__seen);
  const rest = seen.findIndex((x) => x.rested);
  if (rest > 0 && seen.length > rest + 6) break;
}
const back = await page.evaluate(() => { window.bard.stage.back(); return window.bard.stage.tuneMode; });
console.log(seen.map((x) => `${x.rested ? '| ' : ''}${x.level}`).join(' '));
const at = (n) => seen.find((x) => x.n === n)?.level;
const rest = seen.find((x) => x.rested);
const check = (ok, what) => ok || bad.push(what);
check(at(1) === 0, 'the tune does not set out written');
check(at(11) === MOST, `after ten notes the ink is at ${at(11)}, not ${MOST}`);
check(at(22) === MOST - 1, `a missed note leaves it at ${at(22)}`);
check(at(30) === MOST, `it has not gone again ten notes later: ${at(30)}`);
check(rest, 'no rest was reached');
check(!rest || rest.level === 1, `after the rest it is at ${rest?.level}`);
check(back === 'walk', `the back button made it ${back}`);
for (const what of bad) console.log(`BAD ${what}`);
console.log(bad.length ? 'FAIL' : 'ok');
await browser.close();
process.exit(bad.length ? 1 : 0);
