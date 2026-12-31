# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M187 | art and sound | **Fallen logs look as if they float.** At a meeting a log on the slope behind hangs over a bush or the grass with no shade under it (run 607: `FIRES=13 DAYS=3 week.mjs`, day 15 at the cat, day 14 at the nightingale). First find out which it is: off the ground at one end on a slope, or only missing shade where it lies. Then sink it, tilt it to the ground or keep it off steep places. |
| M188 | reasons to return | **The longest new tune's sign fills the screen.** *New today: My Bonnie Lies Over the Ocean* breaks over two lines, but its box keeps the full width, so the paper runs edge to edge and the boat stands far from the words (run 607, 360 wide). Paper and picture should close up round the broken words (`ui/roadSign.ts`). |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run is a first-time-player review that reorders this table. The
next is run 608. M12 waits for a phone.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
