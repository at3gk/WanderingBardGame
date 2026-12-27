# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M92 | reasons to return | **The festival you can see.** Thirteen fires lead to it, and on an upright phone it is an ordinary campfire under a page that says "stalls and banners, and a stage". `FestivalGrounds` is built, but it stands behind the page. Show the lanterns and people first and the words after; a button with a picture, not "tap anywhere" in a sentence; listeners gather as each carried tune is played, as at a busk. Check with `FIRES=12 DAYS=1 week.mjs`, then play the whole set. |
| M93 | art, store | **Clouds that are not gold.** At about 0.15 to 0.2 of the day (the first minute) and 0.75 to 0.85 the cloud band is a hard yellow beside a pink sky. Run 512 cured this for 0.67 only. Then redraw the store pictures, which also show the road from before run 522. |
| M94 | first minutes | **A shorter wait for the first meeting.** On a first leg played through, busk to first meeting took 75 s and view to second 52 s, in one framing. Look at the first leg's spacing (`road.ts`), or give the long gap something already built (a finished line answered, the waiting listener's wave). Keep a leg at 5 to 7 minutes. |
| M95 | first minutes | **The first picture is the darkest.** Every leg opens at dawn with its lower half nearly black, and that frame waits for the first tap. Lift the near ground there without losing the dawn or the staff's contrast. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run (next: 532) is a first-time-player review that reorders this
table. It is not a task in it. M12 waits for a phone; the rest came from run 522's
review: a whole first leg, days 6 to 8 and days 12 and 13, played at 360x740.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
