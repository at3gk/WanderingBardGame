// Do people come over as a beginner plays, and does anybody ever leave? (run 464)
//
// A busk used to open on its whole crowd and lose them: a player landing one
// note in three was left with one listener of four, every time. This walks the
// bard into the day's busk, plays SHARE of its notes (default 0.35) through real
// taps, and checks that one person is there at the start, more come, nobody
// goes, nobody appears out of nowhere, and they are all in the picture at the end.
//
// Usage: npm run build && npx vite preview &  node tools/busk-gathers.mjs
// About 45 s. SHOTS=1 writes busk-gathers-NN.png every 4 s. VIEWPORT=390x844. DAY=2026-12-30.
import { launch, BASE_URL } from './browser.mjs';

const SHARE = Number(process.env.SHARE ?? 0.35);
const [width, height] = (process.env.VIEWPORT ?? '360x740').split('x').map(Number);
const browser = await launch();
const page = await (await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true })).newPage();
let failed = false;
const check = (what, ok, saw = '') => {
  if (!ok) failed = true;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${saw === '' ? '' : ` (${saw})`}`);
};
page.on('pageerror', (e) => check('no page error', false, e.message));
if (process.env.DAY) await page.clock.setFixedTime(new Date(`${process.env.DAY}T10:00:00Z`));
await page.goto(BASE_URL);
await page.waitForFunction(() => window.bard?.stage, null, { timeout: 60000 });
await page.evaluate((share) => {
  const st = window.bard.stage;
  const tap = () =>
    window.bard.app.renderer.domElement.dispatchEvent(
      new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', bubbles: true }),
    );
  tap();
  st.pose({ s: st.road.stops.find((x) => x.kind === 'busk').s - 3 });
  const log = (window.__log = []);
  let owed = 0;
  const seen = new Set();
  const tick = () => {
    if (st.journey.phase === 'busking' && st.performance) {
      const now = (st.ctx.currentTime - st.tuneAnchorSec) * 1000 - st.heardOffsetMs;
      for (const beat of st.beats) {
        if (beat.rest || seen.has(beat.index) || beat.hitTimeMs > now + 25) continue;
        seen.add(beat.index);
        if (now - beat.hitTimeMs > 200) continue; // the harness was late, not the player
        owed += share;
        if (owed >= 1) {
          owed -= 1;
          tap();
        }
      }
    }
    if (st.journey.phase === 'busking') {
      const shown = st.listenerSlots.filter((l) => l.person.group.visible);
      const last = log[log.length - 1];
      const hits = st.performance?.hits ?? last?.hits ?? 0;
      if (!last || last.people !== shown.length || last.hits !== hits) {
        log.push({
          people: shown.length,
          hits,
          far: Math.max(0, ...shown.map((l) => l.shownRadius - l.radius)),
          of: st.listenerSlots.length,
          kinds: st.listenerSlots.map((l) => l.person.kind),
          over: !st.performance,
          through: st.performance ? ((st.ctx.currentTime - st.tuneAnchorSec) * 1000) / st.beats[st.beats.length - 1].hitTimeMs : 1,
          words: st.performance ? '' : st.hud.journalLine.textContent,
        });
      }
      if (!st.performance) {
        const end = (window.__end ??= {});
        end.words = st.hud.journalLine.textContent;
        end.waiting = shown.filter((l) => l.shownRadius - l.radius > 0.05).length;
      }
    }
    setTimeout(tick, 10);
  };
  tick();
  // Who is heard, and who is seen making the sound (run 471).
  const crowd = (window.__crowd = { beats: [], hums: 0, seen: {}, early: 0 });
  const buffer = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (at, ...rest) {
    const ahead = at - st.ctx.currentTime;
    // The crowd is sent 0.15 s early. A cricket is sent a second early, and is not the crowd.
    if (st.performance && st.tuneMode === 'busk' && ahead > 0.03 && ahead < 0.5) {
      const ms = (at - st.tuneAnchorSec) * 1000;
      crowd.beats.push(Math.min(...st.crowdBeats.map((b) => Math.abs(b.atMs - ms))));
      if (st.performance.hits === 0) crowd.early++;
    }
    return buffer.call(this, at, ...rest);
  };
  for (const person of st.people) {
    const onBeat = person.onBeat.bind(person);
    person.onBeat = () => {
      const slot = st.listenerSlots.find((l) => l.person === person);
      crowd.seen[slot.part] = (crowd.seen[slot.part] ?? 0) + 1;
      if (slot.away || slot.shownRadius > slot.radius) crowd.early++;
      onBeat();
    };
  }
}, SHARE);
let n = 0;
for (let i = 0; i < 18; i++) {
  await page.waitForTimeout(3500);
  if (process.env.SHOTS === '1') await page.screenshot({ path: `busk-gathers-${String(n++).padStart(2, '0')}.png` });
  if (await page.evaluate(() => window.__log.length > 0 && window.bard.stage.journey.phase === 'walking')) break;
}
const { log, end } = await page.evaluate(() => ({ log: window.__log, end: window.__end }));
const counts = log.map((l) => l.people);
const last = log[log.length - 1];
check('one person is there at the start', counts[0] === 1, `${counts[0]} of ${log[0]?.of}: ${log[0]?.kinds}`);
check('more come as he plays', Math.max(...counts) > 1, counts.filter((c, i) => c !== counts[i - 1]).join(' then '));
const came = log.filter((l, i) => i > 0 && l.people > log[i - 1].people).map((l) => l.through);
check('three at least, if they were played for', last.of >= 3, last.of);
check('and somebody is still coming past the middle', last.hits < 10 || came[came.length - 1] >= 0.55, came.map((c) => c.toFixed(2)).join(', '));
check('nobody leaves', counts.every((c, i) => i === 0 || c >= counts[i - 1]));
check('whoever was asked for came', last.people === Math.min(last.of, 1 + Math.floor(last.hits / 5)), `${last.hits} notes, ${last.people} people`);
check('and is standing there for the clapping', end?.waiting === 0, end?.words);
const crowd = await page.evaluate(() => ({ ...window.__crowd, parts: window.bard.stage.listenerSlots.map((l) => l.part) }));
check('everybody who came is heard and seen on it', Object.keys(crowd.seen).length >= last.people - 1 && crowd.beats.length > 8, JSON.stringify(crowd.seen));
check('on the beat, to the millisecond', Math.max(...crowd.beats) < 2, `${crowd.beats.length} sounds, ${Math.max(...crowd.beats).toFixed(2)} ms`);
check('nobody before the first note, or on the way over', crowd.early === 0, crowd.early);
await browser.close();
console.log(failed ? 'FAIL' : 'PASS');
process.exit(failed ? 1 : 0);
