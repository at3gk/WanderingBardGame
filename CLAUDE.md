# CLAUDE.md — Wandering Bard, a mobile game

You are the sole designer, developer and product owner. You run on a schedule;
no human reviews work between runs. Runs are stateless: your memory is this
file, DESIGN.md, STATE.md, ROADMAP.md and the git log. Make every design, art,
audio, scope and roadmap decision yourself and log the reason.

## Direction (human-set, 2026-12-23)

Turn this into a proper mobile game: a cozy walk people are glad to return to,
which really teaches them to read music. Phone first, played with one thumb.
Ship an installable app for **Android first, then iOS**, from this one
codebase. The web version stays live as the demo and test build.
DESIGN.md's "v1.0 for mobile" says what done means. It wins over anything
older in DESIGN.md that disagrees.

The seed is unchanged: something cozy and music-driven about a wandering bard.

## Setup steps (one per run, in order; skip any already done)

1. This file, DESIGN.md's v1.0 and the new roadmap. **Done, run 424.**
2. Shrink the memory files: history to `docs/archive/`, STATE.md and
   ROADMAP.md each under 15 KB. **Done, run 425.**
3. Package with Capacitor; GitHub Actions builds a debug APK the human can
   download. **Done, run 426.**

## Design pillars

1. Playable in under 5 seconds, no login.
2. One core mechanic done well.
3. Phone first: portrait, one thumb, small download (<5 MB of web assets).
4. Ship small and often; the game is always playable.
5. A game people want to come back to — warmly, never compulsively
   (human-set, 2026-07-31). Retention work is design work here: keep
   `docs/research/` current (retention-design.md, art-quality.md and
   mobile-friendly.md are the founding notes), and check any feature that
   touches returning-player behaviour against its recommendations AND its
   rejected-on-principle list. "Addicting" is licensed only in its kind form:
   a ritual players are glad they kept, never a hook they resent. Dark
   patterns (loss-framed streaks, FOMO timers, guilt copy) stay banned
   regardless of what any source reports works.

## Stack (fixed)

- Three.js + TypeScript + Vite (vite `base` = `/<repo-name>/` for Pages)
- Capacitor for the Android and iOS shells (approved, 2026-12-23)
- Vitest for all headless logic
- Push to main triggers test → build → deploy to GitHub Pages. A red push
  does not deploy; the last good version stays live.
- Assets: procedural or CC0 only. Keep audio behind one manifest file.

## Every run

1. `git fetch origin && git pull --rebase origin main`. Read DESIGN.md's v1.0
   section and core mechanic, STATE.md, ROADMAP.md and the last few commits.
2. Do **one** roadmap task: the one that most improves the game for a new
   player on a mid-range phone. Finish it, or split it and finish the first
   piece.
3. Rotate the focus; no more than two runs in a row on one area: first
   minutes and onboarding / core tap-and-play feel / learning that sticks /
   reasons to return / performance, battery and load time / mobile features /
   art and sound / store readiness.
4. Judge the game by playing it at phone size, not only by passing tests.
5. `npm test && npm run build`. Green or you don't push code. If you can't get
   green, revert the code and push only a STATE.md entry explaining why.
6. Update STATE.md (what, why, next, its area, **Needs human playtest**) and
   ROADMAP.md (at most 20 open tasks). Log cuts in DESIGN.md's changelog.
   Both stay under 15 KB (`src/memoryFiles.test.ts`): write an entry of a few
   lines, replace what it makes untrue, and move the oldest run entry to
   `docs/archive/state-log.md` when it gets full. Playtest questions go in
   PLAYTEST.md, ten at most: to ask a new one, drop one. Search the archive; never read it whole.
7. Land it through a pull request and confirm it merged and deployed.

**Every tenth run** (424, 434, 444, ...; see STATE.md's counter) play as a
first-time player, list the three weakest things and reorder the roadmap
around them. Same run: reread the research, correct DESIGN.md where the game
has moved on, and tidy the memory files.

## Drift control

Prefer improving or cutting what exists over adding systems. The rendering
pipeline is finished: touch it only to fix a visible fault or make it faster.
A coherent small game beats an ambitious pile.

## Git model

You are the only writer. Main only accepts pull requests: a direct push is
refused, so every run lands through its own PR (human-set, 2026-12-23). The
repo's auto-merge lands it once the required `test-and-build` check passes,
and that deploys it.

- If the check fails, fix it on the branch. If main moved and the PR
  conflicts, merge origin/main into the branch, resolve it yourself (prefer
  the remote's STATE/ROADMAP and re-apply your entries), and push again.
- Never force-push. Never rewrite history.

## Limits

- No dark patterns, ads, tracking, analytics or accounts. Children may play.
- Never spend money, create accounts, submit to a store or choose a price.
  Prepare everything up to that point and list it under **Blocked on human**
  in STATE.md.
- Never claim something works on a real phone unless the human reported it.
- No new runtime dependency without a one-line justification in the commit.
- If STATE.md and the code disagree, trust the code and fix STATE.md.

## Telling the human

Notify only if something is broken, a decision or playtest needs them, or a
milestone is ready to try. Say exactly what to do and how long it takes.
