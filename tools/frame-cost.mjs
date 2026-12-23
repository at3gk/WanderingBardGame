// frame-cost — what one frame costs, and which passes it goes on.
//
// Draws the same held frame over and over and waits for the GPU each time (a
// one-pixel read back), so the number is the frame and not the queue. Headless
// runs on a software rasteriser: read the RATIO between two builds or two
// passes, never the milliseconds, and never as a claim about a phone.
//
// Usage: node frame-cost.mjs [tier=medium] [width=390] [height=844]
import { launch, BASE_URL } from './browser.mjs';

const tier = process.argv[2] ?? 'medium';
const width = Number(process.argv[3] ?? 390);
const height = Number(process.argv[4] ?? 844);

const browser = await launch();
const page = await browser.newPage({ viewport: { width, height } });
await page.addInitScript((t) => localStorage.setItem('wb.quality.v1', t), tier);
await page.goto(BASE_URL, { waitUntil: 'load' });
await page.waitForFunction(() => window.bard?.app?.framesDrawn > 1, null, { timeout: 60000 });
const result = await page.evaluate(() => {
  const { app, stage, pose } = window.bard;
  app.stop();
  pose({ s: 420, dayFraction: 0.5, phase: 'walking' });
  stage.update(1 / 60, 1);
  stage.render?.(0, 1 / 60);
  const gl = app.renderer.getContext();
  const px = new Uint8Array(4);
  const finish = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  const draw = () => app.renderFrame(stage.scene, stage.camera, 1 / 60);
  const median = (xs) => xs.sort((a, b) => a - b)[Math.floor(xs.length / 2)];
  for (let i = 0; i < 3; i++) { draw(); finish(); }
  const whole = [];
  for (let i = 0; i < 7; i++) {
    const t = performance.now();
    draw();
    finish();
    whole.push(performance.now() - t);
  }
  // Then again with a wait after every render call, to split it up.
  const real = app.renderer.render.bind(app.renderer);
  const spent = {};
  const calls = {};
  app.renderer.render = (scene, camera) => {
    const target = app.renderer.getRenderTarget();
    const t = performance.now();
    real(scene, camera);
    const p = new Uint16Array(4);
    if (target) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.HALF_FLOAT, p);
    else finish();
    const f = scene.children?.[0]?.material?.fragmentShader ?? '';
    const key = scene === stage.scene ? 'scene'
      : /SPLIT|tLut/.test(f) ? 'composite'
      : /uSunView/.test(f) ? 'occlusion'
      : /tHistory/.test(f) ? 'temporal'
      : /MOTION_SAMPLES/.test(f) ? 'motion blur'
      : /uThreshold|c \/ 16\.0/.test(f) ? 'bloom'
      : /SHAFT/.test(f) ? 'shafts'
      : /exp\(-abs\(s\.b/.test(f) ? 'occlusion blur'
      : scene.overrideMaterial ? 'velocity'
      : camera.isOrthographicCamera ? 'other' : target?.isWebGLCubeRenderTarget ? 'environment' : 'overlay';
    spent[key] = (spent[key] ?? 0) + performance.now() - t;
    calls[key] = (calls[key] ?? 0) + 1;
  };
  for (let i = 0; i < 4; i++) draw();
  app.renderer.render = real;
  return {
    whole: median(whole),
    passes: Object.fromEntries(Object.entries(spent).map(([k, v]) => [k, +(v / 4).toFixed(1)])),
  };
});
console.log(`${tier} ${width}x${height}: ${result.whole.toFixed(0)} ms per frame (software GL)`);
for (const [name, ms] of Object.entries(result.passes)) console.log(`  ${name.padEnd(15)} ${ms}`);
await browser.close();
