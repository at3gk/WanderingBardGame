# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M49 | first minutes | **A child who can't read can choose a tune.** The songbook lists tunes by name only (seen at 360x740, run 479). Give each a small drawn picture beside its name (a lamb, a bun, a boat, a star, a bridge), in the hand of `ui/pageMarks.ts`. Rows stay 48 px; a test says every tune has one; `songbook.mjs`, and again with `TEXT=1.5`. |
| M50 | art and sound | **A puddle that looks like a saucer over his hat.** On Fiddlehead Road's opening shot a pale puddle lies just above the bard's hat and seems to float. Keep puddles out of the strip behind him in the first shot, without a new random draw. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run (next: 484) is a first-time-player review that reorders this
table. It is not a task in it.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
