# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M233 | mobile features | **The phone rings in the middle of the fire's line.** Opening the line already counts it as answered (`openLine`), so if the app is then killed the offer may be gone and the line is not asked again for twelve fires. Play it: open the line, find two notes, kill and reopen, at 360x740. If the line is lost, offer it again that evening. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run is a first-time-player review that reorders this table. The
next is run 648. Run 638 played day one whole and day two to its busk: nothing broke, and its three weakest things are done. M12 waits for a phone.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
