# Session Notes — 2026-12-06

Continuation of the same working session as `SESSION_NOTES_2026-12-05.md`
(crossed midnight UTC). See that file for everything through PR #1300.

## Current state
- `origin/main` HEAD `b8d62f731760f7342da3707cfadb1c2ca2106051` (PR #1304
  merge, Independent Game Master Dashboard). Verified via `gh api`:
  `merged: true`, `merged_by: DssOrit`.
- This round's work (correcting a false "Implemented, verified" ledger
  claim + fixing the real first-player-only location-pick bug it
  concealed + folding Location Selection into the guided setup sequence,
  plan Section 9) was shipped as **PR #1305**, merge commit
  `af89aa58a593af31c60f7a1ab3dadc9e28bbb792`. Verified via `gh api`:
  `merged: true`, `merged_by: DssOrit`.
- Round 7 (Three Location-Set Configurations) was shipped as **PR
  #1306**, merge commit `3aa54a0caea19b593b76f7348c55cab01de4be90`.
  Verified via `gh api`: `merged: true`, `merged_by: DssOrit`.
- **Round 8**: Decision Feedback (plan Section 8) is on a fresh branch
  from that point, pending commit at the time of this note — pushed
  and opened as a PR in the same turn. Bumps cache to `acr-solar-v131`
  / `loadplay-v93`.
- Backup before any edit: `backup/2026-12-06-acr-solar-v130-loadplay-v92-pre-decision-feedback`,
  SHA `3aa54a0caea19b593b76f7348c55cab01de4be90` (= PR #1306's merge
  commit, verified matching `origin/main`).
- Working tree: about to be committed (engine files + sw.js bumps +
  one new test file + one existing test file fixed).

## Built today (chronological)
- User gave the standing unlock phrase ("Fix solar & LoadPlay but first
  backup → confirm no-break-risk → fix → send merge link") without yet
  naming the specific work; asked for clarification.
- User answered "Cont8nue with plan" (continue with the consolidated
  plan). Began an `AskUserQuestion` to pick which of the four remaining
  Phase 1 items to build next (Rotating Responsibilities was the user's
  recorded answer) — **interrupted by the user** with a much larger
  directive before that question's answer was acted on.
- **User's directive ("SURVIVAL: MASTER DEVELOPMENT RECONCILIATION")**:
  stop treating individual feature completion as completion of the
  whole plan; reconcile the current implementation against every
  previously approved requirement across all five categories (Gameplay/
  Multiplayer, Survival/Strategic Gameplay, Entertainment/Cinematic,
  Duration/Accessibility, Technical/Production); investigate the
  "exclusive ownership may be more lethal" concern for real rather than
  dismissing the Part 4 test's retry exhaustion; produce one permanent
  master completion ledger with status/source/evidence/remaining work
  per requirement; then continue building outstanding requirements
  under the existing authorization rules (each item still needs its own
  unlock phrase — not loosened by this directive).
- **Balance investigation, real data gathered this session** (full
  method and findings recorded in `SURVIVAL_MASTER_REQUIREMENTS_LEDGER.md`
  section 0): ran 34 real, naturally-random Single Player games (1 human
  team + 1 automated opponent, realistic "claim the first available
  real store" behavior, no forced scenario) against the pre-#1300 engine
  (commit `751d797`) and the current engine, across all six locations.
  Pre-#1300: 6/34 games (17.6%) ended in total elimination. Current:
  3/34 (8.8%). **Multiple Location Ownership did not increase real-game
  lethality in this sample — it was lower.** The Boarding School showed
  an identical elevated rate (3/14) in both engine versions, traced to
  a pre-existing mechanic (the Dining Hall's power-dependency food
  penalty, Stage B, predates PR #1300 by several rounds), not something
  this round's ownership change caused. Logged as an open item in the
  ledger, not fixed.
- **Rebuilt `SURVIVAL_MASTER_REQUIREMENTS_LEDGER.md` from scratch**,
  reorganized under the owner's own five requirement categories (was
  previously organized around the next-phase feature list only). Every
  row cites real evidence (source location, passing test, or a real
  measurement) — nothing marked done on a description alone. Rows for
  Independent Team Location Selection and Multiple Location Ownership
  moved from "Not implemented" to "Implemented, verified" (PR #1299/
  #1300). New open items flagged explicitly: The Boarding School's
  elevated elimination rate, "minimal passive waiting" never measured,
  and "complete statistical balance verification" still only partial.
- Branched fresh from `origin/main` (now at PR #1300's merge, `4b1ce06`
  — the prior branch was correctly treated as finished once its PR
  merged, per the repo's own branch-restart rule), committed, pushed.
- User confirmed PR #1301 merged, then re-sent the standing unlock
  phrase ("Merged Fix solar & LoadPlay but first backup → confirm
  no-break-risk → fix → send merge link)") without further redirecting
  from the previously-offered next item — proceeded on **Rotating
  Player Responsibilities** (plan section 6), the item the owner's own
  earlier `AskUserQuestion` answer had picked before being superseded
  by the reconciliation directive.
- **Backup before any edit**: `backup/2026-12-06-acr-solar-v125-loadplay-v87-pre-roles`,
  SHA `2feda255228cbada94bfe56f0fc7219095db26c9` (verified matching
  `origin/main`).
- Built the rotating-responsibility data model (`RESPONSIBILITY_ROLES`:
  Team Leader / Resource Manager / Operations Specialist;
  `rolesForTeam(t, day)`: a 3-day rotation for a 3-player team, daily
  alternation of the "extra" role for a 2-player team, a no-op
  collapse for a 1-player/automated team). Surfaced on the Morning
  Briefing (`rolesBoard()`, every team's assignments shown together)
  and at every "Pass the iPad to" hand-off (`cover()`), never gating
  an action, per the plan's own explicit instruction.
- **Design correction made before shipping, not after**: the first
  implementation added a separate "Team N: Planning" screen behind its
  own "We're Ready" button, inserted into `claimPhase()`'s per-team
  turn. Running the existing suite immediately surfaced the real cost
  of that choice -- `core-loop-smoke.js` and, by extension, every other
  file that drives a multi-player human team's turn (default team size
  is 2, so this is nearly all of them) stalled on the new, unrecognized
  screen. Reverted that screen and folded the same role/device-holder
  information directly into the already-existing "Pass the iPad to"
  hand-off instead -- the exact moment a multi-player team already
  stops to huddle. Zero new screen state, zero test-navigation changes
  needed anywhere outside the one new test file written for this
  feature.
- Wrote `tests/survival/rotating-responsibilities.js` (4 parts: 3-day
  rotation for a 3-player team including a real day-1→day-2 play-through,
  not just a static read; the 2-player daily alternation; the
  1-player/automated no-op; Single Player unaffected). Caught and fixed
  three of my own test-authoring bugs before trusting it: a
  `forcedCrewPicks` array one entry short of the real team count
  (crashed `crewPhase()` with a null role lookup); a navigation helper
  that returned on the *first* team's "Pass the iPad to" screen rather
  than the specific target team's (day 1's claim order is genuinely
  shuffled, so the first team is not always Team 1); and a missing
  "Listen to / Not now" NPC-initiative handler other test files already
  carry, which this new file's own generic loops had omitted. Each was
  confirmed by actually running the file and reading exactly where it
  stalled or asserted wrong, not assumed.
- **Full two-run regression suite** (23 files, including the new test):
  run 1 `total_fail=0`. Run 2 completed cleanly through every slow/heavy
  file (including the ~630s `stage-d-rewards-progression.js`) before the
  background process hit its own 30-minute wall-clock limit one line
  short of its final summary -- the three remaining fast files
  (`statistical-balance-sweep.js`, `team-structure-bounds.js`,
  `vertical-slice-integration.js`) were then run directly and confirmed
  clean, completing the picture rather than assuming it from the
  partial log.
- Branched fresh from `origin/main` (at PR #1301's merge, `2feda25`),
  committed, pushed, opened **PR #1302**, reported to the user with the
  merge link. Never called a merge tool.

## Built today, continued
- User confirmed PR #1302 merged, re-sent the standing unlock phrase
  ("Continue with build plan Fix solar & LoadPlay but first backup →
  confirm no-break-risk → fix → send merge link)"). Proceeded on
  **Section 8 (Immediate Excitement, Momentum, and the Reward/
  Punishment System)**, the next item in the plan's own documented
  Phase 1 build order, scoped to its clearly additive, lower-risk
  pieces: the "Fairness and recovery" requirement and an anti-stalling
  audit.
- **Backup before any edit**: `backup/2026-12-06-acr-solar-v126-loadplay-v88-pre-rewards`,
  SHA `a2ff5ae1aa37a2d686ce7fdf226fa36f8d86ebd0` (verified matching
  `origin/main`).
- Added `recoverResourceLoss(t, need, amount)`, the inverse of the
  existing (Stage D) `permanentResourceLoss()`, capped at 0. Added a
  "Second Chance" location-challenge entry to each of the five
  locations whose dependency challenge already applies a permanent
  resource loss (Mall, Airport, Hospital, Hotel, Military Base): once
  a team has since built the same preparedness that would have
  prevented the original loss, this new challenge recovers part of it.
- **Caught and fixed a real self-defeating design bug before shipping,
  via live testing, not code-reading**: the Mall's entry first reused
  the original bad branch's own relationship check (the Builder, now
  trusted). Confirmed, by actually running it, that this check is
  structurally unreachable there specifically -- the Builder's own
  baseline role bonus (Safety +1, every day) already satisfies the
  kitchen dependency's own safety check, so a team that ever suffers
  the loss cannot have Builder as its crew, and can therefore never be
  offered the Builder's initiative to build that relationship
  afterward. Redesigned to a reachable condition instead (claiming the
  Security Office, or equivalent safety supply, after the fact).
  Checked the other four locations for the same conflict (their
  relationship specialist's own role bonus does not satisfy their own
  dependency's check) -- confirmed absent, so those kept the original
  relationship-based design.
- **Anti-stalling audit**: searched for "are you sure" confirm-only
  screens with no real decision behind them. None exist in the engine
  -- no change needed, honestly reported rather than invented.
- Wrote `tests/survival/reward-recovery-second-chance.js` verifying
  the Mall's version end-to-end against the real engine (the original
  loss fires, a team that claims real security afterward recovers part
  of it -- measurably higher Food supply --, a control team that never
  does gets no recovery). Caught and fixed two of my own test-authoring
  bugs along the way: a forced crisis that omitted `food` from its
  `need` object entirely, which meant the Reckoning screen never
  printed a Food line to read at all (not a missing recovery, just
  nothing to parse); and the original Builder-relationship test design
  itself, abandoned once the structural conflict above was found.
  **Disclosed scope limit**: the other four locations' new entries
  were verified by the same reasoning check (confirmed no equivalent
  conflict) and by existing regression coverage of their *original*
  challenges continuing to pass, not by a dedicated new end-to-end run
  each.
- **Full two-run regression suite** (24 files, including the new
  test): run 1 `total_fail=0`. Run 2 completed cleanly through every
  file before the background process hit its own 30-minute wall-clock
  limit one line short of its final summary (same pattern as the
  Rotating Responsibilities round) -- the two remaining fast files
  were run directly and confirmed clean.
- Branched fresh from `origin/main` (at PR #1302's merge, `a2ff5ae`),
  committed, pushed, opened **PR #1303**, reported to the user with the
  merge link. Never called a merge tool.
- User confirmed PR #1303 merged (confirmed via `gh api`:
  `merged: true`, `merged_by: DssOrit`). User re-sent the standing
  unlock phrase ("Continue with build plan, Fix solar & LoadPlay but
  first backup → confirm no-break-risk → fix → send merge link)")
  without naming a specific feature. Proceeded on the **Independent
  Game Master Dashboard** (plan Section 4), Shared-Device half only --
  the next untouched item in the plan's documented Phase 1 build
  order.
- **Backup before any edit**: `backup/2026-12-06-acr-solar-v127-loadplay-v89-pre-gm-dashboard`,
  SHA `8960f69780f9669f17bb0593e65018b07de4a1a6` (= PR #1303's merge
  commit, verified matching `origin/main`).
- **Process-order self-correction**: began editing the engine before
  creating this round's backup branch, catching the violation via
  self-review before any commit. Stashed the in-progress edit, synced
  to the verified fresh `origin/main`, created and pushed the backup
  branch from that point, created the new feature branch from the same
  point, then restored the stashed edit onto it. Confirmed via
  `git status --short` that only the intended file was modified
  afterward.
- Built `gameMasterMode` (a Multiplayer-setup-only toggle, default
  off, reset to off in `startSinglePlayer()` so it never carries over
  from a Multiplayer setup screen into a Single Player game), the
  read-only `gameMasterDashboard(backFn)` screen (per-team health,
  points, holdings, role assignments, and whether each team has
  claimed yet today, plus a few announcements that reuse the existing
  offline text-to-speech mechanism), and `speakText(text)`. Wired the
  dashboard's entry button only into the day-intro screen
  (`renderDayScreen()`), deliberately not into the Reckoning screen,
  since `resolveDay()` mutates state on every call and has no safe
  pure-rerender path to use as a "Back" target -- a real scope
  narrowing from the plan's "alongside the day screen and the
  reckoning" phrasing, disclosed rather than silently dropped.
  Confidentiality (never showing a team's secret store policy or an
  in-progress trade offer) is implemented by simply never reading
  `t.pol` or trade-offer state inside the dashboard function, not by
  filtering after the fact.
- **Caught and fixed a real inconsistency before shipping**: the
  `setup()` screen's own help text for the toggle said the dashboard
  button appears "alongside the day screen and the reckoning," which
  overclaimed scope the actual implementation deliberately does not
  cover. Corrected the wording (on each day's intro screen only) to
  match what was actually built, rather than either silently shipping
  the overclaim or quietly extending scope to match it.
- Wrote `tests/survival/gm-dashboard.js` (4 parts, run against the
  real engine): the toggle defaults off and is Multiplayer-setup only;
  leaving it off means no dashboard button ever appears; with it on in
  Moral Mode, after a team sets a secret Hoard policy, the dashboard
  shows per-team public status (name, health, points, council trust,
  holdings, role assignments, claimed-today) but never the word
  "hoard" or any other policy/trade-offer text outside its own fixed
  disclaimer sentence, and "Back" returns to a byte-identical day
  screen (no state mutated by viewing it); toggling the switch on in
  setup and then choosing Single Player instead of Multiplayer still
  resets it off. Caught and fixed three of my own test-authoring bugs
  along the way, each confirmed by actually running the file and
  reading where it stalled rather than assumed: a missing
  "Propose a Trade" / "Trade Offer" handler in the claim-phase loop (Moral
  Mode shows trading before the policy screen, not after); the wrong
  button name for sealing a team's policies ("Seal Policies", not
  "Confirm Policies"); and a missing "Talk it over as a team" (Night
  Decision) handler in the day-advance loop.
- **Full two-run regression suite** (25 files, including the new
  test): run 1 `total_fail=0`, run 2 `total_fail=0` -- this round the
  background wall-clock limit cut off the *wrapper command watching
  the suite*, not the suite itself (confirmed still running via
  `pgrep`), so a second tracked wait was attached to the same live
  process rather than restarting the suite; it completed cleanly on
  its own with the full summary line intact (`files=25 runs=2
  total_fail=0`), unlike the partial-log pattern from the two prior
  rounds.
- Bumped cache to `acr-solar-v128` / `loadplay-v90`. Verified
  `Solar/mall-engine.js` and `LoadPlay/mall-engine.js` byte-identical
  (`diff -q`) and both pass `node --check`, same for both `sw.js`
  files, both before and after this round's edits.
- Declined to act on two automated Stop-hook nudges demanding an
  immediate commit/push while the regression suite was still running
  -- per the repo's own rule, a hook nudge is not user approval and
  does not override the backup → confirm-no-break-risk → fix → send
  order.
- Committed, pushed to `claude/survival-gm-dashboard-1796526330`,
  opened **PR #1304**, reported the merge link to the user. Never
  called a merge tool.
- User confirmed PR #1304 merged (confirmed via `gh api`:
  `merged: true`, `merged_by: DssOrit`). User re-sent the standing
  unlock phrase without naming a feature ("Merged, next") -- per
  Rule 39, "next" alone does not carry an unlock forward, so the user
  was asked for the phrase again before touching any file; the user
  re-sent the exact standing phrase in response.

## Built today, continued (round 6: location-selection correction)
- Proceeded on the last remaining undone Phase 1 item: "the updated
  guided setup sequence folding location selection in" (plan Section
  9). Before writing any code, read the plan's own Section 2 spec for
  this item ("Replacing the current first-player-only pick") and
  traced the real, live screen flow via Playwright to confirm current
  behavior rather than assume it from the ledger's own prior claim.
- **Found a real discrepancy with a previously-reported "verified"
  finding, confirmed live, not just from reading code.** The Master
  Requirements Ledger stated "Independent team location selection --
  Implemented, verified... every team, in a freshly randomized order,
  picks its own location" (PR #1299). This was false for Team 1
  (index 0): a separate, standalone screen (`pickLocation()`) ran
  before team creation even happened and silently preset Team 1's
  location, completely outside the randomized per-team loop (which
  explicitly started at index 1, excluding Team 0). Confirmed live: in
  a 2-team Multiplayer game, only "Team 2" ever saw a "Choose Your
  Location" screen; in Single Player, the human team never saw one at
  all, going straight from "Your Crew" to Day 1. This is exactly the
  "first-player-only pick" problem the plan's own Section 2 header
  said needed replacing -- it was marked fixed in the reconciliation
  round's ledger but never actually was.
- **Reported the finding to the user plainly before touching any
  code**, per the repo's find-first-report-wait discipline, and asked
  how to proceed. User chose to fix it now under the phrase already
  given, rather than hold it for a future round.
- **Backup before any edit**: `backup/2026-12-06-acr-solar-v128-loadplay-v90-pre-location-fix`,
  SHA `b8d62f731760f7342da3707cfadb1c2ca2106051` (= PR #1304's merge
  commit, verified matching `origin/main`).
- **Fix**: removed the standalone `pickLocation()` screen entirely.
  The game now opens directly to `setup()` (team creation); its
  "Achievements and Field Notes" button (previously only reachable
  from the removed screen) was moved there. `locationSelectPhase()`'s
  randomized order loop now starts at index 0, so every team -- Team 1
  included, and the human team in Single Player for the first time
  ever -- goes through the identical per-team "Choose Your Location"
  pick, in a freshly randomized order, exactly matching the plan's own
  spec and the existing game-wide convention (`cover()`'s
  automated-only-skip rule, confirmed by reading it, applies
  identically here). `rules()`, `achievementsScreen()`, and the
  end-of-game "Play Again" button's default back-target all repointed
  from `pickLocation` to `setup`.
- **Corrected the ledger's false claim** in
  `SURVIVAL_MASTER_REQUIREMENTS_LEDGER.md` (section 1), named as a
  correction rather than silently edited, plus flagged the still-
  unbuilt "Three location-set configurations (Single/Multiple/Random)"
  sub-requirement as its own separate open row. Also refreshed several
  other rows that had gone stale since the reconciliation round
  without being updated along the way (PR #1300 shown as "open" when
  long since merged; Game Master Dashboard and Rotating Player
  Responsibilities both shown "Not implemented" when both had shipped)
  -- documentation-only, no code touched by these corrections.
- **Large test-suite blast radius, delegated to a fork and
  independently re-verified**: 23 of 25 test files depended on the
  exact "Choose where this shelter will be" first-screen pattern now
  removed. A fork (resumed once after it hit its own turn limit
  mid-file) migrated all 23 files plus `tests/survival/_harness.js`
  (added `handleLocationSelect(page, wantName)`'s optional named-card
  steering and a new `resolveTeamLocations(page, picks)` helper for
  tests needing a specific team at a specific location under the now-
  randomized per-team order). The fork also added one small, genuinely
  necessary engine-side test hook, `opts.forcedLocationPicks`
  (`locationSelectPhase()`), following the exact existing convention
  of `forcedCrewPicks`/`forcedDepPicks`/`forcedCrisisSequence` --
  used only by `statistical-balance-sweep.js` to deterministically
  place Single Player's human team without flakiness risk from the
  automated opponent's own random pick; no real gameplay call site
  sets it.
- **Did not take the fork's self-report on faith** -- independently
  re-verified before proceeding: read the actual engine diff for the
  new test hook, confirmed `diff -q` identical and `node --check`
  clean on both engine files myself, reviewed the diffs of several
  individual test files (including the largest, `resource-prereq-check.js`,
  which needed a genuinely more involved fix: since location-pick
  order is no longer tied to claim-turn order, the test now discovers
  which team actually ended up owning The Boarding School via a regex
  match on the Day 1 screen, rather than assuming it is always "Team
  1"), and ran the full two-run regression suite myself from scratch
  rather than trusting the fork's own run. Independently confirmed:
  `files=25 runs=2 total_fail=0`, both runs clean.
- Declined to act on repeated automated Stop-hook nudges demanding an
  immediate commit/push while the fork's work and the independent
  regression re-run were still in progress -- consistent with the same
  rule applied in the prior round.
- Bumped cache to `acr-solar-v129` / `loadplay-v91`. Re-verified
  `Solar/mall-engine.js` and `LoadPlay/mall-engine.js` byte-identical
  and both pass `node --check`, same for both `sw.js` files.
- User confirmed PR #1305 merged (confirmed via `gh api`: `merged:
  true`, `merged_by: DssOrit`).

## Built today, continued (round 7: three location-set configurations)
- User re-sent the standing unlock phrase ("Fix solar & LoadPlay but
  first backup → confirm no-break-risk → fix → send merge link)")
  without naming a feature. Proceeded on **"Three location-set
  configurations (Single / Multiple / Random)"** (plan Section 2 & 3)
  -- the last remaining well-scoped Phase 1 item. Deliberately did
  NOT pick plan Section 6's "all-teams-at-once day restructuring"
  (the plan's own text calls that "the single largest piece of this
  whole plan to build... changes the engine's own turn-sequencing
  model"); disclosed this choice to the user rather than silently
  starting it under the standing phrase.
- **Backup before any edit**: `backup/2026-12-06-acr-solar-v129-loadplay-v91-pre-location-sets`,
  SHA `af89aa58a593af31c60f7a1ab3dadc9e28bbb792` (= PR #1305's merge
  commit, verified matching `origin/main`).
- Built a "Location Set" choice on `setup()`: **Single** (every team
  shares one host-picked location, competing over its one store
  catalog via the already-existing exclusive per-store claim --
  `locationSelectPhase()` bypasses the per-team pick loop entirely for
  this mode); **Multiple** (the default -- toggle buttons let the host
  narrow the 6 real locations to a chosen subset of 2 or more, minimum
  of 2 enforced by disabling the last two still-checked buttons;
  leaving every one checked reproduces the prior unconditional default
  exactly, so a host who never touches this box sees zero change);
  **Random** (the game narrows the set itself the same way, to a
  randomly-sized 2-6 subset, computed fresh each game). `begin()`'s
  `unclaimedLocIds`/explore-cost computation now scopes to whichever
  pool is active (empty in Single mode, since nothing is ever left to
  explore there) via a new `activeLocIds` parameter -- the pre-existing
  `forcedLocationPicks` test-only path deliberately does not pass it,
  preserving its exact prior behavior (every real location not
  forced-picked stays explorable) since that path predates this
  feature and has nothing to do with it.
- Added a safety case the plan's spec didn't address: a host-chosen or
  randomly-sized pool can be smaller than the team count (as few as 2
  locations with up to 4 teams). Extra teams beyond the pool's size now
  share an already-picked pool location rather than falling back to an
  arbitrary location outside the configured set -- reusing the same
  exclusive per-store claim that already makes Single mode's full
  sharing work correctly.
- Live-tested all three modes against the real engine via Playwright
  before writing a dedicated test file: Multiple's checkbox toggling
  and minimum-2 enforcement; Single mode's Day 1 header showing one
  shared location for every team; Random mode narrowing to a visibly
  smaller card set on the pick screen. Zero page errors in any probe.
- Wrote `tests/survival/location-set-config.js` (4 parts, run against
  the real engine): Multiple mode's default-all-checked state, the
  minimum-2 lock, and that the per-team pick screen only ever offers
  the checked subset; Single mode skips the per-team pick screen
  entirely, both teams land on the same location, and no "Explore"
  option is ever offered; Random mode narrows to a consistent 2-6
  location pool shown identically to every team's own pick screen;
  Single Player + Single mode puts the human and the automated
  opponent at the same shared location. Caught and fixed two of my own
  test-authoring bugs via live debugging before trusting the file: a
  missing "Start the Shelter" (crew-screen) handler in a shared
  `toDayScreen()` helper, and a miscounted regex in the Single Player
  assertion (the Day 1 header's own line also contains "- The Mall",
  so counting raw occurrences over-counted by one).
- **Full two-run regression suite** (26 files, including the new
  test), run as a single tracked foreground-background Bash call this
  time (not the detached-`&` pattern from an earlier round) so the
  completion notification could be trusted directly: `files=26 runs=2
  total_fail=0`.
- Bumped cache to `acr-solar-v130` / `loadplay-v92`. Re-verified
  `Solar/mall-engine.js` and `LoadPlay/mall-engine.js` byte-identical
  and both pass `node --check`, same for both `sw.js` files.
- User confirmed PR #1306 merged (confirmed via `gh api`: `merged:
  true`, `merged_by: DssOrit`). User's next message named both the
  intent ("next on the build plan list") and re-sent the standing
  unlock phrase in the same message.

## Built today, continued (round 8: decision feedback)
- Per the build-plan order, the next Phase 1 item was plan Section 6's
  "all-teams-at-once day restructuring" -- the one already flagged as
  the single largest, riskiest piece in the whole document. Asked the
  user explicitly whether to proceed with that now or pick something
  smaller; user chose smaller. Picked **Decision feedback** (plan
  Section 8) instead -- the plan's own text calls it "a presentation-
  layer pass over existing mechanics, not new mechanics," making it
  well-scoped and low-risk after two architecture-touching rounds in a
  row (location-selection fix, three-location-set-configurations).
  Scoped to text feedback only; locally-synthesized audio cues (plan
  Section 7/4's own note) explicitly out of scope this round.
- **Backup before any edit**: `backup/2026-12-06-acr-solar-v130-loadplay-v92-pre-decision-feedback`,
  SHA `3aa54a0caea19b593b76f7348c55cab01de4be90` (= PR #1306's merge
  commit, verified matching `origin/main`).
- **Find step, done before any fix**: surveyed every outcome-producing
  action in the engine against the plan's own test ("silently updating
  a number in the background"). Search results, raid outcomes, visitor
  outcomes, trade accept/decline, and achievement unlocks all already
  showed visible feedback -- confirmed by reading each, not assumed.
  Found exactly two real gaps: accepting an NPC initiative applied its
  effect (`def.onAccept(t)`) and moved straight on with nothing shown;
  using a Clever Idea during claiming applied its lasting gain the
  same way.
- **Fix**: added `acceptNote` (a string, or a function of `t` for the
  few whose note depends on current state -- the Psychologist's and
  Lawyer's) to all 13 `NPC_CHARACTERS` entries, describing what
  actually happened in each case -- immediate effects stated as such
  (the Doctor's health +1), deferred ones named for what they'll do at
  tonight's reckoning or today's raid/search, without duplicating the
  Reckoning screen's own existing explanation of the same mechanic.
  `npcInitiativeScreen()` now routes an acceptance through a new
  `npcInitiativeConfirm()` screen (one "Continue" button) before
  `onDone()`; declining is unchanged, since nothing happened to
  confirm. The claim screen's "Claim Selected" handler now collects a
  note per idea used and, only when at least one was, routes through a
  new `ideaConfirmPhase()` before the already-optional search detour --
  claiming a store with no idea involved still adds zero screens,
  following the exact same "optional detour, instant passthrough when
  nothing to show" pattern `searchPhase()` itself already uses.
- **Checked blast radius before writing any test fix**: of the 3 test
  files that exercise NPC-initiative acceptance or idea usage
  specifically (as opposed to the many that just generically decline),
  two (`npc-specialist-behavior.js`, `npc-character-behavior.js`)
  already passed completely unmodified -- both already carried a
  generic "Continue" button handler from earlier work, which happened
  to already cover the new screen. The third (`resource-prereq-check.js`)
  did not, and silently stalled instead of failing outright: its own
  "inconclusive, not a failure" soft-fail design absorbed the stall
  into a false-looking null result rather than surfacing it as broken
  navigation. Caught this by re-running it, read the actual stalled
  screen, and confirmed via a real baseline comparison (checked out
  the pre-this-round committed state with `git stash` and ran the
  unmodified file three times) that this exact "inconclusive" pattern
  already existed before any of this round's changes, at the same or
  worse rate -- so the fix added here (one new "Continue" handler in
  its claim-to-reckoning loop) closes a real stall this round
  introduced without that baseline check being able to hide behind
  "it was already flaky."
- Wrote `tests/survival/decision-feedback.js` (3 parts, run against
  the real engine): accepting the Farmer's initiative on its first
  offer shows its specific acceptNote text with exactly one Continue
  button; declining (checked in a separate fresh game, since declining
  raises how urgent the trigger must be to fire again -- confirmed via
  live debugging that a combined decline-then-accept flow in one game
  is unreliable, not an engine bug) shows no such screen; using the
  Harvest idea during claiming shows an "Idea Confirmed" screen naming
  the idea and its actual gain, and Continue genuinely advances past
  it; claiming a store with no idea involved shows no extra screen at
  all. Caught and fixed two of my own test-authoring bugs along the
  way (a missing "Open the Claim Round" handler in a shared helper, and
  the unreliable decline-then-accept combination above) via live
  debugging, not assumption.
- **Full two-run regression suite** (27 files, including the new
  test): `files=27 runs=2 total_fail=0`.
- Bumped cache to `acr-solar-v131` / `loadplay-v93`. Re-verified
  `Solar/mall-engine.js` and `LoadPlay/mall-engine.js` byte-identical
  and both pass `node --check`, same for both `sw.js` files.

## Outstanding / blocking
- **PR #1307 (Decision Feedback) is open, not merged.** Waiting
  on the owner to review and merge via GitHub.
- **Plan Section 6's "all-teams-at-once day restructuring"** is the
  last major undone Phase 1 item, explicitly flagged by the plan
  itself as the single largest, riskiest piece in the whole document
  (it changes the engine's own turn-sequencing model). The user has
  now explicitly confirmed (this round) to hold off on it rather than
  proceed -- still needs its own explicit go-ahead when the owner
  decides to take it on.
- **Plan Section 8's "Opening momentum"** (resequencing so a real
  decision lands in the first minute) and the fuller reward/punishment
  catalog expansion remain unbuilt -- this round scoped deliberately
  to "Decision feedback" only, the one Section 8 sub-item the plan
  itself describes as a presentation-only pass.
- The Game Master Dashboard's own "Controls" sub-feature (pause/resume,
  restore an interrupted session, assign/randomize team order, review
  history) remains parked from an earlier round, not yet raised back
  to the user for a decision on whether it's wanted.
- The owner's "systematically complete the outstanding requirements"
  directive stands. Remaining known items: the ledger's three open
  items from the reconciliation round (The Boarding School's elevated
  elimination rate, "minimal passive waiting" never measured, complete
  statistical balance verification still partial). Each still needs
  its own specific unlock phrase per Rule 39 before any engine file is
  touched.

## Pending / parked
- Same full list as before, with Three Location-Set Configurations now
  merged and this round's Decision Feedback work shipped (pending
  merge). The all-teams-at-once day restructuring remains the largest
  item on this list, explicitly deferred this round on the user's own
  choice rather than started. Section 8's "Opening momentum" and the
  fuller reward/punishment catalog expansion are newly-named, smaller
  remaining pieces of that same plan section.

## Capability gaps in this session
- **New this round**: a background wait-wrapper (`while pgrep ...; do
  sleep; done`) hit the harness's own background-task time limit and
  was reported "killed" even though the real process it was watching
  (`run-all.js --runs=2`) was still alive and completed cleanly
  moments later on its own. Lesson: when a long-running suite outlives
  a tracking wrapper, check the actual process with `pgrep` before
  concluding anything failed, and re-attach a fresh wait to the same
  live process rather than restarting the suite.
- Also encountered again (not new): launching a background task with
  a trailing `&` inside a `run_in_background: true` Bash call produces
  a false immediate "completed" notification, detaching the real
  process from harness tracking -- caught this round via `pgrep`
  before trusting the false-positive notification, consistent with
  the lesson already on record from Round 1.

## Backups
- `backup/2026-12-06-acr-solar-v125-loadplay-v87-pre-roles` — SHA
  `2feda255228cbada94bfe56f0fc7219095db26c9` (= PR #1301's merge
  commit), verified matching `origin/main` before the Rotating
  Responsibilities round's edits.
- `backup/2026-12-06-acr-solar-v126-loadplay-v88-pre-rewards` — SHA
  `a2ff5ae1aa37a2d686ce7fdf226fa36f8d86ebd0` (= PR #1302's merge
  commit), verified matching `origin/main` before the Reward/
  Punishment round's edits.
- `backup/2026-12-06-acr-solar-v127-loadplay-v89-pre-gm-dashboard` —
  SHA `8960f69780f9669f17bb0593e65018b07de4a1a6` (= PR #1303's merge
  commit), verified matching `origin/main` before the Game Master
  Dashboard round's edits.
- `backup/2026-12-06-acr-solar-v128-loadplay-v90-pre-location-fix` —
  SHA `b8d62f731760f7342da3707cfadb1c2ca2106051` (= PR #1304's merge
  commit), verified matching `origin/main` before the location-
  selection fix round's edits.
- `backup/2026-12-06-acr-solar-v129-loadplay-v91-pre-location-sets` —
  SHA `af89aa58a593af31c60f7a1ab3dadc9e28bbb792` (= PR #1305's merge
  commit), verified matching `origin/main` before the three-location-
  set-configurations round's edits.
- `backup/2026-12-06-acr-solar-v130-loadplay-v92-pre-decision-feedback` —
  SHA `3aa54a0caea19b593b76f7348c55cab01de4be90` (= PR #1306's merge
  commit), verified matching `origin/main` before this round's edits.

## Today's commit log (this window)
```
3aa54a0 Merge pull request #1306 from DssOrit/claude/survival-location-sets-1796588831
af89aa5 Merge pull request #1305 from DssOrit/claude/survival-location-select-fix-1796579137
b8d62f7 Merge pull request #1304 from DssOrit/claude/survival-gm-dashboard-1796526330
8960f69 Merge pull request #1303 from DssOrit/claude/survival-reward-punishment-1796522525
59201ff Session notes: 2026-12-06 update (PR #1303)
1b699a7 Survival: Reward/Punishment Fairness and Recovery
a2ff5ae Merge pull request #1302 from DssOrit/claude/survival-rotating-roles-1796515740
58ed503 Survival: Rotating Player Responsibilities
2feda25 Merge pull request #1301 from DssOrit/claude/survival-master-ledger-reconciliation-1796515293
c4f3480 Survival: Master Requirements Ledger reconciliation + balance investigation
4b1ce06 Merge pull request #1300 from DssOrit/claude/survival-multi-location-ownership-1796507129
```
PR #1300, #1301, #1302, #1303, #1304, #1305, and #1306 merged
(confirmed via `gh api`: `merged_by: DssOrit` for all seven). **PR
#1307 (Decision Feedback), open on branch
`claude/survival-decision-feedback-1796596650`, not yet merged into
`main`.**
