// The practice staff's own buttons (M11, run 442), on real layouts. For each of
// three phone screens, checks:
//  - every button is 48 px, 17 px type, not cut off, on top, in the lower half;
//  - every place on the staff answers a touch, and none of them hits a button;
//  - finding notes moves on, By heart hides the dot, the names switch;
//  - a tune can be recorded, stopped short, gone on with, named and saved;
//  - Back leaves, and out of naming goes back to the take.
// SHOTS=1 writes practice-<screen>-<name>.png (cwd). Exits 1 on failure. ~20 s.
//
// Usage: npm run build && npx vite preview &  node tools/practice.mjs
import { launch, BASE_URL } from './browser.mjs';
const SCREENS = [['small', 360, 740], ['portrait', 390, 844], ['sideways', 740, 360], ['tablet', 1032, 1376], ['tablet-wide', 1180, 820]]
  .filter(([name]) => !process.env.ONLY || process.env.ONLY === name);
const browser = await launch();
let failed = 0;
for (const [name, width, height] of SCREENS) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const bad = [];
  const check = (ok, what) => ok || bad.push(what);
  page.on('pageerror', (e) => bad.push(e.message));
  const shot = async (what) => process.env.SHOTS === '1' && page.screenshot({ path: `practice-${name}-${what}.png` });
  const screen = () => page.evaluate(() => {
    const s = window.bard.stage.freePlayScreen;
    if (!s) return null;
    const buttons = [...s.root.querySelectorAll('[role="button"]')].filter((b) => b.checkVisibility({ visibilityProperty: true })).map((b) => {
      const r = b.getBoundingClientRect();
      const x = r.x + r.width / 2, y = r.y + r.height / 2;
      return { text: b.textContent, x, y, w: r.width, h: r.height, top: r.top,
        fits: b.scrollWidth <= b.clientWidth, onTop: b.contains(document.elementFromPoint(x, y)), type: parseFloat(getComputedStyle(b).fontSize) };
    });
    // A tablet's pages are drawn larger (ui/bigScreen.ts): places in the glass's pixels.
    const k = s.root.getBoundingClientRect().height / s.root.clientHeight;
    return { buttons, staff: { bottomY: s.staff.bottomY * k, stepGap: s.staff.stepGap * k }, at: { ...s.at, staffWidth: s.at.staffWidth * k }, index: s.practiceIndex, steps: s.practiceSteps, taken: s.session.steps.length,
      naming: s.naming, hint: s.hint.textContent, dot: s.pip.style.display !== 'none' };
  });
  const press = async (text) => {
    const b = (await screen()).buttons.find((each) => each.text.includes(text));
    if (!b) return check(false, `no "${text}" button`);
    await page.touchscreen.tap(b.x, b.y);
    await page.waitForTimeout(60);
  };
  const buttonsFit = async (when) => {
    for (const b of (await screen()).buttons) {
      check(b.w >= 47.9 && b.h >= 47.9 && b.fits && b.onTop && b.type >= 17, `${when}: "${b.text}" ${JSON.stringify(b)}`);
      if (when !== 'naming') check(b.top >= height / 2, `${when}: "${b.text}" is out of the thumb's half`);
    }
  };
  const tapStep = async (step, across = 0) => {
    const { staff, at } = await screen();
    const y = Math.min(height - 1, staff.bottomY - (step + 1) * staff.stepGap);
    await page.touchscreen.tap(width / 2 + across * at.staffWidth, y);
  };
  const open = async (id) => {
    await page.evaluate((songChoice) => {
      const st = window.bard.stage;
      st.journey = { ...st.journey, songChoice };
      st.openFreePlay();
    }, id);
    await page.waitForTimeout(150);
  };

  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.app.renderer.info.render.frame > 2, null, { timeout: 60000 });
  await page.touchscreen.tap(width / 2, height / 2);
  await open('mary');
  await buttonsFit('practice');
  await shot('start');
  // Every place, across the staff's width: the note asked for is the note heard.
  const missed = await page.evaluate(() => {
    const s = window.bard.stage.freePlayScreen, out = [];
    const k = s.root.getBoundingClientRect().height / s.root.clientHeight;
    const heard = [];
    const sound = s.sound;
    s.sound = (step) => heard.push(step);
    const index = s.practiceIndex;
    for (let step = -1; step <= 12; step++) {
      for (const x of [-0.45, 0, 0.45]) {
        const at = { clientX: innerWidth / 2 + x * s.at.staffWidth * k, clientY: (s.staff.bottomY - (step + 1) * s.staff.stepGap) * k, bubbles: true, cancelable: true };
        const hit = document.elementFromPoint(at.clientX, at.clientY);
        hit?.dispatchEvent(new PointerEvent('pointerdown', at));
        if (heard.pop() !== step) out.push(`${step}@${x}`);
      }
    }
    s.sound = sound;
    s.practiceIndex = index;
    s.renderPip();
    return out;
  });
  check(missed.length === 0, `places that do not answer: ${missed}`);
  const { steps } = await screen();
  for (const step of steps.slice(0, 9)) await tapStep(step);
  let st = await screen();
  check(st.index === 9 && st.dot, `nine right notes moved on ${st.index}`);
  await shot('written');
  await press('By heart');
  check(!(await screen()).dot, 'By heart keeps the dot');
  await press('do re mi');
  st = await screen();
  check(st.hint.includes('do, re, mi') && st.buttons.some((b) => b.text === 'A B C'), 'the names did not switch');
  await buttonsFit('by heart');
  await press('A B C');
  await page.waitForTimeout(2700);

  await press('Record');
  for (let i = 0; i < 5; i++) await tapStep(i, 0.2);
  await press('Stop');
  st = await screen();
  check(st.taken === 5 && st.hint.startsWith('Tap more notes'), `stopped short: ${st.taken}, "${st.hint}"`);
  await buttonsFit('stopped short');
  await shot('short');
  await press('Go on');
  for (let i = 0; i < 11; i++) await tapStep(i % 8);
  await press('Stop');
  check((await screen()).naming, 'sixteen notes do not ask for a name');
  await buttonsFit('naming');
  await shot('naming');
  await page.evaluate(() => window.bard.stage.back());
  st = await screen();
  check(st && !st.naming && st.taken === 16, 'back out of naming lost the take');
  await press('Stop');
  await press('Save');
  check((await screen()).hint.startsWith('Saved'), 'not saved');
  await press('Back');
  check((await screen()) === null, 'Back does not leave');
  await open(null);
  await buttonsFit('no tune');
  await shot('free');
  console.log(`${bad.length ? 'FAIL' : 'ok  '} ${name} ${width}x${height}`);
  for (const b of bad) console.log(`     ${b}`);
  failed += bad.length;
  await context.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
