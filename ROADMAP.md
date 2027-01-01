# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M217 | first minutes | **He sits down at the fire without standing on his seat.** As the camp's shot arrives he stands on the log, upright, with the flame behind him, before he is seen sitting (first day, 360x740, about 6 s before the page). Step it by hand, then have him come round the log or sit sooner. |
| M218 | first minutes | **His hat stays whole as a meeting begins.** At the first dog his brim and elbow touch the left edge for a moment (360x740; M213's price). `meeting-halt.mjs` allows his hat's middle 0.88: see whether the turn can ease without hiding anybody again. |
| M219 | art | **The goose-boy's goose is seen at every busk.** On the second day, when the gardener came first, his basket stands in front of the goose (a quarter of the boy and bird covered, 360x740). `COMPANY=1 busk-faces.mjs` fails on it. Turn the basket or the goose to the other side. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run is a first-time-player review that reorders this table. The
next is run 638. M12 waits for a phone.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
