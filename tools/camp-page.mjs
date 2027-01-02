// Is tonight's page prompt, whole, and off the fire? (tasks 289-291, M10)
//
// Walks a visit with a full day behind it (long lines, tunes, coins, a gift, one
// instrument found) the last 3 m to the campfire on five screens, and checks:
//  - the page opens within 5 s of sitting down (wall time, software drawing);
//  - pictures lead it (run 456): the row of fires, the gift, the instrument
//    found, every tune played and tomorrow's lands are all in view, drawn 24 px or taller;
//  - the purse is not shown before the first coin, and is after it;
//  - it covers neither the fire (0.5 m up) nor the seated bard (0.9 m up);
//  - it stays off the purse and on the screen;
//  - the "walk on" button is 48 px or more, in the lower half, on top at its
//    own centre, and both buttons are off the fire and the bard, down to the ground;
//  - a tap the instant the page opens does nothing, and a tap on the button
//    later walks on (phone portrait only).
// Then the first fire of all (run 545), on each: the instrument found there is
// told in words, even on a phone held sideways (three of those are looked at).
// Held upright, a line of a tune with a long title is then found, and must be told in words (M189, run 608).
// SHOTS=1 writes camp-<profile>.png (cwd). ONLY=<profile> runs one, TUNES=<n> tunes, FIRST=1 only the first fires.
//
// Usage: npm run build && npx vite preview &  node tools/camp-page.mjs
// Exits 1 on any failure. Before run 431 the page took 14 s to open.
import { launch, BASE_URL } from './browser.mjs';
const SHOTS = process.env.SHOTS === '1';
const phone = { isMobile: true, hasTouch: true };
const PROFILES = [
  ['phone-portrait', { width: 390, height: 844, ...phone }],
  ['phone-small', { width: 360, height: 740, ...phone }],
  ['phone-landscape', { width: 844, height: 390, ...phone }],
  ['phone-sideways-small', { width: 740, height: 360, ...phone }],
  ['phone-sideways-800', { width: 800, height: 360, ...phone }],
  ['phone-sideways-old', { width: 667, height: 375, ...phone }],
  ['tablet', { width: 820, height: 1180, ...phone }],
  ['tablet-big', { width: 1032, height: 1376, ...phone }],
  ['tablet-wide', { width: 1180, height: 820, ...phone }],
  ['desktop', { width: 1280, height: 720 }],
].filter(([name]) => !process.env.ONLY || process.env.ONLY === name);
// An ordinary leg has five tunes (run 573). TUNES=3 is a short one, 9 a long evening.
const TUNES = ['mary', 'buns', 'frere', 'twinkle', 'mulberry', 'london', 'ode', 'row', 'jingle'].slice(0, Number(process.env.TUNES ?? 5));
const browser = await launch();
let failed = 0;
const RUNS = PROFILES.flatMap(([name, size]) => [
  ...(process.env.FIRST === '1' ? [] : [[name, size, false]]),
  [name, size, true],
]);
const runOne = async ([name, { width, height, ...rest }, first]) => {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, ...rest });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { failed++; console.log('PAGEERROR', e.message); });
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage, null, { timeout: 30000 });
  await page.waitForTimeout(1200);
  const emptyPurse = await page.evaluate(() => getComputedStyle(window.bard.stage.hud.coinsBox).opacity);
  await page.evaluate(({ first, TUNES }) => {
    const s = window.bard.stage;
    const lines = [
      ['busk', 'A few passers-by slowed down for the tune, and one of them stayed until the very end of it.'],
      ['memento', 'A cat decides. You come away with a tuft of grey fur caught on your sleeve.'],
      ['busk', 'The square filled up. Somebody danced, and somebody else pretended that they had not.'],
      ['encounter', 'A tinker walked a while beside you and told you which bridge to be kind to.'],
    ];
    s.journey = {
      ...s.journey, coins: 31, totalCoins: 60, campfires: 9, unlockedInstruments: ['lute', 'reed-flute', 'hand-drum', 'harp', 'hurdy-gurdy'], tunes: TUNES,
      journal: lines.map(([kind, line], i) => ({ s: i, dayFraction: 0.3 + i * 0.15, kind, line })),
    };
    // The first fire: one instrument in the case, and a second about to be found.
    if (first) s.journey = { ...s.journey, coins: 5, totalCoins: 5, campfires: 0, unlockedInstruments: ['lute'] };
    s.hud.setCoins(s.journey.coins);
    s.pose({ s: s.road.lengthM - 3 });
    // Timed in the page: a round trip here waits on a software-drawn frame.
    setInterval(() => {
      if (s.journey.phase === 'resting') window.__sat ??= performance.now();
    }, 20);
    // Tapped in the same breath as it opens. From a timer, one slow frame could
    // hold the tap until the page was fairly listening (run 433).
    const show = s.hud.showPage.bind(s.hud);
    s.hud.showPage = (page, sky) => {
      show(page, sky);
      if (window.__opened) return;
      window.__opened = performance.now();
      window.__sat ??= window.__opened;
      s.hud.campDoor.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      s.hud.pageBox.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      window.__earlyTapKept = s.hud.isPageOpen;
    };
  }, { first, TUNES });
  await page.waitForFunction(() => window.__opened, null, { timeout: 60000, polling: 100 });
  await page.waitForFunction(() => window.bard.stage.hud.paperLaidAt !== null, null, { timeout: 30000, polling: 100 });
  await page.waitForTimeout(3500); // the camera and the rows settle
  if (SHOTS) await page.screenshot({ path: `camp-${name}${first ? '-first' : ''}.png` });
  const r = await page.evaluate((tunes) => {
    const s = window.bard.stage;
    const cam = s.camera;
    const V = cam.position.constructor;
    const W = innerWidth, H = innerHeight;
    const toScreen = (v) => { v.project(cam); return [Math.round(((v.x + 1) / 2) * W), Math.round(((1 - v.y) / 2) * H)]; };
    const g = s.campfire.group.position, f = s.campfire.layout.fire;
    const fire = toScreen(new V(g.x + f.x, g.y + (f.y ?? 0) + 0.5, g.z + f.z));
    const b = new V(); s.bard.group.getWorldPosition(b); b.y += 0.9;
    const bard = toScreen(b);
    // Where they meet the ground (run 544): a button there hides the fire's foot and his legs.
    const fireFoot = toScreen(new V(g.x + f.x, g.y + (f.y ?? 0), g.z + f.z));
    b.y -= 0.9; const bardFoot = toScreen(b);
    const box = s.hud.pageBox.getBoundingClientRect();
    const door = s.hud.campDoor.getBoundingClientRect();
    const purse = s.hud.coinsBox.getBoundingClientRect();
    const inside = (o, [x, y]) => x >= o.left && x <= o.right && y >= o.top && y <= o.bottom;
    const round = (o) => [o.left, o.top, o.right, o.bottom].map(Math.round);
    const bad = [];
    const took = (window.__opened - window.__sat) / 1000;
    if (took > 5) bad.push('slow');
    if (!window.__earlyTapKept) bad.push('an early tap got through');
    if (inside(box, fire) || inside(door, fire)) bad.push('covers the fire');
    if (inside(box, bard) || inside(door, bard)) bad.push('covers the bard');
    if ((box.top < purse.bottom - 1 && box.right > purse.left) || box.top < 0 || box.left < 0 || box.right > W + 1) bad.push('page does not fit');
    for (const o of [door, s.hud.campOffer.getBoundingClientRect()]) {
      if (o.width && (inside(o, fireFoot) || inside(o, bardFoot))) bad.push('a button over the fire or his legs');
    }
    if (door.height < 48 || door.width < 48 || door.top < H / 2 || door.bottom > H) bad.push('button out of reach');
    const hit = document.elementFromPoint(door.left + door.width / 2, door.top + door.height / 2);
    if (!s.hud.campDoor.contains(hit)) bad.push('button is covered');
    // A drawing is in view if it is drawn, tall enough, and inside the page.
    const seen = (sel) => [...s.hud.pageBox.querySelectorAll(sel)].filter((g) => {
      for (let up = g; up !== s.hud.pageBox; up = up.parentElement) if (up.style.clipPath) return false;
      const o = g.getBoundingClientRect();
      return o.height >= 24 && o.top >= box.top && o.bottom <= box.bottom && o.right <= box.right;
    }).length;
    const drawn = [seen('svg[viewBox$=" 26"]'), seen('[data-kept] svg, svg[data-tucked]'), seen('[role="img"] svg'), seen('[data-tunes] svg')];
    if (drawn[0] !== 1 || drawn[1] < 2 || drawn[2] < 1 || drawn[3] !== tunes) bad.push(`pictures missing ${drawn}`);
    if (getComputedStyle(s.hud.coinsBox).opacity === '0') bad.push('no purse');
    const offer = s.hud.campOffer.getBoundingClientRect();
    for (const b of [door, offer]) {
      if (b.width && box.left < b.right && b.left < box.right && box.top < b.bottom && b.top < box.bottom) bad.push('a button on the page');
    }
    const found = s.hud.pageBox.querySelector('[data-kept="found"]');
    const told = found ? found.offsetHeight > 0 : false;
    const card = s.hud.pagePress?.getBoundingClientRect();
    if (!card || card.height < 48 || card.width < 48 || !s.hud.pagePress.contains(document.elementFromPoint((card.left + card.right) / 2, (card.top + card.bottom) / 2))) bad.push('no postcard');
    const shown = s.hud.pageMoments.filter((m) => m.style.display !== 'none').length;
    return { bad, took, shown, told, fire, bard, page: round(box), door: round(door) };
  }, TUNES.length);
  if (emptyPurse !== '0') r.bad.push('an empty purse is shown');
  if (first && !r.told) r.bad.push('what was found is not told');
  if (height > width) {
    // A line of the tune with the longest title was found there (M189): it is told, in fewer words if it must be.
    const said = await page.evaluate(() => {
      const s = window.bard.stage;
      s.journey = { ...s.journey, fireLine: { song: 'my-bonnie', key: '2', progress: { index: 1, strays: 0, helped: false }, told: [], done: 'found' } };
      // With a gift and a sky to look up at, as on a second month's evening.
      const dayFraction = 0.9;
      s.hud.showPage({ ...s.composeTonightsPage(), moments: [
        { gift: 'button', text: 'Someone left a big blue button in your case.', dayFraction, kind: 'memento' },
        { gift: 'moon', text: 'A ring stands around the moon. Look up.', dayFraction, kind: 'sky' },
      ] });
      const at = s.hud.pagePlayed;
      return at && !at.style.clipPath && !at.parentElement.style.clipPath ? at.textContent : '';
    });
    if (!said.startsWith('You found a line')) r.bad.push('the line found is not told');
    if (SHOTS) { await page.waitForTimeout(1500); await page.screenshot({ path: `camp-${name}${first ? '-first' : ''}-line.png` }); }
    r.said = said;
  }
  if (name === 'phone-portrait' && !first) {
    await page.touchscreen.tap((r.door[0] + r.door[2]) / 2, (r.door[1] + r.door[3]) / 2);
    const leg = await page.waitForFunction(() => window.bard.stage.journey.legIndex === 1 && window.bard.stage.journey.phase === 'walking', null, { timeout: 15000 }).catch(() => null);
    if (!leg) r.bad.push('the button did not walk on');
  }
  if (r.bad.length) failed++;
  console.log(`${r.bad.length ? `FAILED (${r.bad.join(', ')})` : 'ok    '} ${(name + (first ? ' first' : '')).padEnd(26)} told=${r.told} opened=${r.took.toFixed(1)}s moments=${r.shown}${r.said ? ` "${r.said}"` : ''} fire=${r.fire} bard=${r.bard} page=${r.page} button=${r.door}`);
  await ctx.close();
};
// Three at a time: each draws in software, so more would slow the timed opening.
const queue = [...RUNS];
await Promise.all([1, 2, 3].map(async () => { while (queue.length) await runOne(queue.shift()); }));
await browser.close();
process.exit(failed ? 1 : 0);
