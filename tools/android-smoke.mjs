// android-smoke: does the APK open, draw, take a tap, sit out interruptions and
// keep its save?
//
// Runs against a booted emulator (or a phone on USB) with `adb` on the path:
//
//     node tools/android-smoke.mjs path/to/app-debug.apk
//
// Exit 1: the app failed. Exit 75: something failed after the emulator's own Android stopped
// answering, so android.yml asks once more on the same, by now settled, emulator.
//
// A file with "release" in its name is checked as the shop's build (emulator only).
//
// Aeroplane mode goes on before the first launch, because the app has to work
// offline from the start. The page is read through the debug build's WebView
// devtools socket, so this checks the installed app and not a browser copy.
// The screenshot of the walk is printed to the log as base64 JPEG between
// SHOT-BEGIN and SHOT-END, for runs that can read logs but not artifacts.
//
// An emulator draws in software: this says nothing about speed, heat, sound
// or feel on a real phone.

import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const APK = process.argv[2];
// The release build (run 462) is the same app without the ".debug", and is as closed as
// it will be on a phone: its page can be read here only because an emulator's own
// Android is a developer build, where every web view may be debugged.
const RELEASE = /release/.test(APK ?? '');
const PKG = `io.github.at3gk.wanderingbard${RELEASE ? '' : '.debug'}`;
const ACTIVITY = `${PKG}/io.github.at3gk.wanderingbard.MainActivity`;
const PORT = 9333;
const SAVE_KEY = 'wb.journey.v1';

if (!APK) {
  console.error('usage: node tools/android-smoke.mjs <apk>');
  process.exit(2);
}

const adb = (...args) => execFileSync('adb', args, { maxBuffer: 64e6, timeout: 120_000 });
const shell = (cmd) => adb('shell', cmd).toString().trim();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function until(what, ms, probe) {
  const end = Date.now() + ms;
  let last;
  while (Date.now() < end) {
    try {
      const got = await probe();
      if (got) return got;
    } catch (error) {
      if (error.final) throw error;
      last = error;
    }
    await sleep(500);
  }
  throw new Error(`timed out waiting for ${what}${last ? `: ${last.message}` : ''}`);
}

const problems = [];
// Android's own system process stopped answering: whatever failed after that says nothing
// about the app (run 512). `launch` clears the log, so it is noted when a connection drops.
let phoneStuck = false;
function check(ok, what) {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`);
  if (!ok) problems.push(what);
}

/** What the phone's own log says about the app going away. */
function deathNotes() {
  const lines = adb('logcat', '-d', '-v', 'time').toString().split('\n');
  const telling = /ANR in|Reason:|Input dispatching|FATAL|AndroidRuntime|Fatal signal|am_kill|am_proc_died|am_crash|Killing \d+|Force stopping|has died|renderer.*(gone|crash)|lowmemorykiller|chromium.*(FATAL|ERROR)/i;
  phoneStuck ||= lines.some((l) => /ActivityManager.*ANR in system\b/.test(l));
  const told = lines.filter((l) => telling.test(l) && !l.includes('org.chromium.net')).slice(-25).join('\n');
  // Killed "after error" is an app that stopped answering (run 510): Android's reason, and what it was doing.
  const stuck = shell(`dumpsys activity lastanr | grep -v '^ *$' | head -25; su 0 sh -c 'f=$(ls -t /data/anr/anr_* | head -1); ls -l /data/anr | tail -3; grep -m1 -A30 "^.main. prio" $f' 2>&1 || true`);
  return `${told}\n${stuck}`;
}

/**
 * Start the app and return a way to evaluate JavaScript in its page. A dropped
 * devtools connection throws and says whether the app died with it: a crash on
 * opening must never read as a hiccup of the test.
 *
 * While the game is still opening, a connection that drops under a living app
 * is looked into once (run 433): connect again, and the page must be the very
 * one that was there, older than the drop, and go on to draw the road. A page
 * that reloaded or a second drop still fails.
 */
async function launch() {
  adb('logcat', '-c');
  shell(`am start -W -n ${ACTIVITY}`);
  const pid = await until('the app process', 30_000, () => shell(`pidof ${PKG} || true`));
  try {
    return await connect(pid);
  } catch (error) {
    if (!error.alive) throw error;
    const app = await connect(pid);
    const age = await app.run('performance.now()');
    const since = Date.now() - error.at;
    if (age < since) throw new Error(`${error.message}\nand the page started again (${Math.round(age)} ms old, ${since} ms after the drop)`);
    console.log(`note the debugger dropped while opening; same app, same page (${Math.round(age)} ms old, ${since} ms after the drop)`);
    return app;
  }
}

async function connect(pid) {
  const target = await until('the web view', 60_000, async () => {
    adb('forward', `tcp:${PORT}`, `localabstract:webview_devtools_remote_${pid}`);
    const list = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
    return list.find((t) => t.type === 'page');
  });
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = () => reject(new Error('devtools socket refused'));
  });
  let id = 0;
  let closing = false;
  let lost = null;
  const waiting = new Map();
  socket.onclose = () => {
    if (closing) return;
    const now = shell(`pidof ${PKG} || true`);
    const fate = now === pid ? 'is still running' : `died (was ${pid}, now ${now || 'nothing'})`;
    lost = Object.assign(new Error(`devtools connection dropped; the app ${fate}\n${deathNotes()}`), { alive: now === pid, at: Date.now() });
    for (const { reject } of waiting.values()) reject(lost);
    waiting.clear();
  };
  socket.onmessage = (event) => {
    const message = JSON.parse(event.data);
    if (message.method === 'Runtime.exceptionThrown') {
      const d = message.params.exceptionDetails;
      check(false, `uncaught: ${d.exception?.description ?? d.text}`);
    }
    waiting.get(message.id)?.resolve(message);
    waiting.delete(message.id);
  };
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      if (lost) return reject(lost);
      const mine = ++id;
      // A page that reloads never answers what the old one was asked.
      const late = setTimeout(() => {
        waiting.delete(mine);
        reject(new Error(`no answer in 30 s to ${JSON.stringify(params).slice(0, 120)}`));
      }, 30_000);
      const done = (settle) => (value) => {
        clearTimeout(late);
        settle(value);
      };
      waiting.set(mine, { resolve: done(resolve), reject: done(reject) });
      socket.send(JSON.stringify({ id: mine, method, params }));
    });
  await send('Runtime.enable');
  /** `touched`: as if from a tap, which is what a file picker asks for. */
  const run = async (expression, touched = false) => {
    const { result, error } = await send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
      userGesture: touched,
    });
    if (error) throw new Error(error.message);
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description);
    return result.result.value;
  };
  // The first rendered frame, not only a constructed game.
  await until('the road', 180_000, () => {
    if (lost) throw Object.assign(lost, { final: true });
    return run('window.bard?.app.renderer.info.render.frame > 2');
  });
  return {
    run,
    close: () => {
      closing = true;
      socket.close();
    },
  };
}

/** What is on the glass, bars and all, scaled down by the page itself. */
async function shot(run, file) {
  const png = adb('exec-out', 'screencap', '-p').toString('base64');
  const jpeg = await run(`(async () => {
    const img = new Image();
    img.src = 'data:image/png;base64,${png}';
    await img.decode();
    const c = document.createElement('canvas');
    c.width = 390;
    c.height = Math.round((390 * img.height) / img.width);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.7).split(',')[1];
  })()`);
  writeFileSync(file, Buffer.from(jpeg, 'base64'));
  return jpeg;
}

/**
 * A freshly booted emulator spends its first minutes updating itself. The app opened into
 * that took 5 to 10 s to leave the screen, against 3 s later on (run 512). So wait for a quiet phone, and say how long it took.
 */
async function settle() {
  const read = () => shell('head -1 /proc/stat').split(/\s+/).slice(1).map(Number);
  const began = Date.now();
  let quiet = 0;
  let busy = 1;
  let was = read();
  while (quiet < 3 && Date.now() - began < 120_000) {
    await sleep(3000);
    const now = read();
    const spent = now.map((n, i) => n - was[i]);
    was = now;
    busy = 1 - (spent[3] + spent[4]) / spent.slice(0, 8).reduce((a, b) => a + b, 0);
    quiet = busy < 0.3 ? quiet + 1 : 0;
  }
  console.log(`the phone was ${quiet < 3 ? 'still busy' : 'quiet'} after ${Math.round((Date.now() - began) / 1000)} s (${Math.round(busy * 100)}% busy)`);
}

/**
 * Android ends an app that leaves a touch unanswered for 5 s. An emulator drawing this
 * road in software on two cores comes near that by itself, and in runs 510 to 512 it
 * was past it five times, once in Android's own process. This is Android's own setting
 * for a slow device. It is read as the system starts, so the system starts again. Never
 * on a real phone: there 5 s is a fault to hear about.
 */
async function patience() {
  if (shell('getprop ro.kernel.qemu; getprop ro.boot.qemu').split(/\s+/)[0] !== '1') return;
  if (shell('getprop ro.hw_timeout_multiplier') === '') {
    shell('su 0 setprop ro.hw_timeout_multiplier 6');
    shell('su 0 setprop sys.boot_completed 0');
    shell('su 0 stop');
    await sleep(2000);
    shell('su 0 start');
    await until('Android to start again', 180_000, () => shell('getprop sys.boot_completed') === '1' && /package:/.test(shell('pm path android')));
    shell('input keyevent 82');
  }
  console.log(`Android waits ${shell('getprop ro.hw_timeout_multiplier') || 1} times as long as on a phone`);
}

await patience();
adb('install', '-r', APK);
shell(`pm clear ${PKG}`); // a second go at the check (exit 75, below) is a first launch too
await settle();
const dump = shell(`dumpsys package ${PKG}`);
check(!dump.includes('android.permission.INTERNET'), 'the app does not ask for the internet');
console.log(dump.match(/versionCode=.*|versionName=.*/g)?.join(' '));
check(/\bDEBUGGABLE\b/.test(dump) !== RELEASE, RELEASE ? 'the release build is closed to debuggers' : 'this is the test build');
shell('settings put secure immersive_mode_confirmations confirmed');
// "Bluetooth keeps stopping" is the emulator's own trouble, and its box lay over the game and
// took the taps (run 532). If the game itself dies, the connection to its page says so.
shell('settings put global hide_error_dialogs 1');
// Android's own windows move at once, which spares the emulator; the game's setting is as sold.
shell('settings put global window_animation_scale 0; settings put global transition_animation_scale 0; settings put global animator_duration_scale 1');
shell('cmd connectivity airplane-mode enable');

// A first launch is the one a new player gets, so it is worth repeating:
// COLD_STARTS=6 opens a freshly wiped app that many times.
const coldStarts = Number(process.env.COLD_STARTS ?? 1);
for (let i = 1; i < coldStarts; i++) {
  const began = Date.now();
  try {
    (await launch()).close();
    check(true, `first launch ${i} (${Math.round((Date.now() - began) / 1000)} s)`);
  } catch (error) {
    check(false, `first launch ${i}: ${error.message}`);
  }
  shell(`pm clear ${PKG}`);
}

let app = await launch();
const page = await app.run(`(async () => ({
  url: location.href,
  webview: navigator.userAgent.match(/Chrome\\/(\\d+)/)?.[1],
  size: innerWidth + 'x' + innerHeight,
  screen: screen.width + 'x' + screen.height,
  shelf: typeof window.BardShelf?.load,
  workers: (await navigator.serviceWorker?.getRegistrations?.() ?? []).length,
}))()`);
console.log(JSON.stringify(page));
check(page.shelf === 'function', 'the app has its own storage for saves');
check(page.workers === 0, 'no service worker in the app');
// Before version 140 a web view reports camera cutouts wrongly, so Capacitor
// keeps the page below them and a plum band shows there. Phones update their
// web view through the store; an emulator image keeps the one it came with.
const [pageW, pageH] = page.size.split('x').map(Number);
const [screenW, screenH] = page.screen.split('x').map(Number);
const band = Number(page.webview) >= 140 ? 0 : 60;
check(
  pageW === screenW && screenH - pageH <= band,
  `the road fills the screen (${page.size} of ${page.screen}, web view ${page.webview})`,
);

const HOME = 3;
const BACK = 4;
const key = (code) => shell(`input keyevent ${code}`);
// Android tells an app it is hidden once the home screen has drawn, and an emulator's
// first drawing of that takes 5 to 7 s (run 479; 2 to 4 after, 9 on the slowest).
// Once now, untimed and before the first note, to keep most of that out of what follows.
key(HOME);
await until('the home screen', 60_000, () => app.run('document.hidden'));
shell(`am start -W -n ${ACTIVITY}`);
await until('the game to be back', 60_000, () => app.run('!document.hidden'));

// For the log (M12): the screen rate asked for, and what the game made of this device.
console.log(shell(`dumpsys window windows | grep -m1 -o 'preferredRefreshRate=[0-9.]*' || true`) || 'no refresh rate listed');
console.log(await app.run('bard.stage.pictures().find((p) => p.now).label'));
await shot(app.run, 'android-first.jpg');
const [, w, h] = shell('wm size').match(/(\d+)x(\d+)/).map(Number);
await app.run(`window.__taps = 0; addEventListener('pointerdown', () => window.__taps++, true)`);
// The tick under the thumb (M9): counted on its way to the phone.
check(await app.run('typeof window.BardTouch?.tick') === 'function', 'the phone offers a touch tick');
await app.run(`(() => { const phone = window.BardTouch; window.__ticks = 0;
  window.BardTouch = { tick() { phone.tick(); window.__ticks++; } }; })()`);
for (let i = 0; i < 6; i++) {
  shell(`input tap ${Math.round(w / 2)} ${Math.round(h * 0.75)}`);
  await sleep(600);
}
const touches = await app.run('window.__taps');
check(touches === 6, `six taps on the glass reach the game as six (${touches})`);
{
  const { ticks, hits } = await app.run('({ ticks: window.__ticks, hits: bard.stage.performance?.hits ?? 0 })');
  check(ticks > 0 && ticks === hits, `one tick for each note hit (${ticks} for ${hits})`);
  // Android's own note of having played it, for the log.
  console.log(shell(`dumpsys vibrator_manager | grep -m3 ${PKG} || true`) || 'no vibration recorded');
}

console.log(`before: ${await app.run('bard.describe()')}`);
const picture = await shot(app.run, 'android-walk.jpg');
console.log(`SHOT-BEGIN\n${picture.replace(/.{1,4000}/g, '$&\n')}SHOT-END`);

// Is everybody in the picture? (run 460) Until run 460 this app drew a road with
// no trees, and since run 432 no bard, and every check here passed. So
// each is hidden for one still, and the picture has to change without it.
// It hands the phone back between stills (run 511): drawn in one go they held the
// app for 6 to 16 s, and one of the two apps Android killed for not answering
// (run 510) died inside that, before Home was ever pressed.
const seen = await app.run(`(async () => {
  const rest = () => new Promise((done) => setTimeout(done, 300));
  const { app, stage } = bard, el = app.renderer.domElement;
  const c = document.createElement('canvas'); c.width = 195; c.height = 433;
  const g = c.getContext('2d', { willReadFrequently: true });
  const still = () => { app.renderFrame(stage.scene, stage.camera); g.drawImage(el, 0, 0, 195, 433); return g.getImageData(0, 0, 195, 433).data; };
  const without = async (parts) => { await rest(); const was = still(); await rest(); parts.forEach((o) => (o.visible = false)); const now = still();
    parts.forEach((o) => (o.visible = true)); await rest(); let n = 0;
    for (let i = 0; i < was.length; i += 4) if (Math.abs(was[i] - now[i]) + Math.abs(was[i + 1] - now[i + 1]) + Math.abs(was[i + 2] - now[i + 2]) > 24) n++;
    return n; };
  const planted = []; stage.scene.traverse((o) => { if (o.isInstancedMesh && o.visible) planted.push(o); });
  return { bard: await without([stage.bard.group]), planted: await without(planted), meshes: planted.length };
})()`);
console.log(JSON.stringify(seen));
check(seen.bard > 200, `the bard is in the picture (${seen.bard} of 84435 points change without him)`);
check(seen.planted > 200, `so are the trees and grass (${seen.planted} points)`);

// --- interruptions (M6): each one for real, not faked in the page ----------
const front = () => shell('dumpsys activity activities | grep -m1 -i topResumedActivity || true').includes(PKG);
const state = () => app.run(`(() => { const s = bard.stage; return {
  hidden: document.hidden, audio: s.ctx?.state, misses: s.performance?.misses, hits: s.performance?.hits,
  s: s.journey.s, saved: JSON.parse(localStorage.getItem('${SAVE_KEY}') ?? '{}').s,
  ringing: s.notes.ring.visible, card: s.hud.isChoiceUp, error: s.audioFailed,
}; })()`);
const attempt = async (what, body) => {
  try {
    await body();
  } catch (error) {
    check(false, `${what}: ${error.message}`);
  }
};
/** Who the phone lets be heard, last asked first (M119). */
const heard = () => [...shell('dumpsys audio').matchAll(/^.*-- pack: (\S+).*-- gain: (\w+).*$/gm)].map((m) => `${m[1]} ${m[2]}`).reverse();
{
  const now = heard();
  console.log(`heard: ${now.join(', ') || 'nobody asked'}`);
  check(now[0] === `${PKG} GAIN`, "the game asks for the phone's sound, so a podcast stops");
}
/**
 * One tap on the road, and the game must have heard it. An emulator can lose the first
 * tap after a call or another app: in runs 586, 594 and 597 the page counted no touch at
 * all, and the game was blamed for staying silent (M175). A lost one is made again, once;
 * a tap the page did hear has to do its work by itself.
 */
const tapGlass = async () => {
  const count = () => app.run('window.__taps');
  for (let tries = 1; tries <= 2; tries++) {
    const before = await count();
    shell(`input tap ${Math.round(w / 2)} ${Math.round(h * 0.45)}`);
    if (await until('the touch', 8000, async () => (await count()) > before).catch(() => false)) return;
    console.log(`note the page never heard tap ${tries}: ${shell("dumpsys window | grep -m1 mCurrentFocus || true")}`);
    console.log(shell("dumpsys input | grep -iE 'MotionEvent|touchable|untrusted|stale|dropp' | tail -8 || true").slice(0, 2000));
  }
  throw new Error('two taps on the glass never reached the page');
};

await attempt('another app', async () => {
  key(HOME);
  const pressed = Date.now();
  await until('the game to be hidden', 20_000, async () => (await state()).hidden);
  console.log(`hidden ${Date.now() - pressed} ms after the home button`);
  await sleep(1000);
  const gone = await state();
  console.log(JSON.stringify(gone));
  check(gone.audio === 'suspended', 'another app: the game goes silent');
  check(!heard().some((app) => app.startsWith(PKG)), "another app: the phone's sound is given back");
  check(Math.abs(gone.s - gone.saved) < 0.2, 'another app: the walk is saved on the way out');
  await sleep(4000);
  shell(`am start -W -n ${ACTIVITY}`);
  const back = await until('the waiting note', 60_000, async () => {
    const now = await state();
    return !now.hidden && now.ringing && now;
  });
  console.log(JSON.stringify(back));
  check(back.misses <= gone.misses, 'another app: no note went by');
  await tapGlass();
  await until('the tune to go on', 20_000, async () => {
    const now = await state();
    return now.hits > back.hits && now.audio === 'running';
  }).catch(async (error) => {
    // Once in run 534 this tap was not answered and the next was: say where it went.
    const focus = shell('dumpsys window | grep -E "mCurrentFocus|mFocusedApp" || true').trim();
    throw new Error(`${error.message}; ${JSON.stringify(await state())}; ${focus}\n${deathNotes()}`);
  });
  check(true, 'another app: one tap goes on, with sound');
});

// Had that failed, the game would still be away, and everything below would fail with it.
if (!front()) shell(`am start -W -n ${ACTIVITY}`);

await attempt('headphones out', async () => {
  // Only the system may say this; the emulator image lets a test be root.
  shell('su 0 am broadcast -a android.media.AUDIO_BECOMING_NOISY');
  await until('silence', 20_000, async () => (await state()).audio === 'suspended');
  check(true, 'headphones out: silent');
  await tapGlass();
  await until('sound', 20_000, async () => (await state()).audio === 'running');
  check(true, 'headphones out: a tap brings the sound back');
});

await attempt('a call', async () => {
  shell('cmd connectivity airplane-mode disable');
  // An emulator's phone line does not always come up. No line, no call: say so.
  const ring = () => until('the phone to ring', 60_000, async () => {
    if (/mCallState=1/.test(shell('dumpsys telephony.registry'))) return true;
    adb('emu', 'gsm', 'call', '5551234');
    await sleep(3000);
    return false;
  }).catch(() => false);
  if (!(await ring())) {
    console.log(`not tested: a call (the emulator never rang; ${shell('getprop gsm.sim.state')}, ${shell('dumpsys telephony.registry | grep -m1 -o "mVoiceRegState=[^,]*" || true')})`);
    return;
  }
  const phone = async (when) => {
    const call = shell('dumpsys telephony.registry | grep -m1 mCallState || true');
    const mode = shell("dumpsys audio | grep -iE 'mode *[:=]|setMode' | tail -4 || true");
    const { audio, hidden } = await state();
    console.log(`${when}: ${call} | game ${audio}, hidden ${hidden} | ${mode}`);
  };
  await sleep(2000);
  await phone('ringing');
  // A phone that rings aloud asks to be the one heard, and the game gives way (M119).
  // Not every emulator rings aloud (run 430), so past that the promise is about
  // the call itself: once it is answered, the game is quiet.
  const ringer = heard();
  console.log(`heard while it rings: ${ringer.join(', ') || 'nobody'}`);
  if (ringer.length && !ringer[0].startsWith(PKG)) {
    await until('silence', 10_000, async () => (await state()).audio === 'suspended');
    check(true, 'a ringing phone: the game is silent');
  }
  // The emulator sometimes drops the call as it is answered (run 501), and there
  // is no call to be quiet for. Ring again; a third drop is a failure.
  const connected = async () => {
    adb('emu', 'gsm', 'accept', '5551234');
    await sleep(3000);
    if (!/mCallState=2/.test(shell('dumpsys telephony.registry'))) return false;
    // The app hears of a call from the phone's sound going into call mode. That can come
    // seconds after the line says "answered", so the game's 10 s start there (run 512).
    return until('call mode', 40_000, () => /mMode=MODE_(?!NORMAL)|setMode\(MODE_(?!NORMAL)/.test(shell('dumpsys audio'))).catch(() => {
      console.log('answered, but the phone never went into call mode');
      return false;
    });
  };
  for (let tries = 1; !(await connected()); tries++) {
    if (tries === 3) throw new Error('the emulator dropped the call three times, so nothing was tested');
    console.log('the emulator dropped the call: ringing again');
    adb('emu', 'gsm', 'cancel', '5551234');
    await sleep(2000);
    if (!(await ring())) throw new Error('the phone did not ring again');
  }
  await phone('answered');
  await until('silence', 10_000, async () => (await state()).audio === 'suspended');
  check(true, 'a call: the game is silent during it');
  adb('emu', 'gsm', 'cancel', '5551234');
  // Over for the phone's sound too: until then the app is right to stay silent, and a
  // tap 2 s after hanging up could be answered and then hushed again (run 512).
  await until('the call to end', 30_000, () => {
    const modes = shell('dumpsys audio').match(/setMode\(MODE_[A-Z_]+/g) ?? [];
    return /mCallState=0/.test(shell('dumpsys telephony.registry')) && (modes.at(-1) ?? 'MODE_NORMAL').endsWith('MODE_NORMAL');
  }).catch(() => console.log('hung up, but the phone still says there is a call'));
  await sleep(2000);
  if (!front()) shell(`am start -W -n ${ACTIVITY}`);
  await until('the waiting note', 60_000, async () => {
    const now = await state();
    return !now.hidden && now.ringing;
  });
  await phone('hung up');
  await tapGlass();
  await until('sound', 20_000, async () => (await state()).audio === 'running').catch(async (error) => {
    await phone('after the tap');
    console.log(JSON.stringify(await state()), shell("dumpsys window | grep -m2 -E 'mCurrentFocus|mFocusedApp' || true"));
    throw error;
  });
  check(true, 'a call: afterwards a tap goes on');
});
shell('cmd connectivity airplane-mode enable');

// --- files (M16): out through Android's own screens and back in -------------
/** What another app's screen shows, and a tap on the thing that says `words`. */
const screenText = () => {
  // A dump that fails leaves the last screen's behind, and a tap meant for this one lands anywhere.
  shell('rm -f /sdcard/ui.xml; uiautomator dump /sdcard/ui.xml');
  return shell('cat /sdcard/ui.xml');
};
const tapWords = (words) => until(`"${words}" on the screen`, 30_000, () => {
  const nodes = screenText().match(/<node [^>]*>/g) ?? [];
  const node = nodes.find((n) => new RegExp(`(text|content-desc)="${words}"`, 'i').test(n));
  const [x1, y1, x2, y2] = node?.match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/).slice(1).map(Number) ?? [];
  if (x1 === undefined) throw new Error(`it shows ${nodes.flatMap((n) => n.match(/ text="[^"]+"/) ?? []).join('').slice(0, 600)}`);
  shell(`input tap ${Math.round((x1 + x2) / 2)} ${Math.round((y1 + y2) / 2)}`);
  return true;
});
const inFront = () => shell('dumpsys activity activities | grep -m1 -i topResumedActivity || true');

await attempt('a saved walk', async () => {
  const file = '/sdcard/Download/wandering-bard-keepsake.json';
  await app.run(`(() => { const s = bard.stage; s.journey = { ...s.journey, coins: 4321 };
    const say = s.kept.bind(s); s.kept = (safe) => { window.__kept = safe; say(safe); }; s.keepsake('save'); })()`);
  await until('the save screen', 30_000, () => /documentsui/i.test(inFront()));
  await tapWords('save');
  await until('the game to hear of it', 30_000, async () => (await app.run('window.__kept')) === true);
  const saved = JSON.parse(shell(`cat ${file}`));
  check(saved.records?.['wb.journey.v1']?.coins === 4321, 'a saved walk: the file is on the phone, whole');

  await app.run(`(() => { const s = bard.stage; s.journey = { ...s.journey, coins: 1 }; s.persist(); s.keepsake('restore'); })()`, true);
  await until('the file screen', 30_000, () => /documentsui/i.test(inFront()));
  await sleep(2000);
  await tapWords('wandering-bard-keepsake.*');
  await until('the game again', 30_000, front).catch((error) => {
    throw new Error(`${error.message}; ${inFront()} shows ${(screenText().match(/ text="[^"]+"/g) ?? []).join('').slice(0, 600)}`);
  });
  await sleep(5000); // it says so for a moment, then opens again
  await until('the walk to come back', 120_000, () =>
    app.run('window.bard?.app.renderer.info.render.frame > 2 && bard.stage.journey.coins >= 4321'));
  check(true, 'a saved walk: choosing the file brings it back');
});
if (!front()) shell(`am start -W -n ${ACTIVITY}`);

await attempt('a postcard', async () => {
  await app.run('bard.stage.pressPostcard()');
  await until('the share sheet', 30_000, () => /chooser|resolver/i.test(inFront()));
  await sleep(2000);
  await shot(app.run, 'android-share.jpg');
  check(true, 'a postcard: the share sheet opens');
  key(BACK);
  await until('the game again', 20_000, front);
});

await attempt('back', async () => {
  await app.run(`bard.stage.hud.showChoice('Back', [])`);
  key(BACK);
  await until('the card to close', 20_000, async () => !(await state()).card);
  check(front(), 'back: closes what is open and stays');
  key(BACK);
  await until('the game to leave', 20_000, () => !front());
  check(shell(`pidof ${PKG} || true`) !== '', 'back: with nothing open, leaves without ending the walk');
});

// Swiped away two seconds after the game was gone from the screen.
const leaving = Date.now();
await until('the game to be hidden', 20_000, async () => (await state()).hidden);
console.log(`hidden ${Date.now() - leaving} ms after leaving`);
await sleep(2000);
const left = await state();
app.close();
shell(`am force-stop ${PKG}`);
app = await launch();
const again = await state();
console.log(`after:  ${await app.run('bard.describe()')} (left at ${left.s}, saved ${left.saved})`);
check(left.s > 0 && Math.abs(again.s - left.s) < 0.2, 'being killed two seconds after leaving loses nothing');

// --- somebody who needs less motion, or the screen read out (M17) ----------
await attempt('less motion', async () => {
  // A web view does not pass it on to a page already open (run 512), so the game asks
  // the shell as it comes back (M85): on, off again, and at the next opening.
  const seen = async (scale, calm, what) => {
    key(HOME);
    await until('the game to be hidden', 20_000, async () => (await state()).hidden);
    shell(`settings put global animator_duration_scale ${scale}`);
    shell(`am start -W -n ${ACTIVITY}`);
    await until(what, 30_000, () => app.run(`!document.hidden && bard.stage.rig.calm === ${calm}`));
    check(true, `less motion: ${what}, with the game open`);
  };
  check((await app.run('bard.stage.rig.calm')) === false, 'less motion: not until it is asked for');
  await seen(0, true, '"remove animations" turned on reaches the camera');
  await seen(1, false, 'turned off again, the camera moves again');
  shell('settings put global animator_duration_scale 0');
  app.close();
  shell(`am force-stop ${PKG}`);
  app = await launch();
  await until('the camera to be told', 20_000, () => app.run('bard.stage.rig.calm === true'));
  check(true, 'less motion: "remove animations" reaches the camera at the next opening');
});
await attempt('a screen reader', async () => {
  // What Android itself hands to TalkBack. Every look turns accessibility on afresh
  // and gives Android about a second to list its windows. An emulator drawing the road
  // in software often needs longer, and the look then finds "null root node" though the
  // game has the focus (M44, run 479). So the picture is held while it looks: the names
  // are in the page, not in the picture. The web view also builds its half only once
  // somebody asks, so the first look can still come back without them.
  await app.run('bard.app.stop()');
  const seen = await until('the names', 60_000, () => {
    const said = shell('rm -f /sdcard/seen.xml; uiautomator dump /sdcard/seen.xml && cat /sdcard/seen.xml');
    return said.includes('Songbook') && said;
  }).catch((error) => {
    const windows = shell("dumpsys window | grep -m2 -E 'mCurrentFocus|mFocusedApp'; dumpsys accessibility | grep -E 'Window Id' || true");
    throw new Error(`${error.message}\n${windows}`);
  });
  await app.run('bard.app.start()');
  const names = ['The road. Tap in time', 'Sound', 'Songbook'];
  const missing = names.filter((name) => !seen.includes(name));
  check(missing.length === 0, `a screen reader is told the road, the sound switch and the book ${missing.join(', ')}`);
});
app.close();

if (problems.length) {
  console.error(`\n${problems.length} problem(s)${phoneStuck ? ', after Android itself stopped answering: worth one more go' : ''}`);
  process.exit(phoneStuck ? 75 : 1);
}
console.log('\nThe app opens offline, takes taps, sits out interruptions and keeps its save.');
