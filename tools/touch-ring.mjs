// Is every touch on the road felt? (M43, run 475, src/ui/touchRing.ts)
//
// Taps with a real touch, at 360x740 and on a tablet: once for a note, then in the
// gaps between notes. Every touch must raise a ring centred on the finger, whether it
// met a note or not, wider than a thumb, and gone within a second; a touch on a corner
// mark raises none; with less motion asked for, it must not grow. `SHOTS=dir` keeps a
// picture of one mid-ring. About 45 s.
//
// Usage: npm run build && npx vite preview --port 4173 &  node tools/touch-ring.mjs
import { launch, BASE_URL } from './browser.mjs';

const browser = await launch();
let failed = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) failed++; };

async function run(name, viewport, calm) {
  const ctx = await browser.newContext({ viewport, isMobile: true, hasTouch: true, reducedMotion: calm ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { console.log('PAGEERROR', e.message); failed++; });
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage?.beats?.length, null, { timeout: 30000 });
  await page.evaluate(() => {
    const { attention } = window.bard.stage;
    window.met = { hit: 0, stray: 0 };
    for (const kind of ['hit', 'stray']) {
      const was = attention[kind].bind(attention);
      attention[kind] = (...given) => { window.met[kind]++; return was(...given); };
    }
    // Held still at the start, so a slow frame here can't lose the ring.
    const animate = Element.prototype.animate;
    window.rings = [];
    Element.prototype.animate = function (frames, timing) {
      const made = animate.call(this, frames, timing);
      if (this.className === 'touch-ring') {
        made.pause();
        const look = (ms) => { made.currentTime = ms; const b = this.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, wide: b.width, alpha: Number(getComputedStyle(this).opacity) }; };
        window.rings.push({ start: look(0), end: look(timing.duration - 1), ms: timing.duration });
        made.currentTime = 0;
        made.play();
      }
      return made;
    };
  });
  const where = [[0.5, 0.62], [0.3, 0.45], [0.7, 0.75], [0.5, 0.35], [0.4, 0.8]];
  let sent = 0;
  for (let i = 0; i < 12; i++) {
    const [x, y] = where[i % where.length].map((part, axis) => Math.round(part * (axis ? viewport.height : viewport.width)));
    await page.touchscreen.tap(x, y);
    sent++;
    const ring = await page.evaluate(() => window.rings.at(-1));
    if (!ring || Math.hypot(ring.start.x - x, ring.start.y - y) > 2) check(false, `${name}: ring at the finger ${x},${y}, got ${JSON.stringify(ring)}`);
    if (process.env.SHOTS && i === 7) await page.screenshot({ path: `${process.env.SHOTS}/ring-${name}.png` });
    await page.waitForTimeout(230);
  }
  // Two at once: real touches here can be 690 ms apart, on the beat by luck, and all twelve meet a note.
  await page.evaluate(() => {
    const canvas = window.bard.app.renderer.domElement;
    for (let i = 0; i < 2; i++) canvas.dispatchEvent(new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', bubbles: true, clientX: 150, clientY: 400 }));
  });
  sent += 2;
  const { rings, met } = await page.evaluate(() => ({ rings: window.rings, met: window.met }));
  check(rings.length === sent, `${name}: ${rings.length} rings for ${sent} touches`);
  check(met.hit > 0 && met.stray > 0, `${name}: some met a note (${met.hit}) and some did not (${met.stray})`);
  check(rings.every((r) => r.end.wide >= 60 && r.start.alpha > 0.6 && r.end.alpha < 0.05 && r.ms <= 1000), `${name}: wider than a thumb, seen, then gone`);
  check(rings.every((r) => (calm ? r.end.wide - r.start.wide < 1 : r.end.wide > r.start.wide * 1.2)), `${name}: ${calm ? 'does not grow' : 'opens'}`);
  await page.touchscreen.tap(viewport.width - 30, viewport.height - 30);
  check((await page.evaluate(() => window.rings.length)) === sent, `${name}: the songbook's mark raises none`);
  await ctx.close();
}

await Promise.all([
  run('phone', { width: 360, height: 740 }, false),
  run('tablet', { width: 820, height: 1180 }, false),
  run('calm', { width: 360, height: 740 }, true),
]);
await browser.close();
process.exit(failed ? 1 : 0);
