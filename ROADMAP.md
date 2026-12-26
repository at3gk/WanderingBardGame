# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M65 | first minutes | **An animal you can see at sundown.** The deer meeting (2026-12-26, 504 m): brown on dark green, small, its face a dark patch. Animals already have the figures' `fill` (`COAT_FILL`, run 486), so look at coat and face colours, and size. Check `who-is-met.mjs` at `HOURS=0.6,0.95`. |
| M67 | core tap-and-play feel | **No face behind the bard on a tablet.** `busk-faces.mjs` at 820x1180: when the elder stands first, the bard hides them in 12 of 480 faces (found in run 493, older than it). Phones are fine. |
| M68 | store readiness | **Store pictures with the new forest.** Run 493 brought the trees to the road; do it after M65. `store-shots.mjs`, a set at a time. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run (next: 502) is a first-time-player review that reorders this
table. It is not a task in it.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
