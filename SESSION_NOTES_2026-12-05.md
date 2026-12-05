# Session Notes — 2026-12-05

## Current state
- `origin/main` HEAD `26b8335b35baea626b746d8bbf0fdfbfbb9b50bf` (PR #1295 merge commit), confirmed via `gh api repos/DssOrit/ancient-covenant-scrolls/pulls/1295` (`merged: true`, `merged_by: DssOrit`).
- `Solar/sw.js` cache on `main`: `acr-solar-v122`. `LoadPlay/sw.js` cache on `main`: `loadplay-v84` (unchanged today — no engine edits this round).
- This session's Stage G work is on branch `claude/survival-stageg-testing-1796435769`, commit `ea73fa5`, pushed and open as **PR #1296** (not yet merged — waiting on the user).
- Working tree on the Stage G branch: clean, nothing uncommitted.

## Built today (chronological)
- Session opened with the user's "Merged" message confirming PR #1295 (Stage F); verified via `gh api` (`merged: true`, `merged_by: DssOrit`, merge commit `26b8335b`).
- User unlocked "edit Solar & edit LoadPlay" and gave a scope this time: **Stage G: expanded regression testing**. No detailed bullet list was given (unlike Stage D/E/F); proceeded on the task list's own standing description ("expanded automated/statistical/regression testing") per Auto Mode's "make the reasonable call" guidance rather than asking another clarifying question.
- **Backup before any edit**: `backup/2026-12-05-solar-v122-loadplay-v84-stage-g-start`, SHA `26b8335b35baea626b746d8bbf0fdfbfbb9b50bf` (verified matching `origin/main`).
- **No engine changes this round** — pure test infrastructure, so no site-break risk to the shipped apps at all.
- Built `tests/survival/run-all.js`: a committed, reusable full-suite runner (`--runs=N`, `--filter=`), replacing the ad hoc shell loop rebuilt by hand every prior round this session.
- Built `tests/survival/statistical-balance-sweep.js`: plays many complete, naturally-random Single Player games across all 6 locations in both Strategy and Moral Mode, checking structural invariants (every game finishes, health/score/trust stay in bounds, zero page errors) rather than asserting any game-balance outcome.
- **Caught and fixed three real bugs in the brand-new test file before shipping, not after**, each found by actually running it against the real engine and reading exactly where it stalled: (1) missing handler for the Reckoning screen's "Next Day" button — every game stalled at end of day 1; (2) the visitor event's result screen reuses the prompt's own heading text with only a "Continue" button, not "Turn Them Away"; (3) Moral Mode's night-decision screen has a dynamic per-decision heading (e.g. "The lost child"), not a fixed string, and its own `.mv-card` options needed clicking, not a literal "Keep" button. Confirmed each fix with a fresh run before trusting the file.
- **Caught and fixed a false alarm from the new runner itself**: a 180000ms default per-file timeout cut `stage-d-rewards-progression.js` off mid-retry and reported an already-passing test as a failure. Confirmed by timing a standalone, untimed run of that exact file (clean, 450 seconds, zero FAIL lines) before adding a `SLOW_FILE_TIMEOUTS` entry for it in `run-all.js` rather than treating the symptom as a regression.
- Updated `tests/survival/README.md` with both new files and a "Running the whole suite" section documenting `run-all.js`.
- **Verification before pushing**: 3 consecutive clean standalone runs of `statistical-balance-sweep.js` (42 games, zero failures) before folding it into the full suite; full `tests/survival/*.js` suite (22 files, via `run-all.js`) run twice back to back on the final file state: `total_fail=0` both times.
- Branched fresh from `origin/main` (unchanged since Stage F merged), committed, pushed, opened **PR #1296**, and reported the PR + summary to the user with the merge link. This session never called a merge tool.

## Outstanding / blocking
- **PR #1296 (Stage G) is open, not merged.** Waiting on the user to review and merge via GitHub.
- No code-side blockers. Regression suite clean.

## Pending / parked
- **Task #33 — Survival: location-authenticity resource expansion (Mall + Military Base)**: still parked from 2026-12-04, not started. Needs its own fresh unlock phrase and scope confirmation.
- Human playtesting and real on-device VoiceOver/physical-touch-target testing (named in Stage F's own ledger) remain deferred, not waived.
- All seven lettered/numbered stages (A through G) are now built at least once; no further stage is standing-authorized. Any further Survival work needs its own fresh unlock phrase and explicit scope, per the no-carryover rule.

## Capability gaps in this session
- None new. `gh api` (not `gh` porcelain, not GitHub MCP tools) continues to be the working method for PR creation and merge-status verification in this environment.

## Backups
- `backup/2026-12-05-solar-v122-loadplay-v84-stage-g-start` — pre-change backup before Stage G, SHA `26b8335b35baea626b746d8bbf0fdfbfbb9b50bf` (= PR #1295's merge commit). Note: no engine files actually changed this round, so this backup and the current `origin/main` state are identical in substance, not just SHA.

## Today's commit log (this window)
```
ea73fa5 Survival Stage G: expanded automated/statistical regression testing
```
(On branch `claude/survival-stageg-testing-1796435769`, opened as PR #1296, not yet merged into `main`.)
