// Does a tune's picture stand beside its name? (M128, run 557) Says each tune's name on the
// walk, and the busk's own, at three screens; then turns the phone with one up.
//
// Fails if the picture is not the tune's own, is under 32 px, or lies outside the paper; if
// the card runs off the screen or over the purse or the marks; or if the next plain line keeps the
// picture. SHOTS=dir writes <w>x<h>-<tune>.png for the longest name, and the busk.
// About 25 s. TEXT=1.5 works. Needs `vite preview` on 4173.
import { launch, BASE_URL } from './browser.mjs';

const SHOTS = process.env.SHOTS;
const browser = await launch();
let failed = false;
const measure = () => {
  const { hud } = window.bard.stage;
  const box = (n) => { const r = n.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
  const hits = (a, b) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
  const scrap = hud.journalLine.querySelector('[data-tunes]');
  const slip = box(hud.lineSlip);
  const pic = scrap && box(scrap);
  const range = document.createRange();
  range.selectNodeContents(hud.journalLine.lastChild);
  const words = box(range);
  const over = ['coinsBox', 'songBox', 'soundBox'].filter((k) => hud[k].style.opacity !== '0' && hits(slip, box(hud[k])));
  return {
    tune: scrap?.dataset.tunes ?? null,
    said: hud.journalLine.textContent,
    size: scrap ? scrap.firstChild.getBoundingClientRect().width : 0,
    inside: Boolean(pic) && pic.l >= slip.l && pic.r <= words.l && pic.t >= slip.t && pic.b <= slip.b && words.r <= slip.r && words.t >= slip.t && words.b <= slip.b,
    onScreen: slip.l >= 0 && slip.t >= 0 && slip.r <= innerWidth,
    slip, over,
  };
};

async function look(screen) {
  const [width, height] = screen.split('x').map(Number);
  const check = (ok, what) => {
    if (!ok) failed = true;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${screen} ${what}`);
  };
  const page = await (await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true })).newPage();
  page.on('pageerror', (e) => check(false, `page error: ${e.message}`));
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage, null, { timeout: 60000 });
  const tunes = await page.evaluate(() => window.bard.stage.hud.songEntries.map(({ id, name }) => ({ id, name })));
  const bad = [];
  for (const { id, name } of tunes) {
    const got = await page.evaluate(([id, name, src]) => {
      window.bard.stage.hud.sayTune(id, name, 60);
      return new Function(`return (${src})()`)();
    }, [id, name, measure.toString()]);
    if (got.tune !== id || got.said !== name || got.size < 32 || !got.inside || !got.onScreen || got.over.length) bad.push(got);
  }
  check(tunes.length > 3 && bad.length === 0, `${tunes.length} names, each with its picture ${bad.length ? JSON.stringify(bad) : ''}`);
  const longest = tunes.reduce((a, b) => (b.name.length > a.name.length ? b : a));
  await page.evaluate(({ id, name }) => window.bard.stage.hud.sayTune(id, name, 60), longest);
  await page.waitForTimeout(1200);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${screen}-${longest.id}.png` });
  await page.setViewportSize({ width: height, height: width });
  await page.waitForTimeout(600);
  const turned = await page.evaluate(measure);
  check(turned.inside && turned.onScreen, `turned with it up: ${JSON.stringify(turned.slip, (_, v) => (typeof v === 'number' ? Math.round(v) : v))}`);
  await page.setViewportSize({ width, height });
  await page.evaluate(() => window.bard.stage.hud.say('A plain line.', 1));
  check(await page.evaluate(() => !window.bard.stage.hud.journalLine.querySelector('[data-tunes]')), 'a plain line has none');
  // The busk itself says its own.
  await page.evaluate(() => {
    const st = window.bard.stage;
    st.pose({ s: st.road.stops.find((x) => x.kind === 'busk').s - 0.5 });
    st.setPhase('busking');
  });
  await page.waitForTimeout(2500);
  const busk = await page.evaluate(measure);
  check(busk.tune === (await page.evaluate(() => window.bard.stage.playingId)) && busk.inside, `the busk: ${busk.said} [${busk.tune}], ${Math.round(busk.size)} px`);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${screen}-busk.png` });
  await page.close();
}

await Promise.all((process.env.VIEWPORT ?? '360x740,390x844,844x390').split(',').map(look));
await browser.close();
console.log(failed ? 'FAIL' : 'PASS');
process.exit(failed ? 1 : 0);
