// Interruptions lose nothing (ROADMAP M6): leave the game in the middle of a
// tune, come back, and check that nothing went by, sounded or was forgotten.
//
// Usage: npm run build && npx vite preview &  node tools/interrupt.mjs
// VIEWPORT=390x844 (default). SHOTS=1 writes int-<name>.png.
//
// Headless Chromium never hides a page, so this fakes `document.hidden` and
// stops the frame loop, which is what a real phone does. android-smoke.mjs
// does it for real, on an emulator. Exits 1 if any check fails.
import { launch, BASE_URL } from './browser.mjs';

const [VW, VH] = (process.env.VIEWPORT ?? '390x844').split('x').map(Number);
const browser = await launch();
const failures = [];
const check = (ok, what) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`);
  if (!ok) failures.push(what);
};
try {
  const context = await browser.newContext({
    viewport: { width: VW, height: VH }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
  });
  const page = await context.newPage();
  page.on('pageerror', (e) => check(false, `page error: ${e.message}`));
  // `__skip` moves the wall clock, to be away for hours or over midnight.
  await page.addInitScript(() => {
    const real = Date.now;
    const RealDate = Date;
    const skip = () => Number(sessionStorage.getItem('skip') ?? 0);
    globalThis.Date = class extends RealDate {
      constructor(...a) { super(...(a.length ? a : [real() + skip()])); }
      static now() { return real() + skip(); }
    };
    let hidden = false;
    Object.defineProperty(document, 'hidden', { get: () => hidden });
    window.__hide = (h) => {
      if (h) window.bard.app.stop();
      hidden = h;
      document.dispatchEvent(new Event('visibilitychange'));
      if (!h) window.bard.app.start();
    };
    window.__skip = (ms) => sessionStorage.setItem('skip', String(skip() + ms));
  });
  const open = async () => {
    await page.goto(BASE_URL);
    await page.waitForFunction(() => window.bard?.app.renderer.info.render.frame > 2, null, { timeout: 60000 });
  };
  const read = () => page.evaluate(() => {
    const st = window.bard.stage;
    return {
      mode: st.tuneMode, hits: st.performance?.hits, misses: st.performance?.misses, s: st.journey.s,
      at: st.tuneNowMs(), held: st.wait.heldMs, ringing: st.notes.ring.visible, ctx: st.ctx?.state,
      audio: st.ctx?.currentTime, wall: performance.now(), audible: Number.isFinite(st.tuneAnchorSec),
      saved: JSON.parse(localStorage.getItem('wb.journey.v1') ?? '{}'), idle: localStorage.getItem('wb.idle.v1'),
      day: st.journey.dayKey, line: st.hud.journalLine.textContent,
    };
  });
  const shot = async (name) => { if (process.env.SHOTS === '1') await page.screenshot({ path: `int-${name}.png` }); };
  const tap = () => page.touchscreen.tap(VW * 0.7, VH * 0.45);
  const wait = (ms) => page.waitForTimeout(ms);
  const play = async (ms) => {
    for (const end = Date.now() + ms; Date.now() < end; ) { await tap(); await wait(250); }
  };
  /** Until the next note stands ringing at the barline, tapped by nobody. */
  const ringing = async () => {
    let r;
    for (let i = 0; i < 40; i++) { r = await read(); if (r.ringing) return r; await wait(250); }
    return r;
  };
  const awayAndBack = async (label) => {
    const before = await read();
    // Behind a long frame, as on a slow phone: the clock is ahead of the staff.
    await page.evaluate(() => {
      for (const end = performance.now() + 900; performance.now() < end; );
      window.__hide(true);
    });
    await wait(400);
    const gone = await read();
    check(gone.ctx === 'suspended', `${label}: silent while away (${gone.ctx})`);
    check(Math.abs(gone.saved.s - gone.s) < 0.2 && !!gone.idle, `${label}: saved on the way out`);
    await wait(1500);
    await page.evaluate(() => window.__hide(false));
    const back = await ringing();
    check(back.mode === before.mode, `${label}: the same tune (${back.mode})`);
    check(back.misses <= gone.misses, `${label}: no note went by (${gone.misses} -> ${back.misses})`);
    check(back.ringing, `${label}: the next note waits`);
    check(back.idle === null, `${label}: no absence left to pay out`);
    await wait(1500);
    await shot(label.replaceAll(' ', '-'));
    await tap();
    await wait(500);
    const on = await read();
    check(on.hits === back.hits + 1, `${label}: one tap goes on (${back.hits} -> ${on.hits})`);
    check(on.ctx === 'running' && on.audible, `${label}: with sound`);
  };

  await open();
  await play(4000);
  await awayAndBack('walk');

  // Sound taken away while the game stays on screen, and refused for a while.
  await play(2000);
  await page.evaluate(async () => {
    const { ctx } = window.bard.stage;
    window.__resume = ctx.resume;
    ctx.resume = () => Promise.reject(new Error('in a call'));
    await ctx.suspend();
  });
  const mute = await read();
  await play(3000);
  const during = await read();
  check(during.at > mute.at + 1000 && during.hits > mute.hits, `a call: the tune goes on in silence (${Math.round(during.at - mute.at)} ms)`);
  await page.evaluate(() => { delete window.bard.stage.ctx.resume; });
  await play(1500);
  const after = await read();
  check(after.ctx === 'running' && after.audible, 'a call: and sound comes back');

  await play(1000);
  await page.evaluate(() => window.bard.hush());
  const hushed = await ringing();
  check(hushed.ctx === 'suspended' && hushed.ringing, 'headphones out: silent, and the note waits');
  await tap();
  await wait(500);
  const unhushed = await read();
  check(unhushed.ctx === 'running' && unhushed.hits === hushed.hits + 1, 'headphones out: a tap plays on');

  // The back button.
  const back = () => page.evaluate(() => window.bard.back());
  check((await back()) === false, 'back: nothing open, so the app may leave');
  await page.evaluate(() => window.bard.stage.openFreePlay());
  check((await back()) === true, 'back: closes the staff');
  await page.evaluate(() => window.bard.stage.hud.showSheet({ title: 'x' }));
  check((await back()) === true && (await back()) === false, 'back: closes a sheet, once');

  // A busk, and the tune at the fire.
  for (const [label, go] of [['busk', () => window.bard.stage.setPhase('busking')],
    ['fire', () => { const st = window.bard.stage; st.setPhase('walking'); st.setPhase('resting'); st.pinSong('ode-to-joy'); st.startRehearsal(); }]]) {
    await page.evaluate(go);
    await play(2000);
    await awayAndBack(label);
  }

  // Killed on the far side of midnight UTC: the walk is still there.
  await page.evaluate(() => {
    localStorage.clear();
    window.bard.stage.restoring = true;
    const now = new Date();
    window.__skip(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1) - now.getTime() - 60_000);
  });
  await open();
  await play(6000);
  await page.evaluate(() => window.__hide(true));
  const eve = await read();
  await page.evaluate(() => { window.bard.stage.restoring = true; window.__skip(20 * 60_000); });
  await open();
  const next = await read();
  check(next.day === eve.day && Math.abs(next.s - eve.s) < 0.2, `killed over midnight: ${eve.day} ${eve.s.toFixed(1)} m -> ${next.day} ${next.s.toFixed(1)} m`);

  // Left open overnight: a new road, and the welcome that goes with it.
  await page.evaluate(() => { window.__hide(true); window.__skip(9 * 3_600_000); });
  await Promise.all([page.waitForNavigation({ timeout: 20000 }), page.evaluate(() => window.__hide(false))]);
  await page.waitForFunction(() => window.bard?.app.renderer.info.render.frame > 2, null, { timeout: 60000 });
  const morning = await read();
  check(morning.day > eve.day && morning.s < 50, `left overnight: the new day's road (${morning.day})`);
  check(morning.saved.day !== undefined && (await page.evaluate(() => window.bard.stage.journey.journal.some((e) => e.kind === 'idle'))), 'left overnight: and a welcome');

  // The phone took the picture memory back while the game was away.
  const lost = await page.evaluate(async () => {
    const gl = window.bard.app.renderer.getContext().getExtension('WEBGL_lose_context');
    gl.loseContext();
    await new Promise((r) => setTimeout(r, 500));
    gl.restoreContext();
    return true;
  });
  await wait(4000);
  await page.waitForFunction(() => window.bard?.app.renderer.info.render.frame > 2, null, { timeout: 60000 });
  await shot('context');
  check(lost, 'picture memory lost and restored (look at int-context.png)');
} finally {
  await browser.close();
}
console.log(failures.length ? `FAIL: ${failures.length}` : 'PASS');
process.exitCode = failures.length ? 1 : 0;
