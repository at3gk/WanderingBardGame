# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M171 | art | **Stones on the lane and flower stems still have near-black edges** in bright light, right in front of the bard. Run 593 lightened the stones (`undergrowth.mjs` measures them now); find what keeps their shaded side so dark, or have fewer. |
| M173 | reasons to return | **The same view two walks running.** Legs 7 and 8 both ended at a windmill (run 594, `FIRES=6 DAYS=3 GAP=2 week.mjs`). Count how often neighbours match in a month; let the last one or two views sit out. |
| M174 | learning | **Twinkle was on all three of legs 7 to 9.** Check what a steady player hears in weeks two to four: repeats teach, but a tune two legs running should be meant. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run is a first-time-player review that reorders this table. The
next is run 598. M12 waits for a phone.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
