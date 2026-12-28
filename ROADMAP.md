# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M111 | first minutes | **The purse rests out of sight on the walk.** It stands at one number for the last three minutes of a leg (86, from 191 s to the fire). Show it when it changes, at a stop that pays and at the fire. The cloaks must stay reachable (`cloaks.mjs`). |
| M113 | core feel | **The first 97 seconds are one tune.** On all three first legs played, the walk and then the busk played the same one, over and over. Try another on the walk up to the busk, or the busk at a different place in it. `monthOfWalking.test.ts` answers for the letters. |
| M112 | mobile features | **On its side, the fire is hidden.** The two buttons lie over the bard and the fire at 844x390. Portrait is right. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run (next: 551) is a first-time-player review that reorders this
table. It is not a task in it. M12 waits for a phone.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
