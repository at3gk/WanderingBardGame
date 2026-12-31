# STATE

Run counter: **603**. Next review: run **608**.

## Where things stand

- Web. Android, each push:
  https://github.com/at3gk/WanderingBardGame/releases/tag/android-test

## Next

M183.

## Needs human playtest

PLAYTEST.md
1. On a real phone: smooth? Hot? Which phone? (M12)
2. Letters fade too fast for a child?
3. A call, a podcast: silent, back at a tap?

## Blocked on human

`docs/store/release.md` is the list: play it, hand it to a child, a
Google Play account, the upload key, a closed test (12 testers, 14 days), price, submit. iPhone too.
- Close #446, 409

## Know before touching

**Rendering**
- A part in a merged mesh needs `made('<surface>', ...)`.
- Surfaces: one shader program (`PAINTERLY_SHARED`). A difference is a uniform, never a define or constant array (Android drew nothing).
  `side` is a define too: `twoSided`, not `DoubleSide`, on a lone mesh. `first-tap.mjs` (`QUICK=1`).
- `#opening`: up till frame two. The build drops lit materials (`pruneShaders.ts`).
- First 0.5 s: plain (`render/lateStart.ts`). `App.linkEarly`.
- Far haze copies the painted hill (`hill` in `painterly.ts`, `nearRidge` in `sky.ts`): change both, run `far-trees.mjs`.
- `src/late.ts` is a second download, after the road (camp, practice, saves, postcard): import those as types only,
  use `lateParts`. `late-part.mjs`. `pruneParts` drops parts of three.
- `Auto`: Low on cheap chips.
- Grass: `patchAt`. One chunk a frame: `crossing.mjs`.
- Only rivers are water (`waterSample`: its shader, early). Whole from its land's first metre; bends in at meetings, round houses and views (`buildRiverProfile`). One goes under the lane (`world/bridge.ts`; side: `riverSideAt`): `BRIDGE=1 river-seen.mjs`, `bridge-heard.mjs`. Movers: `actors`.
- The staff, notes and sparks: `NOTATION_LAYER`, drawn after the blur.
- Drawing rate, `framePace.ts`: 60, 30 when `looking`
  is calm for 3 s or the phone can't hold 60, 1 a second behind the practice staff. Full-screen things: `covered`.
  `frame-pace.mjs`.

**Camera and staff**
- One **flat staff** (`flatStaff` in `SongNotes.ts`): camera space,
  level, barline at the left, notes from the right, always drawn over the world. Layouts
  (`core/frameShape.ts`): edge to edge under the bard, or past 1.2 wide a sheet along the foot. `placeStaff` stands it on
  the frame each frame; the paper is rebuilt only when its shape changes. Its points go through `notes.laneToWorld`.
- In portrait a mood with no `tall` entry in `CameraRig.ts` has its `side` halved.
- The walk and busk aim low (`WITH_STAFF_AIM_M`): his hands clear the staff. After:
  `walk-plays.mjs`, `note-lead.mjs`, `busk-frame.mjs`.
- Each instrument has its own row in `CARRIES` (`Bard.ts`): place, size, hands, how far it drops at a busk (`low`).
  `INSTRUMENT=<id> busk-faces.mjs`.
- Bar lines: `barLineAt` in `SongNotes.ts`, off `opensBar` in `core/song.ts`.
- A note's place is its timing: never nudge one.
- Staff, note or sky colours changed: run `staff-contrast.mjs`, and with `VIEWPORT=844x390`, `INSTRUMENT=reed-flute`.

**Timing and audio**
- One touch, one tap: `ui/helperTap.ts`.
- Taps: judged where the finger landed, by what is heard
  (`core/inputLag.ts`, `audio/heardClock.ts`). Windows: perfect 120 ms, good
  240 ms, in `DEFAULT_PERFORMANCE_CONFIG`.
- The tune waits (`core/tuneWait.ts`): `tuneNowMs` never passes the
  note being waited for, on opening and whenever the bard has stopped.
  It waits on for late finders (`follow`, `OutOfStep`). `slow-finder.mjs`.
  `pose` switches waiting off.
- A tune that starts by itself (`core/staffReturn.ts`) starts below zero: its
  first note crosses the paper. `staff-return.mjs`.
- The sound switch is the gain on `master`, never a stopped context (it is the clock).
- The walk rests a bar each 30 s (`breath` in `core/walk.ts`), then goes on or over to a second tune (`turnWalkTune`). Indexes run on: count with `sungIndex`. `second-tune.mjs`.
- Each voice has a `level`, each land 12 dB under the tune. `phone-mix.mjs`.

**Learning**
- `tunesOfLeg` (`songChoice.ts`): legs 1 to 3 are set; then the twelve by halves, none two legs running. From 14 Book Two opens (`bookTwoTune`). Ask `songOnRoad`. Only the busk repeats the first.
- A tune's note finds its place through `stepInKey`, never `staffStepAt` (an F♯ is null). `keyed-letters.mjs`.
- A hit teaches only if `core/attention.ts` says so: in time, and at most one of the last
  eight taps on nothing. Never shown. `who-learns.mjs`.
- A note that goes by, or that the tune had to wait for (`TuneWait.sought`), takes back two of today's steps (`passedBy`), only while
  somebody plays. `sittingCap` is a day's most. A sitting ends after 4 h away. `monthOfWalking.test.ts` says which leg letters go on.

**Interruptions**
- Audio focus: `core/soundTurn.ts` (Android), never with the switch off; losing it is `hush`. iPhone: `audioSession.ts`.
- `leave` saves and suspends the sound, `comeBack` lets the
  next note wait. A new mode with a tune reads its time through
  `tuneNowOrHeld`, and `stopWaiting` when it ends.
- Without sound it runs on the game clock (`tuneAnchorSec` is NaN), and
  goes back by itself (`audio/soundWatch.ts`). `ctx.state` alone can lie.
- The web view writes `localStorage` to disk late, so the app copies every save to
  its own storage (`core/appShelf.ts`). Call `copyToShelf` after a new save path.
- New full-screen things close from `RoadStage.back()`.
- Days turn at midnight **UTC**; a walk left < 4 h ago goes on (`staysOnRoad`).

**Words**
- All words lie on `ui/paper.ts`; only buttons are dark. Pictures: `INK_EDGE`.
  A tune's name: `hud.sayTune`, `tune-picture.mjs`. On the walk, once each (`core/tuneName.ts`): `tune-named.mjs`. Run `word-contrast.mjs` (`SIGN=1`).
- A line up while notes move is 12 words at most (`roadWords.test.ts`): record the long for the fire, `say` the short.
- A meeting is told twice: `said`, 12 words at most; `line`, for the fire. A gift is a picture
  (`core/gifts.ts` says which, `ui/giftMark.ts` draws it) under the line and on
  tonight's page. A new gift needs both. Never over a face: `meeting-gift.mjs`.
- Who is met: the land at `stop.s` (`meeting-land.mjs`), settled 90 m off (`nextMet`), and there from then (`lookForSpot`: one ray a frame): `meeting-ahead.mjs`. Stone: `meeting-stone.mjs`.
- The first six meetings, and four after weather, show one (`wantsCompany`). A new one must be seen: `first-meeting.mjs`.
- Who a traveller is: `core/meetingCast.ts`, held to the words by a test; how they
  look: `actors/meetingLooks.ts`.
- The grey dog goes along, then sits (`core/escort.ts`). Free road: 0.8 m left, 3 m on. `dog-walks.mjs`. `animal-leaves.mjs`.
- Figures have `fill` (light on the shaded side). Only the bard wears red (tested). `HOURS=0.6,0.95 who-is-met.mjs`.
- At a meeting a tap is the tune's next note; the line stays on the staff, waiting (`core/meetingStaff.ts`). Letters come late there (`STANDING_LEAD_MS`): `meeting-letters.mjs`. A line played ends the stop, and so does no tap. `core/meetingTune.ts` says who joins in, by id; an animal needs `heard` (`sing` is its own note). Some travellers
  hold up a coin (`rollPay`, `ui/heldCoin.ts`), never with a gift; it is paid for a whole line. Alone, each note
  is a ring in the air, or flares the star (`core/airAnswer.ts`). `meeting-tune.mjs` (`PAY=1`).
- Taps are ignored as a busk ends (`holdGuardSec`), and from a drumming thumb
  (`core/drumming.ts`), there and at the fire. `drumming.mjs`.
- A view is `core/viewTune.ts`: the last line, on the staff (`standingStaff`). Its first note waits 2 s, then he plays; a tap is
  the next: a bird (`actors/Flock.ts`; places in `viewStaging.ts`). It looks
  at `world/viewPlace.ts`: five, by the leg (`viewPlaceOfLeg`); notes push the mill, the bell. `view-stop.mjs`.
- Notes open flowers ahead (`bloomSpot`), past any stop; only on the left at a busk, clear of heads (`busk-flowers.mjs`). He halts 4 m short of `stop.s`. `road-flowers.mjs`, `meeting-flowers.mjs`.
- `core/roadAnswer.ts`: a finished line is answered by birds. 18 m clear of stops. `road-answer.mjs`.
- A busk's crowd (3 or 4) only grows, by notes played, the last at 0.6 of the tune (`tickBuskCrowd`). Its sounds are `audio/crowdPart.ts`: stamps and claps go by the tune's beats, hums only by
  notes played. Sounds go out 0.15 s early; `onBeat` shows them. `busk-gathers.mjs`.
- Bars start at `firstBarMs`: `band-bars.mjs`. Busk places: `buskPlaces`. Who: `buskCompany.ts`, by fires. `COMPANY=1 busk-faces.mjs`.
- The first listener waves from the busk from 130 m off (`updateWaiting`). `busk-ahead.mjs`. As he leaves they walk home (`homewardSpeed`); the elder sits. Whoever was met waves (`partFrom`; `holds`: one hand still carries). `busk-leave.mjs`, `MEET=1`.
- The other way: `passer-by.mjs`. `legIndex` restarts daily: go by `campfires`.
- Met again: `core/meetingAgain.ts`, by turns with the first telling (`journey.toldOnce`): other words, a wave, a young one
  (`actors/young.ts`). Run `AGAIN=1 who-is-met.mjs`.
- Met lately: `journey.met`. Songs played: `known` (walk: pinned only). Instruments: `fire` in `instruments.ts`. Run `week.mjs`, in halves; `FIRES=13` is the second month.
- A busk ends in `finishBusk`: about 3 s of `holdSec`, which stands still behind an open menu. `busk-end.mjs`, and `PLAYED=1,3,5`.
- Less motion: a camera move goes through `setMood`, which cuts when
  `core/calm.ts` says so (Android: `BardMotion`). Buttons need a role, a name and `aria-hidden` while
  faded; `ui/helperTap.ts` makes a screen reader's click a touch. `calm.mjs`.
- Font sizes: `type(px)` in `ui/textScale.ts`, 1 to 1.5 (shell: `BardText`). A box that holds words must grow by
  `HudChrome.text`. `big-text.mjs`; `TEXT=1.5` works on any tool.

**Coming back**
- The road the fire promised waits, however many days (`roadDay`, `roadWalked` in `core/journey.ts`); never seed leg 0 from `dayKey`.
- A sign (`core/roadSign.ts`, `ui/roadSign.ts`) names the road and one new thing. Upright, it stands over the hat (`setSignFoot`), off the view.
- Five dawns (`three/mornings.ts`: `mornings.mjs`), four evenings (`three/evenings.ts`: `evenings.mjs`), by fires; contrast tools with `FIRES=1` to `4`.
  The evening must not turn as he sits or walks on: `eveningOf` counts back to the day's start.
- Its buttons: the other bookmark, if any; what the last fire gave
  (`newlyFound`), at night too; at the third, a cloak (`CLOAK_FIRE`).
  The songbook's last page (`keepingMenu`) has the rest, Privacy last.
- After four notes, what was in the case (`core/caseLeft.ts`). `case-left.mjs`.
- "New today" asks the walk's own rotation (`newTuneOn`). Change `roadSong` and
  this must follow. `day-two.mjs`.

**The bottom row**
- All words hang on one sheet, scaled past 600 px (`ui/bigScreen.ts`). Use
  `pageViewport()`; divide measured px by `pageScale()`; what takes taps sets `pointerEvents: 'auto'`.
- Three marks only, low (`ROW_FOOT`): low notes need the room. The ring fits what is left (`roomAt`).
- Case and book open on one solid page (`ui/menuPage.ts`, sized by
  `menuPageLayout`). While it is up the bard stands and the next note waits
  (`holdForMenu`); it never shuts itself. What is chosen there opens with its first note waiting.
  `songbook.mjs`, `practice.mjs`, `picture-quality.mjs`.
- The purse buys cloaks (`core/cloaks.ts`: colours only).
  It opens with the case. When it shows: `ui/purseShown.ts`; before coins fly: `hud.awaitCoins`. `cloaks.mjs`.

**The fire**
- One offer at a time, beside "Walk on" (`fireOffer`); the line is the bright one till answered (`offerLeads`): the line
  first, then by heart (`core/byHeart.ts`): the pinned tune, or one heard on three roads
  whose letters have gone. The ink leaves as it is played. `by-heart.mjs`.
- The festival: `festivalPlace` is `edge`, then `stage`. Crowd: `listenerSlots`, off `stageAt`. `festival-eve.mjs` (`LOOK=1`).
  `festival-end.mjs`, both with `AGAIN=1`.
- The line's rules are `core/fireLine.ts`, its screen `ui/fireLineScreen.ts`. It
  feeds the scaffold through `askedByName` only, once a place a line.
  Songs, order or fade changed: `monthOfWalking.test.ts`. Run `fire-line.mjs` (`ONLY=small`).
- Taps are ignored for 0.8 s, by the page 0.9 s (4 s drumming).
- The page leads with pictures (`ui/pageMarks.ts`); each instrument and land needs one.
  Too long: `Hud.layoutPage` drops rows (`display` is never '').
  Off the flame's tip (`flameTipM`): `flame-seen.mjs`.
  Run `camp-page.mjs`, and again with `TEXT=1.5 ONLY=phone-small`.
- The camp is pitched 110 m short (`comeToCamp`): a far glow, a wide light (`setAcross`), the shot turned
  to it (`glanceToward`). No three.js lights (relinks shaders). `fire-ahead.mjs`.
- A moon or green light is over some fires (`core/fireSky.ts`); the page then waits 4 s. `fire-sky.mjs`.
- A night road has a plain moon (`hangRoadMoon`). Its hour wraps at midnight: evening things must hold past 0. `moonlit-road.mjs`.

**The road**
- The lane is two worn tracks with grass between: `RUT_DEPTH_M`, `RUT_SHADE`, `CROWN_GREEN`. `staff-contrast.mjs`.
- A wood's sun pools: `WOOD_POOL_*` (`painterly.ts`). A cast shadow is the ground's own hue: `shade-colour.mjs`.
- Stops: 70 to 150 m apart after the busk (`buildStops`).
- A leg's first picture shows whole trees (`openingTreeFit`). Trees, dawn, walk camera: `opening-frame.mjs`.
- Tree, stone: `aoTable.test.ts`. `leafyCrown` (`OAK`, `BUSH`), `LEAF_FILL`, `BUSH_FILL`. `undergrowth.mjs`, `crowns.mjs` (daylight).
- Where trees stand: `treeOffset` (a wood crowds the lane, not at stops) and `inView`. Then
  `meeting-frame.mjs` (`DAYS=9 STOPS=2 STRICT=1`), `view-stop.mjs`.
- Houses clear stops and views. Shade: `BUILT_FILL`. `village.mjs`.
- No tree hides a banner or the fire (`hidesStop`; `PITCH_AHEAD_M`). `busk-banner.mjs`.

**Saves**
- A file goes out through `core/phoneFiles.ts`, never a download link. A new
  save key goes in `keepsake.ts`'s list. Open a file picker through `whenFingerLifts`.
  `keepsake.mjs`.

**The app**
- Icons: `mark.mjs`. Store pictures: `store-shots.mjs` (`DRAFT=1`). A new library: `public/licenses.txt`.
- `build` is the web (`dist`), `build:app` the phone (`dist-app`, no service worker); `IS_APP` tells.
- Capacitor's CLI needs Node 24. Built in Actions (`android.yml`, `ios.yml`). iOS cancelled: no Mac. `android-smoke.mjs` exits 75 when the emulator froze; it loses taps (`tapGlass`). Neither is required: app
  changes go as a draft PR till both are green.
- The shells are twins (`MainActivity.java`, `BardViewController.swift`; a test says so). A page on iOS can't wait for the app's answer, so what it
  asks for is written in first (`offer`). Checks: `ios/App/Smoke`.
- The release build has no key in Gradle, on purpose; `android.yml` signs it. Version 1.0: `build.gradle`, the Xcode project.
- `ios-release.yml`: by hand. Keep `debug.keystore`, app id.

## In this container

- `npm ci && npm run build`, `npx vite preview &`, `export PLAYWRIGHT_PATH=$(npm root -g)/playwright`, then
  `node tools/<name>.mjs`.

## Recent runs

**Run 603** (art). **Each evening its own** (M182): four sunsets and dusks. Checked in pictures and by the contrast tools, not on a phone.
