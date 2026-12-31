# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M186 | learning that sticks | **The fire's line is new all the way to the festival.** Only four lines are remembered, so in the 13 fires to the festival a beginner is asked about two lines a second time, and somebody who knows the line plays it from memory instead of reading it. In the simulated month (`monthOfWalking.test.ts`, run 606) different lines asked, of 13: 10.8 for a beginner and 11.2 for a steady player when 4 are remembered, 12.1 and 12.5 at 8, all 13 at 12; every other check there still passed. Set `LINES_REMEMBERED` in `core/fireLine.ts` to 12, tighten the test about the last two fires to match, check an old save with four lines loads, and check that a second month (Book Two, F# and Bb lines) still finds a line. Run `fire-line.mjs`. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run is a first-time-player review that reorders this table. The
next is run 608. M12 waits for a phone.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
