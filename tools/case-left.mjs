// What was left in the case (M87, run 517): the morning after a fire, a thumb plays
// the first notes, and one picture is held up over the road with its coins on their
// way to the purse. Then the same picture at the fire.
//
// Fails if the picture never comes, comes while the sign is up, touches the staff or
// the screen's edge, if the purse is not seen to fill from the old number to the new,
// if a coin lies on the words on its way
// (M228, run 642), or if the fire draws something else.
// SHOTS=dir writes the road and the fire for each screen. VIEWPORTS=360x740,390x844,844x390 (about 25 s
// each, one after another: side by side, the notes come too slowly to answer), FIRES=1 (which thing). Needs `vite preview` on 4173.
import { launch, BASE_URL } from './browser.mjs';

const SHOTS = process.env.SHOTS;
const FIRES = Number(process.env.FIRES ?? 1);
const SIZES = (process.env.VIEWPORTS ?? '360x740,390x844,844x390').split(',').map((v) => v.split('x').map(Number));
const DAY = 86_400_000;
const OWNED = ['lute', 'reed-flute', 'hand-drum', 'harp', 'hurdy-gurdy', 'bells'].filter((_, i) => [0, 1, 2, 4, 7, 10][i] <= FIRES);
const browser = await launch();
let failed = false;

async function morning(width, height) {
  const out = [`${width}x${height}`];
  const check = (ok, what) => {
    out.push(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`);
    if (!ok) failed = true;
  };
  const ctx = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => check(false, `page error: ${e.message}`));
  const t = Date.now() - DAY;
  await page.addInitScript((records) => {
    if (!localStorage.length) for (const [k, v] of Object.entries(records)) localStorage.setItem(k, JSON.stringify(v));
  }, {
    'wb.journey.v1': { v: 1, day: new Date(t).toISOString().slice(0, 10), t, phase: 'resting', s: 640, f: 0.9, coins: 14, delight: 5, instrument: 'lute', unlocked: OWNED, visited: [], tunes: ['mary'], metres: 640 * FIRES, earned: 20 * FIRES, encounters: FIRES, campfires: FIRES, journal: [] },
    'wb.idle.v1': { v: 1, since: t, i: 'lute', q: 0.5 },
  });
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage?.hud.isSignUp, null, { timeout: 60000 });
  await page.waitForTimeout(1000);
  const purse = () => page.evaluate(() => Number(window.bard.stage.hud.coinsValue.textContent));
  const before = await purse();
  await page.evaluate(() => {
    const st = window.bard.stage;
    window.__flew = 0;
    new MutationObserver((list) => {
      for (const m of list) for (const n of m.addedNodes) if (n.className === 'paid-coin') window.__flew += 1;
    }).observe(document.body, { childList: true, subtree: true });
    // A thumb that answers each note as it reaches the barline.
    const canvas = window.bard.app.renderer.domElement;
    const tap = () => canvas.dispatchEvent(new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', bubbles: true }));
    // For how long a coin lies on the words or the gift's name, a frame at a time, by the flights' own clock.
    window.__over = 0;
    window.__path = [];
    const wordsOf = (node) => { const r = document.createRange(); r.selectNodeContents(node); return [...r.getClientRects()]; };
    let last = null;
    const watch = () => {
      const { hud } = window.bard.stage;
      const coins = [...document.querySelectorAll('.paid-coin')];
      const at = coins[0]?.getAnimations()[0]?.currentTime ?? null;
      // The words themselves, not the paper's edge.
      const words = [hud.giftBox, hud.journalLine].flatMap((box) => [...(box?.childNodes ?? [])].filter((n) => n.nodeType === 3).flatMap(wordsOf));
      if (words.length) window.__words = true;
      if (coins.length) window.__path.push(coins.map((c) => c.getBoundingClientRect()).map((r) => `${Math.round(r.x + r.width / 2)},${Math.round(r.y + r.height / 2)}`)[0]);
      const over = coins.some((c) => { const r = c.getBoundingClientRect(); return words.some((w) => r.left + 3 < w.right && r.right - 3 > w.left && r.top + 3 < w.bottom && r.bottom - 3 > w.top); });
      if (over && at !== null && last !== null && at > last) window.__over += at - last;
      last = at;
      requestAnimationFrame(watch);
    };
    watch();
    const done = new Set();
    let tune = null;
    const tick = () => {
      if (tune !== st.beats) { tune = st.beats; done.clear(); }
      if (st.walking && tune?.length) {
        const heard = Number.isFinite(st.tuneAnchorSec) && st.ctx ? (st.ctx.currentTime - st.tuneAnchorSec) * 1000 - st.heardOffsetMs : st.tuneNowMs();
        for (const beat of tune) {
          if (beat.rest || done.has(beat.hitTimeMs)) continue;
          const lead = beat.hitTimeMs - heard;
          if (lead < -200 && st.wait.beat?.index !== beat.index) { done.add(beat.hitTimeMs); continue; }
          if (lead <= 20) { done.add(beat.hitTimeMs); tap(); }
          break;
        }
      }
      setTimeout(tick, 12);
    };
    tap();
    tick();
  });
  const up = await page.waitForFunction(() => {
    const st = window.bard.stage;
    return st.hud.giftBox && { sign: st.hud.isSignUp, hits: st.performance.hits, s: st.journey.s };
  }, null, { timeout: 40000, polling: 30 }).then((h) => h.jsonValue(), () => null);
  check(up && !up.sign, `held up once the sign has gone (${up?.hits} notes, ${up?.s.toFixed(0)} m)`);
  if (up) {
    await page.waitForTimeout(1100);
    const seen = await page.evaluate(() => {
      const { hud, notes } = window.bard.stage;
      const r = hud.giftBox.getBoundingClientRect();
      const words = hud.journalLine.getBoundingClientRect();
      const { ribbon } = notes;
      ribbon.updateWorldMatrix(true, false);
      const at = ribbon.geometry.attributes.position;
      let staff = innerHeight;
      for (let i = 0; i < at.count; i++) {
        const v = notes.laneToWorld(ribbon.localToWorld(ribbon.position.clone().fromBufferAttribute(at, i)));
        staff = Math.min(staff, ((1 - v.project(window.bard.stage.rig.camera).y) / 2) * innerHeight);
      }
      const { bard, rig } = window.bard.stage;
      const top = bard.group.position.clone();
      bard.group.getWorldPosition(top);
      top.y += 1.35;
      top.project(rig.camera);
      const hat = ((1 - top.y) / 2) * innerHeight;
      const him = ((top.x + 1) / 2) * innerWidth - 25;
      return { hat, him, said: hud.journalLine.textContent, name: hud.giftBox.textContent, top: words.top, left: r.left, right: r.right, bottom: r.bottom, staff, d: hud.giftBox.querySelector('path').getAttribute('d') };
    });
    out.push(`       ${seen.said} [${seen.name}]`);
    check(seen.left >= 0 && seen.right <= width && seen.top >= 0, `inside the screen (${Math.round(seen.left)} to ${Math.round(seen.right)})`);
    check(seen.bottom < seen.staff - 4, `clear of the staff (foot ${Math.round(seen.bottom)}, staff ${Math.round(seen.staff)})`);
    check(seen.right < seen.him || seen.bottom < seen.hat, `not over the bard (${Math.round(seen.bottom)}, his hat ${Math.round(seen.hat)})`);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/road-${width}x${height}.png` });
    await page.waitForFunction((n) => Number(window.bard.stage.hud.coinsValue.textContent) > n, before, { timeout: 8000 }).catch(() => {});
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/coins-${width}x${height}.png` });
    const truth = await page.evaluate(() => Math.floor(window.bard.stage.journey.coins));
    const after = await purse();
    check(after === truth && after > before, `the purse fills while it is watched (${before} to ${after})`);
    check((await page.evaluate(() => window.__flew)) === 3, 'three coins are seen to go there');
    const flight = await page.evaluate(() => ({ over: Math.round(window.__over), path: window.__path, words: window.__words }));
    check(flight.words && flight.path.length > 2 && flight.over === 0, `no coin lies on the words (${flight.over} ms; ${flight.path.join(' ')})`);
    await page.waitForFunction(() => window.bard.stage.hud.journalBox.style.opacity === '0', null, { timeout: 15000 }).then(() => check(true, 'and then it goes'), () => check(false, 'and then it goes'));
    await page.evaluate(() => { const st = window.bard.stage; st.setPhase('resting'); st.openTonightsPage(); });
    await page.waitForTimeout(5000);
    const drawn = await page.evaluate((d) => [...window.bard.stage.hud.pageBox.querySelectorAll('path')].some((p) => p.getAttribute('d') === d && p.closest('svg').getBoundingClientRect().height > 20), seen.d);
    check(drawn, 'the fire draws the same thing');
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/fire-${width}x${height}.png` });
  }
  await ctx.close();
  console.log(out.join('\n'));
}

try {
  for (const [width, height] of SIZES) await morning(width, height);
} finally {
  await browser.close();
}
process.exit(failed ? 1 : 0);
