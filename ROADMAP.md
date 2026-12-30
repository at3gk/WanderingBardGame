# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M144 | reasons to return | **Which tunes does the fire name?** Five were walked in run 572's leg and the page named three: *Are You Sleeping?* and *London Bridge*, both played, were left out. Find out whether that is the rule or a fault, and make "what you played" true at a glance. |
| M145 | performance | **Is the first tap still under 4 s?** Last measured in run 534 (3.88 s). Bridges, leafy trees and staves at stops have come since. Run `first-tap.mjs`, and win back what they cost. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run is a first-time-player review that reorders this table. The
next is run 578. M12 waits for a phone.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
