# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M229 | reasons to return | **The farmer is not the charcoal burner.** Day three played whole in run 642: the farmer at the busk (company 2, `buskLooks.ts`) has a white shirt, blue trousers, straw hat, beard and a pole, and 150 m on so has the charcoal burner (`meetingLooks.ts`), who "has not spoken in four days". The first pilgrim is close to both. Give the farmer another outline and colours, and add a test that no busk look is near a meeting look of the same kind. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run is a first-time-player review that reorders this table. The
next is run 648. Run 638 played day one whole and day two to its busk: nothing broke, and its three weakest things are done. M12 waits for a phone.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
