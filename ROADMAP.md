# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M50 | art and sound | **A puddle that looks like a saucer over his hat.** On Fiddlehead Road's opening shot a pale puddle lies just above the bard's hat and seems to float. Keep puddles out of the strip behind him in the first shot, without a new random draw. |
| M51 | reasons to return | **The sign shows today's new tune.** "New today" on the road's sign (`ui/roadSign.ts`) and "played" on tonight's page name a tune in words only. Put its songbook picture (`tuneMark`) there, so a child sees the same lamb in all three places. Check `word-contrast.mjs` (`SIGN=1`), `day-two.mjs`, `camp-page.mjs`. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run (next: 484) is a first-time-player review that reorders this
table. It is not a task in it.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
