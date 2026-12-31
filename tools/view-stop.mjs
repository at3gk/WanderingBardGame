// The stop at a view (M24, run 446): does something answer, and is it in the
// picture? Walks the last metres to the view on a few days and screens, once
// only watching and once tapping, and checks that
//   - the whole line sounds, and a bird goes up for every note,
//   - every bird hangs inside the frame, clear of the staff, and his hands are clear of it too,
//   - the line stands on the staff, and its first note waits to be tapped (M142),
//   - a tap plays the next note, and the walk goes on by itself.
// Usage: npm run build && npx vite preview &  node tools/view-stop.mjs
// About 12 s a case, five by default, one for each thing a view can look at
// (each case is a leg further on; FIRES=2 is the third leg for every case). DAYLIST=2026-12-24,...
// VIEWPORT=390x844 for one screen. Pictures go to OUT (default /tmp/view-stop).
// TAPS=0 or 1 for every case.
// NIGHT=1 walks the same places by moonlight.
// Exits 1 on a failure.
import fs from 'node:fs';
import { launch, BASE_URL } from './browser.mjs';

const OUT = process.env.OUT ?? '/tmp/view-stop';
fs.mkdirSync(OUT, { recursive: true });
const days = (process.env.DAYLIST ?? '2026-12-24,2026-12-25,2026-12-26,2026-12-27,2026-12-28').split(',');
const screens = (process.env.VIEWPORT ?? '390x844,360x740,844x390').split(',');
const browser = await launch();
let failed = 0;
for (const [i, day] of days.entries()) {
  const [width, height] = screens[i % screens.length].split('x').map(Number);
  const taps = process.env.TAPS ? process.env.TAPS === '1' : i % 2 === 1;
  const ctx = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true });
  const fires = Number(process.env.FIRES ?? i);
  if (fires > 0) {
    await ctx.addInitScript(([day, fires]) => {
      if (localStorage.length) return;
      const t = Date.parse(`${day}T15:00:00Z`) - 86_400_000;
      localStorage.setItem('wb.journey.v1', JSON.stringify({ v: 1, day: new Date(t).toISOString().slice(0, 10), t, phase: 'resting', s: 600, f: 0.9, coins: 50, delight: 5, instrument: 'lute', unlocked: ['lute'], visited: [], tunes: ['mary'], metres: 630 * fires, earned: 90 * fires, encounters: 2 * fires, campfires: fires, journal: [] }));
    }, [day, fires]);
  }
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { failed++; console.log('PAGEERROR', e.message); });
  await page.clock.setFixedTime(new Date(`${day}T15:00:00Z`));
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage, null, { timeout: 30000 });
  await page.evaluate((night) => {
    const st = window.bard.stage;
    if (night) st.journey = { ...st.journey, legIndex: 1 };
    const view = st.road.stops.find((stop) => stop.kind === 'vista');
    st.pose({ s: view.s - 5, dayFraction: Number(view.s / st.road.lengthM) });
  }, process.env.NIGHT === '1');
  await page.waitForFunction(() => window.bard.stage.viewTune, null, { timeout: 20000, polling: 30 });
  const watch = page.evaluate(async (taps) => {
    const st = window.bard.stage;
    const canvas = window.bard.app.renderer.domElement;
    const tune = st.viewTune;
    const t0 = st.app.globals.uTime.value;
    let tapped = 0, answered = 0, birds = 0;
    const seen = [];
    let hands = 0, ringed = false, struck = 0;
    const strike = st.notes.strike.bind(st.notes);
    st.notes.strike = (...a) => { struck++; strike(...a); };
    st.hud.clearSay();
    let lastTap = 0;
    while (st.viewTune === tune) {
      const now = st.app.globals.uTime.value;
      if (taps && now - lastTap > 0.45 && tune.played < tune.notes.length) {
        lastTap = now;
        const was = tune.played;
        canvas.dispatchEvent(new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', bubbles: true }));
        tapped++;
        if (tune.played > was) answered++;
      }
      birds = Math.max(birds, st.flock.count);
      if (st.notes.group.visible && tune.played === 0 && st.notes.waitingIndex === 0) ringed = true;
      if (st.viewTune === tune && tune.played === tune.notes.length) {
        const p = st.subject.position.clone();
        p.y += 0.9;
        hands = +(0.5 - p.project(st.rig.camera).y * 0.5).toFixed(2);
      }
      if (st.viewTune === tune) {
        seen.length = 0;
        for (const b of st.flock.birds) {
          const p = b.to.clone().project(st.rig.camera);
          seen.push([+(p.x * 0.5 + 0.5).toFixed(2), +(0.5 - p.y * 0.5).toFixed(2)]);
        }
      }
      await new Promise((r) => setTimeout(r, 30));
    }
    return { notes: tune.notes.length, played: tune.played, birds, tapped, answered, sec: +(st.app.globals.uTime.value - t0).toFixed(1), walking: st.walking, hands, ringed, struck, staffAfter: st.standingStaff !== null, seen };
  }, taps);
  let done = false;
  watch.finally(() => { done = true; });
  for (let n = 0; !done && n < 8; n++) {
    await page.screenshot({ path: `${OUT}/${day}-${n}.png` });
    await page.waitForTimeout(1100);
  }
  const got = await watch;
  const outside = got.seen.filter(([x, y]) => x < 0.04 || x > 0.96 || y < 0.03 || y > 0.62);
  const bad = [];
  if (got.played !== got.notes || got.birds !== got.notes) bad.push('not every note sounded with a bird');
  if (outside.length) bad.push(`${outside.length} birds out of the frame`);
  if (got.hands > 0.64) bad.push('his hands are behind the staff');
  if (got.struck !== got.notes) bad.push('not every note was played on the staff');
  if (!taps && !got.ringed) bad.push('the first note never waited');
  if (got.staffAfter) bad.push('the line outlived the view');
  if (!got.walking) bad.push('did not walk on');
  if (taps && got.answered < got.tapped * 0.7) bad.push('taps went unanswered');
  if (got.sec > 16) bad.push('kept the walk waiting');
  failed += bad.length;
  console.log(`${bad.length ? 'FAIL' : 'ok  '} ${day} ${width}x${height} ${await page.evaluate(() => window.bard.stage.world.viewPlaces[0]?.kind ?? 'NOTHING')} ${taps ? 'tapping ' : 'watching'} ${JSON.stringify(got)} ${bad.join('; ')}`);
  await ctx.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
