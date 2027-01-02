# DESIGN — Wandering Bard

## v1.0 for mobile (human-set direction, 2026-12-23)

This section is the current target and wins over anything below that
disagrees. The rest of the file still explains the game and why it is so.

**The promise.** A cozy walk you play with one thumb, on your phone, a few
minutes at a time. Walk it for a month and you can read a line of music.

**Who it is for.** Unchanged: a parent who plays it for pleasure and a child
of five to nine it gets handed to. When they disagree, the child wins. The
child may not read words yet, so no step may depend on reading a sentence.

**Where it runs.** An installed Android app first, then iOS, held upright.
Landscape and tablets must work, but portrait is what gets designed. It works
fully offline. The web version is the demo and the test build.

### What a player does

**First minute.**
- The road is on screen and the first note can be tapped within 5 seconds.
- Nothing is asked first: no menu, name, permission or settings.
- They are *shown* what to do: the first note waits at the barline until it is
  tapped, then the tune moves. Words may repeat this, never carry it.
- By the end they have played one phrase of a tune they know, and heard that
  it was them playing it. They see it too: the lane flowers ahead for each note (run 532).
  After its first few notes the tune says its name, with a picture; so does every tune after it (run 561).

**First day.**
- One leg takes 5 to 7 minutes and ends at a campfire, in one sitting.
- Whoever is met, the next note stands waiting on the staff to be played to them (run 568). At a view too (run 570).
  What stands there is another thing each walk: five take turns, and none comes back within five walks (run 597).
- On the way: one busk, one view and one or two meetings, never a crowd of
  new ideas.
- Stopping halfway is safe. A call, a locked screen or a swipe away costs
  nothing, and the walk resumes from where it was.
- He walks up to the fire, round the log, and sits down; nobody is put there (run 631). On the festival's night he walks in and stands, and the stage comes into view as he does (run 634).
- The fire says three things: what you played (every tune, as a picture; run 573), that a festival is ahead, and
  what tomorrow's road looks like. That road waits however many days it takes to come back (run 594). Then it lets you go.
- Its tunes stay low on the staff: seven places, middle C to the C above (run 578).
- Two tunes on the way to the busk, and there the first of them again, for people (run 543). It does not come a third time (run 584).
  A tune draws breath for a bar after every half minute or so: a written rest, and birds to look up at (run 572).
- Between the stops somebody may come the other way, and waves if the tune is going (run 541). People and animals to be met are seen from 90 m off (runs 585, 586). By the river, the lane crosses it (run 554).
- At least one line of a tune has been *found* on the staff, not only tapped.

**First month.**
- The first three legs climb the staff: low, then the middle, then up to high G. After that the land underfoot picks first (run 578)
  from half of the twelve tunes: none is heard on two legs running, and each comes back the leg after (run 596).
- Walking about three days a week, they reach the Festival of the Long Road
  (13 legs) and play the songs they carried, from its stage, to the people they met (run 523).
  It comes round again every 13 legs, with other songs and people (run 528).
  After the first, each of the next seven legs sets out with a new tune, from Book Two, and plays it at the busk (run 580).
  In its key a note says what it sounds, F♯ and not F, and that evening's fire asks for one (run 582).
- Most letters have faded from the notes they meet often.
- They can name the notes from middle C to the G above the staff with no
  letters shown. This is the claim the whole game stands on. Only a person can
  confirm it, so until one has, we say "designed to teach", not "teaches".
- They have a tune of their own choosing that they are learning, or one the
  family added.
- An instrument is found at fires 1, 2, 4, 7 and 10 (run 497): one at a time, in every week. The next road's sign holds it out (run 499).
  The roads from fires 3, 6 and 9 hold out a cloak the purse can pay for (run 654).
  Fires 3, 5, 8 and 11 have a sky to look up at instead (run 509).
- A busk has other people at it than the three before it: four companies take turns, one of each outline (run 600).
- They keep meeting somebody else: nobody they have just met comes again for ten or more meetings (run 525), and then they know him (run 530).
  Whoever it is waves him off, and is there until he is past (run 551).
  A meeting is with a person or an animal at least eight times in ten (run 498), and every time for the first three legs (run 574).
  When it is only weather, each note lights and lifts what is in the air, and flies up to the first star (run 576).

### How it really teaches

A tap on the walk proves timing, not reading: anyone who knows *Mary Had a
Little Lamb* can tap it blind. So v1.0 rests on three things together:

1. **The walk shows.** Position, letter and sound arrive together, hundreds of
   times, and the letters fade. A long note stays as long as it sounds (run 623). This only works if the staff can be *read* at
   arm's length on a phone: level lines, clear spaces, notes that do not cover
   each other. That is a teaching requirement before it is an art one.
2. **The fire asks.** Practice, where you find the next note on a big still
   staff, already exists behind the songbook. In v1.0 each campfire offers one
   short line of the tune just walked, to find by thumb. It can be skipped, it
   is never marked, and a wrong note only sounds. **Shown, then asked** (run
   434): a dot shows a place the first time, and when it comes back only its name
   is given. On a later night a name that was enough is asked for at once, with no dot (run 648). Another line each night (run 487), and none a second time before the festival (run 607). A name that was not enough is asked again at the next fire that can, once, and every place is asked for within the month (run 645). It is the fire's bright button until it is found or left; then "Walk on" is (run 569).
   Then a tune heard on three roads, its letters gone, is asked for by heart, chosen or not (run 529).
3. **A meeting leaves room to recall** (run 571). Nothing is timed there, so a half-known note stands bare for a moment
   and then its letter comes. Whoever taps sooner finds the letter left on the paper behind the tap. Day one is as on the walk.

No new mechanic. Both exist today; v1.0 makes the first legible and brings the
second to where players already are.

### Done means

All of these, on the installed Android app:

- [ ] First tap counted within 5 s of a cold start on a mid-range phone.
      (Lab stand-in: `tools/first-tap.mjs`, phone profile, first visit.)
- [ ] On a 360-wide portrait screen, neighbouring staff lines at the barline
      are at least 10 px apart and the next note to tap is never covered. At every
      hour a coming note stands at 3 to 1 or better against its paper.
      (Lab stand-in: `tools/staff-contrast.mjs`.)
- [ ] A first-time player taps in time within 30 s without reading a word.
- [ ] A leg takes 5 to 7 minutes of steady play.
- [ ] Every control used while walking is in the lower half of the screen and
      at least 48 px tall. Sound can be turned off (run 433).
- [ ] A call, lock, app switch, unplugged headphones, the back button and
      being killed in the background each lose nothing.
- [ ] Fully playable in aeroplane mode from the first launch.
- [ ] Steady frame rate and no uncomfortable heat over a 20-minute walk.
- [ ] No ads, tracking, accounts or network calls. The privacy page says so.
- [ ] The human has played it on a real phone, and a child has reached a fire.
- [ ] Store listing, icon, screenshots and forms ready; only the account, the
      price and the submit button are left.

iOS is done when the same list holds there.

### What v1.0 leaves out

New biomes, instruments, encounters, creatures and Book Two tunes; any further
rendering work beyond faults and speed; cloud saves; multiplayer; notifications
of any kind. There is already more game here than a new player meets in a month.
What is weak is the first ten minutes and the staff itself.

## Concept

You are a bard walking an endless road. You don't stop to fight anything or
manage a stat sheet — you just keep playing. The road scrolls past at a
walking pace; you keep a single melody going by tapping a beat in time as it
arrives, and as long as you keep the tune alive, the bard keeps walking,
coins land in the case, and the scenery drifts from one cozy vignette to the
next (a sleepy village, a forest at dusk, a riverside camp). Miss too many
beats and the tune fades out — the bard stops walking and busks quietly in
place until you pick the rhythm back up. There is no game over. There is
only the walk.

**And the walk teaches you to read music.** (v0.2 direction, human-set,
2026-07-25.) The lane the notes travel down is a real treble staff. Every
marker is a real note sitting at its true pitch position, carrying its
letter name, sounding at its written pitch — and when you tap it, you play
it. A kid who plays this game is doing a motor task they already understand
(tap to the beat) while position ↔ letter ↔ sound quietly bind together in
the background. Nobody is quizzed. Nobody fails. They just walk the road
enough times, and one day the notes have names.

## Two ways in (v0.5, human-set, 2026-07-26)

The road above is still the game. But the human set two directions on
2026-07-26 — *"we need to be able to choose a single song to learn rather
than having songs rotate"*, and *"if there's another idea besides the
walking bard as a way to learn, go for it"* — and both are now built.

**Choose a song.** Rotation is right for a long walk and wrong for learning
a piece: repetition is the entire mechanism by which the letters come off a
note. A songbook entry pins one tune, and that tune plays on every pass
wherever the road goes. (The 2D game also settled the road in the tune's
home biome; the 3D road of v0.6 has its own fixed geography and never
carried that over — corrected here in run 324.) "Wander" gives the
rotation back.

**Free play, and practice.** The walk hands you notes and asks for timing.
This document has always been honest that a tap proves timing rather than
reading — knowing how the tune goes tells you when to tap whatever is
written. So the second way in is the inverse: the staff spread out big and
still, every position labelled, nothing scrolling, nothing that can be
missed. You point at a line or a space and hear what it is.

With a song chosen it becomes **practice**: that tune as a list of positions
to find, a pip marking the next one, and a wrong note that sounds and costs
nothing. This is the only place in the game where *reading the staff* —
rather than remembering the melody — is what moves you forward, and it is
therefore the only place that closes the gap the Pedagogy section admits to
below.

*Honesty note (run 315 consolidation, updated runs 316-322; re-checked run 323):* free play is
live — the ladder in the songbook's *Make a song ♪* screen — and since
run 316 so is **guided practice**: with a tune pinned, that ladder opens
with a gold pip on the tune's next note, a right tap moves it on, a wrong
tap only sounds, and the last note chimes and wraps home. Since run 317
the found notes are written out left to right, a line at a time
(`practiceLine`, task 234). Since run 318 the unguided **by heart** tier
is built too (task 235): *play by heart* sends the pip away; three wrong
taps in a row bring it back for the next four right notes (quick to help,
slow to withdraw — `byHeartTap`), and nothing counts or grades the
misses. Practice as described here is now whole. Since run 319 (task
236) a keyed Book Two tune is practised **in its key**: its sharps and
flats sit on their letters' rungs (they had been silently dropped), and
while practising every rung sounds and names its letter as the signature
alters it (F♯ in G) — the ladder plays what a key signature means.
Since run 320 (task 237) it also *shows* it: the key signature is written
at the staff's left end while practising (`practiceSignature`, the walk's
engraving positions), and the written line gives that room up.
Since run 321 (task 238) the songbook's door says so: with a tune pinned
the row reads *Practise this tune ♪* instead of *Make a song ♪*, and since
run 322 (task 239) it sits on page one, right under *Wander the songbook*.

Two rules hold across both. Free play never feeds the learning model: a note
the child picked is not evidence they can read one the game picked, and
fading letters on the strength of poking about would corrupt the only signal
the scaffold has. And finishing a tune gets a chime and a ripple, not a
score — the no-fail stance cuts both ways, and a game that celebrates loudly
has started grading quietly.

## The road in three dimensions (v0.6, human-set, 2026-07-28)

A human set a new direction on 2026-07-28: build the wandering road as a
low-poly 3D world with painterly, storybook stylisation — *A Short Hike*'s
readability with *Spiritfarer*'s warmth — in Three.js, browser-first. Along
with it came the scope that road should carry: a procedural **daily road**
shared by every player, **busking** as the performance mechanic, **instrument
unlocks** with distinct voices and identities, **variable-reward encounters**,
**idle busking**, and a **campfire** as the day's anchor.

This is the largest change the project has taken, and it is worth being
precise about what it does and does not throw away.

**What is kept.** The whole brain. `beats`, `song`, `songs`, `songMeter`,
`notation`, `scaffold`, `biome`, `coins`, `distance` are pure TypeScript with
no rendering in them, and they carry forty runs of tuning and 279 tests. They
are the reason this is a rebuild of the *presentation* rather than a new
game. The no-fail stance, the no-grading stance, the retrieval-without-
examination pedagogy, and the rule that the notation is never allowed to be
musically wrong all survive intact and still constrain everything below.

**What is replaced.** Phaser, and every 2D drawing routine that depended on
it. A parallax stack of five planes is the correct answer to "how do you
suggest depth in 2D" and the wrong answer to "how do you build a world you
walk through".

**What changes about the mechanic.** The single lane becomes a single lane
*in the world*: notes travel toward the bard along the road rather than down
a screen. The input is unchanged — one tap, no combos, no difficulty select —
and the windows get **wider**, not narrower, because "rhythm-lite" is the
brief and because a forgiving window is what lets a player look at the
scenery. Missing is still free.

**The one thing that must not drift.** The walk is the game. Encounters,
instruments, idle progress and the campfire are all *readouts of the walk*,
in exactly the way scenery and coins were readouts of the tune in v0.1. The
moment any of them becomes a system the player manages instead of a thing
that happens to them, this document has been broken.

### Art direction, restated for 3D

The v0.2 rule — *the world is cool and quiet; warmth belongs to the bard and
the music* — was written for flat fills on a dusk-coloured 2D road, and it
does not survive contact with a sun. It is replaced, not deleted; the intent
behind it (warmth is earned, not ambient) carries forward as the rule that
**the warmest light in any frame comes from the music or the fire**.

The standing rules for the 3D world:

- **One lighting model, no exceptions.** Every solid surface runs the same
  shader; since run 421 (human-set) it is physically based, and the colour
  script below still decides what colour the light is. The fastest way to make low-poly 3D read as an asset pile
  rather than an illustration is to let two objects be lit by different rules.
- **Shadows are coloured, never grey.** Unlit faces take a cool tint from the
  sky and a warm bounce from the ground. This single substitution is most of
  the difference between "flat" and "painted", and it is what makes dusk work.
- **Silhouette before detail.** Readability at a glance beats polygon count
  everywhere. A fresnel rim in the sky's colour separates shapes from the
  background; there is no outline pass, because outlines read as comic-book
  rather than painting and cost a phone a full-screen pass.
- **The sky is the light source.** Sky, horizon, sun, fog and bounce are one
  palette moved by one call. Nothing in the world is allowed to pick its own
  light colour.
- **Texture is generated, never shipped.** World-space noise for colour, and
  since run 421 code-built normal/roughness maps for relief. Assets
  stay procedural (the CC0-or-procedural rule is unchanged, and it is also
  what keeps the bundle a fraction of the 5 MB pillar).
- **Cream is still the notation's**, and the furniture still may not borrow
  it. That rule was a real hierarchy failure once and it is not repealed by
  a change of renderer.
- **Post effects never touch the notes.** Temporal AA and motion blur run
  before the staff is drawn; reduced-motion turns the blur off.
- **Nothing flashes, nothing shakes.** Feedback is gentle: a hit blooms, a
  miss softens. There is nothing in this game that should shake a camera.

### Definition of done for v0.6

- Opens directly into the walk, playable within 5 seconds, no login, no menu.
- The road is procedurally generated from the UTC day and is *provably* the
  same for every player on that day, covered by tests.
- Busking works end to end: approach a spot, perform with rhythm-lite input,
  earn coins and delight, leave. No fail state anywhere.
- At least six instruments, each audibly and visibly distinct, unlocking on a
  pacing that is generous rather than grindy.
- Encounters along the road with a reward distribution that is mostly small
  and occasionally lovely.
- Idle busking accrues while away, tapers honestly, caps, and never punishes.
- A campfire rest scene anchors the end of the day.
- Time of day advances with distance, not wall clock, so the light is
  narratively meaningful.
- Runs smoothly in a browser on a mid-range phone; bundle well under 5 MB.
- `npm test` and `npm run build` green; deploys via the existing CI.

## The walk is played, not watched (v0.8, human-set, 2026-07-31)

A human watched the 3D game live and set the next direction with three
observations and two goals. The observations: during the walk there are no
notes anywhere (they exist only at busk stops), the walk's audio is
literally filtered noise (the adaptive music only exists while busking),
and the riverside has no river. The goals: *"the goal should be being
active to be able to move, and other side quest things as you're moving"*,
and *"a game where kids/users can learn the songs they want"*.

This is not a new mechanic — it is v0.1's core mechanic restored in 3D.
v0.6 quietly made walking automatic and inputless, which DESIGN.md's own
"one core mechanic" section never sanctioned. The corrections:

1. **The walk carries the tune.** Notes scroll along the songboard *during
   the walk*, not only at busk stops. Tapping in time keeps the tune alive;
   the tune keeps the bard walking. Stop playing and the bard slows to a
   stop and noodles quietly in place — no fail, no punishment, walking
   resumes the moment the rhythm does. Busk stops remain as denser social
   moments (audience, coins, delight), not as the only place music exists.
2. **The bard is always playing.** Walking music = the player's melody on
   the current instrument plus the adaptive layers, with ambience mixed
   *underneath* as air, never as the foreground. A game about a bard in
   which the default soundscape is noise is broken by definition.
3. **Choose the song you're learning.** The songbook choice (v0.5) comes to
   the 3D game: a diegetic song pick pins the tune the road plays, because
   repetition is how the letters come off the note. Wander gives rotation
   back. Same rules as v0.5: free choice never feeds the learning model.
4. **The riverside has a river.** Real water in the world, not just rut
   puddles.
5. **Encounters are small side quests.** Travellers and moments along the
   road can ask something tiny of the player and pay off in delight —
   optional, missable, never gating the walk.

Three more, set later the same day watching the build:

6. **The notes come at you.** *"I kind of like the idea of the notes coming
   at you from the front and you have to hit it when it reaches the bard."*
   This is what the v0.6 section above already promised ("notes travel
   toward the bard along the road rather than down a screen") before the
   implementation settled on a roadside board. The staff becomes a lane in
   the world: a receding ribbon over the road carrying real notation toward
   a barline at the bard. The pedagogy is untouched — positions, letters,
   pitch height and note values all survive; only the geometry of arrival
   changes.
7. **You can see events coming.** A stop should announce itself down the
   road before you reach it — a lit signpost, listeners already gathered at
   a busk spot, campfire smoke on the evening sky — so walking toward
   something is anticipation, not surprise.
8. **Stakes, not failure.** The human floated *"perhaps the ability to
   fail."* Resolved as: *moments* can be failed — a side quest can be
   missed, an opportunity can pass, a busk nobody plays draws nobody (since
   run 464 a crowd only ever gathers; it used to drift away) — but the walk itself never fails and nothing is ever taken
   away. This keeps real consequence (what you play determines what the
   road gives you) without reintroducing the anxiety the pedagogy section
   forbids: a child can lose a chance, never progress.

## The true goal (v1.0 direction, human-set, 2026-07-31, grilled to shared understanding)

Shaped in a one-question-at-a-time session with the human; each decision
below was explicitly confirmed.

**Who it is for.** The household — a parent who plays it like A Short
Hike and a child (5-9) it gets handed to, on the same walk. When a
feature helps the adult but confuses the child, **the child wins the
tie-break**. The pedagogy is the defensible identity; the premium cozy
craft is what makes the adult respect it enough to hand it over.

**The destination.** The bard is walking to the **Festival of the Long
Road** — 12-15 legs (campfires) away — where they perform the songs the
player actually carried. The arc is measured in **walked days, not
calendar days** (hybrid pacing): the first leg on any calendar day is
the shared daily road everyone walks; walking on past the campfire opens
a **moonlit road** (seeded day+leg, deterministic, just not communal).
The campfire's craft makes stopping feel complete; nothing gates an
eager Saturday.

**The end goal is playing without the notes.** The mastery ladder —
*learning it → know it → by heart* — runs on two surfaces: on the road,
a well-known song's note heads fade to ghosts and then to a clean staff,
kept alive from memory (rhythm recall), with a stumble gently bringing
the notes back (quick to help, slow to withdraw, one level up; since run 617
each tune sets out written and the notes leave as it is played); in
practice, *by heart* means unguided pitch-finding — playing the melody
by choosing positions yourself. At **each campfire the player may
attempt the song they carried without the notes** — rehearsal for the
festival, no-fail, journalled warmly. The festival is performed from the
by-heart book. "By heart" is a *song's state, not a child's score*: the
page's ink quietly stops being needed; no badge, no fraction, ever.

**Musical accuracy is inviolable.** E sounds exactly like E; if the game
ever writes C-sharp it sounds exactly C-sharp (equal temperament,
verified to the cent by the harness); engraving is never wrong; register
shifts are octave-only so the letter is always the pitch class heard.

**Book Three: the songs you bring** (human-set 2026-08-01; shipped,
ROADMAP 176-178, door out run 330). Families add their own songs, made
in free play (*Make a song ♪*: tap a tune onto the staff, name it, walk
with it) or imported from MIDI/MusicXML. Everything stays local and goes
through the same engraving rules as the shipped songbook. The *Your
songs* shelf holds eight; a family makes room by letting one go (× on its
row, an armed in-row "let “…” go?  yes", worded as a send-off, never a
loss). As built, making or importing a tune is open from the first walk,
not only after the festival (it is free play, and needs nothing the road
teaches first); the shelf itself appears once the first tune is saved.
The pedagogy's safety argument
(fading is safe because the child already knows the tune) is best
satisfied by a song the family chose. Audio transcription is rejected on
principle: it mis-transcribes often enough to mis-teach, and the
notation is never allowed to be wrong. ROADMAP v1.3 carries the tasks.

**After the festival, the choice** (autonomy is the design): an
invitation to **Book Two** that *shows what it would teach* — real key
signatures and accidentals, correctly engraved and exactly sounded — or
freely revisiting any Book One song, choosing songs at will, or simply
walking on. Book One stays naturals-only C-major; growth is a new
volume, not a breaking change. Book Two's shelf (seven keyed tunes in six keys as of
run 307) opens the same night, and the invitation says so. Each shelf row
names its key after the title ("in B♭", run 308), small and upright.

**The first five minutes' promise, sequenced:** minute one is the tune
working under your fingers (no front-loading, straight into the walk);
the **first campfire** (5 to 7 minutes in) is where the journal opens,
the festival is named, tomorrow's road glows on the horizon, and
the fire asks for one line (run 434; playing by heart is offered after it,
once a tune is carried). Stated success metric: a new household reaches
the first campfire in one sitting, sees the festival named, and wants
tomorrow's road.

**A sign at the roadside** (run 438; it replaced a small title card): somebody
coming back finds the road ready to play and a sign with its name, one new
thing and the way to the festival. Coming back costs no tap. A brand-new player
gets the road's name in one line instead.

## The road home (v0.9 direction, human-set, 2026-07-31)

The human asked for the game to become one "users want to come back to,"
grounded in research rather than instinct, and for that research to stay a
living part of the project (CLAUDE.md pillar 5). The founding note is
`docs/research/retention-design.md` — primary-sourced (Wordle, Animal
Crossing's real-time design, Sky's returning spirits, Duolingo's own
streak research and its critics, self-determination theory, the Project
Horseshoe coziness report) and ranked against this game's constraints.
Read it before building anything that touches returning-player behaviour.

The stance it supports: **the return must be a ritual the player is glad
they kept, never a hook they resent.** Anticipation is the kind version of
the appointment; absence becomes story, never debt. Concretely, the queued
work (ROADMAP v0.9): the campfire closes today's page and shows
tomorrow's road on the horizon (the seed is knowable — render the
silhouette); the sharedness of the daily road becomes visible (roads get
names; an optional campfire postcard shares presence, never performance —
Wordle's exact rule); songbook pages wear in with care (keyed to diary
facts only — the learning model stays invisible, a page that got prettier
as letters faded would be a grade in costume); encounters leave mementos,
not checklists (no counts, no empty slots, missed rarities recur — Sky's
stance); returning gets a welcome-back beat while absence costs nothing;
and one device can hold two bookmarks, because for an audience of
five-to-nines the retention target is the household.

**Rejected on principle** (binding, from the research's own list): streak
counters of any kind including "kind" ones, daily login rewards and
appointment decay, one-time-only content, near-miss staging on rares, any
visible fraction or "mastered" state on learning content, accuracy
comparison in sharing, re-engagement nags, and idle earnings that decay.
These retain players in the literature; they are what "addicting" is NOT
licensed to mean here.

## The one core mechanic

**Single-lane rhythm tapping.** Beat markers scroll toward a hit line at a
steady, gentle tempo. Tap (or press a key) when a marker crosses the line.
Hits keep a "song meter" full; the bard walks forward and the procedural
backing track layers up. Misses drain the meter; below a threshold the bard
stops walking (but never fails permanently) until the player taps back into
rhythm. That's it — one input, one lane, one meter. No combos, no multipliers,
no difficulty select. The only depth is in the tempo/pattern variety fed to
the player as the road changes scenery, and in how good it feels to lock
into the beat.

Everything else in the game (scenery, coins, distance, unlockable
backdrops) is a *readout* of how well you're keeping the tune, not a
separate system competing for the player's attention.

## Pedagogy (v0.2 — "the road teaches the scale", 2026-07-25)

Audience: kids (~5–9) meeting written music for the first time — and
anyone else, because none of it gets in the way of just playing.

**Stance: retrieval without examination.** The mechanic stays exactly what
it was — one lane, one tap, timing only. Every note is simultaneously
*seen* (its true position on a real staff), *named* (its letter, in the
note head), *heard* (the backing loop plays the written pitch), and — on a
hit — *played* (the player's pluck sounds it an octave up).

But exposure alone is not learning, and this is the correction that
defines v0.4. A letter printed in every note head *forever* is a crutch: a
child can read the letters fluently and never once encode the position, so
the position→name association is never retrieved and never consolidates.
**So the letter is a scaffold, and scaffolds have to fade.**

It fades in **time**, not in opacity. As a staff position becomes
familiar, its letter arrives later and later in the note's 1800ms flight —
present from spawn, then 1350ms before the line, then 950, 600, and
finally 350, the floor (`SUPPORT_LEAD_MS` in core/scaffold.ts). A
half-transparent letter would still be perfectly readable and would teach
nothing; a letter that arrives 850ms late buys 850ms of genuine attempted
recall, and at the floor the child has ~1450ms of blank flight. That silent naming, followed
by the letter surfacing, is a retrieval-and-confirm loop — the testing
effect, without ever externalising an answer the game could mark wrong.

The safety rule that makes it humane, and which must never be traded away:

> **Fade the prompt, never the answer.**

Every letter surfaces *before* its note reaches the line — even at full
fade, the lead floor (350ms) is comfortably wider than the hit window
(±90ms). So the answer always lands on a bright, upright note the child is
still about to play, and missing costs exactly what it cost before — a
dimmed note and a little meter — never information.

This is stronger than the reveal-on-strike and reveal-on-miss handlers the
code also carries, and it is what actually runs: instrumenting a real
90-second walk found 86 letters revealed, every one of them on the
scheduled mid-flight path, none from a strike or a miss
(`tools/reveal-check.mjs`). The handlers are unreachable backstops. That
matters because the weaker version is a trap — a letter that only appears
*after* a miss appears on a note that is already dimmed, already scrolling
away and already fading out, visible for about 400ms at declining opacity.
The relationship between the two constants is therefore a tested contract
(`scaffold.test.ts`, "the answer always beats the tap"), not a coincidence:
tightening the fade to make the game harder must not quietly downgrade the
promise.

**Songs they already know are what make this safe.** If a child knows how
*Twinkle* goes, the pitch is free even when the letter is gone; they are
never stuck, never anxious, and never unable to play. That frees the whole
note's flight for the one genuinely new thing on screen: the symbol at its
position. Fading like this would be reckless with generated melodies. It
is only defensible because the songbook is thirteen tunes a child can
already sing.

**What the game can and cannot know.** A tap proves *timing*, not reading —
it is confounded by melodic memory, by repeated phrases, and by the fact
that steady tapping hits most quarter notes anyway. So the fade is a
**dosage schedule driven by exposure** (and, since run 437, by places found by
name at the fire), not an assessment, and the model
never claims to measure what a child knows. It does refuse one kind of
exposure (run 445): a note hit among stray taps, or late, still sounds and pays
but takes no letter away, because drumming hits everything and looks at
nothing. And since run 447 a note that goes by while somebody is playing takes back
one of that day's steps, so a letter goes only from a place played more often than
missed. A new place moves one step in its first sitting; a place known before moves
faster. A letter comes back after needing the dot at the fire, or days away. The
honest limit: this game can teach note names to a child who attends; it
cannot make a child attend.

Still true, and still non-negotiable: no quizzes, no "name this note"
prompts, no wrong answers, no score, and nothing about the model is ever
displayed. The only visible sign of progress is the staff quietly starting
to look like real sheet music.

**What v0.2 teaches, deliberately scoped:**

1. **The staff itself** — five lines, notes live on lines and in spaces,
   higher on the staff = higher pitch (the ear confirms what the eye sees,
   every beat).
2. **Letter names A–G, naturals only.** The whole game lives in C major /
   A minor: no sharps, no flats, no key signatures. Every melody note is a
   white key with a one-letter name. Where a tune is transposed to sit in a
   different part of the staff, the transposition is chosen so that the
   melody still needs no accidental — Twinkle and London Bridge centre on G
   but never touch F, and Old MacDonald centres on F but never touches B,
   so no key signature is required and none is written. A transposition
   that *would* need one is not allowed in; the songbook tests enforce it.
2b. **Note values** (v0.3): eighth, quarter, dotted quarter, half, whole —
   drawn correctly (filled vs hollow heads, stems, flags, augmentation
   dots) and felt as the time until the next note.
2c. **Rests** (v0.3): a written silence is a symbol, not an empty gap. A
   rest scrolls down the staff like anything else, but nothing sounds and
   nothing is tapped — which is exactly what it means. *Hot Cross Buns*
   carries the first one, a beat of breath at the end of each phrase.
3. **Middle C's ledger line** — the iconic first lesson of every beginner
   book, met as a real thing the low notes wear.
4. **Stem direction** (passive exposure only): notes at or above the
   middle line point their stems down, below point up. Never mentioned,
   always correct — the game's notation is simply never wrong.

**The curriculum is the songbook.** (v0.3, 2026-07-25 — this replaced
generated note patterns, which taught positions but were nothing anyone
could hum. Grown from one tune per biome to four across tasks 48-60; this
section described the original three until run 203 caught the drift.)
Each biome plays a set of real, public-domain tunes a child is likely to
already know, and the sets are ordered so the walk is at once a tour of
real music and an ascending tour of the staff:

- **Village Dusk** — *Mary Had a Little Lamb*, *Hot Cross Buns*, *Row,
  Row, Row Your Boat*, *This Old Man*. C major, low register. The
  founding tune, *Mary*, sits around middle C so the ledger line is met
  in the first bar.
- **Forest Dusk** — *Twinkle Twinkle Little Star*, *London Bridge*, *Are
  You Sleeping?*, *Here We Go Round the Mulberry Bush*. G major,
  mid-staff; stems begin to flip.
- **Riverside Camp** — *Ode to Joy*, *Jingle Bells*, *Old MacDonald Had a
  Farm*, *The Itsy Bitsy Spider*. C major up an octave, upper staff.
  *Ode to Joy* keeps the only dotted rhythm of the founding three — the
  advanced vignette the set grew up around.

The first three legs play the sets in that order whatever land they cross (run 578): village; village, then forest
after the busk; forest, then riverside. From the fourth leg the twelve take turns by halves, two
of each set a leg (run 596): the land picks first from its own two, then from a land today's road never comes to.
Recognition is still the point: a child who already knows how *Twinkle*
goes has something to attach the symbols to, which a generated phrase can
never offer. The road loops (task 35), so every biome's set returns in
order, forever — spaced repetition with zero menus.

**Note values, without changing the input.** Real songs need quarter, half
and whole notes, and drawing them correctly is half of learning to read. A
half note is *not* held down — it simply takes twice as long to arrive, so
its length is felt in the waiting rather than in the finger. One tap per
note, always. That keeps the one core mechanic exactly as it was while
adding the second axis of notation for free.

**Considered and rejected:**

- *Color-coded note names* (Boomwhacker-style): breaks the art direction,
  and color knowledge doesn't transfer to real sheet music. Position and
  letter do.
- *Quiz/recall modes* ("which note is this?"): a second mechanic and a
  failure state — both against the pillars. Covert retrieval plus an
  unconditional reveal (see Stance) recovers most of the testing effect
  without ever externalising an answer, which is the whole trick: the game
  cannot evaluate the child, therefore it cannot fail the child.
- *Fading the letter by opacity* rather than by time: a 40%-alpha letter is
  still legible, so it produces no retrieval at all — just a uglier game
  that teaches exactly as much.
- *Treating a hit on a letterless note as proof of reading*, and driving
  the fade off a mastery estimate: the inference is invalid (melodic memory
  and steady tapping both produce hits), and building on it would
  confidently strip help from a child who never looked at a letter.
- *Showing progress* — a "notes you know" collection, badges, a lit-up
  staff: the obvious motivator, and exactly what would convert companionship
  into performance, create a score, and make every restoration of help
  legible as a loss.
- *Rhythm values as held taps*: a hold would change the one input.
  Superseded in v0.3 by writing note values as *spacing* instead — same
  teaching, same single tap (see "Note values" above).

**Solfège (do-re-mi) labels** (task 191, shipped across runs 169-172):
built as an opt-in toggle, not a locale switch — letters stay the
default, since beginner books here use them first, but a family can flip
free play's label toggle to solfège and the walk staff's note ribbon
relabels too, live, mid-walk. What was once listed above as "worth
considering later" turned out not to need choosing between the two: both
coexist, the child's own preference decides.

## Tone

Cozy, unhurried, warm. Soft pixel-art silhouettes, a muted pastel palette
that shifts with time-of-day-per-biome, chiptune/procedural instrumentation
that sounds intentional even when generated. No fail states, no punishing
feedback (no harsh buzzers or red flashes) — a missed beat just lets a note
drop out of the tune, which is disappointing in a "the song lost its
harmony" way, not a "you lost" way. The game should feel like it wants you
to relax, not perform.

## Art direction, 2D era (adopted 2026-07-25, tasks 30–32; superseded for the world by v0.6 above, and kept because its notation and hierarchy rules still bind)

One rule: **the world is cool and quiet; warmth belongs to the bard and
the music.**

- The warm palette (tunic rust, coin gold, cream) is reserved for the
  bard, the musical notation, and anything lit by human warmth — village
  windows, the riverside campfire.
- Each biome's world is a cool dark-dusk palette (plum, green, blue):
  sky lightest, scenery silhouettes darkest, road band in between.
- Everything the player reads or touches is musical notation: beat
  markers are real quarter notes on a real staff (v0.2 — correct pitch
  position, letter in the head, stem direction right), the coin is
  stamped with a note, the mute toggle is a note. If a future element
  needs an icon, it comes from the same songbook. Because kids are now
  learning from it, the notation is never allowed to be *wrong* — cute
  is fine, incorrect is not.
- **Cream is the notation's, and nothing else's** (2026-07-27). Note
  heads, letters, staff lines and the clef own `0xe8d9c0`. Anything else
  that needs to be bright takes gold — the coin, the lit windows, the
  bard's buckle, the song meter. This started as a real hierarchy
  failure: once the meter got a full-width row of its own it became the
  largest and brightest thing on screen, in exactly the colour a child is
  meant to be reading. Whatever the teaching surface uses, the furniture
  cannot borrow.
- **The world has five planes, and one of them is in front of the road**
  (2026-07-27): stars 0.08, far ridge 0.19, scenery 0.45, road 1.0, near
  verge 1.35. Until the fifth existed nothing moved faster than the
  surface the bard walks on, and below the road there was nothing at all —
  the camera's background colour, which is the sky. A road has to be lying
  on something.
- All art is Graphics-drawn procedural shapes — flat fills, soft
  silhouettes, tiny accent lights. No image assets, no outlines, no
  gradients (the one exception: a faint radial glow is allowed around
  literal light sources like the campfire).
- Feedback is gentle, per the Tone section: a hit makes the note pulse
  as if plucked; a miss just dims it to mauve. Nothing flashes red.

## What makes it distinct

Most rhythm games are about accuracy under pressure (many lanes, punishing
combos, fail-and-restart). Wandering Bard strips rhythm gameplay down to a
single, forgiving lane and reframes "performance" as "companionship" — you're
not scoring points, you're keeping a traveling companion's song alive as
they walk somewhere peaceful. The walk itself (procedurally sequenced
biomes/vignettes) is the progression system, driven entirely by the one
mechanic, with no menus, upgrades, or currency spend loop layered on top.

## Definition of done for v0.1

- Loads and is playable (first beat tappable) within 5 seconds on a cold
  load, no login/account.
- Single-lane rhythm mechanic implemented: beat spawn → scroll → hit
  window → hit/miss → song meter response, fully covered by headless
  Vitest tests (timing math, hit-window logic, meter drain/fill).
- Bard sprite walks/idles based on song-meter state; road background
  scrolls at a speed tied to walking state.
- At least 2 distinct scenery biomes that the road transitions between
  based on distance traveled.
- One procedural backing loop (Web Audio, generated or CC0 samples) that
  layers a new instrument/voice in as the song meter rises, and drops
  layers out as it falls.
- Touch input works on a real mobile viewport (tap anywhere = beat input),
  keyboard/mouse works on desktop.
- Bundle builds under 5 MB, deploys green to GitHub Pages via the existing
  CI/deploy workflow.
- No menus, no login, no save system required to reach "playable" — the
  game opens directly into the walk.

## Changelog

- **2027-01-02, run 654.** **The purse is asked about again** (M240). Days 6 to 12 played in two halves, 360x740. Nothing broke, nobody was met twice, and every day gave something. What was dull: the purse went from 450 to
  1242 and he walked every day in the same red. The sign held a cloak out on one road only, after the third fire, and whoever tapped the first note there was never told again. Now it does so after fires 3, 6 and 9, which
  give no instrument, and shows the dearest one the purse can pay for that isn't his. Three times and no more, and never to a purse that can't pay. On other days it still names the lands.
  Rejected: every road until one is bought (that is nagging), and a mark on the purse (a red dot by another name). CUT: nothing.
- **2027-01-02, run 653.** **The next tune comes at once after a stop** (M239). After the last note at a meeting or a view a tap did nothing for 5.3 to 5.7 seconds. The staff was sent away and waited 1.4 s for the
  camera to climb, a rule from when a meeting's shot was low and had no staff in it (run 466); since runs 568 and 570 it has one. The paper now stays and the next tune's first note comes onto it as he walks on, still
  crossing all of it: 3.0 to 4.0 s, of which the last note ringing and a look at who was met are half. Past a view the tune's name is up sooner too, so a first line finished under it is not answered by birds; the next one is.
  Rejected: a shorter flight for that first note, which leaves less time to read it. CUT: the wait, and its constant.
- 2027-01-02 (run 651) — **Quick notes stand apart** (M237). Every tune's closest pair was measured from what is really drawn, at 360 px. On the hand drum an eighth touched the next note in This Old Man, Row Your
  Boat, Clementine and Amazing Grace (0 to 0.3 px of paper between them); on the lute the least was 0.3 px. Now at least 3 px on the drum and 7 px on the lute. A note's place is its timing and did not move: the tail
  and the ledger line are slimmer, a note swells only in the last sixth of its flight, and one shorter than a beat not at all. Rejected: a slower drum (its pace is its character) and fewer notes in view (less time to read).
  CUT: the busk line "Nobody walked past while you played", which reads as nobody coming.

- **2027-01-02, run 650.** **A tune's name leaves the view alone** (M236). He plays to the castle, sets off, and two seconds later the next tune's name lay across its tower. While the building stands ahead the name now
  hangs at the top of the glass, in the corner it is not in: the left, 98 walks in 100. Upright the purse waits for it, as at a busk. Rejected: waiting till he is past it, which is twenty seconds or more, by when a child
  has heard the tune and wondered. With the largest words its edge may still touch a roof. CUT: nothing.
- **2027-01-02, run 649.** **What a view looks at is stone up close** (M235). The five places were drawn to be seen from fifty metres, and the lane goes on past them: from twenty the castle's tower, the bell
  gate and the arches were blank grey slabs ending on the field in a ruled line. A few stones now show in each wall, in groups, as a mason leaves them, and none by a window; the castle's towers have a wider foot, as the mill had; grass grows
  up against all five, but not on a doorstep. From the view the outlines are what they were. The cost is one draw and at most 3,200 triangles, for the one place a walk has. Rejected: courses all over, which at fifty metres is a shimmer. CUT: nothing.
- **2027-01-02, run 648.** **A name found is recalled the next time, not shown again** (M234). Days four to six, played: E was found by name
  each night and shown with its dot again the next, because only a letter gone from the walk was asked for outright. In the simulated month a
  beginner's thirteenth fire asked for 0.4 places and showed 3.1. Recalling on a later day is what makes it stick, so a place whose name was
  enough the last time has no dot first (1.5 asked, 2.1 shown); one that was not enough is shown first, as often as it takes. Between lines with
  the same claims, the one asking for more of them wins, so a missed name still comes back as soon as before. A name unanswered for seven
  seconds wears the "tap here" ring, for whoever can't read the question. NOTHING CUT.
- **2027-01-02, run 646.** **The old woman has a face, and everybody has shoes** (M231). At the second day's busk her hood, shawl and skin were one straw colour, so by day her head was a yellow box with two dots. She is bareheaded now, in silver
  hair with a knot on top, which no one else at a busk or on the road has; rejected: a deeper hood, which would have made her the first day's old woman again. Everybody standing ended in two bare sticks: they have shoes that step with the legs, and the two sent to bed are barefoot. CUT: nothing.
- **2027-01-02, run 645.** **A name got wrong comes back soon** (M232). Days five to eight played as a child who finds half the names. The fire chose its line by the place known least, and counted finds but never
  misses, so for a slow child a missed name was asked at the next fire 31 times in 100, and 44 within two; now 51 and 63 (simulated month; a steady player 39 to 67). It comes back once, then rests, so nobody is held to one hard note.
  A place no fire has asked for has an equal claim, and every walker simulated is now asked for all twelve in the month (low F had missed 6 beginners in 100). Rejected, measured: missed names always first (new places waited too long, low F 78 in
  100), and asking them without the dot (worse still). Nothing new is shown or said. CUT: nothing.
- **2027-01-02, run 644.** **The two sent to bed are dressed for it** (M230). "Two children, sent to bed, have come down to listen", and one wore a sun hat and the other a cap. They have nightgowns to bare shins, hair and no hats; the bigger holds a candle, the smaller a rag rabbit by one ear. The gown replaces the skirt and has no waist, which is what says bedtime at phone size. They come to the festival so, and should.
- **2027-01-02, run 643.** **Nobody at a busk is met again as a stranger** (M229). On the third day the farmer (white shirt, beard, straw hat, a pole) left the busk and 150 m on was the charcoal burner who
  "has not spoken in four days". The farmer is now a woman in butter yellow and a blue scarf with a sheaf of wheat. A test holds every busk look apart from every meeting look by outline or by cloth, and it
  found three more: the night post was the first busk's traveller (now post yellow, which also shows at night), the tinker two of the pedlars (now a cap), and the bigger child the girl with plaits (now white). CUT: the hay rake.

- **2027-01-01, run 638.** **Wood grain runs the long way** (M224). The grain is drawn for upright things, so on anything lying down it ran across: the bridge's boards read as fur under the bard, and every fallen
  log in a wood was hooped like a barrel. A surface now says which way it lies (`lies` in `surfaces.ts`), and the vertex shader turns it; nothing is added per pixel. Reviewed: day one played whole at 360x740 and day
  two to its busk. Weakest: the cart (M225), the seated elder (M226), grass inside the fire's ring (M227). CUT: nothing. Rejected: turning all wood, since posts and staffs were right.

- **2027-01-01, run 637.** **The ground is whole in the first picture** (M223). Every opening, day one too, showed smooth, dull ground round the bard for two to three seconds while the grain of all eight
  materials was made between frames. The ground's alone is now made first: while the shaders link, or right after the first frame, under the fading hat. The first tap is as soon as before (4.1 s in the lab, both).
  A far lone tree had also been building a leaf shader of its own; it shares the woods' now, one program fewer. Rejected, measured: a worker (it cannot start while the road is being built), and making
  all eight faster (the same time on a cold start).

- **2027-01-01, run 634.** **He walks in to the festival** (M220). On the night the month leads up to he was put beside the fire in one frame, facing out of it, and on an upright phone was then gone
  from the picture for two seconds. His place was also the camp lantern's. He now leaves the lane as at any fire and stops behind the log's end, and the lanterns, the stage and the two who wave come into view as
  he does. The page waits till he has stood 2.5 s. Over eight roads at 360 wide his hat stays within 0.8 of the half-width and the fire never leaves. Rejected, measured: turning the shot as at the other fires (he went to 1.5).

- **2027-01-01, run 632.** **What a busk's people bring is in the picture** (M219). On the second day, when the gardener came first, the basket stood in front of the goose-boy's goose: a quarter of boy
  and bird was covered on an upright phone. The goose goes to his other side there, and stands closer to his heel everywhere, since at the frame's edge it was cut in half. The same new measure found
  the farmer's rake and the angler's rod cut at 390 wide (a fifth of each man past the side at worst); both hold them closer now.

- **2026-12-31, run 625.** **All three pilgrims show on any ground** (M208). The first went pale over deep in run 621; now she wears sky over teal and the old man lilac over plum, with a white
  beard, so each is told apart by colour. Over the same 18 places their worst went from 23% to 47% clear (her) and 33% to 71% (him), and a skirt is a skirt at sunset instead of one pale column.
  By day she stands out a little less in the middle case (68%, from 73), by rather more colour. Rejected, measured: her top nearly white, which gained one place in a hundred and made her the first pilgrim again.

- **2026-12-31, run 624.** **A broken shader can't be merged** (M211). Tests and the build read a shader as a string, so a slip in one went green and would have reached a phone as
  a black bard or a black screen. The pull request's check now opens the built game upright at all three picture qualities, goes along the road, to a busk, the fire and the
  festival, and fails if any of the 33 shaders in the code does not compile, or was never met. The old `shader-check.mjs` stays off the gate: it never went to the fire, so the
  fire's own shaders could have been broken under it.

- **2026-12-31, run 623.** **A long note stays on the staff while it sounds** (M210). The worry was a staff with nothing on it, which a new player may take for a game that has stopped.
  Timed over the first walk, busk and all, it was never two seconds: about half a second after each long note on the lute, and by the tempo about twice that on the bells. The cause was worth curing anyway. A whole note is heard
  for 2.6 seconds and was gone from the paper in 0.4, like the shortest one. Now a hollow note, two beats or more, stands just past the barline with its letter until
  it has died away, and a long rest stays for as long as it is quiet. So how long a note is can be seen as well as heard, and when every note is played the staff is never
  bare. Rejected: notes that come in from further off (the whole scroll would be slower or more crowded) and a bar drawn to show the length (it is not notation).

- **2026-12-31, run 622.** Cut: **the near ground's two-tone mottle** (M209). It was made so that wide screens had no flat foreground. From behind the bard on an upright phone each
  patch, a metre wide, lay as a flat dark oval, and rows of them crossed the ruts like puddles in the first picture. Half strength and a finer grain were tried beside it: neither
  added anything the ruts, the grass and a wood's sun pools do not already give. One noise sample less on the largest surface.
- **2026-12-31, run 620.** **The staff is a sheet of the songbook's paper** (M207). A first leg was played whole at 360x740 as a beginner who misses three notes in ten.
  What looked poorest was the thing looked at most: the staff was a grey, see-through veil, darker by day than the grass, with ruts and the bridge's planks
  showing between its lines like lines of their own, while every name and page was clean cream. Now it is the same cream, all but solid, and brighter while the sun is up. The notes' heads stand
  at 5 to 1 or better on a phone (4.1 before), the lines at 5.5 (3.8). By night it is as dim as it was. Light added to cream is nothing, so what answers a
  tap changed with it: a spark is now a bright grain with an edge in the instrument's own colour, and the ring round a waiting note is ember, not gold. A missed note is a shade
  darker, so its letter can still be read. Rejected: crisp edges to the sheet (a hard edge a space above the top line once read as a sixth line).

- **2026-12-31, run 619 (M206).** Upright, his hat and the elbow he plays with covered the near side of whoever was met near the road: at worst 73% of a child showed, 76% of a pilgrim,
  81% of the fiddler. *The place moved, not the shot*: on a tall screen nobody is stood nearer the road than 1.02 rad off his heading (0.85 before), and a company, with the nine hares, at 0.98.
  Everybody now shows 93% or more at every place they can be given; a wide screen is as it was. The walk turns a hair further to a company, as its last member is further round.

- **2026-12-31, run 618 (the review).** Day one played whole at 360x740 (six minutes, no fault heard or seen in the tune), day two and days 14 and 15 stop by stop (M202).
  The three weakest: (1) at some views with an opening, farmhouses filled the arches or the bell gate and the two made one lump. *Done* (M203): on those legs
  the houses past the view stand across the lane; 3 views in 60 days, now none. (2) A sign with a long title still ran edge to edge at 390 px when it only just fitted.
  *Done* (M204): there is always bare lane each side. (3) The old teacher was the old woman of the first busk to the last stitch, met as a stranger. *Done* (M205): teal, with a
  gold hood. She stands out less than in plum (66% clear, from 81), and well over the floor. Next: people half behind the bard (M206).
  Rejected: moving houses on every leg, which took half of them from the side a phone sees; the teacher in cream, a chess piece on a plinth; and, as in run 600, people
  already met turning up at a busk. That was built again this run, from a stale copy of main, and dropped. NOTHING ELSE CUT.

- **2026-12-31, run 617.** **A tune known by heart sets out written** (M201). The second week was played whole (M199, legs 6 and 7 with saves of five and six
  fires): nothing in it needed fixing. What nobody had seen was a tune chosen in the songbook and walked with until its letters were gone, because the saves
  the tools made for "the second month" gave each place a strength of 0.85 out of 40, a beginner's. Played with a true one, the staff went blank within a second of
  setting out and again after every bar's rest, with nothing to come in on, and one slip brought all the ink back for the rest of the verse. The fire
  had been cured of this in run 529. The walk and the festival now go by the same rule (`LeavingInk`), as far as the tune has earned: written at first, gone after
  about eight notes in time, a step back for a slip, faint after a rest. Rejected: a row on the fire's page saying which letters are gone (see "Showing progress").

- **2026-12-31, run 616.** **A missed note gives way to the next one** (M200). A note that goes by slows down past the barline, so when a quick note
  was missed the next one arrived half on top of it: 0.55 of a head apart in *Row, Row, Row Your Boat*. Now the coming note pushes it along, always a
  head clear (1.08), and it goes out early if there is no room left before the clef. Nothing before the barline moves. Rejected: fading it at once
  (its letter is the answer, and has to be seen). **M197 closed with no change**: counted over 120 months of walking, somebody who catches seven notes in
  eight ends the day with nothing on a place in 0 to 3% of cases, only where it came ten times or fewer; every place but low F still loses its letter by the
  ninth walk. Low F is in two tunes of twelve.

- **2026-12-31, run 614.** **No bough hangs over a meeting** (M195). On 2 of 31 meetings over sixteen days a tree nine metres from the eye had only its lowest
  boughs in an upright phone's picture: big, sharp and dark over the people met. Both were in the first three days. Such a tree is not
  planted now; one that stands whole behind them stays. 0 of 31, and 0 of 18 on other days. Rejected: shrinking it to fit (nine metres off, it would have to be a bush on a stick).

- **2026-12-31, run 613.** **Whoever is met stays in the picture too** (M194). On an upright phone everybody he met, animals too, went off the right edge as
  he halted: for 1.4 to 4.1 seconds at twelve meetings out of twelve, on day one as well. Now the shot turns half of the way to them over the last nine
  metres, to the one furthest round if they are several, and lets go exactly as the meeting's own shot comes in; the busk's does the same. The last of three
  pilgrims still touches the edge for half a second. Rejected: turning further (it added up with the meeting's shot, went past them, and his hat
  covered a face for a second) and letting go by its own clock (it swung back).

- **2026-12-31, run 612.** **Whoever waits at a busk stays in the picture** (M193). The task said the bard's hat hid them. It does not: on 30 roads,
  on two screens, their face was never behind it. What a phone did lose was the last step. As he halted the first listener swung out to the
  right edge and back, and a pedlar's cart was nearly half as far again out as the edge, for over a second. Now the shot turns toward them over the
  last five metres, the way the busk's own shot is about to go, so the two are one movement. Only on upright screens; a wide one has the
  room. Rejected: standing them further in (they would be behind him at the busk) and starting the busk's shot early (it is made for a man standing still).

- **2026-12-31, run 611.** **A busk's tune is named above its banner** (M192). The card with the name and picture came up as he arrived, on top of
  the banner's own note, for four seconds: the busk's sign was hidden at the one moment it is for. Upright, the name now goes in the purse's row
  over the banner, and the purse waits until it has gone; on its side it takes the left corner. For the first second, on a 320 px screen
  or with big words, the banner still swings past under the paper as the camera turns. Rejected: naming it later (the name belongs to the first
  notes) and not naming it (the picture is how a child knows which tune this is).

- **2026-12-31, run 610.** **No flowers on his hat** (M191). Not only after a meeting: the camera stands to his left, so the line past his hat
  runs out over the right verge, and wherever the lane bent left each note's flowers grew out of his crown for a second or two (2.2 s apiece on one
  whole stretch). A clump on the right now stands as far out as that line asks, up to 3.2 m, and past that goes on the left. Just past somebody
  met there are none on the right for 9 m, where the camera's swing back drew them across him. Rejected: flowers on the left only (an upright
  phone loses sight of them as he comes up) and moving the camera (every shot is built on it).

- **2026-12-31, run 609.** **No roof behind a busk's banner** (M190). On one road in five, somebody's second day among them, a cottage stood right
  behind the banner and its lamp all the way up to the busk. For 70 m past a busk the houses now stand across the lane. Rejected: setting that house
  further back (it still crosses the line of sight, or leaves the picture) and the banner across the lane (the busk's shot is built round it).
  The price: an upright phone passes those houses close by without seeing them; they are seen from down the lane.

- **2026-12-31, run 608 (the review).** Day one played whole, and days 14 and 15, at 360x740. The three weakest: (1) on a night with a gift
  and a moon, somebody who had just found a line of a long-titled tune came back to a page with the tune's picture and no words: the one true
  thing they had done was the thing dropped. *Done* (M189): "You found a line of it." when the title will not fit. (2) Fallen logs hung in
  the air: each was tilted by the ground at one end only, so one in twenty was 14 cm or more off it and the worst 92. *Done* (M187): laid by
  both ends, 15 cm in. (3) A long title's sign ran edge to edge. *Done* (M188). Next: the banner before a roof (M190), flowers on the hat (M191).
  Rejected: a painted shadow under each log, another thing drawn for what sinking does. CUT: logs beside the bridge and over the river's bank.

- **2026-12-31, run 603.** **Each evening is its own** (M182). Five days side by side went down into one orange and one magenta, and the fire is
  where a day is looked at longest. Four evenings take turns by the fires (the old one on the first road, then clear and blue, red, haze), in the
  sky's `golden hour` and `dusk` keys only. With five mornings, twenty days pass before one comes back whole. The sky does not turn as he sits down,
  nor as he walks on by moonlight. The sun, the stars and the light's strength are untouched, so the staff reads as it did (heads 3.9 to 1 at worst).
  Rejected: siblings for the noon and afternoon keys, where the lands and the view already differ and the greens are measured;
  a first red that stained the whole land and drowned the fire; cool dusks with a cool sun, which turned the red coat brown. NOTHING CUT.

- **2026-12-31, run 602.** **Each morning is its own** (M181). Two faults in one picture. The sign covered the horizon, the only part of a
  first picture that differs from day to day (a roof, the bridge, the wood), while the bare lane under it stood empty: on an upright phone it stands
  on the lane now, just over the bard's hat, and grows upward. And every day opened on the same pink sky: five dawns take turns by the fires behind him
  (pink on the first road, then clear blue, mist, gold, rose), each gone by the first busk. By fires and not by date, so none is missed by
  staying away. No new shader; the sun's height is untouched, since the ruts and shadows are measured for it.
  Rejected: holding the sign back a second or two, a wait before the words for no gain; a first rose and gold that turned the
  whole land red and mustard. NOTHING CUT.

- **2026-12-31, run 599.** **Trees by the lane are leaves in the shade** (M178). By a river in the afternoon an oak or a willow
  overhead was one navy shape, trunk and all: the low sun is behind it, and its shaded side got only blue sky. Every tree gets a little over
  twice the light through its leaves. The middle of a near crown goes from 73 to 91 of 255 by a river, 80 to 100 in a village.
  Rejected: 1.2, prettier by a river, but it cost a noon wood its darks; the gauge's floor stays. NOTHING CUT.

- **2026-12-31, run 598 (the review).** Days one and two played whole at 390x844. The three weakest: (1) bushes, boulders and
  fallen logs were navy lumps on sunlit grass, right behind whoever is met: *done* (M176), they have the shaded side's light the
  houses and trees had, on their own material and no new shader; in a wood 15 to 23 of a bush's pixels in 100 are under half as bright as
  what they cover, from 29 to 39. (2) The words had the kingfisher gone while it sat on its post: *done* (M177). (3) An oak overhead is a slab (M178).
  M175: the silence after a call was a tap the emulator lost. In both logs the count of notes hit never moved, so the page had
  heard no touch. The Android check now asks the page whether it heard the tap, and only then blames the game.
  Rejected: `BUSH_FILL` 3.6, where the leaves glow; keeping the morning gauge's floor, whose last darks were the fault. NOTHING CUT.

- **2026-12-31, run 595.** **Stones on the lane and flower stems are lit** (M171). The stones were not too dark a colour, which is
  what run 593 changed: the sun is low (21 degrees in the morning) and shines toward the camera, so the side of a stone that leans to us got
  none of it. They borrow the ground's light now, as the grass does, and lie in the lane instead of on it, with no underside
  drawn. Stems were painted almost black so as not to come out petal-coloured; they are green now, and so are the stems of the
  flowers that open for each note. In daylight no pixel of either is under half as bright as what it covers (up to 5 in 100 before).

- **2026-12-30, run 593.** **Forest tufts are sunlit** (M168). The pools of run 591 are in the ground's shader alone, so what
  grew in them was blue-green marks lying on yellow-green. Tufts and ferns there are now drawn half way to a sunlit green
  (`sunlitGrowth`): no new shader, other lands untouched, looked at from dawn to midnight. The loose stones on every lane
  read as black crumbs; they are paler now, 0.83 to 0.92 of the road's light and not 0.78 to 0.84. Their edges are still
  dark (M171).
  CUT: M170, more low F. It was asked for because a slow child's letter for it never goes. Built and measured: letting the
  tune before the busk be the one with most of the place a player knows least raised low F by less than a tenth, because no tune
  has much of it. Nor is there a fault: somebody who catches 72 to 80 notes in 100 has that letter coming late by leg 6 or
  7, and it is late for at least eight in ten of them by the festival. Who catches 60 keeps it, which is the rule of run 581
  doing its work.

- **2026-12-30, run 592.** **A waited-for note is not a known one** (M169). Legs 4 to 6 were played as a child who misses
  four notes in ten. The staff read well throughout; the letters were leaving too soon. When somebody falls behind, the tune
  waits for each note (run 513), and a note found only because it waited cost nothing, while one that went by took back two
  steps (run 581). So the child who most needed the letters was the one the rule missed: in a minute of each tune, finding
  three notes in five in time took off 0.80 of what a perfect player's did. Now it is 0.29; four in five is as before. The
  first note after a stop, and one left standing while the phone was down, still say nothing. Rejected: raising the
  thresholds, which would have kept letters from everybody. NOTHING CUT.
- **2026-12-30, run 591.** A forest's floor has pools of warm sun (M167). It opened in one
  blue-green shade, 91 to 93 light against 101 to 117 elsewhere; now 94 to 106. Its palette is
  unchanged: the wood is still the deep green land, with light coming through it.

- 2026-12-30 (run 600) — **other people at each busk** (M180). Days four to seven, played in a row: new gifts, people met, views and fires every day, and one picture that never changed, the busk. The same four
  stood there in the same clothes. There are four companies now, by the fires behind him: a gardener, a goose-boy and a cart of cabbages; a farmer with a rake and a girl with plaits; an angler and a cart of
  cloth. Still one of each outline, so places and parts in the tune hold, and the thanks call them by trade. The first road is unchanged. The two who walk the other way were the same two every day as
  well: they went by the day's leg, which restarts each morning. The walker's load is on the outside now, like the cart's. In the worst of the places the new carts show 0.59, not 0.73, so the check asks for 0.55 (0.40 was the fault).
  Rejected: people already met turning up at a busk, which is what the festival is for; mixing the companies, which put two blues side by side.
- 2026-12-30 (run 590) — **the pedlar's cart shows at a busk** (M164). On the left of the crowd his cart stood behind the bard, as little as 0.40 of it in sight, and he was a face and an arm. Now
  the cart is always on the outside: he is turned about when he stands on the left, and only the tall walker, or nobody, stands behind it. At least 0.73 of it shows, on six screens and in every crowd
  the game deals, with no face hidden. Rejected: always on the right, which hid the seated elder behind the tray; and the elder on the left, where the frame cut her in half for two seconds
  as he walked on. `busk-faces.mjs` had stopped running (run 586 changed what it calls); it runs again and measures the cart. NOTHING CUT.
- 2026-12-30 (run 589) — **the first picture is clear** (M163). The lane opened in navy and rust stripes. The cause was plain geometry: the sun stood about 4.5 degrees up when a leg began and a rut's wall was
  5 degrees steep, so one side of each rut was out of the light and the other faced it. Ruts are 1 cm deep now, not 2.2, and a leg starts at twenty to seven, not ten to six. Either alone was tried: the hour alone
  kept the stripes, the depth alone kept the dusk. The land between the words and the staff is about a tenth lighter, the sky is still pink, and the two tracks still show later in the day because they are
  painted as well as cut. A test holds the sun above the walls. The forest is still the darkest opening (M167). NOTHING CUT.
- 2026-12-30 (run 588, the review) — **the cat is white** (M166). Days one and two played whole, the second from the first one's save. The tunes, the river, the bridge, the castle and both
  fires held up. The three weakest: a grey cat on a grey wall, met on day one, whose words named an animal that at phone size was more wall; the murky first seconds of a leg (M163); a
  pedlar whose cart is behind the bard at day two's busk (M164). The cat, and its kitten, is now white with grey patches, so the grey fur on his sleeve is still true. Looked at from dawn to night.
  Rejected: ginger (only the bard wears red or orange, and the fox is that colour) and a paler wall, which would lose the cat the other way. NOTHING CUT.
- 2026-12-30 (run 584) — **the first leg ends on another tune** (M159). A set has four tunes, so after the fourth stop the
  rotation came back to the one the leg set out with: *Mary* setting out, at the busk, and again up to the fire, in under six
  minutes. The busk's return is meant; the third was only counting. Where the land's set is still the one he set out with,
  that tune is left out after the busk, and the last stretch plays the one heard once: on day one *This Old Man*. It holds for
  every leg to the festival. Day one keeps its seven places. NOTHING CUT.
- 2026-12-30 (run 582) — **a sharp says so** (M156). In *My Bonnie* the note on the F line was lettered F and sounded F♯. Now the letter in the head is what sounds: F♯, B♭, fa♯. No sign is printed beside
  the note, because the signature at the clef carries it and that is the notation being taught. Looking for it turned up something worse: the walk's learning asked for a note's place without its key, so it took
  all 74 sharps and flats of the second book for rests. They taught nothing and their letters never faded. They count for their place now, and fade with it, but the first of each in a pass is named the
  whole way in, since somebody who reads that line as F has still to be told that this tune makes it F♯. The fire weighed lines by place alone and nearly always chose a plain one from the same day; a line that
  asks for a sharp or flat now comes first, once, then others get their turn. NOTHING CUT.
- 2026-12-30 (run 581) — **a slow child keeps their letters** (M155). A miss took back one step and a hit gave one,
  but a day never falls below where it began, so even somebody catching half the notes drifted up. In 120 simulated
  months a child who misses four notes in ten had letters coming late at 6 of 12 places by the fourth walk, against 10 for a
  steady player. A miss now takes back two: 2 of 12 by then, 10 by the festival, and the last step at hardly any. The
  steady player's month is the same. Three was tried and holds back a child who catches four in five.
  Played in the real game for three days that way: 12 of 13 places had begun to go before, 8 now. NOTHING CUT.
- 2026-12-30 (run 580) — **Book Two comes onto the road** (M154). Legs 14 to 17 played from a save with the festival behind it. Meetings told a second time, the case, the sky over the fire and the
  row of fires all held up. What did not: the twelve tunes of the first book are all known by the seventh leg, so nothing to play was ever new again, and the sign could only say
  *River and forest today*. Seven finished tunes, in six real keys, waited behind a button for whoever pressed it. Now each leg after the festival sets out with the next of them, plays it as far as the busk
  and then there, for people; the rest of the leg is the land's tunes as before. The sign says *New today: My Bonnie Lies Over the Ocean*, with its picture. After seven legs they come round again.
  Kept to one tune before the busk, as a chosen one is: it is new, and a change of key while notes are on the staff would put them in the wrong places. A chosen tune still wins.
  Rejected: mixing them into every stretch, which would crowd out the plain staff before it is sure. CUT: the *Open Book Two* button on the morning's sign (the tune is simply there, and choosing
  one from the book would have stopped the others coming). The festival's own card still opens the book. Seen and queued: a sharp's letter does not say it is one (M156).

- 2026-12-30 (run 579) — **the fire is seen whole** (M153). Thirteen fires sat down at, on 360x740 and 390x844. The page kept off a point half way up the flame, so where
  the ground rises to the fire (the tenth) the paper lay on its tip, and everywhere else the two all but touched. It now keeps 20 px off the highest the tip ever reaches. The room came from
  *You played five tunes, from ... to ...*, two lines that repeated the pictures over them; what that left over gives *Make a postcard* its row back on a small phone. CUT: the
  names of more than three tunes, for anybody but a screen reader. Each tune has already said its name on the walk. `tools/flame-seen.mjs`.
- 2026-12-30 (run 578, the review) — **the first legs climb the staff** (M152). A first leg played whole, and days three to five. The stops, the people and the fires held up. What did not was what the
  game is for: a first walk showed eleven of the twelve places from middle C to high G in five minutes, five of them in one tune. The three sets of tunes were always the
  curriculum (low, middle, top), but the land chose the set and every leg crosses two or three lands. So day one is now low tunes only (*Mary*, *Hot Cross Buns*, *This Old Man*, *Row, Row*: seven places),
  day two starts there and goes on to the middle after the busk, day three from the middle to the top. From the fourth leg the land chooses again. A chosen tune still wins.
  `monthOfWalking.test.ts` holds the ladder, and everything it already promised about the month still stands. Rejected: *Twinkle* on day one because it is the best known (four more places);
  a slower ladder of a set a week, which would play the same four tunes for days. Also M150: the seated elder at a busk is clear of the bard on a 4:3 tablet. CUT: the land choosing the tunes of the first three legs.
- 2026-12-30 (run 577) — **a smaller first download** (M147): 335 to 294 kB, and the first tap 3.9 to 3.7 s on the throttled phone profile. The camp, the festival,
  the practice screens, saves, the postcard and the privacy words (22 kB) come half a second after the road is on screen, minutes before any of them is wanted; a walk left at
  the fire waits for them. Without a connection the fire is a page without its picture, "Walk on" works, and the camp comes in when it can. three.js loses its headset code,
  its blurred reflections and its uniform blocks, the corner-shade table is a letter a leaf instead of a byte, and Terser packs the code (a build tool, nothing at run time).
  Rejected: splitting the songbook and the meetings too, since both can be wanted within the first minute. The app gains only a shorter script to read. What is left is mostly three.js.
  Also: `licenses.txt` ships with the game. Neither build carried the notice three.js and Capacitor ask for, and a store release must.
- 2026-12-30 (run 576) — **the weather answers the tune** (M149). From the seventh meeting about one in six is seed-fluff, mist, rain, snow or the first star: he stood with his back
  to the player and each note went out to an empty road. Now a note goes out from him as a ring, and what it passes lifts and turns gold for a moment (the beetles flash green, "about
  one to a bar"). The first star is too far for a ring, so the note flies up to it and it flares as the note goes in. The air also comes in a second instead of four: it used to be thickest
  as he left. Rejected: cutting these stops, since a quiet one among people is welcome once it does something; a first, narrower ring, which lit two motes on a phone and looked like chance.
  `meeting-tune.mjs` had met no weather since run 574 (it posed as the sixth meeting, always with somebody); it does now, and checks that the air answers.
- 2026-12-30 (run 575) — **people in clothes you can tell apart** (M148). Everybody at a busk and nearly everybody met was slate, dust or navy, chosen in the
  first weeks so that nobody took the picture off the bard. But they always face him, so the camera sees their shaded side, and there it all came out as
  near black: at noon a pedlar and his cart were one lump. Now each has a colour: at a busk a blue coat, a plum shawl, a sea-green child and a pedlar
  in moss beside a cart of plain wood; on the road a tinker in tin blue, a post-blue postman, a baker in yellow, a ferryman under a straw hat. The rule that is left: only the bard wears red or orange, and he is
  the largest thing in the frame. A test holds a floor under how light cloth may be. Looked at at noon, afternoon, dusk and night, and at the festival, where the crowd is now people.
  The charcoal burner stays the greyest of them, on purpose, but not black. Rejected: more fill light, which greys everybody alike and washes out the faces;
  a cream shirt for the tinker, who looked bare-chested at sunset. Found while redrawing the store pictures (M151): on a short phone, or with large type, the card holding up a gift covered
  the face of whoever gave it, since the staff came up at meetings (run 568). There its name now goes beside its picture. The same on the walk, where the case's find was over his hat.
- 2026-12-30 (run 574) — **somebody at every meeting of the first three legs** (M146). The second day played whole, from the save the first day left. The sign, the find in
  the case, the busk, the tower and the fire all held up. The weakest thing was its last meeting: seed-fluff. He stopped with his back to the player, played
  a line to an empty road and walked on. Only the very first meeting had to be with somebody; now the first six do. Weather is a pleasant change once
  a player knows that meetings are with people. Before that it looks as if nobody came. On the same day, at the same stone, a silent pilgrim now stands
  there, gives the name of an inn and waves him off. Weather keeps its place from the seventh meeting. Seen on the way and queued: dark clothes (M148), weather that ignores the tune (M149).
- 2026-12-30 (run 573) — **the fire draws every tune played** (M144). A leg has five tunes since the walk goes from one to the next, and the page still named three:
  the first and the last two, as a list with nothing to say it was short. It was a rule (run 474), made when a leg had fewer. Now every tune is a picture, and past three
  the words count them: *You played five tunes, from Mary Had a Little Lamb to London Bridge.*
  Also M145, closed with nothing to win back: seven builds from run 534 to now, measured one after another on one machine, all reach the first counted tap in 4.7 to 5.1 s.
  The 3.88 s of run 534 was a faster machine, so compare builds side by side, never with a number in this file.
- 2026-12-30 (run 572) — **a tune draws breath** (M143). A whole leg played as a tired newcomer: the stops were rest enough, but from the first note to the
  end of the busk it was 112 seconds and 132 taps with no gap of three seconds. Every tune ran straight back into itself. Now, after 30 to 42 seconds, there is a bar's
  rest before it comes round or gives way to the next. It is written on the staff as a whole rest, so it is also the first rest most players
  will read; the band plays on, the stride does not slacken, and a tap in it counts for nothing and against nobody. The birds that answer a finished line are kept
  for that moment, when there is time to look up, and the next tune says its name in it. The busk has no breath: it is short, and
  people are listening. Rejected: thinning the notes, which spoils a tune a child knows; two bars, which looked like a stall. CUT: birds in the 20 seconds before a breath.

- 2026-12-29 (run 570) — **a view is written as well as flown** (M142). The bard plays a tune's last line at a view and a bird goes up for every note, but
  the staff went away there, so nothing said that a tap plays the next one. Now the line stands on the paper as it does at a meeting. Its first note waits at
  the barline for two seconds; then he begins by himself, so somebody who only watches still hears it all. It is also the plainest picture in the game of
  what a staff is: the notes step down the paper while the birds step down the sky. Nothing is judged and no letter is taken away. The camera had stood far back and
  high, which put him behind the paper: it is nearer and lower and looks up, so the mill, tower or castle and every bird are whole. The store's
  view pictures are redrawn. Considered: leaving the staff off as a rest. The stop is still untimed, which is the rest; an empty lower third was not.
  CUT: the old high, far view.

- 2026-12-29 (run 569) — **the fire's line is the thing to press** (M140). "Find the tune" is the only place the game asks for reading, and it was the
  dark button beside a bright "Walk on". The two have changed colours. Neither has moved or changed size, so leaving is one tap where it always was, and
  a thumb that knows the place still finds it. Found or left, the line is done for the night and "Walk on" is the bright one again. "Play by heart"
  stays dark: a fire presses for one thing at most. The festival's button, alone on its page, is bright too. The store's fire pictures are redrawn.
  Rejected: swapping their places, which would send a practised thumb into the line; a bigger button or a pulse, which is nagging. NOTHING CUT.

- 2026-12-29 (run 568) — **the staff stays up at a meeting, its next note waiting** (M139). The review (M138) played a whole first leg as somebody
  who taps when a note comes. At both meetings the staff went away, so they stood still for five seconds and walked on: they never heard who they met join in, and were
  never paid. A tap has played the tune on there since run 504, but nothing showed it, against v1.0's own rule that they are shown. Now
  the line is on the staff, its first note at the barline inside a second, ringed until it is tapped. No clock runs past a note; a quick thumb pulls the staff
  along. Nothing is judged, and it takes no letters away. The camera aims lower, as at a busk, so whoever is met stands clear of the paper. Somebody who
  only looks waits no longer than before. Also: no road is called "Willowbend Bend". Rejected: words ("tap to play"), which a child of five can't read; a longer stop. NOTHING CUT.

- 2026-12-29 (run 567) — **bushes by the lane are leaves, not dark slabs** (M137). Not distance and hardly the shade: a bush was painted pure
  white and tinted dark, so no leaf could be brighter than the lump behind it and the tips came out darker. It is a mid grey now with room above it, dark
  inside, with leaves of many tones turned to the sky, and its colour is two thirds of the way to the meadow. By the river at mid-morning a bush was 0.48 as bright as what
  it covers and is 0.63. Run 559 kept bushes dark so that noon would have its darks: it still does (noon 3.06 stops, gate passes), from their
  shaded sides. No more triangles, draws or materials. Rejected: a stronger `fill`, which added almost nothing. NOTHING CUT.

- 2026-12-29 (run 566) — The river is there where people are met. It used to begin at its land's first metre, which is where
  a crossroads meeting stands, so a heron fished in a dry field. Now it comes in over the last 55 m of the land before,
  bends toward the lane at a meeting, and goes round houses and the spot a view looks at (99 views in 100 have their mill or
  tower now, 91 before). The bridge keeps from between two meetings where it can, so both have water behind them.
  NOTHING CUT.
- 2026-12-29 (run 565) — **the far road is built a quarter faster** (M136). The second frame builds six stretches of road at once, just as a new
  player's first taps land: 465 ms on the lab's slow phone, 345 now (six starts each, `frame2-update`). The same sums were being done over: the
  ground's lean took four full heights a vertex where they share most of their noise (`terrainSlope`), a colour's conversion ran nine powers a
  vertex for 256 possible answers, and cairns and ridge stones worked out their shading live. That is stored now, for 1 kB. The ground is the
  same to the last bit; a lone tree on a ridge is one of the wood's own shapes. Rejected: a stretch a frame, which shows the picture later or
  with a hole in it, to free frames nobody can see. NOTHING CUT.

- 2026-12-29 (run 564) — **a phone draws less than before the new trees** (M134). Runs 553 to 562 had added 15% more triangles (178k to 205k a
  frame on Low at 360x740). None of it was given back from the trees: the meadow was 45% of every frame, and most of it was behind the bard or beside a
  narrow screen, because one mesh held 60 m of it. It is cut into twelve patches a chunk now, and what is out of sight is not drawn: 159k, for
  about 15 more draws, and not one pixel is different with the culling on. Further than 14 m from the lane a patch has one shape of tuft. The second
  fault was older. The road is built one chunk a *step*, and a phone at 20 frames a second takes three steps a frame, so every 60 m it built
  three in one frame. It is one a frame now, and that frame is about half as long. Rejected: plainer trees far off, which this made unnecessary. NOTHING CUT.

- 2026-12-29 (run 563) — **whoever is met belongs to the land in the picture** (M133). A crossroads stands where two lands meet and he halts 4 m
  short, so people were drawn from the land behind him: a ferryman on a wooded hill. They come from the land ahead now. The pictures showed a
  second fault: the river kept to a side by chance and a meeting looks to his right, so a heron "in the shallows" could stand in a dry field
  in the middle of the riverside. The river keeps to the side a meeting looks to (`riverSideAt`): 0 to 3% of one such picture. On roads with
  a meeting each side of the bridge only one can have it. Rejected: moving the bridge for the other. NOTHING CUT.

- 2026-12-29 (run 560) — **the store pictures again, and a dark slab off the river** (M130). All the pictures are drawn afresh with the new
  trees, bushes and grass. The one about fading letters was a dim willow; it is the bridge at noon now, with one note bare and the next still
  lettered, and it is in the landscape set too. Drawing it showed a fault: on High and Medium the far river had a brown or grey block on it with a straight
  upright edge. The water was reflecting itself. Seen that flat, half a pixel of depth is metres, so the first step of the ray "hit" the
  river's own surface, darker every frame. What stands no higher than the water is passed over now. Banks and flowers still show in it. NOTHING CUT.

- 2026-12-29 (run 559) — **ferns and reeds sit in the grass** (M129). In daylight they were black specks on bright grass. Two causes: a
  fern's fronds are wound either way, so half were lit from below, and all three kinds were coloured toward `grassShade`, a near-black. They are
  lit from above now and coloured between the trees and the meadow. River reeds under half as bright as what they cover: 29% of them at
  noon, now 1 to 2%; ferns 22%, now 4 to 8%. No more triangles, no more draws. Rejected: lightening bushes too, since a midday field needs its few big darks. NOTHING CUT.

- 2026-12-29 (run 558) — **a fir has boughs and a bush has leaves** (M127). A fir was four seven-sided cones: right at eighty metres, and by the
  lane on an upright phone three flat triangles. It is six skirts of pointed boughs now, tips low and far out, light at the tips and dark at the
  trunk. A bush was three cut lumps, a black hexagon at noon; it wears the oak's leaves (`leafyCrown`), and the part of it that is in the
  ground is no longer drawn. A fir is 106 triangles (was 38), a bush about 200 (was 126): 7 to 11% more triangles in a picture, no more draws, and some 5% of a
  frame on the software renderer. Rejected: the
  oak's sprays on the fir, which make a round tree of it. NOTHING CUT.

- 2026-12-29 (run 557) — **a tune's picture stands beside its name** (M128). When the second tune starts, at the busk, and at the fire
  and the festival, the card said "Hot Cross Buns" and nothing else, which a child of five can't read. The songbook's own drawing is there
  now, on the same scrap of paper as on the road's sign, so one picture means one tune everywhere. Not on lines that only
  mention a tune in passing (how it went, a tune let go): there the sentence is the point. The card is some 18 px taller for its
  four seconds. Rejected: the picture without the name, because the two together are how a word gets learned. NOTHING CUT.

- 2026-12-29 (run 556) — **the bridge can be heard** (M126). The river comes up by about 7 dB as he nears the planks and falls away
  after, and his steps knock on the wood. He takes two steps a beat at the tune's pace, so the knocks are sounded on the beat and halfway
  between, never off the drawn legs: a beginner hears where the beat is. No note played, no walk, no steps. The river had also been only
  some 4 dB under the tune on a phone since run 439, and a windy wood 5 dB: the hiss the outdoors was once blamed for. The mix was only ever
  measured in the village. Every land is now 12 dB under or better, and `phone-mix.mjs` checks each. Rejected: steps heard on the
  lane as well, because eight seconds of wood is an event and seven minutes of it is noise. NOTHING CUT.

- 2026-12-29 (run 555) — **an oak overhead is leaves, not a dark slab** (M124). A round tree was five faceted lumps: a tree at eighty
  metres, and at eight, which is where an upright phone walks under it, a near-black cut block in the corner. Every lump facet that can be seen
  now carries one pointed spray, so the outline is ragged; the crown is lit as one round thing, and no leaf faces the ground; and a little light
  comes through on the shaded side (`LEAF_FILL`, willows too). Facets hidden inside a neighbour are no longer drawn. A tree costs about
  410 triangles, as a willow does: 5% more in the opening picture. Rejected: keeping trees off the lane, because walking
  under one is worth having; pale leaf tips, which looked like paper right overhead. Bushes and firs beside it look blocky now (M127). NOTHING CUT.

- 2026-12-29 (run 554) — **the river goes under the lane** (M125). It ran twenty metres to one side, and an upright phone sees ten
  degrees either way, so the river's own land never showed more than 0.24% of a picture of water. Now it crosses once a road under a
  small plank bridge with a rail, early in that land and at least 32 m from any stop, and it is on his other side afterwards. Coming up to it, water is
  4 to 7% of an upright picture and 13 to 18% of a wide one. The planks lie on the lane's own height, so nothing that walks had to learn about them; only the
  drawn ground is cut. Flowers played on it open by the rail, or on a wide screen float on the water, clear of the staff. Rejected:
  running the river closer beside the lane, because what is at the picture's edge upright is still a sliver; a wider deck,
  which filled the picture with planks; a stone parapet, which hides the water. This is scenery the riverside already claimed, not a new land. NOTHING CUT.

- 2026-12-29 (run 553) — **CUT: the puddles** (M123). Four runs had worked on them (478, 482, 484 and this one). A wheel rut is
  a hand's breadth or two across, so all a puddle can ever be from behind the bard is a thin pale streak: a plate, then a saucer, then a
  feather, and never water. The lane reads better without. Rivers keep the water shader, which is simpler for it. Rejected: wider
  puddles, which would lie over the grass between the ruts. Looking for water to compare turned up a worse thing: held upright, the
  riverside shows no river (M125).

- 2026-12-29 (run 552) — **a willow by the lane is a tree, not a row of blades** (M122). Its locks were wide, each two flat facets
  with a ridge, one side near black and the other near white, and close by on an upright phone that is all of it anyone saw. They are
  slimmer strands of three lengths that drift a little as they fall, lit as one soft curtain, and pale at the ends the way new
  growth is; the crown is lit the same way, so it is no longer a helmet on top. No more triangles allowed than before. Rejected:
  fewer willows by the lane, because they are what makes the river road its own place. Next to it now, an oak overhead looks
  like a dark slab (M124). NOTHING CUT.

- 2026-12-29 (run 551, the review) — **people met wave him off** (M121). A whole first leg was played with nothing skipped. Every person
  he stopped for was gone in one frame, in the middle of the picture, the moment the walk went on: their line was still up over an empty
  field. A busk's crowd (run 514) and the animals (run 520) had their leaving; the people met never did, and every tool sent him off
  after its picture was taken. They stay where they were met, wave, and turn to watch him go, except whoever sits, or shares a
  sheet. A hand that holds something goes on holding it: the baker's tray hung in the air whenever he waved. Rejected: walking
  them off like a busk's crowd, because the ferryman has a boat behind him and nobody met on a road leaves first. The next
  weakest: a willow close by (M122), a puddle close by (M123). NOTHING CUT.

- 2026-12-29 (run 550) — **no flowers in front of the people met** (M120). He halts 4 m short of a stop's mark, and the space kept
  clear was measured from the mark, so the last notes before a meeting flowered across whoever was met, or filled a corner of the
  picture. They open just beyond the stop now, closer together: a bed to walk up to afterwards. Rejected: opening nothing
  there, because every note played should be seen to do something. NOTHING CUT.
- 2026-12-29 (run 549) — **he plays under the banner** (M118). The busk's pitch stood at the bard's elbow, and the busk's own shot,
  close behind him and looking up the lane, left it off the side. It stands 12 to 13.6 m up the lane now, so the banner and its lantern hang
  over the listeners' heads for the whole tune. Village houses keep off its foot. Rejected: turning or widening the
  shot, which makes the faces smaller. Left alone: the tune's name lies over part of it for the first seconds on some screens.
- 2026-12-29 (run 547) — **the busk's banner is cream with a note on it** (M117). It was one block of the country's accent, always
  on its shaded side: mud brown everywhere, and lost on a red roof. Pale cloth and a dark note show on any roof, tree or
  sky, and tell a child who can't read what is done there; the accent stays as a band at each end. On two roads of six a tree stood in
  front of it: no tree now stands between a busk and the 70 m of road before it, as at the fire. Rejected: keeping red roofs away from busks.
  CUT: M114, the sign promising the second tune. Counted over 780 legs, about one sign in eighty would have gained by it,
  and what it says now is always true.
- 2026-12-28 (run 545) — **on its side, the fire tells what was found** (M115). A phone held sideways has a short page, and
  the new instrument was the first thing to lose its words: a tiny flute by the road's name, under a whole row for the
  postcard. Now the postcard becomes its picture in the page's corner (still a 48 px button), then the tunes' names go
  (their pictures stay), then on the smallest screens the count in words under the row of fires. Rejected: a wider page,
  which would lie over the fire. Upright nothing changes.
- 2026-12-28 (run 542) — **the purse shows when it has something to say** (M111). It stood at one number for the last three
  minutes of a leg, beside the notes, telling nobody anything. Now it comes up when it changes, when somebody holds out a
  coin, with the sign, at the busk and at the fire, and goes a few seconds later. CUT: the purse as a door to the cloaks
  in the middle of the walk. The case has that door all the time, and a tap where the purse was is a note again.
- 2026-12-28 (run 539) — **store pictures in flower** (M104). All were from before the lane flowered, and one still
  showed the old dark line screen. The first is now a village road with flowers opening on both sides, and Play's
  banner shows a forest one. The fire's picture no longer shows two instruments found at once, which no player sees. Rejected:
  words painted over the pictures. The game shows what it is without them.
- 2026-12-28 (run 538) — **the still staves are paper** (M108). "Find the tune" and the practice staff were the last dark
  screens: pale notes on near-black, and the notation looked like nothing the walk had taught. Both are now the game's
  own sheet in its own ink, tinted by the sky. The place asked for, its name and the note sounding share one ember colour,
  3 to 1 on the paper at any hour. At the fire the sheet stops short of the button and firelight moves on its foot, still
  for whoever asked for less motion. Rejected: a smaller staff to show the fire itself, which would bring the places closer
  together under a child's thumb.
- 2026-12-28 (run 536) — **cottage roofs have tiles and thatch** (M105). On some first legs a house stands 14 m past the first
  busk, and its roof was one flat peach slab in the corner of the picture for 45 seconds. Now rows of tiles, or straw, lap
  down both slopes, each piece its own shade. Same draws, same shader. Rejected: moving houses away from the busk. A
  village round the first crowd is a good picture.
- 2026-12-28 (run 535) — **the fire is seen from far off** (M103). There was no camp until he sat down in it: the last minute
  was a dark road toward smoke with nothing under it, and the fire appeared round him. Now it is pitched, lit, from 110 m
  out. It has a glow at a distance, its light reaches the lane, no tree stands in the way, and the walk's shot turns so that
  it stays in the picture (not for whoever asked for less motion). The festival's lanterns are seen the same way. The smoke
  fades as he comes near, where it was blots. Rejected: lighting the whole dusk, which would cost the evening its mood.
- 2026-12-28 (run 533) — **a busk's crowd keeps coming** (M102). One busk in three drew two people, the second at the fifth note,
  and then nothing changed for half a minute. Now three or four come. The second still comes at the fifth note, because that
  shows a new player that playing does it; the rest are spread over the tune, the last at six tenths, which leaves time to
  join in before the end. Each still has to be played for. Rejected: always four (every busk the same four people), and an
  arrival in the last few bars (they would only clap).
- 2026-12-28 (run 531) — **somebody in the crowd is named** (M100). Simulated with five players: the long account of a busk,
  which the task was about, reached the fire's page once in ninety fires, so it is CUT. What is really read is the few words
  as they clap, and those came twice inside a week for half of all busks, three in four for a child. Now every other busk is
  about one listener, and says what they did: "The child clapped along with you." That one cheers, and the rest clap and
  smile. It points at a face, and at a part of the music to listen for next time. Nothing is said twice within six
  fires. Rejected: choosing at random (words that mean nothing), and keeping in the save what was said (turns do it).
- 2026-12-28 (run 530) — **whoever is met again knows him** (M97). Sixty journeys, simulated: from the eighth leg on half of
  all meetings, later seven in ten, are with somebody met before, and they went word for word as they had the first time.
  Now a second meeting is one. Travellers wave as he stops; the cat, fox, deer and heron have brought a young one; the owl
  has learned to play in tune, the nightingale gives back more, the kingfisher leaves two notes, the teacher corrects
  nothing. The words are new for all twenty-one. The third time is told as the first, and so on by turns. Weather is
  weather. No new person, animal or system: more would only have put the same fault off by a week. Nothing counts who
  has been met, and nothing says who has not.
- 2026-12-28 (run 528) — **the festival comes round again** (M98). From the fourteenth fire on every page said the same
  line and nothing lay ahead. Now it is thirteen fires from each festival to the next, counted from the night it was
  really played, and the row of fires starts again. The second is not the first over: it asks for songs the last one did
  not hear, with one from Book Two if any was carried, the crowd is whoever was met since, and the lanterns are rose
  and blue, then green and violet. An older save is taken to have played every thirteen, so nobody finds it waiting or
  past. Rejected: a calendar date (it could be missed), a longer way each time, and a prize.
  Found while playing it: carrying was only ever counted for a *pinned* tune, so whoever wandered, which is what
  the game does unasked, was asked for one song at the festival and told "New today" of tunes they knew. The journey
  now keeps every song really played.
- 2026-12-28 (run 527) — **evening clouds are peach** (M93). Between 0.75 and 0.82 of the day a hard yellow band lay under a
  pink sky. Runs 512 and 524 had turned the palette for this; the real cause was the sky's own chroma push, which ran peach
  out of red so that the tone mapper made it yellow. Warm sky now gets about half that push, at every hour, and golden hour's light is
  turned slightly. Rejected: turning golden hour all the way to pink (it lost the gold).

- 2026-12-28 (run 526) — **what next, in pictures** (M96). The cheering ended in lines of plain type on a dark veil, which
  a child who can't read could only tap at. Now a paper card lies where the staff was, with the bard and the crowd in sight
  above it: a postcard of this night, a new songbook, walk on. The road can be tapped too, and they cheer again. Behind the songbook,
  F and F♯ stand on a staff, each lit as it sounds, because hearing the half step is the lesson. The book then opens at Book Two, which
  has pages of its own. The morning after, the road's sign holds Book Two out as it does an instrument. CUT: `showSheet`, the
  three paragraphs about Book Two, and the door to the songbook (its mark is right below). Rejected: a card in the middle of the
  screen (it hid the people), and closing it on any tap (a drumming child would never see it).

- 2026-12-28 (run 523) — **the festival can be seen** (M92). Thirteen fires led to it, and on an upright phone it was an
  ordinary campfire under a page that told of stalls and a stage. Now he stops beside the fire, on his feet, and the lanterns,
  the stage and two people waving are the picture for five seconds before a word. The page is short: the songs they ask for, as
  pictures, and one button. He plays from the stage, facing the people, with the fire far behind them. The four from
  the busks come, and up to four he met on the way (`journey.met`), eight in all; a child landing one note in three
  sees everybody. They cheer after each song, and the question of what next waits until they have. CUT: "tap anywhere", the
  day's stories and the postcard on that page, and the camp's smoke that night (from close by it is blots). Fixed: "Walk on"
  after the festival only shut the sheet. Rejected: walking him up the grounds (twelve metres of sliding; a moment
  of dark does it), and playing from the seat with people round the fire (they stood behind the staff or his hat).

- 2026-12-27 (run 522) — **a lane, not two trenches**, found by the first-time review. The wheel ruts were near black and 7 cm deep,
  from a time when the near ground needed one dark mark. On an upright phone they were the largest and darkest thing in every
  walking frame. Now the tracks are worn earth and shallow, grass runs between them, and his red cloak stands on green.
  Rejected: half the old depth (a low sun still filled one wall with black at evening) and a road with no tracks (it is a
  brown field). CUT: the shoulder colour in each land's palette, which only the old crown used. The review's other two
  weakest: the festival cannot be seen on a phone (M92), and gold clouds (M93).

- 2026-12-27 (run 520) — **nobody slides away** (M91). When the bard walked on, the deer and the fox turned their backs in
  one frame and slid off on stiff legs, and the birds did the same through the air, without wings. CUT: leaving, for every
  animal whose line says it does not go. The deer holds still, the fox pretends to rest, the heron takes no notice, and he
  walks away from them as he does from the cat and the hares. The owl, the nightingale and the kingfisher have wings, and go
  up the side of the road ahead, where the camera is turning to look. Rejected: giving the deer and the fox the dog's
  walk (they are out of the frame in a second), and birds crossing the road (they ended in the corner of a tall phone).
- 2026-12-27 (run 518) — **the grey dog is a dog** (M88). Pale wool over thin black legs and a hanging tail was a sheep. He is
  one grey from back to paw now, with a drawn-up waist, a long muzzle, a tail that stands up and a blue collar, since the
  line says he has a street. His head stops short of the bard, because a muzzle pointed at you is a dot. All nine animals
  were stood beside their names: the heron's body was a table on two legs (now a teardrop to a point) and each hare a stack
  of boxes (now a head, a bib and an eye, in fewer draws than before). The nightingale is next (M90); the rest read.
- 2026-12-27 (run 517) — **what was left in the case** (M87). Coming back, the purse was fuller and nothing said why. The
  journal wrote "forty-four coins and a pressed flower" every day, and the fire that night told of some other thing. Now,
  four notes into the walk, one picture is held up (a button, a sleeping cat, a paper boat; thirteen, one a leg to the
  festival), its coins fly to the purse, and the fire draws the same picture. Half are visitors, so it is company as well
  as a present. One a leg, never counted, and nothing says how long anybody was away. Rejected: putting it on the sign
  (that has one new thing already), and keeping them somewhere to look at (a collection has gaps). CUT: the sentence
  that spelled out hours and coins, with its two hundred lines of wording, and the fire's own list of welcomes.

- 2026-12-27 (run 516) — **a coin for the tune** (M86). One traveller in three asked for "the next few notes", in words, over the
  walk's staff once they were behind him; eight notes later a sentence said whether it had gone well. A child who cannot read
  never knew. Now a traveller who pays holds up a coin while they stand there. It hops and grows with each note, and when the
  line is done it goes to the purse with a ring, and their arms go up. Half a line costs nothing: the coin is put away and
  nobody says so. Never at a meeting with a gift: one new thing at a time. Rejected: a coin at every meeting (then the
  tune is a price, and people stop being company), and a speech bubble. CUT: the request, its two endings, its journal line.

- 2026-12-27 (run 513) — **the tune goes at your pace**. A person who sees a note reach the line and then taps, half a second
  or more behind, was given the *next* note, as the nearer one: most taps sounded something they were not looking at, every
  other note went by, and letters faded for it. The meter stayed full, so the bard never stopped and the tune never waited. Now
  the game notices (notes gone by *and* taps astray, or every other note gone by) and each note waits at the barline until it is
  found, on the walk, at busks and at the fire. It ends by itself after four notes in a row found in time, and nothing says
  so. The bard walks on through a short wait. A note found late counts for the walk and the coins, not toward losing its
  letter. A busk left alone for six seconds goes on to its end. Rejected: a slower tempo setting (a menu, and a label for a
  child) and one tempo that drifts (every bar line and clap would have to drift too).

- 2026-12-27 (run 512) — **no lemon sky**, found by the first-time review. Every view falls at about 0.67 of the day, and
  that hour's horizon, sun and haze were a yellow that the sky's own colour correction pushed on to lemon clouds, mustard
  hills and sour grass: the ugliest minutes of the day at its best picture. All three turned toward apricot at the same
  brightness, so the staff and words read as before (3.7 to 1 at worst). Rejected: weakening the correction, which every
  other hour is tuned to. The Android check also waits for a settled emulator now; it had kept two runs' work from the test app.

- 2026-12-27 (run 510) — **choosing the picture** (M81). One row stepped through Auto, Low, Medium and High, and restarted the
  game at each step without a word, so a tap looked like a crash and Auto to High took three. Now the row opens a page: the
  four, each with a picture and what it is like to live with (smooth, shadows, trees, battery), the one in use marked, and a
  line saying a new one starts the game again. Taking one says "Painting the road again…" and restarts once, where he stood; one
  that would look the same as now is kept with no restart. Rejected: changing it without a restart. Shadows, woods and
  particles are all built for a tier at the start, and that is a lot of machinery for a thing done once. CUT: the stepping row.

- 2026-12-27 (run 509) — **a sky over some fires** (M75). A ringed moon and a green light were drawn for meetings at hours
  no meeting is held, on day roads or night ones, so nobody ever saw them. Now they stand over the fire, where it is dark and
  the player is sitting still: fires 3, 5, 8 and 11, then every third. Those are fires with no instrument, so more nights
  have one new thing. It rises for four seconds before the page opens, and is that night's story on it, with a picture. Counted
  by fires, not by date or chance: nobody misses one by staying away, and nothing hints at the next. The moon is rounder and its ring
  softer; a thin ring round a dot looked like a button. Rejected: moving a meeting to an earlier hour (no dark to draw on),
  and the shared day's seed (a night somebody else saw is a night you missed). CUT: both meetings, and their two gifts.

- 2026-12-27 (run 508) — **the songbook's last page** (M79). "Which tune shall we walk to?" stood over the saved copy and the
  privacy words, and those rows had a gap where every tune has a picture, so they looked switched off. Now the book has two
  chapters: the tunes, with "Make a song" and "Import a song", and then "Looking after your walk", always on a page of its
  own, so a child choosing a tune is not a row away from restoring a save. Each of these rows has a picture and full ink. CUT:
  the ♪ after "Make", "Import" and "Practise", because at the end of a row that note means "the one in use".

- 2026-12-27 (run 507) — **the fire's page on paper** (M77). The last words on a black smudge: worst when the fire comes by
  day, where a pale ink lay on a grey cloud. Now it is the songbook's paper, dimmer at night, and so is the slip a gift is
  held out on, so everything read is one paper and only buttons are dark. Each moment keeps the colour of the hour it
  happened under, as a dark ink: 4.5 to 1 or better on the darkest paper (a test says so). Gifts are edged in ink; a tuft of
  fur, which on paper looked like a seashell, is redrawn as one swept lock. What the game answers at the fire ("the postcard
  is pressed") lies on top of the page, as it had been drawn beneath it. CUT: the smudge, and the pale inks.

- 2026-12-27 (run 505) — **what the purse is for** (M74). Coins bought nothing and went back to nought each morning, so the one
  number on the road asked a question with no answer. Now the purse keeps, and buys a cloak and hat of another colour: five
  of them, 120 to 440 coins, about one every day or two up to the festival. It is the largest thing on the screen that is his,
  so a choice is seen every minute after. The road from the third fire, the first with no instrument to hold out, offers it
  once; after that the purse opens the page, and so does the case. An older save gets back all it ever earned. Colours
  only: no cloak plays better, none is there for a day only, none costs money, and nothing says how many are left.
  Rejected: showing coins at the fire alone (a counter still for nothing); supper bought at the fire (a poor walk would
  mean a poor supper, which is a mark); a green cloak (he must be found in a green country). CUT: the morning's empty purse.

- 2026-12-27 (run 503) — **bars on the staff.** Notes had their lengths but nothing said how they add up. A thin line now
  comes in front of each bar's first note, a pickup gets its line after it, and a tune's very first bar has none, as
  printed. The danger was a second line to tap at: these are as thin as a staff line, and fade out before they reach the
  thick still one, because two lines meeting just ahead of the note would say "now" too soon. By heart they leave with the
  heads. Rejected: a time signature (a number to read, on paper that has no room); lines on the fire's still staff, where
  notes are found one by one and nothing is counted. NOTHING CUT.

- 2026-12-27 (run 502, a review) — **words on paper.** Played as a newcomer: the first minutes, a busk, a meeting, a view, the fire,
  a second day, the songbook. The three weakest: (1) words and coins stood on blurred black smudges, on nearly every
  frame and in the store's pictures, while everything else one reads here is paper; (2) a meeting gives the thumb nothing to do
  (M78); (3) the coins are for nothing (M74). The first is mended: the line, the purse and the road's sign are slips of the
  songbook's own paper, with a little of the sky in it, dimmer at night. Words measure 6.5 to 1 or better at every hour. A gift
  hangs under its line on the dark of the fire's buttons, because half the gifts are as pale as paper. CUT: the shade that
  took the sky's colour, and its shadows round every letter. LEFT: the fire's page (M77).

- 2026-12-27 (run 501) — **a long note looks long.** "Note values" (2b, below) has said since v0.3 that they are drawn
  correctly. The 3D staff never drew them: every note was a filled quarter, on the walk, at the fire and in practice, so
  half of what a line of music says was printed wrong. Now a half note is open, an eighth has a tail, dots are there,
  and a quarter's silence is a quarter rest. Nothing is explained and no tap changed: the open note is the one after which
  the next takes longer. Its middle is filled with cream where print leaves it clear, because a staff line through it
  struck out the letter. Rejected: holding long notes down, which would be a second input; beams joining eighths, which hide
  which note is which on a moving staff. NOTHING CUT.

- 2026-12-27 (run 500) — **a view has something to look at.** Ten days of views were one picture: road, haze, birds. Now
  one big thing stands on the skyline, by land: a windmill over a village, a tall tower in a wood, a castle by the
  river. Each is told by its outline, windows lit toward evening, and it is seen coming from the road before. A note
  played at the view gives the mill's sails a push. No words, nothing to collect. It is always the same kind for the
  same land, so a child can come to expect it. Three views in sixty have no room for one and keep their birds.
  Rejected: a different object every day, which is a collection by another name. NOTHING CUT.

- 2026-12-27 (run 499) — **the morning after a new instrument.** It was found at the fire, named there once, and then only a small
  mark in the corner knew. Now the sign on the road from that fire holds it out: its picture and "Try the Reed Flute", in the
  place of the day's new tune, because one new thing is what gets read. One touch and it is in his hands, plays three
  notes going up, and the tune's first note waits. A tap on the note instead walks on as before, and it isn't offered again
  after that road's start. Walking on the same night gets the sign too, or a player who does that would never see it.
  Rejected: putting it in his hands unasked, as a drum in place of the lute takes the tune away.

- 2026-12-26 (run 498) — **a meeting is with somebody.** Four meetings in ten were weather: the bard stopped, words came up and nobody
  was there, sometimes twice running. CUT: the four that put nothing at all in the picture (far bells, the still hour, rain in the
  treetops, the otter under the water), with the two gifts only they gave. After a meeting of weather or lights the next four are with somebody, so
  weather is 17 in 100 and a change. The uncommon and rare weights went up to keep their old share. Rejected: standing a passer-by in the
  rain, whom the words would not mention.

- 2026-12-26 (run 497) — **the first week, played.** Days 1 to 3 of two weeks, one save each, on the old build: a steady player had four of
  the six instruments by the second fire (two at that one fire) and a fifth at the third, then nothing to find for the rest of the way.
  Each had its own currency (metres, coins, meetings, fires), so none could be paced. Now each has a fire: 1, 2, 4, 7, 10. What is
  already in a case stays. The road also forgot who it had sent when the app closed, so a week of ten meetings had 2.4 repeats; it
  remembers eight, and keeps the day's shared meeting unless it is one of those. The words after a busk turn over too. CUT: the unlock rules in
  four currencies and the nominal day that estimated them. Rejected: showing which fires have something (a progress teaser).

- 2026-12-26 (run 496) — **you can see what he plays.** The drum, harp, hurdy-gurdy and bells shared one carry, with his
  strumming arm lying along each. Each now has its own, held out beside him: a hand in the middle of the drum's skin, on the harp's
  strings and on the gurdy's keys, the bells held up by the handle and rung. At a busk they come down, clear of the
  child's face. An instrument is what a player walks days to earn, so it has to look like itself. CUT: the square drum, now
  round with a pale skin, and the shared carry. Rejected: the lute's carry for the gurdy, which hid the box.

- 2026-12-26 (run 495) — **a lute, not a paddle.** The walk is watched from straight behind, and there the lute's neck ran up
  behind his back: a round face on the end of an arm. It now lies across him, bowl and strings out on one side, pegbox at
  the far shoulder, a hand on each, and is drawn half as big again in his hands as on his back. It swings round his side
  on the way, where it used to pass through the cloak. CUT: the turn of the shoulders while he plays the lute walking.
  Rejected: the same carry for the drum, harp, gurdy and bells, which all read worse in it.

- 2026-12-26 (run 494) — **an animal you can see at sundown.** The deer and the dog were met head-on: a brown box on two
  legs, no eyes, the deer's muzzle a dark patch. They now stand side-on with the head turned to the bard, look ahead as
  they leave, and have eyes, a nose and a pale chest. At dusk 37% of the deer stands clear of the grass, from 6%. By day a
  lighter coat is nearer the grass in lightness, and colour and the face carry it. The dog is grey, because the words say so. The heron and cat are lighter. CUT: the brown
  dog. Rejected: more light on animals, which would make them glow beside the people.

- 2026-12-26 (run 493) — **a forest you walk through.** An upright phone sees ten degrees either side, and the forest's
  trees were spread like a field's, most of them past forty metres: a meadow with pines on the horizon. The same trees now
  crowd the lane, and stand back at stops so nobody is hidden. A view keeps the road ahead of it clear of trees. CUT: trees
  that stood across a view. Rejected: more trees, which a phone would pay for and an upright screen would never show.

- 2026-12-26 (run 492) — **the bard has hair.** The walk is spent looking at the back of his head, and it was a flat dark
  board with bare skin round the sides. Now it is one mesh of six locks from ear to ear, chestnut, over the collar; each
  fold takes its own light. It stops at the ear, so his face at the fire stays clear. CUT: the two hair boxes. Store
  pictures redrawn.

- 2026-12-26 (run 490) — **the fire's line fits the smallest phone held sideways.** With big words the way back spilled out
  of its button. The staff there is now narrower, by just what the words beside it need, and a long title goes before the
  hint can reach the sound switch. CUT: the case, songbook and purse behind any still staff; they looked pressable and
  were not. Rejected: smaller type, which is what the player asked not to have.

- 2026-12-26 (run 487) — **the fire asks for another line each night.** Played as a month, three things were wrong.
  "Where is C?" came straight after C had been written, up to four times: no question at all, and it counted as knowing C.
  The dot now stays for a note repeated at once, and the words say "C again". A child whose letters come slowly was asked
  the same line three nights running (1 fire in 10 repeated the last): the last four are remembered and wait. The page's words showed
  through the staff being read: CUT while it is up. A tune that opens on one note over and over is asked from its next line.
  Rejected: one tap filling in all the repeats, because playing them is the tune.
- 2026-12-26 (run 486) — **you can see which animal you met.** The colours were never the fault (they measured far apart);
  size and company were. A 2.9 m marker stone was put within 1.6 m of the stop, at the elbow of a half-metre fox: he now
  passes it 4 to 5 m before. Owl, nightingale and kingfisher were 42, 21 and 23 px tall, so they are drawn larger than
  life on a fence post that stays when they fly, the last two in profile. This overrides "the nightingale is hidden": a
  child told of a bird should find it. CUT: four copies of the fur material. Rejected: a closer camera for animals, a
  second shot to keep framed on every screen.

- 2026-12-26 (run 484) — **a puddle is only water where water can stand.** It was a whole mirror to a hard edge: a white
  pebble at 30 m, a striped board at 5, and one was in almost every frame of a first walk. It now thins through damp
  earth into its rut, hardly ripples, and is not there past 26 m, so it seems to fill as you come. CUT: repainting water
  with the hour, 250 lines that had reached no pixel since the mirror came. Tried and rejected: giving the river back the
  palette colour that code meant for it, which washed out its ripples and depth.

- 2026-12-26 (run 480) — **the songbook has pictures.** Its tunes were names only, so the child this is for could not
  choose one. Each has a drawing of the thing the song is known by, in the hand of the gifts at the fire, edged in ink
  because the page is pale. Choosing by thumb is still one press. Rejected: playing each tune as it is touched, a
  second press before the walk; pictures on the grown-ups' rows (import, saves, quality), which would call a child there.

- 2026-12-26 (run 478) — **what the first note doesn't need comes after it.** Occlusion, smoothing, motion blur, light
  shafts and the water of the puddles are built once the road is on screen, one at a time over half a second, and eased in
  over 1.2 s; the puddles fill from the floor of the rut. First tap on medium 5.1 to 4.5 s. This takes back run 477's
  "rejected: hiding puddles": where a phone can build shaders in the background it now does, and the first note waits
  for the thumb, so the hitch has nowhere to hurt. A river is always there. Rejected: shadows late (they would pop).

- 2026-12-26 (run 477) — **the first note comes half a second sooner.** Our shaders were shipped with all their
  comments, 50 kB of a 350 kB first visit; the build takes them out. The stones, the cloak and the sky's light
  capture each had a shader program that differed from another only by a flag, and now share it. Nothing looks
  different. Rejected: hiding puddles until the tune starts, which moves the hitch into the first notes.

- 2026-12-26 (run 476) — **a stop waits for a breath.** A child tapping on through a meeting ended it 1.4 s in, and
  folded tonight's page, or walked on past the fire, 0.9 s after it opened. Now a tap answers only after a pause of
  1.2 s, or as the second since one; a thumb that never pauses waits for the stop to end by itself (5 to 7 s; the page
  listens to everyone after 4). The first meeting of a journey is guarded for 2.4 s, not 1.4. Rejected: a longer guard
  for all, which makes a reader wait for a child's sake, and a button to go on, which is words and one more thing.

- 2026-12-25 (run 475) — **every touch is felt.** A tap that met no note did nothing at all, on purpose. Counted over
  a minute each: 18% of taps at a gentle pace, 38% when brisk, 54% when drummed, up to six in a row. Now a pale
  ring opens where the thumb lands. It is the same for a hit, because a ring only on the empty taps would mark a mistake;
  what a note adds is still the sound and the gold. Rejected: a sound (it would put the tune where it is
  not), and the bard looking round (too small and too late to answer a thumb).

- 2026-12-25 (run 474) — **a willow hangs in points, not in a skirt.** Its closed curtain was a cure for
  a tree that looked like an elephant, and on a phone it looked like a bucket. It is wider and rounder now, with a
  clear trunk and locks of many lengths. A riverside frame costs about 7% more triangles and no more draws.
  The fire's list of tunes keeps the day's first one: it had dropped the tune the crowd came for.

- 2026-12-25 (run 471) — **a tune starts alone and ends with company, to the ear too.** Each person who comes
  to a busk adds a part: a foot on the strong beats, hands on the others, a low voice, a high one (a child's).
  Foot and hands keep going when the player stops, so the place can be found again; the voices hum only notes
  that were played. Each moves when heard, which overturns the old rule that nobody in a crowd nods in time.

- 2026-12-25 (run 469) — **the camera's side of a person is never black.** It stands behind the bard and
  people face him, so all afternoon it saw only shade: a cheek against its eyes was 1.1 to 1.5 to 1, and is
  now 1.7 or better at every hour. The bard has the same light, a little less, because once they had it he was the
  darkest thing in his own picture. Rejected: turning people to the sun (they would look away from him), and
  paler clothes (tried in run 467; shade ate them too).

- 2026-12-25 (run 467) — **who you meet is who the words say.** The walker was drawn by chance,
  so "He speaks to you" stood a woman and three pilgrims were one. Each meeting has its own
  people now, each with one large thing that says who they are. Three lines were rewritten
  to what the road can show: the children come down to the gate, the bargeman is ashore, the
  night post is on foot. Rejected: building a house, a barge and a horse for one line each.

- 2026-12-25 (run 468) — **a busk is a place, not an event.** Its first listener stands on the road from
  130 m off and calls the bard over, and the crowd stays to wave him off. Far off they are drawn up to
  1.6 times life size, because a wave 30 px tall cannot be seen. CUT: people appearing and vanishing at a busk.
- 2026-12-25 (run 466) — **a tune that starts by itself lets you see its first note coming.** It
  used to begin half a second before that note was due, after every stop, so the first thing a
  child met on walking on was a miss. The camera now climbs back first, the staff arrives after
  it, and the note crosses the whole paper. It costs about three quiet seconds a stop.
  Rejected: making that note wait at the barline, as on opening the game. It would stop the
  bard dead just as he sets off.

- 2026-12-25 (run 465) — **the first meeting of a journey is somebody you can see.** Weather is
  lovely to a player who reads; to a new one it is the bard stopping for no reason, and it was
  half of all first meetings. One meeting in a lifetime leaves the shared day, and only when the day's
  own is not a body. On an upright phone every animal stands about a third nearer, all journey long.
  Rejected: a faster camera turn, which brings them in sooner but whips the road round.

- 2026-12-25 (run 463) — **the iPhone app reaches TestFlight by one button, pressed by the human.**
  Apple holds the certificate, so no Mac is needed and there is none to lose. Rejected: sending
  every merge there, as Android's test app is; an upload to somebody's Apple account is theirs to
  start.

- 2026-12-25 (run 462) — **the shop's build is the one that gets played.** Shrinking an app can
  quietly break the parts the game reaches by name (saves, the tick, files), and until now only
  the unshrunk test app was ever run. Gradle holds no release key, so an unsigned build is all
  anybody can make by accident. Rejected: a key made for the human in Actions. A key whose only
  copy is in a log is no key.

- 2026-12-25 (run 461) — **a tablet gets the phone's pages, drawn larger.** Past a 600 px short
  side, everything made of words is scaled to the screen: 1.24 on the smallest iPad, 1.72 on the
  biggest. Rejected: a tablet layout for each page, which is five more layouts to keep right.
  Tonight's page goes above the fire on any upright screen, as on a phone. On a phone held
  sideways a new instrument or gift keeps its picture, beside the road's name; it was dropped.

- 2026-12-25 (run 460) — **CUT: the last of the staff that stood in the world**, code, tests and
  tools. Nothing on screen changes. The busking crowd keeps its own places on a tall screen: they
  were made to clear that staff, but the shot from behind the bard needs them anyway. The same run
  found the Android app drawing an empty road, and fixed it; its check now looks at the picture.

- 2026-12-25 (run 459) — **the privacy policy can be read in the game**, from the last row of
  the songbook. Apple asks for it inside the app, and a children's game may not link out, so
  addresses are written as plain text. It is the web page's own words, never a second copy.
  Rejected: a corner mark or a settings screen for it (the bottom row takes nothing more).

- 2026-12-25 (run 458) — **one staff on every screen.** CUT: the lane that ran up the road on
  wide screens. Held sideways, a phone gave it 62 px of run with bent lines; a desktop gave it
  116. It was a handsome idea that could not be read, and reading is the point. The flat staff
  now lies along the foot there, as a sheet with two ends, because a note crossing the whole
  width would go three times as fast as on the phone held upright. The switch gives up the
  bottom middle for it. Rejected: the staff above the corner marks (it covers the bard) and
  keeping the lane for desktops only (two staves to look after, and the worse one on the demo).

- 2026-12-25 (run 457) — **the mark is the bard's hat, with a note for its feather.** The old
  one, a ring and a dot, said nothing about a bard or music and looked like a record button.
  The hat is what you follow down the road, and a cream note on red still reads at 29 px. One
  drawing makes every icon and both opening screens. Store screenshots are the game as it is.
  Rejected: captions over them (they would need translating, and the staff with its letters
  says it) and a night scene (nearly black at the size a shopper sees).

- 2026-12-25 (run 456) — **the fire is told in pictures, and words are their captions.** The
  page was six sentences for a player who may not read. Now the road to the festival is the
  first and widest thing on it, tonight's fire catches while you watch, and the end is a lit
  tent, not a flag. Gifts, finds and tomorrow's lands are drawn. One story at most stays in
  words, for a parent to read out, and it is the first to go on a small screen. A gift's full
  sentence is no longer on the page: its picture and name are. The purse is not shown at
  nought, on any day, because an empty counter asks a question nobody needs. Rejected:
  a page with no words (the parent is reading too) and a sound for the fire catching (the
  evening is quiet there).

- 2026-12-25 (run 455) — **every staff on a phone has its clef.** Printed music always starts
  with one, and it is what makes the second line G; a child who learned here would have met
  their first clef on somebody's piano. Drawn by us, at engraved size on the walk. It is
  never explained: it stands where it always stands, curled round G. Closes the old "blocked
  on placement" note, which was about the lane in the world. Rejected: a small clef in a
  corner (it would name no line) and a true-shaped one on the finger staves (a third of the
  page).

- 2026-12-25 (run 454) — **the bard plays what you play, walking too.** Each note brings the
  instrument round to his hands and makes one stroke across the strings; left alone for about
  six seconds he puts it on his back and strolls. Until now it was on his back for the whole
  walk, and at a busk his hand strummed on a clock whether anyone played or not. The point of
  the first minute is hearing that it was you; now it can be seen. On a phone the walking and
  busking shots aim 0.3 m lower, so he stands above the staff instead of behind it: less sky,
  the same road. Rejected: a thinner staff paper (it must be readable at every hour) and a
  brighter mark on the staff for each hit (the staff already answers; the person did not).

- 2026-12-25 (run 451) — **less motion means a camera that cuts.** Somebody who has turned
  off animations on their phone gets no drift, no sway and no swing: each new framing is one
  cut. It used to turn 112 degrees round the bard at every camp. The walk, the notes and the
  birds stay: they are the game. No switch of our own; the phone already has one. Rejected: a
  fade to dark between framings (it would hide the staff as a busk's first notes arrive).
  Screen readers can now name and press everything but the lines and spaces of the two
  practice staves. *Left thumb:* no mirrored layout. The road takes a tap anywhere and every
  button is in the bottom rows, one phone's width across.
- 2026-12-24 (run 450) — **the road's words stand on a shade that fits them.** One soft
  dark shape in the sky's own colour, no wider than the words, darker as the sky gets
  brighter. Amends the wide faint smudge of runs 117-127 and the purse that faded to a
  third: both left words under 3 to 1 all day. Rejected: a bordered panel (a dialog box on
  a painting) and bigger type (the size was never the fault).
- 2026-12-24 (run 449) — **a copy of the walk, in plain words, in the songbook.** "Press a
  keepsake" and "Unfold a keepsake" became "Save a copy of my walk" and "Bring back a saved
  walk" and moved from the instrument case to the songbook's last page. A parent looking for
  a backup should not have to guess the poem, and the case is now only for instruments. In
  the app the copy goes to the phone's save screen, which works with no other app and can
  say whether it worked; the share sheet is for the postcard. Rejected: a share or storage
  plugin (two dependencies for sixty lines), and any cloud copy.
- 2026-12-24 (run 446) — **a view is played, not waited out.** The bard plays the
  tune's last line to the land and a bird goes up for each note, higher for a higher
  one; a tap plays the next note. Amends the silent stop, where the one tap meant
  "walk on". The birds are part of the stop, not a new creature to meet. Rejected:
  cutting the stop (the leg needs one rest from the staff), a line of words saying
  what is happening (a child may not read it), and waiting for the tap (that is a
  stall again for whoever does not know to).

- 2026-12-24 (run 444) — **the phone's staff is a sheet, not a veil.** Its paper is
  nearly solid and keeps its light at night. Amends the half-strength paper of runs
  86-89, which still holds for the lane in the world on wide screens. Rejected:
  pale notes at night (a note should look the same at every hour) and an outline
  round each head (it blurs which line or space the note sits on).

- 2026-12-24 (run 442) — **the practice staff is played with a thumb.** Its four
  corner marks became 48 px buttons at the foot (sideways: beside the staff). Its
  short lines now stand in the column being written, as at the fire. A tune saved
  without a name is "My song". Rejected: hiding Record while a tune is carried,
  since the only way to it would then be letting the tune go.

- 2026-12-24 (run 441) — **a meeting is a look, not a paragraph.** 5 to 7 s, 12
  words at most, and a gift is a picture with a short name, drawn again at the fire. The
  naming of the road, and the rest of the telling, moved to tonight's page. Amends
  runs 287-288 (a stop as long as its line, up to 16 s). Every stop now ignores taps
  for its first moment. Rejected: a gift standing in the world (too small to know
  on a phone), and a satchel to collect them in (a set with gaps is a hook).

- 2026-12-24 (run 440) — **draw enough, and no more.** 60 frames a second at most, 30
  at the fire, in a menu or on a waiting note, one a second behind the practice
  screens, and a steady 30 for a phone that cannot hold 60. Quality is still
  fixed for a session; a phone that could not draw it starts on Low next time. Rejected:
  30 everywhere (timing is read off the motion) and lowering the picture mid-walk.

- 2026-12-24 (run 439) — **your note is the loudest thing.** Measured through a
  phone-speaker filter, the backing had been well over the player's lute. The rule is
  now a check, not an intention: the tune over the band everywhere, by 6 dB or more
  for the lute on a phone. Low notes borrow from their harmonics so middle C carries. Bells
  now sound at the written pitch, which amends the register rule. Rejected: a
  compressor (6 ms late, and the outdoors would pump) and a "phone" sound
  setting (one more thing to choose).

- 2026-12-24 (run 437) — **the fire asks for what you know least.** From the second
  fire, its line is any phrase of tonight's tunes, picked for the place found by
  name least often. Openings alone never asked for low F, A or B. The tunes also
  take turns across legs instead of starting over at each launch. A place found by
  name now counts toward the fade, and needing the dot brings its letter back a
  little; this amends "driven by exposure" in Pedagogy, since recalling a place
  from its name is not a tap in time. Still never marked or shown. Rejected: new
  songs to fill the gap, asking for a place out of nowhere with no tune, and
  swapping the tune of someone who has chosen one.

- 2026-12-24 (run 436) — **the crowd says how it went.** A busk ends with the
  listeners cheering and clapping for three seconds, not a paragraph over the
  next notes. Rule: a line that can be up while notes move is 12 words at most,
  and the journal keeps the full telling for the fire. Cut: the two-sentence
  closing line on the road, and how long you were away in the welcome. Rejected:
  a cheer for a tune nobody played (it would teach that tapping changes nothing).

- 2026-12-24 (run 435) — **a page to choose from, held up while the road waits.**
  The songbook and the instrument case open on one solid page, and the tune holds
  its next note until the page is put away. The bottom corners are a lute and a
  book, not words. This ends the older rule that this game has no panels: words
  over a moving road could not be read. Cut: the corner labels and the timer that
  shut the list. Rejected: scrolling (a turned page is a tap) and pausing the
  music.

- 2026-12-23 (run 434) — **the fire asks for one line.** The opening of
  tonight's tune, on a big staff: each place is shown once, then asked for by
  name. This is the first time a new player is asked to read, not only to tap.
  Cut: the page's "tap anywhere" asking on ordinary nights; the by-heart
  rehearsal is now a button, offered after the line. Rejected: a dot on every
  note (that is tapping a dot), any count of tries, and making it a step you
  must pass to walk on.

- 2026-12-23 (run 432) — **one shader for every ordinary surface.** Cloth,
  stone, bark and leaf differ by numbers, not by program, so the road opens
  sooner and looks the same. Rejected: a loading screen, and splitting the
  download, until a real phone says the start is still slow.

- 2026-12-23 (run 431) — **the fire says three things and lets you go.** What
  you played, how far the festival is (drawn as well as written) and tomorrow's
  road, then one button to walk on and a line saying that stopping is fine.
  Cut: the camp line in the journal, three of the page's six moments, and the
  walk-on door hidden in small print. Rejected: a "good night" button, which
  would do nothing, and any mark for days missed.

- 2026-12-23 (run 430) — **an interruption is a pause, and the next note is
  the way back.** Leaving saves and silences the game; returning finds the next
  note waiting. A walk left less than four hours ago is finished on its own
  road even if the shared day has turned. Rejected: a pause screen, a count-in
  and a rewind, which are three things to learn where one is already known.

- 2026-12-23 (run 429) — **a leg is five to seven minutes.** Roads went from
  1200-1800 m to 570-720 m, with one busk, one view and one or two meetings
  instead of about a dozen stops. Cut: five of six busks a day. The busk comes
  first, about a minute and a half in. Instrument thresholds came down by the
  same share, so each still arrives on the day it did. Rejected: a faster
  walk, which would have hurried the one thing that should not be hurried.

- 2026-12-23 (run 428) — **the tune waits for the player.** On opening, and
  whenever the bard has stopped, the next note stands at the barline until it
  is tapped. Cut: the 21-word instruction, and notes running past a bard who
  is standing still. The tune still keeps its own time while it is played.

- 2026-12-23 (run 427) — **on a phone held upright the staff leaves the
  world.** It lies flat across the lower third, barline at the left, notes
  arriving from the right. The receding lane stays for wide screens. Given up:
  notes coming down the road toward the bard, in portrait. Gained: level lines
  25 px apart and notes that never touch, which the teaching rests on.

- 2026-09-19 (runs 186-194, consolidated at 195) — **task 194 (the
  skylight-ambient-saturation gate) closes end to end, and a
  keyboard/screen-reader accessibility pass (tasks 195-197) ships and
  closes end to end across six runs, self-originated three separate
  times because the idea backlog stayed empty.** Task 194 piece 3
  (run 186) built the TS-side, `dayFraction`-keyed gate uniform piece 2's
  revert asked for, verified with an isolated-algebra check and a
  stashed-vs-built A/B against `tools/skylight-sat.mjs` that found zero
  leak into dawn/golden's shade — closing the last thread run 185's
  consolidation had left open. With no queued work and every standing
  thread (task 173's real-device halves, wave 20, task 189's far-band
  lead) externally blocked, run 187 originated task 195 (the HUD's two
  persistent corners, `instrumentBox`/`songBox`, were unreachable by
  keyboard or screen reader) and shipped its first piece; five more runs
  (188-191) split the surface into case/book rows, the title card's four
  doors, `showSheet`'s doors, and the page's own doors, adding a shared
  `bindRowActivation` helper and an Escape-to-dismiss convention along the
  way, catching and fixing two real bugs live (a Tab-order/DOM-append bug
  and a Tab-trap on a folded page) before closing task 195 end to end at
  run 191. Run 193 originated task 196 (`prefers-reduced-motion` support
  for the HUD's CSS transitions, WCAG 2.3.3) the same way, empty backlog
  and all; run 194 closed the gap task 195's own survey had missed —
  `freePlayScreen.ts` lives outside `Hud.ts` and got the identical
  `bindRowActivation` treatment as task 197. Separately, run 192
  re-measured task 184's "problem 2" (in-runway note overlap) with a real
  beat-to-glyph correlation `headgap.mjs` never had before, overturning
  its own "rare eighth pair" framing (it is the tune's ordinary one-beat
  spacing) and finding no lever that clears the collision without costing
  the pinned envelope's imminent-note legibility for the *ordinary* case —
  moved to Blocked on human rather than shipped as an unverified guess,
  the same shape of call task 179's residual already established this
  project routes to a human. Drift check over the block: CLEAN — every
  run was one of these three named threads (task 194's close, the
  195/196/197 accessibility arc, task 184's re-measurement); the
  accessibility work adds no counter, timer, streak, or content gate, so
  it is reachability fidelity, not a new system the player manages, the
  same test every consolidation applies. The run-195 consolidation itself
  found no code/doc staleness (an Explore-agent pass confirmed
  `bindRowActivation`, `fogReach`, the `prefers-reduced-motion` rule, and
  the skylight gate all genuinely wired into `src/`), but did find a real
  gap in `mobile-friendly.md`'s own scope — its touch-target recommendation
  never anticipated keyboard/AT users at all, so a findings section was
  added there for the first time; `art-quality.md` gained a
  closing-the-loop entry for task 194. Re-tested the two network-shaped
  Blocked-on-human items (the fourth forest song's transcription source,
  the v0.1 git tag's GitHub MCP write call): both unchanged, though the
  network block's own error shape has now been seen three ways (403 →
  connect_rejected → EGRESS_BLOCKED) for the same outcome. Bundle 934.62
  KB unchanged through run 186's shader work → 939.77 KB by run 194 (DOM/
  ARIA wiring, no shaders), still under 20% of the 5 MB budget; this
  run's own changes are docs-only. STATE trimmed the same way runs
  135/145/157/165/175/185 did it: the nine individual handoffs for runs
  186-194 compressed to one run-index paragraph. NOTHING CUT.

- 2026-09-16 (runs 176-184, consolidated at 185) — **task 192 (the
  quality toggle) and task 193 (the fog-reach spec) both ship end to
  end, and all three `docs/research/*.md` notes reach fully closed
  recommendation lists for the first time.** Task 173 piece 2 (run 176)
  shipped the buildable half of mobile-friendly.md's audio-session/
  interruption fix; task 175's residual (run 177) pinned palm-rejection
  with a real test. Task 192 (runs 178-179) shipped a hand-picked
  quality tier — storage, then a title-card toggle — closing
  mobile-friendly.md's whole buildout list. Task 193 (runs 180-181)
  shipped the fog-reach spec and its wiring, closing art-quality.md's
  recommendation 6, the last of its six — so `retention-design.md`,
  `mobile-friendly.md`, and `art-quality.md` are now all fully closed
  against their own ranked recommendations, a milestone this consolidation
  is the first to report. Task 166's long-dangling "skylight ambient
  saturation" remainder (run 182, audit only) was re-measured (noon
  target MET, unchanged since piece 2) and re-filed as its own task, 194,
  since the actual untried lever had never been touched; task 194 (runs
  183-184) built the measurement instrument, confirmed the suspicion with
  real numbers, then tried the actual shader change and reverted it
  cleanly rather than ship a leak into the color script's protected
  CARRYING hours — a real technical lesson (in-shader `sunHeight` doesn't
  rank hours the way the script's CARRYING/ENACTING split needs) now in
  `art-quality.md`'s findings section. Drift check over the block: CLEAN
  — every run was one of these five named threads, each a small opt-in
  addition, a measurement instrument, or rendering fidelity on the
  existing world, never a new system the player manages. The run-185
  consolidation itself found no doc staleness this time (unlike run 175's
  solfège catch) — a code/doc survey confirmed all four shipped
  mechanisms genuinely wired into real app code and run 184's shader
  revert genuinely clean, zero trace in `src/`. Bundle 933.11 → 934.62 KB
  across the block, still under 20% of the 5 MB budget. STATE trimmed the
  same way runs 135/145/157/165/175 did it: the nine individual handoffs
  for runs 176-184 compressed to one run-index paragraph. NOTHING CUT.

- 2026-09-13 (runs 166-174, consolidated at 175) — **task 190 (the scatter
  lower-left question) and task 191 (solfège syllables) both ship end to
  end; task 189 parks after a fifth refutation; task 179's residual is
  confirmed and moved to a human creative-direction call.** Task 189
  (piece 5, run 166) tried an object-mix ablation and found no category
  (scatter/trees/landmarks) holds up as a general cause of the far-band
  hue-spread rise — parked after five pieces without landing a mechanism,
  not closed. Task 190 (runs 167-168) shipped a world-space, per-chunk
  placement guarantee for rock/shrub/log scatter, deliberately not
  camera-aware on the same architecture grounds as the existing tree
  sentinel guarantee; wiring it in and re-measuring found the guarantee's
  own promise (no stretch of road goes without a large form) is real but
  narrower than the camera-frame-quadrant question the backlog item
  originally asked — a genuine finding, not a failure, and now in
  `art-quality.md`. Task 191 (runs 169-172) shipped solfège (do-re-mi)
  labels as an opt-in toggle living in free play, also relabeling the walk
  staff's note ribbon live, mid-walk — the "Considered and rejected" note
  below that once called this a future locale option is corrected further
  down, since it shipped as a coexisting preference instead of a swap.
  Task 173 (piece 1, run 173) proved rather than assumed that the walking
  tune's beat clock survives Low Power Mode's 30fps rAF, with a real
  regression test; its two real-device-only halves (iOS silent switch,
  call/backgrounding interruption) stay open, genuinely hardware-blocked.
  Task 179's residual (run 174) — the dawn/low-sun figure-ground value
  floor — was re-measured and its mechanism confirmed and quantified
  (a bright road behind the bard's legs on every passing pose, a dim one
  on every failing pose), but the fix that data points to is barred by
  task 166's own color-script rule protecting CARRYING-hour moods from
  local tweaks; correctly logged as blocked on a human call rather than
  left looking like unclaimed engineering work. Drift check over the
  block: CLEAN — every run was one of these four named threads, each a
  readout, a measurement, or a small opt-in addition, never a new system
  the player manages. The run-175 consolidation itself found and fixed
  real but small doc staleness (this file's own solfège note, plus two
  in-code comments quoting it) and added an `art-quality.md` findings
  entry for two process lessons: a world-space guarantee and a
  camera-frame metric can measure genuinely different things even when
  both are real, and a fully quantified mechanism can still have no
  permissible lever once it meets an authored constraint. Bundle
  930.29 → 933.11 KB across the block, still under 20% of the 5 MB
  budget. NOTHING CUT.

- 2026-09-09 (runs 160-164, consolidated at 165) — **task 186 (stage the
  creatures) closes entirely, and task 189's investigation adds a fourth
  refutation.** The escort dog's walk-along (160), the owl (161), the
  nightingale (162), and the kingfisher (163) closed out the seven-creature
  arc opened by the deer at run 119 — every staged creature now animates
  and departs correctly in real play. Run 162's build found the reason
  some of them hadn't been: `updateCreature` was called only from inside
  `updateBusk`, a condition an `encounter` phase never satisfies, so every
  met creature had been freezing in place rather than animating or leaving
  since the deer's own first piece — a real bug, not a design gap, fixed
  by moving the call to the unconditional per-frame update. Run 164 ruled
  out a fourth single-variable mechanism (camera mood) for task 189's
  far-band hue-spread question and found a real methodology limit instead:
  the road's daily-calendar-date seed makes the same pose coordinates a
  different generated world on a different real day, so absolute
  measurements may never be compared across a real-day boundary. Nothing
  here is a new mechanic: creature staging is a readout of the walk's
  encounters, and the investigation shipped no gameplay change at all.
  Drift check over the block: CLEAN. `docs/research/art-quality.md`
  gained a findings entry for both process lessons (the staging-bypass gap
  and the daily-seed gap); retention and mobile-friendly stayed unchanged
  since neither touches returning-player or mobile/save behaviour. The
  run-165 consolidation also fixed two stale numbers this document and
  README.md both carried — "nine"/"eleven" tunes, behind by two songs
  since Mulberry Bush and My Bonnie shipped — and gave README its first
  mention of the family-songbook feature (record/import) that tasks
  176-178 built. NOTHING CUT.

- 2026-09-07 (runs 158-159) — **task 178, MusicXML import, ships end to
  end — the songbook-import arc (176 record, 177 MIDI, 178 MusicXML) is
  now entirely closed.** Run 158 built the dependency-free parser straight
  to a melody (MusicXML already states each note's pitch/duration/rest, so
  it does in one step what MIDI needed two pieces for); run 159 wired it
  into `ImportSongDialog` alongside the existing MIDI path, routing by
  file extension (the only reliable signal across browsers/OSes) and
  reusing `midi.ts`'s quantize/transpose/validate pipeline unchanged, per
  the task's own "reuses 177's validation path" framing. Compressed
  MusicXML (`.mxl`, a zip container) is declined by name rather than
  built — unzipping without a bundled library is a new scope question, not
  this task's. Nothing here is a new mechanic: a third way to bring
  outside music in, on the exact engraving rules the built-in songbook
  already passes. Verified live with this environment's Playwright before
  merging, matching every other screen-touching piece in this arc.

- 2026-09-07 (runs 146-156, consolidated at 157) — **v1.3, "the family
  songbook," ships end to end.** Task 176 (record a tune in free play,
  name it, walk with it) landed across five pieces — the data layer, the
  recording state machine, the free-play tap screen, its songbook entry
  point, and the record/name UI plus a "Your songs" shelf — closing the
  arc a household can actually use. Task 177 (MIDI import) followed the
  same split — a dependency-free byte parser, top-note-skyline melody
  extraction, quantize/auto-transpose, validation through the same
  `engravingProblem` every song is held to, and a file-upload control —
  so an uploaded tune is declined kindly, never mangled, on the exact
  rules the built-in songbook and a tapped custom song already pass.
  Nothing here is a new mechanic: both arcs are the one core mechanic
  (tap notes, hear them, no fail state) gaining a way in (record) and a
  way to bring outside music in (import), never a second way to play.
  Drift check over the block: CLEAN — every run was one of these two
  named arcs, each screen-touching piece verified live with this
  environment's Playwright/Chromium before merging, not typed and
  trusted. Bundle grew 902 → 921 KB (free play and MIDI import stopped
  tree-shaking out once something reachable called them) — still under
  2% of the 5 MB budget. STATE trimmed the same way runs 135/145 did it:
  the ten individual handoffs for runs 146-155 compressed to one run-index
  paragraph, run 156 kept in full as the most recent. Direction research
  refreshed per CLAUDE.md pillar 5: nothing in the block touches
  returning-player mechanics or mobile/save behaviour, so
  `retention-design.md` and `mobile-friendly.md` stay unchanged from
  their run-145 refresh; `art-quality.md` likewise untouched — the block
  was UI/data work, not rendering. NOTHING CUT.

- 2026-09-03 (runs 136-144, consolidated at 145) — **the hue-band
  investigation, and two harness lessons worth more than the fix it
  didn't land.** Task 189 (v1.1's "hue-free distance wall" lead) ran three
  measurement pieces without ever landing a shader change: piece 1 found
  and fixed a real bug on the way in (`land-histogram.mjs`'s sky mask had
  been silently broken since run 95's finishing-pass grade, reading
  land-and-sky together on every measurement since); piece 2 found a clean
  correlation (far-band hue spread tracks `landKey.ts`'s pull amount) and
  proposed a mechanism; piece 3's toggle test refuted that mechanism
  outright — the gap grew, not collapsed, with the key forced off. Task
  143 shipped alongside it: the road's shoulder now commits to meadow in
  its final 0.4 m instead of dissolving across the whole band. Both
  lessons — audit every offline pixel-reading tool when a post-process
  pass ships, and a real correlation still needs its own direct test
  before the mechanism built on it is trusted — are now recorded in
  `docs/research/art-quality.md`'s "Findings from shipped work" section.
  Drift check clean: every run in the block was measurement, a tooling
  fix, or a small verified-live terrain fix on the existing world; no new
  systems, bundle 902 KB of 5 MB. STATE trimmed: the individual handoffs
  for runs 134 and 136-143 compressed to a run index (ROADMAP's numbered
  done-entries carry the full accounts) — this file's "At a glance"
  section 4227 → 3858 lines. NOTHING CUT.

- 2026-08-30 (runs 121-134, consolidated at 135) — **the v0.9 arc closes
  for good, and the art loop turns to characters and shapes.** Task 157
  (two device bookmarks, zero-migration) shipped across three pieces,
  closing the v0.9 "road home" retention queue entirely — all seven of
  its ranked recommendations are now shipped or standing design. The rest
  of the block was the wave 18/19 art-quality loop: two more creatures
  (fox, cat, escort dog — 186 pieces 2-3), a settled scrim ruling
  (HUD wash contrast now scales with the sky's own luma instead of being
  a per-wave argument), canopy asymmetry (the true fix for "clone-stamped
  foliage," after tree *placement* was measured innocent), a listening
  posture that finally reads at silhouette level (after two waves of
  "mannequin audience" turned out to be a real posture invisible at
  render distance, not staging), and a first piece of rock shape
  vocabulary (three archetypes replacing one re-jittered lozenge). Three
  panel-named complaints were individually measured and REFUTED before
  any code changed — see the new finding in `docs/research/art-quality.md`
  for the pattern. Drift check clean: every run was a readout, a
  retention arc closing, or rendering/posing fidelity on the existing
  world; no new systems, bundle 902 KB of 5 MB. NOTHING CUT.

- 2026-08-07 (runs 105-120, consolidated at 120) — **the hour reaches
  the ground, and the picture starts agreeing with the prose.** The
  colour arc that wave 13 licensed ran to its honest end: the land key
  became a true chroma rotation (it was measurably desaturating what it
  bound), the committed hours got real grip, the dawn handover trough
  closed, the road and the flowers took their hours, and the low-sun
  value floor finally enacted what three independent measurements
  (dusk-stripe partition, a blind panel's "midtones scooped", the NPC
  "navy voids" refutation) had converged on. Five same-rubric panels
  (13-17) read flat at 4.3-4.45 overall — but the engine lenses now sit
  at 5+ and the deficit moved to design: characters, silhouette
  vocabulary, HUD scrim. The first design answer shipped the same day:
  the deer (task 186) — encounters now stage what their captions
  describe, and stand NOTHING rather than a wrong understudy. Drift
  check clean: every run was a readout of the one mechanic, no new
  systems, bundle 905 KB of 5 MB. Nothing cut.

- 2026-08-05 (overnight loop session, runs ~51-61) — **the v1.0 arc
  closes and Book Two opens.** Six tasks across ten PRs: the moonlit
  walk-on (159 complete — tonight's page gained its one door row and
  the game's first mid-session road rebuild; a leg opens at dusk where
  the evening stood, so the sky needs no seam); task 182 resolved as a
  gauge artifact (the "red noon gate" was the daily road rolling dice —
  frame-quality now measures a pinned road, and the true finding, that
  village noons are the flattest family the game draws, became a gated
  noon-village pose); task 165 complete in five pieces (key-signature
  notation core with carried-vs-shown accidentals, Song.key +
  pickupBeats anacrusis, the signature engraved on the paper's
  extended tail with spelt head steps, My Bonnie Lies Over the Ocean
  from a two-source verified transcription, and the songbook's Book
  Two shelf unlocked at festivals >= 1 — which also fixed the
  pre-existing fold fault by making the book PAGE, so every song is
  reachable on every viewport for the first time); task 60 unblocked
  after a month (Mulberry Bush, the fourth forest song, the book's
  first 6/8 tune — the July entry's prediction held exactly); task 170
  (deterministic baked vertex AO on props and the bard's hat/cloak/
  lute); task 174 (quality tiers that detect on WebKit via OS-major/
  masquerade signals; 'low' finally means no shadow map). Drift check
  clean: every addition is a readout, a pedagogy surface, or rendering
  on the one tap mechanic; no new runtime dependencies; bundle 873 kB
  of the 5 MB budget. Standing law reinforced twice more: a failing
  check is a claim about the check first (182), and a task's
  prescribed fix can be refuted by the code's own record (174's "GPU
  signals"). NOTHING CUT.

- 2026-07-31 (second interactive session, wave 2) — **v0.8 items 6-8 set
  and largely built.** The human, watching the live build: notes should
  come at you from the front and be hit at the bard (built — the songboard
  plank is gone, replaced by a receding parchment ribbon); events should
  announce themselves down the road (built — banner-pole busk pitches,
  wayside cairns, campfire smoke visible from 380 m); "perhaps the ability
  to fail" (resolved as stakes-not-failure, new item 8 — failable moments,
  never a failing walk; queued as ROADMAP task 142). Also this wave: the
  light pass (fog carries hue through ACES now; golden-hour shadows are
  cool; shadow smudges have edges), per-mood camera framings, and the
  walking meter retuned so casual timing holds the walk (miss drain 14 →
  6 on the road only — the busk keeps the human-playtested original).
  Blind re-critique vs the reference games: mean 4.3 → 5.4, best frames
  at 6.75; verdict "one focused wave below shippable." NOTHING CUT.

- 2026-07-31 (second interactive session the same day) — **v0.8, the walk is
  played, not watched** (human-set, watching the live game). New section above.
  Four parallel builds landed in one wave: the walk carries the tune (notes
  during walking, meter-gated stride, song pinning in the HUD — restoring
  v0.1's core mechanic in 3D); walking music exists (adaptive arrangement in a
  sparser walking mode, ambience hard-capped under the music bus, per-partial
  instrument envelopes); the riverside has a river (carved channel, level
  water, banked reeds, deterministic per daily seed); and the figures became
  people (faces, a readable bowled lute, a real strum, listeners that face the
  performance). Two load-bearing rendering bugs found on the way, recorded in
  STATE.md: the foliage material's flatShading was discarding every blade
  normal (the entire "dark shard litter" critique), and the hat brim's dip had
  an inverted sign (why the head vanished from behind).
  NOTHING WAS CUT. The busk remains the social crescendo; vistas still rest
  the tune.

- 2026-07-31 — Twelve interactive critique waves (human-directed, not
  scheduled runs). No vision change: the game is still the v0.6 concept, the
  core mechanic is untouched, and nothing was cut from the Definition of Done.
  What changed is entirely execution — the road corridor stopped grading flat
  the ground the camera looks at, the shader gained a foreground value tier
  where it had no depth term inside 40 m, the songboard moved off the
  vanishing point, the seated pose and the held lute were fixed, and pitch
  contrast was put on a floor that holds at every hour.
  ONE DESIGN RULE WAS DELIBERATELY OVERTURNED, and it is recorded here because
  it contradicts the art-direction section below: "nothing on the ground comes
  within a stop of the sky" is struck. It was a rule about ALBEDO written as
  though it were a rule about rendered value. A sky is bright because it is a
  large dim emitter; the sun is a small ferocious one, and sunlit grass at
  0.22 albedo sits near 7000 cd/m^2 against a clear sky around 5000 — a
  sunlit field is level with the sky it stands under, and what makes a
  photograph of one read front-to-back is that the SHADOWS are three stops
  down. The replacement rule is about spread, not ceiling: the ground's dark
  end stays, its pale end may come within half a stop of the sky. The full
  argument and its measurements are in `src/three/world/palette.ts`.
  NOTHING WAS CUT. The clef on the songboard remains unbuilt and is now
  understood to be blocked on placement rather than merely unchosen (both ends
  of the staff are at their arithmetic floor); that was already true before
  this session.

- 2026-07-15 — Run 0. Initial vision: single-lane rhythm-walking bard game.
  DESIGN.md and ROADMAP.md authored from the seed prompt.
- 2026-07-18 — Run 10 (consolidation pass). No vision drift found — the game
  still matches this document task-for-task (single lane, one meter, bard
  states, scrolling road, two biomes, layered audio). One noted gap: the
  Concept section's "endless road" framing isn't literally true yet — the
  beat schedule is a bounded 300-beat run (~3 min at 96 BPM) generated once
  at scene start, not regenerated. Doesn't violate the Definition of Done
  below (nothing there requires unbounded length), so left as-is rather
  than expanded into a new system this run; tracked in ROADMAP.md for
  after v0.1 ships.
- 2026-07-19 — Run 12 (v0.1 ship check). Every Definition of Done item
  below verified against a real production build; all met, nothing cut.
  v0.1 shipped. Next work (ROADMAP task 13, unbounded beat schedule) is
  post-v0.1 scope.
- 2026-07-19 — Run 14. Added the third scenery biome (Riverside Camp) named
  in the Concept section above but never implemented until now — the biome
  system was hardcoded to exactly two entries. Generalized it to support N
  biomes instead. ROADMAP task 14 (human playtest pass) was next in line
  but can't run without an actual human; logged as blocked and this run's
  slot went to the biome work instead (see STATE.md).
- 2026-07-21 — Run 20 (consolidation pass). No vision drift found — the
  game still matches this document task-for-task (single lane, one meter,
  bard states, scrolling road, three biomes, layered audio, coin readout,
  mute toggle), and a full read-through of every source file found no
  rough edges worth fixing in code. The only cleanup was documentation
  bloat in STATE.md (redundant "Previous status" write-ups duplicating its
  own "Recent runs" log, plus one chronological-ordering bug in that log)
  — see STATE.md. Nothing cut, nothing reprioritized.
- 2026-07-22 — Run 22. Added a "tap to the beat" onboarding hint, shown
  until the first input. Not a mechanic change — every readout this game
  has added so far (coins, distance, mute) assumes the player already
  knows to tap; nothing previously told a first-time player that at all.
  Fades out permanently after the first tap and never returns, so it stays
  out of the way of the "no menus" pillar.
- 2026-07-25 — Human playtest round 1 + overnight art session (tasks
  30–32). The playtest verdict was blunt and correct: the mechanic was
  tuned but the game *looked* like accumulated placeholders. Constants
  were retuned the same day (hit window, meter refill, recomposed
  melodies, beat-synced walk/scroll, stronger biome palettes), then the
  three art tasks executed: a real multi-part bard with a lute, per-biome
  scenery silhouettes, and one unified visual language. The new "Art
  direction" section above codifies it so future runs extend the style
  instead of re-inventing it. Tone section's "soft pixel-art" phrasing
  now reads as "soft procedural shapes" in practice — same intent,
  honest wording for what the game actually is.
- 2026-07-25 (later the same night) — tasks 33–37. Two Concept/Tone
  promises finally became true: the endless road now literally loops
  (village → forest → riverside → village forever, task 35) and the
  palette shifts with time of day (slow dusk cycle, task 36 — world
  darkens, stars and moon brighten, the bard is never darkened). The
  mechanic also gained its own sound: a hit plays that beat's melody
  note an octave up (task 33), so a good run is the player performing
  the tune's top voice — misses still just drop a note out, silent.
  Night sky added (task 34). Consolidation (task 37) found no drift:
  everything remains a readout of the one mechanic. The game as shipped
  tonight is, for the first time, the game this document described on
  Run 0.
- 2026-07-26 (third overnight session) — **v0.3: the songbook.** The
  melody stopped being generated and became *music*: Mary Had a Little
  Lamb, Twinkle Twinkle Little Star and Ode to Joy, one per biome, with
  real note values. A generated phrase could teach where E sits on the
  staff, but a child cannot hum it back, and humming it back is what
  makes the symbols stick. Note values arrived without touching the one
  input, by writing length as spacing. Architecturally this also
  *removed* machinery: markers and audio are now built from one list of
  song notes, so the staff and the sound cannot disagree, and the old
  per-biome pattern plumbing and its batch-quantization caveat are gone.
  The session also built `tools/` — a headless harness that plays the
  game by itself and verifies the pitches it hears — so future runs can
  check their own work instead of queuing questions for a human.
- 2026-07-26 (fifth session, human-directed) — **v0.5: two ways in.** The
  first genuinely new *design* since v0.4, and both halves were human-set:
  pick one song to learn instead of letting the songbook rotate, and find
  another way to learn besides the walking bard. See the new "Two ways in"
  section above. The walk is unchanged and remains the game; free play is a
  complement, not a replacement, and exists precisely because the walk
  cannot ask a child to *read* — only to keep time. Also an art pass: a
  fourth parallax plane (a far ridge) and scenery tiles doubled to 512px
  with silhouettes that differ within a single tile, because the old 256px
  tile repeated three and a half times across a screen and the repeat was
  the first thing you saw.
  Rejected on the way: making the walk itself require pitch accuracy (it
  would turn one tap into aiming, break "playable in under five seconds",
  and add a failure state); and celebrating a finished tune with a score or
  stars.
- 2026-07-26 (fourth overnight session) — **hardening, not new design.**
  No pillar, mechanic or tone changed. Two songs joined the book (*This
  Old Man*, *The Itsy Bitsy Spider*, both verified against published
  sources) and one real defect was fixed: the audio clock was anchored
  once when play began, so over a long sitting the tune drifted away from
  the staff — it is re-anchored every song now. The rest of the session
  went into being able to *trust* what this document claims.
  Two claims turned out to be wrong. "Fade the prompt, never the answer"
  was credited here to the reveal-on-strike and reveal-on-miss handlers;
  measurement showed those can never fire, because the 350ms reveal floor
  always beats the 90ms hit window. The real guarantee is stronger, and
  the Pedagogy section above now says so, with a test pinning the two
  constants together. And the design pillars — "playable in under five
  seconds", "mobile-friendly" — had never been measured at all; they now
  are, across six viewports.
  Rejected this session, with reasons: a fourth **forest** song
  (*Mulberry Bush* is chosen and fits, but no transcription could be
  verified note-for-note without network access, and the forest *This Old
  Man* draft was already rejected for matching the real tune in 6 of 32
  notes — a wrong contour actively mis-teaches a child who knows the
  song); *Wheels on the Bus* (attributed 1939, fails the CC0-only rule);
  and a browser-side audio-sync assertion (five attempts, five different
  answers, the instrument wrong every time — the unit tests carry it
  instead).
- 2026-07-25 (second overnight session) — **v0.2 direction, set by the
  human: teach kids to read music.** New Pedagogy section above; Concept
  extended. The insight that makes this a deepening rather than a pivot:
  the lane already scrolls notes toward a line in time — that IS a
  staff. v0.2 makes it a real one: treble staff lines in the lane,
  markers become true quarter notes at their real pitch positions with
  letter names in their heads and correct stem directions, melodies
  re-voiced to C major (root moves A3 → C4, naturals only) so every
  note a kid meets is nameable, middle C wears its ledger line. The
  mechanic, pillars, tone, and no-fail stance are all unchanged — the
  teaching is pure presentation, and the biome loop is the spaced
  repetition. Rejected on the way: color-coded notes (doesn't transfer
  to real reading), quiz modes (a second mechanic and a failure state),
  rhythm values (v0.3 candidate, changes the input).
- 2026-07-27 — Polish pass (human-directed: "smooth out the art,
  animation, and game"). Nothing cut, nothing added to the mechanic. What
  it actually found was three shipped bugs rather than cosmetics: the
  practice staff drawn at alpha 0 on the live site, the songbook and lute
  buttons drawn underneath the song meter on every portrait phone, and the
  road running off the bottom of the screen in landscape. All three were
  correct in a desktop-sized landscape window and wrong on a phone.

  Two art-direction rules came out of it and are recorded above rather
  than here, because they are standing rules and not history: cream
  belongs to the notation and the furniture may not borrow it, and the
  world has five parallax planes with one of them in front of the road.

  Rejected on the way: shrinking the bard on very short screens to buy his
  hat clearance from the lowest notes (a 28% shrink to fix a 20px overlap
  on one orientation of one device, where notes already draw legibly over
  him); and deleting the song meter's five staff lines when they read as
  mush at 14px — making them legible against the new gold fill was the
  more honest fix than dropping a deliberate idea.

- 2026-07-28 — **v0.6, the road in three dimensions** (human-set). The game
  moves from Phaser 2D to Three.js low-poly 3D with a painterly storybook
  look, and gains a shared daily road, busking, instrument unlocks,
  variable-reward encounters, idle busking, and a campfire. Written up in
  full in its own section above.

  **Cut, and logged here as CLAUDE.md requires:** the five-plane parallax
  stack (answered a 2D question), every Phaser-drawn procedural texture in
  `render/`, and the flat-fill no-gradients rule for the *world* (the
  notation keeps it). The 2D art-direction section is retained rather than
  deleted because its notation rules — cream belongs to the staff, the
  notation may never be musically wrong — still bind in 3D.

  **Not cut, and deliberately so:** the entire `core/` brain, the no-fail
  stance, the no-grading stance, and the pedagogy. A renderer swap is not a
  licence to redesign the game underneath it.

- 2026-11-11 (run 301) — **Book Two gets written.** After ~78
  verification-only runs with every open thread human-gated, the loop
  takes a small self-set arc instead of idling: fill Book Two (one song
  since task 165) with keyed public-domain tunes, one per run, under the
  existing keyed engraving rules. First: *Yankee Doodle* in G. No new
  system, no change to the core mechanic; nothing cut.
- 2026-11-11 (run 302) — *Clementine* in F joins Book Two: the shelf's
  first flat key, so the volume now teaches both directions of the
  signature (F♯ leading up, B♭ falling down). Nothing cut.
- 2026-11-12 (run 305, consolidation) — **Book Two's "still being
  written" line retired.** The shelf holds five tunes in four keys (G, F,
  D, B♭; one and two of each accidental), taken the same night the
  festival is heard — so an invitation promising pages "when it is ready"
  had become untrue. It now points at the shelf instead, and a test keeps
  its count honest against `BOOK_TWO_SONGS`. The Book Two arc (tasks
  220-223) is closed; the volume may still grow, but nothing promises it.
  Core mechanic unchanged; nothing cut.
- 2026-11-12 (run 306) — *Oh! Susanna* in A joins Book Two from the idea
  backlog: the shelf's first three-sharp key (six tunes, five keys). The
  third sharp, G♯, sits in the signature but is never sung — stated in the
  song's comment and pinned by test rather than bending the tune. Nothing
  cut.
- 2026-11-13 (run 307) — *Amazing Grace* in E flat joins Book Two from the
  idea backlog: the shelf's first three-flat key (seven tunes, six keys),
  closing the "Book Two, more pages" backlog item. Pentatonic, so A♭ (the
  third flat) is never sung — pinned by test, as with Susanna's G♯. It sits
  low (B♭3–B♭4, the village's corner of the staff). Nothing cut.
- 2026-11-13 (run 308) — Book Two's shelf names each tune's key: the open
  songbook's row reads "Amazing Grace  in E♭", the key set small, upright and
  in soft ink after the title, and never the part that ellipsizes on a narrow
  phone. Self-set (queue and backlog were empty): the volume exists to teach
  true keys, so the shelf should say which key each page lives in before it
  is opened. Corner label unchanged (title only). Nothing cut.
- 2026-11-13 (run 309) — Songbook rows ellipsize at their end on narrow
  phones. A headless check at 320×640 (post-festival save) showed every plain
  row — no wear mark, no key — clipped off its *left* edge with no ellipsis
  ("nd the Mulberry Bush", "cDonald Had a Farm", "K TWO — TRUE KEYS"): text
  set straight on the right-justified flex row never reached `text-overflow`.
  Every row's words now sit in their own shrinkable span, as run 308's keyed
  rows already did. Layout fix only; nothing added, nothing cut.
- 2026-11-14 (run 310) — B3 hangs under its ledger. The note atlas painted
  every ledger line through the head, so B3 / B♭3 (the low note of *My
  Bonnie* and *Amazing Grace*, a space below middle C) was engraved as a
  line note one step too low. Ledger lines now come from the staff itself
  (`ledgerLineSteps` in `core/notation.ts`: only on even steps, middle C's
  line above a B3 head, two for an A3). Middle C and A5 look as before.
  Engraving correctness on the screen kids learn from; nothing added or cut.
- 2026-11-14 (run 311) — Free play reaches B3. The free-play ladder started
  at middle C, though its own header calls offering "fewer notes than the
  songs use" the worse trade — and since Book Two, *My Bonnie* and *Amazing
  Grace* write the space under middle C. The ladder now runs B3–A5 (fourteen
  rungs, still ≥ 26px each on a 390px-tall landscape phone), with middle C's
  ledger drawn above the bottom rung, as the walk now engraves it. Squeezing
  the margins to fit put that rung under the full-width "Try solfège" strip,
  so the toggle moved to the bottom-left corner. A3 (drawable, written by no
  tune) stays off. Nothing added to the mechanic; nothing cut.
- 2026-11-14 (run 312) — Free play's hint keeps clear of the top rung. On a
  short landscape phone the squeezed ladder put A5's ledger through the
  centred hint line, where it read as an underline. The hint now gives up
  its top padding (to the screen edge if needed) so its words end 10px
  above the top rung; tall screens look as before. Layout only; nothing
  added or cut.
- 2026-11-15 (run 313) — Free play's "keep tapping" link moves to the
  bottom-right corner, mirroring "Try solfège" in the bottom-left. It was
  centred just under the hint, and its box sat across the A5/G5 rungs on
  every screen, so a tap aimed at those notes resumed the take instead of
  playing them. Layout only; nothing added or cut.
- 2026-11-15 (run 314) — Free play's recording hint speaks in tapping
  words. A one-to-three-tap take used to read "does not fill a whole final
  bar" (the save gate checks bars before length); now a short take reads
  "tap more notes — a tune needs 16", and a long-enough take with a ragged
  last bar reads "tap 3 more to finish the bar". Copy kept short enough to
  sit between ● and × on a 320px phone. The save gate itself
  (`engravingProblem`) is unchanged. Nothing added or cut.
- 2026-11-15 (run 315, consolidation) — Practice is back on the plan. A
  play-through found that this document described practice mode (a chosen
  tune as positions to find, a pip on the next one) although no screen
  offers it; the honesty note under "Two ways in" now says so. Task 161
  had been parked under "Blocked on human" since 2026-08-01 because
  practice needed a position-choosing input the walk lacks. Free play's
  ladder has been exactly that input since run 150, refined by runs
  311-313, so practice needs no new input model. Task 161 is unblocked
  and split: 233 (guided practice on the ladder), 234 (found notes
  written left to right), 235 (161's unguided tier). Nothing cut.
- 2026-11-16 (run 316) — Guided practice is built (task 233). Pinning a
  tune and opening *Make a song ♪* now brings that tune onto the ladder:
  a gold note-head pip sits on its next position, a right tap moves it on
  (with a small swell, so repeated notes visibly advance), a wrong tap
  sounds and costs nothing, and the last note sounds a two-note chime as
  the pip wraps to the first. No score, count or title in the hint — it
  says "Tap the line or space by the dot". Recording hides the pip and
  pauses practice; free play still never feeds the scaffold. A tune note
  the ladder doesn't draw is skipped rather than stalling the pip.
  Nothing cut.
- 2026-11-16 (run 317) — The found notes are written out (task 234). In
  practice each right tap writes its note head (soft ink) into the next
  column across the ladder, and the pip waits in the column after — where
  the next note goes — so reading order is shown every bar. A full line
  starts a clean one; finishing the tune starts a clean page. The page is
  derived from the pip's index alone (`practiceLine`), so a wrong tap
  writes nothing. The tapped letter now sits above its column (below it
  from E5 up, clear of the hint), replacing run 316's fixed 44px pip
  offset. Ledger notes carry their own short ledgers. Nothing cut.
- 2026-11-16 (run 318) — By heart in practice (task 235, task 161's
  unguided tier). A *play by heart* link (bottom-right, practice only)
  hides the pip; found notes are still written. Three wrong taps in a row
  bring the pip back for four right notes, then it withdraws again;
  *show the dot* returns to guided. Pure `byHeartTap`/`pipShown` in
  core/freePlay.ts. Per session, not saved, never fed to the scaffold.
  Nothing cut.
- 2026-11-17 (run 319) — Practice in a true key (task 236, self-set; a
  bug found reading the code). `songStepSequence` used Book One's
  naturals-only `staffStepAt`, so practising a pinned Book Two tune
  dropped every sharp and flat (Yankee Doodle lost its F♯s; Amazing
  Grace most of its notes) and the ladder played naturals. Keyed songs
  now spell through `spellInKey`; new pure `practiceKey`,
  `practiceSemitoneAt`, `practiceAccidentalAt` tune the ladder (sound,
  chime, letter "F♯") while practising only — recording stays in
  naturals. Book One unchanged. Nothing cut.
- 2026-11-17 (run 320) — Practice shows the key signature (task 237,
  from run 319's backlog item). Pure `practiceSignature(key)` in
  core/freePlay.ts gives the marks (♯/♭ at the walk's
  `SHARP_SIGNATURE_STEPS`/`FLAT_SIGNATURE_STEPS`, entry order) and the
  room they claim; `practiceLine` gained a `leftReserve` so written heads
  never land on a sharp. Drawn in soft ink while practising a keyed tune,
  hidden while recording (takes are naturals). Nothing cut.
- 2026-11-17 (run 321) — The songbook names the door to practice (task
  238, self-set). Practice was reachable only through a row labelled
  *Make a song ♪*, so a child with a tune pinned had no reason to guess
  that row opens the one place where reading moves you forward. While a
  pinned tune has notes to find, the row now reads *Practise this tune ♪*
  (pure `freePlayRowLabel` in core/freePlay.ts, true exactly when
  `practiceSequence` would give the screen a pip); wandering keeps *Make a
  song ♪*. Recording is still on the same screen. Nothing cut.
- 2026-11-18 (run 322) — Practice sits on page one (task 239, self-set,
  answering run 321's own "is it buried?" question by construction). The
  renamed door still came last in the book, past every shelf, so on any
  phone it lived behind one or more "turn the page" taps. While a pinned
  tune can be practised the row now sits right under *Wander the
  songbook* (pure `orderBookRows` in ui/hudLayout.ts); wandering, *Make a
  song ♪* stays last so it never pushes a tune off page one. Costs one
  song slot on page one only while a tune is pinned. Nothing cut.
- 2026-11-18 (run 323) — Consolidation run, two runs early (due ~325;
  taken now because runs 316-322 all touched practice and the backlog was
  empty). Mentally played wander → pin a tune → *Practise this tune ♪* on
  page one → pip, written line, signature, by heart → chime → back to the
  road; "Two ways in" matches the code. Cut: `stepsUsedBy` in
  core/freePlay.ts, whose doc comment promised a "mark the tune's
  positions on the ladder" feature that was never built (the practice pip
  replaced it) and which nothing in the game called; its tests now check
  `songStepSequence` directly, and the "leaves plenty unmarked" test (the
  dead feature's premise) went with it. No player-facing change.
- 2026-11-19 (run 324) — Dead-export audit, module 1: core/songChoice.ts.
  Cut `homeBiomeOf`, `songMenu` and `songGridLayout` (+`GridLayout`), each
  reached only by tests. `homeBiomeOf` was the leftover of the 2D game's
  "the road settles in the pinned tune's home biome" — the 3D road never
  called it, yet "Choose a song" above still promised it; that paragraph
  now says what the game does. `songMenu`/`songGridLayout` laid out the
  old grid picker that the paged songbook (`bookPage` in ui/hudLayout.ts)
  replaced. Ten tests went with them; the pinned-tune tests that remain
  check that a pin holds in every biome. No player-facing change.
- 2026-11-19 (run 326) — Dead-export audit, module 3: core/coins.ts, cut
  whole. Both its exports were test-only fossils of the 2D game:
  `accumulateCoins` (coins trickling in at a rate scaled by the meter) and
  `crossedCoinMilestone` (the 25-coin chime, task 78). The 3D road pays
  coins per hit in core/performance.ts, scaled by warmth and streak, and
  has no coin chime. Ten tests went with the module; performance.ts's two
  comments that cited it now stand alone. No player-facing change.
- 2026-11-20 (run 327) — Dead-export audit, module 4: core/dusk.ts,
  core/distance.ts and core/worldLayout.ts, each cut whole. None was
  imported outside its own test: the 2D game's distance-driven dusk curve,
  its walked-distance accumulator and its lane/road pixel layout. The 3D
  road's hours come from the sky keys and it has no distance readout or
  screen-pixel lane. 21 tests went with them; PLAYTEST's round-6 dusk
  item and two color-script.md sentences that called dusk.ts live were
  corrected. No player-facing change.
- 2026-11-21 (run 330) — **task 247: a family can let one of its own
  tunes go.** Run 329 found the eight-tune Your songs shelf had no way
  out — a full shelf blocked recording and importing for good. Each Your
  songs row now carries a small × to the left of its title (the title,
  which a pin-tap aims at, does not move). The × turns that same row into
  "let “Title” go?  yes"; only the title shortens at 320px. The yes is not
  live for the first 450ms (`LET_GO_ARM_MS`), so a double tap on the ×
  can't answer itself; anywhere else on the row, or the book folding,
  keeps the tune. A pinned tune that is let go hands the walk back to
  wandering. Farewell line: "“Title” has gone on down the road. The shelf
  has room again." The full-shelf message points at the ×. Book One/Two
  rows never get one. A "keep" button was tried and cut the same run:
  at 320px it left the title one character wide.
- 2026-11-21 (run 331) — Dead-export audit, module 7: core/instruments.ts.
  Four test-only exports cut. `describeUnlock` and `unlockRatio` were for
  an unlock card and a HUD progress ring that were never built.
  `nextLockedInstrument` was a "coming up" line for the campfire, also
  never built, and now ruled out: instruments are found at the fire, not
  chased toward (retention-design rec 7, "mementos, not checklists").
  `newlyUnlocked` was replaced by RoadStage's `noteUnlocks`. Eight tests
  went with them. No player-facing change.
- 2026-11-21 (run 332) — Dead-export audit, module 8: core/notation.ts.
  `noteNameAtStep` (a twin of `letterForStep`) and `solfegeAt` (a
  pitch-side entry the game never uses) cut. No player-facing change.
- 2026-11-22 (run 333) — Consolidation. "Book Three: the songs you
  bring" said idea-stage and festival-gated. It has shipped since tasks
  176-178 and is not gated, so the paragraph now describes the game as
  built, including the eight-tune shelf and run 330's let-go door. No
  code change, nothing cut.
- 2026-11-22 (run 334) — Dead-export audit, module 9: core/performance.ts.
  Two test-only exports cut, both describing designs the game chose
  against. `isBardWalking` was a binary walk/stop at the meter's
  `walkingThreshold`; the game eases the stride instead (`walkPaceFactor`,
  stopping only at `WALK_STOP_METER`), because "a binary walk/stop reads
  as punishment". Its tests claimed one miss *stops* the bard, which the
  game never does; they now pin the easing stride. `warmthLayers` claimed
  audio and effects shared it so layers arrive on the same note; neither
  does — audio/adaptive owns per-layer thresholds with hysteresis. No
  player-facing change.
- 2026-11-22 (run 335) — Dead-export audit, module 10: core/songMeter.ts.
  `isWalking` cut (the binary walk/stop line again, no game caller), and
  the meter's `walkingThreshold` renamed `fullStrideMeter`: below it the
  bard still walks, just slower, so the old name described the cut
  design rather than the game. No player-facing change.
- 2026-11-23 (run 336) — Dead-export audit, module 11: audio/adaptive.ts.
  No export cut (every test-only one is an honest readout of live
  state). The audit's real finding: the drone table's promise that the
  backing only sounds C, D or G "so it can never sit a semitone off" the
  songbook stopped being true with Book Two. *Oh! Susanna* (A) droned on
  C under thirteen C♯s, and *Good King Wenceslas* (D) under four. The
  backing now takes the tune's key: the biome root stays whenever its
  stack is already in key (all of Book One, and the G/F/B♭/E♭ tunes),
  otherwise the root moves to the tune's tonic in the nearest register.
  A test holds every shipped tune × biome × layer to its key.
- 2026-11-24 (run 339) — Dead-export audit, module 14:
  audio/instrumentVoice.ts. Cut `soundingFrequencyHz` (the game's
  `planVoice` did the same shift inline), the `register: false` note
  option (written for a notation preview that was never built) and the
  per-note `cancel()` handle (nothing ever cancelled a note; notes ring
  out under the bus fades). No player-facing change.
- 2026-11-24 (run 340) — Dead-export audit, module 15 (the last):
  three/fx/SongNotes.ts. Cut the `active` getter (no caller) and
  `setAnchor` with its straight-along-the-heading fallback (the road
  stage always handed over its live road sampler, so the stored origin
  and heading were never read); the sampler is now required at
  construction. The audit, opened run 323, is closed: no export is
  referenced nowhere, and the test-only ones left are named seams. No
  player-facing change.

- 2026-11-25 (run 343, consolidation) — Runs 334-342 were the end of the
  dead-export audit, a drone fix (the backing now follows a Book Two
  tune's key), and a pillar-1 re-measure. Drift check clean: no new
  system, no new runtime dependency, bundle 955 kB of the 5 MB budget.
  One doc fix: the Pedagogy section's letter-fade ladder now matches the
  code (1800 → 1350 → 950 → 600 → 350 ms floor; it used to say the
  letter finally stops arriving before the tap, which contradicted the
  floor described in the next paragraph). **Honest status of pillar 1:**
  on a throttled phone profile the first visit reaches its first playable
  note in 5.2-5.6 s, over the 5 s line, because of boot CPU, not
  download. Task 261 is the fix. NOTHING CUT.

- 2026-11-29 (run 353, consolidation) — Runs 344-352 were pillar 1's
  boot work (tasks 261-265: boot marks, far chunks deferred, async shader
  warm-up where the extension exists, and the AO bake shipped as a
  dev-time table for the world and the bard) and the instruments' own
  bodies (tasks 266-269). Drift check clean: no new system, no new
  runtime dependency, bundle ~983 kB of the 5 MB budget. **Honest status
  of v0.6's "each instrument audibly and visibly distinct":** five of six
  now have their own body (lute, reed flute held at the lips, hand drum,
  open-framed harp, cranked hurdy-gurdy); the Ring of Bells is still
  drawn with the lute's body, and task 270 is the fix. **Pillar 1:** the
  headless phone profile is still a little over 5 s to the first
  credited tap, and the remaining gap is mostly SwiftShader emulating the
  GPU, so a real phone has to settle it (PLAYTEST Round 7). One comment
  fix: `InstrumentParts` described its tiers in lute terms only. NOTHING
  CUT.

- 2026-11-29 (run 354) — Task 270: the Ring of Bells is drawn as a bell
  tree (handle, post, two crossbars, four pale bells with dark mouths and
  clappers), in the lute's carries. **v0.6's "each instrument audibly and
  visibly distinct" is now six of six.** No instrument id falls through to
  the lute any more (tested). NOTHING CUT.
- 2026-12-02 (run 363) — Task 280: the welcome-back line (retention rec
  5) is said after the road's greeting instead of being replaced by it;
  on a coming-back visit the walk's first-visit instruction stands down
  (the player has played before). NOTHING CUT.
- 2026-12-02 (run 364, consolidation) — Runs 354-363 added no system and
  no runtime dependency. Since 353: the bells' body (270, six of six
  instruments now drawn distinct); the judge follows the ear and the
  finger (272-277: the beat clock subtracts the audio output latency,
  clamped to 0.3 s, and a tap is judged at its event timestamp, clamped
  to 200 ms; both are readings the browser already gives, so the one
  core mechanic is unchanged, only judged more fairly on phones and
  Bluetooth); and the journal gained one waiting slot (279-280:
  `Hud.sayAfter`, one line behind the current one, never a queue), so a
  first visit reads the greeting and then the instruction, and a coming
  back reads the greeting and then its welcome. The core mechanic as
  written above still describes the game. One tidy: the instruction's
  stand-down in `startWalkingTune` was an early `return` as the
  function's last statement, now a plain condition so later code can't be
  skipped by it. README's how-to-play says to tap to what you hear.
  Bundle ~986 kB of 5 MB. NOTHING CUT.
- 2026-12-03 (run 365, task 282) — A breath between festival songs. Each song's
  line now holds 6 s and the fire waits 6 s (`FESTIVAL_BREATH_SEC`, never
  shorter than the hold) before raising the next title, instead of
  raising it in the same frame and replacing the line unread. Chosen over
  `sayAfter`-ing the title because a title that lands mid-song names a
  tune already playing; a breath is also what a real set has. A tap in
  the breath raises the next song at once. Praise-shaped line unchanged.
  NOTHING CUT.
- 2026-12-06 (run 374, consolidation) — Runs 365-373 added no system and
  no runtime dependency. Since 364: a breath between festival songs (282);
  journal lines hold for their reading time, not a fixed time per call
  site (284-285, `readingHoldSec`: the caller's floor or 1 s plus 200 wpm,
  capped at 16 s); an encounter's gift reads as a sentence and its stop
  lasts until its line is read, 7 s to 16 s (287-288); and tonight's page
  keeps off the fire and the seated bard on a phone (290,
  `tonightsPageBox`). All of it is reading and framing around the one
  core mechanic, which as written above still describes the game: a tap
  still walks on at once from any stop, so a longer hold is never a wait.
  The page comment in `Hud` that said "the left margin is the page's" now
  says that holds at 16:9 only. Bundle ~988 kB of 5 MB. NOTHING CUT.
- 2026-12-09 (run 384, consolidation) — Runs 375-383 added no system and
  no runtime dependency. Since 374: tonight's page opens once the camp
  line has been read (291, `campPageDue`, capped at 30 s, a tap opens it
  at once); walking on cuts the camera onto the new road instead of
  flying 1.2 km to it, and the cut lands on the walk's framing and the
  subject's heading (294, 299, `CameraRig.cut`); a busk's closing line
  no longer contradicts itself (295, `closingLine`); on a tall screen the
  encounter has its own framing so the met animal is in the picture
  (297, `tall` / `tallFrame`); and met figures are now measured for being
  hidden, not just off-frame (300; 3 of 19 meetings hidden on a phone,
  fix queued as 302). All of it is reading and framing around the one
  core mechanic, which as written above still describes the game. The
  camera's header comment, which still said transitions are "never cut",
  now names `cut()` as the one exception. Bundle ~989 kB of 5 MB.
  NOTHING CUT.
- 2026-12-13 (run 395, consolidation) — Runs 385-394 added no system and
  no runtime dependency. Since 384: a met creature is stood where the
  settled encounter camera can see it (302, `sightCandidates` /
  `clearestSpot`, the drawn spot tried first); leaving a meeting eases the
  bard's stride in over 1.5 s so he stays in the picture while the camera
  turns back (304, `settingOffPace`); a meeting with nobody stood keeps
  the road in a portrait shot (305, `encounterUnstood`); and a weather
  meeting draws the weather its line names, lifted only while met (307-310,
  `meetingAir`: seed-fluff tide, knee mist, sun-shower rain, snow out of
  season). The three sky lines (first star, moon ring, green light) were
  checked by playing and show nothing yet (311); they are queued as
  313-315. The weather fields are particle air the stage already had a
  crossfade for, not a new system; the tap still walks on at once from
  any meeting, so the core mechanic as written still describes the game.
  The camera's header comment now names the meeting framings. Bundle
  ~995 kB of 5 MB. NOTHING CUT.
- 2026-12-16 (run 404, consolidation) — Runs 396-403 added no system and
  no runtime dependency. Since 395: the three sky lines draw their sky
  while met, each with its hour window narrowed so the line only rolls
  when the sky can be true (313 first star, 314 moon ring, 315 green
  light); the glow-beetle meeting lifts its own small field of green
  lights the way a weather line lifts its air (317, `CREATURE_AIR`); the
  standing heron (318) and the hares' ring (320) got figures; the
  following otter was looked at and left unshown with the reason written
  down (319, `CREATURE_UNSHOWN`: the river is behind the shot or a few
  pixels tall in it). Every creature line is now decided, and
  `CREATURE_PENDING` (empty) is the test-pinned list of any that are not.
  The hares are the one figure that does not leave: they stay sat and
  are let go 30 m behind. The tap still walks on at once from any
  meeting, so the core mechanic as written still describes the game.
  Two stale comments fixed (`meetingFigureFor` still said "'deer' so
  far"; `updateCreature` did not name the hares' exception). Bundle
  ~1007 kB of 5 MB. NOTHING CUT.
- 2026-12-19 (run 414, consolidation) — Runs 405-413 added no system and
  no runtime dependency. Since 404 the work was words and the fire. The
  camp line counts coins in words like the welcome-back does (323,
  `coinsInWords`: "a single coin", not "1 coins"). Each meeting hands over
  gifts from its own list inside its kind, so the hares no longer give a
  fish scale (324, `ENCOUNTER_GIFTS`; seeded draws unchanged). The arrival
  at the fire keeps the bard in frame from frame 1: `CameraRig.carry`
  moves the camera by the few metres he steps from road to seat (325). The
  swing to the fire hurries across the bearing where his back hides the
  flame (328, `roundTheBack`), which brings left-of-road camps from about
  2 s hidden to about 0.35 s on a portrait phone. Run 413 measured what
  is still wrong: in the settled portrait camp frame the held
  instrument's neck crosses into the flame on 4 of 6 days
  (`tools/camp-gap.mjs`). That is task 332. Tapping still walks on at once
  from camp and from any meeting, so the core mechanic as written still
  describes the game. The camera's header comment now names `carry()` and
  `roundTheBack`. Bundle ~1011 kB of 5 MB. NOTHING CUT.
- 2026-12-23 (run 421, human-set) — The rendering pipeline is physically
  based: PBR materials with generated normal and roughness maps, light from
  a live HDR capture of the game's own sky, real reflections on water,
  contact shadows, temporal anti-aliasing, motion blur, bloom and light
  shafts (`src/three/render/`, `finishing.ts`). The low-poly shapes, the
  authored colour script and the core mechanic are unchanged. CUT: the
  three-band diffuse ramp, and water's painted-on rim highlight, which stood
  in for a reflection.
- 2026-12-23 (run 422, human-set) — Whoever is on the road casts a shadow
  that meets their feet: figures get a close shadow map of their own
  (`render/figureShadow.ts`), sharp at the boot and softer with distance,
  and the sun's wide map is redrawn when it goes stale instead of every
  frame. The game is otherwise unchanged. NOTHING CUT.
- 2026-12-23 (run 423, human-set) — A mesh merged from several materials now
  says which part is which, so crowns are leaves, trunks bark and iron iron.
- 2026-12-23 (run 424, human-set) — **The game is now a phone app first.**
  "v1.0 for mobile" at the top of this file sets the target; ROADMAP.md holds
  20 new tasks in place of the old queue. Decided here: a leg is 5 to 7
  minutes (roads are 1200-1800 m at 2.2 m/s, so 9 to 14 minutes today), the
  first note waits for the player, and each fire offers one line to find.
  CUT from the queue: 341 (the willow's silhouette), because it is not what a
  new player trips on. FOLDED: 339 (`paintOrder`) into M3; 340 (tune quality
  to a real phone) into M12.
- 2026-12-23 (run 425) — The memory files were cut to what is true now;
  history is in `docs/archive/`. Nothing in the game changed. CUT from the open
  questions: the v0.1 tag, a fourth forest song, art-critique wave 20, and a
  brighter dawn road behind the bard. v1.0 needs none of them.
- 2026-12-23 (run 433) — The game has a sound switch, bottom centre on every
  screen, and in the app a light tick on each note hit. No tick on a miss, no
  separate haptics setting (the phone's own is obeyed), and no vibration in a
  browser. NOTHING CUT.
- 2026-12-24 (run 438) — Coming back opens on the road, not on a menu. CUT: the
  title card, the coin line on a new day, and the fire's one fixed welcome (a
  small find in the case instead, a different one each day). MOVED: the second
  bookmark and the picture quality, to the back of the songbook. The other
  bookmark is also on the sign when it holds a journey.
- 2026-12-24 (run 443) — The phone's font-size setting is obeyed, up to 150%.
  CUT at big sizes: the day's moments on tonight's page, when they would force
  the type down. Past 150% a sentence no longer fits over a 360 px road.
- 2026-12-24 (run 445) — Letters fade only for notes played in time by someone who
  is not drumming (`core/attention.ts`). CUT: "a miss brings the letter back", which
  no tap could ever trigger.
- 2026-12-24 (run 447) — Letters leave when they are ready: one step on a place's
  first day, none while as many notes go by as are played, and closing and opening
  the game no longer starts the day's fading again. In the simulated month a steady
  player's letters first come late around leg 3 (was 1) and reach the floor around
  legs 6 to 9. NOTHING CUT.
- 2026-12-24 (run 448) — The road answers: a line of the walk's tune played to its end
  sends a few birds up from the grass ahead, and one calls back the last note. It says
  nothing about a line that was not played, and shows no count. NOTHING CUT.
- 2026-12-25 (run 453) — The store listing says "designed to teach", never "teaches",
  and a test holds it to that. The privacy policy is a page of the web demo. NOTHING CUT.
- 2026-12-25 (run 464) — A busk's crowd gathers and never leaves: one person waits, and
  another comes over for every five notes played. It used to open full and thin out while
  the player warmed up, which emptied the road on every beginner. Playing well still pays
  more and thickens the band. CUT: listeners leaving and coming back, and the lines about it.
- 2026-12-25 (run 470) — A busk's listeners stand two each side of the bard, so every face
  can be seen. CUT: the rule that on a phone the whole crowd stands to his right.
- 2026-12-26 (run 485) — Every village stretch has a few cottages by the lane, and their
  windows light in the evening. The fire draws a cottage for tomorrow's village, and a promise a
  child can see kept is a reason to come back. A meeting and a view stay clear of them. NOTHING CUT.
- 2026-12-27 (run 504) — A meeting is played for: each tap is the next note of the tune the walk
  broke off, and whoever is met joins in with what they have. CUT: a tap to leave a meeting. A line
  played to its end leaves, and so does not tapping, in the same five seconds as before.
- 2026-12-27 (run 511) — A road walked on into the night has the moon it is named for, crossing the
  sky as the road goes by, and a night light enough to see the bard in. The clock steps over
  midnight; it used to run the sky back through noon. NOTHING CUT.
- 2026-12-27 (run 519) — The grey dog does what his line says: he walks beside the bard for a line of the
  tune, wagging to it, then sits and is left behind. CUT: his old exit, a held distance out of the frame.
- 2026-12-28 (run 524) — The first picture of a leg is no longer its darkest. The day starts a little later
  (0.245, was 0.22), dawn lights the land more, and its light is turned from lemon to peach. The
  land's middle value went from 47 to 81 on a forest road. NOTHING CUT.
- 2026-12-28 (run 525) — No long waits on a leg. The busk comes after 58 to 91 seconds of walking (was up to 117),
  and after it the next thing is never more than 68 seconds off (was 80 on an ordinary day, 156 on the worst).
  Nearly every leg now has two meetings, so whoever was met is remembered for twelve. A leg played through took 5 min 37 s.
  CUT: legs with one meeting, nearly all of them, and a view on the highest ground when that leaves a long wait beside it.
- 2026-12-28 (run 529) — Play by heart is offered to whoever only wanders: one of today's tunes, heard on three
  roads, when its letters have gone, and never one of the last two asked for. It starts written, its first note
  waits, and the notes leave as they are played; a stumble brings them back for a few notes, not for good.
  The walk keeps its notes for a wanderer, because it is where they are read. CUT: starting on an empty staff.
- 2026-12-28 (run 532) — The road flowers for each note played on the walk, up ahead and on both sides, taller for a
  higher note. Playing the first leg at 360x740, the staff was the only thing that answered a tap; the
  road noticed only whole lines, with birds, every 20 seconds. A note not played grows nothing, and nothing is counted, kept
  or said, so it is an answer and not a grade. The flowers have three colours of their own, by turns: a colour for
  each letter was rejected, because a child would read the colour and not the staff. NOTHING CUT.
- 2026-12-28 (run 534) — The bard's hat stands on the page from 0.2 s until the road is drawn; a new
  player used to look at nothing for four seconds. It is the phone apps' opening screen, same size and
  place, so there one becomes the other. No bar and no words: it is short. CUT: three.js's own lit
  materials, from the build only, and the second byte of the baked shade. Neither can be seen.
- 2026-12-28 (run 541) — Somebody comes the other way. Three first legs played through each had stretches of about a minute
  with nobody on the road, where only flowers and birds answered. Now up to two people a leg walk toward the bard and past, in the
  longest stretches after the busk, and wave if the tune is being played. If it is not they only go by. It stops nothing, says
  nothing, pays nothing and is not kept. Never before the first busk (somebody waves from it already) or on the way
  to the fire. A child's raised arms go out wide now, here and at a busk: they were behind the head. NOTHING CUT.
- 2026-12-28 (run 543) — The walk up to the first busk has two tunes. It was one tune four or five times over, and then
  the busk played it twice more: 97 seconds of *Mary*. Now, after 30 s or more and at the end of a pass, the walk goes over to
  another tune of the same country without missing a beat, and its name is said. The busk still plays the first, because it
  is better to stand up in front of people with a tune just warmed up on. A new player's second tune is *Hot Cross Buns*,
  three notes. A chosen tune never changes, nor does one with under 12 s of road left. The month of walking still fades and asks for every
  letter. CUT: nothing; rejected a new tune at the busk itself, because it would be sight-read before a crowd.
- 2026-12-28 (run 544) — On a phone held sideways, the fire's two buttons stand a mark lower, level with the sound switch.
  They lay over the fire's foot and the bard's legs, on the one screen that is there to be looked at. NOTHING CUT.
- 2026-12-29 (run 548) — One app is heard at a time. Playing with sound stops a podcast, and the bard goes quiet when
  another app or a ringing phone wants to be heard, until a tap. With the sound switch off the game leaves their own music
  alone. NOTHING CUT.
- 2026-12-29 (run 561) — Every tune of the walk says its name once, with its picture. Played through as a newcomer, the
  tunes after the busk, more than half of a leg, came up unnamed, and the fire was the first to say what they had been.
  The first tune of a visit is named after five notes, so the picture answers what a child has just heard; a
  later one as its staff comes back. Never over another line, and a tune of their own choosing is not named again
  at every stop. NOTHING CUT.
- 2026-12-29 (run 571) — At a meeting a half-known note stands without its letter for 0.3 to 1.2 s, longer the better it is
  known; then the letter comes. A tap before that leaves the note on the paper as ink for a second, with its letter: a struck
  note used to be gone in under half a second, which would be asking and not telling. The three seconds a meeting waits for a tap
  now begin when the note stands there, so waiting for its letter costs nobody the line. Nothing is counted or kept
  from it. Rejected at a view: the bard plays there himself, so a watcher's letter would come after its note. NOTHING CUT.
- 2026-12-30 (run 583) — The rings round a waiting note fit the room between it and the buttons, and the bottom row stands 10 px
  lower on an upright phone. A waiting middle C had its rings over the sound button on small phones, and on a short one with a
  gesture bar the note itself passed under it. Rejected: lifting the staff, which would cover his hands. NOTHING CUT.
- 2026-12-30 (run 585) — The people of a meeting stand on the road from 90 m off, turning to him as he comes, and those who know him
  wave. They used to appear beside him on the frame he halted, so the forty seconds before a meeting were the emptiest of a leg.
  While somebody comes the other way the flowers open on the left, because they hid all of them but the face.
  Rejected: a third passer-by, or anything new to find; the road already had people, only not shown. NOTHING CUT.
- 2026-12-30 (run 586) — An animal to be met is on the road from 90 m off as well, a little larger than life until he is near. It used
  to appear beside him as he halted. Its place is still the first one the meeting's camera can see, now looked for ahead of time and
  one sight line a frame, so that the tune does not stutter. It does not turn to him as people do: it is met side-on. NOTHING CUT.
- 2026-12-30 (run 587) — **the stone at a stop hides nobody** (M162). The standing stone that says somebody is ahead stood 3.6 to
  4.8 m left of the lane, between whoever waits and the walk's camera. Over 30 days it hid 4 of 25 animals for some of the way up to
  them, a deer until he was nearly beside it; no people. It is 6.4 to 7.6 m out now, as far short of the stop as before: 0 hidden,
  still in the picture from 60 m every time, and in landscape no longer a pillar at the edge of the meeting's own shot.
  Rejected: behind them, where it would stand up out of an animal's back. NOTHING CUT.
- 2026-12-30 (run 594) — **The road the fire promised waits** (M172). Legs 7 to 9, played two days apart: each fire named and drew
  tomorrow's road, and each time another one was there, because a day's road was gone when the day was. The player this game is for walks
  about three days a week, so for them the promise was mostly broken. Now the next walk is on that road whenever it is, and the sign draws
  its lands as the fire did, so a child who can't read knows it again. Whoever walks daily still shares the day's road with everyone.
  CUT: the shared road for somebody back after a gap; nobody could see that sharing, and the promise is seen every night.
  Rejected: saying "next time" for "tomorrow", which would have mended the words and not the promise.
- 2026-12-30 (run 596) — **A tune rests a leg, then comes back** (M174). Over 300 simulated months the rotation moved on by one place a leg,
  so of five or six tunes two or three were the last leg's, a third of the legs opened on one of those, and two legs in three had some tune
  for the third time running (at worst eight). Now the twelve go by halves from the fourth leg on: nothing twice in a leg (but for the busk), nothing on two
  legs running, everything again on the next but one, which is two to five days for the player this is for: time to half forget it, which is
  when hearing it again teaches. Each leg also meets the low, middle and upper staff, whatever land it crosses. The first three legs are as they were.
  CUT: the per-land rotation, and that a tune always belongs to the land it is heard in; nobody could see that rule.
  Rejected: remembering what was played lately, which would be one more thing to save for the same result.
- 2026-12-31 (run 597) — **Another view each walk** (M173). What stood at the view went by the land there, one thing to a land, so over
  sixty simulated months of three walks a week one view in three was the last walk's again, and about once a month the same one came three
  walks running. Now they take turns by the leg, whatever the land: a windmill, a castle, a gate with a great bell, a tower, old arches.
  The gate and the arches are new, since three taking turns would still have been the same three all month. The bell swings to each note,
  as the mill turns to it, so two of the first three walks have a view that answers the thumb.
  CUT: that a mill means a village and a castle the river; a mill stands well among pines, and the rule cost the surprise.
  Rejected: remembering the last views in the save, for the same reason as run 596. The bell makes no sound: it would talk over the tune.
- 2026-12-31 (run 601) — **Shadows are shade, not water** (M179). On Medium and High a shadow over the brown lane was navy, and a tree's at
  dawn looked like a river. The skylight greyed the brown and the sky's hue then turned it blue. Now it keeps the ground's own hue with a tenth of
  sky: 118,91,44 in the sun is 60,64,48 in the shade (was 40,67,87). `shade-colour.mjs`.
- 2026-12-31 (run 604) — **The evening is seen before the page** (M183). Each day's dusk is its own, but the camera landed on it at 1.6 s and the
  paper lay over it at 2: 0.4 s of a sky the whole day had been walking toward. Now "Walk on" and the fire's offer still come at 2 s and work at once,
  under a bare sky, and the paper comes at 4, or at a tap. Nobody waits for it who does not want to.
  CUT: the separate, longer wait on a night with a moon; every night has it, and that night's doors come two seconds sooner than they did.
  Rejected: a shorter page (it is already down to pictures), and a longer look: at 4 s a child is asking what happens next.
- 2026-12-31 (run 605) — **The ringed moon stays whole above the page** (M184). On an upright phone the page covered the foot of its ring, on the
  one night in five a child is told to look up. Two causes: the camera's breath carried the moon 14 px down, and the page took all the room up to the
  purse. Now the moon keeps its place on the screen, level with the purse, and on that night the page stands a little lower. Only "Your walk is kept" or
  the postcard's words give way, by the rule there already was.
  CUT: nothing. Rejected: a stiller camera at the fire (the scene needs its breath), and a smaller ring (it is the thing to look at).
- 2026-12-31 (run 606) — **The cat's wall and the birds' posts are lit** (M185). All afternoon the side toward the camera was near black, a hole in
  a sunlit field, and darker than the cat, owl, nightingale or kingfisher on it. They now have the light the animals have, and the wall reads as stone and
  the posts as wood at every hour. The wall's upper course is a little deeper: lit, its ledge was a dashed white line. The other meetings' props (cart, hull, staffs) had
  this light already. CUT: the rule that kept it from them. Rejected: the houses' weaker light, because the animals beside it have the full one.
- 2026-12-31 (run 607) — **The fire's line is new all the way to the festival** (M186). Four lines were remembered, so in thirteen fires about two came
  back, and a line that comes back can be played from memory. Twelve are remembered now: in the simulated months every one of thirteen is new for
  every kind of player, and in a second month none returns within twelve fires. The places still come round, in other lines, which is the practice that
  counts. The cost: after the seven Book Two tunes have each had their turn, a few evenings ask a new plain line before an old one with a sharp.
  CUT: nothing. Rejected: remembering every line for ever, since the oldest coming back after a month is a fair question again.
- 2026-12-31 (run 615) — **Nobody met is the colour of the wood** (M196). The charcoal burner wore ash grey, and in an evening forest that is the
  ground's own tone: at his worst place under a quarter of him stood off it. Measuring everybody there found one worse at every hour, the pilgrim woman, in sage green on
  grass (a third of her, in the middle case; four fifths now). She wears pale blue; he a washed shirt and blue trousers, with a straw basket heaped with
  charcoal, so that a child can say what he does. His worst place is now twice what it was; by day he stands out a little less than he did.
  CUT: the rule that sleeves are always the darker cloth; a shirt is one cloth. Rejected: more light on everybody (`fill`), which flattens people who
  are plain already, and leather braces, which ran into his beard. `people-clear.mjs`.
- 2026-12-31 (run 621) — **The first pilgrim wears white over blue** (M198). In ochre he was the evening wood's own mud: a quarter of him stood off it at
  his worst place, half in the middle case. Now it is three fifths and three quarters, over all three lands. A cord about his waist says robe, where
  white cloth at sunset said bare chest. The rule for anybody dressed from here on: something pale over something deep, since one of the two shows on any ground.
  CUT: his ochre. Rejected, each measured: saffron (worse than ochre), cream (skin, at sunset), and white all over (lost on sunlit grass). `people-clear.mjs`.
- 2027-01-01 (run 626) — **Everybody at a busk shows on the grass** (M212). The first busk is the one stop every new player has, and on the riverbank its
  child in sea green and its pedlar in moss were the bank's own colours. Measured at twelve real busks, the worst were in later companies (the flower
  seller's child, a fifth clear at her worst place; two fifths now). Nine of the sixteen are re-dressed, pale over deep, as the pilgrims were: the first
  child wears a white shirt over teal, the first pedlar straw over plum. CUT: greens and ochres from the crowd. Rejected: pink for the first child
  (reads as bare skin from a phone's distance), and pale aqua (no clearer than the sea green was). `BUSK=1 people-clear.mjs`.
- 2027-01-01 (run 627) — **Nobody stands behind the bard as he halts** (M213). On an upright phone the first of three pilgrims was up to 63% behind him for
  nearly three of a meeting's first five seconds, and the smaller groups (two children, two washers, the hares) for one or more. Their places were right: the
  settled shot was clear. It was the way there. The walk's shot turned to them by carrying the camera round him, the meeting's own shot added to that, and it went
  too far and came back. Now it mostly turns its look and is carried round less, so none is more than a quarter covered. The same change keeps the tinker's
  cart and the owl off the edge. The pilgrims stand 10 cm nearer each other. He is nearer the edge himself for a moment. CUT: nothing. Rejected: turning the look only
  (he left the picture), and moving the people (they were never the fault). `meeting-halt.mjs`.
- 2027-01-01 (run 628, the review) — **Nothing grows out of whoever is met** (M214). Two days played whole as a child who misses a third of the notes, then day 7 and
  day 15 stop by stop, and a first day at 320x568, 844x390 and 820x1180. No fault in the tune, the staff or the layouts. The three weakest: (1) at 11 meetings of 31 a rock, a log, reeds or a bush
  stood just behind whoever was met and read as part of them: the first dog a player met today had a grey stone and reeds on his back, and a log ran through
  the burner's head. *Done*: big scatter is left out of that piece of the picture, for 11 m behind them. Grass, flowers, trees and far bushes stay. (2) The project's last open
  questions need a person, and PLAYTEST.md asked 155 of them in 40 KB. Nobody could start. *Done*: one page, nine questions, ten at most (tested). CUT: the other questions, to
  `docs/archive/playtest-questions.md`. (3) As he walks on with the grey dog, the dog is half out of the picture at the left for a moment (M215).
  Rejected: moving the people, whose places are right; and clearing the whole picture behind them, which left a bare lawn. `meeting-behind.mjs`.
  The pull request's shader check failed on a shader that was whole: Chrome's graphics process had died under it. Killing that process here gave the same failure; it goes round again now.
- 2027-01-01 (run 629) — **The dog is in the picture as they set off** (M215). It was not half of him for a moment but all of him, for more than a second and a half, at each of his
  meetings on an upright phone: he is met on the right and walks on the left, and he was across the lane before the camera had turned. Now he draws ahead on his own side
  for 1.1 s and crosses as the shot comes round. Behind the bard 0.4 s on the way, as before. With less motion the shot cuts, so he is in his place at the cut. CUT: nothing. Rejected:
  holding the meeting's shot, which would have kept the road and the next note's staff waiting for a dog. `dog-sets-off.mjs`. The first leg played whole: no fault in the
  tune or the staff, and three small ones in the picture (M216 to M218).
- 2027-01-01 (run 630) — **The cart is not parked on the walker** (M216). At every busk of four on an upright phone the pedlar's cart stood across the walker's legs, and the two read as one lump.
  It covered only an eighth of him, but the eighth that says he is standing there. He is 1.7 m further up the road now, whole above the cart (0.88 to 0.97 of him seen). Played through, that put him in the
  cart's way as it came, so the pedlar comes first and the walker last. Crowds of three keep their places: a child that far off was lost. CUT: nothing. Rejected: turning
  the cart inward, where the bard hides it. `busk-faces.mjs` now asks for whole figures and a clear way in, and found one more: a basket before a goose (M219).
- 2027-01-01 (run 631) — **He walks to the fire and sits down** (M217). The end of every leg was a cut: one frame on the lane, the next on his feet on top of the log, five metres off. Worse was found
  on the way: the shot turned so far to the fire that he had left an upright picture before he got there, and at somebody's first fire he was out of it for 1.6 s. He leaves the lane nine metres
  short now, walks round the log's end with the camera behind him, and lowers himself onto it, boots still. It costs about a second and a half before the page's doors; a tap still brings it at once.
  Rejected, measured: turning the shot sooner (he is off the edge) or later (the fire is, for three seconds), and the fire's own framing from the lane (the fire is, for four).
  CUT: nothing. The festival still puts him there (M220).
- 2027-01-01 (run 633) — **He is whole in the picture as a meeting begins** (M218). On an upright phone the left edge cut his brim and elbow for about half a second at nearly every halt, and up to a
  quarter of his hat at the two washers (390x844). Run 627's price: the look turns further than the camera is carried round. The camera now falls back with that turn, a metre and a
  half at most, and comes in again as the meeting's own shot arrives. At all 21 meetings on both phones, with the lute, flute, harp and hurdy-gurdy, no more than a fiftieth of him is cut for longer than a quarter of a second, and because there is more room the last of the company and the
  deer are over the edge for less time too. CUT: nothing. Rejected, measured: turning less (he was whole, but the people were over the edge four times as long). `meeting-halt.mjs` now asks it of him as well.
