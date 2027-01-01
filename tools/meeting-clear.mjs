// How much of whoever is met shows past the bard? (M206, run 619.)
// Stands everybody, people and animals, in the settled shot of a meeting, at the ends and the middle of the places the game
// can draw for them (`companyBearing`), and casts a ray to every other corner of each of them. A corner is lost when the bard
// is in front of it, or it is past the edge of the frame. Fails when anybody shows less than LEAST (0.9).
//
// It reads the places from `roadStaging.ts`, so new ones need no build. Usage: npm run build && npx vite preview &
// node tools/meeting-clear.mjs   About 15 s a screen, all at once. VIEWPORT=360x740,844x390
// INSTRUMENT=harp puts that in his hands. LOG=1: every place. SHOTS=<dir>: the worst place of each.
import fs from 'node:fs';
import { build } from 'esbuild';
import { launch, BASE_URL } from './browser.mjs';

const { outputFiles } = await build({
  stdin: {
    contents: 'export * from "./core/meetingCast"; export * from "./three/roadStaging"; export { ENCOUNTERS, meetingFigureFor } from "./core/encounters";',
    resolveDir: new URL('../src', import.meta.url).pathname,
  },
  bundle: true, write: false, format: 'esm',
});
const { MEETING_CAST, MEETING_BEARING, MEETING_RADIUS, companyBearing, ENCOUNTERS, meetingFigureFor } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
);
const LEAST = Number(process.env.LEAST ?? 0.9);
const met = ENCOUNTERS.map((d) => ({ id: d.id, figure: meetingFigureFor(d) }))
  .filter(({ figure }) => figure)
  .map(({ id, figure }) => ({ id, figure: figure === 'person' ? undefined : figure, count: figure === 'hares' ? 9 : (MEETING_CAST[id]?.length ?? 1) }));
const { SHOTS, LOG, INSTRUMENT } = process.env;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const screens = (process.env.VIEWPORT ?? '360x740,390x844,820x1180,844x390').split(',');
const browser = await launch();
let failed = false;

/** Stand them there and count what shows: all of them, and the least of any one. */
function shows({ id, figure, bearing, radius }) {
  const { stage: st } = window.bard;
  for (const p of st.met.values()) p.group.visible = false;
  for (const c of st.creatures.values()) st.showAnimal(c, false);
  let people;
  if (figure) {
    // Each keeps its own distance; the nearest place is the one he is in the way of.
    const { creature, spots } = st.animalMet({ id }, figure, 1, false);
    st.standCreature(creature, { bearing, radius: spots[0].radius }, st.subject);
    st.showAnimal(creature, true);
    people = [{ person: creature, part: figure }];
  } else {
    ({ people } = st.companyMet({ id }, 1));
    for (const { person, side } of people) st.stand(person, bearing, radius, 1, side);
  }
  st.facing = st.shownFacing = bearing;
  st.bard.setHeading(st.subject.heading + bearing);
  st.actors.updateMatrixWorld(true);
  st.bard.group.updateMatrixWorld(true);
  const cam = st.camera;
  st.rig.cut();
  st.rig.update(st.subject, 0, null);
  cam.updateMatrixWorld(true);
  const ray = st.sightRay;
  return people.map(({ person, part }) => {
    let [all, behind, off] = [0, 0, 0];
    person.group.traverseVisible((o) => {
      const at = o.isMesh && o.geometry.attributes.position;
      if (!at) return;
      for (let i = 0; i < at.count; i += 2) {
        const point = o.localToWorld(cam.position.clone().fromBufferAttribute(at, i));
        all++;
        if (Math.abs(point.clone().project(cam).x) > 1) { off++; continue; }
        const to = point.sub(cam.position);
        ray.near = 0;
        ray.far = to.length();
        ray.set(cam.position, to.normalize());
        if (ray.intersectObject(st.bard.group, true).length) behind++;
      }
    });
    return { part, shown: 1 - (behind + off) / all, off: off / all };
  });
}

await Promise.all(screens.map(async (screen) => {
  const [width, height] = screen.split('x').map(Number);
  const ctx = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { failed = true; console.log('PAGEERROR', e.message); });
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage, null, { timeout: 60000 });
  const tallness = await page.evaluate((instrument) => {
    const { app, stage: st } = window.bard;
    app.stop();
    st.hud.putSignAway();
    if (instrument) st.bard.setInstrument({ id: instrument, color: 0xc98a4b, accent: 0xf2c98a });
    const stop = st.road.stops.find((x) => x.kind === 'encounter');
    st.pose({ s: stop.s - 0.5, dayFraction: 0.45 });
    st.currentStop = stop;
    st.setPhase('encounter');
    return st.rig.screenTallness;
  }, INSTRUMENT);
  const lines = [];
  for (const { id, figure, count } of met) {
    const seen = [];
    for (const b of [0, 0.5, 1]) for (const r of [0, 1]) {
      const drawn = { bearing: MEETING_BEARING[0] + (MEETING_BEARING[1] - MEETING_BEARING[0]) * b, radius: MEETING_RADIUS[r] };
      const place = { bearing: companyBearing(drawn.bearing, count, tallness), radius: drawn.radius };
      const people = await page.evaluate(shows, { id, figure, ...place });
      const least = people.reduce((a, p) => (p.shown < a.shown ? p : a));
      seen.push({ ...place, ...least });
      if (LOG) lines.push(`       ${place.bearing.toFixed(2)} ${place.radius.toFixed(1)} m  ${people.map((p) => `${p.part} ${p.shown.toFixed(2)}${p.off ? ` (${p.off.toFixed(2)} off)` : ''}`).join('  ')}`);
    }
    seen.sort((a, b) => a.shown - b.shown);
    const ok = seen[0].shown >= LEAST;
    if (!ok) failed = true;
    lines.push(`${ok ? 'ok  ' : 'FAIL'} ${screen.padEnd(8)} ${id.padEnd(18)} least ${seen[0].shown.toFixed(2)} (${seen[0].part}${seen[0].off ? `, ${seen[0].off.toFixed(2)} off` : ''} at ${seen[0].bearing.toFixed(2)})  middle ${seen[3].shown.toFixed(2)}`);
    if (SHOTS) {
      await page.evaluate(shows, { id, figure, ...seen[0] });
      await page.evaluate(() => { const { app, stage: st } = window.bard; app.renderFrame(st.scene, st.camera); });
      const url = await page.evaluate(() => { const { app, stage: st } = window.bard; app.renderFrame(st.scene, st.camera); return app.renderer.domElement.toDataURL('image/png'); });
      fs.writeFileSync(`${SHOTS}/clear-${screen}-${id}.png`, Buffer.from(url.split(',')[1], 'base64'));
    }
  }
  console.log(lines.join('\n'));
  await ctx.close();
}));
await browser.close();
process.exit(failed ? 1 : 0);
