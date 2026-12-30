// frame-cost: what a frame of the live loop costs while the bard walks.
//
// Steps the game at a pretended 60 Hz and waits for the GPU after each frame.
// Headless runs on a software rasteriser, so compare two builds measured one
// after the other (BARD_URL picks the build) and read the ratio. The draw and
// triangle counts are exact on any machine.
//
// Usage: node frame-cost.mjs [tier=medium] [width=390] [height=844] [frames=45]
// AT=<metres> stands somewhere else than 181 m. DATE=2026-12-31 walks that day's road.
import { launch, BASE_URL } from './browser.mjs';

const [tier = 'medium', width = 390, height = 844, frames = 45] = process.argv.slice(2);
const browser = await launch();
const page = await browser.newPage({ viewport: { width: +width, height: +height } });
await page.addInitScript((t) => localStorage.setItem('wb.quality.v1', t), tier);
if (process.env.DATE) await page.clock.setFixedTime(new Date(`${process.env.DATE}T12:00:00Z`));
await page.goto(BASE_URL, { waitUntil: 'load' });
await page.waitForFunction(() => window.bard?.app?.framesDrawn > 1, null, { timeout: 60000 });
const r = await page.evaluate(([frames, at]) => {
  const { app, stage, pose } = window.bard;
  app.stop();
  pose({ s: at, dayFraction: 0.5, phase: 'walking' });
  // A posed jump swings the sun for a second or two; measure after it settles.
  for (let i = 0; i < 240; i++) {
    stage.update(1 / 60, app.elapsedMs / 1000 + i / 60);
    stage.render?.(0, 1 / 60);
  }
  const { renderer } = app;
  const gl = renderer.getContext();
  const px = new Uint8Array(4);
  renderer.info.autoReset = false;
  app.clock.getDelta = () => 1 / 60;
  const times = [];
  let calls = 0;
  let triangles = 0;
  for (let i = 0; i < frames + 5; i++) {
    renderer.info.reset();
    const t = performance.now();
    app.frame();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    if (i < 5) continue;
    times.push(performance.now() - t);
    calls += renderer.info.render.calls;
    triangles += renderer.info.render.triangles;
  }
  const mean = times.reduce((a, b) => a + b, 0) / frames;
  times.sort((a, b) => a - b);
  return { mean, median: times[frames >> 1], worst: times[frames - 1], calls: calls / frames, triangles: triangles / frames };
}, [+frames, +(process.env.AT ?? 181)]);
console.log(
  `${tier} ${width}x${height}: mean ${r.mean.toFixed(0)} ms, median ${r.median.toFixed(0)}, worst ${r.worst.toFixed(0)}` +
    ` | per frame ${r.calls.toFixed(0)} draws, ${(r.triangles / 1000).toFixed(0)}k triangles`,
);
await browser.close();
