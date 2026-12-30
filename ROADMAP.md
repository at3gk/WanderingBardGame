# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M161 | first minutes | **The animals of a meeting are seen ahead too.** Run 585 stood people on the road from 90 m off; a cat, dog or deer still appears beside him on the frame he halts, and a cat is the first meeting of many first legs. `updateNextMet` in `RoadStage.ts` skips them: their place is chosen by sight lines from where he stands (`blockedSight` reads `this.subject`), and `creatureDrift` holds one animal at a time. About 45 m off is far enough for a small one. Extend `tools/meeting-ahead.mjs`. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run is a first-time-player review that reorders this table. The
next is run 588. M12 waits for a phone.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
