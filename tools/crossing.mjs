// crossing: what a slow phone pays when the bard walks into the next 60 m of road.
//
// The ground there is built as he comes, and what he nears gets its grass and
// ferns. On a phone drawing 20 frames a second that must not land in one frame.
// Walks over five of those edges at 20 frames a second, three steps a frame, and
// prints the most work (CPU, 4x slower) one frame did at each, and how many
// chunks were built in it. Exits 1 if one frame built more than one.
//
// The times compare builds on one machine (BARD_URL picks the build).
import { launch, BASE_URL } from './browser.mjs';

const browser = await launch();
const page = await browser.newPage({ viewport: { width: 360, height: 740 } });
await page.addInitScript(() => localStorage.setItem('wb.quality.v1', 'low'));
await page.goto(BASE_URL, { waitUntil: 'load' });
await page.waitForFunction(() => window.bard?.app?.framesDrawn > 1, null, { timeout: 60000 });
const cdp = await page.context().newCDPSession(page);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
const rows = await page.evaluate(() => {
  const { app, stage, pose } = window.bard;
  app.stop();
  app.clock.getDelta = () => 0.05;
  let spent = 0;
  let built = 0;
  const update = stage.update.bind(stage);
  stage.update = (dt, at) => {
    const t = performance.now();
    update(dt, at);
    spent += performance.now() - t;
  };
  const build = stage.world.buildChunk.bind(stage.world);
  stage.world.buildChunk = (...of) => {
    built += 1;
    return build(...of);
  };
  const out = [];
  for (const edge of [180, 240, 300, 420, 480]) {
    pose({ s: edge - 1, dayFraction: 0.5, phase: 'walking' });
    // The jump there builds everything; let that finish first.
    for (let i = 0; i < 12; i++) update(1 / 60, app.elapsedMs / 1000);
    const frames = [];
    for (let i = 0; i < 40; i++) {
      spent = 0;
      built = 0;
      app.frame();
      frames.push({ spent, built });
    }
    out.push({
      edge,
      worst: Math.max(...frames.map((f) => f.spent)),
      most: Math.max(...frames.map((f) => f.built)),
      all: frames.reduce((n, f) => n + f.built, 0),
    });
  }
  return out;
});
await browser.close();
for (const r of rows) console.log(`${r.edge} m: worst frame ${r.worst.toFixed(0)} ms, ${r.most} built in one frame, ${r.all} in all`);
const crossed = rows.filter((r) => r.all > 0).length;
if (crossed < 3) console.log('He hardly crossed an edge: nothing was measured.');
process.exitCode = crossed < 3 || rows.some((r) => r.most > 1) ? 1 : 0;
