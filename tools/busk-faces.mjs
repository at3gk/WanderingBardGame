// Can every face in a busk's crowd be seen? (M40, run 470.)
//
// Stands listeners on the slot table for the screen, in every crowd of three or four the
// game can deal (`buskPlaces`), at the middle and the corners of the slots' jitter, and casts a ray from the
// camera to each one's eyes, mouth and cheeks. A face is hidden when somebody else,
// the bard, or their own arm or load is in front of two or more of those five, and lost when it is
// off the frame or down on the staff. Fails on any hidden or lost face, or when under
// 0.55 of the pedlar's cart shows wherever he is put (M164), or when the rest of
// the crowd covers a tenth of a listener, legs, load and all, in the middle one of their places (M216),
// or when over a tenth of anybody, load and all, is past the side of the frame (M219),
// or when anybody coming over walks through whoever is there already.
//
// It reads the slots from `roadStaging.ts`, so a new table needs no build. About
// 10 s a screen: ONLY=360x740 for one. SHOTS=dir writes faces-<screen>.png, the crowd
// that comes in the order of ORDER (default elder,child,pedlar,walker). Needs `vite preview` on 4173.
// HOUR=0.78 (default 0.5) sets the hour. SCALE=3 takes the picture close.
// COMPANY=1 (0 to 3) is which four of `core/buskCompany.ts` come.
// INSTRUMENT=harp (an id from core/instruments.ts) puts that in his hands, not the lute.
import { build } from 'esbuild';
import { launch, BASE_URL } from './browser.mjs';

const { outputFiles } = await build({
  entryPoints: [new URL('../src/three/roadStaging.ts', import.meta.url).pathname],
  bundle: true,
  write: false,
  format: 'esm',
});
const { buskListenerSlots, buskSlotJitter, buskPlaces, buskRank, cartOutward } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
);
const SCREENS = (process.env.ONLY ?? '360x740,390x844,820x1180,844x390,1024x768,1600x900').split(',');
const ORDER = (process.env.ORDER ?? 'elder,child,pedlar,walker').split(',');
let failed = false;

function sweep({ slots, jitter, crowds, order }) {
  const { stage: st } = window.bard;
  const cam = st.camera;
  cam.updateMatrixWorld(true);
  const people = [...st.people];
  const ray = st.sightRay;
  let top = 1;
  const paper = st.notes.ribbon.geometry.attributes.position;
  for (let i = 0; i < paper.count; i++) {
    const v = cam.position.clone().fromBufferAttribute(paper, i);
    st.notes.laneToWorld(st.notes.ribbon.localToWorld(v));
    top = Math.min(top, (1 - v.project(cam).y) / 2);
  }
  // Jitter: nobody, then everybody at once to corners that push neighbours together or apart.
  const signs = [[0, 0, 0, 0, 0], [1, -1, 1, -1, -1], [-1, 1, -1, 1, 1], [1, 1, -1, -1, -1], [-1, -1, 1, 1, 1]];
  const bad = {};
  // How much of the pedlar's cart shows, slot by slot: the least and the middle over every order (M164).
  const pedlar = people.find((p) => p.kind === 'pedlar');
  const cart = pedlar.body.children.find((o) => o.isGroup && o !== pedlar.headPivot);
  const carts = slots.map(() => []);
  const cartShows = (who) => {
    const points = [];
    for (const mesh of cart.children.flatMap((o) => (o.isGroup ? o.children : [o]))) {
      const at = mesh.geometry.attributes.position;
      for (let i = 0; i < at.count; i += 2) points.push(mesh.localToWorld(cam.position.clone().fromBufferAttribute(at, i)));
    }
    const others = [...who, st.bard].map((p) => p.group).filter((g) => g !== pedlar.group);
    const mine = pedlar.body.children.filter((o) => o !== cart);
    const seen = points.filter((point) => {
      const v = point.clone().project(cam);
      if (Math.abs(v.x) > 1 || (1 - v.y) / 2 > top) return false;
      const to = point.clone().sub(cam.position);
      ray.near = 0;
      ray.far = to.length() - 0.02;
      ray.set(cam.position, to.normalize());
      return ray.intersectObjects([...others, ...mine], true).length === 0;
    });
    return seen.length / points.length;
  };
  // How much of each listener the rest of the crowd leaves in sight: crowd by crowd (M216).
  const whole = {};
  // And how much of them, load and all, is past the side of the frame, at worst (M219).
  const edge = {};
  const figureShows = (p, who) => {
    const others = who.filter((q) => q !== p).map((q) => q.group);
    let [seen, all, cut] = [0, 0, 0];
    p.group.traverse((mesh) => {
      // A shoe has as many corners as a coat, and one behind a cart is nobody in nobody's way (M231).
      if (!mesh.isMesh || !mesh.visible || mesh.name === 'shoe') return;
      const at = mesh.geometry.attributes.position;
      for (let i = 0; i < at.count; i += 12) {
        const point = mesh.localToWorld(cam.position.clone().fromBufferAttribute(at, i));
        if (Math.abs(point.clone().project(cam).x) > 1) cut++;
        const to = point.sub(cam.position);
        ray.near = 0;
        ray.far = to.length() - 0.02;
        ray.set(cam.position, to.normalize());
        all++;
        if (ray.intersectObjects(others, true).length === 0) seen++;
      }
    });
    return [seen / all, cut / all];
  };
  // Everybody but the first comes down their own bearing from seven metres off, in turn: through whom?
  const through = {};
  const parts = (p) => {
    const out = [];
    p.group.updateMatrixWorld(true);
    p.group.traverse((mesh) => mesh.isMesh && mesh.visible && out.push(st.sightBox.clone().setFromObject(mesh)));
    return out;
  };
  const walkIn = (crowd, who, k) => {
    for (let n = 1; n < who.length; n++) {
      const [p, slot] = [who[n], slots[crowd[n].slot]];
      const there = who.slice(0, n).map((q) => [q.kind, parts(q)]);
      const spot = { bearing: slot.bearing + jitter.bearing * signs[k][crowd[n].slot], radius: slot.radius };
      for (let far = 7; far > 0.3; far -= 0.3) {
        st.standCreature(p, { ...spot, radius: spot.radius + far }, st.subject);
        const mine = parts(p);
        for (const [kind, boxes] of there) {
          if (boxes.some((a) => mine.some((b) => a.intersectsBox(b)))) through[`${p.kind} through ${kind} (${crowd.map((c) => c.kind).join()})`] = true;
        }
      }
    }
  };
  const xs = slots.map(() => [1, 0]);
  let faces = 0;
  const stand = (crowd, k) => {
    for (const p of people) p.group.visible = false;
    crowd.forEach(({ kind, slot: i, mirrored }) => {
      const p = people.find((x) => x.kind === kind);
      p.setMirrored(mirrored);
      p.group.visible = true;
      st.standCreature(p, { bearing: slots[i].bearing + jitter.bearing * signs[k][i], radius: slots[i].radius + jitter.radius * signs[k][(i + k) % 5] }, st.subject);
      p.group.updateMatrixWorld(true);
    });
  };
  for (const crowd of crowds) {
    const who = crowd.map(({ kind }) => people.find((p) => p.kind === kind));
    const bodies = [...who, st.bard].map((p) => p.group);
    for (let k = 0; k < signs.length; k++) {
      stand(crowd, k);
      if (who.includes(pedlar)) carts[crowd[who.indexOf(pedlar)].slot].push(cartShows(who));
      who.forEach((p, at) => {
        const i = crowd[at].slot;
        const [shows, cut] = figureShows(p, who);
        const place = `${p.kind} in slot ${i}`;
        edge[place] = Math.max(edge[place] ?? 0, cut);
        (whole[`${p.kind} in slot ${i} (${crowd.map((c) => c.kind).join()})`] ??= []).push(shows);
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
  for (const crowd of crowds) {
    for (const k of [0, 1, 2]) {
      stand(crowd, k);
      walkIn(crowd, crowd.map(({ kind }) => people.find((p) => p.kind === kind)), k);
    }
  }
  stand(crowds.find((c) => c.map((x) => x.kind).join() === order.join()), 0);
  return { faces, bad, xs, whole, edge, through: Object.keys(through), carts: carts.map((c) => c.sort((a, b) => a - b)) };
}

// Who comes, in what order the game's own rule leaves (`buskRank`).
const orders = (list, n) =>
  n === 0 ? [[]] : list.flatMap((x) => orders(list.filter((y) => y !== x), n - 1).map((r) => [x, ...r]));
const crowds = [3, 4]
  .flatMap((n) => orders(['walker', 'elder', 'child', 'pedlar'], n))
  .filter((kinds) => kinds.every((kind, i) => i === 0 || buskRank(kinds[i - 1], kinds) <= buskRank(kind, kinds)))
  .map((kinds) => buskPlaces(kinds).map((slot, i) => ({ kind: kinds[i], slot, mirrored: cartOutward(kinds[i], slot) })));

const browser = await launch();
for (const screen of SCREENS) {
  const [width, height] = screen.split('x').map(Number);
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: Number(process.env.SCALE ?? 1), isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { failed = true; console.log('PAGEERROR', e.message); });
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage, null, { timeout: 60000 });
  const tallness = await page.evaluate(([id, hour, company]) => {
    const { stage } = window.bard;
    stage.hud.putSignAway();
    if (company) {
      for (const p of stage.people) stage.actors.remove(p.group);
      stage.people.length = 0;
      stage.journey = { ...stage.journey, campfires: company };
      stage.buildPeople();
    }
    stage.pose({ s: 148.2, phase: 'busking', dayFraction: hour });
    if (id) stage.bard.setInstrument({ id, color: 0xc98a4b, accent: 0xf2c98a });
    // He plays, so it is in his hands.
    stage.bard.pluck(1);
    // Held where the sweep stands them, whatever the busk's own crowd is.
    stage.updateListeners = () => {};
    return stage.rig.screenTallness;
  }, [process.env.INSTRUMENT, Number(process.env.HOUR ?? 0.5), Number(process.env.COMPANY ?? 0)]);
  await page.waitForTimeout(1200);
  const r = await page.evaluate(sweep, { slots: buskListenerSlots(tallness), jitter: buskSlotJitter(tallness), crowds, order: ORDER });
  const bad = Object.entries(r.bad).sort((a, b) => b[1] - a[1]);
  const n = bad.reduce((sum, [, c]) => sum + c, 0);
  if (n) failed = true;
  console.log(`${n ? 'FAIL' : 'ok  '} ${screen.padEnd(9)} ${n} of ${r.faces} faces hidden; across at ${r.xs.map((x) => x.map((v) => v.toFixed(2)).join('-')).join('  ')}`);
  for (const [why, c] of bad.slice(0, 8)) console.log(`       ${c} x ${why}`);
  const shown = r.carts.map((c, i) => c.length && { i, least: c[0], middle: c[c.length >> 1] }).filter(Boolean);
  console.log(`       cart seen, least and middle: ${shown.map((c) => `slot ${c.i} ${c.least.toFixed(2)} ${c.middle.toFixed(2)}`).join('  ')}`);
  if (shown.some((c) => c.least < 0.55)) {
    failed = true;
    console.log('FAIL   the cart is hidden');
  }
  if (r.through.length) {
    failed = true;
    for (const who of r.through) console.log(`FAIL   ${who}`);
  }
  const middles = Object.entries(r.whole).map(([who, all]) => [who, all.sort((a, b) => a - b)[all.length >> 1]]).sort((a, b) => a[1] - b[1]);
  console.log(`       seen past the others, middle: ${middles.slice(0, 3).map(([who, shows]) => `${shows.toFixed(2)} ${who}`).join('  ')}`);
  if (middles[0][1] < 0.9) {
    failed = true;
    console.log('FAIL   somebody is standing in somebody else');
  }
  const cut = Object.entries(r.edge).sort((a, b) => b[1] - a[1]);
  console.log(`       past the side, worst: ${cut.slice(0, 3).map(([who, c]) => `${c.toFixed(2)} ${who}`).join('  ')}`);
  if (cut[0][1] > 0.1) {
    failed = true;
    console.log('FAIL   somebody is cut by the side of the frame');
  }
  if (process.env.SHOTS) {
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${process.env.SHOTS}/faces-${screen}.png` });
  }
  await ctx.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
