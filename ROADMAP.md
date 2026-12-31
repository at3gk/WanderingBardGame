# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M190 | first minutes | **A busk's banner is lost against a roof.** In a village the banner and its lamp hang right before a cottage's orange roof, so the one sign of what is ahead has no outline (run 608: `FIRES=13 DAYS=2 week.mjs`, day 15). Keep a cottage out of the line behind the pitch as trees are (`hidesStop`), or give the busk the other side. `busk-banner.mjs`. |
| M191 | art and sound | **Walking on from a meeting, flowers stand on his hat.** What was played there opened just behind his head, and as he sets off the bloom sits on the hat's crown (run 608, day 15, after the dog). A little to one side of the line from the camera through him (`bloomSpot`). `meeting-flowers.mjs`. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run is a first-time-player review that reorders this table. The
next is run 618. M12 waits for a phone.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
