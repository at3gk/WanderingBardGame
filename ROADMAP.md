# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M210 | core feel | **An empty staff.** About 80 m into the first walk the staff can stand with nothing on it, no note and no rest. Time how long over the first three minutes, and if it is over two seconds find out whether it is meant; a new player may think the game has stopped. |
| M211 | store readiness | **A broken shader must not ship.** Tests and build stay green when a shader does not compile (run 622 nearly did it). Have the pull request's check run `shader-check.mjs`. |
| M208 | art and sound | **The other two pilgrims on any ground.** Pale over deep, as the first is now: in one cloth each, their worst evening places show 28% (her) and 33% (the old man) (`ONLY=three-pilgrims LOG=1 people-clear.mjs`). |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run is a first-time-player review that reorders this table. The
next is run 628. M12 waits for a phone.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
