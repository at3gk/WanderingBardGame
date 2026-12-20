// Do the bard and the fire read as two shapes at camp? (run 413, task 330.)
//
// Run 412 saw, by eye, the settled portrait camp frame on a right-hand camp
// lay the bard's shoulder and his instrument's neck across the fire: no
// sight ray is blocked, so camp-arrival.mjs passes, yet bard and fire read
// as one orange shape. This measures it on the real meshes: on both phones
// a fresh visit posed 6 m short of the fire walks in, rests SETTLE_MS (5 s),
// then projects every vertex of the bard's visible meshes and of the
// flame's to CSS pixels. Reported per day and phone:
//   gap     horizontal px between the flame's box and the nearest bard
//           vertex that sits inside the flame box's height band (negative =
//           the bard reaches into the flame's box);
//   inside  share of the bard's vertices (in that band) inside the flame box;
//   cover   share of the flame box's width the bard's in-band span covers;
//   parts   the five bard parts nearest the flame box, px (same sign).
// Measure only by default (exit 0). STRICT=1 exits 1 if the bard reaches
// more than TOUCH_PX (4) into the flame's box on any day-phone: the target
// task 332 has to meet (run 413 measured 7/12 day-phones over it). Parts
// tagged `body` are meshes with no name of their own (the hat, the torso's
// trim); `instrument` is anything on the instrument's pivot. DAYS=n walks n
// consecutive days from today (argless Date pinned, as camp-arrival.mjs).
// SHOTS=1 writes gap-<day>-<profile>.png. Needs `vite preview` on 4173.
import { launch, BASE_URL } from './browser.mjs';
const SHOTS = process.env.SHOTS === '1';
const DAYS = Number(process.env.DAYS ?? 1);
const SETTLE_MS = 5000;
const STRICT = process.env.STRICT === '1';
const TOUCH_PX = 4;
const ALL_PROFILES = [
  ['phone-portrait', { width: 390, height: 844, isMobile: true, hasTouch: true }],
  ['phone-landscape', { width: 844, height: 390, isMobile: true, hasTouch: true }],
];
const PROFILES = process.env.ONLY ? ALL_PROFILES.filter(([n]) => n === process.env.ONLY) : ALL_PROFILES;
const browser = await launch();
const rows = [];
for (let d = 0; d < DAYS; d++) {
  const dayMs = Date.now() + d * 86400000;
  const day = new Date(dayMs).toISOString().slice(0, 10);
  for (const [name, { width, height, ...rest }] of PROFILES) {
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, ...rest });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
    await page.addInitScript((ms) => {
      const Real = Date;
      // eslint-disable-next-line no-global-assign
      Date = class extends Real {
        constructor(...args) {
          if (args.length === 0) super(ms);
          else super(...args);
        }
        static now() {
          return ms;
        }
      };
    }, dayMs);
    await page.goto(BASE_URL);
    await page.waitForFunction(() => window.bard?.stage, null, { timeout: 30000 });
    await page.evaluate(() => {
      const canvas = window.bard.app.renderer.domElement;
      canvas.dispatchEvent(new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', bubbles: true }));
      const s = window.bard.stage;
      s.pose({ s: s.road.lengthM - 6 });
    });
    await page.waitForFunction(() => window.bard.stage.journey.phase === 'resting', null, { timeout: 60000 });
    await page.waitForTimeout(SETTLE_MS);
    const r = await page.evaluate(([w, h]) => {
      const s = window.bard.stage;
      const cam = s.camera;
      cam.updateMatrixWorld();
      const pts = (root) => {
        const out = [];
        root.updateMatrixWorld(true);
        root.traverse((o) => {
          if (!o.isMesh || !o.visible) return;
          // Hidden ancestors hide the mesh too.
          for (let p = o.parent; p; p = p.parent) if (!p.visible) return;
          let tag = null;
          for (let p = o; p && !tag; p = p.parent) {
            if (p === s.bard.instrumentPivot) tag = 'instrument';
            else if (p.name && p.name !== 'bard') tag = p.name.replace(/^bard-/, '').replace(/-(left|right)$/, '');
          }
          const pos = o.geometry.attributes.position;
          const V3 = cam.position.constructor;
          for (let i = 0; i < pos.count; i++) {
            const v = new V3(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(o.matrixWorld).project(cam);
            if (v.z > 1) continue;
            out.push([((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h, tag ?? 'body']);
          }
        });
        return out;
      };
      const flame = pts(s.campfire.flameGroup);
      const bard = pts(s.bard.group);
      const box = (ps) => ({
        x0: Math.min(...ps.map((p) => p[0])), x1: Math.max(...ps.map((p) => p[0])),
        y0: Math.min(...ps.map((p) => p[1])), y1: Math.max(...ps.map((p) => p[1])),
      });
      const f = box(flame);
      const b = box(bard);
      const band = bard.filter((p) => p[1] >= f.y0 && p[1] <= f.y1);
      let gap = Infinity;
      let inside = 0;
      const reach = {};
      let bx0 = Infinity, bx1 = -Infinity;
      for (const [x, , tag] of band) {
        const dx = x < f.x0 ? f.x0 - x : x > f.x1 ? x - f.x1 : -Math.min(x - f.x0, f.x1 - x);
        gap = Math.min(gap, dx);
        reach[tag] = Math.min(reach[tag] ?? Infinity, Math.round(dx));
        if (x >= f.x0 && x <= f.x1) inside++;
        bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x);
      }
      const cover = band.length ? Math.max(0, Math.min(bx1, f.x1) - Math.max(bx0, f.x0)) / (f.x1 - f.x0) : 0;
      const layoutFireX = s.campfire.layout?.fire?.x ?? null;
      return {
        side: s.campfire.flameGroup.getWorldPosition(new cam.position.constructor()).sub(s.bard.group.getWorldPosition(new cam.position.constructor())).dot(new cam.position.constructor(1, 0, 0).applyQuaternion(cam.quaternion)) < 0 ? 'fire-left' : 'fire-right',
        gap: Math.round(gap), reach, inside: band.length ? +(inside / band.length).toFixed(2) : 0, cover: +cover.toFixed(2),
        flame: [Math.round(f.x0), Math.round(f.x1), Math.round(f.y0), Math.round(f.y1)],
        bard: [Math.round(b.x0), Math.round(b.x1), Math.round(b.y0), Math.round(b.y1)],
        layoutFireX,
      };
    }, [width, height]);
    if (SHOTS) await page.screenshot({ path: `gap-${day}-${name}.png` });
    rows.push({ day, name, ...r });
    console.log(`${day} ${name.padEnd(16)} ${r.side.padEnd(10)} gap ${String(r.gap).padStart(4)} px  inside ${r.inside}  cover ${r.cover}  flame ${JSON.stringify(r.flame)} bard ${JSON.stringify(r.bard)}`);
    console.log(`    nearest px per part: ${Object.entries(r.reach).sort((a, b) => a[1] - b[1]).slice(0, 5).map(([k, v]) => `${k} ${v}`).join(', ')}`);
    await ctx.close();
  }
}
await browser.close();
const over = rows.filter((x) => x.gap < -TOUCH_PX);
console.log(`summary: bard reaches more than ${TOUCH_PX} px into the flame's box on ${over.length}/${rows.length} day-phones`);
if (STRICT && over.length) {
  console.log('FAIL: bard and fire overlap on screen');
  process.exit(1);
}
