# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M185 | art and sound | **The cat's wall is black in daylight.** At the wall cat's meeting the side of the wall that faces the camera is near black (36,41,38 at 390x844, leg 8 in the afternoon, run 605), a hole in a sunlit field with two cats on it. It is a figure's part with no light on its shaded side: give the wall the fill that houses and stones have (`BUILT_FILL`, `fill`), in `SmallCreatures.ts`. Then look at the other props that come with a meeting (cart, boat, shrine, hedge) in the same light: `who-is-met.mjs`. The cats must still stand out from it. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run is a first-time-player review that reorders this table. The
next is run 608. M12 waits for a phone.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
