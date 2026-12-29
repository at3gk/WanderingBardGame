# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M125 | first minutes | **The riverside has a river, held upright.** `river-seen.mjs`: it is never more than 0.24% of an upright picture, against 2.5% sideways. A new player walks 200 m of "riverside" and sees none. Bring it to the lane somewhere, or let the lane bend to it. |
| M124 | art | **An oak right overhead is leaves, not a dark slab.** Held upright, a round tree beside the lane fills a top corner with one near-black flat-sided block. Seen at 245 to 270 m on 2026-12-29's road. The willow's soft crown (`soften` in `willowGeometry`) may be the answer. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run (next: 561) is a first-time-player review that reorders this
table. It is not a task in it. M12 waits for a phone.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
