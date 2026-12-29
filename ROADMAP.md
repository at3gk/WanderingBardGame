# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M135 | art | **The river arrives sooner at a crossroads.** It fades in over 55 m, so somebody met on the seam into the riverside can stand in a dry field: a heron on 13 January, 0% river (`DAYS=15 meeting-land.mjs`). See if the fade can start before the seam, without a wall of water. |
| M136 | performance | **The picture settles sooner.** The second frame builds all the far road at once: about 0.3 s on a slow phone (`MARKS=1 first-tap.mjs`, `frame2-update`; it was 0.19 s at run 552). The new trees and the ground cost most. Store or simplify their shapes, or spread the far chunks out without a hole in the view. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run (next: 571) is a first-time-player review that reorders this
table. It is not a task in it. M12 waits for a phone.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
