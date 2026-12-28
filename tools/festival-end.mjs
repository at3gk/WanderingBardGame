// What comes after the festival (M96, run 526): the card of three pictures, each door
// on it, a tap on the road while it is up, and the sign on the next morning's road.
// Starts with the set all but over, so it takes under a minute. Look at the pictures.
//
// Fails if a door does not do what it says, if a drumming thumb presses one, if the
// bard is covered, or if the next morning does not hold out Book Two.
// Usage: npm run build && npx vite preview & OUT=<dir> node tools/festival-end.mjs
// AGAIN=1 is the second festival, by somebody who carries a tune from Book Two: two
// doors, no word of the book, and fire 27 starts the row of fires again.
// VIEWPORT=360x740. TEXT=1.5 works, as everywhere.
import fs from 'node:fs';
import { launch, BASE_URL } from './browser.mjs';

const OUT = process.env.OUT ?? '/tmp/festival-end';
fs.mkdirSync(OUT, { recursive: true });
const [width, height] = (process.env.VIEWPORT ?? '360x740').split('x').map(Number);
const NOW = Date.parse('2027-01-08T16:00:00Z');
const t = NOW - 3_600_000;
const save = {
  'wb.journey.v1': { v: 1, day: '2027-01-08', t, phase: 'resting', s: 600, f: 0.9, coins: 50, delight: 5, instrument: 'lute', unlocked: ['lute', 'reed-flute', 'hand-drum', 'harp', 'hurdy-gurdy', 'bells'], visited: [], tunes: ['mary'], metres: 8200, earned: 1080, encounters: 26, campfires: 13, journal: [], met: ['old-teacher', 'upstairs-window', 'night-post', 'late-baker'] },
  'wb.learn.v1': { v: 1, t, p: {}, w: { mary: 6, buns: 5, row: 4 } },
};
const AGAIN = Boolean(process.env.AGAIN);
if (AGAIN) {
  Object.assign(save['wb.journey.v1'], { campfires: 26, fests: 1, festAt: 13, heard: ['mary', 'buns', 'row'], known: ['mary', 'twinkle'], metres: 15800 });
  save['wb.learn.v1'].w['yankee-doodle'] = 1;
}
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, acceptDownloads: true });
await ctx.addInitScript((records) => {
  if (location.protocol.startsWith('http') && !localStorage.length) for (const [k, v] of Object.entries(records)) localStorage.setItem(k, JSON.stringify(v));
}, save);
const page = await ctx.newPage();
const failed = [];
const expect = (ok, what) => { if (!ok) failed.push(what); };
page.on('pageerror', (e) => failed.push(`page error: ${e.message}`));
await page.clock.setFixedTime(new Date(NOW));
const open = async () => {
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage, null, { timeout: 60000 });
};
let n = 0;
const shot = (what) => page.screenshot({ path: `${OUT}/${String(++n).padStart(2, '0')}-${what}.png` });
const cardUp = () => page.evaluate(() => window.bard.stage.hud.isChoiceUp);
const doors = () => page.evaluate(() => [...document.querySelectorAll('[data-card="choice"] [role="button"]')].map((d) => {
  const { left, top, width, height } = d.getBoundingClientRect();
  return { says: d.getAttribute('aria-label') ?? d.textContent, x: left + width / 2, y: top + height / 2, height };
}));
const press = async (says) => {
  const door = (await doors()).find((d) => d.says.startsWith(says));
  if (!door) return failed.push(`no door "${says}"`);
  await page.touchscreen.tap(door.x, door.y);
  await page.waitForTimeout(700);
};

await open();
await page.waitForFunction(() => window.bard.stage.hud.isPageOpen, null, { timeout: 30000, polling: 100 });
await page.waitForTimeout(1200);
await page.evaluate(() => {
  const st = window.bard.stage;
  st.startAudio();
  st.takeTheStage();
});
await page.waitForFunction(() => window.bard.stage.tuneMode === 'rehearsal', null, { timeout: 15000, polling: 50 });
await page.evaluate(() => {
  const st = window.bard.stage;
  st.buskCrowd.present = st.listenerSlots.length;
  for (const slot of st.listenerSlots) { slot.away = false; slot.shownRadius = slot.radius; }
  st.festivalPlayed = 2;
  st.festivalQueue.length = 1;
  st.rehearsalEndMs = 1;
});
// A thumb that goes on through the cheering, where "Walk on" is about to be: a door
// that has just come up is not pressed by it.
for (const from = Date.now(); !(await cardUp()) && Date.now() - from < 25_000; ) {
  await page.touchscreen.tap(width / 2, height - 112);
  await page.waitForTimeout(250);
}
const walkOnDoor = (await doors()).at(-1);
if (!walkOnDoor) throw new Error('no card came up after the cheering');
for (const from = Date.now(); Date.now() - from < 2000; ) {
  await page.touchscreen.tap(walkOnDoor.x, walkOnDoor.y);
  await page.waitForTimeout(170);
}
expect(await cardUp(), 'a drumming thumb pressed "Walk on"');
await page.waitForTimeout(2200);
await shot('card');
const card = await page.evaluate(() => {
  const st = window.bard.stage;
  const { left, top, right, bottom } = document.querySelector('[data-card="choice"]').getBoundingClientRect();
  const head = st.subject.position.clone();
  head.y += 1.0;
  head.project(st.camera);
  return { left, top, right, bottom, waist: { x: ((head.x + 1) / 2) * innerWidth, y: ((1 - head.y) / 2) * innerHeight } };
});
console.log('card', JSON.stringify(card), (await doors()).map((d) => `${d.says} ${Math.round(d.height)}px`).join(' | '));
expect(card.waist.y < card.top || card.waist.x < card.left || card.waist.x > card.right, 'the card covers the bard');
for (const d of await doors()) expect(d.height >= 48, `"${d.says}" is ${d.height}px tall`);

// The road can still be tapped, and answers.
const cheers = () => page.evaluate(() => window.bard.stage.cheerRestSec);
await page.touchscreen.tap(width / 2, height * 0.3);
await page.waitForTimeout(100);
expect((await cheers()) > 0 && (await cardUp()), 'a tap on the road raised no cheer, or put the card away');

await page.waitForTimeout(1500);
const download = page.waitForEvent('download', { timeout: 15000 }).catch(() => null);
await press('A postcard');
const file = await download;
if (file) await file.saveAs(`${OUT}/postcard.png`);
expect(file, 'no postcard was made');
expect(await cardUp(), 'the postcard put the card away');
await page.waitForTimeout(800);

if (!AGAIN) {
await press('A new songbook');
await shot('book-two-second-note');
await page.waitForTimeout(1500);
await shot('book-two');
await press('Hear F');
await press('Back');
await press('A new songbook');
await press('Open Book Two');
await shot('songbook');
const heading = await page.evaluate(() => document.querySelector('[role="dialog"]').getAttribute('aria-label'));
expect(/Book Two/.test(heading), `the book opened at "${heading}"`);
const told = await page.evaluate(() => window.bard.stage.journey.journal.filter((e) => /page of Book Two/.test(e.line)).length);
expect(told === 1, `Book Two is in the journal ${told} times`);
await page.evaluate(() => window.bard.stage.back());
await page.waitForTimeout(1200);
expect((await cardUp()) && (await doors()).length === 3, 'the three doors were not there after the book');
} else expect((await doors()).length === 2, 'a carried book is still offered as new');
await press('Walk on');
await page.waitForTimeout(1500);
const now = await page.evaluate(() => ({ phase: window.bard.stage.journey.phase, card: window.bard.stage.hud.isChoiceUp, festivals: window.bard.stage.journey.festivals }));
expect(now.phase === 'walking' && !now.card && now.festivals === (AGAIN ? 2 : 1), `"Walk on" did not: ${JSON.stringify(now)}`);
await shot('walked-on');

// The next morning. Closed first, or the old page would save itself as just left.
await page.goto('about:blank');
await page.clock.setFixedTime(new Date(NOW + 20 * 3_600_000));
await open();
await page.waitForTimeout(2500);
await shot('next-morning');
const sign = page.locator('[data-offer="book"]');
if (AGAIN) {
  expect((await sign.count()) === 0, 'the sign offers a book that is carried');
  await page.evaluate(() => {
    const st = window.bard.stage;
    st.journey = { ...st.journey, visited: st.road.stops.map((x) => x.id).slice(0, -1) };
    st.hud.putSignAway();
    st.pose({ s: st.road.lengthM - 3 });
    st.startAudio();
  });
  const until = Date.now() + 40_000;
  while (Date.now() < until && !(await page.evaluate(() => window.bard.stage.hud.isPageOpen))) {
    await page.touchscreen.tap(width / 2, height * 0.5);
    await page.waitForTimeout(400);
  }
  await page.waitForTimeout(2500);
  await shot('fire-27');
  const words = await page.evaluate(() => { const st = window.bard.stage; const { fires, festival } = st.composeTonightsPage(); return { fires, festival, at: st.journey.campfires }; });
  console.log('the next fire', JSON.stringify(words));
  expect(words.at === 27 && words.fires?.lit === 1 && /comes round again/.test(words.festival), 'the way to the next festival did not start');
} else if ((await sign.count()) !== 1) failed.push('the next morning says nothing of Book Two');
else {
  const box = await sign.boundingBox();
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(700);
  expect(await page.evaluate(() => window.bard.stage.hud.isMenuOpen), 'the sign did not open the book');
}
await browser.close();
for (const line of failed) console.log('FAIL', line);
console.log(failed.length ? 'FAILED' : 'ok');
process.exit(failed.length ? 1 : 0);
