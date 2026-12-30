// Can every face in a busk's crowd be seen? (M40, run 470.)
//
// Stands all four listeners on the slot table for the screen, in all 24 orders of who
// stands where, at the middle and the corners of the slots' jitter, and casts a ray from the
// camera to each one's eyes, mouth and cheeks. A face is hidden when somebody else,
// the bard, or their own arm or load is in front of two or more of those five, and lost when it is
// off the frame or down on the staff. Fails on any hidden or lost face.
//
// It reads the slots from `roadStaging.ts`, so a new table needs no build. About
// 10 s a screen: ONLY=360x740 for one. SHOTS=dir writes faces-<screen>.png, the four
// in the order of ORDER (default walker,child,elder,pedlar). Needs `vite preview` on 4173.
// HOUR=0.78 (default 0.5) sets the hour.
// INSTRUMENT=harp (an id from core/instruments.ts) puts that in his hands, not the lute.
import { build } from 'esbuild';
import { launch, BASE_URL } from './browser.mjs';

const { outputFiles } = await build({
  entryPoints: [new URL('../src/three/roadStaging.ts', import.meta.url).pathname],
  bundle: true,
  write: false,
  format: 'esm',
});
const { buskListenerSlots, buskSlotJitter } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
);
const SCREENS = (process.env.ONLY ?? '360x740,390x844,820x1180,844x390,1024x768,1600x900').split(',');
const ORDER = (process.env.ORDER ?? 'walker,child,elder,pedlar').split(',');
let failed = false;

function sweep({ slots, jitter, order }) {
  const { stage: st } = window.bard;
  const cam = st.camera;
  cam.updateMatrixWorld(true);
  const people = order.map((kind) => st.people.find((p) => p.kind === kind));
  const orders = (list) =>
    list.length < 2 ? [list] : list.flatMap((x, i) => orders([...list.slice(0, i), ...list.slice(i + 1)]).map((r) => [x, ...r]));
  const ray = st.sightRay;
  const bodies = [...people, st.bard].map((p) => p.group);
  let top = 1;
  const paper = st.notes.ribbon.geometry.attributes.position;
  for (let i = 0; i < paper.count; i++) {
    const v = cam.position.clone().fromBufferAttribute(paper, i);
    st.notes.laneToWorld(st.notes.ribbon.localToWorld(v));
    top = Math.min(top, (1 - v.project(cam).y) / 2);
  }
  // Jitter: nobody, then everybody at once to corners that push neighbours together or apart.
  const signs = [[0, 0, 0, 0], [1, -1, 1, -1], [-1, 1, -1, 1], [1, 1, -1, -1], [-1, -1, 1, 1]];
  const bad = {};
  const xs = slots.map(() => [1, 0]);
  let faces = 0;
  const stand = (who, k) => {
    who.forEach((p, i) => {
      p.group.visible = true;
      st.standCreature(p, { bearing: slots[i].bearing + jitter.bearing * signs[k][i], radius: slots[i].radius + jitter.radius * signs[k][(i + k) % 4] });
      p.group.updateMatrixWorld(true);
    });
  };
  for (const who of orders(people)) {
    for (let k = 0; k < signs.length; k++) {
      stand(who, k);
      who.forEach((p, i) => {
        const named = (n) => {
          const out = [];
          p.group.traverse((o) => o.name === n && out.push(o.getWorldPosition(cam.position.clone())));
          return out;
        };
        const eyes = named('eye');
        const [mouth] = named('mouth');
        const points = [...eyes, mouth, ...eyes.map((e) => e.clone().setY((e.y + mouth.y) / 2))];
        const mine = p.body.children.filter((o) => o !== p.headPivot);
        const others = [...bodies.filter((g) => g !== p.group), ...mine];
        const by = [];
        let lost = false;
        for (const point of points) {
          const s = point.clone().project(cam);
          const [x, y] = [(s.x + 1) / 2, (1 - s.y) / 2];
          xs[i] = [Math.min(xs[i][0], x), Math.max(xs[i][1], x)];
          if (x < 0.03 || x > 0.97 || y < 0.03 || y > top) lost = true;
          const to = point.clone().sub(cam.position);
          ray.near = 0;
          ray.far = to.length() - 0.05;
          ray.set(cam.position, to.normalize());
          const hit = ray.intersectObjects(others, true)[0];
          if (hit) {
            const q = who.find((w) => { let o = hit.object; while (o && o !== w.group) o = o.parent; return o; });
            by.push(q === p ? 'their own arm or load' : (q?.kind ?? 'the bard'));
          }
        }
        faces++;
        const why = lost ? 'out of the picture' : by.length >= 2 ? `behind ${by[0]}` : '';
        if (why) {
          const key = `slot ${i} ${p.kind} ${why}`;
          bad[key] = (bad[key] ?? 0) + 1;
        }
      });
    }
  }
  stand(people, 0);
  return { faces, bad, xs };
}

const browser = await launch();
for (const screen of SCREENS) {
  const [width, height] = screen.split('x').map(Number);
  const ctx = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { failed = true; console.log('PAGEERROR', e.message); });
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage, null, { timeout: 60000 });
  const tallness = await page.evaluate(([id, hour]) => {
    const { stage } = window.bard;
    stage.hud.putSignAway();
    stage.pose({ s: 148.2, phase: 'busking', dayFraction: hour });
    if (id) stage.bard.setInstrument({ id, color: 0xc98a4b, accent: 0xf2c98a });
    // He plays, so it is in his hands.
    stage.bard.pluck(1);
    // Held where the sweep stands them, whatever the busk's own crowd is.
    stage.updateListeners = () => {};
    return stage.rig.screenTallness;
  }, [process.env.INSTRUMENT, Number(process.env.HOUR ?? 0.5)]);
  await page.waitForTimeout(1200);
  const r = await page.evaluate(sweep, { slots: buskListenerSlots(tallness), jitter: buskSlotJitter(tallness), order: ORDER });
  const bad = Object.entries(r.bad).sort((a, b) => b[1] - a[1]);
  const n = bad.reduce((sum, [, c]) => sum + c, 0);
  if (n) failed = true;
  console.log(`${n ? 'FAIL' : 'ok  '} ${screen.padEnd(9)} ${n} of ${r.faces} faces hidden; across at ${r.xs.map((x) => x.map((v) => v.toFixed(2)).join('-')).join('  ')}`);
  for (const [why, c] of bad.slice(0, 8)) console.log(`       ${c} x ${why}`);
  if (process.env.SHOTS) {
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${process.env.SHOTS}/faces-${screen}.png` });
  }
  await ctx.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
