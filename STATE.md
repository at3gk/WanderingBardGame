# STATE

Run counter: **451**. Next first-time-player review: run **454**.

Keep this file under 15 KB (a test checks). It holds what is true now and the
last few runs, newest first. When it fills up, move the oldest run entry to
the top of `docs/archive/state-log.md`. Everything from runs 1-450 is there;
search it. Code comments that say "STATE.md's run-N
handoff" mean that log.

## Where things stand

- The web game is live and plays start to finish: walk, busk, meetings, camp,
  practice, festival, Book Two. 1880 tests; about 1.11 MB of JS.
- The rendering pipeline is finished (runs 421-423) and has never been
  measured on a real phone.
- There is an Android test app (run 426). Every push to main that changes more
  than notes rebuilds it at one address:
  https://github.com/at3gk/WanderingBardGame/releases/tag/android-test
  It has only ever run on an emulator.
- Played as a newcomer in run 444; its three faults are fixed.

## Next

M18 (store): the iOS shell. Not onboarding again. The rest of M12 needs question 1 below.

## Needs human playtest

PLAYTEST.md has every open question; Round 8 is the current one. The three
that change what gets built next:
1. On a real phone, is the walk smooth, and does it get hot? Which phone?
   (runs 421-422, 440; the last of M12)
2. Do letters fade too fast for a child? Slower since run 447; a simulation chose
   the pace, no child has. (Round 4; sets `FIRST_SITTING_CAP`)
3. Take a call, lock the phone, pull the headphones out: is it silent while you
   are away, and does the tune come back when you tap? (run 430)

Answer them on the test app: open the address above on an Android phone.

## Blocked on human

Later, not yet:
- A Google Play developer account, an Apple developer account, the price, and
  pressing submit. (M18-M20)

Whenever convenient:
- Close two leftover pull requests, #446 and #409: done or no longer wanted.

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
- How often to draw is `framePace.ts` (run 440): 60 moving, 30 when `RoadStage.looking`
  says calm for 3 s, 1 a second behind a practice screen, a steady 30 on a phone
  that can't hold 60. A new full-screen thing that hides the road is `covered`.
  The game does not step on a skipped refresh. Run `frame-pace.mjs` (10 s).
- `Auto` starts on Low for the cheapest chips by name, and at the next opening
  after 40 s under 24 fps (`wb.quality.struggled.v1`). Slow tools can set that
  too: a reused browser profile may come back on Low.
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
- The flat staff has its own paper, nearly solid and lit like the notes (run 444). After any
  change to staff, note or sky colours run `staff-contrast.mjs` (60 s).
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
- Loudness is measured, not reasoned (run 439): `mix.ts` and `adaptive.ts`
  compare like with like, `audio/output.ts` sets what is heard, each voice has a
  `level`. After any change to a sound run `phone-mix.mjs` (25 s, no build).
  Browser checks: listen over 0.5 s or more, or slow frames hide every attack.

**Learning** (run 445)
- A hit teaches only if `core/attention.ts` says so: in time, and at most one of the last
  eight taps on nothing. Never show or hint at this. Run `who-learns.mjs` (80 s).
- A note that goes by takes back one of today's steps (`passedBy`, run 447), only while
  somebody plays. `sittingCap` is a day's most. A sitting ends after 4 h away, not when
  the app closes. After any change `monthOfWalking.test.ts` says which leg letters go on.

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
- Words over the road stand on `shade` in `Hud.ts` (run 450). After any change to them, the
  purse, the bottom marks or the sky run `word-contrast.mjs` (45 s; `SIGN=1` for the sign).
- The journal has one waiting slot (`sayAfter`). Lines hold for their reading
  time, so two lines sent together replace each other unless one waits.
- A line that can be up while notes move is 12 words at most, and a test says so
  (`roadWords.test.ts`, run 436). The journal keeps the full telling for the
  fire: record the long line, `say` the short one.
- A meeting (run 441) has two tellings in `encounters.ts`: `said`, 12 words at most,
  on the road; `line`, whole, at the fire. It stops for 5 to 7 s. A gift is a picture
  (`core/gifts.ts` says which, `ui/giftMark.ts` draws it) under the line and again
  on tonight's page, read back out of the journal's own words. A new gift needs
  both, and a test says so. Run `meeting-gift.mjs` (30 s).
- Taps are ignored for the first moment of a meeting or a busk's end (`holdGuardSec`):
  they were meant for notes. A new kind of stop must set it, or answer them as a view does.
- A view (run 446) is `core/viewTune.ts`: the tune's last line plays itself, a tap plays
  the next note, each note is a bird (`actors/Flock.ts`, one draw, no program of its
  own; places in `viewStaging.ts`). Nothing there is judged. Run `view-stop.mjs` (50 s).
- On the walk (run 448) `core/roadAnswer.ts` says when a finished line is answered and
  `Flock.scatter` flies it. Not within 18 m of a stop. Run `road-answer.mjs` (60 s).
- A busk ends in `finishBusk`: staff off, people cheer (`Traveller.setCheer`),
  one short line, about 3 s of `holdSec`. The stop is marked visited there, not
  in `resume`. `holdSec` stands still behind an open menu. Run `busk-end.mjs`.
- Seeded days are shared: add no random draw to a day's sequence, or
  everyone's meetings move.

- **Less motion and screen readers** (run 451). `core/calm.ts` is the phone's own wish; a new
  camera move goes through `setMood`, which cuts when it is on. A thing to press needs a role
  and a name, `aria-hidden` while faded out, and only a `pointerdown`: `ui/helperTap.ts`
  turns a screen reader's click into one. Run `calm.mjs` (45 s).
- Every font size goes through `type(px)` in `ui/textScale.ts` (run 443): the phone's
  own setting, 1 to 1.5. The shell turns the web view's zoom off and passes the
  number (`BardText`; iOS needs its own, M18). A box that holds words must grow by
  `HudChrome.text`. Run `big-text.mjs` (20 s a size); `TEXT=1.5` works on any tool.

**Coming back** (run 438)
- No menu at the door. A sign (`core/roadSign.ts` says what, `ui/roadSign.ts`
  draws it) names the road and one new thing, over a road that is ready to play.
  Any tap puts it away *and* plays the waiting note; so does any journal line or
  menu. Nobody back at the fire gets one.
- Its one button is the other bookmark, and only if that one has a journey.
  Whose book it is, the saved copy and the picture quality end the songbook.
- "New today" asks the walk's own rotation (`newTuneOn`). Change `roadSong` and
  this must follow. Run `day-two.mjs`.

**The bottom row** (runs 433, 435)
- Three marks, 48 px each: case, sound switch, songbook (`hudChrome`). They take
  taps, so the road loses those three spots. Put nothing more in it. The case
  is not drawn while it would hold one thing (a new player).
- The case and the book open on one solid page (`ui/menuPage.ts`, sized by
  `menuPageLayout`). While it is up the bard stands and the next note waits
  (`holdForMenu`); it never shuts itself. A tune or instrument chosen there
  opens with its first note waiting. Anything new to choose goes on that page.
  Run `songbook.mjs`.
- The switch hangs on the host above every screen, and moves to the left edge
  over the practice staff (`practiceSoundBox`), whose lowest note is under it.
- The practice staff's buttons (run 442) are placed by `practiceLayout`, which tests
  hold to 48 px, the lower half and clear of every place. Three beside "Back" is
  what a 360 px row holds. Its backdrop is solid. Run `practice.mjs` (35 s).
- The tick on a hit is `core/touchTick.ts`; the shell provides `BardTouch`. iOS
  needs its own (M18). A browser has none, on purpose.

**The fire** (runs 431, 434)
- One offer at a time, on the button beside "Walk on" (`fireOffer`): the line
  first, then by heart when a tune is carried. Only the festival eve still
  starts on a tap anywhere.
- The line's rules are `core/fireLine.ts`, its screen `ui/fireLineScreen.ts`. It
  feeds the scaffold through `askedByName` only, once a place a line (run 437).
  Change the songs, their order or the fade and `monthOfWalking.test.ts` answers.
  Run `fire-line.mjs`
  (`ONLY=small`, about 30 s a screen).
- Everything the evening says is on tonight's page; nothing goes in the journal
  at camp. It opens 2 s after sitting down, or on a tap.
- Taps meant for the last notes are ignored for 0.8 s, and the page ignores
  taps for its first 0.9 s. Keep both, or the page folds unseen.
- A long page hides plain moments, then gifts, then shrinks its type (`Hud.layoutPage`).
  Adding a line costs a moment on a 360-wide phone. Run `camp-page.mjs`.

**The road**
- A leg is 570-720 m (run 429). `src/core/legPace.test.ts` turns that and its
  stops into minutes; change the length, the stops or `WALK_SPEED` and it
  answers. `NOMINAL_DAY` in `instruments.ts` must follow, or unlocks drift.
- Tools' posed `s` values were scaled by 0.43 to fit. `frame-quality.mjs` is
  pinned to 2026-10-09, whose road is river, forest, village in that order.

**Saves**
- Safari deletes a site's saves after 7 days away unless it is on the home
  screen. iOS needs its own `BardShelf` (M18).
- A file goes out through `core/phoneFiles.ts` (run 449), never a download link. A new
  save key belongs in `keepsake.ts`'s list. Open a file picker through `whenFingerLifts`.
  Run `keepsake.mjs` (70 s).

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
- The emulator check reconnects by itself if the debugger drops. "The app died" or
  "started again" is real.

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

**Run 451** (2026-12-25, area: first minutes, second in a row). **M17 done: less motion,
and names.** With "remove animations" on, the camera cuts to each stop where it used to
swing (112 degrees at the camp). A screen reader can name and press the road, the marks, the
pages and the buttons. *Decided:* no mirrored layout for a left thumb (DESIGN changelog).
*Not known:* TalkBack or VoiceOver in a real hand.
