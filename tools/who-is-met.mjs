// A picture of everybody the bard can meet, as a phone shows them (M38, run 467).
//
// Stands each meeting that has a figure (ONLY=id,id for some) in the real shot
// at VIEWPORT (default 360x740), and fails if anybody stood is out of the
// frame, or if a face cannot be read: cheek against eyes under MIN_FACE (1.6,
// WCAG's ratio), or a cheek darker than MIN_CHEEK, or an animal is
// too small to know: under MIN_TALL (60 CSS px, at 360x740). HOURS=0.6,0.95 sets the hours,
// else the middle of the meeting's own. SHOTS=dir writes met-<id>[-<hour>].png.
// About 40 s an hour for everybody. Needs `vite preview` on 4173.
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
const HOURS = process.env.HOURS?.split(",").map(Number);
const MIN_FACE = Number(process.env.MIN_FACE ?? 1.6);
const MIN_CHEEK = Number(process.env.MIN_CHEEK ?? 0.03);
const MIN_TALL = Number(process.env.MIN_TALL ?? 60);
let failed = false;

/** How tall the animal is in the picture, in CSS pixels, with what it sits on. */
function animalTall() {
  const { app, stage: st } = window.bard;
  const drift = st.creatureDrift && st.creatures.get(st.creatureDrift.figure);
  if (!drift) return null;
  let [low, high] = [1, 0];
  drift.group.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry.computeBoundingBox();
    const b = o.geometry.boundingBox;
    for (let k = 0; k < 8; k++) {
      const v = b.min.clone();
      if (k & 1) v.x = b.max.x;
      if (k & 2) v.y = b.max.y;
      if (k & 4) v.z = b.max.z;
      v.applyMatrix4(o.matrixWorld).project(st.camera);
      low = Math.min(low, (1 - v.y) / 2);
      high = Math.max(high, (1 - v.y) / 2);
    }
  });
  return Math.round((high - low) * app.renderer.domElement.clientHeight);
}

/** Each face in the frame as drawn: how light its cheek is, and that against its eyes. */
function readFaces() {
  const { app, stage: st } = window.bard;
  const el = app.renderer.domElement;
  app.renderFrame(st.scene, st.camera);
  const c = document.createElement("canvas");
  c.width = el.width;
  c.height = el.height;
  const g = c.getContext("2d");
  g.drawImage(el, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height).data;
  const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const lum = (v) => {
    const p = v.clone().project(st.camera);
    const i = (Math.floor(((1 - p.y) / 2) * c.height) * c.width + Math.floor(((p.x + 1) / 2) * c.width)) * 4;
    return 0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]);
  };
  return st.shown.map((person) => {
    const at = (name) => {
      const found = [];
      person.group.traverse((o) => o.name === name && found.push(o.getWorldPosition(o.position.clone())));
      return found;
    };
    const eyes = at("eye");
    const [mouth] = at("mouth");
    if (!mouth) return null;
    // Halfway down from each eye to the mouth's height, straight below the eye.
    const cheek = eyes.reduce((sum, e) => sum + lum(e.clone().setY((e.y + mouth.y) / 2)), 0) / eyes.length;
    const eye = eyes.reduce((sum, e) => sum + lum(e), 0) / eyes.length;
    return { cheek, ratio: (cheek + 0.05) / (eye + 0.05) };
  }).filter(Boolean);
}

const browser = await launch();
try {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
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
    for (const hour of HOURS ?? [(open + close) / 2]) {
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
      { def, day: hour },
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
    const faces = await page.evaluate(readFaces);
    const read = faces.every((f) => f.ratio >= MIN_FACE && f.cheek >= MIN_CHEEK);
    const animal = await page.evaluate(animalTall);
    const ok = read && (animal === null || animal >= MIN_TALL) && r && at.length > 0 && at.every(([x, y, z]) => z < 1 && x > 0.05 && x < 0.95 && y > 0 && y < 0.8);
    if (!ok) failed = true;
    console.log(`${ok ? "ok  " : "FAIL"} ${def.id.padEnd(18)} ${at.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join("  ")}  at ${hour.toFixed(2)}  ${faces.map((f) => `cheek ${f.cheek.toFixed(3)} (${f.ratio.toFixed(1)}:1)`).join("  ")}${animal === null ? "" : `${animal} px tall`}`);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/met-${def.id}${HOURS ? `-${hour}` : ""}.png` });
    await page.evaluate(() => window.bard.stage.resume());
    await page.waitForTimeout(150);
    }
  }
} finally {
  await browser.close();
}
process.exit(failed ? 1 : 0);
