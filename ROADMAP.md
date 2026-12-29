# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M128 | first minutes | **A tune's picture with its name.** When the second tune starts (about 30 s in) and at the busk, the strip says "Are You Sleeping?" and nothing else. A child of five can't read it. Every tune already has a picture in the songbook (`tuneMarks.ts`): show it beside the name, so the same picture means the same tune everywhere. |
| M127 | art | **Bushes and firs are still cut blocks.** Beside the leafy oaks of run 555, a bush is a dark flat hexagon and a fir close by is three flat triangles (day of 2026-12-31, 60 m and 240 m). The oak's sprays (`leafyCrown`) may do for the bush; keep it as cheap, there are many. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run (next: 561) is a first-time-player review that reorders this
table. It is not a task in it. M12 waits for a phone.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
