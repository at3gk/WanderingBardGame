// What happens when a busk ends? (run 436, M21.)
//
// The listeners used to vanish on the last note and leave 35 words over the
// next ones. This poses a busk, plays it out well, and checks on each phone
// screen that: the staff clears and the listeners stay, cheering, in the
// picture; a tap in the first moment (meant for the last note) does not cut
// it off; a later tap walks on; left alone it walks on by itself; the words
// are gone before a note moves; and the busk is saved as done straight away.
//
// Usage: npm run build && npx vite preview &  node tools/busk-end.mjs
// ONLY=small|phone|landscape runs one screen (~15 s each). SHOTS=1 writes
// busk-end-<screen>.png. S=<m> picks the spot (default 148.2).
import { launch, BASE_URL } from './browser.mjs';

const SCREENS = [
  ['small', 360, 740],
  ['phone', 390, 844],
  ['landscape', 844, 390],
].filter(([n]) => !process.env.ONLY || process.env.ONLY === n);
const S = Number(process.env.S ?? 148.2);
const SHOTS = process.env.SHOTS === '1';
const browser = await launch();
let failed = false;
const check = (screen, what, ok, saw = '') => {
  if (!ok) failed = true;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${screen}: ${what}${saw === '' ? '' : ` (${saw})`}`);
};

for (const [name, width, height] of SCREENS) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => check(name, 'no page error', false, e.message));
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage, null, { timeout: 60000 });
  await page.evaluate(() => {
    window.__tap = () =>
      window.bard.app.renderer.domElement.dispatchEvent(
        new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', bubbles: true }),
      );
    window.__tap();
    // Play out a busk that went well, `s` metres down the road.
    window.__end = (s) =>
      new Promise((done) => {
        const st = window.bard.stage;
        st.pose({ s, phase: 'busking' });
        setTimeout(() => {
          Object.assign(st.performance, { hits: 40, misses: 2, warmth: 0.9, peakWarmth: 0.9, coins: 5 });
          st.buskEndMs = 0;
          const wait = () => (st.performance ? setTimeout(wait, 5) : done());
          wait();
        }, 1500);
      });
  });
  const state = () =>
    page.evaluate(() => {
      const st = window.bard.stage;
      return {
        phase: st.journey.phase,
        words: st.hud.journalBox.style.opacity === '0' ? '' : st.hud.journalLine.textContent,
        staff: st.notes.group.visible,
        people: st.listenerSlots.filter((l) => l.person.group.visible).length,
        cheer: Math.max(0, ...st.listenerSlots.map((l) => l.person.cheerShown)),
        kept: JSON.parse(Object.entries(localStorage).find(([k]) => k.includes('journey'))?.[1] ?? '{}'),
      };
    });

  // Left alone. The early tap is in the same task as the ending.
  await page.evaluate((s) => window.__end(s).then(() => window.__tap()), S);
  let now = await state();
  check(name, 'an early tap does not cut the thanks off', now.phase === 'busking' && now.people >= 2, `${now.phase}, ${now.people} people`);
  check(name, 'the staff clears', !now.staff);
  check(name, 'the busk is saved as done', JSON.stringify(now.kept).includes('"busk"'));
  // Read before any picture is taken: a picture can take longer than the thanks.
  await page.waitForFunction(() => window.bard.stage.listenerSlots.some((l) => l.person.cheerShown > 0.4), null, { timeout: 5000 }).catch(() => undefined);
  now = await state();
  if (SHOTS) await page.screenshot({ path: `busk-end-${name}.png` });
  check(name, 'the listeners cheer', now.people >= 2 && now.cheer > 0.4, `cheer ${now.cheer.toFixed(2)}`);
  check(name, 'a few words', now.words !== '' && now.words.split(' ').length <= 8, now.words);
  await page.waitForFunction(() => window.bard.stage.journey.phase === 'walking', null, { timeout: 15000 }).catch(() => undefined);
  now = await state();
  check(name, 'then he walks on, and the words are gone', now.phase === 'walking' && now.words === '', now.words || now.phase);

  // Tapped once it has been seen.
  await page.evaluate((s) => window.__end(s), S);
  await page.waitForFunction(() => window.bard.stage.thanksGuardSec <= 0, null, { timeout: 15000 });
  const tapped = await page.evaluate(() => {
    window.__tap();
    return window.bard.stage.journey.phase;
  });
  check(name, 'a tap walks on', tapped === 'walking', tapped);
  await ctx.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
