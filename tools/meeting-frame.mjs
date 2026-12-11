// Is whoever the bard meets actually in the frame? (run 379, the check for
// task 297.) For each of four viewports (phone portrait and landscape,
// tablet portrait, desktop), a fresh visit poses the bard at each of the
// day's first STOPS (default 6) encounter stops, raises the encounter there
// the way the walk does (`setPhase('encounter')` with that stop current),
// waits WAIT_MS (default 3500, past the rig's 1.6 s mood blend) and projects
// the met figure — the staged creature, or the traveller stood for a person
// — through the live camera. Weather stands nothing and is skipped.
//
// Pass/fail: exits 1 if any met figure's centre (0.4 m up), or the bard's,
// lands outside 4-96 % of the frame's width or behind the camera. Run 379,
// before any fix, SwiftShader, the day's first six encounter stops (three
// creatures, three weathers): desktop and landscape phone held every figure
// (x 0.69-0.82); phone portrait put the dog, fox and kingfisher at x 1.50,
// 1.83 and 1.51, tablet portrait at 1.13, 1.34 and 1.14 — all off the right
// edge. Cause: the encounter's `lookYaw` was narrowed by `sideNarrow` on a
// tall screen like a one-person shot. Run 380 (task 297) gave the encounter
// its own tall-screen answer (`tall` in CameraRig, see `tallFrame`): phone
// portrait now dog/fox/kingfisher 0.49/0.68/0.50 with the bard at 0.21,
// tablet 0.54/0.67/0.54 with the bard at 0.34; landscape and desktop
// unchanged. `src/three/meetingFrame.test.ts` holds the same check over the
// whole placement band without a browser. Run 383 (task 300) added the
// sight check (see `sightLine`, report-only unless STRICT=1) and DAYS /
// VIEWPORTS for a wider sample; DAYS=10 STOPS=12 on both phones found 5 of
// 38 meetings hidden: a deer behind a broadleaf tree, an owl behind the
// wayside cairn, a cat in a grass tuft. Run 385 (task 302): the placement
// now steps a hidden creature to the nearest spot its settled camera can see
// (`sightCandidates`/`clearestSpot` in roadStaging, `CameraRig.settledPosition`);
// STRICT=1 DAYS=10 STOPS=12 on both phones: 40 meetings, 0 blocked. SHOTS=1 writes
// meet-<w>x<h>-<s>.png, and waits for the nothing-stood meetings too (run 388,
// task 305: their shots showed a portrait phone turned onto an empty field,
// fixed by `encounterMood` in CameraRig).
// Needs `vite preview` on 4173.
import { launch, BASE_URL } from "./browser.mjs";

const VIEWPORTS = process.env.VIEWPORTS
  ? process.env.VIEWPORTS.split(",").map((v) => v.split("x").map(Number))
  : [
      [390, 844],
      [844, 390],
      [820, 1180],
      [1600, 900],
    ];
// DAYS=n walks n consecutive days' roads from today (argless Date pinned
// per day, as frame-quality.mjs does), for a wider sample of meetings.
const DAYS = Number(process.env.DAYS ?? 1);
const STOPS = Number(process.env.STOPS ?? 6);
const WAIT_MS = Number(process.env.WAIT_MS ?? 3500);
const SHOTS = process.env.SHOTS === "1";
// STRICT=1 also fails when two of the three sight lines to a met figure are
// blocked (report-only by default until the placement answers it).
const STRICT = process.env.STRICT === "1";
const tally = { meetings: 0, occluded: 0, hidden: 0, by: {} };

const browser = await launch();
let failed = false;
try {
  for (let d = 0; d < DAYS; d++) {
    const dayMs = Date.now() + d * 86400000;
    const day = new Date(dayMs).toISOString().slice(5, 10);
    for (const [w, h] of VIEWPORTS) {
      const ctx = await browser.newContext({
        viewport: { width: w, height: h },
        deviceScaleFactor: 1,
        isMobile: w < h,
        hasTouch: true,
      });
      const page = await ctx.newPage();
      page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
      if (DAYS > 1) {
        await page.addInitScript((ms) => {
          const Real = Date;
          // eslint-disable-next-line no-global-assign
          Date = class extends Real {
            constructor(...args) {
              if (args.length === 0) super(ms);
              else super(...args);
            }
            static now() {
              return ms;
            }
          };
        }, dayMs);
      }
      await page.goto(BASE_URL);
      await page.waitForFunction(() => window.bard?.stage, null, {
        timeout: 30000,
      });
      const stops = await page.evaluate(() =>
        window.bard.stage.road.stops
          .filter((s) => s.kind === "encounter")
          .map((s) => s.s),
      );
      for (const s of stops.slice(0, STOPS)) {
        const stood = await page.evaluate((s) => {
          const st = window.bard.stage;
          // Clear whoever the last stop stood, so only this meeting is measured.
          for (const c of st.creatures.values()) c.group.visible = false;
          for (const p of st.people) p.group.visible = false;
          st.creatureDrift = null;
          st.shown.length = 0;
          st.pose({ s: s - 0.5 });
          st.currentStop = st.road.stops.find((x) => Math.abs(x.s - s) < 0.01);
          st.setPhase("encounter");
          return Boolean(st.creatureDrift || st.shown.length);
        }, s);
        // Nothing stood (weather, an unstaged line): no frame to wait for.
        // With SHOTS=1 the nothing-stood meetings wait too, so their settled
        // (turned) frame is what gets shot (run 388, task 305).
        if (stood || SHOTS) await page.waitForTimeout(WAIT_MS);
        const r = await page.evaluate(() => {
          const st = window.bard.stage;
          const cam = st.camera;
          cam.updateMatrixWorld(true);
          const said = (st.hud.journalLine.textContent ?? "").slice(0, 44);
          const figure = st.creatureDrift
            ? {
                name: st.creatureDrift.figure,
                group: st.creatures.get(st.creatureDrift.figure)?.group,
              }
            : st.shown.length
              ? { name: "person", group: st.shown[st.shown.length - 1].group }
              : null;
          if (!figure?.group) return { said, figure: null };
          // Is the figure seen, not just in frame? (run 383, task 300.) Cast
          // from the camera to three points up the figure's own world bounds
          // (a quarter, half and three quarters of its height, on its centre
          // line) and name the first visible mesh each ray meets before it.
          // THREE is not on window, so the raycaster is duck-typed: Mesh.raycast only
          // reads ray.origin/direction, near and far (InstancedMesh, see below).
          function sightLine(st, group) {
            const V3 = cam.position.constructor;
            const lo = new V3(Infinity, Infinity, Infinity);
            const hi = new V3(-Infinity, -Infinity, -Infinity);
            group.updateMatrixWorld(true);
            group.traverse((o) => {
              if (!o.isMesh || !o.visible) return;
              const g = o.geometry;
              if (!g.boundingBox) g.computeBoundingBox();
              const { min, max } = g.boundingBox;
              for (let i = 0; i < 8; i++) {
                const c = new V3(
                  i & 1 ? max.x : min.x,
                  i & 2 ? max.y : min.y,
                  i & 4 ? max.z : min.z,
                );
                c.applyMatrix4(o.matrixWorld);
                lo.min(c);
                hi.max(c);
              }
            });
            if (!Number.isFinite(lo.x))
              return { points: 0, blocked: 0, by: [] };
            const shown = (o) => {
              for (let p = o; p; p = p.parent) if (!p.visible) return false;
              return true;
            };
            const inside = (o, root) => {
              for (let p = o; p; p = p.parent) if (p === root) return true;
              return false;
            };
            const label = (o) => {
              const names = [];
              for (let p = o; p && names.length < 3; p = p.parent)
                if (p.name) names.push(p.name);
              if (inside(o, st.bard.group)) names.unshift("bard");
              return names.length
                ? names.join("<")
                : `${o.type}:${o.geometry?.type ?? "?"}`;
            };
            const meshes = [];
            st.scene.traverse((o) => {
              if (!o.isMesh || inside(o, group) || !shown(o)) return;
              const m = Array.isArray(o.material) ? o.material[0] : o.material;
              if (m && m.depthTest === false) return; // the sky dome: drawn under everything
              if (m && m.transparent && m.opacity < 0.35) return; // haze, glints
              meshes.push(o);
            });
            const by = [];
            let blocked = 0;
            for (const k of [0.25, 0.5, 0.75]) {
              const target = new V3(
                (lo.x + hi.x) / 2,
                lo.y + (hi.y - lo.y) * k,
                (lo.z + hi.z) / 2,
              );
              const origin = cam.position.clone();
              const dir = target.clone().sub(origin);
              const far = dir.length() - 0.05;
              dir.normalize();
              // InstancedMesh's own cull asks the ray intersectsSphere; a
              // ray-to-centre distance against the radius answers it.
              const ray = {
                origin,
                direction: dir,
                intersectsSphere: (sp) => {
                  const t = Math.max(0, sp.center.clone().sub(origin).dot(dir));
                  return (
                    origin
                      .clone()
                      .addScaledVector(dir, t)
                      .distanceTo(sp.center) <= sp.radius
                  );
                },
              };
              const caster = { ray, near: 0.05, far, camera: cam, params: {} };
              const hits = [];
              for (const m of meshes) m.raycast(caster, hits);
              const first = hits
                .filter((h) => h.distance < far)
                .sort((a, b) => a.distance - b.distance)[0];
              if (first) {
                blocked++;
                by.push(`${label(first.object)}@${first.distance.toFixed(1)}`);
              }
            }
            return {
              points: 3,
              blocked,
              by,
              height: +(hi.y - lo.y).toFixed(2),
              dist: +cam.position.distanceTo(group.position).toFixed(1),
            };
          }
          const at = (p) => {
            const v = p.clone();
            v.y += 0.4;
            v.project(cam);
            return { x: (v.x + 1) / 2, y: (1 - v.y) / 2, behind: v.z > 1 };
          };
          const f = at(figure.group.position);
          const b = at(st.bard.group.position);
          return {
            said,
            figure: figure.name,
            ...f,
            bx: b.x,
            bBehind: b.behind,
            sight: sightLine(st, figure.group),
          };
        });
        let verdict = "skip (nothing stood)";
        if (r.figure) {
          const inX = (x, behind) => !behind && x >= 0.04 && x <= 0.96;
          const ok = inX(r.x, r.behind) && inX(r.bx, r.bBehind);
          if (!ok) failed = true;
          verdict = `${ok ? "ok  " : "OUT "} ${r.figure} x=${r.x.toFixed(2)} y=${r.y.toFixed(2)}${r.behind ? " behind" : ""} bard x=${r.bx.toFixed(2)}`;
          const sl = r.sight;
          const seen = sl.points - sl.blocked;
          tally.meetings++;
          if (sl.blocked) tally.occluded++;
          if (sl.blocked >= 2) tally.hidden++;
          for (const b of sl.by) {
            const what = b.replace(/@.*/, "");
            tally.by[what] = (tally.by[what] ?? 0) + 1;
          }
          if (STRICT && sl.blocked >= 2) failed = true;
          verdict += ` seen ${seen}/${sl.points} (h ${sl.height} m, ${sl.dist} m)${sl.by.length ? ` by ${sl.by.join(", ")}` : ""}`;
        }
        console.log(
          `${DAYS > 1 ? `${day} ` : ""}${`${w}x${h}`.padEnd(9)} s=${s.toFixed(0).padStart(5)}  ${verdict.padEnd(46)} "${r.said}"`,
        );
        if (SHOTS)
          await page.screenshot({ path: `meet-${w}x${h}-${s.toFixed(0)}.png` });
        // The walk's own way out of a meeting (setPhase('walking') is refused
        // while a stop is current).
        await page.evaluate(() => window.bard.stage.resume());
        await page.waitForTimeout(200);
      }
      await ctx.close();
    }
  }
} finally {
  await browser.close();
}
console.log(
  `sight: ${tally.meetings} meetings, ${tally.occluded} with any sight line blocked, ${tally.hidden} hidden (2+ of 3)` +
    (Object.keys(tally.by).length
      ? `; blockers: ${Object.entries(tally.by)
          .map(([k, v]) => `${k} x${v}`)
          .join(", ")}`
      : ""),
);
console.log(
  failed
    ? "FAIL: a met figure is out of frame"
    : "ok: every met figure is in frame",
);
process.exit(failed ? 1 : 0);
