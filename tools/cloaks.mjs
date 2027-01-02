// What the coins are for (M74, run 505): can a cloak be found, bought and seen?
//
// A save three fires old opens on the sign's "Choose a new cloak". Buys one there,
// tries one it can't afford, goes back by the purse and by the case, and
// comes back to the same cloak after a reload. The sixth fire holds one out again. A new player gets none of it.
// VIEWPORT=390x844 (default). SHOTS=1 writes cloak-<name>.png and one of each
// cloak on the road. About 40 s. Exits 1 on failure.
//
// Usage: npm run build && npx vite preview &  node tools/cloaks.mjs
import { launch, BASE_URL } from './browser.mjs';
const [VW, VH] = (process.env.VIEWPORT ?? '390x844').split('x').map(Number);
const SHOTS = process.env.SHOTS === '1';
const browser = await launch();
let failed = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) failed++; };
const open = async (save) => {
  const context = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  page.on('pageerror', (e) => check(false, `page error: ${e.message}`));
  if (save) await page.addInitScript((s) => { if (!localStorage.getItem('wb.journey.v1')) localStorage.setItem('wb.journey.v1', JSON.stringify(s)); }, save);
  await page.goto(BASE_URL);
  await ready(page);
  return page;
};
const ready = async (page) => {
  await page.waitForFunction(() => window.bard?.app.renderer.info.render.frame > 2, null, { timeout: 60000 });
  await page.waitForTimeout(1200);
};
const state = (page) => page.evaluate(() => {
  const s = window.bard.stage, h = s.hud;
  return { cloak: s.journey.cloakId, coins: s.journey.coins, open: h.isMenuOpen, menu: h.menu, shown: h.coinsValue.textContent,
    paint: s.bard.cloakMaterial.uniforms.uColor.value.getHexString(), hits: s.performance?.hits ?? 0 };
});
const rows = (page) => page.evaluate(() => [...document.querySelectorAll('[role="dialog"] [role="button"]')].filter((n) => n.offsetParent).map((n) => {
  const b = n.getBoundingClientRect();
  return { text: n.textContent, x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width, h: b.height, off: n.getAttribute('aria-disabled') === 'true',
    out: n.scrollWidth > n.clientWidth + 1 };
}));
const tapAt = async (page, { x, y }) => { await page.touchscreen.tap(x, y); await page.waitForTimeout(500); };
const press = async (page, text) => {
  for (let turn = 0; turn < 4; turn++) {
    const all = await rows(page);
    const at = all.find((r) => r.text.includes(text));
    if (at) return tapAt(page, at);
    await tapAt(page, all.find((r) => r.text.includes('Turn')));
  }
  throw new Error(`no "${text}" on the page`);
};
const spot = (page, find) => page.evaluate((f) => {
  const n = f === 'purse' ? window.bard.stage.hud.coinsTag : document.querySelector(f);
  const b = n?.getBoundingClientRect();
  return b && { x: b.x + b.width / 2, y: b.y + b.height / 2, h: b.height };
}, find);
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: `cloak-${name}.png` }); };
try {
  const day = new Date().toISOString().slice(0, 10);
  const page = await open({ v: 1, day, t: Date.now() - 6 * 3600e3, phase: 'walking', s: 0, f: 0.22, coins: 0, delight: 0, instrument: 'lute',
    unlocked: ['lute', 'reed-flute', 'hand-drum'], visited: [], tunes: [], metres: 1900, earned: 270, encounters: 4, campfires: 3, journal: [] });
  const a = await state(page);
  check(a.coins === 270 && a.shown === '270', `an old save's purse holds all it ever earned (${a.shown})`);
  const door = await spot(page, '[data-offer="cloak"]');
  check(!!door && door.h >= 48, 'the sign holds a cloak out, 48 px or more');
  await shot(page, 'sign');
  if (door) await tapAt(page, door);
  const b = await state(page);
  check(b.menu === 'cloaks' && b.hits === a.hits, 'it opens the cloaks, and is not a note');
  let list = await rows(page);
  check(list.every((r) => r.h >= 48 && r.w >= 48 && !r.out), 'every row is a whole thumb and holds its words');
  await shot(page, 'page');
  if (list.some((r) => r.text.includes('snow'))) {
    await press(page, 'First snow');
    const c = await state(page);
    check(c.open && c.cloak === 'rust' && c.coins === 270, 'one that costs too much stays there, and nothing is lost');
  }
  await press(page, 'River blue');
  const d = await state(page);
  check(!d.open && d.cloak === 'river' && d.coins === 70 && d.shown === '70' && d.paint !== b.paint, `a blue one is bought and worn (${d.shown} left, ${d.paint})`);
  await page.waitForTimeout(900);
  await shot(page, 'worn');
  await tapAt(page, await spot(page, 'purse'));
  check((await state(page)).menu === 'cloaks', 'the purse opens them again');
  await press(page, 'Rust red');
  const e = await state(page);
  check(e.cloak === 'rust' && e.coins === 70 && e.paint === b.paint, 'the old one is his, for nothing');
  // Nothing more happens to it: it goes, and the corner is the road's again (M111, run 542).
  const purse = () => page.evaluate(() => { const c = window.bard.stage.hud.coinsBox; return { up: Number(c.style.opacity) > 0, hidden: c.getAttribute('aria-hidden') === 'true' }; });
  check((await purse()).up, 'the purse is there just after');
  const corner = await spot(page, 'purse');
  await page.waitForFunction(() => window.bard.stage.hud.coinsBox.style.opacity === '0', null, { timeout: 30000 }).catch(() => {});
  const gone = await purse();
  check(!gone.up && gone.hidden, 'and goes when nothing changes');
  await page.waitForTimeout(1000);
  await shot(page, 'no-purse');
  await tapAt(page, corner);
  check(!(await state(page)).open, 'where it was, a tap is not a door');
  await tapAt(page, await spot(page, '[aria-label^="Instrument case"]'));
  await press(page, 'His cloak');
  await press(page, 'River blue');
  const f = await state(page);
  check(f.cloak === 'river' && f.coins === 70, 'so is the blue one, by way of the case');
  await page.reload();
  await ready(page);
  const g = await state(page);
  check(g.cloak === 'river' && g.coins === 70 && g.paint === f.paint, 'and he has it on tomorrow');
  if (SHOTS) {
    await page.evaluate(() => window.bard.stage.hud.putSignAway());
    for (const hour of [30, 330, 600]) {
      for (const id of ['rust', 'marigold', 'river', 'heather', 'rose', 'snow']) {
        await page.evaluate(([i, s]) => { const st = window.bard.stage; st.journey = { ...st.journey, coins: 999 }; st.wear(i); st.pose({ s }); }, [id, hour]);
        await page.waitForTimeout(700);
        await shot(page, `${hour}-${id}`);
      }
    }
  }
  // Held out again on the roads from the sixth and ninth fires (M240), what the purse now reaches, and that night as well.
  const later = (campfires, coins, cloaks) => open({ v: 1, day, t: Date.now() - 6 * 3600e3, phase: 'resting', s: 640, f: 0.9, coins, delight: 0, instrument: 'lute',
    unlocked: ['lute'], visited: [], tunes: [], metres: 640 * campfires, earned: 190 * campfires, encounters: 9, campfires, journal: [], cloaks });
  const held = (on) => on.evaluate(() => document.querySelector('[data-offer]')?.dataset.offer ?? null);
  const paints = (on) => on.evaluate(() => [...document.querySelectorAll('[data-offer] svg *')].map((n) => n.getAttribute('fill')).join());
  const sixth = await later(6, 300, ['river']);
  const night = await sixth.evaluate(() => window.bard.stage.journey.phase);
  if (night === 'resting') { await sixth.evaluate(() => window.bard.stage.walkOn()); await sixth.waitForTimeout(2500); }
  check((await held(sixth)) === 'cloak' && (await paints(sixth)).includes('8355a0'), 'the sixth fire holds out the heather one');
  await shot(sixth, 'sixth');
  const seventh = await later(7, 900, ['river']);
  check((await held(seventh)) === null, 'the seventh holds out none');
  const poor = await later(9, 100, ['river']);
  check((await held(poor)) === null, 'nor does the ninth to a purse that cannot pay');
  const fresh = await open(null);
  await fresh.evaluate(() => window.bard.stage.hud.setCoins(20));
  await tapAt(fresh, await spot(fresh, 'purse'));
  check(!(await state(fresh)).open, "a new player's purse is only a purse");
} finally {
  await browser.close();
}
if (failed) { console.error(`\n${failed} problem(s)`); process.exit(1); }
console.log('\nCoins buy a cloak, and it stays on.');
