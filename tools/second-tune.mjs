// Does the walk up to the first busk go over to a second tune, in time and
// with one bar's breath between them? (M113, run 543; the breath M143, run 572) Plays the first stretch as a newcomer, every
// note as it reaches the barline, until the busk has begun.
//
// Usage: npm run build && npx vite preview &  node tools/second-tune.mjs
// About 2 min; the screens run side by side. VIEWPORT=390x844 for one, DATE= for
// another road. Pictures of the change go to OUT (default /tmp/second-tune).
// Exits 1 on a failure.
import fs from 'node:fs';
import { launch, BASE_URL } from './browser.mjs';

const OUT = process.env.OUT ?? '/tmp/second-tune';
fs.mkdirSync(OUT, { recursive: true });
const DATE = process.env.DATE ?? '2026-12-28';
const browser = await launch();
let failed = false;

async function look(screen) {
  const [width, height] = screen.split('x').map(Number);
  const check = (what, ok, saw = '') => {
    if (!ok) failed = true;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${screen} ${what}${saw === '' ? '' : ` (${saw})`}`);
  };
  const page = await (await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true })).newPage();
  page.on('pageerror', (e) => check('no page error', false, e.message));
  await page.clock.setFixedTime(new Date(`${DATE}T15:00:00Z`));
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage, null, { timeout: 60000 });
  await page.evaluate(() => {
    const st = window.bard.stage;
    const canvas = window.bard.app.renderer.domElement;
    const tap = () => canvas.dispatchEvent(new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', bubbles: true }));
    const got = (window.__got = { tunes: [], seam: null, busk: null, soonest: Infinity });
    let tried = -1;
    let beats = null;
    setInterval(() => {
      if (st.beats !== beats) { beats = st.beats; tried = -1; }
      const now = st.tuneNowMs();
      const from = st.performance?.noteIndex ?? 0;
      const beat = beats.find((b) => !b.rest && b.index >= from && b.index > tried);
      if (beat && now >= beat.hitTimeMs - 10) { tried = beat.index; tap(); }
      if (st.tuneMode === 'walk' && got.tunes.at(-1)?.id !== st.playingId) {
        got.tunes.push({ id: st.playingId, atSec: +(now / 1000).toFixed(1), said: st.hud.journalLine.textContent, fromIndex: st.walkTune.fromIndex, leads: st.tuneLeads.length === st.beats.length });
      }
      const next = st.walkTune?.next;
      if (next && from >= next.fromIndex - st.walkTune.breath.length && !got.seam) {
        const rests = st.beats.filter((b) => b.breath && b.index < next.fromIndex);
        const first = st.beats[next.fromIndex];
        got.seam = { restBeats: +(((first.hitTimeMs - rests[0].hitTimeMs) * st.tuneBpm) / 60000).toFixed(2), bar: st.tuneBeatsPerBar };
      }
      if (st.tuneMode === 'busk' && !got.busk) got.busk = { id: st.playingId, hits: 0 };
      if (st.tuneMode === 'walk' && st.performance) { got.hits = st.performance.hits; got.misses = st.performance.misses; got.meter = st.performance.meter; }
      got.carried = [...st.journey.tunes];
    }, 8);
  });
  const until = (test, ms) => page.waitForFunction(test, null, { timeout: ms }).then(() => true, () => false);
  check('the change comes up', await until(() => window.__got.seam, 90000));
  for (const part of ['a', 'b', 'c', 'd', 'e']) {
    await page.screenshot({ path: `${OUT}/${screen}-breath-${part}.png` });
    await page.waitForTimeout(500);
  }
  check('there is a second tune', await until(() => window.__got.tunes.length > 1, 15000));
  await page.waitForTimeout(2300);
  await page.screenshot({ path: `${OUT}/${screen}-second.png` });
  check('the busk comes', await until(() => window.__got.busk, 90000));
  const got = await page.evaluate(() => window.__got);
  await page.close();
  const [first, second] = got.tunes;
  check('after 30 s or more', second?.atSec >= 29, `${first?.id}, then ${second?.id} at ${second?.atSec} s`);
  check('a bar of rest between', got.seam && Math.abs(got.seam.restBeats - got.seam.bar) < 0.01, JSON.stringify(got.seam));
  check('its name is said', !!second?.said, second?.said);
  check('its notes have their letters', !!second?.leads);
  check('both count as played', got.tunes.every(({ id }) => got.carried.includes(id)), got.carried);
  check('the busk is the first tune again', got.busk?.id === first?.id, got.busk?.id);
  console.log(`     ${screen} walk: ${got.hits} hit, ${got.misses} missed, meter ${got.meter?.toFixed(2)}`);
}

await Promise.all((process.env.VIEWPORT ?? '360x740,844x390').split(',').map(look));
await browser.close();
console.log(failed ? 'FAIL' : 'PASS');
process.exit(failed ? 1 : 0);
