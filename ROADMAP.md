# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M197 | learning | **A note met rarely ends the day with nothing.** Seen run 615, playing a whole first leg (3 January, one note in eight missed): six places gained 5 or 6 steps, A went 2, then 0. It comes a few times a walk, and one slip takes back two steps. Count how often each place comes in a leg and what is left of it at each miss rate (`monthOfWalking.test.ts`), then decide: a slip costs a rare place less, or the fire asks for it. |
| M198 | art and sound | **The first pilgrim in the evening wood.** His ochre stands out least of anybody there now: 48% in the middle case, 28% at worst (`LAND=forest people-clear.mjs`). Not before run 617. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run is a first-time-player review that reorders this table. The
next is run 618. M12 waits for a phone.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
