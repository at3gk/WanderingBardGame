# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M83 | mobile features | **The app that stopped answering.** Run 510: in both Android jobs of one push, Android killed the app ("user request after error"). Run 511 read the logs: one of the two died *before* Home was pressed, inside the check's own picture test, which held the app for 6 to 16 s in one go. That test now hands the phone back between stills. If ten runs of the Android job go by without it, delete this; if it returns, `deathNotes` prints the reason and the main thread. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run (next: 512) is a first-time-player review that reorders this
table. It is not a task in it.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
