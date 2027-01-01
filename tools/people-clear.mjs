// Can whoever is met be told from what is behind them? (M196, run 615.)
// Stands everybody at the real meeting places on DAYS=9 days' roads, in each place's own light, and
// compares the picture with and without each of them. "Clear" is the share of a figure's pixels an
// OKLab distance of 0.12 or more from what they cover, "off" the mean distance. Light alone is not
// enough: a blue coat on grass of the same lightness is plain to see, and a green one is not.
// Fails if anybody's middle place is under MIN_CLEAR (0.3; 0.45 at a busk).
//
// BUSK=1 (M212, run 626) asks it of a busk's listeners: all four companies of `core/buskCompany.ts`, at each
// day's own busk. COMPANY=0,1 for some of them.
//
// Usage: npm run build && npx vite preview &  node tools/people-clear.mjs
// About 60 s. ONLY=charcoal-burner,late-baker FROM=0 DAYS=9 VIEWPORT=360x740 EACH=2 (people a place).
// EVENING=1: only places past 0.6 of the day. LAND=forest: only there. LOG=1: every place. SHOTS=<dir>: a picture of each.
import fs from 'node:fs';
import { build } from 'esbuild';
import { launch, BASE_URL } from './browser.mjs';

const { outputFiles } = await build({
  stdin: {
    contents: 'export * from "./encounters"; export * from "./meetingCast";',
    resolveDir: new URL('../src/core', import.meta.url).pathname,
  },
  bundle: true, write: false, format: 'esm',
});
const { ENCOUNTERS, candidatesFor, castFor } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
);

const DAYS = Number(process.env.DAYS ?? 9);
const FROM = Number(process.env.FROM ?? 0);
const EACH = Number(process.env.EACH ?? 2);
const MIN_CLEAR = Number(process.env.MIN_CLEAR ?? (process.env.BUSK === '1' ? 0.45 : 0.3));
const ONLY = process.env.ONLY?.split(',');
const { LAND } = process.env;
const EVENING = process.env.EVENING === '1';
const BUSK = process.env.BUSK === '1';
const COMPANIES = (process.env.COMPANY ?? '0,1,2,3').split(',').map(Number);
const { SHOTS, LOG } = process.env;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const [width, height] = (process.env.VIEWPORT ?? '360x740').split('x').map(Number);
const people = ENCOUNTERS.filter((d) => castFor(d.id)?.length && (!ONLY || ONLY.includes(d.id)));
const browser = await launch();
const queue = Array.from({ length: DAYS }, (_, d) => d + FROM);
const seen = new Map();
let errors = 0;

function setUp(busk) {
  const { app, stage: st } = window.bard;
  app.stop();
  let now = performance.now();
  performance.now = () => now;
  window.step = (n, dt = 1 / 30) => {
    for (let k = 0; k < n; k++) {
      now += 1000 * dt;
      app.frame(dt, false);
    }
  };
  return st.road.stops.filter((s) => (busk ? s.kind === 'busk' : s.kind === 'encounter' || s.kind === 'crossroads')).map((s) => s.s);
}

function goTo(s) {
  const st = window.bard.stage;
  st.hud.putSignAway();
  window.bard.pose({ s: s - 0.5 });
  st.setPhase('walking');
  // The hour the road has here, as the walk would have it.
  window.step(2);
  st.shownDayFraction = st.journey.dayFraction;
  window.step(10);
  return { hour: st.journey.dayFraction, land: st.describe() };
}

function measure([def, s, hour, company]) {
  const { app, stage: st } = window.bard;
  let figures;
  if (company === undefined) {
    if (st.journey.phase === 'encounter') st.resume();
    st.pose({ s: s - 0.5, dayFraction: hour });
    // Whoever this road has here would be stood instead.
    st.sendNextMetHome();
    st.nextMet = null;
    const stop = st.road.stops.find((x) => x.s === s);
    st.currentStop = stop;
    const real = st.startEncounter;
    st.startEncounter = () => def;
    st.setPhase('encounter');
    st.startEncounter = real;
    st.holdSec = 600;
    figures = () => st.shown.map(({ group }) => ({ who: group.name, group }));
  } else {
    if (st.journey.phase === 'busking') st.setPhase('walking');
    for (const p of st.people) st.actors.remove(p.group);
    st.people.length = 0;
    st.journey = { ...st.journey, campfires: company };
    st.buildPeople();
    st.pose({ s, dayFraction: hour, phase: 'busking' });
    figures = () => st.listenerSlots.map(({ person }) => ({ who: `busk ${company} ${person.kind}`, group: person.group }));
  }
  st.rig.cut();
  st.shownFacing = st.facing;
  window.step(20);
  const el = app.renderer.domElement;
  const read = () => {
    app.renderFrame(st.scene, st.camera);
    const c = document.createElement('canvas');
    [c.width, c.height] = [el.width, el.height];
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(el, 0, 0);
    return g.getImageData(0, 0, c.width, c.height).data;
  };
  const lin = Array.from({ length: 256 }, (_, i) => ((i /= 255) <= 0.04045 ? i / 12.92 : ((i + 0.055) / 1.055) ** 2.4));
  const lab = (d, i) => {
    const [r, g, b] = [lin[d[i]], lin[d[i + 1]], lin[d[i + 2]]];
    const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0815 * b);
    const m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b);
    const z = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b);
    return [0.2105 * l + 0.7936 * m - 0.0041 * z, 1.978 * l - 2.4286 * m + 0.4506 * z, 0.0259 * l + 0.7828 * m - 0.8087 * z];
  };
  const met = read();
  const V = st.camera.position.constructor;
  const p = new V();
  const out = [];
  for (const { who, group } of figures()) {
    // Its own box only: the shadow it throws toward the eye is not the figure.
    let [l, r, t, b] = [1e9, -1e9, 1e9, -1e9];
    group.traverseVisible((o) => {
      const at = o.isMesh && o.geometry.attributes.position;
      if (at) for (let i = 0; i < at.count; i++) {
        p.fromBufferAttribute(at, i).applyMatrix4(o.matrixWorld).project(st.camera);
        const [x, y] = [((p.x + 1) / 2) * el.width, ((1 - p.y) / 2) * el.height];
        [l, r, t, b] = [Math.min(l, x), Math.max(r, x), Math.min(t, y), Math.max(b, y)];
      }
    });
    group.visible = false;
    const empty = read();
    group.visible = true;
    let [all, clear, off] = [0, 0, 0];
    for (let y = Math.max(0, Math.floor(t)); y < Math.min(el.height, b); y++) {
      for (let x = Math.max(0, Math.floor(l)); x < Math.min(el.width, r); x++) {
        const i = (y * el.width + x) * 4;
        if (Math.abs(met[i] - empty[i]) + Math.abs(met[i + 1] - empty[i + 1]) + Math.abs(met[i + 2] - empty[i + 2]) < 6) continue;
        const [c, d] = [lab(met, i), lab(empty, i)];
        all++;
        const away = Math.hypot(c[0] - d[0], c[1] - d[1], c[2] - d[2]);
        off += away;
        if (away >= 0.12) clear++;
      }
    }
    out.push({ who, clear: all ? clear / all : 0, off: all ? off / all : 0, all });
  }
  app.renderFrame(st.scene, st.camera);
  return out;
}

async function day(d) {
  const ctx = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { errors++; console.log('PAGEERROR', e.message); });
  await page.clock.setFixedTime(new Date(Date.UTC(2026, 11, 30 + d, 15)));
  await page.addInitScript(() => {
    delete window.AudioContext;
    delete window.webkitAudioContext;
    localStorage.setItem('wb.quality.v1', 'low');
  });
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage?.world?.waterReady, null, { timeout: 60000 });
  for (const [n, s] of (await page.evaluate(setUp, BUSK)).entries()) {
    const { hour, land } = await page.evaluate(goTo, s);
    const biome = ['village', 'forest', 'riverside'].find((b) => land.includes(b));
    if ((EVENING && hour < 0.6) || (LAND && biome !== LAND)) continue;
    const note = (got, shot) => {
      for (const g of got) {
        seen.set(g.who, [...(seen.get(g.who) ?? []), g]);
        if (LOG) console.log(`day ${d} at ${Math.round(s)} ${biome} ${hour.toFixed(2)} ${g.who}: clear ${Math.round(g.clear * 100)}% off ${g.off.toFixed(3)} (${g.all} px)`);
      }
      if (SHOTS) return page.screenshot({ path: `${SHOTS}/${shot}-${d}-${Math.round(s)}-${hour.toFixed(2)}.png` });
    };
    if (BUSK) {
      for (const c of COMPANIES) await note(await page.evaluate(measure, [null, s, hour, c]), `busk${c}-${biome}`);
      continue;
    }
    const fit = candidatesFor(biome, hour, undefined, people).filter((x) => x.biomes.includes(biome) || !x.biomes.some((b) => ['village', 'forest', 'riverside'].includes(b)));
    // Turn about, so a few days see everybody.
    const pick = fit.map((_, i) => fit[(i + d * EACH + n) % fit.length]).slice(0, ONLY ? 9 : EACH);
    for (const def of pick) {
      await note(await page.evaluate(measure, [def, s, hour]), def.id);
    }
  }
  await ctx.close();
}
await Promise.all([0, 1, 2].map(async () => {
  while (queue.length) await day(queue.shift());
}));
await browser.close();
const mid = (xs) => xs.sort((a, b) => a - b)[Math.floor((xs.length - 1) / 2)];
let failed = errors || !seen.size;
const rows = [...seen].map(([who, gs]) => ({ who, n: gs.length, clear: mid(gs.map((g) => g.clear)), low: Math.min(...gs.map((g) => g.clear)), off: mid(gs.map((g) => g.off)) }));
for (const r of rows.sort((a, b) => a.clear - b.clear)) {
  const bad = r.clear < MIN_CLEAR;
  if (bad) failed++;
  console.log(`${bad ? 'FAIL' : 'ok  '} ${r.who.padEnd(20)} ${String(r.n).padStart(2)} places: clear ${Math.round(r.clear * 100)}% (least ${Math.round(r.low * 100)}%), off ${r.off.toFixed(3)}`);
}
console.log(failed ? 'FAIL' : 'PASS');
process.exit(failed ? 1 : 0);
