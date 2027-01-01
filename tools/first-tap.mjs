// Pillar 1 check (task 259): how long from navigation to the first tap the
// road actually credits? Not "the canvas exists" — the first tap that lands
// as a hit on the walk's tune, read from game state.
//
// Usage: npm run build && npx vite preview &  node tools/first-tap.mjs
// MARKS=1 also prints the boot marks (task 261, src/core/bootMarks.ts):
// each step of main.ts / RoadStage's constructor / the first frame, with
// the milliseconds since the step before it.
//
// A page-side loop taps the canvas every 40 ms from the instant
// `window.bard` appears and records three moments (all ms since navigation
// start, performance.now()), plus the bundle's arrival from resource timing:
//   paint — the first thing on screen: the hat in index.html (run 534), 1 s at most
//   js    — the first script finished downloading (src/late.ts comes after the road, and is not counted in kB)
//   boot  — main.ts finished: world generated, stage built, loop started
//           (the walk's tune starts here too: `tune` is recorded, = boot)
//   frame — two animation frames after boot: the first frame on screen
//   hit   — performance.hits first goes above zero
// `hit − frame` is mostly the wait for the tune's first note to reach the
// line, which is the game's own pacing, not load time. Exits 1 if any first
// visit is over 5 s.
//
// `links` counts the shader programs linked before that first hit. Each costs
// a phone tens of ms, so there is a budget (LINKS_OK): over it, look for a
// material with its own program that could share one (createPainterlyMaterial).
// QUICK=1 plays only the phone held upright (15 s), for comparing builds.
// What is not needed for the first note is built after it (render/lateStart.ts).
// TIER=low|medium|high picks the quality tier; headless gets low by itself.
//
// Profiles: unthrottled, and a throttled phone (1.6 Mbps / 150 ms RTT,
// CPU 4×). Each as a first visit (fresh context: cold cache, no service
// worker) and a return visit (same context reloaded once the worker is
// ready). Headless SwiftShader says nothing about real frame rate on a
// phone GPU; read these as load and boot cost, not as smoothness.
import { launch, BASE_URL } from './browser.mjs';

const VIEWPORTS = [
  { width: 360, height: 740 },
  { width: 664, height: 390 },
];
const PROFILES = [
  { name: 'unthrottled', net: null, cpu: 1 },
  {
    name: 'phone',
    net: { latency: 150, downloadThroughput: (1.6e6 / 8) | 0, uploadThroughput: (0.75e6 / 8) | 0 },
    cpu: 4,
  },
];

const TIER = process.env.TIER ?? null;
/** Run 478 measured 12 on low and 15 to 17 on medium, down from 13 and 21. */
const LINKS_OK = TIER === 'medium' || TIER === 'high' ? 18 : 14;

const TAPPER = () => {
  const marks = { boot: null, frame: null, tune: null, hit: null };
  window.__firstTap = marks;
  const gl = WebGL2RenderingContext.prototype;
  const link = gl.linkProgram;
  marks.links = 0;
  gl.linkProgram = function (program) {
    marks.links += 1;
    return link.call(this, program);
  };
  const tick = () => {
    const bard = window.bard;
    if (bard) {
      if (marks.boot === null) {
        marks.boot = performance.now();
        requestAnimationFrame(() => requestAnimationFrame(() => (marks.frame = performance.now())));
      }
      const perf = bard.stage?.performance;
      if (perf && marks.tune === null) marks.tune = performance.now();
      const canvas = bard.app?.renderer?.domElement;
      canvas?.dispatchEvent(
        new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', bubbles: true }),
      );
      // Read now, not on the next tick: a tick can be a whole slow frame away.
      if (perf && perf.hits > 0) {
        marks.hit = performance.now();
        return;
      }
    }
    setTimeout(tick, 40);
  };
  setTimeout(tick, 0);
};

async function throttle(page, profile) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: profile.net?.latency ?? 0,
    downloadThroughput: profile.net?.downloadThroughput ?? -1,
    uploadThroughput: profile.net?.uploadThroughput ?? -1,
  });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: profile.cpu });
}

async function measure(page) {
  await page.waitForFunction(() => window.__firstTap?.hit !== null, null, { timeout: 60000 });
  return page.evaluate(() => {
    // The breakdown: when the bundle finished arriving, and when the first
    // frame after boot was presented. boot − js is parse + world
    // generation + stage construction (main.ts runs as a module, so it
    // starts as soon as the bundle is in).
    const js = performance
      .getEntriesByType('resource')
      .filter((e) => /\/index-[^/]*\.js$/.test(e.name))
      .reduce((max, e) => Math.max(max, e.responseEnd), 0);
    const kb = performance
      .getEntriesByType('resource')
      .reduce((sum, e) => sum + (e.transferSize || 0), performance.getEntriesByType('navigation')[0]?.transferSize || 0);
    // Task 261: the game's own boot marks (src/core/bootMarks.ts), each
    // with the gap since the previous one, so the boot can be split by owner.
    const boot = performance
      .getEntriesByType('mark')
      .filter((m) => m.name.startsWith('boot:'))
      .sort((a, b) => a.startTime - b.startTime)
      .map((m, i, all) => [m.name.slice(5), Math.round(m.startTime), Math.round(m.startTime - (i ? all[i - 1].startTime : 0))]);
    // App.linkEarly's programs are used again by the real materials. One used
    // once was linked for nothing, and its twin after it (run 506).
    const wasted = window.bard.app.renderer.info.programs
      .filter((p) => /DETAIL_SLOPE_RANGE/.test(p.cacheKey) && !/PAINTERLY_WATER|USE_FADE/.test(p.cacheKey))
      .filter((p) => p.usedTimes < 2).length;
    const paint = performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null;
    // Half of the first picture is ground, and it lay bare for its first seconds (run 637).
    const bare = window.bard.app.globals.uDetailGround.value !== 1;
    return { ...window.__firstTap, paint, wasted, bare, js, kb: Math.round(kb / 1024), marks: boot };
  });
}

const browser = await launch(['--autoplay-policy=no-user-gesture-required']);
const rows = [];
for (const viewport of VIEWPORTS.slice(0, process.env.QUICK ? 1 : 2)) {
  for (const profile of PROFILES.slice(process.env.QUICK ? 1 : 0)) {
    const context = await browser.newContext({ viewport, hasTouch: true });
    if (TIER) await context.addInitScript((t) => localStorage.setItem('wb.quality.v1', t), TIER);
    await context.addInitScript(TAPPER);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await throttle(page, profile);
    await page.goto(BASE_URL, { waitUntil: 'commit' });
    const cold = await measure(page);
    await page.evaluate(() => navigator.serviceWorker?.ready);
    const sw = await page.evaluate(() => !!navigator.serviceWorker?.controller || 'pending');
    // A fresh page in the same context: the worker now controls the scope.
    await page.close();
    const page2 = await context.newPage();
    await throttle(page2, profile);
    await page2.goto(BASE_URL, { waitUntil: 'commit' });
    const warm = await measure(page2);
    const warmControlled = await page2.evaluate(() => !!navigator.serviceWorker?.controller);
    rows.push({ viewport: `${viewport.width}x${viewport.height}`, profile: profile.name, cold, warm, warmControlled, sw, errors });
    await context.close();
  }
}
await browser.close();

const f = (n) => (n === null ? '—' : `${(n / 1000).toFixed(2)}s`);
console.log('viewport  profile      visit  kB    paint   js      boot    frame   hit     links');
let over = false;
let many = false;
let wasted = false;
let blank = false;
let bare = false;
for (const r of rows) {
  for (const [visit, m] of [['first', r.cold], ['return', r.warm]]) {
    console.log(`${r.viewport.padEnd(9)} ${r.profile.padEnd(12)} ${visit.padEnd(6)} ${String(m.kb).padEnd(5)} ${f(m.paint).padEnd(7)} ${f(m.js).padEnd(7)} ${f(m.boot).padEnd(7)} ${f(m.frame).padEnd(7)} ${f(m.hit).padEnd(7)} ${m.links}`);
    if (m.links > LINKS_OK) many = true;
    if (m.paint === null || m.paint > 1000) blank = true;
    if (m.wasted) wasted = true;
    if (m.bare) bare = true;
    if (visit === 'first' && m.hit > 5000) over = true;
  }
  if (process.env.MARKS) {
    for (const [visit, m] of [['first', r.cold], ['return', r.warm]]) {
      console.log(`  ${r.viewport} ${r.profile} ${visit} boot marks (name @ms +gap):`);
      console.log('    ' + (m.marks ?? []).map(([n, at, took]) => `${n} @${at} +${took}`).join(' | '));
    }
  }
  if (!r.warmControlled) console.log(`  (return visit not served by the worker: ${r.sw})`);
  if (r.errors.length) console.log(`  page errors: ${r.errors.join(' | ')}`);
}
console.log(over ? 'OVER 5 s on a first visit — queue a fix with the breakdown.' : 'Every first visit credited a tap inside 5 s.');
if (many) console.log(`More than ${LINKS_OK} shader programs before the first note: see the header.`);
if (wasted) console.log('A painted program has one user: App.linkEarly made one nothing matches, or a lone mesh asks for its own (run 637).');
if (blank) console.log('Nothing on screen for the first second: see #opening in index.html.');
if (bare) console.log('The ground has no grain yet at the first note: see App.grainGround.');
process.exitCode = over || many || wasted || bare || blank ? 1 : 0;
