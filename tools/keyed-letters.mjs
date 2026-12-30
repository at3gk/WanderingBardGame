// Does the walk say F♯ when the tune's key makes it one, and learn it? (M156, run 582)
//
// Sets out on each leg after the first festival (FIRES, default 13 to 19, one
// tune of the second book each) as somebody who knows every plain letter, and
// taps each note as it comes. Checks that a sharp or flat is named the whole
// way in the first time and later left to recall, that tapping it counts for its
// place, and that this
// evening's fire asks for one. Read the letters themselves off the pictures in
// OUT: the staff, close, as an altered note comes. STYLE=solfege for do re mi.
//
// Usage: npm run build && npx vite preview --port 4173 &  node tools/keyed-letters.mjs
// VIEWPORT=360x740. About a minute and a half; FIRES in two halves, side by side, is quicker. Exits 1 on a failure.
import fs from 'node:fs';
import { launch, BASE_URL } from './browser.mjs';

const OUT = process.env.OUT ?? '/tmp/keyed-letters';
fs.mkdirSync(OUT, { recursive: true });
const FIRES = (process.env.FIRES ?? '13,14,15,16,17,18,19').split(',').map(Number);
const [width, height] = (process.env.VIEWPORT ?? '360x740').split('x').map(Number);
const STYLE = process.env.STYLE;
const browser = await launch();
let failed = false;

async function look(fires) {
  const page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 3, isMobile: true, hasTouch: true })).newPage();
  const check = (what, ok, saw) => {
    if (!ok) failed = true;
    console.log(`${ok ? 'ok  ' : 'FAIL'} fire ${fires} ${what} (${saw})`);
  };
  page.on('pageerror', (e) => check('no page error', false, e.message));
  await page.clock.setFixedTime(new Date('2026-12-30T12:00:00Z'));
  await page.addInitScript(({ fires, style }) => {
    if (style === 'solfege') localStorage.setItem('wb.learn.v1', JSON.stringify({ v: 1, t: Date.UTC(2026, 11, 29, 12), p: {}, l: style }));
    const t = Date.UTC(2026, 11, 29, 12);
    localStorage.setItem('wb.quality.v1', 'low');
    localStorage.setItem('wb.journey.v1', JSON.stringify({
      v: 1, day: '2026-12-29', t, phase: 'resting', s: 600, f: 0.9, coins: 50, delight: 5, instrument: 'lute', unlocked: ['lute'], visited: [], tunes: ['mary'],
      metres: 630 * fires, earned: 90 * fires, encounters: 2 * fires, campfires: fires, journal: [],
    }));
  }, { fires, style: STYLE });
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage?.beats?.length, null, { timeout: 90000 });
  const before = await page.evaluate(() => {
    const st = window.bard.stage;
    for (let step = -4; step < 16; step++) st.scaffold.positions[step] = { strength: 31, peak: 31, band: 0, gained: 0, cap: 12 };
    st.refreshLeads();
    const canvas = window.bard.app.renderer.domElement;
    const altered = (window.__altered = (note) => note.step !== null && [1, 3, 6, 8, 10].includes(((st.beats.find((b) => b.index === note.index)?.semitone % 12) + 12) % 12));
    window.__leads = {};
    window.__steps = [];
    let tried = -1;
    setInterval(() => {
      for (const note of st.notes.live.values()) {
        if (!altered(note)) continue;
        window.__leads[note.index] = note.revealLeadMs;
        if (note.state === 'struck') window.__steps.push(note.step);
      }
      const beat = st.beats.find((b) => !b.rest && b.index >= st.performance.noteIndex && b.index > tried);
      if (beat && st.tuneNowMs() >= beat.hitTimeMs - 10) {
        tried = beat.index;
        canvas.dispatchEvent(new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', bubbles: true, clientX: 180, clientY: 560 }));
      }
    }, 8);
    return { tune: st.playingId, signature: st.notes.signature.length };
  });
  check('sets out with a tune in a key', before.signature > 0, `${before.tune}, ${before.signature} in the signature`);
  let shots = 0;
  const seen = new Set();
  for (let i = 0; i < 200 && shots < 4; i++) {
    const near = await page.evaluate(() => {
      const st = window.bard.stage;
      const note = [...st.notes.live.values()].find((n) => window.__altered(n) && n.state === 'travelling' && n.hitTimeMs - st.tuneNowMs() < 1300 && n.hitTimeMs > st.tuneNowMs());
      return note ? note.index : null;
    });
    if (near !== null && !seen.has(near)) {
      seen.add(near);
      await page.screenshot({ path: `${OUT}/${width}-${fires}-${shots++}.png`, clip: { x: 0, y: height * 0.55, width, height: height * 0.45 } });
    }
    await page.waitForTimeout(120);
  }
  const got = await page.evaluate(() => {
    const st = window.bard.stage;
    st.journey.tunes = ['row', st.playingId, 'mary'];
    const line = st.lineFor();
    return { leads: Object.values(window.__leads), taught: Object.entries(st.scaffold.positions).filter(([, p]) => p.gained > 0).map(([s]) => Number(s)), marked: [...new Set(window.__steps)], line: line.song.id, asked: line.line.filter((n) => n.asked && [1, 3, 6, 8, 10].includes(((n.semitone % 12) + 12) % 12)).length };
  });
  check('names it the whole way in the first time', got.leads[0] >= 1800, got.leads.join(' '));
  check('and later leaves it to be recalled', got.leads.length < 3 || Math.min(...got.leads) < 1000, `least ${Math.min(...got.leads)} ms`);
  check('tapping it counts for its place', got.marked.some((step) => got.taught.includes(step)), `places ${got.marked.join(' ')}`);
  check('the fire asks for one', got.asked > 0, `${got.asked} in ${got.line}`);
  await page.close();
}

for (let i = 0; i < FIRES.length; i += 3) await Promise.all(FIRES.slice(i, i + 3).map(look));
await browser.close();
process.exit(failed ? 1 : 0);
