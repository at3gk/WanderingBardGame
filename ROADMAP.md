# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M106 | performance | **Something to look at while the road loads.** On the web a new player sees a blank page for about 4 s. Draft PR #657, cut from an old main by another session, shows the hat from 0.2 s and says it takes 19 kB off the first download. Redo what still fits on today's main; check with `first-tap.mjs`. |
| M103 | art and sound | **The last minute before the fire.** From about 60 m short, the land is nearly black, the ruts are red lines and only thin smoke says a camp is near. Its glow should be seen from far off and warm the road as he comes. |
| M104 | store readiness | **Store pictures with the flowers in them.** `store-shots.mjs`; the first picture should show the road answering. |
| M105 | art and sound | **The roof at the first busk.** On 2026-12-28 a blank peach slab fills the top right for 45 s. Give near roofs courses, or stand no cottage that close to a busk's right. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run (next: 542) is a first-time-player review that reorders this
table. It is not a task in it. M12 waits for a phone.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
