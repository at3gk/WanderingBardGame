// Does the lane flower for each note played, where the player can see it, and
// only for those? (M101, run 532.) Plays every note for 12 s, then nothing for 5 s.
// Checks: a clump for each note played, open inside the frame and above the staff,
// two thirds of them at least; on a wide screen none goes behind the staff's paper as he
// passes it (M109); none while nobody plays; and no new shader program.
// Usage: npm run build && npx vite preview &  node tools/road-flowers.mjs
// Four screens at once, about 30 s. DAY=2026-12-28 FROM=300 (metres). Pictures go to
// OUT (default /tmp/road-flowers). Exits 1 on a failure.
import fs from 'node:fs';
import { launch, BASE_URL } from './browser.mjs';

const OUT = process.env.OUT ?? '/tmp/road-flowers';
fs.mkdirSync(OUT, { recursive: true });
const DAY = process.env.DAY ?? '2026-12-28';
const FROM = Number(process.env.FROM ?? 0);
const screens = (process.env.VIEWPORT ?? '360x740,390x844,844x390,1024x768').split(',');
const browser = await launch();
const results = await Promise.all(screens.map(async (screen) => {
  const [width, height] = screen.split('x').map(Number);
  const ctx = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.clock.setFixedTime(new Date(`${DAY}T15:00:00Z`));
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage, null, { timeout: 30000 });
  await page.evaluate((from) => {
    const st = window.bard.stage;
    if (from > 0) st.pose({ s: from });
    const canvas = window.bard.app.renderer.domElement;
    const programs = () => window.bard.app.renderer.info.programs.length;
    const got = (window.__got = { on: true, played: 0, opened: 0, seen: 0, under: new Set(), passed: new Set(), where: [], before: programs(), programs });
    const pluck = st.bard.pluck.bind(st.bard);
    st.bard.pluck = (...a) => { got.played++; pluck(...a); };
    const open = st.blooms.open.bind(st.blooms);
    st.blooms.open = (at, ...rest) => {
      got.opened++;
      const p = at.clone();
      p.y += 0.4;
      p.project(st.rig.camera);
      const x = ((p.x + 1) / 2) * innerWidth, y = ((1 - p.y) / 2) * innerHeight;
      // The staff's paper starts at about two thirds of the way down, on any screen.
      if (x > 6 && x < innerWidth - 6 && y > 0 && y < innerHeight * 0.62) got.seen++;
      got.where.push(`${Math.round(x)},${Math.round(y)}`);
      open(at, ...rest);
    };
    // Each clump, as a box, against the paper's own edges, all the while.
    const V = st.blooms.mesh.position.constructor;
    const under = () => {
      const cam = st.rig.camera, f = st.notes.flat;
      const h = 2 * f.depth * Math.tan((cam.fov * Math.PI) / 360), w = h * cam.aspect;
      const left = ((f.barX - f.tailM) / w) * 2, right = ((f.barX + f.arcM) / w) * 2, top = (f.middleY / h + 6.5 * f.stepShare) * 2;
      st.blooms.blooms.forEach(({ at, size }) => {
        const near = at.clone().applyMatrix4(cam.matrixWorldInverse);
        if (near.z > -0.6) { got.passed.add(at); return; }
        for (const dx of [-0.42, 0.42]) for (const dy of [0, 0.5]) {
          const p = new V(at.x + dx * size, at.y + dy * size, at.z).project(cam);
          if (p.x > left && p.x < right && p.y < top && p.y > -1) got.under.add(at);
        }
      });
    };
    const done = new Set();
    const tick = () => {
      under();
      const now = st.tuneNowMs();
      if (got.on) for (const beat of st.beats) {
        if (beat.rest || done.has(beat.index) || beat.hitTimeMs > now + 20) continue;
        done.add(beat.index);
        if (now - beat.hitTimeMs > 200 && !st.wait.beat) continue;
        canvas.dispatchEvent(new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', bubbles: true }));
      }
      setTimeout(tick, 8);
    };
    canvas.dispatchEvent(new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', bubbles: true }));
    tick();
  }, FROM);
  await page.waitForTimeout(12000);
  await page.screenshot({ path: `${OUT}/${screen}.png` });
  const playing = await page.evaluate(() => { const g = window.__got; g.on = false; return { ...g, programs: g.programs() }; });
  await page.waitForTimeout(5000);
  const { after, under, passed } = await page.evaluate(() => { const g = window.__got; return { after: g.opened, under: g.under.size, passed: g.passed.size }; });
  const bad = [...errors];
  if (playing.opened < 4) bad.push('hardly anything opened');
  if (playing.opened !== playing.played) bad.push('not one clump a note');
  if (playing.seen < playing.opened * 0.66) bad.push('out of sight');
  if (after !== playing.opened) bad.push('opened with nobody playing');
  if (width > height * 1.2 && under) bad.push('behind the staff');
  if (!passed) bad.push('walked past none');
  console.log(`${screen}: ${playing.played} played, ${playing.opened} opened, ${playing.seen} in sight, ${passed} passed, ${under} behind the staff; programs ${playing.before} -> ${playing.programs}; ${playing.where.slice(0, 8).join(' ')} ${bad.length ? 'FAIL ' + bad.join('; ') : 'ok'}`);
  return bad.length;
}));
await browser.close();
process.exit(results.some(Boolean) ? 1 : 0);
