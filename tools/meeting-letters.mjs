// Something to recall at a meeting (M141, run 571): is a half-known note bare when
// it comes to stand at the barline, and is everybody told its letter?
//
// Every place is put in each BAND of help (default 4,2,0; 4 is a newcomer) and a
// line is played at a meeting GAP ms after each note begins to stand (default
// 350,2000: quicker than the letter, and slower). Checks that
//   - to a newcomer every letter is there before the note is,
//   - to anybody else some notes stand bare,
//   - every played note's letter is up for at least 600 ms in all, before or after the tap.
// SHOTS=dir keeps pictures. VIEWPORT=360x740. Cases run side by side: about a minute.
// Usage: npm run build && npx vite preview --port 4173 &  node tools/meeting-letters.mjs
import { launch, BASE_URL } from './browser.mjs';

const SHOTS = process.env.SHOTS;
const list = (text) => text.split(',').map(Number);
const BANDS = list(process.env.BAND ?? '4,2,0');
const GAPS = list(process.env.GAP ?? '350,2000');
const [width, height] = (process.env.VIEWPORT ?? '360x740').split('x').map(Number);
const STRENGTH = { 4: 0, 3: 7, 2: 13, 1: 21, 0: 31 };
const browser = await launch();
let failed = 0;

async function one(band, gap) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: SHOTS ? 2 : 1, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { failed++; console.log('PAGEERROR', e.message); });
  // Enough frames a second to time a letter by.
  if (!SHOTS) await page.addInitScript(() => localStorage.setItem('wb.quality.v1', 'low'));
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage?.beats?.length, null, { timeout: 60000 });
  await page.evaluate(({ band, strength }) => {
    const st = window.bard.stage;
    for (let step = -4; step < 16; step++) st.scaffold.positions[step] = { strength, peak: strength, band, gained: 0, cap: 0 };
    const stop = st.road.stops.find((x) => x.kind === 'encounter' || x.kind === 'crossroads');
    st.pose({ s: stop.s - 5 });
  }, { band, strength: STRENGTH[band] });
  await page.waitForFunction(() => window.bard.stage.meetingTune, null, { timeout: 60000, polling: 30 });
  const run = page.evaluate(async (gap) => {
    const st = window.bard.stage;
    const { notes, meetingTune: tune } = st;
    const canvas = window.bard.app.renderer.domElement;
    const now = () => st.app.globals.uTime.value * 1000;
    const seen = new Map();
    let last = now();
    let since = null;
    let over = null;
    while (st.meetingTune === tune && (over === null || now() - over < 1400)) {
      const dt = now() - last;
      last = now();
      for (const [index, note] of notes.live) {
        if (note.step === null) continue;
        const at = seen.get(index) ?? { up: 0, bare: null };
        seen.set(index, at);
        // What is drawn: the letter, and the note it is in.
        const drawn = notes.painted.indexOf(note);
        const i = drawn + notes.signature.length;
        if (drawn >= 0 && notes.aLetter.array[i] > 0.8 && notes.aAlpha.array[i] > 0.6) at.up += dt;
        if (index === notes.waitingIndex && at.bare === null) at.bare = notes.aLetter.array[i] < 0.5;
      }
      const ring = notes.waitingIndex;
      if (ring === null) since = null;
      else if (since?.ring !== ring) since = { ring, at: now() };
      else if (now() - since.at >= gap && !since.done) {
        since.done = true;
        canvas.dispatchEvent(new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', bubbles: true, clientX: 180, clientY: 560 }));
      }
      if (tune.over && over === null) over = now();
      await new Promise((r) => requestAnimationFrame(r));
    }
    return { line: tune.notes.length, played: tune.played, notes: [...seen].filter(([index]) => index < tune.played).map(([, n]) => n).map((n) => ({ up: Math.round(n.up), bare: n.bare })) };
  }, gap);
  let done = false;
  run.finally(() => { done = true; });
  for (let n = 0; !done; n++) {
    if (SHOTS && n < 14) await page.screenshot({ path: `${SHOTS}/band${band}-gap${gap}-${String(n).padStart(2, '0')}.png` });
    await page.waitForTimeout(300);
  }
  const got = await run;
  const bare = got.notes.filter((n) => n.bare).length;
  const least = Math.min(...got.notes.map((n) => n.up));
  const bad = [];
  if (got.played !== got.line) bad.push('the line was not finished');
  if (band === 4 && bare) bad.push('a newcomer met a bare note');
  if (band <= 2 && !bare) bad.push('nothing to recall');
  if (least < 600) bad.push('a letter was not told');
  failed += bad.length;
  console.log(`${bad.length ? 'FAIL' : 'ok  '} band ${band}, tapped after ${gap} ms: ${bare} of ${got.line} stood bare, letters up ${least} ms at least [${got.notes.map((n) => n.up).join(' ')}] ${bad.join('; ')}`);
  await ctx.close();
}

const cases = BANDS.flatMap((band) => GAPS.map((gap) => [band, gap]));
await Promise.all([0, 1].map(async () => { for (let next = cases.shift(); next; next = cases.shift()) await one(...next); }));
await browser.close();
process.exit(failed ? 1 : 0);
