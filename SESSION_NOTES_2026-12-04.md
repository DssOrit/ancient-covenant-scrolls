# Session Notes — 2026-12-04

## Current state
- `origin/main` HEAD `f0bfed7feb5e4548ba0108577a818ad29a048ae4` (PR #1294 merge commit), confirmed via `gh api repos/DssOrit/ancient-covenant-scrolls/pulls/1294` (`merged: true`, `merged_by: DssOrit`).
- `Solar/sw.js` cache on `main`: `acr-solar-v121`. `LoadPlay/sw.js` cache on `main`: `loadplay-v83`.
- This session's Stage F work is on branch `claude/survival-stagef-accessibility-1796425421`, commit `117f0d2`, pushed and open as **PR #1295** (not yet merged — waiting on the user). That branch bumps the caches further to `acr-solar-v122` / `loadplay-v84`, not yet on `main`.
- Working tree on the Stage F branch: clean, nothing uncommitted.

## Built today (chronological)
- Prior window's **Stage D (rewards, achievements, progression)** PR (#1293) was reported to the user with the merge link; this window opened with the user's "Merged" message confirming it, then unlocking "edit Solar & edit LoadPlay" for a new round.
- Per the project's rule that an unlock phrase and "continue through Stages E–G" authorize only one round at a time, the user was asked what this round's actual work should be before anything was touched. The user specified **Stage E: educational accuracy, authenticity & safety audit** in full (audit every educational statement across all six locations; verify against authoritative sources; correct inaccurate/misleading/dangerous content; keep a mandatory verification ledger; report totals; run regression; confirm Solar/LoadPlay sync; send merge link — Stage F/G separately authorized later).
- **Backup before any edit**: `backup/2026-12-04-solar-v120-loadplay-v82-stage-e-start`, SHA `c15ddcd83a6433b0b4b5776e41876c9347f0dfff` (verified matching `origin/main` before the audit began).
- **Audit performed**: extracted every `lesson:`-bearing entry plus all other educational flavor text (NPC role/dependent descriptions, NPC specialist lessons, achievements, finales) across the engine — 147 unique statements. Checked every externally-checkable factual claim (water/food safety, medical, fuel/generator, infrastructure hazards, security practice) against named authoritative sources (CDC, FEMA, NOAA, USGS, OSHA, the U.S. Army's "3Rs" unexploded-ordnance program, the Joint Commission, EPA's boil-water-advisory review, Penn LDI nurse-staffing research, peer-reviewed disaster-looting criminology, and others) via live web search this session; internal game-design/strategic statements were verified for logical consistency instead of having a citation invented for them.
- **4 corrections applied** (8 call sites — each duplicated across a challenge's good/bad branch): School's buddy-system lesson, Mall's physical-barrier-vs-looting lesson, Mall's crowd-management lesson, and Hospital's medication-mix-up lesson — each had overclaimed a specific empirical finding or superlative ("measurably," "leading cause," "exists specifically because," "even without an armed presence") beyond what any located source actually supports. Each correction keeps the real, supportable teaching point and only removes the invented certainty. 2 items flagged for optional future professional review (triage simplification; Vet flavor line) but not corrected — neither is inaccurate or dangerous as written.
- **0 statements quarantined** — nothing audited presented mythological cosmology, polytheism, or displaced-Creator framing (the Sole-Creator Safeguard rule's trigger), and nothing drew on a source outside the project's established voice.
- New file `SURVIVAL_EDUCATIONAL_LEDGER.md` (repo root) records every statement, its wording before/after correction, verification status, source, and safety notes, per the mandatory-ledger requirement.
- Cache bumped forward: `acr-solar-v121`, `loadplay-v83`.
- **Verification before pushing**: `node --check` clean on all 4 edited files; brace/paren/bracket counts balanced; both service workers' CORE/SHELL file lists confirmed to still resolve to real files; `diff -q` confirmed `Solar/mall-engine.js` and `LoadPlay/mall-engine.js` byte-identical after the edit. Full `tests/survival/*.js` regression suite (all 20 files) run twice back to back in the background: `overall_fail=0` both runs, including `stage-d-rewards-progression.js`.
- Branched fresh from `origin/main` (unchanged since Stage D merged), committed, pushed, opened **PR #1294**, and reported the PR + full audit summary to the user with the merge link — per standing rule, this session never called a merge tool. The user confirmed "Merged" and the merge was verified via `gh api` (`merged: true`, `merged_by: DssOrit`, merge commit `f0bfed7`).
- User then unlocked "edit Solar & edit LoadPlay" again. Per the no-carryover rule, scope was asked for again before touching anything; the user's first answer (a Mall/Military Base resource-authenticity expansion) was then interrupted and replaced with **Stage F: complete accessibility and dyslexia-friendly design sweep**, explicitly scoped to Stage F only, with the resource expansion logged as outstanding (new task #33) rather than started.
- **Backup before any edit**: `backup/2026-12-04-solar-v121-loadplay-v83-stage-f-start`, SHA `f0bfed7feb5e4548ba0108577a818ad29a048ae4` (verified matching `origin/main` before Stage F began).
- **Audit performed**: measured the real rendered engine (not CSS-source inference) in a headless browser across 10+ real screens on iPad-sized viewports, in both game modes. Found and fixed 4 real issues: (1) the primary action button's gradient measured 3.22:1/3.53:1 contrast, below WCAG 2.2 AA's 4.5:1 — deepened the gradient to 5.17:1/5.70:1; (2) the engine never actually applied its own `--bg`/box-sizing as real CSS, depending entirely on the host page — gave it its own; (3) two controls (team-size select, Moral Mode segmented buttons) measured under the 44x44 CSS px touch-target minimum — fixed with explicit `min-height`; (4) four form controls had no accessible name — added `aria-label` to each.
- **New features added**: a consistent accessibility toolbar on every screen with a Large Text/Normal Text toggle (real CSS-variable-driven font scaling, persisted, verified to scale exactly 1.25x and persist across screen transitions) and an optional Read This Screen Aloud control (feature-detected, uses the device's own offline SpeechSynthesis API, verified to actually speak the real screen text).
- **Real regression caught and fixed before shipping**: the new toolbar's placement (ahead of each screen's own heading, inside the same container) broke 5 assertions across 4 pre-existing test files that assumed a screen's heading began at the very start of the whole visible-text string. A first full-suite pass surfaced this as a 100%-reproducing failure (all 13 NPC specialists failing identically); traced to the missing `/m` regex flag, fixed in all 5 locations, confirmed clean with isolated reruns before trusting any further suite run.
- New file `SURVIVAL_ACCESSIBILITY_LEDGER.md` (repo root) and new permanent test `tests/survival/accessibility-sweep.js`.
- Cache bumped forward: `acr-solar-v122`, `loadplay-v84`.
- **Verification before pushing**: full `tests/survival/*.js` suite (21 files, after the fixes above) run twice back to back on the final, stable file state: `overall_fail=0` both times. One isolated run of `npc-specialist-behavior.js` (pre-existing Stage A/B-era file, untouched by this round except the `/m` fix) separately failed once on an already-documented, unrelated probabilistic retry-budget pattern in that file's own design — confirmed via 5 further isolated reruns (4 clean, plus a clean 65-assertion full pass) that this is pre-existing RNG variance, not a Stage F regression, and reported honestly in the PR rather than hidden or silently re-run until green.
- Before/after screenshots (real engine renders, "before" pulled from the actual backup branch content, not recreated) sent to the user and included in the PR description.
- Branched fresh from `origin/main`, committed, pushed, opened **PR #1295**, and reported the PR + full ledger summary to the user with the merge link. This session never called a merge tool.

## Outstanding / blocking
- **PR #1295 (Stage F) is open, not merged.** Waiting on the user to review and merge via GitHub.
- No code-side blockers. Regression suite clean (see the pre-existing-flakiness note above, disclosed, not blocking).

## Pending / parked
- **Task #33 — Survival: location-authenticity resource expansion (Mall + Military Base)**: the user's first answer to "what should this round cover," interrupted and deferred in favor of Stage F. Detailed requirements already captured (full store/department additions for both locations, tied into NPC expertise, depletion, challenges, educational discoveries, six-month-post-collapse realism). Not started; needs its own fresh unlock phrase and scope confirmation per the no-carryover rule.
- Stage G (expanded automated/statistical/regression testing) is authorized in principle by the user's original multi-stage message, but per the project's no-carryover rule, a fresh exact unlock phrase and explicit round scope must be requested before any file is touched — not yet requested, not yet started.
- Human playtesting and final production authentication remain deferred, not waived. Stage F's own ledger (section 5) additionally names real on-device VoiceOver and physical-touch-target testing as outstanding.

## Capability gaps in this session
- None new. `gh api` (not `gh` porcelain, not GitHub MCP tools) continues to be the working method for PR creation and merge-status verification in this environment.

## Backups
- `backup/2026-12-04-solar-v120-loadplay-v82-stage-e-start` — pre-change backup before Stage E, SHA `c15ddcd83a6433b0b4b5776e41876c9347f0dfff`.
- `backup/2026-12-04-solar-v121-loadplay-v83-stage-f-start` — pre-change backup before Stage F, SHA `f0bfed7feb5e4548ba0108577a818ad29a048ae4` (= PR #1294's merge commit).

## Today's commit log (this window)
```
680cba9 Survival Stage E: educational accuracy, authenticity & safety audit
c2ee555 Session notes: 2026-12-04 (Stage E audit)
f0bfed7 Merge pull request #1294 from DssOrit/claude/survival-stagee-audit-1796417568   [merged by user]
117f0d2 Survival Stage F: complete accessibility and dyslexia-friendly design sweep
```
(`117f0d2` is on branch `claude/survival-stagef-accessibility-1796425421`, opened as PR #1295, not yet merged into `main`.)
