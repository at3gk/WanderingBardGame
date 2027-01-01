# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M218 | first minutes | **His hat stays whole as a meeting begins.** At the first dog his brim and elbow touch the left edge for a moment (360x740; M213's price). `meeting-halt.mjs` allows his hat's middle 0.88: see whether the turn can ease without hiding anybody again. |
| M219 | art | **The goose-boy's goose is seen at every busk.** On the second day, when the gardener came first, his basket stands in front of the goose (a quarter of the boy and bird covered, 360x740). `COMPANY=1 busk-faces.mjs` fails on it. Turn the basket or the goose to the other side. |
| M220 | reasons to return | **He walks in to the festival too.** There he is still put beside the fire in one frame, some metres from the lane (M217 did the other fires). See it stepped by hand, then give him the same walk, ending on his feet. |
| M221 | art | **The page's pictures on the smallest phone held sideways.** `ONLY=phone-sideways-old camp-page.mjs` finds four of them missing, first fire and later. Older than run 631. Make room, or say which may go. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run is a first-time-player review that reorders this table. The
next is run 638. M12 waits for a phone.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
