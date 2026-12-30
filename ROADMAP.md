# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M148 | art and sound | **People in clothes you can tell apart.** On the second day (run 574) the busk's pedlar, his cart and the postman were one dark lump at noon, and the man met at dusk was near black from hat to boots. The bard stays the brightest; the others need a colour each and a face that stands out. `PALETTES` in `Traveller.ts`, `meetingLooks.ts`; check with `busk-faces.mjs` and `who-is-met.mjs` at noon and dusk. |
| M149 | core feel | **A meeting with weather answers the tune.** From the seventh meeting one in six is seed-fluff, mist or snow: he stands with his back to the player and each note goes out to an empty road. Let each note stir what is in the air, or cut the stop and let it pass over the walk. |
| M147 | load time | **A smaller first download for the web demo.** Of 4.9 s to the first tap on the phone profile (run 573), 1.9 s is 335 kB arriving. Leave for later what the first minute never opens (the songbook, the festival, the staves at the fire, saves to a file), and measure with `first-tap.mjs`. The app gains little: say so if it is not worth it. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run is a first-time-player review that reorders this table. The
next is run 578. M12 waits for a phone.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
