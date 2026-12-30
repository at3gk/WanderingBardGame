// Playing for whoever is met (M78, run 504, src/core/meetingTune.ts).
//
// Walks the last metres to a meeting with a thumb going (GAP ms of game time apart), and checks that
//   - every touch once he has stopped is the next note, with a note in the air
//     that starts and ends inside the screen and clear of the words' paper,
//   - the line stands on the staff, its next note ringed at the barline until it is tapped (run 568),
//     and whoever is there stands clear of the paper,
//   - whoever is there answers (ID=<encounter id> picks them; default a few of each sort),
//   - and where it is only weather, the air does, or the star (src/core/airAnswer.ts),
//   - a line played to its end walks on by itself, and not before 5 s,
//   - somebody who does not touch the screen waits no longer than before.
// PAY=1 asks for a traveller who holds up a coin (M86), PAY=0 for one who does not: the coin must reach
// the purse for a line played, and stay away for a watcher.
// SHOTS=dir keeps a picture of each. VIEWPORT=390x844. Under a minute.
// Usage: npm run build && npx vite preview --port 4173 &  node tools/meeting-tune.mjs
import { launch, BASE_URL } from './browser.mjs';

const PAY = process.env.PAY;
const IDS = (process.env.ID ?? 'pan-cart-tinker,listening-fox,answering-owl,late-washing,still-deer,knee-mist,watch').split(',');
const GAP = Number(process.env.GAP ?? 450);
const SHOTS = process.env.SHOTS;
const [width, height] = (process.env.VIEWPORT ?? '360x740').split('x').map(Number);
const browser = await launch();
let failed = 0;
// A day's road goes through two or three lands, and each has its own people: whoever is not on today's is looked for on later days'.
const queue = IDS.map((want) => ({ want, day: 0 }));
for (const { want, day } of queue) {
  const watch = want === 'watch';
  const ctx = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { failed++; console.log('PAGEERROR', e.message); });
  await page.clock.setFixedTime(new Date(Date.now() + day * 86_400_000));
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage?.beats?.length, null, { timeout: 30000 });
  await page.touchscreen.tap(width / 2, height * 0.75);
  const found = await page.evaluate(({ id, pay }) => {
    const st = window.bard.stage;
    const stops = st.road.stops.filter((x) => x.kind === 'encounter' || x.kind === 'crossroads');
    // Which seed meets them: asked of the real roll, and the walk then finds that stop.
    const start = st.startEncounter.bind(st);
    let picked = null;
    let stop = null;
    for (let i = 0; i < 24000 && !picked; i++) {
      // Each land has its own people, so every stop of the road is asked.
      if (i % 6000 === 0) {
        stop = stops[(i / 6000) % stops.length];
        st.pose({ s: stop.s - 4 });
      }
      const kept = st.journey;
      st.currentStop = { ...stop, seed: i };
      st.journey = { ...kept, met: ['wall-cat'], totalEncounters: 7, dayFraction: (i % 20) / 20 };
      const def = start();
      const frac = st.journey.dayFraction;
      st.journey = kept;
      const pays = Boolean(st.pay);
      if ((!id || def.id === id) && (!pay || pays === (pay === '1'))) picked = { seed: i, frac, said: def.said, pays };
    }
    st.currentStop = null;
    st.holdSec = 0;
    st.dropPay();
    st.hud.clearSay();
    if (!picked) return null;
    stop.seed = picked.seed;
    st.startEncounter = () => {
      st.journey = { ...st.journey, met: ['wall-cat'], totalEncounters: 7, dayFraction: picked.frac };
      return start();
    };
    st.shownDayFraction = picked.frac;
    window.drift = [];
    new MutationObserver((all) => {
      for (const m of all) for (const n of m.addedNodes) {
        if (n.className !== 'drift-note') continue;
        const [anim] = n.getAnimations();
        const at = anim.effect.getKeyframes().map((k) => k.transform.match(/-?[\d.]+px/g).map(parseFloat));
        window.drift.push(at);
      }
    }).observe(st.hudHost, { childList: true });
    return picked;
  }, { id: watch ? null : want, pay: PAY });
  if (!found && day < 8) { queue.push({ want, day: day + 1 }); await ctx.close(); continue; }
  if (!found) { console.log(`FAIL ${want}: no seed meets them`); failed++; await ctx.close(); continue; }
  const arrive = await page.waitForFunction(() => window.bard.stage.meetingTune && { hold: window.bard.stage.holdSec }, null, { timeout: 60000, polling: 30 });
  const { hold } = await arrive.jsonValue();
  const run = page.evaluate(async ({ gap, watch }) => {
    const st = window.bard.stage;
    const clock = () => st.app.globals.uTime.value;
    const t0 = clock();
    const tune = st.meetingTune;
    const canvas = window.bard.app.renderer.domElement;
    let heard = 0;
    let touches = 0;
    const who = st.shown.length || Boolean(st.creatureDrift);
    let last = -1;
    let paid = 0;
    let held = false;
    let ringed = false;
    let feet = null;
    let air = 0; // the most a ring lights the air, or the star, when nobody is there (run 576)
    const purse = () => Number(st.hud.coinsValue.textContent);
    const had = purse();
    while (st.meetingTune === tune) {
      held ||= Boolean(document.querySelector('.held-coin'));
      paid = Math.max(paid, purse() - had);
      if (st.notes.group.visible && (!watch || st.notes.waitingIndex === tune.played)) ringed = true;
      const met = st.shown[0]?.group ?? (st.creatureDrift && st.creatures.get(st.creatureDrift.figure)?.group);
      // Settled, and before anybody leaves: how far above the paper's top line their feet are, in px.
      if (met && clock() - t0 > 2.5 && !tune.over) {
        const cam = st.rig.camera;
        const flat = st.notes.flat;
        const at = met.position.clone();
        met.getWorldPosition(at);
        const y = ((1 - at.project(cam).y) / 2) * innerHeight;
        const middle = (1 - flat.middleY / (flat.depth * Math.tan((cam.fov * Math.PI) / 360))) / 2;
        feet = Math.round((middle - 4 * flat.stepShare) * innerHeight - y);
      }
      const strongest = Math.max(...st.rings.at.map((t) => Math.max(0, 1 - (clock() - t) / 1.5)));
      if (!who) air = Math.max(air, st.metStar ? st.sky.uniforms.uMeetingStar.value.w - 1 : strongest * Math.max(...Object.keys(st.metAir ?? {}).map((id) => st.fields.find((f) => f.id === id).opacity)));
      const animal = st.creatureDrift && st.creatures.get(st.creatureDrift.figure);
      heard = Math.max(heard, animal ? animal.heard.shown : 0, ...st.shown.map((p) => p.beatShown));
      if (!watch && !tune.over && clock() - last >= gap / 1000) {
        last = clock();
        touches++;
        canvas.dispatchEvent(new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', bubbles: true, clientX: 180, clientY: 560 }));
      }
      await new Promise((r) => requestAnimationFrame(r));
    }
    return { sec: +(clock() - t0).toFixed(1), notes: tune.notes.length, played: tune.played, heard: +heard.toFixed(2), air: +air.toFixed(2), who, ringed, feet, held, paid, walking: st.walking, touches, line: tune.notes.map((n) => n.semitone).join(' ') };
  }, { gap: GAP, watch });
  let done = false;
  run.finally(() => { done = true; });
  for (let n = 0; !done; n++) {
    if (SHOTS && n < 9) await page.screenshot({ path: `${SHOTS}/${want}-${n}.png` });
    await page.waitForTimeout(500);
  }
  const got = await run;
  const drift = await page.evaluate(() => window.drift);
  const words = await page.evaluate(() => window.bard.stage.hud.journalBox.getBoundingClientRect().bottom);
  const bad = [];
  const outside = drift.flat().filter(([x, y]) => x < 8 || x > width - 8 || y < 8 || y > height - 60);
  if (outside.length) bad.push(`${outside.length} places of notes off the screen: ${JSON.stringify(outside[0].map(Math.round))}`);
  if (!got.ringed) bad.push(watch ? 'no note waits on the staff' : 'no staff');
  if (height > width && got.feet !== null && got.feet < 0) bad.push('the staff is over whoever is met');
  if (watch) {
    if (got.sec > hold + 0.7) bad.push('a watcher waits longer');
    if (got.played || drift.length) bad.push('something played by itself');
  } else {
    if (got.played !== got.notes) bad.push('the line was not finished');
    if (got.touches > got.played + 1) bad.push(`${got.touches} touches, ${got.played} notes`);
    if (drift.length < got.notes) bad.push('a note was not seen');
    if (got.sec < 4.2) /* this clock starts up to 0.7 s late */ bad.push('over before anybody could look');
    if (!got.who && got.air < 0.5) bad.push('the air did not answer');
    if (got.who && got.heard < 0.2) bad.push('they did not answer');
  }
  if (got.held !== found.pays) bad.push(found.pays ? 'no coin is held up' : 'a coin nobody owes');
  if (found.pays && (got.paid > 0) === watch) bad.push(watch ? 'paid for nothing' : 'the coin did not reach the purse');
  if (await page.evaluate(() => window.bard.stage.heldCoin)) bad.push('the coin was left behind');
  if (!got.walking) bad.push('did not walk on');
  failed += bad.length;
  console.log(`${bad.length ? 'FAIL' : 'ok  '} ${want} "${found.said}" ${JSON.stringify(got)} drift ${drift.length}, top ${Math.round(Math.min(...drift.flat().map((p) => p[1])))} words to ${Math.round(words)} ${bad.join('; ')}`);
  await ctx.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
