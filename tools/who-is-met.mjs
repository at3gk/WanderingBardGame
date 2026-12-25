// A picture of everybody the bard can meet, as a phone shows them (M38, run 467).
//
// Stands each meeting that has a figure (ONLY=id,id for some) in the real shot
// at VIEWPORT (default 360x740), and fails if anybody stood is out of the
// frame. DAY=0..1 sets the hour, else the middle of the meeting's own. SHOTS=dir
// writes met-<id>.png. About 60 s. Needs `vite preview` on 4173.
import { build } from "esbuild";
import { launch, BASE_URL } from "./browser.mjs";

const { outputFiles } = await build({
  entryPoints: [new URL("../src/core/encounters.ts", import.meta.url).pathname],
  bundle: true,
  write: false,
  format: "esm",
});
const { ENCOUNTERS, meetingFigureFor } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString("base64")}`
);

const [width, height] = (process.env.VIEWPORT ?? "360x740").split("x").map(Number);
const ONLY = process.env.ONLY?.split(",");
const SHOTS = process.env.SHOTS;
let failed = false;

const browser = await launch();
try {
  const ctx = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => {
    failed = true;
    console.log("PAGEERROR", e.message);
  });
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage, null, { timeout: 30000 });
  for (const def of ENCOUNTERS.filter(meetingFigureFor)) {
    if (ONLY && !ONLY.includes(def.id)) continue;
    const [open, close] = def.window ?? [0.3, 0.5];
    const r = await page.evaluate(
      async ({ def, day }) => {
        const st = window.bard.stage;
        st.hud.putSignAway();
        const stop = st.road.stops.find((x) => x.kind === "encounter" || x.kind === "crossroads");
        st.pose({ s: stop.s - 0.5, dayFraction: day });
        st.currentStop = stop;
        const real = st.startEncounter;
        st.startEncounter = () => {
          st.hud.say(def.said, 60);
          return def;
        };
        st.setPhase("encounter");
        st.startEncounter = real;
        st.holdSec = 600;
        return st.shown.length || Boolean(st.creatureDrift);
      },
      { def, day: Number(process.env.DAY ?? (open + close) / 2) },
    );
    // The settled shot, reached in one cut; then game time, not wall time.
    await page.evaluate(() => {
      const st = window.bard.stage;
      st.rig.cut();
      st.shownFacing = st.facing;
    });
    await page.waitForFunction(() => window.bard.stage.holdSec < 599.4, null, { timeout: 60000 });
    const at = await page.evaluate(() => {
      const st = window.bard.stage;
      const drift = st.creatureDrift && st.creatures.get(st.creatureDrift.figure);
      const groups = drift ? [drift.group] : st.shown.map((p) => p.group);
      return groups.map((g) => {
        const v = g.position.clone();
        v.y += 0.4;
        v.project(st.camera);
        return [(v.x + 1) / 2, (1 - v.y) / 2, v.z];
      });
    });
    const ok = r && at.length > 0 && at.every(([x, y, z]) => z < 1 && x > 0.05 && x < 0.95 && y > 0 && y < 0.8);
    if (!ok) failed = true;
    console.log(`${ok ? "ok  " : "FAIL"} ${def.id.padEnd(18)} ${at.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join("  ")}`);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/met-${def.id}.png` });
    await page.evaluate(() => window.bard.stage.resume());
    await page.waitForTimeout(150);
  }
} finally {
  await browser.close();
}
process.exit(failed ? 1 : 0);
