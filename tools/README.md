# tools — headless verification

Scripts that let a run **check its own work** instead of deferring
everything visual to a human. They drive a real browser against the
production build, so they exercise the same code a player would.

They are deliberately *not* wired into `package.json`: Playwright is a
heavy dependency and the game itself must stay dependency-free (CLAUDE.md).
Install it ad hoc, outside the project, and run the scripts directly.

**A note on history**: this directory carried 24 scripts through the 2D
Phaser build of the game. v0.6 (STATE.md) rebuilt the presentation in
Three.js — a different renderer, different scene graph, different global
handle (`window.bard` instead of Phaser's `window.game`) — and every one of
those 24 scripts drove `window.game.scene.scenes[0]`, which no longer
exists. They were deleted rather than kept as dead weight; look at git
history before this cleanup if you want to see how a 2D check was written,
several of the *lessons* in those old checks (frame-rate-independent
assertions, sampling from the trigger frame, treating a failing check as a
claim about the check first) still apply to whatever gets written here next.

**Stills and live frames** (run 421): `app.renderFrame(scene, camera)` draws a
still that uses no earlier frame, so hide/re-render/read-back works as it always
did. The game's own loop accumulates over time; below about 10 fps (software GL)
moving edges in a live screenshot look rougher than they do at 60.

## Setup

```bash
npm run build && npm run preview &        # serves http://localhost:4173
cd "$(mktemp -d)" && npm init -y && npm i playwright && npx playwright install chromium   # anywhere but the repo
```

(Skip `playwright install chromium` if a browser is already reachable via
`PLAYWRIGHT_BROWSERS_PATH` — true in this environment, where one is
pre-installed. Use the Playwright that came with it,
`export PLAYWRIGHT_PATH=$(npm root -g)/playwright`; another version fails
every check on a browser-build mismatch that looks like a real regression.)

Then point `PLAYWRIGHT_PATH` at that install and run the scripts **in
place**, from the repo:

```bash
export PLAYWRIGHT_PATH=/path/to/that/dir/node_modules/playwright
node tools/verify-all.mjs
node tools/postcard.mjs
```

Running them in place matters more than it looks. The old instructions had
you copy the scripts next to Playwright and run the copies — and a past
session twice ran a **stale copy** of a script it had just edited, once
letting a crashed run "prove" that nothing had changed by comparing against
its own leftover output. Running the file you actually edited removes that
whole class of mistake.

Artefacts (screenshots, postcards) are written to the working directory and
are gitignored.

None of the scripts hardcode a browser path — `chromium.launch()` is called
with no `executablePath`, so Playwright resolves its own binary the normal
way (via `PLAYWRIGHT_BROWSERS_PATH` if set, as it is in this environment; via
its own install cache otherwise). That's what makes them portable to CI or
any other machine without editing a path first.

## `browser.mjs`

Not a check — the shared browser-launch helper every script below imports
(`launch()`, `BASE_URL`, the SwiftShader WebGL flags headless Chromium needs
to get a real GL context at all rather than passing vacuously against a
blank canvas).

## `verify-all.mjs`

Runs the automated pass/fail suite and prints one summary. **Start here.**

```bash
node tools/verify-all.mjs
```

Two checks (`shader-check`, `frame-quality`) — see the note on history above
for why this list is short. New automated checks against the Three.js game
belong here as they're written. `node tools/verify-all.mjs quick` skips the
ones marked slow.

## `shaders-compile.mjs`

The one check here that a pull request must pass (`ci.yml`). Opens the built game at
360x740 at each picture quality, goes to the road, a busk, the fire and the festival, and
fails on any shader that does not compile, on a picture of one flat colour, and on a shader
in `src/` that none of those places used. 30 s. `ONLY=low` for one quality.

## `shader-check.mjs [outPrefix]`

Boots the render foundation in a real browser and fails on any shader that
does not compile or any frame that does not draw — the one class of bug
unit tests structurally cannot catch, since a GLSL typo type-checks
perfectly and only shows up as a black screen. Also renders whatever
`window.bard.stage` currently is (`RoadStage` — the game has no `SmokeStage`
any more, see this script's own header comment) at four times of day and
reports the average pixel colour of each, a cheap objective check that the
time-of-day palette actually moves the world's light rather than just the
sky dome.

Pass an `outPrefix` to rename the four per-sample screenshots it always
writes (default `shader-check`, giving `shader-check-<label>.png`).

Prints `PASS` / `FAIL` and exits non-zero on failure.

## `frame-quality.mjs [only]`

Turns the three complaints every art critique of this game has returned into
numbers, sampled from the real renderer at seven fixed poses (morning, noon,
a village-biome noon, golden hour, and night, plus both phone aspect
ratios):

- **valueStops** — the frame's usable value range, as log2 of the ratio
  between the 90th and 10th percentile of *linear* luminance. Under about a
  stop there is nothing to compose with and the frame reads as one grey mass
  when you squint, which is what "flat" means.
- **hueSpread** — saturation-weighted circular spread of hue, 0..1. Near zero
  means every pixel that carries colour carries the *same* colour.
- **modalShare** — the largest fraction of the frame inside one coarse colour
  bucket, i.e. how much of it is a single uninterrupted area.
- **landP90** (task 125) — the 90th percentile of *linear* luminance among
  land pixels only, sky excluded (same masking technique as
  `land-histogram.mjs`, calibrated live — see that section below). Floored
  on the plain daylight poses (morning, noon, noon-village, both phone
  aspect ratios); golden and night are deliberately excluded, same reasoning
  as `hueSpread`'s exclusion in reverse — their land is dim by authored
  design (low sun, campfire pool), not by the "flat midday" fault this metric
  exists to catch.

Prints a table and `PASS`/`FAIL`. The thresholds are **floors set well under
what the game currently measures**, so this reports a regression rather than
litigating taste — `postcard.mjs` is still the tool for judging whether a
frame is any good.

Three things this check learned the hard way, both worth knowing before you
trust a number out of it:

**`hueSpread` is not "higher is better".** A global floor failed exactly two
frames — golden hour and the golden-hour busk — which are the two frames
every critique has named as the best in the set. A low sun washing a whole
landscape in one warm hue is not a fault; it is what golden hour is. The
floor is therefore per-pose and only the plain daylight frames carry one.

**`valueStops`/`p10`/`p90` are a whole-frame measure.** A blue sky over a
green field over a brown road scores as varied even when the land, which is
most of what the player looks at, is one hue or one narrow value band. Noon
measures 0.28 hueSpread while still reading green-on-green underfoot, and a
wave that darkens the near ground while brightening nothing else can still
pass the stops floor as long as the whole-frame range widened at all — the
gap `landP90` closes.

**Masking the sky costs two extra renders + readbacks per pose** (one to
calibrate the sentinel, one to measure land-only), on top of the original
whole-frame pass — already marked `slow: true` in `verify-all.mjs` (see
below), now a bit more so.

## `land-histogram.mjs [only]`

Built for task 122: every whole-frame pixel-stats tool (`frame-quality.mjs`,
`shader-check.mjs`) answers "did the frame get lighter", not "did the LAND get
lighter" — on every pose here the sky is 40-90% of the frame, so a whole-frame
statistic moves when the sky moves and can hide (or fake) a change in the
ground underfoot. This tool hides the sky dome (`scene.traverse`'s object
named `'sky'`), paints the renderer's clear colour a sentinel value, and reads
back which pixels are that sentinel (background) versus real geometry
(land, the bard, trees) — see the sentinel-bug section above for how the
sentinel is now calibrated live rather than assumed, after task 168's
finishing pass silently broke the original hardcoded-magenta version.

Runs three pinned poses — `02-morning`, `03-noon`, `04-golden-vista` — and
prints a land-only value histogram (p10/p50/p90 and the mid-band share) for
each. Pass a pose name as `only` (`process.argv[2]`) to run a single pose
instead of all three, the same convention as `frame-quality.mjs`/
`postcard.mjs`/`figground.mjs`/`fog-hue-band.mjs`/`far-band-objects.mjs`.

This is an instrument, not a gate — it always exits 0. Its sentinel-masking
technique is what `frame-quality.mjs`'s `landP90` gate (task 125) and
`fog-hue-band.mjs`/`ground-cover-probe.mjs` later reused once the numbers
here proved the approach trustworthy.

## `postcard.mjs [outDir] [only]`

Not a pass/fail check — a visual-QA tool. A critic (human or agent)
reviewing the art direction cannot play the game, so the game has to be
able to *pose* for it: drive to a known point on the road, set a known time
of day, set a phase, settle, shoot. Every shot is deterministic (the road
comes from a fixed seed and the clock is driven, not observed), so two runs
differ only where the rendering actually changed.

Shots are written as individual PNGs to `outDir` (default `postcards/`) so
a critic can open them at full size — a contact sheet is deliberately not
produced, since judging a painterly look from thumbnails is how you ship
something that falls apart at 1x. Pass a shot name as `only` to bake a
single frame instead of the whole set.

## `staging-probe.mjs`

Not a pass/fail check — the instrument the busk and encounter *staging*
numbers were measured with. Poses `05-golden-busk` and `06-dusk-encounter`
and, for every figure the stage has put on the ground, reports three things
the postcards can only hint at:

- **sink** — the figure's own y against the drawn terrain ribbon's triangles,
  interpolated barycentrically at its exact x and z. This is the only honest
  answer to "is that person standing in the ground": `roadSurfaceHeight` is
  what *placed* them, so asking it again would agree with itself.
- **screen position** — feet, chest and head projected through the live
  camera, as fractions of the frame.
- **the staff ribbon's screen box** — measured from the notation's own
  vertices, so "that listener has a stave drawn across her face" becomes a
  pair of numbers.

`BARD_SWEEP=1` additionally sweeps a grid of bearings and radii around the
bard and reports where each would land, which is how the slot table in
`src/three/roadStaging.ts` was chosen. Its screen constants — the ribbon's
box, the bard's own column — are pinned in `roadStaging.test.ts`; re-run this
if the notation or a framing moves.

## `scatter-probe.mjs`

Not a pass/fail check — a census of the ordinary scatter (grass, fern,
flower, reed, bankreed, bankgrass, shrub, log, rock, roadgrass, roadstone;
never trees, which have their own `waysideSentinelSites` balance
guarantee). Where `staging-probe.mjs` answers "is this figure where it
should be", this answers "what is actually inside this frame" for the
much larger, much more random population of background dressing — the
question STATE.md's run-134 handoff left open when a vista shot's
lower-left quadrant read as visually empty and the camera rig and the
tree system were both cleared by measurement.

Poses the exact pinned vista shots plus a sweep of unpinned points along
the same `vista` mood, walks the live scene for every scatter
`InstancedMesh`, projects each instance through the live camera (same
`v.project(camera)` staging-probe.mjs uses), and buckets what actually
lands inside the frame by screen quadrant — with a further breakdown by
kind, since a quadrant full of thin grass and a quadrant full of nothing
read very differently on screen but can both show up as "low count" if
mass isn't distinguished from headcount. Prints a table; always exits 0.

## `ground-cover-probe.mjs`

Not a pass/fail check — the instrument STATE.md's run-138 handoff sized to
settle task 149's last open sliver: is the faint wavy/streaky texture across
the dark meadow in `07-night-campfire` crops real grass/fern *colour*
banding, or another false positive like the tree/particle run 138 already
caught? Extends `scatter-probe.mjs`'s instance-projection method (world
matrix → camera projection → screen-space filtering) with actual rendered-
pixel sampling, the way `land-histogram.mjs`/`frame-quality.mjs` sample —
through `app.renderFrame(scene, camera)` (task 168's finishing/LUT
composite), not a bare `renderer.render()`, which is the exact pre-finishing-
buffer bug run 138 found in the older tools. **Run 141 fixed that
discrepancy everywhere else it lived**: `postcard.mjs`, `frame-quality.mjs`,
`land-histogram.mjs`, `figground.mjs`, `figground-partition.mjs`,
`shader-check.mjs` and `shadowcast.mjs` all now render through
`app.renderFrame()` too, so every pixel-reading tool in this directory
samples the same finished/graded buffer a player actually sees.

Narrowed strictly to `grass`/`fern` InstancedMesh instances (never
roadgrass/roadstone/flower/reed/bankreed/bankgrass/shrub/log/rock —
scatter, but a different vocabulary question from task 149's "ground
cover"). For every instance that projects on screen, averages a 3×3 pixel
patch at its projected position and reports luma statistics (mean, stdev,
CV, percentiles) split into a firelit near band and a "dark meadow" far
band (`>= 20m` from camera), plus a variance-decomposition "banding" check
in both screen-x and depth — what share of the dark meadow's luma spread is
explained by an instance's *position* in frame rather than its own random
per-instance colour. A real spatial streak inflates that share; ordinary
per-instance noise does not.

**Run 139's finding, worth knowing before trusting a `07-night-campfire`
screenshot again**: `postcard.mjs`'s pinned resting pose (`s: 1400`) does
not match where `RoadStage.makeCamp` actually builds the camp
(`road.stops[stops.length - 1]`, ignoring the pose's own `s`) — on the day
measured the real last stop sat at `s: 1790`, 390 m past the grass/fern LOD
window that follows `journey.s`. The pinned pose therefore measures **zero**
grass/fern instances anywhere on screen — confirmed both by this tool and by
eye in the postcard itself — so whatever texture a human sees in that exact
image cannot be ground-cover colour. A second pose, built at runtime by
querying `road.stops` for the real last stop, reproduces what a resting
frame actually looks like (matching real play, where `arrivedAt` only fires
`resting` once `journey.s` is already within 4 m of the stop): grass/fern
*is* present there, with an elevated-but-explicable CV (~0.5, vs. ~0.32 on
a daylight baseline — expected from the low absolute luma and a single
falloff point light rather than a diffuse sun) and a LOW banding share
(7-13%, comparable to or below the uncomplained-about daylight baseline's
own 16%/2%) — no evidence of real spatial streaking beyond ordinary
per-instance variation. See ROADMAP task 149 and STATE.md's run-139 handoff
for the full account and the caveat about small far-band bucket counts.
Each pose gets its own fresh page (a resting pose's camp state was found to
leak into a later pose sharing one page — see the file's own comment).

## `figground.mjs [only]` / `figground-partition.mjs`

ROADMAP task 179's instrument (built 2026-08-01): silhouette-diff the bard
by rendering with and without his group visible (`stage.bard.group.visible`
toggled, same page, same pose — the diff mask, not a guess), then measure
figure-vs-surround L* (CIE lightness) in a lower ("knees-down") and upper
band plus the full silhouette, at seven pinned poses spanning the daylight
hours. `figground-partition.mjs` extends this with an albedo-flood step
(paint the bard's own materials white and re-render) to separate his own
pixels from his cast shadow — needed once the panel's "figure vanishes"
complaint turned out to be shadow-vs-road contrast in some frames, not
figure-vs-road at all (see ROADMAP task 179's measurement-phase done-note).
Pass a pose name as `only` to run `figground.mjs` against a single pinned
pose instead of all seven; `figground-partition.mjs` has no such filter
and always runs the full set.

**Run 174 addition**: mean hue/saturation (ordinary HSL over the same
figure/surround pixel sets `dL` already uses) alongside the existing L*
columns, plus a `behindL` column (the lower band's surround luma with the
bard hidden — "what does the road actually read as here"). Built to test
task 179's own original hint — "measure what 03/10 already do right,
likely the lit road behind the figure" — quantitatively instead of by eye,
after this residual sat untouched since 2026-08-01 and re-measuring showed
one pose (04-golden-vista) had gotten worse. It held up: every pose passing
the figure/ground floor has a bright road behind the bard's legs
(`behindL` in the high 40s-60s), every failing pose has a dim one (high
teens to low 30s). See ROADMAP task 179's 2026-09-12 done-note for why that
confirmed mechanism still doesn't hand this task a safe lever (the color
script's CARRYING-hours rule and a same-`sunHeight` collision with the
passing poses both block the obvious next move) and why it moved to
STATE.md's Blocked on human instead of staying an open engineering item.
Approximate on purpose: a mean-of-channel hue over a whole band is a
diagnostic, not a colorimetric claim — good enough to find a clean gap
between two clusters, not precise enough to tune a shader constant from.

## `shadowcast.mjs [outDir]`

ROADMAP task 183's instrument (built run ~150): three wave-7 lenses named
long dark streaks crossing road and grass "with no visible caster" on
frames 01/03/09, reading them as render banding. Suspicion-list discipline
says the symptom is real and the attribution probably isn't — this answers
three questions with numbers before anyone touches a lever, on three
pinned poses (`01-dawn-road`, `03-noon-forest`, `09-phone-landscape`):

- **who casts each streak** — freeze the frame (`app.stop()`), re-render
  with the sun's shadows off entirely, then again with each caster family
  (trees / shrubs / logs / rocks / the bard / everything else, bucketed by
  object name/ancestry) individually silenced, and diff pixels against the
  base capture. A pixel that only lightens when one family stops casting
  belongs to that family.
- **what it looks like** — value drop, saturation and hue shift between
  the shadowed and sun-off renders, computed only on the pixels the
  sun-off diff itself flagged as shadow.
- **how soft it is** — the share of shadowed pixels sitting in the
  25-75%-of-full-depth penumbra band vs. the deep (>75%) core; a
  hard-edged cast is bimodal, a soft one carries a wide penumbra.

Every capture re-renders the same frozen state through `app.renderFrame()`
(task 168's finishing/LUT composite — see the `land-histogram.mjs`
discrepancy note below for why a bare `renderer.render()` would silently
read the wrong buffer), so the diffs contain rendering changes only, never
wind/particle/camera drift between captures. Pass an `outDir` to also save
a frozen screenshot of each pose's sun-off state. Prints one JSON block per
pose (caster families found, shadow-pixel share of the frame, per-family
ownership counts, the photometrics and softness numbers above); always
exits 0 — this is a measurement tool, not a pass/fail gate. `skylight-sat.mjs`
below reuses its sun-off diff as the shadow mask for a related question
(non-cast, sky-lit saturation) rather than re-deriving one.

## `skylight-sat.mjs [outDir]`

ROADMAP task 194's instrument (built run 183): does a non-cast,
form-shaded terrain face (a slope turned away from the sun, lit only by
the sky) actually lose saturation the way `docs/color-script.md`'s noon
section suspects — the `skyLight` term (`painterly.ts:1604`), not the
cast-shadow one `shadowcast.mjs` already measures and task 166 already
fixed. Swaps every `terrain-<index>` mesh (only terrain — trees/shrubs/
rocks/logs are instanced and this tool's debug material doesn't apply
`instanceMatrix`) for a tiny debug shader outputting
`dot(worldNormal, sunDirection)` as grayscale, reads it back, and
compares HSV saturation between painterly.ts's own band1/band3 luma
edges (0.46 shaded / 0.86 lit) on the pixels the shadow mask (the same
sun-off diff `shadowcast.mjs` uses) says are genuinely non-cast. Pass an
`outDir` to also save a frozen screenshot of each pose's state.

**The pitfall worth knowing before writing another debug-shader probe**:
the debug passes must call `renderer.render()` directly, not
`App.renderFrame()`. A constant 0.5 gray written straight to
`gl_FragColor` came back as 0.80 through the full pipeline — the
finishing composite's ACES tonemap + 3D LUT grades the *whole* render
target, debug shader output included, and `material.toneMapped = false`
does not stop it (that flag only suppresses a material's own tonemapping
shader chunk, irrelevant to a post-process that runs after the material
already wrote its color). Bypassing `finishing` with a direct
`renderer.render(scene, camera)` call round-trips a written constant
exactly (0/0.25/0.5/0.75/1.0 → 0/64/128/191/255) — confirmed live while
building this tool. `base`/`noShadow` (the shadow mask and the actual
saturation values) still want the full pipeline; only the two debug
passes bypass it.

Run against the three pinned poses shadowcast.mjs uses: the strict
lit/shade buckets came back empty or tiny at all three (in-frame terrain
rarely sits past *either* band edge — noon especially, where the camera
mostly frames sun-facing ground, not a face turned away). `litGradient`
(five even luma bins across the full range) reports the shape anyway, and
it's consistent across all three poses and worth acting on: saturation
rises monotonically with how directly a face turns toward the sun (dawn
0.227 → 0.365 → 0.528; golden 0.384 → 0.67 → 0.734; noon's populated bins
0.478 → 0.555) — the suspicion holds, `skyLight`'s ambient does read
less saturated on a face it alone is lighting. Treat the strict `lit`
bucket's own mean with caution when its `n` is small (noon's was 60 out
of ~800k terrain pixels, likely edge/highlight noise, well below the
gradient's own top-bin mean from a much larger sample) — the gradient's
bins are the trustworthy read, the two-bucket numbers are a bonus when
they happen to have enough pixels behind them.

## `land-histogram.mjs`'s sentinel bug (found run 142, building `fog-hue-band.mjs`)

`land-histogram.mjs` masks the sky by hiding the sky dome and painting the
clear colour pure magenta (0xff00ff), then classifying any pixel within a
tolerance of that literal value as background. That assumption predates task
168's finishing pass (the offscreen half-float render + ACES tonemap + a
code-generated 3D LUT, the last thing that happens to a frame before a
player — or this tool — sees it): the grade moves pure magenta clear to
roughly **(253, 40, 240)**, a 40-level green shift that blew every tolerance
this file ever used. The result: `isSentinel` matched almost nothing, and
every run of this tool since task 168 shipped measured LAND and SKY pixels
together — silently, because nobody had looked hard at its own `landShare`
column, which read **~100%** on poses that are visibly half sky. Same root
family as run 138/141's `renderer.render()` vs `renderFrame()` bug: a
pixel-reading tool built one assumption behind a pipeline change.

Fixed by calibrating live instead of hardcoding a target: hide the whole
scene (not just the sky), render once, read back the one colour left — that
*is* the sentinel, whatever the current grade makes of pure magenta — then
proceed as before. Deterministic for a fixed clear colour and grade, so one
extra render pays for the whole measurement. Re-measured land-only stats
changed materially (e.g. `03-noon`'s land p50 158→174, landShare 100%→78%),
so anything anyone concluded from this tool's land-only numbers between task
168 (run 95) and this fix should be treated as measuring the whole frame, sky
included, not the land alone. Pass a pose name as `only` (`process.argv[2]`)
to run against a single pinned pose instead of the whole set, the same
convention as `frame-quality.mjs`/`postcard.mjs`/`far-band-objects.mjs`/
`figground.mjs`/`fog-hue-band.mjs`.

## `fog-hue-band.mjs [only]`

Built to size ROADMAP/STATE's long-standing "hue-free distance wall"
pointer (STATE.md's run-131 handoff: wave 19's colour lens named "distance
fade resolves to a single hue-free wall" across 10 of 13 frames, a fault
family independent of the FOG_CHROMA/FOG_HUE_LEAD fix `painterly.ts` already
carries for the plainer "distance goes grey" complaint — see the file's own
long comment on those two constants). No existing tool separates near from
far *hue*, only near from far *value* (`land-histogram.mjs`) or whole-frame
hue (`frame-quality.mjs`'s `hueSpread`, which a blue-sky-over-green-field
frame can pass while the land alone reads as one hue underfoot).

Same land-only masking as `land-histogram.mjs` (calibrated sentinel, same
bug independently hit and fixed while building this), then splits land
pixels into near/mid/far bands by their position within the land pixels' own
row extent (GL readback convention: row 0 is the bottom/near, the top row is
whatever's furthest away that's still on screen) — not the viewport's full
height, since the horizon sits wherever the camera's pitch and the terrain's
silhouette put it. Runs `frame-quality.mjs`'s own saturation×value-weighted
circular hue-spread formula separately per band, plus the mean hue angle and
mean saturation, against five poses (`02-morning`, `03-noon`,
`04-golden-vista`, `11-morning-vista`, `10-tablet-afternoon` — the last two
added run 143, see below) and reports each pose's `sunHeight` and
`landKeyAmount` (`landKey.ts`'s own pull-amount formula, duplicated into the
page-evaluated function since it can't import the module). Pass a pose name
as `only` to run against a single one of these five poses instead of the
whole set.

**First real reading (run 142, post-fix), and it does NOT cleanly confirm
the "everything converges on the fog's hue" hypothesis**: `04-golden-vista`
is the one pose where the far band's hue (28°) sits close to the live fog
hue (20°) with *higher* saturation than nearer bands — but golden hour is a
CARRYING hour by the colour script's own ruling (`docs/color-script.md`),
off-limits to tune regardless. The two enacting hours read differently:
`02-morning`'s far-band hue spread (0.458) is *higher* than its near band
(0.276), and `03-noon`'s far band (0.331) dwarfs its near band (0.038) —
distance is adding hue variety, not collapsing it, while far-band mean
saturation is only modestly lower than near (0.399 vs 0.408/0.51). That
reads as a milkier, less confident distance rather than a literal
one-hue wall, which is a different lever (or no lever at all) from what the
wave-19 wording suggested. Not chased further this run — the metric here is
new and unvalidated against an actual blind panel (wave 20 is
network-blocked this session; see STATE.md's Blocked on human section), so
pulling FOG_HUE_LEAD/FOG_CHROMA/the fogAmount cap on this single reading
alone would be exactly the "blind tune" ROADMAP's own discipline warns
against. Whoever picks this up next: re-read this section's numbers, decide
whether they still support the "hue-free wall" framing at all, and treat a
panel confirmation (once the reference-image network block clears) as the
real judge, not this instrument alone.

**Piece 2 (run 143): widened to 5 poses, and the pattern sharpened into a
falsifiable hypothesis.** `11-morning-vista` and `10-tablet-afternoon` (both
reused from `postcard.mjs`'s vetted set) were chosen to separate "is this
about the hour" from "is this about `landKey.ts`'s pull": `11-morning-vista`
has sun height 0.267, below `LAND_KEY_RISE_START` (0.3) — a second zero-pull
pose, different biome/vista than golden — and `10-tablet-afternoon` has sun
height 0.445, a partial-pull regime on the *falling* side of the sun's arc
that nothing here had tested. Result (`landKeyAmount` → far hueSpread minus
near hueSpread): `04-golden-vista` 0 → −0.063, `11-morning-vista` 0 → −0.060,
`02-morning` 0.034 → +0.182, `10-tablet-afternoon` 0.217 → +0.193, `03-noon`
0.35 → +0.297. Every zero-`landKeyAmount` pose has far ≤ near; every nonzero
one has far well above near — including the afternoon pose, whose sun is
*lower* than noon's but whose pull amount and spread-rise both land close to
noon's, which "enacting vs carrying hour" alone doesn't predict.

Likely mechanism, proposed but **not yet measured**: `landKey.ts` only
rotates chroma within 90° of the biome key, leaving anything outside that
cone untouched by construction. That can turn one loose hue cluster into two
tighter ones (most pixels pulled toward the key, a dissenter left alone),
and the circular hueSpread formula scores overall variance, not modality —
so two tight clusters can read as *more* spread than one loose one, not
less. Confirming this means comparing the same poses with the land-key pass
forced to 0 (an in-page override, no shader edit) and checking whether the
far/near gap collapses — that's the next piece, not this one. Still not
worth a shader change yet: the panel/wave-20 validation this section already
asked for is still network-blocked.

**Piece 3 (run 144): the toggle test, and it refutes piece 2's mechanism.**
`measureFogHueBands` now accepts an optional `forcedLandKeyAmount`, applied
by writing `app.globals.uLandKeyAmount.value` directly for one render and
restoring it afterward — no shader edit, since every material already
shares that one uniform object (`painterly.ts`'s `bindGlobals`). Run
automatically against the three nonzero-pull poses right after their
natural reading, on the same page. Piece 2's mechanism predicted the
far/near gap should **collapse** toward the zero-pull controls' negative
gaps when the key is forced off; instead it grows on every pose:
`02-morning` 0.243 → 0.301, `03-noon` 0.294 → 0.298 (flat), `10-tablet-
afternoon` 0.194 → 0.464 (more than doubles). The near band barely moves
either way; the far band jumps up substantially every time the key is
turned off (afternoon's far hueSpread 0.215 → 0.489) — the opposite of
"the key manufactures far-band spread". If anything the key mildly damps
far-band spread, just less than it damps the near band. Piece 2's
mechanism is falsified: the landKeyAmount correlation was real but not
causal. What actually drives the far-band spread rise on enacting hours is
still open — camera distance to the horizon, the object mix in the far row
band, or the fog uniforms are the next candidates, not the land key.

**Piece 4 (run 164): the camera-mood lead, refuted, plus a methodology
finding.** Every pose piece 1-3 called "risen" was shot in the `walking`
camera mood; both "flat" ones (`04-golden-vista`, `11-morning-vista`) were
`vista` — a confound nobody had controlled for, visible once you look at
`CameraRig`'s own `FRAMINGS` (vista pulls back to 7.5 m/3.5 m, horizon at
0.25 of frame; walking sits at 4.0 m/1.85 m, horizon at 0.32). `RoadStage
.pose`'s `mood` option sets `CameraRig`'s mood independently of `phase`, so
`measureFogHueBands` is now called a second time per pose, on the same
page, same `s`/`dayFraction`/world, camera forced to `ALT_MOOD`'s entry
(the mood it was NOT naturally shot in) — printed per-pose and in a
same-scene "gap by mood" summary table. Mood is not inert (`03-noon`
0.02→-0.153, `10-tablet-afternoon` 0.242→-0.184, both flip sign) but does
not drive the pattern: `04-golden-vista` stays deeply negative in both
moods (-0.555 natural / -0.834 forced-walking) and `11-morning-vista` stays
strongly positive in both (0.675 natural / 0.822 forced-vista) — forcing a
"flat" pose's camera into the "risen" mood does not make it rise. Object
mix at the far row band is the one candidate left from piece 3's list.

A second, arguably bigger finding surfaced confirming this: `road.ts`
builds the entire road from `dailySeed()`/`dayKey()` (`src/core/rng.ts`), a
real-calendar-date seed, so the *same* `s`/`dayFraction` coordinates are a
*different generated world* on a different real day. `11-morning-vista`
read -0.060 on 2026-09-02 (piece 2) and +0.675 on 2026-09-09 (this piece)
— not a game regression, a different road under the same pose numbers,
consistent with an ad-hoc screenshot (not committed) showing a heavily
hazed background treeline at the top of the land pixels on today's road.
**Every absolute gap number this file has ever printed is only comparable
within the run that produced it.** A future piece may reuse
`forcedLandKeyAmount`- or `ALT_MOOD`-style same-session deltas freely
(every piece so far already has, piece 4 included), but must not read this
section's or ROADMAP's older absolute numbers as ground truth for what
today's build would print.

## `far-band-objects.mjs [only]`

Task 189 piece 5 (run 166): tests the one lead piece 3 left untried —
"object mix at the far row band" — by ablation rather than inference, the
same house method piece 3 used on the land key. Reuses `fog-hue-band.mjs`'s
own far-band hueSpread measurement (same sentinel-masking, same near/mid/far
row split) but adds a same-session `.visible` toggle per whole object
category before each render, restored after: `scatter` (`scatter-probe.mjs`'s
own regex — grass/fern/flower/reed/bankreed/bankgrass/shrub/log/rock/
roadgrass/roadstone), `trees` (`tree-*`), `landmarks` (`landmark-*` +
`stop-*`). Terrain itself isn't a togglable category — hiding the ground
mesh would leave nothing to sample — so it's the implicit baseline every
ablation reads against. Same five poses as `fog-hue-band.mjs`, natural mood
only (piece 4 already settled the mood question there, no need to
re-litigate it here).

**Result: no category holds up as a general cause.** Landmarks collapse
`10-tablet-afternoon`'s gap 91% (0.409 → 0.037, the largest single effect
this whole investigation has produced) but are inert on `03-noon` (−7%) and
both flat controls (both effectively 0%) — a placement coincidence (a camp
happens to sit in that one pose's far band), not a mechanism. Trees move
every pose but in opposite directions depending which one: collapse toward
zero on `10-tablet-afternoon` (29%) and both flat controls (04: 64%, 11:
53%) while more than doubling `03-noon`'s gap (0.144 → 0.331) — they don't
even agree with themselves pose to pose. Scatter's effects are smaller
throughout and inconsistently signed too.

Before any of that could be read cleanly, this run's own natural (nothing
hidden) numbers broke the piece 1-4 risen/flat pose classification: `02-
morning`, RISEN every prior day this investigation ran, read flat/negative
today (−0.234); `11-morning-vista`, a FLAT zero-pull control since piece 2,
read risen today (+0.127). This is the same `dailySeed()` fact `fog-hue-
band.mjs`'s own section above already flagged, but sharper — it isn't just
the absolute number that moves day to day, the *classification* built from
those numbers can flip too, for coordinates nothing about the session
changed. Any future piece must re-derive which poses are rising from that
session's own natural reading, never from an earlier piece's label. See
ROADMAP task 189's piece-5 done-note and `docs/research/art-quality.md`'s
findings section for the full account.

## `late-part.mjs`

The second download (`src/late.ts`, run 577): there soon after the road, and
the game holds up while it is blocked. About 30 s.

## `first-tap.mjs`

Pillar 1 ("playable in under 5 seconds"), measured as the first tap the
road actually credits: a page-side loop taps the canvas every 40 ms from
the moment `window.bard` exists and stops when `stage.performance.hits`
goes above zero. Four profiles per viewport (360×740 and 664×390):
unthrottled and a throttled phone (CDP: 1.6 Mbps / 150 ms RTT, CPU 4×),
each as a first visit (fresh context, cold cache, no worker) and a return
visit (same context, new page, worker controlling). Prints kB over the
wire, bundle arrival, boot (main.ts done), first frame and first hit, and
exits 1 if any first visit is over 5 s. Needs `vite preview` on 4173.
Headless SwiftShader: load and boot cost only, never frame rate.
`QUICK=1` plays only the upright phone (15 s), for comparing two builds;
`BARD_URL` points it at the other one. Containers differ by 25% and the first run or two in a
fresh one is slow (run 573), so measure an old build beside the new one, never against a written-down
number. `TIER=medium` is what most phones get.

The `links` column counts shader programs linked before that first hit, and the
tool fails over a budget (run 432), or when a program linked early
(`App.linkEarly`, run 506) turns out to match nothing on the road, or when
the ground still has no grain at the first note (run 637). `TIER=medium` picks a quality tier.

`MARKS=1 node tools/first-tap.mjs` also prints the game's own boot marks
(task 261, `src/core/bootMarks.ts`): `main`, `app`, each step of
RoadStage's constructor (`road`, `skyline`, `world-build`, `bard`,
`people`, `notes`, `fields`, `world-stream`, `hud-tune`), `stage`,
`warm-ready`/`warm-timeout`/`warm-failed`/`warm-skipped` (task 263's
shader warm-up; headless always reads `skipped`, it has no
KHR_parallel_shader_compile), then
`start`/`update`/`prep`/`draw` for each of the first four frames, as
`name @ms-since-navigation +ms-since-previous-mark`. Read the gap between
`frameN-draw` and `frame(N+1)-start` carefully: in headless Chromium the
compositor reads the WebGL canvas back (`ReadPixels`) and waits there for
SwiftShader in the GPU process, so that gap is mostly a software-GL
artifact, not the game's JS. The tool's own `boot` column is when the
tapper first saw `window.bard`, which that wait can delay by ~1.4 s;
`boot:stage` is the true end of main.ts.

## `shot.mjs [prefix] [settleMs]`

Plain screenshot of the running game after a delay. For far-off states
(later biomes, deep night, a loop wrapping) use the throwaway-build trick
documented in STATE.md's process notes: temporarily shrink the relevant
constants, build, shoot, then restore and confirm with `git diff --stat`.

## `crossing.mjs`

What one frame costs, at 20 frames a second, as the bard walks into the next 60 m
of road. Exits 1 if a frame builds more than one chunk (run 564). `BARD_URL` picks the build.

## `frame-cost.mjs [tier] [width] [height] [frames]`

What a frame of the live loop costs while the bard walks: time, draw calls
and triangles, shadow and post passes included. The counts are exact. The
milliseconds are software GL and noisy, so compare two builds run one after
the other (`BARD_URL` picks the build) and never quote them as a phone's.

## `headgap.mjs`

ROADMAP task 184's instrument: wave 7 named "fused brown blobs" where
notes sit close in musical time, on five frames, while frames with wide
musical spacing were called excellent — the third appearance of the
twice-refuted "noteheads ignore pitch" family, so before anything is fixed
the claim gets a number. Runs the live walking tune at four viewports
(desktop, phone portrait/landscape, tablet) and, at several sampled
moments per viewport, projects every travelling glyph through the live
camera using the same instanced `aPos`/`aScale`/`aAlpha` buffers the GPU
draws (not positions re-derived from beat-timing theory), then measures
each on-screen neighbouring pair's centre distance against the pair's
summed head radii. A pair counts as overlapping only when both glyphs are
lit above alpha 0.25, so a dissolved gone-by note under a fresh one isn't
a false blob.

Each measured glyph is correlated back to its own `SongBeat` (via
`SongNotes`'s live-beats insertion order, which is ascending `hitTimeMs`),
so a reported overlap can be blamed on that pair's real musical gap in ms
rather than guessed from BPM arithmetic — the correlation run 192 added
after finding the residual overlap `headgap.mjs` still reports is the
tune's own ordinary beat spacing, not a rare eighth-note case as
previously assumed (see ROADMAP task 184's own done-notes). Prints a
per-sample table plus a worst-pair-per-viewport summary; a ratio under 1
means the pair overlaps. Always exits 0 — a measurement tool, not a gate.

## `make-icons.mjs` and `mark.mjs`

Not a browser check: plain Node, run before every build. `mark.mjs` holds the one
drawing of the mark (the bard's hat with a note for a feather). `make-icons.mjs`
draws it as the web icons, Play's icon, the iPhone's icon and opening picture, and
writes the three Android drawables. Those are committed, and `src/storeKit.test.ts`
fails if they fall out of step. Change the mark only in `mark.mjs`.

## `store-shots.mjs`

The store pictures (run 457): the real build, stepped by hand and played by a thumb
that never misses, at each store's size. `SET=play|play-wide|iphone|ipad|feature`
draws one set, `ONLY=walk` one scene, `DRAFT=1 OUT=/tmp/x` small ones to look at.
Exits 1 on a blank picture, a wrong size or a missed note.

## `heard-clock.mjs`

Task 274's check that the beat clock follows the ear. Fakes
`AudioContext.outputLatency` at 0.2 s (an init script, so the game reads
it like a Bluetooth headset), starts the walk's tune, then taps each note
at its *heard* moment — `ctx.currentTime − anchor − 0.2 s`, computed by the
tool, not read from `tuneNowMs`, so the game is not graded with its own
answer. The last stretch before each note is spun on the main thread
(timers slip tens of ms under SwiftShader; the audio clock runs on its own
thread). Prints the offset the game picked up, how far the judge's clock
sat from the ear, and how many taps were judged perfect; exits 1 if the
offset is wrong, the judge is >5 ms off the ear, or <80% were perfect.
Run 357: 8/8 perfect; on the pre-change build 0/13 (judge 200 ms ahead).
Needs `vite preview` on 4173.


## `input-lag.mjs`

Task 277's check that a tap is judged where the finger landed, not where
a busy frame let its handler run. For each note it builds the
`PointerEvent` at the note's heard moment (so `event.timeStamp` is the
touch), holds the main thread 150 ms (a busy frame: the event waits in
the queue), then dispatches it. The heard moment comes from
`ctx.currentTime`, the anchor and `heardOffsetMs`, not from the judge's
clock. Exits 1 if <80% of the queued taps were perfect. Run 360: 11/11
perfect; on the pre-change build 0/11 (every tap judged 150 ms late).
Needs `vite preview` on 4173.


## `first-note.mjs`

M4's check that a newcomer is shown, not told. One fresh visit, four players
in turn: nobody touches it, one tap, taps at random, the phone put down. Exits
1 if a note is missed while nobody plays, the hint runs past four words, one
tap does not start the tune, random tapping gets nowhere, or notes flow past a
bard who has stopped. `SHOTS=1` writes a picture at each step. About 50 s.

A page driven through `window.bard.stage.pose` never waits: posing means there
is no player, so the tune runs as it always did for the picture tools.

## `frame-pace.mjs`

M12's check of how often the live game draws. Feeds the real loop pretended 60,
90 and 120 Hz refreshes with the GPU work off, and counts frames: left alone,
walking, behind the practice staff, back on the road, at the fire. Exits 1 on a
wrong rate, or if the walk's steps per frame are uneven at 60 or 120 Hz. Says
nothing about whether a phone keeps up. About 10 s.

## `interrupt.mjs`

M6's check that interruptions lose nothing. Leaves and comes back in the middle
of the walk's tune, a busk and the fire's tune; takes the sound away as a call
does; hushes as pulled headphones do; presses back; kills the page over midnight
UTC; leaves it open overnight; loses the graphics context. Exits 1 if a note
went by, a save is missing or sound did not return. It fakes hiding, since
headless Chromium never hides a page; `android-smoke.mjs` does it for real on an
emulator. `SHOTS=1` writes pictures. About 60 s.

## `sound-switch.mjs`

M9's check of the sound switch. Turns it off mid-tune and listens to the real
mix: silence, while hits, steps and touch ticks go on. Then that it is
remembered, works under the road sign, in practice and in a busk, is 48 px with
nothing over it, and stays off the practice staff. `VIEWPORT=390x844`, `SHOTS=1`
as usual. Exits 1 on a failure. About 45 s.

## `songbook.mjs`

M11's check of the songbook and the instrument case. Every row is 48 px, in 17 px
type and not cut off, and every tune has its picture; the page stays up, and nothing goes by behind it; a tap on
the road, the corner and Close each put it away; a tune taken there opens with
its first note waiting; letting a tune go still asks first; the privacy words are its last row, scroll, end
and lead back. `VIEWPORT=390x844`,
`SHOTS=1` as usual. Exits 1 on a failure. About 40 s.

## `practice.mjs`

M11's check of the practice staff, on three phone screens and two tablets (`ONLY=<name>`). Every button is 48 px,
17 px type, on top and in the lower half; every place on the staff answers a touch
across its width; finding notes, By heart, the names, and recording, stopping short,
naming and saving a tune all work by touch; Back leaves. `SHOTS=1` as usual. Exits 1
on a failure. About 60 s.

## `day-two.mjs`

M15's check of coming back. Seeds real saves (the second day, the tenth, a walk
left halfway, the festival's day, a family with two bookmarks, a fresh second
one) and checks that the sign says something true and new, draws a new tune, covers neither the
note nor the purse, and that the first tap plays a note and puts it away. Three
screens, about a minute each: `VIEWPORT=390x844` and `CASES=two,family` narrow
it, `SHOTS=<dir>` writes pictures. Exits 1 on a failure.

## `cloaks.mjs`

Coins buy a cloak (run 505): from the sign, by the purse and by the case; one that costs too much
takes nothing; it is still on after a reload; the sixth fire holds one out again and the seventh doesn't (run 654); a new player's purse opens nothing. On the walk the
purse goes when nothing changes, and a tap there opens nothing (run 542). 40 s a screen.
`VIEWPORT=844x390`, `TEXT=1.5`; `SHOTS=1` draws every cloak by morning, noon and fire.

## `picture-quality.mjs`

How fine a picture (run 510): the four fit one page, the one in use is marked, it says beforehand that the game
starts again, one that looks the same doesn't, another takes one restart and he stands where he stood. 45 s a
screen. `VIEWPORT=740x360`, `TEXT=1.5`, `SHOTS=1`. Exits 1 on a failure.

## `week.mjs`

Plays days in a row on one save (run 497): the sign, every stop, the fire, its line and
page, then the app closed and opened tomorrow. The road between stops is skipped. Prints
what each day said and gave, and what was said on more than one day; `OUT=<dir>` gets a
picture of everything. Not pass/fail: read it. 2 to 3 minutes a day, so run it in the background, split:
`DAYS=3` and `FIRES=3 DAYS=2` (three legs already behind them) side by side, three at most.

## `festival-eve.mjs`

`AGAIN=1` plays the second festival (run 528). The night of the festival (run 523), from the last steps of the thirteenth road. Fails if the page is up before the
grounds were seen, if there is no button, if nobody comes while notes are played, or if the set never ends (90 s; `HITS=0.35`
is a child). `LOOK=1` (40 s) puts everybody on the ground at once, counts draws, reloads in mid-set and walks on.
`DATE=` is another road, `VIEWPORT=` another screen, `OUT=` the pictures: look at them.

## `meeting-ahead.mjs`

Are the people and animals of a meeting on the road before he gets there (runs 585, 586)? In the picture at 60, 30 and
12 m, the same people, and nobody jumps or turns when he halts. About 20 s. `SHOTS=dir`, `DAYS`, `FROM`, `LEG`.

## `meeting-stone.mjs`

Does the standing stone at a stop hide whoever waits there (run 587)? Sight lines from 60 m off to the meeting's own shot, 16 days,
about a minute, nothing drawn. `GRID="6,4;-4,7"` tries other places for it (metres on from the stop, metres left). `SHOTS=dir`, `DAYS`, `FROM`, `LEG`, `SIZE`.

## `meeting-behind.mjs`

Does a rock, a log, reeds or a bush grow out of whoever is met (run 628)? Every meeting on 16 days' roads in its settled shot, about
a minute. `SHOTS=dir` pictures the bad ones, `ALL=1` tells where everybody stands, `DAYS`, `FROM`, `VIEWPORT`.

## `passer-by.mjs`

Somebody coming the other way (run 541): seen far off, waves when the tune is played and
only then, passes clear of the bard, and is gone. Four scenes side by side, about a minute.
Pictures go to `OUT` (default `/tmp/passer-by`).

## `second-tune.mjs`

The way to the first busk goes over to a second tune (run 543): after 30 s, with one bar's written rest between (run 572), its name
said, both counted as played, and the busk plays the first again. Two screens side by side, about
100 s. `DATE=` is another road, `VIEWPORT=` one screen, `OUT=` the pictures. Exits 1 on a failure.

## `tune-picture.mjs`

Does each tune's own picture stand beside its name (run 557), on the paper, on the screen, clear of the
purse and the marks, and gone with the next line? Every tune at three screens, the phone turned with one up, and
the busk's own. `SHOTS=dir`, `VIEWPORT=`, `TEXT=1.5`. About 25 s.

## `hat-flowers.mjs`

Does a clump of the lane's flowers grow out of his hat? (M191, run 610.) Sows both verges on the way to
a meeting and as he leaves it, and times each clump behind his hat. `VIEW=1` leaves a view instead,
`PLAIN=1` walks the open road. Run it after any change to the walk's camera or to `bloomSpot`.

## `road-flowers.mjs`

Does the lane flower for each note played, in sight, and only for those (run
532)? Three screens at once, 30 s. Exits 1 if not.

## `river-seen.mjs`

How much of the picture is river along the riverside, upright and sideways, and coming up to its bridge (runs 553, 554). `DAY=1`,
`SHOTS=<dir>`, `BRIDGE=1` for the bridge alone. 45 s. Always exits 0.

## `bridge-heard.mjs`

Walks over today's bridge with the audio clock watched (run 556): steps on the planks land on the beat or halfway, only on the
wood, none while he stands, and the river swells there. `DAY=1`. 45 s. Exits 1 if not.

## `case-left.mjs`

What was left in the case, on the morning after a fire and at the next one (run 517): one
picture over the road after four notes, its coins seen to reach the purse and never on the words, the same picture
at the fire. Three screens, 25 s each. `FIRES=2` for another thing, `SHOTS=<dir>`, `VIEWPORTS`, `TEXT=1.5`.

## `first-words.mjs`

What the road says on a first visit. Fresh context, 390×844 touch viewport,
built game. Polls the journal every 100 ms for `SECONDS` (default 30) and
logs each line with its time. Exits 1 if the road's greeting never shows.
Needs `vite preview` on 4173.

Every `hud.say` after boot
that replaces a line still inside its hold is logged as a `REPLACED` row
with the seconds it had left. `SECONDS=180` untapped on the headless phone
reached no stop (0 replaced), so runtime collisions were audited from the
code (task 280's done-note).

## `festival-end.mjs`

`AGAIN=1` plays the second festival (run 528). What comes after the festival (run 526), in under a minute: the card of three pictures, each door on it, a tap on the
road while it is up, the postcard, and the next morning's sign. `VIEWPORT=`, `TEXT=1.5`.

## `festival-lines.mjs`

Task 282's check that the festival set's per-song line is read before the
next song's title. A real festival eve takes thirteen campfires, so the
tool drives the stage directly: it raises one rehearsal, fakes a two-song
set from it, and cuts each song 3 s after its title shows (no taps, so the
line is the gentlest one). Polls the journal every 100 ms for 30 s. Exits
1 if no song line shows, if no title follows it, or if a song line is
replaced inside its hold. Run 365: title 0.0 s, line 3.3 s, next title
9.2 s, closing line 12.5 s, 0 replaced; on the pre-change build the line
was replaced in the same frame (6.0 s of hold left) and never showed.
Needs `vite preview` on 4173.

## `tune-named.mjs`

Does every tune of the walk say its name, once, with its picture (run 561)? The first after a
few notes, a later one as its staff comes back from a stop, a pinned one not again. About 30 s.

## `whole-leg.mjs`

A whole first leg, nothing skipped, by a beginner's thumb: a picture every six seconds and a
time line. About 6 minutes. Read it at a review.

## `play-stretch.mjs`

Task 283's way of choosing the next queue: play a stretch of the built
game as a first-time player (fresh storage, 390x844 touch viewport) with a
tapper that answers each note at the barline. Logs every journal line with
its word count and time, every phase change, and the performance's
hits/misses/perfects when each line went up. `SECONDS=120` by default;
`SHOTS=1` writes `jNN.png` after each journal change. Always exits 0 — it
is for reading, not gating. Under SwiftShader, busy frames make the tapper
miss notes, so its miss count is harness noise. Run 366: greeting 0.0 s,
instruction 5.3 s, busk 39 s, a 48-word busk line held 8.8 s at 82 s.
`RETURNING=1` (task 303) seeds a case left open three hours ago, so the
stretch is a coming-back visit; `VIEWPORT=844x390` plays another screen.
`NEAR_CAMP=60` (task 286) poses the bard 60 m short of the campfire 2 s
in, so the fire is reached in a short run — a first leg is ~1.4 km and
480 s of walking did not get there. Run 369: three busks, a vista and two
encounters in 480 s; the encounter's 21-word line came down at 6.9 s
(the stop's 7 s), and camp's 22-word line held 14.4 s.
Needs `vite preview` on 4173.

## `walk-on.mjs`

Run 376's look at the walk-on cut, and the check for task 294. Poses a
fresh visit 5 m short of the fire on the phone profile, waits for camp,
calls `walkOn()` and screenshots at 0.1/0.4/1/2/4 s (`walkon_*.png`),
logging frames run, phase, s, world children and whether the bard
projects into the viewport. Exits 1 if any shot has the bard out of view
or the camera more than 15 m from it (since run 377). Run 377, after
`CameraRig.cut()`: 4.1 m at 0.1 s, 5.2 m settled, bard in every shot.
Run 376, before the fix: an empty
fogged plane at 0.1-0.4 s, a low sideways view without the bard at 1-2 s,
the usual framing behind the bard only by ~4 s. Camera-to-bard distance
1213 m at 0.2 s, 82 m at 2 s, 3 m at 4 s: the rig damps across the gap
between the old road's camp and the new road's start.
Since run 381 (task 298) it also logs the bard's screen x at the fire and
on each of the first ten frames after walking on, and fails if any of
those is out of view. Run 381 on main: camp x 0.60, frame 1 x -1.08 (off
the left edge), ~0 by frame 4: the cut lands on the *resting* framing
(which shares the frame with a fire) on a road with no fire, and the
resting-to-walking blend swings the bard in. Task 299 fixes it.
Needs `vite preview` on 4173.

## `meeting-leave.mjs`

Run 386's check for task 304: does the bard stay in the picture as a
meeting begins and ends? For four viewports it raises the day's first
`STOPS` (3) encounters, samples the bard's screen x over 4 s, then calls
`resume()` and samples 6 s of the walk after. Exits 1 if any sample is
outside 0.08-0.92 of the width. Run 386, before any fix: phone portrait
leaves every meeting swinging left 0.19 -> 0.00 (0.6 s) before settling
at ~0.55; tablet portrait dips to 0.21; landscape/desktop hold.

## `first-meeting.mjs`

The first meeting of a new journey at 360x740 (M34, run 465), on `DAYS=8` days
from today (`FROM=n` starts later). Fails if nobody is stood there, or if they or
the bard are out of the frame half way through the stop. `SHOTS=dir` keeps a picture
of each different one. About 6 s a day.

## `meeting-gift.mjs`

A meeting that gives something, on three phone screens (run 441): a tap still in
rhythm plays on rather than walking past it, the gift's picture is in view under the line, the stop
is short, he walks on by himself, and tonight's page draws the gift. `SEED=n` starts
the search elsewhere for another gift; `SHOTS=<dir>` for pictures. About 30 s.

## `undergrowth.mjs`

Do ferns and reeds sit in the grass or lie on it as black litter? (M129, run 559) Draws each
land with and without each kind and compares every pixel it covers. Fails if over 18 per cent of a
fern's or reed's are under half as bright; a bush, whose far side is in shade, may have 45. `HOURS=0.4,0.75`
(a page each), `SHOTS=<dir>`, `DAY=1`. 40 s.

## `crowns.mjs`

Is a tree by the lane leaves, or a dark slab? (M178, run 599) Stands every `STEP` metres down one day's road (`DAY=2026-12-29`),
draws it with and without its trees and prints how light they are. Fails when in daylight trees over 8 per cent of the frame
have a middle light under 88. `TREE=broadleaf`, `FROM`, `TO`, `HOUR`, `QUALITY=medium`, `FILL=2` (tries a value with no build), `SHOTS=<dir>`. About 2 s a place.

## `shade-colour.mjs`

Is a shadow on the lane shade, or a puddle? (M179, run 601) Draws a still frame with and without cast shadows at Medium and prints what
colour they turn brown ground and grass. Fails if over 5 per cent of either is navy. `AT=5,60`, `HOURS=0.34,0.78`, `DAY=`, `QUALITY=high`, `SHOTS=<dir>`. About 25 s.

## `far-trees.mjs`

Are far trees darker than the hill behind them? Draws eight places on the road
as shipped, without haze, and with the sky alone, and fails if over 5 per cent
of the far things past the horizon are lighter than what they cover. 8 s.

## `who-is-met.mjs`

Everybody the bard can meet, stood in the settled shot (M38, run 467). Fails if
anybody is out of the frame. `SHOTS=dir` keeps `met-<id>.png`; look at them, as
only eyes can say a tinker is a tinker. `ONLY=id,id`, `VIEWPORT=844x390`.
Since run 469 it also reads every face, cheek against eyes, and fails one that cannot
be made out; `HOURS=0.6,0.95` tries each hour. Since run 494 it says how
much of an animal stands clear of the ground (1.5 to 1 in light; it does not see hue) and fails under `MIN_CLEAR` (0.05). About 40 s an hour; two at once is fine.

## `meeting-flowers.mjs`

Do the flowers that open for each note stand in front of whoever is met, or fill
the lens? Sows them everywhere the bard could have played on the way in, stands him
where he really halts (4 m short of the stop's mark) and measures. Before run 550,
26 meetings of 28 failed; none does now.

## `meeting-land.mjs`

Do the people met belong to the land in the picture, and is there water behind the
river's own? Prints each meeting by the riverside, what was said and the share of
the picture that is river; fails if one of the river's own is met off its land, or a meeting on it has under 1% of river.
`DAYS=0,2,15` days from today, `SHOTS=dir` for pictures. About a minute.

## `meeting-halt.mjs`

Walks up to everybody who can be met and looks at them for five seconds from the halt: how long the bard covers
more than a quarter of anybody, or the edge of the picture does. From the walk up on, also how long any of his own
hat or elbow is over the edge (M218; `CUT=0.25` s). `AT=0 SHOTS=<dir>` is the halt itself. `meeting-clear.mjs` is the settled shot only.
`BUSK=1` (run 636) is whoever waits at a busk instead: all 16, each in three places, in about 15 s, printing only what fails.
Before run 636 the elder and the children were behind him for up to three seconds.

## `people-clear.mjs`

Can whoever is met be told from what is behind them? (M196, run 615) Stands them at the real meeting
places of `DAYS` days, in each place's own light, and compares the picture with and without each. Fails
when somebody's middle place is under `MIN_CLEAR` (0.3 of their pixels). Before run 615 the forest had the pilgrim
woman at 34%, now 81%, and the burner's worst place at 23%, now 48%. `LAND=forest`, `ONLY=id,id`,
`EACH=9` (everybody at each place), `LOG=1`, `SHOTS=dir`. Up to a minute: name a land or a person.
`BUSK=1` (run 626) measures a busk's four companies instead, each day at its own busk, against 0.45; `COMPANY=0,1` for some.

## `meeting-frame.mjs`

Run 379's check for task 297: is whoever the bard meets in the frame?
For four viewports (390x844, 844x390, 820x1180, 1600x900) it poses a
fresh visit at each of the day's first `STOPS` (6) encounter stops, raises
the encounter there, waits `WAIT_MS` (3500) and projects the met figure
(staged creature, or the traveller stood for a person; weather is skipped)
through the live camera. Exits 1 if any figure lands outside 4-96 % of the
width or behind the camera. `SHOTS=1` writes `meet-<w>x<h>-<s>.png`.
Run 379, before any fix: landscape phone and desktop held the dog, fox and
kingfisher (x 0.69-0.82); phone portrait put them at 1.50/1.83/1.51 and
tablet portrait at 1.13/1.34/1.14, all off the right edge.

Run 383 (task 300) added a sight check: three rays from the camera to the
figure's own bounds (a quarter, half and three quarters up its centre line)
name the first visible mesh met before it (the sky dome, drawn with depth
test off, and faint transparent meshes are ignored). Each line reads
`seen n/3 ... by <mesh>@<m>` and a closing `sight:` tally counts meetings
with any line blocked and those hidden (2+ of 3). Report-only unless
`STRICT=1`, which also fails on a hidden figure. `DAYS=n` walks n days'
roads from today (argless `Date` pinned per day), `VIEWPORTS=390x844,...`
narrows the viewports. Run 383, `DAYS=10 STOPS=12` on both phones: 38
meetings, 5 hidden — a deer behind a broadleaf tree (both phones), an owl
behind the wayside cairn (both), a cat in a grass tuft (portrait; 2/3 seen
landscape). People were never hidden.
Run 388 (task 305): with `SHOTS=1` the nothing-stood meetings (weather,
unstaged lines) wait `WAIT_MS` too, so their settled frame is shot.
Needs `vite preview` on 4173.

## `fire-sky.mjs`

The ringed moon and the green light over fires 3 and 5 (run 509), on five screens: there before the
page opens, clear of the page and the purse, pictured on the page, still there after a reload or a
turn of the phone, and absent at an ordinary fire. `SHOTS=1`, `ONLY=<screen>`, `OUT=<dir>`. 80 s.

## `moonlit-road.mjs`

The moon over a road walked by moonlight (run 511), on four screens and at six places down the
road: whole, on the screen, clear of the sign, the card and the purse, and crossing an upright
phone. Also that midnight shows no daylight. `SHOTS=1`, `ONLY=<screen>`, `OUT=<dir>`. 75 s, or
two at a time with `ONLY`.

## `camp-page.mjs`

Tonight's page on seven screens, with a full day behind it: opens promptly, fits,
keeps off the fire, the bard, the purse and the buttons, ignores a stray early tap, and its
button is in the thumb's reach and walks on (run 431). Its pictures, the tunes played among them, are in view, and
an empty purse is not (run 456). The day has five tunes; `TUNES=3` or `9` for a short or a long one. Exits 1 on a failure.

## `by-heart.mjs`

Plays a tune by heart at the fire as somebody who only wanders: the button and
its picture, the ink leaving and coming back, the page after, and leaving it.
`PLAY=steady|stumble|left|back`, `SHOTS=<dir>`. About a minute.

## `fire-line.mjs`

The fire's one line, played with real touches on three phone screens and two tablets (run 434):
both buttons can be pressed, a place is shown first and asked for later, help
comes back when it should, nothing covers a place, and the page returns saying
what was found. `ONLY=small|portrait|landscape|tablet|tablet-wide` runs one, about 30 s.
`SHOTS=1` for pictures. Exits 1 on a failure.

## `line-kept.mjs`

The app is killed half way through the fire's line, as it plays back, and after leaving it early (M233, run 647):
the same line comes back with its notes on it, and an answered fire does not ask again. A new browser with only
what was on disk stands for the kill. `VIEWPORT=390x844`, `SHOTS=<dir>`. Under a minute.

## `fire-ahead.mjs`

Is the camp's fire in the picture over the last 75 m of a road, by day's end and by
moonlight, on three screens? Also fails if the camp links the world's shaders again.
`SHOTS=<dir>`, `AT=45,12`, `ONLY=portrait`, `ROADS=day`. A minute.

## `fire-sits.mjs`

Walks him in to the fire, stepped by hand: in the picture all the way, the fire too, never on the log, and how long
it takes (M217). `FIRES=12` is the festival, where he stops on his feet (M220); `DAYS=0,1,4` other roads. `FIRES=0,1,4`, `VIEWPORT`, `LOG=1`, `SHOTS=<dir>` with `AT=<seconds>`. About half a minute.

## `camp-arrival.mjs`

Run 408's check for task 325: the first seconds at camp on both phones.
A fresh visit posed 6 m short of the fire walks in; from the first
resting frame, every rAF frame for 5 s logs the fire's and the bard's
screen x and casts three rays from the camera to the fire (0.2/0.4/0.6 m
up) against the bard's meshes. Exits 1 if the bard is out of the picture
on any frame, or stands between camera and fire for over 500 ms. Time
with the fire out of frame is logged, not judged (SwiftShader's first camp
frame lasts ~0.7 s; `src/three/campArrival.test.ts` measures it at 60 fps).
Run 408 on main: the bard never hid the fire, but frame 1 on the portrait
phone had the bard at x -2.7 and the fire at -4.0 (the camera damping
after him from the road to the seat). After `CameraRig.carry`: bard 0.28,
fire -1.67 then in by the next frame. `SHOTS=1` writes
`arrival-<profile>-<ms>.png`, `DUMP=1` prints the first 30 frames.
Needs `vite preview` on 4173.

## `note-clear.mjs`

Does a note that went by stand clear of the note to tap? Plays a tune with
eighths, missing every third note, and fails if the two are ever under 0.9 of a
head apart (run 616; before it, 0.55). `SONG=row`, `VIEWPORT=`, `OUT=<dir>` for a
picture of the closest moment. 30 seconds.

## `note-lead.mjs`

Run 419's check on the core mechanic: how long before its beat can a note be
seen? Poses busking and walking on phone portrait and landscape, tablet
portrait and desktop, walks a note's flight through the live camera and
prints the lead (ms a whole head is in frame before the barline), the screen
travel, head size and barline x. Exits 1 under `MIN_LEAD`
(1500 ms; a full flight is 1800). Run it after any change to a camera
framing. `ONLY=`, `POSES=`, `PHASES=`, `SHOTS=1`; `BARD_URL=` points it at
another build for a before/after. Needs `vite preview` on 4173.

## `phone-mix.mjs`

Run 439's check of the mix. Renders the game's own voices, band, outdoors and
output stage offline and measures loudness (LUFS) flat and through a phone-like
speaker (12 dB an octave lost below 1 kHz), for each instrument, walking and
busking, plus one note at a time up the staff. Exits 1 if the player's tune is not
over the band and the busk's crowd (run 471), if anybody in that crowd cannot be heard, if the outdoors intrudes, if anything clips, or if low notes get
lost. Starts its own dev server; no build. About 25 s. `ONLY=lute`; `WAV=1`
writes both versions to listen to. It is a typical speaker, not any one phone.

## `busk-end.mjs`

Run 436's check of how a busk ends: the staff clears, the listeners stay and
cheer, a few words are up and then gone before a note moves, an early tap is
ignored, a later one walks on, and the busk is saved as done. About 12 s a
screen (`ONLY=small|phone|landscape`); `SHOTS=1` for pictures. `PLAYED=1,3,5` plays whole
busks and checks the listener named at the end (run 531).

## `busk-leave.mjs`

Is anybody left cut in half by the side of the picture as the bard walks away from a busk (M84, run 514)?
Steps the game by hand on each day's own busk and crowd, five screens, about a minute. Fails when somebody is
cut for over 0.8 s, is walked through, or vanishes in view. `MEET=1` leaves everybody met instead (M121, run 551;
`MEET=late-baker` for one), about half a minute a screen. `ONLY=`, `DAYS=`, `SHOTS=<dir>`, `EVERY=`, `FOR=`.

## `busk-ahead.mjs`

Is the first listener in sight 100, 50 and 20 m before a busk, still there when the bard arrives, and does the
crowd stay when he leaves (M36, run 468)? `DAYS=2`, `FROM=n`, `SHOTS=dir`. About 40 s.

## `busk-banner.mjs`

Can the busk's banner be read from the road, or is a tree in the way (M117, run 547)? 60 and 35 m short of it, at
noon and evening. Then, at the busk (M118, run 549): is it in the picture, over the heads, upright and on its side?
`ONLY=busk` or `ONLY=road` for half. `DAYS=6`, `FROM=`, `HOURS=`, `SHOTS=dir`. About 100 s.

## `band-bars.mjs`

Does the backing come in on the tune's own bars? A tune in four, one in three
with a pickup, and a busk. `OLD=1` puts the old arithmetic back and must fail.
About 10 s.

## `busk-gathers.mjs`

Plays a share of a busk's notes (`SHARE`, default 0.35, a beginner) and checks that one person is
there at the start, more come, nobody leaves, and all are in place for the clapping. Also (run 471)
that each is heard on the beat and seen on it, and not before the first note. About 45 s.

## `busk-faces.mjs`

Also fails when over a tenth of anybody, load and all, is past the side of the frame (M219). Run it with
`COMPANY=0` to `3`: what they carry differs.

Can every face in a busk's crowd be seen (M40, run 470)? Stands all four listeners in every order on
the slot table and casts rays from the camera to each face, on six screens. Reads
the slots from the source, so a new table needs no build. About 40 s; `ONLY=360x740`, `SHOTS=dir`.

## `busk-frame.mjs`

Run 417's check for task 335: is the crowd in the picture when the bard
busks? Poses a busk at four stops (`POSES`, default 148.2, 404, 267, 645)
on phone portrait and landscape, tablet portrait and desktop (`ONLY=` to
narrow), waits `SETTLE_MS` (2.5 s), and projects the bard's chest, each
standing listener's chest, and the staff ribbon's screen box (from the
notation's vertices, as `staging-probe.mjs`) through the live camera.
Exits 1 if a listener is off the frame (outside 0.05-0.95 of the width) or
within 0.055 of the bard. `STRICT=1` also fails a listener or the bard
under the ribbon's box: task 337's target, met since run 418. Only listeners the crowd
model has standing are measured (two at a busk's start), so the four-slot
geometry lives in `src/three/buskFrame.test.ts`. `SHOTS=1` writes
`busk-<s>-<profile>.png`. Needs `vite preview` on 4173.

## `android-smoke.mjs`

Run 426's check of the installed Android app, run by `android.yml` on an
emulator: no internet permission, first launch in aeroplane mode, the road
drawn full screen, six real taps received, and the walk still there after the
app is killed. `node tools/android-smoke.mjs <apk>` with `adb` on the path
(Node 22 or later); it also works on a phone on USB. Prints its screenshot to
the log. `COLD_STARTS=6` repeats the first launch on a wiped app; a lost
connection reports whether the app died and what the phone logged. Says nothing about speed, heat, sound or feel.
Since run 462 it also plays the release build: a file with "release" in its name is checked
as closed to debuggers. That works on an emulator only.

## `upload-key.sh`

Makes the human's key for Google Play uploads. Steps: `docs/store/release.md`.

## `ios-archive.sh`, `ios-send.sh`

Run 463, on a Mac only. The first builds the unsigned archive a shop upload starts from and
fails if anything in it is wrong (app id, build number, iOS SDK, icon, game, the tests' way
in); `ios.yml` runs it on every pull request. The second signs that and uploads it, and is
run only by `ios-release.yml`, which only the human starts. Steps: `docs/store/release.md`.

## The iPhone app

Not a script here: `ios/App/Smoke/BardSmoke.swift`, run by `ios.yml` on a simulator (run
452). The same questions as `android-smoke.mjs`, with real taps, plus: do the saves survive
a cleared page, do the save screen and share sheet open. Its pictures are in the job log.

## `calm.mjs`

Less motion, and a screen reader (run 451). Adds up how far the camera turns on arriving at
a busk, a meeting, a view and the camp: with the phone's "remove animations" on it may only
cut, never swing. Then presses the road, the book and the sound switch with bare clicks, and
fails if anything that can be pressed has no name. `ONLY=calm` or `ONLY=reader` runs half,
`SHOTS=dir`, `TREE=1` prints what a screen reader is told. About 45 s.

## `word-contrast.mjs`

Can the journal's words, the purse and the bottom marks be seen against the world at six
hours? Photographs each frame with and without the ink and gives WCAG ratios; fails under
4.5 for words, 3 for marks. `SIGN=1` reads the road sign instead, `SHOTS=1` keeps the
pictures. About 45 s. A walking bard resets the hour, so it stands him still.

## `staff-contrast.mjs`

Can the staff be read at every hour? (run 444) Contrast of coming notes against their
paper, letters against their heads and lines against the paper, off the real frame, at
six hours and three places. Fails under 3, 4.5 and 3 to 1. `VIEWPORT`, `HOURS`, `POSES`,
`SHOTS=1`. About 60 s. Any screen since run 458: `VIEWPORT=844x390` is a phone on its side.

## `big-text.mjs`

Every screen with words on it at `TEXT=1.5`, the largest type the game draws (run
443). Fails if words leave the screen, spill out of their button, or lie on or
under something else. `VIEWPORTS`, `ONLY=<screen>`, `SHOTS=dir`. About 20 s a size.
`TEXT=1.5` works on every other tool too: `browser.mjs` tells the page.

## `view-near.mjs`

What a view looks at, from as near as the lane passes it: a picture of each of
the five from 30 m and 18 m, how much of the screen it fills, and its triangles.
Look at the pictures; it only fails if one is missing. `HOUR=0.93` for lit windows. About 30 s.

## `view-stop.mjs`

Does the stop at a view answer, and is it in the picture? (run 446) Walks into the
view on four days across three screens, half only watching and half tapping: every
note must sound with a bird, inside the frame and clear of the staff, and the walk go on by
itself. The line is on the staff, its first note waits, his hands clear the paper (run 570).
`NIGHT=1`, `TAPS=0|1`, `DAYLIST=`, `VIEWPORT=`, `OUT=dir`. About 50 s.

## `staff-return.mjs`

Can the bard be seen, and the first note read, as the next tune comes onto the staff
after a meeting, a view and a busk (run 466)? The stop's line is played first: the staff
may not go away after it, nor the thumb be idle for over 4.4 s (run 653). Three screens, about
a minute; `VIEWPORT=` narrows it, `IDLE=` is the limit, `LOG=1` prints samples, `SHOTS=<dir>` writes pictures.

## `walk-plays.mjs`

Is the bard seen playing while the player plays? (run 454) Taps the first tune in time,
then stops. The instrument must be in his hands on every look while walking, and on a phone
its strings must stand clear of the staff's paper. `VIEWPORT=`, `SHOTS=1`. About 40 s.

## `road-answer.mjs`

Does the road answer a line played, where the player can see it? (run 448) Plays the
first line on three days and screens: birds must go up within 25 s, stay in the frame
and clear of the staff, and call. `FLIGHT=2` is the biggest flight, `FROM=300` starts
along the road, `NIGHT=1`, `DAYLIST=`, `VIEWPORT=`, `OUT=dir`. About 60 s.

## `touch-ring.mjs`

Is every touch on the road felt? (M43, run 475) Real touches on a phone, a tablet and a phone
with less motion: each must raise one ring at the finger, note or no note, and a corner mark
none. `SHOTS=dir`. About 45 s.

## `keyed-letters.mjs`

In a tune with a key, is an F♯ lettered F♯, learned from, and asked for at the fire? (M156, run 582) `FIRES=13,17`, `STYLE=solfege`.

## `meeting-letters.mjs`

Whether a half-known note stands bare at a meeting, and whether everybody is
told its letter, tapping sooner or later than it comes (M141). About a minute.
`BAND=` how much help the places have, `GAP=` ms before each tap, `SHOTS=dir`.

## `meeting-tune.mjs`

Does a tap at a meeting play the tune's next note, and does whoever is there answer?
(M78, run 504) Checks each note is seen crossing inside the screen, that a line played
to its end walks on, not too soon, and that somebody only watching waits no longer.
`ID=<encounter ids>` (only those of today's lands can come), `GAP=ms`, `VIEWPORT`,
`SHOTS=dir`. About 8 s each.

## `animal-leaves.mjs`

What each animal does when the bard walks on (run 520): birds on the wing, inside
the frame and above the staff while the camera comes round; everybody else not
moved a centimetre. `SHOTS=dir` keeps a strip of each with a close-up, `ONLY=id,id`,
`VIEWPORT=844x390`. About 35 s for all six. Run it after a change to the walk's
camera, `core/birdFlight.ts` or a bird's body.

## `dog-sets-off.mjs`

Run 629 (M215). Is the grey dog in the picture as he and the bard set off? Steps the game by hand and looks at him ten
times a second for 5 s from the end of his meeting, on three roads at four screens. `CALM=1` is the phone asked for less
motion, where the shot cuts. Before: 1.6 to 1.9 s out of the picture at every meeting on an upright phone. After: none.

## `dog-walks.mjs`

Does the grey dog go along with the bard? (M89, run 519) Meets him in a village, plays on in
time, and follows him on the glass: inside the frame, above the staff, not behind the bard, for
14 s at least, legs going, a wag for the notes, and sat at the end. `VIEWPORTS`, `SHOTS=dir`,
`SCALE=2`. About 40 s each.

## `drumming.mjs`

Does a child who never stops tapping still see who they met, and the fire? (M45, run 476)
A drummed meeting must last long enough to be seen and end by itself; drumming on the walk-on button must leave tonight's page up 3 s, and not for
ever. `GAP=ms`, `VIEWPORT`, `SHOTS=dir`. About 30 s.

## `who-learns.mjs`

Does a letter fade for playing and stay for drumming? (runs 445, 447) Plays the first
20 s three times at 360x740: properly, tapping at random, and answering one note in
three. Compares hits with what the scaffold learned, and checks that reopening the
game does not start the day's fading again. `SHOTS=dir`. About 80 s.

## `slow-finder.mjs`

Does the tune go at the pace of somebody slow? (run 513) Taps each note `DELAY` ms (600)
after it reaches the barline, on the walk and at a busk: nearly every tap must sound the
note they were looking at, the crowd must clap with them, and a busk left half way must
still end. `FOLLOW=0` shows it as it was. `SHOTS=dir`. About two minutes.

## `keepsake.mjs`

Can a walk be saved and brought back, and a postcard sent? (run 449) Plays the browser,
which downloads, then the app, with a stand-in for the shell's `BardFiles`. Reads the
page for 5.5 s before each file picker, because that is what broke it. `VIEWPORT`,
`SHOTS=1`. About 70 s. `android-smoke.mjs` does the same through Android's own screens.

## `sky-hues.mjs`

Is any of the walk's sky a hard yellow? (run 527) Poses the walk at eight hours and fails when over
`MAX` (1.5) per cent of the sky is. Run it again with `DAY=2026-12-28 AT=0.75`, which looks
toward the low sun. `SHOTS=file.png` puts the hours side by side. About 30 s.

## `mornings.mjs`

Eight mornings in a row for somebody coming back, each with the road's sign up (run 602). For
looking at side by side: is each road its own, and is the land seen over the sign? About 40 s.

## `evenings.mjs`

Five days in a row, each at its view, half way on from there, and at the fire (run 603). For looking
at side by side: does each day end its own way, and does the fire still glow? About 50 s. For all four
evenings on one road: `DAYS=1` with `FIRES=0` to `3`. Contrast: `FIRES=1 HOURS=0.77,0.82,0.86,0.9,0.95`
with `staff-contrast.mjs` and `word-contrast.mjs`.

## `dusk-seen.mjs`

Is the evening seen before the page covers it, and is nobody kept waiting? (run 604) Four evenings, a
tap, and a "Walk on" under the bare sky, by the game's own clock. `SHOTS=<dir>`, `VIEWPORT=`. 40 s.

## `opening-frame.mjs`

Does a leg's first picture show whole trees? (run 491) Opens `DAYS` days (12) from `FROM`
and fails if a crown runs off the top of the frame, which reads as a rock in the sky,
or if the land between the words and the staff is darker than `MIN_LAND` (65, run 524).
`VIEWPORT`, `SHOTS=dir`. About 40 s; look at the pictures too.

## `spark-seen.mjs`

Is a note in time seen to be answered? (run 620) Strikes one at three hours and counts the pixels its
bloom and sparks change, 60, 150 and 300 ms on. Fails under 300 at 150 ms. `INSTRUMENT=bells`, `SHOTS=dir`. About 20 s.

## `staff-empty.mjs`

How long does the staff stand with no note, rest or bar line on it? (run 623) Plays the first walk and times every
bare stretch; fails over `MOST` (0.8) seconds. `INSTRUMENT=bells` is the slowest, `MISS=0` plays every note. About 80 s.
