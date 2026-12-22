// Does a note at the barline stand clear of the bard? (run 420, task 338.)
//
// The arriving note is the thing the player is reading at the moment they
// tap, so nothing should share its place on screen. Poses the busk (and the
// walk) at each stop, waits SETTLE_MS, then samples SAMPLES frames across the
// bard's own playing motion: every triangle of his visible meshes is
// projected to CSS px, and each head position from middle C up the staff is
// placed at the barline at full arrival size. Per screen:
//   gap    px from the edge of the head to the nearest bard surface inside
//          that head's height (negative = he is drawn inside its outline),
//          worst over the samples and the steps;
//   step   the staff step it happened on (0 = middle C, 2 = E, 6 = B);
//   part   which part of him it was. STEPS=1 also prints every step's gap.
// Every instrument is put in his hands in turn (INSTRUMENTS=lute,... picks).
// STRICT=1 exits 1 when a gap is under MIN_GAP px (default 0). ONLY=, POSES=,
// PHASES=, SHOTS=1. Needs `vite preview` on 4173.
import { launch, BASE_URL } from './browser.mjs';

const STRICT = process.env.STRICT === '1';
const MIN_GAP = Number(process.env.MIN_GAP ?? 0);
const SETTLE_MS = Number(process.env.SETTLE_MS ?? 3500);
const SAMPLES = Number(process.env.SAMPLES ?? 8);
const INSTRUMENTS = (process.env.INSTRUMENTS ?? 'lute,reed-flute,hand-drum,harp,hurdy-gurdy,bells').split(',');
const POSES = (process.env.POSES ?? '148.2').split(',').map(Number);
const PHASES = (process.env.PHASES ?? 'busking').split(',');
const ALL = [
  ['phone-portrait', { width: 390, height: 844, isMobile: true, hasTouch: true }],
  ['phone-landscape', { width: 844, height: 390, isMobile: true, hasTouch: true }],
  ['tablet-portrait', { width: 820, height: 1180, isMobile: true, hasTouch: true }],
  ['desktop', { width: 1280, height: 720 }],
];
const PROFILES = process.env.ONLY ? ALL.filter(([n]) => process.env.ONLY.split(',').includes(n)) : ALL;

function probe() {
  const STEPS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const STEP_M = 0.082, MIDDLE = 6, ARRIVAL = 1.14, RX = 28 / 128, RY = 21 / 128;
  const s = window.bard.stage;
  const n = s.notes;
  const cam = s.camera;
  cam.updateMatrixWorld(true);
  const V3 = cam.position.constructor;
  const px = (v) => [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight];
  const right = new V3().setFromMatrixColumn(cam.matrixWorld, 0);
  const up = new V3().setFromMatrixColumn(cam.matrixWorld, 1);
  const size = n.glyphMaterial.uniforms.uSize.value * ARRIVAL;
  const heads = STEPS.map((step) => {
    const p = new V3();
    n.pointOnLane(n.arcAt(1), p);
    p.y += (step - MIDDLE) * STEP_M * n.notationScale;
    const o = px(p.clone().project(cam));
    const r = px(p.clone().addScaledVector(right, size * RX).project(cam));
    const t = px(p.clone().addScaledVector(up, size * RY).project(cam));
    return { step, x: o[0], y: o[1], rx: Math.abs(r[0] - o[0]), ry: Math.abs(t[1] - o[1]), gap: Infinity, part: '' };
  });
  s.bard.group.updateMatrixWorld(true);
  s.bard.group.traverse((o) => {
    if (!o.isMesh || !o.visible) return;
    for (let p = o.parent; p; p = p.parent) if (!p.visible) return;
    let tag = '';
    for (let p = o; p && !tag; p = p.parent) {
      if (p === s.bard.instrumentPivot) tag = 'instrument';
      else if (p.name && p.name !== 'bard') tag = p.name.replace(/^bard-/, '');
    }
    const pos = o.geometry.attributes.position;
    const pts = [];
    for (let i = 0; i < pos.count; i++) pts.push(px(new V3(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(o.matrixWorld).project(cam)));
    const idx = o.geometry.index;
    const count = idx ? idx.count : pos.count;
    const at = (i) => pts[idx ? idx.getX(i) : i];
    for (let i = 0; i < count; i += 3) {
      const tri = [at(i), at(i + 1), at(i + 2)];
      for (const h of heads) {
        // The leftmost and rightmost of the triangle inside the head's height.
        let x0 = Infinity, x1 = -Infinity;
        const y0 = h.y - h.ry, y1 = h.y + h.ry;
        for (let k = 0; k < 3; k++) {
          const a = tri[k], b = tri[(k + 1) % 3];
          const lo = Math.max(y0, Math.min(a[1], b[1])), hi = Math.min(y1, Math.max(a[1], b[1]));
          if (lo > hi) continue;
          for (const y of [lo, hi]) {
            const f = a[1] === b[1] ? 0 : (y - a[1]) / (b[1] - a[1]);
            const x = a[0] + (b[0] - a[0]) * f;
            // Measured against the head's oval, not its box.
            const w = h.rx * Math.sqrt(Math.max(0, 1 - ((y - h.y) / h.ry) ** 2));
            x0 = Math.min(x0, x - w); x1 = Math.max(x1, x + w);
          }
        }
        if (x0 === Infinity) continue;
        const gap = x0 > h.x ? x0 - h.x : x1 < h.x ? h.x - x1 : -Math.min(h.x - x0, x1 - h.x);
        if (gap < h.gap) { h.gap = gap; h.part = tag || 'body'; }
      }
    }
  });
  return { phase: s.journey.phase, instrument: s.instrument().id ?? '', heads };
}

const browser = await launch();
const fails = [];
async function measure([name, { width, height, ...rest }]) {
  for (const phase of PHASES) for (const s of POSES) {
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, ...rest });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
    await page.goto(BASE_URL);
    await page.waitForFunction(() => window.bard?.stage, null, { timeout: 60000 });
    await page.evaluate((o) => window.bard.pose(o), { s, phase });
    await page.waitForTimeout(SETTLE_MS);
    // Every instrument on the one page: the shot is settled, only his hands change.
    for (const id of INSTRUMENTS) {
      await page.evaluate((id) => {
        const st = window.bard.stage;
        st.journey = { ...st.journey, instrumentId: id, totalMetres: 1e9,totalCoins: 1e9,totalEncounters: 1e9,campfires: 1e9 };
        const held = st.instrument();
        st.bard.setInstrument(held);
        st.notes.setInstrument(held);
      }, id);
      await page.waitForTimeout(500);
      let worst = null, r = null;
      const per = {};
      for (let i = 0; i < SAMPLES; i++) {
        r = await page.evaluate(probe);
        for (const h of r.heads) {
          if (!per[h.step] || h.gap < per[h.step].gap) per[h.step] = h;
          if (!worst || h.gap < worst.gap) worst = h;
        }
        await page.waitForTimeout(110);
      }
      const wrong = r.phase !== phase ? `PHASE ${r.phase}` : r.instrument !== id ? `HOLDS ${r.instrument}` : worst.gap < MIN_GAP ? 'TOUCHES' : '';
      if (wrong) fails.push(`${name} ${phase} s=${s} ${id}`);
      console.log(`${name.padEnd(16)} ${phase.padEnd(8)} s=${String(s).padEnd(6)} ${id.padEnd(12)} gap ${worst.gap.toFixed(1).padStart(6)} px on step ${worst.step} (${worst.part}), head ${(worst.rx * 2).toFixed(0)} px  ${wrong || 'ok'}`);
      if (process.env.STEPS === '1') console.log(`    by step: ${Object.values(per).map((h) => `${h.step}:${h.gap === Infinity ? '-' : h.gap.toFixed(0)}(${h.part})`).join(' ')}`);
    }
    if (process.env.SHOTS === '1') await page.screenshot({ path: `lute-${phase}-${s}-${name}.png` });
    await ctx.close();
  }
}
for (let i = 0; i < PROFILES.length; i += 2) await Promise.all(PROFILES.slice(i, i + 2).map(measure));
await browser.close();
console.log(fails.length ? `${fails.length} under ${MIN_GAP} px: ${fails.join(', ')}` : `note-lute: every arriving note is at least ${MIN_GAP} px clear of the bard`);
if (STRICT && fails.length) process.exit(1);
