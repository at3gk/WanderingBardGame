// Is the bridge heard, and in time? (M126, run 556)
//
// Walks the built game over today's bridge (DAY=1 for tomorrow's), tapping every note, and
// watches the audio clock: each step on the planks must start on a beat or halfway to
// the next, one after another, only on the wood. Then stops tapping short of the
// bridge, so the bard comes to stand on it, and so must the steps. Prints how loud the river is on the way.
//
// Usage: npm run build && npx vite preview &  node tools/bridge-heard.mjs   (40 s)
import { launch, BASE_URL } from './browser.mjs';

const later = Number(process.env.DAY ?? 0) * 86_400_000;
const browser = await launch();
let failed = false;
const check = (what, ok, saw = '') => {
  if (!ok) failed = true;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${saw === '' ? '' : ` (${saw})`}`);
};

async function cross(stopsPlaying) {
  const page = await (await browser.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true })).newPage();
  page.on('pageerror', (e) => check('no page error', false, e.message));
  await page.addInitScript((ms) => {
    const Real = Date;
    globalThis.Date = class extends Real {
      constructor(...a) { a.length ? super(...a) : super(Real.now() + ms); }
      static now() { return Real.now() + ms; }
    };
  }, later);
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage?.world, null, { timeout: 60000 });
  const bridge = await page.evaluate((stopsPlaying) => {
    const st = window.bard.stage;
    const at = st.world.bridgeS;
    if (at === null) return null;
    const tap = () => window.bard.app.renderer.domElement.dispatchEvent(
      new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', bubbles: true }));
    tap();
    // Enough of a run-up for the pace to settle and the river to be heard coming.
    st.pose({ s: at - 60, phase: 'walking' });
    const steps = (window.__steps = []);
    const river = (window.__river = []);
    // Of everything that sounds, only a step's thump starts at these two pitches.
    const slide = AudioParam.prototype.setValueAtTime;
    AudioParam.prototype.setValueAtTime = function (value, when) {
      if (value === 125 || value === 140) {
        const beat = (when - st.tuneAnchorSec) * (st.tuneBpm / 60) - (st.tuneFirstBarMs * st.tuneBpm) / 60000;
        steps.push({ when, strong: value === 125, beat, off: st.journey.s - at, late: st.ctx.currentTime - when });
      }
      return slide.call(this, value, when);
    };
    const done = new Set();
    let lastS = 0;
    setInterval(() => {
      const off = st.journey.s - at;
      if (off - lastS > 8 || !river.length) {
        lastS = off;
        river.push([Math.round(off), st.ambience.beds.get('water').gain.gain.value]);
      }
      window.__off = off;
      window.__halted = st.halted;
      // The tune carries him some 25 m further.
      if (stopsPlaying && off > -26) return;
      const now = (st.ctx.currentTime - st.tuneAnchorSec) * 1000 - st.heardOffsetMs;
      for (const b of st.beats ?? []) {
        if (b.rest || done.has(b) || b.hitTimeMs - now > 25) continue;
        done.add(b);
        tap();
      }
    }, 8);
    return at;
  }, stopsPlaying);
  if (bridge === null) {
    console.log('no bridge on this road: try DAY=1');
    return page.close();
  }
  if (stopsPlaying) {
    await page.waitForFunction(() => window.__halted && window.__off > -8.6, null, { timeout: 90000 }).catch(() => check('he stood still on the bridge', false));
    await page.waitForTimeout(500);
    const before = await page.evaluate(() => window.__steps.length);
    await page.waitForTimeout(3000);
    const [after, off] = await page.evaluate(() => [window.__steps.length, window.__off]);
    check('standing on it, no steps', Math.abs(off) < 8.7 && after === before, `${off.toFixed(1)} m from its middle, ${after - before} steps in 3 s`);
    return page.close();
  }
  await page.waitForFunction(() => window.__off > 40, null, { timeout: 90000 }).catch(() => check('he crossed', false));
  const { steps, river } = await page.evaluate(() => ({ steps: window.__steps, river: window.__river }));
  const worst = Math.max(...steps.map((s) => Math.abs(s.beat * 2 - Math.round(s.beat * 2)) / 2));
  check('steps on the planks', steps.length >= 14 && steps.length <= 30, `${steps.length}, from ${steps[0]?.off.toFixed(1)} to ${steps.at(-1)?.off.toFixed(1)} m`);
  check('on the beat or halfway', worst < 0.01, `worst ${worst.toFixed(3)} of a beat off`);
  check('the heavy ones on the beat', steps.every((s) => s.strong === (Math.abs(Math.round(s.beat * 2)) % 2 === 0)));
  check('none twice, none late', steps.every((s, i) => s.late <= 0 && (i === 0 || s.when - steps[i - 1].when > 0.1)));
  check('only on the wood', steps.every((s) => Math.abs(s.off) < 8.7));
  const at = (m) => river.reduce((a, b) => (Math.abs(b[0] - m) < Math.abs(a[0] - m) ? b : a))[1];
  check('the river swells at it, and falls again', at(0) > at(-40) * 1.6 && at(0) > at(38) * 1.3, river.map(([m, g]) => `${m} m ${g.toFixed(3)}`).join(', '));
  await page.close();
}

await Promise.all([cross(false), cross(true)]);
await browser.close();
console.log(failed ? 'FAIL' : 'PASS');
process.exit(failed ? 1 : 0);
