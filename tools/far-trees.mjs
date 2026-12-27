// Do far trees sink into the hill behind them? (M58, run 488.)
//
// They used to glow: haze pulled them toward the sky's own brightness while the
// painted hills behind stand at half of it. For each place on the road (PLACES,
// shares of its length, each at its own hour) this draws the frame three ways:
// as shipped, with the haze off (what changes is far away), and with the sky
// alone (what stands behind). Over the far things that rise past the horizon it
// prints how much lighter they are than what they cover, in L*, and the share
// of them that is lighter by over 4. Fails when that share passes MAX_GLOW
// (0.05). VIEWPORT (360x740), SHOTS=dir. About 8 s; needs `vite preview` on 4173.
import { launch, BASE_URL } from './browser.mjs';

const [width, height] = (process.env.VIEWPORT ?? '360x740').split('x').map(Number);
const PLACES = (process.env.PLACES ?? '0.1,0.3,0.5,0.62,0.7,0.78,0.86,0.93').split(',').map(Number);
const MAX_GLOW = Number(process.env.MAX_GLOW ?? 0.05);
const SHOTS = process.env.SHOTS;

function read(place) {
  const { app, stage: st } = window.bard;
  st.hud.putSignAway();
  const s = st.road.lengthM * place;
  st.pose({ s, phase: 'walking' });
  // The walk sets its own hour from how far along it is.
  for (let i = 0; i < 40; i++) st.update(1 / 20);
  st.rig.cut();
  st.render(0, 1 / 60);
  const el = app.renderer.domElement;
  const c = document.createElement('canvas');
  c.width = el.width;
  c.height = el.height;
  const g = c.getContext('2d', { willReadFrequently: true });
  const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const draw = () => {
    app.renderFrame(st.scene, st.camera);
    g.drawImage(el, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    const L = new Float32Array(c.width * c.height);
    for (let i = 0; i < L.length; i++) {
      const y = 0.2126 * lin(d[i * 4]) + 0.7152 * lin(d[i * 4 + 1]) + 0.0722 * lin(d[i * 4 + 2]);
      L[i] = y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y;
    }
    return L;
  };
  const G = app.globals;
  const shown = draw();
  const shot = c.toDataURL('image/png');
  const [near, far] = [G.uFogNear.value, G.uFogFar.value];
  G.uFogNear.value = 1e5;
  G.uFogFar.value = 2e5;
  const clear = draw();
  G.uFogNear.value = near;
  G.uFogFar.value = far;
  const hidden = [];
  st.scene.traverse((o) => {
    if ((o.isMesh || o.isPoints) && o !== st.sky.mesh && o.visible) hidden.push(o);
  });
  for (const o of hidden) o.visible = false;
  const behind = draw();
  for (const o of hidden) o.visible = true;
  // The row the horizon is on: a point a long way off at the eye's own height.
  const eye = st.camera.position.clone();
  const ahead = st.camera.getWorldDirection(eye.clone()).setY(0).normalize();
  const row = ((1 - eye.addScaledVector(ahead, 1e4).project(st.camera).y) / 2) * c.height;
  let [n, sum, glow] = [0, 0, 0];
  for (let i = 0; i < Math.floor(row) * c.width; i++) {
    if (Math.abs(shown[i] - clear[i]) < 5 || Math.abs(clear[i] - behind[i]) < 5) continue;
    n++;
    sum += shown[i] - behind[i];
    if (shown[i] - behind[i] > 4) glow++;
  }
  return { n, mean: sum / Math.max(n, 1), glow: glow / Math.max(n, 1), hour: st.shownDayFraction, shot };
}

let failed = false;
const browser = await launch();
try {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => {
    failed = true;
    console.log('PAGEERROR', e.message);
  });
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage, null, { timeout: 30000 });
  for (const place of PLACES) {
    const r = await page.evaluate(read, place);
    // Too few far pixels to say anything about.
    const ok = r.n < 200 || r.glow <= MAX_GLOW;
    if (!ok) failed = true;
    console.log(`${ok ? 'ok  ' : 'FAIL'} at ${place.toFixed(2)} hour ${r.hour.toFixed(2)}  far px ${String(r.n).padStart(6)}  lighter by ${r.mean.toFixed(1)} L*  glowing ${(r.glow * 100).toFixed(0)}%`);
    if (SHOTS) (await import('node:fs')).writeFileSync(`${SHOTS}/far-${place}.png`, Buffer.from(r.shot.split(',')[1], 'base64'));
  }
} finally {
  await browser.close();
}
process.exit(failed ? 1 : 0);
