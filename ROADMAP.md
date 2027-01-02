# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M230 | art | **The children sent to bed have no hats on.** Seen in run 643: "Two children, sent to bed, have come down to listen", and the bigger wears a brimmed sun hat at dusk, the smaller a cap (`bigChild`, `smallChild` in `meetingLooks.ts`). Every standing figure has a brim unless it has a scarf or cap. Add bare hair to `TravellerLook.head` and dress the two for bed, in gowns of one cloth to the feet. Keep `people-clear.mjs` and the M229 test green. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run is a first-time-player review that reorders this table. The
next is run 648. Run 638 played day one whole and day two to its busk: nothing broke, and its three weakest things are done. M12 waits for a phone.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
