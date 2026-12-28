# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M94 | first minutes | **A shorter wait for the first meeting.** On a first leg played through, busk to first meeting took 75 s and view to second 52 s, in one framing. Look at the first leg's spacing (`road.ts`), or give the long gap something already built (a finished line answered, the waiting listener's wave). Keep a leg at 5 to 7 minutes. |
| M95 | first minutes | **The first picture is the darkest.** Every leg opens at dawn with its lower half nearly black, and that frame waits for the first tap. Lift the near ground there without losing the dawn or the staff's contrast. |
| M93 | art, store | **Clouds that are not gold.** At about 0.15 to 0.2 of the day (the first minute) and 0.75 to 0.85 the cloud band is a hard yellow beside a pink sky. Run 512 cured this for 0.67 only. Then redraw the store pictures, which also show the road from before run 522. |
| M96 | reasons to return | **The end of the festival, without reading.** After the cheering, three lines of plain text on a dark veil ask what next (`showFestivalChoice`). Give it the game's paper and a picture for each door, as the case and the book have, and let the bard and the crowd be seen behind it. Is the next morning's road different for somebody who has played the festival? See with `festival-eve.mjs` and `week.mjs`. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run (next: 532) is a first-time-player review that reorders this
table. It is not a task in it. M12 waits for a phone; the rest came from run 522's
review: a whole first leg, days 6 to 8 and days 12 and 13, played at 360x740.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
