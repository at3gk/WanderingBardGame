# ROADMAP — to v1.0 for mobile

At most 20 open tasks. M2, the last setup task, goes first. After that take
the task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M2 | setup | **An APK to download.** Capacitor Android project plus a GitHub Actions job that uploads a debug APK. The app needs a relative Vite `base` and no service worker; the web build keeps both. App id `io.github.at3gk.wanderingbard` (permanent once published). Then notify the human with install steps. |
| M3 | core feel | **A staff you can read on a phone.** In portrait the staff is a narrow slanted ribbon beside the bard, its lines bend, and neighbouring notes overlap, while the bottom third of the screen is bare road. Make it level, wide and near the thumb, with the walk still visible. Meet DESIGN's 10 px rule. Bring `paintOrder` from branch `claude/gracious-davinci-62o89k`. Likely two runs: layout first, then note spacing. Known: notes one beat apart and close in pitch overlap at full size (`headgap.mjs`: 0.40 portrait, under 1 is an overlap), and shrinking them costs legibility, so give them room along the lane instead. |
| M4 | onboarding | **Shown, not told.** The first note waits at the barline, glowing, until tapped; then the tune moves. Replace the 21-word instruction (it sits over the trees for 9 s) with a few words at most. Check with a player who does nothing for 30 s and one who taps at random. |
| M5 | performance | **First tap within 5 s.** `first-tap.mjs` on the phone profile: 6.2 s and 6.6 s on a first visit (run 424). About 3.4 s of that is boot after the script arrives. Find what can wait until after the first frame. |
| M6 | mobile | **Interruptions lose nothing.** Save when hidden, not only on `pagehide`; pause the tune and restart it on a clean beat; survive calls, lock, headphones unplugged and being killed. Android back closes what is open, then leaves. |
| M7 | onboarding | **The first fire in one sitting.** Bring a leg to 5-7 minutes of steady play, keeping the daily road the same for everyone. Check that the busks, meetings and light still have room. |
| M8 | learning | **The fire asks for one line.** After the page, offer one phrase of the tune just walked on the practice ladder: optional, unmarked, about 30 seconds. Reuse practice; build no new screen. |
| M9 | core feel | **A tap you can feel, and a sound switch.** Light haptic on a hit (none on a miss), honouring the phone's setting. There is no way to silence the game today; add one within thumb reach. |
| M10 | return | **A fire worth reaching.** The first camp page: played today, festival ahead, tomorrow's road, one clear way on. At 390x844 the page appeared about 14 s after arrival (headless, busy CPU: remeasure) as small dim text; make it readable and prompt. |
| M11 | mobile | **Thumb-sized menus.** Songbook, instruments and practice in portrait: 48 px rows, opened and closed from the lower half, clear of gesture bars. |
| M12 | performance | **Cool and steady for 20 minutes.** Frame-rate cap, less work while resting or paused, a sensible default tier for mid-range Android. Tune to the human's report from a real phone once there is one. |
| M13 | learning | **Does a month cover the staff?** Simulate 13 legs of ordinary play: how often each position is met, and when its letter fades. Fix gaps by song order, not new songs. |
| M14 | art, sound | **The lute on a phone speaker.** Phone speakers drop the low end. Check the mix with the bass removed, and make the player's own note the clearest thing heard. |
| M15 | return | **Day two.** Open the app on a second and a tenth day. The welcome should take one tap and show what is new on this road. Cut anything that repeats. |
| M16 | mobile | **Saves that last.** Keep saves in the app's own storage, move existing ones over (Safari deletes web saves after 7 days away), and make the keepsake export work through the phone's share sheet. |
| M17 | onboarding | **Playable by everyone.** Large system text, contrast over bright sky, reduced motion, left thumb, screen reader names. |
| M18 | store | **iOS project.** Add the Capacitor iOS shell and an unsigned simulator build in Actions. Signing needs an Apple account: Blocked on human. |
| M19 | store | **Store kit.** App icon, splash, screenshots from the real game, listing text, privacy page, data-safety and families-policy answers. Look up the current rules when doing it. |
| M20 | store | **Release candidate.** Release build ready to sign, every line of DESIGN's "Done means" checked with evidence, and one list of what only the human can do. |

Every tenth run (next: 434) is a first-time-player review that reorders this
table. It is not a task in it.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
