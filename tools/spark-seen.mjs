// Is a note in time seen to be answered? (run 620)
//
// Plays the opening's first notes at three hours, stops the clock 60, 150 and 300 ms after one is struck and
// compares the picture with and without its sparks: how many CSS pixels differ from the paper
// by an OKLab distance of 0.08 or more. Fails if the middle moment has under MIN_PX (300).
//
// Usage: npm run build && npx vite preview &  node tools/spark-seen.mjs
// About 20 s. INSTRUMENT=harp, HOURS=0.02,0.5,0.9, VIEWPORT=360x740, SHOTS=<dir>.
import fs from 'node:fs';
import { launch, BASE_URL } from './browser.mjs';

const [width, height] = (process.env.VIEWPORT ?? '360x740').split('x').map(Number);
const HOURS = (process.env.HOURS ?? '0.02,0.5,0.9').split(',').map(Number);
const MIN_PX = Number(process.env.MIN_PX ?? 300);
const { SHOTS, INSTRUMENT } = process.env;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const browser = await launch();
const page = await (await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true })).newPage();
let failed = 0;
page.on('pageerror', (e) => { failed++; console.log('PAGEERROR', e.message); });
await page.addInitScript(() => {
  delete window.AudioContext;
  delete window.webkitAudioContext;
  localStorage.setItem('wb.quality.v1', 'low');
});
await page.goto(BASE_URL);
await page.waitForFunction(() => window.bard?.stage?.world?.waterReady && window.bard.stage.beats?.length, null, { timeout: 60000 });
await page.evaluate((id) => {
  const { app, stage: st } = window.bard;
  app.stop();
  let now = performance.now();
  performance.now = () => now;
  window.step = (ms) => { for (let t = 0; t < ms; t += 15) { now += 15; app.frame(0.015, false); } };
  if (id) {
    st.journey = { ...st.journey, unlockedInstruments: [...st.journey.unlockedInstruments, id] };
    st.takeOut(id);
  }
}, INSTRUMENT);
for (const hour of HOURS) {
  const got = await page.evaluate((hour) => {
    const { app, stage: st } = window.bard;
    st.pose({ phase: 'walking' });
    st.pose({ s: 60, dayFraction: hour, phase: 'busking' });
    window.step(1500);
    const el = app.renderer.domElement;
    const n = st.notes;
    const read = () => {
      app.renderFrame(st.scene, st.camera);
      const c = document.createElement('canvas');
      [c.width, c.height] = [el.width, el.height];
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(el, 0, 0);
      return { url: c.toDataURL(), d: g.getImageData(0, 0, c.width, c.height).data };
    };
    const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    const lab = (d, i) => {
      const [r, g, b] = [lin(d[i]), lin(d[i + 1]), lin(d[i + 2])];
      const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0815 * b);
      const m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b);
      const z = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b);
      return [0.2105 * l + 0.7936 * m - 0.0041 * z, 1.978 * l - 2.4286 * m + 0.4506 * z, 0.0259 * l + 0.7828 * m - 0.8087 * z];
    };
    const first = [...n.live.values()].find((x) => x.state === 'travelling');
    n.strike(first.index ?? [...n.live.keys()][0], 'perfect');
    const out = [];
    let was = 0;
    for (const ms of [60, 150, 300]) {
      window.step(ms - was);
      was = ms;
      const met = read();
      n.sparks.visible = false;
      const bare = read();
      n.sparks.visible = true;
      let px = 0;
      for (let i = 0; i < met.d.length; i += 4) {
        if (Math.abs(met.d[i] - bare.d[i]) + Math.abs(met.d[i + 1] - bare.d[i + 1]) + Math.abs(met.d[i + 2] - bare.d[i + 2]) < 6) continue;
        const [a, b] = [lab(met.d, i), lab(bare.d, i)];
        if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) >= 0.08) px++;
      }
      out.push({ ms, px: Math.round(px * (innerWidth / el.width) ** 2), url: met.url });
    }
    return out;
  }, hour);
  const bad = !(got[1].px >= MIN_PX);
  if (bad) failed++;
  console.log(`${bad ? 'FAIL' : 'ok  '} hour ${hour}: ${got.map((g) => `${g.px} px at ${g.ms} ms`).join(', ')}`);
  if (SHOTS) for (const g of got) fs.writeFileSync(`${SHOTS}/${hour}-${String(g.ms).padStart(3, '0')}.png`, Buffer.from(g.url.split(',')[1], 'base64'));
}
await browser.close();
console.log(failed ? 'FAIL' : 'PASS');
process.exit(failed ? 1 : 0);
