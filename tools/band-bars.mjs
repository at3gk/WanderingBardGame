// Does the backing come in on the tune's own bars? (M42, run 472)
//
// The bars used to be counted from the tune's clock, which starts one beat (and
// any pickup) before the first bar, so every layer began too early. This plays a
// tune in 4 with no pickup, one in 3 with a pickup, and a busk, moves the song
// meter by hand, and compares each layer's start with the tune's bars.
//
// Usage: npm run build && npx vite preview &  node tools/band-bars.mjs   (30 s)
// OLD=1 puts the old arithmetic back, and must fail.
import { launch, BASE_URL } from './browser.mjs';

const browser = await launch();
let failed = false;
const check = (what, ok, saw = '') => {
  if (!ok) failed = true;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${saw === '' ? '' : ` (${saw})`}`);
};

async function look(name, songId, busk) {
  const page = await (await browser.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true })).newPage();
  page.on('pageerror', (e) => check('no page error', false, e.message));
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage, null, { timeout: 60000 });
  await page.evaluate(({ songId, busk, old }) => {
    const st = window.bard.stage;
    if (old) Object.defineProperty(st, 'tuneFirstBarMs', { get: () => 0, set: () => undefined });
    const tap = () =>
      window.bard.app.renderer.domElement.dispatchEvent(
        new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', bubbles: true }),
      );
    tap();
    if (songId) {
      st.closeWalkTune();
      st.journey = { ...st.journey, songChoice: songId };
      st.startWalkingTune();
    }
    if (busk) st.pose({ s: st.road.stops.find((x) => x.kind === 'busk').s - 3 });
    const want = busk ? 'busk' : 'walk';
    const starts = (window.__starts = []);
    for (const [id, voice] of st.layers) {
      const ramp = voice.gain.gain.setValueAtTime.bind(voice.gain.gain);
      voice.gain.gain.setValueAtTime = (value, at) => {
        // A start scheduled ahead: `fadeLayers` starts at once, on purpose.
        if (st.tuneMode === want && at > st.ctx.currentTime + 0.02) {
          const song = st.walkTune?.song;
          const bar = song
            ? { first: 1 + (song.pickupBeats ?? 0) + (st.walkTune.fromMs * st.tuneBpm) / 60000, per: song.beatsPerBar }
            : { first: st.crowdBeats.findIndex((b) => b.inBar === 0) + 1, per: st.tuneBeatsPerBar };
          const beat = ((at - st.tuneAnchorSec) * st.tuneBpm) / 60 - bar.first;
          const off = beat / bar.per - Math.round(beat / bar.per);
          starts.push({ id, offBeats: off * bar.per, song: st.playingId });
        }
        return ramp(value, at);
      };
    }
    // Not posed as a player: only the size of the band is moved.
    setInterval(() => {
      st.wait.cancel();
      if (st.tuneMode === want && st.performance) st.performance.meter = st.performance.warmth = 1;
    }, 5);
  }, { songId, busk, old: process.env.OLD === '1' });
  await page.waitForFunction(() => new Set(window.__starts.map((s) => s.id)).size >= 3, null, { timeout: 25000 }).catch(() => undefined);
  const starts = await page.evaluate(() => window.__starts);
  await page.close();
  const worst = Math.max(0, ...starts.map((s) => Math.abs(s.offBeats)));
  check(`${name}: layers came in`, starts.length >= 3, `${starts[0]?.song}: ${[...new Set(starts.map((s) => s.id))]}`);
  check(`${name}: on the bar`, starts.length > 0 && worst < 0.01, `worst ${worst.toFixed(3)} beats off`);
}

await Promise.all([look('in four', 'twinkle', false), look('in three with a pickup', 'my-bonnie', false), look('a busk', null, true)]);
await browser.close();
console.log(failed ? 'FAIL' : 'PASS');
process.exit(failed ? 1 : 0);
