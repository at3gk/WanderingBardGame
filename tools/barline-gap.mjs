// Does a note at the barline stand clear of the bard? (run 420, task 338.)
//
// The barline is where the player looks at the moment of the tap. Run 419
// saw, by eye, a low note on a portrait phone arrive touching the lute and
// the hand holding it. This measures it on the real meshes: poses a busk,
// waits SETTLE_MS, then for each instrument, over FRAMES moments of its
// playing sway, rasterises the bard's visible triangles at one CSS px and
// takes the distance to a full-size arriving head at each staff step.
//   gap    px from the head's outline to the nearest bard pixel, the worst
//          step and moment (negative = that many px of the head's half-width
//          lie over him);
//   cover  worst share of a head's area lying over (or under) him;
//   steps  every step whose head comes within CLEAR_PX (3) of him.
// Steps run LOW..HIGH (default -2..10, the lowest drawn note to the top line).
// Fails (exit 1) when any head is within CLEAR_PX.
//
// ONLY=<profile,...>, INSTRUMENTS=<id,...>, POSES=<s,...>, SHOTS=1. Needs `vite preview` on 4173.
import { launch, BASE_URL } from './browser.mjs';

const CLEAR_PX = 3;
const SETTLE_MS = Number(process.env.SETTLE_MS ?? 3500);
const FRAMES = 2;
const LOW = Number(process.env.LOW ?? -2);
const HIGH = Number(process.env.HIGH ?? 10);
const INSTRUMENTS = (process.env.INSTRUMENTS ?? 'lute,reed-flute,hand-drum,harp,hurdy-gurdy,bells').split(',');
const POSES = (process.env.POSES ?? '148.2').split(',').map(Number);
const ALL = [
  ['phone-portrait', { width: 390, height: 844, isMobile: true, hasTouch: true }],
  ['tablet-portrait', { width: 820, height: 1180, isMobile: true, hasTouch: true }],
  ['phone-landscape', { width: 844, height: 390, isMobile: true, hasTouch: true }],
  ['desktop', { width: 1280, height: 720 }],
];
const PROFILES = process.env.ONLY ? ALL.filter(([n]) => process.env.ONLY.split(',').includes(n)) : ALL;

function probe([LOW, HIGH]) {
  const s = window.bard.stage;
  const n = s.notes;
  const cam = s.camera;
  cam.updateMatrixWorld(true);
  const V3 = Object.getPrototypeOf(cam.position).constructor;
  const w = innerWidth;
  const h = innerHeight;
  const v = new V3();
  const px = (p) => {
    p.project(cam);
    return [((p.x + 1) / 2) * w, ((1 - p.y) / 2) * h];
  };
  const mask = new Uint8Array(w * h);
  s.bard.group.updateMatrixWorld(true);
  s.bard.group.traverse((o) => {
    if (!o.isMesh || !o.visible) return;
    for (let p = o.parent; p; p = p.parent) if (!p.visible) return;
    const pos = o.geometry.attributes.position;
    const idx = o.geometry.index;
    const pts = [];
    for (let i = 0; i < pos.count; i++) pts.push(px(v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld)));
    const count = idx ? idx.count : pos.count;
    for (let t = 0; t + 2 < count; t += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => pts[idx ? idx.getX(t + k) : t + k]);
      const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      if (Math.abs(area) < 1e-6) continue;
      const x1 = Math.min(w - 1, Math.ceil(Math.max(a[0], b[0], c[0])));
      const y1 = Math.min(h - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
      for (let y = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))); y <= y1; y++) {
        for (let x = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))); x <= x1; x++) {
          const X = x + 0.5, Y = y + 0.5;
          const u = ((b[0] - X) * (c[1] - Y) - (b[1] - Y) * (c[0] - X)) / area;
          const q = ((c[0] - X) * (a[1] - Y) - (c[1] - Y) * (a[0] - X)) / area;
          if (u >= 0 && q >= 0 && u + q <= 1) mask[y * w + x] = 1;
        }
      }
    }
  });
  // The head as the atlas draws it: 28 x 21 of a 128 px cell, swollen 1.14
  // at the barline (SongNotes HEAD_RX, HEAD_RY, ARRIVAL_SWELL).
  const right = new V3().setFromMatrixColumn(cam.matrixWorld, 0);
  const size = n.glyphMaterial.uniforms.uSize.value * 1.14;
  const at = new V3();
  n.pointOnLane(0, at);
  const middle = at.y;
  const out = [];
  for (let step = LOW; step <= HIGH; step++) {
    at.y = middle + (step - 6) * 0.082 * n.notationScale;
    const [cx, cy] = px(at.clone());
    const cell = px(at.clone().addScaledVector(right, size))[0] - cx;
    const rx = (cell * 28) / 128, ry = (cell * 21) / 128;
    let gap = 60, over = 0, all = 0;
    for (let y = Math.max(0, Math.floor(cy - ry - 60)); y < Math.min(h, cy + ry + 60); y++) {
      for (let x = Math.max(0, Math.floor(cx - rx - 60)); x < Math.min(w, cx + rx + 60); x++) {
        const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
        const k = Math.hypot(dx / rx, dy / ry);
        if (k <= 1) all++;
        if (!mask[y * w + x]) continue;
        if (k <= 1) over++;
        gap = Math.min(gap, Math.hypot(dx, dy) * (1 - 1 / Math.max(k, 1e-3)));
      }
    }
    out.push({ step, gap, cover: over / all });
  }
  return out;
}

const browser = await launch();
const fails = [];
async function measure([name, { width, height, ...rest }]) {
  const lines = [];
  for (const s of POSES) {
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, ...rest });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
    await page.goto(BASE_URL);
    await page.waitForFunction(() => window.bard?.stage, null, { timeout: 60000 });
    await page.evaluate((s) => window.bard.pose({ s, phase: 'busking' }), s);
    await page.waitForTimeout(SETTLE_MS);
    for (const id of INSTRUMENTS) {
      await page.evaluate((id) => {
        const stage = window.bard.stage;
        // Unlocks are read off the totals, so a fresh save holds only the lute.
        const far = { totalMetres: 1e6, totalCoins: 1e6, totalEncounters: 1e3, campfires: 1e3 };
        stage.journey = { ...stage.journey, ...far, instrumentId: id };
        const held = stage.instrument();
        if (held.id !== id) throw new Error(`holding ${held.id}, wanted ${id}`);
        stage.bard.setInstrument(held);
      }, id);
      const worst = new Map();
      for (let f = 0; f < FRAMES; f++) {
        await page.waitForTimeout(200);
        for (const r of await page.evaluate(probe, [LOW, HIGH])) {
          const was = worst.get(r.step) ?? { gap: Infinity, cover: 0 };
          worst.set(r.step, { gap: Math.min(was.gap, r.gap), cover: Math.max(was.cover, r.cover) });
        }
      }
      const near = [...worst].filter(([, r]) => r.gap < CLEAR_PX).map(([step]) => step);
      const gap = Math.min(...[...worst.values()].map((r) => r.gap));
      const cover = Math.max(...[...worst.values()].map((r) => r.cover));
      if (near.length) fails.push(`${name} ${id}`);
      lines.push(
        `${name.padEnd(16)} s=${String(s).padEnd(6)} ${id.padEnd(12)} gap ${gap.toFixed(0).padStart(4)} px  cover ${(cover * 100).toFixed(0).padStart(3)}%  steps [${near}]  ${near.length ? 'FAIL' : 'ok'}`,
      );
      if (process.env.SHOTS === '1') await page.screenshot({ path: `barline-${id}-${s}-${name}.png` });
    }
    await ctx.close();
  }
  console.log(lines.join('\n'));
}
// Two screens at a time, as note-lead.mjs: the software renderer still settles.
for (let i = 0; i < PROFILES.length; i += 2) await Promise.all(PROFILES.slice(i, i + 2).map(measure));
await browser.close();
console.log(fails.length ? `FAIL: ${fails.length} (${fails.join(', ')})` : 'barline-gap: every arriving head stands clear of the bard');
process.exit(fails.length ? 1 : 0);
