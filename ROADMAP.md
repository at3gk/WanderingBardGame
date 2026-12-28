# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M115 | first minutes | **On its side, the first new instrument is a tiny picture.** At 844x390 the first fire's page drops "A Reed Flute travels with you now" to an icon by the road's name, and keeps the postcard. The best news of the night should keep its words. |
| M114 | reasons to return | **The sign doesn't know the second tune.** Since run 543 the way to the busk has two; `newTuneOn` asks only after the first of each stretch, so a new second one goes unsaid. It depends on the instrument's pace whether it is reached: say it only when it will be. |
| M116 | art and sound | **A cream cottage has a navy side.** The shaded wall reads as other paint, by day, close to the lane (first road of 2026-12-28, near 200 m). Warmer and lighter shade; watch `frame-quality.mjs`. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run (next: 551) is a first-time-player review that reorders this
table. It is not a task in it. M12 waits for a phone.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
