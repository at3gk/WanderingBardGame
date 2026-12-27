# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M84 | art and sound | **Nobody cut in half.** As he walks away from a busk the nearest listeners stand half out of the frame for a second or two (days 1 and 5, 360x740). They could step back, turn to go or fade before the edge takes them. Look with `busk-faces.mjs` and the `busk-after` picture of `week.mjs`. |
| M85 | mobile features | **"Remove animations", with the game open.** On Android the setting only reaches the camera at the next opening (run 512, both builds). Let the shell read it as the game comes back to the screen and tell the page, as it does the text size; then `core/calm.ts` believes either. The Android check already prints "with the game open". |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run (next: 522) is a first-time-player review that reorders this
table. It is not a task in it.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
