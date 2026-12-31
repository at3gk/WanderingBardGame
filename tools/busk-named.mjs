// Is the busk's banner clear while its tune is named (M192, run 611)?
//
// Walks the last metres to the first busk on each screen, with a short name and the longest,
// and an empty purse and a full one. Once the camera has turned (1 s: on a 320 px phone, or with big
// words, the banner swings past under the paper before that) and till the name has gone, its
// paper may not lie on the banner's cloth or the lamp, nor on a purse that can be seen, nor
// leave the screen; and the purse must be back once it has gone.
//
// Usage: npm run build && npx vite preview &  node tools/busk-named.mjs
// About 45 s. TEXT=1.5 for big words. VIEWPORT=360x740 for one. SHOTS=<dir> writes pictures.
import { launch, BASE_URL } from './browser.mjs';

const SHOTS = process.env.SHOTS;
const screens = (process.env.VIEWPORT ?? '320x568,360x740,390x844,844x390,667x375,800x1100').split(',');
const browser = await launch();
let failed = false;

async function go(screen, song) {
  const [width, height] = screen.split('x').map(Number);
  const context = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.clock.setFixedTime(new Date('2026-12-28T15:00:00Z'));
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage, null, { timeout: 60000 });
  await page.evaluate((song) => {
    const st = window.bard.stage;
    st.hud.putSignAway?.();
    if (song) st.journey = { ...st.journey, songChoice: song, coins: 86 };
    st.pose({ s: st.road.stops.find((x) => x.kind === 'busk').s - 5 });
    const seen = (window.__seen = { frames: 0, on: {}, name: '', sec: 0, purse: 0 });
    let from = null;
    const tick = () => {
      requestAnimationFrame(tick);
      // Nobody is tapping, and he would stop for want of a tune.
      if (st.tuneMode === 'walk' && st.performance) st.performance.meter = 1;
      if (st.journey.phase !== 'busking') return;
      from ??= performance.now();
      seen.sec = (performance.now() - from) / 1000;
      const { hud, camera, scene } = st;
      seen.purse = Number(getComputedStyle(hud.coinsBox).opacity);
      seen.up = Number(getComputedStyle(hud.journalBox).opacity) > 0.05;
      if (!seen.up) return;
      seen.name = hud.journalLine.textContent;
      const own = [];
      scene.traverseVisible((o) => { if (o.name === 'stop-busk') own.push(o); });
      const far = (o) => o.position.distanceTo(st.bardPosition);
      const pitch = own.sort((a, b) => far(a) - far(b))[0];
      if (!pitch) return;
      camera.updateMatrixWorld(true);
      const box = (x0, x1, y0, y1) => {
        const c = [[x0, y0], [x0, y1], [x1, y0], [x1, y1]].map(([x, y]) => {
          const v = pitch.localToWorld(st.bardPosition.clone().set(x, y, 0)).project(camera);
          return [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight];
        });
        const xs = c.map((p) => p[0]);
        const ys = c.map((p) => p[1]);
        return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
      };
      const paper = hud.lineSlip.getBoundingClientRect();
      const meets = (b) => paper.left < b.right && paper.right > b.left && paper.top < b.bottom && paper.bottom > b.top;
      seen.frames++;
      seen.paper = [paper.left, paper.top, paper.right, paper.bottom].map(Math.round);
      const no = (what) => { (seen.on[what] ??= [seen.sec.toFixed(1)])[1] = seen.sec.toFixed(1); };
      if (seen.sec > 1 && meets(box(-1.13, -0.07, 2.4, 5))) no('the cloth');
      if (seen.sec > 1 && meets(box(0.42, 0.94, 4.05, 4.65))) no('the lamp');
      // The two cross as one fades out and the other in.
      if (seen.purse > 0.3 && Number(getComputedStyle(hud.journalBox).opacity) > 0.7 && seen.sec > 1 && meets(hud.coinsTag.getBoundingClientRect())) no('the purse');
      if (paper.left < 0 || paper.top < 0 || paper.right > innerWidth) no('the edge');
    };
    tick();
  }, song);
  await page.waitForFunction(() => window.__seen.sec > 1.5, null, { timeout: 60000 });
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${screen}-${song ? 'long' : 'short'}.png` });
  await page.waitForFunction(() => window.__seen.sec > 3 && !window.__seen.up, null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  const { frames, on, name, paper, purse } = await page.evaluate(() => window.__seen);
  const bad = Object.entries(on).map(([what, sec]) => `on ${what} ${sec.join(' to ')} s`);
  if (frames < 5) bad.push(`seen in ${frames} frames only`);
  if (song && purse < 0.3) bad.push('the purse did not come back');
  if (bad.length) failed = true;
  console.log(`${bad.length ? 'FAIL' : 'ok  '} ${screen} "${name}": ${bad.join(', ') || 'clear'}; paper ${paper}`);
  await context.close();
}

const jobs = screens.flatMap((screen) => [null, 'mulberry'].map((song) => () => go(screen, song)));
await Promise.all([0, 1, 2].map(async () => { for (let job; (job = jobs.shift()); ) await job(); }));
await browser.close();
console.log(failed ? 'FAIL' : 'PASS');
process.exit(failed ? 1 : 0);
