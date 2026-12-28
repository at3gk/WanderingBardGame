# STATE

Run counter: **537**. Next review: run **542**.

## Where things stand

- Live on the web. 2218 tests; 1.04 MB of JS.
- Android test app, rebuilt by each push of code:
  https://github.com/at3gk/WanderingBardGame/releases/tag/android-test
  Emulators only

## Next

M108 (learning again, so at most this once), then M104. No art.

## Needs human playtest

PLAYTEST.md (Round 8).
1. On a real phone, is the walk smooth, and does it get hot? Which phone? (M12)
2. Do letters fade too fast for a child? A simulation chose the pace. (`FIRST_SITTING_CAP`)
3. Take a call, lock the phone, pull the headphones out: silent, and back when you tap?

## Blocked on human

`docs/store/release.md` is the list, in order: play it on a phone, hand it to a child, a
Google Play account, the upload key, a closed test (12 testers, 14 days), price, submit.
- iPhone, later: the same file, "The iPhone" (Apple account, four secrets, one button).
- Close #446, #409

## Know before touching

**Rendering**
- A part in a merged mesh needs `made('<surface>', ...)`, or it wears the
  material's own surface.
- Every ordinary surface is one shader program (`PAINTERLY_SHARED`, run 432). A new
  difference is a uniform, never a define or a constant array (Android drew nothing, run 460): a program costs a phone tens of ms.
  `side` is a define too: `twoSided`, not `DoubleSide`, on a lone mesh. Budget: `first-tap.mjs` (`QUICK=1`).
- `#opening` (`index.html`) is up till the second frame. The build drops three's lit materials (`pruneShaders.ts`).
- The first half second is plain (`render/lateStart.ts`). Grain comes after it
  (`DetailMaker`). `App.linkEarly` must match the real materials (`first-tap.mjs` says).
- Far haze copies the painted hill (`hill` in `painterly.ts`, `nearRidge` in `sky.ts`): change both, run `far-trees.mjs`.
- Water needs `aFilm`. Movers live under `actors`, or their shadows lag.
- The staff, notes and sparks sit on `NOTATION_LAYER`, drawn after the blur so they stay sharp.
- A sky key's hue past 35 is lemon. Sky changed: `sky-hues.mjs`, twice (its header).
- How often to draw is `framePace.ts`: 60 moving, 30 when `RoadStage.looking`
  says calm for 3 s, 1 a second behind a practice screen, a steady 30 on a phone
  that can't hold 60. A new full-screen thing that hides the road is `covered`.
  Run `frame-pace.mjs`.
- `Auto` starts Low on cheap chips or a slow walk.

**Camera and staff**
- One staff, the **flat staff** (`flatStaff` in `SongNotes.ts`): camera space,
  level, barline at the left, notes from the right, always drawn over the world. Two layouts
  (`core/frameShape.ts`): edge to edge under the bard, or on a frame wider than
  1.2 a sheet along the foot between the corner marks. `placeStaff` stands it on
  the frame each frame; the paper is rebuilt only when its shape changes. Its points go through `notes.laneToWorld`.
- In portrait a mood with no `tall` entry in `CameraRig.ts` has its `side` halved.
- Camera changed: `note-lead.mjs`, `busk-frame.mjs`.
- The walk and busk aim low (`WITH_STAFF_AIM_M`), so his hands stand clear of the
  staff. After a change to either shot or `Bard.update` run `walk-plays.mjs`.
- Each instrument has its own row in `CARRIES` (`Bard.ts`): place, size, hands, how far it drops at a busk (`low`).
  `INSTRUMENT=<id> busk-faces.mjs`.
- A note's length is drawn by `core/noteShape.ts`.
  Bar lines: `barLineAt` in `SongNotes.ts`, off `opensBar` in `core/song.ts`.
- A note's position is the timing cue: never nudge one near the barline.
- Staff, note or sky colours changed: run `staff-contrast.mjs`, and with `VIEWPORT=844x390` and `INSTRUMENT=reed-flute`. Heads: `HEAD_LUMINANCE`.

**Timing and audio**
- One touch is one tap: `ui/helperTap.ts` owes each finger one click.
- Taps are judged where the finger landed, by what is heard
  (`core/inputLag.ts`, `audio/heardClock.ts`). Windows: perfect 120 ms, good
  240 ms, in `DEFAULT_PERFORMANCE_CONFIG`.
- The tune waits (`core/tuneWait.ts`, run 428): `tuneNowMs` never passes the
  note being waited for, on opening the game and whenever the bard has stopped.
  It waits on for whoever finds notes late (`follow`, `OutOfStep`). Run `slow-finder.mjs`.
  `pose` switches waiting off. A tool on its own clock taps late, or calls `stage.wait.cancel()`.
- A tune that starts by itself (`core/staffReturn.ts`) starts its clock below zero, so
  the first note crosses the whole paper. Run `staff-return.mjs`.
- The sound switch is the gain on `master`, never a stopped context:
  the tune is timed by the audio clock. Send every new sound through `master`.
- Each voice has a measured `level`. Run `phone-mix.mjs`.

**Learning**
- A hit teaches only if `core/attention.ts` says so: in time, and at most one of the last
  eight taps on nothing. Never shown. Run `who-learns.mjs`.
- A note that goes by takes back one of today's steps (`passedBy`, run 447), only while
  somebody plays. `sittingCap` is a day's most. A sitting ends after 4 h away, not when
  the app closes. `monthOfWalking.test.ts` says which leg letters go on.

**Interruptions**
- `leave` saves and suspends the sound, `comeBack` lets the
  next note wait. A new mode with a tune must read its time through
  `tuneNowOrHeld` and call `stopWaiting` when it ends.
- Without sound the tune runs on the game clock (`tuneAnchorSec` is NaN), and
  goes back by itself (`audio/soundWatch.ts`). `ctx.state` alone can lie.
- The web view writes `localStorage` to disk late, so the app copies every save to
  its own storage (`core/appShelf.ts`). Call `copyToShelf` after a new save path.
- A new full-screen thing must close from `RoadStage.back()`.
- Days turn at midnight **UTC**. `staysOnRoad` keeps a walk left under 4 hours ago on its road.

**Words**
- All words lie on `ui/paper.ts`, tinted by the sky; only buttons are dark. Pictures there
  are edged in ink (`INK_EDGE`). The journal lies over the fire's page. Run `word-contrast.mjs` (`SIGN=1`).
- A line up while notes move is 12 words at most (`roadWords.test.ts`): record the long for the fire, `say` the short.
- A meeting is told twice: `said`, 12 words at most; `line`, for the fire. A gift is a picture
  (`core/gifts.ts` says which, `ui/giftMark.ts` draws it) under the line and on
  tonight's page. A new gift needs both. Run `meeting-gift.mjs`.
- The first meeting, and four after weather, are somebody seen (`wantsCompany`). A new one must be seen (`isSeen`). On a tall phone animals stand a third nearer (`animalRadius`).
  Run `first-meeting.mjs`.
- Who a traveller is: `core/meetingCast.ts`, held to the words by a test; how they
  look: `actors/meetingLooks.ts`. Long animals stand side-on (`GLANCE`; `DOG_LOOK`).
- The grey dog goes along, then sits (`core/escort.ts`). Free road: 0.8 m left, 3 m on. `dog-walks.mjs`.
  `animal-leaves.mjs`.
- Figures have `fill` (a uniform): light on the shaded side. Run `HOURS=0.6,0.95 who-is-met.mjs`.
- At a meeting a tap is the tune's next note, from where the walk broke off; a line played ends the
  stop, and so does no tap. `core/meetingTune.ts` says who joins in, by id; an animal needs `heard` (`sing` is its own note). Some travellers
  hold up a coin (`rollPay`, `ui/heldCoin.ts`), never with a gift; it is paid for a whole line. Run `meeting-tune.mjs`, and with `PAY=1`.
- Taps are ignored for the first moment of a busk's end (`holdGuardSec`), and from a drumming thumb
  (`core/drumming.ts`) there and at the fire. Run `drumming.mjs`.
- A view is `core/viewTune.ts`: the last line plays itself, a tap plays
  the next note, each is a bird (`actors/Flock.ts`; places in `viewStaging.ts`). Nothing there is judged. What it looks
  at is `world/viewPlace.ts`: each note pushes a mill's sails. Run `view-stop.mjs`.
- Each note played on the walk opens flowers up ahead (`actors/Blooms.ts`, `bloomPlace`), beyond the people at a stop. Run `road-flowers.mjs`.
- On the walk `core/roadAnswer.ts` says when a finished line is answered and
  `Flock.scatter` flies it. Not within 18 m of a stop. Run `road-answer.mjs`.
- A busk's crowd (3 or 4) only grows, by notes played, the last at 0.6 of the tune (`tickBuskCrowd`). Its sounds are `audio/crowdPart.ts`: stamps and claps go by the tune's beats, hums only by
  notes played. Sounds go out 0.15 s early; `onBeat` shows them when heard. Run `busk-gathers.mjs`.
- A tune's bars start at `firstBarMs`, never at zero. Run `band-bars.mjs`.
- A busk stands two people each side of him (`roadStaging.ts`). Run `busk-faces.mjs`.
- The first listener waves from the busk from 130 m off (`updateWaiting`). Run `busk-ahead.mjs`. As he leaves they walk home (`homewardSpeed`); the elder sits. Run `busk-leave.mjs`.
- Met again: `core/meetingAgain.ts`, by turns with the first telling (`journey.toldOnce`): other words, a wave, a young one
  (`actors/young.ts`). Run `AGAIN=1 who-is-met.mjs`.
- Who was met lately: `journey.met`. Songs played: `known` (walk counts: pinned only). Instruments: `fire` in `instruments.ts`. Run `week.mjs`, in halves.
- A new draw: its own `subSeed`.
- A busk ends in `finishBusk`: about 3 s of `holdSec`, which stands still behind an open menu. Its words: `core/buskWords.ts`. Run `busk-end.mjs`, and `PLAYED=1,3,5`.
- Less motion: a camera move goes through `setMood`, which cuts when
  `core/calm.ts` says so (Android: `BardMotion`). Anything pressed needs a role, a name and `aria-hidden` while
  faded; `ui/helperTap.ts` makes a screen reader's click a touch. Run `calm.mjs`.
- Every font size goes through `type(px)` in `ui/textScale.ts`: the phone's
  own setting, 1 to 1.5. The shell passes it (`BardText`). A box that holds words must grow by
  `HudChrome.text`. Run `big-text.mjs`; `TEXT=1.5` works on any tool.

**Coming back**
- A sign (`core/roadSign.ts`, `ui/roadSign.ts`) names the road and one new thing, over a road ready to play.
  A tap puts it away *and* plays the note. None at the fire.
- Its buttons: the other bookmark, if that has a journey; and what the last fire gave
  (`newlyFound`, run 499), at night too; from the third fire, a cloak (`CLOAK_FIRE`). Never put in his hands unasked.
  The songbook's own last page (`keepingMenu`) has the rest, Privacy last.
- After four notes, what was in the case (`core/caseLeft.ts`, run 517), one a leg. `case-left.mjs`.
- "New today" asks the walk's own rotation (`newTuneOn`). Change `roadSong` and
  this must follow. Run `day-two.mjs`.

**The bottom row**
- Everything made of words hangs on one sheet, scaled up past a 600 px short side (`ui/bigScreen.ts`, run 461). Use
  `pageViewport()`; divide measured px by `pageScale()`; what takes taps sets `pointerEvents: 'auto'`.
- Three marks, 48 px: case (once it holds two things), sound, songbook (`hudChrome`). Add none.
- The case and the book open on one solid page (`ui/menuPage.ts`, sized by
  `menuPageLayout`). While it is up the bard stands and the next note waits
  (`holdForMenu`); it never shuts itself. What is chosen there opens with its first note waiting.
  Every row needs a picture (`tuneMarks.ts`, `doorMarks.ts`). Run `songbook.mjs`, `picture-quality.mjs`.
- `practiceLayout` places the practice buttons. Run `practice.mjs`.
- The purse keeps from day to day and opens the cloaks (`core/cloaks.ts`, `Bard.setCloak`: colours only).
  It opens once the case does. Run `cloaks.mjs`.

**The fire**
- One offer at a time, beside "Walk on" (`fireOffer`): the line
  first, then by heart (`core/byHeart.ts`): the pinned tune, or one heard on three roads
  whose letters have gone. The ink leaves as it is played. Run `by-heart.mjs`.
- The festival: `festivalPlace` is `edge`, then `stage`. Crowd: `listenerSlots`, off `stageAt`. Run `festival-eve.mjs` (`LOOK=1`).
  Counted from `festivalAt`. Then `ui/choiceCard.ts`. Run `festival-end.mjs`, both with `AGAIN=1`.
- The line's rules are `core/fireLine.ts`, its screen `ui/fireLineScreen.ts`. It
  feeds the scaffold through `askedByName` only, once a place a line.
  Change the songs, their order or the fade: `monthOfWalking.test.ts` answers.
  Run `fire-line.mjs` (`ONLY=small`).
- Taps are ignored for 0.8 s, and by the page for its first 0.9 s (4 s if drumming).
- The page leads with pictures (run 456, `ui/pageMarks.ts`); a new instrument or land needs one.
  Too long, `Hud.layoutPage` drops things in order. A row there is `flex`: never reset its `display` to ''.
  Run `camp-page.mjs`, and again with `TEXT=1.5 ONLY=phone-small`.
- The camp is pitched 110 m short of him (`comeToCamp`): a far glow, a wide light (`setAcross`), the shot turned
  to it (`glanceToward`), no tree in between (`hidesFire`). No three.js lights: one relinks every shader. Run `fire-ahead.mjs`.
- A moon or green light stands over some fires (`core/fireSky.ts`), never where an instrument is found; the page then waits 4 s. Run `fire-sky.mjs`.
- A night road has a plain moon (`hangRoadMoon`, run 511). Its hour wraps at midnight: evening things must hold past 0. Run `moonlit-road.mjs`.

**The road**
- The lane is two worn tracks with grass between: `RUT_DEPTH_M`, `RUT_SHADE`, `CROWN_GREEN`. Deeper goes black
  at evening. Then run `staff-contrast.mjs`, `first-puddles.mjs`.
- Stops stand 70 to 150 m apart after the busk (`buildStops`, run 525).
- A leg's first picture shows whole trees (`openingTreeFit`). After trees, dawn or the walk's camera run `opening-frame.mjs`.
- Where trees stand: `treeOffset` (a wood crowds the lane, not at stops) and `inView`. After either run
  `meeting-frame.mjs` (`DAYS=9 STOPS=2 STRICT=1`) and `view-stop.mjs`.
- Houses (`cottageSites`) keep clear of stops and views. Run `village.mjs`.

**Saves**
- Safari deletes a site's saves after 7 days away; the iPhone app has its own shelf.
- A file goes out through `core/phoneFiles.ts`, never a download link. A new
  save key goes in `keepsake.ts`'s list. Open a file picker through `whenFingerLifts`.
  Run `keepsake.mjs`.

**The app**
- Icons: `tools/mark.mjs`. Store pictures: `store-shots.mjs`, a set at a time (`ipad` 15 min).
- Two builds: `build` (web, `dist`), `build:app` (phone, `dist-app`, no service worker); `IS_APP` tells.
- The Capacitor CLI needs Node 24. Apps are built only in Actions (`android.yml`, `ios.yml`); the
  logs hold screenshots as base64. `android-smoke.mjs` exits 75, and is asked once more, when
  the emulator froze. Neither is required, so open app
  changes as a draft PR and mark it ready when both are green.
- The two shells are twins (`MainActivity.java`, `BardViewController.swift`; a test says so). A page on iOS can't wait for the app's answer, so what it
  asks for is written in before it starts (`offer`). Checks: `ios/App/Smoke`.
- The release build has no key in Gradle, on purpose; `android.yml` signs it. Version 1.0 stands
  in `build.gradle` and the Xcode project.
- `ios-release.yml` runs only by hand and must stay so.
- Never change `debug.keystore` or app id.

## In this container

- `npm ci && npm run build`, `npx vite preview --port 4173 &`.
- `export PLAYWRIGHT_PATH=$(npm root -g)/playwright`, then
  `node tools/<name>.mjs`.

## Recent runs

**Run 537** (2026-12-28, area: learning). **Darker note heads** (M107). The lute's and flute's were the palest. Dusk,
phone on its side: 3.03 to 3.54 on the paper, letters 4.89 to 6.05. Upright: 3.34 to 4.09.
