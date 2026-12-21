// Is the crowd in the picture when the bard busks? (run 417, task 335.)
//
// Run 416 played a portrait busk and saw one listener of two, half behind
// the staff ribbon and the bard's hat, and the other off the right edge.
// This poses a busk at each of POSES' stops on every viewport, waits
// SETTLE_MS, and projects through the live camera: the bard's chest, each
// listener's chest (only those the crowd model has standing), and the
// staff ribbon's screen box (every vertex of the notes group, as
// staging-probe.mjs does). Reported per pose and viewport, x in 0..1 of the
// width. Fails (exit 1) when, on any viewport:
//   - a listener's chest is outside 0.05..0.95 of the width or behind the
//     camera;
//   - a listener stands within BARD_HALF of the bard's chest (one figure
//     hiding another).
// STRICT=1 also fails when a listener's or the bard's chest sits inside the
// ribbon's box (x and y): task 337's target, met run 418 by standing a tall
// screen's crowd right of the bard (BUSK_TALL_LISTENER_SLOTS); before it the
// near-road listener (slot 1, bearing -0.2) stood behind the ribbon on both
// tall viewports. Only listeners the crowd model has standing are measured,
// two at a busk's start; `buskFrame.test.ts` covers all four slots.
// SHOTS=1 writes busk-<pose>-<profile>.png. Needs `vite preview` on 4173.
import { launch, BASE_URL } from './browser.mjs';

const SHOTS = process.env.SHOTS === '1';
const STRICT = process.env.STRICT === '1';
const SETTLE_MS = Number(process.env.SETTLE_MS ?? 2500);
const BARD_HALF = 0.055;
const POSES = (process.env.POSES ?? '148.2,940,620,1500').split(',').map(Number);
const ALL_PROFILES = [
  ['phone-portrait', { width: 390, height: 844, isMobile: true, hasTouch: true }],
  ['phone-landscape', { width: 844, height: 390, isMobile: true, hasTouch: true }],
  ['tablet-portrait', { width: 820, height: 1180, isMobile: true, hasTouch: true }],
  // A 4:3 screen held flat sits below BUSK_TALL_FROM and keeps the wide
  // table (run 418); here to show the threshold holds.
  ['tablet-landscape', { width: 1024, height: 768, isMobile: true, hasTouch: true }],
  ['desktop', { width: 1600, height: 900 }],
];
const PROFILES = process.env.ONLY
  ? ALL_PROFILES.filter(([n]) => process.env.ONLY.split(',').includes(n))
  : ALL_PROFILES;

function probe() {
  const stage = window.bard.stage;
  const camera = stage.camera;
  camera.updateMatrixWorld(true);
  const V3 = Object.getPrototypeOf(camera.position).constructor;
  const project = (x, y, z) => {
    const v = new V3(x, y, z).project(camera);
    return { x: (v.x + 1) / 2, y: (1 - v.y) / 2, behind: v.z > 1 };
  };
  const b = stage.bardPosition;
  let notes = null;
  const g = stage.notes?.group;
  if (g && g.visible) {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    g.updateMatrixWorld(true);
    g.traverse((o) => {
      if (!o.isMesh || !o.visible) return;
      const p = o.geometry.attributes.position;
      if (!p) return;
      const step = Math.max(1, Math.floor(p.count / 300));
      for (let i = 0; i < p.count; i += step) {
        const v = new V3(p.getX(i), p.getY(i), p.getZ(i));
        o.localToWorld(v);
        v.project(camera);
        if (v.z > 1) continue;
        const sx = (v.x + 1) / 2, sy = (1 - v.y) / 2;
        if (sx < -0.2 || sx > 1.2 || sy < -0.2 || sy > 1.2) continue;
        x0 = Math.min(x0, sx); x1 = Math.max(x1, sx);
        y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
      }
    });
    if (x0 < x1) notes = { x0, x1, y0, y1 };
  }
  const listeners = [];
  for (const slot of stage.listenerSlots ?? []) {
    if (!slot.person.group.visible || slot.away) continue;
    const p = slot.person.group.position;
    listeners.push(project(p.x, p.y + 0.85, p.z));
  }
  return {
    phase: stage.journey.phase,
    bard: project(b.x, b.y + 0.9, b.z),
    notes,
    listeners,
  };
}

const browser = await launch();
const fails = [];
for (const [name, { width, height, ...rest }] of PROFILES) {
  for (const s of POSES) {
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, ...rest });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
    await page.goto(BASE_URL);
    await page.waitForFunction(() => window.bard?.stage, null, { timeout: 60000 });
    await page.evaluate((s) => window.bard.pose({ s, phase: 'busking' }), s);
    await page.waitForTimeout(SETTLE_MS);
    const r = await page.evaluate(probe);
    const f = (v) => v.toFixed(2);
    const bad = [];
    if (r.phase !== 'busking') bad.push(`phase ${r.phase}`);
    const inBox = (p) => r.notes && p.x > r.notes.x0 && p.x < r.notes.x1 && p.y > r.notes.y0 && p.y < r.notes.y1;
    const ribbon = [];
    if (inBox(r.bard)) ribbon.push('bard under the ribbon');
    r.listeners.forEach((l, i) => {
      if (l.behind || l.x < 0.05 || l.x > 0.95) bad.push(`listener ${i} out (x ${f(l.x)})`);
      else if (inBox(l)) ribbon.push(`listener ${i} under the ribbon`);
      if (Math.abs(l.x - r.bard.x) < BARD_HALF) bad.push(`listener ${i} behind the bard`);
    });
    if (STRICT) bad.push(...ribbon);
    const note = !STRICT && ribbon.length ? ` (${ribbon.join('; ')})` : '';
    const notes = r.notes ? `ribbon x ${f(r.notes.x0)}..${f(r.notes.x1)} y ${f(r.notes.y0)}..${f(r.notes.y1)}` : 'no ribbon';
    console.log(
      `${name.padEnd(16)} s=${String(s).padEnd(6)} bard ${f(r.bard.x)},${f(r.bard.y)}  listeners ${r.listeners.map((l) => `${f(l.x)},${f(l.y)}`).join(' ')}  ${notes}  ${bad.length ? 'FAIL ' + bad.join('; ') : 'ok'}${note}`,
    );
    if (bad.length) fails.push(`${name} s=${s}`);
    if (SHOTS) await page.screenshot({ path: `busk-${s}-${name}.png` });
    await ctx.close();
  }
}
await browser.close();
console.log(fails.length ? `FAIL: ${fails.length} (${fails.join(', ')})` : `busk-frame: every listener in the picture and clear of the bard${STRICT ? ', and of the ribbon' : ''}`);
process.exit(fails.length ? 1 : 0);
