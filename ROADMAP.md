# ROADMAP — to v1.0 for mobile

At most 20 open tasks. Setup tasks (M1, M2) go first, in order. After that take
the task that most improves the game for a new player on a mid-range phone; the
list is in that order today. No more than two runs in a row on one area. When a
task is done, delete it here and record it in STATE.md. "Done" for each task is
judged by playing at 360x740 and 390x844 as well as by tests.

| # | Area | Task |
|---|---|---|
| M1 | setup | **Shrink the memory files.** Move everything below the line in this file, and STATE.md's history, to `docs/archive/`. Keep each live file under 15 KB. Carry over what is still true: known traps, open playtest questions, Blocked on human. |
| M2 | setup | **An APK to download.** Capacitor Android project plus a GitHub Actions job that uploads a debug APK. The app needs a relative Vite `base` and no service worker; the web build keeps both. App id `io.github.at3gk.wanderingbard` (permanent once published). Then notify the human with install steps. |
| M3 | core feel | **A staff you can read on a phone.** In portrait the staff is a narrow slanted ribbon beside the bard, its lines bend, and neighbouring notes overlap, while the bottom third of the screen is bare road. Make it level, wide and near the thumb, with the walk still visible. Meet DESIGN's 10 px rule. Bring `paintOrder` from branch `claude/gracious-davinci-62o89k`. Likely two runs: layout first, then note spacing. |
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
| M16 | mobile | **Saves that last.** Keep saves in the app's own storage, move existing ones over, and make the keepsake export work through the phone's share sheet. |
| M17 | onboarding | **Playable by everyone.** Large system text, contrast over bright sky, reduced motion, left thumb, screen reader names. |
| M18 | store | **iOS project.** Add the Capacitor iOS shell and an unsigned simulator build in Actions. Signing needs an Apple account: Blocked on human. |
| M19 | store | **Store kit.** App icon, splash, screenshots from the real game, listing text, privacy page, data-safety and families-policy answers. Look up the current rules when doing it. |
| M20 | store | **Release candidate.** Release build ready to sign, every line of DESIGN's "Done means" checked with evidence, and one list of what only the human can do. |

Every tenth run (next: 434) is a first-time-player review that reorders this
table. It is not a task in it.

---

# Old roadmap (history only; nothing below is queued)

Runs 1-423. Kept until M1 moves it to `docs/archive/`. Any "next task" or
"queued" below this line is out of date.

One task per run, in order. Reprioritize/cut freely (log cuts in DESIGN.md's
changelog) but don't skip ahead — each task assumes the previous ones landed.

## Start here

This file is an append-only record of every task and why it was done, which
makes it long. You do not need to read it top to bottom.

- **What to do next**: read STATE.md's HANDOFF block first — it is the
  authoritative, every-run-updated pointer. **Run 423 (same human-set prompt again) gave merged meshes a surface per part (`aMatter`, `made()`): crowns are leaves, trunks bark, logs wood, the cairn stone, the busk pitch's iron metal. Queued 341: a willow reads as a lidded jar; give its curtain a ragged hem and its cap a softer edge (`willowGeometry`), and check it still does not read as an elephant. Next: task 339, then 340, 341; next consolidation ~424.** **Run 422 audited run 421's pipeline (same human-set prompt): the bard, crowds and animals now cast into a close shadow map of their own (`render/figureShadow.ts`), so shadows meet the feet, and the sun's big map is redrawn only when stale (25% fewer draws). Next: task 339, done by porting `paintOrder` from branch `claude/gracious-davinci-62o89k` (the next note to tap is drawn over the one behind it); then 340; next consolidation ~424.** **Run 421 took a human-set task: the rendering pipeline is physically based with a full post chain (`src/three/render/`, `finishing.ts`; see STATE). Queued 340: once a human reports from a real phone, tune `POST_BY_TIER` (renderScale, detailReachM) to it. Next: task 339, then 340; next consolidation ~424.** **Run 420 took task 338 (low notes at the barline sat up to 15 px over the lute on a portrait phone, because the enlarged staff grew down as well as up; pure `laneLiftM` grows it from its foot; new `tools/note-clear.mjs` exits 0 on all four viewports). Next: task 339; next consolidation ~424.** **Run 419 took task 336 (played; the portrait busk showed a note only 1040 ms before its beat, since run 417's camera; new `busking.tall`, tall slots and `BUSK_SLOT_JITTER_TALL` give back the full 1800 ms with the crowd still in frame; new `tools/note-lead.mjs`). Next: task 338, then 339; next consolidation ~424.** **Run 418 took task 337 (a tall screen stands the busk crowd on the bard's open side, clear of the staff ribbon: `BUSK_LISTENER_SLOTS_TALL` via `buskListenerSlots(tallness)`; `STRICT=1 busk-frame.mjs` exits 0 on all four viewports, portrait listener 1 x 0.13 inside the ribbon -> 0.90). Next: task 336; next consolidation ~424.** **Run 417 took task 335 (the crowd is in the picture on a portrait busk: `busking.tall` stands back and turns the look into the crowd via a new additive `TallFraming.turn`; `busk-frame.mjs` exits 0, was listener at x 1.37; the near-road listener still shows through the ribbon, queued 337). Next: task 337, then 336; next consolidation ~424.** **Run 416 took task 333 (chose the next queue by playing; queued 335, 336).** **Run 415 took task 332 (a tall screen keeps resting's whole `side`, so bard and fire are two shapes at camp; `STRICT=1 DAYS=6 camp-gap.mjs` 0/12, was 4/12). Next: task 333; next consolidation ~424.** **Run 414 was the consolidation (task 331): drift check clean (405-413 added no system), research refreshed (a keepsake agrees with its meeting; "two shapes" is a silhouette test props fail; pin days and seeds before calling a camera fault), CameraRig header names `carry()` and `roundTheBack`. Next: task 332; next consolidation ~424.** **Run 413 took task 330 (measured the settled camp frame on the real meshes with new `tools/camp-gap.mjs`: on a portrait phone the bard crosses more than 4 px into the flame's box on 4 of 6 days, mostly via the held instrument's neck (37-44 px) and once the hat brim (22 px); landscape clear. `STRICT=1` is 332's target. The unit capsule cannot see it, as `campArrival.test.ts` records). Next: task 331 (consolidation), then 332.** **Run 412 took task 329 (chose the next queue by playing: every probe passes; the left-camp swing reads as a turn, not a whip; on a right-hand camp the settled portrait frame lays the bard over the fire. Queued 330 (measure bard/fire overlap), 331 (consolidation), 332 (bard beside the fire). Next: task 330; next consolidation ~414.** **Run 411 took task 328 (the swing to the fire goes round the bard: pure `roundTheBack` in CameraRig hurries the resting swing, and gives it its settled side early, while it is behind his back; left camps' hidden fire 2 s → 0.35 s portrait, 1 s → 0.16 s landscape, right camps and the settled view untouched; `camp-arrival.mjs DAYS=10` 0/20). Next: task 329; next consolidation ~414.** **Run 410 took task 327 (measured the camp arrival: the fire hides behind the bard on exactly the camps pitched left of the road, 9/24 seeds, ~2 s portrait / ~1 s landscape, 0 s on the right; `camp-arrival.mjs DAYS=6`: 2 of 6 days. `campArrival.test.ts` records it and holds 328's target as `it.fails`). Next: task 328; next consolidation ~414.** **Run 409 took task 326 (chose the next queue by playing: every probe passes but `camp-arrival.mjs`. On today's road the swing to the fire passes behind the bard, and the fire is hidden ~1 s on both phones, with or without `carry`; the probe follows the real date, so run 408's day swung clear). Queued 327 (measure over pinned days and seeds), 328 (swing round the bard), 329 (choose the next queue). Next: task 327; next consolidation ~414.** **Run 408 took task 325 (the first second at the fire: the bard never hid the fire; the camera lost him as he stepped 5-6 m from the road to the seat. New `CameraRig.carry` moves the camera with him, so he is in frame from frame 1; `tools/camp-arrival.mjs`, `campArrival.test.ts`). Next: task 326 (choose the next queue by playing); next consolidation ~414.** **Run 407 took task 324 (a gift belongs to its meeting: `ENCOUNTER_GIFTS` gives every encounter its own list inside its kind, `giftsFor` in encounters.ts; draws unchanged, only gift words). Next: task 325 (the first second at the fire); next consolidation ~414.** **Run 406 took task 323 (the camp line counts coins in words via pure `coinsInWords` in idle.ts: "a single coin", "thirty-one coins"). Next: task 324 (a gift belongs to its meeting), then 325; next consolidation ~414.** **Run 405 took task 322 (chose the next queue by playing: pictures and lines agree; faults are in the words). Queued 323 (camp line "1 coins" / digits), 324 (a gift belongs to its meeting), 325 (the first second at the fire, check first). Next: task 323; next consolidation ~414.** **Run 403 took task 320 (the hares: nine seated hares in a rough ring, ears up, facing in; they stay sat when the bard leaves; `CREATURE_PENDING` is empty). Next: task 321 (consolidation, due now).** **Run 402 took task 319 (the otter: looked at, nothing drawn; the river is behind the meeting shot on half the roads and a few-pixel strip on the rest; `CREATURE_UNSHOWN` records why, `CREATURE_PENDING` now lists only the hares). Next: task 320 (the hares), then 321 (consolidation ~405).** **Run 401 took task 318 (the heron's figure, side-on in the fox/owl band). Next: task 319.** **Run 400 took task 317 (glow-beetles: their own small green rising field `beetles`, lifted by the meeting via `CREATURE_AIR`; the dusk fireflies were too wide, high and yellow to read on a phone). Next: task 318 (the heron); next consolidation ~405.** **Run 399 took task 316 (chose the next queue by playing a returning visit on both phones: four creature lines still stand nothing, the heron's empty bank the plainest). Queued 317 (glow-beetles via meeting air), 318 (the heron's figure), 319 (the otter: check what can be shown), 320 (the hares). Next: task 317; next consolidation ~405.** **Run 398 took task 315 (the green light: a low green curtain over the horizon the meeting shot looks out to, mixed into the sky, rays drifting slowly; window narrowed to 0.88; every weather line now drawn). Next: task 316 (choose the next queue by playing); next consolidation ~405.** **Run 397 took task 314 (the moon ring: a ringed moon drawn while met, sized to fit whole in the free sky corner, round on the image plane; window narrowed to 0.85). Next: task 315 (the green light); next consolidation ~405.** **Run 395 was the consolidation (task 312): drift check clean, research refreshed (the page should match the picture; a phone sees air only when it is close; ask what the settled camera will see), CameraRig header comment names the meeting framings. Next: task 313 (the first star), then 314-315; next consolidation ~405.** **Run 394 took task 311 (the sky lines checked by playing: first-star mostly rolls under a starless afternoon sky, no moon or aurora is drawn at all; answers in `MEETING_AIR`'s comments). Next: task 312 (consolidation), then 313-315 (draw the first star, the moon ring, the green light).** **Run 391 took task 308 (knee mist: new `kneeMist` field of big flat coreless quads at 0.5 m, lifted by `meetingAir`; shader options `aspect`/`core`/`softness`/`peak`/`wanderY`/`nearFade`; vertical wander had the ground cutting quads into a hard line, so mist never bobs). Next: task 309 (rain); next consolidation ~394.** **Run 390 took task 307 (a seed-fluff meeting shows its fluff: pure `meetingAir`/`withMeetingAir` lift the air while met; the pasture fluff alone was one speck on a phone, so a dense low `seedFluffTide` field carries it). Next: task 308 (knee mist); next consolidation ~394.** **Run 389 took task 306 (chose the next queue by playing: framing and leaving hold on all four viewports, but a weather meeting's line names mist, rain or seed-fluff the screen never shows, so the stop reads as a stall). Queued 307 (seed-fluff), 308 (knee mist), 309 (rain). Next: task 307; next consolidation ~394.** **Run 388 took task 305 (a meeting with nobody stood turned a portrait phone's shot onto an empty field and lost the road; pure `encounterMood` gives those meetings the encounter's framing without its tall-screen turn). Next: task 306 (choose the next queue by playing); next consolidation ~394.** **Run 387 took task 304 (leaving a meeting keeps the bard in the picture: the bard strode off at full speed while the shot still looked toward the meeting; pure `settingOffPace` eases his stride in over 1.5 s after an encounter; `meeting-leave.mjs` exits 0 on all four viewports). Next: task 305; next consolidation ~394.** **Run 386 took task 303 (played a returning visit on the phone: leaving any meeting swings the bard to the left edge of a portrait phone, x 0.00 at 0.6 s — new pass/fail `tools/meeting-leave.mjs`). Queued 304 (leaving a meeting keeps the bard in the picture) and 305 (nobody-stood meetings' turned frame, check first). Next: task 304; next consolidation ~394.** **Run 385 took task 302 (the met figure stands where it can be seen: placement steps a hidden creature to the nearest spot the settled encounter camera can see; `STRICT=1 DAYS=10 STOPS=12` both phones 40 meetings, 0 blocked). Next: task 303 (choose the next queue by playing); next consolidation ~394.** **Run 384 was the consolidation (task 301): drift check clean, research refreshed (a meeting in frame is not a meeting seen; a two-figure tall shot is its own shot; portrait is where framing faults live), CameraRig header comment fixed for `cut()`. Next: task 302 (the met figure stands where it can be seen); next consolidation ~394.** **Run 382 took task 299 (walking on lands on the walk: `cut()` completes the mood blend and snaps the lens; and the rig's snap now builds frame 1 on the subject's heading, not the camera's previous one — a fresh rig's frame 1 used to stand ~7 m from where it settled; `walk-on.mjs` exits 0, frame 1 bard x 0.27, was -1.08). Next: task 300 (occlusion measure), then 301 (consolidation ~384).** **Run 381 took task 298 (played: the walk-on first frame is a real fault — bard at x -1.08 on frame 1, the cut lands on the fire's framing; `walk-on.mjs` now probes the first ten frames. Landscape phone stretch: the escort dog in frame but half behind a waymark post). Queued 299 (walking on lands on the walk), 300 (is the met figure seen: occlusion measure), 301 (consolidation ~384). Next: task 299.** **Run 380 took task 297 (whoever the bard meets is in the picture on a tall screen: the encounter framing gets its own tall-screen answer, `tall` + pure `tallFrame` in CameraRig, in place of `sideNarrow`; `meeting-frame.mjs` exits 0 on all four viewports, new `meetingFrame.test.ts`). Found `walk-on.mjs` failing on main too (frame 1 after the cut has the bard out of view). Next: task 298; next consolidation ~384.** **Run 379 took task 296 (played a returning visit on the phone: on portrait screens the animal the bard meets stands off the right edge of the frame for the whole meeting — new pass/fail `tools/meeting-frame.mjs`). Queued 297 (met figure in the picture on a tall screen) and 298 (choose the next queue). Next: task 297; next consolidation ~384.** **Run 378 took task 295 (a busk's closing line agrees with itself: pure `closingLine` in performance.ts drops the crowd farewell after the quiet openings and softens it for a thinned gathering; 7 tests over every pairing). Next: task 296 (choose the next queue by playing); next consolidation ~384.** **Run 377 took task 294 (walking on lands on the moonlit road: new `CameraRig.cut()` snaps the rig onto the new road without posing it, the resting→walking blend still settles it; `tools/walk-on.mjs` now pass/fail, camera 4.1 m from the bard at 0.1 s, was 1213 m). Next: task 295; next consolidation ~384.** **Run 376 took task 293 (played to the fire, through the walk-on door and down the moonlit road: walking on leaves the camera 1.2 km from the bard for ~4 s — new `tools/walk-on.mjs`; and a busk's closing line can contradict itself). Queued 294 (walk-on lands on the new road) and 295 (busk closing line agrees with itself). Next: task 294; next consolidation ~384.** **Run 375 took task 291 (tonight's page opens once the camp line, and any line waiting behind it, has been read: pure `campPageDue` in `src/ui/campPageTiming.ts`, capped at 30 s; a tap at the fire still opens it at once). Queued 293 (choose the next queue by playing). Next: task 293; next consolidation ~384.** **Run 374 was the consolidation (task 292): drift check clean, research refreshed (the ritual's frame judged on a phone; the HUD is part of the composition; a small screen is a slow read). Next: task 291; next consolidation ~384.** **Run 373 took task 290 (pure `tonightsPageBox` in hudLayout: the page narrows short of the fire, or lifts above it on a phone in portrait; the stage projects fire and bard each resting frame; camp-page.mjs clear on all four profiles). Next: consolidation (run 374), then task 291.** **Run 372 took task 289 (played to the fire: on a phone, tonight's page lies over the fire — new `tools/camp-page.mjs` reports phone portrait and landscape COVERED, tablet and desktop clear). Queued 290 (page leaves the fire in view) and 291 (page opens after the camp line). Next: task 290; consolidation is due ~374.** **Run 367 took task 284 (pure `readingHoldSec(line, floor)` in `src/ui/readingHold.ts`: floor or 1 s + words at 200 wpm, reading capped at 16 s; 9 tests, unwired). Next: task 285; next consolidation ~374.** **Run 366 took task 283 (played a first visit headless with new `tools/play-stretch.mjs`: journal lines hold a fixed time whatever their length, so the 48-word busk line goes in 9 s). Queued 284 (pure `readingHoldSec`) and 285 (wire it into `Hud.say`). Next: task 284; next consolidation ~374.** **Run 365 took task 282 (a 6 s breath between festival songs so each song's line is read before the next title; `tools/festival-lines.mjs` green, 0 replaced). Next: task 283 (choose the next queue by playing); next consolidation ~374.** **Run 364 was the consolidation (task 281): drift check clean, research refreshed (retention: a line said is not a line read; mobile: the judge's two latencies), one stand-down `return` made a plain condition, README's how-to-play updated. Next: task 282 (the festival set's per-song line); next consolidation ~374.** **Run 363 took task 280 (journal collisions audit: fixed the one real loss, the welcome-back line eaten by the road's greeting on a coming-back visit; `first-words.mjs RETURNING=1` green; the rest written down). Next: task 281 (consolidation).** **Run 362 took task 279 (the first visit now reads the road's greeting, then the walk's instruction 5 s later: new pure `JournalSlot` with a one-slot `Hud.sayAfter`, greeting said before the tune; `tools/first-words.mjs` green). Next: task 280 (journal collisions audit); next consolidation ~363 — take 280 first, consolidation the run after.** **Run 361 took task 278 (chose the next queue by playing a fresh first visit on a phone profile): the walk's only instruction is overwritten by the road's greeting in the same constructor, so a new player is never told to tap. Queued 279 (greeting then instruction, via a one-slot follow-on in Hud, plus `tools/first-words.mjs`) and 280 (audit every journal line that can overwrite another inside its hold). Next: task 279; next consolidation ~363.** **Run 360 took task 277 (taps judged where the finger landed: the handlers pass `inputLagMs` into `tap`/`playNote`, judged at `tuneNowMs() - lag`; `tools/input-lag.mjs` 11/11 perfect with a 150 ms queued tap vs 0/11 before). Queued 278 (choose the next queue). Next: task 278; next consolidation ~363.** **Run 359 took task 276 (pure `inputLagMs` helper in `src/core/inputLag.ts`: queue time clamped to 200 ms, implausible/negative/non-finite reads 0; tested, unwired). Next: task 277; next consolidation ~363.** **Run 358 took task 275 (chose the next queue): taps are judged when the handler runs, not when the finger landed, so a busy frame reads them late (headless: 74-144 ms queue time per mouse tap). Queued 276 (pure `inputLagMs` helper) and 277 (judge at the event's timeStamp). Next: task 276; next consolidation ~363.** **Run 357 took task 274 (the beat clock now follows the ear: `tuneNowMs` subtracts the heard offset, read per anchor and re-settled per frame; `tools/heard-clock.mjs` with outputLatency faked at 0.2 s: 8/8 heard-beat taps perfect vs 0/13 before). Queued 275 (choose the next queue). Next: task 275; next consolidation ~363.** **Run 356 took task 273 (pure `heardOffsetSec` helper in `src/audio/heardClock.ts`: outputLatency → baseLatency → 0, clamped to 0.3 s, tested, unwired). Next: task 274; next consolidation ~363.** **Run 355 took task 272 (chose the next queue): the beat clock ignores audio output latency, so the eye runs ~40 ms (headless) to 150-250 ms (Bluetooth) ahead of the ear. Queued 273 (pure heard-offset helper) and 274 (wire it into `tuneNowMs`). Next: task 273; next consolidation ~363.** **Run 354 took task 270 (the bells get their own body: a bell tree with four pale bells hung off two crossbars; the lute's carries hold it). All six instruments now have their own body. Queued 272 (choose the next queue). Next: task 272; next consolidation ~363.** **Run 353 was the consolidation (task 271): drift check clean, research refreshed (mobile rec 8 closed as far as headless goes), InstrumentParts comments fixed; the bells are the one instrument still drawn as a lute. Next: task 270 (bells); next consolidation ~363.** **Run 352 took task 269 (the hurdy-gurdy gets its own waisted box with a crank at the tail and a keybox with key heads down the face; the lute's carries hold it) and queued 271 (consolidation, due now). Next: task 271 (consolidation), then 270 (bells).** **Run 351 took task 268 (the small harp gets its own open-framed, strung body; the lute's carries hold it fine) and queued 269 (hurdy-gurdy) and 270 (bells). Next: task 269; consolidation ~353.** **Run 350 took task 267 (the flute gets its own playing carry: mouthpiece at the lips, pipe out to the side near level, both hands solved onto it, no strum; chosen by rendering four carries at the busk camera). Nothing queued next: pick from the idea backlog or run verification-only; next consolidation ~353.** **Run 349 took task 266 (reed flute and hand drum now drawn as a flute and a drum via a typed `INSTRUMENT_SHAPES` table, tested against every instrument; posed in walk/busk/rest, no offsets needed) and found the busking flute is held at the hip like a lute (queued 267). Next: task 267; next consolidation ~353.** **Run 348 took task 265 (the Bard's cloak/hat/instrument AO now in the table; phone `bard` mark 0.09-0.14 s → 0.03-0.055 s; pillar 1's remaining headless gap is mostly SwiftShader) and found the reed flute and hand drum are drawn as lutes (queued 266). Next: task 266.** **Run 347 took task 264 (the trailhead's first-use cost was the AO bake: the 23 scatter/tree shapes' AO now ships in a hash-keyed dev-time table, `world-stream` 0.5 s → ~0.3 s on the phone profile) and queued 265 (same for the Bard). Next: task 265.** **Run 346 took task 263 (shader warm-up with compileAsync before the loop, only where KHR_parallel_shader_compile exists; headless can't measure it, code path verified with the extension faked). Next: task 264.** **Run 345 took task 262 (far chunks deferred past frame 1, no visible pop; saved only ~0.1-0.2 s because the trailhead chunk's first-use tree geometry owns ~0.33 s) and queued 264 (cheapen that). Next: task 263.** **Run 344 took task 261 piece 1 (boot marks: the first world stream ~0.7 s and the first draw ~0.9 s own the phone's boot; a further ~1.4 s is headless SwiftShader readback) and queued 262 (stream far chunks after frame 1) and 263 (async shader compile). Next: task 262.** **Run 343 was the consolidation (task 260): fixed the letter-fade ladder in DESIGN/README/scaffold.ts (the code's 350 ms floor), refreshed the research (mobile rec 8 = task 261). Next: task 261 piece 1; next consolidation ~353.** **Run 342 took task 259 (re-measured pillar 1: the throttled-phone first visit is 5.2-5.6 s, over; boot CPU, not download, is why) and queued 261 (boot CPU fix, after the 260 consolidation). Run 341 took task 258 (chose the next queue, no code): queued 259 (re-measure pillar 1, playable in under 5 seconds, on the 3D road) and 260 (consolidation, run ~343). **Run 340 closed the dead-export audit (task 257, SongNotes) and queued 258 (choose the next small queue). Run 336 took module 11
  (task 253, audio/adaptive; fixed the backing clashing with Book Two's
  D and A tunes) and queued 254 (audio/ambience). Run 335 took module 10
  (task 252, core/songMeter) and queued 253 (audio/adaptive). Run 334 took module 9
  (task 251, core/performance) and queued 252 (core/songMeter). Run 333 was
  the consolidation (task 250). Run 332 took module 8
  (task 249, core/notation) and queued 250 (consolidation) and 251
  (core/performance); run 331 took module 7
  (task 248, core/instruments) and queued 249 (core/notation); run 329 took module 6
  (task 246, core/customSongs) and queued task 247 (let a tune go); run 328 took module 5
  (task 245, core/beats); run 327 took module 4
  (task 244, core/dusk + distance + worldLayout cut whole); run 326 took module 3
  (task 243, core/coins.ts cut whole); run 325 took module 2 of
  the dead-export audit (task 242); run 324 took module 1 (task 241). As of run 323 the
  "Practice returns" queue (tasks 233-239) is done, run 323 was the
  consolidation (task 240), and nothing is queued — the idea backlog near
  the end of this file holds one small item (the dead-export audit).** Historical note: as of run 140, the live queue
  is **v1.1, "the crafted frame"** (task 166 onward, further below): a
  wave-based art-quality loop, judged by blind panels of opus judges
  standing in for the human eyes v0.7 assumed weren't available, plus the
  186 creature family it's tracked only in STATE.md's handoffs so far.
  Run 136 measured (not fixed — it's a real design call, sized separately)
  a candidate next lever: vista frames occasionally show zero large-form
  scatter (rock/shrub/log) in one quadrant, same shape as the tree
  sentinel guarantee before it existed — see STATE.md's run-136 handoff
  and `tools/scatter-probe.mjs` before deciding whether that's worth a
  `waysideSentinelSites`-style fix or is fine left as-is. Run 137 closed
  task 143 (the road's soft edge, a real fix — see its done-note) and
  corrected a stale claim on task 144 (the bard already casts a shadow;
  only its terrain self-shadow half is still parked). **TASK 169 ("terrain
  as the hero surface") IS NOW DONE (run 139)**: it folded in 143/144/149,
  and the last open piece — 149's one sliver, "07's night spikes"/the
  dark-meadow wavy read — closed this run with `tools/ground-cover-probe.mjs`
  (built on `scatter-probe.mjs`'s projection method, sampling actual
  rendered pixel colour through the finishing pass). The finding is a
  REFUTAL with a positive cause, not a shrug: the pinned `07-night-campfire`
  postcard pose (`s: 1400`) puts ZERO grass/fern instances anywhere on
  screen (a harness pose bug — `RoadStage.makeCamp` builds the camp at the
  road's real last stop, not at whatever `s` a pose asks for), so the
  texture a human sees in that exact image cannot be ground-cover colour by
  construction; where grass/fern IS in view (a corrected pose matching real
  play), its rendered colour shows a low, ordinary spatial-banding share —
  no real streak. See STATE.md's run-139 handoff and ROADMAP task 149's own
  done-note for the full account, including two things run 139 explicitly
  did NOT chase (both flagged as follow-ups, not fixed then): the
  postcard.mjs `s: 1400` resting-pose mismatch itself — **fixed, task
  187, run 140** — and the app.renderer/finishing.render discrepancy in
  the rest of the pixel-reading tools — **now fixed too, task 188, run
  141** (see STATE.md's run-141 handoff) — and an incidental observation
  that the wider meadow's lumpy look in a correctly-posed resting frame may
  be SHRUB silhouette density rather than grass/fern colour at all — a
  different vocabulary question. **v0.9**
  (retention, "the road home") and **v1.0** (the Festival of the Long Road
  arc) are both complete as of run 135 — read them for *why*, not for open
  work. **v1.3** ("the family songbook," task 176 onward) is queued and
  entirely untouched since being written 2026-08-01 — a reasonable next
  arc once the art-quality loop reaches a natural pause.
- **Run 146 update**: three straight runs (142-144) investigating task 189
  without landing a replacement mechanism counted as that natural pause,
  so run 146 shipped v1.3's **task 176 piece 1** (the song maker's data
  layer — see its done-note, below its own numbered entry) instead of
  continuing the art-quality loop.
- **Run 147 update**: piece 2 turned out to need a scope split of its own
  — free play has no live screen anywhere in `three/`, so "wire a record
  button onto it" was never actually one run's work; see task 176's
  piece-2 done-note for the full account. Run 147 shipped the recording
  door's pure state machine only. The live queue as of run 147 is v1.3,
  task 176 piece 3 (build free play's actual tap screen, record button
  and name prompt included) next — task 189's far-band lead and the v1.1
  queue are still open and worth returning to, just not automatically
  "next" anymore.
- **Run 148 update**: piece 3 split again, on purpose — this environment
  now has a headless browser available (Playwright/Chromium, pre-installed
  but not previously used by any run), which removes the "no way to
  eyeball it before pushing" reason runs 146-147 gave for staying off the
  screen, but the screen's *reachability* (a menu entry, `App`/`Hud`'s mode
  machinery, no human review before auto-merge) is still a separately-sized
  risk from the screen's *rendering*. So piece 3 shipped the rendering half
  only — see task 176's piece-3 done-note. Live queue as of run 148: task
  176 piece 4 (wire the screen into a real entry point, plus the record
  button and name prompt) next; task 189's far-band lead and the v1.1
  queue remain open alternatives.
- **Run 149 update**: piece 4 split too, along the same seam run 148
  named ("the record button plus name prompt" is its own UI-risk piece,
  separate from reachability). Shipped reachability only: the songbook's
  "Make a song ♪" row opens `FreePlayScreen` live, no new `HudMode`
  needed — see task 176's piece-4 done-note. Live queue as of run 149:
  task 176 piece 4's remainder (the record toggle, the name-prompt
  dialog, the "my songs" shelf in the songbook) next; task 189's
  far-band lead and the v1.1 queue remain open alternatives.
- **Run 150 update**: piece 4's remainder split once more — the record
  toggle and name-prompt dialog shipped this run (see task 176's
  piece-4 "next slice" done-note); the "my songs" shelf in
  `songChoice.ts`'s picker is now task 176's one remaining piece, since
  it needs its own integration (the songbook's row list, `RoadStage.ts`
  wiring a chosen custom song into a walk) separate from the recording UI
  just shipped. Live queue as of run 150: that shelf next; task 189's
  far-band lead and the v1.1 queue remain open alternatives.
- **Run 151 update**: shipped that shelf — see task 176's own "176 DONE"
  done-note for the full account. **v1.3 ("the family songbook") is now
  entirely done**: a family can record a tune, name it, and walk with it.
  Live queue as of run 151: task 177 (MIDI import) or 178 (MusicXML
  import) next if v1.3 continues, otherwise task 189's far-band lead or
  the rest of the v1.1 queue — both still open and worth returning to.
- **Run 152 update**: picked task 177 (MIDI import) and split it the
  same way 176 split — piece 1, the dependency-free byte parser itself,
  shipped this run (see task 177's own piece-1 done-note). Live queue as
  of run 152: task 177 piece 2 (melody extraction from the parsed event
  list) next if MIDI import continues; task 178 (MusicXML), task 189's
  far-band lead, and the rest of the v1.1 queue remain open alternatives.
- **Run 153 update**: shipped task 177 piece 2 (see its own done-note,
  below task 177's entry). Live queue as of run 153: task 177 piece 3
  (quantize durations to the songbook's legal note values and
  auto-transpose into the staff's drawable range) next if MIDI import
  continues; task 178 (MusicXML), task 189's far-band lead, and the rest
  of the v1.1 queue remain open alternatives.
- **Run 154 update**: shipped task 177 piece 3 (see its own done-note,
  below task 177's entry). Live queue as of run 154: task 177 piece 4
  (run the result through `engravingProblem` and wire an actual
  file-upload control into the UI — the first piece of this task that
  needs a screen) next if MIDI import continues; task 178 (MusicXML),
  task 189's far-band lead, and the rest of the v1.1 queue remain open
  alternatives.
- **Run 155 update**: piece 4 split again — too big for one run once "needs
  a screen" is unpacked into "validate" and "build a control," the same
  seam 176's own piece 4 was split along. This run shipped the validate
  half only (see task 177's own piece-4 "first slice" done-note); still no
  screen. Live queue as of run 155: task 177 piece 4's remaining slice
  (the file-upload control itself, wired into free play/the songbook UI)
  next if MIDI import continues; task 178 (MusicXML), task 189's far-band
  lead, and the rest of the v1.1 queue remain open alternatives.
- **Run 156 update**: shipped task 177's last slice — the file-upload
  control (see task 177's own final done-note). **Task 177 (MIDI import)
  is now entirely done**, closing v1.3's whole songbook arc alongside 176.
  Eleven runs since the run-145 consolidation made run 157 a reasonable
  consolidation candidate instead of another feature.
- **Run 157 update**: CONSOLIDATION (drift control, every ~10th run; last
  was 145). Drift check over runs 146-156: CLEAN — see STATE.md's run-157
  HANDOFF and DESIGN.md's changelog for the full account. Two small dead-
  code removals (`src/three/smoke.ts`, `scaffoldStorage.ts`'s unused
  `getSongChoice`/`setSongChoice`), no design or systems change. Live
  queue as of run 157: task 178 (MusicXML import, reuses 177's validation
  path) if the songbook arc continues; task 189's far-band lead and the
  rest of the v1.1 "crafted frame" queue remain open alternatives.
- **Run 158 update**: picked task 178 (MusicXML import) and split it the
  same way 176/177 both were — piece 1, the dependency-free parser
  straight to a melody (no separate extraction step, unlike MIDI, because
  MusicXML already states each note's pitch/duration/rest itself), shipped
  this run (see task 178's own piece-1 done-note). Live queue as of run
  158: task 178 piece 2 (the file-upload control, extending
  `ImportSongDialog` to also accept MusicXML) next if the songbook arc
  continues; task 189's far-band lead and the rest of the v1.1 queue
  remain open alternatives.
- **Run 159 update**: shipped task 178's last piece — `importMusicXml`
  (quantize/transpose/validate, reusing `midi.ts`'s `validateImportedMelody`
  unchanged) and `ImportSongDialog`'s extension-based routing between it
  and the existing MIDI pipeline, `.mxl` declined by name (see task 178's
  own final done-note). **Task 178 (MusicXML import) is now entirely
  done, closing the whole songbook-import arc (176, 177, 178) started
  2026-09-03.** Live queue as of run 159: task 189's far-band lead and the
  rest of the v1.1 "crafted frame" queue are the open alternatives; no
  arc is currently in flight, so the next run should pick fresh from
  there (or a consolidation pass, though 159 is only two runs past the
  last one at 157).
- **Run 160 update**: picked task 186 piece 3 (the escort-dog's
  walk-along behaviour) — see task 186's own piece-3 done-note. Task 186
  is now down to its one remaining piece (the birds). Live queue as of
  run 160: task 186's bird piece, task 189's far-band lead, and the rest
  of the v1.1 "crafted frame" queue remain the open alternatives; a
  consolidation pass is also reasonable (161 would be 4 runs past 157).
- **Run 161 update**: picked task 186 piece 4 (the owl, first of the
  three remaining birds) — see task 186's own piece-4 done-note. Task 186
  is now down to two remaining pieces (nightingale, kingfisher). Live
  queue as of run 161: task 186's two remaining bird pieces, task 189's
  far-band lead, and the rest of the v1.1 "crafted frame" queue remain
  the open alternatives; consolidation is not yet due (161 is only 4
  runs past 157, next due around 167).
- **Run 162 update**: picked task 186 piece 5 (the nightingale) and, while
  verifying it live, found and fixed a real bug that had made every
  staged creature's animation and departure dead code in actual play
  since the deer's own piece 1 — see task 186's own piece-5 done-note and
  STATE.md's run-162 HANDOFF for the full account. Task 186 is now down
  to its one remaining piece (the kingfisher). Live queue as of run 162:
  the kingfisher, task 189's far-band lead, and the rest of the v1.1
  "crafted frame" queue remain the open alternatives; consolidation is
  not yet due (162 is 5 runs past 157, next due around 167).
- **Run 163 update**: picked task 186 piece 6 (the kingfisher) and shipped
  it, closing task 186 entirely — see task 186's own final done-note and
  STATE.md's run-163 HANDOFF. Live queue as of run 163: task 189's
  far-band lead and the rest of the v1.1 "crafted frame" queue are the
  open alternatives; no arc is currently in flight. Consolidation is
  close (163 is 6 runs past 157, next due around 167).
- **Run 164 update**: picked task 189 piece 4 (the camera-mood lead piece
  3 left open) and refuted it too, plus found a real methodology gap (the
  road regenerates from a real-calendar-date seed, so pose comparisons
  across different run-dates aren't comparing the same world) — see task
  189's own piece-4 done-note and STATE.md's run-164 HANDOFF. Three
  single-variable mechanisms are now ruled out for the far-band spread
  rise (landKeyAmount, camera mood, and sun height/hour never rose above a
  2-point pattern); "object mix at the far row band" is the one untried
  lead left from piece 3's list. Live queue as of run 164: that lead if
  task 189 continues, the scatter lower-left design question (run 136,
  still open), or wave 20 once network-unblocked; consolidation is not
  yet due (164 is 7 runs past 157, next due around 167).
- **Run 165 update**: CONSOLIDATION. Drift check over runs 158-164 clean
  (task 178 closed the import arc, task 186 closed entirely, task 189's
  investigation added a fourth refutation plus the methodology gap above
  — see STATE.md's run-165 HANDOFF for the full account). A targeted code
  survey found nothing to clean up in the files that block touched, but
  did surface two stale numbers (README.md and DESIGN.md both still said
  the songbook was eleven/nine tunes; it's thirteen) — fixed, along with
  giving README its first mention of the record/import feature.
  `art-quality.md` gained a findings entry for two process lessons (a
  staging-bypass check verifies a different code path than the real
  transition; the daily-seeded road is a different world on a different
  real day). Live queue as of run 165: task 189's "object mix at the far
  row band" lead if that investigation continues, the scatter lower-left
  design question (run 136, still open), or wave 20 once
  network-unblocked remain the open threads; no arc is currently in
  flight; next consolidation due around run 175.
- **Run 166 update**: picked task 189 piece 5 (the object-mix ablation,
  the one lead piece 3 left untried) and shipped `tools/far-band-
  objects.mjs`. No category (scatter/trees/landmarks) holds up as a
  general cause — the largest single effect (landmarks collapsing one
  pose's gap 91%) doesn't replicate on the other rising pose, and trees
  move different poses in opposite directions. A second, sharper instance
  of the daily-seed problem surfaced first: this run's own natural
  readings broke the risen/flat pose classification pieces 1-4 had
  carried as settled (a pose RISEN every prior day read flat today, and
  vice versa) — see ROADMAP task 189's own piece-5 done-note, STATE.md's
  run-166 HANDOFF, and `docs/research/art-quality.md`'s findings section.
  Task 189 is parked (five pieces, no replacement mechanism), not closed.
  Live queue as of run 166: the scatter lower-left design question (run
  136, still open) or wave 20 once network-unblocked are the two open
  threads; no arc is currently in flight; next consolidation still due
  around run 175 (166 is 1 run past 165).
- **Run 167 update**: re-tested wave 20's network block first (still 403 on
  both hosts), then promoted the scatter lower-left question to task 190
  and shipped its piece 1 — see task 190's own done-note. The design
  question itself resolved to "yes, but shaped like the tree guarantee, not
  like a camera-aware one" on a close reading of `waysideSentinelSites`'s
  own standing rule; the actual piece 1 work is `largeFormAnchorSites`, a
  pure per-chunk per-side guarantee for rock/shrub/log mirroring the tree
  fix exactly. Live queue as of run 167: task 190 piece 2 (wire the
  guarantee into `buildScatter`, re-measure with `scatter-probe.mjs`) or
  wave 20 once network-unblocked; next consolidation still due around 175
  (167 is 2 runs past 165).
- **Run 168 update**: shipped task 190 piece 2 — `chooseLargeFormAnchor`
  wired into `buildScatter`, verified live with a stashed-vs-built A/B
  against `scatter-probe.mjs`'s own 8 pinned/probe poses. **Task 190 is now
  done.** The A/B also found the honest limit of what this metric can show:
  the guarantee is real (every pose's total instance count rose) but the
  *lower-left-quadrant* number the task's own text asked to watch didn't
  move, because a per-chunk, camera-agnostic anchor was never going to
  reliably land in one named quadrant of one named pose — see task 190's
  own piece-2 done-note for the full account, including why that isn't a
  bug. Live queue as of run 168: wave 20 once network-unblocked is the one
  standing thread; no arc is currently in flight, and the idea backlog
  (bottom of this file) is the place to pull a fresh task from if nothing
  else surfaces. Next consolidation still due around 175 (168 is 3 runs
  past 165).
- **Run 169 update**: re-tested wave 20's network block first (still 403 on
  both hosts), then pulled the idea backlog's one remaining live entry —
  solfège syllables — as task 191 and shipped its piece 1 (the pure
  `solfegeAt`/`solfegeAtStep` mapping, no UI reader wired yet — see task
  191's own done-note for why: no settings/preference system exists
  anywhere in this codebase, so "how does a family pick a label style"
  is real design work, sized as its own piece rather than guessed at this
  run). Live queue as of run 169: task 191 piece 2 (the settings-surface
  design question, then wiring the two render call sites) if solfège
  continues; wave 20 once network-unblocked and task 189's far-band lead
  remain the other open threads; the idea backlog is now empty. Next
  consolidation still due around 175 (169 is 4 runs past 165).
- **Run 170 update**: shipped task 191 piece 2a — the storage decision
  piece 2's done-note asked for. Reused `scaffoldStorage.ts`'s existing
  single-key record (a third optional field, `l?: 'solfege'`) rather than
  inventing a settings key: the module's own comment objects to a
  *second* key, not to persisting a preference at all. Added
  `currentLabelStyle`/`setLabelStyle`, both still uncalled from any UI or
  render site — see task 191's own piece-2a done-note. Live queue as of
  run 170: task 191 piece 2b (decide where a family finds the toggle,
  wire `SongNotes.ts`/`freePlayScreen.ts` to read it, and give
  `SongNotes.ts`'s fixed single-character glyph cells room for
  multi-letter syllables) if solfège continues; wave 20 once
  network-unblocked and task 189's far-band lead remain the other open
  threads. Next consolidation still due around 175 (170 is 5 runs past
  165).
- **Run 171 update**: shipped task 191 piece 2b — the toggle's home (free
  play, not a new settings screen) and its cheap render site, verified
  live end to end; `SongNotes.ts`'s walk-staff atlas deliberately left
  letters-only for the next piece — see task 191's own piece-2b done-note.
  Live queue as of run 171: task 191's remaining piece (the walk-staff
  atlas layout) if solfège continues; wave 20 once network-unblocked and
  task 189's far-band lead remain the other open threads. Next
  consolidation still due around 175 (171 is 6 runs past 165).
- **Run 172 update**: shipped task 191 piece 3 — the walk-staff atlas now
  repaints its existing 32 cells in place when the label style changes,
  rather than growing to a second cell set (see task 191's own piece-3
  done-note for why that alternative was rejected). Task 191 is now closed
  end to end across all four pieces. Live queue as of run 172: wave 20
  once network-unblocked and task 189's far-band lead are the two
  remaining open threads; the idea backlog is empty. Next consolidation
  still due around 175 (172 is 7 runs past 165 — three runs out).
- **Run 173 update**: shipped task 173 piece 1 — verified (rather than
  assumed) that the walking tune's beat/note timing is already frame-rate
  independent, and gave it a real regression test: `src/three/fixedStep.ts`
  extracts `App.ts`'s fixed-step accumulator into pure, testable arithmetic
  (`fixedStep.test.ts`, 8 new tests), and a live headless-Chromium check
  confirmed the production `dt` passed into `stage.update()` stays
  bit-exact regardless of real frame rate (measured at this sandbox's own
  ~0.8fps, harsher than any real device) and that a real gesture puts the
  game on the AudioContext-anchored, dt-free clock. See task 173's own
  piece-1 done-note. NOT closed: the two real-device halves (iOS silent
  switch, call/backgrounding interruption/resume) are untouched and still
  need real hardware — task 173 stays open for those. Live queue as of run
  173: task 173's remaining real-device half (blocked on hardware), wave 20
  (network-blocked) and task 189's far-band lead are the open threads; the
  idea backlog is empty. Next consolidation still due around 175 (173 is 8
  runs past 165 — two runs out).
- **Run 174 update**: with the idea backlog empty and all three run-173
  open threads blocked or parked, picked up task 179's residual instead
  of forcing a new arc — a genuine dropped thread (untouched since
  2026-08-01, missed by six consolidation passes), not a fresh idea.
  Re-measured with `figground.mjs` (extended this run to report hue/
  saturation — tools-only, no game code) and confirmed the "lit road
  behind the figure" mechanism the task's own text pointed to in 2026-08,
  but found it hands this task no safe lever: the color script bans
  ground/sky work at three of the four failing poses' CARRYING hours, and
  the fourth shares its sun height exactly with two passing poses, so no
  uniform-driven figure fix can target it without regressing them. See
  task 179's own 2026-09-12 done-note and STATE.md's run-174 HANDOFF.
  Moved to Blocked on human — the remaining move is a creative-direction
  call, not engineering. Live queue as of run 174: unchanged from run
  173 (task 173's remaining real-device half, wave 20, task 189's
  far-band lead — all blocked or parked); the idea backlog is still
  empty. Next consolidation due around 175 — one run out, and the
  reasonable default if run 175 also finds nothing fresh to build.
- **Run 175 update**: CONSOLIDATION, per its own due date and the run-174
  note above — no fresh idea had turned up, so this ran the drift-control
  pass instead of forcing a new arc. Drift check over runs 166-174: CLEAN
  (task 189's fifth piece before parking, task 190's two-piece scatter-
  anchor arc, task 191's four-piece solfège arc, task 173's first piece —
  see STATE.md's run-175 HANDOFF for the full account). A code/doc survey
  found DESIGN.md's "Considered and rejected" list still calling solfège
  "worth considering later" three runs after task 191 shipped it, plus two
  in-code comments quoting that stale line — all three fixed; one small
  unused export (`notation.ts`'s `solfegeAt`) found and deliberately kept,
  since it's `solfegeAtStep`'s own test oracle, not dead weight.
  `art-quality.md` gained a findings entry for two process lessons (task
  190's world-space guarantee not answering `scatter-probe.mjs`'s
  camera-frame-quadrant question even after shipping; task 179's residual
  being a confirmed mechanism with no permissible lever, now correctly a
  human creative-direction call rather than open engineering work).
  `retention-design.md` and `mobile-friendly.md` both re-checked with no
  change, task 173's real-device halves narrowed correctly to just the two
  genuinely hardware-only items. Live queue as of run 175: unchanged from
  run 174 — task 173's remaining real-device half, wave 20 (retested,
  still network-blocked), and task 189's far-band lead are the open
  threads; the idea backlog is still empty. Next consolidation due around
  185.
- **Run 176 update**: with the idea backlog still empty and all three
  run-175 open threads still blocked or parked, re-read
  `docs/research/mobile-friendly.md` rather than force a new arc, and
  found a real gap between what task 173's piece-1 done-note claimed was
  closed and what the research actually asks for: recommendation 5
  (audio-session type + interruption resume) was filed as entirely
  hardware-blocked, but only its *verification* is — the fix itself is
  buildable, feature-detected code, same shape as several already-shipped
  mobile-track pieces. Shipped task 173 piece 2: `applyPlaybackAudioSession`
  (a new pure, tested module) plus a broadened `onstatechange` resume
  guard in `RoadStage.startAudio()` — see task 173's own piece-2
  done-note for the full account. Live queue as of run 176: unchanged
  open threads (task 173's real-device verification, wave 20, task 189's
  far-band lead); the idea backlog is empty again, now genuinely so
  rather than un-mined — a future run should re-read all three research
  notes for the same kind of "claimed done but only half-built" gap
  before assuming nothing is left.
- **Run 180 update**: runs 177-179 closed task 173 piece 2's residual
  and task 192 end to end, and left the same three open threads (task
  173's real-device verification, wave 20, task 189's far-band lead)
  still blocked or parked with the idea backlog empty. Followed run
  176's own instruction and re-read all three research notes rather
  than assume "empty" meant "nothing left" a third time: retention-
  design.md's v0.9 queue (151-157) and mobile-friendly.md's seven
  buildout recommendations are now BOTH fully closed (checked every
  recommendation against the code this run), but art-quality.md's own
  recommendation list had never had the same check — recommendation 6
  ("adopt the detail-density language") had no task number anywhere in
  this file. Shipped it as new task 193, piece 1 (the audit + the fog
  gap's spec — see its own done-note). Live queue as of run 180: task
  193 piece 2 (wire the per-hour/per-biome fog reach) is the one new
  open thread; task 173's real-device verification, wave 20, and task
  189's far-band lead are unchanged. Next consolidation still due
  around run 185.
- **Run 181 update**: picked up run 180's one open thread, task 193
  piece 2 — wired the fog reach spec into `RoadStage.render()` via a new
  `src/three/fogReach.ts`, closing task 193 end to end. See task 193's
  own piece-2 done-note for the full account. Live queue as of run 181:
  task 173's real-device verification, wave 20, and task 189's far-band
  lead are unchanged and remain the only open threads; the idea backlog
  is empty again. Next consolidation still due around run 185.
- **Run 182 update**: with the idea backlog empty and all three run-181
  threads still blocked or parked, audited task 166's own dangling
  "Remaining 166: skylight ambient saturation" line (carried unclosed
  through pieces 3/4/5, runs 85/87/112, and absent from every "live
  queue" list since — the same drift-miss shape art-quality.md's
  findings entry names for task 179). Shipped task 166 piece 6 (audit
  only): re-measured the noon saturation target against
  `tools/shadowcast.mjs` (96% kept, comfortably above the ≥50% floor —
  MET, and has been since piece 2), found the hue-rotation figure isn't
  a valid re-test with any instrument this repo currently has (logged
  as an instrument gap, not a miss), and confirmed the skylight-ambient
  lever itself was never tried — piece 2 shipped `CAST_SHADOW_HUE`
  instead, a different, cast-shadow-only mechanism. Re-filed the
  untried lever as its own task, 194, precisely so it survives future
  consolidation passes instead of quietly dropping a sixth time. No
  runtime code touched. Live queue as of run 182: task 194 (the
  skylight-ambient-saturation lever, needs its own measurement
  instrument before any shader change) is a new, real, unblocked
  thread; task 173's real-device verification, wave 20, and task 189's
  far-band lead are unchanged. Next consolidation still due around run
  185.
- **Run 183/184 update**: task 194 piece 1 (run 183) built the
  measurement instrument (`tools/skylight-sat.mjs`) and confirmed the
  suspicion with real numbers at every hour tried; piece 2 (run 184)
  tried the actual `skyLight` chroma boost the measurement pointed at,
  found it leaks into the CARRYING hours under every gate tried, and
  reverted rather than shipped a violation of task 166's own governance.
  See task 194's own piece-1/piece-2 done-notes below for the full
  account. Live queue as of run 184: task 194 piece 3 (a TS-side,
  `dayFraction`-keyed gate uniform) unchanged as the one open thread.
- **Run 185 update**: CONSOLIDATION, per its own due date. Drift check
  over runs 176-184: CLEAN — five named threads (task 173 piece 2, task
  175's residual, task 192, task 193, task 166's audit into task 194),
  each a small opt-in addition, a measurement instrument, or rendering
  fidelity, nothing a new player-managed system. The milestone this run:
  task 193 (run 181) turned out to have closed `art-quality.md`'s last
  open ranked recommendation, so **all three `docs/research/*.md` notes
  now have fully closed recommendation lists** for the first time — see
  STATE.md's run-185 Direction research refresh for the full account.
  Compressed the nine individual runs-176-184 HANDOFF blocks in STATE.md
  into one run-index paragraph, matching the run-175/165/145 pattern. A
  code/doc survey (Explore-agent pass over every file the block touched)
  found everything genuinely wired into real app code and run 184's
  shader revert genuinely clean (zero `src/` trace) — no staleness found
  this time. Re-tested wave 20's network block: still blocked, now at
  `connect_rejected` through the agent proxy rather than an HTTP 403 —
  same outcome. Live queue as of run 185: task 194 piece 3 is the one
  real open thread; task 173's real-device halves, wave 20, and task
  189's far-band lead are unchanged. Next consolidation due around run
  195.
- **Run 186 update**: shipped task 194 piece 3, the dayFraction-keyed
  gate uniform piece 2's own "Next" note asked for — see task 194's own
  final done-note for the full account, including the isolated-algebra
  check and the stashed-vs-built A/B against `tools/skylight-sat.mjs`
  that confirmed zero leak into dawn/golden's shade. **Task 194 is now
  closed end to end across all three pieces.** Live queue as of run 186:
  task 173's real-device halves, wave 20 (network-blocked), and task
  189's far-band lead are unchanged as the only open threads; the idea
  backlog is empty. Next consolidation still due around run 195 (186 is
  1 run past 185).
- **Runs 187-194 update** (this pointer never got its own entries at the
  time — added by the run 195 consolidation, which found the gap during
  its code/doc survey; see STATE.md's compressed run-186-194 HANDOFF for
  the full account of each). With the idea backlog empty and every
  standing thread (task 173's real-device halves, wave 20, task 189's
  far-band lead) externally blocked, run 187 originated and shipped task
  195 piece 1 (the HUD's two persistent corners gain keyboard/screen-
  reader reachability); runs 188-191 shipped pieces 2a-2d (case/book
  rows, the title card's four doors, `showSheet`'s doors, and
  Escape-to-dismiss for veils/pages with nothing to Tab to), **closing
  task 195 end to end at run 191** via a shared `bindRowActivation`
  helper. Run 192 re-measured task 184's "problem 2", overturned its own
  "rare eighth pair" framing, found no lever clears the collision without
  a real pedagogy-legibility trade, and moved it to **Blocked on human**.
  Run 193 originated and shipped task 196 (`prefers-reduced-motion`
  support for the HUD's CSS transitions). Run 194 originated and shipped
  task 197 (`freePlayScreen.ts`'s own controls get the same
  `bindRowActivation` treatment task 195 gave the rest of the Hud, a gap
  task 195's own survey never reached). Live queue as of run 194: nothing
  unblocked — the same three externally/creatively-blocked threads plus
  task 184's problem 2 are the only open items; the idea backlog is
  empty. Next consolidation due around run 195.
- **Run 195 update**: CONSOLIDATION, per its own due date and the run-185
  refresh's own note. Drift check over runs 186-194: CLEAN — three named
  threads (task 194's close, the task 195/196/197 accessibility arc, task
  184's re-measurement), each rendering fidelity already in flight, a
  small self-originated accessibility fix touching no game system, or a
  pure re-measurement — nothing became a system the player manages. The
  milestone this run: task 194 (run 185's one open thread) is now closed,
  which keeps all three `docs/research/*.md` notes' ranked-recommendation
  lists fully closed — see STATE.md's run-195 Direction research refresh
  for the full account. Also filled in this "Start here" list's own gap
  for runs 187-194 (see above) and `mobile-friendly.md`'s scope gap on
  keyboard/screen-reader users (see its new findings section). Compressed
  the nine individual runs-186-194 HANDOFF blocks in STATE.md into one
  run-index paragraph, matching the run-175/165/145/185 pattern. A
  code/doc survey (Explore-agent pass) found everything genuinely wired
  into real app code — no staleness found this time. Re-tested the
  forest-song and v0.1-tag network/tool blockers: both unchanged (see
  STATE.md's Blocked on human section for the fresh detail); wave 20 was
  already re-tested this same day at run 193. `npm test` 1415 and
  `npm run build` 939.77 KB stayed green throughout — docs-only change,
  no game code touched. No new runtime dependency. Live queue as of run
  195: task 173's real-device halves, wave 20, task 189's far-band lead,
  and task 184's problem 2 remain the only open threads, all externally
  or creatively blocked; the idea backlog is empty. Next consolidation
  due around run 205.
- **Runs 196-204**: nine runs of doc/comment-nit fixes plus one
  self-originated accessibility fix (task 198, run 196, closing out
  keyboard/screen-reader wiring for every DOM dialog in `src/ui/`) — see
  STATE.md's compressed runs-196-204 HANDOFF block for the full
  per-run account.
- **Run 205 update**: CONSOLIDATION, per its own due date. Drift check over
  runs 196-204: CLEAN — no run became a system the player manages. Both
  network/tool blockers (WebFetch egress, GitHub MCP tag/release write)
  re-tested unchanged. An Explore-agent audit found no new stale
  research-doc claims and confirmed both `docs/research/*.md`-adjacent
  arcs this file still headed as open are actually done: "the road loops
  home" (task 35, line ~833) shipped the same day it was written and just
  had a stale section title (now fixed), and the v1.3 "family songbook"
  queue (tasks 176-178) is complete end to end — no unstarted arc remains
  anywhere in this file, and the idea backlog is genuinely empty. Also
  trimmed two bloat sources in STATE.md this run's own drift check found:
  an uncompressed ~380-line "Run counter" paragraph chaining every run's
  summary back to run 175 (cut to describing only the current run), and
  the nine individual run-196-204 HANDOFF blocks (compressed into one
  paragraph) — STATE.md 5518 → 4850 lines from those two edits. `npm test`
  1415 and `npm run build` 939.94 kB stayed green throughout — docs-only
  change, no game code touched. No new runtime dependency. Live queue as
  of run 205: unchanged from run 196 (task 173's real-device halves, wave
  20, task 189's far-band lead, task 184's problem 2, the v0.1 git tag);
  the idea backlog is empty with no unstarted arc left to pull from. Next
  consolidation due around run 215.
- **Run 300 update**: STATE.md hygiene. Runs 223-299 were all
  verification-only (1380 tests, build green, no code changed); their 75
  near-identical one-line entries at the top of STATE.md were compressed
  into one index paragraph (STATE.md 5311 → ~5165 lines). No code touched.
  The queue is still entirely human-gated; run ~305's consolidation should
  either declare the loop at rest in DESIGN.md or propose a small new arc.
- The **v0.7 queue** right below (tasks 122-128) is superseded, not next:
  it was written on the premise that "no agent in this environment can
  judge art quality," which the v1.1 queue's blind-panel system (run 135
  consolidation note) proved wrong — those six tasks are on hold because a
  working substitute was built, not because the questions stopped
  mattering.
- The **v0.6 queue**, task 115 onward, sits below v0.7. It supersedes the numbered entries below: a human reset the
  direction on 2026-07-28 and the game is now a 3D one (DESIGN.md, "The
  road in three dimensions"). Entries up to 113 remain the record of how
  the 2D game was built and are still worth reading for *why* something is
  the way it is — several of their conclusions (the no-fail stance, the
  notation rules, the mobile layout lessons) carry straight over. Tasks
  109-113 split the Phaser `RoadScene` into modules; task 114 deleted that
  whole 2D presentation layer once v0.6 made it dead code.
- **Why something is the way it is**: find its numbered done-entry. They are
  written to be read later and are referenced by number from STATE.md.
- **Before you start**: read STATE.md's "At a glance" — it is the short
  version of where the project stands.
- **Before you finish**: `npm test && npm run build`, then
  `node tools/verify-all.mjs` with the preview server up. See
  `tools/README.md`. Point `PLAYWRIGHT_PATH` at playwright **1.56.1**
  (`/opt/node22/lib/node_modules/playwright`); a newer copy fails every
  check on a browser-build mismatch that looks like a real regression.

Everything below task 12 is v0.1 history and is only worth reading if you
are tracing a specific decision.

1. **Scaffold.** Vite + Phaser 3 + TypeScript + Vitest project. `vite.config`
   base set to `/WanderingBardGame/`. Empty Phaser scene that boots to a
   blank canvas. `npm test && npm run build` green. Confirm CI/deploy
   workflows pick it up and the Pages URL is live (even if blank).
2. **Beat timing core.** Pure TS module (no Phaser/DOM) implementing beat
   spawn scheduling, scroll-to-hit-line timing, hit-window checking, and
   song-meter fill/drain math. Fully covered by Vitest — this is the one
   core mechanic's logic, get it right and tested before it touches
   rendering.
3. **Render the lane.** Phaser scene renders the single beat lane using
   the timing core from task 2. Wire up tap/click/keyboard input to call
   the hit-check function. Visual hit/miss feedback (simple, no polish).
4. **Song meter UI.** On-screen meter reflecting the fill/drain state from
   the timing core. Walking-vs-stopped state derived from meter threshold,
   exposed as a value the next tasks can read (no bard sprite yet).
5. **Bard sprite states.** Placeholder bard sprite (procedural/CC0) with
   walk and idle animations, switching based on the walking-vs-stopped
   state from task 4.
6. **Scrolling road.** Background scroll speed tied to walking state.
   Single biome backdrop for now.
7. **Procedural audio base layer.** Web Audio-generated (or CC0 sample)
   backing loop tied to the beat tempo, playing continuously as the base
   layer. Keep all audio behind one manifest file per CLAUDE.md.
8. **Audio layering.** Additional instrument/voice layers fade in as song
   meter rises past thresholds, fade out as it falls — the audio becomes
   the primary feedback for how well the player is doing.
9. ~~**Second biome + transition.**~~ Done (Run 9): distance-traveled
   counter drives a crossfade to a second "Forest Dusk" scenery biome.
10. ~~**Consolidation pass.**~~ Done (Run 10): no vision drift found; fixed
    one visual rough edge (hit-line indicator overlapped the bard's head —
    see STATE.md). Bundle size and mobile touch input re-verified green.
11. ~~**Coin readout.**~~ Done (Run 11): coins accrue continuously at a rate
    scaled by the live song-meter ratio, displayed via a procedural coin
    icon + count in the top-right corner. No drain, no shop, no spend loop
    — a pure readout.
12. ~~**v0.1 ship check.**~~ Done (Run 12): every DoD item in DESIGN.md
    verified against a real production build (`npm run build` + `vite
    preview`, live Pages URL unreachable from the sandbox — see STATE.md).
    All met, nothing to cut. The `v0.1` git tag itself is **blocked on
    human** — this environment's git/GitHub write access can't push a tag
    (see STATE.md's Blocked on human section for the exact command a human
    needs to run).
13. ~~**(Post-v0.1) Unbounded beat schedule.**~~ Done (Run 13): the beat
    schedule now generates in 300-beat batches, appending the next batch
    once the current one's runway drops under 15s (`RoadScene.
    appendBeatBatch`, called from `update`). `AudioEngine` gained a
    matching `extend` method so the backing loop's notes keep pace with
    the visual schedule instead of going silent after ~3 min. Resolved
    markers are now filtered out of `RoadScene.markers` each frame so a
    long/unbounded session doesn't accumulate unbounded memory. Not
    required for v0.1's Definition of Done (v0.1 already shipped); this
    closes the "endless road" gap flagged in DESIGN.md's Run 10 changelog
    entry.

14. ~~**(Post-v0.1) Human playtest pass.**~~ Done (2026-07-25, interactive
    session): a human played the build and answered structured feedback
    questions. Verdicts folded into constants the same session: hit window
    was **too loose** (`HIT_WINDOW_MS` 120 → 90), meter **refilled too
    slowly** (`hitGain` 8 → 12), the melody **read as random** (all three
    layers recomposed as 8-beat pentatonic phrases with a shared arch
    contour — see manifest.ts), the **walk/scroll mismatched** (both now
    derived from the beat: one footfall per beat, one road tile per
    footfall), and **biome shifts were too weak** (palettes re-pitched
    with clearly separated hues). The bigger art-direction feedback —
    better bard animation, actual background features per biome, a real
    art-style focus — is multi-run work, split into tasks 30–32 below.
    Retuned constants need a round-2 playtest (see PLAYTEST.md).
15. ~~**(Post-v0.1) Third biome + generalized transitions.**~~ Done
    (Run 14): DESIGN.md's Concept names three vignettes but only two
    biomes existed. `src/core/biome.ts`'s `biomeBlendRatio` (hardcoded to
    exactly 2 biomes) is now `biomeBlendAt`, which walks an array of
    `BiomeTransition` entries to support any number of biomes; added
    "Riverside Camp" as the third. `RoadScene` swaps its two TileSprite
    textures dynamically as the blended pair changes over a walk instead
    of being hardcoded to `BIOMES[0]`/`BIOMES[1]`. Folds into task 14's
    playtest scope rather than being separately tracked.
16. ~~**(Post-v0.1) Per-biome base-loop pattern.**~~ Done (Run 15):
    DESIGN.md's core-mechanic section names "tempo/pattern variety... as
    the road changes scenery" as the mechanic's only depth, but the base
    loop played the exact same 4-note pattern for the entire walk. Added
    `LoopLayer.patternByBiome` (manifest.ts) so the base loop's melody now
    differs per biome (village/forest/riverside each get their own
    4-semitone pattern); `AudioEngine.start`/`extend` take a `biomeId` and
    resolve the pattern for whichever biome is current when a batch is
    scheduled. Deliberately scoped to the base loop only (not tempo, not
    the harmony/sparkle layers) — changing BPM mid-walk risks desyncing
    the beat schedule and audio clock, and is its own task if wanted
    later. See STATE.md for the batch-boundary quantization caveat.
17. ~~**(Post-v0.1) Tighten batch-boundary quantization.**~~ Done (Run 16):
    task 16 noted that a per-biome pattern switch only takes effect at the
    next beat-batch boundary, and the batch size at the time (300 beats,
    ~187s at 96 BPM) made that lag as long as a full walk's first
    transition. Shrunk `RoadScene.BEAT_BATCH_SIZE` from 300 to 32 (~20s),
    comfortably above `BEAT_LOOKAHEAD_MS` (15s) so batches still don't
    thrash, but short enough that a pattern switch now lands within ~20s
    of the visual crossfade instead of up to ~187s. Doesn't eliminate the
    caveat (still a step-change at the nearest boundary, not sample-exact
    with the crossfade) — that would mean rescheduling in-flight notes,
    real synchronization work out of scope here — just shrinks its worst
    case by roughly 9x. Pure constant change, no new logic; existing tests
    cover the batching math generically (no test was pinned to the old
    batch size).
18. ~~**(Post-v0.1) Per-biome patterns for harmony/sparkle layers.**~~ Done
    (Run 17): task 16 gave only `baseLoop` a `patternByBiome` override,
    leaving `harmony`/`sparkle` unchanged even though the resolve/schedule
    plumbing was already generic per-layer. Added forest/riverside
    overrides to both, each layer's own pattern shifted by the same
    per-beat diff `baseLoop` already uses for that biome, so all three
    layers move together at a transition instead of just the melody.
    Manifest data + a consistency test only, no logic changes.
19. ~~**(Post-v0.1) Fix the persistent favicon 404.**~~ Done (Run 18): every
    single headless verification note since Run 1 has carried the same
    caveat — "no console errors beyond the expected missing-favicon 404."
    `index.html` had no `<link rel="icon">` at all, so the browser always
    requested `/favicon.ico` and always missed. Added an inline SVG data-URI
    favicon (a small bard-body-colored dot on the game's background color,
    no new asset file) so the console is actually clean, not just
    clean-with-an-asterisk. Pure `index.html` change, no runtime code
    touched.
20. ~~**(Post-v0.1) Mute toggle.**~~ Done (Run 19): the game has no menus
    per DESIGN.md, but also had no way at all to silence the audio short of
    muting the OS/tab — a real gap for a browser game someone might open
    somewhere sound isn't welcome. `AudioEngine` gained a `masterGain` node
    all layers route through (independent of each layer's own meter-driven
    fade) plus `setMuted`/`isMuted`; `RoadScene` added a small interactive
    icon (top-left, mirroring the coin readout's top-right placement) that
    toggles it. Tapping the icon is excluded from beat-hit handling via
    Phaser's `currentlyOver` list on the shared `pointerdown` listener, so
    it never counts as a hit or a miss. No new asset file, no new runtime
    dependency, no menu — just one more small on-screen readout/control in
    the same procedural-shapes style as everything else.
21. ~~**(Post-v0.1) Distance-walked readout.**~~ Done (Run 21): DESIGN.md's
    Concept/mechanic sections name "distance" alongside scenery and coins
    as a readout of song-meter performance, but `distancePx` (tracked
    since Run 9) only ever drove the internal biome crossfade — nothing
    surfaced it to the player. Added a small "N steps" text readout
    (bottom-left), converting `distancePx` via `ROAD_TILE_WIDTH` so one
    step matches one ground tile already scrolling past. Pure
    rendering/formatting, no new core module, same precedent as the coin
    readout's own display formatting.

22. ~~**(Post-v0.1) First-tap onboarding hint.**~~ Done (Run 22): nothing on
    screen told a first-time player what to do — no menu (correctly, per
    DESIGN.md), but also zero affordance for "tap to the beat," unlike every
    other run's readout (coins, distance, mute) which at least explains
    itself visually once you know the mechanic. Added a small "tap to the
    beat" text above the hit line, shown until the player's first input
    (hit or miss — dismissal is about discovery, not accuracy), then fades
    out over 400ms and never reappears for that session. No new asset, no
    new runtime dependency, no menu.

23. ~~**(Post-v0.1) Resume audio after tab backgrounding.**~~ Done (Run 23):
    mobile browsers suspend the `AudioContext` whenever the tab is
    backgrounded (app switch, screen lock, an incoming call) — a very
    ordinary thing to happen on a phone mid-walk. `AudioEngine` only ever
    resumed the context once, inside `start()`, so a backgrounded-then-
    returned session stayed silent forever even though gameplay kept
    running. Added `AudioEngine.resume()` plus a `document.visibilitychange`
    listener in `RoadScene` that calls it whenever the tab becomes visible
    again. No new system, no new dependency — a correctness fix for the
    "mobile-friendly" design pillar.

24. ~~**(Post-v0.1) Capture Space so it doesn't scroll the page.**~~ Done
    (Run 24): keyboard input bound `keydown-SPACE` to `handleInput()` but
    never captured the key, so every keyboard beat hit also triggered the
    browser's default Space behavior (scroll the page down) — fighting
    DESIGN.md's "keyboard/mouse works on desktop" pillar. Confirmed with a
    headless Playwright check (`window.scrollY` moved after three Space
    presses pre-fix, stayed at 0 post-fix). Added
    `this.input.keyboard.addCapture('SPACE')`, Phaser's documented API for
    exactly this. One-line fix, no new dependency, no logic change.

25. ~~**(Post-v0.1) Pad the mute icon's touch target.**~~ Done (Run 25): the
    mute icon (added Run 19) is a 20px-diameter dot with its interactive hit
    area matching that visual size — well under the 44x44 CSS px minimum
    both WCAG 2.5.5 and Apple's HIG call for as a comfortable touch target,
    unlike every other "eyeballed ergonomics" caveat logged in STATE.md,
    this one is measurable against a documented standard, not a feel
    question, so it didn't need to wait on human playtest. Added an
    invisible `Phaser.GameObjects.Zone` (44x44, same center) as the actual
    interactive target; the visual dot is unchanged. Headless Playwright
    confirmed a tap 16px off-center (inside the new zone, outside the old
    dot) now toggles mute, while a tap further out still registers as an
    ordinary beat input. No new dependency, no visual change.

26. ~~**(Post-v0.1) Lock down mobile tap-gesture CSS.**~~ Done (Run 26):
    `index.html`'s viewport meta tag sets `user-scalable=no`, but modern
    mobile Safari loosened that flag years ago for accessibility, so it no
    longer reliably blocks pinch-zoom or double-tap-zoom — and nothing else
    guarded against it. This game's entire input model is rapid taps in
    the same on-screen spot (ROADMAP task 3), exactly the gesture that
    triggers double-tap-zoom, with a long tap also risking the browser's
    text-selection callout menu — a real gap against the "touch input
    works on a real mobile viewport" pillar, not a feel question, so it
    didn't need to wait on task 14 either. Added `touch-action: none` plus
    `user-select`/`-webkit-touch-callout: none` to `#game`'s CSS. No JS
    changes — Phaser's pointer handling doesn't go through the browser
    gestures being suppressed. Headless Playwright (iPhone 12 emulation)
    confirmed the computed styles landed, `visualViewport.scale` and
    `window.scrollY` stayed at their defaults through 6 same-spot taps at
    the beat cadence, and ordinary tap input (meter/coins/bard animation)
    was unaffected.

27. ~~**(Post-v0.1) Fix phantom scroll gap from inline `<canvas>`.**~~ Done
    (Run 27): Phaser's `<canvas>` defaults to `display: inline`, so it sits
    on a text baseline and reserves a few px below itself for descenders —
    the classic "phantom scrollbar" CSS gotcha. That left the page ~5px
    taller than the viewport on mobile, making it vertically scrollable even
    though `#game` is explicitly sized to `100vh`, fighting the "touch input
    works on a real mobile viewport" pillar the same way task 26's
    touch-action fix did. Added `#game canvas { display: block; }` to
    `index.html`. Pure CSS, no JS/logic change.

28. ~~**(Post-v0.1) Fix backing-loop/visual-beat phase misalignment.**~~ Done
    (Run 28): `AudioEngine.start()` always anchored the backing loop's note
    phase-zero to "the real-world moment the player's first tap fired,"
    while the visual beat schedule's phase-zero has always been scene
    creation. Since a player can only ever tap successfully once a beat has
    scrolled to the hit line (at minimum ~625ms into the visual schedule at
    96 BPM, longer if the first tap misses), this meant the audio loop
    started playing note index 0 from scratch at that later real-world
    moment — putting every single playthrough's backing track out of phase
    with the markers crossing the hit line by however long the player took
    to tap. This is the game's one core mechanic (DESIGN.md: "keep a single
    melody going by tapping a beat in time as it arrives"), so a
    always-reproducible sync bug in it isn't a feel question deferred to
    task 14, the same reasoning as tasks 25–27. `AudioEngine.start` now
    takes the visual schedule's elapsed `nowMs` at the moment of the first
    tap and anchors its `startAt` reference to game-time-zero instead of
    tap-time, then skips scheduling any note whose beat has already scrolled
    past (so `start()` doesn't burst-play a backlog of "missed" notes all at
    once). Added `src/audio/AudioEngine.test.ts` (4 tests, previously zero
    coverage on this class) with a fake Web Audio stand-in verifying the
    phase math; also re-verified with a real headless Chromium run
    (deliberately delayed first tap by 1.5s) showing zero console/page
    errors. `npm test` 56 tests green (4 new), build green.

29. ~~**(Post-v0.1) Use `100dvh` for `#game`'s height.**~~ Done (Run 29):
    `#game` was sized with a plain `height: 100vh`, which on mobile
    Safari/Chrome is calculated against the *largest* possible viewport
    (address bar collapsed) rather than what's actually visible on a cold
    load (address bar shown) — the well-known mobile "100vh" viewport gap,
    the same class of real-viewport bug as tasks 26 (touch-action) and 27
    (phantom scroll gap from inline `<canvas>`), not a feel question. Added
    `height: 100dvh` after the existing `100vh` declaration (kept as a
    fallback for browsers without `dvh` support, which just ignore the
    unrecognized value) so `#game` tracks the actually-visible area as
    browser chrome shows/hides instead of the theoretical maximum. Pure CSS,
    no JS/logic change.

30. ~~**(Playtest feedback) Bard sprite & walk-animation overhaul.**~~ Done
    (2026-07-25, overnight session): the three-rectangle placeholder is
    now a multi-part procedural character — booted hip-pivoting legs,
    belted tunic with a gold buckle, a sleeve reaching across to a lute
    (neck up, strings + soundhole), and a capped head with a cream
    feather, all Graphics-drawn textures (no assets). Walk cycle: legs
    swing at one footfall per beat, upper body dips once per footfall and
    rocks with the stride (feet never leave the ground — the bob applies
    to a separate upper-body container). Idle: breathing pulse + gentle
    lute sway so the bard never freezes. Palette is deliberately warm to
    read against all three biome skies; buckle/feather/strings reuse the
    coin-gold and cream UI accents. Verified by real headless screenshots
    of both states.
31. ~~**(Playtest feedback) Per-biome background scenery.**~~ Done
    (2026-07-25, overnight session): a silhouette scenery band now sits
    between sky and road, scrolling at 0.45x road speed for parallax
    depth, crossfading between biomes with the same two-TileSprite
    pattern the road uses. Village: three gabled houses with warm lit
    windows and a chimney. Forest: conifer + round-canopy silhouettes
    with fireflies. Riverside: water band with wave glints, a tent, a
    campfire glow, reeds. `Biome` gained `sceneryColor`/`sceneryAccent`;
    all shapes are Graphics-drawn tiles (no assets). Verified by
    screenshots of all three biomes (temporarily shortened transition
    distances in a throwaway build to reach forest/riverside quickly;
    shipped constants unchanged).
32. ~~**(Playtest feedback) Art-style consolidation pass.**~~ Done
    (2026-07-25, overnight session): adopted one visual language —
    everything the player reads or touches is musical notation. Beat
    markers are now tintable eighth-note glyphs (cream upcoming, green
    pulse on hit as if plucked, dimmed mauve on miss — no red, per
    DESIGN.md's tone), the coin icon is a gold coin stamped with a note,
    the mute toggle is the same note glyph, and the hit line has soft
    rounded caps. DESIGN.md gained an "Art direction" section codifying
    the rule (world cool and quiet; warmth belongs to the bard and the
    music) so future runs extend the style instead of re-inventing it.
    Screenshot-verified including a live hit pulse.

33. ~~**The player's own note.**~~ Done (2026-07-25, overnight session):
    tapping was completely silent — in a music game, the player never
    made a sound. A hit now immediately plays that beat's melody note one
    octave above the base loop and slightly louder (`AudioEngine.pluck`),
    so a good run *sounds* like the player carrying the tune's top voice.
    Misses stay silent per DESIGN.md (a missed beat lets a note drop out;
    it never adds a buzzer). Routes through the master gain so mute
    covers it. 3 new tests (59 total).
34. ~~**Night sky.**~~ Done (2026-07-25, overnight session): the upper
    third of the screen was empty flat color. Added a sparse cream
    starfield (fixed positions — every load identical) drifting at 0.08x
    road speed, and a still moon with a soft glow. Three scroll speeds
    (road 1x, scenery 0.45x, stars 0.08x) give the world real depth.
    Screenshot-verified.

## "The road loops home" (shipped 2026-07-25, same day as written)

35. ~~**The road loops home.**~~ Done (2026-07-25, overnight session):
    `biomeBlendAt` now wraps — when the transition list is as long as the
    biome list, the final transition leads back to biome 0 and the whole
    schedule repeats every cycle (distance modulo the last transition's
    end; shorter lists keep the old clamping behavior, still tested).
    Added the third transition (riverside → village at 14000–16000px), so
    the walk is village → forest → riverside → village → … forever, each
    cycle's rhythm of change identical (village band 0–4000 of every
    16000px cycle, a transition every 5000px). Audio patterns already
    follow the current biome, so the melody loops home with the scenery.
    5 new tests (64 total); screenshot-verified past the wrap (village
    again at ~29 steps, second-cycle forest at ~38 steps in a shortened
    throwaway build).
36. ~~**Slow dusk cycle.**~~ Done (2026-07-25, overnight session):
    `src/core/dusk.ts` — a cosine dusk → deep-night → dusk brightness
    curve, one full cycle every three 16000px biome loops (~13 min of
    walking), dipping at most 22%. The sky, scenery, and road darken
    together while the stars and moon *brighten* (the sky inverts the
    ground's shade); the bard and the notation are deliberately never
    darkened — warmth belongs to the bard and the music, so the character
    carries their own light through the deepest night. Pure function + 7
    tests (71 total); deep-night state screenshot-verified via a
    shortened-cycle throwaway build.
37. ~~**Consolidation pass.**~~ Done (2026-07-25, overnight session, as
    the session's closer): drift check clean — every overnight addition
    is a readout or feedback on the one mechanic (pluck = the mechanic's
    own sound, sky/dusk/loop = scenery readouts; no new systems, no new
    runtime dependencies, bundle steady at ~1.22 MB of the 5 MB budget).
    One rough edge found and fixed (hit-flash overlay was still 4px wide
    after the hit line became 6px). STATE.md gained "Process notes for
    future runs" (headless screenshot workflow, throwaway-build trick,
    PR cadence); DESIGN.md changelog wrapped the session. Next scheduled
    run: propose a fresh arc — task 38 below is blocked on human.
38. **Round-2 playtest fold-in.** When the human answers PLAYTEST.md
    round 2, fold verdicts into constants the same way round 1 was folded
    in (see ROADMAP task 14's done entry for the protocol). Blocked on
    human — skip past it to the next actionable task until answers exist.
39. ~~**Strum on hit.**~~ Done (Run 31, scheduled): promoted from the idea
    backlog below — task 38 is still blocked on the human round-2
    playtest. `AudioEngine.pluck` (task 33) already gave a hit its own
    sound; the lute had no visual twin for it. Added `RoadScene.strumLute`:
    a one-shot ~140ms tween kicking the lute's angle toward the strings
    and springing back on every hit, as if the chord was just struck. The
    idle sway tween (previously inline in `setBardAnimState`) is now
    factored into `startIdleLuteSway()` so a hit can `killTweensOf` it
    (avoiding two tweens fighting over the same angle property) and, if
    the bard settles back to idle before the strum finishes, restart the
    sway from `strumLute`'s `onComplete` instead of leaving the lute
    frozen. No new texture, no new dependency. `npm test` 71 green
    (unchanged — Phaser scene tween, same precedent as tasks 30–34 which
    verified by screenshot rather than a unit test), build green,
    headless screenshot confirmed the kicked angle mid-tween with zero
    console/page errors.
40. ~~**Meter as staff.**~~ Done (Run 32, scheduled): promoted from the
    idea backlog below — task 38 is still blocked on the human round-2
    playtest. The song-meter bar was the last UI element not speaking the
    notation language task 32 established. Added five faint horizontal
    lines (`meterStaffLines`) drawn on top of the existing track/fill
    rectangles, resized alongside them every frame in `updateMeterBar` —
    no new texture, no change to the pure `songMeter` logic. First pass
    tinted the lines the same cream as the "walking" fill color, so a
    full meter erased them entirely (fill and lines were the same color);
    caught by screenshotting the full-meter state specifically, not just
    empty/mid. Fixed by giving the lines their own mid-tone (bronze
    `0xa8842f`, alpha 0.55) distinct from both the dark track and the
    cream fill, so they read as sheet-music lines whether the bar under
    them is blank or lit. `npm test` 71 green (unchanged — pure
    rendering, no logic touched), build green, bundle unchanged (~1.23
    MB). Screenshot-verified across all three meter states (empty, mid,
    full).

## The v0.2 arc: "the road teaches the scale" (human-set, 2026-07-25)

The human's direction: make this a game that teaches kids typical
musical notes. DESIGN.md's new Pedagogy section is the contract — read
it before executing any task below. The mechanic does not change; the
teaching is entirely presentation.

41. **Notation core + C-major re-voice.** New pure module
    `src/core/notation.ts`: semitone-from-C4 → letter name (naturals
    only, null for accidentals) and → diatonic staff step (C4 = 0,
    treble staff lines at steps 2/4/6/8/10), plus stem-direction and
    ledger-line rules. Fully tested. Re-voice the manifest: root moves
    A3 (220 Hz) → middle C (261.63 Hz); village = C D E G A around
    middle C, forest = G A C5 D5 E5 up the staff, riverside =
    C D G A D5 leaps — the per-biome note sets that are the curriculum.
    Add a manifest test asserting every pattern note in every layer and
    override is a natural (the game's notation must never be wrong).
42. ~~**The staff lane.**~~ Done (2026-07-25, second overnight session):
    five faint staff lines across the lane (middle line B4 on laneY);
    markers are engraved quarter notes baked per distinct pitch via
    RenderTexture (Graphics can't draw text) — white head/stem tintable
    cream/green/mauve, letter dark inside the head so no tint eats it,
    stems up below the middle line / down at or above it, middle C
    wearing its ledger. Markers learn their note at batch time from the
    same per-biome pattern the audio schedules with, so what the staff
    shows is exactly what the loop plays. Bard dropped to
    `BARD_GROUND_Y_OFFSET = 150` so low notes clear the cap; hit line
    grew to span the staff (96px); staff-line alpha raised 0.16 → 0.22
    after a first screenshot read too faint. Screenshot-verified: C-D-E
    ascent with middle C's ledger, stem-up lows, and forest's C5-D5-E5
    stem-down highs (via a throwaway build that also shrank
    `BEAT_BATCH_SIZE`, since the 15s scheduling lookahead delays pattern
    switches past a shrunken biome cycle — worth knowing for future
    far-state audio/visual checks; shipped constants untouched).
43. ~~**Legibility & first-reader polish.**~~ Done (2026-07-25, second
    overnight session): iPhone-viewport screenshot confirmed the DPR
    scale-up renders note letters large and crisp on phones — no size
    change needed. Hint wording kept ("tap to the beat"): pre-readers
    can't read *any* wording, so the real affordance added instead is a
    **silent metronome** — the hit line brightens on every beat and
    fades until the next, driven by the same clock as the beats, so the
    rhythm can be *felt* before anything can be read. PLAYTEST.md gained
    a full round-3 section for testing with an actual kid (observe,
    don't coach: labels noticed? pitch-position link? paper-staff
    transfer? does the busking pause read as rest, not losing?).
44. ~~**Rhythm values.**~~ Answered by design, not by asking (2026-07-26):
    tap-and-hold was the wrong shape — it changes the one input. Note
    values instead became *spacing*: a half note takes two beats to
    arrive, so its length is felt in the waiting, and the mechanic is
    untouched. Shipped as part of task 45.

## The v0.3 arc: "the songbook" (2026-07-26)

45. ~~**Real songs.**~~ Done: `core/song.ts` (song/note types, timeline
    expansion with per-note durations, seamless looping) and
    `core/songs.ts` (Mary Had a Little Lamb / Twinkle Twinkle / Ode to
    Joy, one per biome — see DESIGN.md's curriculum). Songs are validated
    by *engraving* tests, not style ones: naturals only, writable note
    values, whole bars, no note running over a bar line, everything
    inside a drawable staff range.
46. ~~**The game plays the songbook.**~~ Done: markers and audio are both
    built from one list of `SongBeat`s, so what the staff shows and what
    the ear hears cannot drift apart; note heads render by value (filled,
    hollow, stemless whole, flags, dots); each pass announces its title;
    a biome change waits for the current tune to finish rather than
    cutting mid-phrase. This *removed* the per-biome pattern plumbing and
    the batch-quantization caveat that came with it.
47. ~~**Self-verification harness.**~~ Done: `tools/` (see its README) —
    `autoplay.mjs` plays the game with real input and asserts on meter,
    walk, leaks and *every pitch it hears* (must be a natural, in tune to
    within a cent); `proofsheet.mjs` bakes every note-value × staff
    position for engraving review. Both found real bugs on first run.
48. ~~**A second tune per biome.**~~ Done: each biome now rotates through a
    set instead of repeating one song — village adds *Hot Cross Buns*,
    forest adds *Au Clair de la Lune* (in G), riverside adds *Lightly Row*
    (an octave up). Both tunes in a set sit in the same region of the
    staff, so the low → middle → upper curriculum survives the variety
    (enforced by test). Doubles the length of a full walk before anything
    repeats, with no new mechanic — just data plus a per-biome pass
    counter. Hint text also updated now that the lane is a staff: "tap
    when a note reaches the line".
49. ~~**Consolidation pass.**~~ Done (2026-07-26): drift check clean — the
    songbook is still a readout of the one mechanic (tap a note as it
    reaches the line), no new systems, no new runtime dependencies.
    STATE.md trimmed (four stale per-run write-ups that duplicated their
    own Recent-runs entries and ROADMAP done-entries), and its "Needs
    human playtest" section rewritten now that the harness answers most
    of it mechanically.
    **Considered and rejected: a fourth biome.** Naturals-only (the
    Pedagogy rule) means the usable staff is about two octaves, and
    village/forest/riverside already occupy the low, middle and upper
    thirds of it. A fourth vignette would have to either duplicate an
    existing region — weakening the curriculum, which is the point of the
    biome split — or live in heavy ledger territory that a beginner can't
    read. Rotation (task 48) bought the same variety without that cost.
    If a fourth is ever wanted, it should come with a reason of its own,
    not as "more scenery".
50. ~~**Rests.**~~ Done (2026-07-26): a written silence is now a symbol
    rather than an empty gap. `SongNote` gained `rest`; a rest occupies
    its time, scrolls down the staff like anything else, sounds nothing
    and is never tapped or missed (born `resolved: 'rest'`, so it drops
    out of both hit-finding and miss-detection by construction). Engraved
    by value: whole rest hanging under the line above the middle, half
    rest sitting on it — the pair beginners are taught to tell apart —
    and the quarter-rest zigzag. *Hot Cross Buns* now carries the first
    one, a beat of breath at each phrase end, which is how beginner books
    write it. Verified by autoplay (perfect meter with rests present, so
    they really are un-tappable) and a zoomed screenshot.
51. ~~**A third tune per biome.**~~ Done (2026-07-26): *London Bridge*
    (village), *Frère Jacques* in G (forest) and the *Jingle Bells*
    chorus (riverside) bring the songbook to nine. Pure data, no new
    mechanic, 50% more music before anything repeats; each stays in its
    biome's staff region so the curriculum is untouched. Frère Jacques
    keeps its authentic "din dan don" dip to the low D — exactly the
    below-the-staff reading the ledger line exists for.
52. ~~**Signposts at transitions.**~~ Done (Run 33, scheduled): a small
    silhouette signpost (post + two angled boards) now spawns at the
    screen's right edge the instant `distancePx` crosses each biome
    transition's start distance, scrolling by at the scenery band's own
    parallax rate — the world announcing the next vignette, per the idea
    backlog. `core/biome.ts` gained `signpostDistanceAt(occurrenceIndex)`,
    a pure function giving the distance the nth transition fires at
    (accounting for the loop's wrap, same cycle math as `biomeBlendAt`),
    with its own tests. `RoadScene` reuses a fixed 2-image pool rather than
    an unbounded array (transitions are 5000px apart; a signpost takes far
    less than that to cross the screen at `SCENERY_PARALLAX`, so at most
    one is ever on screen) — pre-created right after the scenery band and
    before the road in `create()` so display-list order alone gives
    correct paint depth, no `setDepth` needed. Same neutral silhouette
    color in every biome (it isn't a light source, so per the art
    direction it stays cool, not warm) and picks up the dusk tint like the
    rest of the world layer. Verified by a screenshot with transition
    distances temporarily shrunk (reverted after, `git diff --stat`
    confirmed clean) — the post+boards render correctly anchored to the
    road's top edge among the tree silhouettes. `npm test` 157 green (5
    new), build green.

## The v0.4 arc: "learning, not just exposure" (human-set, 2026-07-26)

The human's direction: *"If we can add that in where they can actually
learn music, that's the true goal here, just thru songs that they already
know."* DESIGN.md's rewritten Pedagogy section is the contract.

53. ~~**The letter is a scaffold, and scaffolds fade.**~~ Done: a letter
    printed in every note head forever is a crutch — a child can read the
    letters fluently and never encode the positions. `core/scaffold.ts`
    now tracks familiarity per *staff position* and fades the letter in
    **time**: it arrives later and later in the note's flight as a
    position is practised, down to a floor of 350ms before the tap. That
    buys ~1450ms of genuine attempted recall, then always confirms.
    Governing rule, never to be traded away: **fade the prompt, never the
    answer** — a hidden letter is revealed on the strike *and* on a miss,
    so it is never a dead end and a miss never costs information.
    Help returns on two misses during good play, instantly when the meter
    drops, always for the first sighting of a position in each tune, and
    partially after days away. Nothing about the model is ever displayed.
54. ~~**Songs they already know.**~~ Done: the two method-book tunes went
    out and two S-tier ones came in — *Row, Row, Row Your Boat* (village)
    and *Old MacDonald Had a Farm* (riverside), with London Bridge moved
    up to the forest register and Frère Jacques retitled *Are You
    Sleeping?*, which is what English-speaking children actually call it.
    Familiarity is load-bearing now, not decoration: if a child knows how
    the tune goes, the pitch is free when the letter is gone, so they are
    never stuck — which is the only reason fading is safe at all.
55. ~~**Riverside water shimmer.**~~ Done (2026-07-26, from the idea
    backlog): the water's glints were baked into the riverside scenery
    tile, so they sat dead still. They now live in two transparent layers
    of their own, pulsed at **opposite phases** — a single layer pulsing
    as one reads as a light blinking, two out of phase read as water
    moving. They scroll in lockstep with the scenery, pick up the dusk
    tint like the rest of the world layer, and fade with
    `riversidePresence()` so they only glint while there is water on
    screen, including part-way through a crossfade. Verified by
    instrumenting the live alphas (0.37 vs 0.69 at full riverside —
    genuinely out of phase) and by two screenshots a beat apart.
56. ~~**Two more songs they already know.**~~ Done: *This Old Man*
    (village, C4–G4 — its bars 5–6 walk the C-major pentascale straight up,
    the cleanest drill the village has, hidden inside a tune kids can
    already sing) and *The Itsy Bitsy Spider* (riverside, C5–G5, the
    songbook's clearest use of written silence). Both verified against
    published sources before landing. A forest *This Old Man* was drafted
    and **rejected** — 6 of 32 notes matched the real tune, with an
    inverted phrase on its most recognizable line. Forest stays at three
    songs rather than carrying a wrong contour.
57. ~~**Find out which mechanism actually keeps the safety promise.**~~
    Done. "Fade the prompt, never the answer" was credited to the
    reveal-on-strike and reveal-on-miss handlers; `tools/reveal-check.mjs`
    shows those never fire. All 86 reveals over a 90s walk came from the
    scheduled mid-flight path, because the 350ms lead floor clears the
    ±90ms hit window. That is the stronger guarantee, so it was promoted
    from coincidence to contract: the timing constants moved to
    `core/beats.ts` and `scaffold.test.ts` enforces the relationship.
    DESIGN.md and three misleading comments corrected. Also fixed the
    autoplay harness, which reported a last-second snapshot as a cumulative
    hit count, asserted nothing about it, and tapped into empty air about
    half the time.
58. ~~**Measure the design pillars.**~~ Done: `tools/pillar-check.mjs`
    checks "playable in under 5 seconds" and "mobile-friendly" across six
    viewports (iPhone SE → desktop), reading real scene geometry rather
    than eyeballing screenshots. All green — playable in 0.7–1.3s, every
    drawable staff position on screen with stem room, taps registering,
    and eighth notes still 49px apart on the narrowest phone against a
    ~24px head. Frame rate deliberately excluded: headless software GL
    says nothing about a real device.
59. ~~**Check what a phone rotation does.**~~ Done: `tools/rotate-check.mjs`.
    Rotation re-runs `create()` **[corrected by task 109: it doesn't, in
    headless testing — this entry's own claim was never itself tested]**,
    and everything survives it — progress, audio, the walk, and the saved
    scaffold. Two harness bugs made it look broken first (see STATE); the
    game was innocent both times. One real change came out of it:
    `wasUnplayable` keeps a note whose whole hit window elapsed inside one
    frame gap out of the learning model. Insurance for stalling devices, not
    a fix for an observed bug — rotation peaks at a 50ms gap against a
    180ms window.
60. ~~**Fourth forest song — blocked on network, not on design.**~~ The forest
    set has three songs where village and riverside have four. The
    candidate is researched and ready: **Here We Go Round the Mulberry
    Bush** — traditional (1700s, clearly public domain), degrees 1/2/3/5/6/7
    only so it is naturals-only in C major, sitting G4–G5 which is exactly
    the forest register. It was not shipped because this environment blocks
    outbound fetches, so the transcription cannot be verified note-for-note
    against a published source — and shipping an unverified contour is what
    got the forest *This Old Man* rejected. Do this from a run with network
    access. (*Wheels on the Bus* is the obvious alternative and is
    **rejected on rights**: attributed to Verna Hills, 1939, which fails
    CLAUDE.md's CC0-only rule.)
    Already tried and not sufficient: web *search* still works when fetches
    are blocked, but the snippets carry titles, keys and public-domain
    provenance — never note sequences. Don't spend another run on that
    route; it needs a real page fetch or a human-supplied transcription.
    **Done (2026-08-05, overnight session, from a machine WITH network)
    — the wait was worth it and the premise held exactly.** Wikipedia's
    article carries an engraved LilyPond score (G major, 6/8);
    transposed up a fourth to C it lands naturals-only on degrees
    1/2/3/5/6/7 at G4–G5, the forest register — precisely what this
    entry predicted in July. Independently corroborated by a
    Kodály-curriculum source (musicyoucanread.com: 6/8, form ABAC,
    tone set so-la-ti-do-re-mi-so — the exact set the transcription
    uses with do = C5), and it is the tune as universally sung. The
    songbook's first 6/8 song (three quarter-beats to the bar, the
    lilt in quarter+eighth pairs); forest now rotates four songs like
    the other biomes; every engraving/region/coverage test accepted
    it unchanged. Live-verified pinned and walking, zero console
    errors. 1144 tests green (+11), build green.
61. ~~**Stop the audio drifting away from the staff.**~~ Done: `AudioEngine`
    anchored the audio clock to the visual one once at `start()` and
    scheduled every later pass against that anchor, letting the difference
    between `performance.now` and the sound hardware's clock accumulate for
    a whole session. `schedule()` re-anchors per pass now, bounding it to
    one song; `nowMs` is required so there is a single mapping between the
    two clocks. Two unit tests, one of which moves the clocks apart by hand.
    No browser assertion — five attempts to measure it live gave five
    answers and the instrument was wrong every time (written up in
    `tools/README.md`).
62. ~~**Consolidation: split the engraving out of RoadScene.**~~ Done.
    RoadScene had reached 1584 lines, 46% of the codebase in one file. The
    note and rest glyph baking moved to `src/render/engraving.ts` with its
    geometry constants (scene 1584 → 1485; module 156). Plain functions
    taking the scene, not methods, so the engraving has no game state to
    depend on. Proof sheet byte-identical before and after; all seven
    harnesses green. `window.engraving` is now an explicit tooling handle
    in `main.ts` — `proofsheet.mjs` used to reach a private method and
    broke silently when it moved.
63. ~~**Consolidation, second chunk: the scenery bakers.**~~ Done:
    `src/render/scenery.ts` takes the road, biome silhouette, water-glint,
    star-field and signpost textures. RoadScene 1485 → 1325; across both
    chunks 1584 → 1325. Tile dimensions are exported from the module rather
    than duplicated, since the scene places what the module draws. Verified
    by a new `tools/scenery-sheet.mjs` that bakes all ten world textures
    into one sheet — byte-identical across the move, as was the proof
    sheet, with all eight harnesses green.
    **Next candidate if another consolidation run is due**: `createBard`
    and `createStyleTextures` (~250 lines) are the last big drawing blocks
    in the scene and would take it near 1000.
64. ~~**Verify what a child comes back to after days away.**~~ Done:
    `tools/timeaway-check.mjs`. The decay arithmetic was unit-tested but the
    round trip through real `localStorage` with a backdated timestamp was
    not. Practised positions hold, a mid-strength one decays and is handed a
    band of help back, nothing is ever wiped, and a corrupt record starts
    fresh rather than breaking. Asserts a gap can only return support, never
    remove it, and never raises a position's peak.
65. ~~**One command to run the whole suite.**~~ Done:
    `tools/verify-all.mjs` (`quick` for the fast four). Nine checks is more
    than a run will reliably remember, and the slow ones are exactly the
    ones that get skipped. Serial on purpose — concurrent Chromium
    instances starve each other badly enough to fake a performance
    regression. Full run: all nine green in ~13 minutes.
66. ~~**Consolidation, third and last chunk: the UI glyphs.**~~ Done:
    `src/render/ui.ts` takes the eighth-note glyph, coin, hit line and
    treble clef. RoadScene 1325 → **1263**, from 1584 at the start of the
    session. A new `tools/ui-sheet.mjs` completes the set of three texture
    sheets, so every texture the game draws is now checkable in a
    deterministic image; the sheet was byte-identical across the move, as
    were the other two. The scene's remaining drawing code is `createBard`,
    which is genuinely entangled with scene state (containers, tweens,
    walk/idle) and is *not* worth the same treatment — leave it.
67. ~~**Give the moon a face.**~~ Done (from the same instinct as the
    riverside shimmer): the moon was the largest thing in the sky and the
    only element in the world with no shape at all — a flat cream disc,
    while the houses have gables and lit windows, the forest has conifers
    and fireflies, the riverside has a tent and a campfire. It is baked as
    a texture now with four craters, drawn only slightly darker than the
    disc and kept clear of the rim so it still reads as a *light source*
    from across the room rather than as a thing to study. Covered by
    `scenery-sheet.mjs`.
68. ~~**Push the layout check to the extremes.**~~ Done: `pillar-check`
    covers nine viewports now, adding a 320px phone (the narrowest width
    still worth supporting), a tall-narrow 360x900 and a wide-short
    1440x560 — the shapes a browser window takes, as opposed to devices.
    All green. 320px is the tightest case in the whole matrix at 42px
    between eighth-note heads against a ~24px head, and it was confirmed
    visually as well as numerically.
69. ~~**Test what a child actually does: mash.**~~ Done:
    `tools/mash-check.mjs`, 38 taps/sec for a minute. Nothing comes apart,
    and stray taps cost nothing — no encounter, no sound. Recorded but not
    "fixed": mashing does earn exposure credit, since spraying taps hits
    every note. That is within DESIGN.md's scoping of the model (exposure,
    not assessment) and self-corrects through the return-on-struggle path,
    so no burst-detector was added.
70. ~~**Cover the two untested input paths.**~~ Done:
    `tools/input-check.mjs` for the mute toggle and the keyboard, neither of
    which any harness touched. Mute genuinely silences (master gain 1 → 0,
    read directly rather than trusting the icon), costs no beat despite
    sitting over the playfield, and restores on a second press; the spacebar
    plays. All green, no code changes needed.
71. ~~**Prove deep night doesn't dim the letters.**~~ Done:
    `tools/dusk-check.mjs`. The art direction promised the dusk cycle
    darkens the world but never the notation, and nothing checked it — which
    matters because the letters are the whole teaching surface and deep
    night arrives about four minutes into any walk. At mid-cycle the sky and
    the road/scenery tint both move while note tint, note alpha, staff
    colour and alpha, and clef tint and alpha are identical. Asserts both
    halves, so it cannot pass by the cycle having stopped.
72. ~~**Assert the no-fail promise.**~~ Done: `tools/nofail-check.mjs`
    taps once and then gives up for 45 seconds. No fail state, no red, no
    shaming text, notes still arriving so the child can rejoin, and nothing
    sounds on a miss (asserted as an oscillator-rate ceiling, since the tune
    itself deliberately plays on). The kindest part of the design was the
    least tested part of it.
73. ~~**Put a number behind the bundle-size pillar.**~~ Done: `pillar-check`
    sums everything the page pulls over the wire and asserts CLAUDE.md's
    "<5 MB". Currently 1.19 MB. Measured as what a phone downloads rather
    than as dist/ on disk, and mutation-checked at a 1 MB threshold.
74. ~~**Mechanise the backgrounding playtest item.**~~ Done:
    `tools/backgrounding-check.mjs` forces the suspend and observes the
    resume — `running → suspended → running`, progress force-saved on the
    way out, sound and meter restored on return. One fewer item needing a
    human. Turned up a real find: Phaser's sound manager was holding a
    second, unused AudioContext open all session, now disabled with
    `audio: { noAudio: true }` since every sound here is hand-rolled.
75. ~~**Assert the mobile gesture lockdown.**~~ Done: `pillar-check` reads
    the computed `touch-action`, `user-select`, `overscroll-behavior`,
    canvas `display` and the viewport meta at every viewport, and checks the
    page does not scroll. It was all CSS and a meta tag with nothing
    guarding it — the kind of thing a later edit removes silently, and
    double-tap zoom would ruin a tap-to-the-beat game. Mutation-checked.
76. ~~**Check the song title names the tune actually playing.**~~ Done:
    `tools/title-check.mjs`. Titles are queued a lookahead ahead of the
    music, and the arithmetic holding them back had no test; naming the
    wrong tune would actively mis-teach. Every title lands within ~50ms of
    its own pass. Three instrumentation attempts, game fine in all three.
77. ~~**A real soak.**~~ Done: 25 minutes of continuous autoplay, the
    longest run yet — 3.2 full dusk cycles and ~9.6 biome loops. No
    degradation at all: fps flat end to end, textures plateaued at 118,
    markers peaked at 70, 2110 of 2115 taps landed, all eleven songs
    appeared. The "child leaves it running" case, which a seven-minute run
    cannot reach.
78. ~~**Coin chime.**~~ Done (Run 34, scheduled): promoted from the idea
    backlog — both *Blocked on human* items were re-checked first (network
    still 403s on every host, including plain page fetches like Wikipedia;
    the GitHub MCP toolset still has no tag/ref-write call) and remain
    blocked, and no playtest answer had arrived. `AudioEngine.chime()` plays
    a very quiet, fixed sine two octaves above the root on every 25th coin —
    deliberately not `pluck`'s voice (that means "you just played this
    note"; the chime is a small aside about the case filling up, so it's
    never a pitch drawn from the song). `core/coins.ts` gained
    `crossedCoinMilestone(prevCoins, coins, every)`, a pure function reading
    the floor before/after a frame's fractional accrual, since coins accrue
    continuously and a whole-coin milestone can't be caught by equality.
    Wired into `RoadScene`'s per-frame coin accrual. The idea backlog asked
    for this to be prototyped behind a check before committing, and headless
    can't listen — so `tools/coinchime-check.mjs` hooks
    `AudioContext.createOscillator` the way `nofail-check`/`autoplay`
    already do and confirms the chime's distinctive voice sounds exactly
    once per real 25-coin milestone, not on every note (48.2 coins → 1
    chime heard, 1 expected). Added to `verify-all`'s fast set (17 checks
    now, ~17s). `npm test` 215 green (8 new), build green (bundle
    unaffected — no new texture, no new dependency), full `verify-all quick`
    (9 checks) also green.
79. ~~**Next: nothing queued → wire the checks into CI.**~~ Done (Run 35,
    scheduled): re-checked both blockers first per the note this task
    started with — the forest-song fetch still 403s on every host tried
    (including a plain Wikipedia page), and the GitHub MCP toolset still
    has no tag/ref-write call — both unchanged, nothing to route around.
    No playtest answer had arrived (none can, autonomously). The idea
    backlog was down to one item needing a real phone, so per its own
    "that's a signal to write a fresh idea" note, this task is the fresh
    idea: the 17 headless checks in `tools/` were real, comprehensive,
    and had caught real bugs all session — but they only ever ran when a
    session remembered to run them locally. Nothing wired them into CI, so
    a regression they'd have caught could ship silently between runs.
    Two things made that possible:
    - Every one of the 18 Playwright-launching scripts hardcoded
      `executablePath: '/opt/pw-browsers/chromium'`, this environment's
      own pre-installed browser path — which is also *why* they were
      deliberately never wired in (tools/README.md said so explicitly).
      Turns out this was unnecessary: Playwright resolves its own browser
      via the standard `PLAYWRIGHT_BROWSERS_PATH` env var (already set in
      this environment) when no `executablePath` is given at all, and
      falls back to its own install cache when nothing is set — which is
      exactly the state a stock CI runner or fresh machine starts in.
      Verified this both ways (a playwright install matching the pinned
      browser resolves it via the env var; a same-version mismatch install
      correctly reports "run playwright install" instead of silently
      picking the wrong binary). Removed the hardcode from all 18 scripts;
      `tools/README.md` updated to match — no environment-specific edit
      needed to run them anywhere.
    - Added `.github/workflows/headless-checks.yml`: runs the fast nine
      (`verify-all.mjs quick`) after every push to `main`, installing
      Playwright + Chromium ad hoc exactly as documented in
      `tools/README.md` (kept out of `package.json` on purpose — the game
      itself must stay dependency-free). Deliberately **not** wired into
      `ci.yml` or gating auto-merge: it triggers on `push: main`, not
      `pull_request`, and can't be verified end-to-end from this
      environment (no way to watch a real Actions run land), so it stays
      informational (`continue-on-error: true`) rather than a merge gate
      until it's proven itself. If it goes red after a real merge, that's
      the next run's task.
    `npm test` 215 green (unchanged, no game code touched), build green,
    quick suite re-run twice locally with the de-hardcoded scripts: 9/9
    green (one `dusk-check` flake on a loaded run turned out to be
    environmental — a clean re-run passed, and the isolated script also
    passed standalone — consistent with this project's own lesson that a
    failing check is worth suspecting before the game).

80. ~~**Choose one song to learn.**~~ Done (human-set): rotation is the
    right default for a long walk and the wrong thing for learning a piece.
    A songbook button beside the mute toggle opens a picker; choosing a tune
    pins it, and choosing "wander" gives the rotation back. Three decisions
    worth keeping: the picker **swallows taps** while open (a child poking a
    song list must not be playing notes through it, nor be charged for the
    ones scrolling past behind it); the chosen song starts **now**, which
    needed `AudioEngine.cancelPending` since Web Audio has no unschedule and
    passes are queued a whole song ahead; and the road **settles in that
    song's home biome**, because the three biomes are the three registers
    and letting the scenery wander would have the world disagree with what
    the child is reading.
81. ~~**Art pass: depth, and stop the background looking tiled.**~~ Done.
    The world had exactly one silhouette plane between the stars and the
    road, and its 256px tile repeated three and a half times across a
    desktop screen — the repeat was the first thing you saw. Two changes:
    a **far ridge** on its own plane at 0.19 (filling a conspicuous gap
    between stars 0.08 and scenery 0.45, and drifting at a rate that does
    not divide into the scenery's, so the two never beat together), and
    **512px scenery tiles** whose silhouettes differ within a single tile —
    seven village houses at irregular heights and spacings, a stand of
    firs, two riverside camps. Far-layer colour is *derived* (recede each
    biome's silhouette toward its own sky) rather than hand-picked per
    biome, so it survives the next palette re-pitch. Also redrew the
    songbook icon: a closed book was shapeless at 22px and an open book
    read as a list menu, so it is a page of sheet music with one bold note.
82. ~~**Free play: the staff as an instrument.**~~ Done (human-set:
    "another idea besides the walking bard as a way to learn"). The walk
    hands a child notes and asks for timing, and DESIGN.md is honest that a
    tap proves timing rather than reading — knowing the tune tells you when
    to tap whatever is written. This is the inverse: nothing scrolls,
    nothing is asked, nothing can be missed, and the child points at a line
    or a space and hears what it is. Position → sound → name, chosen by
    them rather than presented to them, which is the one direction the walk
    cannot exercise.
    It needed its own geometry: the walk's steps are 9px apart, which is
    fine to read and impossible to aim at, so free play spreads the same
    thirteen positions over the screen (45px on a phone). Letters are
    always shown — nothing is being asked, so nothing is withheld; this is
    the reference the walk deliberately fades. And it does **not** feed the
    learning model, because a note the child picked is not evidence they
    can read one the game picked.
83. ~~**Polish the two new surfaces.**~~ Done. Both the picker and the
    free-play staff snapped into existence between two frames, which reads
    as the game breaking rather than as something sliding in front; both
    fade now (130ms and 220ms). `pickerOpen` still flips *immediately* on
    close — the input model must never wait on a transition, or a child's
    first tap after choosing would vanish. And free play now marks the
    notes of the chosen tune with a warm pip: the ladder on its own gives
    no hint where to start, and this says "here are the ones in Twinkle"
    without an instruction nobody can read.
84. ~~**Practice: play the chosen song at your own pace.**~~ Done — the
    piece that makes free play more than a xylophone. With a song chosen,
    the ladder becomes that tune as a list of positions to find: a breathing
    pip marks the next note, finding it moves on, and **a wrong note sounds
    and costs nothing**. That last rule is the whole design. There is no
    penalty to apply, no streak to break and nothing to undo, so a child
    hunting around the right answer is doing exactly what the mode is for —
    and it is the only place in the game where reading the staff, rather
    than remembering the tune, is what actually moves you forward.
    Rests are dropped from the sequence: a silence is part of reading
    *rhythm*, which is the walk's job, and here it would read as the game
    having stopped responding.
85. ~~**Make practice feel finished, and stop paying for sitting
    still.**~~ Done. Coins accrue from the meter, which keeps whatever
    value it had on entering free play — so they ticked up while a child sat
    poking at a stationary staff. Coins and the step count are both counts
    of *walking*, so they are frozen and hidden there. And reaching the end
    of a tune now chimes and ripples up the notes just played — a moment,
    not a score. DESIGN.md's no-fail stance cuts both ways: a game that
    celebrates loudly has started grading quietly, so it says "that was the
    whole song" and gets out of the way.
86. ~~**Say what free play is, and stop drawing invisible layers.**~~
    Done. Two unlabelled buttons had appeared with no way to know what they
    do, so free play now carries a one-line hint that fades on the first
    tap, exactly like the road's: "tap a line to hear it", or "find the
    glowing note" when a song is chosen. It sits *below* the staff — the
    first attempt put it straight through the song title.
    Separately: each crossfading pair (road, scenery, far) drew its second
    layer every frame even at alpha 0, which is most of the time and *all*
    of the time once a song pins the biome. They are hidden outside a
    transition now. Principled, but honestly unproven here — headless
    software GL varies 15–19fps run to run, which is wider than any effect
    this could have.
87. ~~**Fix choosing a song from inside free play.**~~ Done — a real
    bug, found by probing the interactions between the three surfaces
    added this session rather than each one alone. The songbook is
    reachable from free play, so a choice can land while no road is
    running, and `chooseSong` assumed it never would. It did two wrong
    things at once: left the staff showing the *previous* song's notes (no
    new pips, no cursor, stale title), and queued a pass of road notes
    that scrolled invisibly behind the staff, went missed, drained the
    meter, and **fed the learning model with misses the child never had a
    chance at** — exactly the corruption free play is designed to avoid.
    Measured before the fix: 26 phantom markers. After: 0.
88. ~~**Make free play survive a rotation.**~~ Done — the second real
    bug from probing interactions. The walk's staff is recomputed every
    frame and rides a resize for free; the free-play staff is laid out
    once from the height available, so after turning the phone into
    landscape it was still spread for a portrait screen and the lowest
    notes ran off the bottom, unreachable. It rebuilds on resize now
    (gap 45 → 26 → 45 across a rotation and back), **without** resetting
    how far through the tune the child had got: turning the phone is not
    starting again. The picker is closed rather than re-laid-out — a
    rotation is a big enough change of context that reappearing in a new
    shape is more startling than being dismissed, and it is one tap back.
89. ~~**Ground the bard.**~~ Done: a contact shadow, the single cheapest
    thing that stops a character reading as pasted on top of the world
    rather than standing in it. It tightens and fades as he rises on each
    step and spreads when he lands, which is what gives a walk weight —
    and it is derived from the upper body's own bob rather than its own
    timer, so it can never fall out of step with the legs. Deliberately
    not black: nothing else in this world is black, and a black smudge
    under a warm little figure reads as a hole in the road.
90. ~~**Give the road a near edge and a far edge.**~~ Done: it was a
    flat bar of colour under everything else. A lit verge along the top and
    a darker one falling away at the bottom give it a ground plane.
    Constraint worth knowing before touching this again: `ROAD_TILE_WIDTH`
    is **load-bearing**, because the road scrolls exactly one tile per beat
    and that is what keeps the bard's footfalls on the music. So the tile
    cannot be widened to hide a repeat, and any detail that *varies* across
    its 64px repeats about fourteen times on a phone and reads as
    wallpaper. Edges running the full width have no period at all, which is
    why that is what got added.
91. ~~**Write the tune out, left to right.**~~ Done. In practice a
    correct note is now laid across the staff in the order it was played,
    so the phrase accumulates the way it would on paper instead of
    appearing wherever the finger landed and fading. Reading order is not
    obvious to a beginner — it has to be shown, and this shows it every
    time they play a bar. It wraps like a line of sheet music when the
    line fills, and clears when the tune comes round. A *wrong* note still
    appears under the finger and fades, so the two can never be confused.
92. ~~**Decide on promoting `headless-checks.yml` to a real gate.**~~ Done
    (Run 36, scheduled). Re-checked both standing blockers first, as this
    task's own note asked: the forest-song fetch still 403s (tried a plain
    Wikipedia page again via `WebFetch`, same result as every prior check),
    and the GitHub MCP toolset still has no tag/ref-write call (re-scanned
    the full tool list — `create_branch`, `create_or_update_file`,
    `enable_pr_auto_merge` and friends exist, nothing that writes a tag,
    release, or branch-protection rule). Both unchanged.

    The check itself has earned real confidence: `headless-checks.yml` has
    gone **19/19 green** across every merge to `main` since it landed
    (spanning ~19 PRs over ~7 hours) — comfortably past "a few more merges."
    But promoting it to an actual required gate turns out to be **blocked on
    human**, not just a matter of confidence: GitHub only lets a non-required
    check block a merge if branch protection names it as a required status
    check, and the GitHub MCP toolset available here has no call that writes
    branch-protection rules (confirmed by scanning the full tool list — nothing
    like `update-branch-protection` exists; only read/write calls for files,
    branches, PRs, issues and releases). That is a repository Settings action
    behind a permission this session doesn't have, the same shape of blocker
    as the v0.1 git tag. Logged as a new **Blocked on human** item in STATE.md
    with the exact steps.

    Also considered and **rejected**: adding a `pull_request` trigger to the
    workflow while leaving `continue-on-error: true`, purely for pre-merge
    visibility without gating anything. Not done — GitHub holds a PR
    non-mergeable while *any* check attached to it is still running, required
    or not, so this would add the check's own runtime (Playwright install +
    build + preview + nine checks, minutes) to every single merge in the
    three-times-daily autonomous cycle, for a check nobody is watching in real
    time between runs (no human sits between merges here). That is a real,
    not-quickly-reversible cost to the whole pipeline's cadence for a benefit
    (a red X on a PR nobody opens) that doesn't apply to this project's
    actual usage pattern. Left `headless-checks.yml` completely unchanged.

    No code touched this run; `npm test` (254 green) and `npm run build`
    re-confirmed as a baseline check before deciding not to change CI.
93. ~~**Soak the new mode.**~~ Done: `tools/practice-soak.mjs`.
    Practice is the one path that accumulates on purpose — every correct
    note appends to the written phrase — so "it clears" needed holding to
    over hundreds of passes rather than the six notes a functional check
    plays. 8576 notes, ~504 complete passes through Hot Cross Buns over
    eight minutes: objects hover 77–83 as the phrase builds and clears,
    tweens bounded, textures flat, frame rate steady. Nothing accumulates.
94. ~~**Stop free play running off the bottom of a landscape phone.**~~
    Done — third and last bug from probing the seams. `freePlayStaff`
    preferred overflowing to shrinking its touch targets, and on a 664x390
    landscape screen the default margins leave 260px for twelve 26px gaps.
    It overflowed: **middle C landed at y=386 on a 390px screen**, clipped
    at the edge and impossible to tap. There is no scrolling, so overflow
    is not "recoverable" as the old comment claimed — it is simply gone.
    It now squeezes the margins first (the song title and the hint both
    have somewhere else to be; an unreachable note does not), and only
    overflows if even the minimums cannot fit. C sits at y=346 now, 44px
    clear. Tested across all nine real viewports: every offered note on
    screen, every gap still at or above the finger floor.
95. ~~**Cover the last two seams.**~~ Done, and both were already
    correct — choosing "wander" from inside free play clears the previous
    tune's pips, cursor, written phrase and title and resets the hint,
    with no phantom road notes; and reloading out of free play comes back
    on the road, running, with the song choice intact. Locked into
    `freeplay-check` anyway. Every bug in this feature lived in a seam
    rather than a feature, so the seams are the thing worth holding still.
96. ~~**Stop the meter being drawn over the songbook and lute buttons.**~~
    Done. The buttons counted pixels from the left edge while the meter
    took 60% of the width and centred itself, and nothing had ever asked
    those rules to agree — they only do on a wide screen. On a 390px phone
    the meter track started at x=78 with the songbook at 68-90 and the
    lute at 103-125, both underneath it; on 320px it was worse. **The two
    ways into everything built the previous session were invisible on the
    devices this game is for**, and visible only in landscape. The
    songbook and lute touch zones also overlapped each other by 9px.
    `core/hud.ts` is now one rule for the whole bar — buttons at a pitch
    of exactly one 44px touch target, meter on a row of its own — and the
    meter got wider everywhere as a result (342px vs 234px on a phone).
    Chasing it turned up an older one: the song title had always sat
    inside the moon's vertical span, overlapping its glow by 34px on a
    320px screen. The moon now sits in whatever sky is left between the
    title and the top staff line. `tools/hud-check.mjs`, eight viewports.
97. ~~**Make the practice staff visible again.**~~ Done, and it was live.
    The staff, its letters and its pips had been drawn at **alpha 0 since
    the lay-in animation shipped in task 95** — two fade-ins ran back to
    back, the first zeroing every alpha and tweening it back, the second
    reading those same alphas on the same frame, capturing 0 as each
    part's *target*, and tweening 0 to 0. Both halves correct alone.
    The lesson is in the check, not the fix: every assertion in
    `freeplay-check` was about behaviour, and all of them passed against a
    build where nothing could be seen. A mode whose whole purpose is
    reading the staff now asserts the staff can be read — and that its
    landmark hierarchy survives the fade, not just that ink exists.
98. ~~**Give the world a ground, and keep it on screen in landscape.**~~
    Done. Two problems in the same strip of pixels. The lane was
    `height / 2` with the ground a flat 178px below it — a fixed offset on
    a proportional anchor — so on a 568x320 landscape phone the road ran
    48px off the bottom, leaving 12 of its 60px visible with the bard cut
    off at the shins. `core/worldLayout.ts` works from both edges and
    states its priority order where space runs out; it anchors on the old
    constant so every viewport that already fitted is pixel-identical.
    And below the road there had never been anything but the camera's
    background colour — the sky. The near band puts real earth there with
    verge growth per biome, and is the first plane in the game closer to
    the camera than the road (1.35 vs the road's 1.0), which is what makes
    the road read as a surface going away from you. `tools/ground-check.mjs`.
99. ~~**Let the practice staff be read.**~~ Done. In practice the staff
    spreads over the whole screen, so its lowest steps lie across the
    road — the brightest band in the scene — and cream lines at 0.55 alpha
    over a lit road was the one place in the game where the notation was
    hard to read, in the mode that exists for reading it. The world now
    sits behind a scrim while practising; the chrome does not, because the
    lute button is the way back out and dimming the exit is not a thing to
    do. Leaving drops it on the same frame, per the standing rule that the
    road is the game.
100. ~~**Give the meter back its cream.**~~ Done. Cream is the notation's
    colour, and the meter had been borrowing it. Survivable at 234px wide
    and squeezed between the buttons; not once task 96 gave it a full row
    and 342px, at which point a full meter was the largest and brightest
    thing on screen in exactly the colour the child is meant to read. It
    is gold now — the coin, the lit windows, the buckle — so it joins
    something rather than introducing a colour. Recorded as a standing
    rule in DESIGN.md's art direction.
101. ~~**Let the bard ease in and out of walking.**~~ Done. Every state
    change snapped every limb to neutral on the frame it happened, so
    stopping slammed his legs shut from mid-stride and starting teleported
    a leg out to a full 20-degree swing. The limbs ease to the next
    cycle's opening pose over 150ms now. `bard-check` took four wrong
    versions and every one of them passed — see its header; the working
    assertion is time-to-traverse, which is frame-rate independent.
102. ~~**Pin three seams that were already right.**~~ Done:
    mute x practice (silence costs sound and nothing else), tab-away x
    practice (the tune is where you left it), and rotation x the ground
    (the newest plane follows the screen). All three passed first time,
    which is the reason to write them down — every real defect of the last
    two sessions lived in a seam, so the seams are what is worth holding
    still. `tools/seam-check.mjs`, mutation-tested.

    One false alarm worth keeping: the probe first reported a staff part
    coming back invisible after backgrounding. It was the opening hint,
    which is *supposed* to vanish once the child plays a note — it fades
    and is destroyed but stays in `freeParts`, because that array is a
    teardown list and not a display list. Suspect the check first.
103. ~~**Make the meter's staff lines actually be lines.**~~ Done, and it
    was a claim that needed making true: task 100's changelog entry said
    the lines had been made legible against the new gold fill, and a pixel
    sample said otherwise. Five 1px lines in a 14px bar sit 2.33px apart,
    which is under what the renderer needs to keep them separate — they
    antialiased into each other and read as a smear. Worse, each line was
    centred on a whole pixel, so a 1px stroke straddled two rows and both
    got painted at half strength. The bar is 18px now, the lines carry a
    half-pixel offset so each covers exactly one row, and the alpha rose
    with the height. Five ruled lines, 2px of gold between them.
104. ~~**Next: nothing queued → re-check blockers, fix what's found.**~~
    Done (Run 37, scheduled). Both standing blockers re-checked exactly as
    this task's own note asked, both unchanged: `WebFetch` still returns
    HTTP 403 on a plain Wikipedia page (the forest-song transcription
    still can't be verified against a published source), and the GitHub
    MCP toolset still has no tag/ref-write or branch-protection-write call
    (re-scanned the full list of `mcp__github__*` tools). No playtest
    answer had arrived either.

    With nothing queued and the idea backlog down to one phone-dependent
    item, this run's slot went to fixing what the re-check itself turned
    up: the root `README.md` and `.github/workflows/headless-checks.yml`
    both still said "seventeen checks" / "the fast nine", numbers frozen
    from when CI was first wired up (task 79). Four checks (`hud-check`,
    `ground-check`, `bard-check`, `seam-check`) landed since then and never
    got counted — the suite is 24 checks now, 14 in the quick set, which
    `tools/README.md` and `verify-all.mjs`'s own `quick` comment already
    had right. Documentation-only: corrected both stale counts to match.

    No game code touched. `npm test` (279 green) and `npm run build`
    (1.27 MB) reconfirmed as a baseline, and the full quick suite
    (14 checks) run once end-to-end to confirm the re-check itself found
    no regression: all 14 green, no drift.
105. ~~**Next: nothing queued → re-check blockers, investigate what's found.**~~
    Done (Run 38, scheduled). Blockers re-checked, both unchanged (see
    STATE.md). No playtest answer had arrived.

    With nothing queued, this run's slot went to a candidate found by
    searching the code for a real, small task: `RoadScene.ts`'s
    `openPicker()`/`closePicker()` add a fade tween per part with no
    `killTweensOf` guard — the same *shape* as PR #125's practice-staff
    tween leak. Before shipping the obvious fix, built both versions and
    ran #125's own mutation-test discipline against it: mash the toggle
    (open/close faster than the 130ms fade, 40 times), then let it settle.
    Result: `tweens.getTweens().length` spikes mid-mash but **drains back
    to baseline every time** — no permanent leak. Re-ran the same
    diagnostic against #125's actual bug (temporarily reverting its fix)
    to confirm the method: that one holds elevated permanently (5 → 24 →
    25, still climbing after 4.5s settled). The difference is `repeat: -1`
    — #125's leak was the free-play cursor's infinite breathing tween
    (`fadeInFreeStaff`, ~line 1352) outliving its destroyed target; the
    picker's fades are one-shot and finish on schedule even when orphaned.
    Grepped the file for every other `repeat: -1` tween: only the bard's
    walk/idle/lute-sway loops, and their targets are never destroyed (they
    stop via `.stop()` in `bardTweens`, a different and already-correct
    mechanism) — so #125 already covers the only real instance of this bug
    shape in the codebase. Added the guard and a fifth seam-check pair
    anyway to see what they'd look like, then reverted both: the check
    would have passed with or without the underlying "fix," which is
    exactly the false-confidence a check must not provide. Shipped nothing.
    `RoadScene.ts` and `tools/seam-check.mjs` are unchanged.

    279 tests, `npm run build` green — reconfirmed as a baseline, no code
    touched in the final diff.
106. **Next.** Nothing queued.

    **First, check the blockers.** Re-checked this run (task 105): both
    remain blocked (forest-song fetch still 403s everywhere; the GitHub MCP
    toolset still has no tag/ref-write *or* branch-protection-write call).

    **Second, if a playtest answer has arrived**, fold it in — see task 79
    for the one open dial (`SESSION_GAIN_CAP`).

    **Third, CI gating is settled for now** (task 92): `headless-checks.yml`
    stays informational (`continue-on-error`, push-to-`main`-only) until a
    human configures branch protection — see STATE.md's Blocked on human.
    Nothing left to decide here autonomously; don't re-litigate it every run,
    just re-check whether the human item has been resolved.

    **Fourth, the idea backlog below.** Only sharper mobile rendering is
    left, and it still needs a real phone to judge the fill-rate trade.

    **What not to reach for.** The verification suite is comprehensive now
    (24 checks); adding another for its own sake is drift. So is another
    render extraction — `createBard` is the only drawing code left in the
    scene and it is genuinely entangled with scene state, so moving it would
    relocate the tangle rather than remove it. **Key signatures** remain a
    v0.4+ *direction* rather than a task, because they break naturals-only,
    which is load-bearing for the whole letter-fading model. **The picker's
    tween handling** (task 105) looked like a bug and mutation-tested clean
    — don't re-open it without a new, different repro.

107. ~~**Consolidation: split the songbook picker out of RoadScene.**~~ Done
    (Run 39, scheduled). Both standing blockers re-checked first and
    unchanged (forest-song fetch still 403s on a plain Wikipedia page; the
    GitHub MCP toolset still has no tag/ref-write or branch-protection-write
    call), no playtest answer had arrived, and the idea backlog is down to
    the one phone-dependent item — so this run picked up the consolidation
    STATE.md had already flagged as the obvious next one:
    `RoadScene.ts` had regrown to 2275 lines since the last extraction pass
    (task 66), entirely from the "two ways in" session — picker overlay,
    free-play staff, walk chrome, none of it existed when the scene was last
    split. Moved the picker overlay to `src/scenes/picker.ts`
    (`openPicker`/`closePicker`, the `PICKER_*` constants):
    2275 → 2172 lines. A genuinely different extraction from the earlier
    `render/*` ones — those are pure functions of their inputs with no game
    state; the picker owns `pickerParts`/`pickerOpen` (has to be torn down
    as a whole, and other input handling needs to know it's open) and reads
    the current song choice to highlight a row, so it takes a `PickerHost`
    interface (the slice of RoadScene it touches) plus a `chooseSong`
    callback rather than the scene itself. `pickerParts`/`pickerOpen`
    dropped their `private` modifier — a private class field can't satisfy
    a plain interface type, confirmed by `tsc` before the fix. `PICKER_CHOSEN_BG`
    is exported from the new module and re-imported by `RoadScene`, since
    it doubles as the free-play cursor/pip color and the practice-mode lute
    tint, not just the picker's chosen-row highlight.
    Free-play and walk-chrome were left alone — the first still touches
    substantial scene state (the whole staff-as-instrument mode) and the
    second is scattered rather than a single cohesive block; either is a
    task of its own if picked up later, not a natural continuation of this
    one.
    Verified behaviour-preserving rather than assumed: `npm test` 279 green
    (unchanged), build green (bundle unchanged at 1.27 MB), and the three
    checks that actually exercise the picker — `songpick-check` (a chosen
    song starts promptly, repeats, settles the biome, survives a reload),
    `freeplay-check` (switching songs from inside free play, which opens
    the picker from a different mode), `hud-check` (the picker's touch
    target geometry) — all still pass, plus the full 14-check quick suite
    green with zero regressions elsewhere.
108. ~~**Next: nothing queued → re-check blockers, investigate what's
    found.**~~ Done (Run 40, scheduled). Both standing blockers re-checked,
    unchanged: `WebFetch` still 403s on a plain Wikipedia page (re-tried
    against the forest-song candidate directly), and the full
    `mcp__github__*` toolset available this run still has no tag/ref-write
    or branch-protection-write call. No playtest answer had arrived. The
    idea backlog's two entries are both still correctly deferred (sharper
    mobile rendering needs a real phone; solfège is a deliberate locale
    question per DESIGN.md's "Considered and rejected"), and reading the
    actual free-play-staff and walk-chrome code (per this task's own
    instruction) confirmed task 107's caution was right: `buildFreeStaff`
    alone touches `songTitleText` (shared with the walk's own announcement),
    `songChoice`, and the fade/persistence fields, and `setWalkChromeVisible`
    touches nine unrelated fields including the meter and coin readouts —
    neither is a clean single-unit extraction the way the picker was, so
    task 109 does not attempt it.

    What this run's slot went to instead: five places in the codebase
    (`RoadScene.ts` ×2, `render/ui.ts`, `STATE.md`, `tools/README.md`, plus
    task 59's own summary above) assert as flat fact that "a resize re-runs
    Phaser's `create()`" — the reason the learning scaffold lives at module
    scope and texture baking is idempotent. No check had ever isolated that
    specific claim; `rotate-check.mjs` only ever proved *state survives* a
    resize, which it would either way given those defenses. Instrumented it
    directly with a `Phaser.Scenes.Events.CREATE` counter attached after
    initial boot, across two rotations (plus, in a throwaway scratch script,
    a third arbitrary resize and a direct GameObject-identity check on
    `bardUpper`): **`create()` fires zero additional times** — same scene
    instance, same GameObjects, throughout. The assumption does not hold in
    headless testing.

    Did not remove the defenses it produced (module-scoped scaffold, the
    `this.textures.exists()` guards) — they cost nothing, and this headless
    result can't rule out a real device behaving differently under actual
    WebGL context loss, which was the original (never independently
    tested) worry. What changed: the count is now asserted permanently in
    `rotate-check.mjs` rather than assumed, and the five misleading
    comments/docs are corrected to say what's actually been verified versus
    what's still just insurance against an untested case.

    `npm test` 279 green (unchanged), build green (bundle unchanged, same
    content hash), full 14-check quick suite reconfirmed green including
    the updated `rotate-check.mjs`.
109. ~~**Consolidation: split the free-play staff out of RoadScene.**~~ Done
    (Run 41, scheduled). Both blockers re-checked first (unchanged — see
    Blocked on human), no playtest answer had arrived, and the idea
    backlog held only the phone-dependent item, so this run took up the
    "legitimate work if someone scopes a real first piece" this task's own
    previous entry (108) left open. The free-play staff (scrim, ladder,
    cursor, written-phrase tracking, `playFreeNote`) moved to
    `src/scenes/freePlayOverlay.ts`, the same shape of split as the picker
    (task 107): a `FreePlayOverlayHost` interface is the exact slice of
    `RoadScene` the module reads and writes, including `songTitleText`
    (shared with the walk mode, exactly the entanglement task 108 flagged)
    and three small callbacks (`hitLineX`, `noteOriginY`, `strumLute`) for
    the handful of things that are genuinely the scene's own layout/
    animation rather than the staff's. `enterFreePlay`/`exitFreePlay`
    stayed on `RoadScene` as the mode-toggle orchestration, same as the
    picker's `openPicker`/`closePicker` wrappers.
    Two small shared-constant moves came out of scoping this correctly:
    `STAFF_LINE_STEPS` (the treble staff's five line positions) to
    `core/notation.ts`, and `NOTE_TINT_UPCOMING/HIT/MISS` to
    `render/engraving.ts` — both were RoadScene-local consts used by *both*
    the walk's markers and free play's notes, so leaving them in RoadScene
    would have forced a circular import between the two scene modules.
    `RoadScene.ts` 2172 → 1838 lines; new module 414 lines.
    Caught by the verification, not by reading: a transcription slip while
    moving `playFreeNote`'s fade-out tween (`delay: 220` misread as
    `ease: 'Quad.easeIn'` off a truncated file read) — the exact class of
    mistake this file's own "when a check fails, suspect the check first"
    lesson is really about in reverse: a *refactor* claiming
    behaviour-preservation needs the same suspicion applied to itself.
    Re-reading the untruncated original caught it before any check ran.
    Verified behaviour-preserving, not assumed: `npm test` 279 green
    (unchanged — no unit tests cover scene modules, same as the picker),
    build green (1266.81 KB vs 1267.23 KB, module boundary only), the full
    14-check quick suite green, plus `songpick-check`, `rotate-check` and
    `seam-check` (normally quick-mode-skipped, run explicitly since this
    touches the picker/free-play/rotation seams directly) all green — the
    same specific area (practice staff visibility) that shipped invisible
    to production once before (PRs #115–#122), so this run erred toward
    over-verifying rather than under.
110. **Next.** Nothing queued.

    **First, check the blockers** (re-checked task 109): both remain
    blocked — forest-song fetch still 403s, GitHub MCP toolset still has no
    tag/ref-write or branch-protection-write call.

    **Second, if a playtest answer has arrived**, fold it in — see task 79
    for the one open dial (`SESSION_GAIN_CAP`).

    **Third, CI gating is still settled** (task 92) — don't re-litigate.

    **Fourth, the idea backlog below** — only sharper mobile rendering is
    left, still needs a real phone.

    **Fifth, `RoadScene.ts` is 1838 lines**, down from 2172 after task 109's
    split. **Walk chrome** is the one remaining plausible extraction, and
    task 108 already found why it isn't a clean single-unit one the way the
    picker and free-play staff were: `setWalkChromeVisible` alone touches
    nine unrelated fields (staff lines, meter, clef, hit line, coins,
    distance) with no shared sub-grouping. Legitimate work if someone scopes
    a real first piece (e.g. just the meter bar, or just the staff/clef),
    not an automatic pick.

    **What not to reach for.** The verification suite is comprehensive now
    (24 checks); adding another for its own sake is drift. `createBard` is
    still the one drawing block genuinely entangled with scene state, not
    worth extracting. **Key signatures** remain a v0.4+ *direction*, not a
    task — they break naturals-only. **The picker's tween handling**
    (task 105) mutation-tested clean — don't re-open without a new repro.
    **The "create() re-runs on resize" question** (task 108) is now a
    checked fact, not folklore — don't re-investigate it without a reason
    (a Phaser upgrade, a `rotate-check.mjs` failure) to suspect it changed.
111. ~~**Consolidation: split the song meter out of RoadScene.**~~ Done
    (Run 42, scheduled). Both blockers re-checked first (unchanged — see
    Blocked on human), no playtest answer had arrived, and the idea
    backlog held only the phone-dependent item, so this run took up the
    "just the meter bar" first cut task 110's own entry named as
    legitimate work once task 108 had already ruled out
    `setWalkChromeVisible` as a whole (nine unrelated fields, no shared
    sub-grouping). The three meter GameObjects (`meterTrack`, `meterFill`,
    `meterStaffLines`) and their constants moved to
    `src/scenes/meterBar.ts` — the same `Host`-interface shape as tasks
    107 and 109: `MeterBarHost` is the exact slice of RoadScene the module
    reads and writes, via `createMeterBar` (build, called once from
    `create()`), `layoutMeterBar` (the per-frame resize/reposition,
    replacing the inline block that used to live in `updateMeterBar`) and
    `setMeterBarVisible` (called from `setWalkChromeVisible` in place of
    three inline `setVisible` calls). `RoadScene.ts` 1838 → 1783 lines;
    new module 125 lines.
    One deliberate departure from the picker/free-play shape, recorded in
    the new module's own header: the three fields stay plain fields on
    RoadScene rather than a returned handle. Both precedents dropped
    `private` for the same reason (a private class field can't satisfy a
    plain interface type) — here there was a second reason to keep them as
    scene fields rather than hiding them behind a handle:
    `tools/hud-check.mjs` already reaches `scene.meterTrack` directly to
    check the HUD chrome doesn't overlap itself, and a handle would have
    meant touching a passing check for no behavioural gain.
    Grepped every one of the meter's seven constants (`METER_HEIGHT`,
    `METER_FILL_COLOR`, `METER_FILL_COLOR_STOPPED`,
    `METER_STAFF_LINE_COUNT/COLOR/ALPHA/THICKNESS`) before moving any of
    them — all seven were meter-local, none shared with another file
    (`core/hud.ts`'s `HUD_METER_HEIGHT` is a different constant despite the
    similar name, confirmed by grep rather than assumed).
    Verified behaviour-preserving rather than assumed: `npm test` 279
    green (unchanged — no unit tests cover scene modules, same precedent as
    the other two splits), build green (1266.84 KB vs 1266.81 KB, a
    module-boundary-only difference), and the full 14-check quick suite
    green — including `hud-check`, which reads `meterTrack`'s rect directly
    at 8 viewports, and `autoplay`/`mash-check`/`seam-check`, which
    exercise the meter's per-frame layout and mode-toggle visibility
    continuously.
112. ~~**Consolidation: split the coin/distance readouts out of RoadScene.**~~
    Done (Run 43, scheduled). Both blockers re-checked first (unchanged —
    see Blocked on human), no playtest answer had arrived, and the idea
    backlog still held only the phone-dependent item, so this run took the
    next piece task 112's own "nothing queued" note had already named as a
    candidate: of the four things left in `setWalkChromeVisible` (staff
    lines, clef, hit line/flash, coin/distance readouts), the coin/distance
    pair was the cleanest cut — `updateCoinReadout`/`updateDistanceReadout`
    were already two small self-contained private methods touching only
    their own two GameObjects, unlike the staff lines/clef/hit line/flash,
    which are interleaved with `laneY`/`hitLineX`/`beatPhase` in the same
    per-frame block as the note markers.
    `src/scenes/readouts.ts` (new, 75 lines) now owns `coinIcon`, `coinText`,
    `distanceText` and their five margin/radius constants, via
    `createReadouts` (called once from `create()`), `layoutReadouts` (the
    per-frame text/position update, replacing the two removed methods) and
    `setReadoutsVisible` (called from `setWalkChromeVisible`). Same
    `Host`-interface shape as the picker/free-play/meter splits:
    `ReadoutsHost` is the exact slice of RoadScene the module reads and
    writes. `coins`, `distancePx`, `coinIcon`, `coinText` and `distanceText`
    all dropped `private` for the same two reasons as the meter's fields —
    a private class field can't satisfy a plain interface type, and
    `tools/hud-check.mjs`, `tools/freeplay-check.mjs` and five other checks
    already reach several of them directly. `RoadScene.ts` 1783 → 1747
    lines.
    Verified behaviour-preserving rather than assumed: `npm test` 279 green
    (unchanged — no unit tests cover scene modules, same precedent as the
    other three splits), `npm run build` green (1266.76 KB vs 1266.84 KB, a
    module-boundary-only difference), and the full 14-check quick suite
    green — including `hud-check` (reads `coinIcon`/`coinText` rects
    directly) and `freeplay-check` (reads `coinText.visible`,
    `distanceText.visible` and `coins` directly to confirm free play doesn't
    feed the coin/step counters). `node_modules` was missing at the start of
    this run (fresh checkout); `npm install` (54 packages, 0 vulnerabilities)
    was needed first. Playwright for the check suite was installed fresh
    into the scratchpad (`npm i playwright@1.56.1`, matching the pinned
    version) since it is deliberately kept out of `package.json`.
113. **Next.** Nothing queued.

    **First, check the blockers** (re-checked task 112): both remain
    blocked — forest-song fetch still 403s, GitHub MCP toolset still has no
    tag/ref-write or branch-protection-write call.

    **Second, if a playtest answer has arrived**, fold it in — see task 79
    for the one open dial (`SESSION_GAIN_CAP`).

    **Third, CI gating is still settled** (task 92) — don't re-litigate.

    **Fourth, the idea backlog below** — only sharper mobile rendering is
    left, still needs a real phone.

    **Fifth, `RoadScene.ts` is 1747 lines**, down from 1783 after task 112's
    split. What remains of `setWalkChromeVisible` is the staff lines, the
    clef, and the hit line/flash — all three still interleaved with
    `laneY`/`hitLineX`/`beatPhase` in the same per-frame block as the note
    markers (task 108's original finding stands: not a clean single-unit
    extraction the way the meter and the coin/distance readouts were).
    `createBard` remains the one drawing block genuinely entangled with
    scene state. Four small extractions in a row (tasks 107, 109, 111, 112)
    is a real pattern worth naming: the next one should have an actual
    reason (a bug, a new feature that needs the room, or the scene crossing
    some further threshold) rather than being picked by default just
    because it's there — see CLAUDE.md's drift-control note, which applies
    to over-refactoring as much as to over-adding.

    **What not to reach for.** The verification suite is comprehensive now
    (24 checks); adding another for its own sake is drift. **Key
    signatures** remain a v0.4+ *direction*, not a task — they break
    naturals-only. **The picker's tween handling** (task 105)
    mutation-tested clean — don't re-open without a new repro. **The
    "create() re-runs on resize" question** (task 108) is a checked fact —
    don't re-investigate without a reason to suspect it changed.

114. ~~**Delete the dead 2D/Phaser presentation layer.**~~ Done (Run 44,
    2026-07-29). v0.6 (below) replaced Phaser with Three.js and left
    `src/scenes/`, `src/render/` and `src/audio/AudioEngine.ts` unreferenced
    dead weight, plus 24 `tools/` Playwright checks driving a `window.game`
    global that no longer exists. All deleted; `phaser` dropped from
    `package.json` (bundle 1266 KB → 686 KB); `verify-all.mjs` now runs the
    one check that matches the live game (`shader-check`); docs
    (`tools/README.md`, root `README.md`, `headless-checks.yml`) updated to
    match. See STATE.md's Run 44 note for the full detail, including what
    wiring `shader-check` in for the first time found. This was the item
    STATE.md had flagged as "first on the v0.6 queue" since the v0.6 merge.

## The v0.8 queue: "the walk is played, not watched" (human-set, 2026-07-31)

Set by a human watching the live game on a real GPU. DESIGN.md's v0.8
section is the contract. Wave 1 (tasks 129-132) landed in one interactive
session; the open tasks follow.

129. ~~**The walk carries the tune.**~~ Done (2026-07-31, interactive):
    `core/walk.ts` (pace = pure function of meter, 13 tests), walking notes
    through the same SongNotes/judge/audio pipeline busks use, songbook
    pinning as a HUD corner + persisted `songChoice` (v0.5's choice, made
    diegetic), and the two observed trigger anomalies explained (4 m
    approach radius is deliberate; the "skipped" encounter was same-day
    visited-list dedup). Verified live: empty meter freezes s, taps restore
    stride same-frame.
130. ~~**Walking music.**~~ Done (2026-07-31, interactive): adaptive gains a
    'walking' mode (3-layer ceiling, +0.12 thresholds, 0.62 gain scale —
    sparser than the busk on purpose), `audio/mix.ts` hard-caps the ambience
    bus at half the music bus across ~9,000 tested scenes, ambience beds
    re-filtered (two-stage, defined top edges — the "white noise" fix),
    per-partial decay envelopes make each instrument's spectrum move like a
    real one. RoadStage wiring: music bus, per-frame ambience duck,
    arrangement running in every phase, melodyGain noodling at 0.10 when
    the meter is empty. fadeLayers now only at vista/encounter/camp.
131. ~~**The riverside has a river.**~~ Done (2026-07-31, interactive): a
    road-space ribbon carved relative to a level water surface (terrain
    averaged over ~96 m along the course), 17 extra terrain columns around
    the channel, per-side irregular waterline, paintWater generalised to
    vertex-coloured meshes, bank reeds/silt, 55 m band-edge fades, all
    deterministic from the daily seed. Plus: foliage flatShading bug found
    (see STATE), meadow clumping, boulder/log/bush silhouette grammar.
132. ~~**Figures become people.**~~ Done (2026-07-31, interactive): faces
    (eyes/nose under the brim — whose dip had an inverted sign), the lute
    rebuilt as bowl+soundhole+strings with a triangle-wave strum, wrist
    cuffs closing the "detached blocks", travellers get faces/raised brims/
    attention nods, camp's propped instrument rebuilt. Figure-ground at
    20 px: busk median step 16.0 → 20.1 sRGB.
133-136 landed 2026-07-31 (same interactive session, wave 2); 137+ queued
from the wave-2 blind re-critique and the human's stakes direction.

137. ~~**Replace the cast-shadow layer's read.**~~ Done (2026-07-31,
    wave 3) — with the premise CORRECTED by ablation: in the morning/noon
    frames the "smears" mostly SURVIVE `uShadowDepth = 1`, so they were
    never cast shadows — they were the foreground tier's smooth 30% ramp
    (now three frayed treads with hue rotation toward the fog colour) and
    the road's soft boundary against the grass (STILL OPEN, see 143).
    Real cast shadows: SHADOW_EDGE 0.34 → 0.13 plus a zero-mean
    world-space fray (~50 cm lobes) — binary mask, ragged painted edge,
    area preserved so the dawn/dusk ladder keeps its reach; plus
    CAST_SHADOW_SKY keyed on occlusion (not facing), because SKY_SCATTER's
    own arithmetic only ever coloured the *shade* side and a noon cast
    shadow was a pure multiply. Map resolution was measured NOT to be the
    lever (4096 A/B'd: indistinguishable once remapped). Also from this
    agent: `renderer.shadowMap.enabled=false` is not a valid ablation —
    materials keep sampling the stale map.
138. ~~**Notes must sit on the staff.**~~ Done (2026-07-31, wave 3). All
    five defects root-caused: glyph anchors were always exact — the
    depth-size makeup (0.24 → 0.10) inflated far heads past a staff
    space; portrait clipping was fitShare guarding the lane centreline
    while half a billboarded glyph hung past it; the "ghost" was
    consecutive same-pitch notes stacking in depth; urgency inverted
    because fading began at hitTimeMs exactly (now: notes swell to their
    boldest AT the barline, hold through the late tail); and the SIX-LINE
    DISPUTE settled — both camps right: five ink bands in the geometry,
    but the paper's dissolve boundary rendered rule-thick and landed one
    staff space above the top line on G5-range tunes. Now a 2.1-step
    gradient; a geometry-walking test pins exactly five lines forever.
    Worst-hour pitch contrast 6.18:1.
139. ~~**Lit side / shade side + tinted midground rung.**~~ Done
    (2026-07-31, wave 3). Root cause: skywardNormals(0.92) leaves ~0.08 of
    horizontal normal — the bearing survives scaled; normalising the
    horizontal component recovers WHICH WAY a surface faces. MODEL_SPLIT
    rotates hue between luminance-normalised sky (shade) and sun colours,
    MODEL_VALUE adds a banded mean-neutral step, gated off flat ground and
    below-horizon sun. Midground: FG_TIER stepped into 3 frayed treads
    with FG_TIER_HUE toward the fog colour (aerial perspective is a hue
    rotation before it is a veil). Gates all PASS; morning land p90 158 →
    163. Note for tuning: MODEL_VALUE is the dial that buys stops back.
140. ~~**Character construction at hero scale.**~~ Done (2026-07-31,
    wave 3). THE root cause, found by measurement: `boxPart` has been
    wound INSIDE-OUT since the file was written — 0% of normals pointed
    outward, so FrontSide materials culled the near wall of every limb
    and the player was looking at the inside of the bard. One line;
    explains three critique cycles of "decomposing geometry" (the knee
    plates were the thigh's own bottom cap seen through an undrawn
    thigh). Also: arms were occluded by a 220° cloak (now 187°, shoulders
    out, splay sign corrected — it was pressing both arms INTO the
    chest), sleeves recoloured off the cloak; busk strum re-solved by a
    5,400-combination sweep (bowl, rose and strings in the open, forearm
    crossing them); boots rebuilt as closed hulls (the box was centred
    4 cm behind the ankle — the "stray wedges" were sky-lit sole tops);
    travellers got real arms, hands, and one gesture each (staff-lean,
    raised hand, eye-shade, clasped lap). New pins: hand-outside-cloak in
    three poses, strum travel > 8 cm, zero lute vertices inside legs.
141. ~~**Campfire light and smoke.**~~ Done (2026-07-31, wave 3). Fire
    pool: per-vertex tint ramp (cream→gold→orange→deep red→violet-brown)
    with the mechanical find that the resting camera stood entirely
    inside the pool's inner orange half (radius 4.6 → 4.4, strength cut —
    a clipped channel has no hue); rim jitter moved per-vertex; ~13
    seeded pebbles give the light modelled ground. Night darkens:
    uHearthRadius was defaulting to 4.2 with nobody writing it — now
    driven at 3.0. Smoke: 7-sided (odd — no parallel edges) per-puff
    rotated/squashed/jittered wisp that swells and gives out at ¾ height,
    leaning off its root, drawn at 0.38 value. Camp props renamed
    themselves: pack got a carry loop (the one mark that can't be a lid),
    bedroll raised and pillow palest-in-camp. Layout test caught a real
    rigid-rotation bug in the new pebble scatter.
142. ~~**Stakes, not failure.**~~ Done (2026-07-31, wave 3; DESIGN v0.8
    item 8). Crowd dispersal: each gathered listener beyond the first has
    a warmth keep-threshold; only the marginal listener is ever timed
    (8 s grace, one departure at a time, visible stroll-out); recovery
    brings them back; THE FIRST LISTENER NEVER LEAVES. Closing journal
    line stays kind, pinned by a test banning fail/lose/wrong/penalty
    vocabulary. Asks: ~35% of traveller encounters (own sub-seed, share
    pinned) request the next 8 notes, 6 landed pays rarity-scaled
    coins+delight settled early; fumbled passes with a warm line and
    costs nothing. Not persisted — a reload lets the moment go quietly.
    +20 tests (performance 79, encounters 55).
## The v1.0 arc: "the Festival of the Long Road" (human-set, 2026-07-31)

DESIGN.md's "The true goal" section is the contract — read it first. This
arc gives the game its destination; the v0.9 retention queue and wave-5
visual queue below interleave with it (151 and 159 are the same campfire
scene — build once).

158. ~~**The journey ledger.**~~ Journey state gains the pilgrimage: legs
    walked (campfires) toward the festival at 12-15; hybrid pacing — the
    calendar day's first leg is the shared daily road, further legs are
    moonlit roads (seeded day+leg, deterministic). Pure core logic +
    tests first. (core/journey.ts, core/road.ts.)
    **Done (2026-08-01, overnight session). Core only, by design — no
    scene wiring yet, so zero behaviour change in the live build.**
    `FESTIVAL_LEGS = 13` (inside the human's 12-15 band; counted
    against `campfires`, so every night already slept counts — a night
    by the fire is a leg wherever it was slept). `legsToFestival` /
    `festivalReached` helpers. `JourneyState.legIndex` (persisted as
    optional `leg`, pre-v1.0 saves read as 0; day rollover always
    resets to the shared road). `startNextLeg` — only from `resting`,
    deliberately NOT an `enterPhase` transition: a new leg is a new
    road, so it resets s/visited/journal like the rollover while
    keeping the day's purse; nothing gates it and nothing rewards it
    beyond the walk (the kindness constraint is what's absent).
    `dayFractionAt` gained the night arc: moonlit legs walk dusk →
    midnight → next dawn ((DUSK + 0.32·t) mod 1), every leg the same
    night rather than an accelerating calendar. `rng.ts` gained
    `legSeed` (leg 0 === `dailySeed` by identity, pinned by test —
    communal first walk) and `legRoadKey` (`2026-08-01~2`-shaped, so a
    moonlit road's stop ids cannot collide with the morning's — the
    road.ts:76 trap). 1033 tests green (+16). Next up: the campfire
    scene (159/162) is where `startNextLeg` and the moonlit road build
    (`generateRoad(legSeed(k,n), legRoadKey(k,n))`) get wired.
159. ~~**The first-campfire promise.**~~ The journal opens, the festival is
    named, tomorrow's road silhouette glows (merge with task 151),
    rehearsal is introduced. The single most important scene in the game;
    success metric in DESIGN. (Campfire.ts, journal, Hud.)
    **First piece done (2026-08-01, overnight session): the journal
    opens and the festival is named.** Before this the journal was
    written all day and read back nowhere — the fire said one coins
    line and the day's story stayed in storage. Now `core/
    campfirePage.ts` (pure, 10 tests) composes tonight's page — the
    day's last `PAGE_MOMENTS_MAX` moments plus the festival line in
    three registers (first-fire full naming / "N campfires on" in
    storybook words / anticipatory at the gate, deliberately not
    promising the 163 scene) — and the Hud sets it in type above the
    instrument corner, each moment inked in the sky it happened under
    (the `dayFraction` stamp journey.ts always carried for exactly
    this), rows revealing one by one. Tap folds it away; strikeCamp
    folds it too. Festival copy measured in distance only (test bans
    calendar words) and the journal's no-verdict vocabulary (test bans
    fail/lose/wrong/missed/streak/score). Verified in the re-shot
    07-night-campfire postcard: page legible bottom-left, clear of
    fire and bard. **Still open on 159: tomorrow's road silhouette on
    the horizon (next piece), rehearsal introduction (waits for 162's
    mechanic), and the moonlit walk-on choice (needs mid-session road
    rebuild — its own task).**
    **Second piece done (2026-08-01, overnight session): tomorrow's
    road on the horizon.** `core/skyline.ts` (pure, tested) derives a
    16-sample normalized profile from tomorrow's actual shared road
    (`nextDayKey` + `legSeed(key, 0)` — honest anticipation, the same
    skyline at every fire on the same day); sky.ts raises it as a
    third, farthest ridge band in a ±0.6 rad wedge around the
    down-road heading, crest from the profile (hat-weighted loop, not
    computed indexing — this material is GLSL ES 1.00), tinted through
    the existing `ridgeTint` at haze 0.45 / value 0.86, with a warm
    first-light halo (peak 0.18) above the crest. Everything scales by
    one uniform `uTomorrow`, eased 0.8/s toward 1 only while resting —
    ablation is one dial, and walking frames are byte-untouched.
    A/B-verified on the campfire framing (band on: lifted warm glow +
    far ridge beyond the treeline; off: flat dark purple) and the dawn
    walking postcard confirmed unchanged. Footprint measured 5.11% of
    frame, confined to a 141-row horizon strip. 1051 tests green
    (+8 skyline/nextDayKey), build 828.23 kB.
    **Final piece done (2026-08-04) — TASK 159 COMPLETE: the moonlit
    walk-on.** Tonight's page now carries a fourth kind of row — a
    *door*: "Or tap here to walk on — the road goes a little further
    beneath the moon" (composed in campfirePage with the other copy,
    vocab-bound by the same tests; "tap here" because every other row
    folds the page). Taking it runs the game's first mid-session road
    rebuild: `startNextLeg` (task 158's core, live at last) resets the
    journey's road-shaped fields, then RoadStage strikes the camp and
    lays `generateRoad(legSeed(key, n), legRoadKey(key, n))` — new
    WorldStreamer, new travellers (seeded by the new road, so walking
    on and reloading are indistinguishable), tomorrow's skyline rehung
    on the new road's end heading, and the sky needs no seam because a
    leg's first light IS dusk, exactly where the evening already stood.
    The moonlit road introduces itself "by moonlight" as the morning's
    did. Three adjacent faults fixed while wiring: a resumed moonlit
    leg used to rebuild the *shared* road (constructor now seeds by
    `legIndex`); `tomorrowSkyline(road.dayKey)` would mis-seed on a
    `~N` road key (now always the plain day key); and a folded page
    put the door out of reach — a tap at the fire with nothing left to
    ask now re-opens tonight's page, recomposed current. The door is
    withheld on the festival eve only (the eve's one asking is the
    set; ordinary fires resume after) — composer always offers,
    RoadStage's eve override removes it, both under test. Verified
    live end-to-end (13 assertions): door → leg 1 at the trailhead at
    dusk on the `~1` road → the leg's own fire offers again → fold/
    re-open → leg 2 → reload resumes the SAME moonlit road, zero
    console errors; 07-night-campfire re-shot and read (door legible,
    clear of fire and bard). Harness lesson: Playwright's isVisible
    counts an opacity-0 fade-out as visible — assert computed opacity.
    1094 tests green (+7), build 863.74 kB.
160. ~~**By-heart on the road.**~~ A well-carried song's note heads fade to
    ghosts then to a clean staff; a recall stumble gently returns them.
    Extends the scaffold's fade machinery one level up (letters, then
    heads); same safety rule — fade the prompt, never the answer, and
    help returns instantly. "By heart" is a song state on diary facts.
    (core/scaffold or a sibling, SongNotes.ts.)
    **First slice done (2026-08-01, overnight session): the LETTERS
    level went live.** Discovery that reshaped the task: the scaffold
    model (complete and tested since v0.4) had NO live callers — no
    encounter() heard taps, no load/save ran, and every letter printed
    at spawn; "one level up" would have built on an unwired first
    floor. Now: `core/reveal.ts` (pure, 8 tests) bridges scaffold →
    per-note reveal leads (first-in-pass keeps a band more help — the
    teacher points at the note once per repeat; a FRESH scaffold
    yields full-flight letters, so a new player's staff is
    byte-identical to before — kindness by arithmetic, not special
    case); SongNotes gained an `aLetter` instanced attribute gating
    the atlas's green channel (letter hides inside an intact head,
    fades in over 150ms at its reveal moment; struck/softened notes
    always show the answer); RoadStage loads the scaffold, feeds every
    judged tap (`meterAlive` read BEFORE applyJudgement so collapse is
    judged on the tap's own meter), saves in persist(), and keeps the
    leads array parallel to the walk's in-place-extended beats (a
    fresh array each extension would strand the cursor). Verified
    live: seeded-strong scaffold → far note letter 0, approaching note
    mid-fade 0.246 (arithmetic exact), past-barline 1; fresh → all 1.
    Test-rig trap documented: seeding localStorage then reloading gets
    clobbered by pagehide's persist — seed via init script before the
    app boots. **Remaining on 160: the heads-to-ghosts level (by-heart
    proper) and its diary-facts song state.**
    **Second slice done (2026-08-01, overnight session) — TASK 160
    COMPLETE: heads fade to ghosts, then a clean staff.**
    `core/mastery.ts` (pure, 7 tests): `headsLevel` gates on BOTH the
    diary fact (`songWalks` — passes walked with the song pinned; a
    wander-rotation tune was never "carried") and the model (every
    position at band 0 — heads fading before letters would be a cliff,
    not one-level-up). Thresholds GHOST_WALKS 6 / CLEAN_WALKS 14; with
    SESSION_GAIN_CAP this means by-heart takes several real days plus
    real carrying — festival pacing by arithmetic. `shownLevel` pins
    the stumble demotion. scaffoldStorage gained `w` (same single
    anonymous key; absent reads as never-carried — errs toward help).
    SongNotes: `setHeadsAlpha` with asymmetric settle (help returns in
    ~0.3s, ink withdraws over ~2s — "quick to help, slow to withdraw"
    written as two rates); travelling heads take the fade, judged
    notes never do. RoadStage: earned level per pinned walking song,
    stumbles return ink instantly — BOTH tap-judged misses AND lapsed
    untapped notes (found in verification: at a clean staff the real
    stumble is silence, and lapses go through tickPerformance's sweep,
    not playNote; lapses are display help only, never fed to the
    scaffold); pass boundaries withdraw the help, and only passes with
    at least one hit count as carrying (idling is not carrying). Busks
    always perform from the full page. Verified live: earned 2 →
    target 0 → settled 0.04 while played; silence → 10 lapse-stumbles
    → ink fully back; the clean-staff frame read by eye (five empty
    rules riding the road — the design image exactly). 1066 tests
    green (+7), build 834.31 kB. The by-heart *song state* for
    162/163: a song is by-heart when `headsLevel(...) === 2` — the
    rehearsal and the festival book read the same function the staff
    does, so the state can never disagree with the ink.
161. **Pitch recall in practice.** Practice mode's unguided tier: no pip,
    find the melody's positions yourself; wrong note sounds and costs
    nothing; the kind fallback restores guidance. The only surface that
    exercises true pitch recall. (core/freePlay.ts, practice UI.)
    **PREMISE GAP found 2026-08-01 (same class as 160's): practice mode
    does not exist in the live game.** `core/freePlay.ts` has zero
    consumers in src/three — the practice UI died with the 2D build in
    Run 44 and was never rebuilt. So this task is really "build the
    practice surface into the Three game, with the unguided tier",
    which needs a position-CHOOSING input model the tap-anywhere game
    deliberately lacks (tap-on-staff-line regions? — an input-design
    question a 5-9-year-old's fingers should settle, not a scheduled
    run). Arc-sized and design-sensitive; split before attempting, and
    consider asking the human about the input model first.
    **UNBLOCKED (run 315, consolidation).** The input model this task
    waited on now exists: free play's ladder (`ui/freePlayScreen.ts`,
    live since run 150, reaching B3-A5 since run 311) is a full-screen
    tap-on-a-line-or-space input, and families already use it to record
    songs. Practice reuses it unchanged, so no new input is being
    invented by a scheduled run. Split into tasks 233-235 below; this
    task's own unguided tier is 235.
162. ~~**Campfire rehearsal.**~~ Each campfire offers one attempt at the
    carried song without notes — no-fail, notes return on a stumble, the
    journal writes it warmly either way. (Campfire/RoadStage + core.)
    **Done (2026-08-01, overnight session).** The fire's asking rides
    tonight's page as an `invitation` line (this is also 159's
    "rehearsal is introduced" beat — introduced by being offered, in
    the fire's own voice); a tap anywhere at the fire begins one pass
    of the carried song from a clean staff (`headsEarned` set to 2 for
    the attempt, so 160's whole stumble machinery — tap-misses AND
    silent lapses — returns ink level by level); the walk's gentle
    meter judges it; taps feed the scaffold as real evidence; the
    journal writes one of three registers from `core/rehearsal.ts`
    (vocab-banned by test, kindest at the bottom: "Tunes are learned
    exactly this way"), and `journey.rehearsed` (persisted `rh`,
    reset by every new leg and day) keeps it one attempt per fire so
    the asking stays an occasion. A rehearsal cut short by a closed
    tab is simply not written — the next fire asks again. Verified
    live end-to-end: invitation on page → tap → mode 'rehearsal',
    staff clean → silence returns ink (6 stumbles → full) → warm
    journal line persisted → second tap inert. Bonus bug found by
    reading the frame: a day RESUMED at the fire stood the bard in
    the flames all night (constructor path never set the seated
    pose; only live setPhase did) — fixed in makeCamp, idempotent.
    1077 tests green (+11), build 837.32 kB. Note for the resting
    camera: the ribbon lies over the road behind this framing —
    fine while the staff is clean, worth a look when ink returns
    (human playtest note in STATE).
163. ~~**The festival.**~~ Arrival scene at journey's end: the bard performs
    the by-heart book to the festival crowd; warm payoff; then the
    choice — Book Two's invitation (showing a real sharp sign and what
    it would teach), free revisiting, or walking on. (New scene + core.)
    **First piece done (2026-08-01, overnight session): the festival
    eve.** `core/festival.ts` (pure, 7 tests): `isFestivalEve`
    (festivalReached && festivals === 0), `festivalSetList` (the songs
    genuinely CARRIED — songWalks order, pinned tune opening, capped at
    3, an all-wandering player met with the rotation's tune: nobody
    walks thirteen campfires to be told their book is too thin — this
    is the no-fail reading of "performed from the by-heart book"),
    arrival copy and closing line (vocab-banned). The gate camp's page
    becomes the festival's; one tap plays the set as a CHAINED
    rehearsal, each song performed AS IT STANDS (by-heart from the
    clean staff, still-learning with its ink — headsLevel per song,
    unlike the ordinary rehearsal's forced clean staff); per-song
    journal lines, then the closing line, `journey.festivals` banked
    (persisted `fests`, +2 round-trip tests) and the next fire is
    ordinary. Interrupted set = whole eve returns. Queue dedupes on
    RESOLVED song id (an unknown carried id falls back to the rotation
    — two unknowns must not play the same tune twice; found live).
    Verification-harness lesson recorded: addInitScript re-seeds on
    EVERY navigation — guard with a seed-once flag or reload checks
    test the seed, not the game. **Remaining on 163: the post-festival
    choice (Book Two invitation with a real engraved sharp, revisit,
    walk on) and the festival grounds visuals (lanterns, stalls,
    crowd, stage).** 1086 tests green (+9), build 841.46 kB.
    **Second piece done (2026-08-01): the post-festival choice.** After
    the closing line, a quiet sheet (`Hud.showSheet`, the title card's
    family) offers three doors, none marked correct: "Hear what Book
    Two would teach" (a second sheet with a large F♯, three honest
    lines including "still being written", and F then F♯ SOUNDED
    through the real instrument voice — `playPitch`, exactly tuned
    because the engine already is; a journal line records the leaning),
    "Wander the songbook" (opens the book), "Walk on" (dismisses).
    Missing the sheet costs only the demonstration. Copy vocab-banned
    (+1 test). Verified live: both sheets render, the door chain works,
    the journal line lands. **Remaining on 163: the festival grounds
    visuals only.** 1087 tests green, build 844.13 kB.
    **Final piece done (2026-08-01) — TASK 163 COMPLETE; the v1.0
    festival arc SHIPS and the v1.3 queue unlocks.** `FestivalGrounds`
    (new scene class, Campfire idiom, ~2.5k tris, fully seeded): three
    catenary lantern lines (~18 lamps, three alternating warm hues via
    per-instance colour, gentle phase-offset sway), three closed
    stalls, a knee-high plank stage with banner-prism poles, and a
    warm ground pool sized deliberately against wave-5's night fault —
    the lamps and pool give the night frame the mid-value ladder it
    measured as missing. Placement derives from campfireLayout(seed)
    so it cannot disagree with the built camp; outside the extent,
    off the road, and off the bard's sightline column (the agent hit
    and fixed the stick-through-hat fault the layout's checks exist
    for). Festival eve only; ordinary-night control verified empty.
    Frame read: lantern strings cross the mid-ground with visible sag
    and hue variety, stalls/stage silhouette against the pool. 1087
    tests green, build 853.12 kB. Ops note: the task-172 service
    worker caches index.html on the preview server — unregister
    between rebuilds in verification sessions or a stale bundle
    white-screens.
164. ~~**The title card.**~~ One warm card for returning players: "Continue
    the journey" (default, one tap) / "The songbook". New players skip
    straight to the road. Playable-in-5s holds. (main/App/Hud.)
    **Done (2026-08-01, overnight session).** `Hud.showTitleCard`: a
    radial dark-plum veil with the dawn road glowing through (a
    bookmark lifted, not a menu), title + "The road kept your place." +
    two doors, staggered reveal. The WHOLE sheet is the default door —
    one tap anywhere continues; "The songbook" stops propagation,
    dismisses, and opens the book via the new public `Hud.openBook`.
    Gated in RoadStage's constructor on `resumed.totalMetres > 0` (a
    record with no walking behind it has nothing to continue — DESIGN's
    "nothing to choose goes straight to the road"). The stage loads and
    runs beneath the veil, so playable-in-5s holds; the card costs one
    tap. Verified live: fresh profile → no card; returning → card,
    tap-anywhere dismisses, songbook door opens the book; frame read
    by eye. 1077 tests green (unchanged — DOM layer, no unit precedent),
    build 838.95 kB.
165. ~~**Book Two: true keys.**~~ The accidentals volume — real key
    signatures, sharps/flats correctly engraved and exactly sounded.
    Engine is chromatically exact already; notation needs accidental
    glyphs; songbook needs volume structure. Arc. (notation, songs,
    engraving in SongNotes.)
    **First piece done (2026-08-05, overnight session): the notation
    core.** `core/notation.ts` gains the key layer, majors only, four
    sharps to four flats (the method-book span; minors wait for the
    songs that need their raised-seventh rule): `majorKey` (unknown
    names answer null, Book One's own stance), `alteredLetters` /
    SHARP_ORDER / FLAT_ORDER, standard treble signature glyph steps,
    and `spellInKey` — total over every pitch and key, separating
    what a note *carries* (F♯ in G carries the sharp) from what the
    engraver *shows* (nothing — the signature says it; F natural
    shows the cancelling sign, which is the lesson a signature
    teaches). Spelling policy pinned by test: chromatic notes spell
    in the key's own direction, always one letter away, so B♯/E♯/
    C♭/F♭ and double accidentals can never appear. The inviolable
    round-trip is swept: every spelling in every key across four
    octaves sounds back as the semitone it was spelt from
    (`semitoneOfSpelling`), and Book One's naturals-only functions
    are pinned untouched. Pure core, zero live-build change. 1106
    tests green (+12), build green. Next pieces: accidental glyph
    engraving in SongNotes; songbook volume structure; the first
    Book Two song.
    **Second piece done (2026-08-05): the song data model.** `Song`
    gains optional `key` (a name, resolved via `majorKey`; absent IS
    C major — keyless is Book One's contract, not an error) and
    `songKey()`. Deliberately nothing per-note: pitches stay
    semitone-exact and the spelling derives from the key at engraving
    time, so the page and the ear cannot drift. The Book Two
    engraving rules bind NOW, on fixtures, in songs.test.ts
    (`keyedSongFaults`): notes must be diatonic to the key — the
    signature does ALL the work; a shown accidental is a later,
    deliberate step — every spelling must round-trip to the exact
    pitch, spelt steps must stay on the drawable staff, and a test
    pins that no shipped song carries a key until the volume
    structure exists. 1111 tests green (+5), build green. Next: the
    engraving (signature + accidental glyphs in SongNotes), then the
    volume structure, then the first Book Two song.
    **Third piece done (2026-08-05): the signature on the paper.** The
    glyph atlas's three spare cells become the sharp/flat/natural
    marks (body channel only — an accidental carries no letter);
    `SongNotes.setKey` raises a key's signature as fixed instances on
    the paper's tail, PAST the barline on the player's side — the
    written line's left edge is at this ribbon's vanishing distance,
    and the near end is where the eye lives — with the tail extended
    (TAIL_M 0.46 → 1.14) so the marks stand on paper, staggered in
    entry order at the standard treble steps (pure `signatureGlyphs`,
    pinned by test: G = one sharp on F5's line). With a key set,
    every head's step is SPELT through it (`stepOf` → spellInKey):
    a G-major F♯ sits on F4's space showing its plain F letter — the
    signature carries the alteration, which is the notation being
    taught (single-letter heads stay legible at phone size; flagged
    for human playtest). Book One's path is byte-identical: no key →
    staffStepAt's refusal, and all three RoadStage tune sites now
    pass `songKey(song)`, which is C for every shipped song.
    Verified live: baseline ribbon unchanged; setKey(G) raises the ♯
    on the extended tail; a fixture F♯4 renders mid-flight at step 3
    (screenshot read); setKey(null) takes it all down; zero console
    errors. 1116 tests green (+5), build green. Remaining on 165:
    the songbook volume structure, then the first Book Two song
    (needs a verified public-domain transcription — same sourcing
    bar task 60 set).
    **Fourth piece done (2026-08-05): the first Book Two song.** *My
    Bonnie Lies Over the Ocean* (traditional Scottish, published
    1881 — unambiguously public domain), a waltz in G whose F♯ is
    the leading tone a child already sings without knowing its name.
    Task 60's sourcing bar finally met — this machine has network:
    transcribed from TWO independent settings on thesession.org
    (tune 6023, one in G and one in D), which agree note-for-note
    once transposed, cross-checked against the tune as sung. Two
    engine-honest normalizations, documented in songs.ts: the
    source's cross-barline ties become note + written rest (duration
    here is arrival spacing, not sustain — one tap and the breath
    the singer holds), and the closing G is short by the one-beat
    pickup so a looping pass hands its own upbeat back. That pickup
    needed the data model's last piece: `Song.pickupBeats`
    (anacrusis — engraving fact only, expansion untouched), with the
    bar-integrity test offsetting its grid (and a -0/Object.is trap
    found on the way: Math.floor(-0) fails toBe(0)). Lives in
    `BOOK_TWO_SONGS`, its own list — Book Two is a post-festival
    choice, not road scenery — NOT yet reachable in game; the whole
    per-song engraving suite now runs over both books (keyless =
    naturals-only; keyed = diatonic, spelt-range, no shown
    accidental). 1125 tests green (+9), build green. Remaining on
    165: the volume structure — the songbook UI's Book Two shelf,
    unlocked by `festivals >= 1`, which makes this song reachable
    and completes the task.
    **Final piece done (2026-08-05) — TASK 165 COMPLETE; the v1.0
    arc stands finished except 161 (blocked on human).** The
    songbook grew a shelf: `refreshSongbook` appends a small-caps
    "Book Two — true keys" heading and the BOOK_TWO_SONGS beneath it
    once `festivals >= 1` (refreshed the moment the festival's
    closing line lands, so the shelf appears that same night); a
    pre-festival household sees the book exactly as it always was.
    `songForPass` resolves both books for a PINNED song while the
    rotation stays Book One (wandering never deals a keyed song —
    pinned by test), and a Book Two song has no home biome: the road
    keeps wandering. Sizing the shelf exposed a PRE-EXISTING fault
    and fixed it: `songBookBox`'s fold silently cut every row past
    what fit — on a 844x390 landscape phone that was everything past
    FOUR, so the far end of Book One was already unreachable exactly
    where screens are smallest. The book now PAGES: pure `bookPage`/
    `bookCapacity` in hudLayout (tested incl. the full-cycle-shows-
    every-row sweep), the last slot becoming a "turn the page ⤵" row
    when needed, page reset on reopen. Verified live end-to-end:
    post-festival save → shelf + My Bonnie in the book → pinned →
    the walk plays it with the ♯ on the paper and B3 wearing its
    ledger (frame read); 844x390 book pages through to Book Two;
    zero console errors. 1133 tests green (+8), build green.

## The v1.3 queue: "the family songbook" (human-set, 2026-08-01, post-festival)

Book Three: the songs you bring. The human's idea, sized honestly: the
pedagogy's own safety argument (fading is safe because the child already
knows the tune) is BEST satisfied by a song the family chose themselves.
All content stays local (localStorage; the CC0 rule governs what the game
ships, not what a player brings). Sequenced after the v1.0 festival arc.

176. ~~**The song maker.**~~ Practice mode already lets a child point at
    staff positions and hear them; let them SAVE what they tap as a
    named song and walk the road with it. Zero parsing, existing
    surface, and composing is itself pedagogy. (freePlay + songChoice +
    journey save.)
    **Piece 1 done (2026-09-03, run 146): the data layer.**
    `core/customSongs.ts` (pure, 21 tests): `notesFromSteps` turns a
    tapped free-play step sequence straight into quarter notes via
    `notation.ts`'s `semitoneAtStep` — zero parsing, because the
    composing already happened at the tap. `engravingProblem(song)`
    runs the SAME rules `songs.test.ts` holds the built-in songbook to
    (naturals-only, legal durations, whole bars, no note over a bar
    line, drawable range, ≥16 notes, never opens with a rest) and
    returns the first problem in words a save dialog can show directly
    — declined kindly, never mangled, same promise task 177/178 will
    need. `saveCustomSong`/`loadCustomSongs`/`deleteCustomSong` follow
    task 157's exact storage shape: wrapped localStorage, keyed through
    `profiles.ts`'s `bookmarkKey` so each bookmark's tunes stay separate
    with zero migration risk, capped at `MAX_CUSTOM_SONGS` (8) so a
    child can't fill the whole save with tunes, corrupt/foreign data
    reads as none rather than throwing. NOT yet reachable by players —
    no recording UI on `freePlay.ts`, no "my songs" shelf in
    `songChoice.ts`'s menu, nothing plugged into `RoadStage.ts`.
    Remaining 176: the recording door (start/stop capture in free play,
    a name prompt, the declined-kindly message shown), then listing
    custom songs in the songbook picker so a walk can carry one. 1270
    tests (+21), build green (902 KB, unchanged — pure logic, no new
    dependency).
    **Piece 2 done (2026-09-03, run 147): the recording door's own state
    machine — and a real scope correction.** Before writing UI, checked
    what "practice mode already lets a child point at staff positions"
    (this task's own premise) is actually wired to: nothing. `freePlay.ts`
    is imported by no `three/` file — grep across `src` finds it only in
    its own test and in `customSongs.ts`. The tap-and-hear experience that
    exists live (`RoadStage.ts`'s fireside rehearsal) plays a CARRIED
    song's own notes from the walk's beat clock; it is not an open,
    tap-anywhere free-play screen. So "wire a record button onto the
    existing free-play screen" was never actually this piece's size —
    that screen has to be built once before anything can be recorded on
    it, which is a bigger, riskier (visual/input) piece than one run
    should take blind. This run instead built and fully tested the part
    that doesn't need a screen to exist first: `customSongs.ts` gains
    `RecordingSession` (`{recording, steps}`, plain immutable data so any
    future UI shape can hold it) and `startRecording`/`recordTap`
    (no-ops once stopped or on `EMPTY_RECORDING`, by reference equality)/
    `stopRecording`/`resumeRecording` (the declined-kindly path: too few
    notes leads back into capture, nothing already tapped is lost)/
    `recordingProblem` (previews `engravingProblem`'s own words while
    still tapping, so a live count can read "needs 3 more notes" before
    the name prompt ever opens)/`finishRecording` (hands the frozen take
    to piece 1's `saveCustomSong` unchanged). 10 new tests. Remaining 176,
    now sized honestly: build free play's actual screen (the staff render
    + tap input `freePlay.ts`'s geometry functions were always meant to
    back), with the record button and this session type wired in from
    day one, then the name-prompt dialog calling `finishRecording`, then
    the "my songs" shelf in `songChoice.ts`'s picker so a walk can carry
    one. 1280 tests (+10), build green (902 KB, unchanged — pure logic,
    no new dependency).
    **Piece 3 done (2026-09-04, run 148): the screen itself — staff render
    and tap-to-hear, verified live, not yet reachable.** New
    `src/ui/freePlayScreen.ts`: a full-screen DOM overlay (styled off
    `Hud.ts`'s own tokens — `BOOK_FACE`, the ink colour — for a consistent
    voice) that draws the five real staff lines (`notation.ts`'s
    `STAFF_LINE_STEPS`) plus the two ledger marks `needsLedger` names at
    the ladder's own ends, using `freePlay.ts`'s existing, already-tested
    `freePlayStaff`/`freePlayStepY` geometry unchanged. One `pointerdown`
    listener spanning the whole screen (not thirteen per-row hit targets)
    calls `freePlayStepAt`, which was always written to clamp to the
    nearest step across the *whole* ladder — a tap short of the top or
    bottom note plays that note, never nothing, by the module's own
    design. A tap plays the pitch (`instrumentVoice.ts`'s `playVoiceNote`,
    the exact call `RoadStage.ts`'s own `playPitch` already makes for
    every other sounded note in the game, so this reuses rather than
    reinvents the audio path) and shows the letter name at the tapped
    step for under a second — "position → sound → name", `freePlay.ts`'s
    own phrase for the pedagogy this screen exists to serve.
    Deliberately split from reachability: no menu, corner, or mode
    anywhere offers this screen yet, and no recording UI is wired in —
    both stay piece 4's work, because in this project's auto-merge cycle
    (green CI merges with no human review) those are integration risk
    genuinely separate from rendering risk, and bundling them would have
    made one run's diff both the first live screen AND the first change
    to `App`/`Hud`'s mode machinery. Verified live rather than by unit
    test, matching how this codebase already treats every DOM-heavy
    module (`Hud.ts` itself has no test file; vitest's own config runs
    `environment: 'node'`, not `jsdom`) — a temporary harness page (not
    committed) driven by the `tools/browser.mjs` Playwright setup other
    tools already use confirmed: the five lines and two ledger marks
    render at the right screen positions; a tap at the vertical middle
    sounds and labels B4 (the middle staff line); a tap above the top
    ledger and a tap below the bottom one both clamp instead of missing,
    landing on A5 and C4 respectively; the close mark unmounts the screen
    cleanly with no console errors beyond the expected autoplay-policy
    warning. This is the first run to use the environment's headless
    browser at all — worth other runs knowing it is there now for any
    future DOM/UI verification. No existing file was touched (additive
    only, zero behaviour change to anything shipped today); `npm test`
    1280 green (unchanged — this file has no tests of its own, by the
    same convention as `Hud.ts`), `npm run build` green (902 KB,
    unchanged: an unimported module is tree-shaken out entirely). Next:
    piece 4 — wire `FreePlayScreen` into an actual entry point (a corner
    or menu row, `App`/`Hud`'s mode machinery), then the record button
    (`customSongs.ts`'s `RecordingSession` calls slot into `tap()`
    alongside `sound()`) and the name-prompt dialog calling
    `finishRecording`, then the "my songs" shelf in `songChoice.ts`'s
    picker.
    **Piece 4 done, first slice (2026-09-04, run 149): reachability —
    the songbook's "Make a song ♪" row.** Checked `App`/`Hud`'s mode
    machinery before touching it: a new `HudMode` was the feared cost,
    but the row is gated by the *existing* `bookPickable()` rule (mode
    `'walking'`/`'resting'`, never `'busking'`) every other book row
    already gets, so none was needed. Also checked `hudLayout.ts`
    before reaching for a new corner: there are exactly four
    (`coins`/`instrument`/`song`/`journal`), each hand-tuned, and a
    fixed offset hung off a proportional anchor is this codebase's own
    named recurring bug — a fifth corner for one row would have risked
    exactly that. The songbook already has the right shape instead: a
    "no handler, no row" contract (`onKeepsake`/`onWalkOn`/`onPostcard`
    each add a row only once wired) and paging that already handles one
    more row than fits. So `Hud.ts` gains `onFreePlay(handler)`, and
    `bookRows()` appends "Make a song ♪" last (after every song, so
    paging to it never bumps a song off the first page), carrying a
    `freePlay: true` flag rather than reusing the wander row's `id:
    null` shape, so the existing row click-handler can route it to the
    new callback instead of `songChosen(null)`. `RoadStage.ts` wires
    `hud.onFreePlay(() => this.openFreePlay())`; `openFreePlay()` calls
    `startAudio()` first (the row's own tap is the required gesture,
    same reasoning `tap()` already uses) then constructs
    `FreePlayScreen` on the stage's own `hudHost` (now a stored field;
    was inline-only before) with `musicBus ?? master` and
    `instrument().voice` — everything `FreePlayScreen` needs was already
    held by `RoadStage`, so this needed no new plumbing. Verified live
    with `tools/browser.mjs` (Playwright installed ad hoc per
    `tools/README.md`, not a project dependency): the row is present and
    tappable from a fresh load, tapping it opens the screen (piece 3's
    hint text visible), a mid-screen tap sounds and labels B4 exactly as
    piece 3's own harness found, and the × control closes it cleanly —
    zero console/page errors. `npm test` 1280 green (unchanged — a menu
    wire-up, no new pure logic), `npm run build` green, bundle 902→906 KB
    (`freePlayScreen.ts` is no longer unimported and tree-shaken out, now
    that something reaches it — the task's first real bundle cost, still
    well under budget). No new runtime dependency. Deliberately NOT this
    slice: the record toggle, `finishRecording`/name-prompt wiring
    (run 147's `RecordingSession` machinery is still unattached to any
    UI), and the "my songs" shelf in `songChoice.ts`'s picker — all
    still piece 4's remaining, UI-risk work.
    **Piece 4 done, next slice (2026-09-04, run 150): the record toggle
    and name-prompt dialog.** Wired run 147's `RecordingSession` machinery
    into `freePlayScreen.ts` for the first time, reusing its documented
    semantics rather than inventing new ones: the record button, pressed
    while idle, calls `startRecording`; pressed while recording, calls
    `stopRecording` (freezes the take). `tap()` gained one line —
    `recordTap` runs alongside `sound()`/`showLabel()` whenever
    `session.recording`, a no-op otherwise by `recordTap`'s own
    contract, so ordinary point-and-hear play is unchanged. A frozen take
    `recordingProblem` still declines (too few notes, doesn't fill a
    bar, off-staff, etc.) shows that exact message plus one "keep
    tapping" link (`resumeRecording`); no separate "discard" control was
    built, because `startRecording`'s own doc comment already calls
    pressing record again from that state a silent discard — the record
    button IS the discard action, reusing the module's own design rather
    than adding a second one next to it. A frozen take with no problem
    opens a name dialog automatically (a scrim + centered panel, styled
    off `Hud.ts`'s tokens); "Cancel" there also calls `resumeRecording`,
    so a stray tap on Cancel never loses tapped work. "Save" calls
    `finishRecording` (piece 1's `saveCustomSong` unchanged underneath),
    showing its error inline on failure (e.g. the page full at
    `MAX_CUSTOM_SONGS`) rather than closing the dialog; on success the
    hint line flashes a confirmation for 2.6s. Verified live with
    `tools/browser.mjs`: recorded 16 taps end to end (open songbook →
    turn the page, since "Make a song ♪" is always the last row → tap
    it → record → stop → name "Test Tune" → save) and confirmed
    `localStorage['wb.customsongs.v1']` held exactly that one 16-note
    song afterward; separately confirmed the decline-and-resume path (a
    4-note take, a full bar but under the 16-note floor, declines with
    the exact `recordingProblem` wording), the discard-on-re-record path,
    and that cancelling the name dialog resumes recording rather than
    losing the take or saving twice. Zero console/page errors. `npm
    test` 1280 green (unchanged — no test file for this DOM-heavy
    module, same convention as `Hud.ts`), `npm run build` green, bundle
    906→913 KB. No new runtime dependency. Only `freePlayScreen.ts`
    touched. Remaining 176, now down to one piece: the "my songs" shelf
    in `songChoice.ts`'s picker, so a saved tune can actually be walked
    with — a saved song is real and in storage, but nothing yet calls
    `loadCustomSongs()` to offer it back.
    **176 DONE (2026-09-05, run 151): the "my songs" shelf, closing the
    task.** Two small changes, no new module. `core/songChoice.ts`'s
    `songForPass` — the one choke point every walk/busk/rehearsal/
    festival call already goes through to turn a chosen id into a `Song`
    — now falls through to `loadCustomSongs().find(...)` for an id
    `isCustomSongId` recognises, after the two built-in books and before
    the wander fallback; a custom id that no longer exists (deleted, or a
    stale save from another bookmark) wanders exactly like a dropped
    built-in id already did. `homeBiomeOf` needed no change — it already
    returns null for anything outside `SONGS_BY_BIOME`, which is the
    right answer for a family's own tune (no register to sit in, same as
    Book Two). `three/RoadStage.ts`'s `refreshSongbook` gains a third
    shelf, same no-shelf-until-earned shape as Book Two's `festivals >=
    1` gate: `loadCustomSongs().length > 0` appends a "Your songs"
    heading and one row per saved tune, wear-tracked through the same
    `allSongWalks()`/`wearTier` call every other row uses (a custom
    song's id is just a string to that lookup, so a family's tune wears
    in exactly like Twinkle does). `closeFreePlay` now also calls
    `refreshSongbook()`, so a song saved this visit is on the shelf the
    moment the songbook is next opened, without needing to know whether
    a save actually happened this visit — the call is cheap either way.
    Three new pure tests in `songChoice.test.ts` (custom song resolves on
    every pass/biome, a missing custom id wanders, a custom song has no
    home biome), reusing `customSongs.test.ts`'s own in-memory
    `localStorage` stub and `validSteps()` shape. Verified live with
    `tools/browser.mjs` beyond the unit tests, since `RoadStage.ts`/
    `Hud.ts` carry none of their own (same DOM-heavy convention piece 3
    named): seeded a custom song straight into `localStorage` (the shape
    `writeCustomSongs` writes), reloaded, opened the songbook through
    `stage.refreshSongbook()`/`hud.setBookOpen(true)` exactly as the
    "Make a song ♪" row's own handler would, paged to it (a fresh
    12-song Book One fills the first page on a 1280x720 viewport, so the
    shelf sits on page 2), confirmed both the "Your songs" heading and
    "Test Tune" row render, clicked the row and confirmed
    `journey.songChoice` became `custom:verify1`, then called the
    private `pinSong` path directly and confirmed the walking tune
    rebuilds with no console/page errors. **Task 176 is now fully done**:
    a family can record a tune in free play, name it, and walk the road
    with it — the whole promise this task opened with five pieces ago.
    `npm test` 1283 green (+3), `npm run build` green (913 KB,
    unchanged — the two touched files were already in the bundle). No
    new runtime dependency.
177. ~~**MIDI import.**~~ Dependency-free parser (the format is simple);
    melody extraction (single track direct, polyphonic via top-note
    skyline); quantize to the songbook's note values; auto-transpose
    into staff range; validate through the SAME engraving tests the
    built-in songbook passes — an uploaded song that cannot be engraved
    correctly is declined kindly, never mangled. Accidentals route into
    the Book Two machinery. (New core/midi.ts + songs plumbing.)
    **Piece 1 done (2026-09-05, run 152): the parser itself.** Sized the
    same way task 176 piece 1 was — pure data layer first, no UI, no
    melody logic yet. New `core/midi.ts` (pure, no npm dependency, 15
    tests): `parseMidi(bytes: Uint8Array)` reads the actual Standard MIDI
    File byte layout by hand — the `MThd`/`MTrk` chunk headers, delta-
    time-prefixed events via variable-length quantities, running status
    (a channel event that omits its own status byte, reusing the
    previous one — resets after any meta event, per the spec, since a
    decoder that forgets this misreads the next event's data as a status
    byte), note-on/note-off pairs (a note-on with velocity 0 counts as a
    note-off, the common-in-the-wild convention), tempo and time-
    signature meta events, and SysEx/unknown-chunk skipping. Returns
    `{file}` or `{error}` — never throws — for the same "declined
    kindly" reason `customSongs.ts`'s `engravingProblem` never throws:
    an uploaded file a family picked by hand should fail in words, not a
    stack trace, whether the failure is "not a MIDI file", an SMPTE-timed
    file (a real but rare division format this reader doesn't speak,
    ticks-per-quarter-note only), or plain truncation. Deliberately NOT
    this piece: turning the parsed event list into a melody (a
    single-track file is direct; a multi-track/polyphonic one needs the
    top-note skyline the task describes), quantizing note-on/off tick
    gaps to the songbook's beat values, transposing into the staff's
    drawable range, or running the result through `engravingProblem` —
    all four need this parser's output to exist first and are their own
    pieces, the same split 176 used. Tests build the exact bytes a real
    MIDI writer would emit (no fixture files, no library) and check
    running status, the meta-event status-reset rule, one- vs two-data-
    byte channel messages, SysEx skipping, multi-track files ticking
    from independent zeros, a multi-byte variable-length delta, and four
    "declined kindly" cases (bad magic, SMPTE division, truncation, a
    missing end-of-track byte) — the last one matters because an
    unbounded read loop on a track missing its terminator would hang
    rather than decline; this reader always stops at the chunk's own
    declared byte length regardless of what events it contains. `npm
    test` 1298 green (+15), `npm run build` green (913 KB, unchanged —
    an unimported pure module is tree-shaken out entirely, same as
    `customSongs.ts` was before anything called it). No new runtime
    dependency (justifying that: none was added — the task's own premise
    that "the format is simple" held up in practice, about 260 lines).
    **Piece 2 done (2026-09-05, run 153): melody extraction.** New
    `extractMelody(file: MidiFile)` in `core/midi.ts` (8 new tests, 23
    total in the file), returning `{melody: MelodyNote[]} | {error}` —
    `MelodyNote` is shaped exactly like `song.ts`'s `SongNote`
    (`semitone`/`beats`/`rest?`), because that is what it becomes once
    pieces 3-4 quantize and validate it. One algorithm covers both cases
    the task named rather than two: every track's note-on/off events are
    merged into one tick-ordered timeline and the *highest
    currently-sounding* note is tracked at every moment (a top-note
    skyline). An ordinary single-track melody never has more than one
    note sounding at once, so "single track direct" falls out of the
    same algorithm as its trivial case — there is no second code path
    that could disagree with the skyline one. A stretch where nothing is
    sounding becomes a rest, matching a written song's own rests; the
    leading silence before the first note-on and any trailing silence
    after the last note-off are both dropped rather than kept as rests
    (a DAW's count-in or end-of-track padding carries no melody, and
    dropping the leading one means the extracted melody never starts
    with silence — one fewer thing piece 4's `engravingProblem` run
    would have to decline). Ticks convert to beats via the file's own
    `ticksPerQuarter` (1 beat = 1 quarter note, `song.ts`'s convention);
    the tempo event piece 1 parsed turned out not to matter here after
    all — durations stay tick/beat-relative, never real seconds, since
    beats are what the songbook's note values and this game's
    one-tap-per-arrival mechanic both run on, so piece 3's quantizer
    inherits that same tempo-independence for free. MIDI note number 60
    is the anchor (`= C4 = semitone 0`, same root `notation.ts` already
    uses), so pitch mapping is exact subtraction, not a lookup table.
    Tests build `MidiFile` objects directly (parseMidi's own tests
    already cover the byte layer) and check: a monophonic two-note
    melody, a silent gap becoming a rest, leading/trailing silence
    dropped, the skyline picking the moving top voice over a held drone
    across two tracks, the skyline picking a chord's top note within one
    track, tick-to-beat conversion at a non-96 `ticksPerQuarter`, a
    same-pitch overlap (a note re-triggered before its own note-off)
    collapsing correctly instead of being cut short by the first
    note-off, and a no-notes-found file declining with an `{error}`
    rather than returning an empty melody silently. `npm test` 1306
    green (+8), `npm run build` green (913 KB, unchanged — still
    unimported). No new runtime dependency. Next: piece 3, quantize
    `MelodyNote.beats` to the songbook's legal note values
    (`customSongs.ts`'s `LEGAL_DURATIONS`: 0.5/1/1.5/2/3/4) and
    auto-transpose `semitone` into the staff's drawable range
    (`MIN_DRAWABLE_STEP`/`MAX_DRAWABLE_STEP`, also already in
    `customSongs.ts`) — both need a real rounding/shifting policy this
    piece deliberately left untouched (a real MIDI file's durations and
    register rarely land exactly on either). Piece 4 then runs the
    result through `engravingProblem` (declining kindly on an
    accidental, same as any tapped song — Book Two's key machinery is
    the accidental escape hatch the task names, not built here) and
    wires a file-upload control into the UI. Each remaining piece can
    stand alone and be tested without a screen, the same way 176's
    pieces 1-2 did.
    **Piece 3 done (2026-09-06, run 154): quantize + auto-transpose.**
    Two small pure functions in `core/midi.ts`, each independently
    testable exactly as pieces 1-2 were. `quantizeDurations(melody)`
    rounds every note's `beats` — rests included, since `engravingProblem`
    checks `LEGAL_DURATIONS` on every note unconditionally before it ever
    asks whether the note is a rest — to the nearest value in that same
    set; an exact tie (e.g. 1.25, equidistant from 1 and 1.5) rounds down
    to the shorter value, a real but arbitrary policy decision, picked for
    determinism rather than any claimed musical rightness.
    `transposeIntoRange(melody)` shifts an entire melody by whole octaves
    only — never a smaller interval, which would change the tune's own
    intervals rather than just its register — choosing whichever shift
    puts the most notes' `staffStepAt` result inside
    `MIN_DRAWABLE_STEP`/`MAX_DRAWABLE_STEP`. Both constants (and
    `LEGAL_DURATIONS`) are now `export`ed from `customSongs.ts` instead of
    being re-declared, so the quantizer/transposer can never silently
    drift out of sync with the exact rules `engravingProblem` checks.
    Ties prefer the smallest shift, found by scanning candidate octaves
    from -8 to +8 in ascending order and only replacing the current best
    on a strict improvement — so between two equally-good opposite-
    direction shifts of the same size, the negative (downward) one wins
    simply by being reached first; documented as a deterministic tie-break,
    not a musical claim. An accidental (a MIDI note whose pitch class
    isn't natural) is deliberately left alone by this function: no octave
    shift ever changes a pitch class, so an accidental stays out of range
    under any shift and is correctly left for piece 4's `engravingProblem`
    run to decline, the same "Book Two is the escape hatch, not built
    here" boundary pieces 1-2 already drew. 12 new tests (35 total in
    `midi.test.ts`): for the quantizer, an already-legal duration left
    alone, a near-miss rounding up, both tie cases rounding down,
    clamping below the shortest and above the longest legal value, and
    quantizing a rest; for the transposer, an in-range melody left
    untouched, a too-low and a too-high melody each shifted by the
    smallest sufficient octave count, every note (including a rest, left
    alone) shifted by the one shift chosen for the melody as a whole, an
    accidental riding along on that same shift without influencing which
    shift was picked, and an all-rest melody returned unchanged rather
    than picking an arbitrary shift. `npm test` 1318 green (+12), `npm
    run build` green (913 KB, unchanged — `midi.ts` is still unimported
    by anything reachable, so it tree-shakes out completely, same as
    pieces 1-2). No new runtime dependency. Not run
    through the headless browser tools — pure logic, no UI, same call
    pieces 1-2 made. Next: piece 4 — run the quantized/transposed melody
    through `engravingProblem` (declining kindly on anything it still
    doesn't like, e.g. a bar-crossing note this piece's per-note
    quantizing doesn't guarantee against) and wire an actual file-upload
    control into the free-play/songbook UI, the first piece of task 177
    that needs a screen at all.
    **Piece 4, first slice done (2026-09-06, run 155): validate, still no
    screen.** "Needs a screen" turned out to bundle two separately-riskable
    things, same as every other multi-part piece in this task: holding the
    quantized/transposed melody to `engravingProblem`, and building the
    control that gets a family's file into this pipeline at all. Split
    along that seam — this slice is the first, pure logic only. New
    `validateImportedMelody(melody)` in `core/midi.ts` composes pieces 3's
    two functions and then wraps the result in a throwaway `Song`
    (`beatsPerBar` from `customSongs.ts`'s own `CUSTOM_SONG_BEATS_PER_BAR`)
    to run it through `engravingProblem` unchanged — the exact rules the
    built-in songbook and a tapped custom song both already pass, kept as
    one function rather than re-implemented, so an uploaded song can never
    end up held to different rules than either. Not run in a loop:
    quantizing and transposing are each one-shot passes over the whole
    melody (piece 3's own docs), so whatever `engravingProblem` still
    objects to afterward — an accidental (no octave shift changes a pitch
    class, so it's still off the naturals-only staff), a note quantizing
    didn't stop from crossing a bar line, too few notes to sound like a
    tune — is a real decline to surface, not a bug to retry past. New
    `importMidi(bytes)` composes the entire pipeline end to end (parse →
    extract → quantize/transpose/validate) for the UI slice to call once it
    exists; nothing in either function reads a `File`, touches the DOM, or
    needs a browser, so both are tested exactly like pieces 1-3 were. 8 new
    tests (43 total in `midi.test.ts`): for `validateImportedMelody`, an
    already-legal melody passed through unchanged, a raw melody quantized
    and transposed before validating, and the three real decline paths
    (too few notes, an uncorrectable accidental, a bar-crossing note); for
    `importMidi`, a full byte-to-melody round trip and both a parse-level
    and an extract-level decline propagated unchanged. The end-to-end test
    needed alternating pitches (C4/D4), not one repeated note, to avoid an
    extractMelody edge its own tests already document: back-to-back
    note-on/note-off pairs on the SAME pitch never change the "current top
    note" the skyline tracks, so they read as one held note rather than
    several separate ones — a real property of piece 2, re-confirmed here
    rather than a new bug. `npm test` 1326 green (+8), `npm run build`
    green (913 KB, unchanged — `midi.ts` is still unimported by anything
    reachable, so it tree-shakes out completely, same as every piece
    before it). No new runtime dependency. **Next: piece 4's remaining
    slice — the file-upload control itself**, wired into free play or the
    songbook UI (`<input type="file">`, reading the chosen file as bytes,
    calling `importMidi`, and on success either handing the melody to
    `saveCustomSong`'s save path with a name prompt or building an
    equivalent one) — the first piece of this task that actually needs a
    screen, same milestone task 176's own piece 3 was.
    **Piece 4's last slice done (2026-09-06, run 156): the file-upload
    control, and task 177 DONE end to end.** New `src/ui/importSongDialog.ts`
    (`ImportSongDialog`, ~215 lines): a hidden `<input type="file"
    accept=".mid,.midi,...">` created and `.click()`ed in the constructor —
    the songbook row's own pointerdown is the gesture a file picker needs,
    the same reasoning `openFreePlay`'s `startAudio()` call already rests
    on. On a chosen file, reads it as bytes (`File.arrayBuffer()`) and
    calls piece 4's own `importMidi`; a parse/extract/validate failure
    shows the declined-kindly message in a plain dismissible panel (no
    dead end — "OK" ends the round trip, same as cancelling the picker
    outright), and a clean melody opens a name prompt built from the exact
    same DOM/CSS shapes `freePlayScreen.ts`'s own naming dialog already
    uses. Saving needed a second save path: `customSongs.ts`'s
    `saveCustomSong` only ever took `steps: number[]` (one tapped position,
    one hard-coded quarter note) via `notesFromSteps`, which cannot
    represent an imported melody's real durations or its interior rests —
    a genuine gap in the existing API, not a detail this piece could route
    around. New `saveImportedSong(title, notes: SongNote[])` shares
    `saveCustomSong`'s validate-then-store body (`storeValidatedSong`, was
    `saveCustomSong`'s own body) so an imported song is held to the exact
    same engraving/full-page checks a tapped one is, just skipping the
    steps-to-quarter-notes conversion that does not apply. That in turn
    meant `customSongs.ts`'s storage format needed a rest to actually
    survive a reload: `StoredSong.n` was `[semitone, beats]` pairs only
    (the file's own comment noted "rests never reach here" — true until
    this piece), now `[semitone, beats]` or `[semitone, beats, 1]` for a
    rest, read and written without a version bump since a bare two-element
    pair still round-trips exactly as it always did. `RoadStage.ts` wires
    `hud.onImportMidi(() => this.openImportMidi())` next to the existing
    `onFreePlay` wiring, and `Hud.ts` gained the row itself the same
    no-handler-no-row way `MAKE_A_SONG_LABEL` did — "Import a song ♪",
    right after "Make a song ♪" so neither can bump a real song off its
    page.
    Verified live rather than trusting the reading, the same standard
    task 176's UI pieces held to: installed Playwright 1.56.1 ad hoc
    (`tools/browser.mjs`, not a project dependency) against `npm run
    preview`, generated a real 16-note two-pitch Standard MIDI File by
    hand (a dependency-free writer, mirroring `midi.ts`'s own
    dependency-free reader), opened the songbook, confirmed the new row
    only appears on the page it earns (after every built-in song and
    "Make a song ♪", same paging task 165 already handles), tapped it,
    caught Playwright's `filechooser` event on the hidden input, fed it
    the generated file, named the result, and confirmed all three: the
    song round-tripped through `localStorage` with the correct pitches and
    durations, "Your songs" gained a "Test Import Song" row on reopening
    the book, and zero console/page errors throughout. Separately fed a
    plain text file through the same picker: declined with a plain
    message, "OK" dismissed it cleanly, and the dialog's own DOM (the
    hidden input included) was gone afterward — confirmed by reading
    `RoadStage`'s own `importDialog` field back from `window.bard`, not
    by inference. One harness surprise worth naming for whoever reads a
    Playwright dump next: `document.body.innerText` did not show either
    overlay's text reliably (some evaluate calls came back missing it
    entirely) even though the same elements were genuinely visible and
    interactable — Playwright's own `getByText`/`fill`/`click` locators
    (which wait for real visibility) found and used them correctly every
    time. Trust the locator-driven interactions and their outcomes
    (`localStorage`, the reopened book's contents) over a bare
    `innerText` snapshot if this ever needs re-checking.
    `npm test` 1329 green (+3 — `saveImportedSong`'s round-trip, its
    decline paths, and sharing the shelf with a tapped song;
    `customSongs.test.ts` only, `Hud.ts`/`importSongDialog.ts` follow the
    same verify-live-not-in-vitest convention `freePlayScreen.ts` set),
    `npm run build` green, bundle 913→921 KB (`midi.ts` and
    `importSongDialog.ts` are no longer unimported/tree-shaken now that
    something reaches them — the same one-time cost task 176's entry-point
    piece paid). No new runtime dependency (Playwright stayed
    dev-machine-only, exactly as `tools/README.md` already documents).
    Task 177 is now fully done: parse, extract, quantize, transpose,
    validate, and — as of this piece — actually reachable by a family
    from the songbook itself.
178. ~~**MusicXML import.**~~ Second format, richer (it is already
    notation); reuses 177's validation path.
    **Piece 1 done (2026-09-07, run 158): the parser, straight to a
    melody.** `src/core/musicxml.ts` — a dependency-free XML tree reader
    (tags, attributes skipped, text, comments, CDATA, entities, the
    `<?xml?>`/DOCTYPE preamble) plus a `score-partwise` walker, same
    "no npm library for a format this narrow" call `midi.ts` made for SMF
    bytes. Because MusicXML already states each note's own pitch,
    duration and rest-or-not, this piece does what MIDI's pieces 1 *and*
    2 did together — there is no note-on/off timeline to reconstruct, so
    parse and extract are one step here, not two. Scope held deliberately
    narrow, same shape as every "declined kindly" boundary in this
    codebase: only the first `<part>` is read (a later piece's question,
    same punt MIDI piece 1 made on multi-track skyline); only voice "1"
    is kept, so a second voice sharing a measure via `<backup>` is
    skipped rather than misread as garbled timing; a same-position chord
    collapses to its highest note (the same top-note-skyline idea 177
    piece 2 used for real polyphony); grace notes are skipped (no
    reliable duration to count); percussion (`<unpitched>`) and
    `score-timewise` documents are declined by name. `quantizeDurations`/
    `transposeIntoRange`/`validateImportedMelody` are NOT reimplemented —
    they're imported straight from `midi.ts` unchanged, which is the
    concrete meaning of "reuses 177's validation path" this task was
    written with. `musicxml.test.ts`: 20 tests, all against hand-built
    MusicXML strings (a `score()`/`note()` builder, same "construct the
    exact document a real writer would emit" approach `midi.test.ts`
    takes for SMF bytes) — a short recognisable melody across a
    divisions>1 and a divisions-boundary change, an explicit rest, sharps
    and flats via `<alter>`, a three-note chord collapsing to its top
    note, a skipped second voice, a skipped grace note, octaves other
    than the reference one, the real DOCTYPE preamble a MusicXML writer
    emits, entity/comment/CDATA handling, and every decline path (missing
    root, `score-timewise`, no parts, no measures, no notes, a note with
    neither pitch nor rest, a missing duration, unpitched/percussion,
    malformed/truncated XML). `npm test` 1349 green (+20), `npm run
    build` green, bundle 920.92 KB unchanged (nothing reaches
    `musicxml.ts` yet — same one-time tree-shaking gap 177 piece 1 had
    before its own UI landed). No new runtime dependency: the whole
    parser is hand-rolled, same call `midi.ts` made. No screen, no
    `ImportSongDialog` wiring yet — piece 2 is the file-upload control
    (extend `ImportSongDialog`'s existing MIDI file-picker to also accept
    `.musicxml`/`.xml`/`.mxl`, calling `parseMusicXml` then the same
    quantize/transpose/validate/`saveImportedSong` pipeline 177's UI
    already built), the same second piece 176/177 both needed once their
    own core logic existed.
    **Piece 2 done (2026-09-07, run 159) — the file-upload control, and
    task 178 is DONE.** `musicxml.ts` gained `importMusicXml(text)`,
    exactly the pipeline piece 1's own header promised: parse, then
    `midi.ts`'s `validateImportedMelody` (quantize/transpose/engraving-
    check) imported unchanged, not reimplemented. `ImportSongDialog`
    (`ui/importSongDialog.ts`) now picks the parser by file extension —
    the only reliable signal, since browsers report inconsistent MIME
    types for MusicXML across OSes: `.musicxml`/`.xml` read as text via
    `file.text()` and go to `importMusicXml`; `.mid`/`.midi` and any other
    extension still read as bytes via `file.arrayBuffer()` and go to
    `importMidi`, so an odd extension gets that parser's own kind decline
    rather than a second "unknown file" error path. `.mxl` (compressed
    MusicXML — a zip container) is declined by name with a message
    pointing at uncompressed export: unzipping without a bundled library
    is real scope beyond one file-format piece, the same boundary call
    this file's own header already made for `score-timewise`. The file
    input's `accept` list grew to match. No change to the "Import a
    song ♪" row or its reachability — it already read as format-neutral.
    `musicxml.test.ts` gained 3 tests for `importMusicXml`: a real 16-note
    end-to-end parse+validate, a propagated parse-level decline, and a
    propagated engraving-level decline on a melody too short to be a
    "tune". Verified live, the same standard every screen-touching piece
    in this arc has held to: an ad-hoc Playwright install (1.56.1,
    `tools/browser.mjs`, `--no-save`) against `npm run preview` — a
    hand-built 4-measure MusicXML file round-tripped into a named custom
    song on the "Your songs" shelf, and a plain text file declined kindly
    with no leftover dialog state, zero console/page errors either way.
    One harness note for next time: `locator.click()`'s actionability
    wait never settled on this HUD's corner controls (resolves, reports
    visible/stable, then times out on the click itself, likely the
    corner's own continuous attention/opacity bookkeeping reading as
    "unstable" frame to frame) — `page.mouse.click()` at the locator's
    `boundingBox()` center worked every time and is what the check used
    throughout. `npm test` 1352 green (+3), `npm run build` green, bundle
    920.92 → 926.08 KB (`musicxml.ts` is no longer tree-shaken now that
    `importSongDialog.ts` reaches it — the same one-time jump 177's own
    last slice caused for `midi.ts`). No new runtime dependency
    (Playwright was dev-only and `--no-save`, removed after the check).
    Task 178 is now fully done, closing the whole songbook-import arc —
    176 (record), 177 (MIDI), 178 (MusicXML) — started 2026-09-03: a
    family can record a tune, import a MIDI file, or import a MusicXML
    file, and walk the road with any of them.

Rejected on principle: **audio upload / transcription** (MP3, humming).
Automatic transcription is wrong often enough that it would mis-teach —
the exact failure that got the forest This Old Man rejected — and it
breaks "the notation is never musically wrong" at the feature's core.
Revisit only if browser-side transcription someday reaches
engraving-test reliability.

## The v1.1 queue: "the crafted frame" (human-set, 2026-08-01)

From docs/research/art-quality.md (primary-sourced: adamgryu's own posts,
Campo Santo's sky/color-script writing, Sable and Monument Valley
interviews) — read it before taking any task; its not-recommended list
(outline pass, bloom chains, shipped image LUTs) binds.

166. **Write the color script.** Authored per-hour/per-biome palette
    keyframes with INTENDED value structure, Firewatch-style — design
    noon on purpose instead of letting the palette imply it. Fixes the
    "anchorless noon" gap at the authorship level; zero runtime cost.
    (sky.ts keyframes + palette.ts, documented as a script.)
    **Piece 1 done (2026-08-05, run 68): the script is written —
    `docs/color-script.md`.** Eight hours, each with intended mood,
    what carries the frame (the structural claim: low sun = value
    carries, high sun = COLOUR must carry), the value structure
    (darkest dark / lightest light / eye's first stop), measured
    state, and owed work. Enforcement wired to the existing gauges
    (frame-quality pinned-road floors, shadowcast photometrics,
    land-histogram, postcards). Night/golden/dawn marked CARRYING —
    spend no runs there. Noon is THE designed hour, with measurable
    targets for the enacting run: shadowed land keeps ≥ 50% of lit
    saturation (ASH reference: 63%) rotating ≤ ~60° cool of the lit
    hue (ASH: +31°), instead of today's 180° flip to blue-grey at
    ~35% (183's numbers). Named non-levers: lightening shadows
    (reference shadows are DARKER than ours), lowering the noon sun
    (measured worse twice), full-frame passes (banned). Biome
    section names village-noon's special case (no treeline anchor —
    colour must come from accents and coloured shade). No runtime
    values changed in this piece.
    **Piece 2 done (2026-08-05, run 69): the cast-shadow rotation now
    restores its chroma.** One variable, per the house law: the
    CAST_SHADOW_HUE rotation's own claim ("chroma all the way along")
    was measured false — an equal-luminance mix toward a near-
    complement crosses grey, which is why shadowed land kept 34-49%
    of its saturation and read as the panel's banding. The rotation
    now expands the mixed hue's deviation from neutral back toward
    the fragment's own chroma magnitude, capped
    (CAST_SHADOW_CHROMA_CAP 2.2) so an opposed hue (warm road) stays
    quiet slate instead of garish blue, and luminance is
    re-normalised so the value gate holds exactly. Measured:
    S-kept dawn 43→50%, noon 49→66% (script target ≥50% MET),
    golden 34→40% (least-weighted hour by design). Frames: dawn's
    stripes carry plum/deep-green instead of grey-mauve; noon's bard
    shadow is a clean saturated blue; golden's grass shadows keep
    their teal (the panel's protected read) while its road stripes
    now carry warm violet — bolder, flagged for wave 8 to judge.
    frame-quality all poses PASS on the pinned road (noon 3.45,
    noon-village 1.93, hue spreads healthy). 1160 tests green,
    build green. Remaining 166 work if wave 8 asks: the skylight
    ambient saturation lever and per-biome noon accents were NOT
    touched this piece.
    **Piece 3 done (2026-08-05, run 85): the horizon stops
    dissolving.** Three waves running (8, 9, 10) read the day
    frames' distance as milky — wave 10's value lens: "distant
    terrain bleached to sky value so the horizon dissolves".
    Ablated in order before touching anything: tree-material
    fogScale 0.85 moved the measured far band 0.3 luminance levels
    (the band is not tree pixels), the noon/afternoon fog keys'
    value −5% moved it 1 (not fogged geometry either) — the milky
    band is the SKY DOME'S OWN painted ranges. The enacting change
    is dome-local: ridgeTint values 0.79/0.64 → 0.62/0.48, which
    moved the painted range 12.5 levels below its old value on the
    same-day frame while the sky above it stayed put. The horizon
    and fog keys are untouched (their do-not-darken history holds);
    the band-order argument survives by construction (the ridge is
    still the sky's own base × value, darker than air, lighter than
    real geometry). Frames read: 10-tablet's horizon is land meeting
    air; dawn's ridges stay gentle behind the mist. frame-quality
    ALL POSES PASS. NOTE for comparability: the UTC day rolled
    mid-run, so measurements were re-baselined on the new road —
    postcard A/B pairs must always be same-day. Remaining 166:
    per-biome noon accents + skylight ambient saturation (the
    "unmodulated khaki road" halves of wave 10's noon verdict).
    **Piece 5 done (2026-08-07, run 112): the flowers become drifts —
    the village-noon accent voice.** The script's village-noon section
    ("colour must come from its accents — it has no treeline to lean
    on") measured against the noon-village frame: both accent hues
    were on screen and INAUDIBLE — a 3-flower clump with 6 cm petals
    is a speck at postcard distance. Two calibrated moves of the one
    lever (the flower's voice), each shot separately: clump 3 → 7
    over 0.8 m (the grass entry's own "patches over specks"
    redistribution — a patch of terracotta or periwinkle instead of
    confetti) read as real drifts but left the frame-level voice
    flat; density 0.07 → 0.12/m² (×2.4 village multiplier, so the
    raise lands in the biome that needs it while forest stays at
    0.042 effective) peppers the meadow with coherent drifts — the
    wildflower-pasture read. INSTRUMENT FINDING, recorded in the
    script's changelog: frame-quality's hueSpread is blind to this
    lever (2.63/0.401 → 2.63/0.401 — flowers are too few pixels for
    a percentile spread), so the gauges gate regressions only and
    the panel judges the win: re-shot noon-village + 02/08 at wave
    16. All poses PASS, 02-morning unharmed by eye, 1235 tests,
    build green. Remaining 166: skylight ambient saturation;
    village noon's built accents (roofs/painted doors) belong to
    the props queue, not scatter.
    **Piece 4 done (2026-08-06, run 87): the road changes colour
    along its length.** Wave 10's loudest colour fault by area —
    "the largest area of every frame is one unmodulated hue", the
    khaki road at 50-60% of the day frames — against the reference's
    dirt path running "rust into ochre into sienna within one
    stretch". The road's base was a single flat `palette.road`
    swatch from first metre to last while the meadow has carried a
    ~170 m drift since the tone-field work. Same mechanism, road's
    turn: two slow sines of s (~200 m and ~80 m, several mesh rows
    per cycle so interpolation cannot kink; two independent
    zero-corner drifts per meadowAt's crease lesson) drift the
    track's base between the palette's own silt (`bank`, rust end,
    ×0.30) and sun-baked pale (`grassDry`, ×0.20 — held short so
    the road never meets the meadow at equal value). Shoulder
    inherits through trackAt; ruts/crown unchanged on top. Frames:
    03 and 08's roads read as travelled earth in stretches. All
    gauges PASS (noon 3.81, village 2.76), 1209 tests. Remaining
    166: per-biome noon accents proper (flowers/terracotta/water at
    full voice) + skylight ambient saturation.
    **Piece 6 (audit only, 2026-09-15, run 182): re-measured the
    "skylight ambient saturation" remainder pieces 3/4/5 all carried
    forward and none closed — the same drift-miss shape
    art-quality.md's findings entry already names for task 179 (a
    thread dropped because nothing in STATE.md's "open threads" list
    was carrying it), just not yet caught by a consolidation pass.
    Re-ran `tools/shadowcast.mjs` (built later, task 183, the closest
    standing instrument) against its three pinned poses: 01-dawn-road
    sLit 0.44/sShadow 0.34 (77% kept), 03-noon-forest sLit 0.51/
    sShadow 0.49 (96% kept), 09-phone-landscape (golden, t 0.82) sLit
    0.67/sShadow 0.28 (42% kept). The noon target this section states
    (shadowed land keeps ≥50% of lit saturation) is MET with margin —
    96% comfortably clears it, well past piece 2's own 66% figure,
    most likely inherited from unrelated later work (task 143's road
    tone-field, task 169's terrain pass) rather than anything piece 2
    itself under-delivered.
    **The hue-rotation half is not a valid re-test and should not be
    read as a miss.** shadowcast reports a raw circular hLit/hShadow
    delta over every cast-shadow pixel regardless of caster (noon:
    52% of its shadow pixels are the bard's own contact shadow, not
    land) — a different quantity from whatever one-off, since-deleted
    script (`tools/_*.mjs`, per tools/README.md's own convention)
    piece 2 used to claim its S-kept numbers. No standing instrument
    in this repo currently measures task 166's original "≤~60° cool
    rotation" claim the way it was specified. Recorded as an
    instrument gap, not a regression — the same discipline task 189's
    daily-seed and task 190's per-quadrant mismatches were held to.
    **The skylight-ambient-saturation lever itself remains genuinely
    untried** — piece 2 shipped `CAST_SHADOW_HUE`/
    `CAST_SHADOW_CHROMA_CAP` instead (`src/three/painterly.ts:1766-1781`),
    which rotates and chroma-restores a cast shadow's hue specifically
    and was the whole piece-2 fix. The `skyLight` term the script
    names (`mix(uGroundBounce, uSkyColor, skyFacing) * AMBIENT_STRENGTH`,
    `src/three/painterly.ts:1604`) feeds the general shade side —
    every non-cast, form-shaded fragment via the `scatter`/`castGain`
    additive term at line 1749, not only cast shadows — and its own
    saturation has never been touched by any piece. No instrument
    measures that general shade-side saturation today (shadowcast is
    cast-shadow-only by construction); `figground.mjs` measures
    figure-vs-surround, not lit-vs-shade. Building one, then tuning a
    luma-preserving chroma boost on `skyLight` scaled by `sunAmount`
    (so it stays out of the CARRYING hours the same way `LOW_SUN_SCATTER`
    already inverts on `lowSun`) is real, separately-sized shader work
    on a term four other lighting calculations (`ambient`,
    `castGainCeiling`'s denominator, the `MODEL_SPLIT` cool key) all
    read from — not a one-line tweak, and not something to guess at
    without a way to measure it first.
    **166's own noon-shadow target is closed** (the saturation floor
    it actually states is met and has been since piece 2); the
    skylight-ambient-saturation lever is re-filed as its own open item
    below rather than as an unclosed remainder of 166, specifically so
    it survives the next few consolidation passes' "open threads"
    check instead of quietly dropping a sixth time. `npm test`/
    `npm run build`/`verify-all quick` unchanged — no runtime code
    touched, audit and re-measurement only.
167. **No framing without an anchor.** A composition rule the rig
    enforces: every camera mood guarantees a near-field anchor silhouette
    (telegraph props, landmarks, canopy mass), Monument Valley's
    screen-first lesson. Headlessly testable. (CameraRig + WorldStreamer
    placement bias; merges with task 145.)
    **First piece done (2026-08-05, run 82): the wayside cadence is now
    a rule.** Task 180's sentinel system leaked three ways — 15% of
    chunks rolled no sentinel, an exclusion collision (river, landmark,
    stop dressing) silently deleted the tree, and a uniform draw let
    gaps cluster — which is wave 9's "four unused edges on 8 frames"
    stated as arithmetic. Placement now lives in the pure exported
    `waysideSentinelSites` (the `stopDressingSites` pattern): every
    chunk holds at least one sentinel in its central band, so two
    consecutive sentinels are never more than 96 m apart on any road
    (pinned by test across 24 seeds); static exclusions REDRAW the site
    (12 bounded tries, the late tries alternating verges so a river
    owning one side cannot starve the slot) instead of deleting it;
    each slot draws from its own subseeded stream so a crowded slot
    cannot reshuffle its neighbour, and no other chunk's trees can
    move. The camp clearing is the one dynamic exclusion and still
    drops the tree at build time — a dusk rebuild must never move one.
    Deliberately NOT guaranteed: an anchor in frame at every instant
    (that is an avenue, and the sides alternate precisely so the road
    is not a hedge); the dial, if wave 10 still reads empty edges, is
    SENTINEL_BAND, not more trees. Frames read: 10-tablet (the one
    anchorless frame left) gains a corner-cropped canopy and a near
    broadleaf; 08-phone a top-edge-cropped sentinel; busk/campfire
    scenes untouched, road clear. frame-quality all poses PASS (noon
    3.86 stops). 1209 tests (+9). Remaining 167: a projection-level
    per-mood anchor audit only if wave 10 asks for it.
168. ~~**The finishing pass.**~~ Render to target at ~0.8 scale + a
    CODE-GENERATED 3D-LUT grade (Data3DTexture built at boot — no image
    asset, no constraint exception). A Short Hike's unifier translated
    to painterly: forgives close-range crudeness, can be net-cheaper on
    phones (fewer shaded fragments). Measure fps both ways on the
    quality tiers. (App.ts render path + painterly.)
    **Done (2026-08-06, run 95).** `finishing.ts` (FinishingPass) +
    `finishingGrade.ts` (the pure grade + LUT builder, delegated to an
    agent, 12 tests). The pipeline fact that shaped it: three r180
    applies NO tone mapping and NO sRGB encode when rendering into a
    render target (WebGLPrograms gates both on `currentRenderTarget ===
    null`), so the offscreen target must be HALF FLOAT (linear light
    overshoots 1.0; bytes would clip every highlight) and the composite
    owns the whole display transform — ACES + sRGB via three's own
    chunks, then the LUT in display space, where LUTs belong. Scene
    renders at 0.8 scale (samples 4, matching the old canvas MSAA; 0 on
    'low'), composited by one fullscreen triangle; devices without
    renderable half float fall back to the exact pre-168 path. The
    grade: gentle per-channel S-curve (CONTRAST 0.14), vibrance
    protecting saturated colours (0.18), split-tone cool shadows / warm
    highlights (SPLIT 0.035, zeroed at the endpoints so black stays
    black). KNOWING CONSEQUENCE: transparency now blends in linear
    light (tone mapping moved after blending) — the references' own
    compositing; frames read: noon road ochre and shadow blues gain
    conviction, dawn clouds warm, campfire pool richer, paper veil NOT
    re-brightened. frame-quality ALL POSES PASS (noon 3.73 stops, up).
    Pressed postcard routes through App.renderFrame so the capture
    matches the screen. MEASURED both ways: real-GPU desktop 100.1 vs
    100.4 fps at DPR 1 (free), 100.3 vs 98.5 at DPR 2 (the 0.64×
    fragment saving already pays for the composite); phone-tier numbers
    remain the standing real-hardware item (127). HARNESS LESSON:
    SwiftShader "timings" of this pass were pure sync artifacts —
    gl.finish() does not serialize the remote GL command stream, and
    forcing completion via readPixels showed the direct path costing
    3.5 s/frame, so no SwiftShader ratio of RT-vs-canvas cost is ever
    actionable. 1221 tests (+12), build green.
169. ~~**Terrain as the hero surface.**~~ Journey's lesson restated for this
    game: broad PLANNED shadow masses (task 144's remake), winner-take-
    all ground-material edges (adamgryu's splat trick — kills the soft
    road edge, task 143), clustered ground-cover patches inheriting
    ground colour with distance fade (task 149's fix, with LESS
    overdraw). One coherent pass, three existing tasks folded in.
    **Done (2026-09-01, run 139) — all three folded tasks now resolved.**
    143 shipped (run 137, the road's soft edge). 144's shader-knob family
    was exhausted (run 84) and its figure-shadow half shipped long ago
    (task 179); only its terrain self-shadow half stays parked, which this
    task never claimed to cover. 149's one remaining sliver (07's night
    spikes / the dark-meadow wavy read) closed this run — see its own
    done-note: the ground-cover-colour hypothesis is REFUTED, not merely
    unconfirmed, for a positive, measured reason (a harness pose bug puts
    zero grass/fern in the pinned frame at all; where grass/fern IS in
    view, its colour shows no real spatial banding beyond ordinary
    variance). Nothing left blocking this task's closure; docs-only, no
    code changed here.
170. ~~**Bake vertex AO at generation time**~~ on props and the bard — the
    strongest "crafted" signal at close range; precomputed into vertex
    colours, no UVs, feeds the existing lighting model. (geometry.ts
    builders + actors.)
    **Done (2026-08-05, overnight session; implemented by a delegated
    agent, verified in the main loop).** `bakeVertexAO` in geometry.ts:
    cosine-weighted hemisphere rays (16/vertex) against the mesh's OWN
    triangles via hand-rolled Möller-Trumbore (two-sided — backface
    culling would miss exactly the inside corners this exists for),
    distance-attenuated, multiplied into the existing `color`
    attribute with a hard floor (`AO_FLOOR` 0.55 — a painterly hint,
    never a render), deterministic by construction (one mulberry32
    stream, drawn unconditionally so stream position cannot depend on
    geometry content), with a 6000-vertex budget guard and two
    per-vertex prefilters (AABB distance + tangent-plane reject,
    3-5× faster). Wired into all 11 prop builders behind
    `cachedGeometry` (whole set ≈15 ms once; broadleaf worst at
    ~7 ms); the bard gets a figure bake on exactly hat/cloak/
    instrument-body (his other parts are closed convex hulls — AO 1.0
    by construction, so their shared material was left alone).
    Measured means: canopy undersides 0.85-0.94, cairn/shrub crevices
    floor ~0.56, bard hat min 0.70. Five property tests (determinism,
    only-darkens-to-floor, flat = unshaded, inside corner darker,
    budget guard) — plus a recorded engraving fact: an EXACT knife-
    edge crevice bakes to zero occlusion (rays hit at t=0 in the
    occluder's plane); real interpenetrating geometry is unaffected.
    Frames read: shrub masses and lute body gain soft crevice
    gradation, nothing reads as dirt. 1149 tests green (+5), build
    873.34 kB. The dial if a critique ever calls canopies dirty:
    broadleaf/willow maxDist.
187. ~~**Fix `postcard.mjs`'s resting-pose `s` mismatch.**~~ Done
    (2026-09-01, run 140). Run 139's ground-cover-probe.mjs finding named
    this as a genuine tooling bug and deliberately deferred it to its own
    run rather than fixing it as a side effect: `postcard.mjs`'s pinned
    `07-night-campfire` shot posed at a hardcoded `s: 1400`, but
    `RoadStage.makeCamp` (the resting-phase handler) ignores whatever `s`
    a pose asks for and always builds the camp at `road.stops[stops.length
    - 1]` — the road's real last stop, which moves every UTC day since the
    road is seeded from the day. Once the two diverged far enough, the
    camera posed at the stale `s` while `WorldStreamer`'s grass/fern LOD
    window (which follows `journey.s`, the value the pose call DID set)
    streamed nothing in — a resting frame with zero ground cover anywhere
    on screen, not a rendering fault but a harness pose bug. Fixed by
    querying `road.stops` at runtime, once per postcard run, before the
    shot loop, and overwriting the resting shot's `s` with the road's true
    last stop — the same pattern `ground-cover-probe.mjs` already used to
    build its own corrected-pose measurement. The SHOTS entry's literal
    `s: 1400` is now an unused placeholder (commented as such); the pose's
    *intent* (resting, day 0.95, at the camp) stays pinned, only the
    number that can't hold a fixed value does not. `frame-quality.mjs` has
    its own separate `night` pose at `s: 1400` but never sets `phase:
    'resting'`, so `makeCamp` never fires for it — checked, and it does
    not share this bug, so it was left untouched. Verified live, not just
    read: re-shot `07-night-campfire` against the running preview server
    and it now shows blade geometry and a stippled ground texture around
    the fire (screenshot compared against run 139's "featureless flat
    terrain" description of the old, mis-posed frame) — the fix does what
    the diagnosis predicted. Docs/tool-only: no game `src/` file touched,
    1249 tests and the build unchanged and green, `shader-check` PASS
    (quick verify-all; `frame-quality` is the slow half and wasn't run,
    since nothing it measures was touched). Next: the scatter lower-left
    design question (run 136), the app.renderer/finishing.render
    discrepancy still standing in the OTHER pixel tools (land-histogram/
    frame-quality/figground/figground-partition/shader-check — flagged in
    runs 138 and 139, still unfixed), the hue-free distance wall, or
    wave 20 (now clearly overdue — four visual-change tasks have landed
    since wave 19 with none of this run's own tool-only work counting
    toward that tally).
188. ~~**Fix the `app.renderer.render()` vs `app.renderFrame()` discrepancy
    across every remaining pixel-reading tool.**~~ Done (2026-09-01,
    run 141). Runs 138 and 139 found and flagged, but deliberately did not
    chase, the same bug in the harness's own measurement tools: several of
    them call the bare `renderer.render(scene, camera)` and read the
    result straight back with `gl.readPixels`, which skips `App.renderFrame`
    (task 168's finishing pass — the offscreen half-float render + 3D-LUT
    composite that is the LAST thing that happens to a frame a player
    actually sees). A tool built this way samples a pre-grade, pre-tonemap
    buffer and reports numbers about a frame nobody ever looks at.
    `ground-cover-probe.mjs` (run 139) already carried the fix for itself;
    this run applied the identical one-line swap
    (`app.renderer.render(stage.scene, stage.camera)` →
    `app.renderFrame(stage.scene, stage.camera)`) to every other tool still
    carrying the bug: `postcard.mjs`, `frame-quality.mjs`,
    `land-histogram.mjs` (both its measurement render and its post-`finally`
    restore render), `figground.mjs`, `figground-partition.mjs`,
    `shader-check.mjs` and `shadowcast.mjs`. `FinishingPass.render` (
    `src/three/finishing.ts`) was read first to confirm the swap is safe:
    it is a pure, stateless per-call composite (scene → offscreen half-float
    target at `RENDER_SCALE` 0.8 → LUT-graded to the full-resolution canvas),
    so repeated calls behave exactly like repeated `renderer.render()` calls
    for a tool's purposes, just through the pipeline a player's screen
    actually runs. Found one more bug while in these files: `figground.mjs`
    and `figground-partition.mjs` both imported their shared browser helper
    via a hardcoded Windows path (`file:///G:/WanderingBardGame/tools/
    browser.mjs`, apparently left over from whatever machine first wrote
    them) instead of the relative `./browser.mjs` import every other tool in
    the directory uses — both scripts were unconditionally broken (a
    `MODULE_NOT_FOUND` crash) outside that one machine, not just carrying
    stale pixel data. Fixed the import in both. Verified live, not just
    reasoned about: ran `shader-check` (part of `verify-all quick`) and
    `frame-quality` (the slow half, run in full since this task touched it
    directly) against the running preview server — both PASS, `frame-quality`'s
    seven-pose gauge table reads in the same range prior runs recorded
    (night gauge 6.39, in line with run 116's 6.47 baseline and the small
    run-to-run drift STATE.md already documents); also ran `land-histogram`,
    `postcard` (all eight shots, including the `07-night-campfire` pose task
    187 fixed last run), and `figground`/`figground-partition` (which could
    not run AT ALL before this run's import fix) end to end, all completing
    without error. `shadowcast.mjs` was launched against the live preview
    server too; it is the slowest tool in the directory (many caster-family
    render passes per shot), and its first shot produced a real, sane
    result (33.1% shadow share, trees owning 66.9% of it, plausible
    photometrics) before this run moved on rather than waiting out its
    other two shots — its one touched line (the `capture()` closure) is
    mechanically identical to the swap verified working in every other
    tool, and the live first-shot result confirms it. `tools/README.md`'s discrepancy note (in the
    `ground-cover-probe.mjs` section) updated to record that the older
    tools are fixed rather than still flagged. Docs/tool-only: no game
    `src/` file touched, 1249 tests and the build unchanged and green
    (902 KB, unchanged). Next: the scatter lower-left design question (run
    136), the hue-free distance wall, or wave 20 (now five visual-change
    tasks past wave 19, since neither this run's nor run 140's tool-only
    work count toward that tally).
189. **Size the "hue-free distance wall" lead** (wave 19's colour-lens fault,
    STATE.md's run-131 handoff — "distance fade resolves to a single
    hue-free wall" across 10 of 13 frames), the way run 139's
    ground-cover-probe sized task 149: build the instrument, measure, don't
    tune blind.
    **Piece 1 done (2026-09-02, run 142) — a real tooling bug found and
    fixed first, then a first, inconclusive measurement of the actual
    question.** Building `tools/fog-hue-band.mjs` (a new per-distance-band
    hue probe — no existing tool separates near/far *hue*, only near/far
    *value* or whole-frame hue) surfaced that `land-histogram.mjs`'s sky
    mask has been silently broken since task 168 (run 95): it classifies
    background by comparing pixels to hardcoded pure magenta (0xff00ff),
    an assumption from before the finishing pass's ACES tonemap + LUT grade
    existed. That grade moves pure magenta clear to roughly (253, 40, 240)
    — outside every tolerance the file used — so `isSentinel` matched
    almost nothing and every run of the tool since has measured land AND
    sky together while its own `landShare` column read ~100% on poses that
    are visibly half sky, unnoticed until this run looked at that column.
    Same family as the run 138/141 `renderer.render()`/`renderFrame()`
    bug: a pixel tool built one assumption behind a pipeline change. Fixed
    in both `land-histogram.mjs` and the new tool by calibrating live
    (hide the whole scene, render once, read back whatever colour is left)
    instead of hardcoding a target — deterministic for a fixed clear
    colour and grade, so one extra render pays for the whole measurement.
    Re-measured land-only stats moved materially (`03-noon`'s land p50
    158→174, landShare 100%→78%), so any land-only number read from this
    tool between run 95 and this fix should be treated as whole-frame, not
    land-only. With masking corrected, `fog-hue-band.mjs`'s first real
    reading does **not** cleanly confirm "everything converges on the
    fog's hue": `04-golden-vista` shows real convergence (far-band hue 28°
    against a live fog hue of 20°, with *higher* saturation than nearer
    bands) but golden hour is a CARRYING hour by the colour script's own
    ruling — off-limits to tune. The two enacting hours (`02-morning`,
    `03-noon`) instead show far-band hue SPREAD rising above their near
    band (0.458 vs 0.276; 0.331 vs 0.038) with only a modest saturation
    drop — a milkier, less confident distance, not a literal one-hue wall.
    Deliberately not chased into a shader change this run: the metric is
    new and unvalidated against an actual blind panel (wave 20 is
    network-blocked this session — CONNECT to `ashorthike.com` and
    `store.steampowered.com` both get a 403 from this environment's proxy
    policy; logged under Blocked on human in STATE.md), and pulling
    FOG_HUE_LEAD/FOG_CHROMA/the fogAmount cap on one unvalidated reading
    would be exactly the "blind tune" this task's own framing (and the
    scatter lower-left question's precedent) warns against. `npm test`
    1249 green (unchanged), `npm run build` green (902 KB, unchanged),
    `verify-all quick` (`shader-check`) PASS. See `tools/README.md`'s new
    sections for both the bug and the tool. Next: re-read
    `fog-hue-band.mjs`'s numbers against a wider pose set or a real panel
    once the network block lifts, before deciding whether this is a real
    lever or a dead end; the scatter lower-left design question (run 136);
    or wave 20 once un-blocked.

    **Piece 2 done (2026-09-02, run 143) — widened the pose set to 5 and
    found a sharper, falsifiable hypothesis than "enacting vs carrying
    hours": the far-band spread rise tracks `landKey.ts`'s pull amount,
    not the hour.** `fog-hue-band.mjs` now also reports each pose's
    `sunHeight` and the exact `landKeyAmount` (`landKey.ts`'s own formula,
    duplicated into the page-evaluated function with a comment pointing
    back — it can't import the module, see the file's existing note on
    why). Two poses reused from `postcard.mjs`'s already-vetted set were
    added specifically to separate the two candidate explanations:
    `11-morning-vista` (day 0.35, a different biome/vista than 02, sun
    height 0.267 — below `LAND_KEY_RISE_START` 0.3, so a second
    **zero-pull** control alongside golden) and `10-tablet-afternoon`
    (day 0.7, sun height 0.445 — a partial-pull regime past noon that
    nothing here had tested, distinct from morning's partial pull on the
    way up). Result, landKeyAmount vs (far hueSpread − near hueSpread):
    `04-golden-vista` 0 → −0.063 (far cleaner than near), `11-morning-
    vista` 0 → −0.060 (far cleaner than near, same direction, different
    hour and biome), `02-morning` 0.034 → +0.182, `10-tablet-afternoon`
    0.217 → +0.193, `03-noon` 0.35 → +0.297. Every zero-pull pose has far
    ≤ near; every nonzero-pull pose has far substantially > near, and the
    two afternoon/noon partial-to-full-pull poses land close together
    despite one being on the falling side of the sun's arc — a pattern
    "enacting vs carrying hour" alone doesn't predict (afternoon's sun is
    lower than noon's, but its landKeyAmount and its spread-rise both sit
    near noon's). The likely mechanism, not yet tested: `landKey.ts`'s
    pull only rotates chroma within 90° of the biome key, leaving anything
    outside that cone (the road, rock, a dissenter) untouched by
    construction — which turns one loose cluster into two tighter ones (a
    majority pulled toward the key, a minority left alone), and the
    circular hueSpread formula (1 − resultant length) reads that as MORE
    spread than the original single loose cluster, not less, because it
    scores overall variance rather than modality. Still not chased into a
    shader change — this is a mechanism hypothesis inferred from the
    correlation, not itself measured, and confirming it means comparing
    the same poses with the land-key pass forced off, which is next
    piece's work rather than this one's. `npm test` 1249 green
    (unchanged), `npm run build` green (902 KB, unchanged), `verify-all
    quick` (`shader-check`) PASS. Next: a piece 3 that toggles
    `landKeyAmount` to 0 (a temporary in-page override, no shader edit)
    on the three nonzero poses and re-measures — if the far/near gap
    collapses with the key off, that confirms the mechanism and turns
    this from a correlation into a real lever description ready for a
    validated (panel or wave-20) tune; if it doesn't collapse, the
    hypothesis above is wrong and the search moves elsewhere.

    **Piece 3 done (2026-09-02, run 144) — the toggle test, and it
    refutes piece 2's mechanism.** `fog-hue-band.mjs` now takes an
    optional `forcedLandKeyAmount` per render (an in-page override of
    `app.globals.uLandKeyAmount.value`, restored after — no shader edit,
    since every material already shares that one uniform object via
    `painterly.ts`'s `bindGlobals`) and applies it automatically to the
    three nonzero-pull poses, re-measuring right after the natural
    reading on the same page. If piece 2's "two tighter clusters read as
    more spread" mechanism were real, forcing the key to 0 should
    **collapse** the far/near gap toward the zero-pull controls'
    negative gaps (golden −0.066, morning-vista −0.067). It does the
    opposite on every pose: `02-morning` gap 0.243 → 0.301 (key off is
    24% *bigger*), `03-noon` 0.294 → 0.298 (flat, within this metric's
    noise), `10-tablet-afternoon` 0.194 → 0.464 (more than doubles with
    the key off). Looking at which band moves: the NEAR band barely
    changes with the key toggled either way (±0.01–0.02 across all
    three poses) while the FAR band jumps up substantially every time it
    is turned off (e.g. afternoon's far hueSpread 0.215 → 0.489, far
    meanSat 0.278 → 0.192) — the reverse of "the key is manufacturing
    far-band spread that isn't really there": if anything the key is
    mildly *damping* far-band spread relative to what it would otherwise
    be, just less effectively than it damps the near band. Piece 2's
    mechanism hypothesis is falsified; the landKeyAmount correlation it
    found was real but not causal — whatever actually drives the
    far-band spread rise on enacting hours is still open, and sun
    height/hour is back on the table as a candidate now that the land-key
    explanation is ruled out (not confirmed either — piece 1's original
    "enacting vs carrying" framing was itself only a two-point pattern).
    Deliberately not chased further this run: three toggles is enough to
    kill a specific causal claim, not enough to build a replacement one,
    and the panel/wave-20 validation this whole task has been waiting on
    is still network-blocked (see Blocked on human in STATE.md). `npm
    test` 1249 green (unchanged), `npm run build` green (902 KB,
    unchanged), `verify-all quick` (`shader-check`) PASS. See
    `tools/README.md`'s `fog-hue-band.mjs` section for the full table.
    Next: now that the land-key mechanism is ruled out, look for what the
    far band's rendering actually shares across the three risen poses
    versus the two flat ones — camera distance to the horizon, object mix
    at the far row band (sky bleed vs a specific prop), or the fog
    uniforms themselves — before proposing another mechanism; the scatter
    lower-left design question (run 136, still open) or wave 20 once
    network-unblocked remain the other two threads.

    **Piece 4 done (2026-09-09, run 164) — the camera-mood lead piece 3
    named is refuted too, and a real methodology gap surfaced along the
    way.** `CameraRig`'s own `FRAMINGS` table shows `vista` pulling back to
    7.5 m/3.5 m (horizon at 0.25 of frame) against `walking`'s 4.0 m/1.85 m
    (horizon at 0.32) — and every pose piece 1-3 called "risen" happened to
    be shot `walking`, every "flat" one `vista`. That confound was never
    controlled for. `RoadStage.pose`'s `mood` option sets `CameraRig`'s mood
    independently of `phase`, so `fog-hue-band.mjs` now renders each pose a
    second time on the same page — same `s`/`dayFraction`/world, camera mood
    forced to the one it was NOT naturally shot in (`ALT_MOOD`) — and prints
    a same-scene gap-by-mood table. Result: mood moves the gap (it is not
    inert — `03-noon` 0.02→-0.153, `10-tablet-afternoon` 0.242→-0.184, both
    flip sign) but does not drive it: `04-golden-vista` stays deeply
    negative in both moods (-0.555 natural, -0.834 forced-walking) and
    `11-morning-vista` stays strongly positive in both (0.675 natural,
    0.822 forced-vista) — forcing the "flat" pose into a "risen" mood does
    not make it rise, and vice versa. `02-morning`'s gap barely moves at
    all (0.381→0.373). Three single-variable mechanisms are now ruled out
    (landKeyAmount piece 3, sun height/enacting-hour never more than a
    2-point pattern, camera mood this piece) without landing a replacement;
    what is left standing from piece 3's own list is "object mix at the far
    row band" — a specific landmark or biome feature sitting in that band
    on some poses and not others — which piece 4 did not test.
    A second finding, arguably the more load-bearing one: `road.ts` builds
    the whole road from `dailySeed()`/`dayKey()` (`src/core/rng.ts`) — a
    real-calendar-date seed — so the SAME `s`/`dayFraction` pose is a
    DIFFERENT generated world on a different real day. `11-morning-vista`
    read -0.060 on 2026-09-02 (piece 2) and +0.675 today, 2026-09-09 — not
    a contradiction in the game, a different road under the same pose
    coordinates. Confirmed by eye: a screenshot at this pose (ad-hoc,
    deleted after) shows a pale, heavily hazed background treeline at the
    top of the land pixels, present in both camera moods, plausibly enough
    hue variance on its own to swing the far band's spread either way
    depending on exactly what got seeded there. Every comparison this
    piece made was same-session (same real day, same seed), so its own
    conclusions above hold; but it means no future piece of this
    investigation may compare an absolute gap value against a number
    recorded in an earlier piece's run unless both ran the same real day —
    only same-session deltas (forced-zero, forced-mood) are safe, which is
    the shape every piece so far has actually used, this one included. Not
    chased further this run — a fourth ruled-out mechanism plus a
    methodology finding is enough for one piece. `npm test` 1356 green
    (unchanged), `npm run build` green (930.29 KB, unchanged), `verify-all
    quick` (`shader-check`) PASS. No new runtime dependency (Playwright run via
    `PLAYWRIGHT_PATH` against the pre-installed copy, per `tools/README.md`
    — never a project dependency). Next:
    "object mix at the far row band" is the one candidate from piece 3's
    list not yet tried — probably needs per-object-type masking rather
    than a row-position split, which is a bigger build than a toggle; the
    scatter lower-left design question (run 136, still open) and wave 20
    once network-unblocked remain the other two threads; consolidation
    (163 was 6 runs past 157) is also due around now.

    **Piece 5 done (2026-09-10, run 166) — the object-mix lead, tested by
    ablation; no single category collapses it, and a second, sharper
    instance of piece 4's daily-seed problem surfaced along the way.**
    `tools/far-band-objects.mjs` extends fog-hue-band.mjs's own far-band
    hueSpread measurement with the toggle piece 3 established as the
    house method: hide one whole object category at a time
    (`.visible = false` on every scene object whose name matches, same
    session, same page, restored after) and re-measure, rather than
    inferring a cause from a screenshot. Three categories, drawn straight
    from the name families `WorldStreamer.ts` actually writes: scatter
    (scatter-probe.mjs's own regex — grass/fern/flower/reed/shrub/log/
    rock/roadgrass/roadstone/puddle), trees (`tree-*`), landmarks
    (`landmark-*` + `stop-*`). Terrain itself is not a togglable category
    — hiding the ground would leave nothing to sample — so it is the
    implicit baseline every ablation is read against.
    First surprise, before the object question at all: this run's natural
    (nothing hidden) far-near gap does **not** reproduce piece 1-4's
    risen/flat classification. `02-morning` — RISEN on every prior day
    this investigation ran — read gap **−0.231** today (i.e. flat/
    negative); `11-morning-vista` — the second FLAT/zero-pull control —
    read **+0.127** (i.e. risen). Only `03-noon` (+0.147) and
    `10-tablet-afternoon` (+0.408) rose as labelled; `04-golden-vista`
    stayed flat (−0.155) as labelled. This is piece 4's `dailySeed()`
    finding landing a second time, sharper: it is not just that an
    *absolute number* moves day to day (piece 4's finding), the
    *classification itself* — which poses count as "risen" at all — can
    flip on a different real day, for a pose/coordinate pair nothing
    about this session changed. The four-pose RISEN/flat table this whole
    task has carried since piece 1 is therefore not a fixed fact about
    these `s`/`dayFraction` coordinates; it is a same-day reading that
    must be re-taken each session, not assumed from the label. Filed as a
    second finding in `art-quality.md` (below) alongside piece 4's.
    With that caveat in hand, the ablation itself, read across all five
    poses rather than only the labelled-rising two (the reclassification
    above means "rising" is itself now a per-session fact): no category
    shows one consistent direction. Landmarks produce the single largest
    effect anywhere — hiding `landmark-*`/`stop-*` (12 objects) on
    `10-tablet-afternoon` collapses its gap 0.409 → 0.037, a 91% fall,
    the closest thing to a smoking gun this investigation has produced
    across five pieces — but the same category is inert on `03-noon`
    (13 objects hidden, gap 0.144 → 0.154, −7%) and on both flat controls
    (04: 10 objects, −155 → −0.155 unchanged; 11: 11 objects, 0.127 →
    0.129 unchanged). Trees produce large effects too, but in OPPOSITE
    directions depending on the pose: hiding them COLLAPSES the gap
    toward zero on `10-tablet-afternoon` (0.409 → 0.292, 29%) and both
    flat controls (04: −0.157 → −0.056, 64%; 11: 0.127 → 0.060, 53%) but
    more than DOUBLES it on `03-noon` (0.144 → 0.331, −130%) — the exact
    opposite of a damping story on that one pose. Scatter's effects are
    smaller throughout and not consistently signed either (biggest
    single move: `10-tablet-afternoon` 47% collapse; `03-noon` actually
    grows slightly, −19%). And on `02-morning` — today's reclassified
    "actually flat" pose, natural gap −0.234 — every single category,
    hidden separately, flips the sign to a small positive number (scatter
    +0.117 region... landmarks and trees both land near +0.117), with no
    agreement on how far. Reading: the far-band gap is not reducible to
    any one object category's presence. Camp dressing (landmarks/stop
    props) can produce a large local effect when a camp happens to sit in
    the far band of that specific pose (`10-tablet-afternoon`), which is
    a placement-coincidence explanation, not a systemic one — it does not
    fire for `03-noon`, which has no camp in view at that `s`, and trees
    do not even agree with themselves on direction pose to pose. Four
    candidate single-variable mechanisms are now tested and none holds up
    as a general explanation (landKeyAmount, camera mood, and now object
    category); what's left standing is that the far band's rendering is
    some combination of fog uniforms, the sky-dome ridge values (task 166
    piece 3's own lever), and ordinary per-day world variance the seed
    already introduces — none of which a same-session toggle can isolate
    the way this task's earlier pieces isolated their candidates, because
    they aren't independently togglable the way an object category or a
    uniform value is. Not chased further this run — five pieces without
    a replacement mechanism is a natural stop for this specific
    investigation, not a reason to force a sixth. `npm test` 1356 green
    (unchanged — tools/ only), `npm run build` green (930.29 KB,
    unchanged), `verify-all quick` (`shader-check`) PASS. No new runtime
    dependency (Playwright run via `PLAYWRIGHT_PATH` against the
    pre-installed copy, per `tools/README.md`). Next: this task is
    parked, not closed — the scatter lower-left design question (run
    136, still open) and wave 20 once network-unblocked are the other two
    standing threads; consolidation (165 was the last one) is not yet due
    (166 is 1 run past 165, next due around 175).

190. ~~**The scatter lower-left design question**~~ (idea backlog, run 136's
    `tools/scatter-probe.mjs` finding — a vista frame can show a screen
    quadrant with only thin ground cover, no rock/shrub/log to anchor it,
    because those three kinds have no cross-side placement guarantee at all,
    unlike trees). Promoted off the backlog now that both open threads
    (this and wave 20) have been reassessed post-task-189 and wave 20 is
    still network-blocked (retested this run, still 403 on both hosts).
    **Piece 1 done (2026-09-10, run 167) — the design call, and the pure
    guarantee function it leads to.** The backlog item's own open question —
    "does a guaranteed anchor object read as 'the world was arranged for
    the camera'?" — has a real answer once `waysideSentinelSites`'s own
    section comment is read closely: this file already has a standing rule
    ("stream position must not depend on content") that placement is a pure
    function of road position and seed, never of the camera, and the tree
    guarantee's own doc comment is explicit that it deliberately does NOT
    promise "an anchor in the frame at every instant" — only a per-chunk,
    per-side cadence, because a stronger promise would need to know where
    the camera is looking. A screen-quadrant-conditioned guarantee would be
    a first in this codebase and a real architecture violation, not just a
    style question; a world-space, per-chunk, per-side cadence — the exact
    shape the tree fix already uses — is not, and it targets the actual
    root cause `scatter-probe.mjs` named ("no cross-side balance guarantee
    at all," unlike trees). One sizing correction the backlog note didn't
    know yet: rock/shrub/log's own bands run out to 44-72 m off the
    centreline (`VERGE.rock/shrub/log` + each kind's `spread`), far wider
    than the ~1.4 m-wide band `waysideSentinelSites` pins trees to — a
    naive "guarantee somewhere in the existing band" would still let every
    large form land 40+ m away, nowhere near a near-camera quadrant. So the
    new guarantee gets its own near band, [7, 15] m off the centreline —
    past the sentinel band (starts at 5.9 m, so an anchor never stands
    shoulder-to-shoulder with a tree) and inside all three kinds' own legal
    range at once (rock from 4.1 m, shrub from 5.3 m, log from 6.3 m), so a
    future piece can draw any of the three at a guaranteed site without
    needing a fallback band. `largeFormAnchorSites` (`WorldStreamer.ts`,
    next to `waysideSentinelSites`) is that function: one guaranteed anchor
    per chunk, parity-alternating sides, band-redraw against exclusions,
    same shape and same constants family as the tree guarantee, covered by
    `largeFormAnchors.test.ts` (8 tests, mirroring `waysideSentinels.test.ts`
    test-for-test: every chunk gets one, consecutive anchors never drift past
    the arithmetic bound, the anchor stays in-band, both sides appear across
    a day, exclusions move rather than delete the site, and results are
    deterministic). Deliberately NOT wired into `buildScatter` this piece —
    picking which of rock/shrub/log to draw at each site, and excluding
    ground a sentinel/landmark/dressing/river channel already claims, is
    real integration work and belongs in its own piece, exactly the split
    `waysideSentinelSites` itself went through before `buildScatter`
    consulted it. `npm test` 1364 green (8 new), `npm run build` green
    (930.29 KB, unchanged — the new export is unreferenced so far and
    tree-shakes out), `verify-all quick` (`shader-check`) PASS. Next: piece
    2 wires the guarantee into the live scatter build and re-runs
    `scatter-probe.mjs` to confirm the empty-quadrant rate actually drops;
    wave 20 remains the other standing thread, still network-blocked.
    **Piece 2 done (2026-09-10, run 168) — wired in, and a more honest
    reading of what "confirm the rate drops" can mean than piece 1's own
    text assumed.** `chooseLargeFormAnchor` (new `WorldStreamer` method)
    resolves `largeFormAnchorSites`' one site per chunk once, shared by all
    three `buildScatter(rock|shrub|log, ...)` calls exactly the way
    `landmarks` already is; which of the three stands there is picked by the
    same `weightedPick` the tree canopy uses, weighted by the biome's own
    `density.rock/shrub/log`, so village (`log: 0`) can never draw its
    anchor as a log — matching `buildScatter`'s own zero-density skip for
    that kind, rather than fighting it. The kind choice and the instance's
    own rotation/scale/colour draws share one continued `mulberry32(site.seed)`
    stream (`LargeFormAnchor.look`), per the interface comment piece 1 wrote
    for exactly this. The static exclusions (river, landmark, dressing) are
    already baked into the site by `largeFormAnchorSites`; the one dynamic
    exclusion, the campfire clearing, is checked at draw time, same as the
    tree sentinel. `buildScatter`'s existing `count === 0` early return is
    relaxed to `count === 0 && !isAnchorKind`, so a biome/kind pair with a
    real anchor still builds a mesh even where the ordinary density-driven
    count alone would have been zero.
    Verified live rather than trusting the wiring read alone (STATE.md's
    standing lesson): stashed this piece, rebuilt (930.29 KB, matching
    piece 1's number exactly, confirming the stash was clean), served it on
    `vite preview`, and ran `scatter-probe.mjs`'s exact 8 pinned/probe poses
    — then popped the stash, rebuilt (931.73 KB), and ran the identical 8
    poses again. The anchor is real and rendering: every pose's total
    on-screen instance count rose by a few (+3 to +12, one extra large form
    per nearby chunk that got one), and zero console/page errors either
    side. But the specific metric task 190's own "next" line named — the
    *lower-left* bucket, per pose, from this same tool — came back **byte-
    identical before and after**: the same 2 of 8 poses (`11-morning-vista`,
    `probe s=300`) still show zero rock/shrub/log in their lower-left
    quadrant. That is not a wiring bug; it is what piece 1's own section
    comment already said this guarantee is and is not. The anchor is placed
    once per *chunk*, at a fixed world position — it has no notion of where
    any particular camera is looking, on purpose (a quadrant-conditioned
    guarantee was explicitly ruled out in piece 1 as "a real architecture
    violation"). So the added instances this run measured landed in
    whichever quadrant the anchor's fixed world position happened to
    project into for each pose's camera — mostly upper bands, not these two
    poses' lower-left — and a single per-chunk anchor was never going to
    reliably land in one named quadrant of one named pose's frame. What it
    actually guarantees — no chunk-and-side going a whole stretch of road
    without a large form anywhere near it — is a property of a run of
    chunks, not of one frame's one quadrant, and `scatter-probe.mjs` has no
    metric for that broader claim; the 8-pose lower-left table was always
    measuring a narrower, camera-specific question than the guarantee
    answers. Recorded here rather than quietly reworded as a win, matching
    task 189's own standing practice of reporting a measurement that didn't
    move the number it was hoped to move. `npm test` 1364 green (unchanged),
    `npm run build` green (931.73 KB vs 930.29 KB, the wiring's own weight),
    `verify-all quick` (`shader-check`) PASS. Task 190 is done to the depth
    its own text specified (wired, live-verified, no regressions); a true
    per-chunk-side coverage measurement, if the lower-left finding is ever
    revisited, would need a different instrument than `scatter-probe.mjs`'s
    per-pose quadrant table. Wave 20 remains the other standing thread,
    still network-blocked (not re-tested this run — nothing about the
    block has changed since run 167's retest).

191. ~~**Solfège (do-re-mi) syllable option**~~ (idea backlog; DESIGN.md's
    "Considered and rejected" note: "worth considering later as a locale
    option; letters first, they're what beginner books here use"). Promoted
    off the backlog — it was the one remaining live entry there, and both
    other open threads (task 189's far-band investigation, wave 20) are
    parked/network-blocked. **Piece 1 done (2026-09-11, run 169) — the pure
    syllable mapping, no reader wired to it yet.** A survey of the notation
    code first (this run, no code written until it was done) found: letter
    display is reasonably central (`noteNameAt`/`noteNameAtStep`/
    `letterForStep` in `src/core/notation.ts`, all backed by one `NATURALS`
    table) with exactly two render call sites (`SongNotes.ts`'s canvas-atlas
    note glyphs on the walk/staff, `freePlayScreen.ts`'s DOM tap-ladder
    label) — but **no settings/preference system exists anywhere in this
    codebase to hang a locale toggle on**. `scaffoldStorage.ts` (the closest
    precedent) explicitly argues against adding "a settings key" alongside
    its own data, for fear of two things to keep in sync; inventing the
    first settings surface this game has ever had is a real design
    decision, not a wiring detail, and is exactly the kind of thing the
    session protocol's "too big → split, take the first piece" rule exists
    for. So this piece stays where 176/177/178 (the import arc) each
    started: a pure, fully-tested data layer with nothing downstream yet.
    Added `solfegeAt(semitoneFromC4)` and `solfegeAtStep(step)` next to
    their letter-name equivalents in `notation.ts`, backed by a `SOLFEGE`
    lookup table (fixed-do: C→do, D→re, E→mi, F→fa, G→sol, A→la, B→ti,
    keyed off the same `NATURALS` letters) — **fixed-do, not movable-do**,
    chosen because the game world never modulates key inside Book One and
    Book Two's `spellInKey` already carries the letter a movable-do reading
    would need, so a plain fixed C-major mapping is the one reading that
    cannot drift out of sync with a future key change. Both functions
    mirror their letter counterparts exactly (null for accidentals, octave-
    agnostic, always-defined for a staff step) and are covered by
    `notation.test.ts` the same way: the C4-octave naming, octave-agnosticism,
    null-on-accidental, and full agreement with `noteNameAt`/`noteNameAtStep`
    on every drawable step (round-trip loops included, mirroring the
    existing letter tests test-for-test). Deliberately NOT referenced from
    `SongNotes.ts`, `freePlayScreen.ts`, or `scaffold.ts`'s identity grouping
    (which correctly stays letter-keyed regardless of display, since it's
    pedagogy bookkeeping, not a label) — no reader exists yet, so the new
    exports tree-shake out of the bundle. `npm test` 1369 green (5 new),
    `npm run build` green (931.73 KB, unchanged — confirms the tree-shake),
    `verify-all quick` (`shader-check`) PASS. No new runtime dependency.
    Next: piece 2 is the actual design work this backlog item was always
    going to need — whether/how a family picks a label style at all (a
    settings screen has no precedent to extend, so this is worth thinking
    through rather than defaulting to "add a toggle"), and only once that's
    decided does wiring the two render call sites make sense; `SongNotes.ts`'s
    canvas atlas is also baked at fixed single-character cell sizes, so
    multi-letter syllables ("do", "re", "ti") need a layout change there
    too, not just a text swap. Wave 20 and task 189's far-band lead remain
    the other open threads.

    **Piece 2a done (2026-09-11, run 170) — the storage decision, still no
    UI.** Piece 2's own text framed "where does this preference live" as
    needing a whole settings-surface design first. A closer read of
    `scaffoldStorage.ts`'s module comment found the actual objection isn't
    to persisting a preference at all — it's to a *second* localStorage
    key, "two things to keep in sync." One more optional field in the
    record `songChoice`/`songWalks` already share doesn't create that
    problem, so there was a real decision to make here but not the one
    piece 1 assumed: reuse the existing record, don't invent a settings
    key. Added `l?: 'solfege'` to `scaffoldStorage.ts`'s `Stored` interface
    (absent means letters — the same safe-default shape `s`/`w` already
    use) and a matching `currentLabelStyle()`/`setLabelStyle(style, state)`
    pair, mirroring `songWalksFor`/`recordSongWalk`'s getter/setter-with-
    state shape exactly. `setLabelStyle` forces the save (like the
    page-hide path does) rather than letting a family's toggle wait out the
    5-second throttle. Also added `scaffoldStorage.test.ts` — no test file
    existed for this module at all before this run (`songWalksFor`/
    `recordSongWalk`/`allSongWalks` are still untested; out of scope here,
    left as found rather than expanded opportunistically). Deliberately
    still not called from `SongNotes.ts`, `freePlayScreen.ts`, or anywhere
    else — piece 2b is where the toggle's actual home in the UI gets
    decided (no settings screen exists to hang it on) and where
    `SongNotes.ts`'s fixed single-character glyph-atlas cells get whatever
    layout change multi-letter syllables need. `npm test` 1375 green (6
    new), `npm run build` green (931.82 KB vs 931.73 KB — the new exports'
    own weight, not tree-shaken since `scaffoldStorage.ts` is already
    pulled in for `loadScaffold`/`saveScaffold`), `verify-all quick`
    (`shader-check`) PASS. No new runtime dependency.

    **Piece 2b done (2026-09-11, run 171) — the toggle's home, and one of
    its two render sites.** Piece 2a's own done-note left two questions for
    this piece: where does a family find the toggle, and how does
    `SongNotes.ts`'s fixed single-character glyph atlas take multi-letter
    syllables. Both together was too big for one run (the session
    protocol's own "too big → split, take the first piece" rule), and the
    two render sites do not actually have the same cost: `freePlayScreen.ts`'s
    note label is a plain DOM text node with no atlas to widen, while
    `SongNotes.ts`'s walk-staff notes are billboarded instanced quads
    sampling a 128×128-per-cell canvas atlas sized for one glyph — a real
    layout change, not a text swap. So this piece takes the cheap render
    site and the toggle decision, and leaves the atlas alone.
    **Where**: free play, not a settings screen (none exists, and inventing
    one just to hold a single toggle would be exactly the "two things to
    keep in sync" scaffoldStorage's own module comment warns against, this
    time between a new settings surface and the record it would set).
    Free play is already the "position → sound → name" teaching screen
    (this file's own header), so a family choosing how names sound is
    choosing it exactly where they are reading them. Added a small
    bottom-centred italic underlined line, styled like the existing
    `keepTapping` link, that always names the style tapping it would
    switch TO ("Try solfège (do re mi)" / "Back to letters (A B C)") — the
    same self-describing-link pattern the record UI already uses, so no
    new UI idiom for a game this small. Wired `showLabel` to
    `currentLabelStyle()`/`solfegeAtStep`, and gave `FreePlayScreenOptions`
    a `scaffold: ScaffoldState` field (`RoadStage.ts` already holds one)
    so the toggle can call `setLabelStyle` and have it actually save.
    **Left alone, deliberately**: `SongNotes.ts` and its atlas — still
    letters only on the walk staff, which is now the one open half of task
    191 and its own next piece. A tune walked right after toggling in free
    play will show solfège on the ladder but letters on the road; that
    split is real and stays real until the atlas piece ships, not a bug in
    this one.
    Verified live rather than trusting the reading (this file's own
    history is why): a headless Playwright session opened free play via
    `window.bard.stage`, tapped the ladder (label read "B"), tapped the
    new toggle (text flipped to "Back to letters (A B C)"), tapped the
    ladder again (label read "ti" — the correct fixed-do syllable for B),
    confirmed `localStorage`'s `wb.learn.v1` record gained `"l":"solfege"`,
    then reloaded the page and reopened free play to confirm the toggle
    read "Back to letters" from a cold load. Zero console/page errors
    throughout. `npm test` 1375 green (unchanged — the changed files are
    DOM wiring with no dedicated test file, the same shape `RoadStage.ts`
    and `Hud.ts` already are), `npm run build` green (932.67 KB vs 931.82
    KB, the toggle's own small weight). No new runtime dependency.
    Next: the atlas layout piece — widen or re-lay `SongNotes.ts`'s glyph
    cells for multi-letter syllables, then read `currentLabelStyle()`
    there too, closing task 191 end to end.

    **Piece 3 done (2026-09-12, run 172) — the atlas layout, closing task
    191 end to end.** Piece 2b's own "Next" line framed this as "widen or
    re-lay the glyph cells" and left both live. The real choice, once the
    atlas was actually read closely, was narrower than that framing
    suggested, and worth recording because the obvious first idea (the
    task brief's own suggestion) was rejected with a concrete reason, not a
    coin flip:

    **Considered: doubling the atlas** — a second set of twenty-eight note
    cells for solfège, chosen by `cellFor` at spawn time (`makeLive`)
    alongside the existing letter set, same as the shape task 178's import
    arc or task 165's key signature each added a fixed block of new cells.
    **Rejected**, for a reason specific to this toggle and not to the
    others: `cellFor` only runs when a beat *becomes* live, so a note
    already travelling down the ribbon at the moment of a toggle would go
    on showing its OLD label until it was struck or went past and a fresh
    one spawned in its place — the ribbon and free play's ladder would
    visibly disagree for up to one note's whole flight (`TRAVEL_TIME_MS`).
    Piece 2b's own done-note already named this exact split as real and
    accepted it *between the two screens* (free play instant, walk staff
    not wired at all); doubling the atlas would have re-created a milder
    version of the same split *within* the walk staff alone, between notes
    already spawned and notes not yet spawned. That is a worse failure
    mode than either "no toggle yet" or "both screens agree", and doubling
    the atlas cells buys nothing that fixes it — the mismatch is about
    *when* a cell's content is read, not how many cells exist.

    **Shipped instead: repaint the existing 32 cells in place.** `cellFor`,
    `ATLAS_COLS`, `ATLAS_ROWS` and every place that computes
    `cell % ATLAS_COLS` / `Math.floor(cell / ATLAS_COLS)` are UNCHANGED —
    the atlas is still exactly the 32 cells (8x4, 128px) it has always
    been. What changed is that the 28 pitched-note cells' *pixels* are
    style-dependent: `drawNote` now takes a `style` and draws
    `solfegeAtStep(letterIndex)` instead of `letterForStep(letterIndex)`
    when the family has switched. `SongNotes.update` compares
    `currentLabelStyle()` against a new `atlasStyle` field once a frame (a
    string compare — cheaper than plumbing a change event through free
    play, `RoadStage` and this class for something that changes at most a
    few times a session) and calls the new `repaintNoteGlyphs` the moment
    they disagree: it clears and redraws cells 0-27 into the *same* canvas
    region (`atlas.needsUpdate = true`, no new `CanvasTexture`, no
    uniform rebind). Because a note's `cell` index never changes — only
    what is painted at that index — every note on the ribbon, at every
    stage of flight, changes label the instant the repaint uploads. The
    rest cell and the three accidental cells are untouched by any of this
    (`REST_CELL` is excluded from the repaint loop; none of the three
    carries a letter).

    **The font-size question** (the task brief's other suggestion, "a
    variable-width/smaller-font label") turned out to have a measured
    answer rather than a judgment call: this environment's headless
    Chromium, asked to `measureText` the exact font string `drawNote`
    already uses (`bold 36px Georgia, "Times New Roman", serif`), puts the
    widest solfège syllable — "sol" — at 42px, against the widest letter —
    "G" — at 28px. The note head's own rotated footprint (`ctx.rotate
    (-0.34)` over an `HEAD_RX`=28 × `HEAD_RY`=21 ellipse) projects to about
    55px wide (2 × sqrt((28·cos34°)² + (21·sin34°)²) ≈ 54.6), comfortably
    clear of a 128px cell either way. "sol" therefore fits inside the same
    footprint a single letter already occupies, at the same 36px size, with
    no shrink needed — confirmed live (see below), not just measured in
    isolation. Shrinking it anyway would have repeated the exact mistake
    DESIGN.md's Pedagogy section already rejects for the letters
    (opacity-fading a still-legible glyph "teaches exactly as much" while
    reading worse); a syllable that already fits does not need to fit
    harder.

    Verified live rather than trusted from the measurement (this file's own
    history is why): built and served the production bundle, opened a
    headless Playwright session, posed the walk (`window.bard.pose({s:265,
    day:0.42, phase:'walking'})`) and screenshotted the ribbon showing real
    letters ("D", "G"); opened free play (`window.bard.stage.openFreePlay
    ()`), dispatched a `pointerdown` on the real toggle link (matching
    `freePlayScreen.ts`'s actual listener — a plain `click` event does
    nothing, which the first attempt at this check discovered the hard
    way), closed free play, re-posed the same walk and re-screenshotted:
    the same staff positions now read "re" and "sol" — legible, centred,
    no clipping into the ledger or stem art, no bleed into a neighbouring
    cell. Toggled back through the same UI path and re-posed once more:
    the staff read "D"/"G" again. Also confirmed via
    `window.bard.stage.notes.atlas`/`.atlasStyle` directly (not just by
    eye): the canvas's red (body) channel pixel count is identical before
    and after a toggle (2066, the head/stem/ledger art never changes) while
    the green (letter) channel count in cell 0 rises 238 → 459 — "do" wider
    than "C", as expected — and returns to 238 after toggling back. Zero
    console/page errors throughout. `npm test` 1375 green (unchanged — the
    changed code is canvas-drawing and frame-update logic with no dedicated
    test file, same as `buildGlyphAtlas`/`drawNote`/`drawRest` always have
    been: `vitest.config.ts` runs in a Node environment with no `document`,
    so nothing that touches a 2D canvas context is unit-testable here —
    live verification is the check for this class of code, not a gap in
    it), `npm run build` green (933.02 KB vs 932.67 KB — the new
    `repaintNoteGlyphs`/`paintGlyphCell`/`labelForCell` functions' own
    weight). No new runtime dependency.

    Task 191 (solfège syllables, promoted off the idea backlog at run 169)
    is now closed end to end across all four pieces: the pure mapping
    (piece 1), the storage decision (piece 2a), the toggle's home and free
    play's render site (piece 2b), and the walk staff's atlas (piece 3,
    this one). A family can switch label style from free play and see it
    honoured on both screens the walk actually uses.

## The v1.2 queue: "the pocket road" (human-set, 2026-08-01)

From docs/research/mobile-friendly.md — read it first. The urgent fact:
Safari's ITP deletes ALL script-writable storage (the child's whole
journey) after 7 days without site interaction; home-screen-installed
web apps are exempt (WebKit first-party). Install-to-home-screen IS the
save system's protection on iPad. Store distribution (Play TWA $25,
Apple $99/yr + Mac + review risk) is a SEPARATE human-gated track — the
iPad household needs none of it; logged under Blocked on human.

171. ~~**PWA save-protection bundle (urgent).**~~ Web manifest + generated
    PNG icons + standalone display + `viewport-fit=cover` and safe-area
    CSS + `navigator.storage.persist()` + a diegetic save keepsake
    (export/import the journey as a small file/code — the journal page
    as a token). This is data-loss protection, not polish.
    **Done (2026-08-01, overnight session).** All five pieces:
    `public/manifest.webmanifest` (relative `start_url`/`scope`, so the
    Pages base needs no hardcoding; `display: standalone`; `purpose:
    "any maskable"`), `tools/make-icons.mjs` (pure-Node deterministic
    PNG encoder — zlib + hand-rolled CRC32, 8×8 supersampled render of
    the favicon mark at 512/192/180, full-bleed for iOS mask
    compositing; committed under `public/icons/`), index.html metas
    (`viewport-fit=cover` is what finally makes Hud.ts's existing
    `env(safe-area-inset-*)` probe return non-zero on notched phones;
    apple-touch-icon; theme-color), a one-shot
    `navigator.storage.persist()` on first gesture (main.ts), and the
    keepsake: `core/keepsake.ts` exports/imports the three storage keys
    as a human-readable JSON file, deliberately NOT re-validating
    record contents (every load path already normalizes on read — a
    second validator would drift). UI: two dim "endpaper" rows in the
    instrument CASE — first written into the songbook, where a
    screenshot showed them permanently below `songBookBox`'s
    whole-rows fold behind 11 songs; the case fits always, is the
    bard's own luggage, and its corner is now pickable on a fresh
    device (which is exactly the device that needs "Unfold a
    keepsake"). RoadStage guards every save path behind a `restoring`
    flag after import, because the pagehide save fired by the reload
    would otherwise overwrite the just-restored records. Verified
    live end-to-end in headless Chromium: export via the real row →
    downloaded file → storage wiped → import via the real file chooser
    → reload → journey metres restored byte-true. 1017 tests green
    (+17 keepsake), build 817.70 kB.
172. ~~**Precache service worker.**~~ Offline-capable shell (the bundle is
    one JS file + HTML); cold-load speed on flaky school wifi.
    **Done (2026-08-01, overnight session).** No plugin dependency — a
    workbox pipeline for one JS file is a lorry for a letter. A ~40-line
    plugin in vite.config.ts lists what actually shipped (hashed bundle
    + the task-171 shell) and emits `sw.js` with the list baked in;
    the cache name carries an FNV hash of the list so identical builds
    produce byte-identical workers and new deploys clean old caches on
    activate. Cache-first for precached files, cached-shell fallback
    for navigations, network for the rest. Registered in main.ts,
    production-only (a worker caching the dev server would serve
    yesterday's code forever), after `load`. Verified live: worker
    active with 7 URLs cached, then `context.setOffline(true)` +
    reload → the road boots ("11/1670 m · forest · first light").
    Also new: `src/vite-env.d.ts` (the repo had never used
    `import.meta.env` before). 1077 tests green, build 839.09 kB.
173. **Audio that survives the pocket.** iOS audio-session behaviour:
    silent-switch handling (WebKit bug 237322), interruption/resume on
    calls and backgrounding, Low Power Mode's 30fps rAF (WebKit 168837)
    — the beat clock must stay honest at 30fps.
    **Piece 1 done (2026-09-12, run 173) — the 30fps rAF half verified,
    with a new regression test; the two real-device halves (silent
    switch, call/backgrounding interruption) still untested and still
    genuinely need real hardware.** Went in checking a specific,
    testable claim rather than assuming it: does `RoadStage`'s beat/note
    timing actually stay locked to the wall clock when the real frame
    rate drops, or does it silently ride the frame count the way a naive
    `dt`-accumulation scheme would? Two independent mechanisms turned
    out to already do this, neither ever exercised by a test:
    (1) **`App.ts`'s fixed-step accumulator.** `Stage.update()` has
    always been called with a *constant* `FIXED_STEP_MS / 1000`
    (~16.7ms) — never the raw rAF delta — looping the update as many
    times as needed to catch up to real elapsed time (capped at
    `MAX_CATCHUP_MS` = 250ms so a backgrounded tab doesn't fire a burst
    of missed beats at once). That loop lived only inside `frame()`,
    which touches a live `WebGLRenderer` and so cannot run under this
    project's Node-environment `vitest` — the same reason there has
    never been an `App.test.ts`. Pulled the accumulator's actual
    arithmetic out into `src/three/fixedStep.ts`
    (`computeFixedSteps`/`FIXED_STEP_MS`/`MAX_CATCHUP_MS`, `App.ts`
    imports it back — behaviour-preserving, not a redesign) so it can be
    asserted directly: `fixedStep.test.ts` (8 new tests) checks 1 step
    per callback at steady 60fps, ~2 steps per callback at steady 30fps,
    simulated time staying within one step of real elapsed time across
    ten different steady frame rates and one irregular/stalling
    sequence, the catch-up cap holding a long stall to ~15 steps instead
    of replaying it whole, and the sub-step remainder carrying correctly
    into the next callback (two of these tripped a real floating-point
    boundary on the first pass — `250 / FIXED_STEP_MS` rounds down to 14
    by division despite the accumulator's own repeated subtraction
    landing on 15 — fixed by asserting with `Math.round`/a clear-margin
    example rather than a razor's-edge equality). (2) **The walking
    tune's own clock**, separately: `RoadStage.tuneNowMs()` is `(ctx
    .currentTime - tuneAnchorSec) * 1000` whenever a real `AudioContext`
    exists — no `dt` term at all, so it cannot be frame-rate coupled by
    construction; `tuneSimMs` (the fixed-step-accumulated fallback) only
    matters when there is no audio context, e.g. this repo's own
    headless checks. Verified BOTH live, in this environment's headless
    Chromium against the production build (`npm run build && npm run
    preview`), because neither claim follows from the pure unit test
    alone — it proves the accumulator's arithmetic, not that the shipped
    game actually calls it that way: monkey-patched the live `stage
    .update` to record every `dt` it was actually invoked with over a
    real multi-second window plus one genuine ~600ms main-thread stall
    (a `while (performance.now() < until)` spin, which blocks rAF
    itself, unlike `waitForTimeout`). This sandbox's headless Chromium
    (SwiftShader, no GPU, contended CPU — STATE.md's process notes
    already log an 11fps ceiling under contention) turned out to run
    this scene at an even harsher ~0.8fps here, which if anything made
    it a stronger test than a real 30fps device: across 75 real
    `update()` calls spanning that stretch, every single `dt` was
    bit-exact `FIXED_STEP_MS / 1000` (max deviation 0.000000ms), and one
    callback alone ran 18-19 fixed steps to catch back up — the
    mechanism engaging exactly as designed. Separately confirmed `ctx`
    was a real, running `AudioContext` and `tuneAnchorSec` finite once a
    real gesture started audio (`RoadStage.onPointerDown` drops any
    event whose `isPrimary` isn't `true`, and a `PointerEvent`
    constructor's own default for an unset `isPrimary` is `false` — the
    first version of this check dispatched a plain synthetic
    `pointerdown` and silently never started audio at all) — confirming
    production really does take the dt-free clock, not the fallback.
    Screenshotted the live pose afterward purely as a sanity check
    (note ribbon and staff correct, no console errors); `verify-all
    quick` (`shader-check`) PASS. `npm test` 1383 green (+8), `npm run
    build` green (933.11 KB vs 933.02 KB — the new module's own small
    weight). No new runtime dependency. **What this does NOT close**:
    the silent-switch behaviour (WebKit bug 237322) and interruption/
    resume across a real phone call or app-backgrounding are exactly as
    untested as before — nothing here touches `AudioContext` suspend/
    resume handling, and nothing in this environment can trigger either
    condition. Direction research: no recommendation in any of the
    three notes concerns frame-rate/timing robustness; nothing to
    re-check here. Task 173 stays open for that real-device half —
    logged as the standing item in STATE's "Needs human playtest",
    unchanged in substance, now narrower in scope.
    **Piece 2 done (2026-09-13, run 176) — the buildable half of the
    silent-switch/interruption half, split out from the real-device-only
    half piece 1 left behind.** Re-reading mobile-friendly.md's finding 2
    closely found that its own recommendation 5 was never actually built:
    STATE and this task's piece-1 done-note both filed "silent-switch
    handling" and "interruption/resume" as purely hardware-blocked, but
    the research is explicit that only *verifying* them needs a real
    iPhone — the fix itself is ordinary feature-detected code, the same
    shape as task 171's `persist()` one-liner or task 174's UA-sniffed
    tiers, both shipped and merged without a real device in the loop.
    Two pieces, both in `RoadStage.startAudio()`: (1)
    `navigator.audioSession.type = 'playback'` (the mute-switch fix WebKit
    bug 237322 asks for), feature-detected through a new pure module,
    `src/audio/audioSession.ts` (`applyPlaybackAudioSession`), so the
    side-effecting one-liner has a unit-testable core the way
    `fixedStep.ts` gave the frame accumulator one — every other engine,
    and Safari before it shipped the API, take the no-op path and never
    throw; (2) `ctx.onstatechange` now nudges `resume()` on any non-
    running, non-closed state, not only `'suspended'` — the existing
    per-tap `startAudio()` guard only ever checked `'suspended'`, which
    does not cover Safari's own non-standard `'interrupted'` state, so a
    context stuck there after a call could sit silent until the *next*
    tap happened to also re-create/resume it; now it self-heals as soon
    as the OS says it may. Verified live in this environment's headless
    Chromium against the production build: a real pointer tap starts the
    context, `ctx.state` reads `'running'` immediately after, zero
    console/page errors, and `'audioSession' in navigator` correctly
    reads `false` here (Chromium has no such API — confirms the feature
    detection's no-op path is what actually ran, not an untested branch).
    `npm test` 1386 green (+3), `npm run build` green (933.30 KB vs
    933.11 KB), `verify-all quick` (`shader-check`) PASS. No new runtime
    dependency. **What this still does NOT close**: whether the mute
    switch or an interruption actually recovers sound on a real iPhone —
    that verification, and it alone, stays in STATE's "Needs human
    playtest" real-device list, now with working code behind it to
    verify rather than a gap to first build.
174. **Quality tiers that actually detect.** detectQuality() reads
    Chromium-only deviceMemory, so every iPad lands 'medium'; the 'low'
    tier still enables shadow maps. Detect by GPU/UA signals available
    on WebKit; make 'low' genuinely low (no shadow map); re-measure the
    730k-triangle scene against mobile budgets.
    **Done (2026-08-05, overnight session), with the prescribed fix
    partly REFUTED by the code's own record:** "detect by GPU
    signals" is what the old comment already ruled out — the GPU
    string is privacy-gated and reads "Apple GPU" on every iOS
    device. The honest WebKit signals are the ones Apple ties to
    hardware anyway: the OS major in the UA (an iPad stuck below
    iOS 15 is old hardware, because updates stop with the silicon),
    Safari's Version/N for the iPadOS-13+ devices that masquerade as
    Macs (maxTouchPoints > 1 is the tell), and WebGPU's presence.
    `tierFor(probe)` is now a pure exported decision over a
    `CapabilityProbe` bag — one unit test per device family (old
    iPad → low, incl. the masquerading-as-Mac case caught by Safari
    version; modern iPhone/iPad → medium; real Mac never demoted via
    the Apple-touch path; Chromium heuristics preserved word for
    word, including the pre-existing quirk that engines without
    deviceMemory read as 4 → medium). 'low' is genuinely low now:
    shadows false, shadowMapSize 0 — the one renderer-wide cost the
    old low tier still paid — and the bard keeps his grounding
    because 179's contact shadow is a textured disc, not a shadow
    map. Modern WebGPU iPads deliberately stay 'medium' until the
    scene is measured on real hardware (the task's re-measure half —
    headless desktop GL says nothing; standing real-iPad playtest
    item in STATE). Boot-smoked live (high/shadowed on this desktop,
    zero errors). 1156 tests green (+7), build green.
175. **Touch-target and orientation audit.**
    **Palm-rejection pinned, and the landscape road re-verified live
    (2026-09-13, run 177).** Re-read `docs/research/mobile-friendly.md`
    per run 176's own process note (an idea backlog reading "empty" can
    still hide a recommendation whose done-note only measured or
    refuted, never built) and found this task's own text carrying two
    residual bullets no later piece had touched: "palm-rejection
    kindness already exists (stray taps are free) — pin it with a
    test," and "verify the landscape recommendation for the road."
    Both closed, neither with new behaviour — this is a pin-and-verify
    piece, not a fix.
    **Palm rejection**: `RoadStage.onPointerDown`'s `isPrimary === false`
    guard has always lived inline in a `PointerEvent` listener — DOM-
    dependent, so, like `App.ts`'s frame loop before task 173's
    `fixedStep.ts` split and `RoadStage.startAudio()`'s one-liner before
    task 173 piece 2's `audioSession.ts`, it was never something
    `vitest` could assert directly. Pulled the predicate out to
    `src/three/inputGesture.ts` (`isPrimaryContact`, the same
    behaviour-preserving split those two took — `App.ts`/`RoadStage.ts`
    import the pure core back, not a redesign), with
    `inputGesture.test.ts` (3 new tests: accepts a primary contact,
    rejects a non-primary one, and treats a field left unset as primary
    rather than as a second contact — the shape a synthetic event with
    no `isPrimary` set at all takes, which matters because this file's
    own tests and any future headless check construct events that way).
    `pickBeat`'s own tests already pinned the *timing* half of "a stray
    tap costs nothing" (a tap between notes credits nobody); this pins
    the other half of the same promise, the multi-touch one, which
    nothing before this run exercised at all.
    Verified live too, not just at the pure-function level (this file's
    own history — task 157/162's bypass-vs-real-path lesson — is why):
    built and served the production bundle, opened a headless Playwright
    session at 844×390 (phone landscape), monkey-patched the real
    `stage.tap` (not a bypass — the actual method `onPointerDown` calls),
    dispatched a synthetic non-primary `pointerdown` on the canvas mid-
    busk (`tap()` calls: 0, confirming the shipped wiring, not just the
    extracted predicate, ignores a second contact), then a real primary
    tap (`tap()` calls: 1, confirming the guard doesn't over-reject).
    Zero console/page errors throughout.
    **Landscape road**: `hudLayout.test.ts` already pins the HUD chrome's
    own layout math at 844×390 in several shapes, and task 118 already
    closed the busk-caption/staff collision there with a postcard shot —
    but nothing had re-looked at that pose since. Re-ran the same pose
    live against today's build (`s: 900, dayFraction: 0.82, phase:
    'busking'` — `postcard.mjs`'s own `09-phone-landscape`) and
    screenshotted it fresh: song title clear at the top, the staff's
    note letters (C/C/D) mid-frame with no collision, the coin counter
    and both corner labels ("Wayfarer's Lute", "Wandering") sitting
    clear inside the frame edges on both sides. Holds exactly as task
    118/94/98 and `hudLayout.test.ts` already established — recorded
    here as a fresh live confirmation, not a fix, closing this task's own
    residual bullet rather than leaving it to rot the way task 179's
    residual did for 173 runs. The other residual bullet, the walk-on
    door affordance (07), stays exactly where it was: an input-design
    question flagged for a human, not this run's to answer.
    `npm test` 1389 green (+3), `npm run build` green (933.32 KB vs
    933.30 KB — the new module's own small weight), `verify-all quick`
    (`shader-check`) PASS. No new runtime dependency (Playwright is the
    existing ad hoc, uncommitted verification tool `tools/README.md`
    already documents — nothing shipped depends on it).
    **The scrim ruling (2026-08-07, run 127), settling four waves of
    the same mobile verdict.** The no-panel idiom STANDS — no plate,
    no border, no hard edge — and the wash now enforces its own
    premise: "the sky going quiet behind the words" means a BRIGHT
    sky must go quieter. Every wash's peak alpha scales with the
    sky's own luma (1x at the dusk/night tones all previous
    calibrations were judged against — those hours keep their tuning
    to the byte — rising to ~1.45x, peak 0.44 → 0.64 capped 0.68,
    under a noon-white sky). Wave 16's exact complaint — "contrast is
    a lottery decided by time of day" — is answered by making the
    contrast a function OF the time of day. Verified live at the
    style level: peak 0.596 at the noon-phone pose, purse ellipse
    intact. ALSO FIXED en route: setTone was clobbering run 117's
    purse wash with the generic trailing ellipse on the first sky
    change — the purse now keeps its tight geometry through every
    hour. 1249 tests, build green. Wave 19 judges the bright-hour
    captions.
    **Corner-presence piece (2026-08-07, run 117), aimed by wave 16's
    mobile lens.** Two of its five families answered inside the
    no-panel idiom: (1) "the coin counter is thin cream with no
    weight, haloed by a grey artifact" — the artifact IS run 100's
    trailing wash, an ellipse spanning a purse box sized for the
    longest readout while the content right-justifies into a corner
    of it; the purse now gets its own tighter wash (radiusX 34 at
    78%, hugging the mark + digits) and fontWeight 600, so the
    backing reads as the sky going quiet behind the numbers rather
    than "a stray unlit quad" (04/09/12's smudge). (2) The corner
    labels take fontWeight 500 with the caption (run 100's own move,
    never extended to the corners it was derived from — "hairline"
    was the lens's word both times). Frame read: 08's counter and
    both corner labels hold their stroke on a bright sky; the purse
    smudge is gone. NOT taken from the same list, with reasons in
    STATE: the "sub-threshold counter" arithmetic (the judge scales
    desktop shots to phone width — the phone frames render it at
    17-18 CSS px), and the chevron tap-affordance question (needs
    its own design pass, not a weight knob). 1239 tests, build
    green. WCAG 2.2 24px minimum /
    Apple 44pt on every HUD control at phone sizes; verify the landscape
    recommendation for the road; palm-rejection kindness already exists
    (stray taps are free) — pin it with a test.
    Wave-5 adds two concrete finds for this audit: the corner labels in
    the 03 postcard are sheared mid-glyph by the BOTTOM frame edge
    (desktop viewports get no bottom inset at all — check hudChrome's
    bottom margin, not just safe-area plumbing), and 08's two corner
    labels sit inside the phone's home-indicator swipe band in
    low-contrast grey-on-tan.
    **Chrome piece done (2026-08-05, run 71), aimed by wave 8's
    loudest family (six lenses: "unbacked text floating on world
    geometry", thumb-strip corners, orphan coin numeral).** Three
    changes inside the no-panels idiom: (1) the corner labels get the
    journal's own tone-following radial wash (biased toward each
    corner's content — a wash centred in the box would peak beside
    the words), so text stands on the sky going quiet rather than on
    raw world pixels; (2) INK_SOFT 0.72 → 0.84 and the corners take
    the journal's two-layer text shadow — the softness the alpha was
    buying now comes from the wash's quiet; (3) hudLayout gains
    BOTTOM_KINDNESS 12: a compact screen reporting no bottom inset
    still clears the gesture strip (a real inset replaces the
    kindness, never stacks — pinned by test; the moves-by-exactly-
    the-inset claim was re-derived accordingly). Touch targets were
    already 44px by construction (isTouchable pins them); layout
    unchanged otherwise. Frames read: 08's corners sit clear of the
    bottom edge with visibly stronger ink; 06/desktop washes read as
    quiet pools, not plates. 1161 tests (+1), build green. Remaining
    on 175: the walk-on door affordance (07 — an input-design
    question flagged for the human: child-wins says a door should
    look tappable, the no-menus idiom resists), and the orientation
    recommendation audit.
    **Caption piece (2026-08-06, run 100), aimed by wave 13's mobile
    lens ("every caption is unbacked hairline italic — it fails the
    moment the background is light or busy", nine frames).** Three
    steps inside the idiom plus one diegetic fix: (1) the journal
    wash's peak alpha 0.34 → 0.44 — down from the original 0.55 that
    read as a panel, up from the retreat that four waves have called
    invisible; still radial, still sky-toned; (2) the caption takes
    font-weight 500 (the lens's exact word was "hairline" — a book
    serif's italic at 400 thins to threads at phone size); (3) the
    caption's compact shrink eased 0.88 → 0.94 (corners can afford
    0.88; the one line of prose is read at arm's length). (4) The
    road greeting's hour word now follows the SHOWN sky — run 94's
    find ("this morning" over a dusk frame): composed in a new
    sayRoadAside() from shownDayFraction, and pose() recomposes it
    when it moves the clock, so a resumed evening save (and every
    posed frame) greets honestly. Frames read: 08's caption stands
    on a quiet pool against bright sky; 12 reads "this evening" over
    dusk. 1229 tests, build green.

192. ~~**A hand-picked quality tier.**~~ From `docs/research/mobile-friendly.md`
    recommendation 6: task 174 already made `detectQuality()` fair to Apple
    hardware and made 'low' genuinely low (no shadow map), but the research
    also names a second half that never shipped — "add a visible,
    human-friendly quality toggle at the campfire or title card so the
    playtest iPad can flip tiers without dev tools," explicitly **not**
    mid-session auto-degradation, since boot detection can't see thermal
    throttling and a silent quality drop while the player is looking is
    worse than an honest slower frame.
    **Piece 1 done (2026-09-14, run 178) — the storage layer only, no UI
    yet.** Same shape task 176/177/178/191 all took: a pure, tested data
    layer before any screen touches it. Re-read all three
    `docs/research/*.md` notes per run 176's own process note (the idea
    backlog has read empty for two consolidations running, and that note's
    whole point was that "empty" can still hide a recommendation whose
    done-note only measured, never built) and found this one: `App.ts`'s
    own `quality.tier` bag has never had anything but the automatic probe
    feeding it. Added `loadQualityOverride`/`saveQualityOverride` next to
    `detectQuality`/`tierFor`/`readProbe` in `src/three/App.ts` (the same
    file the tier decision already lives in, rather than a new module —
    there is no second concern here to split out), storing a plain
    `QualityTier | null` under its own top-level key, `wb.quality.v1` —
    deliberately NOT bookmark-keyed like `journey`/`idle`/`learn` are,
    because two of `profiles.ts`'s bookmarks on one device share one GPU;
    a hardware fact isn't per-player data. `detectQuality(probe, override)`
    now takes the override as a second parameter, defaulting to
    `loadQualityOverride()`, and uses it (`override ?? tierFor(probe)`)
    ahead of the auto-detected tier — so this piece is genuinely wired into
    the one call site that matters (`new App(host)` in `main.ts` already
    calls `detectQuality()` with no arguments) rather than sitting unused
    the way a from-scratch piece 1 often does; today it is a no-op because
    nothing can write the key yet. No UI, no campfire/title-card surface —
    that is piece 2's job, and it is a real design question this piece
    deliberately didn't answer (does it live at the campfire, the title
    card, or somewhere else; three-way cycle or an explicit "auto" option;
    does choosing a tier need a reload to take effect, the same way the
    keepsake import and the bookmark switch both already do). `npm test`
    1397 green (+8: an override beating the probe outright, a null
    override falling through, round-trip/clear/garbage/throw coverage for
    the storage functions themselves, and `detectQuality` reading a real
    stored value with no explicit second argument), `npm run build` green
    (933.57 KB vs 933.32 KB — the new exports' own small weight, not
    tree-shaken since `detectQuality` already calls `loadQualityOverride`
    unconditionally), `verify-all quick` (`shader-check`) PASS. No new
    runtime dependency.
    **Piece 2 done (2026-09-14, run 179) — the toggle itself, closing task
    192.** Answered piece 1's three open questions. **Where**: the title
    card (`Hud.showTitleCard`), not the campfire. The campfire only exists
    while resting — a device-level hardware knob has nothing to do with
    where the bard is standing, and the title card is already the one
    surface a *returning* player sees on nearly every boot (task 157's
    "walked" gate), which is exactly when a playtester wants to flip a
    tier and immediately see the reload. A brand-new player with no
    journey and no other bookmark never sees the card at all (unchanged),
    so pillar 1's five-second start is untouched. **Cycle, not a
    three-way picker**: one tap steps Auto → Low → Medium → High → Auto,
    reusing the exact "no dismiss, the tap itself reloads" idiom
    `switchBookmark`'s bookmark door already established two doors up on
    the same card — one convention for "this tap reloads the page," not
    two. **Reload, always**: `detectQuality()` is read once at
    `new App(host)` in `main.ts` and deliberately never re-run
    mid-session (the research's own no-auto-degradation rule from piece
    1) — a picked tier has no live-apply path to hook, so the reload
    piece 1 flagged as an open question is not optional, it is the only
    way. Added `RoadStage.qualityLabel()`/`cycleQuality()` next to
    `switchBookmark` (same file, same shape: format the current state,
    mutate storage, reload) and a fourth optional `qualityDoor` param on
    `Hud.showTitleCard`, rendered as a fourth, quietest row (13px, below
    the bookmark door) — unconditional, unlike the bookmark door, since
    it is not gated on a second bookmark existing. Label reads `Picture
    quality: Low` when an override is set, or `Picture quality: Auto
    (Medium)` — naming the tier auto-detection actually landed on — when
    it is not, so "Auto" is never a mystery word. No `switchBookmark`-style
    `restoring` guard: that guard exists only because a bookmark switch
    moves the active pointer before reloading, and cycling quality moves
    nothing, so the ordinary pagehide save is exactly the right thing to
    happen on this reload. No vitest coverage — this is DOM event wiring
    with no pure function to unit-test, the same shape task 176/177/191's
    screens took — so it was verified live instead, in headless
    Chromium against the real production build: walked a few seconds to
    get `totalMetres > 0`, force-saved, reloaded (a real navigation, the
    way closing and reopening the tab would), then tapped the door four
    times running and confirmed at every step that `localStorage`,
    `window.bard.app.quality.tier` (the actual boot, not just the
    stored intent), and the card's own label all agreed — Auto → Low →
    Medium → High → Auto — and that the songbook door on the same card
    still worked afterwards. `npm test` 1397 green (unchanged — no new
    pure logic), `npm run build` green (934.20 KB vs 933.57 KB — the new
    DOM/label code's own weight), `verify-all quick` (`shader-check`)
    PASS. No new runtime dependency. Closes task 192 end to end: a
    playtest iPad can now flip tiers from the title card with no dev
    tools, which was mobile-friendly.md recommendation 6's whole ask.

193. ~~**Adopt the detail-density language.**~~ From
    `docs/research/art-quality.md` recommendation 6: "detail signals
    importance, so the bard, instruments, notation, and stop dressing own
    the polygon and breakup-noise budget; the world simplifies with
    distance from the player's attention, and fog tables get per-biome,
    per-hour authored values as part of the color script rather than one
    global near/far." Never turned into a task — found by re-reading all
    three research notes with run 176/178's process note in mind, the way
    mobile-friendly.md recommendations 5/6 were found; retention-design.md
    and mobile-friendly.md's own recommendation lists are otherwise fully
    closed (checked this run), so art-quality.md was the one left
    unaudited against its own list.
    **Piece 1 done (2026-09-14, run 180) — the audit, and the fog gap's
    spec.** Two claims bundled in one recommendation, checked separately.
    The detail-budget half already holds structurally and needed no new
    work: task 170's vertex AO is scoped to props/the bard only ("terrain
    chunks later if it earns it" — its own words), the quality tiers
    (`detectQuality`) reduce `foliageDensity`/`viewDistance` for the WORLD
    only and never touch the bard/instrument/notation meshes, and
    `painterly.ts`'s per-material `fogScale` dial already exists
    specifically so the world can be veiled without veiling what the eye
    is meant to land on. The fog half does not hold: `uFogNear`/`uFogFar`
    (`RoadStage.ts`) are set once at scene construction from
    `TERRAIN_REACH` alone — no hour, no biome, no per-frame hook (unlike
    `dusk.ts`'s brightness curve, which already runs every frame) ever
    touches them, so the "one global near/far" the research names is
    exactly what ships today. Wrote the spec an enacting run should build
    against into `docs/color-script.md`'s new "Fog reach" section: per the
    script's own carries-the-frame table, night wants the shortest reach
    (its whole structure is "the darkest dark is everything beyond the
    fire"), dawn/golden want a longer one (value-led hours where light-
    filled air receding is the point), noon wants the treeline anchor kept
    close and clear (colour is the hour's one carrying mechanism, and fog
    desaturates before it helps), and riverside's water band is the one
    place the reach itself, not just its tint, plausibly needs a per-biome
    number since fog competing with the mirror would fight the biome's one
    guaranteed saturated read. Deliberately not wired — `uFogNear`/
    `uFogFar` being read once at construction rather than per frame makes
    per-hour authoring a real per-frame-update piece (most likely riding
    `dusk.ts`'s existing hook), and per-biome needs care that a biome-blend
    transition cannot pop the reach; both are engineering, not a constant
    swap, so left for the piece this spec is for. No runtime values
    changed, no code touched — docs only, matching task 166 piece 1's own
    split (write the script, enact it later). `npm test` 1397 green
    (unchanged), `npm run build` green (unchanged), `verify-all quick`
    (`shader-check`) PASS. No new runtime dependency. Remaining 193: wire
    the per-hour/per-biome fog reach against this spec.
    **Piece 2 done (2026-09-15, run 181) — the wiring, closing task 193.**
    New pure module `src/three/fogReach.ts`: `fogReachMultiplier(sunHeight)`
    is a single smooth curve (same `smooth01` shape `landKey.ts`/
    `valueFloor.ts` already use for their own hour bands) rather than eight
    discrete per-named-hour cases — night ramps up into a dawn/golden
    plateau spanning sun height 0.06-0.20 (covers golden's 0.12 and dawn's
    0.16 with no seam), then ramps back down into noon's own low by sun
    height 0.55. `fogReachAt(sunHeight, biome, terrainReach)` applies that
    multiplier to both `RoadStage.ts`'s original near/far constants (0.12×/
    1.47× `TERRAIN_REACH`) equally, so the treeline/ribbon-edge shape those
    two numbers were originally solved for never distorts — only how far
    out it sits moves; riverside gets a further ×1.15 on top, independent
    of the hour, so its water band's guaranteed-saturated read never
    competes with an encroaching fog edge. Wired into `RoadStage.render()`
    right where the land key already reads the frame's biome and hour, so
    `uFogNear`/`uFogFar` are now set every frame like every other sky-driven
    uniform in the file (`uSkyColor`, `uFogColor`, ...) instead of once at
    construction — the constructor's old one-time assignment (and the long
    comment justifying its two constants) is deleted outright rather than
    left as a stale initial default, since `render()` runs before every
    paint including the first. 10 new tests in `fogReach.test.ts`, checked
    against real named-hour sun heights (sky.ts's `SKY_KEYS`) rather than
    arbitrary points: deep night's own height gives `REACH_NIGHT` exactly,
    golden's and dawn's both give the same `REACH_HORIZON` plateau, noon's
    gives `REACH_NOON`, the three are ordered night < noon < horizon per
    the spec's own three claims, morning/afternoon land strictly between
    the plateau and noon, the curve never jumps more than a fine step could
    explain, and the near/far ratio holds at every hour. `npm test` 1407
    green (+10), `npm run build` green (934.62 KB vs 934.20 KB),
    `verify-all quick` (`shader-check`) PASS — a real browser now renders
    the fog edge moving with the hour, not just the sky dome's colour.
    No new runtime dependency. Closes task 193 end to end (both halves of
    art-quality.md recommendation 6).
194. ~~**The skylight-ambient-saturation lever.**~~ From
    `docs/color-script.md`'s noon section: "the skylight ambient's
    saturation at high sun (the shade-filling light is currently
    near-achromatic by the time ACES is done with it)" — named as the
    *cheapest* of task 166's three noon shadow-colour levers, but never
    the one shipped (piece 2 shipped `CAST_SHADOW_HUE`/
    `CAST_SHADOW_CHROMA_CAP` instead — a cast-shadow-only mechanism).
    Re-filed here (2026-09-15, run 182, task 166 piece 6's own audit)
    specifically so it stops being an unclosed "Remaining 166:" line
    that consolidation passes keep failing to promote — three in a row
    (pieces 3/4/5, runs 85/87/112) named it and none closed it, the
    same drift-miss shape art-quality.md's findings entry already
    documents for task 179.
    **What it actually is**: `skyLight` in `src/three/painterly.ts:1604`
    (`mix(uGroundBounce, uSkyColor, skyFacing) * AMBIENT_STRENGTH`) feeds
    every non-cast, form-shaded fragment via the `scatter`/`castGain`
    additive term at line 1749 — general shade richness, not the cast-
    shadow-specific rotation piece 2 already fixed. Its own saturation
    has never been touched.
    **Why it isn't a quick tune**: `skyLight` is read by at least three
    other calculations (`ambient`'s own mix, `castGainCeiling`'s
    denominator via `dot(skyLight, LUMA_W)`, and indirectly the
    `MODEL_SPLIT` cool key drawn from the same `uSkyColor`), so a
    saturation change needs to preserve luminance the way
    `CAST_SHADOW_HUE`'s own chroma-restore already does, and no
    standing instrument measures the thing it would change:
    `shadowcast.mjs` is cast-shadow-only by construction and
    `figground.mjs` measures figure-vs-surround, not lit-vs-shade. The
    right shape (task 166 piece 1's own precedent): build the
    measurement first — a lit-vs-shade saturation probe on a non-cast
    shaded face at noon, e.g. sampling a north-facing terrain slope or
    canopy underside outside any `shadowMask` — THEN try a
    luma-preserving chroma boost on `skyLight`, scaled by `sunAmount`
    (inverse of how `LOW_SUN_SCATTER` already scales by `lowSun`) so it
    stays out of the CARRYING hours (dawn/golden/night) task 166's own
    governance protects. No runtime change this piece — audit and
    re-filing only.
    **Piece 1 done (2026-09-15, run 183): the instrument itself,
    `tools/skylight-sat.mjs`.** Built exactly to the shape above — a
    lit-vs-shade saturation probe on terrain, outside any shadowMask,
    before touching the shader. Full technique and a real pitfall hit
    while building it (a debug shader's raw output gets ACES/LUT-graded
    by the finishing composite same as everything else, so the debug
    passes must call `renderer.render()` directly rather than
    `App.renderFrame()`) are in the tool's own header comment and
    `tools/README.md`'s new section — not repeated here.
    Run live against shadowcast.mjs's three pinned poses. The strict
    lit (painterly.ts band3, >=0.86)/shade (band1, <=0.46) two-bucket
    compare came back thin or empty at all three — noon especially,
    where the camera mostly frames sun-facing ground, so almost no
    in-frame terrain sits past *either* edge. Added a `litGradient` (five
    even luma bins across the full range) alongside the strict buckets
    so the shape is visible anyway. It is, and it's consistent across
    all three poses: saturation rises monotonically with how directly a
    face turns toward the sun — dawn 0.227 (shade, n=20271) → 0.365
    (n=464844) → 0.528 (n=89930); golden (09-phone-landscape) 0.384
    (shade, n=743) → 0.67 (n=111073) → 0.734 (n=8960); noon's two
    populated gradient bins 0.478 (n=70017) → 0.555 (n=726367). The
    color-script's suspicion holds with real numbers behind it now:
    `skyLight`'s ambient does read less saturated on a face it alone is
    lighting, at every hour tried, not just at noon. (Noon's own strict
    `lit` bucket, n=60, reads lower than its own gradient's top bin,
    n=726367 — almost certainly edge/highlight noise from a 60-pixel
    sample, not a real reading; trust the gradient's bins over a
    thin strict-bucket mean.)
    **Piece 2 tried and reverted (2026-09-16, run 184): the `sunAmount`
    gate leaks into the CARRYING hours it was supposed to stay out of,
    and the obvious patch doesn't close it.** Built exactly what piece 1's
    own "Next" note asked for — a luma-preserving chroma boost on
    `skyLight` (normalise to a hue direction at unit luminance, expand its
    deviation from grey by `mix(1.0, SKYLIGHT_SAT_BOOST, sunAmount)`,
    divide back to unit luminance) — and measured it with fresh
    `tools/skylight-sat.mjs` before/after runs rather than trusting the
    algebra. Two important things the measurement caught that a code
    review would not have:
    First, `shadeNonCast`'s sMean is exactly reproducible run-to-run on
    unmodified code (0.186 dawn, 0.285 golden, byte-identical across two
    separate baseline runs) — unlike noon's `litGradient` top bin, which
    swung 0.558-0.603 across two runs of the SAME boosted build with
    nothing else changed. That distinction matters: it means the shade
    bucket is a clean signal and any before/after delta there is real, but
    the noon `lit` numbers are too noisy (small in-frame sample, animation
    timing) to trust from one run each way — a limitation for whoever
    measures piece 3, not fixed here.
    Second, on that clean signal: the plain `sunAmount` gate moved dawn's
    shade saturation 0.186 -> 0.190 and golden's 0.285 -> 0.305/0.302
    (both repeated twice) — a real, repeatable leak into two of the three
    CARRYING hours task 194's own entry named to protect. The cause is
    geometric, not a typo: `sunFacing` (what `sunAmount` is built from) is
    a weighted sum of three smoothstep bands, and its ramp starts well
    below the `shadeNonCast` bucket's own `lit <= 0.46` edge — a fragment
    can sit inside "shade, non-cast" by this instrument's own definition
    and still carry `sunFacing`/`sunAmount` up to roughly 0.2-0.4, which is
    exactly enough for a 1.6x chroma multiplier to move something.
    Tried the obvious patch — multiplying the gate by the shader's
    in-scope `sunHeight` (`sunAmount * sunHeight`, the same per-frame
    scalar `foregroundTier`/`castShade`/`distanceFog` already ride for
    CARRYING-hour protection) — and it only dampens the leak
    proportionally, because `sunHeight` does not rank the hours the way
    the colour script's CARRYING/ENACTING split needs: painterly.ts's own
    CAST_SHADOW_HUE comment already records dawn's in-shader `sunHeight`
    as 0.59, HIGHER than golden's 0.44, so a plain `sunHeight` multiplier
    damps golden hour harder than dawn while still leaving both nonzero
    (measured: dawn 0.186 -> 0.187, golden 0.285 -> 0.292 — smaller, not
    gone). Checked whether `uLandKeyAmount` (landKey.ts) could be reused
    as a ready-made "zero at the CARRYING hours" signal instead, since it
    already exists as a uniform in scope here: rejected on reading its own
    header comment — it is deliberately NONZERO at dawn/golden/night (a
    per-hour colour-pull TARGET selector: biome-green at noon, the
    horizon's warm wash at low sun, the night sky's violet after dark),
    not a silencer, so wiring it in would reintroduce exactly the leak
    just measured, just recoloured.
    Reverted rather than shipped: task 166's governance is "no ground/sky
    spend" at the CARRYING hours, not "spend a little", and nothing tried
    this run reaches an honest zero there. `npm test`/`npm run build`
    stayed green throughout (the revert leaves the tree exactly at run
    183's state); no runtime dependency either way.
    **Next**: piece 3 needs an hour-aware gate this run didn't have time
    to build cleanly, not another per-fragment multiplier on the same
    variable. `docs/color-script.md`'s own hour list is keyed on
    `dayFraction` (`t`), not sun elevation — night 0.0, first light 0.2,
    dawn 0.28, morning 0.42, noon 0.55 (the designed hour), afternoon 0.7,
    golden 0.82, dusk 0.9 — so the honest fix is a small TS-side function
    (landKeyAmount's own shape is the right precedent: a smoothstep ramp
    between two `t` values, computed once per frame and passed in as a
    NEW uniform) that is exactly 0 across dawn/golden/dusk/night and rises
    only across morning/noon/afternoon, then gates `SKYLIGHT_SAT_BOOST`
    with THAT instead of `sunAmount * sunHeight`. Re-run
    `tools/skylight-sat.mjs`'s shade bucket specifically (the clean
    signal, not the noisy noon `lit` one) against dawn and golden before
    trusting any future attempt moved the right thing without leaking.
    **Piece 3 done, task 194 closed end to end (2026-09-16, run 186):
    the dayFraction-keyed gate, built exactly to the shape above.** New
    pure module `src/three/skylightGate.ts` (`skylightSatGate`): a
    plateau, not a single hump — zero up to dawn's own `dayFraction`
    (0.28), a smoothstep ramp to full by morning's (0.42), held through
    noon and afternoon, a smoothstep fall to zero by golden's (0.82).
    Both zero edges land exactly ON a named CARRYING hour's own value
    rather than approaching it asymptotically, so there is no hour where
    this reads as "a little" — task 166's rule is no spend, not reduced
    spend, at those hours. Wired as a new uniform, `uSkylightSatGate`,
    set once per frame in `RoadStage.render()` from `this.shownDayFraction`
    (the same value already fed to `skyStateAt`), gating the identical
    `SKYLIGHT_SAT_BOOST` chroma-expansion idiom piece 2 built (reintroduced
    in `painterly.ts`, unchanged from piece 2's own description: normalise
    to a hue direction at unit luminance, expand its deviation from grey by
    `mix(1.0, SKYLIGHT_SAT_BOOST, uSkylightSatGate)`, divide back to unit
    luminance).
    Verified two ways before trusting it, since piece 2's own lesson was
    that the algebra alone isn't enough. First, the boost's arithmetic in
    isolation (a plain Node script mirroring the shader): at gate 0 it is
    an exact no-op on a sample ambient colour (identical output, luminance
    0.06719 and HSV saturation 0.444 both unchanged); at gate 1 it raises
    saturation to 0.617 while holding luminance exactly at 0.06719 —
    confirms the mechanism itself is sound before blaming a pose for a
    null reading. Second, live against `tools/skylight-sat.mjs`'s own
    three pinned poses, rebuilt to compare the identical commit with and
    without this change via `git stash` (a real A/B, not a single-build
    before/after): dawn's `shadeNonCast` bucket — the clean, exactly-
    reproducible signal piece 2's own note established — reads 0.186 in
    both builds, byte-for-byte; golden's reads 0.288 baseline vs 0.285
    with the gate, inside the run-to-run jitter piece 1/2 already
    documented for that bucket. Both CARRYING hours the gate exists to
    protect show zero leak, the property piece 2 could not achieve with
    either `sunAmount` or `sunAmount * sunHeight`.
    Noon's own populated `litGradient` bins moved by noise-level amounts
    only (0.507 → 0.503 at n≈577k, 0.561 → 0.558 at n≈73k) — not a
    positive result. Not a defect either: this pinned pose's noon frame
    is overwhelmingly sun-facing ground (piece 1's own documented
    limitation — "the strict lit/shade two-bucket compare came back thin
    or empty at all three, noon especially"), where the `scatter`/
    `castGain` terms that actually consume `skyLight` are scaled near
    zero on a well-lit face by design — this pose was never going to show
    the boost's effect at noon regardless of whether the shader change
    works. Confirming the POSITIVE effect (not just the CARRYING-hour
    safety) needs a pose that genuinely frames non-cast shaded terrain at
    high sun, which none of the three pinned poses do — left as an
    instrument gap for whoever wants that side closed too, the same way
    piece 1 left the hue-rotation figure as a gap for task 166. `npm test`
    1415 green (+8 new, `skylightGate.test.ts`), `npm run build` green
    (936.86 KB vs 934.62 KB), `verify-all quick` (`shader-check`) PASS.
    No new runtime dependency.

195. **HUD corners are keyboard/screen-reader reachable.** Every
    interactive control in the game — the instrument case handle and the
    songbook handle, the two corners `Hud.ts`'s own header calls "the
    only thing[s] on the screen that take a tap away from the game" —
    was a bare `div` with a `pointerdown` listener: no `role`, no
    `tabIndex`, no `aria-label`, unreachable by Tab and inert on Enter/
    Space. A screen-reader or keyboard-only player had no way to open
    the case or the book at all. Not queued anywhere (the idea backlog
    is empty and the three open threads — task 173's real-device halves,
    wave 20, task 189's far-band lead — are all externally blocked; run
    186's HANDOFF confirms nothing else was live), so this run
    originated its own small, in-scope task rather than force one of
    those. Piece 1: the two persistent corners only (`instrumentBox`,
    `songBox`); the rows inside an open case/book, the quality toggle
    and bookmark switch inside the title-card/settings surfaces, and the
    page tap-to-dismiss are still pointer-only — flagged as piece 2
    below, not done here.
    **Piece 1 done (2026-09-17, run 187).** Both corners get
    `role="button"`, a descriptive `aria-label` (kept in sync with the
    readout text — `setInstrument`/`setSongbook` update it alongside
    `textContent`; the song corner's constructor-time default needed its
    own explicit label since `setSongbook`'s guard only fires on a
    *change* of text, and "Wandering" is also the starting text),
    `aria-expanded` reflecting `caseOpen`/`bookOpen`, and a `keydown`
    handler answering Enter and Space exactly like the existing
    `pointerdown` one (with `preventDefault` so Space doesn't also
    scroll the page). `tabIndex` and `aria-disabled` now track
    `pickable()`/`bookPickable()` in `applyPickable()` the same way
    `pointerEvents` already did, so a corner that isn't a handle right
    now (mid-busk, or nothing else in the case) drops out of tab order
    instead of sitting focusable and inert. No jsdom in this project's
    Vitest config (`environment: 'node'`), so this is DOM wiring with no
    pure-function surface to unit-test — verified live instead, the
    project's standing practice for this class of change: a throwaway
    Playwright script tabbed through the loaded page, confirmed both
    corners are reached with the correct role/label, and confirmed Enter
    opens (`aria-expanded` false → true) and Space closes it again (true
    → false) on both corners, zero console/page errors. `npm test` 1415
    green (unchanged — no logic touched), `npm run build` green (937.96
    KB vs 936.86 KB). No new runtime dependency. **Next**: piece 2 — the
    case/book row lists (built fresh each time they open, so the same
    `role="button"`/`tabIndex`/keydown treatment needs to live in
    whatever builds a row, not just the two corners) and the
    title-card's quality/bookmark controls.
    **Piece 2a done (2026-09-17, run 188): the case/book row lists.**
    Every real row (case entries, the two keepsake rows, book songs, the
    "turn the page" row) now gets `role="button"`, Enter/Space activation,
    and a `tabIndex` that tracks whether its stack is currently open —
    `bindRowActivation`, one shared helper called from both `buildCase`
    and `buildBook` instead of writing the same three lines four times.
    Heading rows (the songbook's shelf labels) are deliberately skipped —
    `SongEntry.heading`'s own doc comment already says "never tappable",
    so giving one a button role would be a lie a screen reader repeats.
    `setCaseOpen`/`setBookOpen` sync every row's `tabIndex` on open/close,
    the same way `applyPickable` already did for the corners, because a
    row's `tabIndex` is baked in at build time and toggling the stack
    doesn't always rebuild it (paging never does; re-opening after a
    change sometimes does).
    The live check this run wrote to verify it (Tab to a corner, Enter to
    open, Tab once more, check the focused row) caught a **real,
    independent bug** before it ever reached a player: `caseBox`/`bookBox`
    were appended to `this.root` *before* `instrumentBox`/`songBox` in the
    constructor, so their absolute positioning looked right but their
    place in Tab order — which follows DOM order, not screen position —
    put every row *before* the corner that reveals it. Tabbing forward
    from a freshly-opened corner could therefore never reach that corner's
    own rows; it skipped past them and, having no other stop, landed on
    `document.body`. Fixed by moving two `appendChild` call sites only
    (`caseBox` now appended right after `instrumentBox`, `bookBox` right
    after `songBox` — the disclosure-button-then-its-content order ARIA's
    own patterns use); nothing about their rendering changed, since both
    boxes are positioned absolutely regardless of DOM order. Re-verified
    live after the fix: Tab reaches the instrument corner, Enter opens the
    case, Tab reaches "Press a keepsake" with `role="button"`/`tabIndex`
    0, Space activates it and the case closes (`aria-expanded` back to
    `false`); same round-trip for the songbook corner into its first song
    row, Enter this time. No jsdom in this project (`environment: 'node'`
    in the Vitest config), so this is DOM wiring with no pure-function
    surface — verified live only, per the project's standing practice.
    `npm test` 1415 green (unchanged — no logic touched), `npm run build`
    green (938.51 KB vs 937.96 KB). No new runtime dependency. **Next**:
    piece 2b — the title-card's quality/bookmark controls (and its "go"/
    "book" doors, `showSheet`'s doors, and the page's tap-to-dismiss),
    still pointer-only.
    **Piece 2b done (2026-09-17, run 189): the title card's four doors,
    split down further.** Piece 2b's own scope as run 188 named it bundled
    three different surfaces — the title card, `showSheet`, and `pageBox`
    — and they turned out not to be one shape: the title card's doors are
    plain always-interactive rows (exactly `bindRowActivation`'s existing
    contract), but `showSheet` can render with zero doors at all (the Book
    Two invitation card), which needs a keyboard path to dismiss with no
    row to land on — a real design question (focus target? `Escape`?), not
    a five-minute wiring job — and `pageBox`'s "tap-to-dismiss" is a
    background handler behind existing pointer-only door rows (`walkOn`,
    the postcard press, the other-bookmark row) that piece 2b's own wording
    never actually named, so fixing just the background without those rows
    would be a half-measure. Rather than force all three into one run, this
    run took the title card alone — same "too big, take the first piece"
    call every earlier task-195 split made — and re-files the rest as piece
    2c below.
    Shipped: `go`, `book`, and (when present) `bookmark`/`quality` in
    `showTitleCard` now each get `role="button"`, `tabIndex` 0, and
    Enter/Space activation via `bindRowActivation` itself — no new helper,
    since every title-card door is interactive for exactly as long as the
    card exists at all (no open/closed stack to track), so the call site
    just passes `true` where a case/book row would pass its live open
    state. `go`'s keyboard activation calls `dismiss()` directly (mirroring
    the veil's own "tap anywhere" pointerdown bubble, which is how `go`
    already worked for a pointer); `book` dismisses and calls `onSongbook`;
    `bookmark`/`quality` call their own door callback with no dismiss,
    matching their existing pointerdown handlers exactly. `bindRowActivation`'s
    doc comment now describes both use shapes instead of only the
    case/book one.
    Verified live (no jsdom in this project, same standing practice as
    every earlier piece): a throwaway harness page importing `Hud` directly
    and calling `showTitleCard` with all four doors present (avoids needing
    to fake a returning-player's `localStorage` journey record just to
    reach the real app's own call site) — confirmed Tab reaches the four
    doors in order (`go` → `book` → `bookmark` → `quality`), each carries
    `role="button"`/`tabIndex` 0, Enter on `book` fires `onSongbook` and
    removes the veil, Space on `quality`/`bookmark` fires their own
    callback without dismissing, and Enter on `go` fades the veil to
    opacity 0 and removes it from the DOM after its own 700ms timeout —
    zero console/page errors throughout. `npm test` 1415 green (unchanged
    — no logic touched), `npm run build` green (938.61 KB vs 938.51 KB).
    No new runtime dependency.
    **Piece 2c done (2026-09-18, run 190): `pageBox`'s three door rows.**
    Piece 2c's own scope as run 189 named it still bundled two shapes that
    don't split the same way: `showSheet`'s doors (where the zero-doors
    case needs an actual design answer for how a keyboard user dismisses a
    veil with nothing to land on) and `pageBox`'s two halves — the three
    existing door rows inside it (`walkOn`, the postcard press, the
    other-bookmark row), which are plain always-interactive rows exactly
    like the title card's, and the background tap-to-dismiss itself, which
    is the same "nothing to land on" design question `showSheet` has. Took
    the mechanical half only — the three rows — and re-files the shared
    design question as piece 2d below, same "too big, take the first
    piece" call every earlier split of this task made.
    Shipped: `walkOn`, the postcard press, and the other-bookmark row in
    `showPage` each get `role="button"`, `tabIndex` 0, and Enter/Space
    activation via `bindRowActivation`, `initiallyOpen` always `true` for
    the same reason the title card's doors used `true` — each row exists
    only while the page itself is showing, no separate stack to track.
    Each row's existing `pointerdown` handler and its new keyboard handler
    now call one shared closure (`takeWalkOn`/`pressPostcard`/
    `turnToOther`) instead of duplicating the handler body, so the two
    input paths can't drift apart. `hidePage()` did NOT already sync these
    rows' `tabIndex` back to `-1` the way `setCaseOpen`/`setBookOpen` do
    for case/book rows — unlike those, `pageBox`'s rows are rebuilt fresh
    on every real `showPage()` call (`replaceChildren` at its top), so the
    gap only matters between a `hidePage()` and the next `showPage()`,
    but a folded page can sit that way indefinitely (walk on, never
    reopen the page before the next fire) — a real, if narrow, Tab trap,
    so `hidePage()` now walks `pageBox.children` and drops any
    `role="button"` row's `tabIndex` to `-1`, the same idiom
    `setCaseOpen`/`setBookOpen` already use for their own rows.
    No jsdom in this project (`environment: 'node'` in the Vitest config),
    so this is DOM wiring with no pure-function surface — verified live
    only, per the project's standing practice for every piece of task 195
    so far: a throwaway harness page (not committed) importing `Hud`
    directly and calling `showPage` with a `walkOn` door, a festival line
    (which gates both the postcard and other-bookmark rows), `onWalkOn`/
    `onPostcard`/`onOtherPage` all registered. Confirmed, via Playwright
    against a `vite` dev server: Tab reaches all three rows in document
    order with `role="button"`/`tabIndex` 0; Enter on `walkOn` fires the
    handler and folds the page (`isPageOpen` false afterward); Space on
    the postcard row and Enter on the other-bookmark row each fire their
    own callback exactly once; after `hidePage()`, every `role="button"`
    element on the page (the two HUD corners included) reads `tabIndex`
    `-1`, confirming the fix closes the trap rather than merely not
    breaking anything. Zero console/page errors (one incidental 404 for
    the harness page's own missing favicon, reproduced identically with
    and without any keyboard interaction, so unrelated to this change).
    `npm test` 1415 green (unchanged — no logic touched), `npm run build`
    green (938.80 KB vs 938.61 KB). No new runtime dependency.
    **Piece 2d done (2026-09-18, run 191): the shared dismiss answer,
    landed on both instances.** Reading `showSheet` before touching it
    found a second, previously-unflagged gap alongside the zero-doors
    question: its door rows (used by the post-festival choice and the
    Book Two invitation) had never actually been wired with
    `bindRowActivation` at all — only `pointerdown` — unlike the title
    card's doors piece 2b already handled. Piece 2d's scope therefore
    covers three things, not two, but all three share one answer, so
    they shipped together rather than splitting again: **Escape
    dismisses**, always, matching what a pointer already does by tapping
    anywhere on the veil/page background; and when a sheet has zero doors
    the veil itself becomes the one focusable, announced thing, so a
    keyboard user isn't left with nothing to land on.
    Shipped: `showSheet`'s door rows now get `bindRowActivation` (`true`
    for the same reason the title card's doors do — no stack, interactive
    for as long as the sheet exists), so Tab/Enter/Space reach them for
    the first time. A `keydown` listener on the veil answers `Escape` by
    calling `dismiss()` regardless of which door (if any) has focus, since
    it bubbles up from any child. When `options.doors` is empty, the veil
    itself additionally gets `role="button"`, `tabIndex` 0, an
    `aria-label` built from the sheet's own title ("Book Two awaits. Press
    Enter to continue."), an Enter/Space handler alongside the Escape one,
    and is focused programmatically once its fade-in starts — the
    "focused container plus Escape" option piece 2b's note raised, chosen
    over a synthetic leading "close" row because the veil already reads
    as the one thing on screen; a fake row would be announcing a control
    that doesn't otherwise exist. `pageBox` (the campfire page, piece 2c)
    gets the same `Escape`-to-`hidePage()` listener, added once in the
    constructor since the box itself persists across `showPage()` calls;
    its existing three door rows don't change, and pressing Escape while
    one of them has focus still folds the page rather than activating it,
    since the veil-family idiom is "Escape always means leave, whatever
    has focus."
    No jsdom in this project, so verified live per task 195's standing
    practice — a throwaway harness (not committed) importing `Hud`
    directly, driven with Playwright against a `vite` dev server across
    five fresh page loads (a real, if Playwright-specific, quirk surfaced
    mid-verification: removing a *focused* element from the DOM without
    an intervening click leaves Chromium's synthetic Tab dispatch stalled
    on `document.body` for the rest of that page session — confirmed by
    reproducing it in isolation and clearing it with an explicit
    `document.body.focus()`, so each scenario below used its own fresh
    page rather than chaining, and no player-facing focus trap is
    implicated): (1) a zero-doors sheet auto-focuses the veil
    (`role="button"`, `tabIndex` 0, the built label) and `Escape` removes
    it; (2) a doors sheet Tabs through both doors in order and `Enter` on
    the first fires only that door's `onPick`; (3) the same sheet's
    `Escape` removes it with neither door's `onPick` firing; (4) the
    page's `walkOn` door is reached by `Tab` and `Escape` folds the page
    (`isPageOpen` false) without firing `onWalkOn`; (5) `Escape` still
    folds the page with that same door focused, confirming the bubble
    path. Zero console/page errors throughout (one incidental favicon 404
    from the bare harness page, unrelated). `npm test` 1415 green
    (unchanged — no logic touched, this is DOM wiring), `npm run build`
    green (939.28 kB vs 938.80 kB, well inside the 5 MB budget). No new
    runtime dependency.
    **Task 195 is now closed end to end**: every interactive surface in
    the HUD (the two corners, case/book rows, the title card's doors,
    `showSheet`'s doors and its zero-doors dismiss, and the page's rows
    and background-equivalent dismiss) is keyboard- and
    screen-reader-reachable. Nothing left queued under this task; the
    next run should pull from the idea backlog or the v1.3/art-quality
    threads per the live-queue note below.

196. ~~**Respect `prefers-reduced-motion` for the Hud's decorative chrome.**~~
    Not queued anywhere — same situation run 187 named for task 195: the
    idea backlog is empty and every standing thread (task 189's far-band
    lead, wave 20, task 173's real-device halves, task 179's residual,
    task 184's problem 2) is parked or blocked on a human call, re-checked
    live this run (wave 20's network block: still 403 on both hosts,
    unchanged — see STATE.md's Blocked on human). A genuine, freshly-found
    gap instead: `matchMedia`/`prefers-reduced-motion` was never read
    anywhere in this codebase, so the veil/sheet/page fades and the
    staggered case/book row reveals in `src/ui/Hud.ts` (a dozen-odd CSS
    `transition: opacity … ease` declarations, 320ms-900ms) run at full
    speed for a player whose OS says to minimize interaction-triggered
    motion — WCAG 2.3.3. The walk itself (the scrolling road, the WebGL
    scene, the dusk cycle) is untouched by construction: none of it is a
    CSS `transition`, it is drawn every frame by `App.ts`'s Three.js loop
    regardless of this media query, so the one mechanic DESIGN.md asks to
    get right is never at stake here — this task can only reach decorative
    chrome, not gameplay.
    **Done (2026-09-19, run 193).** One rule, `index.html`'s existing
    `<style>` block: `@media (prefers-reduced-motion: reduce) { #game *
    { transition-duration: 0.01ms !important; transition-delay: 0ms
    !important; } }`. `0.01ms`, not `0s`/`none`: several call sites key a
    `window.setTimeout` off the same duration their CSS transition uses
    (the veil's 700ms fade-then-`remove()`, for one) — a `transitionend`
    listener or a zero-duration transition can fail to fire in some
    browsers, and this project has no reason to bet an existing DOM-removal
    path on that edge case when a fixed timeout is already doing the real
    work regardless of how fast the CSS gets there. Scoped to `#game *`
    (the Hud's root and every row it builds live under `#game`, alongside
    the canvas) rather than a bare `*`, so a future non-Hud page element
    wouldn't be silently swept in by a rule written for this one tree. No
    `src/` change, no new logic, so `npm test` stays at 1415 green
    (unchanged) and no unit test was added — same call task 195's every
    piece made for DOM-only work with nothing pure to assert on. Verified
    live instead, the standing practice: a throwaway Playwright script
    (not committed) loaded the production preview twice, once with
    `page.emulateMedia({ reducedMotion: 'no-preference' })` and once with
    `'reduce'`, tapped past the title veil in each, and read
    `getComputedStyle(...).transitionDuration` off the first Hud element
    carrying one — `0.9s` normal, `0.00001s` reduced, zero console/page
    errors in either run. `npm run build` green (939.28 kB JS, byte-
    identical — the change is HTML-only; `dist/index.html` itself grew a
    few hundred bytes, nowhere near the 5 MB budget). No new runtime
    dependency.

197. ~~**Free play screen's own controls are keyboard/screen-reader
    reachable.**~~ Task 195 wired every interactive control it named — the
    Hud corners, case/book rows, the title card's doors, `showSheet`, and
    `pageBox` — but `src/ui/freePlayScreen.ts` (the "position → sound →
    name" teaching screen task 176 built, not part of task 195's own
    survey) was never touched: the record button (●/■), the close mark
    (×), the label-style toggle ("Try solfège…"/"Back to letters…"), the
    name dialog's Save/Cancel, and the "keep tapping" recovery link are
    all bare `div`s with only a `pointerdown` listener, same gap task 195
    piece 1 found and fixed on the two Hud corners. Not queued anywhere —
    same situation runs 187 and 193 named: the idea backlog is empty and
    every standing thread (task 189's far-band lead, wave 20, task 173's
    real-device halves, task 179's residual, task 184's problem 2) is
    parked or blocked on a human call. The tap-anywhere staff ladder
    itself is deliberately OUT of scope: arrow-key stepping through its
    thirteen positions is a real design question (how far a press moves,
    whether it wraps), not a mechanical role/tabIndex fix, and belongs in
    its own piece if ever picked up.
    **Done (2026-09-19, run 194).** Exported `Hud.ts`'s existing
    `bindRowActivation` helper (task 195's own Enter/Space-plus-role
    wiring, previously private to that file) and called it on all six
    controls above, reusing the pattern rather than re-implementing it —
    `freePlayScreen.ts` already imports `BOOK_FACE` from `./Hud`, so
    cross-module reuse has precedent here. Added `aria-label`s to the two
    icon-only, state-dependent controls (`●`/`■` → "Start recording"/"Stop
    and save recording", updated everywhere `renderRecordUI` sets the
    glyph; `×` → "Close free play"); the other four already carry
    self-describing text ("Save", "Cancel", "keep tapping", "Try
    solfège…"/"Back to letters…") the way `keepTapping`'s own doc comment
    already called out, so no extra label was added there. All six pass
    `initiallyOpen: true` to `bindRowActivation`, the same "veil door"
    case task 195 piece 2b used for the title card's rows: each one exists
    only while the screen (or, for Save/Cancel, the name dialog) is shown,
    with no open/closed stack to track — `display: none`/`visibility:
    hidden` on the dialog and the record button during naming already
    keep a hidden control out of Tab's own path, confirmed live rather
    than assumed. No jsdom in this project, so verified live per this
    task's own standing practice: a throwaway Playwright script (not
    committed) opened free play, tabbed through the four always-visible
    controls confirming role/tabIndex/aria-label and that Tab does NOT
    reach Save/Cancel while the name dialog is closed; pressed Enter on
    the record button and confirmed both the glyph and its aria-label
    flip to the recording state; tapped 20 notes (pointer, not
    keyboard — the ladder itself is this task's named exclusion), re-found
    the record button by Tab and pressed Space to stop, confirming the
    name dialog actually opens (by computed `display`, not element
    existence — the input is always in the DOM); then re-found Cancel by
    Tab and pressed Enter, confirming the dialog closes again. Zero
    console/page errors throughout. `npm test` 1415 green (unchanged — DOM
    wiring only, nothing pure to assert on, same call every task 195 piece
    made). `npm run build` green (939.77 kB vs 939.28 kB — six small
    `setAttribute`/`addEventListener` call sites, no new import to weigh
    it down). No new runtime dependency.
198. ~~**The import-song dialog's own controls are keyboard/screen-reader
    reachable.**~~ Task 195 covered `Hud.ts`, task 197 covered
    `freePlayScreen.ts`, but `src/ui/importSongDialog.ts` (the songbook's
    "Import a song" door, task 177/178) was never in either survey — it is
    a third, separate DOM class, not a submodule of the other two. Its
    "OK" (the declined-kindly message), "Save"/"Cancel" (the naming step),
    are bare `div`s with only a `pointerdown` listener, the same gap for a
    third time; its scrim also had no Escape-to-dismiss, the same reach
    task 195 piece 2d gave `Hud.ts`'s `pageBox`. Not queued anywhere —
    same situation runs 187/193/194 named: the idea backlog is empty and
    every standing thread (task 189's far-band lead, wave 20, task 173's
    real-device halves, task 179's residual, task 184's problem 2) is
    parked or blocked on a human call; re-checked live this run before
    picking a task — wave 20's two reference hosts and a plain Wikipedia
    fetch (the fourth-forest-song source) both still return
    `EGRESS_BLOCKED`, and the GitHub MCP tool list still carries no tag/
    release write call, so nothing moved on any of the four.
    **Done (2026-09-20, run 196).** Imported `Hud.ts`'s `bindRowActivation`
    (already exported and reused by `freePlayScreen.ts`) and called it on
    all three buttons; their own visible text ("OK", "Save", "Cancel")
    already serves as the accessible name, so no separate `aria-label` was
    needed the way task 197's icon-only controls required one. Added an
    `overlay`-level `keydown` listener answering Escape, matching
    `Hud.ts`'s `pageBox` pattern exactly (task 195 piece 2d) — it bubbles
    from whichever child (a button, or the name `<input>`) currently holds
    focus. No jsdom in this project, so verified live: a throwaway
    Playwright script (not committed) opened the songbook, turned to its
    second page (where the import row pages to once eight songs fill the
    first — a real thing this run learned about `buildBook`'s paging, not
    assumed), fed the file input a deliberately-invalid file to reach the
    declined-kindly panel, confirmed the OK row carries `role="button"`/
    `tabIndex=0`, confirmed Tab reaches it and Enter closes the panel, then
    reopened the same panel and confirmed Escape (with focus inside the
    dialog) closes it too. Zero console/page errors throughout. The naming
    step's Save/Cancel reuse the identical helper already proven correct
    by the other two rows in the same file, so it was wired but not
    separately live-tested — reaching it needs a real parseable MIDI/
    MusicXML file, out of proportion to a mechanical role/tabIndex/Escape
    fix already exercised twice this run on the same three-line pattern.
    `npm test` 1415 green (unchanged — DOM wiring only, nothing pure to
    assert on, same call every prior piece of this arc made). `npm run
    build` green (939.94 kB vs 939.77 kB — one new import, three
    `bindRowActivation` calls, one `keydown` listener). No new runtime
    dependency. With this, every DOM-built overlay/dialog class in `src/ui/`
    (`Hud.ts`, `freePlayScreen.ts`, `importSongDialog.ts`) now shares the
    same keyboard/screen-reader reach convention.

199. ~~**`tools/README.md` had drifted from `tools/` itself.**~~ Not queued
    anywhere — same situation runs 187/193/194/196 named: the idea backlog
    is empty and every standing thread (task 189's far-band lead, wave 20,
    task 173's real-device halves, task 184's problem 2) is parked or
    blocked on a human call; re-checked live this run before picking a
    task — `WebFetch` against `ashorthike.com`, `store.steampowered.com`,
    and a plain Wikipedia page all still return `EGRESS_BLOCKED`, no
    change from run 196. With the accessibility arc (tasks 195-198) run
    dry — every DOM-built dialog class in `src/ui/` already covered — this
    run looked at doc/tooling accuracy instead: a plain diff of every
    filename in `tools/` against `tools/README.md`'s own `## ` section
    headers found three real, substantial scripts with no section at
    all — `shadowcast.mjs` (task 183, the frozen-frame sun-off/caster-
    ablation instrument that `skylight-sat.mjs`'s own section already
    leans on by name without ever describing it), `headgap.mjs` (task
    184, the notehead-overlap-by-pixel instrument STATE.md's run-192
    handoff cites by name), and `make-icons.mjs` (task 171, the pure-Node
    PNG-icon generator the PWA install bundle depends on) — genuinely
    undocumented, not merely under-cross-referenced; grep for each name
    inside `tools/README.md` before this run found either zero hits
    (`make-icons`) or only passing mentions from *other* sections
    (`shadowcast`, `headgap`), never a section of their own.
    **Done (2026-09-20, run 197).** Read all three scripts in full (not
    just their header comments) and wrote a `## ` section for each,
    matching the existing sections' density, cross-referencing style and
    honesty about scope and limitations — e.g. `shadowcast.mjs`'s section
    names the exact three questions it answers (who casts a streak, what
    it looks like photometrically, how soft the penumbra is) and notes
    that `skylight-sat.mjs` reuses its sun-off diff as a shadow mask
    rather than re-deriving one; `make-icons.mjs`'s section opens by
    flagging that it is the one script in the directory with no
    Playwright/browser dependency at all, so a reader following the
    Setup instructions above it doesn't go looking for a preview server
    it never touches. Placement: `shadowcast.mjs` went immediately before
    `skylight-sat.mjs` (task order 183 before 194, and the direct
    by-name reference already ran the other way); `headgap.mjs` and
    `make-icons.mjs` went at the end, after `shot.mjs`, since neither has
    a natural neighbor among the lighting/hue instruments the middle of
    the file is organized around. Pure documentation — no application
    code, test, or build config touched, so neither this project's
    Playwright-verification practice (DOM changes) nor new Vitest
    coverage (logic changes) applies; verified instead by re-diffing
    every filename in `tools/` against the README's section headers
    after the edit (18 scripts, 18 sections, exact 1:1 match, confirmed
    with `grep -n "^## \`" tools/README.md`) and by re-reading
    `verify-all.mjs` itself against its own README section to confirm
    the "two checks" description is still accurate (it is — `shader-
    check` and `frame-quality` remain the only two). `npm test` 1415
    green (unchanged — no test-relevant file touched). `npm run build`
    green (939.94 kB, byte-identical to run 196's number — a Markdown
    file isn't part of the Vite bundle or the `make-icons.mjs` prebuild
    step). No new runtime dependency. One acknowledged limitation: this
    pass only checked *presence* of a section per script, not whether
    every existing section is still accurate against its script's
    current behavior end to end — that broader audit is a bigger task
    than this run's one-mechanical-gap budget, and is worth flagging as
    a future candidate if `tools/` keeps growing without README upkeep
    alongside it.

200. ~~**`docs/research/mobile-friendly.md`'s "Honest summary" still said
    `index.html` lacked `viewport-fit=cover`/safe-area handling.**~~ Not
    queued anywhere — same situation runs 187/193/194/196/197 named: the
    idea backlog is empty and every standing thread (task 189's far-band
    lead, wave 20, task 173's real-device halves, task 179's residual,
    task 184's problem 2) is parked or blocked on a human call; re-checked
    live this run before picking a task — `WebFetch` against
    `en.wikipedia.org` still returns `EGRESS_BLOCKED` and the GitHub MCP
    tool list still carries no tag/release write call, so nothing moved on
    any of the four. Task 199's own closing note flagged a broader
    "accuracy of existing sections, not just presence" audit as a future
    candidate; this run picked exactly that shape of gap in a different
    doc. Reading `docs/research/mobile-friendly.md`'s own "Honest summary"
    paragraph (the file's first section, written 2026-07-31, before any of
    its buildout recommendations shipped) against the current codebase
    found one sentence flatly false: "Notched iPhones need
    `viewport-fit=cover` plus `env(safe-area-inset-*)`, which index.html
    does not yet have." `index.html`'s viewport meta has carried
    `viewport-fit=cover` since recommendation 1/2's buildout run, and
    `Hud.ts` reads all four `env(safe-area-inset-*)` values into its
    corner padding — both confirmed by reading the live files, not
    assumed from the recommendation list's own closed status. The
    paragraph was never revisited when that work shipped, even though
    STATE.md's run-180 handoff already recorded the file's whole buildout
    list as closed.
    **Done (2026-09-20, run 198).** Rewrote the one stale sentence in
    place: it now states plainly that safe-area handling shipped
    (`index.html`'s `viewport-fit=cover`, `Hud.ts`'s four `env()` reads)
    and names the gap honestly — the claim was wrong for roughly three
    months (2026-09-04 through today) because this summary paragraph sits
    above, not inside, the file's own "Findings from shipped work" section
    that consolidation runs keep current. Did not touch the "untested
    quality tiers ... no phone has ever validated" sentence two lines
    later — that one is still true, since task 173's real-device half
    remains parked on hardware this environment doesn't have. Left the
    "Findings from shipped work" section itself untouched, since its own
    heading reserves it for consolidation-run appends (next due ~205) and
    this is a plain prose correction, not a new finding about a shipped
    mechanism. Docs-only change — no application code, test, or build
    config touched, so neither this arc's Playwright-verification practice
    nor new Vitest coverage applies; verified by re-reading `index.html`
    and `src/ui/Hud.ts` directly to confirm the corrected claim, and by
    grepping the rest of the file's "Honest summary" section for other
    present-tense claims that might have gone stale the same way (the
    Android/quality-tier sentence checked and left alone as still
    accurate). `npm test` 1415 green (unchanged — no test-relevant file
    touched). `npm run build` green (939.94 kB, byte-identical to run
    197's number — a Markdown file isn't part of the Vite bundle). No new
    runtime dependency.

201. ~~**`.github/workflows/headless-checks.yml`'s own top comment still said
    the headless suite was down to one check, no `quick` subset.**~~ Not
    queued anywhere — same situation runs 187/193/194/196/197/198 named:
    the idea backlog is empty and every standing thread (task 173's two
    real-device halves, wave 20/the fourth-forest-song transcription, the
    v0.1 git tag, task 189's far-band lead and task 184's problem 2) is
    parked or blocked on a human or on infrastructure this environment
    doesn't have; re-checked live this run before picking a task —
    `WebFetch` against `en.wikipedia.org` still returns `EGRESS_BLOCKED`
    and the GitHub MCP tool list still carries no tag/release write call
    (only the read-only `get_tag`/`get_release_by_tag`/`get_latest_release`
    trio), so nothing moved on either. Run 198's own handoff flagged a
    candidate shape of drift to watch for ("a doc's own framing/intro prose
    going stale after the thing it describes changed elsewhere") and named
    the research docs as the likely next place to find it; reading
    `README.md`'s own CI description against the actual workflow files
    turned up the same shape of drift in a different file instead.
    `.github/workflows/headless-checks.yml`'s top comment block said "the
    suite is down to one (`shader-check`) until more get written against
    the new game, so there is currently no separate 'quick' subset" — wrong
    on both counts against `tools/verify-all.mjs`'s current `CHECKS` array
    and its own header comment: `frame-quality.mjs` joined `shader-check`
    in Run 45 (two checks, not one, confirmed by reading the array
    directly), and `verify-all.mjs` does take a `quick` CLI argument that
    skips whichever checks are marked `slow` there — `frame-quality` is the
    one so marked — this workflow simply never passes it, so its `quick`
    job name runs the full two-check set every time. The comment predates
    Run 45 and was never revisited when `frame-quality.mjs` shipped, the
    same failure-to-revisit-prose shape task 200 found in
    `mobile-friendly.md`.
    **Done (2026-09-21, run 199).** Rewrote the comment block in place to
    state both checks by name, cite `verify-all.mjs`'s own header comment
    as the source of truth for the Run 45 join date, and explain the
    `quick`-argument mechanism accurately (it exists in the tool, this
    workflow just doesn't use it) rather than denying it exists. Grepped
    the rest of the repo for the same phrasing ("down to one", "only
    survivor", "the one survivor") to check for the same stale claim
    elsewhere — the only other hits were unrelated numbered-backlog prose
    in ROADMAP.md/STATE.md about idea-backlog counts, not this tooling
    claim, so no second file needed the same fix. CI-config comment only —
    no application code, test, or build config behavior touched (the
    workflow's actual steps, triggers, and job name are unchanged; only the
    prose above them was corrected), so neither this project's Playwright-
    verification practice nor new Vitest coverage applies; verified by
    reading `tools/verify-all.mjs` directly (its `CHECKS` array and its own
    already-accurate header comment) rather than by running the workflow
    itself, since GitHub Actions doesn't run inside this environment.
    `npm test` 1415 green (unchanged — no test-relevant file touched).
    `npm run build` green (939.94 kB, byte-identical to run 198's number —
    a workflow YAML file isn't part of the Vite bundle). No new runtime
    dependency.

202. ~~**`tools/README.md` had drifted from the scripts it describes, not
    just by omission (task 199) but by accuracy.**~~ Not queued anywhere —
    same situation runs 187/193/194/196/197/198/199 named: the idea backlog
    is empty and every standing thread (task 173's two real-device halves,
    wave 20/the fourth-forest-song transcription, the v0.1 git tag, task
    189's far-band lead and task 184's problem 2) is parked or blocked on a
    human or on infrastructure this environment doesn't have; re-checked
    live this run before picking a task — `WebFetch` against
    `en.wikipedia.org` still returns `EGRESS_BLOCKED` and the GitHub MCP
    tool list still carries no tag/release write call (only the read-only
    `get_tag`/`get_release_by_tag`/`get_latest_release`/`list_tags`
    quartet), so nothing moved on either. Run 199's own handoff dispatched
    an Explore agent to audit whether every `tools/README.md` section still
    matches its script's current behaviour end to end, and two of its
    findings were already spot-checked as real before this run started:
    the `## frame-quality.mjs [only]` section said the check samples "six
    fixed poses (four times of day plus both phone aspect ratios)", but
    `frame-quality.mjs`'s own `POSES` array (lines 111-135) has seven
    entries — `morning`, `noon`, `noon-village` (task 182's village-noon
    control pose, added without the section's opening count ever being
    revisited), `golden`, `night`, `phone-portrait`, `phone-landscape`; and
    the `## shader-check.mjs` section said the check "renders the smoke
    stage at four times of day", but `SmokeStage` does not exist anywhere
    in `src/` (`grep -rn "SmokeStage" src/` — zero hits) — it is the
    removed class `shader-check.mjs`'s own header comment already documents
    as replaced by `RoadStage`, which `window.bard.stage` actually is. Both
    are the same "presence yes, accuracy no" gap task 199's closing note
    flagged as a future candidate, confirmed by reading the source files
    directly rather than trusting either the README or the agent report.
    **Done (2026-09-21, run 200).** Rewrote both passages in place:
    `frame-quality.mjs`'s section now says "seven fixed poses (morning,
    noon, a village-biome noon, golden hour, and night, plus both phone
    aspect ratios)"; `shader-check.mjs`'s section now says the check
    "renders whatever `window.bard.stage` currently is (`RoadStage` — the
    game has no `SmokeStage` any more, see this script's own header
    comment) at four times of day". Left the Explore agent's third,
    lower-confidence item (`make-icons.mjs`'s section implying the PNGs
    carry a rounded rect the code deliberately omits) for a future run to
    judge, since it needs reading `make-icons.mjs` fresh rather than
    reusing a spot-check already done. Docs-only change — no application
    code, test, or build config touched, so verified by re-reading
    `tools/frame-quality.mjs` and `tools/shader-check.mjs` directly rather
    than by running either script. `npm test` 1415 green (unchanged — no
    test-relevant file touched). `npm run build` green (939.94 kB,
    byte-identical to run 199's number — a Markdown file isn't part of the
    Vite bundle). No new runtime dependency.

203. ~~**`tools/README.md`'s `make-icons.mjs` section claimed the PNG icons
    carry a rounded rect they deliberately don't.**~~ Task 202's own
    done-note left this as its third, lower-confidence item — the section
    said the script "renders the favicon mark (a rounded rect and two
    concentric circles)" to the three PNG icons, needing a fresh read of
    `make-icons.mjs` to judge rather than reusing an old spot-check.
    **Done (2026-09-21, run 201).** Read `tools/make-icons.mjs` in full:
    its own header comment says the PNGs are full-bleed square with no
    rounded corners at all — deliberately, for two platform reasons
    (iOS composites its own rounded mask over `apple-touch-icon`, so a
    transparent-cornered icon shows a black-framed square instead; the
    manifest's `purpose: "any maskable"` needs an edge-to-edge background
    so a masking shape can crop it safely) — and only the two concentric
    circles carry over from the SVG mark. Cross-checked against
    `index.html`'s inline favicon SVG directly: it does draw
    `<rect ... rx='6' .../>` plus the two circles, confirming the rounded
    rect is real in the SVG and genuinely absent from the PNGs, not a
    docs typo in the other direction. Rewrote the section's opening
    sentence to say what the PNGs actually render (full-bleed square
    background, two circles, no rounded corners) and why, citing both
    `index.html`'s SVG and the script's own header comment so a future
    reader can re-verify without re-reading the whole file. Docs-only
    change — no application code, test, or build config touched, so
    verified by re-reading `tools/make-icons.mjs` and `index.html`'s
    favicon `<link>` directly rather than running either. `npm test`
    1415 green (unchanged — no test-relevant file touched). `npm run
    build` green (939.94 kB, byte-identical to run 200's number — a
    Markdown file isn't part of the Vite bundle or the `make-icons.mjs`
    prebuild step, and the icons themselves are still byte-identical
    since the script itself wasn't touched). No new runtime dependency.
    This closes out all three items task 199/202's README audit found;
    a future run should re-diff `tools/` against the README fresh rather
    than assuming this pass caught everything, since new scripts keep
    landing.

204. ~~**`tools/verify-all.mjs`'s own header comment carried the identical
    stale "six posed frames" claim tasks 199-203's README audit already
    fixed in `tools/README.md`, in a second copy of the same sentence the
    audit never looked at.**~~ `tools/frame-quality.mjs`'s `POSES` array
    (line 111 onward) has seven entries — morning, noon, noon-village,
    golden, night, phone-portrait, phone-landscape — since task 182 added
    `noon-village` as its own gated pose; `verify-all.mjs`'s header
    comment (line 26) still said "six posed frames," present in that
    wording since the file's first commit (`git log -p -L 20,27` on the
    line) and never touched when `tools/README.md`'s twin sentence was
    corrected. **Done (2026-09-22, run 202).** Confirmed the count by
    reading `frame-quality.mjs`'s `POSES` array directly (seven named
    entries) and confirmed `tools/README.md`'s own already-fixed text
    ("seven fixed poses," `README.md:98`) to rule out the README itself
    having drifted back. Changed the one word, "six" → "seven," in
    `verify-all.mjs`'s comment; no logic touched. Docs-only, verified by
    re-reading both files directly rather than running either. `npm test`
    1415 green (unchanged), `npm run build` green (939.94 kB, byte-
    identical — a comment isn't part of the bundle or the `make-icons.mjs`
    prebuild step). No new runtime dependency. Idea backlog was empty
    entering this run (run 201's own handoff said so); found by dispatching
    a fresh Explore-agent audit rather than reusing an old one, since the
    199-203 README pass never actually looked at `verify-all.mjs`'s
    comment — the two files describe the same check and had drifted
    together, but only one got fixed. Checked whether any other file
    states this pose count in prose (`grep -rn "six pose"` across the
    repo): two hits remain, both in `src/three/world/palette.ts` and
    `CameraRig.ts`, and both are dated measurement-provenance comments
    ("noon measures 2.59 stops... with all six poses passing," from
    before `noon-village` existed) rather than a live claim about the
    current pose count — left alone as historical record, the same as
    every other dated measurement comment in this codebase.

205. ~~**`src/core/songs.ts`'s own header comment and DESIGN.md's "The
    curriculum is the songbook" section both still described the
    songbook as three tunes, one per biome — task 45's original shape,
    never revisited across the run of tasks (48, 51, 54, 56, 60) that
    added, swapped and grew each biome's set to four.**~~ Not found via
    the standing blocked threads —
    all four (task 173's real-device halves, wave 20, task 189's
    far-band lead, task 184's problem 2) were re-checked this run and
    stayed exactly as run 202 left them, and the v0.1 git tag is still
    write-blocked (see below). Re-checked the two cheap, live-testable
    blockers first, per this run's own instructions: `WebFetch` against
    `en.wikipedia.org` still returns `EGRESS_BLOCKED`, and a fresh scan of
    the GitHub MCP tool list (`create_branch`, `create_or_update_file`,
    `create_pull_request`, `create_repository`, `push_files`,
    `issue_write`, the `actions_*` quartet, `add_issue_comment`, plus the
    read-only `get_tag`/`get_release_by_tag`/`get_latest_release`/
    `list_tags`) still carries no tag- or release-write call — neither
    has moved. Then checked all three `docs/research/*.md` notes against
    DESIGN.md's "The road home" section and STATE.md's "Direction
    research" section (per this run's own instructions): all three
    ranked-recommendation lists have read fully closed since run 185 and
    stayed that way through run 202's refresh, including
    `mobile-friendly.md`'s recommendation 7 (the HUD touch-target audit)
    — traced to `src/core/hud.ts`'s `HUD_TOUCH_TARGET = 44` constant,
    which `hudLayout.ts` already floors every tappable box to and
    `hudLayout.test.ts` already pins across every named viewport, so
    nothing there was ever actually open. With no research-doc gap
    either, fell back to a fresh drift audit — deliberately not another
    `tools/README.md`/workflow-YAML pass, since runs 198-202 swept those
    five times running (this run's own instructions named the area to
    avoid and to look elsewhere instead: DESIGN.md itself, `docs/
    research/*.md`, or `src/` header comments). Read DESIGN.md's
    Pedagogy section in full end to end (the same section the "letter is
    a scaffold" rule and the "thirteen tunes" line both live in, so a
    plausible place for a second, unfixed stale count nearby) and found
    the "curriculum is the songbook" subsection still listing exactly
    three tunes — Mary Had a Little Lamb, Twinkle Twinkle Little Star,
    Ode to Joy, "one per biome" — against `src/core/songs.ts`'s actual
    `SONGS_BY_BIOME`, which has carried four songs per biome (twelve
    total) since task 60 shipped Mulberry Bush 2026-08-05. Confirmed
    directly against the array rather than trusting either doc: village
    `[MARY_HAD_A_LITTLE_LAMB, HOT_CROSS_BUNS, ROW_YOUR_BOAT,
    THIS_OLD_MAN]`, forest `[TWINKLE_TWINKLE, LONDON_BRIDGE,
    ARE_YOU_SLEEPING, MULBERRY_BUSH]`, riverside `[ODE_TO_JOY,
    JINGLE_BELLS, OLD_MACDONALD, ITSY_BITSY_SPIDER]`. `songs.ts`'s own
    top-of-file comment carried the identical "three, one per biome"
    framing — the same twin-copy shape tasks 199-204 kept finding in
    `tools/`, just in application code this time rather than a script.
    Also confirmed the *fix* task 165 already made (DESIGN.md's neighbor
    line, "the songbook is thirteen tunes," is genuinely still accurate
    — twelve plus Book Two's `My Bonnie` — so only this second, separate
    passage had drifted; the run-165 consolidation's own fix never
    touched it). **Done (2026-09-22, run 203).** Rewrote both passages in
    place to describe the current four-per-biome songbook (titles,
    register, and the rotation itself) rather than the original three,
    and added a short note to DESIGN.md's own passage flagging that it
    had described the original shape until this run. Left `songs.ts`'s
    per-song header comments (Mulberry Bush's own, task 60's) and every
    other file untouched — docs/comments only, no logic, no test, no
    song data touched. `npm test` 1415 green (unchanged — no
    test-relevant file touched), `npm run build` green (939.94 kB,
    byte-identical to run 202's number — comments aren't part of the
    bundle). No new runtime dependency.

206. ~~**`docs/research/mobile-friendly.md`'s "Android spread" findings
    paragraph still described two `detectQuality()` blind spots — the
    Chromium-only `deviceMemory` check and shadow maps on the 'low'
    tier — that task 174 closed weeks before this run, in prose no
    consolidation had gone back to fix (distinct from the doc's tracked
    Recommendations checklist, which run 185's consolidation did mark
    closed).**~~ Not found via the standing blocked threads — task 173's
    real-device halves, task 189's far-band lead, task 184's problem 2
    and wave 20 were left exactly as run 203 left them, and the v0.1 git
    tag stays write-blocked (see below). Re-checked the two cheap,
    live-testable blockers first, per run 203's own handoff: `WebFetch`
    against `en.wikipedia.org` still returns `EGRESS_BLOCKED`, and the
    GitHub MCP tool list still carries no tag- or release-write call
    (only the read-only `get_tag`/`get_release_by_tag`/`get_latest_release`/
    `list_tags` quartet). Dispatched an Explore agent to search fresh
    ground away from `tools/README.md`/workflow YAML (swept five times
    over runs 198-202) and away from DESIGN.md's Pedagogy section (just
    fixed by task 205), with explicit instructions to verify any
    candidate against real source before reporting it. It found this
    doc's "Android spread" section (§3) still claiming (a) every iPad
    lands 'medium' regardless of age because `deviceMemory` is
    Chromium-only, and (b) the 'low' tier still enables 1024 px PCF
    shadow maps. Both are false against current `src/three/App.ts`:
    `tierFor()` (lines 169-194) now branches on Apple touch devices
    separately, parsing the UA's OS major version and returning 'low'
    for anything below iOS 15 rather than defaulting every iPad to
    'medium'; and the 'low' tier object (lines 203-216) ships `shadows:
    false, shadowMapSize: 0`. Both fixes shipped as task 174, and
    ROADMAP task 192's own text already says as much in passing — this
    paragraph in the research doc was simply never revisited. **Done
    (2026-09-22, run 204).** Verified both claims directly against
    `tierFor()` and the 'low' tier object in `src/three/App.ts` before
    touching the doc, then rewrote the paragraph to describe what task
    174 actually changed and what is still genuinely open (every Apple
    touch device from 'medium' up still reads the same tier pending a
    real-device measurement, per `tierFor()`'s own comment). Docs-only
    change — no application code, test, or build config touched. `npm
    test` 1415 green (unchanged), `npm run build` green (939.94 kB,
    byte-identical to run 203's number — a research doc isn't part of
    the bundle). No new runtime dependency.
207. ~~**`src/ui/freePlayScreen.ts` was the one full-screen DOM overlay with
    no Escape-to-dismiss keyboard path.**~~ Task 195 piece 2d gave
    `Hud.ts`'s veil and pageBox Escape-dismiss; task 198 gave
    `importSongDialog.ts`'s overlay the same. Task 197 gave every control
    inside `freePlayScreen.ts` (`bindRowActivation`'s Enter/Space plus
    role/tabIndex/aria-label) — but never touched Escape, and a grep of
    the whole file confirmed the only `keydown` listener anywhere was on
    `nameInput`, handling `Enter` only. A keyboard user tabbing through
    the record button, close mark, label toggle, or the naming panel's
    Save/Cancel had no way to leave the screen except tabbing all the way
    to the visible × mark. Found by an Explore agent tasked with
    surveying `src/ui/*.ts` for a gap in this exact convention, then
    verified directly by reading the full 557-line file before touching
    it. **Done (2026-09-23, run 206).** One `keydown` listener added on
    `this.root` (bubbles up from any focused descendant, same shape as
    `Hud.ts`'s veil), routed on `this.naming`: while the name dialog is
    open, Escape calls the existing `onCancelName()` (resumes the take,
    same as the Cancel button — a stray Escape shouldn't lose a
    recording); otherwise it calls `opts.onClose()`, leaving the screen
    entirely. `npm test` 1415 green (unchanged — DOM wiring only, same
    call every task 195/197/198 piece made). `npm run build` green
    (940.09 kB vs 939.94 kB, one small listener). No new runtime
    dependency. Live-verified with a throwaway Playwright harness (not
    committed) that mounted `FreePlayScreen` directly against the Vite
    dev server: pressed Escape idle → `onClose` fired, screen dismissed;
    recorded 16 taps, stopped (opened the name dialog), pressed Escape →
    dialog closed, `naming` false, `onClose` did NOT fire — the screen
    stayed open with the take intact, exactly the Cancel button's own
    behaviour. Zero console/page errors (aside from an unrelated
    favicon 404 from the throwaway harness page itself).
208. ~~**`tools/README.md` documented the `only` pose-filter argument for
    some scripts that support it but not others.**~~ Five scripts in
    `tools/` accept an optional `process.argv[2]` substring filter to run
    against a single pinned pose instead of the whole set
    (`frame-quality.mjs`, `postcard.mjs`, `far-band-objects.mjs`,
    `figground.mjs`, `fog-hue-band.mjs`), and the README already surfaced
    this in three of five section headings (`frame-quality.mjs [only]`,
    `postcard.mjs [outDir] [only]`, `far-band-objects.mjs [only]`) — but
    `figground.mjs`, `fog-hue-band.mjs`, and `land-histogram.mjs` (which
    has no section heading of its own at all, only a mention inside its
    sentinel-bug write-up) never surfaced it anywhere, in heading or
    prose. A careful reader wanting to re-run one pose after touching
    `figground.mjs`, or narrow `fog-hue-band.mjs` to one pose while
    iterating on the fog investigation its own section documents at
    length, had no way to know the shortcut existed without opening the
    source. Found by an Explore agent tasked with surveying `tools/`,
    `src/ui/*.ts`, and doc-vs-source consistency for a fresh gap (the
    accessibility arc is now thorough across every overlay), then
    verified directly against each script's own `process.argv[2]` line
    before touching the doc. **Done (2026-09-23, run 207).** Added
    `[only]` to `figground.mjs`'s and `fog-hue-band.mjs`'s headings
    (leaving `figground-partition.mjs` bare — it genuinely has no
    `process.argv` handling at all), a one-line prose note in
    `figground.mjs`'s own section spelling out that split, a prose note
    in `fog-hue-band.mjs`'s section, and a prose note in
    `land-histogram.mjs`'s sentinel-bug section (its only doc location)
    naming all five scripts that share the convention. Docs-only change
    — no application code, test, or build config touched. `npm test`
    1415 green (unchanged), `npm run build` green (940.09 kB,
    byte-identical to run 206's number — a tools README isn't part of
    the bundle). No new runtime dependency.
209. ~~**`docs/research/mobile-friendly.md`'s "Notch / safe areas" finding
    bullet still said `index.html` "currently has neither"
    `viewport-fit=cover` nor `env(safe-area-inset-*)`.**~~ Run 198 (task
    200) already fixed the same stale claim once, in this file's opening
    "Honest Summary" paragraph — but missed a second, near-identical
    copy of it lower down, in the "Findings" section's own bullet list
    (section "2. iOS Safari runtime behavior: audio, frame rate,
    notch"). Both are shipped: `index.html`'s viewport meta carries
    `viewport-fit=cover` (with a comment at lines 5-9 explaining why),
    and `Hud.ts`'s zero-sized probe element (lines ~312-325) reads all
    four `env(safe-area-inset-*)` values and applies them as HUD
    padding. Found by an Explore agent tasked with surveying
    `docs/research/*.md` against current source and `tools/*.mjs`
    against `tools/README.md` for a fresh gap (the pose-filter docs and
    every other item recent runs already checked came back clean this
    time), then verified directly against `index.html:10` and
    `src/ui/Hud.ts:312-325` before touching the doc. **Done (2026-09-24,
    run 208).** Rewrote the bullet to state the feature is shipped,
    matching the Honest Summary paragraph's tone/citations rather than
    repeating the stale "currently has neither" line. Docs-only change —
    no application code, test, or build config touched. `npm test` 1415
    green (unchanged), `npm run build` green (940.09 kB, byte-identical
    to run 207's number — a research doc isn't part of the bundle). No
    new runtime dependency.
210. ~~**CLAUDE.md's "Stack (fixed)" section still said "Phaser 3 +
    TypeScript + Vite."**~~ The game migrated off Phaser to Three.js at
    v0.6 (2026-07-28); run 44 fixed every other doc that made the same
    claim (`README.md`, `tools/README.md`, `.github/workflows/
    headless-checks.yml`) but never touched CLAUDE.md itself, since it
    wasn't in that run's search scope. Confirmed stale directly:
    `package.json` carries no `phaser` dependency (only `three` and
    `@types/three`), no file under `src/` imports from `'phaser'`, every
    `src/three/**` actor imports `from 'three'`, and `README.md`'s own
    "Stack" section (line 53) already correctly reads "Three.js +
    TypeScript + Vite." Found by an Explore agent tasked with surveying
    for a fresh doc/code gap outside the territory recent runs already
    mined (tools/README.md pose-filter docs, mobile-friendly.md
    safe-area claims, verify-all.mjs's pose-count comment, songs.ts/
    DESIGN.md's songbook-tune-count claim, freePlayScreen.ts's
    Escape-to-dismiss gap — all already fixed). **Done (2026-09-24, run
    209).** One-word fix, `CLAUDE.md:44`: "Phaser 3" → "Three.js."
    Docs-only change — no application code, test, or build config
    touched. `npm test` 1415 green (unchanged), `npm run build` green
    (940.09 kB, byte-identical to run 208's number — CLAUDE.md isn't
    part of the bundle). No new runtime dependency.

211. ~~**PLAYTEST.md pointed at `src/scenes/RoadScene.ts` — a file deleted at
    the v0.6 Three.js migration — from six still-open (unchecked)
    checklist items, plus two more of the same dead-reference shape found
    in source comments while fixing it.**~~ Confirmed `src/scenes/
    RoadScene.ts` does not exist anywhere in the tree; `HIT_WINDOW_MS` is
    real but lives in `src/core/beats.ts`, and the other five named
    constants (`STAR_PARALLAX`, `BARD_STRUM_KICK_DEG`, `BARD_STRUM_MS`,
    `METER_STAFF_LINE_COLOR`/`_ALPHA`, `NOTE_LETTER_STYLE`) do not exist
    anywhere in `src/` under those names post-rewrite. Found by an Explore
    agent tasked with surveying for a fresh doc/code gap outside the
    territory runs 195-209 already mined. **Done (2026-09-24, run 210).**
    Fixed each pointer on its own evidence rather than guessing one
    replacement file for all six: `HIT_WINDOW_MS` to `src/core/beats.ts`
    (verified); beat-synced walk to `src/three/RoadStage.ts` (owns
    `performance.meter`-gated stride, confirmed by reading it); star
    drift to `src/three/sky.ts`'s `starness`-gated field (confirmed — no
    literal parallax mechanism exists, so named it for what it actually
    is); strum on hit to `Bard.pluck()`/`this.strum` in
    `src/three/actors/Bard.ts` (confirmed — the kick is an inline decay
    or rotation offset, not named constants). "Meter as staff" is struck
    as obsolete rather than repointed: `src/ui/Hud.ts`'s own header
    comment states the design directly ("no meter, no combo counter, no
    score, no streak, and nothing at all in the middle of the screen") —
    the v0.6 rewrite carried the song meter forward as pure gameplay
    state (`performance.meter`) but never rebuilt its Phaser-era visible
    bar or the five staff lines drawn on it, so there is nothing left to
    judge. "Letter legibility" repointed to `src/three/fx/SongNotes.ts`
    (the glyph atlas, confirmed — `qnote-*` was the Phaser texture-key
    naming, gone with it).
    Same dead-reference shape, found while grepping the tree for every
    remaining `RoadScene` hit before calling this done, in two source
    comments (not just docs): `src/core/scaffold.ts:17` said "see
    `RoadScene`" for the struck-or-miss letter reveal rule — repointed to
    `src/core/reveal.ts`, confirmed as the actual current home by
    `SongNotes.ts`'s own comments citing it. `src/core/biome.ts:16`
    credited "RoadScene's per-biome tile drawers" for the `sceneryAccent`
    field — investigated rather than repointed: `sceneryAccent` and its
    sibling `sceneryColor`/`skyColor`/`roadBandColor` have no consumer
    anywhere in `src/` outside `biome.ts` itself (only three audio test
    files import the module at all), so any specific replacement file
    named would just be a new stale claim. Left the field and its data
    alone — deleting a public interface field is a different, riskier
    task than a doc fix — and trimmed the comment to state what the field
    means without naming a consumer that doesn't exist. Worth a future
    task: confirm `Biome.sceneryColor`/`sceneryAccent`/`skyColor`/
    `roadBandColor` are genuinely dead weight (superseded by
    `world/palette.ts`'s per-biome colors in the Three.js world) before
    ever deleting them — not done here, this run only fixed the comment.
    The remaining `RoadScene` hits after this fix are in STATE.md and
    ROADMAP.md's own append-only history, which correctly describe a file
    that existed at the time they were written — left untouched.
    Docs/comments-only change — no application code behavior touched.
    `npm test` 1415 green (unchanged), `npm run build` green (940.09 kB,
    byte-identical to run 209's number). No new runtime dependency.

212. ~~**Task 211's own follow-up: confirm `Biome.sceneryColor`/`sceneryAccent`/
    `skyColor`/`roadBandColor` are genuinely dead weight before ever deleting
    them.**~~ **Done (2026-09-25, run 211)** — with a correction along the way
    worth recording. A first pass grepped only for `core/biome` and
    `core\.biome`, found nothing outside `biome.ts` and the three audio
    tests, and deleted the whole module on that basis — wrong: `npm test`
    immediately failed, because `src/core/road.ts:43` imports `BIOMES` via
    the bare `from './biome'`, which that grep pattern can't match from
    inside the same directory. Restored the file and re-checked
    field-by-field instead of module-by-module. Confirmed: `road.ts` (band
    generation), `road.test.ts`, `encounters.test.ts`, and the three audio
    tests all genuinely read `Biome.id`/`BIOMES.length` — load-bearing,
    left alone. But `Biome.name` and the four colour fields task 211 named
    have zero consumers anywhere in `src/` outside `biome.ts` itself
    (checked each field name individually), and so does the entire
    crossfade system built on top of them — `BiomeTransition`,
    `BIOME_TRANSITIONS`, `BiomeBlend`, `biomeBlendAt`, and
    `signpostDistanceAt` (checked each export name individually) — a
    Phaser-era mechanism `world/palette.ts`'s own header comment already
    said was superseded, just not fully acted on. Trimmed `Biome` to
    `{ id: string }`, trimmed `BIOMES`'s three entries to match, deleted
    the transition/blend/signpost code, and deleted `src/core/biome.test.ts`
    (all 17 tests exercised only the removed functions). Repointed the two
    docs this left stale: `world/palette.ts`'s header comment (past tense
    now) and `PLAYTEST.md`'s "Stronger palettes" citation (→
    `src/three/world/palette.ts`, where biome colour now actually lives).
    `ambience.ts:44`'s "mirrors `core/biome.ts`'s ids" comment needed no
    change — the id list itself didn't move. `npm test` 1398 green (1415
    minus the 17 deleted tests), `npm run build` green (939.72 kB vs run
    210's 940.09 kB). No new runtime dependency. The lesson for next time:
    a same-directory `from './biome'` import won't show up in a grep
    scoped to `core/biome` — checking whether a module is dead means
    grepping its export names, not its import path.

213. ~~**`tools/README.md`'s `skylight-sat.mjs` section is missing its
    `outDir` argument.**~~ **Done (2026-09-25, run 212).** `tools/
    skylight-sat.mjs:106` reads `outDir` from `process.argv[2]` and uses
    it at lines 306-307 to save a frozen screenshot of each pose, the
    same pattern `shadowcast.mjs` documents in both its heading
    (`## \`shadowcast.mjs [outDir]\``) and its prose — but
    `skylight-sat.mjs`'s own heading was bare (`## \`skylight-sat.mjs\``)
    and its prose never mentioned the flag at all. Found by an Explore
    agent tasked with surveying for a fresh doc/code gap (idea backlog
    empty, every task through 212 closed); verified directly against the
    script's source before touching the doc, and confirmed via `git log`
    that no recent tools/README.md fix (runs 200, 201, 207) touched this
    section. Fixed: renamed the heading to `## \`skylight-sat.mjs
    [outDir]\`` and added one sentence mirroring `shadowcast.mjs`'s
    phrasing, noting that passing `outDir` saves a frozen screenshot of
    each pose's state. Docs-only change — no application or tool code
    touched. `npm test` 1398 green (unchanged), `npm run build` green
    (939.72 kB, byte-identical to run 211's number). No new runtime
    dependency.

214. ~~**`tools/README.md`'s `shader-check.mjs` section is missing its
    `outPrefix` argument.**~~ **Done (2026-09-25, run 213).**
    `tools/shader-check.mjs:35` reads `outPrefix` from `process.argv[2]`
    (default `'shader-check'`) and uses it at line 70 to name the four
    per-sample screenshots it always writes (`${outPrefix}-${label}.png`)
    — the same shape of gap task 213 fixed on `skylight-sat.mjs`, just on
    a different script: `shader-check.mjs`'s own heading was bare
    (`## \`shader-check.mjs\``) and its prose never mentioned the
    argument, unlike the sibling `postcard.mjs [outDir] [only]`,
    `shadowcast.mjs [outDir]` and `skylight-sat.mjs [outDir]` sections a
    little further down the same file. Found by an Explore agent tasked
    with surveying for a fresh doc/code gap (idea backlog empty, every
    task through 213 closed), handed the full list of what runs 195-212
    already fixed so it wouldn't duplicate any of them. Verified directly
    against the script's source before touching the doc. Fixed: renamed
    the heading to `## \`shader-check.mjs [outPrefix]\`` and added one
    sentence naming the default and what it renames. Docs-only change —
    no application or tool code touched. This run's environment started
    without `node_modules` installed (a fresh clone), so `npm ci` ran
    first; `npm test` then came back 1398 green (unchanged) and
    `npm run build` green (939.72 kB, byte-identical to run 212's
    number, as expected for a docs-only change). No new runtime
    dependency.

215. ~~**`src/core/hud.ts` is almost entirely dead 2D-era dashboard-layout
    code.**~~ **Done (2026-09-27, run 217).** `src/ui/hudLayout.ts`'s own
    header comment names its predecessor: "the 2D game had `core/hud.ts`
    for the same job", superseded when v0.6 rewrote the HUD for a walk
    rather than a dashboard. Confirmed by grepping every export name in
    `core/hud.ts` individually (the exact lesson task 212 recorded about
    same-directory imports, applied here across the whole repo instead):
    `HUD_MARGIN_X`, `HUD_ICON_RADIUS`, `HUD_ICON_ROW_Y`, `HUD_METER_ROW_Y`,
    `HUD_TITLE_Y`, `HUD_METER_HEIGHT`, `HUD_METER_MAX_WIDTH`, the
    `HudLayout` interface and the `hudLayout()` function had zero
    consumers anywhere outside `hud.test.ts`, which existed only to test
    `hudLayout()` against itself — the "song meter" it laid out doesn't
    even exist in the live `Hud.ts` (whose own comment says "no meter, no
    combo counter, no score, no streak"). Only `HUD_TOUCH_TARGET` has a
    real importer (`ui/hudLayout.ts`, which re-exports it). Deleted
    everything else, rewrote the file's header comment to describe what
    actually remains (one constant, its lineage) instead of the dashboard
    problem it no longer solves, and deleted `hud.test.ts` outright — no
    function was left for it to test. Found by an Explore agent surveying
    for a fresh, unblocked lead (idea backlog empty, every other open
    thread — task 161/179/184/189, wave 20, the v0.1 git tag — parked on a
    human call or blocked network access); verified every claim (the
    import grep, the `Hud.ts` "no meter" comment, the zero-importer check)
    directly against source before touching anything. `npm test` 1387
    green (1398 minus the 11 deleted tests), `npm run build` green
    (939.72 kB, byte-identical to run 216's number — zero production code
    referenced any of the deleted exports, so removing them couldn't
    change the bundle). No new runtime dependency.

216. ~~**Two stale `AudioEngine.schedule` comments, plus `src/audio/layering.ts`
    is entirely dead.**~~ **Done (2026-09-27, run 218).** Run 217's Explore
    agent flagged two comments (`src/audio/adaptive.ts:291`,
    `src/audio/instrumentVoice.ts:37`) narrating behaviour "as
    `AudioEngine.schedule` does" when no `AudioEngine` class exists
    anywhere in current `src/` — same stale-pointer family as tasks
    209/211. Confirmed with a repo-wide grep for `AudioEngine` (three
    hits, all comments, zero class). While tracing what actually
    re-anchors the tune clock today (to write an accurate replacement
    rather than just delete the reference), found `RoadStage.tuneAnchorSec`
    is the real mechanism (reset at each tune start, e.g. `RoadStage.ts`
    lines 1130/1340/1505/2712/3002) and reworded both comments to point
    there and at `nextBarAt` itself instead of the nonexistent class. A
    third `AudioEngine` comment turned up in the same grep
    (`src/audio/layering.ts:7`, "`AudioEngine` calls this to decide when
    to ramp a layer's gain") that run 217's agent hadn't flagged — checking
    its actual caller (`isLayerActive`) instead found the whole function
    dead: zero importers anywhere outside its own `layering.test.ts`, the
    real per-layer presence/gain logic having moved to `adaptive.ts`'s
    `ADAPTIVE_LAYERS`/`updateAdaptiveState` system. Deleted `layering.ts`
    and `layering.test.ts` outright (11 lines + a 29-line test file) rather
    than reword a comment on dead code. Verified with a plain grep for
    `isLayerActive` and for any import of `./layering` before deleting —
    both came back empty outside the pair just removed. `npm test` 1383
    green (1387 minus the 4 deleted `layering.test.ts` tests), `npm run
    build` green (939.72 kB, byte-identical to run 217's number — the
    dead function was already tree-shaken out, so deleting it couldn't
    move the bundle). No new runtime dependency.

    **Left for a future run, not chased here (too big for this task's
    budget):** the same investigation found `AUDIO_MANIFEST.baseLoop` and
    `AUDIO_MANIFEST.layers` (`src/audio/manifest.ts`) — the `gain`,
    `noteDurationMs`, `semitoneOffset` and `meterThreshold` fields on
    every layer, not just `meterThreshold` alone — have **zero production
    consumers** either; only `AUDIO_MANIFEST.rootFrequencyHz` is read
    outside `manifest.test.ts` (`RoadStage.ts`, `freePlayScreen.ts`).
    `RoadStage.ts` defines its own inline waveform map (e.g. `harmony:
    'sine'` at line 247) rather than reading `AUDIO_MANIFEST.layers`, so
    the whole "additional instrument voices that fade in/out as the song
    meter crosses each one's `meterThreshold`" story in `manifest.ts`'s
    own header comment (lines 1-5) appears to describe a mechanism
    `adaptive.ts`'s `ADAPTIVE_LAYERS` superseded, not the live one. This
    is bigger than a doc fix or a dead-export deletion: `manifest.ts` is
    the file CLAUDE.md names by name ("Keep audio behind one manifest
    file"), and `manifest.test.ts` has real assertions over `baseLoop`/
    `layers` (gain ordering, the threshold ordering) that would need
    rewriting, not just deleting, if the fields really are vestigial —
    worth a dedicated run to confirm end-to-end and decide whether to
    trim the type or repoint the header comment at what's actually true
    today, not a same-run add-on to this one.

217. ~~**`geometry.ts`'s `GEOMETRY_BUILDERS`/`clearGeometryCache` are dead,
    plus PLAYTEST.md names four tools that don't exist.**~~ **Done
    (2026-09-27, run 219).** Run 217's Explore agent flagged this as lead
    (3), left unclaimed by runs 217 and 218 (both took a different lead
    off the same list). Verified both halves before touching anything: a
    repo-wide grep for `GEOMETRY_BUILDERS` and `clearGeometryCache` across
    `src/` and `tools/` found zero importers anywhere, not even a test —
    `cachedGeometry` (the function actually used, 17 call sites in
    `WorldStreamer.ts`) was never at risk. A grep of PLAYTEST.md for the
    four tool names (`scenery-sheet.mjs`, `proofsheet.mjs`, `ui-sheet.mjs`,
    `pillar-check.mjs`) against the real `tools/` directory confirmed none
    of the four exist; `tools/verify-all.mjs`'s own header comment explains
    why — they were Phaser-era checks driving the old scene through
    `window.game.scene.scenes[0]`, and the v0.6 rewrite replaced that whole
    presentation layer with Three.js, taking that global (and every check
    built on it except `shader-check.mjs`) with it. Deleted
    `GEOMETRY_BUILDERS` and `clearGeometryCache` from `geometry.ts`.
    Removing `GEOMETRY_BUILDERS` also orphaned `toNonIndexed`, a local
    helper it was the only caller of (confirmed with its own grep before
    deleting) — `tsc --noEmit` caught this immediately as an unused-local
    error, which is exactly the intended guardrail working, not a mistake
    to work around. Also reworded `outwardFraction`'s doc comment, which
    justified the export by pointing at the same dead proof-sheet tool
    (`geometry.test.ts` imports and asserts on it directly — that's the
    real reason it stays exported, not the tool). PLAYTEST.md: rewrote the
    Round 2 note (lines 86-95) to name that those four tools are Phaser-era
    and gone rather than silently drop the claim, pointed at today's
    closest equivalents (`postcard.mjs` for human/agent screenshot review,
    `shader-check.mjs`/`frame-quality.mjs` for automated pass/fail), and
    flagged that no automated per-viewport layout check exists today — then
    fixed the two checklist items ("Scenery bands", "Notation UI") that
    still cited `scenery-sheet`/`pillar-check`/`proofsheet` as live checks,
    same read as the Explore agent's and run 217's: this is pure doc/
    dead-code cleanup, not a mandate to rebuild four Phaser-era tools for
    the Three.js game. `npm test` 1383 green (unchanged — none of the
    deleted code had a test), `npm run build` green (939.72 kB,
    byte-identical to run 218's number — all three deletions were already
    tree-shaken out). No new runtime dependency.

218. ~~**`AUDIO_MANIFEST.baseLoop`/`.layers` are dead — trim `manifest.ts`
    to what's actually true.**~~ **Done (2026-09-28, run 220).** Run 218's
    left-for-later lead: confirmed end-to-end before touching anything. A
    repo-wide grep for `AUDIO_MANIFEST`, `rootFrequencyHz`, `baseLoop` and
    `LoopLayer` across `src/` found exactly two production readers of the
    manifest (`RoadStage.ts`, `freePlayScreen.ts`) and both touch only
    `.rootFrequencyHz` — the note-pitch root every voice transposes from.
    Neither reads `.baseLoop` or `.layers`; `RoadStage.ts` sounds its
    layers from its own `LAYER_WAVEFORMS` map (waveform) and
    `adaptive.ts`'s `ADAPTIVE_LAYERS` (gain, threshold, semitone offset) —
    the real backing mechanism `manifest.ts`'s own header comment was
    still describing the *pre-adaptive.ts* version of. Trimmed
    `AudioManifest` to the one live field, deleted the `LoopLayer`
    interface and the `baseLoop`/`layers` object literals, and rewrote the
    header comment to name what the file actually is now (the shared root
    pitch) and where the real per-layer mechanism moved to, rather than
    silently dropping the "single source of truth" claim. `manifest.test.ts`
    had three tests written over the deleted fields (octave-transposition,
    melody-loudest, threshold-ordering) — deleted rather than reworded,
    since there is nothing left of that mechanism in this file to assert
    over; the one test on the surviving field (roots at middle C) is
    unchanged. `npm test` 1380 green (1383 minus the 3 deleted tests),
    `npm run build` green (939.42 kB, 300 bytes under run 219's number —
    the deleted object literals were constructed at module load even
    though unread, so this is the first of this lead's changes to actually
    move the bundle). No new runtime dependency.

219. ~~**`tools/README.md` has no usage section for `land-histogram.mjs`
    itself.**~~ **Done (2026-09-28, run 221).** Found by an Explore agent
    surveying for a fresh lead (idea backlog empty, every open thread —
    task 161/179/184/189, wave 20, the v0.1 git tag — parked on a human
    call or blocked network access; handed the full list of what runs
    206-220 already fixed so it wouldn't repeat one). `tools/README.md`
    gives every other script in `tools/` its own `## \`name.mjs [args]\``
    heading with a usage description — confirmed by grepping every
    `## \`` heading in the file — except `land-histogram.mjs`: its only
    heading (`## \`land-histogram.mjs\`'s sentinel bug`, added task 168's
    fix) documents a historical bug in the tool, not how to run it or its
    `only` pose filter (`tools/land-histogram.mjs:169`,
    `process.argv[2]`). Worse, `frame-quality.mjs`'s own `landP90` section
    (line 115) already pointed readers at "that section below" for
    land-histogram, a cross-reference to a section that didn't exist.
    Verified the script's own behaviour directly (`land-histogram.mjs:1-31`)
    before writing the doc: three pinned poses (`02-morning`, `03-noon`,
    `04-golden-vista`), the sentinel-masking technique, always exits 0
    (instrument, not a gate). Added a proper `## \`land-histogram.mjs
    [only]\`` section directly after `frame-quality.mjs`'s (making the
    "below" cross-reference true), summarizing the mechanism, the three
    poses, the `only` arg, and that this tool's technique is what
    `frame-quality.mjs`'s `landP90` gate (task 125) and
    `fog-hue-band.mjs`/`ground-cover-probe.mjs` later reused. Docs-only
    change — no application or tool code touched. `npm test` 1380 green
    (unchanged), `npm run build` green (939.42 kB, byte-identical to run
    220's number, as expected for a docs-only change). No new runtime
    dependency.

Retention as design work, grounded in docs/research/retention-design.md
(read it first — its rejected-on-principle list binds every task here).
DESIGN.md's "The road home" section is the contract. These interleave with
the wave-5 visual queue below; a scheduled run may take whichever list's
top task fits its energy.

151. **Campfire bookend: today closed, tomorrow glimpsed.** At the fire
    the journal writes today's page (where you walked, who you met, what
    you carried); on the horizon, the silhouette of tomorrow's road —
    genuinely renderable, the next UTC day's seed is knowable. Pure
    anticipation, zero loss-framing. (Campfire.ts, journal, road.ts.)
    **Closed as absorbed (2026-08-05, run 81 — audit, no new code).**
    Both halves shipped inside task 159: tonight's page (159 first
    piece — campfirePage composes the day's moments, the Hud sets
    them in type, each inked in the sky it happened under) and
    tomorrow's road on the horizon (159 second piece — core/skyline
    derives the profile from tomorrow's real seed; the sky raises it
    only while resting). 159's own done-entries named the merge both
    times; this entry closes the loop so the retention queue reads
    honestly. With it, v0.9 stands: 151 ✓ (via 159), 152 ✓ (name +
    traveller lines; 3D signage text deferred), 153 ✓, 154 first
    slice ✓, 155 first slice ✓, 156 ✓ — leaving only 157 (two
    bookmarks, arc-sized, scaffold-separation care) open.
152. **Name the shared road.** Diegetic sharedness: each daily seed gets a
    deterministic road name ("Larchwind Road"), on the signposts and in
    traveller lines that speak as if everyone walks it today — because
    everyone does. (road.ts name generator + world signage + encounter
    lines.)
    **Core done (2026-08-01, overnight session).** `core/roadName.ts`
    (pure, 5 tests): 28×8 curated names from
    `mulberry32(subSeed(seed, 'road/name'))` — naming cannot shift any
    other stream; moonlit legs name themselves (2026-08-01 is
    Bramblegate Way; its first moonlit leg, Willowbend Way). Surfaced
    at the trailhead ("Bramblegate Way, this morning." — construction
    only, s < 50) and as tonight's page title ("BRAMBLEGATE WAY —
    TONIGHT'S PAGE"; festival eve still wins its override). Verified
    live at both points. 1093 tests green (+6), build 861.57 kB.
    **Deferred: world signage + traveller lines that speak the name.**
    **Traveller lines done (2026-08-05, run 80; delegated to an opus
    agent, verified in the main loop).** Encounter prose gained its
    composer: `encounterLine(seed, roll, road)` draws from a NEW
    subSeed stream ('encounter/road' — existing draw order untouched,
    the sentinel precedent), and 22% of TRAVELLER meetings speak the
    road's name communally ("Half the county seems to be on
    Bramblegate Way today") — travellers only; a fox has no news.
    The aside lands in the journal too, so tonight's page carries
    the shared road. Anti-pressure regex bans obligation/comparison
    and ALL digits (no counts of other walkers, ever); null-name
    fallback byte-identical. 3D signage text remains deferred (no
    fonts in world). 1200 tests (+7), build green.
153. **The campfire postcard.** Optional share: a small painted frame of
    today's road with its name and the song carried. Shares presence,
    never performance — no accuracy, no coins, nothing gradable (Wordle's
    rule, and the research's leaderboard ban). Canvas-render + download;
    no network. (Campfire/HUD.)
    **Done (2026-08-05, run 76; delegated to an opus agent, verified
    live in the main loop).** `core/postcardCard.ts` (pure, 11
    tests): road name as title, the song carried or a wandering
    line, campfires in storybook words — never a digit, and a
    test-enforced vocabulary ban (accuracy/coins/score/streak/fail/
    missed/best/record/%) across all outputs. Tonight's page gains a
    row ("Or press a postcard of today's road, to keep or to send."
    — registered-handler contract like walkOn; pressing does NOT
    fold the page, a souvenir shouldn't end the evening).
    RoadStage.pressPostcard: explicit render + gl.readPixels (the
    preserveDrawingBuffer trap), rows flipped, parchment card with
    6% border and the HUD's own serif, canvas.toBlob download — no
    network, no dependency. Verified live end-to-end: row present at
    the fire, download saved, PNG read by eye (orientation correct,
    title and lines set well). Needs human playtest: long road
    names on a phone postcard. 1172 tests (+11), build green.
154. **Songbook pages wear in.** First slice: a song's page shows its
    walked-count as wear and marginalia (diary facts ONLY — never the
    scaffold model; a page that got prettier as letters faded would be a
    grade in costume). (songChoice/journey diary facts + Hud songbook.)
    **First slice done (2026-08-05, run 77; delegated to an opus
    agent, verified in the main loop).** `core/pageWear.ts`:
    wearTier(walks) 0/1/2/3 at 1/6/14 walks — thresholds IMPORTED
    from mastery.ts so the page and the staff age on one clock, but
    reading WALKS ONLY (the diary fact; the header cites the
    grade-in-costume rule). Songbook rows wear quietly by tier: ink
    warms (1+), a middot marginalia (2+), the fleuron ❧ with a
    breath of letterspacing (3) — no numbers, no badges, no
    tooltips; both volumes wear (a carried Book Two page is exactly
    as thumbed). Needs human playtest: tier 1 is deliberately
    near-invisible on a dim phone. 1178 tests (+6), build green.
155. **Mementos, not checklists.** Lovely encounter outcomes leave a
    keepsake drawn on the journal page — no collection screen, no counts,
    no empty slots; missed rarities recur on later roads (Sky's
    returning-spirits stance; encounters already reseed daily). (
    encounters.ts payouts + journal.)
    **First slice done (2026-08-05, run 78; delegated to an opus
    agent, verified in the main loop).** "Lovely" was already in the
    module's own vocabulary — nothing invented: any roll that leaves
    a GIFT (encounters.ts literally calls them keepsakes; they were
    shown once in the HUD and evaporated) plus the rare/wondrous
    tiers. `leavesMemento(roll)` exported; such meetings journal as
    kind 'memento' (same prose), and tonight's page presses a small
    upright ✽ into the line's own ink before the text. Measured
    share ~11% of encounters, pinned inside (0.02, 0.3) so a table
    retune can't make the mark wallpaper. No counts, no collection
    surface, no empty slots; missed rarities recur by construction.
    The resolved-ask entry deliberately NOT marked (a fulfilled ask
    marked too would read as reward for performance — flagged for a
    later slice if wanted). Needs human playtest: the ✽ on a real
    fire page. 1185 tests (+7), build green.
156. **Welcome-back, never weeds.** Returning after days away gets a small
    campfire welcome beat — the case's idle takings, a journal line about
    the roadside days. No counter of days kept or missed, ever. (idle.ts
    describeIdleYield + campfire/journal.)
    **Done (2026-08-05, run 79; delegated to an opus agent, verified
    in the main loop).** The fire's half of the beat: tonight's page
    opens with WELCOME_LINE ("The fire is glad of the company —
    there was noodling at the roadside all the while, and the tunes
    kept warm.") whenever the day's journal carries the idle-return
    entry — found across the WHOLE journal, not the 6-moment window,
    so a busy return day doesn't lose its welcome (regression-
    tested). Composed from the entry's existence only; ban sweeps
    cover digits, calendar words, and the debt register (no "you
    were gone", no "finally"), proven against a fixture that puts
    countable numbers right next to the fact. IDLE_JOURNAL_KIND
    exported so writer and reader can't drift. 1193 tests (+7),
    build green.
157. **Two bookmarks on one bench.** Local family profiles: two
    localStorage bookmarks, each with its own song pin and scaffold
    state, each able to see the other's journal PAGES (never anything
    gradable). Arc — scaffold-state separation needs care. (
    scaffoldStorage/journey save + Hud.)
    **Piece 1 done (2026-08-07, run 121): the storage layer, with a
    zero-migration design.** `core/profiles.ts` (pure, 6 tests):
    BOOKMARK 0 IS THE LEGACY KEYS, byte for byte — `bookmarkKey()`
    passes `wb.journey.v1`/`wb.learn.v1`/`wb.idle.v1` through
    unchanged for the first bookmark and suffixes `.b1` only for the
    second, so an existing family's save is never migrated, moved, or
    rewritten; a stale service-worker build interoperates; the
    task-171 keepsake keeps meaning what it meant (its export reads
    the ACTIVE bookmark's records but writes base names, so a
    keepsake stays bookmark-agnostic). The active pointer
    (`wb.bookmark.v1`) is REMOVED rather than written when 0 is
    chosen — absent IS bookmark 0, so pre-bookmark builds can never
    disagree about whose save the legacy keys hold. All nine storage
    call sites (journey/scaffold/idle/keepsake) route through
    bookmarkKey at ACCESS time. THE SWITCH CONTRACT, found by
    probing before writing the UI: a pointer moved under a LIVE
    session makes that session's unload save land in the NEW
    bookmark's keys — the design's one data-loss shape. The UI piece
    must switch the way the keepsake import restores (force-save,
    guard the save paths, move the pointer, reload) — contract
    recorded in profiles.ts. Verified live across three sessions:
    bookmark 0 walks to 121 m → bookmark 1 boots FRESH at 4 m →
    bookmark 0 resumes at 125 m; keys cleanly separated. NOT yet
    reachable by players (no UI). Remaining 157: the bookmark door
    (title-card family, the guarded switch), then the shared journal
    pages. 1246 tests (+6), build green.
    **Piece 2 done (2026-08-07, run 122): the bookmark door.** The
    title card gains its third, quietest door — "The second bookmark"
    / "The first bookmark" — and the card's gate widens by exactly
    one case: it ALSO shows when the OTHER bookmark holds a journey,
    because a fresh second bookmark has walked nowhere and this card
    is its only way back. A fresh bookmark's card greets honestly ("A
    fresh page on the same bench." / "Begin the walk") instead of
    claiming a kept place. The switch enacts piece 1's contract to
    the letter (`switchBookmark`): persist under the leaving
    bookmark → `restoring = true` (the keepsake import's guard — the
    reload's own pagehide would otherwise write the leaving session
    into the arriving bookmark) → move the pointer → reload. The
    door label never says anything about how far either bookmark
    walked (pages, not progress). Verified live with REAL TAPS:
    walked card → "The second bookmark" → pointer 1, fresh world at
    4 m, fresh-page card → "The first bookmark" → pointer removed,
    world resumed at 154 m, save intact. Remaining 157: the shared
    journal pages (each bookmark reading the other's PAGES, never
    anything gradable). 1246 tests, build green.
    **Piece 3 done (2026-08-07, run 123) — TASK 157 COMPLETE, and
    with it the whole v0.9 retention queue (151-157).** The shared
    pages: `peekJournal(bookmark)` (journey.ts) reads the sibling's
    stored record raw and side-effect-free — loadJourney normalizes
    and rolls the day for the bookmark about to PLAY, and reading a
    sibling's pages must never do either — returning ONLY the day's
    name and the prose lines by construction ("pages, not progress"
    enforced by the return type: no coins, metres, legs, or festivals
    can pass through it). `otherBookmarkPage` (campfirePage.ts, 3
    tests) composes a read-only page: their last six moments, the
    quiet line for an empty day, NO festival line (their progress),
    no invitation, no walk-on door (their road is not yours to walk).
    Tonight's page gains its quietest row — "Or turn to the other
    bookmark's page" — offered only when the other cushion holds a
    journey, gated to the fire's own page by the festival-line tell
    so the doors never recurse onto the sibling's sheet; their road
    is named from their own day's shared-leg seed. Verified live:
    seeded sibling record → row on tonight's page → tap → their fox
    line on their page, no festival distance anywhere. Journal lines
    are prose-only by construction (coins live in hud.say, never in
    recordEntry), re-checked across all six entry kinds. 1249 tests
    (+3), build green.

The wave-5 queue, from the wave-4 panel (mean ~5.5; take these next):

144. **Remake the terrain self-shadow as a presentation decision.** Three
    fix rounds (edges, fray, chroma) and fresh eyes still read the low-sun
    terrain self-shadowing as "casterless plaid bands". Options to
    evaluate: suppress terrain self-shadow bands at grazing sun and keep
    only object shadows; break the bands' uniform width with the landform
    (they are currently map-resolution uniform); or lean in and paint them
    as deliberate cloud-shadow shapes. ALSO REAL: the bard and props cast
    NO shadow ("the world casts, the bard doesn't") — give figures cast
    shadows; a shadowless hero reads as pasted.
    **Ablation run (2026-08-05, run 84 — no code shipped; all three
    licensed shader levers measured and REFUTED).** Run 75's handoff
    licensed "fray amplitude or shadow-map resolution" for the dawn
    smear wave 10 re-confirmed; both were measured this run, plus a
    third: (1) shadowMapSize 2048 → 4096 on the high tier moved NO
    number (penumbraShare 0.77/0.26/0.83 identical to baseline) — the
    low-sun penumbra is GEOMETRIC (a 3-6 m canopy's silhouette
    projected ×8 at 7° sun), not texel-bound; (2) SHADOW_GAIN_CAP
    0.55 → 0.40 moved dawn valueDrop not at all (0.10) — the cap's
    residue is too small to deepen the band; (3) SHADOW_FRAY_COARSE
    0.34 → 0.55 turned the foreground mottle into the leopard spots
    run 72 warned about while the main band stayed a film. WHAT THE
    MEASUREMENTS SAY INSTEAD: shadowcast attribution shows the dawn
    "casterless bands" are 94.3% TREE shadows (63 casters, 36% of
    the frame in shadow) whose casters stand off-frame — the smear
    is the ×8 projection scale itself, and its edges are ALREADY
    ragged in-frame (run 75 landed; the interior film and the scale
    are what read). Remaining levers are PRESENTATION decisions,
    not shader knobs: raise the dawn/dusk sun-elevation floor (fights
    the load-bearing long-shadow ladder and the color script's
    "dawn is CARRYING — spend no runs there"), or accept the hour.
    The shader-knob family (edge/fray/depth/chroma/resolution/cap)
    is EXHAUSTED — six measured rounds; do not reopen without new
    evidence. The figure-shadow half of this task (bard casts
    nothing) remains real and untouched.
    **Correction (2026-08-31, run 137): the figure-shadow half was
    already done by this point, this note was just stale.** Checked
    while scoping 143/169: `Bard.ts` already sets `castShadow = true`
    on the torso/thigh/shin/boot/cloak/arm/head/hat/lute-body meshes,
    `App.ts`'s shadow-camera frustum was widened to 110 m specifically
    so mid-ground actors would contact-shadow (see its own comment),
    ground sets `receiveShadow = true`, and `tools/shadowcast.mjs`
    already treats "bard" as a named caster family it measures
    photometrically — task 179 (figure/ground value floor, run ~108)
    is the entry that shipped it and later tuned it. Nothing to do
    here; only the terrain self-shadow "casterless plaid bands" half
    stays EXHAUSTED/parked as written above.
    **The low-sun value floor (2026-08-07, run 116) — the 144/169
    crush family's lever, enacted.** Three independent sites had
    converged on one mechanism (runs 105-107's dusk-stripe
    partition, wave 16's blind "bimodal frame — midtones scooped
    out", run 115's NPC-void refutation): surfaces at V ~0.2 lose
    their chroma through ACES + the finishing curve, and the
    painterly SKY FLOOR — the existing hue-carrying additive term
    gated on darkness — is sized from the ambient, so it shrinks at
    dusk/golden exactly when that crush is worst ("the floor comes
    down with the sky" is right at night and is the fault at the
    horizon hours). `valueFloor.ts` (pure schedule, 3 tests):
    uLowSunFloor boosts the SAME floor term ×2.6 across sun heights
    −0.16..0.15 (golden, dawn, dusk full; ZERO at the night pose
    −0.296 and at morning/noon by construction — the darkness gate
    keeps choosing the fragments, the hour gate only funds it).
    Measured: 05's pedlar V 0.205 → 0.292 with S HELD (0.386 →
    0.393) — value without chroma loss, the exact NPC prescription;
    12-dusk moves 64% of pixels, midtones open, figures read as lit
    people (frame read); 07-night 0.6% (byte-close), night gauge
    6.47 IDENTICAL. The trade, stated honestly: golden/landscape
    give back ~0.7 stops of range (4.29 → 3.59, still far above
    floors) and buy hueSpread 0.083 → 0.105 — the crushed band now
    carries colour. The colour script's "golden is carrying — spend
    no runs there" was traded against three waves of measured fault
    convergence; wave 17 judges on re-shot 05/09/12/13. ALL POSES
    PASS, 1239 tests (+3), build green.
145. **Anchor the anchorless frames.** 03/08/10 are one chalky plane: no
    dark mass, no authored landmark inside the first third. Noon and the
    phone framings need a composed anchor (landmark placement bias near
    postcard s-positions, a darker canopy mass, or a mid-frame prop).
146. **Portrait ribbon legibility, round three.** 08/10 still clump D-E-F-G
    into a blob (the governor's hard floor is not enough at 390 px).
    DISPUTED and must be measured first: "noteheads ride above the top
    line on lollipop stems" — anchors measured exact twice before; check
    the depth-makeup and the specific pose before re-fixing pitch.
    Wave-5 adds a measurement: in 08 the staff ENTERS AT x=0 — the one
    interactive surface is cropped by the left screen edge on the
    device with the most spare vertical, and the two visible pills fuse
    into one "DE" mass at x 140-290. The crop is a framing/fitShare
    fact, checkable in hudLayout/SongNotes constants before any pitch
    re-litigation.
147. **Commit to night.** 07: ring stones stay daylight-grey inches from
    flame, nothing throws radiating shadows from the fire, off-fire land
    sits within a stop of the sky. Needs the palette-side night ambient
    drop (the campfire agent's recorded ceiling), fire-warmed ring
    stones, and possibly cheap radial blob shadows from fire-lit props.
    Wave-5 RECONCILIATION — the panels collide here: wave 4 said
    "commit to night" (darker, moodier); wave 5 measured 59.4% of 07's
    pixels below L*10 (median L*6.4) against a reference night whose
    p5 never drops under L*32, with near/far conifers merged into one
    silhouette. The shared symptom is an UNDIFFERENTIATED dark. The
    fix is structure, not direction: a moonlit ambient that grades the
    treeline near/far, fire-warmed stones, radiating prop shadows —
    while the fire pool itself and the sky-to-treeline boundary stay
    untouched (every lens's keeps list).
148. **The postcard must catch the verb.** 05's busker reads as standing
    idle (the strum exists — the postcard shutter catches the arm at
    rest; consider posing the strum mid-sweep for the busk framing) and
    06 reads as a walking shot mislabeled (the encounter framing needs
    its own identity: two figures, mutual facing, closer camera — the
    staging landed but the postcard pose may predate arrival).

The wave-5 additions, from the wave-5 blind panel (2026-08-01; anchor
"ships beside ASH without apology", mean 4.42 — see STATE.md for the
full verdict map and the measure-first suspicion list):

186. ~~**Stage the creatures (emotion arc, wave 17).**~~ The emotion lens's
    sharpest finding: "the caption carries the feeling; the picture
    doesn't stage it — 06 says a deer held still through the whole
    verse; there is no deer in the frame." Worse than unstaged: every
    encounter, creature and weather alike, stood a random HUMAN through
    placeMeeting, so on a deer day the frame actively contradicted its
    own caption. Eleven creature encounters exist and all were
    prose-only. Give the most-met creatures real figures, one or two
    per run, in the travellers' own build idiom (boxPart, painterly,
    outline-first).
    **Piece 1 done (2026-08-07, run 119): the deer, and honest
    staging.** `actors/Deer.ts` — horizontal body over four legs, a
    steeply-risen ALERT neck and two splayed pale-lined EARS (the two
    marks no other silhouette has; at eighty metres a head-high
    quadruped with tall ears is unmistakable), quiet russet family at
    traveller values, the travellers' own lifted shadow floor. It
    breathes and occasionally flicks one ear — nothing else, because
    the line is about stillness and a fidgeting deer would unwrite it.
    Stood at 6.5-9 m (a wild thing choosing to stay, not a tame one at
    conversation distance), facing the bard; when the walk resumes it
    turns and leaves at 0.8 m/s — "without hurrying", staged. AND the
    staging now follows the writing generally: pure
    `meetingFigureFor(def)` (pinned by test over the whole table)
    routes traveller → person, creature → its own figure where one
    exists, and NOTHING otherwise — an unstaged line is honest, a
    mis-staged one contradicts the caption; weather stands nothing and
    the bard stays square. The bard still turns toward a described-but
    -unshown creature (it happened in a particular direction). Frame
    verified live through the real staging path: dusk, deer off-road
    right, ears reading, caption agreeing. 1240 tests (+1), build
    green. Remaining creatures by meet-frequency for later pieces:
    cat/dog/fox (village/forest commons), then the birds.
    **Piece 2 done (2026-08-07, run 124): the fox and the cat.**
    `actors/SmallCreatures.ts`, same idiom, one life signature each:
    the FOX ("sits down to listen, and pretends... it was only
    resting") is a seated triangle with tall pointed ears and the
    pale-tipped brush curled round its feet, whose only motion is a
    slow head-turn aside every ~9 s — the pretending, staged; the CAT
    ("tail going, deciding whether you are worth getting up for") is
    the game's smallest silhouette, a loaf whose tail is the entire
    performance and the only thing that moves. The deer's machinery
    generalized: a creatures Map + one drift record in RoadStage, a
    CREATURE_FIGURES table in meetingFigureFor (table-swept test
    extended), per-animal distances (deer 6.5-9 m, fox 5-7, cat
    3.5-5 — a cat concedes nothing by proximity). Both verified
    staged through the real path. Remaining: the escort-dog (needs
    walk-along behaviour, its own piece), then the birds. 1249
    tests, build green.
    **Piece 3 done (2026-09-08, run 160): the escort dog walks.**
    `actors/SmallCreatures.ts`'s `Dog` model already existed (it landed,
    unfinished, inside an unrelated squashed merge — #247's title names
    this piece but its diff is five v0.8 waves; the model was there, the
    behaviour was not: RoadStage wired him through the exact same
    stand-then-drift-outward path as the fox and cat, which is wrong for
    his own line — "walks you to the end of his street and no further"
    is a walk, not a wave-off). Fixed in `roadStaging.ts`
    (`DOG_ESCORT_DISTANCE_M` + the pure `nextDogTrailRadius(radius,
    walkedSinceDeparture, dt, departSpeed)`, unit-tested in
    `roadStaging.test.ts`) and `RoadStage.updateCreature`: once the walk
    resumes, the dog holds the exact radius he was met at — no snap to a
    new distance — and faces the direction of travel, for
    `DOG_ESCORT_DISTANCE_M` (40 m) of ground covered; only past that does
    he drop into the ordinary falling-behind every other creature starts
    immediately, from wherever his held radius was, so the switch from
    walking beside to being left behind has no seam. Verified live
    end-to-end through the real `RoadStage` (not just the pure helper):
    radius held flat for the first 40 m walked, then grew and the dog
    vanished at ~62 m, no console errors. 1356 tests (+4), build green
    (926.45 kB). **Task 186 down to one remaining piece: the birds.**
    **Piece 4 done (2026-09-08, run 161): the owl, the first bird.**
    The three remaining creatures (`answering-owl`, `nightingale`,
    `kingfisher`) are different enough in behaviour — a perched watcher, a
    hidden singer, a fast flash downstream — to be their own pieces rather
    than one, same split fox/cat got from the dog. Owl first, because its
    line describes a creature holding still and looking back rather than
    moving. `actors/Birds.ts` (a new file — birds are their own family,
    and more are coming): a compact, rounded, NECKLESS body (no legs shown
    at all — a perched owl's feet vanish into its own feathers), a flat
    pale FACE-DISC, two dark forward EYES (the one figure in the game that
    looks straight at the bard rather than in profile or three-quarter),
    and narrow close-set EAR-TUFTS — the opposite arrangement from the
    fox's tall wide-splayed pair, so the two never read as the same animal.
    Life signature: a slow head-tilt on a long clock, the curious
    sideways assessment "waits to see what you will do about it" asks
    for, nothing else. Wired into `RoadStage` at the fox's own distance
    band (5-7 m — not tame, not shy) and, since an owl's exit is a
    flight and not a walk, a new `OWL_DEPART_SPEED` (3.2 m/s vs every
    ground animal's 0.8) so it leaves the frame in about two seconds
    instead of nine. `meetingFigureFor`'s table and its sweeping test
    both gained the `answering-owl` → `'owl'` entry.
    One real bug caught by live verification, not by the type checker:
    the first draft bobbed `this.group.position.y` directly for the
    breathing motion, exactly the field `placeMeeting`/`updateCreature`
    use to hold the creature at ground height — the owl's own life
    signature was silently teleporting it to y≈0 one frame after being
    stood correctly. Fox and dog avoid this by bobbing an *inner*
    sub-group (`headPivot`/`body`) rather than the outer `group`; the owl
    now does the same (its own `body` sub-group holds the head pivot,
    and only `body.position.y` bobs). Caught by an ad-hoc Playwright
    check that read `owl.group.position` right after staging and again
    ~2 s later through the live per-frame loop — the two disagreed,
    which is what sent this looking for what else touches that field.
    Verified live end-to-end through the real `RoadStage` after the fix
    (`stage.placeMeeting` called directly with an `answering-owl` def,
    same TS-private-is-compile-time-only trick every prior piece's check
    used): staged at the correct ground height matching the bard's own,
    settled inside the encounter camera's frame after the rig's turn
    finished, head-tilt visibly moving, and on departure gone in ~53
    frames at 30 fps (~1.8 s) — clearly faster than a ground animal's
    walk-off, no console errors either side. 1356 tests (unchanged — no
    new pure logic; the depart-speed and distance-band picks are
    constants, not functions, the same treatment the fox/cat distance
    picks got), build green, 926.45 → 927.92 kB (+1.47 kB, a new actor
    file). No new runtime dependency (Playwright was a dev-only,
    `--no-save` verification tool, removed after the check). **Task 186
    down to two remaining pieces: the nightingale and the kingfisher.**
    **Piece 5 done (2026-09-08, run 162): the nightingale, and a real bug
    fixed underneath it.** `actors/Birds.ts` gained `Nightingale`, built
    deliberately as the owl's opposite on every axis the owl set, because
    its line ("takes your last phrase and returns it improved") and a
    real nightingale's own reputation are both about being heard far more
    than seen: smallest and dullest bird in the game rather than the
    boldest, thin visible LEGS rather than none, a head turned
    three-quarter AWAY rather than the owl's direct forward stare, and its
    one life signature is a THROAT PULSE (the pale breast box scaling, on
    a faster clock than the owl's head-tilt) standing in for the song
    itself, since there is no audio channel here, rather than a
    considering look. It keeps one thing from the owl's own design
    grammar: a single colour accent, here a warm rufous tail held cocked
    up — the one field mark a real nightingale actually carries.
    `encounters.ts`'s `MeetingFigure`/`CREATURE_FIGURES` and the sweeping
    test both gained `nightingale` -> `'nightingale'`. `RoadStage` stands
    it at a new 6-8 m band, further out than the fox/owl's 5-7 m ("a
    hidden singer does not come close to be seen"), and `OWL_DEPART_SPEED`
    was renamed `BIRD_DEPART_SPEED` and shared by both birds rather than
    given a second constant -- an exit is a flight either way, and the two
    birds differ in the meeting, not the leaving.
    The real find was underneath the model. Building this piece's own
    live-verification check the way every animal piece since the deer has
    (`placeMeeting` called directly, bypassing the random roll, TS-private
    being compile-time only) at first showed the departure moving at the
    GROUND animal's pace, not the bird's -- which led to driving the
    creature through the actual `setPhase('encounter')` to
    `setPhase('walking')` transition instead of the bypass, and that
    showed the real cause: `journey.ts`'s `LEGAL_TRANSITIONS` only ever
    lets `encounter` be entered from `walking` and exited back to it
    (never adjacent to `busking`), and `closeWalkTune`/`closeBusk` both
    clear `tuneMode` before `encounter`'s own logic runs -- so `tuneMode`
    is `null` for the entire time any creature is staged and for the
    entire time it departs afterward. But `updateCreature` (the function
    that calls every staged creature's own `update(dt)` -- the breathing,
    the head-tilt, the tail wag -- and runs the whole departure drift) was
    called from exactly one place: inside `updateBusk`, itself gated on
    `tuneMode === 'busk'`. Consequence, in real play, since the deer's own
    piece 1 (run 119, 2026-08-07): a met creature never animated at all
    and never actually left. It stood frozen and fully visible until the
    next same-species encounter silently snapped it to a new position (or,
    meeting a different species, left the old one standing as a stale
    ghost in the background indefinitely) -- the identical "unstaged/
    mis-staged" failure task 186 was opened to fix, one layer further in
    than the wave-17 finding that started the task. Every prior piece's
    own "verified live" claim was true, but only under the ad-hoc check's
    forced-busking condition (posing to `'busking'` before calling
    `placeMeeting`, which every piece's check did to get a running RAF
    loop) -- a condition real play can never actually produce for an
    encounter. Fixed by moving `this.updateCreature(dt);` out of
    `updateBusk` and into the main `update(dt)`, unconditional, beside
    `for (const person of this.shown) person.update(dt);` -- travellers
    already ran regardless of tune state; creatures simply hadn't.
    Verified three ways: deterministic single-step calls
    (`stage.updateCreature(1.0)`, no RAF/timing involved) across all six
    creatures confirmed no regression (deer/fox/cat still 0.8 m/s,
    owl/nightingale still 3.2 m/s, the dog's escort hold unchanged); a
    real `setPhase('encounter')` to `setPhase('walking')` round trip (not
    the bypass) held the nightingale steady through the meeting and then
    drove it out to `visible: false` over real frames, with `tuneMode`
    staying `null` throughout the hold and becoming `'walk'` (never
    `'busk'`) during the departure; and a deterministic 0.9 s step showed
    the throat-pulse itself advancing during the held meeting (scale 1 to
    1.084) where before the fix nothing could have moved it. `npm test`
    1356 green (unchanged -- the fix relocates a call rather than adding
    logic, and the new bird has no pure functions of its own beyond what
    `meetingFigureFor`'s already-swept table covers), `npm run build`
    green, bundle 927.92 -> 929.15 kB (+1.23 kB, one new actor class; the
    relocation itself is net-zero size). No new runtime dependency
    (Playwright again dev-only, `--no-save`, removed after). **Task 186
    down to its one remaining piece: the kingfisher** (a fast flash
    downstream -- different enough from both birds so far to stay its own
    piece).
    **Piece 6 done (2026-09-09, run 163): the kingfisher, and task 186
    closes.** `actors/Birds.ts` gained `Kingfisher`, closing the three-way
    split with the one axis neither the owl (face/pose) nor the
    nightingale (restraint/song) claimed: colour and speed. Built almost
    entirely around one oversized, straight, black dagger bill (real
    kingfishers are famously more bill than bird) on the most vividly
    coloured silhouette in the game -- cobalt-turquoise back, chestnut-
    orange breast, a small pale throat flash, coral-red stub legs -- and
    no tail at all, the one silhouette slot the owl (no legs) and
    nightingale (long legs, cocked tail) had not already claimed. Its life
    signature is a fast bill-dip (`headPivot.rotation.x`, clock 2.4 --
    faster than the owl's 0.42 head-tilt and the nightingale's 1.3 throat
    pulse), the coiled-to-dive readiness a real kingfisher shows right
    before it goes, matching the line's own "thrown stone" urgency more
    than either prior bird's stillness does.
    `encounters.ts`'s `MeetingFigure` union and `CREATURE_FIGURES` map,
    and the sweeping test in `encounters.test.ts`, all gained
    `kingfisher -> 'kingfisher'`. `RoadStage` stands it at the cat/dog
    band (3.5-5 m, the closest of any staged creature) rather than
    getting its own -- "a thrown stone" is a close-range image, and the
    exit was always going to matter more than the meeting distance for
    this one. The departure is where it actually earns its own piece
    rather than folding into the existing bird branch: a new
    `KINGFISHER_DEPART_SPEED` (6.4 m/s, double `BIRD_DEPART_SPEED`) makes
    it the fastest exit of any creature in the game, on its own branch in
    `updateCreature` ahead of the owl/nightingale check.
    Verified live end to end, in two parts after an early false start.
    First, deterministic: `stage.placeMeeting` called directly (bypassing
    the random encounter roll -- TS-private is compile-time only, the same
    trick every piece since the deer has used), then `stage.updateCreature`
    single-stepped 0.2 s with `departing` forced true -- radius advanced
    exactly 1.28 m (6.4 x 0.2), confirming the new speed constant is wired
    to this creature specifically and not shared with the other two birds.
    (A first attempt single-stepped 1.0 s instead and threw reading
    `creatureDrift.radius` afterward -- not a game bug: at 6.4 m/s a full
    second from this meeting's ~4.7 m radius overshoots `GONE_M` (11) in
    one step, and the departure completing mid-step correctly nulls
    `creatureDrift` by design. Fixed by shrinking the probe step, not the
    game.) Second, the real transition: a genuine `setPhase('encounter')`
    -> `setPhase('walking')` round trip (not the bypass), the same check
    run 162 used to catch the dead-`updateCreature` regression, held the
    kingfisher visible and undeparting through the encounter and then
    departed it to `visible: false` over real frames after the phase
    changed. This surfaced a real Playwright/CDP quirk worth recording:
    the first attempt awaited `setTimeout` *inside* a single
    `page.evaluate` call and measurably throttled the page's own rAF loop
    under it (a 300 ms/1300 ms wait read back as ~1.9 s/~3.0 s of wall
    time, and the simulation advanced barely 0.75 s of game time across
    both) -- switching to Playwright's own `waitForTimeout` polled in
    short hops between separate `evaluate` calls (matching every prior
    piece's own check structure) fixed it and the departure completed on
    schedule. A screenshot (bard posed mid-encounter, kingfisher pulled to
    a close, unobstructed bearing) confirmed the silhouette reads as
    intended: cobalt body, visible black bill, warm breast patch, no
    tail-clutter competing with either.
    `npm test` 1356 green (unchanged -- no new pure logic; the depart-speed
    and distance-band picks are constants, like every prior bird/animal
    piece), `npm run build` green, bundle 929.15 -> 930.29 kB (+1.14 kB,
    one new actor class). No new runtime dependency (Playwright dev-only,
    `--no-save`, removed after; the ad-hoc check script itself matched
    `.gitignore`'s existing `tools/_*.mjs` pattern and was deleted when
    done rather than needing manual exclusion). **TASK 186 IS NOW ENTIRELY
    DONE.** All seven of its creatures (deer, fox, cat, dog, owl,
    nightingale, kingfisher) are staged, animated, and depart correctly in
    real play -- the original staging-vs-caption mismatch the task opened
    to fix (a deer day showing a random walker standing in) is gone for
    good.
179. **Figure/ground value floor.** The panel's one measured-everywhere
    fault: bard-vs-surround dL 0.7 (02), 2.0 (01), 2.4 (07), 4.0
    (04/06) against the reference floor of 13.6-25.2 — the protagonist
    vanishes in greyscale; the red cloak's hue does all the work. START
    by measuring what 03 (dL 16.3) and 10 (12.1) already do right
    (likely the lit road behind the figure) and extend that mechanism;
    do NOT invent a rim light first. Keeps to honour: 08's inverted
    band order is load-bearing, and wave 11's diagnosis stands (value,
    not pose).
    **MEASUREMENT PHASE DONE (2026-08-01) — three premises DISPROVED
    with a flood-partition harness (now `tools/figground.mjs` +
    `tools/figground-partition.mjs`: silhouette-diff the bard, then
    flood his albedos white to partition figure pixels from his cast
    shadow).** Findings: (1) in every PASSING frame the knees-down
    "figure" is 0% bard — it is his cast shadow on a bright road; the
    panels compared shadow-vs-road in passers with legs-vs-road in
    failers. (2) At dawn there is NO shadow band swallowing the legs —
    the fault is the ABSENCE of a contact shadow under the figure (low
    sun casts it long, out of frame). (3) At low sun the figure is the
    BEST-LIT thing in frame (1.9x the road, white-flood measured) —
    the darkness is pure albedo, and the required correction INVERTS
    across the day (dark-on-bright at noon, light-on-dark at dawn), so
    no static albedo can serve both; the near-black-trousers attempt
    in Bard.ts's history already failed this way. (4) REAL DEFECT: at
    04-golden the bard's cast shadow renders LIGHTER than the road it
    falls on (L*31.3 on 28.7) — an inversion no shadow may have.
    **The re-aimed task (next run): guarantee a grounded contact
    shadow under the bard at low sun, and fix the 04 inversion (a cast
    shadow must never render lighter than its receiving surface).**
    Arithmetically sufficient (04: shadow to ~15 on a 28.7 road → dL
    ≈14; 01: ~22 points of headroom), ground-side (no halo terms),
    precedent in 144, and cannot regress 03/08/10 because it IS their
    mechanism. Measure with the partition harness, which must exclude
    cast-shadow pixels from the figure mask.
    **IMPLEMENTED (2026-08-01), with two corrections to the above.**
    (1) The "04 inversion" was ITSELF a measurement artifact — the
    partition harness compares shadow pixels against DIFFERENT road
    pixels; same-pixel ablation (clear castShadow, re-render) shows
    shadows properly 4-6 L* darker everywhere. The unguarded
    arithmetic was real though, so the guarantee shipped anyway:
    SKY_SCATTER's shade lift now reads sunFacing (orientation) not
    sunAmount (orientation×shadow), and residual cast-shadow gain is
    capped at SHADOW_GAIN_CAP 0.55 of the luminance removed. (2) The
    "22 points of headroom at 01" was arithmetically false: at dawn
    the FIGURE is the darker body, so darkening ground moves figure
    and surround TOGETHER — a contact mark cannot raise whole-figure
    dL there. What shipped: `ContactShadow.ts` (a draped, blended,
    edge-soft mark under the bard — three bugs en route: three.js's
    MultiplyBlending silently not honoured on this material, backface
    culling, and the fire-pool falloff shape being wrong for shadow),
    landing every daylight frame's contact in the passing frames' own
    8-15 dL-under-road band (01/04 previously had ZERO contact); no
    noon fade because THIS WORLD'S NOON IS 21.8° — the ramp was inert
    and was deleted. figground: 03 +2.1, 10/04 held, 01/02/08 small
    moves either way per the arithmetic above. **RESIDUAL, re-queued
    as the true remainder of 179: the dawn/low-sun figure-side value
    (dynamic, day-aware — no static albedo works; measurement phase
    proved the requirement inverts across the day).** ALSO FOUND:
    frame-quality's noon gate ALREADY FAILS ON MAIN (1.91 stops vs
    2.5 floor, pre-existing; this change nudges 1.91→1.93) — some
    earlier merge regressed it unnoticed; investigate separately.
    **Residual re-measured (2026-09-12, run 174) — the mechanism 03/10
    "already do right" is real, quantified, and cannot be safely extended
    to the failing frames.** This thread sat untouched since 2026-08-01
    (six consolidation passes never re-surfaced it — a real drift miss,
    logged so it isn't lost again) despite plenty of intervening lighting
    changes (task 121's 35% grass/road albedo raise, task 185's daylight
    land key). Re-ran `figground.mjs` against current main: the floor
    still fails at three of seven poses and one of them got WORSE than
    2026-08-01 — `04-golden-vista`'s full-band dL dropped from the
    original 4.0 to 1.4, the worst reading in the set. Extended the tool
    (still tools-only, no game code) to also report mean hue/saturation
    for the figure and its surround, to test "the lit road behind the
    figure" hint quantitatively instead of by eye. It holds up cleanly:
    every PASSING pose (`03-noon-forest` 25.4, `08-phone-portrait` 22.3,
    `10-tablet` 23.2) has a bright road directly behind the bard's legs
    (`behindL` 61 / 49.9 / 57.9); every FAILING pose (`01-dawn-road` 8.1,
    `02-morning-open` 4.8, `04-golden-vista` 1.4, `06-dusk-encounter` 2.9)
    has a dim one (`behindL` 21.4 / 30.6 / 26 / 18.9) — a clean gap, not a
    trend line. That confirms the mechanism; it does not hand this task a
    lever. Two independent blockers rule out the obvious next move (a
    day-aware figure-side brightness push, keyed to `sunHeight` the way
    `uBaseShade` already rides it): (1) the color script (task 166) marks
    dawn/golden/dusk CARRYING and binds "spend no runs there" — three of
    the four failing poses are exactly these hours, so raising the ROAD
    near the bard there (the real fix the data points to) is off-limits
    without a human relaxing that rule for a bard-local patch specifically,
    not the whole sky/palette. (2) `02-morning-open` is an ENACTING hour
    (not carrying) but still fails, and it shares `sunHeight` 1.0 exactly
    with the two best-passing poses `03-noon-forest` and `10-tablet` (all
    three measured live via `uSunDirection.value.y`) — so no uniform driven
    by sun height or day fraction can push `02` without pushing `03`/`10`
    by the same amount, and this task's own re-aimed brief explicitly
    forbids regressing them ("cannot regress 03/08/10 because it IS their
    mechanism"). A figure-only shader has no way to sense what's actually
    rendered behind it (no screen-space feedback in this pipeline, and
    building one is exactly the kind of weight CLAUDE.md's small-bundle
    pillar rules out for a single value-floor fix). Conclusion: this is
    not an engineering task blocked on more measurement, the way it looked
    on 2026-08-01 — it is now blocked on a human creative-direction call
    (does a small bard-adjacent ground patch get an exception to the
    CARRYING-hours rule, yes or no), logged under STATE.md's Blocked on
    human rather than left to look like unclaimed engineering work. `npm
    test` 1383 green (unchanged — tools/ only), `npm run build` green
    (933.11 kB, unchanged), `verify-all quick` PASS. See
    `tools/README.md`'s `figground.mjs` section for the new hue/sat
    columns.
180. ~~**Close the frame: foreground occluders.**~~ All ten postcards open
    on a clean ground plane; every ASH reference crops canopy, cliff or
    rock masses through its edges. Give the postcard framings (and the
    live camera's near field) occluding foreground masses cut by the
    frame — a canopy edge at top, a verge rock at a lower corner —
    per-framing, composed, not scattered. The composition lens's most
    repeated note and the cheapest depth the set can buy.
    **Done (2026-08-05, run 73): the wayside sentinels.** One large
    tree per ~60 m chunk (85% chance, sometimes two), stood INSIDE
    the ordinary tree verge (lateral ROAD_HALF_WIDTH + 2.8-4.2 m),
    sides alternating by chunk parity with a seeded flip, scale
    1.35-1.7 — a WORLD object, not a camera wing, because the walk
    is live and a mass that moves with the camera is a sticker on
    the lens. Own seeded stream (`sentinel:${index}`) so the
    existing tree placement is byte-stable; same exclusions as every
    tree (river/clearing/landmark/dressing). Frames: 02 gains a
    broadleaf crossing its left edge plus near canopy masses; 08
    gets the canopy-edge-at-top the task named, whose cast shadow is
    the dark anchor behind the noon-portrait gauge jumping 1.99 →
    3.16 stops. frame-quality all PASS. The road ahead stays clear
    (the VERGE fern lesson honoured). 1161 tests green, build green.
    Watch for wave 9: sentinel hit-rate on the busk/vista framings.
182. ~~**The noon gate is red on main — bisect it.**~~ `frame-quality.mjs`
    reports noon at 1.91-1.93 stops vs the 2.5 floor on pristine main;
    CI never runs this gate, so some merge regressed it unnoticed.
    Gauge facts already established (2026-08-01): stops =
    log2(p90/p10) over linear Rec.709 luminance, every pose shot
    through phase 'vista' (the vista framing is the whole gate's
    lens), noon pose = s 620 / day 0.55 / 1600x900; the file's own
    header ("every pose measures 3.3-6.8") is now stale — carry that
    into whatever gets written. Protocol: confirm reproduction, bisect
    main (build+measure per step), then judge honestly — real visual
    regression (fix the change), accepted-cost compression like task
    121's (adjust the noon floor with the full argument, per
    phone-portrait's minStops precedent at lines 74-85), or gauge
    artifact (fix the gauge). A failing check is a claim about the
    check first. Needs a fresh session — the bisect is many
    build+measure cycles.
    **Done (2026-08-05, overnight session) — gauge artifact; no merge
    ever regressed noon, and no commit bisect was needed.** The
    disproof: one build, twelve dates (Date pinned via init script),
    noon ranging 1.81-3.44 stops in perfect correlation with the
    biome the DAILY road lays at s 620 — forest days 2.7-3.4 (the
    treeline is the frame's dark anchor; p10 ~0.06-0.10), village
    days 1.8-2.2 (bright walls over bright ground; p10 ~0.17),
    riverside between, p90 essentially constant throughout. The
    2026-08-01 "red on pristine main" was a village noon; the header's
    "3.3-6.8" was written on a forest-flavoured day. The gate was
    rolling dice on the road of the day. Fix, per this task's own
    third disposition: the gauge now walks a PINNED road —
    `GAUGE_DAY = 2026-07-30` (forest at the noon s, mid-band of the
    forest dates swept), argless `new Date()`/`Date.now()` redirected
    per page, `performance.now` untouched so the loop runs normally.
    Measured on the pins: morning 2.89, noon 3.44, golden 3.94, night
    6.05, phone-landscape 3.94 — floors unchanged and honest again,
    morning now the pose nearest its floor. Byte-stable across
    re-runs. The true finding underneath the false alarm is KEPT as a
    new `noon-village` pose (gaugeDay 2026-08-01, minStops 1.6, the
    phone-portrait precedent): a village noon genuinely is the
    flattest family the game draws — that is an art observation for
    the value-ladder queue (145/179 family), and the pose exists so
    the flattest family getting flatter is caught. Tools-only change;
    1094 tests and build untouched-green. Standing lesson extended:
    postcard.mjs and land-histogram.mjs still shoot TODAY'S road, so
    wave-over-wave critique deltas ride the same dice — pin or note
    the dayKey when comparing waves (logged in STATE).

183. **Phantom shadows — measure who casts them (wave 7).** Three
    lenses independently named long dark streaks crossing road and
    grass "with no visible caster", reading as render banding and
    cutting the bard's silhouette (01/03/09). Suspicion-list
    discipline applies: they are almost certainly REAL shadow-map
    casts from offscreen trees — the symptom is true, the "banding"
    attribution is not. Instrument first: identify the casters per
    postcard framing, measure the shadow's value/softness against the
    references' (ASH shadows are softer and hue-carrying), and only
    then choose the lever (shadow radius? sun-shadow value floor?
    caster culling near framings? — NOT existence; grounded shadows
    are the 179 family's win). The colour lens adds the fix that
    "moves every frame at once": shadows should carry hue, cooler and
    still saturated, not grey — measure current cast-shadow S values
    before believing that too (wave 4 proved CAST_SHADOW_HUE
    chroma-gaining at noon once already).
    **Measured (2026-08-05, run 67) — the family SPLITS IN TWO, and
    each side vindicates a different judge.** New instrument
    `tools/shadowcast.mjs`: freezes the frame (app.stop), re-renders
    with the sun's shadows off and with each caster family silenced
    in turn, and diffs pixels — ownership by measurement, not theory.
    (1) DAWN 01: 31.8% of the frame is cast shadow, 96.5% tree-owned
    — the raking streaks are real offscreen-tree casts, as the
    suspicion list said. GOLDEN BUSK 09: 8.3% in shadow — trees 34%,
    the encounter's travellers 49% (pedlar+elder). (2) NOON 03: only
    2% of the frame is cast shadow (two-thirds of it the bard's own)
    — the huge diagonal bands crossing road and grass are NOT
    shadow-map casts. Confirmed by ablation: they persist with the
    shadow map off AND stay put when the sun (light + shader L both)
    is rotated 90°, while the bard's true shadow swings. They are the
    terrain's own BAKED tone field — `meadowAt`'s landform shade term
    (ground below lane height pulls 0.5 toward grassShade) plus the
    aToneLo/aToneHi world-noise drift — i.e. at noon the panel's
    "render banding" attribution was RIGHT, third case this session
    of a twice-refuted panel read proving partially true. That half
    belongs to the 144/166 value-ladder family, not to shadows.
    (3) THE COLOUR CLAIM CONFIRMED WITH NUMBERS: our cast shadows
    flip hue family (lit H≈39° warm → shadow H≈222° blue) and keep
    only 34-43% of their saturation (S 0.46→0.20 dawn, 0.47→0.16
    golden) — grey-blue drain. A Short Hike's shadow-side ground
    (screen1, measured rects): H44→H75 (same family, deeper green),
    S 0.73→0.46 (63% kept), V 0.77→0.46. So ASH shadows are DARKER
    than ours (V drop 0.31 vs our 0.09-0.12) but hue-carrying —
    the lever is saturated same-family-cooler shadow colour, NOT
    lighter shadows and NOT softness: our penumbra share is already
    0.73-0.8, reference-soft. Fix task queued as the skylight/
    CAST_SHADOW_HUE saturation pass; judge on re-shot 01/09 (casts)
    separately from 03 (bands — different system). Measurement-only
    run; no game code touched.
    **Depth run done (2026-08-05, run 72).** With the colour fix
    (166 piece 2) landed first, the depth lever: terrain shadowDepth
    0.42 → 0.14. Shadow value bite 18-29% of lit → 30-33%
    (reference 40%; the remainder is the ambient floor, correct to
    keep — a shadow with no skylight is night, not shade).
    Saturation retention in shadow now 72-82%: the deepening arrives
    as colour because the two runs landed in that order.
    frame-quality IMPROVED on the pinned road (golden 3.94 → 4.18,
    landscape → 4.39, all PASS) — deep coloured shadows are value
    structure, the "companion darks" wave 8's value lens measured as
    missing. Frames: dawn's raking ladder has real depth; 04's
    ground breaks into separately-valued patches. One variable;
    fray/edge untouched — if wave 9 still reads smear, softness is
    its own run. WATCH: dappled shrub-shadow density at golden hour
    (could read as leopard spots to a fresh panel).
    **Form run done (2026-08-05, run 75): SHADOW_EDGE 0.13 → 0.08.**
    Waves 8 AND 9 put shadow FORM top of the fault list under four
    lenses after colour and depth had landed — two independent panels
    flipping 183's "softness is not the fault" is the licence the
    narrowing waited for. Riser-to-fray ratio moves to ~4 lobes per
    ramp. Measured: noon penumbra share 0.50 → 0.13 (deep 0.8 —
    hard-edged noon shadows); dawn/golden stay soft (the ×8 low-sun
    projection stretch dominates — if wave 10 still reads smear
    THERE, the lever is the fray amplitude or the map resolution,
    not this riser). Frames: dawn's stripes carry ragged brush-lobed
    edges. All gauges PASS, 1161 tests green.
184. **Note-head overlap — measure the governor at last (wave 7).**
    Five frames name "fused brown blobs" where notes are close in
    musical time (01/02/03/08 portrait/10 tablet), while 05/09 with
    real spacing are excellent. This is the twice-refuted "noteheads
    ignore pitch" symptom, now with a sharper claim: a COLLISION at
    close musical spacing on certain aspects. Measure
    songNotes' worst-pair gap per viewport across the songbook
    (the laneSpan test claims eighths stay apart — re-derive that
    claim on the postcard aspect ratios with the CURRENT governor,
    including 6/8 Mulberry's quarter+eighth pairs), then fix the
    governor or the claim, whichever is wrong. Also from wave 7's
    mobile lens, fold into task 175: corner HUD labels are thin
    italic, plateless, low-contrast in four lightings, and sit in
    thumb/gesture zones; and 07's walk-on door reads as prose — an
    affordance question for the human (child-wins says a door should
    look tappable; the no-menus idiom resists).
    **Measurement done (2026-08-05) — THE PANEL WAS RIGHT ON THE
    THIRD LOOK; the twice-refuted symptom is real, and the CLAIM was
    what was wrong.** New instrument `tools/headgap.mjs`: at six
    sampled moments per viewport it projects every lit glyph (alpha
    > 0.25) through the live camera, using the same aPos/aScale
    buffers the GPU draws, and measures neighbouring centre gaps
    against summed projected head radii. Verdict: OVERLAP ON EVERY
    VIEWPORT — worst pairs at ratio 0.56 (desktop), 0.23 (phone
    portrait: heads 77% fused), 0.57 (landscape), 0.58 (tablet),
    where ratio < 1 is geometric overlap of lit heads. The laneSpan
    test's "tightest pair stays apart" claim pins NOMINAL arc
    spacing; the eye sees PROJECTED spacing, and the lane's
    perspective compresses gaps faster than the spawn-scale envelope
    shrinks heads — the claim measured the wrong space, which is why
    it survived two refutations while the symptom kept returning.
    **Re-aimed lever (next visual run, frame-judged):** make the far
    half of the lane honest in projection — candidates: steepen the
    envelope's far-scale, lengthen far spacing (arc easing), or lift
    far-note alpha floor so overlapped pairs are never both lit;
    tune against headgap ratios (target: no lit pair under ~0.9 on
    any postcard viewport) AND the frames, since a too-aggressive
    fix empties the runway the wave-2 urgency work built. The
    175-fold items above stand unchanged.
    **Diagnosis deepened (2026-08-05, before attempting the fix —
    read this first):** the overlaps are TWO problems wearing one
    symptom. (1) Pre-runway (small radii, mid-lane): the envelope
    saturates scale to full at runwayStart (~57% of flight), so the
    far half carries full-size heads into compressed projection —
    an envelope-curve fix (slower scale growth, lower cruise ink)
    is available and stays inside every pinned contract. (2) INSIDE
    the runway on phone portrait (the measured 0.23 pair has ~30 px
    radii — that is NEAR the barline): head size there is pinned by
    the letter-legibility floor (the pedagogy) while lane length is
    pinned by the viewport, so an eighth-pair's nominal spacing is
    simply narrower than two heads. No envelope can fix (2); the
    honest levers are per-viewport (longer portrait lane? staggered
    pitch offsets making overlap read as a chord? eighth-pair
    special-casing?), and each trades against a standing contract —
    a design decision needing fresh-session frame iteration, not an
    end-of-queue tweak. Left deliberately unfixed rather than
    half-fixed.
    **Problem (1) FIXED (2026-08-05, run 66): the envelope grows for
    the whole flight now.** The old envelope saturated scale at a
    sixth of the flight and rode 0.74 cruise ink — full-size,
    fully-lit heads through the whole compressed far lane. The pinned
    test was part of the fault: "full nominal presence (alpha 0.7,
    scale 0.95) for the entire last 1500 ms" is a NOMINAL-space
    blanket, and nominal 0.95 at the far end projects too small to
    read anyway — the ink bought nothing but fusion. Same death as
    the laneSpan claim: measured the wrong space. New shape
    (`glyphEnvelope`): scale climbs continuously SPAWN_SCALE 0.5 →
    full across the flight (SCALE_GROWTH_END 0.95), so nominal growth
    runs WITH projection growth; ink arrives over INK_BORN_SHARE 0.35
    and cruises at 0.55, so a close pair sits on visibly different
    rungs of the ramp (depth-ordered, not fused); the urgency ramp
    (0.45→0.95, swell 1.14) is untouched — the barline note is still
    unmistakably boldest, wave-2's inversion stays answered. The test
    pin was re-derived into eye-tiers: legible-and-climbing at
    1000 ms out (alpha ≥ 0.55, scale ≥ 0.7), plainly readable at
    600 ms (0.7/0.85), near-full through the scaffold's 350 ms answer
    window (0.85/0.95), plus a ceiling pin that the far half may
    never carry a full-size head. Headgap before → after (same day's
    road): desktop 0.79 → 1.2-1.7 mid-lane, landscape 0.53 → 0.68+,
    tablet 0.48 → 0.9+, portrait mid-lane 0.34 → 0.88. Every
    remaining sub-0.9 pair is the IN-RUNWAY eighth pair (summed radii
    50-60 px — two full-size heads near the barline): that is problem
    (2), still open, still the per-viewport design decision above.
    Frames read: depth-ordering visible on 01/03 (small dim D behind
    mid E behind bold near E), runway not emptied, imminent note
    still boldest; 08/10's in-runway pair still touches, as expected.
    1160 tests green (+3), build green.
    **Problem (2) re-measured and re-diagnosed (2026-09-18, run 192) —
    it is not an eighth-pair edge case, it is the tune's own beat.**
    `headgap.mjs` gained a correlation it never had: each measured glyph
    is now traced back to the `SongBeat` it belongs to (`notes.live`'s
    Map iteration order matches the instance buffer's write order
    exactly, signature marks aside), so a worst-pair reading now comes
    with the real millisecond gap between the two notes instead of a
    guess from BPM arithmetic. Run live across all four pinned
    viewports (6 samples each, 2.5 s apart, same protocol as before):
    portrait 0.40-1.20, landscape 0.93-1.11, tablet 0.60-1.24, desktop
    0.87-1.70 — three of four still overlap at their worst. The gap on
    every single overlapping worst-pair sampled was **652 ms — one full
    beat at `BASE_BPM` 92** — with only two samples (of 24) landing on
    326 ms, the actual half-beat/eighth gap. So the pair task 184
    piece-1 could not clear by envelope tuning alone is not a rare tight
    rhythm; it is two ordinary, adjacent quarter-note beats, which is
    the single most common spacing in every tune this songbook plays,
    whenever they also happen to sit a step or so apart in pitch
    (stepwise motion, equally common in a nursery tune). Re-ran the
    envelope arithmetic from piece-1's own numbers to see why 652 ms
    still collides: `URGENCY_START` sits at progress 0.45, which is
    990 ms before the hit — 338 ms *more* than a full beat — so by the
    time the earlier of two beat-apart notes is struck, the later one
    has already been inside the urgency swell for over a third of a
    second and is sitting at scale ≈0.94 nominal, not some low
    "still growing" value. Checked the pinned contract for headroom to
    spend: at the 600 ms-out checkpoint the floor is 0.85 and
    `glyphEnvelope` already delivers 0.943 — essentially zero slack.
    Any lever that shrinks, delays or dims a beat-spaced note's growth
    enough to clear this collision necessarily cuts into the exact
    tiers `songNotes.test.ts` pins from the wave-2/wave-7 critiques
    (the "imminent note is the boldest thing on the ribbon" contract),
    and does so for the *ordinary* case, not a rare one — this is a
    pedagogy-legibility trade-off for most of the songbook's own beat
    pattern, not an end-of-queue tuning pass. The one lever that does
    NOT cost legibility — a small horizontal (arc-axis) render-only
    offset for a beat-spaced, pitch-adjacent pair, the same convention
    real engraving uses to separate a printed second's noteheads
    without moving either one's staff position — was sized but not
    built: it would have to fully resolve to zero well before the
    earlier note's own hit window (`HIT_WINDOW_MS` 90 ms), since this is
    the one file in the game whose position doubles as the tap timing
    cue, and getting that taper wrong risks the single mechanic DESIGN.md
    calls out as the one to get right, with no human playtest available
    this run to feel whether it reads correctly. Logged under STATE.md's
    Blocked on human rather than shipped as a guess. `npm test` 1415
    green (unchanged — tools/ only, no game code touched), `npm run
    build` green (939.28 kB, unchanged). No new runtime dependency.

185. **The daylight land key (wave-13 arc, piece 1).** Wave 13's
    strongest cross-lens agreement: colour and value independently
    named the SAME five daylight frames (02/03/08/10/11) "engine
    defaults" — "the greens are an unbound ladder at equal
    saturation", "nothing dominates and nothing accents" — while the
    sunset hours are authored. The sunset frames get their unity free
    from a low warm sun tinting every surface; a high near-white sun
    shows every albedo raw. The colour script's noon section licenses
    the fix and its hour verdicts bind it (dawn/golden/dusk/night are
    CARRYING — untouchable).
    **Done (2026-08-06, run 98).** `landKey.ts` (pure: per-biome key
    colours = the palettes' own grass hexes; `landKeyAmount(sunHeight)`
    zero through dawn/golden, full 0.35 at the noon sun, 8 tests) +
    a chroma-plane ATTRACTION in the painterly fragment: albedos whose
    chroma points within 90° of the biome key rotate part-way toward
    it, luma preserved exactly, magnitude up to the chord; chroma
    pointing away — terracotta road, the bard's red, flowers,
    firelight — is untouched BY CONSTRUCTION, the palette's
    one-family-one-dissenter rule enforced by the hour. sky.ts sets
    the amount from sun height (the hour's half); RoadStage sets the
    key colour from the bard's biome (the place's half). Frames: 03's
    meadow reads as one warm family, 10-tablet's Kelly-green blast is
    bound, the rogue teal water comes into family; golden/night
    gauges byte-identical (p10/p90 unchanged — the carrying hours
    never see it). All poses PASS (noon hueSpread 0.317 → 0.271,
    above floor: bound, not collapsed). REMAINING PIECES of the arc:
    the lerp-to-sky hueless distance (fog hue authorship), the cloud
    medium mismatch on 10, the unhued white building, noon-village
    accents. 1229 tests (+8), build green.
    **Piece 8 (2026-08-07, run 114): first light reaches the ground —
    the handover trough closes.** Wave 16's dominant colour fault
    ("the hour lives in the sky and never reaches the ground",
    01/02/12/13) cross-checked against run 111's probe: pose 01's sun
    height is 0.060, which sat BETWEEN night's fade-out (ending 0.08)
    and the warm band's rise (starting 0.08) — a violet key at amount
    ~0.02 under a salmon sky. The schedule reshaped: NIGHT_KEY_OUT
    0.08 → 0.0 (night ends AT the horizon — once the sun is up, the
    ground keys to the horizon's wash, which is what a sunrise is)
    and LOW_SUN_IN 0.08-0.13 → 0.0-0.06 (full by first light).
    Continuity by construction: both modes exactly zero at 0.0.
    Measured: 01 re-shot moves 39% of pixels +5.9° warm — the meadow
    leans sage-rose inside the salmon wash instead of "midday
    olive-green no dawn light has touched"; 06-dusk (sun below
    horizon) BYTE-IDENTICAL; all gauges PASS unchanged. 12/13's dusk
    side of the same wave-16 family stays parked with 144/169 (the
    value-floor attribution runs 105-107 proved). 1236 tests (+1),
    build green. Judge on re-shot 01/02 at wave 17.
    **Piece 7 (2026-08-07, run 111): the pull stops draining what it
    binds, and the committed hours get their grip.** Wave 15's other
    family ("terrain green refuses the hour", 7 frames, identical in
    both samples — the grass tufts stay yellow-olive inside committed
    washes) taken to measurement first, and the cone attribution was
    HALF-RIGHT: the chroma-plane arithmetic confirms olive sits at
    sim ≈ 0 to the warm key in forest/riverside (breadth 0.5 → exactly
    half capture) and ANTI-family to the violet night key (pull ≈ 0 —
    the fire's exemption protects dry grass too, as run 105 recorded
    for the dusk seam). But the binding constraint was elsewhere:
    ablating breadth 0.5 → 0.85 changed under half a per cent of
    golden-frame pixels. Two shipped changes, each measured alone:
    (1) the painterly attraction was a chord LERP that lost up to a
    fifth of chroma magnitude near 90° — the fix was literally
    desaturating the grass it bound (mean dS −0.03 at amount 0.45),
    manufacturing the "chroma-dead" read three waves have faulted;
    it is now a true magnitude-preserving rotation (renormalised
    post-mix; safe because the chord only nears zero where the weight
    is already zero). Noon 03 re-shot: 16% of pixels move, dS +0.011,
    hue shift −0.4° — chroma returned, hue untouched. Night/dusk dS
    +0.036/+0.014. (2) LOW_SUN_KEY_MAX 0.22 → 0.45, re-derived from
    piece 4's own "gentlest mode" claim after two waves repeated the
    fault family against it: the committed wash is the hour whose
    light is the frame's law, so the albedo constraint is tightest
    there, not loosest (test re-derived with the argument, not
    weakened; 0.5 erasure ceiling holds; anti-family exempt by
    construction). Golden 04/05 re-shot: lit grass crests lean into
    the amber (hue +3.5-5.5° warm, dS now POSITIVE), shadow stays
    cool. ALL GAUGES PASS (golden 4.29 stops, night 6.47, noon 3.72,
    hueSpread floors held). 1235 tests, build green. Judge on re-shot
    01/04/05 at wave 16. Remaining family sites: the night-side olive
    exemption (parked — it is the 144/169 value family per runs
    105-107), escape hatches, noon-village accents.
    **Piece 6 (2026-08-06, run 110): the road stops being a colour
    hole.** Wave 15's new family, identical in both panel samples
    ("the lowest-chroma region in the image while taking the most
    area", six daylight frames) with the reference policy stated:
    ASH makes the path a saturated ochre, THE WARMEST OBJECT IN
    FRAME. The three biome road albedos chroma-scaled 1.35 about
    their exact lumas (village 0xb19065 → 0xbb8f55 S 0.43 → 0.55;
    forest 0x8f785d → 0x967752 S 0.35 → 0.45; riverside 0x9b8870 →
    0xa18767 S 0.28 → 0.36) — the value break each entry's comment
    defends is untouched by construction, and run 87's drift still
    rides on top. 02's road reads as warm sienna earth, the warmest
    large shape in frame; morning hueSpread 0.419 → 0.447; ALL
    POSES PASS. 1235 tests, build green.
    **Piece 5 (2026-08-06, run 108): the deep water follows the
    hour.** The "escape hatch" family's biggest member (waves 13/14:
    "rogue cyan/teal water and marsh materials that belong to no
    frame's palette", 01/04/09/11): paintWater's SHALLOW end has
    always been the horizon (the puddle entry's own argument — water
    shows you the sky) but the deep end mixed toward palette
    waterDeep at a FIXED hue, so a deep cell at golden hour stayed
    teal inside a fully amber frame. Deep water is the same sky
    attenuated by depth: the deep colour now leans 30% into the
    hour's horizon before the mix runs — a near no-op at noon, a
    warm lean at golden. 04's marsh pools read as cool notes inside
    the wash instead of foreign tiles; the biome's waterDeep still
    names the water's identity. All gauges PASS. 1235 tests, build
    green.
    **Seam measurement (2026-08-06, run 105 — measurement only, the
    next run's brief).** The 12/13 gold-to-slate midground seam
    sampled row-by-row (x 400-1400 of 3200, y 600-1100): it is TWO
    stacked cliffs. (1) A value cliff at y~620-650 (V 0.80 → 0.38) —
    the backlit-glow-to-unlit-land boundary, legitimate dusk
    structure. (2) The real fault, a CHROMA cliff at y~780-800:
    warm-dark S 0.35 → S 0.13 near-grey — the "cold slate" is not
    cold, it is chroma-DEAD. Re-measured after the run-102/103 hour
    key shipped: byte-identical, and the reason is structural — the
    dusk ground albedo is warm-OLIVE, which is anti-family to the
    violet night key, and the anti-family exemption that protects
    the fire protects it too. The attraction cannot fix this family.
    The actual mechanism is the complementary-multiplication drain
    the codebase already names (FOG_HUE_LEAD's comment: "a
    low-saturation cool mixed into a saturated warm lands on grey"):
    warm-olive albedo × violet dusk ambient = grey. The codebase's
    own answer to exactly this class is the ADDITIVE sky-scatter
    term (SKY_SCATTER: "a warm albedo cannot be multiplied into a
    cool shadow, so the shade side is given its colour additively")
    — and LOW_SUN_SCATTER's note records it starving at low sun
    once before. THE NEXT RUN'S LEVER: the scatter strength at and
    below the horizon (dusk sun height ≈ −0.14), tuned against this
    exact row sample (target: the y 800-1000 band keeps S ≥ ~0.25 in
    the violet family) and judged on re-shot 12/13; NOT more key
    amount, NOT albedo work, NOT the value cliff (structure).
    **THE SCATTER LEVER REFUTED SAME RUN (run 106), twice more, and
    the family re-attributed.** Widening lowSun's below-horizon fade
    (-0.22,0 → -0.30,-0.06; dusk moves from 30-55% to near-full
    scatter): the band byte-identical. Enriching the dusk fog's
    chroma ×1.8 luma-pinned (0x8a7c96 → 0x9178a7, the daylight-fog
    move): byte-identical again. Both REVERTED — nothing unverified
    ships. The row pattern is the tell the first reading missed: the
    grey rows ALTERNATE with warm-lit rows (y900 S0.32 warm, y950
    S0.06), so the "slate band" is the raking band STRIPES — and at
    dusk sunHeight = max(0, -0.14) = 0 gates every cast-shadow
    colour term (castShade, CAST_SHADOW_SKY) to zero by
    construction, while the stripes themselves are most plausibly
    the terrain's BAKED tone field, the same family the run-67
    shadowcast ablation exposed at noon ("the big diagonals are NOT
    shadows"). This is the 144/169 value-ladder family wearing dusk
    light, and its lever is a presentation decision (the tone
    field's dusk chroma), not a lighting knob. Three refuted levers
    is the stopping rule; the next attempt on this family should
    START with shadowcast.mjs on the 12 pose to partition
    band-ownership before touching anything.
    **Shadowcast partition run (run 107) — the shadows are innocent
    and the family is now fully attributed.** At the 12-dusk pose:
    cast shadows cover 17.6% of frame (61.7% trees, 12.3% the bard),
    and their photometrics are HEALTHY — vShadow 0.19 vs vLit 0.24,
    sShadow 0.36 vs sLit 0.31 (MORE saturated than lit), hue 220°
    blue vs 129° green lit: the dusk cast shadows carry hue exactly
    as the colour script demands. The grey S 0.13 band rows are
    therefore LIT ground: dark albedo at V ~0.21, where ACES (and
    the finishing S-curve's quarter-tone dip) crush chroma toward
    the display floor. The family's true owners: the baked terrain
    tone field's dusk values + the display transform at low V — a
    value/exposure design decision for the 144/169 pass (raise the
    dusk midground's VALUE floor so its chroma survives the
    transform; hue work alone cannot reach it, as three refuted
    levers and this partition now jointly prove).
    The family's second site (wave 14: "noon-green bushes under a
    saffron dawn sky" in 01; "bushes stay forest green inside a fully
    golden wash" in 05/12): hourKeyMode gains a LOW-SUN band —
    key = the HORIZON's own warm colour, amount 0.22 (the gentlest of
    the three modes; these hours carry themselves), breadth 0.5,
    active for sun heights 0.08-0.30 (dawn ~0.16 and golden ~0.12
    inside, morning out), fading to zero before the daylight biome
    rise begins — no hour pulled two ways. Cast-shadow coolness
    untouched by construction (the attraction is albedo-side; the
    complement rule lives in lighting). Frames: 05's midground
    bushes lean olive-warm into the wash; 01's greens calm. Golden
    gauge 4.30 stops (was 4.32), hueSpread up a step, ALL PASS.
    Remaining: 12/13's gold-to-slate midground seam (a different
    fault — the seam is the fog/terrain band boundary, not albedo),
    escape hatches, noon-village accents. 1235 tests (+1), build
    green.
    **Piece 3 (2026-08-06, run 102): the ground takes the night.**
    Wave 14's dominant family ("the sky is graded, the ground is not"
    — a chlorophyll-green field under a violet night sky in 07)
    measured to its arithmetic: `albedo * lighting` can only COOL a
    green with a pale moon (0x8f9ed6), never pull it into the night
    family — references grade sky-to-soil. The land key gains an HOUR
    MODE (hourKeyMode in landKey.ts): at night the key colour is the
    night sky's own zenith and the attraction gains BREADTH 0.65 —
    weight = max(cos,0) + breadth·(1−|cos|) — capturing the orthogonal
    case (green under violet) at full strength while the anti-family
    (the fire's warmth, the bard's red) stays at zero BY CONSTRUCTION;
    amount 0.38 fading out entirely before dawn's sun height, so the
    carrying hours between night and high day still see nothing.
    Frames: 07's field beyond the firelight reads violet-dark instead
    of chlorophyll; the fire pool untouched. Night gauge 6.42 → 6.45
    stops, hueSpread 0.164 → 0.201, ALL POSES PASS. Remaining family
    pieces: the golden-hour version (bushes staying forest green in
    the amber wash — needs the same mode with a warm key and its own
    care not to fight the sun's real tint), 12/13's gold-to-slate
    midground seam, the escape hatches. 1234 tests (+5), build green.
    **Piece 2 (2026-08-06, run 99): the air gets its colour back.**
    The "hueless cutout distance" half of the family, fixed with the
    lever sky.ts's own fog comments already licensed twice: the three
    daylight fog colours chroma-scaled 1.6 about their EXACT lumas
    (morning 0xa4c3e3 → 0x94c6f9 S0.278 → 0.406; noon 0xa9c8e8 →
    0x99cbfe S0.272 → 0.398; afternoon 0xd2c299 → 0xdbc280 S0.271 →
    0.415) — value untouched for the third time, because every value
    argument in those comments (distance sits below the sky, above
    the treeline) still binds. ASH's distance is a SATURATED blue;
    ours was half-way. Frames: 10-tablet's far treeline reads as
    blue woods instead of grey-lavender cutouts; 11's distance
    carries hue under the morning fog; carrying hours untouched
    (golden/night gauges byte-identical again). All poses PASS.
    1229 tests, build green.

181. ~~**Smoke as soft forms.**~~ The campfire smoke still reads as a stack
    of hard-edged translucent polygons ("a hovering boulder", "a render
    bug" — wave 2 called it stacked glass octagons; three waves on it
    is unchanged). The vertical mass in that quadrant is compositionally
    right (keeps list) — soften the FORMS: alpha-feathered edges,
    fewer/larger overlapping shapes, or a shader dissolve toward the
    top. Judge only by the re-shot 07.
    **Done (2026-08-05, overnight session): alpha-feathered edges, the
    first option, and it sufficed alone (one variable changed, per the
    house law).** The blocker was recorded in the geometry's own
    comment — "the painterly shader carries one opacity for a whole
    material and no per-vertex alpha" — so painterly gained its one
    per-vertex-alpha door: an opt-in `fadeAttribute` (define + `aFade`
    varying, SQUARED in the fragment so density biases toward puff
    centres; a linear ramp still reads a rim). Each puff plane became
    a fan around a centre vertex (fade 1) with rim corners at 0 — two
    extra triangles a plane buys the whole soft edge. Opacity 0.36 →
    0.52 because the squared falloff halves average coverage and the
    400 m telegraph must survive. The geometric climb-dissolve stays
    and still earns its keep (an evenly stacked soft column would be a
    glowing pillar). Judged by the re-shot 07 against this morning's:
    the stacked plates are simply gone — a soft warm haze at the fire
    dissolving into faint smudges up the frame, vertical mass intact.
    NOT yet verified: telegraph legibility at 400 m with the new
    falloff — eyeball a distant-camp frame in the next critique wave.
    1157 tests green, build green.
149. **Ground cover, round three: patches over specks.** The read is still
    "debris": individuated dark-stemmed spikes and litter-like pebble
    decals. References do broad tonal patches that disappear. Consider
    fewer, larger, softer tufts; merge pebble scatter into ground-tone
    variation; break 04's visible clone repetition.
    **First piece done (2026-08-06, run 91): the clones break and the
    litter thins.** Wave 11 named it exactly — "the same low ovoid
    bush lump... visibly the identical polyhedron duplicated": grass
    and ferns have had four silhouettes each since the meadow work,
    but the two LARGE masses were single seeds. Shrubs now draw from
    four seeds, rocks from three (density, albedo, scale untouched —
    the shrub's dark mass is noon-gate load-bearing and did not move:
    all poses PASS). Roadstone density 0.5 → 0.34/m², a third fewer
    "litter-like pebble decals" now that the ruts and the along-road
    tone drift carry the road's structure. 1209 tests. Remaining 149:
    the grass-card edge-on chevron read (a geometry question — blades
    crossing at the root — sized for its own run) and 07's black
    night spikes (value at night, possibly the same fix).
    **Second piece done (2026-08-06, run 92): the cross-blade.** The
    wedge fan (which fixed the asterisk read) was the chevron's
    cause: all five blades inside one ~70° wedge means an instance
    rotation that turns the wedge edge-on turns the whole tuft into
    five floating lines. The LAST blade now stands across the
    prevailing direction — every camera bearing sees at least one
    blade's face, the other four keep the clump's lean, same blade
    count and stream order (zero triangle cost). The wedge test was
    re-derived, not weakened: the first four blades still pin < 2.6
    rad, and the whole tuft pins < 3.0 (a rosette's back-to-back
    blades would exceed it). Frames: 03's foreground tufts read as
    grounded clumps. All gauges PASS, 1209 tests. Remaining 149:
    07's night spikes only (value-at-night question).
    **Investigated, not fixed (2026-08-31, run 138): the first candidate
    cause was measured and REFUTED.** `grassTuftGeometry`'s root-to-tip
    vertex colour gradient (dark root, pure-white tip — a fixed,
    hour-blind contrast) looked like a plausible source of a bright/dark
    pair once night's ambient crushes everything else dark. A fix was
    built (soften the tip) but checked against `07-night-campfire`
    before shipping and found to change NOTHING — the actual spike
    sampled turned out, via a per-instance camera-projection raycast
    (the method `scatter-probe.mjs` uses), to be a conifer tree in one
    sample and, on a second sample elsewhere in the open meadow, an
    isolated single-pixel ~46-47 luma fleck consistent with a
    campfire-scene firefly/ember particle — neither is ground cover. The
    fix was reverted; tests and build confirmed back to the unmodified
    green baseline. The wavy/streaky texture across the dark meadow that
    motivated the original complaint is still visible by eye in real
    screenshots and was NOT explained this run — the right next
    instrument is a ground-cover-colour probe (raycast every grass/fern
    instance, sample its own rendered colour, exclude everything else),
    not a blind scan line, which is too easy to snag a tree edge or a
    particle on. See STATE.md's run-138 handoff for the full account,
    including the incidental finding that `land-histogram.mjs`'s direct
    `app.renderer.render()` measurement method skips task 168's
    finishing/LUT pass and reads a pre-finishing buffer — worth knowing
    for whoever next trusts a number out of that tool.
    **Final piece done (2026-09-01, run 139) — TASK 149 COMPLETE: the
    ground-cover-colour probe, and the sliver closes as NOT ground cover.**
    Built the instrument run 138 sized: `tools/ground-cover-probe.mjs`
    extends `scatter-probe.mjs`'s per-instance camera projection (narrowed
    strictly to `grass`/`fern` — never roadgrass/flower/reed/bankgrass/
    shrub/log/rock, a different vocabulary question) with actual
    rendered-pixel sampling through `app.renderFrame` (task 168's
    finishing/LUT pass — not the bare `renderer.render()` run 138 caught
    the older tools skipping it with). Posing the exact pinned
    `07-night-campfire` (`s: 1400`) turned up something better than a
    variance number: **zero grass/fern instances land on screen at that
    pose at all.** Cause, traced and confirmed: `RoadStage.makeCamp`
    always places the fire at `road.stops[stops.length - 1]`, ignoring
    whatever `s` a resting pose asks for, while `WorldStreamer`'s
    grass/fern LOD window (~90 m) follows `journey.s` itself — on the day
    measured the road's real last stop sat at `s: 1790`, 390 m past the
    pinned pose's LOD window. Real play never hits this (`arriveAt` only
    fires `setPhase('resting')` once `journey.s` is already within the 4 m
    `ARRIVE_RADIUS` of the stop), so this is a HARNESS mismatch, not a game
    fault — but it means the exact pinned postcard everyone has been
    reading the "wavy/streaky" complaint off has no grass/fern in it at
    all, confirmed both by the probe and by eye in a re-shot postcard (the
    dark meadow is bare terrain, no blade geometry visible). Whatever
    texture is there is provably not ground-cover colour. Reposing at the
    road's actual last stop (queried at runtime, matching what real play
    produces) DOES put grass/fern in view (~970 instances, almost all
    `grass`): dark-meadow-only luma CV measured 0.49-0.52, higher than a
    `03-noon-forest` daylight baseline's 0.32-0.33 — expected from the
    much lower absolute luma at night (CV's denominator) and a single
    falloff point light rather than a diffuse sun, not evidence of a
    texture fault on its own. The decisive number: a variance-decomposition
    "banding" check (does an instance's screen position predict its luma,
    independent of its own random per-instance colour) put only 7-9% of
    the dark meadow's luma spread on screen-x position and 10-13% on
    depth — LOWER than or comparable to the SAME check on the
    never-complained-about noon baseline (16% screen-x, 2% depth). If real
    spatial streaking were present in grass/fern colour, this share would
    be elevated, not merely in line with an ordinary daylight frame's own
    banding. Both threads point the same way: the ground-cover-colour
    hypothesis for 149's sliver is REFUTED, this time with a positive
    mechanism (a harness pose bug) rather than a shrug. TASK 149 IS DONE.
    What is left, explicitly out of this task's "ground cover" remit: the
    postcard.mjs `s: 1400` resting-pose mismatch itself (a real tooling
    bug, unfixed — see STATE.md's run-139 handoff), and an incidental
    observation from the corrected-pose screenshot that the wider meadow's
    lumpy look may be SHRUB silhouette density rather than grass colour at
    all — a different vocabulary question, sized as its own future task if
    a critique names it again. `frame-quality`/`shader-check` both PASS
    unchanged, 1249 tests green, build green (docs+tool-only run — no
    game code touched).
150. **Close-range character pass.** Near-frontal face is eyeless in 06
    (face marks exist — check angles/culling), rear head reads as a void
    cube (hair mass value), hat crown-brim gap leaks background in 02,
    NPC limb joins still gap at close range.
    Wave-5 extends: the travellers in 05 decompose entirely (hip gaps,
    hairline tapering legs, and two unsupported boxes floating near the
    banner pole — the last is likely a staging bug worth checking
    independently), and the emotion lens's top finding across ALL ten
    frames is that the bard has no readable facial feature at any
    postcard distance — ASH's whole charm budget is one large white
    eye on a small sprite. A face readable at distance is a character-
    design decision, not a bug fix; try it behind a comparison shoot.
    **Audit + second piece (2026-08-06, run 96).** The list re-measured
    against the current build, because most of it predates the face
    work that shipped inside Bard.ts/Traveller.ts iterations: the bard
    HAS a test-pinned face (eyes/nose/mouth, clearance-pinned after the
    buried-eyes fault); 06's near-frontal traveller face READS (eyes,
    nose, brim — read off the shot frame); 02's "crown-brim gap" is the
    brim's own lit top face seen from behind — correct hat anatomy, a
    stale wave-5 read, no leak reproduced; the 05 floating boxes do not
    reproduce (the cart's load sits on the tray). WHAT WAS STILL TRUE:
    the elder read as "a rock with a hood on" at every range — her file
    twice rejected lightening (lamp effect both times), and the design
    that survived ("dark mass, one small light note at the top") had no
    light note: the face patch sat flush with the hood, in its shade,
    on the shared skin material. Fix inside her own design: patch a
    fifth larger, a centimetre prouder so low sun finds its edge, own
    material one step past shared skin (rim 0.85, floor 0.8); eyes and
    mouth ride out with it. A/B same-frame crops + re-shot 05/06: the
    light note exists at postcard distance, no lamp effect, palettes
    untouched. ALSO measured en route: the finishing grade is NOT what
    darkens her (pass-off crop identical) — her read is palette + hood
    shade + backlit staging. Remaining 150, honestly: the mannequin
    family is now stiffness/pose-variety, not anatomy — an idle-pose
    piece if a wave asks again. 1221 tests, build green.
    **NPC-void measurement (2026-08-07, run 115) — the "unlit navy
    voids" family REFUTED as an albedo problem and re-attributed to
    the 144/169 value family.** Waves 15+16 both named the travellers
    "flat unlit navy-black voids at the exact focal point" of the
    golden frames (05/09). Sampled before obeying: the NPC bodies sit
    at the SAME value as the bard's praised cloak (V 0.20-0.24) with
    warm hues — the light lands; "unlit" is false — but at HALF his
    saturation (S 0.29-0.39 vs 0.66). The prescribed-looking fix
    (raise the palettes' chroma, cloth/under/crown ×1.7 about exact
    luma, values pinned) was BUILT, SHOT AND REVERTED: it moved 0.63%
    of frame pixels and the body samples by ±0.03 S — because V ~0.21
    is the ACES + finishing-curve chroma-crush regime run 107
    partitioned at the 12/13 dusk band. Albedo chroma cannot survive
    the display transform at that value. THE FAMILY'S TRUE LEVER is
    the shade-side VALUE floor at low sun — the same 144/169 lever as
    the dusk band, now with a THIRD independent site (dusk stripes,
    wave-16 value lens's "midtones scooped", NPC voids). The
    traveller palettes' own guardrails (never lighten a part) bind
    the albedo, not the lighting — the value floor is lighting-side
    and does not collide. No code shipped (measurement + revert).

143. **The road's soft edge.** Wave 3's ablation identified the road's
    soft-blended boundary against the grass as the biggest remaining
    soft-shape offender in 01/02/03 (it reads as part of the "smear"
    family). A crisper, more deliberate carriageway edge — wheel-rut
    lines, verge break — in RoadStage/world geometry. Flagged by the
    shadow agent, not yet attempted.
    **Done (2026-08-31, run 137): the shoulder commits instead of
    dissolving.** `buildTerrain`'s shoulder blend (`WorldStreamer.ts`)
    carries the road-to-meadow transition in vertex colour across two
    intermediate columns (u 2.1, 2.5) between the carriageway edge
    (1.7) and the shoulder's end (2.9) — the blend WEIGHT's shape is
    what those intermediate vertices commit to, and it used to be
    `t * t`, spending the whole 1.2 m band easing gradually toward
    meadow from the road edge onward. art-quality.md's adamgryu note
    names exactly this ("winner-take-all... kills the soft road edge",
    the splatmap's highest-channel-wins trick) as the fix family. Full
    winner-take-all (a hard per-vertex step) was rejected: this file's
    own recurring lesson is that a value corner at a vertex survives
    as a crease no tuning removes, and a stepped edge would be exactly
    that. The middle path: `smoothstep(0.55, 1, t)` — track holds
    essentially unchanged through both intermediate columns (0%, 17%
    meadow at u 2.1/2.5) and the transition concentrates into the
    final 0.4 m, while staying zero-slope at both ends like every
    other blend in this function. Postcard pairs shot before/after on
    01/02/03 (the walking-phase frames closest to the road): the
    carriageway now reads as ending at a place instead of bleeding
    into the field, no new seam or crease visible at any of the three.
    `frame-quality`/`shader-check` both PASS unchanged, 1249 tests
    green, build green. Untouched: the wheel-rut lines themselves
    (already crisp per task 149/166's earlier work) and RoadStage —
    the whole fix lives in the terrain vertex-colour function, no
    RoadStage change was needed.

133. ~~**The songboard as presentation, not billboard.**~~ Done
    (2026-07-31, wave 2 — superseded mid-task by the human's "notes coming
    at you from the front"): the plank is gone; SongNotes draws a
    translucent parchment ribbon leaving a barline beside the bard,
    fanning off the road and dissolving before its own vanishing point,
    notes riding it toward the player. Ink more opaque than paper (the
    rules survive a bright sky; the paper gives way to the world); straight
    staff rules (the wobble was painterly band-noise, not geometry — the
    ribbon runs its own shader with per-vertex alpha, sharing the painterly
    light via a GLSL chunk); paper sized per song; closed-loop frame fit
    (`fitShare`) after the camera moved mid-task; pitch contrast re-floored
    at LIGHT_FLOOR 0.34, worst hour 5.74 WCAG measured on rendered pixels.
    Lane width in the walking frame: 29% → 12%. With notes in every
    walking frame, the board is now the composition's biggest problem: a
    beige plank sitting on the vanishing point. Rework toward diegetic
    lightness — size to the live note span, off-axis placement scaling with
    aspect, material that belongs to the world (parchment translucency?),
    straighter staff rules (the hand-drawn wobble reads as damage at DSF2).
    The staff must stay musically correct and legible at phone sizes.
134. ~~**Light and air, second pass.**~~ Done (2026-07-31, wave 2). The
    grey haze was never the fog keys (STATE item 10's hexes had been
    rotated rounds ago): ACES tone mapping desaturates the haze on its
    shoulder (S0.274 in → S0.122 out, measured), and the 60/40
    warm-olive/cool-blue mix cancels toward neutral. Fixed with
    FOG_CHROMA/FOG_HUE_LEAD — value blends as before, hue blends most of
    the way to the air's own. Golden-hour shadows: LOW_SUN_SCATTER 3.0
    gated by a lowSun term (0.05 → meaningful cool component; night gated
    off after measuring a 0.77-stop cost ungated). Warm bounce: the
    critique's own prescription (warm upward faces) MEASURED WORSE
    (hueSpread 0.167 → 0.106 — at low sun everything faces up); replaced
    with warmth along the sun's horizontal bearing (0.182). Shadow
    smudges: edges restored with SHADOW_EDGE 0.34 (the penumbra was
    map-texel stretch ~8× along a 7° sun). All six gates PASS; morning
    land p90 held at 145 (did not fall; raising it toward 170 is task
    122's pale-ramp re-derivation, deliberately not half-done here).
135. ~~**Camera variety and phone framing.**~~ Done (2026-07-31, wave 2).
    Per-mood framings through the existing damping: vista rebuilt as a
    TALL shot (horizon 0.32 → 0.25, bard 0.42 → 0.24 of frame height —
    distance/fov deliberately unchanged, see below); encounter in, down
    and turned (lookYaw −0.22 rad toward placeMeeting's fixed bearing
    band; bard 0.41 of frame, hat breaks the skyline); walking gains
    imperceptible drift/sway (~3%/min) so consecutive moments differ;
    posed shots zero both (postcards stay deterministic). Phone:
    WIDEN_RISE_SHARE is gone — replaced by TALL_LIFT_MAX camera-height
    ramp (skyline 0.29 → 0.21 on 390x844, midground band 1/14 → 1/4 of
    frame). Finding recorded in the vista comment: frame-quality shoots
    every pose through the vista mood, whose noon has 0.10 stops of
    headroom — distance and fov cost stops, height is free.
136. ~~**Blind re-critique, then reassess.**~~ Done (2026-07-31, wave 2):
    same six-lens panel, same references, fresh frames. Mean 4.3 → 5.4;
    04-golden-vista 6.75 and 07-night-campfire ~6.5 brushing the bar;
    03-noon-forest weakest at 4.25. Verdict: "one focused wave below
    shippable." Re-derived gaps became tasks 137-141 above.

## The v0.7 queue: "human eyes on it" (human-set, 2026-07-31)

The v0.6 queue above is superseded. A human is taking the repo local, where
the game runs on a real GPU and can actually be played and compared against
the reference games. That changes what is worth doing here: the cheap
measurable bugs have largely been found, and the remaining questions are ones
no agent in this environment can answer.

Read STATE.md's HANDOFF block before picking any of these up.

122. **Verify the land actually got lighter — with the right statistic.**
    Task 121 (scheduled) raised grass/road albedo 35% across all biomes and
    measured the morning pose's MID-BAND SHARE going ~1.3% -> ~24%. That is a
    real result and it is not the same statistic as land p90, which is what
    'the land never carries a light value' is about. An interactive wave
    reached the same conclusion independently and lifted only each biome's
    `*Dry` tone; main's larger lift superseded it in the merge, and the pale
    ground ramp fix from that wave (painterly.ts, a ramp documented as
    narrower that measured wider) is still in the tree ON TOP of main's 35%,
    a combination neither change was tuned against. So: build a land-masked
    histogram (hide the sky dome, set the clear colour to a sentinel, so
    'land' is every pixel of real geometry) and measure p90 on 02-morning and
    03-noon. Whole-frame p90 is dominated by sky and proves nothing. Then
    check the two changes have not compounded into blown-out ground.
    SUPERSEDED TEXT, kept for its method: commit `f510ab4` lifted each
    biome's `*Dry` tone and widened the pale ground ramp, claiming a land-
    masked p90 in L170-190. THAT CLAIM IS UNVERIFIED — the agent died before
    reporting. Build a land-masked histogram (hide the sky dome, set the clear
    colour to a sentinel, so "land" is every pixel of real geometry) and
    measure p90 on 02-morning and 03-noon. Whole-frame p90 is dominated by sky
    and proves nothing. If it did not move, the albedo lift is cosmetic and
    the item is still open.

123. **Explain noon and night losing value in the same commit.** noon 3.66 ->
    3.08 stops, night 7.06 -> 6.65, hue spread at golden 0.024 -> 0.185 and
    phone-landscape 0.021 -> 0.212. All still pass the gate. A dry-grass
    albedo lift should not obviously do any of that. Bisect it.

124. **Figure-to-ground separation at the busk.** Measured: the bard separates
    from the ground behind him by 2.0 sRGB levels at 20 px and the dusk
    traveller by 0.4, against 16.4 for the campfire frame. Cause is diagnosed
    and should not be re-diagnosed: at day 0.82 the sun is on the FAR side
    from the busk camera, so the only side an instrument can be carried on and
    be seen is the shade side (busking lute L49 against L36-45; walking lute,
    sunlit, L132 against L95). It is a VALUE problem, not a pose problem.
    Levers in order: `uRim` on the figure and instrument materials (0.32
    today); `grain` (0.35) so more pale colorVariant mixes in; or accept that a
    busk at a low back-sun is a rim-light shot and light it as one. The
    instrument albedo lives in `core/instruments`.

125. ~~**The gate rewards darkening and should not.**~~ Done (Run 214,
    scheduled). `tools/frame-quality.mjs` measured whole-frame stops, so a
    wave that darkens the near ground passes it while making nothing
    lighter — which is exactly what happened in wave 11 and was only caught
    by a critic building a control tree. Added a land-masked `p90` floor
    alongside the existing stops floor, reusing task 122's already-proven
    technique (`land-histogram.mjs`: hide the sky dome named `'sky'`, paint
    the clear colour a sentinel, calibrate it LIVE against the finishing
    pass's own tonemap+LUT rather than assuming pure magenta reads back
    unchanged — that assumption cost task 122 two tasks' worth of silently
    wrong measurements the first time). `analyse()` now returns `landP90`
    (land-only linear luminance p90) alongside the existing whole-frame
    stats, gated via a new per-pose `minLandP90` on the five plain-daylight
    poses: morning 0.22, noon 0.19, noon-village 0.45, phone-portrait 0.42,
    phone-landscape 0.13 — about a third under what the pinned gauge day
    currently measures for each, same headroom discipline as the existing
    `minStops`/`minHue` floors. Golden and night deliberately carry no
    floor: their land is dim by the authored low-sun wash and the
    campfire's small lit pool, not by the "flat midday" fault this gate
    exists to catch — the same reasoning `hueSpread`'s golden/night
    exclusion already uses, in reverse. `tools/README.md`'s
    `frame-quality.mjs` section and `land-histogram.mjs`'s own header
    comment (which had named task 125 as the pending decision) both
    updated. Verified live against a local `vite preview`: land p90 reads
    sensibly below whole-frame p90 at every pose (the mask is doing real
    work), PASSes with the floors in place, run-to-run jitter well inside
    the headroom. `npm test` 1398 green (unchanged — no unit coverage of
    `tools/`, the established precedent for this directory), `npm run
    build` green (939.72 kB, byte-identical — no application code
    touched). No new runtime dependency.

126. **Play it.** Nobody ever has. The busking mechanic is the core of the
    design and has never been judged for feel: whether the timing window is
    forgiving enough, whether the letter-fading scaffold teaches, whether idle
    busking is satisfying or just idle. `tools/autoplay.mjs` proves the notes
    are right and structurally cannot answer any of this.

127. **Check the performance tiers on real mobile hardware.** `detectQuality()`
    has three tiers that have never run on a phone. Logged under "Blocked on
    human" in STATE.md since the v0.6 merge.

128. **Re-baseline the critique against real reference frames.** Every "not
    shippable" verdict in this project was scored against a written rubric by
    an agent that has never seen A Short Hike or Spiritfarer. With reference
    screenshots available locally, a genuine side-by-side becomes possible for
    the first time — and the standing 3-of-10 count should be re-derived
    rather than inherited.

## The v0.6 queue: "the road in three dimensions" (human-set, 2026-07-28)

Seeded from the harsh frame-by-frame critique in STATE.md's "At a glance"
("Still wrong, in the order a next run should take them") — read that
section before picking one up, since it has the reasoning each item here
is a one-line pointer to. Take them roughly in order; reprioritize freely
if a bug turns up that matters more.

115. ~~**Scatter on the road.**~~ Done (Run 45, scheduled). Investigated
    before writing any code, because the claim didn't match a read of
    `WorldStreamer.ts`: `roadgrass` and `roadstone` — tufts on the crown and
    the outer lip, loose stone spilling onto the shoulder — were already
    real `ScatterKind`s, present since the v0.6 initial commit (3ef8d0c),
    with their own keep-out zones around the wheel ruts and the bard's own
    footfall. A headless scan (`window.bard.stage.scene.traverse`, counting
    `InstancedMesh`es by name) confirmed both render with real instance
    counts at every point sampled along the road, and a screenshot confirmed
    they're visible, if sparse in the middle of the carriageway. So the
    critique this task was seeded from was wrong about two of its three
    items — worth recording since "suspect the check first" (STATE.md's
    standing lesson) applies the other way too: this time a *finding* was
    the thing to suspect, and it would have been cheap to skip straight to
    "add more tufts and pebbles" without ever opening the file.
    The third item was real: nothing painted standing water anywhere. Added
    it. `puddleGeometry` (`src/three/world/geometry.ts`) is a flat, low,
    irregular ellipse — not a circle, which reads as a coin dropped on the
    road — fanned from a centre vertex, wound so its normal faces +Y (the
    only direction the camera ever looks at it from) since `solidMaterial`
    is front-face-only. A new `puddle` `ScatterKind` places it in the rut
    band alone (`RUT_BAND`, the same `RUT_CENTRE`/`RUT_HALF` geometry every
    other carriageway kind treats as a keep-out zone) — the one place on the
    cross-section real rain would actually collect, and the reason
    "puddles in the rut" and "tufts in the rut" were never both going to
    happen: the rut stays bare of growth *because* it's the low, worn,
    sometimes-wet part of the road, which is exactly the ground a puddle
    wants. Colour is a fixed cool grey-blue mixed toward each biome's own
    road tone (`0x3c4d54` toward `p.road`) rather than a per-biome palette
    field — no real-time reflection exists to differentiate, so one water
    colour, biome-tinted by the earth it sits in, was enough. `density.puddle`
    is a new `BiomePalette` key: driest in village (open, sun-dried, 0.35),
    wettest in riverside (low ground, near the water table, 1.3), forest
    between the two (shaded, holds rain longest, 1.0).
    Verified with a 19-point headless scan along a full day's road: puddle
    `InstancedMesh` counts present and increasing with distance (never
    zero once past the first chunk), zero console/page errors. Screenshots
    at several of those points, cropped and inspected directly, show the
    puddles reading clearly as water — cool and pooled in the rut, distinct
    from the warm road and the green verge — alongside the pebbles and
    tufts that turned out to already be there. `npm test` 745 green
    (unchanged — no unit tests cover `src/three/world/`, the established
    precedent for this whole module; verification is screenshots and a
    live-scene instance scan, same as every other Three.js-era change),
    `npm run build` green (691.65 KB vs 690.96 KB, the new geometry
    function only).
    **Flagged for whoever picks up task 119 next**: the same "already built,
    never marked" pattern applies there too. Skyline landmarks
    (`Landmark` interface, `landmarksNear`/`chooseLandmark`/`raiseLandmark`,
    chapel/stones/trilithon/tree geometry) are fully wired into chunk
    building, not stubs — worth a screenshot check before assuming task 119
    means starting from nothing.
116. ~~**Fix the campfire sitting pose.**~~ Done — already built, closed here
    rather than by new code (Run 50, scheduled consolidation). Task's own
    claim ("`resting` calls `setPose('sitting')` and the bard stands upright
    anyway") doesn't match `Bard.ts`: `update()` already blends a full seated
    rig off `sitAmount` — bent knees with the shin composed from
    `SIT_SHIN`/`SIT_PELVIS`/`SIT_THIGH`, a dropped hip, a torso lean that pays
    back the pelvis rotation before leaning toward the fire, and — the part
    the file's own comments call load-bearing — the cloak's hem is
    *shortened*, not just slid, so it doesn't swallow the lap or drag the
    collar up over the head the way a naive fix did first. All of this has
    been in the file since the v0.6 initial commit (`3ef8d0c`), the same
    commit this task's own text describes as broken. Fourth instance of the
    "already built, never marked" pattern tasks 115/119/120 flagged.
    Verified visually rather than trusting the code read alone (STATE.md's
    standing lesson): `tools/postcard.mjs`'s `07-night-campfire` shot (fresh
    this run) shows the bard seated on the ground at the fire, knees bent,
    torso leaned in, cloak gathered — not standing.
117. ~~**The camp lantern.**~~ Done — already built, closed here rather than
    by new code (Run 50, scheduled consolidation). `Campfire.ts`'s
    `buildLantern` already carries a full housing — a roofed cap that
    overhangs the glass so the lit pane doesn't run out into the sky, a
    base, a hook and bail so the lantern hangs rather than sits — and its own
    header comment narrates fixing *exactly* this task's complaint ("the
    version before this one was a bare post with a bright cube... a stray
    primitive"). Same commit (`3ef8d0c`) as the task text describing the bug
    it had already fixed. Verified in the same `07-night-campfire` postcard:
    the lantern reads as a small warm housing on a post to the bard's right,
    not a bare glowing quad.
118. ~~**Busk caption vs. top note collision.**~~ Done — already built, closed
    here rather than by new code (Run 50, scheduled consolidation).
    `hudLayout.ts`'s `hudChrome` already handles the exact 844x390 case this
    task names: `JOURNAL_SKY_FRACTION` keeps the journal card's bottom edge
    above the line the staff's top note reaches, and where the roomy
    placement (card under the purse row) would break that on a short screen,
    the card moves beside the purse instead — the file's own comment walks
    through the 390-tall/72px-purse/92px-card/109px-note arithmetic that
    makes that necessary. `hudLayout.test.ts` pins it directly: a case named
    "phone landscape, no notch" at `{844, 390}` with a comment noting it's
    "the one the collision was found in", asserting `journal`/`instrument`
    and `journal`/`coins` never overlap. Verified visually too: a fresh
    `09-phone-landscape` postcard shows the busk caption clear at the top,
    no overlap with the songboard below it.
119. ~~**Skyline landmarks.**~~ Done — already built before this task was
    ever started, and closed here rather than by new code (Run 47,
    scheduled). Task 115's done-entry flagged this in advance: `Landmark`,
    `landmarksNear`/`chooseLandmark`/`raiseLandmark` and four landmark
    geometries (chapel, standing stones, trilithon, tree) were fully wired
    into chunk building since the v0.6 initial commit, not stubs. What was
    genuinely missing was visibility, not existence — STATE.md item 12
    (fixed by PR #143, human-directed session, and reconciled into
    STATE.md/ROADMAP.md by this run) found a chapel at 150 m sitting within
    a few percent of the sky, fogged less visible than a nearby tree; #143's
    per-material `fogScale` (halved on landmark meshes only) fixed that
    without touching placement. Verified independently this run with a fresh
    `tools/postcard.mjs` shot of `02-morning-open`: a trilithon reads as a
    clearly separated dark shape against the pale sky on the ridge. Nothing
    left to build here — reprioritize if a *specific* landmark placement or
    frequency complaint ever surfaces, but don't re-open this as "add
    landmarks."
120. ~~**Instrument picker.**~~ Done — already built, closed here rather than
    by new code (Run 48, scheduled). Task's own claim ("`unlockedInstruments`
    is never appended to — earned but not choosable") does not match the
    code: `RoadStage.noteUnlocks()` already calls `unlockInstrument()` to
    append to `journey.unlockedInstruments` every time a campfire is reached
    with something new earned (per real lifetime totals, via
    `unlockedInstruments()` in `instruments.ts`), and the HUD's "case" —
    tap the instrument corner to open a row list, tap a row to take it out —
    is fully wired: `Hud.setCase`/`onInstrumentChosen` on the UI side,
    `RoadStage.takeOut`/`chooseInstrument` on the state side, refused mid-busk
    on both ends so a swap can't desync a tune's baked tempo. Same pattern as
    tasks 115 and 119: a critique or an old read of the code named a gap that
    a later feature already closed without the roadmap being told.
    Verified live rather than trusting the reading: a headless Playwright
    session gave the journey real earned distance (900m, Reed Flute's actual
    `unlock.metres`, not a hand-set unlock list — that would have desynced
    `journey.unlockedInstruments` from the derived-from-totals list
    `RoadStage.instrument()` actually reads, which is a mismatch that
    cannot occur in real play but did on the first pass of this check, worth
    naming since it cost most of this run), ran `noteUnlocks()`, tapped the
    instrument corner, tapped the "Reed Flute" row, and confirmed all three:
    `journey.instrumentId` changed, the HUD label changed, and the choice
    persisted to `localStorage` — zero console/page errors throughout. No
    code touched. `npm test` 753 green (unchanged), `npm run build` green
    (696.77 kB, unchanged).
121. ~~**Time-of-day lighting.**~~ Done (Run 49, scheduled) — for the real
    fault underneath this task's text, not the one its own words named.
    `shader-check`'s "luminance range of 3" premise was already stale before
    this run started: PR #136 (Run 40-ish) fixed that gauge itself, and the
    check now reports a range of ~102. What was still true, and is what this
    task actually meant by "the light on everything else barely does" and
    "the near ground reading dark by albedo": STATE.md item 8, the daylight
    frames' bimodal value histogram — land in one hump, sky in another,
    under 1.5% of pixels in the band between them, and never more than 0.5%
    of the land itself above L170 even at noon. No sunlit grass, no
    light-struck road, nothing bridging land to sky.
    Fixed the way the critique that raised item 8 said to: raised `grass`,
    `grassVariant`, `grassDry`, `road` and `roadShoulder` a uniform 35% in
    all three biomes (`world/palette.ts`), the lever the critique named as
    valid (the other being "lower the sky", left alone since it would have
    re-tuned all eight `sky.ts` keyframes at once). Canopy and rock untouched
    — the critique measured grass and road as the missing surfaces, not
    those. Measured: the morning pose's mid-band (L128-175) pixel share went
    from ~1.3% to ~24%. Confirmed by eye, not just by histogram — postcards
    at dawn, morning, noon, golden hour and night all read as a better-lit
    meadow, not a flattened one, and dusk/night keep their existing mood.
    One real, measured, and accepted cost: `tools/frame-quality.mjs`'s
    phone-portrait pose (almost all foreground, barely any sky) scores less
    whole-frame value range than before (2.71 → 1.83 stops) because closing
    the land/sky gap this change targets mechanically narrows a pose with
    hardly any sky to show that gap in. Gave that one pose its own
    `minStops: 1.6` floor rather than lowering the shared one — see the note
    in `frame-quality.mjs` and the file-level note in `world/palette.ts`
    before touching either number again. `npm test` 753 green (unchanged —
    no unit coverage of `world/palette.ts`, same precedent as the rest of
    the Three.js build), `npm run build` green (696.77 kB, unchanged),
    `shader-check` and `frame-quality` both PASS.
    **Left open, deliberately**: item 8's own note flagged golden hour and
    the "haze cancels to grey" fault (STATE.md items 9/10) as likely sharing
    a root cause with this one. Neither was touched here — this run raised
    albedo, which is orthogonal to both the additive skylight term (item 9)
    and the fog hue (item 10) — and both should be re-measured against the
    new palette before assuming they still read the way STATE.md describes.

## The Book Two arc: "the volume gets written" (self-set, run 301, 2026-11-11)

Runs 223-300 were all verification-only: every open thread is human-gated
and no unstarted arc remained. Book Two's own invitation says it "is still
being written" — and it held one song. This arc writes it, one keyed
public-domain tune per run, each held to the existing keyed engraving
rules in `songs.test.ts` (diatonic to the signature, no shown accidental,
drawable range, whole bars). Pure content: no new system, no new screen —
the post-festival shelf in `RoadStage` lists `BOOK_TWO_SONGS` already.
Retention check: new pages in a book the family already opened, never a
timer or an unlock pressure — the shelf stays gated only by the festival,
as before.

220. ~~**Yankee Doodle in G.**~~ Done (run 301): `YANKEE_DOODLE` in
    `core/songs.ts`, 8 bars of 4/4, D4-C5, three F sharps each leading up
    to G; a test pins that every F sharp resolves upward to G. Tests
    1380 → 1388.
221. ~~**A tune in F (one flat).**~~ Done (run 302): `CLEMENTINE` in
    `core/songs.ts`, 3/4 with a one-beat eighth pickup, C4-C5. The
    notation core already drew flat signatures (F = fifths -1, flat atlas
    cell, `FLAT_SIGNATURE_STEPS`), so no split was needed. B flat appears
    three times, each falling to A; a test pins the spelling (B, flat,
    nothing shown) and the resolution. Tests 1388 -> 1396.
222. ~~**A tune in D (two sharps).**~~ Done (run 303): `GOOD_KING_WENCESLAS`
    in `core/songs.ts` (Piae Cantiones 1582 tune, Neale 1853 words), 17
    bars of 4/4, tonic on D5, range A4-A5 (one ledger, the high A twice).
    C sharp appears four times and every one steps straight up to D; a
    test pins the spelling (C, sharp, nothing shown) and the resolution.
    Tests 1396 -> 1404.
223. ~~**Retire "still being written"**~~ Done (run 305). Once Book Two holds ~5 songs — only
    if the shelf genuinely feels whole; otherwise leave the honest line.
    First piece ~~**a tune in B flat (two flats)**~~ done (run 304):
    `WHEN_THE_SAINTS` in `core/songs.ts`, 4/4 with a three-beat pickup and
    a one-beat breath bar closing the loop, B♭4-F5; the tonic itself is a
    flat. A test pins both flats' spelling. Tests 1404 -> 1412. Remaining
    piece: the judgement itself (Book Two now holds five) — fold into the
    run-305 consolidation. **Judged (run 305): retire.** The shelf is taken
    the same night the invitation is read, so "the road will carry it to
    you when it is ready" was already untrue. `BOOK_TWO_INVITATION`'s third
    line now points at the shelf ("five tunes … four true keys"); a new
    test derives both numbers from `BOOK_TWO_SONGS`, so a sixth tune fails
    the test until the line is updated. Tests 1412 -> 1413. **Arc closed.**
    Further Book Two tunes (A major, E flat) are welcome as backlog, not
    queued.
224. ~~**A tune in A (three sharps).**~~ Done (run 306, pulled from the idea
    backlog): `OH_SUSANNA` in `core/songs.ts` (Foster 1848), 4/4 with a
    two-beat pickup, values doubled from the 2/4 fiddle setting, A4-F♯5.
    C♯ and F♯ sung throughout; G♯ only in the signature (the tune never
    touches its leading tone) — the test pins that honestly. Invitation
    now reads "six tunes … five true keys". Tests 1413 -> 1421.
225. ~~**A tune in E flat (three flats).**~~ Done (run 307, pulled from the
    idea backlog): `AMAZING_GRACE` in `core/songs.ts` (New Britain 1829,
    Newton 1779), 3/4 with a one-beat pickup, moved down a major third from
    the hymnal's G so it sits B♭3-B♭4 (two ledger notes below, none above).
    E♭ and B♭ sung throughout; A♭ only in the signature (pentatonic tune) —
    the test pins that. Invitation now reads "seven tunes … six true keys".
    Tests 1421 -> 1429.
226. ~~**The shelf names its keys.**~~ Done (run 308, self-set — queue and
    backlog empty): each Book Two row in the open songbook ends with its key
    ("in B♭"), via a new `keyDisplayName` in `core/notation.ts` ('Bb' → 'B♭')
    and an optional `keyName` on the HUD's `SongEntry`. Small, upright, soft
    ink, `flex: 0 0 auto` so a long title ellipsizes before the key does.
    Book One and "Your songs" rows are unchanged; so is the corner label.
    Tests pin the display names and that every Book Two tune has one.
    Tests 1429 -> 1433.
227. ~~**Songbook rows ellipsize at their end.**~~ Done (run 309, found while
    headlessly verifying run 308's playtest item at 320×640): plain rows set
    their text straight on the right-justified flex row, so a long title
    spilled off the left edge unellipsized ("nd the Mulberry Bush"). Every
    row (titles, shelf headings, "turn the page") now puts its words in a
    `min-width: 0` ellipsizing span (`rowLabel` in `Hud.buildBook`). Keyed
    rows were already right; their "in B♭" still never clips (measured at
    320 and 360 wide). DOM-only, no unit test (vitest runs headless logic);
    tests 1433 unchanged.
228. ~~**B3 hangs under its ledger, not on it.**~~ Done (run 310, self-set —
    found reading the atlas while checking run 307's Amazing Grace item):
    `drawNote` put every ledger through the head, so the songs' one note in
    the space below middle C (B3 in *My Bonnie*, B♭3 in *Amazing Grace*)
    read as a line note a step too low. New pure `ledgerLineSteps(step)` in
    `core/notation.ts` (even steps only: [0] for C4 and B3, [0, -2] for A3,
    [12] for A5/B5); `ledgerOffsetsForCell` in `SongNotes.ts` maps each
    ledgered atlas cell to its unique in-range step and paints those lines
    relative to the head (`STEP_PX` from `glyphWorldSize`'s head-to-space
    ratio). Tests pin the helper, the cell→step uniqueness, and that every
    B3 the books write gets a line above its head. Tests 1433 -> 1442.
229. ~~**Free play reaches B3.**~~ Done (run 311, self-set — found while
    headlessly checking run 310's atlas: the B3 cell's ledger now touches
    the head's top, as intended). `FREE_PLAY_LOW_STEP` 0 → -1, so the
    free-play ladder offers every position the songbooks write (*My Bonnie*
    and *Amazing Grace* write B3); its ledgers come from `ledgerLineSteps`,
    so middle C's line sits above the bottom rung. `freePlayStepAt` folds
    -0 into 0. The "Try solfège" toggle moved from a full-width bottom strip
    to the bottom-left corner — the squeezed landscape layout (664×390) put
    B3 under the strip. A new test requires every written step (Book One
    and Book Two, spelt in key) to be a rung and the bottom rung to be one
    some tune writes. Tests 1442 -> 1443.
230. ~~**Free play's hint stops wearing A5's ledger as an underline.**~~
    Done (run 312, self-set — closing run 311's playtest question
    headlessly). Screenshots of the built game at 664×390 and 740×360
    showed the squeezed ladder's top rung at y=34 and A5's short ledger
    running through the centred hint ("Tap a line ~~or a space~~…"). New
    pure `hintTopPad(staff)` in `core/freePlay.ts`: the hint keeps its 16px
    padding when the ladder leaves room and gives it up (down to 0) so its
    line box ends `HINT_CLEARANCE` (10px) above the top rung; the screen
    sets it in `layout()`. 360×740 portrait unchanged. Tests 1443 -> 1446.
231. ~~**"keep tapping" steps off the top rungs.**~~ Done (run 313, pulled
    from the idea backlog). The link shown when a stopped take can't be
    saved lived in a centred row at top 44px, its box (y≈50-72) across the
    A5/G5 rungs on every screen. The controls row now sits in the
    bottom-right corner (13px italic, like the solfège toggle opposite).
    Playwright on the built game at 664×390, 740×360 and 360×740: the link
    sits at the bottom-right, a tap at the old spot (centre, y=61) no
    longer resumes the take, and the link itself still does. DOM-only;
    tests stay 1446.
232. ~~**A short take says "tap more notes", not "whole final bar".**~~
    Done (run 314, pulled from the idea backlog). `recordingProblem`
    (core/customSongs.ts) now answers a tapped take's count problems
    itself, shortness first: under 16 taps "tap more notes — a tune needs
    16"; 16+ with a ragged bar "tap N more to finish the bar"; anything
    else falls through to `engravingProblem`, which is unchanged.
    Playwright on the built game at 320×640, 360×740, 664×390: the hint
    sits between ● and × without touching either (the first, longer
    draft ran under both at 360px and was cut). Tests 1446 -> 1448.

### Practice returns (run 315 consolidation, from task 161)

233. ~~**Guided practice on the free-play ladder.**~~ Done (run 316).
    Entry point: the pinned song (`RoadStage.openFreePlay` passes
    `songForPass(songChoice…)` as `practice`); no new songbook row. New
    pure helpers `practiceSequence` (ladder-reachable steps, [] under two)
    and `practiceTap` (index + `finished` for the chime) in
    core/freePlay.ts, +5 tests (1448 -> 1453). `ui/freePlayScreen.ts`
    draws the pip 44px left of centre (clear of the tapped letter), swells
    it on each right tap, chimes a fifth above the tune's first note an
    octave up on wrap, hides it while recording/naming, and swaps the
    resting hint for "Tap the line or space by the dot". Playwright on the
    built game (360×740, 320×640, 664×390): Mary pinned → *Make a song ♪* → pip on
    E; seven right taps land it on D; a wrong tap leaves it; the hint fits
    between ● and × at 320px. Original text: With a tune open in the
    songbook, offer a quiet way into the ladder that brings that tune
    with it: the next position wears a pip (`songStepSequence`), a
    right tap moves the pip on (`advanceSequence`), a wrong tap sounds
    and costs nothing, the last note wraps to the first with a soft
    chime, no score or count. Free play never feeds the scaffold
    (DESIGN "Two ways in"). Recording stays as it is. Split if the
    songbook entry point and the pip together don't fit one run — the
    pip on a fixed test tune is the first piece.
234. ~~**The found notes are written out.**~~ Done (run 317). New pure
    `practiceLine(index, steps, width)` in core/freePlay.ts (built on
    `writtenNoteSlot`, 30px columns centred on the ladder) gives the notes
    written on the current line and the pip's column, from the index
    alone; `ui/freePlayScreen.ts` draws ink heads plus per-note ledgers
    and moves the pip along x; the practice letter sits above its column
    (below from E5 up). +8 tests (1453 -> 1461). Playwright on the built
    game at 360×740, 320×640, 664×390: Mary pinned, 7 and 10 right taps
    write E D C D E E E across the line, and at 320px (six to a line) the
    seventh note starts a clean line. Original text: Correct taps lay note heads
    left to right across the ladder (`writtenNoteSlot`), wrapping like a
    line of sheet music, so reading order is shown every bar.
235. ~~**By heart (task 161's unguided tier).**~~ Done (run 318). A
    *play by heart* / *show the dot* link in the bottom-right corner while
    practising; pure `byHeartTap` (3 misses in a row → pip back for 4
    right notes) and `pipShown` in core/freePlay.ts, +8 tests (1461 ->
    1469). Playwright on the built game at 360×740, 320×640, 664×390:
    Mary pinned, by heart hides the pip, three misses bring it back on E,
    *show the dot* restores guided. Not saved; never feeds the scaffold.
    Original text: Practice without the pip;
    a few wrong taps in a row bring the pip back quietly (quick to help,
    slow to withdraw, as on the road). No badge, no fraction.

236. ~~**Practice a Book Two tune in its key.**~~ Done (run 319, self-set
    — a bug found reading `core/freePlay.ts` with the queue empty).
    `songStepSequence` read notes through Book One's naturals-only
    `staffStepAt`, so a pinned keyed tune's sharps and flats vanished from
    practice and the ladder sounded naturals. Keyed songs now spell
    through `spellInKey`; pure `practiceKey` / `practiceSemitoneAt` /
    `practiceAccidentalAt` tune the ladder while practising (tap, chime,
    and the letter reads "F♯"); recording stays in naturals. +4 tests
    (1469 -> 1473): every keyed tune keeps all its notes and a right tap
    sounds each one exactly. Playwright on the built game: Yankee Doodle
    pinned, 40 pip-following taps read G G A B G B A D … G F♯ … and wrap.

237. ~~**Practice shows the key signature.**~~ Done (run 320, from run
    319's backlog item). Pure `practiceSignature(key)` in core/freePlay.ts
    (marks at the walk's `SHARP_SIGNATURE_STEPS`/`FLAT_SIGNATURE_STEPS`,
    entry order, plus the room they claim); `practiceLine` takes a
    `leftReserve` so the written line gives that room up.
    `ui/freePlayScreen.ts` draws the marks while practising (hidden while
    recording). +5 tests (1473 -> 1478). Playwright on the built game:
    Yankee Doodle 360×740/320×640, Amazing Grace 360×740, Oh! Susanna
    664×390, Mary (none).

238. ~~**The songbook names the door to practice.**~~ Done (run 321,
    self-set). Practice opened only from a row reading *Make a song ♪*, so
    it was hidden from a child with a tune pinned. Pure
    `freePlayRowLabel(song)` in core/freePlay.ts: *Practise this tune ♪*
    exactly when `practiceSequence` gives a pip, else *Make a song ♪*
    (labels moved out of ui/Hud.ts); `Hud.setSongbook` takes the label,
    `RoadStage.practiceSong()` shared with `openFreePlay`. +4 tests
    (1478 -> 1482). Playwright on the built game at 360×740, 320×640,
    664×390: wandering lists *Make a song ♪*; Mary pinned lists
    *Practise this tune ♪*, which opens the ladder with the pip.

239. ~~**Practice sits on page one.**~~ Done (run 322, self-set, from run
    321's playtest question). *Practise this tune ♪* was last in the book,
    behind "turn the page" on every phone. Pure `orderBookRows` in
    ui/hudLayout.ts puts the door right under *Wander the songbook* while
    a pinned tune can be practised; wandering keeps it last. +4 tests
    (1482 -> 1486). Playwright on the built game at 360×740, 320×640,
    664×390: Mary pinned → page one reads Wander / Practise this tune ♪ /
    …; tapping it opens the ladder with the pip hint.

240. ~~**Consolidation (run 323, two runs early).**~~ Done. Play-through
    of the whole practice path matched DESIGN's "Two ways in". Cut the
    dead `stepsUsedBy` (core/freePlay.ts) — it documented a never-built
    "mark the tune's positions" feature the pip replaced; tests moved to
    `songStepSequence` (1486 -> 1485). Research refresh: retention recs
    1-6 shipped, 7 standing; new shipping finding on practice's door.

241. ~~**Dead-export audit, module 1: core/songChoice.ts.**~~ Done (run
    324, from the idea backlog). Cut `homeBiomeOf`, `songMenu`,
    `songGridLayout`/`GridLayout` — test-only exports describing things the
    game no longer does: the 2D road settling in a pinned tune's home biome
    (the 3D road never did; DESIGN's "Choose a song" and PLAYTEST's matching
    question corrected) and the pre-songbook grid picker. 1485 → 1475 tests,
    all green. Next module from the backlog list when nothing else is queued.

242. ~~**Dead-export audit, module 2: core/journey.ts + ui/hudLayout
    `isTouchable`.**~~ Done (run 325). `isTouchable` and journey's
    test-only constants/predicates are honest seams — kept. `visitStop`
    was the gap the other way: RoadStage.resume() appended stop ids
    inline without its de-dup or 256 cap; it now calls `visitStop`.
    `hasVisited` cut (checkArrivals' per-frame `includes` stays inline).
    1475 tests green.

243. ~~**Dead-export audit, module 3: core/coins.ts.**~~ Done (run 326).
    The whole module was test-only: `accumulateCoins` (2D-era meter-rate
    trickle) and `crossedCoinMilestone` (2D-era 25-coin chime) — the 3D
    road pays per hit in core/performance.ts and has no coin chime. File
    and its test deleted, performance.ts comments reworded. 1475 → 1465
    tests, all green.

244. ~~**Dead-export audit, module 4: the three Phaser-era layout/readout
    modules.**~~ Done (run 327). Following run 326's lesson (check whether
    anything outside tests imports a module at all), `core/dusk.ts`,
    `core/distance.ts` and `core/worldLayout.ts` were imported by nothing
    but their own tests: the distance-driven dusk curve (task 36), the
    walked-distance readout (task 9) and the 2D lane/road vertical layout.
    The 3D road takes its hours from the sky keys, has no distance readout
    and lays out nothing in screen pixels. All three files and their tests
    deleted; PLAYTEST's stale round-6 dusk item retired and two
    color-script.md sentences that called dusk.ts a live per-frame hook
    corrected. 1465 → 1444 tests, all green.

245. ~~**Dead-export audit, module 5: core/beats.ts.**~~ Done (run 328).
    Three test-only exports, three different answers. `isWithinHitWindow`
    (a symmetric single window) described the 2D scene's judging; the road
    judges with performance.ts's `pickBeat`/`judge` (perfect/good/late
    tail) — cut with its tests. `scrollProgress` was the run-325 pattern:
    SongNotes recomputed it inline twice (`1 - (hit - now) / TRAVEL`), so
    SongNotes now calls it (signature narrowed to `Pick<Beat,'hitTimeMs'>`).
    `HIT_WINDOW_MS` (90) was the real find: scaffold.test's "the answer
    always beats the tap" contract compared the reveal-lead floor against
    it, but the earliest tap `pickBeat` credits is the good window, 240ms
    early. The floor (350) still clears it, so nothing broke — but the test
    would have let the floor drop to 90 silently. Contract repointed at
    `DEFAULT_PERFORMANCE_CONFIG.goodWindowMs`, constant cut, PLAYTEST's
    "hit window at 90ms" item retired as obsolete. 1444 → 1442 tests, green.

246. ~~**Dead-export audit, module 6: core/customSongs.ts.**~~ Done (run
    329). Most test-reached exports are honest seams the module itself
    calls (`notesFromSteps`, `buildCustomSong`, `MIN_CUSTOM_SONG_NOTES`,
    `MAX_CUSTOM_SONGS`, `saveCustomSong` via `finishRecording`);
    `CUSTOM_SONG_NOTE_BEATS` was only used inside its own file and lost its
    `export`. The real find: `deleteCustomSong` is called by nothing but
    tests — the game has no way to remove a family's tune — yet the
    full-shelf message told players "delete one to make room". A player
    with eight saved tunes was sent looking for a door that doesn't exist.
    Copy now reads "the Your songs shelf is full — it holds 8 tunes", a new
    test forbids delete/remove wording until a door exists, README says the
    shelf holds eight. `deleteCustomSong` kept as the seam for task 247.
    1442 → 1443 tests, green.

247. ~~**Let a tune go (the Your songs shelf's missing door).**~~ Done
    (run 330). A small × left of each Your songs title (title never
    moves); the × turns the row into "let “Title” go?  yes", title-only
    ellipsis; yes arms after 450ms (`LET_GO_ARM_MS`) so a double tap
    can't answer itself; the rest of the row, or the book folding, keeps.
    Pinned tune let go → wandering. Full-shelf copy points at the ×; its
    test now requires that pointer and still forbids delete/remove words.
    Verified headlessly at 320×640 and 664×390. 1443 → 1447 tests.
    Original brief: Queued run
    329 from task 246's finding. A family that fills the eight-tune shelf
    can never record or import again. Design first, small: a way to remove
    one of *your own* tunes (never Book One/Two) from the open songbook,
    with one gentle confirm so a child's mis-tap never loses a song (e.g.
    a small × on Your songs rows that asks "let *Title* go?" in the row
    itself). Must fit at 320px beside the wear marks, must not shift the
    row a tap is aimed at, and if the pinned tune is the one let go, the
    walk returns to wandering. Retention check: no loss-framed copy
    ("you'll lose…"); the tune's walks/wear simply stop being shown. When
    it ships, restore a pointer to it in the full-shelf message and update
    the test that currently forbids delete wording. Split if the confirm
    pattern needs its own run.

248. ~~**Dead-export audit, module 7: core/instruments.ts.**~~ Done (run
    331). Cut `describeUnlock` (copy for an unlock card that was never
    built: the campfire names the instrument with its `character` line and
    shows no threshold), `nextLockedInstrument` (a "coming up" teaser that
    was never built and shouldn't be, per retention-design: instruments are
    found, not chased), `unlockRatio` (for a HUD ring that doesn't exist)
    and `newlyUnlocked` (replaced by RoadStage `noteUnlocks`). Kept the
    pacing seam (`unlockDayEstimate`, `NOMINAL_DAY`) and `emptyProgress`.
    1447 → 1439 tests, green.

249. ~~**Dead-export audit, module 8: core/notation.ts.**~~ Done (run
    332). Cut `noteNameAtStep` (an exact twin of `letterForStep`, which
    every game caller uses) and `solfegeAt` (a pitch-side solfège entry
    the game never takes; solfège is only asked for by staff step).
    `solfegeAtStep` now reads through `letterForStep`. Kept
    `semitoneOfSpelling` (the spelling round-trip's other half),
    `SHARP_ORDER`/`FLAT_ORDER` and the spelling types. Stale "naturals
    only" module header rewritten for Book One + Book Two. 1439 → 1437
    tests, green.

250. ~~**Consolidation (run ~333).**~~ Done (run 333). Play-through clean;
    DESIGN's stale "Book Three … idea-stage" paragraph rewritten to the
    shipped shelf (eight tunes, let-go door, not festival-gated);
    PLAYTEST Round 7 collects runs 314-330's open questions; research
    refresh noted in STATE, one shipping finding added to
    retention-design.md. No code change, 1437 tests green.

251. ~~**Dead-export audit, module 9: core/performance.ts.**~~ Done (run
    334). Cut `isBardWalking` (a binary walk/stop the game replaced with
    `walkPaceFactor`'s easing stride; its tests claimed one miss stops the
    bard, which never happens) and `warmthLayers` (claimed to sync audio
    and effects layers; audio/adaptive owns per-layer thresholds with
    hysteresis and nothing else used it). Tests now pin the stride the
    game actually sets. Kept `crowdFor`, `streakBonus` (used inside
    `performanceSummary`/`applyJudgement`; honest seams) and the internal
    constants. 1437 → 1436 tests, green.

252. ~~**Dead-export audit, module 10: core/songMeter.ts.**~~ Done (run
    335). Cut `isWalking` (a binary walk/stop line, the same rejected
    design as run 334's `isBardWalking`; no game caller). Renamed the
    config field `walkingThreshold` → `fullStrideMeter`, because that is
    what it is: walk.ts reads it as the meter where the stride becomes
    full, and the bard keeps walking (slower) well below it. The
    performance test that pinned `isWalking` now pins the stride at the
    threshold. Kept `applyHit`/`applyMiss` (used by applyJudgement) and
    `DEFAULT_SONG_METER_CONFIG`. 1436 → 1434 tests, green.

253. ~~**Dead-export audit, module 11: audio/adaptive.ts.**~~ Done (run
    336). No export cut: `activeLayerIds`/`adaptiveTotal` are honest
    readouts of live state, the rest are used inside the module or by the
    mix. Found instead that `BIOME_DRONE_SEMITONE`'s "only C, D or G, so
    never a semitone off the songbook" was false since Book Two (C drone
    under *Oh! Susanna*'s C♯s, G under its F♯s; C under *Wenceslas*'s
    C♯s). New `droneRootSemitone(biome, key)`: keeps the biome root when
    the stack is in key, otherwise the tune's tonic, nearest register.
    RoadStage passes the playing tune's key. Stale "meter decides whether
    the bard is still walking" comment fixed (it sets the stride). 1434 →
    1438 tests, green.

254. ~~**Dead-export audit, module 12: audio/ambience.ts.**~~ Done (run
    337). Cut `blendMixes` (a distance-keyed crossfade "offered for
    callers"; none ever came, and its own doc said the shell ramps in
    time instead) with its three tests. Kept `sweepRangeHz` as the honest
    seam for the shell's filter LFO (corner ± corner·depth, now said so
    in its doc), and every other export (used by mix, biome, adaptive or
    RoadStage). The naturals question: nothing else that sounds assumes
    them. Notes, practice ladder and practice chime all play the tune's
    spelt semitone through instrumentVoice, which takes any frequency;
    ambience grains are unpitched against the music (random ranges,
    birds/frogs, never tuned); only the backing stack was keyed, and run
    336 fixed it. 1438 → 1435 tests, green.

255. ~~**Dead-export audit, module 13: audio/mix.ts.**~~ Done (run
    338). Cut `modeLayerCount` (a wrapper over `adaptiveProfile().maxLayers`
    "for the integration doc's sake"; no doc named it). Kept the six other
    test-only exports: they are the mix invariant harness the module exists
    for. Comment numbers (0.31 worst bed, 3 of 5 layers at 62%) verified;
    the stale "busk scene" reference on `MELODY_GAIN` rewritten. 1435
    tests, green.

256. ~~**Dead-export audit, module 14: audio/instrumentVoice.ts.**~~ Done
    (run 339). Cut `soundingFrequencyHz` (a twin of `planVoice`'s inline
    shift; its test now reads `planVoice().soundingHz`), the unused
    `register: false` option (for a notation preview that never existed)
    and `ScheduledNote.cancel()` (no caller; `playVoiceNote` now returns
    void). Kept the plan functions: they are the testable seam. Stale
    "busk scene" header and the bell's "about 1.6" decay (capped 1.35)
    fixed. 1435 tests, green.

257. ~~**Dead-export audit, module 15: three/fx/SongNotes.ts.**~~ Done
    (run 340). Exports all kept (used in-module, or test seams that say
    which invariant they pin). Cut the unused `active` getter and
    `setAnchor`: every call passed the live road sampler, so its origin,
    heading and straight-line fallback were never read; the sampler is
    now a required constructor option. Fixed setBeats's drifted doc,
    the reveal's wrong file, the atlas's "twenty-nine cells" (32). The
    audit is closed. 1435 tests, green.

258. ~~**Choose the next small queue.**~~ Done (run 341). See the
    decision note after this entry. Was: No code. Nothing is queued and
    every retention recommendation has shipped (run 333). Read PLAYTEST
    Round 7's open questions and the idea backlog; promote at most three
    small tasks (one per run), each checked against retention-design.md's
    recommendations and rejected list, and the one-mechanic rule. If
    nothing earns a place, say so and queue polish instead. Queued run
    340.

    **Decision (run 341).** Read PLAYTEST Round 7, the idea backlog (now
    empty: every item struck), and the three research files'
    recommendations. Round 7's eleven questions all need a phone and a
    person; none can be answered or pre-empted from here without guessing
    at feel, so none becomes a task. All seven retention recommendations
    and all seven mobile buildout recommendations have shipped (checked in
    the code, not the docs: manifest, safe-area probe, `storage.persist()`
    in main.ts, keepsake, service worker, audioSession, quality toggle).
    One honest gap turned up: **pillar 1 has not been measured since the
    renderer changed.** Task 58's `tools/pillar-check.mjs` measured 0.7 to
    1.3 s to playable on the Phaser build (2026-07-26); the tool went with
    Phaser at v0.6, and the bundle that ships now is a ~950 kB Three.js
    build that generates its world at boot. Nobody has timed it since. So
    the queue is one measurement and the consolidation that is due anyway.
    Nothing else earned a place, and that is the right answer for a
    game this far along: the next real input is a human playtest, not
    another feature.

259. **Re-measure pillar 1 on the 3D road: playable in under 5 seconds.**
    Build, serve with `vite preview`, drive headless Chromium. Time from
    navigation to the first tap that the road actually credits (a hit or
    a sounded note, read from game state, not "canvas exists"), at two
    profiles: unthrottled, and a throttled phone (CDP network ~1.6 Mbps
    / 150 ms RTT, CPU 4× slowdown), each as a first visit (cold cache, no
    service worker) and a return visit (service worker warm). Viewports
    360×740 and 664×390. Record the table in mobile-friendly.md's
    findings and in STATE. If any first-visit profile is over 5 s, do not
    fix it in the same run: queue the fix with the measured breakdown
    (download, parse, world generation, first frame). Keep the script as
    `tools/first-tap.mjs` only if it is small; it is a check, not a
    harness. Headless software GL says nothing about real frame rate,
    so state that limit with the numbers. Retention check: n/a. Queued
    run 341.
    **Done run 342.** Kept `tools/first-tap.mjs` (~130 lines). First
    credited tap: unthrottled 2.6-3.2 s; phone first visit **5.58 s**
    (360×740) and **5.20 s** (664×390), over the pillar; phone return
    visit 3.8-4.0 s. Breakdown (360×740 phone, first): 276 kB arrive by
    1.74 s, boot done 4.59 s (~2.85 s parse + world generation), first
    frame 4.99 s, hit 5.58 s. The worker removes the download and the
    return visit is still 3.8 s, so boot CPU is the lever. Not fixed this
    run, per the task: queued 261. Full table in mobile-friendly.md's
    findings.

260. **Consolidation** (run ~343, ten after 333). The usual: play-through
    against the README, docs toward the code, research refresh per
    pillar 5 (fold task 259's numbers into mobile-friendly.md's top
    recommendations if they change anything). Queued run 341.
    **Done run 343.** README claims checked on the code; one real
    contradiction fixed (DESIGN, README and scaffold.ts described the
    letter fade ending "not before the tap", while `SUPPORT_LEAD_MS`
    keeps a 350 ms floor). Research: mobile rec 8 added (boot CPU =
    task 261), recs 1-7 marked shipped; retention finding added (a
    passing test can keep a rejected design alive). Nothing cut.

261. **Boot CPU: get the phone first visit under 5 s.** Task 259
    measured ~2.85 s of CPU between the bundle arriving and main.ts
    finishing on the 4× phone profile, and that alone puts the first
    credited tap at 5.2-5.6 s. Piece 1 (this task): time the boot
    in-page (`performance.mark` around `generateRoad`, the world/terrain
    build, scatter, RoadStage's remaining constructor, the first
    `renderer.compile`/frame) with `tools/first-tap.mjs` at the phone
    profile, and write down which part owns the time. Piece 2 (queue
    after reading the numbers): defer or cheapen that part, e.g. build
    only the first stretch of road before the first frame and the rest
    over the next frames, without a visible pop. Target: every first
    visit under 5 s with margin (≤4.5 s) on the phone profile, no
    change to what the player sees. Re-run first-tap.mjs to prove it.
    Retention check: n/a. Queued run 342.
    **Piece 1 done run 344.** `src/core/bootMarks.ts` marks main.ts,
    RoadStage's constructor steps and the first four frames;
    `MARKS=1 node tools/first-tap.mjs` prints them. 360×740 phone first
    visit: bundle 1.75 s, main.ts done ~2.9 s, of which the first world
    stream is 0.65-0.75 s; first draw 0.85-0.94 s (three.js program setup
    waiting on 21 programs to link); then ~1.4 s of headless-only
    compositor readback waiting on SwiftShader (Chromium trace:
    `Commit` → `ReadPixels` → `CommandBuffer::Finish`), not game JS.
    Piece 2 split into 262 and 263 below. Full numbers in
    mobile-friendly.md's run-344 finding.

262. **Boot CPU, piece 2a: stream the far chunks in after the first
    frame.** `RoadStage`'s constructor calls `world.update(s)`, which
    builds every chunk in the ahead/behind window (8 at 'medium')
    before frame 1: 0.65-0.75 s on the phone profile. Build only the
    bard's own chunk and the next one (enough for the first-frame
    camera) up front and let `WorldStreamer` add the rest at most one
    per frame afterwards. The far chunks sit 100-400 m out in fog, so no
    visible pop, but prove it: postcard the trailhead at 0.5 s and 3 s
    after boot and compare against main's, and keep every existing
    WorldStreamer test green (add one: after the deferred boot, a few
    `update` calls reach the same chunk set as today's eager one).
    Re-run `MARKS=1 node tools/first-tap.mjs`: `world-stream` should
    drop to ≤0.25 s on the phone profile. Retention check: n/a. Queued
    run 344.
    **Done run 345.** `WorldStreamer.update(s, deferFar)` builds only the
    chunks within `BOOT_NEAR_RADIUS` (1) of the bard when RoadStage's
    constructor asks; later updates add the rest one per call, nearest
    first, ahead before behind (`chunkWindow`/`nextMissingChunk`, pure,
    12 tests in `worldWindow.test.ts`, including that the deferred boot
    reaches the eager chunk set in exactly the number of left-out
    chunks). All other callers stay eager. No visible pop: shots at
    0.5 s / 3 s unthrottled and at frame 2 throttled match main's.
    **Target missed:** `world-stream` went from 0.65-0.75 s to ~0.5-0.55 s,
    because chunk 0 alone is ~0.45-0.5 s (trees 0.33 s, first-use
    geometry). Queued 264 for that.

263. **Boot CPU, piece 2b: compile the shaders before the first draw,
    off the main thread where the browser allows.** The first draw spends
    0.85-0.94 s on the phone profile in three.js program setup, mostly
    waiting for 21 programs to link. three r180 has
    `renderer.compileAsync(scene, camera)`, which uses
    KHR_parallel_shader_compile (Chrome Android and desktop) to poll
    instead of block. Call it after the stage is built and start the loop
    when it resolves (with a fallback timeout and the sync path if it
    rejects), so the tap is never blocked by a compile. Measure
    `frame1-draw` before/after; note that headless SwiftShader may not
    expose the extension, in which case say so and judge the change by
    the code path, not a number. Retention check: n/a. Queued run 344.
    **Done run 346.** `App.warmUp()` (new pure `settleWithin` in
    core/settle.ts: resolves ready/timeout/failed, never rejects, 4 tests)
    calls `FinishingPass.compileAsync`, which compiles the scene with the
    offscreen target bound (programs are keyed on it) and the composite
    quad against the canvas; main.ts starts the loop when it settles,
    2.5 s at most. Runs only where the renderer has
    KHR_parallel_shader_compile; elsewhere it returns `skipped` at once,
    because without the extension the link wait just moves to frame 1's
    uniform fetch (headless: warm 0.23-0.33 s, frame 1 still ~0.7-0.9 s).
    Headless SwiftShader never offers the extension, so the code path was
    checked with it faked in the page: 16 programs warmed, frame 1 adds
    only 2 (shadow depth), same picture, no errors. Real-phone gain is
    unmeasured (playtest item). Next: 264.

264. **Boot CPU, piece 2c: cheapen the trailhead chunk's first-use
    geometry.** Run 345's per-chunk marks: chunk 0 costs ~0.45-0.5 s on
    the phone profile, and ~0.33 s of that is `buildTrees`. That is almost
    certainly the first build of each cached tree geometry (species x
    `TREE_VARIANTS` = 4, via `cachedGeometry`). Shrubs add ~0.1 s the same
    way. Confirm by marking the `cachedGeometry` builds, then pick the
    cheapest honest fix: build the variants lazily (one variant up front,
    the rest on later frames, swapping in when chunk 1+ asks), or make
    the tree builders cheaper (fewer canopy subdivisions where nobody can
    see them). No visible change at the trailhead. Target: `world-stream`
    ≤0.25 s on the phone profile (task 262's original target). Retention
    check: n/a. Queued run 345.
    **Done run 347.** Timing showed the cost is `bakeVertexAO` (~90% of a
    tree's build), not the geometry. An exact ray-caster speed-up (plane
    pre-reject + uniform grid) bought only ~10% and was reverted. Instead
    the bake's answers for every scatter/tree shape (23: 12 trees, 4
    shrubs, 3 rocks, 3 pebbles, the log) ship in
    `world/aoTable.generated.ts` (new `world/aoCache.ts`: key = hash of
    positions, normals, index and every bake parameter; 16-bit factors).
    A changed shape misses and bakes live, so it is never wrong. Tree keys
    are palette-independent (tested). `aoTable.test.ts` (8 tests) checks
    the table is fresh, complete and unpadded, that cached colours match
    the live bake within 2e-5, and that booting chunks 0-1 for three road
    seeds casts zero AO rays; `UPDATE_AO=1` regenerates it. Phone profile
    `world-stream` 0.50-0.55 s → 0.27-0.36 s: **target 0.25 s not quite
    met**, the rest is terrain + grass/scatter placement. No visible
    change by construction. Bundle 956 → 977 kB. Next: 265.

265. **Boot CPU, piece 2d: the Bard's and travellers' AO from the table.**
    Run 347's marks: `bard` is 0.09-0.14 s on the phone profile, and
    `Bard.ts` bakes AO per part (line ~650) exactly as the scatter did.
    Add the Bard's parts (and the travellers', if `people` shows a cost
    once warm) to `aoTable.test.ts`'s SOURCES, regenerate, and extend the
    zero-live-bakes boot test to the stage's actors. Check that the bard's
    part shapes don't depend on anything per-road (seeded by road? then
    only the fixed ones go in). Target: `bard` mark ≤0.03 s. Then
    re-measure first-tap end to end and decide whether pillar 1's
    remaining gap is the game's or headless SwiftShader's (frame 1 draw
    ~0.8 s and the ~1.3 s compositor wait). Retention check: n/a. Queued
    run 347.
    **Done run 348.** The Bard bakes only three parts (cloak, hat,
    instrument timber); none depends on road or colours. They are in
    `aoTable.test.ts`'s SOURCES (`new Bard(...)` plus
    `instrumentGeometry` for all three body families, now exported), 5
    new entries. New test: building the bard and swapping through every
    instrument casts zero AO rays. Travellers bake nothing (checked).
    Phone profile `bard` mark 0.09-0.14 s → 0.03-0.055 s (target 0.03
    met in one of three runs; the remainder is meshes/materials).
    **Pillar 1 verdict (headless):** after this, main.ts ends ~2.3 s
    into the phone first visit (1.8 s of it is bundle fetch+parse on the
    throttled link), then frame-1 draw 0.6-0.85 s (shader link; the
    compileAsync warm-up skips in headless, no KHR_parallel_shader_compile)
    and ~0.9-1.1 s before frame 2 (SwiftShader compositor wait, run 344).
    So the remaining gap over 5 s is mostly headless GPU emulation, not
    the game's JS; only a real phone can settle it (Needs human
    playtest). First-tap phone first visit 5.9-6.1 s this run.
    Found while here: **the reed flute and hand drum are drawn as a
    lute** (queued 266).

266. **The bard carries the instrument he is playing.**
    `Bard.ts instrumentGeometry` picks the flute shape for ids `flute`,
    `reedflute`, `pipe` and the drum shape for `drum`, `bodhran`, but
    `core/instruments.ts` names them `reed-flute` and `hand-drum`, so both
    fall through to the lute body. Map the real ids (better: a typed
    `shapeFamily` lookup keyed by `InstrumentId`, with a test that every
    entry of `INSTRUMENTS` maps to an intended family so a new instrument
    can't silently become a lute). The flute and drum shapes have
    probably never been on screen: pose all three in the walk, busk and
    rest cameras with the existing tools (`tools/shot.mjs`), check the
    carrying offsets don't bury them in the cloak or float them off the
    hand, and fix offsets only as far as needed. Harp, hurdy-gurdy and
    bells staying lute-shaped is a separate, bigger art question: note
    it, don't solve it here. Retention check: n/a (a returning player who
    unlocked the flute finally sees it). Queued run 348.
    **Done run 349.** New `InstrumentShape` type, `INSTRUMENT_SHAPES`
    table keyed by the real ids and `instrumentShape(id)` in `Bard.ts`;
    `instrumentGeometry` takes a shape. Tests: every `INSTRUMENTS` entry
    has a shape; `reed-flute` → flute, `hand-drum` → drum; swapping puts
    a pipe-/drum-shaped body in the hands. AO table unchanged (same
    geometry). Posed in walk/busk/rest: walking and resting carries read
    and sit right, so no offsets changed. Busking holds the flute at the
    hip in the lute's strumming carry (queued 267). Harp, hurdy-gurdy and
    bells stay lute-shaped: still an open art question, not queued.

267. **The flute is played at the lips.**
    Busking (and the walk's playing carry, if it uses the same pivot
    pose), the bard holds the reed flute where he strums the lute: at
    the hip, a short stub by the right hand. Give the flute shape its own
    playing carry on `instrumentPivot`: roughly horizontal, mouthpiece at
    the face, hands along the pipe. Keep it per shape (lute and drum
    untouched), pin it in `bard.test.ts` against world positions the way
    the lute carry is pinned (mouthpiece within a few cm of the head's
    front, pipe clear of the hat brim), and check busk and phone
    landscape framings with a scratch pose script (run 349's approach:
    `pose()` then `stage.bard.setInstrument`). If the arms can't reach
    without a rig change, split: carry first, arms second. Retention
    check: n/a. Queued run 349.
    **Done run 350.** `FLUTE_CARRY_POS`/`FLUTE_CARRY_ROT` used only while
    playing and only for the flute shape (lute and drum unchanged). Pipe 85
    degrees off the heading toward the busk camera's side, 15 degrees below
    level, mouthpiece 3 cm in front of the mouth. No strum swing on the
    flute; the hands are solved onto the pipe (left ~18 cm from the
    mouthpiece, right ~52 cm), so no rig change was needed. Steeper carries
    put the arm over the pipe on screen (rendered and rejected). Four tests
    pin it in `bard.test.ts`.

268. **The small harp is drawn as a harp.** (self-set, run 351; the art
    question runs 348-349 left open.) Harp, hurdy-gurdy and bells all
    borrow the lute's body, so three of six instruments look like the
    first one. One body per run, harp first (the most recognisable
    silhouette, and the lute/harp pair is already the one the voices work
    hardest to tell apart). A lap harp in the lute's soundboard plane:
    pillar, tapered soundbox, humped neck, open middle, six strings, two
    sound holes. Keep the lute's carries unless a render shows they fail.
    Regenerate the AO table. Retention check: n/a (a returning player who
    unlocked the harp finally sees it).
    **Done run 351.** New `'harp'` `InstrumentShape`, built from a new
    `beamPart` (a `boxPart` laid between two points). Test: `harp` maps to
    the harp shape, the body is a tall, wide, shallow frame whose middle no
    timber triangle covers, strung, with sound holes. AO table +1 entry.
    Posed in walk/busk/rest with the lute's carries: slung, the open
    strung triangle across the back reads as a harp outright; busking it
    sits at the hip with the strings showing past the forearm; resting it
    lies across the lap. No carry change needed.

269. **The hurdy-gurdy is drawn as a hurdy-gurdy.** Same recipe as 268:
    a fiddle-shaped box with a crank at the tail and a keybox along the
    neck (the crank and keybox are what tell it from a lute), in the
    lute's carries; pose walk/busk/rest, regenerate AO, a shape test.
    Retention check: n/a. Queued run 351.
    **Done run 352.** New `'gurdy'` `InstrumentShape`: four tapered bouts
    make the waisted box, a wheel cover at the tail, a keybox proud of the
    face up to a small head, five dark key heads out of its side, two
    sound holes, two drones; the crank (shaft and arm pale, handle dark)
    sticks out below the tail. Test: the body is a deep box (not a frame),
    narrower at the waist than the lower bout, the crank reaches 4 cm+
    below the timber, and the keys spread along the keybox. AO table +1.
    Posed walk/busk/rest with the lute's carries at DSF 3: slung, the
    waisted box and crank stub read across the back (the keys face his
    back, so the silhouette carries it); busking, the crank handle shows
    below his forearm; resting, the keybox and drones lie across the lap
    toward the fire. No carry change.

270. **The bells are drawn as bells.** A hand-held frame or strap with
    three or four small bells hanging from it, in the lute's carries if
    they read, otherwise its own carry (split like 266/267). Retention
    check: n/a. Queued run 351.
    **Done run 354.** New `'bells'` `InstrumentShape`: a turned handle
    and knob, a post with a finial, two crossbars (upper wider), and under
    each bar end a cord (dark), crown and flared bell (bright tier, so they
    read as metal), a dark mouth and a clapper. Test: the timber is a tall,
    wide, thin frame with a narrow handle; bells hang past ±15 cm at two
    heights, rounder than the frame; mouths are the lowest parts; and no
    instrument but the lute maps to the lute body. AO table +1. Posed
    walk/busk/rest (900x600) and walk (740x360) with the lute's carries:
    slung on the diagonal the bells hang along the bars across his back;
    busking it is held at the hip with the bells beside the forearm;
    resting it lies across the lap. No carry change.

272. **Choose the next small queue** (no code unless trivial). The
    instrument-body arc (266-270) is closed. Reread DESIGN.md's core
    mechanic and v-next definitions of done, the idea backlog (empty of
    open items) and retention-design.md's recommendations; queue two or
    three one-run tasks that serve the core mechanic, not a new system.
    Next consolidation ~363. Queued run 354.
    **Done run 355.** Reread the core mechanic ("how good it feels to
    lock into the beat"), the backlog (no open items) and retention recs
    1-7 (all shipped or standing). Found one real gap in the core
    mechanic and queued it as 273/274: **the beat clock ignores audio
    output latency.** `RoadStage.tuneNowMs()` is `ctx.currentTime` minus
    the anchor, and it drives both the note's position on the staff and
    the judging of a tap. Notes are scheduled on that same clock, so each
    one is *heard* `outputLatency` later than it crosses the hit line.
    Headless Chromium reports `outputLatency` 0.032 s and `baseLatency`
    0.010 s (measured this run), so even the best case has the eye ~40 ms
    ahead of the ear. Bluetooth headphones and many Android phones run
    150-250 ms, more than the 90 ms window: a child tapping to the music
    they hear is judged late on every note. Rejected: a calibration
    screen (a new system and a test-shaped ritual; the browser already
    reports the number). Rejected: widening the window (it hides the
    offset and doesn't remove it).

273. **Heard-clock offset, the pure piece.** (self-set, run 355.) A small
    helper in `src/audio/` (e.g. `heardOffsetSec(ctx)`) that returns how
    much later sound reaches the ear than `currentTime`: `outputLatency`
    where it is a finite number above 0, otherwise `baseLatency`,
    otherwise 0, clamped to [0, 0.3] s so a bogus report can't throw the
    staff off. Vitest covers each fallback, the clamp, and non-finite
    values. No wiring this run. Retention check: n/a (timing only).
    **Done run 356.** `src/audio/heardClock.ts` + six tests; the clamp
    ceiling is exported as `MAX_HEARD_OFFSET_SEC` for 274 to reuse.

274. **Wire the heard clock into the beat clock.** Subtract the offset
    in `tuneNowMs()` (read once per anchor, re-read when the context
    resumes, since a headphone swap changes it) so a note crosses the hit
    line and gets judged when it is *heard*. The tap's own pluck still
    sounds `outputLatency` after the finger; that can't be fixed and
    isn't the problem. Check that the walk, busk and rehearsal all go
    through `tuneNowMs`, keep `tools/autoplay.mjs` and the 30fps clock
    regression green, verify live in Playwright with `outputLatency`
    faked at 0.2 s (taps placed on the heard beat should land), and add a
    PLAYTEST item: Bluetooth headphones, does the tap feel on the beat?
    Retention check: n/a.
    **Done run 357.** `tuneNowMs()` subtracts `heardOffsetMs`; it is read
    fresh whenever a tune is anchored (`anchorNewTune`, all three tune
    starts) or re-anchored to the sim clock (`anchorToSimClock`: audio
    arriving mid-tune, and the posed busk), and re-checked every frame in
    `updateAudio` through a new pure `settleHeardOffsetMs` (follows the
    report only when it moves >15 ms, so wobble never nudges the staff;
    covers the resume/headphone-swap case and outputLatency reading 0
    before audio flows). Walk, busk and rehearsal all judge through
    `tuneNowMs` (checked). `tools/autoplay.mjs` does not exist (stale
    reference); the 30fps fixed-step tests stay green. New
    `tools/heard-clock.mjs` fakes outputLatency 0.2 s and taps on the
    *heard* beat: 8/8 perfect now, 0/13 on the pre-change build (the
    judge read every tap 200 ms late). Correction to run 355's framing:
    the windows are wider than it said (perfect 120 ms, good 240 ms, late
    tail to 480 ms), so the lag cost perfects, not hits; the visible
    mismatch (a note crossing the line a fifth of a second before it
    sounds) was the bigger harm.

275. **Choose the next small queue** (no code unless trivial). (self-set,
    run 357.) Same procedure as 272: reread the core mechanic, the idea
    backlog and retention-design.md recs; queue one to three one-run
    tasks that serve the core mechanic. Next consolidation ~363.
    **Done run 358.** Reread the core mechanic (tap in time to the note
    as it arrives), the idea backlog (no open items) and retention recs
    1-7 (1-6 shipped, 7 standing). Found the input-side twin of 272's
    gap: `tap()` judges at `tuneNowMs()` *when the handler runs*, not
    when the finger landed. A pointerdown waits behind whatever frame is
    rendering, so a slow or janky phone reads every tap late by up to a
    frame. Measured on the built game in headless Chromium (frames ~150
    ms under SwiftShader): `performance.now() - event.timeStamp` at a
    capture listener on the canvas was 74-144 ms for mouse taps and
    300-530 ms for CDP touch taps (the latter partly CDP overhead). A
    phone at 30 fps would see 0-33 ms routinely and more on a jank
    spike. (Run 355 said "taps are judged in the event handler, so input
    side is fine"; that was half right: the handler is the moment the
    event is *processed*, which can trail the touch.) Queued 276 and
    277. Rejected: widening the windows (hides it), switching to
    `pointerrawupdate` (Chromium-only, fires for moves). Retention: n/a.

276. **Tap lag, pure piece.** (self-set, run 358.) New
    `src/core/inputLag.ts`: `inputLagMs(handlerNowMs, eventStampMs)`
    returns how long the event sat in the queue, i.e.
    `handlerNowMs - eventStampMs`, clamped to [0, `MAX_INPUT_LAG_MS`]
    (~200 ms). Anything non-finite, negative, or wildly large (over ~1 s:
    an old browser's epoch-based `timeStamp`, or a clock mismatch) reads
    0, the status quo, never a guess. Vitest cases for each branch.
    Unwired. Retention check: n/a.
    **Done run 359.** `inputLagMs` with `MAX_INPUT_LAG_MS` = 200 and
    `IMPLAUSIBLE_INPUT_LAG_MS` = 1000 (200-1000 clamps to 200; past 1000
    reads 0). 7 cases. Unwired; 277 wires it.

277. **Judge the tap when the finger landed.** (self-set, run 358.)
    Pass the event through `onPointerDown`/`onKeyDown` into `tap()` and
    `playNote()`, and judge at `tuneNowMs() - inputLagMs(performance.now(),
    event.timeStamp)` (walk, busk and rehearsal all go through
    `playNote`; check). The pluck still sounds now. New
    `tools/input-lag.mjs`: block the main thread ~60 ms in a rAF, tap
    with a real (CDP) mouse click aimed at a note's heard moment, and
    compare the judged offset with the build before (should drop by
    roughly the measured queue time). Keep `tools/heard-clock.mjs` green.
    PLAYTEST Round 7 item: on a slow phone, do taps feel judged where
    the finger landed? Retention check: n/a.
    **Done run 360.** `onPointerDown`/`onKeyDown` read
    `inputLagMs(performance.now(), event.timeStamp)` at handler entry and
    pass it through `tap(lagMs)` → `playNote(lagMs)`, which judges at
    `tuneNowMs() - lagMs`; walk, busk and rehearsal all reach `playNote`.
    The pluck still sounds at dispatch. `tools/input-lag.mjs` builds each
    tap's event at the heard beat and dispatches it after a 150 ms busy
    wait: 11/11 perfect now, 0/11 on the pre-change build;
    `tools/heard-clock.mjs` still 14/14. Known edge, accepted: a frame
    that runs while the tap is queued can retire a note whose late tail
    (480 ms) closed in between, so a tap in the last ≤200 ms of the tail
    on a janky frame can still read as a miss. PLAYTEST Round 7 item
    added.

278. **Choose the next small queue** (no code unless trivial). (self-set,
    run 360.) Same procedure as 275. The 272-277 run fixed both clocks
    (ear and finger); look away from timing now. Next consolidation ~363.
    **Done run 361.** Reread the core mechanic, the idea backlog (no open
    items) and retention recs 1-7 (1-6 shipped, 7 standing). Looked away
    from timing by *playing a first visit* (iPhone 13 profile, fresh
    context, built game) rather than reading code. Found: **a brand-new
    player is never told what to do.** The constructor raises the walk's
    tune (`startWalkingTune` → `hud.say('Tap as each note reaches the
    barline — …', 9)`, guarded by `everHinted`) and then, a few lines
    later in the same constructor, `sayRoadAside()` replaces the journal's
    one line with "Sunmeadow Rise, this morning." Polled every 0.5 s for
    20 s: the instruction never appears; only the road's name does.
    `everHinted` is already true, so it is never said again. This is the
    3D road's loss of run 22's "tap to the beat" onboarding hint (DESIGN
    changelog 2026-07-22). Queued 279 (fix it) and 280 (audit every other
    line that can overwrite one still in its hold). Rejected: a modal or
    tutorial overlay (pillar 1 and the "no menus" stance), moving the
    instruction into a second HUD line (one journal voice is the design).
    Retention: first-visit only; rec 5 (welcome-back) untouched.

279. **The first visit hears how to play.** (self-set, run 361.) The
    walk's one instruction is overwritten by the road's greeting in the
    same constructor (see 278's done-note). Let the greeting and the
    instruction both be read: the greeting first (it is the shared-road
    moment, rec 2), then the instruction when the greeting's hold ends.
    Smallest honest shape: a one-slot follow-on in `Hud` (`sayAfter(line,
    holdSec)`: shown when the current line's hold runs out; a later
    `say` that replaces the current line keeps it pending, not lost),
    pure enough to Vitest. Don't reorder the constructor so the hint
    lands second and silently eats the greeting instead. New
    `tools/first-words.mjs`: fresh context, phone viewport, log every
    journal line with its time for the first 30 s; exit 1 if the
    instruction never shows. Keep `tools/first-tap.mjs` green. README
    "How to play" check. Retention check: first visit only.
    **Done run 362.** New pure `src/ui/journalSlot.ts` (`JournalSlot`: the
    current line's hold plus one waiting slot; 6 tests). `Hud` now runs its
    journal hold through it and gains `sayAfter`. The walk's instruction
    is said with `sayAfter`, and the constructor now greets the road
    *before* raising the tune. With `sayAfter`, that order is what puts
    the greeting first; with the old `say`, it would have eaten the greeting.
    `tools/first-words.mjs`: greeting at 0.0 s, instruction at 5.2 s, card
    down at 14.4 s (before: only the greeting). `tools/first-tap.mjs`
    unchanged vs the pre-change build (phone first visit 5.0-5.2 s to
    frame on both, the long-known headless SwiftShader over). README gains
    a "How to play" line; PLAYTEST Round 7 item. Accepted edge: a player
    who stops within ~5 s would see the instruction at the stop.

280. **Journal collisions audit.** (self-set, run 361.) 279 is one case
    of a general shape: `Hud.say` replaces whatever line is up, whatever
    its hold. Grep every `hud.say(` caller and list which can fire within
    another's hold (constructor paths, stop arrivals, encounter asks,
    performance summaries, vista lines); extend `tools/first-words.mjs`
    to a 3-minute walk and log every replacement of a line still inside
    its hold. Fix only the ones that lose a *teaching* or *asked-for*
    line (an encounter's request, an unlock's name); leave cosmetic ones
    and write them down. Retention check: rec 1/4 lines (campfire,
    mementos) must not be the ones that get lost.
    **Done run 363.** Found and fixed one real loss: **a player coming
    back to a new day never read the welcome-back line** (retention rec
    5). `collectIdle` said it in the constructor and `sayRoadAside`
    replaced it a few lines later, the same shape as 279.
    `tools/first-words.mjs RETURNING=1` (new mode) showed only greeting
    then instruction. Now `collectIdle` returns the line and the
    constructor `sayAfter`s it after the greeting (or, at the fire,
    after tonight's camp line, which it used to eat too); the walk's
    instruction yields when the waiting slot is already taken
    (`Hud.hasWaitingLine`). After: greeting 0.0 s, welcome 5.4 s. First
    visit unchanged (greeting 0.0 s, instruction 5.2 s). Written down, not
    fixed (no teaching or asked-for line lost): (a) the festival set's
    per-song line is replaced in the same frame by the next song's
    "…, for the festival." title (the line is still on the festival
    page; queued as idea, the fix is a design call about a title arriving
    mid-song); (b) an encounter's line (hold 9) gives way to the ask or
    the tune title when the 7 s stop hold ends, ~2 s early, by design;
    (c) `finishBusk` and the moonlit walk-on each replace the tune title
    `resume`/`setPhase` just raised (title lost, the summary/road name
    wins, correct); (d) player-initiated lines (keepsake, postcard, let
    go, rehearsal start over the camp line) replace whatever is up,
    correct. `settleAsk`'s outcome (hold 8) could in principle be
    replaced by a stop arriving within 8 s; not seen, stops are further
    apart than that. Rec 1/4 lines: camp line now protected; mementos
    are encounter lines, case (b).

281. **Consolidation** (run ~364, the every-~10th run; last was 353).
    Per CLAUDE.md: walk the build mentally, fix rough edges, reread
    DESIGN.md and the three founding research notes, note in STATE.md
    what the game does about each top recommendation, update DESIGN.md
    honestly (input timing 272-277 and the journal's waiting slot
    279-280 are new since 353). Queued run 363.
    **Done run 364.** Green on 6d91451 first (1495 tests). No new system
    or dependency since 353; DESIGN changelog entry covers 270, 272-277
    and 279-280. Rough edge fixed: the instruction's stand-down in
    `startWalkingTune` was an early `return` as the function's last
    statement (later code added below it would have been skipped on a
    coming back); now a plain condition. `first-words.mjs` unchanged in
    both modes (greeting 0.0 s then instruction / welcome 5.4 s, 0
    replaced). Research: dated findings in retention-design.md (a line
    said is not a line read) and mobile-friendly.md (two latencies, both
    browser-reported), mobile status line for run 364. README's
    how-to-play now says to tap to what you hear. Queued 282.

282. **The festival set's per-song line.** (self-set, run 364, promoted
    from the idea backlog, found in task 280.) In the festival set each
    song's rehearsal line is replaced in the same frame by the next
    song's "…, for the festival." title, so a player only learns how a
    song went on the closing page. Read DESIGN's festival notes first,
    then pick the smaller honest fix: `sayAfter` the next title (it reads
    after the line's hold) or a short breath of silence before the next
    song is raised. Prove it with a headless run of the set (extend
    `first-words.mjs` or a sibling tool) logging the line then the title,
    0 replaced. Retention check: the line is praise-shaped, never a
    score or a miss count. Next consolidation ~374.
    **Done run 365.** A breath: the line holds 6 s and the fire waits
    `FESTIVAL_BREATH_SEC` = 6 s (tested never shorter than the hold)
    before raising the next title; a tap in the breath raises it at once
    (the fire's asking still stands). Chosen over `sayAfter` because that
    title would land ~6 s into a song already playing. New
    `tools/festival-lines.mjs` (drives a faked two-song set): line 3.3 s,
    next title 9.2 s, closing 12.5 s, 0 replaced; pre-change build: line
    replaced in the same frame, exit 1. Queued 283.

283. **Choose the next queue.** (self-set, run 365.) The idea backlog is
    empty. Play a stretch of the built game headless as a player would
    (a first walk to the first stop, a busk, a fire) and look for the
    next thing that reads wrong, the way run 361 found the lost
    instruction. Queue one or two small tasks from what is actually seen,
    each with a headless proof. No code unless a fix is one line.
    Next consolidation ~374.
    **Done run 366.** Played a fresh first visit headless on a phone
    viewport for ~3 minutes (new `tools/play-stretch.mjs`: a tapper that
    answers each note at the barline, logging every journal line with its
    word count and every phase change). Greeting 0.0 s, instruction 5.3 s,
    "Ode to Joy" busk 39 s, walk on 82 s: all read in order, nothing
    replaced. What reads wrong: **every journal line holds a fixed time
    whatever its length.** The busk's closing line (summary + coda + the
    crowd's farewell) was 48 words, five lines at 390 px, held 9 s (~330
    words a minute, while the walk's tune is already asking for taps), so
    it goes before it can be read; the max composition is ~52 words. The
    same shape: an encounter's line + gift at 11 s, the settle outcome at
    8 s. Short lines are fine (the instruction: 21 words at 9 s). Queued
    284 and 285. Harness note: under SwiftShader the tapper misses notes
    a person wouldn't (busy frames), so its miss count is noise.

284. **A reading-time hold for the journal: the pure helper.** (self-set,
    run 366, found in task 283.) Add `readingHoldSec(line, floorSec)` (in
    `src/ui/journalSlot.ts` beside `JournalSlot`, or its own small module):
    the floor the caller asked for, or enough to read the line while
    tapping, whichever is longer — roughly 1 s to find the card plus
    words at ~200 wpm (a slow, divided-attention rate; rely on the
    research's mobile note if it names one), capped (~16 s) so a runaway
    string can't pin the card. Vitest: a 4-word title keeps its floor; the
    21-word instruction keeps its 9 s; a 48-word busk line gets >= 14 s;
    empty/whitespace/non-string reads the floor; cap holds. Unwired this
    run. Retention check: a longer hold is not a wait — nothing blocks on
    the card, the walk goes on under it.
    **Done run 367.** `src/ui/readingHold.ts` (own module, so `JournalSlot`
    stays about slots): `readingHoldSec` = max(floor, min(16, 1 + words *
    60 / 200)); `wordCount` splits on whitespace. 9 tests: 4-word title
    keeps 4 s, 21 words keep 9 s, 48 words get 15.4 s, cap 16, a longer
    floor is never cut, bad lines read the floor, bad floors read 0.

285. **Wire the reading hold into `Hud.say` / `sayAfter`.** (self-set, run
    366.) `say(line, hold)` holds `readingHoldSec(line, hold)`. Watch the
    one place a hold is a contract: the festival breath (task 282) is
    tested never shorter than `FESTIVAL_LINE_HOLD_SEC`; if a festival line
    can read longer than 6 s, the breath must follow the line's real hold
    (`festival-lines.mjs` must stay 0 replaced). Prove it with
    `tools/play-stretch.mjs`: the busk line's on-screen time >= its
    reading hold; `first-words.mjs` (both modes) still greeting then
    instruction/welcome, 0 replaced. Next consolidation ~374.
    **Done run 368.** `JournalSlot.say(hold, line)` applies
    `readingHoldSec`; `sayAfter`/`tick` pass the line, `Hud.say` returns
    the hold used, and the festival breath is `festivalBreathAfter(hold)`
    (never shorter than the line's real hold). Busk closing line (35
    words) 9 s -> 11.4 s; festival song line 7.6 s, next title follows,
    0 replaced; first-words both modes unchanged in order.

286. **Play past the first busk to the first fire, and queue what reads
    wrong.** (self-set, run 368.) `tools/play-stretch.mjs` with a longer
    SECONDS (or a faked-forward clock, as festival-lines does) until the
    bard makes camp: the encounter lines, the settle outcome, the fire's
    asking. Look for the next thing a new player can't read, hear or tell
    apart. Queue one or two small tasks, each with a headless proof. No
    code unless a fix is one line. Next consolidation ~374.
    **Done run 369.** Played 480 s fresh, then `NEAR_CAMP=60` to reach the
    fire (a first leg is ~1.4 km; 480 s of walking got to 739 m). Read in
    order, unreplaced: three busks, a vista, two encounters, camp. Camp's
    22-word line held 14.4 s — fine. **What reads wrong, both at the
    encounter:** (a) the stop lasts `ENCOUNTER_HOLD_SEC` (7 s) and resuming
    calls `hud.clearSay()`, so the reading hold from 285 never reaches an
    encounter line — a 21-word line (7.3 s to read, said with 9 s) was
    down at 6.9 s; sampling 36k rolls, ~26% of encounter lines need more
    than 7 s and the longest (48 words, with a gift) needs 15.4 s. (b) a
    gift is appended as a bare lowercase fragment: "…a good day for it. a
    pear that has been kept warm in a coat pocket" — no capital, no verb,
    no full stop (since v0.6). Queued 287 and 288. Not a finding: two busks
    in a row closed on the same 48-word line — `performanceSummary` is
    deterministic on purpose (see its doc comment), and the "wandered off
    the beat" coda is the harness's misses.

287. **A gift reads as a sentence.** (self-set, run 369, found in task
    286.) Pure `giftSentence(gift)` in `src/core/encounters.ts`: "You come
    away with " + gift + "." (every one of the 16 `GIFTS` reads right after
    those words — check each). `startEncounter` says `${line}
    ${giftSentence(roll.gift)}`. Vitest: every gift in every kind becomes
    one sentence that starts with a capital and ends with a full stop, and
    contains the gift unchanged; null/empty reads as no sentence. Headless
    proof: force a gifted roll (a seed the test finds, or `pose` an
    encounter) and log the card. Retention: a gift is the encounter's own
    decision, never a reward for play — the wording must not say "earned".
    **Done run 370.** `giftSentence` shipped; all 16 gifts read right after
    "You come away with"; 4 tests; `startEncounter` uses it. Proof: seed 14
    meadow card now ends "…You come away with a leaf pressed flat into
    your songbook by the weather." Journal entry unchanged (line only).

288. **An encounter stays until its line is read.** (self-set, run 369.)
    The stop's hold follows the line: `holdSec` = max(ENCOUNTER_HOLD_SEC,
    the line's reading hold), so resume's `clearSay` can't cut it; keep
    the traveller's ask on the next tune unchanged. Note the say's floor is
    ENCOUNTER_HOLD_SEC + 2, a 2 s overrun that `clearSay` has always
    cancelled — use `readingHoldSec(line, ENCOUNTER_HOLD_SEC)` for the stop,
    so a short line still stops for 7 s, not 9.
    Prefer a pure `encounterHoldSec(lineHold)` beside the festival's
    `festivalBreathAfter`, tested never shorter than 7 s and never shorter
    than the line's hold. Headless proof: `play-stretch.mjs` — each
    encounter line's on-screen time >= its reading hold, nothing replaced.
    Retention: a longer pause with somebody is the cozy part, not a wait —
    but cap it with the reading hold's own 16 s cap.
    **Done run 371.** Pure `encounterHoldSec(lineHold)` in
    core/encounters (with `ENCOUNTER_HOLD_SEC` moved there and
    `ENCOUNTER_HOLD_CAP_SEC` = 16, tested equal to `READING_CAP_SEC`);
    `startEncounter` stops for `encounterHoldSec(readingHoldSec(said, 7))`.
    4 tests. Headless (`play-stretch.mjs`, 420 s): a 17-word line stopped
    7.0 s; a 30-word gifted line stopped 9.9 s (reads 10.0 s; was cut at
    7 s). 0 replaced.

289. **Choose the next queue by playing** (self-set, run 371). The
    reading work (284-288) is done; play a fresh visit headless again past
    a vista and the fire's evening (`NEAR_CAMP`) and look for what reads
    or plays wrong now — not in the journal this time unless it is still
    the loudest thing. Queue at most two small tasks. Next consolidation
    is ~374: if the counter reaches it first, take consolidation instead.
    **Done run 372.** Played 300 s with `NEAR_CAMP=60` (phone profile) to
    the fire and sat there; the journal read clean (instruction 9 s, camp
    line 14 s, nothing replaced). The loudest thing is now the fire itself:
    on a phone, tonight's page is laid over it. New `tools/camp-page.mjs`
    poses each of four viewports at the fire and projects the fire and the
    seated bard into the page's box: **phone portrait COVERED** (fire at
    170,480 inside a 0..203 x 433..764 page), **phone landscape COVERED**
    (fire 399,230 inside 0..430 x 100..310, with the camp line stacked
    right above the page title), tablet and desktop clear. The page's
    "left margin is the page's" comment holds at 16:9 only. Also seen:
    the camp line and the page go up in the same frame (makeCamp says,
    then showPage), so on a phone two blocks of text arrive at once over
    the fire. Queued 290 and 291.

290. **Tonight's page leaves the fire in view on a phone.** (self-set, run
    372, found in task 289.) `tools/camp-page.mjs` exits 1 today (phone
    portrait and landscape). Choose the fix by rendering candidates at the
    two phone profiles (as 267 did): (a) `layoutPage` narrows the column
    to end short of the fire's screen x, falling back to a full-width band
    *below* the fire (between it and the corners) when that leaves under
    ~170 px; (b) the resting framing pushes the camp right on narrow
    aspects. Prefer whichever is a pure function of the chrome and a
    projected point (testable in Vitest) and keeps the bard's face and the
    flame both unread-over. Done when camp-page.mjs prints clear on all
    four profiles and the page is still readable (screenshots read by
    eye). Retention: the fire is the evening's company; text over it
    turns the warm frame into a form to read.
    **Done run 373.** Took (a): pure `tonightsPageBox` in
    `src/ui/hudLayout.ts` (usual column → column narrowed 36 px short of
    the leftmost point if ≥170 px wide → full-width band with its foot
    44 px above the fire/bard → usual column), fed by
    `RoadStage.updatePageAvoid` (fire 0.5 m, bard 0.9 m, projected each
    resting frame; Hud relays only on a >12 px move). 5 tests.
    camp-page.mjs: all four clear (portrait page 0..390 x 220..430 above
    the fire; landscape 0..366 wide). Screenshots read: both readable.

292. **Consolidation** (run 374, the every-~10th run; last was 364).
    Per CLAUDE.md: walk the build mentally, fix rough edges, reread
    DESIGN.md and the three founding research notes, note in STATE.md
    what the game does about each top recommendation, update DESIGN.md
    honestly (the reading holds 284-288 and the page placement 290 are
    new since 364). Then task 291.
    **Done run 374.** Green on 520ea95; no new system or dependency since
    364, no rough edge needing code. DESIGN changelog entry; one dated
    finding each in retention-design.md, art-quality.md and
    mobile-friendly.md (plus its run-374 status line). Next consolidation
    ~384.

291. **The page opens once the camp line has been read.** (self-set, run
    372.) `makeCamp` says the camp line (14 s floor) and calls `showPage`
    in the same frame. Open the page when the line's hold ends (the hold
    `Hud.say` returns, via the existing one-slot follow-on or a timer the
    stage owns), or at once on a tap — the tap-at-rest path already opens
    it. A resumed resting visit (no camp line) opens at once as now.
    Vitest for any pure timing helper; headless: `play-stretch.mjs`
    `NEAR_CAMP` log shows the page after the line, never under it.
    **Done run 375.** Pure `campPageDue(waited, journalHoldLeft,
    lineWaiting)` in `src/ui/campPageTiming.ts`: open when the journal is
    quiet (no line up, none waiting), or at `CAMP_PAGE_CAP_SEC` = 30 s
    whatever it says. `makeCamp` starts the wait instead of showing the
    page; `RoadStage.updateCampPage` (after `hud.update`) opens it, and
    stands down for good if the page is opened by a tap, a rehearsal
    starts, or the camp is struck — a folded page is never re-opened
    behind the player's back. Trusting the code over the task text: a
    resumed resting visit *does* say the camp line (makeCamp always does),
    so it waits too, and also for the welcome-back line queued behind it.
    `Hud.journalHoldLeft` getter added. 7 tests. Headless:
    `play-stretch.mjs` (now logs PAGE open/closed) with `NEAR_CAMP=40`:
    camp line up at 19.8 s, down at 33.4 s, page open at 33.4 s.
    `camp-page.mjs` now waits for the page itself.

293. **Choose the next queue by playing** (self-set, run 375). The
    evening frame (290-291) is done; play a fresh visit headless past a
    busk, an encounter and the fire, then tap at the fire once the page
    is up and walk on into the next morning. Look for what reads or plays
    wrong now. Queue at most two small tasks. Next consolidation ~384.
    **Done run 376.** Fire reached (NEAR_CAMP=40), page up after the camp
    line at 33.4 s, walk-on door tapped through the DOM at 41.4 s, then
    105 s of the moonlit road including a busk. Two findings: (1) the
    walk-on cut shows an empty fogged plane, then a low sideways view
    without the bard, and only by ~4 s the walking framing — new
    `tools/walk-on.mjs` measures the camera 1213 m from the bard at 0.2 s
    (82 m at 2 s, 3 m at 4 s): the new leg's road starts elsewhere in
    world space and the rig damps across the gap. (2) A busk's closing
    line can contradict itself: the passers-by opening ("Two travellers
    listened to the middle of it and went on humming the rest.") followed
    by the crowd farewell ("...The ones who stayed heard it through.").
    Queued 294 and 295.

294. **Walking on lands on the moonlit road, not 1.2 km away.** (self-set,
    run 376.) `walkOn` lays a new road whose start is far from the old
    camp in world space, and the camera rig damps there from the fire's
    framing over ~4 s: blank fog, then a sideways swing, the bard out of
    frame. Snap the rig onto the walking framing when the leg changes
    (`CameraRig.reset()` — check it does not also leave the rig *posed*/
    held, which is for screenshots) or otherwise start the transition
    from a framing on the new road; keep a soft settle if one reads
    better than a hard cut. Vitest for any pure helper; done when
    `tools/walk-on.mjs` shows the bard in frame with the camera within a
    few metres of it from the first shot (make it exit 1 otherwise), and
    the 0.1-1 s screenshots show the road, read by eye. Retention: the
    moonlit road is the gentle "one more" after the fire; it should open
    like a page turning, not a loading screen.
    **Done run 377.** New `CameraRig.cut()` (snap the next update onto
    the subject; unlike `reset()` it does not pose the rig, and the mood
    blend carries on), called from `walkOn` after `setPhase('walking')`.
    3 tests in `cameraCut.test.ts`. `walk-on.mjs` now exits 1 on failure:
    4.1 m at 0.1 s, 5.2 m settled, bard in every shot; the 0.1 s and 1 s
    shots show the bard on the new road, read by eye.

295. **A busk's closing line agrees with itself.** (self-set, run 376.)
    `summaryLine`'s passers-by opening says the two travellers went on;
    `crowdFarewellLine` can then add "The ones who stayed heard it
    through." Find which openings and farewells can pair (performance.ts
    `openingLine` × `crowdFarewellLine`), and make every pairing read as
    one account — e.g. a farewell keyed to the crowd size, or no farewell
    when the opening already says how the listeners left. Vitest over
    every pairing. Same rules as the rest of the busk copy: facts, kind,
    never a grade.
    **Done run 378.** New pure `closingLine(summary, crowd)` in
    performance.ts, called from `finishBusk`: no farewell after the quiet
    openings (no notes/hits, the dog, the passers-by who went on); a
    thinned gathering gets "Most of them, anyway: one or two drifted off
    along the way."; crowd and square keep the farewells. Also fixed a
    doubled "which is" (gathering opening + off-the-beat coda). 7 tests
    over every pairing in `closingLine.test.ts`.

296. **Choose the next queue by playing** (self-set, run 378). No code.
    Play a stretch headless (`tools/play-stretch.mjs`, phone profile)
    through a busk and on to the fire; read every journal line and look
    at the frames. Queue ≤3 small tasks from what you find, PLAYTEST
    Round 7 and the idea backlog, each checked against the retention
    research. Consolidation is due ~384.
    **Done run 379.** Played a *returning* visit headless on the phone
    profile (a case left open three hours): welcome-back line, then the
    walk, a busk and the escort dog, every journal line read and held.
    The frames found one real fault: on the dog's meeting the dog is not
    in the picture — a lone bard on the road under "A grey-muzzled dog
    walks you to the end of his street". New `tools/meeting-frame.mjs`
    (pass/fail, four viewports) measures it: on portrait screens every
    staged creature (dog, fox, kingfisher) projects off the right edge
    (phone x 1.50-1.83, tablet 1.13-1.34); landscape phone and desktop
    hold all three (0.69-0.82). Queued 297 and 298.

297. **Whoever the bard meets is in the picture on a tall screen.**
    (self-set, run 379.) `tools/meeting-frame.mjs` exits 1: on phone and
    tablet portrait the staged creature stands off the right edge for the
    whole meeting, so the line describes an animal the player cannot
    see; on landscape and desktop it stands at 0.69-0.82 of the width.
    The encounter framing's `lookYaw` (CameraRig `encounter`, tuned at
    1600x900) is what brings the figure in; `applyAspect`'s `sideNarrow`
    scales it on a tall screen — first confirm that is the cause (log the
    yaw actually applied per viewport), then fix it the smallest way:
    e.g. widen the yaw on tall screens rather than narrowing it, or pull
    the meeting bearing/radius in on a tall aspect in `placeMeeting`.
    The bard must stay in frame too, and the walking/busk framings must
    not move (rerun `walk-on.mjs`, `camp-page.mjs`). Vitest for any pure
    helper. Done when `meeting-frame.mjs` exits 0 on all four viewports
    and the phone-portrait shots show both figures, read by eye. Retention:
    the meetings are where the journal's mementos come from (rec 4); a
    meeting you cannot see is a caption, not a moment.
    **Done run 380.** Confirmed the cause (with a small offline model of
    the rig's goal math, matched to the tool within ~0.1 of the width):
    `sideNarrow` halved the encounter's yaw on a phone, and undoing that
    alone still left the fox at 1.57 — the pair is wider than a portrait
    lens. So the encounter now answers a tall screen with its own `tall:
    { side: 2, lookYaw: 5, distance: 0.5 }` (multipliers/metres reached
    at full tallness, eased in from 16:9) instead of `sideNarrow`; pure
    exported `tallFrame(framing, sideNarrow, tallness)` resolves either
    rule, and `blendedFraming` now blends the two ends *as resolved for
    the screen* (a resolved framing carries the frozen `ON_SCREEN`, so it
    is not resolved twice). Values searched against the whole placement
    band (bearing -1.15..-0.85, 2.7-9 m). `meeting-frame.mjs` (now also
    checks the bard) exits 0: phone portrait dog/fox/kingfisher
    0.49/0.68/0.50, bard 0.21; tablet 0.54/0.67/0.54, bard 0.34;
    landscape and desktop unchanged. Phone shots read by eye: the bard
    at the left turned toward the dog/fox, who stand mid-frame. New
    `src/three/meetingFrame.test.ts` (7 tests; the four viewport tests
    fail on the old framing for phone and tablet). `camp-page.mjs` clear
    on all four. `walk-on.mjs` exits 1 — **on main too** (stashed A/B):
    the first sample after the cut (0.3 s) has the bard out of view,
    every later one in view at 4.7-5.3 m. Not this task's; handed to 298.

298. **Choose the next queue by playing** (self-set, run 379). No code.
    Play a stretch headless on a profile not used lately (tablet portrait,
    or landscape phone) through a busk and an encounter; queue ≤3 small
    tasks, each checked against the retention research. Consolidation is
    due ~384. Input from run 380: `tools/walk-on.mjs` fails on main —
    its first sample after walking on (0.3 s, phone portrait) has the
    bard out of view, though the camera is 4.1 m off; run 377 recorded
    it in view at 0.1 s. Find whether the cut lands looking past him (a
    real first-frame fault) or the tool samples a frame too early.
    **Done run 381.** Both parts played. (1) The walk-on first frame is
    a **real fault**, not the tool: a per-frame probe (now in
    `walk-on.mjs`, which logs the first ten frames and fails on any out
    of view) puts the bard at x 0.60 at the fire, **x -1.08 on frame 1**
    (off the left edge), -0.35 on frame 2 and ~0 by frame 4. The cut
    snaps onto the *resting* framing, which is composed to share the
    picture with a fire, on a road with no fire; the resting-to-walking
    blend then swings him in. Under SwiftShader that is ~0.3 s; on a
    phone at 60 fps the swing from off-frame lasts several frames too.
    (2) Played 150 s on the **landscape phone** (844x390), fresh visit,
    through a busk and the escort dog: every journal line read and held
    (the 30-word dog line 10.0 s, the 14-word busk line 9.1 s); the busk
    and walk frames read well. One thing the frames found: at the dog's
    meeting the dog is in the frame (meeting-frame.mjs passes) but
    **half-hidden behind a waymark post**, a small brown shape behind a
    pale stone; projecting inside the frame is not the same as being
    seen. Queued 299, 300, 301.

299. **Walking on lands on the walk.** (self-set, run 381.) `tools/walk-on.mjs`
    exits 1: frame 1 after walking on has the bard at x -1.08 (phone
    portrait), because `CameraRig.cut()` snaps onto the in-progress
    resting→walking blend's *resting* end, a framing built around a fire
    that is not on the new road. Smallest fix: the cut is a page turn, so
    it lands on the mood it is cutting to — `cut()` completes the mood
    blend (`moodBlend = 1`) before snapping. Update `cameraCut.test.ts`'s
    "the blend still moves it" claim to the new contract (the cut lands
    on the walking framing; drift/sway still run, nothing is posed). Done
    when `walk-on.mjs` exits 0 on the phone profile and frame 1 is within
    ~0.2 of where the walk settles. Check `camp-page.mjs` and
    `meeting-frame.mjs` still exit 0. Retention: the walk on is the
    optional "one more" (rec 5); it should open like a page, not lurch.
    **Done run 382.** `cut()` sets `moodBlend = 1` and snaps the FOV. The
    smallest fix was not the whole fault: a second, older one sat under it
    — on any snap (`initialised = false`) the goal was built from the
    camera's *previous* heading and the heading only snapped afterwards,
    so frame 1 stood ~7 m round from where the walk settles (a fresh rig
    too, not only after the fire). `update` now snaps the heading before
    building the goal. Unit: frame 1 after a cut within 0.2 m of a walk
    that was never at a fire, then <0.3 m of movement over 3 s (was 7.1 m).
    `walk-on.mjs` exits 0 (frame 1 bard x 0.27, was -1.08; 0.15 by frame
    10); `meeting-frame.mjs` and `camp-page.mjs` exit 0.

300. **Is the met figure seen, not just in frame?** (self-set, run 381.)
    Measure first, no game code: extend `tools/meeting-frame.mjs` to cast
    a ray from the camera to the met figure's chest and report the first
    world mesh it hits before the figure (scatter, tree, waymark post,
    traveller), per viewport and stop. Report how many meetings are
    occluded and by what. If any are, queue the smallest fix (e.g. the
    meeting placement steps its bearing until the line of sight is clear,
    or props within a metre of the sight line are skipped). Found on the
    landscape phone in run 381: the escort dog half behind a waymark post.
    Retention: rec 4, the meeting is where the memento comes from.
    **Done run 383.** Three rays per meeting (a quarter, half, three
    quarters up the figure), sky dome and faint transparents ignored;
    `DAYS`, `VIEWPORTS` and `STRICT` added. `DAYS=10 STOPS=12` on both
    phones: 38 meetings, 5 hidden — deer behind a broadleaf tree, owl
    behind the wayside cairn (both phones each), cat in a grass tuft
    (portrait). People never hidden. Queued 302.

302. **The met figure stands where it can be seen.** (self-set, run 383.)
    Smallest fix in `RoadStage`'s encounter placement: before standing a
    creature, test the camera-side sight line from the bard's side of the
    road to the chosen spot against the chunk's trees, shrubs, boulders,
    the wayside cairn and grass (the same "big enough to hide something"
    kinds `insideDressing` knows, grass only for figures under ~0.5 m);
    if blocked, step the bearing a few degrees toward the road and/or
    pull the radius in, a handful of tries, then keep the best. A pure,
    tested helper for the stepping; the scene query stays in the stage.
    Done when `STRICT=1 DAYS=10 STOPS=12 VIEWPORTS=390x844,844x390
    node tools/meeting-frame.mjs` exits 0 and the in-frame check still
    holds on all four viewports. Retention: rec 4.
    **Done run 385.** Pure `sightCandidates` (drawn spot first, then a
    0.15 rad bearing step toward the road and a 0.9 m pull-in, alone and
    together, floor 2.6 m) and `clearestSpot` in roadStaging; the stage
    raycasts the world group from `CameraRig.settledPosition('encounter')`
    (the camera's resting goal on this screen, with the hillside lift) to
    three points up the creature. First try used a fixed eye 3.6 m behind
    the bard and still left the cat and owl hidden: the tall-screen
    encounter camera rests ~5 m back, 2.3 m aside and 0.45 m higher.
    `STRICT=1 DAYS=10 STOPS=12` on both phones: 40 meetings, 0 blocked;
    four-viewport in-frame check and walk-on.mjs still exit 0. People are
    not stepped (never hidden in the sample).

303. **Choose the next queue by playing.** (self-set, run 385.) Play a
    returning visit headless on the phone profiles (play-stretch,
    meeting-frame SHOTS=1) and queue the next one or two smallest
    player-visible faults. Candidate to check: does the bard's turn toward
    a stepped creature still read (he now faces the spot it was moved to)?
    **Done run 386.** Played a returning visit on the phone (play-stretch
    now takes `RETURNING=1` and `VIEWPORT=`) and the meetings with
    `meeting-frame.mjs SHOTS=1 DAYS=2`: the welcome-back (20 words, held
    10.9 s), busk (33 words, 10.8 s) and meeting lines all read; the deer
    and the traveller are seen and the bard faces them. The fault: **0.6 s
    after a meeting ends the walking bard is half off the left edge** of a
    portrait phone. New pass/fail `tools/meeting-leave.mjs` samples the
    bard's screen x entering (4 s) and leaving (6 s) a meeting: phone
    portrait leave 0.19 -> 0.08 at 0.1 s -> 0.00 at 0.6 s, under 0.1 until
    ~1.2 s, 0.55 by 4 s, on every meeting; tablet portrait dips 0.33 ->
    0.21; landscape and desktop hold 0.50-0.55; entering is smooth on all.
    Queued 304 and 305.

304. ~~**Leaving a meeting keeps the bard in the picture.**~~ **Done (run
    387):** the cause was none of the camera suspects but the third: the
    bard strode off at full speed on frame 1 while the shot still looked
    toward the meeting. Pure `settingOffPace` (src/core/settingOff.ts)
    eases the stride in over 1.5 s after an encounter; phone portrait
    leaves 0.19 -> 0.17 -> 0.59. (self-set, run
    386.) `tools/meeting-leave.mjs` exits 1: on a portrait phone the bard
    swings *away* from where the walk will settle (0.19 -> 0.00) before
    coming back to ~0.55. The 0.11 jump inside the first 0.1 s says
    something snaps on `resume()` rather than eases — suspects, in order:
    the bard's `facing` returning to 0 in one step (`setPhase` sets
    `this.facing = 0`) while the rig follows `subject.heading`; the
    encounter→walking blend's `tall` lookYaw (x5) unwinding at a
    different rate from the position (`positionSmoothing` 0.55 vs
    `targetSmoothing` 0.85 on walking); the bard starting to walk at
    once. Find which with a unit test on the rig (encounter settled on a
    tall aspect, then walking: the subject's projected x must move
    monotonically toward the walking rest), fix the smallest thing. Done
    when `meeting-leave.mjs` exits 0 on all four viewports and
    `meeting-frame.mjs`, `walk-on.mjs` still exit 0. Retention: rec 4 —
    the meeting should close like a page, not lurch.

305. ~~**A meeting with nobody stood: is the turned frame right?**~~ **Done
    (run 388): no, fixed.** Shot settled (`meeting-frame.mjs SHOTS=1` now
    waits on nothing-stood meetings too): on a portrait phone the mist and
    rain lines stood the bard at the left edge looking at an empty field,
    road out of the picture; desktop was fine. Pure `encounterMood(stood)`
    picks new `encounterUnstood` (the encounter's framing without `tall`)
    when `meetingFigureFor` stands nobody; the road and the bard (~0.5) are
    back in frame, wide screens unchanged. (self-set,
    run 386, check before building.) Four of five meetings in run 386's
    sample are lines with nothing stood (an otter under the water, rain in
    low sun, seed-fluff, far bells), yet on a portrait phone the encounter
    framing still turns the shot toward the meeting side and parks the
    bard at x ~0.19 over an empty field (ps j08). Look at frames for each
    kind: if the turned frame reads as "looking at nothing", the smallest
    fix is the tall-screen `lookYaw`/`side` only when someone is stood
    (the rig is told by the stage), otherwise write down why it reads.

306. **Choose the next queue by playing.** (self-set, run 388.) Play a
    first and a returning visit headless on the phone profiles
    (play-stretch, meeting-frame SHOTS=1, meeting-leave) and queue the next
    one or two smallest player-visible faults. Candidate to check: a
    nothing-stood meeting on a portrait phone now keeps the walking-side
    frame — does the bard's stop there still read as a pause to look,
    rather than a stall? Next consolidation ~394.
    **Done (run 389):** played meeting-frame `SHOTS=1 DAYS=2` and
    meeting-leave on all four viewports (both exit 0: 16 meetings, every
    met figure in frame, 0 sight lines blocked; the bard holds 0.32-0.60
    through every leave). The candidate answered: on a portrait phone the
    nothing-stood stop keeps the road and the bard centred (388's fix
    holds), but it **still reads as a stall**, because the thing the line
    names is not on screen. The mist line ("Mist lies at knee height, so
    the road looks as though it is floating") stands over a dry, clear
    road; the sun-shower over a sunset with no rain; the seed-fluff line
    over a road with no fluff in the air (the fluff field only rises in
    village biome). Ten of the encounter table's defs are `weather` and
    none is drawn; on run 389's sample day 3 of 5 meetings were weather.
    The line is the meeting; the picture contradicts it. Queued 307-309.

307. **A weather meeting shows its weather, piece 1: seed-fluff.**
    (self-set, run 389.) The smallest case, because the field already
    exists: `Particles.seedFluff` is built in `buildFields` and only
    targeted by `biome === 'village'`. Add a pure, tested
    `meetingAir(def): Partial<Record<FieldId, number>>` (src/core or
    src/three, next to `meetingFigureFor`) that returns target opacities a
    meeting lifts: `seed-fluff` -> fluff ~1. `updateFields` takes the max
    of its own target and the meeting's while the phase is `encounter`
    (and the existing 2 s crossfade carries it in and out, so the air
    settles back after the meeting rather than switching off). Tests: the
    table covers every weather def (null for the ones a later piece
    draws), fluff is lifted only while met. Done when the seed-fluff
    meeting's settled phone shot (`meeting-frame SHOTS=1`, a day that
    rolls it) shows motes crossing the road, and no other meeting changes.
    Retention: rec 4 (the meeting is the page; the page should match the
    picture). No new dependency; no new system (an existing field, a
    lookup table).
    **Done run 390.** `meetingAir`/`withMeetingAir` in core/encounters;
    lifting the pasture fluff alone was invisible on a phone (~45 motes in
    a 68 m box), so the meeting also lifts `tide` (`seedFluffTide`: the
    same motes, dense and low). Both sampled seed-fluff phone shots show
    motes crossing the road. 308 lifts through the same table.

308. **A weather meeting shows its weather, piece 2: knee mist.**
    (self-set, run 389.) `knee-mist` (common, any biome). Smallest honest
    look: a low, soft ground-hugging band along the road near the bard,
    e.g. a few large camera-facing quads in a new `ParticleKind 'mist'`
    (same GPU-resident field, big size, low opacity, NormalBlending, box
    centreY ~0.3 m, extent y ~0.25) — check first whether the fog uniforms
    can do it more cheaply. Lifted by `meetingAir` like 307. Done when the
    mist meeting's phone shot reads as mist at the bard's knees without
    hiding the road, and frame-quality stays where it was.
    **Done run 391.** Fog could not do it (it thickens with distance; this
    mist is close). New `kneeMist` field: ~110 flat (aspect 0.16), coreless
    4.2 m quads at 0.5 m, each capped at 0.34 alpha, fading inside 5 m of
    the lens; `wanderY: 0` because vertical wander let the ground cut quads
    into a hard line. Phone portrait and landscape shots show soft banks at
    the knees with the road visible. Hidden at opacity 0, so other frames
    are unchanged; in-meeting cost needs a real phone.

309. **A weather meeting shows its weather, piece 3: rain.**
    (self-set, run 389.) `sun-shower` and `canopy-rain`: a `ParticleKind
    'rain'` (thin vertical streaks, fast fall, NormalBlending, catches the
    low sun's colour) lifted by `meetingAir`. Then look again at what is
    left undrawn (snow out of season, moon ring, first star, the green
    light, still hour, far bells: the last two may honestly need nothing
    drawn) and queue or write down why.
    **Done run 392.** `sunShower` field (`ParticleKind 'rain'`): 0.05 m x
    12 streaks falling 7 m/s, warm pale, ~450 on a phone; lifted by
    `MEETING_AIR['sun-shower']`. The first tuning (thinner, half as many)
    read as specks on a phone. `canopy-rain` is `{}` on purpose: its line
    says the rain does not reach you. Left: far-bells and still-hour need
    nothing drawn; snow is task 310; the three sky lines are task 311.

310. **A weather meeting shows its weather, piece 4: unseasonal snow.**
    (self-set, run 392.) Read the line first. A slow, sparse snowfall
    around the bard: likely `seedFluff`-style motes, white, falling ~0.6
    m/s with a little wander, NormalBlended, in a close box like
    `seedFluffTide`. Lifted by `meetingAir` like 307-309; `{ snow: 1 }`.
    Done when the snow meeting's phone shot (`meeting-frame SHOTS=1`, a
    DAYS= range that rolls it) shows flakes over the road that read as
    snow, not fluff (whiter, slower, more of them), and nothing else
    changes.
    **Done run 393.** `unseasonalSnow` field (`ParticleKind 'snow'`): cool
    white 0.11 m flakes falling 0.7 m/s with a little tumble, ~550 on a
    phone, fading inside 3 m of the lens; lifted by
    `MEETING_AIR['unseasonal-snow']`. Wondrous, so no nearby day rolled it:
    checked by forcing `metAir` at an encounter stop, phone portrait and
    landscape. Sparser (700) read thin and near flakes blotted the lens.

311. **Do the sky lines show their sky? (choose by playing.)** (self-set,
    run 392.) `first-star`, `moon-ring`, `green-light`: run `meeting-frame
    SHOTS=1` over enough days to roll each, and look whether the settled
    shot can show what the line names (a star in the sky, a ring round the
    moon, a green flash at sunset) given the meeting's hour and the
    camera's pitch. Write the answer per line in `MEETING_AIR`'s comments
    or queue the smallest fix (likely a sky uniform, not a particle field).
    **Done run 394.** None of the three shows. A throwaway script posed the
    day's last encounter stop at dayFraction 0.70/0.80/0.86/0.89/0.95,
    phone portrait and landscape, nothing stood. The settled shot keeps a
    quarter (portrait) to a third (landscape) of the frame for sky, so there
    is room to draw in. But windows match `journey.dayFraction` (0.22-0.9
    on a day leg), and the sky's `starness` is 0 until 0.82 and 0.45 at 0.9:
    the 0.86 shot has no star, 0.89 a few faint specks. No moon or aurora is
    drawn at any hour. So `first-star` (window 0.6) mostly rolls under an
    afternoon sky, and `moon-ring` (0.75) and `green-light` (0.8) name
    things that do not exist, mostly in daylight. Answers are written in
    `MEETING_AIR`'s comments; far-bells and still-hour moved from `null` to
    `{}` (run 392 had already decided them); new `MEETING_AIR_PENDING`
    pins that only the three sky lines are left. Queued 313-315 after the
    consolidation (312).

312. **Consolidation** (run ~395, the every-~10th run; last was 384).
    Per CLAUDE.md: walk the build mentally, fix rough edges, reread
    DESIGN.md and the three research notes, note in STATE.md what the game
    does about each top recommendation, add findings, update DESIGN.md's
    changelog for runs 385-394 (meetings keep the bard and the road in
    frame; weather meetings draw their weather: fluff, mist, rain, snow;
    the sky lines checked).
    **Done run 395.** Green on a575395 (1591); no new system or
    dependency since 384. DESIGN changelog entry; one dated finding in
    each research note, mobile status line for 395; CameraRig header
    comment now names the meeting framings. Next consolidation ~405.

313. **A sky meeting shows its sky, piece 1: the first star.** (self-set,
    run 394.) One bright star arriving, not a field: a sky uniform
    (`uMeetingStar`: direction + strength) in `sky.ts`, placed in the
    upper third of the settled meeting shot (from `CameraRig`'s settled
    view, not a world constant), faded in over a few seconds while met and
    out after. Warm-white, bigger than the field's points, visible against
    a golden-hour sky. A pure helper picks the direction from the camera's
    settled yaw/pitch and is tested. Also decide the window: either keep
    0.6 (one bright star before dusk is believable, it is the "first") or
    narrow to ~0.8; write down why. Done when the first-star phone shots
    at 0.7 and 0.89 show one star the eye finds without hunting.
    **Done run 396.** `three/meetingStar.ts` (settled-view direction,
    spot chosen clear of the journal card and away from the sun),
    `uMeetingStar` in sky.ts, `meetingSky` in core, `CameraRig.settledLook`.
    Window narrowed to [0.78, 1] (afternoon blue made a star read as a
    mistake). Phone shots at 0.80 and 0.89 show one star at once.

314. **A sky meeting shows its sky, piece 2: the moon ring.** (self-set,
    run 394.) A moon disc with a faint 22-degree halo, drawn only while
    met (the game has no moon otherwise; do not add one to every night in
    this task). Same placement helper as 313 (`meetingStarDirection`), but
    note run 396's finding: the journal card owns the top 28 % of the
    screen, and a 22-degree halo is far bigger than a star, so the ring
    may have to sit partly behind the card's soft wash; check on both
    phones that the line stays readable over it. Narrow the window so the
    meeting never rolls in daylight (a ring round a day moon does not read)
    and test it against `skyStateAt`'s starness or exposure.
    **Done run 397.** `meetingSky` 'moon'; `uMeetingMoon` +
    `uMeetingMoonRing` in sky.ts (disc, maria hint, glow, halo with a warm
    inner edge and a darker inside), measured on the image plane so it is
    round anywhere on screen; `moonScreen`/`moonDirection`/`moonHaloRadius`
    in meetingStar.ts. The real 22-degree ring was tried first and read as
    a lens scratch (landscape) or nothing (portrait); the ring is now drawn
    at 7 % of the shorter side, whole, in the free corner (top-left above
    the card on tall screens, left of it on wide). Window [0.85, 1].

315. **A sky meeting shows its sky, piece 3: the green light.** (self-set,
    run 394.) A soft green band low over the horizon, moving slowly (the
    line: "the way slow water moves"), in the sky shader while met. "North"
    is wherever the settled shot looks past the bard; the game has no
    compass on screen, so this is honest. Narrow the window to dusk or
    later, as 314.
    **Done run 398.** `meetingSky` 'green'; `greenLightDirection` in
    meetingStar.ts (settled forward, horizontal); `uMeetingGreen` in sky.ts:
    a curtain by azimuth/elevation, foot just above the far ridge crest
    (0.075 rad), violet above, rays drifting on `uTime`, *mixed* into the
    sky (added green read as grey at dusk, even at 3x). Window [0.88, 1]:
    at 0.86 the gold sky leaves it a faint tint on a landscape phone.
    `MEETING_AIR_PENDING` is now empty.

316. **Choose the next queue by playing.** (self-set, run 398.) The weather
    and sky meetings are all drawn (307-315). Play a returning visit on
    both phones (`meeting-frame SHOTS=1 DAYS=` a range, `play-stretch`,
    `first-words RETURNING=1`) and queue the smallest real faults found,
    or, if none, pull from the idea backlog. Check anything that touches
    returning-player behaviour against docs/research. Consolidation is due
    ~405.
    **Done run 399.** Played: `first-words RETURNING=1` green (greeting,
    then welcome-back, nothing replaced); `play-stretch RETURNING=1` 150 s
    reads clean (busk line 33 words, held 11 s); `meeting-frame` on both
    phones, `DAYS=4 STOPS=8 STRICT=1 SHOTS=1`: 16 stood meetings, all in
    frame and seen. **The fault:** four *creature* lines still stand
    nothing (`meetingFigureFor` returns null): the standing heron (common,
    riverside: the shots show an empty bank under "A heron in the
    shallows"), the following otter, the glow-beetles and the hares'
    meeting. 306-315 made every weather line match its picture; these are
    the same fault, and the heron rolls often. Queued 317-320, smallest
    first.

317. **A glow-beetle meeting shows its beetles.** (self-set, run 399.)
    "Beetles come up out of the bracken with their small green lights";
    window [0.55, 1], forest. The stage already has a `firefly` field that
    only rises from dayFraction 0.8. Smallest fix: let `meetingAir` answer
    this creature too (it is keyed by encounter id, so `'glow-beetles':
    { firefly: 1 }` may be all core needs; rename nothing), and check the
    field's colour and height read as *green lights coming up out of the
    bracken* at 0.6 and 0.75 on both phones, not as dust. If the firefly
    points are warm-yellow, give the meeting a green tint or its own small
    field, whichever is smaller. Update `meetingFigureFor`'s test comment so
    the four unstaged creatures are named. Done when phone shots at 0.6
    and 0.8 show green lights low in the bracken near the bard.
    **Done run 400.** The firefly field would not have read (56 m box at
    1.4 m, half yellow): new `glowBeetles` field `beetles` (green, close,
    0-1.45 m, rising, blinking, `nearFade` 4.5), lifted by
    `CREATURE_AIR['glow-beetles']` through `meetingAir`. Phone shots at 0.6
    and 0.8, both orientations: small green lights low beside the bard.

318. **The standing heron gets its figure.** (self-set, run 399.) The most
    common of the four (riverside, common). A heron in `Birds.ts` beside
    the owl, nightingale and kingfisher, same primitives and materials:
    tall, grey, stick legs (the mark the owl's comment already names), a
    long S-necked head held still, dagger bill; life signature: almost
    none (the line is stillness), perhaps one slow blink of a head-turn.
    `CREATURE_FIGURES['standing-heron'] = 'heron'`, a placement band in
    RoadStage on the water side; `meeting-frame STRICT=1` must still exit
    0 and the shot must read *heron in the shallows*, not a post.
    **Done run 401.** `Heron` in Birds.ts (0.9 m, stick legs, S-neck,
    crest, dagger bill), stood side-on in the fox/owl band (5-7 m), leaves
    at bird speed bill-first. Not on the water side: the river is 21-32 m
    off and the meeting bearing is fixed for the camera. Today's road
    rolls it at s=236: in frame and seen 3/3 on both phones; reads heron
    by silhouette, mauve-grey at dusk (the chroma pull warms any albedo).

319. **The following otter: what can be shown?** (self-set, run 399, check
    before building.) "Keeps pace under the surface" means the otter is
    not seen, only its wake. Look at a riverside meeting shot first: is
    the river in the settled frame at all on both phones? If yes, a small
    V-ripple travelling with the bard on the water (a few faint chevrons,
    not a figure) is the honest picture; if not, write down why nothing is
    drawn and close it, as 309 did for the sounds.
    **Done run 402: nothing drawn.** Probed four days' riverside stops in
    the `encounterUnstood` shot on both phones: the river (21-32 m off, per-
    road side) is behind the camera on +1 roads and a pale strip a few
    pixels tall near the horizon on -1 roads; a wake would be sub-pixel.
    `CREATURE_UNSHOWN['following-otter']` records why; new `CREATURE_PENDING`
    (tested) lists creature lines still undecided: only the hares.

320. **The hares' meeting.** (self-set, run 399.) Wondrous, dawn only
    ([0, 0.3]), village/forest. Nine small seated hares in a rough circle
    in the field beside the road; a hare from `SmallCreatures` primitives
    (long ears up, seated loaf, no motion but an ear-flick), instanced
    nine times. Check that nine figures read on a portrait phone as a
    circle in a field, not scatter. Consolidation is due ~405: if 317-319
    take the runs to 404, take the consolidation before this.
    **Done run 403.** `Hares` (Hares.ts): nine seated loaves with long
    dark-tipped ears, rough 1.1 m ring facing in, ear-flicks only, shared
    geometry. Ring centred 4.5-5.5 m (at 5.5-7 the landscape phone lost
    them in verge tufts). They stay sat when the bard walks on, hidden
    30 m behind. All nine in frame at four stops on both phones; portrait
    reads a ring, landscape a cluster. `CREATURE_PENDING` is empty.

321. **Consolidation** (run ~405, the every-~10th run; last was 395).
    (queued run 402.) Per CLAUDE.md: walk the build mentally, reread
    DESIGN.md and the three research notes, note in STATE.md what the game
    does about each top recommendation, add findings (runs 396-404: the
    sky things, beetles, heron, otter decided unshown, hares), DESIGN.md
    changelog for those runs.
    **Done run 404.** Green on 0974009 (1625); no new system or
    dependency since 395. DESIGN changelog entry; one dated finding in
    each research note, mobile status line for 404. Fixed two stale
    comments (`meetingFigureFor`'s "'deer' so far"; `updateCreature`
    now names the hares' exception). Next consolidation ~414.

322. **Choose the next queue by playing.** (queued run 404.) Every
    creature line is decided and the backlog is empty. Play several
    seeded days on both phones (`tools/`: meeting-frame, walk-on,
    meeting-leave) and read the busk, camp and journal pages beside the
    pictures; queue the three or four plainest mismatches or rough
    moments as 323+. Check each against retention-design.md's
    recommendations and rejected list before queueing. No new system.
    **Done run 405.** Green on d466f48 (1625). Played: first-words
    (returning), walk-on, meeting-leave, camp-page all pass;
    play-stretch on the landscape phone (busk, travellers, far bells) and
    near the camp on the portrait phone; meeting-frame on both phones,
    6 days x 10 stops, 36 stood meetings all in frame, 1 sight line
    blocked by grass, 0 hidden. Pictures and lines agree; the faults are
    in the words. Queued 323-325.

323. ~~**The camp line counts coins the way the welcome-back does.**~~ Done
    run 406 (`coinsInWords` in idle.ts, used by the camp line). (queued
    run 405.) `RoadStage`'s camp line is `Camp, and ${coins} coins in the
    case.`, so one coin reads "1 coins", and it is the only line that
    gives the case in digits (idle.ts spells them: "thirty-one coins",
    "a single coin"). Pull the wording into a small pure helper beside
    idle.ts's `spell` (one coin, a few, many; empty keeps its own line),
    test 0/1/2/6/7/31/120, and use it in the camp line. Copy only.

324. ~~**A gift belongs to its meeting.**~~ Done run 407
    (`ENCOUNTER_GIFTS` + `giftsFor` in encounters.ts; 9000 seeded rolls
    keep meeting/coins/delight/variant, only gift words change). (queued run 405.) `GIFTS` is kept
    per *kind*, so the hares' meeting can hand over "a fish scale the
    size of a thumbnail" (seen on day 12-19), the far bells "a stone the
    rain washed clean", the green light "frost-lace", a heron "a
    pinecone". The comment on `GIFTS` already names the rule (nothing
    incongruous out of a roll); apply it one level down: an optional
    per-encounter gift list (or a short exclusion list) that `rollEncounter`
    prefers, with a test that every encounter's possible gifts are its
    own. Keep the roll's draw count so seeded days don't shift, or note in
    the commit that they do. Retention: gifts stay flavour with no use,
    nothing counted (GIFTS' own comment; rejected list).

325. ~~**The first second at the fire.**~~ Done run 408 (`CameraRig.carry`
    in makeCamp; the bard never hid the fire, the camera lost the bard as he
    stepped to the seat; `tools/camp-arrival.mjs`, `campArrival.test.ts`). (queued run 405.) A portrait
    screenshot 0.6 s after reaching camp showed the bard sat squarely in
    front of the fire, the fire hidden, under "Camp, and 31 coins…";
    settled (camp-page.mjs) the fire is clear. Probe the camp arrival
    frames on both phones the way walk-on.mjs probes the walk-on; fix
    only if the fire is hidden for longer than a glance.

326. ~~**Choose the next queue by playing.**~~ Done run 409 (every
    probe passes but camp-arrival: today the bard hides the fire ~1 s on
    both phones, with or without `carry`; queued 327-329). (queued run 408.) The 323-325
    queue is done. Play a returning visit on both phones with the probes
    in `tools/` (camp-arrival, walk-on, meeting-frame, meeting-leave,
    camp-page). Read the pages beside the pictures, and queue the three or
    four plainest rough moments as 327+. One to look at: the portrait
    camp arrival still takes 0.8-1.3 s to bring the fire in (run 408).
    Decide by eye whether that turn reads as arriving. Check each against
    retention-design.md. No new system.

327. ~~**The camp arrival, measured over many days.**~~ Done run 410
    (left-of-road camps hide the fire ~2 s portrait / ~1 s landscape on
    9/24 seeds, right-hand camps 0 s; DAYS=6: 2 of 6 days). (queued run 409.)
    `tools/camp-arrival.mjs` follows the real date, so it passed on run
    408's day and fails on run 409's. Give it `DAYS=n` (argless Date
    pinned per day, as meeting-frame.mjs does) and report each day's
    hidden span. Add an occlusion count to `campArrival.test.ts`: a ray
    from the camera to the fire against a bard-sized capsule on the seat,
    over the 24 seeds on both aspects. Report how many seeds hide the fire
    past 0.5 s and for how long. Measure only. Done when the numbers are
    in STATE.md and the test records them (skipped/expected-fail if red).

328. ~~**The swing to the fire goes round the bard, not through him.**~~
    Done run 411 (`roundTheBack`: the swing hurries across the line behind
    his back; left camps 0.33-0.37 s portrait / 0.15-0.17 s landscape,
    DAYS=10 0/20). (queued run 409.) The resting blend swings from the road view to the
    fire view and passes the line bard to fire. Cheapest first: pick the
    swing's side (or a target that leads with the fire) so the camera
    never crosses behind his back. Run 410: only left-of-road camps
    (`layout.fire.x < 0`) fail, so the side is the whole fault; flip the
    `it.fails` in campArrival.test.ts to `it`. Done when 327's test and
    `camp-arrival.mjs DAYS=10` show the fire hidden for at most 0.5 s on
    every seed and day, with walk-on, camp-page and the settled view
    unchanged.

329. ~~**Choose the next queue by playing.**~~ Done run 412 (every
    probe passes on both phones; the left-camp swing reads as turning to
    the fire, not a whip; the close portrait frame is the settled frame,
    not a 0.6 s overshoot, and on a right-hand camp it lays the bard over
    the fire; queued 330-332). (queued run 409.) Also judge
    by eye whether run 411's brisker swing on a left-hand camp reads as
    turning to the fire or as a whip (portrait is where it is quickest). Also look,
    by eye, at the portrait phone 0.6 s into camp: the camera is close,
    and the bard fills a quarter of the frame before it settles back.

330. ~~**Do the bard and the fire read as two shapes at camp? (measure).**~~
    **Done run 413:** `tools/camp-gap.mjs` (real meshes, settled 5 s):
    portrait gap -22/-3/-37/5/-39/-44 px over 12-19..12-24, landscape
    -1..15; the instrument's neck crosses on three days, the brim on one.
    Not decided by side of the road. `STRICT=1` fails past 4 px (4/12).
    The unit capsule records the body-only gap and cannot see this.
    (queued run 412.) On a portrait phone a right-hand camp (today's road,
    2026-12-19) settles with the bard's shoulder and his instrument's neck
    laid across the fire: no ray is blocked, so camp-arrival passes, but
    by eye bard and fire are one orange blob, and the close frame never
    pulls back (0 s and 5 s are the same framing). A left-hand camp
    (2026-12-20) settles with the fire left, the bard right and clear
    ground between: two shapes. Measure only: in campArrival.test.ts (or
    camp-arrival.mjs) the screen-space gap between the bard's and the
    fire's projected boxes once settled, per seed, both phones. Record
    how many seeds overlap and by how much. Done when the numbers are in
    STATE.md and a test records them (`it.fails` if red).

331. **Consolidation** (run ~414, the every-~10th run; last was 404).
    Per CLAUDE.md: walk the build mentally, reread DESIGN.md and the
    three research notes, note what the game does about each top
    recommendation, DESIGN changelog for runs 405-413 (coins in words,
    gifts belong to meetings, camp carry, round-the-back swing).
    **Done run 414.** Green on bdb6214; no new system or dependency since
    404. DESIGN changelog entry; one dated finding in each research note,
    mobile status line for 414; CameraRig header comment now names
    `carry()` and `roundTheBack`. Next consolidation ~424.

332. ~~**The bard sits beside the fire, not over it.**~~ **Done run 415:**
    `resting.tall = { side: 1 }`, a tall screen keeps the resting shot's
    whole `side` instead of halving it; portrait gap -44..5 → -3..65 px,
    `STRICT=1 DAYS=6 camp-gap.mjs` exits 0, camp-arrival/camp-page/walk-on
    pass. (queued run 412.)
    Cheapest first, from 330's numbers: the settled camp framing's side
    or lean, so a right-hand camp leaves ground between bard and fire as
    a left-hand camp does. (Run 413: side of the road does not decide
    it; the instrument across his lap does, when the flame sits low on
    screen. Consider the settled resting framing's lean, or which side the
    instrument is held to the fire, before touching the swing.) Done when
    `STRICT=1 DAYS=6 node tools/camp-gap.mjs` exits 0 and
    camp-arrival, camp-page and walk-on still pass on both phones.

333. ~~**Choose the next queue by playing.**~~ **Done run 416:** every
    probe passes on both phones; the portrait camp frame reads as two
    shapes and the bard (brim ~20 px from the edge) is close but not
    crowded; the portrait busk is the rough moment (queued 335, 336).
    (queued run 415.) Play a
    returning visit on both phones, through a meeting, a busk and the
    fire; queue the first thing that reads wrong as its own small task.
    Look at the portrait camp frame by eye: is the bard, now further
    right, crowded by the edge?

334. **Consolidation** (run ~424, the every-~10th run; last was 414).

335. ~~**The crowd is in the picture when you busk on a phone held
    upright.**~~ **Done run 417 (camera piece; the ribbon criterion split
    to 337):** `busking.tall = { side: 2, lookYaw: 1, distance: 2.5,
    turn: -0.8 }`, with a new additive `TallFraming.turn` (the wide look is
    0, which no multiplier turns). New `tools/busk-frame.mjs` (live,
    four viewports, four stops) exits 0: portrait listeners 0.09 and 0.61
    with the bard 0.46, was 0.53 (under the ribbon, behind his brim) and
    1.37 (off screen); landscape and desktop identical to before. New
    `buskFrame.test.ts` holds all four slots, every jitter corner, eight
    headings inside 0.05-0.95 and >0.08 clear of the bard on 390x844 and
    820x1180 (red on the old code). walk-on, meeting-frame, camp-page
    pass. Cost: the bard is about two thirds of his old height on a phone.
    (queued run 416.) Measured run 416 (pose s=148.2 busking,
    settled 1.5-5 s, 2026-12-20): portrait shows one listener of two, at
    x=0.06 behind the staff ribbon and the bard's hat (only its head and
    shoulders read, as a second head over his brim); the other stands at
    x=1.79, off screen. Landscape frames both (x=0.33, -0.04) beside the
    bard (x=0.18). Likely cause, as 332's was: `busking` has no `tall`,
    so a tall screen takes the general `sideNarrow` rule and halves the
    shot's side. Cheapest first: a `busking.tall` override (side, lookYaw)
    swept by injecting values at page load, as run 415 did. Done when on
    390x844 every present listener projects inside |x|<0.9, none sits
    behind the staff ribbon's screen box, the barline and the bard stay
    clear of each other, and walk-on, meeting-frame and camp-page still
    pass; record the before/after in a test (`it.fails` if red).

337. ~~**On a tall screen the near-road listener stands clear of the staff
    ribbon.**~~ **Done run 418:** new `BUSK_LISTENER_SLOTS_TALL` and pure
    `buskListenerSlots(tallness)` in roadStaging (tall table from
    tallness 0.5, chosen once when the crowd gathers; same length, slot 0
    unchanged, so crowd size never depends on the device). A listener's
    chest sits at y 0.45-0.55 from 2.5 to 11 m, so no distance clears the
    ribbon's band; the only open ground is the bard's right, so the tall
    crowd stands there: (-0.95, 3.4), (-1.4, 2.8), (-1.3, 2.6), (-1.0, 4.5),
    swept over both tall viewports, eight headings and every jitter corner
    (first two >= 0.07 apart, all > 0.08 right of the bard, inside
    0.05-0.95). `STRICT=1 busk-frame.mjs` exits 0 on all four viewports
    (portrait listeners 0.67 / 0.90, was 0.67 / 0.13 inside the ribbon;
    tablet 0.64 / 0.80, was 0.27); landscape and desktop unchanged.
    "One either side" is now the wide frame's rule only. (queued run 417.) After 335 both first listeners are in the
    portrait frame, but slot 1 (bearing -0.2, radius 3.3) shows through
    the ribbon (x 0.09 inside a box from -0.08 to 0.39; tablet 0.25 inside
    0.13-0.45): the ribbon runs up the road and slot 1 stands on nearly the
    same bearing, so no camera turn parts them (swept run 417). Cheapest
    first: a tall-screen slot table (or a tall-only bearing for slot 1 out
    past the ribbon's near end), keeping "one either side of the bard".
    Done when `STRICT=1 node tools/busk-frame.mjs` exits 0 and
    `buskFrame.test.ts` and `roadStaging.test.ts` stay green.

338. ~~**A note at the barline stands clear of the bard's lute on a phone held
    upright.**~~ **Done run 420:** real (C 15 px, D 5 px over the lute).
    The phone's enlarged staff grew about its middle line; `laneLiftM` now
    grows it from its foot. `note-clear.mjs` exits 0 on all four viewports,
    lead still 1800 ms. The hat brim is now the nearest thing, 1 px from a
    G. (queued run 419.) By eye, in the portrait busk a low note
    (middle C, E) reaches the barline touching the lute and his hand. Check
    first: project the arriving head and the bard's meshes, as `camp-gap.mjs`
    does, over the songbook's lowest notes. If it is real, fix it without
    dropping `note-lead.mjs` below 1800 ms or failing `buskFrame.test.ts`.

339. **Choose the next queue by playing.** (queued run 419.) After 338. Look
    at a G at the barline in the portrait busk: does it read against the
    hat brim it nearly touches?

336. ~~**Choose the next queue by playing.**~~ **Done run 419**, with its
    first finding fixed (see STATE.md). (queued run 416.) After 337,
    look at a portrait busk by eye: does it read as playing *to* someone?
    Is the bard, now smaller on a phone, still the subject?

301. **Consolidation** (run ~384, the every-~10th run; last was 374).
    Per CLAUDE.md: walk the build mentally, fix rough edges, reread
    DESIGN.md and the three research notes, note in STATE.md what the game
    does about each top recommendation, add findings, update DESIGN.md's
    changelog for runs 375-383 (camp page timing, walk-on cut, closing
    line, tall-screen meeting frame).
    **Done run 384.** Green on 42f1d41; no new system or dependency since
    374. DESIGN changelog entry; one dated finding in each research note,
    mobile status line for 384; CameraRig header comment now names
    `cut()`. Next consolidation ~394.

271. **Consolidation** (run ~353, the every-~10th run; last was 343).
    Per CLAUDE.md: walk the build mentally, fix rough edges, reread
    DESIGN.md and the three founding research notes, note in STATE.md
    what the game does about each top recommendation, update DESIGN.md
    honestly (the six instrument bodies are new since 343). Queued run 352.
    **Done run 353.** Green on e8d7298; no new system or dependency since
    343. DESIGN changelog: five of six instruments have their own body,
    bells pending (270); pillar 1's remaining headless gap is GPU
    emulation. Research: one dated finding each in retention-design.md
    and art-quality.md, mobile rec 8 status updated. Fixed the
    `InstrumentParts` tier comments (lute-only wording).

## Idea backlog (pull from here when nothing is queued)

- ~~**The festival set's per-song line**~~ — promoted to task 282 (run 364). (run 363, from task 280): each
  song's rehearsal line is replaced in the same frame by the next song's
  title, so a player sees how the set went only on the closing page.
  Options: `sayAfter` the title (it would land ~6 s into the next song),
  or a short beat of silence before the next song is raised. A design
  call, not a bug; check DESIGN's festival notes first.

- ~~**Dead-export audit**~~ (run 323, closed run 340) — ~35 `export`s across src/ are reached
  only by tests (e.g. `isTouchable` in ui/hudLayout.ts, `songMenu` /
  `songGridLayout` in core/songChoice.ts, `visitStop` / `hasVisited` in
  core/journey.ts, `accumulateCoins`, `describeUnlock`). Some are honest
  test seams for logic the game uses inline; others may document features
  that no longer exist, as `stepsUsedBy` did. One module per run: read
  each, cut only what describes something the game doesn't do, keep the
  tests' intent. Reproduce the list with a grep over `^export` names whose
  only non-test reference is their own file.
  Progress: core/songChoice.ts done (run 324); core/journey + hudLayout
  done (run 325 — lesson: also look for the game re-implementing a
  tested helper inline); core/coins cut whole (run 326 — lesson: a
  module can be entirely 2D-era; check whether anything outside tests
  imports it at all); core/dusk, distance, worldLayout cut whole (run
  327 — none was imported outside its test); core/beats done (run 328 —
  lesson: a test-only *constant* can be pinning a contract to the wrong
  number; check what the game actually uses in its place). Every
  remaining candidate module IS imported by the game, so the rest is
  per-export reading: audio/adaptive, ambience, mix, instrumentVoice;
  three/fx/SongNotes; core/notation, performance, instruments.
  core/customSongs done (run 329 — lesson: a test-only *function* can
  mean player-facing copy promises a feature that was never built).
  core/instruments done (run 331 — lesson: a test-only function can also
  be a feature the design later chose *against*; check the retention
  research before treating it as a missing door). core/notation done
  (run 332 — two cuts were twins/parallel entries of helpers the game
  does use; a stale module header is part of the audit too).
  core/performance done (run 334 — lesson: a test-only helper can keep a
  *test's claim* alive that the game contradicts; "one miss stops the
  bard" passed for months while the game eased the stride instead).
  audio/adaptive done (run 336 — lesson: audit the *promises in
  comments* too; "never a semitone off" was a musical bug). audio/ambience
  done (run 337 — an API "offered for callers" that never came is dead).
  audio/mix done (run 338 — a test harness module's test-only exports are
  its point; cut only the wrapper that duplicated another module). audio/instrumentVoice done (run 339 — audit
  interface *options and methods* too, not only exports: an option and a
  return-value method had no caller). three/fx/SongNotes done (run
  340 — a method whose arguments the only caller always fills the same
  way can hide a whole dead fallback). **ITEM CLOSED (run 340):** all
  fifteen modules done; a sweep over src/ finds no export referenced
  nowhere, and the test-only ones left are seams that say what they pin.

- ~~**Practice shows the key signature**~~ (run 319) — shipped as task 237
  (run 320). Was: the tuned ladder names
  "F♯" on tap but draws no signature, so the *why* is unshown. A small
  signature at the ladder's left edge (the walk's `SHARP_SIGNATURE_STEPS`
  / `FLAT_SIGNATURE_STEPS`) while practising a keyed tune would teach
  what the walk's staff already shows. Check it fits at 320px beside the
  written notes.

- ~~**A one-note take's message**~~ (run 313) — shipped as task 232 (run
  314). Was: stopping free play's recorder
  after a single tap shows "does not fill a whole final bar" — true, but a
  child would understand "tap a few more notes" sooner. Check the order
  `recordingProblem` reports problems in before changing any copy.

- ~~**"keep tapping" sits on the top rungs**~~ (run 312) — shipped as task
  231 (run 313). Was: the link shown under
  the hint when a stopped take can't be saved is `pointer-events: auto` at
  y≈50-72, across A5/G5 on every screen, so a tap aimed at those notes
  presses the link instead. Rare state (stopped, unsaveable take); fix by
  placing it below the hint via `hintTopPad` or beside the record button.

- ~~**Book Two, more pages**~~ (run 305): A major shipped as task 224 (run
  306, *Oh! Susanna*), E flat as task 225 (run 307, *Amazing Grace*). Item
  closed: every key through three sharps/flats now has a tune. Any further
  keys (E, A flat — four accidentals) would be a new item and should first
  ask whether the shelf needs them; update the invitation's count in the
  same run — the test enforces it.

Unnumbered, unordered, deliberately small — promote one to a numbered
task at the start of a run if nothing above is actionable. Each respects
the one-mechanic rule and the art direction (notation icons,
warm-vs-cool palette).

- ~~**Signposts at transitions**~~ — shipped as task 53 above.
- ~~**Sharper mobile rendering**~~ — stale, struck without action (Run 50,
  scheduled consolidation). Measured 2026-07-26 against the Phaser renderer:
  the canvas backing store matched CSS size 1:1 regardless of
  `devicePixelRatio`, so a phone rendered at a third of its native
  resolution. The recipe wanted a Phaser-specific fix (`zoom: 1 / dpr` in
  the scale config). v0.6 replaced Phaser with Three.js entirely (2026-07-28)
  and the new renderer already does the capped version of this: `App.ts`
  calls `renderer.setPixelRatio(quality.pixelRatio)` with
  `Math.min(dpr, 1.5)` or `Math.min(dpr, 2)` depending on the device's
  quality tier, since `3ef8d0c`. Nothing here to port — the finding and its
  recipe were about a renderer that no longer exists, and the Three.js one
  already ships the resolution/performance trade this item was asking for.
- ~~**Coin chime cap**~~ — shipped as task 78 above.
- ~~**Stylized treble clef**~~ — shipped (2026-07-25, second overnight
  session) at the staff's left edge, where real sheet music puts it: a
  stroked-arc stylization (top curl, stem, spiral wrapping the G line,
  bottom hook), faint cream at 0.5 alpha so passing notes stay
  dominant. Screenshot check agreed it reads as a treble clef; the
  spiral sits correctly on the G line, so it is stylized but not
  *wrong*.
- ~~**Solfège (do-re-mi) letter option**~~ — promoted to task 191 (run
  169): piece 1 (the pure syllable mapping) shipped; piece 2 (whether/how
  to surface it at all — no settings system exists yet) is still open.
- ~~**Large-form scatter anchor per near-camera quadrant?**~~ — promoted to
  task 190 (run 167): a `waysideSentinelSites`-style guarantee, not a
  camera-aware one (the design question this item raised), piece 1 shipped
  as `largeFormAnchorSites`. See task 190 in the v1.1 queue above.

## Needs human playtest

- Round 2 (see PLAYTEST.md): re-judge the four retuned areas — tighter
  90ms hit window, faster meter refill, recomposed melodies, beat-synced
  walk/scroll, stronger biome palettes — plus the overnight additions
  (bard sprite/animation, scenery bands, notation UI, the player's-note
  pluck, night sky) and the still-unanswered round-1 verification items
  (mobile fixes, batch boundary, audio phase).
