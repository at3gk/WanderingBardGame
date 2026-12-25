# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M28 | learning | **A clef on the staff.** No staff in the game has one: not the walk's, the fire's or the practice one. Paper music always does, and it is what makes the second line G. Draw a treble clef at the left of all three, quiet, never under a note or the barline, and check the lead time still holds at 360 px. |
| M29 | onboarding | **The first fire for a child who can't read, and no empty purse.** Tonight's page says six lines in words. Lead with pictures already in the game (the road's flames, gifts, tomorrow's land) and cut the words to what a parent wants. Hide the purse until the first coin lands in it. |
| M19 | store | **Store kit: the pictures.** App icon, splash (both phones), Play's feature graphic, and screenshots from the real game. Sizes are in `docs/store/forms.md`; the words were done in run 453. |
| M27 | store | **Privacy, in the app.** Apple wants the policy easy to find inside the app, and a link out is not allowed for children. Show `public/privacy.html`'s words at the end of the songbook. |
| M20 | store | **Release candidate.** Release builds ready to sign, for both phones, every line of DESIGN's "Done means" checked with evidence, and one list of what only the human can do. |
| M30 | tap feel | **A staff you can read sideways.** On a phone held sideways the walk's staff is a stamp far up the road (`note-lead.mjs`: 61 px of run, 0.40 of its lane) while the upright one fills the width. Try the flat staff there too, along the foot. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run (next: 464) is a first-time-player review that reorders this
table. It is not a task in it.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
