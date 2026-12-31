// Can the words over the road, and the marks round its edge, be seen at every
// hour? (run 450) The staff's twin is staff-contrast.mjs.
//
// Poses a walk on an upright phone at six hours over several stretches, puts a
// journal line up, holds the frame still and photographs it twice: as it is,
// and with the ink taken away. What the ink covered is compared with the
// ground close round it (a ring 3 px wide), as a WCAG contrast ratio:
//   line   the journal's words        (MIN_WORDS, 4.5)
//   purse  the coins, while they show (MIN_MARKS, 3); on the walk they are away else (run 542)
//   book, sound   the bottom marks    (MIN_MARKS, 3)
// The worst of all stretches at an hour is what counts. Exit 1 under a floor.
//
// FIRES=1 to 4 is each of the other mornings (run 602): with HOURS=0.28,0.32.
// VIEWPORT=360x740, HOURS=0.02,..., POSES=60,300,500. SHOTS=1 writes one
// picture an hour. SIGN=1 reads the road sign (somebody coming back) in place
// of the journal's line. About 45 s. Needs `vite preview` on 4173 (or BARD_URL).
import { launch, BASE_URL } from './browser.mjs';

const [VW, VH] = (process.env.VIEWPORT ?? '360x740').split('x').map(Number);
const HOURS = (process.env.HOURS ?? '0.02,0.28,0.4,0.55,0.82,0.92').split(',').map(Number);
const POSES = (process.env.POSES ?? '60,300,500').split(',').map(Number);
const WORDS = Number(process.env.MIN_WORDS ?? 4.5);
const MARKS = Number(process.env.MIN_MARKS ?? 3);
const MIN = { line: WORDS, purse: MARKS, book: MARKS, sound: MARKS };
const SIGN = process.env.SIGN === '1';
const SCALE = 2;

const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: SCALE, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
// Hold the game's loop between the two pictures, then let it go on.
await page.addInitScript(() => {
  const raf = window.requestAnimationFrame.bind(window);
  const kept = [];
  window.held = false;
  window.requestAnimationFrame = (cb) => (window.held ? kept.push(cb) : raf(cb));
  window.letGo = () => { window.held = false; kept.splice(0).forEach((cb) => raf(cb)); };
});
await page.goto(BASE_URL);
await page.waitForFunction(() => window.bard?.stage);
// The kind of morning goes by the fires (three/mornings.ts).
if (process.env.FIRES) await page.evaluate((n) => { const { stage } = window.bard; stage.journey = { ...stage.journey, campfires: n }; }, Number(process.env.FIRES));
await page.addStyleTag({ content: '#game * { transition: none !important; }' });
await page.evaluate(() => {
  window.bard.app.renderer.domElement.dispatchEvent(
    new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', bubbles: true }));
});

/** Runs in the page: ratios from the two pictures. */
async function measure([withInk, without, scale]) {
  const load = async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.width; c.height = img.height;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    return g.getImageData(0, 0, c.width, c.height);
  };
  const A = await load(withInk), B = await load(without), W = A.width;
  const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const lum = (d, i) => 0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]);
  const at = (arr, p) => arr.sort((a, b) => a - b)[Math.floor(p * (arr.length - 1))];
  const { hud } = window.bard.stage;
  const boxes = { line: hud.sign?.box ?? hud.journalLine, purse: hud.coinsBox, book: hud.songBox, sound: hud.soundBox };
  const out = {};
  for (const [name, el] of Object.entries(boxes)) {
    const r = el.getBoundingClientRect();
    const x0 = Math.max(0, Math.floor(r.left * scale)), x1 = Math.min(W, Math.ceil(r.right * scale));
    const y0 = Math.max(0, Math.floor(r.top * scale)), y1 = Math.min(A.height, Math.ceil(r.bottom * scale));
    const w = x1 - x0, h = y1 - y0;
    const ink = new Uint8Array(w * h), diff = new Float32Array(w * h);
    let most = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = ((y + y0) * W + x + x0) * 4;
      const d = Math.abs(A.data[i] - B.data[i]) + Math.abs(A.data[i + 1] - B.data[i + 1]) + Math.abs(A.data[i + 2] - B.data[i + 2]);
      diff[y * w + x] = d; most = Math.max(most, d);
    }
    for (let i = 0; i < ink.length; i++) ink[i] = diff[i] > most * 0.7 ? 1 : 0;
    const fg = [], bg = [], R = 3 * scale;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = y * w + x, i = ((y + y0) * W + x + x0) * 4;
      if (ink[k]) { fg.push(lum(A.data, i)); continue; }
      if (diff[k] > most * 0.08) continue; // an edge: neither one nor the other
      let near = false;
      for (let dy = -R; dy <= R && !near; dy += 2) for (let dx = -R; dx <= R && !near; dx += 2) {
        const nx = x + dx, ny = y + dy;
        near = nx >= 0 && ny >= 0 && nx < w && ny < h && ink[ny * w + nx] === 1;
      }
      if (near) bg.push(lum(A.data, i));
    }
    // No ink found is a mark that cannot be seen at all.
    if (most < 12 || !fg.length || !bg.length) { out[name] = 1; continue; }
    // Pale marks on the dark, or dark ink on paper (run 502): the worst of what lies round them.
    const f = at(fg, 0.5), b = at(bg, f > at(bg, 0.5) ? 0.9 : 0.1);
    out[name] = (Math.max(f, b) + 0.05) / (Math.min(f, b) + 0.05);
  }
  return out;
}

let failed = false;
const names = Object.keys(MIN);
console.log(' hour ', ...names.map((n) => n.padStart(6)), ` (worst of ${POSES.length} stretches)`);
for (const day of HOURS) {
  const worst = Object.fromEntries(names.map((n) => [n, Infinity]));
  for (const s of POSES) {
    await page.evaluate(([s, day, sign]) => {
      const { stage } = window.bard;
      stage.pose({ s, dayFraction: day, phase: 'walking' });
      stage.walking = false; // a bard who walks sets the hour back to the road's own
      stage.hud.setCoins(12); // an empty purse is not shown (run 456)
      stage.hud.clearSay();
      if (sign) stage.hud.showSign({ name: 'The Long Willow Road', line: 'New today: Lightly Row', tune: true, fires: { lit: 3, total: 13 } });
      else stage.hud.say('A hedgehog crosses the road, and stops to hear you play.', 30);
    }, [s, day, SIGN]);
    await page.waitForTimeout(1100);
    // The purse as it shows just after a coin.
    const hour = await page.evaluate(() => {
      const { hud, shownDayFraction } = window.bard.stage;
      hud.coinsAttention = 5; hud.applyOpacity(); window.held = true;
      return shownDayFraction;
    });
    if (Math.abs(hour - day) > 0.03) throw new Error(`asked for hour ${day}, got ${hour}`);
    await page.waitForTimeout(100);
    const withInk = await page.screenshot();
    const style = await page.addStyleTag({ content: '#game p, #game span, #game [role=status] * { color: transparent !important; } #game svg { visibility: hidden !important; }' });
    const without = await page.screenshot();
    await style.evaluate((node) => node.remove());
    if (process.env.SHOTS === '1' && s === POSES[0]) (await import('node:fs')).writeFileSync(`words-${day}.png`, withInk);
    const r = await page.evaluate(measure, [withInk.toString('base64'), without.toString('base64'), SCALE]);
    await page.evaluate(() => window.letGo());
    for (const n of names) worst[n] = Math.min(worst[n], r[n]);
  }
  const bad = names.some((n) => worst[n] < MIN[n]);
  failed ||= bad;
  console.log(String(day).padStart(5), ' ', ...names.map((n) => worst[n].toFixed(2).padStart(6)), bad ? ' LOW' : '');
}
await browser.close();
console.log(failed ? 'FAIL' : 'PASS');
process.exit(failed ? 1 : 0);
