# STATE

Run counter: **425**. Next first-time-player review: run **434**.

Keep this file under 15 KB (a test checks). It holds what is true now and the
last few runs, newest first. When it fills up, move the oldest run entry to
the top of `docs/archive/state-log.md`. Everything from runs 1-424 is there;
search it, don't read it through. Code comments that say "STATE.md's run-N
handoff" mean that log.

## Where things stand

- The web game is live and plays start to finish: walk, busk, meetings, camp,
  practice, festival, Book Two. 1688 tests; about 1.06 MB of JS.
- The rendering pipeline is finished (runs 421-423) and has never been
  measured on a real phone.
- There is no installable app yet. That is M2, the next task.
- Weakest things for a newcomer, found by playing run 424 at 390x844:
  1. **The staff can't really be read on a phone** (M3): a slanted ribbon about
     65 px wide, bending lines, notes covering each other, while the bottom
     third of the screen is bare road.
  2. **A newcomer is told, not shown** (M4): 21 words over the trees from 5 s to
     14 s, and if they do nothing the notes flow past a bard who has stopped.
  3. **The first fire is too far and too quiet** (M7, M10): 13 minutes of perfect
     play, then a small dim page that took about 14 s to appear.

## Next

**M2: Capacitor and a debug APK** (last setup step). Then M3 or M4, whichever
is the better first piece. Setup steps run back to back by human order, so the
"no more than two runs in one area" rule starts counting after M2.

## Needs human playtest

PLAYTEST.md has every open question; Round 8 is the current one. The three
that change what gets built next:
1. On a real phone, is the walk smooth, and does it get hot? Which phone?
   (runs 421-422; sets M12)
2. Do letters fade too fast for a child? (Round 4; sets `SESSION_GAIN_CAP`)
3. On an iPhone with the ringer off, does the tune still sound, and does sound
   come back after a call? (M6)

Nothing here needs doing before the APK exists. Playing that is worth more.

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

**Words**
- The journal has one waiting slot (`sayAfter`). Lines hold for their reading
  time, so two lines sent together replace each other unless one waits.
- Seeded days are shared: add no random draw to a day's sequence, or
  everyone's meetings move.

**Saves**
- Safari deletes a site's saves after 7 days away unless it is on the home
  screen. The app must not rely on web storage alone (M16).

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

**Run 424** (2026-12-23, area: setup). Setup step 1: phone app first. CLAUDE.md,
DESIGN.md's "v1.0 for mobile", and roadmap M1-M20. Played a first visit; the
three weakest things are listed above.

**Run 423** (2026-12-23, area: art). Parts of a merged mesh each wear their own
material: crowns are leaves, trunks bark, iron iron.

**Run 422** (2026-12-23, area: art). Shadows meet the feet that cast them; 25%
fewer draws a frame.

**Run 421** (2026-12-23, area: art). Physically based rendering and the post
chain. In software rendering, a frame costs about 1.4x (low) to 1.6x (medium)
what it did.
