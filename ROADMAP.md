# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M153 | first minutes | **The fire is seen, not covered.** On 360x740 tonight's page hides the top of the flame from about the fourth fire (`week.mjs`). *You played five tunes, from ... to ...* takes two lines to repeat the row of pictures above it. Keep it for screen readers only, then check `camp-page.mjs` and `TEXT=1.5`. |
| M154 | reasons to return | **The second month.** Play legs 14 to 17 (`FIRES=13 week.mjs`; its save needs a festival behind it). What is new after the first festival, and what is said twice? Fix the weakest. |
| M155 | learning | **A slow child keeps their letters.** With seven places on day one each comes more often: play days 1 to 3 as a slow child (`LOOSE=250 MISS=0.4 whole-leg.mjs`) and see that letters still stay for them. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run is a first-time-player review that reorders this table. The
next is run 588. M12 waits for a phone.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
