# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M132 | first minutes | **No flower on his hat.** At a busk (seen at 360x740, 2026-12-29) the bed of clumps just past the stop (`clearOfStops`) stood dead behind his hat for the whole tune, and looked like it grew out of it. Keep clumps out of the column he covers from the busk's camera; `meeting-flowers.mjs` asks only about faces. |
| M133 | art | **Whoever is met belongs to the land in the picture.** A crossroads stands on a seam and he halts 4 m short, so the traveller is drawn from the land behind him: a ferryman and his boat on a dry wooded hill, no water in sight. Draw them from the land ahead (`startEncounter`, `biomeAt(stop.s)`), and see that the first meeting, the words and the festival's faces still agree. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run (next: 571) is a first-time-player review that reorders this
table. It is not a task in it. M12 waits for a phone.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
