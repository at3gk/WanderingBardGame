# STATE

Run counter: **433**. Next first-time-player review: run **434**.

Keep this file under 15 KB (a test checks). It holds what is true now and the
last few runs, newest first. When it fills up, move the oldest run entry to
the top of `docs/archive/state-log.md`. Everything from runs 1-429 is there;
search it, don't read it through. Code comments that say "STATE.md's run-N
handoff" mean that log.

## Where things stand

- The web game is live and plays start to finish: walk, busk, meetings, camp,
  practice, festival, Book Two. 1719 tests; about 1.08 MB of JS.
- The rendering pipeline is finished (runs 421-423) and has never been
  measured on a real phone.
- There is an Android test app (run 426). Every push to main that changes more
  than notes rebuilds it at one address:
  https://github.com/at3gk/WanderingBardGame/releases/tag/android-test
  It has only ever run on an emulator.
- Weakest things for a newcomer, found by playing run 424 at 390x844:
  1. ~~The staff can't really be read on a phone~~ (fixed in run 427).
  2. ~~A newcomer is told, not shown~~ (fixed in run 428).
  3. ~~The first fire is too quiet and too far~~ (fixed in runs 429 and 431).

## Next

**M8: the fire asks for one line.** The page now has room for one short offer,
and its current "tap anywhere" line folds the page first when the tap lands on
it. Run 434 is the first-time-player review, so do that first; M8 is the
suggested task after it.

## Needs human playtest

PLAYTEST.md has every open question; Round 8 is the current one. The three
that change what gets built next:
1. On a real phone, is the walk smooth, and does it get hot? Which phone?
   (runs 421-422; sets M12)
2. Do letters fade too fast for a child? (Round 4; sets `SESSION_GAIN_CAP`)
3. Take a call, lock the phone, pull the headphones out: is it silent while you
   are away, and does the tune come back when you tap? (run 430)

Answer them on the test app: open the address above on an Android phone.

## Blocked on human

Later, not yet:
- A Google Play developer account, an Apple developer account, the price, and
  pressing submit. (M18-M20)

Whenever convenient, one minute:
- Close two leftover pull requests, #446 and #409. Their work is already on
  main or no longer wanted.

## Know before touching

**Rendering**
- A new part in a merged mesh needs `made('<surface>', ...)`, or it wears the
  material's own surface (run 423).
- Every ordinary surface is one shader program (`PAINTERLY_SHARED`, run 432).
  A new per-material difference is a uniform, never a define: a program costs a
  phone tens of ms, as a slower start or a hitch. `first-tap.mjs` has a budget.
- Anything that moves must live under `actors`, or its shadow updates only
  twice a second (run 422).
- `uSunDirection` is slightly short of unit length while the sky eases;
  normalise it before measuring angles.
- The staff, notes and sparks sit on `NOTATION_LAYER` and are drawn after the
  temporal and blur passes, so they stay sharp. Keep them there.
- If a phone struggles, lower `renderScale` and `detailReachM` in
  `POST_BY_TIER` first. Never change quality in the middle of a session.
- `App.renderFrame` draws a still with no history. Tools rely on that.

**Camera and staff**
- Two staves (run 427). A frame narrower than 0.9 of its height gets the
  **flat staff** (`flatStaff` in `SongNotes.ts`): camera space, level, barline
  at the left, notes from the right, always drawn over the world. Wider frames
  keep the lane in the world, and the camera and lane notes below are about
  that one. Tools must pass lane points through `notes.laneToWorld`.
- Portrait is a different shot, not a narrower one. A mood without its own
  `tall` entry in `CameraRig.ts` has its `side` halved, which has broken the
  camp, meetings and the busk in turn.
- Where the camera looks decides whether notes can be seen coming. Turning
  toward a crowd once cut the warning from 1800 to 1040 ms. After any camera
  change run `note-lead.mjs`, `note-clear.mjs` and `busk-frame.mjs`.
- When the bard is moved in one frame, call `CameraRig.carry(step)`; when the
  place changes, `cut()`.
- A note's drawn position is also the timing cue. Any sideways nudge to part
  two notes must be gone well before the barline.
- The staff grows up from its foot (`laneLiftM`), so low notes clear the lute.

**Timing and audio**
- Taps are judged where the finger landed and against what the ear hears
  (`core/inputLag.ts`, `audio/heardClock.ts`). Windows: perfect 120 ms, good
  240 ms, in `DEFAULT_PERFORMANCE_CONFIG`.
- Backing parts follow the tune's key. Before run 336 one droned C under C#s.

- The tune waits (`core/tuneWait.ts`, run 428): `tuneNowMs` never passes the
  note being waited for, on opening the game and whenever the bard has stopped.
  Calling `pose` switches waiting off. A tool that taps by its own clock must
  tap a waiting note late, or call `stage.wait.cancel()`.
- Blooms and sparks run on `SongNotes.fxMs`, not the tune clock, which can stop.

- The sound switch (run 433) is the gain on `master`, never a stopped context:
  the tune is timed by the audio clock. Send every new sound through `master`.

**Interruptions** (run 430, the block of that name in `RoadStage.ts`)
- One rule for all: `leave` saves and suspends the sound, `comeBack` lets the
  next note wait. A new mode with a tune must read its time through
  `tuneNowOrHeld` and call `stopWaiting` when it ends.
- With no sound the tune runs on the game's clock (`tuneAnchorSec` is NaN), and
  goes back by itself (`audio/soundWatch.ts`). Never ask `ctx.state` alone.
- The web view writes `localStorage` to disk late, so the app copies every save to
  its own storage (`core/appShelf.ts`). Call `copyToShelf` after a new save path.
- A new full-screen thing must be closable from `RoadStage.back()`.
- The day turns at midnight **UTC**, tea time in America. `staysOnRoad` keeps a
  walk left under 4 hours ago on its own road.

**Words**
- The journal has one waiting slot (`sayAfter`). Lines hold for their reading
  time, so two lines sent together replace each other unless one waits.
- Seeded days are shared: add no random draw to a day's sequence, or
  everyone's meetings move.

**The bottom row** (run 433)
- Three things share it: instrument, sound switch, songbook (`hudChrome`). They
  take taps, so the road loses that strip. Put nothing more in it.
- The switch hangs on the host above every screen, and moves to the left edge
  over the practice staff (`practiceSoundBox`), whose lowest note is under it.
- The tick on a hit is `core/touchTick.ts`; the shell provides `BardTouch`. iOS
  needs its own (M18). A browser has none, on purpose.

**The fire** (run 431)
- Everything the evening says is on tonight's page; nothing goes in the journal
  at camp. It opens 2 s after sitting down, or on a tap.
- Taps meant for the last notes are ignored for 0.8 s, and the page ignores
  taps for its first 0.9 s. Keep both, or the page folds unseen.
- A long page hides its older moments, then shrinks its type (`Hud.layoutPage`).
  Adding a line costs a moment on a 360-wide phone. Run `camp-page.mjs`.

**The road**
- A leg is 570-720 m (run 429). `src/core/legPace.test.ts` turns that and its
  stops into minutes; change the length, the stops or `WALK_SPEED` and it
  answers. `NOMINAL_DAY` in `instruments.ts` must follow, or unlocks drift.
- Tools' posed `s` values were scaled by 0.43 to fit. `frame-quality.mjs` is
  pinned to 2026-10-09, whose road is river, forest, village in that order.

**Saves**
- Safari deletes a site's saves after 7 days away unless it is on the home
  screen. The app must not rely on web storage alone (M16).

**The app**
- Two builds: `npm run build` (web, `dist`) and `npm run build:app` (phone,
  `dist-app`, relative paths, no service worker). `IS_APP` tells them apart.
- The Capacitor CLI needs Node 24 and this container has 22; the Android SDK
  is blocked here too. `android.yml` in Actions is the only place the app is
  built or run. Its job log holds the screenshot as base64 (SHOT-BEGIN).
- `android.yml` is not a required check, and auto-merge does not wait for it.
  Open app changes as a draft PR and mark it ready when that job is green.
- Never change `android/app/debug.keystore` or the app id: phones would refuse
  the update and lose the walk.
- Download links do nothing in a web view.
- Twice (runs 426, 433) the emulator's *first* launch lost its debugger two
  seconds in. In 433 the app was alive, same process, no crash logged. Likely the
  airplane mode the check has just turned on; not proven. The check now
  connects again and demands the same page, still running. If it says "the app
  died" or "started again", that is a real fault: read the log lines under it.

**Settled, don't reopen**
- Song melodies need a source to check note by note, and must be public domain.
- Water in a riverside meeting can't be seen from the meeting shot
  (`CREATURE_UNSHOWN` says why).

## Working in this container

- `npm ci`, `npm run build`, then `npx vite preview --port 4173 &`.
- `export PLAYWRIGHT_PATH=$(npm root -g)/playwright`, then run tools in place:
  `node tools/<name>.mjs`. `tools/README.md` describes each one.
- To play it: `play-stretch.mjs` (`SHOTS=1`, `RETURNING=1`, `NEAR_CAMP=60`,
  `VIEWPORT=390x844`). Then look at the pictures.
- Pin the day and check several (`DAYS=6`). One day's road is not the road.
- Headless Chromium draws in software: trust draw and triangle counts, not
  frame times, and never run two browser checks at once. Unit tests and the
  build can run alongside each other.
- When a check fails, suspect the check first. If `tsc` fails, preview keeps
  serving the old `dist`.
- A pull request must be up to date with main to merge. Auto-merge is set by a
  workflow; confirm the merge and the deploy.

## Recent runs

**Run 433** (2026-12-23, area: core feel). **M9: a tap you can feel, and a sound
switch.** A small horn sits at the bottom centre, 48 px, on every screen from the
title card to practice. Off, only the volume goes: notes, walk and ticks carry
on. It is remembered, and drawn brighter when off, so silence explains itself.
In the app each note hit asks the phone for one light tick; a miss gets none.
*Why the system's tick, not `vibrate`:* it follows the phone's own setting and
needs no permission. *Why live during a busk too:* that is when someone is likely to want
it quiet; the cost is one 48 px spot where a tap is not a note. *Found by
looking:* it first sat on practice's lowest note; moved. *Checked:*
`sound-switch.mjs` listens to the real mix at 360x740, 390x844 and 844x390.
*Not known:* how the tick feels, or whether a thumb hits the switch by accident.

**Run 432** (2026-12-23, area: performance). **M5: first tap within 5 s, with
room.** Phone profile, first visit: about 4.1 s, was 4.4 s; from the app's own
files, 2.1 s, was 2.3 s. The second frame is on screen 20% sooner on low, 24% on
medium. *How:* near-identical shader programs now share one, so there are fewer
to link before the first note (16, was 19) and fewer hitches as new things walk
into view (27 in a day, was 37). Seven posed pictures on both tiers: six
identical, one off by at most 5 in 255. The staff's shaders were also being warmed up for the wrong
light on medium; fixed. *Also:* `first-tap.mjs` noticed a hit one slow frame late,
so older figures (4.8 s, and 5.7 s on this machine) read too high. *Tried and
dropped:* starting the links while the world is built. It cost as much as it
saved. *Left:* on the web about 1.9 s is the download. *Not known:* any real phone.

**Run 431** (2026-12-23, area: return). **M10: a fire worth reaching.** The page
opens about 2 s after he sits (was 14 s), in 17 px type (was 13) on one soft
dark ground. It says what was played, by title; the festival, with a row of
thirteen fires lit one per night, for a child who can't read the line; and
tomorrow's road by name and country. "Walk on by moonlight" is now a button at the
thumb, and beside it: "Your walk is kept. Stop here whenever you like." *Why cut
the camp line:* it said the day twice and held up the page. *Also:* moments on
the page went from six to three; an instrument found is always kept; the page
after the festival no longer says the gate is still ahead. *Checked:* `camp-page.mjs` on five screens
with a full day behind it, and by eye at 360x740 and 390x844. *Known:* upright,
the page covers tomorrow's skyline until it is folded; a 360-wide page may have
no room for moments. *Not known:* whether a child reads the fires as distance.

**Run 430** (2026-12-23, area: mobile). **M6: interruptions lose nothing.**
Before this, the tune kept running and sounding with the screen off, and the
walk was only saved if the page closed politely, which a phone never does. Now
leaving saves and goes silent, and coming back finds the next note waiting, on
the road, in a busk and at the fire. *Why wait instead of rewinding or counting
in:* it is the one thing the game has already taught. Headphones out, or a call
answered over the game, means silence until a tap (Android; `MainActivity`). Back
closes what is open, then leaves. *Found on the way:* a walk was thrown away if
the day turned over (midnight UTC) while the app was closed; fixed. An app left
open overnight now starts the new day's road. *Checked:* `interrupt.mjs` in a
browser, and on the emulator for real (home, headphones, an answered call, back,
killed), which found that a kill lost metres and a slow frame lost a note. *Not known:* any real phone, any iPhone.
*Known:* a tune being recorded in "Make a song" is still lost if the phone
kills the app.
