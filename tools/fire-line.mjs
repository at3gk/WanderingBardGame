// Can the fire's one line be found by thumb? (M8, run 434)
//
// Sits down at the fire, takes the offer with a real touch, and finds the
// opening of Mary Had a Little Lamb, on three phone screens. Checks:
//  - the offer and the way on are both 48 px or more, on top, and apart;
//  - the offer is the bright one of the two until it is answered, then the way on is (run 569);
//  - a place is shown with a dot first, and given by name only when it returns;
//  - the same note again keeps its dot, and says so;
//  - two taps elsewhere bring the dot back, and so does tapping the name;
//  - every place on the staff is on screen, 26 px or more from the next, and
//    clear of the button and the sound switch where a thumb would aim;
//  - when it is all found the page is back by itself, with the line written on
//    it, no second offer, and the way on still there;
//  - a later fire asks for the place known least, and saves that it was found;
//  - a name that needed the dot is asked for again at the next fire, before one known less (run 645);
//  - a place whose name was enough is asked for with no dot at the next fire, and one it was not is shown (M234);
//  - leaving early goes back to the fire and writes nothing (first screen).
// SHOTS=1 writes line-<profile>-<n>.png (cwd). ONLY=<profile> runs one (~15 s).
//
// Usage: npm run build && npx vite preview &  node tools/fire-line.mjs
import { launch, BASE_URL } from './browser.mjs';
const SHOTS = process.env.SHOTS === '1';
const PROFILES = [
  ['small', 360, 740],
  ['portrait', 390, 844],
  ['landscape', 844, 390],
  ['tablet', 1032, 1376],
  ['tablet-wide', 1180, 820],
].filter(([name]) => !process.env.ONLY || process.env.ONLY === name);
const browser = await launch();
let failed = 0;
for (const [name, width, height] of PROFILES) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const bad = [];
  const check = (ok, what) => ok || bad.push(what);
  page.on('pageerror', (e) => bad.push(e.message));
  let n = 0;
  const shot = async () => SHOTS && page.screenshot({ path: `line-${name}-${++n}.png` });
  const press = async (which) => {
    const at = await page.evaluate((key) => {
      const b = window.bard.stage.hud[key].getBoundingClientRect();
      const x = b.left + b.width / 2, y = b.top + b.height / 2;
      return { x, y, w: b.width, h: b.height, left: b.left, right: b.right, top: window.bard.stage.hud[key].contains(document.elementFromPoint(x, y)) };
    }, which);
    return at;
  };
  const state = () =>
    page.evaluate(() => {
      const s = window.bard.stage.lineScreen;
      // A tablet's pages are drawn larger (ui/bigScreen.ts): places in the glass's pixels.
      const k = s && s.root.getBoundingClientRect().height / s.root.clientHeight;
      return s && { ...s.progress, dot: s.dot.style.display !== 'none', disc: s.disc.textContent, hint: s.hint.textContent, steps: s.opts.line.map((l) => l.step), staff: { bottomY: s.staff.bottomY * k, stepGap: s.staff.stepGap * k } };
    });
  const stepY = (st, step) => st.staff.bottomY - (step + 1) * st.staff.stepGap;
  const tapStep = async (step) => page.touchscreen.tap(width / 2, stepY(await state(), step));

  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage, null, { timeout: 30000 });
  const sit = () =>
    page.evaluate(() => {
      const s = window.bard.stage;
      s.journey = { ...s.journey, tunes: ['twinkle', 'mary'] };
      s.pose({ s: s.road.lengthM - 1 });
    });
  await sit();
  const pageUp = () => page.waitForFunction(() => window.bard.stage.hud.isPageOpen && !window.bard.stage.hud.isPageArriving, null, { timeout: 30000, polling: 100 });
  await pageUp();
  await page.waitForTimeout(SHOTS ? 2000 : 300);
  await shot();
  let offer = await press('campOffer');
  const door = await press('campDoor');
  for (const [b, what] of [[offer, 'offer'], [door, 'way on']]) check(b.w >= 48 && b.h >= 48 && b.top, `${what} can't be pressed`);
  // Which button is bright, by the light of its ground.
  const bright = () => page.evaluate(() => {
    const { campOffer, campDoor, offered } = window.bard.stage.hud;
    const light = (b) => getComputedStyle(b).backgroundColor.match(/[\d.]+/g).slice(0, 3).reduce((a, c) => a + +c, 0);
    return offered && light(campOffer) > light(campDoor) ? 'offer' : 'door';
  });
  check((await bright()) === 'offer', 'the line to find is not the bright button');
  check(offer.right <= door.left || door.right <= offer.left, 'the two buttons touch');
  await page.touchscreen.tap(offer.x, offer.y);
  await page.waitForFunction(() => window.bard.stage.lineScreen, null, { timeout: 5000 });
  await page.waitForTimeout(500);

  let st = await state();
  check(st.dot && st.disc === 'E', 'the first place is not shown');
  await shot();
  const reach = await page.evaluate(({ y0, gap }) => {
    const s = window.bard.stage.lineScreen;
    const out = [];
    for (let i = 0; i < 14; i++) {
      const y = y0 - i * gap;
      for (const x of [-0.42, -0.2, 0, 0.2, 0.42]) {
        const px = innerWidth / 2 + x * s.staffWidth() * (s.root.getBoundingClientRect().width / s.root.clientWidth);
        const hit = document.elementFromPoint(px, y);
        if (!hit || s.leave.contains(hit) || s.disc.contains(hit) || window.bard.stage.hud.soundBox.contains(hit) || y > innerHeight) out.push(i - 1);
      }
    }
    return out;
  }, { y0: st.staff.bottomY, gap: st.staff.stepGap });
  check(reach.length === 0, `places covered: ${reach}`);
  check(st.staff.stepGap >= 26, `places ${st.staff.stepGap.toFixed(1)} px apart`);

  for (const step of st.steps.slice(0, 3)) await tapStep(step);
  st = await state();
  check(st.index === 3 && !st.dot, 'the returning place was shown, not asked');
  check(st.hint === 'Where is D?', `hint: ${st.hint}`);
  await shot();
  await tapStep(5);
  check(!(await state()).dot, 'one stray already brought the dot');
  await tapStep(6);
  st = await state();
  check(st.dot && st.index === 3, 'two strays did not bring the dot');
  await tapStep(st.steps[3]);
  const disc = await page.evaluate(() => { const b = window.bard.stage.lineScreen.disc.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; });
  await page.touchscreen.tap(...disc);
  st = await state();
  check(st.dot && st.index === 4, 'tapping the name did not show the place');

  if (name === PROFILES[0][0]) {
    // Leave early, then sit down again as if at another fire.
    await page.evaluate(() => window.bard.stage.back());
    await pageUp();
    const left = await page.evaluate(() => ({ open: !!window.bard.stage.lineScreen, wrote: window.bard.stage.hud.pageBox.textContent.includes('You found'), offered: window.bard.stage.hud.offered }));
    check(!left.open && !left.wrote && !left.offered, 'leaving early was not the end of it');
    await page.evaluate(() => { const s = window.bard.stage; s.journey = { ...s.journey, fireLine: null }; s.openTonightsPage(); });
    await pageUp();
    offer = await press('campOffer');
    await page.touchscreen.tap(offer.x, offer.y);
    await page.waitForFunction(() => window.bard.stage.lineScreen, null, { timeout: 5000 });
  }
  st = await state();
  for (const step of st.steps.slice(st.index)) {
    const now = await state();
    const again = now.index > 0 && now.steps[now.index - 1] === step;
    check(!again || (now.dot && now.hint === `${now.disc} again`), `a note straight after itself was asked for: ${now.hint}`);
    await tapStep(step);
  }
  if (SHOTS) await page.waitForTimeout(1500);
  await shot();
  await page.waitForFunction(() => !window.bard.stage.lineScreen, null, { timeout: 15000 }).catch(() => bad.push('never went back'));
  await pageUp();
  if (SHOTS) await page.waitForTimeout(1500);
  await shot();
  const end = await page.evaluate(() => {
    const s = window.bard.stage;
    const row = [...s.hud.pageBox.children].find((m) => m.textContent.includes('a line of Mary'));
    return { written: !!row && row.offsetHeight > 0, offered: s.hud.offered, on: s.hud.campDoor.style.pointerEvents };
  });
  check((await bright()) === 'door', 'the way on is not bright once the line is found');
  check(end.written, 'the line is not on the page');
  check(!end.offered && end.on === 'auto', 'the page came back with the wrong buttons');

  // A later fire asks for what is known least, here low F, and remembers who found it.
  await page.evaluate(() => {
    const s = window.bard.stage;
    for (const step of [0, 1, 2, 4, 5]) s.scaffold.positions[step] = { strength: 20, peak: 20, band: 1, gained: 0, cap: 11, found: 1 };
    delete s.scaffold.positions[3];
    s.scaffold.lines = [];
    s.journey = { ...s.journey, campfires: 6, tunes: ['oldman'] };
    s.journey = { ...s.journey, fireLine: null };
    s.openTonightsPage();
  });
  await pageUp();
  offer = await press('campOffer');
  await page.touchscreen.tap(offer.x, offer.y);
  await page.waitForFunction(() => window.bard.stage.lineScreen, null, { timeout: 5000 });
  await page.waitForTimeout(500);
  await shot();
  st = await state();
  check(st.steps.filter((step) => step === 3).length > 1, `a later fire asked for ${st.steps}`);
  for (const step of st.steps) await tapStep(step);
  const kept = await page.evaluate(() => JSON.parse(Object.entries(localStorage).find(([k]) => k.startsWith('wb.learn'))[1]).p[3]);
  check(kept?.[3] === 1, `finding F was not saved: ${kept}`);
  const next = await page.evaluate(() => window.bard.stage.lineFor().line.map((l) => l.step).join(' '));
  check(next !== st.steps.join(' '), 'the next fire asks for the same line');

  // Another evening: low F is known best and its name is not enough tonight. The next fire
  // asks for it again, though every other place is known less; the one after need not.
  const fire = async (miss) => {
    await page.waitForFunction(() => !window.bard.stage.lineScreen, null, { timeout: 15000 });
    await page.evaluate(() => { const s = window.bard.stage; s.journey = { ...s.journey, fireLine: null }; s.openTonightsPage(); });
    await pageUp();
    offer = await press('campOffer');
    await page.touchscreen.tap(offer.x, offer.y);
    await page.waitForFunction(() => window.bard.stage.lineScreen, null, { timeout: 5000 });
    await page.waitForTimeout(500);
    const asked = await page.evaluate(() => window.bard.stage.lineScreen.opts.line.filter((l) => l.asked).map((l) => l.step));
    for (const step of (await state()).steps) {
      const now = await state();
      if (miss && step === 3 && !now.dot) for (let i = 0; i < 2; i++) await tapStep(5);
      await tapStep(step);
    }
    return asked;
  };
  await page.evaluate(() => {
    const s = window.bard.stage;
    for (const step of [0, 1, 2, 3, 4, 5]) s.scaffold.positions[step] = { strength: 20, peak: 20, band: 2, gained: 0, cap: 11, found: step === 3 ? 9 : 1, owed: step === 3 };
    s.scaffold.lines = [];
    s.journey = { ...s.journey, tunes: ['oldman', 'mary', 'buns'] };
  });
  check((await fire(false)).includes(3), 'a name that was owed was not asked for');
  await page.evaluate(() => { window.bard.stage.scaffold.positions[3].found = 0; });
  check((await fire(true)).includes(3), 'could not set up a second F');
  await page.evaluate(() => { window.bard.stage.scaffold.positions[3].found = 9; });
  const owed = await page.evaluate(() => JSON.parse(Object.entries(localStorage).find(([k]) => k.startsWith('wb.learn'))[1]).a?.[3]);
  check(owed === 1, `a name that needed the dot was not saved: ${owed}`);
  const again = await page.evaluate(() => window.bard.stage.lineFor().line.filter((l) => l.asked).map((l) => l.step));
  check(again.includes(3), `the next fire asks for ${again}, not the name that was missed`);
  // Found by name last night, E is asked for at once tonight; missed, it has its dot.
  for (const missed of [false, true]) {
    await page.waitForFunction(() => !window.bard.stage.lineScreen, null, { timeout: 15000 });
    await page.evaluate((missed) => {
      const s = window.bard.stage;
      for (const step of [0, 1, 2, 3, 4, 5]) s.scaffold.positions[step] = { strength: 4, peak: 4, band: 4, gained: 0, cap: 6, ...(step === 2 ? { found: 1, owed: false, missed } : {}) };
      s.scaffold.lines = [];
      s.journey = { ...s.journey, campfires: 1, tunes: ['mary'], fireLine: null };
      s.openTonightsPage();
    }, missed);
    await pageUp();
    offer = await press('campOffer');
    await page.touchscreen.tap(offer.x, offer.y);
    await page.waitForFunction(() => window.bard.stage.lineScreen, null, { timeout: 5000 });
    await page.waitForTimeout(500);
    const first = await state();
    check(first.disc === 'E' && first.dot === missed, `E ${missed ? 'missed' : 'found'} last night came ${first.dot ? 'with' : 'without'} its dot`);
    // Nobody taps: the name itself wears the ring, and tapping it shows the place.
    await page.waitForTimeout(7200);
    const ring = await page.evaluate(() => { const d = window.bard.stage.lineScreen.disc; const b = d.getBoundingClientRect(); return { on: d.children.length > 0, at: [b.left + b.width / 2, b.top + b.height / 2] }; });
    check(ring.on === !missed, `after seven seconds the name ${ring.on ? 'wears' : 'has'} ${ring.on ? 'a' : 'no'} ring`);
    await shot();
    await page.touchscreen.tap(...ring.at);
    const helped = await page.evaluate(() => { const s = window.bard.stage.lineScreen; return s.dot.style.display !== 'none' && s.disc.children.length === 0; });
    check(helped, 'tapping the ringed name did not show the place');
    await page.evaluate(() => window.bard.stage.back());
  }
  if (bad.length) failed++;
  console.log(`${bad.length ? `FAILED (${bad.join('; ')})` : 'ok    '} ${name.padEnd(10)} places ${st.staff.stepGap.toFixed(1)} px apart, buttons ${Math.round(offer.w)} + ${Math.round(door.w)} px`);
  await ctx.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
