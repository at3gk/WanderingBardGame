/**
 * Boot.
 *
 * Deliberately tiny. It creates the app, puts the road on it, starts the
 * loop, and exposes a handle for the headless checks. Everything that could
 * plausibly go wrong at start-up — no WebGL, a shader that will not compile,
 * storage that throws — is caught here and turned into something a player
 * can read, because a blank dark-plum page is indistinguishable from a
 * broken deploy.
 */

import { App } from './three/App';
import { RoadStage, type LateParts } from './three/RoadStage';
import { loadJourney, type Phase } from './core/journey';
import { LatePart } from './core/latePart';
import { dayKey } from './core/rng';
import { bootMark } from './core/bootMarks';
import { IS_APP } from './core/appBuild';
import { restoreFromShelf } from './core/appShelf';

// Everything before this line is the bundle arriving and three.js and the
// game's modules evaluating; the marks after it are ours (task 261).
bootMark('main');

const host = document.getElementById('game');
if (!host) throw new Error('no #game host element');

/** The hat that stood in for the road while it loaded (index.html). */
const opening = document.getElementById('opening');

/** Fade it off a road that is already drawn: the second frame from now, the first being on screen. */
function liftOpening(): void {
  if (!opening) return;
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      opening.style.opacity = '0';
      window.setTimeout(() => opening.remove(), 450);
    }),
  );
}

function fail(message: string, detail?: unknown): void {
  opening?.remove();
  // No framework and no styling system: this has to work in exactly the
  // circumstances where the rest of the game does not.
  const box = document.createElement('div');
  box.setAttribute(
    'style',
    'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;' +
      'padding:2rem;color:#e8d9c0;background:#1a1621;font:16px/1.6 system-ui,sans-serif;' +
      'text-align:center;',
  );
  box.textContent = message;
  document.body.appendChild(box);
  if (detail) console.error(detail);
}

/** After the road starts: past its first few frames, and minutes before any fire. */
const LATE_MS = 500;

/** Asked for once the road is on screen; at once, and waited for, when the walk was left at the fire. */
const late = new LatePart<LateParts>(() => import('./late'));

async function begin(host: HTMLElement): Promise<void> {
  restoreFromShelf();
  if (loadJourney(dayKey(), Date.now())?.phase === 'resting') await late.fetch().catch(() => {});
  const app = new App(host);
  bootMark('app');
  // The heads-up chrome lives inside the game element rather than loose in
  // the body, so it inherits the touch and selection rules index.html sets
  // there — a HUD that could be text-selected would turn a mistimed tap
  // into a highlight instead of a note.
  const stage = new RoadStage(app, late, { hudHost: host });
  bootMark('stage');
  app.setStage(stage);
  // Link the shaders before the first frame instead of inside it (task
  // 263), where the browser can link off the main thread. warmUp never
  // rejects and gives up after a few seconds, so the loop always starts; a
  // skipped or failed warm-up only means frame 1 compiles, as before.
  void app.warmUp().then((how) => {
    bootMark(`warm-${how}`);
    app.start();
    liftOpening();
    // After the first frames, so that reading it in delays none of them.
    window.setTimeout(() => void late.fetch().catch(() => {}), LATE_MS);
  });

  /**
   * The handle the headless checks and the phone apps use — the only global
   * the game defines. `pose` in particular is what lets
   * `tools/postcard.mjs` stand the bard somewhere specific at a specific
   * hour and photograph it: a critic reviewing the art cannot play, so the
   * game has to be able to hold a pose.
   */
  (window as unknown as { bard: unknown }).bard = {
    app,
    stage,
    pose: (options: { s?: number; dayFraction?: number; phase?: Phase | 'vista' }) =>
      stage.pose(options),
    describe: () => stage.describe(),
    // The phone apps' calls (MainActivity.java, BardViewController.swift).
    save: () => stage.persist(),
    back: () => stage.back(),
    hush: () => stage.hush(),
    kept: (safe: boolean) => stage.kept(safe),
  };

  // The precache worker (task 172): the whole build is two JS files and a
  // shell, and caching it is what makes the game load in the back of a car
  // and cold-load fast on school wifi. Production only — a worker caching
  // the dev server would serve yesterday's code forever — and registered
  // after load so it never competes with the first paint. The phone app has
  // no worker: its files are already on the phone (vite.config.ts).
  if ('serviceWorker' in navigator && import.meta.env.PROD && !IS_APP) {
    const register = (): void => {
      navigator.serviceWorker
        .register(import.meta.env.BASE_URL + 'sw.js')
        .catch(() => {
          // An uninstallable worker costs nothing: the game simply stays
          // online-only, which is where it started.
        });
    };
    // `begin` may have waited for the camp until after the page had loaded.
    if (document.readyState === 'complete') register();
    else window.addEventListener('load', register);
  }

  // Ask the browser — once, after the first real gesture — to mark this
  // origin's storage as persistent. Safari and Chrome decide silently from
  // the user's interaction history (no prompt), it may be refused, and
  // nothing reached in the research says it overrides Safari ITP's 7-day
  // eviction for a non-installed tab — the manifest and the keepsake carry
  // that weight. But it is three lines, it can only help, and a game whose
  // whole save is localStorage should at least raise its hand.
  window.addEventListener(
    'pointerdown',
    () => {
      try {
        void navigator.storage?.persist?.().catch(() => {});
      } catch {
        // Storage manager missing or gated (old WebKit, sandboxed frame).
      }
    },
    { once: true },
  );
}

begin(host).catch((error: unknown) => {
  fail(
    'The road will not open in this browser. It needs WebGL 2 — a different browser, or turning hardware acceleration back on, usually does it.',
    error,
  );
});
