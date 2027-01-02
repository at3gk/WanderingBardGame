// Coming back on another day (M15, run 438). Seeds a real save and checks that
// the sign names the road and something new, covers neither the staff nor the
// purse, and that the very first tap plays a note and puts the sign away.
//
// CASES (default all): two, the second day; ten, a player with nothing new to
// learn; mid, a walk left halfway an hour ago; eve, the festival's day; family,
// a second bookmark that has a journey; fresh, an unwalked second bookmark;
// found, foundfam and night, the road after a fire that gave an instrument (M72): the next
// morning, the same with a second bookmark, and straight on from the fire.
//
// Usage: npm run build && npx vite preview &  node tools/day-two.mjs
// VIEWPORT=390x844 for one screen (default 360x740, 390x844, 844x390; about
// a minute a screen). SHOTS=<dir> writes a picture of each sign, the road after the
// tap, and the songbook's last page. Exits 1 if a check fails.
import { launch, BASE_URL } from './browser.mjs';

const SCREENS = (process.env.VIEWPORT ?? '360x740,390x844,844x390').split(',');
const ONLY = (process.env.CASES ?? 'two,ten,mid,eve,family,fresh,found,foundfam,night').split(',');
const SHOTS = process.env.SHOTS;
const DAY = 86_400_000;
const at = (ms) => new Date(Date.now() - ms);
const key = (ms) => at(ms).toISOString().slice(0, 10);

function save(awayMs, legs, mid) {
  const t = at(awayMs).getTime();
  return {
    'wb.journey.v1': {
      v: 1, day: key(awayMs), t, phase: mid ? 'walking' : 'resting', s: mid ? 300 : 640, f: mid ? 0.5 : 0.9,
      coins: 14, delight: 5, instrument: 'lute', unlocked: ['lute'],
      // Today's road may have a stop where the half-done walk stands, and it would begin at once.
      visited: mid ? ['busk', 'crossroads', 'encounter', 'vista'].flatMap((kind) => [0, 1, 2].map((n) => `${key(awayMs)}/${kind}/${n}`)) : [], tunes: ['mary'],
      metres: 640 * legs + (mid ? 300 : 0), earned: 20 * legs, encounters: legs, campfires: legs, journal: [],
      // Its coins are spent, so no cloak is held out (M240): `cloaks.mjs` looks at that.
      cloaks: ['marigold'],
    },
    'wb.idle.v1': { v: 1, since: t, i: 'lute', q: 0.5 },
  };
}
const SONGS = ['mary', 'twinkle', 'ode', 'buns', 'row', 'macdonald', 'london', 'frere', 'jingle', 'oldman', 'spider', 'mulberry'];
const carried = (awayMs) => ({ 'wb.learn.v1': { v: 1, t: at(awayMs).getTime(), p: {}, w: Object.fromEntries(SONGS.map((id) => [id, 3])) } });
const second = (records) => Object.fromEntries(Object.entries(records).map(([k, v]) => [`${k}.b1`, v]));
const holding = (records, ...ids) => ({ ...records, 'wb.journey.v1': { ...records['wb.journey.v1'], unlocked: ['lute', ...ids] } });
const CASES = {
  found: holding(save(DAY, 1), 'reed-flute'),
  foundfam: { ...holding(save(DAY, 7), 'reed-flute', 'hand-drum', 'harp', 'hurdy-gurdy'), ...second(save(2 * DAY, 5)) },
  night: holding(save(0, 2), 'reed-flute', 'hand-drum'),
  two: save(DAY, 1),
  ten: { ...save(2 * DAY, 9), ...carried(2 * DAY) },
  mid: save(3_600_000, 3, true),
  eve: save(2 * DAY, 12),
  family: { ...save(DAY, 2), ...second(save(2 * DAY, 5)) },
  fresh: { ...save(DAY, 2), 'wb.bookmark.v1': 1 },
};

const browser = await launch();
let failed = 0;
const check = (ok, text) => {
  if (!ok) failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${text}`);
};
try {
  for (const screen of SCREENS) {
    const [width, height] = screen.split('x').map(Number);
    for (const name of ONLY) {
      console.log(`${screen}, ${name}`);
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
      const page = await context.newPage();
      page.on('pageerror', (e) => check(false, `page error: ${e.message}`));
      await page.addInitScript((records) => {
        if (sessionStorage.getItem('dt.seeded')) return;
        sessionStorage.setItem('dt.seeded', '1');
        for (const [k, v] of Object.entries(records)) localStorage.setItem(k, JSON.stringify(v));
      }, CASES[name]);
      await page.goto(BASE_URL);
      await page.waitForFunction(() => window.bard?.stage, null, { timeout: 60000 });
      await page.waitForTimeout(1800);
      if (name === 'night') {
        await page.evaluate(() => window.bard.stage.walkOn());
        await page.waitForTimeout(3500);
      }
      const shot = (n) => SHOTS && page.screenshot({ path: `${SHOTS}/${name}-${screen}-${n}.png` });
      await shot(1);
      const read = () => page.evaluate(() => {
        const s = window.bard.stage;
        const rect = (n) => { const r = n.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom }; };
        const sign = s.hud.sign?.box ?? null;
        const words = sign && [...sign.children].slice(1);
        const door = sign?.querySelector('[role=button]:not([data-offer])');
        const offer = sign?.querySelector('[data-offer]');
        return {
          up: s.hud.isSignUp,
          rows: words?.map((n) => n.textContent) ?? [],
          box: sign && rect(sign),
          wide: words?.some((n) => n.scrollWidth > sign.clientWidth + 1),
          coins: rect(s.hud.coinsValue),
          tune: sign?.querySelector('[data-tunes] svg')?.getBoundingClientRect().height ?? 0,
          door: door && { ...rect(door), label: door.textContent },
          offer: offer && { ...rect(offer), id: offer.dataset.offer },
          road: s.road.dayKey,
          lands: sign?.querySelectorAll('[role=img][aria-label] svg').length ?? 0,
          held: s.journey.instrumentId,
          hits: s.performance?.hits ?? 0,
          waiting: !!s.wait.beat,
          journal: s.hud.journalBox.style.opacity !== '0' ? s.hud.journalLine.textContent : '',
          bookmark: localStorage.getItem('wb.bookmark.v1') ?? '0',
        };
      });
      const before = await read();
      console.log(`  ${before.rows.filter(Boolean).join(' | ')}`);
      check(before.up && before.waiting, 'the sign is up and the first note waits');
      check(before.journal === '', 'nothing else is being said');
      check(!before.wide && before.box.left >= 0 && before.box.right <= width, 'the sign fits');
      check(before.box.bottom < height * (height > width ? 0.45 : 0.62), `the sign stays off the staff (foot at ${(before.box.bottom / height).toFixed(2)})`);
      check(before.coins.bottom <= before.box.top + 1 || before.coins.left >= before.box.right, 'the purse is clear of it');
      const wants = { mid: /kept your place/, eve: /festival/, fresh: /Tap the note/, two: /New today/, ten: / today\./, family: /New today/, found: /^Try the Reed Flute$/, foundfam: /^Try the Hurdy-Gurdy$/, night: /^Try the Hand Drum$/ }[name];
      check(wants.test(before.rows[1]), 'it says what is true of this walk');
      check(/New today/.test(before.rows[1]) ? before.tune >= 30 : before.tune === 0, `a new tune is drawn, and only then (${Math.round(before.tune)} px)`);
      if (name === 'ten') {
        check(before.road === key(DAY), `two days on, it is the road the fire promised (${before.road})`);
        check(before.lands > 0, 'its lands are drawn, as they were at the fire');
      }
      check(!!before.door === (name === 'family' || name === 'fresh' || name === 'foundfam'), 'a bookmark is offered only to a family');
      if (before.door) check(before.door.bottom - before.door.top >= 48, 'the bookmark is a thumb tall');
      if (before.door) check(height > width || (before.door.left > width * 0.5 && before.door.right <= width && before.door.top >= before.coins.bottom), 'the bookmark is clear of the note and the purse');

      check(!!before.offer === /found|night/.test(name), 'an instrument is held out only after the fire that gave it');
      if (before.offer) {
        const { left, right, top, bottom, id } = before.offer;
        check(bottom - top >= 48 && left >= 0 && right <= width && (!before.door || bottom <= before.door.top || right <= before.door.left), 'its button is a thumb tall and clear of the bookmark');
        // Taken in the morning, walked past at night.
        if (name !== 'night') {
          await page.touchscreen.tap((left + right) / 2, (top + bottom) / 2);
          await page.waitForTimeout(900);
          const taken = await read();
          await shot('taken');
          check(taken.held === id && !taken.up && taken.waiting && taken.hits === 0, `one touch puts it in his hands, and the first note waits (${taken.held})`);
        }
      }
      await page.touchscreen.tap(width / 2, height * 0.62);
      await page.waitForTimeout(900);
      const after = await read();
      await shot(2);
      check(after.hits === 1 && !after.up && after.rows.length === 0, `one tap: a note played, the sign gone (${after.hits} hit)`);

      if (name === 'family') {
        await page.evaluate(() => window.bard.stage.hud.openBook());
        const turnTo = async (words) => {
          const row = page.getByRole('dialog').getByText(words);
          for (let i = 0; i < 8 && !(await row.count()); i++) {
            await page.getByText('Turn the page').dispatchEvent('pointerdown');
          }
          return row;
        };
        check((await (await turnTo('Picture quality')).count()) === 1, 'the picture setting is at the back of the songbook');
        await page.waitForTimeout(300);
        await shot(3);
        const last = await turnTo('The second bookmark');
        await Promise.all([page.waitForEvent('load'), last.dispatchEvent('pointerdown')]);
        await page.waitForFunction(() => window.bard?.stage?.hud.isSignUp, null, { timeout: 60000 });
        await page.waitForTimeout(700);
        const other = await read();
        check(other.bookmark === '1' && other.door?.label === 'The first bookmark', 'the bookmark changes whose journey it is');
        const { left, right, top, bottom } = other.door;
        await Promise.all([page.waitForEvent('load'), page.touchscreen.tap((left + right) / 2, (top + bottom) / 2)]);
        await page.waitForFunction(() => window.bard?.stage?.hud.isSignUp, null, { timeout: 60000 });
        check((await read()).bookmark === '0', 'and the sign changes it back');
      }
      await context.close();
    }
  }
} finally {
  await browser.close();
}
process.exit(failed ? 1 : 0);
