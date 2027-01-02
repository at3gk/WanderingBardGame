# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M238 | reasons to return | **No bird flies through the tune's name.** At a view the name goes in the top corner (run 650), where the flock the notes send up goes too: on days 4 and 5 birds crossed the words. Move the flock or the moment, not the name. `view-named.mjs`. |
| M239 | core feel | **The staff after a stop.** In the pictures of days 3 to 5 the staff is bare just after most stops. Measure for how long, and whether a tap does anything meanwhile; if it is over two seconds, bring the next tune sooner. |
| M240 | reasons to return | **Days 6 to 12, played in order from one save** (`week.mjs`, `FIRES=5 DAYS=7`, in halves): what repeats, what is dull, what a full purse is for. List what is found here. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run is a first-time-player review that reorders this table. The
next is run 658. Run 648 played days 1 and 2 whole and six later days: nothing broke. Of its three weakest things all three are done (M234, M235, M236). Run 651 played days 3 to 5: nothing broke; M238 and M239 came of it. M12 waits for a phone.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
