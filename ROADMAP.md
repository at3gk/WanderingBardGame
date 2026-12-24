# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M25 | learning | **Letters that leave when they are ready.** On the first leg a common place already reaches the sitting's cap, so its letter comes 850 ms late from day one, for a beginner nearly as soon as for a steady player (run 445, `monthOfWalking.test.ts`). Slow the first legs, and let notes that keep going by hold a letter back. The human's answer to Round 4 beats the simulation. |
| M26 | first minutes | **Something happens in the first 100 s.** Nothing but notes until the busk (the other half of M24). Play it as a newcomer first; look for a small answer from the road to good playing, using what exists (the birds of run 446, a passer-by), not a new system. |
| M16 | mobile | **Saves that last.** Android already copies every save to the app's own storage (run 430, `core/appShelf.ts`); give iOS the same `BardShelf` (Safari deletes web saves after 7 days away), and make the keepsake export work through the phone's share sheet. The app hides the keepsake and postcard rows until then (`IS_APP` in RoadStage). |
| M17 | onboarding | **Playable by everyone.** Large system text (run 443) and the staff's contrast (run 444) are done. Left: the pale words and corner marks over a bright sky, reduced motion, left thumb, screen reader names. |
| M18 | store | **iOS project.** Add the Capacitor iOS shell and an unsigned simulator build in Actions. Give it a `BardTouch` tick (run 433) and `BardText` size (run 443) like Android's. Signing needs an Apple account: Blocked on human. |
| M19 | store | **Store kit.** App icon, splash, screenshots from the real game, listing text, privacy page, data-safety and families-policy answers. Look up the current rules when doing it. |
| M20 | store | **Release candidate.** Release build ready to sign, every line of DESIGN's "Done means" checked with evidence, and one list of what only the human can do. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run (next: 454) is a first-time-player review that reorders this
table. It is not a task in it.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
