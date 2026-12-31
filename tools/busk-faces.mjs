// Can every face in a busk's crowd be seen? (M40, run 470.)
//
// Stands listeners on the slot table for the screen, in every crowd of three or four the
// game can deal (`buskPlaces`), at the middle and the corners of the slots' jitter, and casts a ray from the
// camera to each one's eyes, mouth and cheeks. A face is hidden when somebody else,
// the bard, or their own arm or load is in front of two or more of those five, and lost when it is
// off the frame or down on the staff. Fails on any hidden or lost face, or when under
// 0.65 of the pedlar's cart shows wherever he is put (M164).
//
// ONLY and ORDER take the names in FRIENDS too: ORDER=baker,post,child,pedlar. It reads the slots from `roadStaging.ts`, so a new table needs no build. About
// 10 s a screen: ONLY=360x740 for one. SHOTS=dir writes faces-<screen>.png, the crowd
// that comes in the order of ORDER (default elder,child,walker,pedlar). Needs `vite preview` on 4173.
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
const { buskListenerSlots, buskSlotJitter, buskPlaces, cartOutward } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
);
const SCREENS = (process.env.ONLY ?? '360x740,390x844,820x1180,844x390,1024x768,1600x900').split(',');
const ORDER = (process.env.ORDER ?? 'elder,child,walker,pedlar').split(',');
let failed = false;

function sweep({ slots, jitter, crowds, order }) {
  const { stage: st } = window.bard;
  const cam = st.camera;
  cam.updateMatrixWorld(true);
  // The four who come to any busk by their kind, and whoever he met by who they are (`who`).
  const people = [...st.people];
  const find = (who) => people.find((x) => x.kind === who) ?? st.castPerson(who, 5);
  const ray = st.sightRay;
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
  // How much of the pedlar's cart shows, slot by slot: the least and the middle over every order (M164).
  const pedlar = people.find((p) => p.kind === 'pedlar');
  const cart = pedlar.body.children.find((o) => o.isGroup && o !== pedlar.headPivot);
  const carts = slots.map(() => []);
  const cartShows = (who) => {
    const points = [];
    for (const mesh of cart.children) {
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
  const xs = slots.map(() => [1, 0]);
  let faces = 0;
  const stand = (crowd, k) => {
    for (const p of [...people, ...st.met.values()]) p.group.visible = false;
    crowd.forEach(({ who: kind, slot: i, mirrored }) => {
      const p = find(kind);
      p.setMirrored(mirrored);
      p.group.visible = true;
      st.standCreature(p, { bearing: slots[i].bearing + jitter.bearing * signs[k][i], radius: slots[i].radius + jitter.radius * signs[k][(i + k) % 4] }, st.subject);
      p.group.updateMatrixWorld(true);
    });
  };
  for (const crowd of crowds) {
    const who = crowd.map(({ who }) => find(who));
    const bodies = [...who, st.bard].map((p) => p.group);
    for (let k = 0; k < signs.length; k++) {
      stand(crowd, k);
      if (who.includes(pedlar)) carts[crowd[who.indexOf(pedlar)].slot].push(cartShows(who));
      who.forEach((p, at) => {
        const i = crowd[at].slot;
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
            by.push(q === p ? 'their own arm or load' : q ? crowd[who.indexOf(q)].who : 'the bard');
          }
        }
        faces++;
        // Her pole is as thin as a finger: down one eye and the cheek under it, it hides nobody.
        const onlyAPole = by.length === 2 && by.every((who) => who === 'lamplighter');
        const why = lost ? 'out of the picture' : by.length >= 2 && !onlyAPole ? `behind ${by[0]}` : '';
        if (why) {
          const key = `slot ${i} ${crowd[at].who} ${why}`;
          bad[key] = (bad[key] ?? 0) + 1;
        }
      });
    }
  }
  stand(crowds.find((c) => c.map((x) => x.who).join() === order.join()), 0);
  return { faces, bad, xs, carts: carts.map((c) => c.sort((a, b) => a - b)) };
}

// Who comes, in what order: the elder is there first or not at all.
const orders = (list, n) =>
  n === 0 ? [[]] : list.flatMap((x) => orders(list.filter((y) => y !== x), n - 1).map((r) => [x, ...r]));
const deal = (kinds, who) => buskPlaces(kinds).map((slot, i) => ({ who: who[i], kind: kinds[i], slot, mirrored: cartOutward(kinds[i], slot) }));
// Everybody met who comes to a busk (M180), first there and second, with each crowd they can be dealt.
const FRIENDS = { lamplighter: 'walker', baker: 'walker', burner: 'walker', bargeman: 'walker', pilgrim: 'walker', pilgrimWoman: 'walker', oldPilgrim: 'walker', post: 'walker', bigChild: 'child', smallChild: 'child', fiddler: 'elder' };
const kindOf = (who) => FRIENDS[who] ?? who;
const friendly = Object.keys(FRIENDS).flatMap((friend) =>
  Object.keys(FRIENDS).filter((x) => x !== 'fiddler' && x !== friend).flatMap((second) => {
    const rest = ['walker', 'child', 'pedlar'].filter((kind) => kind !== kindOf(second));
    return [[friend, second, ...rest], [friend, second, ...rest.reverse()], ['elder', second, ...rest], [friend, second, rest[0]]];
  }).concat(orders(['walker', 'child', 'pedlar'], 3).map((rest) => [friend, ...rest])),
);
const crowds = [3, 4]
  .flatMap((n) => orders(['walker', 'elder', 'child', 'pedlar'], n))
  .filter((kinds) => kinds.indexOf('elder') < 1)
  .concat(friendly)
  .map((who) => deal(who.map(kindOf), who));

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
  const r = await page.evaluate(sweep, { slots: buskListenerSlots(tallness), jitter: buskSlotJitter(tallness), crowds, order: ORDER });
  const bad = Object.entries(r.bad).sort((a, b) => b[1] - a[1]);
  const n = bad.reduce((sum, [, c]) => sum + c, 0);
  if (n) failed = true;
  console.log(`${n ? 'FAIL' : 'ok  '} ${screen.padEnd(9)} ${n} of ${r.faces} faces hidden; across at ${r.xs.map((x) => x.map((v) => v.toFixed(2)).join('-')).join('  ')}`);
  for (const [why, c] of bad.slice(0, 8)) console.log(`       ${c} x ${why}`);
  const shown = r.carts.map((c, i) => c.length && { i, least: c[0], middle: c[c.length >> 1] }).filter(Boolean);
  console.log(`       cart seen, least and middle: ${shown.map((c) => `slot ${c.i} ${c.least.toFixed(2)} ${c.middle.toFixed(2)}`).join('  ')}`);
  if (shown.some((c) => c.least < 0.65)) {
    failed = true;
    console.log('FAIL   the cart is hidden');
  }
  if (process.env.SHOTS) {
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${process.env.SHOTS}/faces-${screen}.png` });
  }
  await ctx.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
