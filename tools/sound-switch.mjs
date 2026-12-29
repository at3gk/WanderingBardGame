// The sound switch (ROADMAP M9): turn it off mid-tune and check that nothing
// but the volume changes, that it is remembered, and that it can be reached on
// every screen, and that the phone's sound is asked for only while it is on. Listens to the real mix through an analyser.
//
// Usage: npm run build && npx vite preview &  node tools/sound-switch.mjs
// VIEWPORT=390x844 (default). SHOTS=1 writes snd-<name>.png. Exits 1 on failure.
import { launch, BASE_URL } from './browser.mjs';

const [VW, VH] = (process.env.VIEWPORT ?? '390x844').split('x').map(Number);
const browser = await launch();
const failures = [];
const check = (ok, what) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`);
  if (!ok) failures.push(what);
};
try {
  const context = await browser.newContext({
    viewport: { width: VW, height: VH }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
  });
  const page = await context.newPage();
  page.on('pageerror', (e) => check(false, `page error: ${e.message}`));
  // Stands in for the Android shell, to count the ticks.
  await page.addInitScript(() => {
    window.__ticks = 0;
    window.BardTouch = { tick: () => window.__ticks++ };
    window.__turns = [];
    window.BardSound = { take: (on) => window.__turns.push(on) };
  });
  const open = async () => {
    await page.goto(BASE_URL);
    await page.waitForFunction(() => window.bard?.app.renderer.info.render.frame > 2, null, { timeout: 60000 });
  };
  const wait = (ms) => page.waitForTimeout(ms);
  const shot = async (name) => { if (process.env.SHOTS === '1') await page.screenshot({ path: `snd-${name}.png` }); };
  const read = () => page.evaluate(() => {
    const st = window.bard.stage;
    return { hits: st.performance?.hits ?? 0, s: st.journey.s, ticks: window.__ticks, ctx: st.ctx?.state };
  });
  const turns = async (want, what) => {
    const got = await page.evaluate(() => window.__turns.splice(0).join());
    check(got === want, `${what} (${got || 'never asked'})`);
  };
  const flip = async () => {
    const at = await page.evaluate(() => {
      const box = document.querySelector('[role="switch"]').getBoundingClientRect();
      const x = box.x + box.width / 2, y = box.y + box.height / 2;
      return { x, y, w: box.width, h: box.height, top: document.elementFromPoint(x, y)?.closest('[role]')?.getAttribute('aria-label') };
    });
    check(at.w >= 48 && at.h >= 48 && at.y > VH / 2 && at.top === 'Sound', `the switch is ${at.w}x${at.h}, low on the screen, with nothing over it (${at.top})`);
    await page.touchscreen.tap(at.x, at.y);
    await wait(250);
  };
  /** Play for a while and return the loudest thing heard. */
  const loudest = async (ms) => {
    await page.evaluate(() => {
      const st = window.bard.stage;
      if (!st.ctx || st.__ear) return;
      st.__ear = st.ctx.createAnalyser();
      st.__ear.fftSize = 32768;
      st.master.connect(st.__ear);
    });
    let peak = 0;
    for (const end = Date.now() + ms; Date.now() < end; ) {
      await page.touchscreen.tap(VW * 0.7, VH * 0.45);
      await wait(200);
      peak = Math.max(peak, await page.evaluate(() => {
        const ear = window.bard.stage.__ear;
        if (!ear) return 0;
        const wave = new Float32Array(4096);
        ear.getFloatTimeDomainData(wave);
        return wave.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
      }));
    }
    return peak;
  };

  await open();
  await page.touchscreen.tap(VW * 0.7, VH * 0.45);
  const loud = await loudest(4000);
  check(loud > 0.005, `sound on: heard (${loud.toFixed(4)})`);
  let a = await read();
  check(a.hits > 0 && a.ticks === a.hits, `one tick for each note hit (${a.ticks} for ${a.hits})`);
  await shot('on');
  await turns('true', 'asked once to be the one heard');
  await page.evaluate(() => window.bard.hush());
  await wait(300);
  check((await read()).ctx === 'suspended', "another app's turn: silent");
  await page.touchscreen.tap(VW * 0.7, VH * 0.45);
  await wait(600);
  check((await read()).ctx === 'running', 'a tap brings the sound back');
  await turns('false,true', 'given back, and asked for again by the tap');
  await wait(400);
  a = await read();

  await flip();
  const b = await read();
  await turns('false', 'sound off: other music may play');
  check(b.ticks === a.ticks, 'the switch is not taken for a note');
  await wait(800);
  const quiet = await loudest(4000);
  const c = await read();
  check(quiet < 1e-4, `sound off: silence (${quiet.toExponential(1)})`);
  check(c.hits > b.hits && c.s > b.s && c.ctx === 'running', `sound off: the walk goes on (${b.hits} -> ${c.hits} hits, ${(c.s - b.s).toFixed(1)} m)`);
  check(c.ticks > b.ticks, 'sound off: hits still tick');
  await shot('off');
  await turns('', 'sound off: taps do not stop other music');

  await open();
  await wait(1200);
  await shot('sign');
  await flip(); // on, under the road sign, as the very first tap
  check((await read()).ctx === 'running', 'turned on by the first tap of a visit');
  await flip(); // and off again
  await open();
  await wait(1200);
  await page.touchscreen.tap(VW * 0.7, VH * 0.3);
  await wait(900);
  const kept = await loudest(2000);
  check(kept < 1e-4, `opened again: still off (${kept.toExponential(1)})`);

  await page.evaluate(() => window.bard.stage.openFreePlay());
  await wait(700);
  await shot('practice');
  const under = await page.evaluate(() => {
    const box = document.querySelector('[role="switch"]').getBoundingClientRect();
    return box.right <= window.innerWidth * 0.2;
  });
  check(under, 'practice: the switch is off the staff');
  await flip();
  await page.evaluate(() => window.bard.stage.closeFreePlay());
  await flip();
  await flip();
  const again = await loudest(3000);
  check(again > 0.005, `turned on: heard again (${again.toFixed(4)})`);
  await page.evaluate(() => window.bard.pose({ phase: 'busking' }));
  await wait(700);
  await shot('busk');
  await flip();
} finally {
  await browser.close();
}
if (failures.length) { console.error(`\n${failures.length} problem(s)`); process.exit(1); }
console.log('\nThe sound switch turns off the sound and nothing else.');
