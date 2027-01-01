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
// PLAYED=1,3,5 instead plays a whole busk (~45 s, all at once) as somebody with that many
// fires behind them, on 360x740: is one listener named, did they do it, do they cheer most?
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

async function played(fires) {
  const name = `fire ${fires}`;
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => check(name, 'no page error', false, e.message));
  // A road whose own busk is not near S, or he would only walk on into that one (run 623).
  await page.clock.setFixedTime(new Date('2026-12-29T15:00:00Z'));
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage, null, { timeout: 60000 });
  await page.evaluate(({ s, fires }) => {
    const st = window.bard.stage;
    const tap = () => window.bard.app.renderer.domElement.dispatchEvent(new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', bubbles: true }));
    tap();
    st.pose({ s });
    st.journey = { ...st.journey, campfires: fires };
    st.pose({ s, phase: 'busking' });
    let last = -1;
    const play = () => {
      if (!st.performance) return;
      const beat = st.beats.find((b) => !b.rest && b.index > last && b.hitTimeMs > st.tuneNowMs() - 200);
      if (beat && beat.hitTimeMs - st.tuneNowMs() < 20) { last = beat.index; tap(); }
      setTimeout(play, 12);
    };
    play();
  }, { s: S, fires });
  await page.waitForFunction(() => !window.bard.stage.performance, null, { timeout: 120000, polling: 50 });
  // Eased in: the one named passes the rest within half a second.
  await page.waitForFunction(() => window.bard.stage.listenerSlots.some((l) => l.person.cheerShown > 0.7), null, { timeout: 5000 }).catch(() => undefined);
  const end = await page.evaluate(() => {
    const st = window.bard.stage;
    return {
      words: st.hud.journalLine.textContent,
      people: st.listenerSlots.map((l) => ({ kind: l.person.kind, part: l.part, joined: l.joinsMs > 0, cheer: l.person.cheerTarget })),
      journal: st.journey.journal.at(-1),
    };
  });
  if (SHOTS) await page.screenshot({ path: `busk-end-fire-${fires}.png` });
  const kind = { traveller: 'walker', 'old woman': 'elder', child: 'child', pedlar: 'pedlar' }[end.words.match(/^The (traveller|old woman|child|pedlar) /)?.[1]];
  const who = end.people.find((p) => p.kind === kind);
  check(name, 'somebody there is named', Boolean(who), end.words);
  check(name, 'they cheer most', end.people.every((p) => p === who || p.cheer < who?.cheer), end.people.map((p) => `${p.kind} ${p.part}${p.joined ? '' : ' (never)'} ${p.cheer}`).join(', '));
  check(name, 'the journal has the same words', end.journal?.line === end.words);
  await ctx.close();
}
if (process.env.PLAYED) await Promise.all(process.env.PLAYED.split(',').map((n) => played(Number(n))));

for (const [name, width, height] of process.env.PLAYED ? [] : SCREENS) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => check(name, 'no page error', false, e.message));
  // A road whose own busk is not near S, or he would only walk on into that one (run 623).
  await page.clock.setFixedTime(new Date('2026-12-29T15:00:00Z'));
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
  await page.waitForFunction(() => window.bard.stage.holdGuardSec <= 0, null, { timeout: 15000 });
  const tapped = await page.evaluate(() => {
    window.__tap();
    return window.bard.stage.journey.phase;
  });
  check(name, 'a tap walks on', tapped === 'walking', tapped);
  await ctx.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
