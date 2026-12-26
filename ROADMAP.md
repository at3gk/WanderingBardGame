# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M64 | art and sound | **A forest you walk through.** Played on 2026-12-26: from 250 to 600 m the "forest" is an open field with a few pines on the horizon, and only one meeting in three minutes. Bring trees near the road, clear of stops, views, faces and the opening frame, without costing a phone more triangles than the village does. Check `opening-frame.mjs`, `far-trees.mjs`, `frame-cost.mjs`. |
| M65 | first minutes | **An animal you can see at sundown.** The deer meeting (same day, 504 m): brown on brown, small, legs lost in grass. Give animals the figures' `fill` or a clearer place to stand. Check `who-is-met.mjs` at `HOURS=0.6,0.95`. |
| M66 | art and sound | **A tree does not cover a view.** Same day, the view at 316 m: a cropped crown fills the top left beside the birds. Keep big trees out of a view's frame. Check `view-stop.mjs`. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run (next: 502) is a first-time-player review that reorders this
table. It is not a task in it.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
