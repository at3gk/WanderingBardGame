// A meeting as a player meets it (M22, run 441): one with a gift, raised the way
// the walk raises it, with a thumb still tapping the tune.
//
// Fails if a tap in the first second sends the bard past it, if the gift is not
// up and inside the screen and clear of the card's words, if it hides a face (M151, run 575), if the stop runs past
// 8 s, if the gift outlives the stop, or if tonight's page does not draw it.
// SHOTS=dir writes gift-<w>x<h>.png and the page that follows.
// About 40 s. Needs `vite preview` on 4173.
import { launch, BASE_URL } from "./browser.mjs";

const SHOTS = process.env.SHOTS;
const SIZES = (process.env.VIEWPORTS ?? "360x640,360x740,390x844,844x390")
  .split(",")
  .map((v) => v.split("x").map(Number));
let failed = false;
const check = (ok, what) => {
  console.log(`  ${ok ? "ok  " : "FAIL"} ${what}`);
  if (!ok) failed = true;
};

const browser = await launch();
try {
  for (const [width, height] of SIZES) {
    console.log(`${width}x${height}`);
    const ctx = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => check(false, `page error: ${e.message}`));
    await page.goto(BASE_URL);
    await page.waitForFunction(() => window.bard?.stage, null, { timeout: 30000 });
    const met = await page.evaluate((FIRST) => {
      const st = window.bard.stage;
      const stop = st.road.stops.find((x) => x.kind === "encounter");
      st.pose({ s: stop.s - 0.5 });
      const before = { ...st.journey, met: [] };
      // This road's own seeds rarely give anything: look for one that does.
      for (let seed = FIRST; seed < 4000; seed++) {
        st.journey = before; // or the search itself earns a drum
        st.currentStop = { ...stop, seed };
        st.setPhase("encounter");
        // Somebody standing there, too: they share the frame with the gift.
        if (st.hud.giftBox && (st.creatureDrift || st.shown.length)) return { said: st.hud.journalLine.textContent, gift: st.hud.giftBox.textContent, hold: st.holdSec };
        st.setPhase("walking");
      }
      return null;
    }, Number(process.env.SEED ?? 1));
    check(met !== null, `met: ${met?.said} [${met?.gift}] for ${met?.hold.toFixed(1)} s`);
    if (!met) continue;
    await page.touchscreen.tap(width / 2, height * 0.7);
    check(await page.evaluate(() => window.bard.stage.journey.phase === "encounter"), "a tap meant for the tune does not walk past it");
    // Game time, not wall time: a software-drawn frame is slow. Two seconds on, the camera is round.
    const from = await page.evaluate(() => window.bard.stage.app.globals.uTime.value);
    await page.waitForFunction((t) => window.bard.stage.app.globals.uTime.value > t + 2, from, { timeout: 60000 });
    const box = await page.evaluate(() => {
      const hud = window.bard.stage.hud;
      const range = document.createRange();
      range.selectNodeContents(hud.journalLine);
      const g = hud.giftBox?.querySelector("svg").getBoundingClientRect();
      const b = hud.giftBox?.getBoundingClientRect();
      return g && { words: range.getBoundingClientRect().bottom, top: g.top, bottom: b.bottom, left: b.left, right: b.right, size: g.width };
    });
    check(
      box && box.top >= box.words && box.bottom <= height && box.left >= 0 && box.right <= width && box.size >= 48,
      `the gift is in view: ${JSON.stringify(box, (_, v) => (typeof v === "number" ? Math.round(v) : v))}`,
    );
    // Eyes and mouths of whoever is met, in CSS px, with room above the eyes for a brow.
    const hidden = await page.evaluate(() => {
      const { stage: st, app } = window.bard;
      const b = st.hud.giftBox.getBoundingClientRect();
      const under = [];
      st.scene.traverseVisible((o) => {
        if (o.name !== "eye" && o.name !== "mouth") return;
        let who = o;
        while (who && !who.name.startsWith("met-")) who = who.parent;
        if (!who) return;
        const v = o.getWorldPosition(st.camera.position.clone()).project(st.camera);
        const [x, y] = [((v.x + 1) / 2) * app.renderer.domElement.clientWidth, ((1 - v.y) / 2) * app.renderer.domElement.clientHeight];
        if (x > b.left && x < b.right && y - 6 < b.bottom && y > b.top) under.push(`${who.name} ${o.name} at ${Math.round(x)},${Math.round(y)}`);
      });
      return under;
    });
    check(hidden.length === 0, `no face is under it ${hidden.join("  ")}`);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/gift-${width}x${height}.png` });
    check(met.hold <= 8, "the stop is short");
    await page.waitForFunction(() => window.bard.stage.journey.phase === "walking", null, { timeout: 60000 }).catch(() => {});
    const after = await page.evaluate(() => {
      const st = window.bard.stage;
      return { phase: st.journey.phase, gift: Boolean(st.hud.giftBox && st.hud.journalBox.style.opacity !== "0") };
    });
    check(after.phase === "walking" && !after.gift, `then he walks on, and the gift goes (${after.phase})`);
    await page.evaluate(() => {
      const st = window.bard.stage;
      st.setPhase("resting");
      st.openTonightsPage();
    });
    await page.waitForTimeout(2500);
    const pressed = await page.evaluate(() =>
      [...window.bard.stage.hud.pageBox.querySelectorAll('svg[viewBox="0 0 48 48"]')].filter((g) => g.getBoundingClientRect().height > 20).length,
    );
    check(pressed > 0, "tonight's page draws it");
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/gift-page-${width}x${height}.png` });
    await ctx.close();
  }
} finally {
  await browser.close();
}
process.exit(failed ? 1 : 0);
