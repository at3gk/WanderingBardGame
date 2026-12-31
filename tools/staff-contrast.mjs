// Can the staff be read at every hour? (run 444)
//
// Poses a busk on an upright phone at six hours over several stretches of road
// (standing still, or the walk sets its own hour back), and reads WCAG contrast ratios off the real frame:
//   head    the coming notes' heads against the paper they stand on (the same
//           pixels with the notes hidden), for notes still short of the bar;
//   letter  a note's letter against its own head;
//           An open head (run 501) is read by its ring, and its dark letter
//           against its cream middle;
//   rule    a staff line against the paper between the lines.
// The worst of all frames at an hour is what counts. Fails (exit 1) under MIN_HEAD
// (3, WCAG's figure for graphics), MIN_LETTER or MIN_RULE.
//
// INSTRUMENT=harp (an id from core/instruments.ts) puts that in his hands: the
// heads wear its colour.
// DATE=2026-12-31 walks that day's road (that one opens in a forest).
// FIRES=1 to 4 is each of the other mornings (run 602): with HOURS=0.28,0.32.
// VIEWPORT=360x740, HOURS=0.02,..., POSES=60,300,500. SHOTS=1 writes one
// picture an hour. About 60 s. Needs `vite preview` on 4173 (or BARD_URL).
import { launch, BASE_URL } from './browser.mjs';

const [VW, VH] = (process.env.VIEWPORT ?? '360x740').split('x').map(Number);
const HOURS = (process.env.HOURS ?? '0.02,0.28,0.4,0.55,0.82,0.92').split(',').map(Number);
const POSES = (process.env.POSES ?? '60,300,500').split(',').map(Number);
const MIN = { head: Number(process.env.MIN_HEAD ?? 3), letter: Number(process.env.MIN_LETTER ?? 4.5), rule: Number(process.env.MIN_RULE ?? 3) };

const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
if (process.env.DATE) await page.clock.setFixedTime(new Date(`${process.env.DATE}T12:00:00Z`));
await page.goto(BASE_URL);
await page.waitForFunction(() => window.bard?.stage);
// The kind of morning goes by the fires (three/mornings.ts).
if (process.env.FIRES) await page.evaluate((n) => { const { stage } = window.bard; stage.journey = { ...stage.journey, campfires: n }; }, Number(process.env.FIRES));
await page.evaluate(() => {
  window.bard.app.renderer.domElement.dispatchEvent(
    new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', bubbles: true }));
});
if (process.env.INSTRUMENT) await page.evaluate((id) => {
  const { stage } = window.bard;
  stage.journey = { ...stage.journey, unlockedInstruments: [...stage.journey.unlockedInstruments, id] };
  stage.takeOut(id);
  if (stage.journey.instrumentId !== id) throw new Error(`no such instrument: ${id}`);
}, process.env.INSTRUMENT);

function probe() {
  const { app, stage } = window.bard;
  const n = stage.notes, cam = stage.camera, V3 = cam.position.constructor;
  const el = app.renderer.domElement, W = el.width, H = el.height;
  const grab = () => {
    app.renderFrame(stage.scene, cam);
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); g.drawImage(el, 0, 0);
    return g.getImageData(0, 0, W, H).data;
  };
  const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const lum = (d, x, y) => { const i = (Math.round(y) * W + Math.round(x)) * 4; return 0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]); };
  const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  const at = (arr, p) => arr.sort((a, b) => a - b)[Math.floor(p * (arr.length - 1))];
  const px = (v) => { v.project(cam); return [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H]; };
  cam.updateMatrixWorld(true);
  const full = grab();
  n.glyphs.visible = false; const bare = grab(); n.glyphs.visible = true;

  const out = { head: Infinity, letter: Infinity, rule: Infinity, notes: 0, open: 0 };
  const cell = n.glyphMaterial.uniforms.uSize.value;
  const pos = n.aPos.array, scale = n.aScale.array, alpha = n.aAlpha.array, letter = n.aLetter.array, pale = n.aPale.array;
  const barX = px(new V3(n.flat.barX - n.flat.tailM, n.flat.middleY, -n.flat.depth).applyMatrix4(cam.matrixWorld));
  // Where the paper is at full strength. A wide screen's ends before the edge (run 458).
  const last = px(new V3(n.flat.barX + n.flat.arcM * 0.85, n.flat.middleY, -n.flat.depth).applyMatrix4(cam.matrixWorld))[0];
  const reach = Math.min(W * 0.88, last);
  for (let i = 0; i < alpha.length; i++) {
    if (alpha[i] < 0.05) continue;
    const p = new V3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
    const e = p.clone(); e.x += cell * scale[i] * (28 / 144);
    const [x, y] = px(p.applyMatrix4(cam.matrixWorld)), [ex] = px(e.applyMatrix4(cam.matrixWorld));
    const rx = ex - x, ry = rx * 0.75;
    if (x < barX[0] + rx * 1.3 || x + rx > reach || pale[i] > 0) continue; // answered, or still sliding in
    // Six lengths a step, and the last three are open (core/noteShape.ts).
    const at10 = Math.round(n.aCell.array[i * 2] * 10) + 10 * Math.round((1 - n.aCell.array[i * 2 + 1]) * 10 - 1);
    if (at10 >= 90) continue; // a rest or an accidental: no head
    const open = at10 % 6 >= 3, ring = [];
    if (open) for (let dy = -ry; dy <= ry; dy += 0.5) for (let dx = -rx; dx <= rx; dx += 0.5) {
      const u = (dx * Math.cos(0.34) - dy * Math.sin(0.34)) / rx, v = (dx * Math.sin(0.34) + dy * Math.cos(0.34)) / ry;
      const d = Math.hypot(u, v);
      if (d > 0.84 && d < 0.92) ring.push(lum(full, x + dx, y + dy));
    }
    const a = [], b = [];
    for (let dy = -ry * 0.8; dy <= ry * 0.8; dy++) for (let dx = -rx * 0.8; dx <= rx * 0.8; dx++) {
      if ((dx / rx) ** 2 + (dy / ry) ** 2 > 0.64) continue;
      a.push(lum(full, x + dx, y + dy)); b.push(lum(bare, x + dx, y + dy));
    }
    const head = open ? at(ring, 0.5) : at(a, 0.25), paper = at(b, 0.6);
    out.notes++;
    if (open) out.open++;
    out.head = Math.min(out.head, ratio(head, paper));
    if (letter[i] > 0.95) out.letter = Math.min(out.letter, open ? ratio(at(a, 0.04), at(a, 0.8)) : ratio(at(a, 0.97), head));
  }
  // Rules: dark lines found down columns of the bare staff, between the outer two.
  const stepM = 0.082; // STEP_M in SongNotes.ts
  const ys = [];
  for (const step of [2, 4, 6, 8, 10]) {
    const v = new V3(n.flat.barX, n.flat.middleY + (step - 6) * stepM, -n.flat.depth);
    ys.push(px(v.applyMatrix4(cam.matrixWorld))[1]);
  }
  const gap = (ys[0] - ys[4]) / 4, rules = [];
  for (let x = Math.max(W * 0.3, barX[0] + 8); x < Math.min(W * 0.8, reach); x += 7) for (const y of ys) {
    let dark = 1; for (let d = -1.5; d <= 1.5; d += 0.5) dark = Math.min(dark, lum(bare, x, y + d));
    rules.push(ratio(dark, lum(bare, x, y + (y === ys[0] ? -1 : 1) * gap / 2)));
  }
  out.rule = at(rules, 0.1);
  out.gap = gap;
  return out;
}

let failed = false;
console.log(' hour    head  letter   rule  (worst of', POSES.length, 'stretches)');
for (const day of HOURS) {
  const worst = { head: Infinity, letter: Infinity, rule: Infinity };
  let notes = 0, open = 0;
  for (const s of POSES) {
    await page.evaluate(([s, day]) => {
      window.bard.stage.pose({ phase: 'walking' }); // so each busk starts afresh
      window.bard.stage.pose({ s, dayFraction: day, phase: 'busking' });
    }, [s, day]);
    await page.waitForTimeout(1500);
    const r = await page.evaluate(probe);
    notes += r.notes; open += r.open;
    for (const k in worst) worst[k] = Math.min(worst[k], r[k]);
    if (process.env.SHOTS === '1' && s === POSES[0]) await page.screenshot({ path: `staff-${day}.png` });
  }
  const bad = notes === 0 || Object.keys(MIN).some((k) => worst[k] < MIN[k]);
  failed ||= bad;
  console.log(String(day).padStart(5), ...['head', 'letter', 'rule'].map((k) => worst[k].toFixed(2).padStart(7)), ` ${notes} notes, ${open} open`, bad ? 'LOW' : '');
}
await browser.close();
console.log(failed ? 'FAIL' : 'PASS');
process.exit(failed ? 1 : 0);
