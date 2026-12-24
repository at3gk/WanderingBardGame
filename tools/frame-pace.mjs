// frame-pace: how many frames the live game draws, and how even its steps are.
//
// Headless Chromium draws far too slowly to have a frame rate, so this feeds
// the real loop pretended screen refreshes and turns the GPU work off. What is
// real: App's loop, the stage's own word for how much the picture matters, and
// the songbook, the practice staff and the fire that change it. (Whether a
// phone can keep up is another matter; nothing here can say.)
//
// Usage: node frame-pace.mjs        about 30 s
import { launch, BASE_URL } from './browser.mjs';

const browser = await launch();
const problems = [];
const check = (ok, what) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`);
  if (!ok) problems.push(what);
};

for (const hz of [60, 90, 120]) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.on('pageerror', (e) => check(false, `uncaught: ${e.message}`));
  await page.addInitScript(() => {
    localStorage.setItem('wb.quality.v1', 'low');
    const real = window.requestAnimationFrame.bind(window);
    window.__asks = [];
    // Once taken over, callbacks wait here to be called by hand: the loop's,
    // and any the pages use to fade in.
    window.requestAnimationFrame = (f) => (window.__held ? window.__asks.push(f) : real(f));
  });
  await page.goto(BASE_URL, { waitUntil: 'load' });
  await page.waitForFunction(() => window.bard?.app?.framesDrawn > 2, null, { timeout: 60000 });
  await page.evaluate((hz) => {
    const { app, stage } = window.bard;
    app.stop();
    window.__held = true;
    app.start();
    app.lightFromSky = app.castShadows = () => {};
    app.finishing.render = () => {};
    let now = performance.now();
    let steps = 0;
    const update = stage.update.bind(stage);
    stage.update = (dt, t) => (steps++, update(dt, t));
    window.play = (seconds) => {
      const from = app.framesDrawn;
      const thought = [];
      const n = Math.round(seconds * hz);
      for (let i = 0; i < n; i++) {
        now += 1000 / hz;
        steps = 0;
        for (const ask of window.__asks.splice(0)) ask(now + Math.sin(i * 12.9898) * 0.4);
        if (steps) thought.push(steps);
      }
      const usual = Math.round((60 * seconds) / thought.length);
      return {
        looking: stage.looking,
        fps: Math.round((app.framesDrawn - from) / seconds),
        thinks: Math.round(thought.length / seconds),
        uneven: thought.filter((s) => s !== usual).length / thought.length,
      };
    };
  }, hz);
  const play = (s) => page.evaluate((s) => window.play(s), s);
  const say = (what, r, fps) =>
    check(Math.abs(r.fps - fps) <= 1, `${hz} Hz, ${what}: ${r.fps} frames a second (${r.looking}), ${Math.round(r.uneven * 100)}% uneven`);
  const walking = hz === 90 ? 45 : 60;

  await play(6);
  say('opened and left alone', await play(4), 30);
  await page.evaluate(() => window.bard.pose({ s: 100, dayFraction: 0.4, phase: 'walking' }));
  await play(1);
  const walk = await play(5);
  say('walking', walk, walking);
  if (hz !== 90) check(walk.uneven < 0.02, `${hz} Hz: the walk moves the same distance every frame`);
  await page.evaluate(() => window.bard.stage.openFreePlay());
  await play(4);
  const practice = await play(4);
  say('practice staff', practice, 1);
  check(practice.thinks >= 29, `${hz} Hz: the game still runs behind it (${practice.thinks} a second)`);
  await page.evaluate(() => window.bard.stage.closeFreePlay());
  await play(0.2);
  say('back on the road', await play(3), walking);
  await page.evaluate(() => window.bard.stage.setPhase('resting'));
  await play(4);
  say('at the fire', await play(4), 30);
  await page.close();
}
await browser.close();
if (problems.length) {
  console.error(`\n${problems.length} problem(s)`);
  process.exit(1);
}
