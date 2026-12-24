# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M11 | mobile | **Thumb-sized menus, the songbook first.** Its titles are faint 13 px italics over the moving road and long ones are cut off. A solid page behind them, 17 px type, 48 px rows, opened and closed from the lower half, clear of gesture bars. The corner says "Wandering"; make it look like a book. Then the instrument case and practice. |
| M21 | onboarding | **Fewer words on the road.** A busk ends in up to 35 words, over 11 s, while notes are already coming. Say it in about 12, and let the crowd show the rest. Check every line that can appear while notes are moving. |
| M13 | learning | **Does a month cover the staff?** Simulate 13 legs of ordinary play: how often each position is met, and when its letter fades. Fix gaps by song order, not new songs. Legs are less than half as long since run 429, so expect slower fading. Decide too whether a note found by name at the fire (run 434) should count: it is better evidence of reading than any tap on the walk. |
| M15 | return | **Day two.** Open the app on a second and a tenth day. The welcome should take one tap and show what is new on this road. Cut anything that repeats. |
| M14 | art, sound | **The lute on a phone speaker.** Phone speakers drop the low end. Check the mix with the bass removed, and make the player's own note the clearest thing heard. |
| M12 | performance | **Cool and steady for 20 minutes.** Frame-rate cap, less work while resting or paused, a sensible default tier for mid-range Android. Tune to the human's report from a real phone once there is one. |
| M16 | mobile | **Saves that last.** Android already copies every save to the app's own storage (run 430, `core/appShelf.ts`); give iOS the same `BardShelf` (Safari deletes web saves after 7 days away), and make the keepsake export work through the phone's share sheet. The app hides the keepsake and postcard rows until then (`IS_APP` in RoadStage). |
| M17 | onboarding | **Playable by everyone.** Large system text, contrast over bright sky, reduced motion, left thumb, screen reader names. |
| M18 | store | **iOS project.** Add the Capacitor iOS shell and an unsigned simulator build in Actions. Give it a `BardTouch` tick like Android's (run 433). Signing needs an Apple account: Blocked on human. |
| M19 | store | **Store kit.** App icon, splash, screenshots from the real game, listing text, privacy page, data-safety and families-policy answers. Look up the current rules when doing it. |
| M20 | store | **Release candidate.** Release build ready to sign, every line of DESIGN's "Done means" checked with evidence, and one list of what only the human can do. |

Every tenth run (next: 444) is a first-time-player review that reorders this
table. It is not a task in it.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
