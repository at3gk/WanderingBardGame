// The store pictures: the game itself, posed and played, at the stores' sizes.
//
// Every screenshot is the real build with nothing painted over it: no captions,
// no frames. The loop is stopped and the game stepped by hand, with a thumb
// that plays every note on time, so a slow software-drawn frame can't make a
// miss and two runs give the same picture.
//
// Usage: npm run build && npx vite preview &  node tools/store-shots.mjs
// SET=play|play-wide|iphone|ipad|feature (default all; one at a time is easier to
// watch). JOBS=3 scenes are drawn side by side; the ipad's always one at a time (15 min). ONLY=walk,busk picks scenes. OUT=dir (default docs/store/pictures).
// DRAFT=1 draws at a third of the size, for looking.
// Exits 1 if a picture is blank, the wrong size, or a note was missed.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, BASE_URL } from './browser.mjs';
import { markSvg } from './mark.mjs';

const OUT = process.env.OUT ?? 'docs/store/pictures';
const DRAFT = process.env.DRAFT === '1';
const ONLY = process.env.ONLY?.split(',');

/** [css width, css height, scale]: what the store asks for, at a phone's own size. */
const SETS = {
  play: [360, 640, 3], // 1080x1920
  'play-wide': [960, 540, 2], // 1920x1080
  iphone: [440, 956, 3], // 1320x2868, the 6.9 inch phone
  ipad: [1032, 1376, 2], // 2064x2752, the 13 inch tablet
};

/**
 * In the order a shopper sees them: what you do, who it is for, what comes of
 * it. `at` runs in the page with the helpers below as `t`.
 */
const SCENES = [
  { name: '1-walk', day: '2026-12-26', wide: true, at: (t) => { t.pose({ s: 40 }); t.play(12); } },
  { name: '2-busk', day: '2026-12-25', wide: true, at: (t) => { t.pose({ s: t.stop('busk').s, dayFraction: 0.62, phase: 'busking' }); t.play(14); } },
  { name: '3-view', day: '2026-12-26', wide: true, at: (t) => { t.pose({ s: t.stop('vista').s - 4 }); t.until(() => t.st.viewTune?.played >= t.st.viewTune?.notes.length - 3); t.step(0.25); } },
  { name: '4-meeting', day: '2026-12-26', at: (t) => { t.meet(); t.step(2.6); } },
  { name: '5-fire', day: '2026-12-24', at: (t) => { t.dayBehind(); t.pose({ s: t.st.road.lengthM - 3 }); t.until(() => t.st.hud.isPageOpen); t.step(4); } },
  { name: '6-line', day: '2026-12-24', at: (t) => { t.dayBehind(); t.pose({ s: t.st.road.lengthM - 3 }); t.until(() => t.st.hud.isPageOpen); t.step(4); t.findLine(4); } },
  // Coming up to the bridge: the letter has gone from E, and D still has its own. Look again if the day's tune changes.
  { name: '7-letters', day: '2026-12-29', wide: true, at: (t) => { t.know([2]); t.pose({ s: t.st.world.bridgeS - 22, dayFraction: 0.45, phase: 'busking' }); t.pose({ phase: 'walking' }); t.play(3); } },
  { name: '8-songbook', day: '2026-12-26', at: (t) => { t.pose({ s: 70 }); t.play(2); t.st.hud.openBook(); t.step(1); } },
];

/** Runs in the page before the game does. */
function before() {
  // With no sound the tune runs on the game's clock, which can be stepped.
  delete window.AudioContext;
  delete window.webkitAudioContext;
  localStorage.setItem('wb.quality.v1', 'high');
}

/** Runs in the page: takes the loop away and leaves `window.t`. */
function helpers() {
  const { app, stage: st } = window.bard;
  app.stop();
  const DT = 1 / 60;
  // The sparks and the page's guards read the wall clock: it steps too.
  let now = performance.now();
  performance.now = () => now;
  const frame = (dt = DT, draw = false) => { now += dt * 1000; app.frame(dt, draw); };
  const press = (on) => {
    const event = new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', bubbles: true });
    Object.defineProperty(event, 'timeStamp', { value: now });
    on.dispatchEvent(event);
  };
  const t = {
    st,
    frame,
    pose: (o) => window.bard.pose(o),
    stop: (kind) => st.road.stops.find((s) => s.kind === kind),
    step: (sec) => { for (let i = 0; i < sec * 60; i++) frame(); },
    until: (done, sec = 60) => {
      for (let i = 0; i < sec * 60; i++) { if (done()) return; frame(); }
      throw new Error('it never happened');
    },
    /** Play every note as it reaches the line, and stop just after one. */
    play: (sec) => {
      const played = new Set();
      let since = 0;
      for (let i = 0; i < (sec + 6) * 60; i++) {
        frame();
        since++;
        const due = st.beats.find((b) => !b.rest && !played.has(b.hitTimeMs) && Math.abs(b.hitTimeMs - st.tuneNowMs()) < 20);
        if (due) { played.add(due.hitTimeMs); press(app.renderer.domElement); since = 0; }
        if (i > sec * 60 && played.size && since === 6) break;
      }
      window.__missed = st.performance?.misses ?? 0;
      window.__hits = st.performance?.hits ?? 0;
    },
    /** Someone on the road with a gift, as tools/meeting-gift.mjs finds one. */
    meet: () => {
      const stop = t.stop('encounter');
      t.pose({ s: stop.s - 0.5, dayFraction: 0.6 });
      const was = { ...st.journey, met: [] };
      for (let seed = 1; seed < 4000; seed++) {
        st.journey = was;
        st.currentStop = { ...stop, seed };
        st.setPhase('encounter');
        if (st.hud.giftBox && st.shown.length) return;
        st.setPhase('walking');
      }
      throw new Error('nobody had a gift');
    },
    /** A third day out, with a day's walk to read back. */
    dayBehind: () => {
      const said = [['busk', 'The square filled up. Somebody danced.'], ['memento', 'A cat decides. You come away with a tuft of grey fur.']];
      st.journey = {
        ...st.journey, coins: 31, campfires: 2, unlockedInstruments: ['lute', 'reed-flute', 'hand-drum'], tunes: ['twinkle', 'mary'],
        journal: said.map(([kind, line], i) => ({ s: i, dayFraction: 0.4 + i * 0.2, kind, line })),
      };
      st.refreshCase();
      st.hud.setCoins(31);
    },
    /** Places on the staff whose letters have already faded. */
    know: (steps) => {
      for (const step of steps) st.scaffold.positions[step] = { strength: 40, peak: 40, band: 0, gained: 0, cap: 12, found: 1 };
    },
    findLine: (places) => {
      press(st.hud.campOffer);
      t.step(0.5);
      if (!st.lineScreen) throw new Error('the line did not open');
      window.__places = places;
    },
  };
  window.t = t;
}

const jpeg = { type: 'jpeg', quality: 88, timeout: 120000 };
const browser = await launch();
let failed = 0;
const fail = (what) => { failed++; console.log(`FAIL ${what}`); };

async function open(day, [width, height, scale]) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: DRAFT ? 1 : scale, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => fail(`page error: ${e.message}`));
  await page.clock.setFixedTime(new Date(`${day}T15:00:00Z`));
  await page.addInitScript(before);
  await page.goto(BASE_URL);
  // The road opens plain and dry (run 478): wait for its water and its finish,
  // or the picture is of the first half second.
  await page.waitForFunction(() => window.bard?.stage?.world?.waterReady, null, { timeout: 240000 });
  await page.evaluate(helpers);
  return page;
}

/** Let the page's own fades finish, then draw: a few frames, for the smoothing. */
async function settle(page) {
  await page.waitForTimeout(700);
  await page.evaluate(() => { for (let i = 0; i < 6; i++) window.t.frame(i ? 1 / 240 : 0, true); });
}

function sizeOf(jpg) {
  for (let i = 2; i < jpg.length; i += 2 + jpg.readUInt16BE(i + 2)) {
    const marker = jpg[i + 1];
    if (marker >= 0xc0 && marker <= 0xc2) return [jpg.readUInt16BE(i + 7), jpg.readUInt16BE(i + 5)];
  }
  return [0, 0];
}

function keep(file, jpg, want) {
  const got = sizeOf(jpg);
  // A blank picture packs down to almost nothing.
  if (jpg.length < want[0] * want[1] * 0.015) fail(`${file} looks blank (${jpg.length} bytes)`);
  if (got.join() !== want.join()) fail(`${file} is ${got.join('x')}, not ${want.join('x')}`);
  writeFileSync(`${OUT}/${file}`, jpg);
  console.log(`ok   ${file} ${got.join('x')} ${Math.round(jpg.length / 1024)} KB`);
}

async function draw(set, size, scene) {
  let page;
  try {
    page = await open(scene.day, size);
    await page.evaluate(`(${scene.at})(window.t)`);
    const places = await page.evaluate(() => window.__places ?? 0);
    for (let i = 0; i < places; i++) {
      const y = await page.evaluate((n) => {
        const { staff, opts, root } = window.bard.stage.lineScreen;
        const larger = root.getBoundingClientRect().height / root.clientHeight;
        return (staff.bottomY - (opts.line[n].step + 1) * staff.stepGap) * larger;
      }, i);
      await page.touchscreen.tap(size[0] / 2, y);
      await page.waitForTimeout(150);
    }
    await settle(page);
    const { missed, hits } = await page.evaluate(() => ({ missed: window.__missed ?? 0, hits: window.__hits ?? null }));
    if (missed || hits === 0) fail(`${scene.name}: ${hits} notes hit, ${missed} missed`);
    const scale = DRAFT ? 1 : size[2];
    keep(`${set}/${scene.name}.jpg`, await page.screenshot(jpeg), [size[0] * scale, size[1] * scale]);
  } catch (error) {
    fail(`${set}/${scene.name}: ${error.message}`);
  }
  await page?.context().close();
}

for (const [set, size] of Object.entries(SETS)) {
  if (process.env.SET && process.env.SET !== set) continue;
  mkdirSync(`${OUT}/${set}`, { recursive: true });
  const jobs = [];
  for (const scene of SCENES) {
    if (ONLY && !ONLY.some((o) => scene.name.includes(o))) continue;
    if (set === 'play-wide' && !scene.wide) continue;
    jobs.push(scene);
  }
  // Pages this large, side by side, starve each other until none has loaded.
  const atOnce = set === 'ipad' ? 1 : Number(process.env.JOBS ?? 3);
  await Promise.all(Array.from({ length: atOnce }, async () => {
    while (jobs.length) await draw(set, size, jobs.shift());
  }));
}

// Play's banner: the road in flower with the game's own words and buttons away, the
// mark and the name in the sky.
if (!process.env.SET || process.env.SET === 'feature') {
  mkdirSync(OUT, { recursive: true });
  const page = await open('2026-12-24', [1024, 500, 1]);
  await page.evaluate(() => { window.t.pose({ s: 120 }); window.t.play(12); });
  await settle(page);
  await page.evaluate((mark) => {
    for (const el of document.querySelectorAll('#game > *:not(canvas)')) el.style.display = 'none';
    const name = document.createElement('div');
    name.style.cssText = 'position:fixed;left:44px;top:34px;display:flex;align-items:center;gap:18px;color:#fff4dd;font:600 62px/1 Georgia,"Liberation Serif",serif;text-shadow:0 2px 14px rgba(43,20,40,.75),0 1px 3px rgba(43,20,40,.6)';
    name.innerHTML = `<div style="width:120px;height:120px">${mark}</div><span>Wandering Bard</span>`;
    document.body.append(name);
  }, markSvg({ sky: false }));
  keep('feature-graphic.jpg', await page.screenshot({ ...jpeg, quality: 92 }), [1024, 500]);
}

await browser.close();
process.exit(failed ? 1 : 0);
