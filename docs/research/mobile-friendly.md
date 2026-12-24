# Mobile-friendly research — what iPhone/iPad/Android actually require, and what is buildout vs a separate effort

Research notes, 2026-07-31. Question: how does a browser-first Three.js game
on GitHub Pages become genuinely friendly to iPhones, iPads and Android —
and which parts of that are ordinary web buildout versus a separate track
(app stores) that needs a human decision first? Constraints in force: no
accounts, no payments, no analytics, no paid services without human action;
<5 MB bundle; saves live in localStorage; audience is households with kids
5-9, so iPads are probably the number-one real device. Every claim below
carries its source; where a primary source was unreachable, that is said
instead of papered over.

> **Read again in run 434.** Still sound on saves, audio and touch sizes. Out of
> date in one place: the app stores are no longer a "separate track". The human
> chose Android, then iOS, through Capacitor (2026-12-23; DESIGN.md's v1.0). The
> warning about thin wrappers (Apple's guideline 4.2) still matters for M18.

> **Read again in run 444.** Its one gap was contrast: it covers touch size, not whether
> the thing to be read can be seen. See the finding at the end.

## Honest summary of what the evidence supports

Almost everything that makes this game feel native on a family iPad is
plain web work, and one piece of it is urgent rather than cosmetic: **the
saves**. Safari's Intelligent Tracking Prevention deletes *all* of a
site's script-writable storage — localStorage included — "after seven days
of Safari use without user interaction on the site" (WebKit, first-party).
An active player's taps reset that timer, but a family that drifts away
for a few weeks comes back to a wiped songbook, silently, with no account
to recover from. The same first-party source says home-screen web apps are
deliberately exempt ("We do not expect the first-party in such a web
application to have its website data deleted"), and on iOS 17+ an
installed web app gets the full browser-class storage quota. So on iOS,
*Add to Home Screen is the save system's protection*, which turns the
web-manifest-and-icons work from a nicety into the highest-value mobile
task on the board. A service worker is not required for any of this
(Chromium dropped the requirement; iOS never had it) but an offline cache
is cheap at this bundle size and makes the game work in the back of a car.

The rest of the web-side findings: iOS Safari mutes the Web Audio API on
the ringer/silent switch (a WebKit-tracked behavior, with a newer
AudioSession API as the partial remedy), suspends it as "interrupted" on
phone calls, throttles requestAnimationFrame to 30 fps in Low Power Mode,
and caps rAF at 60 Hz even on 120 Hz ProMotion screens — so the frame loop
must be honest about variable timestep, which it already largely is.
Notched iPhones need `viewport-fit=cover` plus `env(safe-area-inset-*)` —
recommendation 2 below, shipped: `index.html`'s viewport meta carries
`viewport-fit=cover` and `Hud.ts`'s corner padding reads the four
`env(safe-area-inset-*)` values (see the "Findings from shipped work"
section's own convention — this line said "which index.html does not yet
have" from this file's original 2026-07-31 writing straight through to
2026-09-20/run 198, three months after the fix actually shipped, because
this summary paragraph was never revisited when the buildout list below it
closed). Touch-target floors are well
specified (WCAG 2.2: 24 px minimum at AA; Apple: 44×44 pt), and iOS
cannot lock orientation from a web page, so both orientations must simply
work. On Android the question is thermal and GPU spread, where the honest
finding is that only secondary practitioner guidance exists — and it puts
comfortable mobile scene budgets well below this game's ~730k triangles,
which the untested quality tiers were built to address and no phone has
ever validated.

The store question has a clean answer: **a store presence is a separate
track, and nothing on it is needed for the iPad-family audience.** Both
store paths require paid developer accounts (Apple $99/year, Google $25
once) — paid services CLAUDE.md forbids without a human — and Apple's own
review guideline 4.2 warns that an app which is "a repackaged website...
doesn't belong on the App Store," which is a real rejection risk for a
thin wrapper. Home-screen install delivers the app-like experience for
free. The split, concretely: manifest, icons, safe areas, persist(),
save export, audio-session handling, service worker — buildout, sized
below. Capacitor/TWA/store listings — separate track, blocked on human.

## Findings

### 1. Installability, and the save-eviction question (the critical one)

- Chromium install criteria: a manifest with `name`/`short_name`, icons
  (192 px and 512 px), `start_url`, `display`, served over HTTPS — and a
  service worker is explicitly **not** required for installability
  anymore ("While not a requirement for a PWA to be installable..."). MDN:
  https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable
  (fetched).
- iOS: Add to Home Screen works with **no manifest at all** and ignores
  installability criteria; a manifest still customizes the result
  (standalone display, name, icons). Since iOS 16.4, install works from
  the share menu in Chrome/Edge/Firefox on iOS too, not just Safari.
  Same MDN page. Practical note from code reading: index.html's only icon
  is an inline SVG favicon — iOS wants a PNG `apple-touch-icon`, so today
  an installed Wandering Bard gets a page-screenshot icon.
- **The eviction rule, first-party**: WebKit's ITP "deletes all of a
  website's script-writable storage after seven days of Safari use
  without user interaction on the site." Interaction (taps) resets the
  timer. Home-screen web apps keep "their own counter of days of use...
  We do not expect the first-party in such a web application to have its
  website data deleted," and WebKit asks for deletions there to be
  reported as bugs. WebKit blog (2020, still the governing statement):
  https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/
  (fetched).
- MDN's storage-eviction guide corroborates and updates: Safari evicts
  script-created data from origins with "no user interaction (clicks/
  taps) for 7 days" when tracking prevention is on (it is on by
  default); all of an origin's data is deleted together, so localStorage
  and IndexedDB share the same fate; and on iOS 17+ / macOS 14+ a site
  "saved as web apps on Home Screen" gets the browser-class quota (~60%
  of disk) instead of the embedded-view class (~15%).
  https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria
  (fetched).
- `navigator.storage.persist()` requests exemption from storage-pressure
  clearing; browsers "may or may not honor the request" — Safari and most
  Chromium browsers decide silently from the user's interaction history,
  no prompt. MDN: https://developer.mozilla.org/en-US/docs/Web/API/StorageManager/persist
  and the quotas guide above (both fetched). It is worth calling; it is
  not a guarantee, and nothing in the reached sources says it overrides
  the 7-day ITP rule for a non-installed Safari tab.
- iOS 16.4 also gave home-screen web apps Web Push, Badging, Screen Wake
  Lock, and Screen Orientation. WebKit blog:
  https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/
  (fetched). Push is banned here anyway (retention research, rejected
  list); Wake Lock is genuinely useful for a busk that asks for taps only
  every beat or two.

What this means for a game whose progress is localStorage with no
accounts: an engaged family is safe; a lapsed family on iPad Safari is
not. The mitigations, in order of strength: (a) make home-screen install
attractive and well-iconed, because installed = exempt per WebKit;
(b) call `persist()` once audio is unlocked; (c) give saves a no-account
escape hatch — an export/import string or file ("press this keepsake into
the songbook") — which is the only backstop that survives a cleared
browser, and fits the no-accounts constraint because it is paper, not
login.

### 2. iOS Safari runtime behavior: audio, frame rate, notch

- **Silent switch**: the Web Audio API is muted when the iOS ringer
  switch is set to silent — media elements are not. Tracked first-party
  as WebKit bug 237322 ("webaudio api is muted when the iOS ringer is
  muted"): https://bugs.webkit.org/show_bug.cgi?id=237322. The remedy is
  the Audio Session API — `navigator.audioSession.type = "playback"` —
  whose default "auto" type a WebKit engineer describes as initially
  ambient (i.e. mute-switch-affected). The API is Safari-led,
  explicitly "not Baseline"/experimental. MDN:
  https://developer.mozilla.org/en-US/docs/Web/API/Audio_Session_API
  (fetched; its compat table was not in the reachable excerpt, so no
  Safari version number is claimed here). One line of feature-detected
  code; for a music game aimed at children whose iPads live on silent,
  this may be the single most player-visible audio fix available.
- **Interruption**: on calls, dialogs, or leaving the page, Safari moves
  the AudioContext to a non-standard `"interrupted"` state; apps should
  watch `statechange`/visibility and call `resume()` on return, and
  there are reports of contexts sticking in `interrupted` until a fresh
  user gesture. Spec-issue thread (WebKit engineers participating):
  https://github.com/WebAudio/web-audio-api/issues/2585 and MDN
  BaseAudioContext.state:
  https://developer.mozilla.org/en-US/docs/Web/API/BaseAudioContext/state.
  The game already re-syncs its clock on visibility (App.ts) and
  excuses unplayable beats (performance.ts `wasUnplayable`), so the
  remaining work is only the audio-side resume.
- **Low Power Mode**: WebKit throttles requestAnimationFrame to 30 fps in
  Low Power Mode — first-party tracker, RESOLVED FIXED, shipped 2017:
  https://bugs.webkit.org/show_bug.cgi?id=168837. A kid's hand-me-down
  iPad is in Low Power Mode a lot. Consequence: beat judgement must stay
  fair at 30 fps (the 240 ms good window is ~7 frames at 30 fps — fine),
  and nothing should assume 60 ticks of rAF per second.
- **ProMotion**: rAF is capped at 60 Hz by default even on 120 Hz
  devices; 120 Hz exists only behind flags (secondary sources:
  https://motion.dev/magazine/when-browsers-throttle-requestanimationframe,
  https://birchtree.me/blog/how-to-enable-120hz-mode-in-safari-mac-iphone-and-ipad/).
  So 60 fps is the ceiling to design for on iOS; no work needed.
- **Notch / safe areas**: `viewport-fit=cover` in the viewport meta lays
  the page out edge-to-edge, and `env(safe-area-inset-*)` (ideally inside
  `max()`) keeps controls out of the sensor housing and home-indicator
  strip. WebKit first-party:
  https://webkit.org/blog/7929/designing-websites-for-iphone-x/
  (fetched). **Shipped**: `index.html`'s viewport meta carries
  `viewport-fit=cover`, and `Hud.ts`'s zero-sized probe element reads all
  four `env(safe-area-inset-*)` values and applies them as HUD padding —
  see the Honest Summary above. iPads have no notch but do have the home
  indicator; the same probe covers that case too.

### 3. Android spread, and what ~730k triangles means on a mid-range GPU

- The honest sourcing note first: no primary vendor source reached gives
  a triangle budget for mobile WebGL. What exists is practitioner
  guidance, consistent among itself: total scene budgets "under 500,000
  triangles for broad device compatibility," draw calls under ~50 on
  mobile, pixel ratio capped at 2, and — the important part — **thermal
  throttling**: sustained rendering degrades after 5-10 minutes on
  mid-range phones, so a first-minute 60 fps is not a verdict. Secondary:
  https://www.intelligentgraphicandcode.com/development/threejs-interfaces/performance,
  https://digitalstrategyforce.com/journal/how-do-you-optimize-threejs-performance-for-mobile-devices/.
  Treat the numbers as folklore with a consistent direction, not specs.
- This game's scene is ~730k triangles at 100 fps on the desktop GPU
  (STATE.md:186, measured live). That is above the folklore mobile
  budget even before thermals, which is exactly what the quality tiers
  exist for — `detectQuality()` (src/three/App.ts:71) drops foliage
  density to 0.45 and view distance to 180 m on 'low'. **No tier has
  ever run on a phone** (STATE.md already tracks this as
  blocked-on-human), and this research cannot substitute for that test.
- Two blind spots this doc originally found in `detectQuality()` were
  closed by task 174: old iPads are now detected via the UA's OS major
  version (`tierFor()`, `src/three/App.ts`) rather than the
  Chromium-only `deviceMemory`, so an iPad stuck below iOS 15 lands
  'low' instead of the old blanket 'medium'; and the 'low' tier now
  ships `shadows: false, shadowMapSize: 0` — no shadow map at all,
  rather than the 1024 px PCF soft map this paragraph originally
  described. What's still true: every Apple touch device from 'medium'
  up (an iPad Air 4 through an M4 iPad Pro) still reads the same tier,
  pending the real-device measurement `tierFor()`'s own comment flags as
  outstanding.
- Sustained-load framing for a walk that lasts 10-20 minutes: the
  thermal ceiling matters more than the first-minute fps. A
  double-resolution option — a "cool" mode the *human playtest* can flip
  (lower pixelRatio, shadows off) — is worth more than cleverer boot
  detection, because boot detection cannot see temperature.

### 4. Touch ergonomics for kids on tablets

- WCAG 2.2 SC 2.5.8 Target Size (Minimum), Level AA: pointer targets at
  least **24×24 CSS px**, with spacing/inline/essential exceptions; the
  stricter SC 2.5.5 (Enhanced, AAA) is 44×44. W3C:
  https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
  (fetched).
- Apple, first-party: "Create controls that measure at least 44 points x
  44 points so they can be accurately tapped with a finger."
  https://developer.apple.com/design/tips/ (fetched; the HIG
  accessibility page itself is JS-rendered and was not reachable as
  text — the design-tips page is Apple's own wording of the same rule).
  For children 5-9, 44 pt is the floor, not the target; bigger is
  simply kinder, and this game's main "target" is the whole screen
  (tap-anywhere beats), which is the best possible answer. The audit
  matters for the HUD: songbook, instrument picker, campfire buttons.
- Orientation: `screen.orientation.lock()` generally requires fullscreen
  and is "Limited availability" — not usable on iOS Safari. MDN:
  https://developer.mozilla.org/en-US/docs/Web/API/ScreenOrientation/lock
  (fetched). Installed home-screen apps can declare a manifest
  `orientation` on Android; iOS respects it only loosely. Conclusion for
  a road game: prefer landscape in art direction if desired, but both
  orientations must *work*, because on iPad Safari the game cannot
  refuse one. Kids hold iPads every way there is.
- Multi-touch/palm: `touch-action: none`, `user-select: none`, and
  callout suppression are already in index.html (the 2D-era work
  holds). The remaining kindness is already in the code: `pickBeat`
  charges nothing for stray taps, so a second thumb or a resting palm
  costs a player nothing. No new work identified beyond the HUD size
  audit.

### 5. The store question — why it is a separate track

- **Apple**: App Review guideline 4.2 (Minimum Functionality): "Your app
  should include features, content, and UI that elevate it beyond a
  repackaged website. If your app is not particularly useful, unique, or
  'app-like,' it doesn't belong on the App Store." Guideline 2.5.6
  requires WebKit for web content. First-party:
  https://developer.apple.com/app-store/review/guidelines/ (fetched). A
  Capacitor/WKWebView wrapper of this game is precisely the case 4.2
  warns about; acceptance would ride on added native value. Cost:
  Apple Developer Program **$99/year**, plus a Mac with Xcode to build.
- **Google**: the paved path is a Trusted Web Activity — the PWA runs in
  full-screen Chrome inside a Play-store app, verified via Digital Asset
  Links, generated by Bubblewrap. First-party:
  https://developer.chrome.com/docs/android/trusted-web-activity
  (fetched). A TWA *requires* the PWA install criteria (manifest +
  service worker + offline), so the buildout below is also the entire
  technical prerequisite for the cheapest store path. Cost: Play Console
  **$25 one-time** (fee figures corroborated only by secondary
  round-ups, e.g. https://splitmetrics.com/blog/google-play-apple-app-store-fees/;
  the first-party fee pages were not fetched).
- Both fees are paid services; CLAUDE.md forbids those without a human,
  and both accounts require a human identity anyway. PWABuilder's iOS
  packaging docs were unreachable (SPA shell only:
  https://docs.pwabuilder.com) — its claims are therefore not cited.
- The deciding fact: the target household does not need a store. An
  installed home-screen web app on an iPad is full-screen, iconed,
  storage-protected (finding 1), and free. The store buys
  discoverability and nothing this audience is missing.

### 6. What can be tested from this machine, honestly

- Chrome DevTools device mode is "a first-order approximation of how
  your page looks and feels on a mobile device" — it does not run code
  on mobile hardware, does not model mobile CPU/GPU, and Google's own
  recommendation for real answers is remote debugging on a physical
  device. First-party: https://developer.chrome.com/docs/devtools/device-mode
  (fetched). Good for: layout, safe-area rendering, touch-event
  plumbing, tier-forcing via UA/viewport. Useless for: fps, thermals.
- Playwright's WebKit is built from WebKit main "often before these
  updates are incorporated into Apple Safari," carries Playwright
  patches, and "doesn't work with the branded version of Safari";
  feature behavior varies by host OS. First-party:
  https://playwright.dev/docs/browsers (fetched). So Playwright WebKit
  on Windows validates *WebKit-family* rendering and JS behavior — the
  best engine coverage available here — but is not an iOS Safari
  verdict, and it cannot reproduce iOS audio-session, mute-switch, Low
  Power Mode, or GPU behavior at all.
- Verifiable from this machine, this run: manifest correctness
  (Lighthouse/DevTools), install flow on desktop Chrome, safe-area CSS
  under emulated notches, tier selection logic per spoofed
  capabilities, offline behavior of a service worker. Genuinely needs
  the human's iPad: every performance tier, thermal fade over a
  20-minute walk, silent-switch and interruption audio behavior,
  A2HS icon and standalone chrome, and whether 'medium' (the tier every
  iPad gets) actually holds frame rate.

## Recommendations, ranked

### Part of the buildout (web work, no permission needed)

1. **Web app manifest + real icons + standalone display.** 192/512 PNG
   icons (procedural — render the existing favicon mark to PNG at build
   time), `apple-touch-icon` link, `name`, `start_url` with the Pages
   base path, `display: standalone`, background/theme colours. This is
   simultaneously: the Android install path, the iOS icon fix, and —
   because installed apps are exempt from the 7-day eviction — the save
   system's armour on iPad. Size: one run.
2. **Safe-area handling.** `viewport-fit=cover` in the meta tag;
   `env(safe-area-inset-*)` via `max()` padding on the HUD layer only
   (the canvas should go edge-to-edge). Matters most in the standalone
   mode recommendation 1 creates. Size: small; same run as 1 or folded
   into any HUD run.
3. **Save protection beyond install.** Call
   `navigator.storage.persist()` once after first interaction (silent,
   no prompt on Safari/Chrome), and build the save-keepsake
   export/import — a copyable string or tiny file holding the songbook
   state. The only backstop that survives eviction, clearing, or a new
   device, with no account. Size: persist() is three lines; the
   keepsake is one run including UI.
4. **Service worker with precache.** The whole build is ~815 kB — one
   precache manifest away from full offline play (kids in cars; also a
   TWA prerequisite if the store track ever opens). Vite has
   well-trodden plugins; keep it to precache-plus-update, nothing
   clever. Size: one run, including the update-on-reload behavior.
5. **Audio session + interruption handling.** Feature-detect
   `navigator.audioSession` and set `type = "playback"` (mute-switch
   fix); on `visibilitychange`/`statechange`, nudge a non-running
   AudioContext with `resume()` tied to the next user gesture.
   Size: small; one run with tests for the state machine around it.
6. **Quality-tier hardening for the devices that will actually arrive.**
   Accept that every iPad reads as 'medium' (deviceMemory is
   Chromium-only); give 'low' a no-shadows variant; add a visible,
   human-friendly quality toggle at the campfire or title card so the
   playtest iPad can flip tiers without dev tools. Do **not** add
   mid-session auto-degradation — App.ts's stance against silent
   quality shifts is right, and boot detection cannot see temperature
   anyway; a hand toggle is the honest tool. Size: one run.
7. **HUD touch-target audit.** Everything tappable ≥44 pt equivalent
   (~59 CSS px at typical iPad scale is not required — 44 CSS px is the
   practical floor per the HIG's pt-to-px mapping at 1x), spacing per
   WCAG 2.5.8, both orientations laid out. Size: one run, mostly
   hudLayout.ts, which is already pure and testable.

8. **Boot CPU inside pillar 1** (added run 343's consolidation, from
   task 259's measurement). With 1-7 shipped, the open mobile gap is
   time to first note: the throttled-phone first visit takes 5.2-5.6 s
   to a credited tap, and ~2.85 s of that is CPU between the bundle
   arriving and boot finishing (parse, world generation, stage build).
   Bundle size is not the lever (the service-worker return visit, 0 kB
   over the wire, still takes 3.8 s). Measure the boot in-page, then
   defer or cheapen the part that owns it, with no visible pop. Target
   ≤4.5 s on the phone profile. Queued as task 261. **Run 344 measured
   it (task 261 piece 1):** of the ~2.85 s only ~2.0 s is the game's
   main-thread work, and two items own most of that: the first world
   stream (~0.7 s, building every loaded chunk's terrain, scatter and
   trees before frame 1) and the first draw (~0.9 s, three.js setting up
   21 shader programs and waiting on their link). The other ~1.4 s is the
   headless compositor waiting on SwiftShader. Fixes queued as tasks 262
   (stream the far chunks in over the first frames) and 263 (compile the
   shaders asynchronously before the first draw). **Run 345 shipped 262**
   (far chunks deferred): it saved only ~0.1-0.2 s, because the trailhead
   chunk itself owns ~0.45-0.5 s, mostly first-use tree and shrub geometry
   builds. That is queued as task 264, after 263. **Runs 346-348
   shipped 263-265** (status at the run-353 consolidation): the shader
   warm-up runs only where KHR_parallel_shader_compile exists, so
   headless proves only no regression; the trailhead's AO and the bard's
   now come from a dev-time table (phone `world-stream` ~0.5 → ~0.3 s,
   `bard` ~0.1 → ~0.04 s). main.ts now ends ~2.3 s into the phone first
   visit, ~1.8 s of it the bundle on the throttled link. What is left over
   5 s headless is mostly SwiftShader's frame-1 link and compositor wait,
   which a real phone does not have. **8 is closed as far as this machine
   can take it**; the real-phone number is a PLAYTEST Round 7 question.

Status at run 343: recommendations 1-7 all shipped (manifest and icons,
safe areas, `persist()` plus the keepsake, service worker, audioSession,
quality toggle, touch-target audit). The build has grown from the ~815 kB
recommendation 4 quotes to ~955 kB (276 kB over the wire), still a fifth
of the 5 MB pillar. 8 is the only open item.

Status at run 364: 1-8 shipped or closed as far as headless goes. The
build is ~986 kB (~294 kB gzipped), a fifth of the budget. New since 353
and not in the list above: taps judged at the heard beat and at the
touch's own timestamp (tasks 272-277, see the dated finding below).

Status at run 374: unchanged, 1-8 shipped or closed as far as headless
goes; the build is ~988 kB (~294 kB gzipped). New since 364 and not in
the list above: journal lines hold for their reading time (tasks
284-288) and tonight's page keeps off the fire at phone aspects (task
290, dated finding below).

Status at run 384: unchanged, 1-8 shipped or closed as far as headless
goes; the build is ~989 kB (~295 kB gzipped). New since 374: the
encounter has its own tall-screen framing (task 297), walking on cuts
cleanly onto the new road (294, 299), and met figures are checked for
occlusion on both phones (300; fix queued as 302). Dated finding below.

Status at run 395: unchanged, 1-8 shipped or closed as far as headless
goes; the build is ~995 kB. New since 384: met creatures stood where the
settled camera sees them (302), a gentle set-off after a meeting (304),
nobody-stood meetings keep the road in portrait (305), weather meetings
draw their weather close to the bard (307-310). Dated finding below.

Status at run 404: unchanged, 1-8 shipped or closed as far as headless
goes; the build is ~1007 kB. New since 395: sky meetings drawn in the
settled shot's free sky (313-315), glow-beetles as a close low field with
a near-lens fade (317), heron and hares figures checked on 390x844 and
844x390 (318, 320). Dated finding below.

Status at run 414: unchanged, 1-8 shipped or closed as far as headless
goes; the build is ~1011 kB. New since 404: the camera carries the bard's
step onto the camp seat (325), and the resting swing hurries round his
back (328). Both were measured on 390x844 and 844x390 over pinned days.
The settled portrait camp frame still overlaps bard and fire (330, fix
queued as 332). Dated finding below.

### Separate track (store/native — needs a human first)

- **Google Play via TWA** is the cheap, honest path *if ever wanted*:
  $25 once, Bubblewrap around the already-required PWA, no code fork.
- **Apple App Store** is the expensive, risky path: $99/year, a Mac,
  Capacitor or similar, and a genuine guideline-4.2 rejection risk for
  a wrapper without added native value.
- Neither is needed for the iPad-household audience once
  recommendations 1-3 land; the store buys discoverability only. The
  right sequencing: finish the buildout list (it is also the TWA
  prerequisite), then let the human decide whether discoverability is
  worth accounts and fees.

## Findings from shipped work (appended by consolidation runs)

- 2026-09-19 (runs 187-194, folded in by the run-195 consolidation): this
  file's recommendation 7 (the HUD touch-target audit) is about tap-target
  *size* for touch input — it says nothing about players who need a
  keyboard or a screen reader, because that audience wasn't in scope when
  this file was researched. Runs 187-194 built exactly that: `Hud.ts` and
  `freePlayScreen.ts` both got keyboard/screen-reader reachability
  (`bindRowActivation`, focus order, `aria-label`s, Escape-to-dismiss) plus
  `prefers-reduced-motion` support (WCAG 2.3.3), self-originated three
  separate times (runs 187, 193, 194) because the idea backlog was empty
  each time rather than because this file asked for it. The gap this
  leaves: recommendation 7 should be read as "touch ergonomics only" going
  forward, not "input accessibility" — a future refresh of this file that
  wants to track keyboard/AT support as its own line should treat the
  195-197 arc as the buildout's starting point, not a one-off.

- 2026-11-25 (run 342, task 259): **pillar 1 re-measured on the 3D road,
  and the throttled-phone first visit is just over 5 s.** First credited
  tap (a real hit on the walk's tune, read from game state) via
  `tools/first-tap.mjs`, headless Chromium + SwiftShader against
  `vite preview`. Unthrottled: 2.6-3.2 s first or return visit. Phone
  profile (1.6 Mbps / 150 ms RTT, CPU 4×): first visit 5.58 s at 360×740
  and 5.20 s at 664×390; return visit (service worker warm, 0 kB over the
  wire) 3.8-4.0 s. Breakdown of the 360×740 phone first visit: 276 kB
  over the wire arrive by 1.74 s; boot (parse + world generation + stage
  construction) ends at 4.59 s, so ~2.85 s of CPU; first frame 4.99 s;
  first credited tap 5.58 s (the rest is the first note reaching the
  line). The download is not the problem: the worker removes it entirely
  and the return visit is still 3.8 s. **Boot CPU is.** Caveats: the
  container's CPU is not a desktop's, so 4× of it is pessimistic, and
  SwiftShader says nothing about a phone GPU's frame rate (shader compile
  cost on a real GPU could go either way). The Phaser-era number this
  replaces was 0.7-1.3 s (task 58). Fix queued as task 261: find where the
  ~2.8 s of boot goes before deciding what to defer.

- 2026-11-26 (run 344, task 261 piece 1): **where the boot goes.** In-page
  `performance.mark`s (`src/core/bootMarks.ts`, printed by
  `MARKS=1 node tools/first-tap.mjs`), 360×740 phone first visit, typical
  of three runs (664×390 within ~10%): bundle in 1.75 s, `main` 1.80 s
  (module evaluation ~50 ms), App constructor +0.10 s, road generation,
  skyline and world constructor together +0.03 s, the Bard +0.11-0.13 s,
  travellers, notes and fields +0.06 s, **the first world stream
  (`world.update` building the loaded chunks: terrain, scatter, trees)
  +0.65-0.75 s**, HUD and tune +0.03 s, so main.ts ends at ~2.9 s. Then
  **the first draw +0.85-0.94 s** (the CPU profile puts most of it in
  three.js program setup and `getUniforms`, which waits for each of the
  21 programs to link). Then a ~1.4 s gap before frame 2 that is not the
  game at all: a Chromium trace shows the compositor's `Commit` doing a
  `GLES2::ReadPixels` and blocking in `CommandBuffer::Finish` while the
  GPU process (SwiftShader, unthrottled CPU raster) finishes frame 1. That
  readback exists because headless has no GPU compositor, so it says
  little about a phone, where the same moment is the driver's own shader
  compile. Frames 2-4 then take ~0.3 s apiece for the same reason. Lesson
  for the research: task 259's "~2.85 s of boot CPU" was a fair first
  read of `boot − js` but mixed the game's JS with a GPU-process wait;
  in-page marks are what separate them. Real levers: the world stream
  (pure JS, scales with CPU) and the first draw's program setup.
- 2026-11-26 (run 345, task 262): **deferring the far chunks bought less
  than the marks suggested.** The constructor now builds only the bard's
  chunk and its neighbours (2-3 of the 8-11 in the window) and the rest
  stream in one per frame; throttled-phone shots at frame 2 and
  unthrottled shots at 0.5 s and 3 s match main's, so no visible pop.
  But `world-stream` fell only from 0.65-0.75 s to ~0.5-0.55 s (one run
  read 0.76 s; container noise is real). Temporary per-chunk marks
  showed why: chunk 0 costs ~0.45-0.5 s by itself (terrain 0.05, scatter
  0.2 with grass 0.07 and shrubs 0.1, **trees 0.33**), chunk 1 ~0.07 s,
  and each far chunk 0.01-0.03 s. The far chunks were cheap all along
  because they carry little scatter at that LOD. Chunk 0 is expensive
  because it is the first to ask for each cached geometry (tree species x
  `TREE_VARIANTS` = 4, shrub shapes), so it pays for building them.
  Lesson: an aggregate mark ("the world stream") hides a first-use cost
  inside "the nearest chunk". Mark per item before choosing the cut.
- 2026-11-26 (run 346, task 263): **headless Chromium cannot show the
  parallel-compile win, and without the extension a warm-up is a small
  loss.** `renderer.compileAsync` before the loop starts, with the scene
  compiled while the finishing pass's offscreen target is bound (three
  keys programs on the target: tone mapping is off inside it). With
  KHR_parallel_shader_compile faked in the page, the 16 warmed programs
  are exactly the ones frame 1 uses (frame 1 adds only 2, the shadow
  depth pair) and the picture is pixel-identical. But headless SwiftShader
  does not offer the extension under any flag tried, and there three's
  `isReady()` is true at once while the link wait moves to the first
  draw's uniform fetch: warm 0.23-0.33 s, then frame 1 still 0.72-0.94 s
  on the phone profile, about the same total or worse. So the warm-up
  runs only where the extension exists (Chrome on Android and desktop,
  per three's docs) and is skipped elsewhere. Its real-device effect is
  unmeasured here; it belongs on the human playtest list. Lesson: a
  shader-compile fix is judged on real hardware or by the code path,
  and a headless number can only prove there was no regression.
- 2026-11-27 (run 347, task 264): **the trailhead's first-use cost was
  the AO bake, and a deterministic bake can be done at dev time.** Timed
  in Node: `bakeVertexAO` is ~90% of building a tree (a broadleaf ~10 ms
  warm, ×4 variants ×2-3 species on chunk 0, ×4 on the phone profile).
  Speeding the ray caster up was tried first (a plane pre-reject and a
  uniform grid, both exact): only ~10% in a fair same-process A/B, because
  a broadleaf vertex keeps ~15 candidate triangles out of 220 and the work
  is already small per vertex; reverted. What worked: the bake's answers
  for the 23 scatter/tree shapes are stored in `aoTable.generated.ts`
  (20 kB raw, 16-bit), keyed by a hash of positions + normals + index +
  every bake parameter, so a changed shape misses and bakes live (never
  wrong, only slow), and a test fails when the table is stale. Phone
  profile `world-stream` 0.50-0.55 s → 0.27-0.36 s (target 0.25 s, not
  quite). Lesson: before optimising a hot deterministic function, ask
  whether its output can be shipped instead of computed.
- 2026-12-02 (runs 355-360, tasks 272-277, recorded at the run-364
  consolidation): **on a phone, the judge has two clocks to get right,
  and this note didn't predict either.** (a) The audio clock is when sound
  is computed, not heard: `outputLatency` is ~40 ms on a desktop and
  150-250 ms on Bluetooth and many Android phones, past the tap window,
  so the staff ran ahead of the ear. `tuneNowMs` now subtracts the heard
  offset (clamped to 0.3 s, re-settled per frame). (b) A tap waits in the
  event queue behind the frame being drawn (74-144 ms measured headless),
  so it was judged late; the handler now judges at `event.timeStamp`
  (clamped to 200 ms). Headless proofs: `tools/heard-clock.mjs` 8/8 vs
  0/13, `tools/input-lag.mjs` 11/11 vs 0/11. Lesson: on mobile, "the
  game feels off" can be two honest latencies stacking, and each is a
  number the browser already reports. Whether it feels right on a real
  phone with real headphones is a PLAYTEST Round 7 question.
- 2026-12-06 (runs 366-373, tasks 283-290, recorded at the run-374
  consolidation): **a small screen is also a slow read.** Two things the
  note did not predict, both found by playing on the phone profile
  rather than reading code. (a) Journal lines held a fixed time per call
  site, so a 48-word line took five lines of a phone card and went in
  9 s, while the player's eyes were on the staff. Holds are now a
  reading time (`readingHoldSec`: 1 s plus 200 wpm, capped at 16 s; the
  research gave no rate for divided attention, so 200 is a slow pick and
  a PLAYTEST question). (b) A layout comment ("the left margin is the
  page's") was true at 16:9 only; on a phone the page covered the fire.
  `tools/camp-page.mjs` now checks four viewports. Lesson: any HUD
  placement that assumes where the world is on screen needs a check at
  portrait and landscape phone sizes, not only the desktop screenshot.
- 2026-12-09 (runs 376-383, tasks 293-300, recorded at the run-384
  consolidation): **portrait is where framing faults live.** Every
  camera fault this stretch found was worst, or only present, on a phone:
  the met animal off-screen in portrait (tablet partly, landscape and
  desktop never), the walk-on's first frame with the bard off the left
  edge, a dog half behind a waymark post in landscape. All were found by
  playing on phone viewports with headless pass/fail tools
  (`meeting-frame.mjs`, `walk-on.mjs`, both now run on four viewports
  and, for meetings, ten seeded days). Lesson: the four-viewport check is
  the default for any camera or placement change, and a fault seen on one
  seed is sampled over several days before it is called fixed.
- 2026-12-13 (runs 385-394, tasks 302-311, recorded at the run-395
  consolidation): **ask what the settled camera will see, not the current
  one.** Placing a met creature by the walking camera's view missed
  occluders, because the encounter camera settles metres away; asking
  from `CameraRig.settledPosition` fixed it (302). Leaving a meeting
  showed the same lag in reverse: the bard walked across a portrait frame
  for the second the camera took to turn back (304). Lesson: on a tall
  screen the framing has less slack, so anything that moves during a
  camera blend is checked across the blend (`meeting-leave.mjs` samples
  the first seconds), not only at rest.

- 2026-12-16 (runs 396-403, tasks 313-320, recorded at the run-404
  consolidation): **a landscape phone loses small ground things first.**
  The hares' ring and the otter's river both failed on 844x390 before
  390x844: the low, wide shot puts ground detail at a grazing angle where
  verge tufts and distance eat it. Lesson: for anything on the ground
  smaller than the bard, check landscape first; if it fails there, move
  it closer or record it unshown rather than add a framing for one line.

- 2026-12-19 (runs 405-413, tasks 325-330, recorded at the run-414
  consolidation): **one day's road is not the road, and portrait is
  where camp framing breaks.** The probes follow the real date, so run
  408's day swung clear of a fault that run 409's day showed (the fire
  hidden for about 1 s). Only pinning days and seeds (`DAYS=6`, 24
  seeds) showed the rule: it happened on camps pitched left of the road,
  every time. The settled overlap (330) did not follow the road's side.
  It followed how low the flame sat on a portrait screen. Landscape
  crossed by no more than 1 px. Lesson: a camera probe on a seeded world
  reports over several pinned days on both phones before anyone calls it
  fixed or broken. When a fault only shows on some days, look for the
  rule that decides which ones before changing anything.

## Blocked on human

- Real-iPad playtest of the three quality tiers (STATE.md already
  tracks this): fps on 'medium', thermal behavior over a full walk,
  Low Power Mode feel at 30 fps.
- Real-device audio check: silent-switch behavior with and without
  audioSession `playback`; interruption recovery after a call/Siri.
- A2HS walkthrough on the family iPad once the manifest lands (icon,
  standalone chrome, saves surviving a week untouched).
- Any store presence: creating Apple/Google developer accounts is a
  paid service and an identity decision — human-only, and only worth
  raising after v1.0.

## Source access notes

Reached directly (fetched): WebKit blog on ITP's 7-day storage cap and
the home-screen exemption; MDN on installability, storage quotas and
eviction, StorageManager.persist, Audio Session API (compat table not in
the reachable excerpt — no Safari version numbers are claimed), screen
orientation lock; WebKit bug trackers 168837 (Low Power Mode 30 fps rAF,
RESOLVED FIXED) and 237322 (Web Audio muted by ringer switch); WebKit's
iPhone X safe-area post; W3C's WCAG 2.2 target-size Understanding doc;
Apple's design-tips page (44 pt rule, Apple's own words) and App Review
guidelines (4.2, 2.5.6, 4.7); Chrome's TWA overview and DevTools
device-mode limitations; Playwright's browsers doc. Reached only as
search summaries (secondary, flagged as such in-text): mobile triangle/
thermal budgets, ProMotion rAF capping, store fee figures. Not reached:
Apple's HIG accessibility page itself (JS-rendered; the design-tips page
substitutes with equivalent first-party wording), PWABuilder's iOS docs
(SPA shell only — no PWABuilder claims are cited), and first-party fee
pages for the developer programs (fees cited from consistent secondary
round-ups). Nothing in this file is quoted from a source that was not
reached.

## Finding, run 419 (2026-12-21): a framing fix must re-measure the mechanic

Run 417 reframed the portrait busk to hold the crowd and passed every check it
had, all of them about people. It had pushed the staff off the left edge: a
note was visible 1040 ms before its beat instead of 1800, at about half its
size. On a narrow screen every subject is paid for by another, so a camera
change is judged first on what the player must read to play
(`tools/note-lead.mjs`), then on what it was meant to improve.

## Finding, run 424 (2026-12-23): the store track is now licensed

The human set Android first, then iOS, as the goal and approved Capacitor. The
"separate track, blocked on human" advice above is therefore out of date as to
*building* the apps. It still holds for accounts, payment, price and
submission. Apple's guideline 4.2 (no repackaged websites) is still a real
risk, and is a reason to do haptics, offline, interruptions and native saves
properly before the iOS build.

## Finding, run 432 (2026-12-23): count shader programs, not just time

Each large program cost about 65 ms to link here, one after another, and a new
one appearing mid-walk is a hitch. Three.js makes a program for every distinct
set of defines, so options that only select data belong in uniforms. Starting
links early bought nothing without `KHR_parallel_shader_compile`: the browser
puts each link off until its result is needed, and preparing them costs the main
thread as much as it saves.

## Finding, run 444 (2026-12-24): measure contrast at every hour

A see-through reading surface borrows its contrast from the world behind it. Ours
was approved on daylight frames and sat at 1.1 to 1 at night. WCAG's figure for
graphics is 3 to 1. With a moving sun, check the worst hour, not the usual one
(`tools/staff-contrast.mjs`).
