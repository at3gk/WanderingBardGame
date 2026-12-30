# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M163 | first minutes | **The first picture is murky.** For the first seconds of a leg the lane is navy and rust stripes on brown (day one and two, `whole-leg.mjs` at 0 s). It clears within 6 s. Make the first frame as bright as the sixth second; `opening-frame.mjs`. |
| M164 | core feel | **The pedlar's cart is behind the bard** when he comes to the left at a busk (day two). Only his face and one arm show. `busk-faces.mjs`. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run is a first-time-player review that reorders this table. The
next is run 598. M12 waits for a phone.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
