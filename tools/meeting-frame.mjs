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
// whole placement band without a browser. SHOTS=1 writes
// meet-<w>x<h>-<s>.png.
// Needs `vite preview` on 4173.
import { launch, BASE_URL } from './browser.mjs';

const VIEWPORTS = [
  [390, 844],
  [844, 390],
  [820, 1180],
  [1600, 900],
];
const STOPS = Number(process.env.STOPS ?? 6);
const WAIT_MS = Number(process.env.WAIT_MS ?? 3500);
const SHOTS = process.env.SHOTS === '1';

const browser = await launch();
let failed = false;
try {
  for (const [w, h] of VIEWPORTS) {
    const ctx = await browser.newContext({
      viewport: { width: w, height: h },
      deviceScaleFactor: 1,
      isMobile: w < h,
      hasTouch: true,
    });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
    await page.goto(BASE_URL);
    await page.waitForFunction(() => window.bard?.stage, null, { timeout: 30000 });
    const stops = await page.evaluate(() =>
      window.bard.stage.road.stops.filter((s) => s.kind === 'encounter').map((s) => s.s),
    );
    for (const s of stops.slice(0, STOPS)) {
      await page.evaluate((s) => {
        const st = window.bard.stage;
        // Clear whoever the last stop stood, so only this meeting is measured.
        for (const c of st.creatures.values()) c.group.visible = false;
        for (const p of st.people) p.group.visible = false;
        st.creatureDrift = null;
        st.shown.length = 0;
        st.pose({ s: s - 0.5 });
        st.currentStop = st.road.stops.find((x) => Math.abs(x.s - s) < 0.01);
        st.setPhase('encounter');
      }, s);
      await page.waitForTimeout(WAIT_MS);
      const r = await page.evaluate(() => {
        const st = window.bard.stage;
        const cam = st.camera;
        cam.updateMatrixWorld(true);
        const said = (st.hud.journalLine.textContent ?? '').slice(0, 44);
        const figure = st.creatureDrift
          ? { name: st.creatureDrift.figure, group: st.creatures.get(st.creatureDrift.figure)?.group }
          : st.shown.length
            ? { name: 'person', group: st.shown[st.shown.length - 1].group }
            : null;
        if (!figure?.group) return { said, figure: null };
        const at = (p) => {
          const v = p.clone();
          v.y += 0.4;
          v.project(cam);
          return { x: (v.x + 1) / 2, y: (1 - v.y) / 2, behind: v.z > 1 };
        };
        const f = at(figure.group.position);
        const b = at(st.bard.group.position);
        return { said, figure: figure.name, ...f, bx: b.x, bBehind: b.behind };
      });
      let verdict = 'skip (nothing stood)';
      if (r.figure) {
        const inX = (x, behind) => !behind && x >= 0.04 && x <= 0.96;
        const ok = inX(r.x, r.behind) && inX(r.bx, r.bBehind);
        if (!ok) failed = true;
        verdict = `${ok ? 'ok  ' : 'OUT '} ${r.figure} x=${r.x.toFixed(2)} y=${r.y.toFixed(2)}${r.behind ? ' behind' : ''} bard x=${r.bx.toFixed(2)}`;
      }
      console.log(`${`${w}x${h}`.padEnd(9)} s=${s.toFixed(0).padStart(5)}  ${verdict.padEnd(46)} "${r.said}"`);
      if (SHOTS) await page.screenshot({ path: `meet-${w}x${h}-${s.toFixed(0)}.png` });
      // The walk's own way out of a meeting (setPhase('walking') is refused
      // while a stop is current).
      await page.evaluate(() => window.bard.stage.resume());
      await page.waitForTimeout(200);
    }
    await ctx.close();
  }
} finally {
  await browser.close();
}
console.log(failed ? 'FAIL: a met figure is out of frame' : 'ok: every met figure is in frame');
process.exit(failed ? 1 : 0);
