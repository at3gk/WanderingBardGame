# STATE

Run counter: **465**. Next first-time-player review: run **474**.

Under 15 KB (tested). Older runs ("STATE.md's run-N handoff"): search `docs/archive/state-log.md`.

## Where things stand

- The web game is live and plays start to finish. 1903 tests; about 1.13 MB of JS.
- The Android test app is rebuilt by every push to main that changes more than notes:
  https://github.com/at3gk/WanderingBardGame/releases/tag/android-test
  Only ever run on an emulator, as is the release app.
- The iPhone app (run 452) has only run on a simulator.

## Next

Run 466: M35 (not first minutes: 464 and 465 were). Then M38. M12 waits for a phone.

## Needs human playtest

PLAYTEST.md has every open question (Round 8). These change what gets built next:
1. On a real phone, is the walk smooth, and does it get hot? Which phone?
   (runs 421-422, 440; the last of M12)
2. Do letters fade too fast for a child? Slower since run 447; a simulation chose
   the pace, no child has. (Round 4; sets `FIRST_SITTING_CAP`)
3. Take a call, lock the phone, pull the headphones out: is it silent while you
   are away, and does the tune come back when you tap? (run 430)

## Blocked on human

`docs/store/release.md` is the list, in order: play it on a phone, hand it to a child, a
Google Play account, the upload key, a closed test (12 testers, 14 days), price, submit.
- iPhone, later: the same file, "The iPhone" (Apple account, four secrets, one button).
- Close old PRs #446, #409.

## Know before touching

**Rendering**
- A new part in a merged mesh needs `made('<surface>', ...)`, or it wears the
  material's own surface (run 423).
- Every ordinary surface is one shader program (`PAINTERLY_SHARED`, run 432). A new
  difference is a uniform, never a define or a constant array (Android drew nothing, run 460): a program costs a phone tens of ms. `first-tap.mjs` has a budget.
- Anything that moves must live under `actors`, or its shadow updates only
  twice a second (run 422).
- The staff, notes and sparks sit on `NOTATION_LAYER`, drawn after the blur so they stay sharp.
- If a phone struggles, lower `renderScale` and `detailReachM` in
  `POST_BY_TIER` first. Never change quality in the middle of a session.
- How often to draw is `framePace.ts` (run 440): 60 moving, 30 when `RoadStage.looking`
  says calm for 3 s, 1 a second behind a practice screen, a steady 30 on a phone
  that can't hold 60. A new full-screen thing that hides the road is `covered`.
  Run `frame-pace.mjs` (10 s).
- `Auto` starts on Low for the cheapest chips, and next time after 40 s under 24 fps.

**Camera and staff**
- One staff (runs 427, 458), the **flat staff** (`flatStaff` in `SongNotes.ts`): camera space,
  level, barline at the left, notes from the right, always drawn over the world. Two layouts,
  and `core/frameShape.ts` says which: edge to edge under the bard, or on a frame wider than
  1.2 a sheet along the foot between the corner marks. `placeStaff` stands it on
  the frame each frame; the paper is rebuilt only when its shape changes. Tools must pass its
  points through `notes.laneToWorld`.
- Portrait is a different shot, not a narrower one. A mood without its own
  `tall` entry in `CameraRig.ts` has its `side` halved, which has broken three shots.
- After any camera change run `note-lead.mjs` and `busk-frame.mjs`.
- The walk and the busk aim low (`WITH_STAFF_AIM_M`, runs 454 and 458), so the bard and the
  instrument in his hands stand clear of the staff. After a change to either shot, the
  playing carry or `Bard.update` run `walk-plays.mjs` (40 s).
- A note's drawn position is also the timing cue: never nudge one near the barline.
- The flat staff has its own paper, nearly solid and lit like the notes (run 444). After any
  change to staff, note or sky colours run `staff-contrast.mjs` (60 s), and with `VIEWPORT=844x390`.
- The clef (run 455) is one drawing, `core/clef.ts`, used by all three staves. On the flat
  staff `clefSpanM` keeps it left of the key and of notes gone by, and moves the barline
  right to fit.

**Timing and audio**
- One touch is one tap: `ui/helperTap.ts` owes each finger one click, however late. `presses:` in
  the iPhone log lists them.
- Every note played calls `Bard.pluck`: one stroke, and it keeps the instrument in his
  hands on the walk for `HANDS_HOLD_SEC`.
- Taps are judged where the finger landed and against what the ear hears
  (`core/inputLag.ts`, `audio/heardClock.ts`). Windows: perfect 120 ms, good
  240 ms, in `DEFAULT_PERFORMANCE_CONFIG`.
- The tune waits (`core/tuneWait.ts`, run 428): `tuneNowMs` never passes the
  note being waited for, on opening the game and whenever the bard has stopped.
  Calling `pose` switches waiting off. A tool that taps by its own clock must
  tap a waiting note late, or call `stage.wait.cancel()`.
- Blooms and sparks run on `SongNotes.fxMs`, not the tune clock, which can stop.

- The sound switch (run 433) is the gain on `master`, never a stopped context:
  the tune is timed by the audio clock. Send every new sound through `master`.
- Loudness is measured (run 439): `mix.ts` and `adaptive.ts`
  compare like with like, `audio/output.ts` sets what is heard, each voice has a
  `level`. After any change to a sound run `phone-mix.mjs` (25 s, no build).

**Learning** (run 445)
- A hit teaches only if `core/attention.ts` says so: in time, and at most one of the last
  eight taps on nothing. Never show this. Run `who-learns.mjs` (80 s).
- A note that goes by takes back one of today's steps (`passedBy`, run 447), only while
  somebody plays. `sittingCap` is a day's most. A sitting ends after 4 h away, not when
  the app closes. `monthOfWalking.test.ts` says which leg letters go on.

**Interruptions** (run 430, the block of that name in `RoadStage.ts`)
- One rule for all: `leave` saves and suspends the sound, `comeBack` lets the
  next note wait. A new mode with a tune must read its time through
  `tuneNowOrHeld` and call `stopWaiting` when it ends.
- With no sound the tune runs on the game's clock (`tuneAnchorSec` is NaN), and
  goes back by itself (`audio/soundWatch.ts`). Never trust `ctx.state` alone.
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
  fire: record the long, `say` the short.
- A meeting (run 441) has two tellings in `encounters.ts`: `said`, 12 words at most,
  on the road; `line`, for the fire. It stops for 5 to 7 s. A gift is a picture
  (`core/gifts.ts` says which, `ui/giftMark.ts` draws it) under the line and on
  tonight's page. A new gift needs both, and a test says so. Run `meeting-gift.mjs` (30 s).
- The first meeting of a journey (run 465, `keepsCompany`) is somebody seen: the shared roll if it
  is, else drawn again. On a tall phone animals stand a third nearer (`animalRadius`). After a change run `first-meeting.mjs` (45 s), `meeting-frame.mjs`.
- Taps are ignored for the first moment of a meeting or a busk's end (`holdGuardSec`):
  they were meant for notes. A new kind of stop must set it, or answer them as a view does.
- A view (run 446) is `core/viewTune.ts`: the tune's last line plays itself, a tap plays
  the next note, each note is a bird (`actors/Flock.ts`, one draw, no program of its
  own; places in `viewStaging.ts`). Nothing there is judged. Run `view-stop.mjs` (50 s).
- On the walk (run 448) `core/roadAnswer.ts` says when a finished line is answered and
  `Flock.scatter` flies it. Not within 18 m of a stop. Run `road-answer.mjs` (60 s).
- A busk's crowd only grows (`tickBuskCrowd`, run 464), by notes played. Run `busk-gathers.mjs` (45 s).
- A busk ends in `finishBusk`: staff off, people cheer (`Traveller.setCheer`),
  one short line, about 3 s of `holdSec`. The stop is marked visited there, not
  in `resume`. `holdSec` stands still behind an open menu. Run `busk-end.mjs`.
- A new random draw moves everyone's meetings: seeded days are shared.
- Less motion (run 451): a camera move goes through `setMood`, which cuts when
  `core/calm.ts` says so. Anything pressed needs a role, a name and `aria-hidden` while
  faded; `ui/helperTap.ts` makes a screen reader's click a touch. Run `calm.mjs` (45 s).
- Every font size goes through `type(px)` in `ui/textScale.ts` (run 443): the phone's
  own setting, 1 to 1.5. The shell turns the web view's zoom off and passes the
  number (`BardText`). A box that holds words must grow by
  `HudChrome.text`. Run `big-text.mjs` (20 s a size); `TEXT=1.5` works on any tool.

**Coming back** (run 438)
- No menu at the door. A sign (`core/roadSign.ts` says what, `ui/roadSign.ts`
  draws it) names the road and one new thing, over a road that is ready to play.
  Any tap puts it away *and* plays the waiting note; so does any journal line or
  menu. Nobody back at the fire gets one.
- Its one button is the other bookmark, and only if that one has a journey.
  Whose book it is, the saved copy and the picture quality, then Privacy, end the songbook.
- "New today" asks the walk's own rotation (`newTuneOn`). Change `roadSong` and
  this must follow. Run `day-two.mjs`.

**The bottom row** (runs 433, 435)
- Everything made of words hangs on one sheet, scaled up past a 600 px short side (`ui/bigScreen.ts`, run 461). Lay out
  by `pageViewport()`; divide measured px by `pageScale()`; what takes taps sets `pointerEvents: 'auto'`.
- The purse, top right, is not drawn while empty (run 456).
- Three marks, 48 px each: case, sound switch, songbook (`hudChrome`). They take
  taps, so the road loses those three spots. Put nothing more in it. On a wide screen the switch is
  in the left corner under the case, as the staff has the middle (run 458). The case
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
- The tick on a hit is `core/touchTick.ts`; the shell provides `BardTouch`.
  A browser has none.

**The fire** (runs 431, 434)
- One offer at a time, on the button beside "Walk on" (`fireOffer`): the line
  first, then by heart when a tune is carried. Only the festival eve still
  starts on a tap anywhere.
- The line's rules are `core/fireLine.ts`, its screen `ui/fireLineScreen.ts`. It
  feeds the scaffold through `askedByName` only, once a place a line (run 437).
  Change the songs, their order or the fade and `monthOfWalking.test.ts` answers.
  Run `fire-line.mjs`
  (`ONLY=small`, about 30 s a screen).
- The evening speaks only on tonight's page, 2 s after sitting down or on a tap.
- Taps meant for the last notes are ignored for 0.8 s, and the page ignores
  taps for its first 0.9 s. Keep both, or the page folds unseen.
- The page leads with pictures (run 456, `ui/pageMarks.ts`); a new instrument or land needs one.
  Too long, it drops the story, the rest line, type size, then a gift's name, and a picture
  last (`Hud.layoutPage`). A row there is `flex`: never reset its `display` to ''.
  Run `camp-page.mjs`, and again with `TEXT=1.5 ONLY=phone-small`.

**The road**
- A leg is 570-720 m (run 429). `src/core/legPace.test.ts` turns that and its
  stops into minutes; change the length, the stops or `WALK_SPEED` and it
  answers. `NOMINAL_DAY` in `instruments.ts` must follow, or unlocks drift.

**Saves**
- Safari deletes a site's saves after 7 days away unless it is on the home
  screen. The iPhone app has its own shelf.
- A file goes out through `core/phoneFiles.ts` (run 449), never a download link. A new
  save key belongs in `keepsake.ts`'s list. Open a file picker through `whenFingerLifts`.
  Run `keepsake.mjs` (70 s).

**The app**
- Icons and opening screens come from `tools/mark.mjs` alone. After the look changes, draw the
  store pictures again (`store-shots.mjs`, a set at a time).
- Two builds: `npm run build` (web, `dist`) and `npm run build:app` (phone,
  `dist-app`, relative paths, no service worker). `IS_APP` tells them apart.
- The Capacitor CLI needs Node 24. The apps are built and run only in Actions (`android.yml`, `ios.yml`); the job
  logs hold screenshots as base64 (SHOT-BEGIN). Neither is a required check, so open app
  changes as a draft PR and mark it ready when both are green.
- The two shells are twins (`MainActivity.java`, `BardViewController.swift`; a test says so). A page on iOS can't wait for the app's answer, so what it
  asks for is written into it before it starts (`offer`). Checks: `ios/App/Smoke`.
- The release build has no key in Gradle, on purpose; `android.yml` signs it. Version 1.0 is
  written in `build.gradle` and the Xcode project, and a test says they match.
- `ios-release.yml` runs only by hand and must stay so (a test says so). It signs at the export, not before.
- Never change `android/app/debug.keystore` or the app id: phones would refuse
  the update and lose the walk.

**Settled**
- Song melodies need a public domain source, checked note by note.

## In this container

- `npm ci`, `npm run build`, then `npx vite preview --port 4173 &`.
- `export PLAYWRIGHT_PATH=$(npm root -g)/playwright`, then run tools in place:
  `node tools/<name>.mjs`. `tools/README.md` describes each one.
- Play: `play-stretch.mjs` (`SHOTS=1`, `RETURNING=1`, `NEAR_CAMP=60`), then look. Check several days (`DAYS=6`).
- Headless Chromium draws in software: trust draw counts, not frame times. One browser
  check at a time. `first-tap.mjs` can read 5.7 s here: compare with an old build first.
- A pull request must be up to date with main. A workflow sets auto-merge; confirm it and
  the deploy.

## Recent runs

**Run 465** (2026-12-25, area: first minutes). **Somebody to meet on a first walk** (M34). Half of all first
meetings were weather: he stopped, and a child saw nobody. *Done:* the first is always a person or animal
in plain sight. Animals were tiny, and off a phone's edge for 2 s of a 5 s stop: they stand nearer. *Left:* M38.
