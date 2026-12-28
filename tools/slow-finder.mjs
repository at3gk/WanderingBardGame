// Does the tune go at the pace of somebody slow? (run 513, core/tuneWait.ts)
//
// Plays the built game as a person who sees a note reach the barline and taps
// DELAY ms later (default 600), then looks for the next one. On the walk and at
// the busk, nearly every tap must sound the note they were looking at. A third
// one plays half a busk so, then puts the phone down: the busk must still end.
//
// Usage: npm run build && npx vite preview --port 4173 &  node tools/slow-finder.mjs
// About two minutes. SHOTS=<dir> writes a picture while a note waits.
// FOLLOW=0 switches the following off, to see what it was like before.
import { launch, BASE_URL } from './browser.mjs';

const DELAY = Number(process.env.DELAY ?? 600);
const browser = await launch();
let failed = false;
const check = (what, ok, saw = '') => {
  if (!ok) failed = true;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${saw === '' ? '' : ` (${saw})`}`);
};

async function play(name, { busk, stopAfterSec = Infinity, forSec }) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => check(`${name}: no page error`, false, e.message));
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage?.beats?.length, null, { timeout: 60000 });
  await page.evaluate(({ busk, delay, stopAfterSec, follow }) => {
    const st = window.bard.stage;
    const canvas = window.bard.app.renderer.domElement;
    const tap = () => canvas.dispatchEvent(new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', bubbles: true }));
    const out = (window.__out = { hits: 0, meant: 0, gone: 0, followed: false, stood: 0, buskSec: 0, claps: 0, early: 0, over: false });
    if (!follow) st.wait.follow = () => undefined;
    if (busk) {
      tap();
      st.pose({ s: st.road.stops.find((x) => x.kind === 'busk').s - 3 });
      st.posed = false;
    }
    const strike = st.notes.strike.bind(st.notes);
    let looking = -1;
    st.notes.strike = (index, how) => {
      out.hits++;
      if (index === looking) out.meant++;
      else looking = Math.max(looking, index);
      strike(index, how);
    };
    // The crowd's stamps and claps: with a waited-for note, never while it waits.
    const start = AudioBufferSourceNode.prototype.start;
    let inCrowd = false;
    const keep = st.crowdKeepsTime.bind(st);
    st.crowdKeepsTime = (...args) => { inCrowd = true; keep(...args); inCrowd = false; };
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (inCrowd) { out.claps++; if (st.wait.heldMs > 100) out.early++; }
      return start.apply(this, args);
    };
    let tapAt = 0;
    let beats = null;
    let from = 0;
    const tick = () => {
      const t = performance.now();
      const mode = busk ? 'busk' : 'walk';
      if (st.performance && st.tuneMode === mode) {
        if (st.beats !== beats) { beats = st.beats; looking = -1; tapAt = 0; from = t; }
        out.buskSec = (t - from) / 1000;
        out.gone = st.performance.misses;
        out.followed ||= st.wait.following;
        out.waiting = st.wait.heldMs > 300;
        const now = st.tuneNowMs();
        if (!tapAt) {
          const next = beats.find((b) => !b.rest && b.index > looking && b.index >= st.performance.noteIndex && b.hitTimeMs >= now - 450);
          if (next && now >= next.hitTimeMs - 5) { looking = next.index; tapAt = t + delay * (0.75 + Math.random() * 0.5); }
        } else if (t >= tapAt) {
          tapAt = 0;
          if (out.buskSec < stopAfterSec) tap();
        }
      } else if (busk && beats) out.over = true;
      setTimeout(tick, 8);
    };
    tick();
  }, { busk, delay: DELAY, stopAfterSec, follow: process.env.FOLLOW !== '0' });
  const until = Date.now() + forSec * 1000;
  let shot = false;
  while (Date.now() < until && !(await page.evaluate(() => window.__out.over))) {
    await page.waitForTimeout(150);
    if (process.env.SHOTS && !shot && (await page.evaluate(() => window.__out.waiting && window.__out.hits > 8))) {
      shot = true;
      await page.screenshot({ path: `${process.env.SHOTS}/slow-${name}.png` });
    }
  }
  const out = await page.evaluate(() => window.__out);
  await ctx.close();
  return out;
}

const told = (o) => `${o.meant} of ${o.hits} the one looked at, ${o.gone} gone by, ${o.buskSec.toFixed(0)} s`;
// One at a time: two at once draw so slowly here that the player misses its own cue.
const walk = await play('walk', { busk: false, forSec: 20 });
const busk = await play('busk', { busk: true, forSec: 75 });
check('walk: a slow tap sounds its own note', walk.hits > 8 && walk.meant >= walk.hits * 0.85, told(walk));
check('busk: a slow tap sounds its own note', busk.hits > 8 && busk.meant >= busk.hits * 0.75, told(busk));
check('busk: the tune noticed', busk.followed);
check('busk: it ends', busk.over);
check('busk: the crowd claps with a waited-for note, not at it', busk.claps > 5 && busk.early === 0, `${busk.claps}, ${busk.early} early`);
const left = await play('left', { busk: true, stopAfterSec: 10, forSec: 60 });
check('busk: it ends with the phone put down', left.over, told(left));
await browser.close();
process.exit(failed ? 1 : 0);
