# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M192 | core feel | **The tune's name lies on the busk's banner.** At 360x740 the card with the tune's picture covers the banner's note for its first 4 s, as he arrives at the one place it marks (run 610, day one, 75 s). `busk-banner.mjs`, `tune-named.mjs`. |
| M193 | first minutes | **The first listener stands on his hat.** For the last 10 m before the busk whoever waits there is exactly behind the bard's head, and his wave is lost (run 610, day one, 70 s). `rightOfHat` in `viewStaging.ts` says where the line runs. `busk-ahead.mjs`. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run is a first-time-player review that reorders this table. The
next is run 618. M12 waits for a phone.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
