// How long before its beat can a note be seen? (run 419, task 336.)
//
// The core mechanic is tapping as a note reaches the barline, so the time a
// note is on screen before it gets there is the player's whole warning. The
// lane lives in the world and each phase has its own camera, so a camera
// change can quietly spend that warning: run 417's portrait busk did.
//
// Poses each phase at each stop on every viewport, waits SETTLE_MS, then
// walks a note's flight (TRAVEL_MS, the same path the live notes take)
// through the live camera and reports:
//   lead   ms before the beat from which the whole head stays in the frame;
//   run    width of screen that stretch covers, in CSS px;
//   lane   lane length as a share of the full lane (0.4 is its hard floor);
//   head   a full-size head's width at the barline, CSS px;
//   bar    the barline's x, 0..1 of the width.
// Fails (exit 1) when any lead is under MIN_LEAD ms (default 1500).
//
// ONLY=<profile,...>, POSES=<s,...>, PHASES=busking,walking, SHOTS=1.
// Needs `vite preview` on 4173 (or BARD_URL).
import { launch, BASE_URL } from './browser.mjs';

const TRAVEL_MS = 1800;
const MIN_LEAD = Number(process.env.MIN_LEAD ?? 1500);
const SETTLE_MS = Number(process.env.SETTLE_MS ?? 3500);
const POSES = process.env.POSES?.split(',').map(Number);
// 148.2 is a busking stop, where a walking bard stops to play; the walk is
// measured on open road instead (run 420).
const DEFAULT_POSES = { busking: [148.2], walking: [60] };
const PHASES = (process.env.PHASES ?? 'busking,walking').split(',');
const ALL = [
  ['phone-portrait', { width: 390, height: 844, isMobile: true, hasTouch: true }],
  ['phone-landscape', { width: 844, height: 390, isMobile: true, hasTouch: true }],
  ['tablet-portrait', { width: 820, height: 1180, isMobile: true, hasTouch: true }],
  ['desktop', { width: 1280, height: 720 }],
];
const PROFILES = process.env.ONLY ? ALL.filter(([n]) => process.env.ONLY.split(',').includes(n)) : ALL;

function probe(TRAVEL_MS) {
  const stage = window.bard.stage;
  const n = stage.notes;
  const camera = stage.camera;
  camera.updateMatrixWorld(true);
  const V3 = Object.getPrototypeOf(camera.position).constructor;
  const v = new V3();
  const w = innerWidth;
  const size = n.glyphMaterial.uniforms.uSize.value;
  const right = new V3().setFromMatrixColumn(camera.matrixWorld, 0);
  /** Centre x and half-width of a full head `lead` ms before its beat, CSS px. */
  const at = (lead) => {
    n.pointOnLane(n.arcAt(1 - lead / TRAVEL_MS), v);
    n.laneToWorld(v);
    const side = v.clone().addScaledVector(right, size / 2).project(camera).x;
    const x = v.project(camera).x;
    return { x: ((x + 1) / 2) * w, half: (Math.abs(side - x) / 2) * w };
  };
  let lead = 0;
  // The cell has air round the head; half of it is about the head itself.
  for (let ms = 0; ms <= TRAVEL_MS; ms += 20) {
    const p = at(ms);
    if (p.x - p.half * 0.5 < 0 || p.x + p.half * 0.5 > w) break;
    lead = ms;
  }
  const bar = at(0);
  return {
    phase: stage.journey.phase,
    lead,
    run: Math.abs(at(lead).x - bar.x),
    lane: n.flat ? 1 : n.builtLengthStep / 20, // the flat staff is never shortened
    head: bar.half,
    bar: bar.x / w,
  };
}

const browser = await launch();
const fails = [];
async function measure([name, { width, height, ...rest }]) {
  for (const phase of PHASES) {
    for (const s of POSES ?? DEFAULT_POSES[phase] ?? [60]) {
      const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, ...rest });
      const page = await ctx.newPage();
      page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
      await page.goto(BASE_URL);
      await page.waitForFunction(() => window.bard?.stage, null, { timeout: 60000 });
      await page.evaluate((o) => window.bard.pose(o), { s, phase });
      await page.waitForTimeout(SETTLE_MS);
      const r = await page.evaluate(probe, TRAVEL_MS);
      const bad = r.phase !== phase ? `phase ${r.phase}` : r.lead < MIN_LEAD ? `lead ${r.lead} < ${MIN_LEAD}` : '';
      if (bad) fails.push(`${name} ${phase} s=${s}`);
      console.log(
        `${name.padEnd(16)} ${phase.padEnd(8)} s=${String(s).padEnd(6)} lead ${String(r.lead).padStart(4)} ms  run ${r.run.toFixed(0).padStart(3)} px  lane ${r.lane.toFixed(2)}  head ${r.head.toFixed(0)} px  bar ${r.bar.toFixed(2)}  ${bad ? 'FAIL ' + bad : 'ok'}`,
      );
      if (process.env.SHOTS === '1') await page.screenshot({ path: `lead-${phase}-${s}-${name}.png` });
      await ctx.close();
    }
  }
}
// Two screens at a time: enough to finish in a minute, few enough that the
// software renderer still settles every shot.
for (let i = 0; i < PROFILES.length; i += 2) await Promise.all(PROFILES.slice(i, i + 2).map(measure));
await browser.close();
console.log(fails.length ? `FAIL: ${fails.length} (${fails.join(', ')})` : `note-lead: every note is in the frame at least ${MIN_LEAD} ms before its beat`);
process.exit(fails.length ? 1 : 0);
