# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M118 | art and sound | **The busk's picture doesn't show its banner.** Upright, he walks up to a banner with a note on it and a lantern, and the busk's own shot leaves both outside the frame (2026-12-29, 360x640). Bring one into it, over the crowd, without hiding a face (`busk-faces.mjs`). |
| M120 | core feel | **Flowers in front of the people met.** On a first walk a bunch of yellow flowers stood across the middle of three pilgrims (2026-12-29, 360x740, stop 1). Keep a bunch opened by the last notes before a stop out of the line from the eye to whoever is met (`bloomPlace`, `road-flowers.mjs`). |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run (next: 551) is a first-time-player review that reorders this
table. It is not a task in it. M12 waits for a phone.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
