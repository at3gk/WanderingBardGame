// The store's pictures, taken from the real game (M19, run 457): every phone shot is
// the running game at a pinned day, with one line of words laid over the sky.
//
//   npm run build && npx vite preview &   node tools/store-shots.mjs
//
// SET=play (default) writes docs/store/pictures/: five upright, three sideways and
// the feature graphic. SET=iphone and SET=ipad take the upright five at Apple's sizes.
// ONLY=walk,fire takes some. OUT=<folder> writes elsewhere. DAY=2027-01-04 walks
// another day's road; DRAFT=1 draws at a third of the size, to look for a better one.
// Install fonts-noto-core first: without Android's serif the words come out in whatever
// the machine has. About 90 s for the set, less if ONLY splits it between two runs.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { launch, BASE_URL } from './browser.mjs';

const SET = process.env.SET ?? 'play';
const DAY = process.env.DAY;
const DRAFT = process.env.DRAFT === '1';
const OUT = process.env.OUT ?? (SET === 'play' ? 'docs/store/pictures' : `store-${SET}`);
const only = process.env.ONLY?.split(',');
mkdirSync(OUT, { recursive: true });

// CSS size, and how many real pixels each of those is.
const SIZES = {
  play: [405, 720, 1080 / 405],
  iphone: [440, 956, 3], // 1320x2868, the 6.9 inch screen
  ipad: [1032, 1376, 2], // 2064x2752, the 13 inch screen
};
const WIDE = [960, 540, 2]; // 1920x1080
const BANNER = [1024, 500, 1];

// Each shot has the day whose road and light suit it. The view goes without words:
// they would sit on the birds, which are the picture. `hour` is the day's fraction.
const SHOTS = [
  { name: '1-walk', day: '2026-12-28', words: 'Tap as each note reaches the line', pose: { s: 90 }, wait: 2500 },
  { name: '2-busk', day: '2026-12-28', words: 'Play for whoever stops to listen', pose: { stop: 'busk', hour: 0.15 }, wait: 1500 },
  { name: '3-view', day: '2027-01-08', words: '', pose: { stop: 'vista' }, wait: 0 },
  { name: '4-fire', day: '2026-12-28', words: '', pose: { camp: true }, wait: 3500 },
  { name: '5-find', day: '2026-12-28', words: '', pose: { camp: true, line: true }, wait: 1500 },
];
const jobs = SHOTS.map((shot) => ({ ...shot, size: SIZES[SET] }));
if (SET === 'play') {
  for (const n of [0, 1, 2]) jobs.push({ ...SHOTS[n], name: `wide-${SHOTS[n].name}`, size: WIDE });
  jobs.push({ name: 'feature', title: 'Wandering Bard', day: '2026-12-28', pose: { s: 90 }, wait: 2500, size: BANNER });
}

const browser = await launch();
let failed = 0;
for (const job of jobs.filter((j) => !only || only.some((o) => j.name.includes(o)))) {
  const [width, height, scale] = job.size;
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: DRAFT ? 1 : scale, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  page.on('pageerror', (e) => { failed++; console.log('PAGEERROR', e.message); });
  await page.addInitScript(() => localStorage.setItem('wb.quality.v1', 'high'));
  await page.clock.setFixedTime(new Date(`${DAY ?? job.day}T15:00:00Z`));
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage, null, { timeout: 60000 });
  await page.evaluate((pose) => {
    const st = window.bard.stage;
    if (pose.camp) {
      st.journey = { ...st.journey, tunes: ['twinkle', 'mary'], coins: 14, totalCoins: 14 };
      st.hud.setCoins(14);
      st.pose({ s: st.road.lengthM - 1 });
      return;
    }
    const stop = st.road.stops.find((x) => x.kind === pose.stop);
    const s = stop?.s ?? pose.s;
    const dayFraction = pose.hour ?? s / st.road.lengthM;
    if (pose.stop === 'busk') st.pose({ s, dayFraction, phase: 'busking' });
    else st.pose({ s: s - (pose.stop ? 1 : 0), dayFraction });
  }, job.pose);
  if (job.pose.stop === 'vista') {
    await page.waitForFunction(() => (window.bard.stage.viewTune?.played ?? 0) >= 5, null, { timeout: 40000, polling: 50 });
  }
  if (job.pose.camp) {
    await page.waitForFunction(() => window.bard.stage.hud.isPageOpen && !window.bard.stage.hud.isPageArriving, null, { timeout: 60000, polling: 100 });
  }
  if (job.pose.line) {
    const at = await page.evaluate(() => {
      const b = window.bard.stage.hud.campOffer.getBoundingClientRect();
      return [b.left + b.width / 2, b.top + b.height / 2];
    });
    await page.touchscreen.tap(...at);
    await page.waitForFunction(() => window.bard.stage.lineScreen, null, { timeout: 10000 });
  }
  await page.waitForTimeout(job.wait);
  await page.evaluate(({ words, title, tall }) => {
    const st = window.bard.stage;
    // The game's own line of talk gives its place to ours.
    st.hud.journalBox.style.visibility = 'hidden';
    const say = words || title;
    if (!say) return;
    if (title) {
      for (const box of ['root', 'soundBox']) st.hud[box].style.visibility = 'hidden';
      st.notes.group.visible = false;
    }
    const box = document.createElement('div');
    box.textContent = say;
    const vw = innerWidth / 100;
    box.style.cssText = `position:fixed;inset:0 0 auto 0;z-index:99;text-align:center;text-wrap:balance;color:#fbe9c6;
      font:600 ${title ? 84 : tall ? 7.6 * vw : 3.6 * vw}px/1.15 'Iowan Old Style','Palatino Linotype',Palatino,'Book Antiqua',Georgia,'Noto Serif',serif;
      padding:${tall ? 7 * vw : 2.6 * vw}px ${tall ? 8 * vw : 0}px ${tall ? 14 * vw : 7 * vw}px;
      text-shadow:0 2px 12px #1a1621;background:linear-gradient(#1a1621d0,#1a162190 55%,#1a162100)`;
    document.body.append(box);
  }, { words: job.words, title: job.title, tall: height > width });
  await page.waitForTimeout(400);
  const file = `${job.name}.jpg`;
  await page.screenshot({ path: join(OUT, file), type: 'jpeg', quality: 90 });
  console.log(`${file}  ${Math.round(width * (DRAFT ? 1 : scale))}x${Math.round(height * (DRAFT ? 1 : scale))}`);
  await context.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
