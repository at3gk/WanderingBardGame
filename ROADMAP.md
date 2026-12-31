# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M183 | reasons to return | **The page covers the evening.** Since run 603 each day's dusk is its own, but about two seconds after he sits down the fire's page lies over most of the sky (`evenings.mjs`, the `fire` pictures), and only on a moon or green night does it wait. Time what a player really sees of dusk between the glow ahead and the page. If it is short, let the sky have a breath first on every night, or a shorter page; never a wait that holds up "Walk on". Not before `flame-seen.mjs` and `camp-page.mjs` pass. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run is a first-time-player review that reorders this table. The
next is run 608. M12 waits for a phone.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
