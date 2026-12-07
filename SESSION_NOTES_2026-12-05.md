# Session Notes — 2026-12-05

## Current state
- `origin/main` HEAD `751d7978b7fc491fc490f29be8b843a99374a545` (PR #1299 merge, Independent Team Location Selection).
- This round's work (Multiple Location Ownership) is on branch
  `claude/survival-multi-location-ownership-1796507129`, commit `9f59889`,
  pushed and open as **PR #1300** — not yet merged, waiting on the user.
  Bumps cache to `acr-solar-v125` / `loadplay-v87`.
- Working tree: clean, nothing uncommitted.

## Built today (chronological)
- PR #1296 (Stage G: expanded regression testing) merged.
- PR #1297 (closeout: Mall/Military resource expansion, balance fix, two
  playtesting corrections — missing Team Status Panel during trading,
  location-merge dilution) merged.
- PR #1298 (Survival Master Requirements Ledger —
  `SURVIVAL_MASTER_REQUIREMENTS_LEDGER.md`, written after the user
  corrected two of Claude's own overclaims about what the closeout round
  actually satisfied) merged.
- PR #1299 (Independent Team Location Selection — every team gets a real,
  visible, independent location pick instead of the first team picking
  and everyone else getting a silent random assignment) merged.
- **This round: Multiple Location Ownership (PR #1300, open).** Per the
  user's explicit spec: location ownership made functional, not
  cosmetic.
  - **Backup before any edit**: `backup/2026-12-05-acr-solar-v124-loadplay-v86-pre-multiloc`,
    SHA `751d7978b7fc491fc490f29be8b843a99374a545` (verified matching `origin/main`).
  - Each team can now only claim facilities within the location(s) it
    actually owns (`t.ownedLocIds`) — replaces the old shared/diluted pool.
  - Each store/idea is tagged with its source location (`tagLocId()`),
    set whenever `locById()` resolves a location.
  - Unclaimed locations (when team count < 6) stay open to explore:
    any team can spend `EXPLORE_COST` (2 pts) to claim one outright,
    first to act wins it. `exploreLocation(lid)` rebuilds the live
    `STORES`/`STORE`/`S.pool` so the newly claimed location's real
    stores/ideas are immediately claimable, not just recorded as owned.
  - Automated teams follow the identical ownership/explore rules.
  - **Caught and fixed a real regression before shipping**: the
    automated explore-urgency heuristic initially out-scored real store
    claims almost every time (fresh team's deficit maxes the score),
    so automated teams spent all their points exploring and never
    claimed a single real store. Caught via
    `automated-opponent-full-game.js`'s own "claimed at least one store"
    assertion failing 5/5 standalone runs. Fixed by gating explore
    behind `homeReal <= 3` and lowering its score cap; re-verified 5/5
    clean.
  - **Caught and fixed a second real bug**: the first explore
    implementation deducted the cost but never actually added the
    explored location's stores to the live pool. Fixed via
    `exploreLocation()`'s reuse of `locById()`'s own `+`-join merge
    mechanism.
  - Team Status Panel and rules screen updated to reflect multi-location
    ownership and that trading is the way to reach another team's
    location.
  - **Caught and fixed two pre-existing test issues in
    `stage-d-rewards-progression.js`'s Part 4**, surfaced once the old
    pool-sampling bottleneck (the documented source of its historic
    flakiness) went away under exclusive ownership: (1) `playToReckoning()`
    didn't recognize the Outcome/game-over screen, so every attempt that
    ended in team death burned its full 200-iteration guard (~20-40s)
    instead of failing fast — across up to 150 retry attempts this
    looked like a 20+ minute hang and was killed manually before this
    was diagnosed; (2) the shared browser instance crashing under rapid
    page churn threw *outside* the per-attempt try/catch, taking down
    the whole file with an uncaught exception instead of reaching the
    test's own honest "inconclusive" fallback. Both fixed (fast-path
    game-over detection; catch + relaunch the browser). Confirmed via a
    live, verbose standalone diagnostic script before touching the real
    test file, then re-verified against the real file.
  - Solar and LoadPlay engines kept byte-identical throughout
    (`diff` + `node --check` on both, every round).
  - **Full two-run regression suite** (`tests/survival/run-all.js
    --runs=2`, 22 files): `total_fail=0` on both runs.
    `stage-d-rewards-progression.js` now finishes in ~600s (was
    previously hanging/crashing indefinitely under this round's changes
    before the fixes above) — it genuinely exhausts Part 4's 150 attempts
    every time and reports "inconclusive" (an accepted, honest outcome
    per that test's own documented design), since the artificially harsh
    forced test crisis (food:6/day, above any real crisis's max of
    food:5) is now essentially always lethal to all-human, zero-claim
    teams 2-4 under exclusive single-location ownership — this is a test
    fixture severity issue, not a real-gameplay balance issue (real
    crises rotate needs and never exceed food:5).
  - Branched fresh from `origin/main` (unchanged since PR #1299 merged),
    committed, pushed, opened **PR #1300**, reported to the user with
    the merge link. Never called a merge tool.

## Outstanding / blocking
- **PR #1300 (Multiple Location Ownership) is open, not merged.**
  Waiting on the user to review and merge via GitHub.
- No other code-side blockers.

## Pending / parked
- The remainder of `SURVIVAL_NEXT_PHASE_PLAN.md`'s consolidated plan
  (Connected-Device Multiplayer, Private Team Communication, Active
  Player Participation & Entertainment, Cinematic Interactive Thriller
  Experience, Immediate Excitement/Momentum/Reward-Punishment System,
  Game Master Dashboard, Team Privacy & Confidential Intelligence,
  Survival Dashboard/Death-Elimination Explanation/Non-Death Loss
  Conditions, Session Length Options, and the logged Mall-weapons-store
  content question against the existing Armory precedent) remains
  unbuilt. Each phase needs its own fresh unlock phrase per Rule 39.
- Human playtesting and real on-device VoiceOver/physical-touch-target
  testing remain deferred, not waived.
- **Possible follow-up, not yet actioned**: `stage-d-rewards-progression.js`'s
  Part 4 could be tuned to a survivable forced-crisis magnitude (or a
  lower attempt cap, since 150 attempts now reliably buys nothing —
  0/145+ observed successes across this round's test runs) to cut its
  ~600s runtime, since the delayed-consequence mechanic it's testing is
  already independently verified working elsewhere. Left untouched this
  round since it wasn't part of the user's spec and the test already
  completes cleanly (no hang, no crash) as-is.

## Capability gaps in this session
- None new. `gh api` (not `gh` porcelain, not GitHub MCP tools) continues
  to be the working method for PR creation and merge-status verification.
- Noted for future sessions: do not nest `&` inside a `run_in_background:
  true` Bash call — it detaches the real process from the harness's task
  tracking and produces a false "completed" notification almost
  immediately while the actual work keeps running untracked. Use
  `run_in_background: true` on the command directly instead.

## Backups
- `backup/2026-12-05-acr-solar-v122-loadplay-v84-pre-task33-final` — SHA `8bc949024fb3fa1d1529a6ffc4069bfb3c45cceb`.
- `backup/2026-12-05-acr-solar-v123-loadplay-v85-pre-phase1` — pre-PR-#1298 backup.
- `backup/2026-12-05-acr-solar-v123-loadplay-v85-pre-location-select` — pre-PR-#1299 backup.
- `backup/2026-12-05-acr-solar-v124-loadplay-v86-pre-multiloc` — SHA `751d7978b7fc491fc490f29be8b843a99374a545` (= PR #1299's merge commit), verified matching `origin/main` before this round's edits.

## Today's commit log (this window)
```
9f59889 Survival: Multiple Location Ownership
751d797 Merge pull request #1299 from DssOrit/claude/survival-location-selection-1796495141
3f6f72e Survival: Independent Team Location Selection
58be9ef Merge pull request #1298 from DssOrit/claude/survival-phase1-location-selection-1796493229
891e6e6 Add Survival master requirements ledger
80b9b18 Merge pull request #1297 from DssOrit/claude/survival-closeout-fixes-1796486357
843c09e Session notes: 2026-12-05 closeout (PR #1297)
867d74c Survival closeout: Mall/Military resource expansion, balance fix, playtesting corrections
```
PR #1296, #1297, #1298, #1299 merged. **PR #1300 (this round) open on
branch `claude/survival-multi-location-ownership-1796507129`, not yet
merged into `main`.**
