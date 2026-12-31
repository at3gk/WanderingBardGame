# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M179 | art | **A cast shadow on the lane is navy, like water.** Low is brown and fine. On Medium and High, upright too, the bard's own shadow by the book button and the trees' far down the lane are navy (`DAY=2026-12-31 FROM=148 TO=220 STEP=72 QUALITY=medium SHOTS=<dir> crowns.mjs`). Look at `CAST_SHADOW_HUE` and `CAST_SHADOW_SKY` in `painterly.ts`. |
| M181 | reasons to return | **The sign has nothing new to say from day six.** With all twelve tunes known by day three, every morning with no new instrument reads "River and village today.", which last night's fire already said (days 6, 7, 9, 10, 12). Hold out one true thing with a picture: the windmill or castle he will see (`viewPlaceOfLeg`), or who came last. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run is a first-time-player review that reorders this table. The
next is run 608. M12 waits for a phone.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
