# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M45 | first minutes | **A drumming child loses the meeting.** Tapping on through a first meeting ends it in 2.3 s of its 5 (the guard is `STOP_GUARD_SEC`): a ten-word line and a person nobody saw. Hold taps until the person has been looked at, longer the first time, without trapping an adult who has read it. |
| M47 | performance | **The first tap is at its limit.** `first-tap.mjs`, phone profile, first visit: 4.7 to 5.3 s in seven tries (run 475; main is the same), against the 5 s v1.0 promises. It was about 4.1 s once (search the archive for "Phone profile, first visit"). Run it with `MARKS=1`, find what grew, and win back half a second. |
| M44 | store readiness | **The Android check that sometimes sees no window.** `android-smoke.mjs`, "a screen reader": `uiautomator dump` said "null root node" for all 60 s (Actions runs 51859395420, 51814676008); other runs of the same code pass. Cause not known. A red run on main stops the test app being published. First print what window has focus when it fails (`dumpsys window`), then fix the cause; never drop the check. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run (next: 484) is a first-time-player review that reorders this
table. It is not a task in it.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
