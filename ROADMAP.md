# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M164 | core feel | **The pedlar's cart is behind the bard** when he comes to the left at a busk (day two). Only his face and one arm show. `busk-faces.mjs`. |
| M167 | art | **A forest leg opens gloomier than the rest.** Its land reads 91 to 93 against 101 to 117 elsewhere (`opening-frame.mjs`, 2026-12-31), the grass blue-green in one shade. Look at the first 30 s; let sun patches fall on the lane before touching any colour. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run is a first-time-player review that reorders this table. The
next is run 598. M12 waits for a phone.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
