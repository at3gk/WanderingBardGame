// Play by heart at the fire, by somebody who never opened the songbook (M99, run 529).
//
// Sits down at the fire as a wanderer with three roads of a tune behind them, takes the
// offer with a real touch and plays. Checks:
//  - nothing is offered before the letters have gone, nor to a tune heard on two roads;
//  - the button carries the tune's picture, 48 px high, beside the way on;
//  - the tune starts written and its first note waits, however long that takes;
//  - played in time the notes leave, and none is on the paper by the third line of four;
//  - four misses bring them back, and a few notes in time take them away again;
//  - the page is back by itself, with the line written on it and no second offer;
//  - left alone, or the back button: the page is back and nothing is written.
// SHOTS=<dir> writes pictures. ONLY=small|landscape. PLAY=steady|stumble|left|back. ~60 s, the plays side by side:
// it judges timing, so on a busy machine a play can fail. Ask that one again alone, PLAY=steady.
//
// Usage: npm run build && npx vite preview &  node tools/by-heart.mjs
import { launch, BASE_URL } from './browser.mjs';
const { SHOTS, ONLY, PLAY } = process.env;
const RUNS = [
  ['small', 360, 740, 'steady'],
  ['small', 360, 740, 'stumble'],
  ['small', 360, 740, 'left'],
  ['landscape', 844, 390, 'back'],
].filter(([name, , , play]) => (!ONLY || ONLY === name) && (!PLAY || PLAY === play));
const browser = await launch();

async function run([name, width, height, play]) {
  const ctx = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const bad = [];
  const check = (ok, what) => ok || bad.push(what);
  page.on('pageerror', (e) => bad.push(e.message));
  const shot = (what) => SHOTS && page.screenshot({ path: `${SHOTS}/heart-${name}-${play}-${what}.png` });
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage, null, { timeout: 60000 });
  await page.evaluate(() => {
    const st = window.bard.stage;
    st.journey = { ...st.journey, tunes: ['twinkle', 'mary'], known: ['twinkle', 'mary'], roads: { twinkle: 2, mary: 3 } };
    st.journey = { ...st.journey, fireLine: { song: 'mary', key: '2', progress: { index: 1, strays: 0, helped: false }, told: [], done: 'left' } };
    st.pose({ s: st.road.lengthM - 1 });
    st.posed = false;
  });
  const pageUp = () => page.waitForFunction(() => window.bard.stage.hud.isPageOpen && !window.bard.stage.hud.isPageArriving, null, { timeout: 60000, polling: 100 });
  await pageUp();
  check((await page.evaluate(() => window.bard.stage.hud.offered)) === null, 'offered before the letters had gone');
  await page.evaluate(() => {
    const st = window.bard.stage;
    for (let step = 0; step < 12; step++) st.scaffold.positions[step] = { strength: 500, peak: 500, band: 0, gained: 0, cap: 0 };
    st.openTonightsPage();
  });
  await page.waitForTimeout(1500);
  await shot('0-page');
  const box = await page.evaluate(() => {
    const { campOffer: o, campDoor: d } = window.bard.stage.hud;
    const [a, b] = [o, d].map((e) => e.getBoundingClientRect());
    return { x: a.left + a.width / 2, y: a.top + a.height / 2, h: a.height, apart: a.right <= b.left, picture: o.querySelector('[data-tunes]')?.dataset.tunes, spill: o.scrollWidth > o.clientWidth + 1 || o.scrollHeight > o.clientHeight + 1 };
  });
  check(box.picture === 'mary', `the button pictures ${box.picture}`);
  check(box.h >= 48 && box.apart && !box.spill, `the button: ${JSON.stringify(box)}`);
  await page.touchscreen.tap(box.x, box.y);
  await page.waitForFunction(() => window.bard.stage.tuneMode === 'rehearsal' && window.bard.stage.wait.heldMs > 400, null, { timeout: 20000, polling: 50 }).catch(() => bad.push('the first note does not wait'));
  await shot('1-waits');
  const now = () => page.evaluate(() => ({ level: window.bard.stage.ink?.level, fade: window.bard.stage.notes.headFade, hits: window.bard.stage.performance?.hits ?? null }));
  check((await now()).level === 0 && (await now()).fade === 1, 'the tune does not start written');

  // Nineteen of the twenty seconds it is given.
  if (play === 'left') await page.evaluate(() => { window.bard.stage.wait.held = 19_000; });
  if (play === 'back') await page.evaluate(() => window.bard.stage.back());
  if (play === 'steady' || play === 'stumble') {
    // A thumb on every note, but for notes 13 to 16 when it stumbles.
    await page.evaluate((stumble) => {
      const st = window.bard.stage;
      const canvas = window.bard.app.renderer.domElement;
      const levels = (window.__levels = []);
      const done = new Set();
      const tick = () => {
        if (!st.performance) return;
        const t = st.tuneNowMs();
        st.beats.filter((b) => !b.rest).forEach((beat, i) => {
          if (done.has(i) || t < beat.hitTimeMs - 15) return;
          done.add(i);
          levels.push(st.ink.level);
          if (stumble && i >= 12 && i < 16) return;
          canvas.dispatchEvent(new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', bubbles: true }));
        });
        setTimeout(tick, 8);
      };
      tick();
    }, play === 'stumble');
    await page.waitForFunction(() => window.__levels.length >= 7, null, { timeout: 60000, polling: 50 });
    await shot('2-faint');
    await page.waitForFunction(() => window.__levels.length >= 13, null, { timeout: 60000, polling: 50 });
    await shot('3-gone');
    if (play === 'steady') check((await now()).fade < 0.05, `the notes are still there: ${JSON.stringify(await now())}`);
    await page.waitForFunction(() => window.__levels.length >= 18, null, { timeout: 60000, polling: 50 });
    await shot('4-later');
    await page.waitForFunction(() => !window.bard.stage.performance, null, { timeout: 60000, polling: 50 });
    await page.waitForTimeout(600);
    await shot('5-said');
    const levels = await page.evaluate(() => window.__levels.join(''));
    console.log(`     ${name} ${play}: ink ${levels}`);
    if (play === 'steady') check(/^0+1+2+$/.test(levels), `ink went ${levels}`);
    else check(/^0+1+2+1*0+1+2*$/.test(levels), `ink went ${levels}`);
  }
  await pageUp().catch(() => bad.push('the page never came back'));
  await page.waitForTimeout(800);
  await shot('6-after');
  const end = await page.evaluate(() => ({ offer: window.bard.stage.hud.offered, lines: window.bard.stage.journey.journal.filter((j) => j.kind === 'rehearsal').map((j) => j.line), hearts: window.bard.stage.journey.hearts, performing: !!window.bard.stage.performance, page: window.bard.stage.hud.pageBox.textContent }));
  check(end.offer === null && !end.performing, 'asked twice');
  check(end.hearts.join() === 'mary', 'not remembered as asked');
  check(end.lines.length === (play === 'steady' || play === 'stumble' ? 1 : 0), `wrote ${end.lines}`);
  for (const line of end.lines) check(end.page.split(line).length === 2, 'the page does not say it once');
  if (play === 'steady') check(end.lines[0]?.includes('from memory'), end.lines[0]);
  await ctx.close();
  console.log(`${bad.length ? 'FAIL' : 'ok  '} ${name} ${play} ${end.lines}${bad.map((b) => `\n       ${b}`).join('')}`);
  return bad.length;
}
// Two at a time: more, and this software renderer is too slow to play in time on.
let failed = 0;
const queue = [...RUNS];
await Promise.all([0, 1].map(async () => {
  while (queue.length) failed += await run(queue.shift());
}));
await browser.close();
process.exit(failed ? 1 : 0);
