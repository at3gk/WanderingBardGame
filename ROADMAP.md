# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M160 | reasons to return | **Something to look for between the view and the last meeting.** On that leg the 140 m from 201 s to 265 s are the plainest minute: same camera, same lane, birds and flowers only. See first whether somebody coming the other way (`core/passerBy.ts`) can fall there, before making anything new. (Run 584: by the rules one already comes there, into view at 332 m of the 311 to 452 m stretch on the 30 December road. So first look at whether they are noticed, and what the metres after them hold.) |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run is a first-time-player review that reorders this table. The
next is run 588. M12 waits for a phone.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
