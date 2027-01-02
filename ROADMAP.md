# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M232 | learning | **Play days five to eight as a child who is often late, and mend the weakest thing in the learning.** Runs 643 and 644 were art, so the next is not. `week.mjs` with `FIRES=4 DAYS=4 FINDS=0.5`, then the walks by hand with late and missed taps: does each day ask for one note more than the last, and does a name got wrong come back soon? Write here what is found; mend the worst. |
| M231 | art | **The old woman at the second day's busk has no face.** Seen in run 644: her hood (`crown: 0xd8bc78`), shawl and skin are one straw colour in daylight, so the head is a yellow box with two dots. Look at `BUSK_LOOKS[1].elder` in `buskLooks.ts`: a hood a good step deeper than the face, or hair (`longHair` needs adding for a seated figure). While there: everybody standing ends in two bare sticks; give them shoes as the seated have (M226). `COMPANY=1 busk-faces.mjs`, `BUSK=1 people-clear.mjs`. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run is a first-time-player review that reorders this table. The
next is run 648. Run 638 played day one whole and day two to its busk: nothing broke, and its three weakest things are done. M12 waits for a phone.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
