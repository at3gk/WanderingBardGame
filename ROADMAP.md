# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M184 | art and sound | **The ringed moon dips behind the page.** At fires 3 and 8 the camera's slow breath carries the moon 14 px up and down on an upright phone, and for part of each swing the page covers the foot of its ring (seen on main too, run 604; `fire-sky.mjs` fails on `small` and `portrait`). The free strip is about 60 px and the ring 50. Steady the sky at the fire (less height in the `resting` drift in `CameraRig.ts`), or hold the moon to its place on the screen as `hangRoadMoon` does, then place it a little higher. Judge it over 15 s, not at one moment: make the tool do so. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run is a first-time-player review that reorders this table. The
next is run 608. M12 waits for a phone.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
