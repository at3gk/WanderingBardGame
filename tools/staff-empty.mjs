// How long does the staff stand with nothing on it? (M210, run 623) Plays the first walk
// as a beginner does, and times every stretch in which the staff is up and no note, rest or
// bar line on it can be seen. Nothing to read for two seconds looks like a game that stopped.
//
// Usage: npm run build && npx vite preview &  node tools/staff-empty.mjs
// SECONDS=75 (the breath is at 35; 180 for the busk too), VIEWPORT=360x740, MOST=0.8, DATE=, MISS=0.12 (a long note missed leaves it bare longer).
// INSTRUMENT=<id> plays another: the slower it is, the longer the gaps.
// OUT=<dir> saves a picture of each long one. Exits 1 when one lasts over MOST seconds.
import fs from 'node:fs';
import { launch, BASE_URL } from './browser.mjs';

const { OUT } = process.env;
if (OUT) fs.mkdirSync(OUT, { recursive: true });
const MOST = Number(process.env.MOST ?? 0.8);
const SECONDS = Number(process.env.SECONDS ?? 75);
const [width, height] = (process.env.VIEWPORT ?? '360x740').split('x').map(Number);
const browser = await launch();
const page = await (await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true })).newPage();
page.on('pageerror', (e) => { console.log('FAIL page error', e.message); process.exitCode = 1; });
await page.clock.setFixedTime(new Date(`${process.env.DATE ?? '2026-12-29'}T16:00:00Z`));
await page.goto(BASE_URL);
await page.waitForFunction(() => window.bard?.stage?.beats?.length, null, { timeout: 60000 });
await page.evaluate(({ miss, instrument }) => {
  const st = window.bard.stage;
  const canvas = window.bard.app.renderer.domElement;
  const tap = () => canvas.dispatchEvent(new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', bubbles: true }));
  const got = (window.__got = { spans: [], open: null, seen: 0 });
  if (instrument) { st.journey = { ...st.journey, unlockedInstruments: [...st.journey.unlockedInstruments, instrument] }; st.takeOut(instrument); }
  const close = () => { if (got.open) { got.spans.push({ ...got.open, sec: +(performance.now() / 1000 - got.open.at).toFixed(2) }); got.open = null; } };
  let beats = null;
  let tried = -1;
  let ring = null;
  let ringAt = 0;
  setInterval(() => {
    if (st.beats !== beats) { beats = st.beats; tried = -1; }
    // Put away: it stands empty no longer, though nothing draws it again.
    if (!st.notes.group.visible) close();
    const now = st.tuneNowMs();
    const beat = beats.find((b) => !b.rest && b.index > tried && b.index >= (st.performance?.noteIndex ?? 0));
    if (beat && now >= beat.hitTimeMs - 10) { tried = beat.index; if (beat.index === 0 || Math.random() >= miss) tap(); }
    // A note that stands and waits: found a second later.
    if (st.notes.waitingIndex !== ring) { ring = st.notes.waitingIndex; ringAt = performance.now(); }
    else if (ring !== null && performance.now() - ringAt > 1000) { ringAt = performance.now(); tap(); }
  }, 8);
  const write = st.notes.update.bind(st.notes);
  st.notes.update = (now) => {
    write(now);
    const n = st.notes;
    const up = n.group.visible && n.presence.value > 0.9;
    const marks = [...n.aAlpha.array].slice(n.signature.length).some((a) => a > 0.15);
    const empty = up && !marks && !n.barLines.visible;
    if (up) got.seen++;
    const at = performance.now() / 1000;
    if (!empty) { close(); return; }
    if (got.open) return;
    const next = st.beats.find((b) => b.hitTimeMs > now);
    const last = st.beats.findLast((b) => b.hitTimeMs <= now);
    got.open = { at, m: Math.round(st.journey.s), mode: st.tuneMode, song: st.playingId, after: last && (last.breath ? 'breath' : last.rest ? 'rest' : `note of ${last.beats}`), gapMs: last && next ? Math.round(next.hitTimeMs - last.hitTimeMs) : null };
  };
}, { miss: Number(process.env.MISS ?? 0.12), instrument: process.env.INSTRUMENT });
const end = Date.now() + SECONDS * 1000;
let shot = null;
const kept = new Set();
while (Date.now() < end) {
  const open = await page.evaluate(() => (window.__got.open ? { at: window.__got.open.at, for: performance.now() / 1000 - window.__got.open.at } : null));
  // And of the first long note or rest that stays.
  const stays = OUT && (await page.evaluate(() => { const n = window.bard.stage.notes; return [...n.live.values()].find((v) => v.heldMs > 0 && n.nowMs - v.hitTimeMs > v.heldMs * 0.45)?.cell ?? null; }));
  if (OUT && stays !== null && !kept.has(stays)) { kept.add(stays); await page.screenshot({ path: `${OUT}/stays-${stays}.png` }); }
  if (OUT && open && open.for > 0.5 && shot !== open.at) { shot = open.at; await page.screenshot({ path: `${OUT}/empty-${Math.round(open.at)}s.png` }); }
  await page.waitForTimeout(100);
}
const { spans, open, seen } = await page.evaluate(() => window.__got);
if (open) console.log('still empty at the end', JSON.stringify(open));
for (const { sec, at, ...rest } of spans) if (sec > 0.3) console.log(`${sec.toFixed(2)} s at ${at.toFixed(0)} s`, JSON.stringify(rest));
const longest = Math.max(0, ...spans.map((s) => s.sec));
const ok = seen > 100 && longest <= MOST;
console.log(`${ok ? 'PASS' : 'FAIL'} longest ${longest} s, most ${MOST}; the staff was up for ${seen} frames`);
await browser.close();
if (!ok) process.exitCode = 1;
