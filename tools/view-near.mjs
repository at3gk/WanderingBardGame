// What a view looks at, from as near as the lane passes it (M235, run 649).
//
// Stands the bard BACK metres (default 30,18) short of each of the five places,
// one a leg, takes a picture to look at, and says how much of the screen it fills
// and how many triangles it and its grass are. The lane passes some further off than
// others: with the default day all but the mill and the tower are in the nearer picture.
// ONLY=castle,tower  HOUR=0.5 (0.9 for lit windows)  VIEWPORT=360x740  OUT=/tmp/view-near  DAY=2027-01-02
// Fails only if one is missing or the page throws. Needs `vite preview`. About 30 s.
import fs from 'node:fs';
import { launch, BASE_URL } from './browser.mjs';

const KINDS = ['windmill', 'castle', 'belfry', 'tower', 'arches'];
const OUT = process.env.OUT ?? '/tmp/view-near';
fs.mkdirSync(OUT, { recursive: true });
const only = (process.env.ONLY ?? KINDS.join(',')).split(',');
const backs = (process.env.BACK ?? '30,18').split(',').map(Number);
const hour = Number(process.env.HOUR ?? 0.5);
const day = process.env.DAY ?? '2027-01-02';
const [width, height] = (process.env.VIEWPORT ?? '360x740').split('x').map(Number);
const browser = await launch();
let failed = false;

async function look(kind) {
  const fires = KINDS.indexOf(kind);
  const ctx = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(([day, fires]) => {
    if (localStorage.length || !fires) return;
    const t = Date.parse(`${day}T15:00:00Z`) - 86_400_000;
    localStorage.setItem('wb.journey.v1', JSON.stringify({ v: 1, day: new Date(t).toISOString().slice(0, 10), t, phase: 'resting', s: 600, f: 0.9, coins: 50, delight: 5, instrument: 'lute', unlocked: ['lute'], visited: [], tunes: ['mary'], metres: 630 * fires, earned: 90 * fires, encounters: 2 * fires, campfires: fires, journal: [] }));
  }, [day, fires]);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { failed = true; console.log('PAGEERROR', e.message); });
  await page.clock.setFixedTime(new Date(`${day}T15:00:00Z`));
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage?.world?.waterReady, null, { timeout: 60000 });
  for (const back of backs) {
    const got = await page.evaluate(async ({ back, hour }) => {
      const { stage: st, app } = window.bard;
      const place = st.world.viewPlaces[0];
      if (!place) return null;
      st.hud.putSignAway?.();
      st.pose({ s: place.s - back, dayFraction: hour, phase: 'walking' });
      st.walking = false;
      await new Promise((done) => setTimeout(done, 1800));
      let shown, grass;
      st.world.group.traverse((o) => {
        if (o.name.startsWith('viewplace-')) shown = o;
        if (o.name.startsWith('viewgrass-')) grass = o;
      });
      const gl = app.renderer.getContext();
      const [w, h] = [gl.drawingBufferWidth, gl.drawingBufferHeight];
      const read = () => {
        app.renderFrame(st.scene, st.camera);
        const px = new Uint8Array(w * h * 4);
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
        return px;
      };
      const withIt = read();
      shown.visible = false;
      const without = read();
      shown.visible = true;
      let filled = 0;
      for (let i = 0; i < withIt.length; i += 4) {
        if (Math.abs(withIt[i] - without[i]) + Math.abs(withIt[i + 1] - without[i + 1]) + Math.abs(withIt[i + 2] - without[i + 2]) > 24) filled++;
      }
      const tris = (o) => o.geometry.attributes.position.count / 3;
      return { fills: filled / (w * h), walls: tris(shown), tufts: grass.count, grass: grass.count * tris(grass) };
    }, { back, hour });
    if (!got) { console.log(`${kind}: nothing stands at this day's view`); failed = true; break; }
    console.log(`${kind} from ${back} m: fills ${(got.fills * 100).toFixed(0)}%, ${got.walls} triangles, and ${got.grass} in ${got.tufts} tufts`);
    await page.screenshot({ path: `${OUT}/${kind}-${back}.png` });
  }
  await ctx.close();
}
const todo = [...only];
await Promise.all([0, 1, 2].map(async () => { for (let k; (k = todo.shift()); ) await look(k); }));
await browser.close();
process.exit(failed ? 1 : 0);
