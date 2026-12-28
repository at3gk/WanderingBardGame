// Is any of the walk's sky a hard yellow? (M93, run 527)
//
// At each hour of HOURS it poses the walk at phone size and counts, in the sky
// (the top 115 of 844 px), the share that is yellow (hue 36 to 62) and strong
// (saturation over 0.55). Fails over MAX per cent (default 1.5; it was over 5
// from 0.75 to 0.82 before run 527). DAY picks the road, AT how far along it.
// DAY=2026-12-28 AT=0.75 looks toward the low sun: run that one too.
// SHOTS=<file.png> writes every hour side by side.
// Needs `vite preview` on 4173. About 30 s.
import { launch, BASE_URL } from './browser.mjs';

const hours = (process.env.HOURS ?? '0.26,0.31,0.5,0.7,0.75,0.8,0.82,0.86').split(',').map(Number);
const day = process.env.DAY ?? '2026-12-25';
const at = Number(process.env.AT ?? 0.55);
const MAX = Number(process.env.MAX ?? 1.5);
const browser = await launch();
const got = {};
const left = [...hours];
let bad = 0;
await Promise.all([0, 1, 2].map(async () => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  page.on('pageerror', (e) => { bad += 1; console.log('PAGEERROR', e.message); });
  await page.clock.setFixedTime(new Date(`${day}T15:00:00Z`));
  await page.addInitScript(() => {
    delete window.AudioContext;
    delete window.webkitAudioContext;
    localStorage.setItem('wb.quality.v1', 'high');
  });
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage?.world?.puddleFill === 1, null, { timeout: 120000 });
  for (let hour; (hour = left.shift()) !== undefined; ) {
    got[hour] = await page.evaluate(([dayFraction, along]) => {
      const { app, stage: st } = window.bard;
      app.stop();
      const pose = () => window.bard.pose({ s: st.road.lengthM * along, dayFraction, phase: 'walking' });
      pose();
      for (let i = 0; i < 40; i++) app.frame(1 / 30, false);
      pose();
      app.frame(1 / 60, false);
      app.renderFrame(st.scene, st.camera);
      const pic = document.createElement('canvas');
      pic.width = 390; pic.height = 844;
      const g = pic.getContext('2d');
      g.drawImage(app.renderer.domElement, 0, 0, 390, 844);
      const px = g.getImageData(0, 0, 390, 115).data;
      let yellow = 0;
      for (let i = 0; i < px.length; i += 4) {
        const [r, gr, b] = [px[i], px[i + 1], px[i + 2]];
        const most = Math.max(r, gr, b), span = most - Math.min(r, gr, b);
        if (most !== r || r < 150 || span / most < 0.55) continue;
        const hue = 60 * ((gr - b) / span);
        if (hue > 36 && hue < 62) yellow += 1;
      }
      return { pic: pic.toDataURL('image/jpeg', 0.9), yellow: (100 * yellow) / (px.length / 4) };
    }, [hour, at]);
  }
  await context.close();
}));
for (const hour of hours) {
  const over = got[hour].yellow > MAX;
  if (over) bad += 1;
  console.log(over ? 'FAIL' : 'ok  ', hour, `hard yellow ${got[hour].yellow.toFixed(1)}%`);
}
if (process.env.SHOTS) {
  const sheet = await browser.newPage({ viewport: { width: 240 * hours.length, height: 520 } });
  await sheet.setContent(`<body style="margin:0;display:flex">${hours.map((h) => `<img src="${got[h].pic}" width=240 height=520>`).join('')}`);
  await sheet.waitForTimeout(300);
  await sheet.screenshot({ path: process.env.SHOTS });
}
await browser.close();
process.exit(bad ? 1 : 0);
