// Does a note that went by stand clear of the note to tap? (run 616)
//
// Plays the start of a walk on tunes with eighths, missing every third note, and in
// each frame reads off the staff how far the nearest gone-by note (over MIN_INK of its ink)
// is from the coming note nearest the barline. Fails under CLEAR of a head.
//
// Usage: npm run build && npx vite preview &  node tools/note-clear.mjs
// VIEWPORT=390x844, SONG=oldman, SECONDS=25, OUT=<dir> keeps the picture of the closest moment.
import fs from 'node:fs';
import { launch, BASE_URL } from './browser.mjs';

const [width, height] = (process.env.VIEWPORT ?? '390x844').split('x').map(Number);
const CLEAR = Number(process.env.CLEAR ?? 0.9);
const MIN_INK = 0.3;
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
await page.goto(BASE_URL);
await page.waitForFunction(() => window.bard?.stage?.beats?.length, null, { timeout: 60000 });
const song = process.env.SONG ?? 'oldman';
await page.evaluate(({ song, MIN_INK, hold }) => {
  const st = window.bard.stage;
  st.pinSong?.(song);
  const canvas = window.bard.app.renderer.domElement;
  const n = st.notes;
  const out = (window.__clear = { frames: 0, closest: Infinity, ids: new Set() });
  const done = new Set();
  const was = n.writeGlyphs.bind(n);
  let heldTill = 0;
  n.writeGlyphs = (ms) => {
    // For the picture, the staff stands still at the closest moment.
    if (performance.now() < heldTill) return;
    was(ms);
    out.ids.add(st.playingId);
    const at = n.signature.length;
    let next = null;
    const gone = [];
    n.painted.forEach((note, i) => {
      if (note.step === null) return;
      const seen = { x: n.aPos.getX(at + i), ink: n.aAlpha.getX(at + i), ms: note.hitTimeMs };
      if (note.state === 'travelling' && note.hitTimeMs > ms - 60) { if (!next || seen.ms < next.ms) next = seen; }
      else if (note.state === 'softened' || note.hitTimeMs <= ms - 60) gone.push(seen);
    });
    if (!next) return;
    for (const g of gone) {
      if (g.ink < MIN_INK || g.ms >= next.ms) continue;
      out.frames++;
      const apart = Math.abs(next.x - g.x);
      if (apart < out.closest) { out.closest = apart; if (hold) { out.shoot = true; heldTill = performance.now() + 700; } }
    }
  };
  const tap = () => canvas.dispatchEvent(new PointerEvent('pointerdown', { clientX: 200, clientY: 300, isPrimary: true, pointerType: 'touch', bubbles: true }));
  const tick = () => {
    const now = st.tuneNowMs();
    for (const b of st.beats ?? []) {
      const key = `${st.playingId}:${b.index}`;
      if (b.rest || done.has(key) || b.hitTimeMs > now + 5) continue;
      done.add(key);
      if (b.index % 3 !== 2 || st.wait.beat?.index === b.index) { if (now - b.hitTimeMs < 200) tap(); }
    }
    setTimeout(tick, 8);
  };
  tick();
}, { song, MIN_INK, hold: !!process.env.OUT });
const until = Date.now() + Number(process.env.SECONDS ?? 25) * 1000;
if (process.env.OUT) fs.mkdirSync(process.env.OUT, { recursive: true });
while (Date.now() < until) {
  await page.waitForTimeout(30);
  if (process.env.OUT && (await page.evaluate(() => { const s = window.__clear.shoot; window.__clear.shoot = false; return s; })))
    await page.screenshot({ path: `${process.env.OUT}/closest.png` });
}
const { frames, closest, ids } = await page.evaluate(() => ({ ...window.__clear, ids: [...window.__clear.ids] }));
await browser.close();
// A head is 0.217 m of staff.
const heads = closest / 0.217;
const ok = frames > 20 && heads >= CLEAR;
console.log(`${ok ? 'ok  ' : 'FAIL'} ${width}x${height} ${ids.join(',')}: ${frames} sightings, nearest ${heads.toFixed(2)} of a head`);
process.exit(ok ? 0 : 1);
