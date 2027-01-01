# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Take the
task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M225 | art and sound | **The cart is made of trousers.** Run 638: at every busk the pedlar's cart has wheels, shafts and bar in his leg colour (`under` in `Traveller.ts`): purple or green discs with no hub. It is the biggest thing in the crowd, seen on day one and waved from on day two. Give it timber, darker wheels and a hub; keep it clear of the ground at every hour (`busk-faces.mjs` for four companies, `HOUR=0.78`). |
| M226 | first minutes | **The first listener has no knees.** Run 638: the seated elder is the first person a new player ever sees, 130 m off and then at 3 m, and her lap is a flat slab on a grey slab: a chess piece. Knees and two shoes, the low triangle kept (its reasons are in `Traveller.ts`). Look at scale 3, where faces smile; at scale 1 they seem not to. |
| M227 | reasons to return | **Grass grows in the fire.** Run 638, first fire at 360x740: green blades stand inside the ring of stones, in front of the flame, in the picture every leg ends on. Trodden, bare ground out to the log. |
| M228 | reasons to return | **A coin lands on the gift's name.** Run 638, day two's morning (`SAVE=` on `whole-leg.mjs`, 004s): the coins fly to the purse across "a pressed flower" while it is being read. Seen in one picture; find how long, then send them round it or after it. |
| M12 | performance | **Cool and steady for 20 minutes: the real-phone half.** The code is done (run 440). Waits for the human's report from a phone; then tune `framePace.ts`, `isEntryGpu` and `POST_BY_TIER` to it. |

Every tenth run is a first-time-player review that reorders this table. The
next is run 648. Run 638 played day one whole and day two to its busk: nothing broke, and M225 to M227 are its three weakest things. M12 waits for a phone.

Tasks 1-341 and the reasons for them: `docs/archive/roadmap-tasks-1-341.md`.
