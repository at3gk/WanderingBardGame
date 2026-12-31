// Somebody coming the other way (M110, run 541): do they come into view far off, walk by,
// wave when the tune is played and only then, and stay clear of the bard?
//
// Usage: npm run build && npx vite preview &  node tools/passer-by.mjs
// About 30 s: two screens and all three people, once played to and once not. The game is stepped by
// hand. Pictures go to OUT (default /tmp/passer-by). Exits 1 on a failure.
import fs from 'node:fs';
import { launch, BASE_URL } from './browser.mjs';

const OUT = process.env.OUT ?? '/tmp/passer-by';
fs.mkdirSync(OUT, { recursive: true });
const browser = await launch();
const SCENES = [
  { screen: [360, 740], fires: 0, nth: 0, plays: true }, // the man
  { screen: [360, 740], fires: 0, nth: 1, plays: true }, // the child
  { screen: [844, 390], fires: 1, nth: 1, plays: true }, // the woman with a basket
  { screen: [360, 740], fires: 0, nth: 0, plays: false },
];
let failed = 0;
await Promise.all(SCENES.map(async ({ screen: [width, height], fires, nth, plays }, i) => {
  const ctx = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const bad = [];
  page.on('pageerror', (e) => bad.push(e.message));
  await page.clock.setFixedTime(new Date('2026-12-28T15:00:00Z'));
  await page.addInitScript(() => {
    // With no sound the tune runs on the game's clock, which can be stepped.
    delete window.AudioContext;
    delete window.webkitAudioContext;
    localStorage.setItem('wb.quality.v1', 'high');
  });
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage?.world?.waterReady, null, { timeout: 60000 });
  const start = await page.evaluate(({ fires, nth, plays }) => {
    const { app, stage: st } = window.bard;
    app.stop();
    let now = performance.now();
    performance.now = () => now;
    const due = [...st.passersDue];
    const from = due[nth];
    if (from === undefined) return { due };
    st.journey = { ...st.journey, campfires: fires };
    window.bard.pose({ s: from - 1, dayFraction: 0.55 });
    const played = new Set();
    window.go = (until) => {
      for (let k = 0; k < 60 * 60; k++) {
        now += 1000 / 60;
        app.frame(1 / 60, false);
        const next = st.beats.find((b) => !b.rest && !played.has(b.hitTimeMs) && Math.abs(b.hitTimeMs - st.tuneNowMs()) < 20);
        if (plays && next) {
          played.add(next.hitTimeMs);
          const event = new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', bubbles: true });
          Object.defineProperty(event, 'timeStamp', { value: now });
          app.renderer.domElement.dispatchEvent(event);
        }
        const forward = st.passer ? st.passer.s - st.journey.s : null;
        if (until === 'gone' ? forward === null : forward !== null && forward < until) break;
      }
      for (let k = 0; k < 4; k++) app.frame(k ? 1 / 240 : 0, true);
      if (!st.passer) return null;
      const { person, s } = st.passer;
      const p = person.group.position;
      const him = st.subject.position;
      const on = p.clone().project(st.rig.camera);
      return { forward: s - st.journey.s, cheer: person.cheerShown, apart: Math.hypot(p.x - him.x, p.z - him.z), x: ((on.x + 1) / 2) * innerWidth };
    };
    return { due };
  }, { fires, nth, plays });
  if (start.due[nth] === undefined) bad.push(`nobody is due (${start.due})`);
  else {
    const far = await page.evaluate(() => window.go(60));
    if (!far || far.x < 0 || far.x > width) bad.push('not seen far off');
    if (far?.cheer > 0) bad.push('waves from too far');
    const near = await page.evaluate(() => window.go(6));
    await page.screenshot({ path: `${OUT}/${i}-near.png` });
    if (!near || near.x < 0 || near.x > width) bad.push('not seen near by');
    if (plays && !(near?.cheer > 0.6)) bad.push('no wave for a tune');
    if (!plays && near?.cheer > 0) bad.push('waves at nothing');
    const beside = await page.evaluate(() => window.go(0));
    if (!(beside?.apart > 1.2)) bad.push(`walks into him (${beside?.apart})`);
    if (await page.evaluate(() => window.go('gone'))) bad.push('never gone');
  }
  console.log(`${bad.length ? 'FAIL' : 'ok  '} ${width}x${height} after ${fires} fires, ${nth + 1} of ${start.due.length}, ${plays ? 'played to' : 'in silence'} ${bad.join('; ')}`);
  failed += bad.length;
  await ctx.close();
}));
await browser.close();
process.exit(failed ? 1 : 0);
