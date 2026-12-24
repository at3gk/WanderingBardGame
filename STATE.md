# STATE

Run counter: **428**. Next first-time-player review: run **434**.

Keep this file under 15 KB (a test checks). It holds what is true now and the
last few runs, newest first. When it fills up, move the oldest run entry to
the top of `docs/archive/state-log.md`. Everything from runs 1-424 is there;
search it, don't read it through. Code comments that say "STATE.md's run-N
handoff" mean that log.

## Where things stand

- The web game is live and plays start to finish: walk, busk, meetings, camp,
  practice, festival, Book Two. 1705 tests; about 1.06 MB of JS.
- The rendering pipeline is finished (runs 421-423) and has never been
  measured on a real phone.
- There is an Android test app (run 426). Every push to main that changes more
  than notes rebuilds it at one address:
  https://github.com/at3gk/WanderingBardGame/releases/tag/android-test
  It has only ever run on an emulator.
- Weakest things for a newcomer, found by playing run 424 at 390x844:
  1. ~~The staff can't really be read on a phone~~ (fixed in run 427).
  2. ~~A newcomer is told, not shown~~ (fixed in run 428).
  3. **The first fire is too far and too quiet** (M7, M10): 13 minutes of perfect
     play, then a small dim page that took about 14 s to appear.

## Next

**M7: the first fire in one sitting.** It is the last of the three weakest
things, but onboarding has had one run (428), so M7 may follow once; after that
pick another area. M6 (interruptions) is the best pick elsewhere.

## Needs human playtest

PLAYTEST.md has every open question; Round 8 is the current one. The three
that change what gets built next:
1. On a real phone, is the walk smooth, and does it get hot? Which phone?
   (runs 421-422; sets M12)
2. Do letters fade too fast for a child? (Round 4; sets `SESSION_GAIN_CAP`)
3. On an iPhone with the ringer off, does the tune still sound, and does sound
   come back after a call? (M6)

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

**Words**
- The journal has one waiting slot (`sayAfter`). Lines hold for their reading
  time, so two lines sent together replace each other unless one waits.
- Seeded days are shared: add no random draw to a day's sequence, or
  everyone's meetings move.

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
- **Open question:** one first launch in nine on the emulator (run 426, main)
  lost its connection two seconds in. Cause unknown: that check could not tell a
  crash from a dropped socket. It can now, and opens three fresh installs per
  build. If `android.yml` fails with "the app died", read the log lines under it
  before anything else.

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

**Run 428** (2026-12-23, area: onboarding). **M4: shown, not told.** The game
opens with the first note already at the barline, ringed in gold, and the bard
standing ready. A tap anywhere plays it and sets him off. The next three notes
also wait if they need to. When he stops, the next note waits instead of the
tune running past him. The 21 words are gone; "Tap the note." shows after about
six seconds to someone who has not tapped. *Why one rule for both:* a child who
drifts off gets the same picture they learned from. *Seen* at 360x740, 390x844
and 844x390 (`tools/first-note.mjs`): 30 s untouched missed nothing; random
taps landed 14-17 notes in 15 s and he kept walking. *Also:* a walk starts 6 m
in, because the held opening view showed the ground ending behind him. First
counted tap on the phone profile: 4.8 s, was 6.2-6.6. *Not known:* whether a
real child understands the ring (PLAYTEST).

**Run 427** (2026-12-23, area: core feel). **M3: a staff you can read on a
phone.** Upright, the staff now lies flat across the lower third: lines 25 px
apart at 390 wide (was a bent ribbon 65 px across), letters about 17 px, heads
at least twice as far apart as they need in play (`headgap.mjs` 2.18, was 0.40),
and notes run left to right in reading order. *Why camera space:* a lane in the
world has to recede, and receding is what bent the lines and stacked the heads.
*Decided:* the barline is on the left, so what comes next is on the right as in
print; the strip under the staff is left for the thumb; heads stay one size
until they land. `paintOrder` came over from the stranded branch. Landscape is
unchanged. *Seen:* a minute of play, 360x740, a busk, a tune in three sharps,
turning the phone. *Known:* his boots stand behind the top of the staff; a note
is wholly on screen 1560 ms before its beat (was 1800). *Not known:* whether a
real thumb hides coming notes (PLAYTEST).

**Run 426** (2026-12-23, area: setup). **Setup step 3: an Android app to
install.** Capacitor wraps the same game; Actions builds a debug APK and opens
it on an emulator (`tools/android-smoke.mjs`). On the emulator
the 4.9 MB app opened in aeroplane mode, drew the road, took taps, and kept the
walk after being killed. *Not proven:* anything on a real phone, and the page
drawn behind the camera cutout, since the emulator's web view (133) is too old
to do that and shows a plum band instead (140 and later draw there). *Decided:* no permissions at all, so the
phone itself guarantees nothing is sent; system bars hidden, so a stray thumb
does not leave the game; portrait not locked, since tablets must work; a test
key kept in the repo, so updates keep the walk, signing only the `.debug` app;
keepsake and postcard rows left out of the app until M16.

**Run 425** (2026-12-23, area: setup). **Setup step 2: the memory files are
small again.** STATE.md went from 596 KB to under 10, ROADMAP.md from 685 to
under 6. The old text is in `docs/archive/`, unedited. *Why:* a run could not
read its own memory, so facts were rediscovered and stale "next" pointers
survived for hundreds of runs. What was still true came forward: the traps
above, and the playtest questions of runs 366-424, which had never reached
PLAYTEST.md and are now its Round 8. A new test (`src/memoryFiles.test.ts`)
fails if either live file passes 15 KB or the roadmap passes 20 tasks.
*Dropped from "Blocked on human":* the v0.1 tag (v1.0 is the target); making
the headless checks a merge gate (main already requires `test-and-build`); the
fourth forest song (v1.0 adds no songs); art-critique wave 20 and the dawn
road-brightness question (rendering is finished). The overlapping-notes
question is answered by the human's direction and went into M3. No game code
changed, so nothing was replayed.
