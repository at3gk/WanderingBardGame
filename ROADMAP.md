# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M129 | art | **Ferns and river reeds are black specks.** In daylight, at noon, a fern under a tree and a reed on the bank are near-black litter on bright grass (2026-12-31 at 240 m by the standing stone, 2026-12-29 at 240 m across the river). The bush had the same fault; its cure was normals that look up (`leafyCrown`) and light on the shaded side. `fernGeometry`, `reedClumpGeometry`. |
| M130 | store readiness | **Take the store pictures again.** The bridge, banner, trees, firs and bushes have all changed. `store-shots.mjs`, `DRAFT=1` first; do it after M129. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run (next: 561) is a first-time-player review that reorders this
table. It is not a task in it. M12 waits for a phone.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
