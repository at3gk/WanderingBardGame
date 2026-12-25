# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M36 | first minutes | **See the busk coming.** The person waiting there appears the moment the bard stops. They should stand by the road from far off, so the first 100 s of walking has somewhere to be going (DESIGN, "You can see events coming"). |
| M37 | art and sound | **Hear them join.** Each person who comes over to a busk is only seen. Let each add a small sound on the beat, a clap or a hum, under the tune and through `master`. Run `phone-mix.mjs`. |
| M39 | art and sound | **Faces you can see against the sun.** In the afternoon everyone met has the sun behind them, and their faces and clothes go nearly black (store picture 4). Lift the shade on people met, by a uniform, until a face reads at 360 px at every hour. Look with `who-is-met.mjs` and `DAY=0.6`. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run (next: 474) is a first-time-player review that reorders this
table. It is not a task in it.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
