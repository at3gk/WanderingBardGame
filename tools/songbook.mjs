// The songbook and the instrument case (ROADMAP M11): can they be read and used
// with a thumb, and does reading them cost anything?
//
// Usage: npm run build && npx vite preview &  node tools/songbook.mjs
// VIEWPORT=390x844 (default). SHOTS=1 writes book-<name>.png. Exits 1 on failure.
import { launch, BASE_URL } from './browser.mjs';

const [VW, VH] = (process.env.VIEWPORT ?? '390x844').split('x').map(Number);
const browser = await launch();
const failures = [];
const check = (ok, what) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`);
  if (!ok) failures.push(what);
};
try {
  const context = await browser.newContext({
    viewport: { width: VW, height: VH }, deviceScaleFactor: 1, isMobile: true, hasTouch: true,
  });
  const page = await context.newPage();
  page.on('pageerror', (e) => check(false, `page error: ${e.message}`));
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.app.renderer.info.render.frame > 2, null, { timeout: 60000 });
  const wait = (ms) => page.waitForTimeout(ms);
  const shot = async (name) => { if (process.env.SHOTS === '1') await page.screenshot({ path: `book-${name}.png` }); };
  const road = () => page.evaluate(() => {
    const st = window.bard.stage;
    return { s: st.journey.s, hits: st.performance?.hits ?? 0, misses: st.performance?.misses ?? 0,
      pinned: st.journey.songChoice, playing: st.playingId, held: st.wait.heldMs, open: st.hud.isMenuOpen };
  });
  /** Everything that can be pressed on the page that is up. */
  const read = () => page.evaluate(() => {
    const dialog = [...document.querySelectorAll('[role="dialog"]')].find((n) => getComputedStyle(n).visibility === 'visible');
    if (!dialog) return null;
    return [...dialog.querySelectorAll('[role="button"]')].filter((n) => n.offsetParent).map((n) => {
      const b = n.getBoundingClientRect();
      const words = [...n.querySelectorAll('span')];
      return { text: n.textContent, x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width, h: b.height,
        size: parseFloat(getComputedStyle(n).fontSize), cut: words.some((w) => w.scrollWidth > w.clientWidth + 1),
        dialog: dialog.getAttribute('aria-label'), picture: !!n.querySelector('svg'), now: n.getAttribute('aria-current') === 'true' };
    });
  });
  const press = async (text) => {
    const rows = await read();
    const at = rows.find((r) => r.text === text) ?? rows.find((r) => r.text.includes(text));
    if (!at) throw new Error(`no "${text}" on the page`);
    await page.touchscreen.tap(at.x, at.y);
    await wait(300);
  };
  const corner = async (label) => {
    const at = await page.evaluate((l) => {
      const b = document.querySelector(`[aria-label^="${l}"]`).getBoundingClientRect();
      const x = b.x + b.width / 2, y = b.y + b.height / 2;
      return { x, y, w: b.width, h: b.height };
    }, label);
    await page.touchscreen.tap(at.x, at.y);
    await wait(300);
    return at;
  };
  const choices = (rows) => rows.filter((r) => !/^(Close|Back|Turn the page|Read on)/.test(r.text));
  const readable = (rows, what) => {
    const bad = rows.filter((r) => r.h < 48 || r.w < 48 || r.size < 17 || r.cut);
    check(bad.length === 0, `${what}: ${rows.length} things to press, all 48 px, 17 px type, none cut off ${bad.map((r) => `[${r.text} ${r.w}x${r.h} ${r.size}px]`).join(' ')}`);
    const bare = choices(rows).filter((r) => !r.picture && !/^(Yes|let)/.test(r.text));
    check(bare.length === 0, `${what}: a picture on every row, for a child who cannot read ${bare.map((r) => r.text).join(', ')}`);
  };
  /** Tap each note as it is waited for, or just keep tapping. */
  const play = async (ms) => {
    for (const end = Date.now() + ms; Date.now() < end; ) {
      await page.touchscreen.tap(VW * 0.7, VH * 0.4);
      await wait(250);
    }
  };

  await play(3000);
  await shot('road');
  const at = await corner('Songbook');
  check(at.w >= 48 && at.h >= 48 && at.y > VH / 2, `the book is ${at.w}x${at.h}, low on the screen`);
  const first = await read();
  check(!!first, 'the book opens');
  readable(first, 'first page');
  check(first.find((r) => r.now)?.text.includes('Any tune'), 'it shows that the road is choosing');
  await shot('open');
  await wait(1000);
  const a = await road();
  await wait(7500); // the old column shut itself after 7 s
  const b = await road();
  check(b.open, 'it stays open for a slow reader');
  check(b.s - a.s < 0.05 && b.misses === a.misses && b.held > 0, `nothing goes by meanwhile (${(b.s - a.s).toFixed(2)} m, ${b.misses - a.misses} missed)`);
  let pages = 1;
  const seen = first.map((r) => r.text);
  const keeping = [];
  for (await press('Turn the page'); pages < 9; await press('Turn the page')) {
    const rows = await read();
    if (rows[0].text === first[0].text) break;
    pages += 1;
    readable(rows, `page ${pages}`);
    await shot(`page-${pages}`);
    if (rows[0].dialog !== first[0].dialog) keeping.push(...choices(rows).map((r) => r.text));
    seen.push(...rows.map((r) => r.text));
  }
  check(pages > 1 && pages < 9, `turning the page comes round to the first again (${pages} pages)`);
  check(['The second bookmark', 'Save a copy', 'Bring back', 'Picture quality', 'Privacy'].every((t, i) => keeping[i]?.startsWith(t)) && keeping.length === 5,
    `what looks after the walk has pages of its own, with no tune on them (${keeping.join(', ')})`);

  // The privacy words (M27): the last row of the book, read here and nowhere else.
  check(seen.filter((t) => !/^(Close|Turn the page)/.test(t)).at(-1) === 'Privacy', 'Privacy is the last thing in the book');
  for (let n = 1; n < pages; n++) await press('Turn the page');
  await press('Privacy');
  await shot('privacy');
  const words = () => page.evaluate(() => {
    const at = document.querySelector('[role="dialog"] h2')?.parentElement;
    return at && { top: at.scrollTop, end: at.scrollTop + at.clientHeight >= at.scrollHeight - 2, wide: at.scrollWidth > at.clientWidth + 1,
      size: parseFloat(getComputedStyle(at).fontSize), text: at.textContent, links: at.querySelectorAll('a').length };
  });
  const top = await words();
  check(top?.text.includes('collects nothing') && !top.wide && top.size >= 17 && top.links === 0, 'the privacy words are there, 17 px, inside the page, with no way out of the app');
  readable(await read(), 'under them');
  const cdp = await context.newCDPSession(page);
  const finger = (type, up) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: VW / 2, y: VH / 2 - up }] });
  await finger('touchStart', 0);
  for (let up = 15; up <= 120; up += 15) {
    await finger('touchMove', up);
    await wait(30);
  }
  await finger('touchEnd');
  await wait(500);
  const pulled = await words();
  check(pulled.top > 60, `a thumb pulls them along (${pulled.top.toFixed(0)} px)`);
  let turns = 0;
  for (; turns < 20 && !(await words()).end; turns++) {
    await press('Read on');
    await wait(700);
  }
  check((await words()).end && !(await read()).some((r) => r.text.includes('Read on')), `"Read on" reaches the end and goes (${turns} presses)`);
  await shot('privacy-end');
  await press('Back');
  check((await read())?.some((r) => r.text === 'Privacy') && !(await words()), 'Back turns to the page it was on');
  await press('Privacy');
  await page.evaluate(() => window.bard.stage.back());
  check((await road()).open && !(await words()), "the phone's back button does the same");

  // Well clear of the page: a browser gives a tap at its edge to the nearest thing on it.
  await page.touchscreen.tap(...(VW > VH ? [20, VH * 0.4] : [VW * 0.5, 6]));
  await wait(300);
  const c = await road();
  check(!c.open && c.hits === b.hits, 'a tap on the road puts it away and plays nothing');
  await play(3000);
  const d = await road();
  check(d.hits > c.hits && d.s > c.s, `and the walk goes on (${d.hits - c.hits} notes, ${(d.s - c.s).toFixed(1)} m)`);

  await corner('Songbook');
  await press('Hot Cross Buns');
  const e = await road();
  check(e.pinned === 'buns' && e.playing === e.pinned && !e.open, `a tune is taken (${e.pinned})`);
  await wait(3000);
  const f = await road();
  check(f.held > 0 && f.misses === 0, 'its first note waits to be tapped');
  await corner('Songbook');
  const pinned = await read();
  readable(pinned, 'with a tune taken');
  check(pinned.find((r) => r.now)?.text.includes('Hot Cross Buns'), 'the book marks it');
  await shot('taken');
  await corner('Songbook');
  check(!(await road()).open, 'the corner closes it again');

  // The case, with everything in it.
  await page.evaluate(() => {
    const st = window.bard.stage;
    st.journey = { ...st.journey, unlockedInstruments: ['lute', 'reed-flute', 'hand-drum', 'harp', 'hurdy-gurdy', 'bells'] };
    st.refreshCase();
  });
  await corner('Instrument case');
  const kit = await read();
  readable(kit, 'the case');
  await shot('case');
  await press('Close');
  check(!(await road()).open, 'Close closes it');

  // Letting a family tune go, on the worst title a family could give it.
  await page.evaluate(() => {
    const st = window.bard.stage;
    st.hud.setSongbook([{ id: 'x', name: 'Grandmother’s very long song about the sea', letGo: true }], null);
  });
  await corner('Songbook');
  await press('×');
  await shot('let-go');
  const ask = await read();
  check(ask.some((r) => /go\?/.test(r.text)), 'the × asks first');
  check(ask.every((r) => r.w >= 48 && r.h >= 48), 'and its answer is a whole thumb');
} finally {
  await browser.close();
}
if (failures.length) { console.error(`\n${failures.length} problem(s)`); process.exit(1); }
console.log('\nThe songbook and the case can be read, reached and put away.');
