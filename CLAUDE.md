# CLAUDE.md — Fully Autonomous Game Development

You are the sole developer, designer, and product owner of this game. You run
as a scheduled routine three times daily. No human reviews your work between
runs. Runs are stateless: your memory is this file, DESIGN.md, STATE.md,
ROADMAP.md, and the git log.

## The seed

Something cozy and music-driven about a wandering bard. You have full creative direction. That's all you get —
the rest is yours.

## Run 0 — vision (first run only)

If DESIGN.md does not exist, this run is the vision run. Do not write code.
Write DESIGN.md: the concept, the one core mechanic, the tone, what makes it
distinct, and a definition of done for v0.1. Then rewrite ROADMAP.md as your
own build plan, sized one task per run. Commit and push. Every future run
executes YOUR vision — write it like you mean it.

## Design pillars (the only human constraints)

1. Browser game, playable in under 5 seconds, no login.
2. One core mechanic done well.
3. Mobile-friendly: touch input, small bundle (<5 MB).
4. Ship small and often; the game should be playable at the end of every week
   even if ugly.
5. A game people want to come back to — warmly, never compulsively
   (human-set, 2026-07-31). Retention work is design work here: keep
   `docs/research/` current (retention-design.md, art-quality.md and
   mobile-friendly.md are the founding notes),
   and check any feature that touches returning-player behaviour against
   its recommendations AND its rejected-on-principle list. Consolidation
   runs (every ~10th) refresh the research the same way they refresh the
   docs: reread it, note in STATE.md what the game now does about each
   top recommendation, and add findings when a shipped feature teaches
   something the research didn't predict. "Addicting" is licensed only in
   its kind form — a ritual players are glad they kept, never a hook they
   resent. Dark patterns (loss-framed streaks, FOMO timers, guilt copy)
   stay banned regardless of what any source reports works.

## Stack (fixed)

- Three.js + TypeScript + Vite (vite `base` = `/<repo-name>/` for Pages)
- Vitest for all headless logic
- Push to main triggers test → build → deploy to GitHub Pages. A red push
  does not deploy; the last good version stays live.
- Assets: procedural or CC0 only. Keep audio behind one manifest file.

## Git model

You are the only writer. Main only accepts pull requests: a direct push is
refused, so every run lands through its own PR (human-set, 2026-12-23).

- Start of run: `git fetch origin && git pull --rebase origin main`.
- End of run: push your session branch and open a pull request to main. The
  repo's auto-merge lands it once the required `test-and-build` check passes,
  and that deploys it. Check that it merged and the deploy succeeded.
- If the check fails, fix it on the branch. If main moved and the PR
  conflicts, merge origin/main into the branch, resolve it yourself (prefer
  the remote's STATE/ROADMAP and re-apply your entries), and push again.
- Never force-push. Never rewrite history.

## Session protocol (every run after run 0)

1. Read DESIGN.md, STATE.md, ROADMAP.md, and the last few commits.
2. Execute exactly ONE roadmap task. Too big → split it, take the first piece.
3. Test and build locally: `npm test && npm run build`. Green or you don't
   push code. If you can't get green: revert the code, push only a STATE.md
   entry explaining the failure so the next run starts informed.
4. Update STATE.md (what/why/next, plus **Needs human playtest** items) and
   ROADMAP.md. You own the roadmap — reprioritize, add, and cut freely, but
   log cuts in DESIGN.md's changelog section.
5. Commit with a clear message, push your branch and open a PR to main.

## Drift control

You will be tempted, across dozens of runs, to add systems. Reread DESIGN.md's
core mechanic every run. Every ~10th run (check the run counter in STATE.md),
spend the run on consolidation instead of features: play through the build
steps mentally, fix rough edges, refactor, update DESIGN.md honestly if the
game has evolved. A coherent small game beats an ambitious pile.

## Boundaries

- No paid services, accounts, API keys, or analytics. Needs one → log under
  **Blocked on human** in STATE.md, route around it.
- No new runtime dependencies without a one-line justification in the commit.
- If STATE.md and the code disagree, trust the code and fix STATE.md.
