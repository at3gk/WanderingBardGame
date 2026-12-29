// Does every tune of the walk say its name, once? (M131, run 561) Opens as a newcomer
// and plays: the first tune's name must come after a few notes, not before. Then goes to each
// stop of the day after the busk and walks on from it: the tune that begins must be named, with
// its picture, as the staff comes back. A tune that is pinned must not be named again at the next stop.
// Usage: npm run build && npx vite preview &  node tools/tune-named.mjs
// The screens run side by side, about 45 s. VIEWPORT=360x740 for one, OUT=dir for pictures.
import fs from 'node:fs';
import { launch, BASE_URL } from './browser.mjs';

const OUT = process.env.OUT;
if (OUT) fs.mkdirSync(OUT, { recursive: true });
const browser = await launch();
let failed = false;

async function look(screen) {
  const [width, height] = screen.split('x').map(Number);
  const check = (ok, what) => {
    if (!ok) failed = true;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${screen} ${what}`);
  };
  const page = await (await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true })).newPage();
  page.on('pageerror', (e) => check(false, `page error: ${e.message}`));
  await page.clock.setFixedTime(new Date('2026-12-28T15:00:00Z'));
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage, null, { timeout: 60000 });
  await page.evaluate(() => {
    const st = window.bard.stage;
    const canvas = window.bard.app.renderer.domElement;
    window.__named = [];
    window.__play = true;
    const say = st.hud.sayTune.bind(st.hud);
    st.hud.sayTune = (id, ...rest) => {
      window.__named.push({ id, playing: st.playingId, hits: st.performance?.hits, over: st.hud.journalHoldLeft > 0 });
      return say(id, ...rest);
    };
    let tried = -1;
    let beats = null;
    setInterval(() => {
      if (!window.__play) return;
      if (st.beats !== beats) { beats = st.beats; tried = -1; }
      const from = st.performance?.noteIndex ?? 0;
      const beat = beats.find((b) => !b.rest && b.index >= from && b.index > tried);
      if (beat && st.tuneNowMs() >= beat.hitTimeMs - 10) {
        tried = beat.index;
        canvas.dispatchEvent(new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', bubbles: true }));
      }
    }, 8);
  });
  const named = () => page.evaluate(() => window.__named);
  const comes = (count, ms) => page.waitForFunction((n) => window.__named.length >= n, count, { timeout: ms }).then(() => true, () => false);
  const shot = async (name) => {
    if (!OUT) return;
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${OUT}/${screen}-${name}.png` });
  };

  await comes(1, 20000);
  const [first] = await named();
  check(first && first.id === first.playing && first.hits >= 5 && !first.over, `the first tune, once it is heard: ${JSON.stringify(first)}`);
  await shot('first');

  const stopOver = (n) => page.evaluate((n) => {
    const st = window.bard.stage;
    window.__play = false;
    st.closeWalkTune();
    const stop = st.road.stops.filter((x) => x.kind !== 'busk' && x.kind !== 'campfire')[n];
    if (!stop) return false;
    st.pose({ s: stop.s - 4 });
    st.closeWalkTune();
    window.__named.length = 0;
    st.currentStop = stop;
    st.setPhase('encounter');
    return true;
  }, n);
  const last = [first?.id];
  for (let n = 0; n < 2; n++) {
    if (!(await stopOver(n))) { check(false, 'no such stop'); continue; }
    await page.waitForTimeout(1500);
    check((await named()).length === 0, `stop ${n}: nothing named while somebody is met`);
    await page.evaluate(() => window.bard.stage.resume());
    const came = await comes(1, 8000);
    const [it] = await named();
    check(came && it.id === it.playing && it.id !== last.at(-1) && !it.over, `after stop ${n}: ${JSON.stringify(it)}`);
    last.push(it?.id);
    await shot(`after-${n}`);
  }
  // A tune of their own choosing does not say its name at every stop.
  await page.evaluate((id) => { const st = window.bard.stage; st.journey = { ...st.journey, songChoice: id }; }, last.at(-1));
  await stopOver(0);
  await page.waitForTimeout(500);
  await page.evaluate(() => window.bard.stage.resume());
  await page.waitForTimeout(6000);
  check((await named()).length === 0, 'a pinned tune is not named again');
  await page.close();
}

await Promise.all((process.env.VIEWPORT ?? '360x740,844x390').split(',').map(look));
await browser.close();
console.log(failed ? 'FAIL' : 'PASS');
process.exit(failed ? 1 : 0);
