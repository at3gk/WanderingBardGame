# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M40 | first minutes | **A crowd you can count.** At a busk the four listeners stand in one clump: the pedlar's arm covers his face and the child is behind the elder's staff (store picture 2, now that faces can be seen). Spread them so each face is clear of the others at 360x740, and nobody stands behind the bard or the staff. Run `busk-frame.mjs`, `busk-gathers.mjs` and `busk-ahead.mjs`. |
| M37 | art and sound | **Hear them join.** Each person who comes over to a busk is only seen. Let each add a small sound on the beat, a clap or a hum, under the tune and through `master`. Run `phone-mix.mjs`. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run (next: 474) is a first-time-player review that reorders this
table. It is not a task in it.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
