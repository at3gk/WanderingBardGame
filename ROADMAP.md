# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M41 | art and sound | **People who look glad.** Up close at a busk the listeners' eyes and straight mouth read as a frown (seen in run 471). Turn the mouth up, and up more when they cheer. Check with `busk-faces.mjs` and `HOURS=0.6,0.95 who-is-met.mjs`. |
| M43 | tap-and-play feel | **A tap that hits nothing.** Tapping between notes does nothing at all: no sound, no light. On purpose (a sound would misplace the tune), but a child may think the game is broken. Judge it as a first-time player in run 474; if it needs an answer, make it a small one at the finger or on the bard, never a note, a mark or a loss. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run (next: 474) is a first-time-player review that reorders this
table. It is not a task in it.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
