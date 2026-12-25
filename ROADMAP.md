# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M35 | tap feel | **He stays in sight when the tune comes back.** After a meeting or a view the staff returns while the camera is still low, and covers him to the hat for a second or two. Bring the staff in as the camera arrives, or start the camera first. Check `note-lead.mjs` and `walk-plays.mjs`. |
| M36 | first minutes | **See the busk coming.** The person waiting there appears the moment the bard stops. They should stand by the road from far off, so the first 100 s of walking has somewhere to be going (DESIGN, "You can see events coming"). |
| M38 | art and sound | **Who you meet is who the words say.** The walker is picked by chance: "He speaks to you" stands a woman, the tinker has no pans, three pilgrims are one. Pick the walker by the line (he, she, how many), give the tinker his pans, and make the cat read as a cat at 360 px (it is a dark lump now). Then take what is fixed off `NOT_SEEN_AS_SAID`. |
| M37 | art and sound | **Hear them join.** Each person who comes over to a busk is only seen. Let each add a small sound on the beat, a clap or a hum, under the tune and through `master`. Run `phone-mix.mjs`. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run (next: 474) is a first-time-player review that reorders this
table. It is not a task in it.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
