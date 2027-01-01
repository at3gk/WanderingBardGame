# STATE

Run counter: **631**. Next review: **638**.

## Where things stand

- Android: release `android-test`.

## Next

M218, or what a playtest says.

## Needs human playtest

PLAYTEST.md: one page, ten questions at most.

## Blocked on human

`docs/store/release.md`: play it, hand it to a child, a
Google Play account, upload key, closed test (12 testers, 14 days), price, submit. iPhone.
- Close #446, #409.

## Know before touching

**Rendering**
- A part in a merged mesh needs `made('<surface>', ...)`.
- PR check: every shader, `shaders-compile.mjs` (`PLACES`).
- One shader program (`PAINTERLY_SHARED`): differ by uniform, never a define or constant array.
  `side` is a define too: `twoSided`, not `DoubleSide`, on a lone mesh. `first-tap.mjs` (`QUICK=1`).
- `#opening`: up till frame two. `pruneShaders.ts` drops lit materials.
- First 0.5 s: plain (`render/lateStart.ts`).
- Far haze copies the painted hill (`hill` in `painterly.ts`, `nearRidge` in `sky.ts`): change both, run `far-trees.mjs`.
- `src/late.ts` is a second download, after the road (camp, practice, saves, postcard): import those as types only,
  use `lateParts`. `late-part.mjs`. `pruneParts` drops parts of three.
- Grass: `patchAt`. One chunk a frame: `crossing.mjs`.
- `Auto`: Low on cheap chips. Only rivers are water (`waterSample`). Whole from its land's first metre; bends in at meetings, round houses and views (`buildRiverProfile`). One goes under the lane (`world/bridge.ts`; side: `riverSideAt`): `BRIDGE=1 river-seen.mjs`, `bridge-heard.mjs`. Movers: `actors`.
- Drawing rate, `framePace.ts`: 60, 30 when `looking`
  is calm for 3 s or the phone can't hold 60, 1 a second behind the practice staff. Full-screen things: `covered`.
  `frame-pace.mjs`.

**Camera and staff**
- One **flat staff** (`flatStaff` in `SongNotes.ts`): camera space, barline at the left, drawn over the world. Layouts
  (`core/frameShape.ts`): edge to edge under the bard, or past 1.2 wide a sheet along the foot. `placeStaff` stands it on
  the frame each frame; the paper is rebuilt only when its shape changes. Its points go through `notes.laneToWorld`.
- In portrait a mood with no `tall` entry in `CameraRig.ts` has its `side` halved.
- The walk and busk aim low (`WITH_STAFF_AIM_M`): his hands clear the staff. After:
  `walk-plays.mjs`, `note-lead.mjs`, `busk-frame.mjs`.
- Each instrument has its own row in `CARRIES` (`Bard.ts`): place, size, hands, how far it drops at a busk (`low`).
  `INSTRUMENT=<id> busk-faces.mjs`.
- A note's place is its timing: never nudge one before the barline. Past it, it gives way (`giveWay`): `note-clear.mjs`.
- Two beats or more stay as long as they last (`heldForMs`): `staff-empty.mjs`.
- Staff, note or sky colours changed: run `spark-seen.mjs` and `staff-contrast.mjs`, and with `VIEWPORT=844x390`, `INSTRUMENT=reed-flute`.

**Timing and audio**
- Taps: judged where the finger landed, by what is heard
  (`core/inputLag.ts`, `audio/heardClock.ts`). Windows: perfect 120 ms, good
  240 ms, in `DEFAULT_PERFORMANCE_CONFIG`.
- The tune waits (`core/tuneWait.ts`): `tuneNowMs` never passes the
  note being waited for, on opening and whenever the bard has stopped.
  It waits on for late finders (`follow`, `OutOfStep`). `slow-finder.mjs`.
  `pose` switches waiting off.
- A tune that starts by itself (`core/staffReturn.ts`) starts below zero. `staff-return.mjs`.
- The sound switch is `master`'s gain, never a stopped context (the clock).
- The walk rests a bar each 30 s (`breath` in `core/walk.ts`), then goes on or over to a second tune (`turnWalkTune`). Indexes run on: count with `sungIndex`. `second-tune.mjs`.
- Voices have a `level`; lands 12 dB under the tune. `phone-mix.mjs`.

**Learning**
- `tunesOfLeg` (`songChoice.ts`): legs 1 to 3 are set; then the twelve by halves, none two legs running. From 14 Book Two opens (`bookTwoTune`). Ask `songOnRoad`. Only the busk repeats the first.
- Note heads fade as played (`LeavingInk`), as far as `mastery.ts` allows: `heart-walk.mjs`. Strength is 0 to 40: seed saves so.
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
- No sound: the game clock (`tuneAnchorSec` NaN); it
  goes back by itself (`audio/soundWatch.ts`). `ctx.state` can lie.
- The web view writes `localStorage` to disk late, so the app copies every save to
  its own storage (`core/appShelf.ts`). Call `copyToShelf` after a new save path.
- Full-screen things close from `RoadStage.back()`.
- Days turn at midnight **UTC**; a walk left < 4 h ago goes on (`staysOnRoad`).

**Words**
- All words lie on `ui/paper.ts`; only buttons are dark. Pictures: `INK_EDGE`.
  A tune's name: `hud.sayTune`, `tune-picture.mjs`. On the walk, once each (`core/tuneName.ts`): `tune-named.mjs`. A busk's (`nameBusk`), off the banner: `busk-named.mjs`. Run `word-contrast.mjs` (`SIGN=1`).
- A line up while notes move is 12 words at most (`roadWords.test.ts`): record the long for the fire, `say` the short.
- A meeting is told twice: `said`, 12 words at most; `line`, for the fire. A gift is a picture
  (`core/gifts.ts` says which, `ui/giftMark.ts` draws it) under the line and on
  tonight's page. A new gift needs both. Never over a face: `meeting-gift.mjs`.
- Who is met: the land at `stop.s` (`meeting-land.mjs`), settled 90 m off (`nextMet`), and there from then (`lookForSpot`: one ray a frame): `meeting-ahead.mjs`. Stone: `meeting-stone.mjs`.
- The first six meetings, and four after weather, have one (`wantsCompany`). `first-meeting.mjs`.
- Who a traveller is: `core/meetingCast.ts`, held to the words by a test; how they
  look: `actors/meetingLooks.ts`.
- The grey dog goes along, then sits (`core/escort.ts`). Free road: 0.8 m left, 3 m on; he crosses only as the shot comes round (`CROSS_AFTER_SEC`). `dog-walks.mjs`, `dog-sets-off.mjs` (`CALM=1`). `animal-leaves.mjs`.
- Figures have `fill` (light on the shaded side). Only the bard wears red (tested). Dress people pale over deep. `HOURS=0.6,0.95 who-is-met.mjs`, `people-clear.mjs` (`BUSK=1`).
- Upright, whoever is met stands off his hat and elbow (`meetingBearing`): `meeting-clear.mjs`; as he halts: `meeting-halt.mjs`.
- At a meeting a tap is the tune's next note; the line stays on the staff, waiting (`core/meetingStaff.ts`). Letters come late there (`STANDING_LEAD_MS`): `meeting-letters.mjs`. A line played ends the stop, and so does no tap. `core/meetingTune.ts` says who joins in, by id; an animal needs `heard` (`sing` is its own note). Some travellers
  hold up a coin (`rollPay`, `ui/heldCoin.ts`), never with a gift. Alone, each note
  is a ring in the air, or flares the star (`core/airAnswer.ts`). `meeting-tune.mjs` (`PAY=1`).
- No taps as a busk ends (`holdGuardSec`), nor from a drumming thumb (`core/drumming.ts`), there or at the fire. `drumming.mjs`.
- A view (`core/viewTune.ts`): the last line, on the staff (`standingStaff`). Its first note waits 2 s, then he plays; a tap is
  the next: a bird (`actors/Flock.ts`; places in `viewStaging.ts`). It looks
  at `world/viewPlace.ts`: five, by the leg (`viewPlaceOfLeg`); notes push the mill, the bell. `view-stop.mjs`.
- Notes open flowers ahead (`bloomSpot`), past any stop; only on the left at a busk, clear of heads (`busk-flowers.mjs`); on the right, out from behind his hat (`rightOfHat`; `hat-flowers.mjs`). He halts 4 m short of `stop.s`. `road-flowers.mjs`.
- `core/roadAnswer.ts`: a finished line is answered by birds. 18 m clear of stops. `road-answer.mjs`.
- A busk's crowd (3 or 4) only grows, by notes played, the last at 0.6 of the tune (`tickBuskCrowd`). Its sounds: `audio/crowdPart.ts`: stamps and claps by the beat, hums by
  notes played. Sounds go out 0.15 s early; `onBeat` shows them. `busk-gathers.mjs`.
- Bars start at `firstBarMs`: `band-bars.mjs`. Busk places: `buskPlaces`, turns: `buskRank`. Who: `buskCompany.ts`, by fires. `COMPANY=1 busk-faces.mjs`.
- The first listener waves from the busk from 130 m off (`updateWaiting`). `busk-ahead.mjs`. The shot turns to them, and to whoever is met (`greetTurn`): `wave-seen.mjs`, `meeting-seen.mjs`. As he leaves they walk home (`homewardSpeed`). Whoever was met waves (`partFrom`; `holds`: one hand still carries). `busk-leave.mjs`, `MEET=1`.
- `legIndex` restarts daily: use `campfires`.
- Met again: `core/meetingAgain.ts`, by turns with the first telling (`journey.toldOnce`): other words, a wave, a young one
  (`actors/young.ts`). Run `AGAIN=1 who-is-met.mjs`.
- Met lately: `journey.met`. Songs played: `known` (walk: pinned only). Instruments: `fire` in `instruments.ts`. Run `week.mjs`, in halves; `FIRES=13` is the second month.
- A busk ends in `finishBusk`: about 3 s of `holdSec`, still behind an open menu. `busk-end.mjs`, and `PLAYED=1,3,5`.
- Less motion: a camera move goes through `setMood`, which cuts when
  `core/calm.ts` says so (Android: `BardMotion`). Buttons need a role, a name, `aria-hidden` while
  faded; `ui/helperTap.ts` makes a screen reader's click a touch. `calm.mjs`.
- Font sizes: `type(px)` in `ui/textScale.ts`, 1 to 1.5 (`BardText`). A box of words: `HudChrome.text`.
  `big-text.mjs`; any tool takes `TEXT=1.5`.

**Coming back**
- The road the fire promised waits, however many days (`roadDay`, `roadWalked` in `core/journey.ts`); never seed leg 0 from `dayKey`.
- A sign (`core/roadSign.ts`, `ui/roadSign.ts`) names the road and one new thing. Upright, it stands over the hat (`setSignFoot`), off the view.
- Five dawns (`three/mornings.ts`: `mornings.mjs`), four evenings (`evenings.ts`, `evenings.mjs`; none turns at the fire), by fires; contrast tools with `FIRES=1` to `4`.
- Buttons: the other bookmark; what the last fire gave (`newlyFound`); at the third, a cloak (`CLOAK_FIRE`).
  The rest: the songbook's last page (`keepingMenu`).
- What was in the case: `core/caseLeft.ts`, `case-left.mjs`.
- "New today" asks the walk's own rotation (`newTuneOn`). Change `roadSong` and
  this must follow. `day-two.mjs`.

**The bottom row**
- All words hang on one sheet, scaled past 600 px (`ui/bigScreen.ts`). Use
  `pageViewport()`; divide measured px by `pageScale()`; what takes taps sets `pointerEvents: 'auto'`.
- Three marks, low (`ROW_FOOT`). The ring fits what is left (`roomAt`).
- Case and book: one solid page (`ui/menuPage.ts`). While it is up the bard stands and the next note waits
  (`holdForMenu`); it never shuts itself. What is chosen there opens with its first note waiting.
  `songbook.mjs`, `practice.mjs`, `picture-quality.mjs`.
- The purse buys cloaks (`core/cloaks.ts`). Shown: `ui/purseShown.ts`; before coins fly: `hud.awaitCoins`. `cloaks.mjs`.

**The fire**
- One offer at a time, beside "Walk on" (`fireOffer`); the line is the bright one till answered (`offerLeads`): the line
  first, then by heart (`core/byHeart.ts`): the pinned tune, or one heard on three roads
  whose letters have gone. `by-heart.mjs`.
- The festival: `festivalPlace` is `edge`, then `stage`. Crowd: `listenerSlots`, off `stageAt`. `festival-eve.mjs` (`LOOK=1`).
  `festival-end.mjs`, both with `AGAIN=1`.
- The line's rules are `core/fireLine.ts`, its screen `ui/fireLineScreen.ts`. It
  feeds the scaffold through `askedByName` only, once a place a line.
  Songs, order or fade changed: `monthOfWalking.test.ts`. Run `fire-line.mjs` (`ONLY=small`).
- Deaf to taps at first: 0.8 s.
- The page leads with pictures (`ui/pageMarks.ts`); each instrument and land needs one.
  `Hud.layoutPage` drops rows; `playedBrief`.
  Off the flame's tip: `flame-seen.mjs`. `camp-page.mjs`, also `TEXT=1.5 ONLY=phone-small`.
- The camp is pitched 110 m short (`comeToCamp`): far glow, wide light (`setAcross`), the shot turned (`glanceToward`). No three.js lights. `fire-ahead.mjs`.
- Moon or green light over some fires (`core/fireSky.ts`, `hangFireMoon`). `fire-sky.mjs`.
- He leaves the lane 9 m short and walks round the log's end (`scenes/toTheSeat.ts`), the shot turning with him; not for less motion or the festival. A `pose` within 9 m seats him. `fire-sits.mjs`.
- Doors at the log (or 2 s), paper 2 s on or a tap: `dusk-seen.mjs`.
- A night road has a plain moon (`hangRoadMoon`). Its hour wraps at midnight: evening things must hold past 0. `moonlit-road.mjs`.

**The road**
- The lane is two worn tracks with grass between: `RUT_DEPTH_M`, `RUT_SHADE`, `CROWN_GREEN`. No patches: they lie as ovals.
- Sun pools: `WOOD_POOL_*`. A cast shadow is the ground's own hue: `shade-colour.mjs`.
- Stops: 70 to 150 m apart after the busk (`buildStops`).
- First picture: whole trees (`openingTreeFit`), `opening-frame.mjs`.
- `passer-by.mjs`. Logs: `leafyCrown`, `LEAF_FILL`, `BUSH_FILL`. `undergrowth.mjs`, `crowns.mjs` (daylight).
- Where trees stand: `treeOffset` (a wood crowds the lane, not at stops) and `inView`. Then
  `meeting-frame.mjs` (`DAYS=9 STOPS=2 STRICT=1`), `view-stop.mjs`. Over a meeting (`hangsOverMeeting`): `meeting-sky.mjs`.
- No rock, log, reeds or bush just behind whoever is met (`growsFromMet`): `meeting-behind.mjs`. Both by `MET_*`, the encounter's shot.
- Houses clear stops and views; across the lane 70 m past a busk, 140 past a view with an opening (`isSeenThrough`). `BUILT_FILL`. `village.mjs`.
- No tree hides banner or fire (`hidesStop`). `busk-banner.mjs`.

**Saves**
- Files go out through `core/phoneFiles.ts`, never a link. New save keys: `keepsake.ts`'s list. Open a file picker through `whenFingerLifts`.
  `keepsake.mjs`.

**The app**
- Icons: `mark.mjs`. Store: `store-shots.mjs` (`DRAFT=1`). A new library: `public/licenses.txt`.
- `build` is the web (`dist`), `build:app` the phone (`dist-app`, no service worker); `IS_APP` tells.
- Capacitor's CLI needs Node 24. Built by `android.yml`, `ios.yml`. No Mac. `android-smoke.mjs` exits 75 when the emulator froze; it loses taps (`tapGlass`). Not required: app
  changes go as a draft PR till both are green.
- The shells are twins (`MainActivity.java`, `BardViewController.swift`; tested). iOS: what a page asks for is written first (`offer`). Checks: `ios/App/Smoke`.
- `android.yml` signs the release, not Gradle, on purpose. Version 1.0: `build.gradle`, the Xcode project.
- `ios-release.yml`: by hand. Keep `debug.keystore`, app id.

## In this container

- First `git fetch origin main`, alone.
- `npm ci && npm run build`, `npx vite preview &`,
  `export PLAYWRIGHT_PATH=$(npm root -g)/playwright`.

## Recent runs

**Run 631** (first minutes). **He walks to the fire and sits down** (M217). He was put on the log in one frame, standing, and out of the picture on day one for 1.6 s.
