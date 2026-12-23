// android-smoke: does the APK open, draw, take a tap and keep its save?
//
// Runs against a booted emulator (or a phone on USB) with `adb` on the path:
//
//     node tools/android-smoke.mjs path/to/app-debug.apk
//
// Aeroplane mode goes on before the first launch, because the app has to work
// offline from the start. The page is read through the debug build's WebView
// devtools socket, so this checks the installed app and not a browser copy.
// The last screenshot is printed to the log as base64 JPEG between
// SHOT-BEGIN and SHOT-END, for runs that can read logs but not artifacts.
//
// An emulator draws in software: this says nothing about speed, heat, sound
// or feel on a real phone.

import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const APK = process.argv[2];
const PKG = 'io.github.at3gk.wanderingbard.debug';
const ACTIVITY = `${PKG}/io.github.at3gk.wanderingbard.MainActivity`;
const PORT = 9333;
const SAVE_KEY = 'wb.journey.v1';

if (!APK) {
  console.error('usage: node tools/android-smoke.mjs <apk>');
  process.exit(2);
}

const adb = (...args) => execFileSync('adb', args, { maxBuffer: 64e6 });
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
      last = error;
    }
    await sleep(500);
  }
  throw new Error(`timed out waiting for ${what}${last ? `: ${last.message}` : ''}`);
}

const problems = [];
function check(ok, what) {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`);
  if (!ok) problems.push(what);
}

/** Start the app and return a way to evaluate JavaScript in its page. */
async function launch() {
  shell(`am start -W -n ${ACTIVITY}`);
  const pid = await until('the app process', 30_000, () => shell(`pidof ${PKG} || true`));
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
  const waiting = new Map();
  socket.onmessage = (event) => {
    const message = JSON.parse(event.data);
    if (message.method === 'Runtime.exceptionThrown') {
      const d = message.params.exceptionDetails;
      check(false, `uncaught: ${d.exception?.description ?? d.text}`);
    }
    waiting.get(message.id)?.(message);
    waiting.delete(message.id);
  };
  const send = (method, params = {}) =>
    new Promise((resolve) => {
      waiting.set(++id, resolve);
      socket.send(JSON.stringify({ id, method, params }));
    });
  await send('Runtime.enable');
  const run = async (expression) => {
    const { result, error } = await send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (error) throw new Error(error.message);
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description);
    return result.result.value;
  };
  // The first rendered frame, not only a constructed game.
  await until('the road', 180_000, () => run('window.bard?.app.renderer.info.render.frame > 2'));
  return { run, close: () => socket.close() };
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

adb('install', '-r', APK);
const dump = shell(`dumpsys package ${PKG}`);
check(!dump.includes('android.permission.INTERNET'), 'the app does not ask for the internet');
shell('settings put secure immersive_mode_confirmations confirmed');
shell('cmd connectivity airplane-mode enable');

let app = await launch();
const page = await app.run(`(async () => ({
  url: location.href,
  webview: navigator.userAgent.match(/Chrome\\/(\\d+)/)?.[1],
  size: innerWidth + 'x' + innerHeight,
  screen: screen.width + 'x' + screen.height,
  workers: (await navigator.serviceWorker?.getRegistrations?.() ?? []).length,
}))()`);
console.log(JSON.stringify(page));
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

await shot(app.run, 'android-first.jpg');
const [, w, h] = shell('wm size').match(/(\d+)x(\d+)/).map(Number);
await app.run(`window.__taps = 0; addEventListener('pointerdown', () => window.__taps++, true)`);
for (let i = 0; i < 6; i++) {
  shell(`input tap ${Math.round(w / 2)} ${Math.round(h * 0.75)}`);
  await sleep(600);
}
check((await app.run('window.__taps')) === 6, 'six taps on the glass reach the game');

const saved = await until('a save', 60_000, () => app.run(`localStorage.getItem('${SAVE_KEY}')`));
console.log(`before: ${await app.run('bard.describe()')}`);
const picture = await shot(app.run, 'android-walk.jpg');
// The web view writes storage to disk a few seconds after the page does.
await sleep(10_000);
app.close();

shell(`am force-stop ${PKG}`);
app = await launch();
const again = await app.run(`localStorage.getItem('${SAVE_KEY}')`);
console.log(`after:  ${await app.run('bard.describe()')}`);
check(!!again && JSON.parse(again).s >= JSON.parse(saved).s, 'the walk survives being killed');
app.close();

console.log(`SHOT-BEGIN\n${picture.replace(/.{1,4000}/g, '$&\n')}SHOT-END`);
if (problems.length) {
  console.error(`\n${problems.length} problem(s)`);
  process.exit(1);
}
console.log('\nThe app opens offline, takes taps and keeps its save.');
