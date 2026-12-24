// Does the road answer a line played, where the player can see it? (M26, run
// 448) Opens the game as a newcomer, plays every note as it reaches the
// barline, and checks that birds go up before 25 s, are inside the frame and
// clear of the staff, and call.
// Usage: npm run build && npx vite preview &  node tools/road-answer.mjs
// About 20 s a case, three cases. DAYLIST=2026-12-24,... VIEWPORT=390x844 for one
// screen. FROM=300 starts further along, NIGHT=1 by moonlight, FLIGHT=2 the third flight
// of a visit (the biggest, four birds). Pictures go to OUT (default /tmp/road-answer).
// Exits 1 on a failure.
import fs from 'node:fs';
import { launch, BASE_URL } from './browser.mjs';

const OUT = process.env.OUT ?? '/tmp/road-answer';
fs.mkdirSync(OUT, { recursive: true });
const days = (process.env.DAYLIST ?? '2026-12-24,2026-12-25,2026-12-26').split(',');
const screens = (process.env.VIEWPORT ?? '360x740,390x844,844x390').split(',');
const START = Number(process.env.FROM ?? 0);
const browser = await launch();
let failed = 0;
for (const [i, day] of days.entries()) {
  const [width, height] = screens[i % screens.length].split('x').map(Number);
  const ctx = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { failed++; console.log('PAGEERROR', e.message); });
  await page.clock.setFixedTime(new Date(`${day}T15:00:00Z`));
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage, null, { timeout: 30000 });
  await page.evaluate(([s, flights, night]) => {
    const st = window.bard.stage;
    st.roadAnswer.flights = flights;
    if (night) st.journey = { ...st.journey, legIndex: 1 };
    if (s > 0) st.pose({ s, dayFraction: s / st.road.lengthM });
    const canvas = window.bard.app.renderer.domElement;
    const flock = st.flock;
    const got = (window.__got = { flights: [], played: 0, calls: 0, path: [] });
    const scatter = flock.scatter.bind(flock);
    flock.scatter = (paths, away) => { got.flights.push({ birds: paths.length, atSec: +(st.tuneNowMs() / 1000).toFixed(1) }); scatter(paths, away); };
    const create = AudioContext.prototype.createOscillator;
    // The call is two blips sliding into one pitch; nothing else in the game lands twice on the same high note.
    const landed = {};
    AudioContext.prototype.createOscillator = function () {
      const osc = create.call(this);
      const ramp = osc.frequency.exponentialRampToValueAtTime.bind(osc.frequency);
      osc.frequency.exponentialRampToValueAtTime = (hz, at) => {
        if (hz > 1690 && hz < 3410) got.calls = Math.max(got.calls, (landed[hz] = (landed[hz] ?? 0) + 1));
        return ramp(hz, at);
      };
      return osc;
    };
    const done = new Set();
    const tick = () => {
      const now = st.tuneNowMs();
      for (const beat of st.beats) {
        if (beat.rest || done.has(beat.index) || beat.hitTimeMs > now + 20) continue;
        done.add(beat.index);
        if (now - beat.hitTimeMs > 450 && !st.wait.beat) continue;
        canvas.dispatchEvent(new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', bubbles: true }));
        got.played++;
      }
      const span = flock.mesh.geometry.attributes.position.array.length / flock.most / 3;
      const drawn = flock.mesh.visible ? flock.mesh.geometry.drawRange.count / span : 0;
      const p = flock.mesh.position.clone();
      const at = [];
      for (let b = 0; b < drawn; b++) {
        p.fromBufferAttribute(flock.mesh.geometry.attributes.position, b * span).project(st.rig.camera);
        at.push([+(p.x * 0.5 + 0.5).toFixed(2), +(0.5 - p.y * 0.5).toFixed(2)]);
      }
      if (at.length) got.path.push(at);
      setTimeout(tick, 25);
    };
    tick();
  }, [START, Number(process.env.FLIGHT ?? 0), process.env.NIGHT === '1']);
  const seen = await page.waitForFunction(() => window.__got.flights.length > 0, null, { timeout: 45000, polling: 30 }).then(() => true, () => false);
  if (seen) for (let n = 0; n < 6; n++) { await page.screenshot({ path: `${OUT}/${day}-${n}.png` }); await page.waitForTimeout(350); }
  const got = await page.evaluate(() => window.__got);
  const outside = got.path.flat().filter(([x, y]) => x < 0.02 || x > 0.98 || y < 0.02 || y > 0.62).length;
  const bad = [];
  if (!seen) bad.push('nothing answered');
  else {
    if (got.flights[0].atSec > 25) bad.push('the first answer came late');
    if (outside > got.path.flat().length * 0.1) bad.push(`out of the frame or over the staff ${outside} of ${got.path.flat().length} times`);
    if (got.calls < 2) bad.push('no call');
  }
  failed += bad.length;
  const some = got.path.filter((_, k) => k % Math.max(1, Math.floor(got.path.length / 7)) === 0);
  console.log(`${bad.length ? 'FAIL' : 'ok  '} ${day} ${width}x${height} ${JSON.stringify({ ...got, path: some })} ${bad.join('; ')}`);
  await ctx.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
