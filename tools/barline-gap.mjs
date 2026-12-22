// Can a note at the barline be read past the bard? (run 420, task 338.)
//
// The arriving note is the one to tap. On a phone held upright its barline
// stands beside the bard's hands, and his instrument is nearer the camera, so
// until run 420 a lute, flute or drum was drawn over the letter. Poses a busk
// (or PHASES) on every viewport, waits SETTLE_MS, then over SAMPLES moments
// (he sways and strums) fills the triangles of his visible meshes into a
// CSS-pixel depth mask and compares it with the full-size head at the
// barline, for each staff step from B3 (-1, the lowest note in either book)
// to TOP. Reported, worst moment per step:
//   hid   share of the head drawn behind him: the fault;
//   over  share of the head in front of him (it reads, but not on paper);
//   gap   px from the head's outline to his nearest pixel, when neither.
// `lead` is the most any of him stands nearer the camera than a head he
// overlaps, in metres: what GLYPH_DEPTH_PULL_M in SongNotes has to beat.
// The ledger line and stem are not counted, only the head.
// Exits 1 when any head is hidden by more than MAX_HID (default 0).
//
// ONLY=<profile,...>, PHASES=busking,walking, POSES=<s,...>,
// INSTRUMENTS=lute,harp or all (default: whatever the visit carries),
// SHOTS=1. Needs `vite preview` on 4173 (or BARD_URL).
import { launch, BASE_URL } from './browser.mjs';

const MAX_HID = Number(process.env.MAX_HID ?? 0);
const SETTLE_MS = Number(process.env.SETTLE_MS ?? 3500);
const SAMPLES = Number(process.env.SAMPLES ?? 5);
const TOP = Number(process.env.TOP ?? 8);
const PHASES = (process.env.PHASES ?? 'busking').split(',');
const POSES = (process.env.POSES ?? '148.2').split(',').map(Number);
const EVERY = 'lute,reed-flute,hand-drum,harp,hurdy-gurdy,bells';
const INSTRUMENTS = (process.env.INSTRUMENTS === 'all' ? EVERY : (process.env.INSTRUMENTS ?? '')).split(',');
const ALL = [
  ['phone-portrait', { width: 390, height: 844, isMobile: true, hasTouch: true }],
  ['phone-landscape', { width: 844, height: 390, isMobile: true, hasTouch: true }],
  ['tablet-portrait', { width: 820, height: 1180, isMobile: true, hasTouch: true }],
  ['desktop', { width: 1280, height: 720 }],
];
const PROFILES = process.env.ONLY ? ALL.filter(([n]) => process.env.ONLY.split(',').includes(n)) : ALL;

function probe(TOP) {
  const s = window.bard.stage;
  const n = s.notes;
  const cam = s.camera;
  cam.updateMatrixWorld(true);
  const V3 = cam.position.constructor;
  const w = innerWidth;
  const h = innerHeight;
  // Screen x, y in CSS px, then one over the depth in metres.
  const px = (v) => {
    const depth = -v.clone().applyMatrix4(cam.matrixWorldInverse).z;
    v.project(cam);
    return [((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h, 1 / depth];
  };
  // The nearest of him at each pixel, as one over metres; 0 is not him.
  const mask = new Float32Array(w * h);
  s.bard.group.updateMatrixWorld(true);
  s.bard.group.traverse((o) => {
    if (!o.isMesh) return;
    for (let p = o; p; p = p.parent) if (!p.visible) return;
    const pos = o.geometry.attributes.position;
    const pts = [];
    for (let i = 0; i < pos.count; i++) pts.push(px(new V3(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(o.matrixWorld)));
    const index = o.geometry.index;
    const count = index ? index.count : pos.count;
    for (let i = 0; i + 2 < count; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => pts[index ? index.getX(i + k) : i + k]);
      const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      if (Math.abs(area) < 1e-6) continue;
      const x1 = Math.min(w - 1, Math.max(a[0], b[0], c[0]));
      const y1 = Math.min(h - 1, Math.max(a[1], b[1], c[1]));
      for (let y = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))); y <= y1; y++) {
        for (let x = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))); x <= x1; x++) {
          const X = x + 0.5;
          const Y = y + 0.5;
          const u = ((b[0] - X) * (c[1] - Y) - (b[1] - Y) * (c[0] - X)) / area;
          const v = ((c[0] - X) * (a[1] - Y) - (c[1] - Y) * (a[0] - X)) / area;
          if (u < 0 || v < 0 || u + v > 1) continue;
          const inv = u * a[2] + v * b[2] + (1 - u - v) * c[2];
          if (inv > mask[y * w + x]) mask[y * w + x] = inv;
        }
      }
    }
  });
  // The head as SongNotes draws it: HEAD_RX 28 and HEAD_RY 21 of a 128 px
  // cell, swelled by ARRIVAL_SWELL, one step 0.082 m, middle line step 6.
  const at = new V3();
  n.pointOnLane(0, at);
  const cell = n.glyphMaterial.uniforms.uSize.value * 1.14;
  const right = new V3().setFromMatrixColumn(cam.matrixWorld, 0);
  const lift = n.glyphMaterial.uniforms.uFront.value + (n.glyphMaterial.uniforms.uDepthPull?.value ?? 0);
  const steps = [];
  for (let step = -1; step <= TOP; step++) {
    const c3 = at.clone();
    c3.y += (step - 6) * 0.082 * n.notationScale;
    const [ex] = px(c3.clone().addScaledVector(right, cell));
    const [cx, cy, inv] = px(c3);
    const rx = (Math.abs(ex - cx) * 28) / 128;
    const ry = (rx * 21) / 28;
    let inside = 0;
    let over = 0;
    let hid = 0;
    let lead = 0;
    let gap = 999;
    for (let y = Math.max(0, Math.floor(cy - ry - 60)); y < Math.min(h, cy + ry + 60); y++) {
      for (let x = Math.max(0, Math.floor(cx - rx - 60)); x < Math.min(w, cx + rx + 60); x++) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        const k = Math.hypot(dx / rx, dy / ry);
        if (k <= 1) inside++;
        if (!mask[y * w + x]) continue;
        if (k <= 1) {
          const d = 1 / inv - 1 / mask[y * w + x];
          lead = Math.max(lead, d);
          if (d > lift) hid++;
          else over++;
        }
        gap = Math.min(gap, k <= 1 ? 0 : Math.hypot(dx, dy) * (1 - 1 / k));
      }
    }
    steps.push({ gap, over: over / inside, hid: hid / inside, lead, x: cx / w, rx });
  }
  return { phase: s.journey.phase, steps };
}

const browser = await launch();
const fails = [];
async function measure([name, { width, height, ...rest }]) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, ...rest });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage, null, { timeout: 60000 });
  for (const phase of PHASES) {
    for (const s of POSES) {
      await page.evaluate((o) => window.bard.pose(o), { s, phase });
      await page.waitForTimeout(SETTLE_MS);
      for (const instrument of INSTRUMENTS) {
        // Only the body in his hands changes; the camera is already settled.
        if (instrument) {
          await page.evaluate((id) => window.bard.stage.bard.setInstrument({ id }), instrument);
          await page.waitForTimeout(500);
        }
        let worst = null;
        let seen = phase;
        for (let i = 0; i < SAMPLES; i++) {
          const r = await page.evaluate(probe, TOP);
          if (r.phase !== phase) seen = r.phase;
          worst = worst
            ? worst.map((a, k) => ({
                ...a,
                gap: Math.min(a.gap, r.steps[k].gap),
                over: Math.max(a.over, r.steps[k].over),
                hid: Math.max(a.hid, r.steps[k].hid),
                lead: Math.max(a.lead, r.steps[k].lead),
              }))
            : r.steps;
          await page.waitForTimeout(130);
        }
        const bad = seen !== phase || worst.some((r) => r.hid > MAX_HID);
        const label = `${name} ${phase} s=${s}${instrument ? ' ' + instrument : ''}`;
        if (bad) fails.push(label);
        console.log(
          `${label.padEnd(42)} head ${(worst[0].rx * 2).toFixed(0)} px at x ${worst[0].x.toFixed(2)}  lead ${Math.max(...worst.map((r) => r.lead)).toFixed(2)} m  ${seen !== phase ? `phase ${seen} ` : ''}${bad ? 'FAIL' : 'ok'}\n    ` +
            worst.map((r, k) => `${'BCDEFGA'[k % 7]}${3 + Math.floor((k + 6) / 7)} ${r.hid ? `hid ${(r.hid * 100).toFixed(0)}%` : r.over ? `over ${(r.over * 100).toFixed(0)}%` : `${r.gap > 60 ? '60+' : r.gap.toFixed(0)} px`}`).join('  '),
        );
        if (process.env.SHOTS === '1') await page.screenshot({ path: `barline-${label.replace(/[ =]+/g, '-')}.png` });
      }
    }
  }
  await ctx.close();
}
// Two screens at a time, as note-lead.mjs does.
for (let i = 0; i < PROFILES.length; i += 2) await Promise.all(PROFILES.slice(i, i + 2).map(measure));
await browser.close();
console.log(fails.length ? `FAIL: ${fails.length} (${fails.join(', ')})` : 'barline-gap: no arriving head is hidden by the bard');
process.exit(fails.length ? 1 : 0);
