# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M159 | first minutes | **A different tune to end the first leg on.** Played as a newcomer (run 583), *Mary* comes three times in under six minutes: setting out, at the busk, and again from the last meeting to the fire. The busk's return is meant (run 543); the third is only the rotation coming round. End on another low tune, or on the one heard once, and keep to day one's seven places (`tunesOf`, `turnWalkTune`). |
| M160 | reasons to return | **Something to look for between the view and the last meeting.** On that leg the 140 m from 201 s to 265 s are the plainest minute: same camera, same lane, birds and flowers only. See first whether somebody coming the other way (`core/passerBy.ts`) can fall there, before making anything new. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run is a first-time-player review that reorders this table. The
next is run 588. M12 waits for a phone.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
