# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M195 | art and sound | **No branch across a meeting's sky.** On an upright phone a near conifer's boughs hang big and sharp over the top of the settled shot (seen run 613 at 360x740: the three pilgrims at 452 m on 30 December, the lamplighter at 495 m on 1 January). Find how often on `meeting-seen.mjs`'s roads, then keep such trees out of that shot as `treeOffset` and `inView` do for others. |
| M196 | art and sound | **The charcoal burner at dusk.** Grey on dark green, he is nearly lost in the evening (seen run 613, 3 January, 483 m). Measure him against what is behind him, with everyone else met late, before changing `fill` or his coat. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run is a first-time-player review that reorders this table. The
next is run 618. M12 waits for a phone.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
