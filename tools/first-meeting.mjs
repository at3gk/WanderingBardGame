// The first meeting of a journey, as a new player gets it (M34, run 465).
//
// Walks a fresh visit into its first meeting on DAYS days (default 8, FROM=n
// starts n days on) at 360x740, and fails if nobody is stood there, or if they
// or the bard are out of the frame. SHOTS=dir writes a picture of each
// different one. Needs `vite preview` on 4173.
import { launch, BASE_URL } from "./browser.mjs";

const DAYS = Number(process.env.DAYS ?? 8);
const FROM = Number(process.env.FROM ?? 0);
const SHOTS = process.env.SHOTS;
const [width, height] = (process.env.VIEWPORT ?? "360x740").split("x").map(Number);
let failed = false;
const seen = new Set();

const browser = await launch();
try {
  for (let d = FROM; d < FROM + DAYS; d++) {
    const ms = Date.now() + d * 86_400_000;
    const ctx = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => {
      failed = true;
      console.log("PAGEERROR", e.message);
    });
    await page.addInitScript((at) => {
      const Real = Date;
      // eslint-disable-next-line no-global-assign
      Date = class extends Real {
        constructor(...args) {
          super(...(args.length ? args : [at]));
        }
        static now() {
          return at;
        }
      };
    }, ms);
    await page.goto(BASE_URL);
    await page.waitForFunction(() => window.bard?.stage, null, { timeout: 30000 });
    const said = await page.evaluate(() => {
      const st = window.bard.stage;
      const stop = st.road.stops.find((x) => x.kind === "encounter" || x.kind === "crossroads");
      st.pose({ s: stop.s - 0.5 });
      st.currentStop = stop;
      st.setPhase("encounter");
      return st.hud.journalLine.textContent;
    });
    // Game time, not wall time: once the camera has come round (half the stop).
    await page.waitForFunction(() => window.bard.stage.holdSec < 2.6, null, { timeout: 60000 });
    const r = await page.evaluate(() => {
      const st = window.bard.stage;
      const groups = st.creatureDrift ? [st.creatures.get(st.creatureDrift.figure).group] : st.shown.map((p) => p.group);
      const at = (g) => {
        const v = g.position.clone();
        v.y += 0.4;
        v.project(st.camera);
        return [(v.x + 1) / 2, (1 - v.y) / 2, v.z > 1];
      };
      return { met: st.journey.totalEncounters, who: groups.map(at), bard: at(st.bard.group) };
    });
    const inFrame = (p) => p && !p[2] && p[0] > 0.04 && p[0] < 0.96 && p[1] > 0 && p[1] < 1;
    const ok = r.met === 1 && r.who.length > 0 && r.who.every(inFrame) && inFrame(r.bard);
    if (!ok) failed = true;
    console.log(
      `${ok ? "ok  " : "FAIL"} ${new Date(ms).toISOString().slice(5, 10)} at ${r.who.map((w) => w.slice(0, 2).map((v) => v.toFixed(2))).join(" ") || "nobody"} "${said}"`,
    );
    if (SHOTS && !seen.has(said)) {
      seen.add(said);
      await page.screenshot({ path: `${SHOTS}/first-${d}.png` });
    }
    await ctx.close();
  }
} finally {
  await browser.close();
}
process.exit(failed ? 1 : 0);
