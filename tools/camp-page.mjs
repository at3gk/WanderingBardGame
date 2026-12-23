// Does tonight's page leave the fire and the seated bard in view? (task 289)
//
// Poses a fresh visit 3 m short of the campfire on four viewports (phone
// portrait, phone landscape, tablet, desktop), waits for the page to settle,
// projects the fire (0.5 m up) and the seated bard (0.9 m up) to screen and
// reports whether either point lies inside the page's box. SHOTS=1 also
// writes camp-<profile>.png (cwd).
//
// Usage: npm run build && npx vite preview &  node tools/camp-page.mjs
// Exits 1 if the page covers the fire or the bard on any profile.
// Run 372 (before any fix): the fire sat under the page on phone portrait
// (fire 170,480 in a 0..203 x 433..764 page) and phone landscape.
// Run 373 (task 290, tonightsPageBox): all four clear — portrait lifts the
// page above the fire (0..390 x 220..430), landscape narrows it (0..366).
// Run 375 (task 291): waits for the page itself, which now opens after the
// camp line has been read rather than in the camp's own frame.
import { launch, BASE_URL } from './browser.mjs';
const SHOTS = process.env.SHOTS === '1';
const ALL = [
  ['phone-portrait', { width: 390, height: 844, isMobile: true, hasTouch: true }],
  ['phone-landscape', { width: 844, height: 390, isMobile: true, hasTouch: true }],
  ['tablet', { width: 820, height: 1180, isMobile: true, hasTouch: true }],
  ['desktop', { width: 1280, height: 720 }],
];
// ONLY=<profile,...> runs a subset. On a slow software-GL machine desktop can
// time out waiting for the page: too few frames are drawn for the ~14 s of game
// time it takes (run 422; the build before it did the same).
const PROFILES = process.env.ONLY ? ALL.filter(([n]) => process.env.ONLY.split(',').includes(n)) : ALL;
const browser = await launch();
let covered = 0;
for (const [name, { width, height, ...rest }] of PROFILES) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, ...rest });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage, null, { timeout: 30000 });
  await page.evaluate(() => {
    const canvas = window.bard.app.renderer.domElement;
    canvas.dispatchEvent(new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', bubbles: true }));
    const s = window.bard.stage;
    s.pose({ s: s.road.lengthM - 3 });
  });
  await page.waitForFunction(() => window.bard.stage.journey.phase === 'resting', null, { timeout: 60000 });
  // Task 291: the page opens once the camp line has been read (~14 s).
  await page.waitForFunction(() => window.bard.stage.hud.isPageOpen, null, { timeout: 60000 });
  await page.waitForTimeout(6000); // the page's rows stagger in
  if (SHOTS) await page.screenshot({ path: `camp-${name}.png` });
  const r = await page.evaluate(() => {
    const s = window.bard.stage;
    const cam = s.camera;
    const V = cam.position.constructor;
    const W = innerWidth, H = innerHeight;
    const toScreen = (v) => { v.project(cam); return [Math.round(((v.x + 1) / 2) * W), Math.round(((1 - v.y) / 2) * H)]; };
    const g = s.campfire.group.position, f = s.campfire.layout.fire;
    const fire = toScreen(new V(g.x + f.x, g.y + (f.y ?? 0) + 0.5, g.z + f.z));
    const b = new V(); s.bard.group.getWorldPosition(b); b.y += 0.9;
    const bard = toScreen(b);
    const box = s.hud.pageBox.getBoundingClientRect();
    const inside = ([x, y]) => x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
    return { fire, bard, page: [box.left, box.top, box.right, box.bottom].map(Math.round), fireUnder: inside(fire), bardUnder: inside(bard) };
  });
  const bad = r.fireUnder || r.bardUnder;
  if (bad) covered++;
  console.log(`${bad ? 'COVERED' : 'clear  '} ${name.padEnd(16)} fire=${r.fire} bard=${r.bard} page=${r.page}`);
  await ctx.close();
}
await browser.close();
console.log(covered ? `${covered} profile(s) with the page over the fire or the bard` : 'page clear of the fire and the bard on every profile');
process.exit(covered ? 1 : 0);
