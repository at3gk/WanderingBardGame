# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M52 | first minutes | **Big words on a small phone.** At 320x568 with `TEXT=1.5` the sign and the journal get a 116 px column beside the purse: one word a line, and the name is cut. In `hudLayout.ts` put the card under the purse when the room beside it is too narrow (`inRow`). Check `big-text.mjs`, `word-contrast.mjs`. |
| M53 | art and sound | **A far puddle at noon is a white pebble.** 25 to 40 m off it mirrors only bright sky (store picture `1-walk`). Let it sink toward the road's colour with distance, by a uniform or the fill, not a new program. Look with `first-puddles.mjs` and at noon. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run (next: 484) is a first-time-player review that reorders this
table. It is not a task in it.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
