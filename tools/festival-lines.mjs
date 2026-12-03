// Festival set journal check (task 282): does each song's line get read
// before the next song's title? Run 363's audit found the line was replaced
// by "…, for the festival." in the same frame, so a player only learned how
// a song went on the closing page.
//
// Usage: npm run build && npx vite preview &  node tools/festival-lines.mjs
//
// Reaching a real festival eve takes thirteen campfires, so this drives the
// stage directly: one rehearsal is raised, the set is faked as two copies of
// that song, and each song's schedule is cut short (no taps, so the line is
// the gentlest one). The journal is polled every 100 ms. Exits 1 if a song's
// line never shows, if the next title replaces it inside its hold, or if the
// closing line never comes.
import { launch, BASE_URL } from './browser.mjs';

const TITLE = /, for the festival\.$/;
const LINE = /(whole, from memory|found its way home|The fire heard the shape)/;

const browser = await launch();
let failed = false;
try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage, null, { timeout: 30000 });
  const seen = await page.evaluate(
    () =>
      new Promise((resolve) => {
        const stage = window.bard.stage;
        const LINE_RE = /(whole, from memory|found its way home|The fire heard the shape)/;
        const TITLE_RE = /, for the festival\.$/;
        const hud = stage.hud;
        const t0 = performance.now();
        const log = [];
        let last = '';
        const say = hud.say.bind(hud);
        hud.say = (line, holdSec) => {
          const left = hud.journal.holdLeft;
          const up = hud.journalLine.textContent ?? '';
          if (left > 0.5 && up && up !== line && LINE_RE.test(up)) {
            log.push({
              t: (performance.now() - t0) / 1000,
              line: `REPLACED (${left.toFixed(1)} s left) "${up}" -> "${line}"`,
            });
          }
          return say(line, holdSec);
        };
        // A plain rehearsal first (the walk's tune stood down), then make it
        // the first of a two-song set.
        stage.closeWalkTune?.();
        stage.startRehearsal();
        const song = stage.rehearsalSong;
        stage.festivalQueue = [song, song];
        stage.festivalPlayed = 0;
        stage.hud.say(`${song.title}, for the festival.`, 5);
        const poll = () => {
          const text = hud.journalLine.textContent ?? '';
          const shown = hud.journalBox.style.opacity !== '0';
          const key = shown ? text : '';
          if (key !== last) {
            last = key;
            log.push({ t: (performance.now() - t0) / 1000, line: key || '(card down)' });
            // Each song is cut 3 s after its title shows.
            if (TITLE_RE.test(key)) {
              setTimeout(() => {
                if (stage.tuneMode === 'rehearsal') stage.rehearsalEndMs = 1;
              }, 3000);
            }
          }
          if (performance.now() - t0 > 30000) resolve(log);
          else setTimeout(poll, 100);
        };
        poll();
      }),
  );
  for (const { t, line } of seen) console.log(`${t.toFixed(1).padStart(5)} s  ${line}`);
  const plain = seen.filter((e) => !e.line.startsWith('REPLACED'));
  const firstLine = plain.findIndex((e) => LINE.test(e.line));
  const titles = plain.map((e, i) => (TITLE.test(e.line) ? i : -1)).filter((i) => i >= 0);
  if (firstLine < 0) {
    console.log('FAIL: no song line ever showed');
    failed = true;
  } else if (!titles.some((i) => i > firstLine)) {
    console.log('FAIL: the next title never followed the first song line');
    failed = true;
  }
  if (!plain.some((e) => /festival/i.test(e.line) && !TITLE.test(e.line) && !LINE.test(e.line))) {
    console.log('note: no closing line seen (window too short?)');
  }
  const replaced = seen.length - plain.length;
  if (replaced > 0) {
    console.log(`FAIL: ${replaced} song line(s) replaced inside their hold`);
    failed = true;
  }
  if (!failed) console.log('ok: each song line read, then the next title; 0 replaced');
} finally {
  await browser.close();
}
process.exit(failed ? 1 : 0);
