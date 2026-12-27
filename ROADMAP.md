# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M30 | tap feel | **A staff you can read sideways.** On a phone held sideways the walk's staff is a stamp far up the road (`note-lead.mjs`: 61 px of run, 0.40 of its lane) while the upright one fills the width. Try the flat staff there too, along the foot. That also gives it the clef, which only the flat staff has (run 455). Then take the three sideways store pictures again (`ONLY=wide`). |
| M31 | art | **People you can see at noon.** From late morning to afternoon the bard's back and every listener go nearly black on a phone: they face away from the sun, and his rust cloak, the one warm thing in the frame, is lost. A small animal at a meeting is hard to find too. Compare busks at `dayFraction` 0.15 and 0.7. A visible fault, so the light or their colours may change; the pipeline may not. |
| M27 | store | **Privacy, in the app.** Apple wants the policy easy to find inside the app, and a link out is not allowed for children. Show `public/privacy.html`'s words at the end of the songbook. |
| M20 | store | **Release candidate.** Release builds ready to sign, for both phones, every line of DESIGN's "Done means" checked with evidence, and one list of what only the human can do. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run (next: 464) is a first-time-player review that reorders this
table. It is not a task in it.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
