# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M48 | performance | **Medium quality still misses the first tap.** Most mid-range phones start on medium: `TIER=medium QUICK=1 first-tap.mjs`, first visit, 5.1 to 5.4 s against the 5 s v1.0 promises (run 477; low is 4.3 to 4.6). It links 21 programs, 8 more than low, before the first note. See which of them (occlusion, motion, shafts, figure shadow) can start after the first frames without a visible jump, then make the tool fail on medium too. |
| M44 | store readiness | **The Android check that sometimes sees no window.** `android-smoke.mjs`, "a screen reader": `uiautomator dump` said "null root node" for all 60 s (Actions runs 51859395420, 51814676008); other runs of the same code pass. Cause not known. A red run on main stops the test app being published. First print what window has focus when it fails (`dumpsys window`), then fix the cause; never drop the check. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run (next: 484) is a first-time-player review that reorders this
table. It is not a task in it.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
