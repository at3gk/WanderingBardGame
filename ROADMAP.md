# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M90 | art and sound | **The nightingale at dusk.** Of the nine animals it is the one still hard to name: brown on brown, a square head, a bill like a thorn (`who-is-met.mjs`, 0.85). A rounder breast, a paler front, an open bill on the note it sings. |
| M91 | core feel | **Nobody slides away.** The dog has legs that walk (run 519). The fox and the deer still leave on stiff ones, gliding (`updateCreature`, `DEPART_SPEED`). Look at the first two seconds after walking on at 360x740; if it shows, give them the dog's step, or let the fox stay sat as the cat does. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run (next: 522) is a first-time-player review that reorders this
table. It is not a task in it.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
