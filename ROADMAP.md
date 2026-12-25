# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M27 | store | **Privacy, in the app.** Apple wants the policy easy to find inside the app, and a link out is not allowed for children. Show `public/privacy.html`'s words at the end of the songbook. |
| M20 | store | **Release candidate.** Release builds ready to sign, for both phones, every line of DESIGN's "Done means" checked with evidence, and one list of what only the human can do. |
| M32 | performance | **Take out the old lane.** Since run 458 no screen draws the staff that stood in the world, but its path, fan, fit and fade code still ships in `SongNotes.ts`, with the camera and crowd rules made for it (`tightestLaneEnd`, `BUSK_LISTENER_SLOTS_TALL`, parts of `buskFrame.test.ts`, `note-clear.mjs`). Remove what nothing uses, and look at every shot before and after. |
| M31 | tablets | **Pages a child can read on a tablet.** On an iPad the songbook, tonight's page and the fire's staff are phone-sized in a corner of a big screen (`docs/store/pictures/ipad` 5, 6 and 8). Size them to the screen, then draw that set again. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run (next: 464) is a first-time-player review that reorders this
table. It is not a task in it.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
