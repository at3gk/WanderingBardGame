// A picture of everybody the bard can meet, as a phone shows them (M38, run 467).
//
// Stands each meeting that has a figure (ONLY=id,id for some; that takes weather too) in the real shot
// at VIEWPORT (default 360x740), and fails if anybody stood is out of the
// frame, or if a face cannot be read: cheek against eyes under MIN_FACE (1.6,
// WCAG's ratio), or a cheek darker than MIN_CHEEK, or an animal is
// too small to know: under MIN_TALL (60 CSS px, at 360x740), or lost against the
// ground: under MIN_CLEAR of its pixels (0.05) at 1.5 to 1 in light. HOURS=0.6,0.95 sets the hours,
// else the middle of the meeting's own. SHOTS=dir writes met-<id>[-<hour>].png.
// AGAIN=1 meets each a second time: waving, with a young one, in other words (`core/meetingAgain.ts`).
// About 40 s an hour for everybody. Needs `vite preview` on 4173.
import { build } from "esbuild";
import { launch, BASE_URL } from "./browser.mjs";

const { outputFiles } = await build({
  stdin: { contents: `export * from "./encounters"; export * from "./meetingAgain";`, resolveDir: new URL("../src/core", import.meta.url).pathname },
  bundle: true,
  write: false,
  format: "esm",
});
const { ENCOUNTERS, meetingFigureFor, metAgain } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString("base64")}`
);

const [width, height] = (process.env.VIEWPORT ?? "360x740").split("x").map(Number);
const ONLY = process.env.ONLY?.split(",");
const SHOTS = process.env.SHOTS;
const AGAIN = process.env.AGAIN === "1";
const HOURS = process.env.HOURS?.split(",").map(Number);
const MIN_FACE = Number(process.env.MIN_FACE ?? 1.6);
const MIN_CHEEK = Number(process.env.MIN_CHEEK ?? 0.03);
const MIN_TALL = Number(process.env.MIN_TALL ?? 60);
const MIN_CLEAR = Number(process.env.MIN_CLEAR ?? 0.05);
let failed = false;

/** How tall the animal is in the picture, in CSS pixels, with what it sits on. */
function animalTall() {
  const { app, stage: st } = window.bard;
  const drift = st.creatureDrift && st.creatures.get(st.creatureDrift.figure);
  if (!drift) return null;
  let [low, high] = [1, 0];
  drift.group.traverseVisible((o) => {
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

/**
 * How much of the animal stands off what is behind it: the share of its pixels
 * at 1.5 to 1 or better against the same picture without it.
 */
function animalStandsOut() {
  const { app, stage: st } = window.bard;
  const drift = st.creatureDrift && st.creatures.get(st.creatureDrift.figure);
  if (!drift) return null;
  const el = app.renderer.domElement;
  const read = () => {
    app.renderFrame(st.scene, st.camera);
    const c = document.createElement("canvas");
    [c.width, c.height] = [el.width, el.height];
    const g = c.getContext("2d");
    g.drawImage(el, 0, 0);
    return g.getImageData(0, 0, c.width, c.height).data;
  };
  const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const lum = (d, i) => 0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]);
  const met = read();
  drift.group.visible = false;
  const empty = read();
  drift.group.visible = true;
  // Its own part of the frame only: a shadow map redrawn elsewhere is not the animal.
  const p = drift.group.position.clone().project(st.camera);
  const [cx, foot] = [((p.x + 1) / 2) * el.width, ((1 - p.y) / 2) * el.height];
  let [all, clear] = [0, 0];
  for (let y = Math.max(0, Math.floor(foot - el.height * 0.25)); y < foot; y++) {
    for (let x = Math.max(0, Math.floor(cx - el.height * 0.1)); x < Math.min(el.width, cx + el.height * 0.1); x++) {
      const i = (y * el.width + x) * 4;
      if (Math.abs(met[i] - empty[i]) + Math.abs(met[i + 1] - empty[i + 1]) + Math.abs(met[i + 2] - empty[i + 2]) < 12) continue;
      const [a, b] = [lum(met, i) + 0.05, lum(empty, i) + 0.05];
      all++;
      if (Math.max(a, b) / Math.min(a, b) >= 1.5) clear++;
    }
  }
  return all ? clear / all : 0;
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
  for (const def of ENCOUNTERS.filter((d) => (ONLY ? ONLY.includes(d.id) : meetingFigureFor(d)))) {
    const [open, close] = def.window ?? [0.3, 0.5];
    for (const hour of HOURS ?? [(open + close) / 2]) {
    const r = await page.evaluate(
      async ({ def, day, again }) => {
        const st = window.bard.stage;
        st.hud.putSignAway();
        const stop = st.road.stops.find((x) => x.kind === "encounter" || x.kind === "crossroads");
        st.pose({ s: stop.s - 0.5, dayFraction: day });
        st.currentStop = stop;
        const real = st.startEncounter;
        st.startEncounter = () => {
          st.knownHere = again;
          st.hud.say(def.said, 60);
          return def;
        };
        st.setPhase("encounter");
        st.startEncounter = real;
        st.holdSec = 600;
        return st.shown.length || Boolean(st.creatureDrift);
      },
      { def: AGAIN ? metAgain(def) : def, day: hour, again: AGAIN },
    );
    // The settled shot, reached in one cut; then game time, not wall time.
    await page.evaluate(() => {
      const st = window.bard.stage;
      st.rig.cut();
      st.shownFacing = st.facing;
      if (st.hailSec > 0) st.hailSec = 600;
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
    const clear = await page.evaluate(animalStandsOut);
    // Weather and lights stand nobody: named in ONLY they are pictures to look at.
    const ok = !meetingFigureFor(def) || read && (clear === null || clear >= MIN_CLEAR) && (animal === null || animal >= MIN_TALL) && r && at.length > 0 && at.every(([x, y, z]) => z < 1 && x > 0.05 && x < 0.95 && y > 0 && y < 0.8);
    if (!ok) failed = true;
    console.log(`${ok ? "ok  " : "FAIL"} ${def.id.padEnd(18)} ${at.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join("  ")}  at ${hour.toFixed(2)}  ${faces.map((f) => `cheek ${f.cheek.toFixed(3)} (${f.ratio.toFixed(1)}:1)`).join("  ")}${animal === null ? "" : `${animal} px tall, ${Math.round(clear * 100)}% clear of the ground`}`);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/met-${def.id}${HOURS ? `-${hour}` : ""}.png` });
    await page.evaluate(() => window.bard.stage.resume());
    await page.waitForTimeout(150);
    }
  }
} finally {
  await browser.close();
}
process.exit(failed ? 1 : 0);
