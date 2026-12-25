// Two promises to people the usual game shuts out (M17, run 451).
//
// 1. Less motion. With the phone's "remove animations" on, the camera must not
//    swing. Walks the bard into a busk, a meeting, a view and the camp and adds
//    up how far the view turned (degrees), in game time. A turn made in one
//    frame is a cut and is counted apart; every other degree is a swing. Runs
//    the usual camera too, so the number has something to stand beside.
// 2. A screen reader. Presses things with a bare click, as TalkBack does where
//    no pointer event comes with it: the road plays a note, the book opens, a
//    row answers, the switch flips. A finger still plays one note, not two, even when the
//    phone stalls for a second after it.
//    Everything that can be pressed has a name.
//
// SHOTS=dir writes one picture a stop, 0.3 s after arriving. About 60 s; ONLY=calm or ONLY=reader runs half.
// Needs `vite preview` on 4173 (or BARD_URL).
import { launch, BASE_URL } from './browser.mjs';

const SHOTS = process.env.SHOTS;
let failed = false;
const check = (ok, what) => {
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`);
  if (!ok) failed = true;
};
const browser = await launch();
const open = async (reducedMotion) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion });
  const page = await context.newPage();
  page.on('pageerror', (e) => check(false, `page error: ${e.message}`));
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.app.renderer.info.render.frame > 2, null, { timeout: 60000 });
  return page;
};

for (const motion of process.env.ONLY === 'reader' ? [] : ['no-preference', 'reduce']) {
  console.log(motion === 'reduce' ? 'less motion' : 'the usual camera');
  const page = await open(motion);
  await page.evaluate(() => {
    const { rig } = window.bard.stage;
    const update = rig.update.bind(rig);
    const was = rig.camera.quaternion.clone();
    window.turn = { swing: 0, cuts: 0, sec: 0 };
    rig.update = (subject, dt, ground) => {
      was.copy(rig.camera.quaternion);
      update(subject, dt, ground);
      const deg = (was.angleTo(rig.camera.quaternion) * 180) / Math.PI;
      window.turn.sec += dt;
      // Only the frame a new framing began on can be a cut.
      if (window.turn.fresh && deg > 1) window.turn.cuts += deg;
      else window.turn.swing += deg;
      window.turn.fresh = false;
    };
    const setMood = rig.setMood.bind(rig);
    rig.setMood = (mood, seconds) => {
      window.turn.fresh = rig.calm && mood !== rig.currentMood;
      setMood(mood, seconds);
    };
  });
  for (const kind of ['busk', 'encounter', 'vista', 'camp']) {
    const phase = await page.evaluate((k) => {
      const st = window.bard.stage;
      st.setPhase('walking');
      st.rig.setMood('walking', 0);
      const stop = st.road.stops.find((x) => x.kind === k);
      const s = stop ? stop.s : st.road.lengthM;
      st.pose({ s: s - 1, phase: 'walking' });
      st.rig.posed = false;
      st.walking = true;
      window.turn.sec = 0;
      return stop?.kind ?? 'end of the road';
    }, kind);
    const arrived = await page
      .waitForFunction(() => window.bard.stage.rig.currentMood !== 'walking' && window.turn.sec > 0, null, { timeout: 12000 })
      .then(() => true, () => false);
    if (!arrived) { check(false, `${kind}: never arrived (${phase})`); continue; }
    await page.evaluate(() => { Object.assign(window.turn, { sec: 0 }); });
    await page.waitForFunction(() => window.turn.sec > 0.3, null, { timeout: 20000 });
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${motion}-${kind}.png` });
    await page.waitForFunction(() => window.turn.sec > 2.5, null, { timeout: 30000 });
    const turn = await page.evaluate(() => {
      const t = { ...window.turn, phase: window.bard.stage.rig.currentMood };
      Object.assign(window.turn, { swing: 0, cuts: 0 });
      return t;
    });
    const said = `${kind} (${turn.phase}): swung ${turn.swing.toFixed(1)} degrees, cut ${turn.cuts.toFixed(1)}`;
    if (motion === 'reduce') check(turn.swing < 6, said);
    else console.log(`       ${said}`);
  }
  await page.context().close();
}

if (process.env.ONLY === 'calm') {
  await browser.close();
  process.exit(failed ? 1 : 0);
}

console.log('a screen reader');
const page = await open('no-preference');
const presses = await page.evaluate(() => {
  const st = window.bard.stage;
  window.presses = 0;
  const tap = st.tap.bind(st);
  st.tap = (lag) => { window.presses++; tap(lag); };
  const road = window.bard.app.renderer.domElement;
  road.click();
  road.click();
  return { taps: window.presses, hits: st.performance?.hits ?? 0 };
});
check(presses.taps === 2 && presses.hits >= 1, `two clicks on the road are two taps (${JSON.stringify(presses)})`);
await page.touchscreen.tap(195, 600);
await page.waitForTimeout(300);
check((await page.evaluate(() => window.presses)) === 3, 'a finger is one tap, not two');
// A phone that stalls just after the touch hands the finger's own click over late (run 453).
await page.evaluate(() => {
  window.addEventListener('pointerup', () => {
    const end = performance.now() + 1500;
    while (performance.now() < end);
  }, { once: true });
});
await page.touchscreen.tap(195, 600);
await page.waitForTimeout(2500);
check((await page.evaluate(() => window.presses)) === 4, 'a finger on a stalled phone is still one tap');
await page.waitForTimeout(1100);
const pressed = await page.evaluate(() => {
  const { hud } = window.bard.stage;
  hud.songBox.click();
  const opened = hud.isMenuOpen;
  const rows = [...hud.menuPage.page.querySelectorAll('[role="button"]')].filter((n) => n.checkVisibility());
  const close = rows.find((n) => n.textContent === 'Close');
  close.click();
  const closed = !hud.isMenuOpen;
  const on = hud.soundBox.getAttribute('aria-checked');
  hud.soundBox.click();
  const off = hud.soundBox.getAttribute('aria-checked');
  hud.soundBox.click();
  return { opened, closed, on, off };
});
check(pressed.opened && pressed.closed, 'the book opens and closes');
check(pressed.on === 'true' && pressed.off === 'false', 'the sound switch flips');
/** Names as a browser works them out, near enough: a label, or its words. */
const nameless = () => page.evaluate(() => {
  const all = [...document.querySelectorAll('[role], input')].filter(
    (n) => n.checkVisibility({ visibilityProperty: true }) && !n.closest('[aria-hidden="true"]') && n.getAttribute('role') !== 'status');
  return { seen: all.length, bad: all.filter((n) => !(n.getAttribute('aria-label') || n.textContent.trim())).map((n) => n.outerHTML.slice(0, 120)) };
});
const screens = {
  walk: () => {},
  book: () => window.bard.stage.hud.openBook(),
  fire: () => { const st = window.bard.stage; st.hud.closeTop(); st.setPhase('resting'); st.openTonightsPage(); },
  practice: () => { const st = window.bard.stage; st.hud.closeTop(); st.openFreePlay(); },
};
for (const [name, go] of Object.entries(screens)) {
  await page.evaluate(go);
  await page.waitForTimeout(400);
  const { seen, bad } = await nameless();
  check(seen > 0 && bad.length === 0, `${name}: ${seen} things, all named ${bad.join(' ')}`);
}
const tree = await page.locator('body').ariaSnapshot();
if (process.env.TREE) console.log(tree);
await browser.close();
process.exit(failed ? 1 : 0);
