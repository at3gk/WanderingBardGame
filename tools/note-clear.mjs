// Does a note at the barline stand clear of the bard? (run 420, task 338.)
//
// The barline is where the player looks to time a tap, so a head that lands
// on the lute or the strumming hand is hard to read at the one moment it
// matters. Poses a busk (or the walk) on every viewport, then over
// FRAMES samples of his playing (the arm swings) puts a full-size head at the
// barline on each staff step and measures it against every visible triangle
// of the bard, in the live camera. Reported per pose:
//   gap    least CSS px between the head's edge and the bard, over all steps
//          and samples (negative = the head is over him);
//   step   the staff step it happens on (0 = middle C) and the part it meets;
//   steps  how many of the steps 0..LAST_STEP touch him at some sample;
//   by step  the least gap on each step from middle C up, px;
//   head   the head's width at the barline, CSS px;
//   bar    the barline's x, 0..1 of the width;
//   side   metres the barline stands off the road's centre;
//   lane   lane length as a share of the full lane.
// Fails (exit 1) when any gap is under MIN_GAP px (default 0:
// the head is over him). For the walk
// use PHASES=walking with POSES away from a busking stop (e.g. 60), or the
// bard stops to busk before the measurement.
//
// ONLY=<profile,...>, POSES=<s,...>, PHASES=busking,walking, SHOTS=1.
// Needs `vite preview` on 4173 (or BARD_URL).
import { launch, BASE_URL } from './browser.mjs';

const MIN_GAP = Number(process.env.MIN_GAP ?? 0);
const SETTLE_MS = Number(process.env.SETTLE_MS ?? 3500);
const FRAMES = Number(process.env.FRAMES ?? 16);
const LAST_STEP = 12;
const SWELL = 1.14; // SongNotes' ARRIVAL_SWELL
const POSES = (process.env.POSES ?? '148.2,404').split(',').map(Number);
const PHASES = (process.env.PHASES ?? 'busking').split(',');
const ALL = [
  ['phone-portrait', { width: 390, height: 844, isMobile: true, hasTouch: true }],
  ['phone-landscape', { width: 844, height: 390, isMobile: true, hasTouch: true }],
  ['tablet-portrait', { width: 820, height: 1180, isMobile: true, hasTouch: true }],
  ['desktop', { width: 1280, height: 720 }],
];
const PROFILES = process.env.ONLY ? ALL.filter(([n]) => process.env.ONLY.split(',').includes(n)) : ALL;

async function probe({ FRAMES, LAST_STEP, SWELL }) {
  const stage = window.bard.stage;
  const n = stage.notes;
  const camera = stage.camera;
  const V3 = Object.getPrototypeOf(camera.position).constructor;
  const w = innerWidth, h = innerHeight;
  const px = (v) => {
    v.project(camera);
    return [((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h, v.z];
  };
  /** Distance from the origin to a triangle, 0 inside it. */
  const triDist = (t) => {
    let inside = true, sign = 0, best = Infinity;
    for (let i = 0; i < 3; i++) {
      const [ax, ay] = t[i], [bx, by] = t[(i + 1) % 3];
      const dx = bx - ax, dy = by - ay;
      const c = dx * -ay - dy * -ax;
      if (c !== 0) { if (sign && Math.sign(c) !== sign) inside = false; sign = sign || Math.sign(c); }
      const u = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
      best = Math.min(best, Math.hypot(ax + u * dx, ay + u * dy));
    }
    return inside && sign ? 0 : best;
  };
  const out = { low: [], gap: Infinity, touched: new Set(), phase: stage.journey.phase };
  for (let f = 0; f < FRAMES; f++) {
    await new Promise((r) => setTimeout(r, 90));
    await new Promise((r) => requestAnimationFrame(r));
    camera.updateMatrixWorld(true);
    stage.bard.group.updateMatrixWorld(true);
    const tris = [];
    stage.bard.group.traverse((o) => {
      if (!o.isMesh || !o.visible) return;
      for (let p = o.parent; p; p = p.parent) if (!p.visible) return;
      let tag = null;
      for (let p = o; p && !tag; p = p.parent) {
        if (p === stage.bard.instrumentPivot) tag = 'instrument';
        else if (p.name && p.name !== 'bard') tag = p.name.replace(/^bard-/, '');
      }
      const pos = o.geometry.attributes.position;
      const idx = o.geometry.index;
      const pts = [];
      for (let i = 0; i < pos.count; i++) pts.push(px(new V3().fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld)));
      const count = idx ? idx.count : pos.count;
      for (let i = 0; i + 2 < count; i += 3) {
        const t = [0, 1, 2].map((k) => pts[idx ? idx.getX(i + k) : i + k]);
        if (t.every((p) => p[2] < 1)) tris.push([t, tag ?? 'body']);
      }
    });
    const centre = new V3();
    n.pointOnLane(0, centre);
    const own = centre.clone();
    n.laneToWorld(centre);
    const right = new V3().setFromMatrixColumn(camera.matrixWorld, 0);
    const size = n.glyphMaterial.uniforms.uSize.value;
    const c0 = px(centre.clone());
    // Head half-width: 28 of a 128 px cell (HEAD_RX, ATLAS_CELL_PX), 21 tall.
    // Drawn as the vertex shader draws it: the arrival swell (ARRIVAL_SWELL)
    // and the share of perspective shrink it hands back.
    const u = n.glyphMaterial.uniforms;
    const makeup = 1 + (camera.position.distanceTo(centre) / u.uNearDepth.value - 1) * u.uMakeup.value;
    const rx = Math.abs(px(centre.clone().addScaledVector(right, size * (28 / 128) * SWELL * makeup))[0] - c0[0]);
    const ry = rx * (21 / 28);
    const stepM = 0.082 * n.notationScale; // STEP_M
    for (let step = 0; step <= LAST_STEP; step++) {
      const c = px(n.laneToWorld(new V3(own.x, own.y + (step - 6) * stepM, own.z)));
      for (const [t, tag] of tris) {
        // In units of the head's own ellipse, so its edge is at 1.
        const d = triDist(t.map((p) => [(p[0] - c[0]) / rx, (p[1] - c[1]) / ry]));
        const gap = (d - 1) * rx;
        out.low[step] = Math.min(out.low[step] ?? Infinity, Math.round(gap));
        if (gap < 0) out.touched.add(step);
        if (gap < out.gap) Object.assign(out, { gap, step, part: tag });
      }
    }
    Object.assign(out, { head: rx * 2, bar: c0[0] / w });
  }
  const p = new V3(); n.pointAt(0.6, p);
  const b = new V3(); n.pointOnLane(0, b); n.laneToWorld(b);
  const side = Math.hypot(b.x - p.x, b.z - p.z);
  return { ...out, touched: [...out.touched].sort((a, b) => a - b), side, lane: n.flat ? 1 : n.builtLengthStep / 20 };
}

const browser = await launch();
const fails = [];
async function measure([name, { width, height, ...rest }]) {
  for (const phase of PHASES) {
    for (const s of POSES) {
      const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, ...rest });
      const page = await ctx.newPage();
      page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
      await page.goto(BASE_URL);
      await page.waitForFunction(() => window.bard?.stage, null, { timeout: 60000 });
      await page.evaluate((o) => window.bard.pose(o), { s, phase });
      await page.waitForTimeout(SETTLE_MS);
      const r = await page.evaluate(probe, { FRAMES, LAST_STEP, SWELL });
      const bad = r.phase !== phase ? `phase ${r.phase}` : r.gap < MIN_GAP ? `gap < ${MIN_GAP}` : '';
      if (bad) fails.push(`${name} ${phase} s=${s}`);
      console.log(
        `${name.padEnd(16)} ${phase.padEnd(8)} s=${String(s).padEnd(6)} gap ${r.gap.toFixed(0).padStart(4)} px (step ${r.step}, ${r.part})  touching steps [${r.touched}]  by step ${r.low.join(' ')}  head ${r.head.toFixed(0)} px  bar ${r.bar.toFixed(2)}  side ${r.side.toFixed(2)} m  lane ${r.lane.toFixed(2)}  ${bad ? 'FAIL ' + bad : 'ok'}`,
      );
      if (process.env.SHOTS === '1') await page.screenshot({ path: `clear-${phase}-${s}-${name}.png` });
      await ctx.close();
    }
  }
}
// Two screens at a time, as note-lead.mjs.
for (let i = 0; i < PROFILES.length; i += 2) await Promise.all(PROFILES.slice(i, i + 2).map(measure));
await browser.close();
console.log(fails.length ? `FAIL: ${fails.length} (${fails.join(', ')})` : `note-clear: a note at the barline is never over the bard${MIN_GAP ? ` (${MIN_GAP} px clear)` : ''}`);
process.exit(fails.length ? 1 : 0);
