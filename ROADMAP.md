# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M18 | store | **iOS project.** Add the Capacitor iOS shell and an unsigned simulator build in Actions. Give it what Android's shell has: `BardShelf` (run 430; Safari deletes web saves after 7 days away), `BardFiles` (run 449, the share sheet does both), a `BardTouch` tick and `BardText` size. Check that Reduce Motion reaches `core/calm.ts` and that VoiceOver presses the road (run 451). Signing needs an Apple account: Blocked on human. |
| M19 | store | **Store kit: the pictures.** App icon, splash (both phones), Play's feature graphic, and screenshots from the real game. Sizes are in `docs/store/forms.md`; the words were done in run 453. |
| M27 | store | **Privacy, in the app.** Apple wants the policy easy to find inside the app, and a link out is not allowed for children. Show `public/privacy.html`'s words at the end of the songbook. |
| M20 | store | **Release candidate.** Release build ready to sign, every line of DESIGN's "Done means" checked with evidence, and one list of what only the human can do. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run (next: 454) is a first-time-player review that reorders this
table. It is not a task in it.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
