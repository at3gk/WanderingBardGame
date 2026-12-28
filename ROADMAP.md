# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M93 | art, store | **Clouds that are not gold.** At 0.75 to 0.85 of the day the cloud band is a hard yellow beside a pink sky. Run 512 cured this for 0.67 and run 524 most of dawn (a little amber is left at 0.28): turn golden hour's horizon and sun the same way in `sky.ts`. Then redraw the store pictures, which also show the road and the dawn from before runs 522 and 524. |
| M98 | reasons to return | **Something ahead after the first festival.** From the fourteenth fire on, the row of fires is gone and every page says the same line ("still humming your songs"), so whoever finished the first month has nothing to walk toward. Let the festival come round again after thirteen more: `isFestivalEve`, `festivalReached` and `legsToFestival` in `core/journey.ts` count one festival only. The fires fill again, the crowd is whoever was met since, the set may have Book Two in it. An old save past thirteen must never find itself late. |
| M97 | reasons to return | **Somebody new, all the way to the festival.** Since run 525 a leg nearly always has two meetings, so 26 before the festival from a table of 27. The first week stays fresh (a test says so); look at legs 8 to 13 with `week.mjs` (`FIRES=7`). If the same few come round, let a second meeting with somebody go differently (they remember him) before adding anybody. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run (next: 532) is a first-time-player review that reorders this
table. It is not a task in it. M12 waits for a phone; the rest came from run 522's
review: a whole first leg, days 6 to 8 and days 12 and 13, played at 360x740.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
