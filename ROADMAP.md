# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M80 | performance | **Back under five seconds.** `first-tap.mjs` (`QUICK=1`) sits on its 5 s budget: run 505 read 4.8 to 5.3 s, and the game before it did too. The 2 s of download can't move much; find what the 3 s after it is spent on, and put off what the first note doesn't need. |
| M77 | art | **The fire's page on paper.** Since run 502 it is the last place where words stand on a black smudge, worst when the fire comes by day. Its pictures and faded inks are drawn for the dark, so they need an edge for paper (`INK_EDGE`). |
| M79 | mobile features | **The songbook's last page.** "Which tune shall we walk to?" stands over Save, Bring back, Picture quality and Privacy, which have no pictures. Its own heading, and a mark each. |
| M75 | reasons to return | **Night skies nobody sees.** The ringed moon and the green light are drawn and tested, and came up 0 times in 1500 days: their hours (0.85 and 0.88 on) fall after the last meeting stop. Give them an hour that is walked, or show them at the fire, or cut them. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run (next: 512) is a first-time-player review that reorders this
table. It is not a task in it.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
