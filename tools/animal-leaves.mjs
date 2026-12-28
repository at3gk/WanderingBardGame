// What each animal does when the bard walks on (M91, run 520).
//
// Stands each one at a meeting in the real shot, walks on, and follows it on the game's
// own clock. A bird must be on its wings, inside the frame and clear of the staff's paper from
// when the camera has come round until SEEN s (2.4; the kingfisher 1.6); everybody else must not
// move a centimetre. SHOTS=dir keeps a strip of pictures of each. ONLY=id,id. VIEWPORT=360x740.
// Usage: npm run build && npx vite preview --port 4173 &  node tools/animal-leaves.mjs
import { build } from 'esbuild';
import { launch, BASE_URL } from './browser.mjs';

const { outputFiles } = await build({
  entryPoints: [new URL('../src/core/encounters.ts', import.meta.url).pathname], bundle: true, write: false, format: 'esm',
});
const { ENCOUNTERS } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`);
const BIRDS = ['answering-owl', 'nightingale', 'kingfisher'];
const IDS = process.env.ONLY?.split(',') ?? ['listening-fox', 'still-deer', 'standing-heron', ...BIRDS];
const [width, height] = (process.env.VIEWPORT ?? '360x740').split('x').map(Number);
const SHOTS = process.env.SHOTS;
const TIMES = [0, 0.25, 0.5, 0.8, 1.2, 1.7, 2.2, 3];
const browser = await launch();
let failed = false;
try {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: SHOTS ? 2 : 1, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { failed = true; console.log('PAGEERROR', e.message); });
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage?.beats?.length, null, { timeout: 60000 });
  await page.touchscreen.tap(width / 2, height * 0.75);
  for (const [n, id] of IDS.entries()) {
    const def = ENCOUNTERS.find((d) => d.id === id);
    const [open, close] = def.window ?? [0.3, 0.5];
    await page.evaluate(({ def, day, n }) => {
      const st = window.bard.stage;
      const stops = st.road.stops.filter((x) => x.kind === 'encounter' || x.kind === 'crossroads');
      const stop = stops[n % stops.length];
      st.pose({ s: stop.s - 0.5, dayFraction: day });
      st.currentStop = stop;
      const real = st.startEncounter;
      st.startEncounter = () => def;
      st.setPhase('encounter');
      st.startEncounter = real;
      st.holdSec = 600;
      st.rig.cut();
      st.shownFacing = st.facing;
    }, { def, day: (open + close) / 2, n });
    await page.waitForFunction(() => window.bard.stage.holdSec < 599, null, { timeout: 60000 });
    const { seen, pics } = await page.evaluate(async ({ TIMES, shots }) => {
      const st = window.bard.stage;
      const el = st.app.renderer.domElement;
      const { group } = st.creatures.get(st.creatureDrift.figure);
      const from = group.position.clone();
      const clock = () => st.app.globals.uTime.value;
      const [t0, seen, pics, left] = [clock(), [], [], [...TIMES]];
      st.resume();
      while (clock() - t0 < 3.2) {
        await new Promise((r) => requestAnimationFrame(r));
        const t = clock() - t0;
        const v = group.position.clone();
        let wings = false;
        group.traverse((o) => { if (o.name === 'wing' && o.visible) wings = true; });
        v.y += 0.8;
        v.project(st.camera);
        seen.push({ t, x: (v.x + 1) / 2, y: (1 - v.y) / 2, z: v.z, wings, there: group.visible, moved: group.position.distanceTo(from) });
        if (shots && t >= left[0]) {
          left.shift();
          st.app.renderFrame(st.scene, st.camera);
          const c = document.createElement('canvas');
          [c.width, c.height] = [360, 480];
          const g = c.getContext('2d');
          g.drawImage(el, 0, el.height * 0.14, el.width, (el.width * 480) / 360, 0, 0, 360, 480);
          // And the animal itself, three times as large, in the corner.
          const [w, now] = [el.width / 6, seen.at(-1)];
          g.drawImage(el, now.x * el.width - w / 2, now.y * el.height - w / 2, w, w, 0, 300, 180, 180);
          pics.push({ t: t.toFixed(2), url: c.toDataURL('image/png') });
        }
      }
      return { seen, pics };
    }, { TIMES, shots: Boolean(SHOTS) });
    const bad = [];
    if (BIRDS.includes(id)) {
      const until = Number(process.env.SEEN ?? (id === 'kingfisher' ? 1.6 : 2.4));
      const flown = seen.filter((f) => f.t > 0.1 && f.t < until);
      const out = flown.filter((f) => !f.there || f.z > 1 || f.x < 0.03 || f.x > 0.97 || f.y < 0.02 || f.y > 0.62);
      if (out.length) bad.push(`out of the picture ${out.length} of ${flown.length} frames (${out[0].t.toFixed(1)} to ${out.at(-1).t.toFixed(1)} s)`);
      if (flown.some((f) => !f.wings)) bad.push('no wings');
    } else {
      const moved = Math.max(...seen.map((f) => f.moved));
      if (moved > 0.01) bad.push(`slid ${moved.toFixed(2)} m`);
    }
    if (bad.length) failed = true;
    const at = [0.3, 0.6, 1, 1.4, 1.8, 2.3, 3].map((t) => seen.find((f) => f.t >= t)).filter(Boolean);
    console.log(`${bad.length ? 'FAIL' : 'ok  '} ${id.padEnd(15)} ${at.map((f) => `${f.t.toFixed(1)}s ${f.x.toFixed(2)},${f.y.toFixed(2)}`).join('  ')}  ${bad.join('; ')}`);
    if (SHOTS) {
      const sheet = await browser.newPage({ viewport: { width: 1440, height: 960 } });
      await sheet.setContent(`<body style="margin:0;display:flex;flex-wrap:wrap">${pics.map((p) => `<div style="position:relative;width:360px;height:480px"><img src="${p.url}"><b style="position:absolute;left:4px;top:4px;color:#fff;background:#000">${p.t}</b></div>`).join('')}`);
      await sheet.screenshot({ path: `${SHOTS}/leave-${id}.png` });
      await sheet.close();
    }
  }
} finally {
  await browser.close();
}
process.exit(failed ? 1 : 0);
