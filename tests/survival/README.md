# Survival engine regression tests

Plain Node + Playwright scripts that exercise `Solar/mall-engine.js` /
`LoadPlay/mall-engine.js` (the shared Survival engine) through a real
headless browser, not by reading the source. They are dev-only tooling —
not served to players and not part of the shipped game.

## Running

Requires Node and Playwright's Chromium (`npm i -D playwright` once, if not
already available in your environment). From the repo root:

```
python3 -m http.server 8123 &            # serve the repo root
node tests/survival/def001-regression.js
node tests/survival/core-loop-smoke.js
```

Each script prints `PASS` or `FAIL` lines and exits non-zero on failure.

### Running the whole suite (Stage G)

`run-all.js` is the single committed entry point for every file in this
directory — use it instead of hand-writing a shell loop each round:

```
node tests/survival/run-all.js                       # every file, once
node tests/survival/run-all.js --runs=2               # twice back to back,
                                                        # to catch a
                                                        # transient/probabilistic
                                                        # failure a single
                                                        # run can miss
node tests/survival/run-all.js --filter=accessibility  # only matching files
```

A handful of files have their own internal retry budget for a
low-probability game state (see their own comments) and can legitimately
take several minutes on a slow run. `run-all.js` gives those files a
longer timeout via its own `SLOW_FILE_TIMEOUTS` map rather than raising
the default for every file — if a future file needs the same treatment,
confirm its real standalone duration first (time it with no timeout) before
adding it there, the same way `stage-d-rewards-progression.js`'s 600000ms
entry was set from a measured 450-second clean run, not a guess.

## What each test covers

- `def001-regression.js` — the stale-handler double-click defect (DEF-001):
  a same-tick double click on the claim-confirm button must process the
  claim exactly once and must not skip the next team's claim turn. This is
  the regression test for the fix in `mall-engine.js`'s `R()`/`act()`/`h()`
  render-generation guard.
- `core-loop-smoke.js` — a basic sanity pass through the core day loop
  (location pick → crew/dependents → claim → search-or-skip → trade-skip →
  reckoning) to catch a broken screen transition early.
- `automated-opponent-full-game.js` — Stage 4 (Play Options): Single
  Player's automated opponent plays a complete game with zero clicks on
  its own turns and never stalls; ordinary Multiplayer is unaffected.
- `school-finale-branch.js` — Stage 5 (Advanced Gameplay): the School's
  alternate "Farm Held" finale appears only when the winning team
  genuinely harvested and still held the farm cluster at game end, and
  does not appear otherwise. Forces both paths in real play.
- `school-challenge-eligibility.js` — Stage 5 safeguard: every School
  challenge's eligibility check is tested for the false case (a team
  that owns nothing at all never sees one fire), not only the true
  case, matching DEF-001's own discipline.
- `save-resume-integrity.js` — Stage 6 (Rewards and Persistence): a
  real page reload mid-game resumes at the same day with the same
  resources, not a restart; a corrupted or version-mismatched save
  falls back to a new game rather than crashing; a team that already
  claimed today never gets a second, free claim turn after a mid-day
  resume.
- `achievement-no-duplicate.js` — Stage 6: the "Harvest Keeper"
  achievement notice fires on the first qualifying game and never
  again on a repeat of the same condition, across two real qualifying
  games played back to back in the same browser storage.
- `automated-opponent-moral-mode.js` — Stage 4 corrective extension
  (authorized before Stage 7): Single Player's automated team plays a
  complete Moral-Mode game with zero clicks on its own turns,
  including the Moral-only phases (store policies, the night
  give/keep decision) that have no automated handling before this
  extension; Strategy Mode is confirmed unaffected.
- `team-structure-bounds.js` — the team-structure correction: the
  setup screen offers 1-3 players per team and caps at 4 teams (not
  the old 2-4/2-12); Multiplayer at 2, 3, and 4 teams and Single
  Player with 1, 2, or 3 automated opponents each reach day 1's
  reckoning without stalling, in both modes.
- `vertical-slice-integration.js` — Stage 7 (Complete Vertical Slice):
  one continuous four-team Moral-Mode game (forcedCrewPicks assigns
  Doctor/Engineer/Farmer/Psychologist, one per team) demonstrating the
  Farmer's renewable-food mechanic via its own NPC initiative (not a
  human-bought idea), the automated opponents competing for stores,
  and an interconnected consequence (the farm cluster's production
  measurably reduces a later reckoning's food shortfall) -- each
  asserted individually, not just that the run completed. See
  `VERTICAL_SLICE_DEMONSTRATION.md` at the repo root for what this
  slice actually demonstrates.
- `npc-specialist-behavior.js` — Stage A, superseding an earlier
  random-retry version per the owner's explicit direction ("replace
  inconclusive randomized tests with deterministic seeded scenarios
  wherever possible"; "test both acceptance and rejection
  consequences for all 13 specialists"). For every one of the 13 crew
  specialists, engineers one continuous game via the engine's own
  test-only override hooks (`forcedCrewPicks`, `forcedDepPicks`,
  `forcedCrisisSequence`, `forcedEvent` -- see their own comments in
  `mall-engine.js`) so that specialist's trigger is deterministically
  false, then true (DECLINED -- points confirmed unchanged), then true
  again (ACCEPTED -- points confirmed reduced by exactly its
  acceptCost, lesson confirmed in the end-of-game record). The second
  human-controlled team always passes every claim round with nothing
  selected, so there is no automated-opponent randomness or store
  contention in the way. A day-1 store pool is still a random sample
  of a location's full list (same documented miss rate as
  `school-finale-branch.js` etc.), so a claim-dependent scenario
  retries with a fresh game on a miss rather than failing on it;
  likewise a full game that completes without both occurrences
  retries rather than fails outright, since a residual roll (a booby
  trap during the Officer's search, for one) can still occasionally
  land wrong. A genuine defect still fails: it misses every attempt,
  not just an occasional one. Documented, not forced: the
  Psychologist's Moral-Mode trust trigger and the Builder/Soldier
  raid's own repelled/not-repelled roll.
- `resource-interdependency-expansion.js` -- Stage B (full-development
  expansion): the School's two Stage 1 resource-engine patterns
  (RENEWABLE_CLUSTERS -- a gated, capped renewable production cluster;
  SUPPLY_DEPENDENCIES -- a store whose output depends on a real other
  resource it does not itself list) extended to the other five
  locations, each with its own authentic stores and dependency, not a
  recolored copy of the School's: Mall's jury-rigged generator (power)
  and Food Court Kitchen needing safety against looting; Airport's
  farmland supply run (food) and Charging Station Bank needing the
  Maintenance Closet; Hospital's compounding lab (medicine) and Blood
  Bank Fridge needing power for its cold chain; Hotel's river fishing
  via the Loading Dock (food) and Banquet Kitchen needing a real water
  source; Military Base's motor-pool scavenging (power) and Fuel Depot
  needing the Armory against pilferage. Deterministic by the same
  construction as `npc-specialist-behavior.js` (forced crisis sequence,
  forced neutral crew, forced no-dependents, `suppressRandomEvents` so
  an unrelated raid/visitor can't steal a store mid-check), with 4
  Multiplayer teams (not Single Player) so the day-1 store pool is as
  large as the UI allows and 3 fully passive teams never contest a
  named store or contribute to the shared pool. A day-1 pool is still a
  genuinely random sample of a location's full list, so a scenario
  needing one or two specific named stores retries with a fresh game on
  a miss, same convention as `npc-specialist-behavior.js` and
  `school-finale-branch.js`.
- `location-challenge-pools.js` -- Stage C (full-development
  expansion): the School's own challenge-pool pattern (Stage 5)
  generalized to the other five locations, each with its own
  genuinely distinct pool, not a recolored copy of the School's: each
  has a cluster-integrity challenge tied to its Stage B renewable
  cluster, a dependency-rescue challenge tied to its Stage B
  dependency and to a specialist whose expertise actually fits (the
  Builder for the Mall, the Pilot for the Airport, the Doctor for the
  Hospital, the Chef for the Hotel, the Soldier for the Military
  Base), a security scenario with a different condition per location
  (never the same safety >= 2 check merely renamed), and a location-
  authentic hazard. For every location this forces both the cluster
  challenge's bad and good branch and the dependency challenge's bad
  branch, via `opts.forcedChallengeSequence` (documented in-engine the
  same way as `forcedEvent`), demonstrating the escalation/delayed-
  consequence requirement directly: for four of the five locations the
  dependency challenge's bad branch is forced AFTER the cluster
  challenge has already failed, and the note asserted is the escalated
  "on top of an already-failing..." -2 variant, not the baseline -1 --
  proving the compounding effect (`t.locClusterFailed`,
  `escalatedHealthLoss()`) actually fires in real play. The Hotel is
  the one documented exception: its cluster store (the Loading Dock)
  itself supplies a little water, the exact resource its Banquet
  Kitchen dependency needs from elsewhere, so holding the cluster
  store at all already satisfies that dependency's own check -- a
  real, sensible interaction (the Dock's catch helping the kitchen),
  not a defect. That makes the escalated combination structurally
  unreachable for the Hotel specifically; its own dependency challenge
  is forced first, before the Loading Dock is ever claimed, and
  asserts the baseline -1 note instead. Found and fixed in the course
  of writing this test: a merged-location bug where `S.locId` can be a
  `'+'`-joined pair (begin()'s own small-game merge, which happens on
  every 2-4 team game) that an earlier exact-key lookup in both
  `locationChallengePhase()` and the alternate-finale block in
  `outcome()` silently missed, breaking the School's own existing
  `school-finale-branch.js` test as a side effect -- both lookups now
  split on `'+'` and check every part. Deterministic by the same
  construction as `resource-interdependency-expansion.js` (forced
  crisis need of 0 on every day, forced neutral crew, forced no-
  dependents, `suppressRandomEvents`, 4 Multiplayer teams), scoped to
  exactly 2 named stores per location rather than 3-4: a 4-team game's
  day-1 pool only samples 9 non-trap stores out of as many as ~37 once
  a second random location is merged in, so needing more than 2
  specific stores at once is impractical within a reasonable retry
  budget -- an "inconclusive this run" log line for that same reason is
  not a failure, same convention as this suite's other scenarios.
- `location-challenge-eligibility.js` -- the same false-case safeguard
  as `school-challenge-eligibility.js`, extended to all 20 new
  challenges across the five locations (plus the School's own four, in
  case a merged game folds the School in): two teams that own nothing
  at all, ever, across several days, confirm no challenge title from
  any location ever appears. Needs no specific stores at all, so it
  also covers the safety and hazard challenges (Crowd at the Doors,
  Beyond the Fence Line, Old Ordnance in Storage, and so on) that
  `location-challenge-pools.js` does not force, since forcing those
  would need 3-4 specific named stores in the same day-1 pool at once.
- `stage-d-rewards-progression.js` -- Stage D (Rewards, Achievements
  and Progression). Five independent parts, each against the real
  engine and real browser storage, not a reimplementation:
  1. A cross-location achievement pair (`came_back_strong`,
     `lean_shelter`, from the new `GENERIC_ACHIEVEMENTS` table) fires
     exactly once across two qualifying games played back to back in
     the same storage (the "Play Again" flow), the same discipline
     `achievement-no-duplicate.js` already established for the one
     Stage 6 achievement, now extended to a cross-location one.
  2. The persistent Field Notes knowledge record (`loadKnowledge()` /
     `recordKnowledge()`, written from `recap()`'s own lesson
     collection) accumulates across separate, unrelated games rather
     than resetting -- a second game's own lesson joins the first's,
     it does not replace it.
  3. The relationship delayed consequence (`npcAcceptCost()`): a
     specialist actually trusted across several real accepted
     initiatives (net relationship +3) is confirmed, on the real NPC-
     initiative screen itself, to stop costing points from that point
     on -- a genuine future opportunity earned from an actual history,
     not a flat rule everyone gets.
  4. The resource-availability delayed consequence
     (`permanentResourceLoss()`): a dependency challenge's bad branch
     (Mall's Looters at the Kitchen) leaves that need permanently
     diminished for the rest of the game, read directly from a later
     day's own Reckoning supply line, not just the one day's health
     cost. This scenario is confirmed working in repeated standalone
     runs (landing its required day-1 store roughly 1 in 4-7
     attempts), but has come up empty embedded in this file across
     runs of up to 150 attempts more than once, a discrepancy not yet
     root-caused (ruled out so far: a dead local test server, and
     browser/context reuse across this file's earlier parts -- Part 4
     now runs on its own fresh browser regardless). Kept as an
     automated check anyway, reporting "inconclusive" honestly rather
     than ever asserting a false pass.
  5. The Achievements and Field Notes screen itself (reached from the
     main menu's new "Achievements and Field Notes" button) actually
     renders, distinguishes an earned achievement by name from a
     locked one, and returns to the main menu.
  Deterministic by the same conventions as the rest of this suite
  (forced crisis sequences, forced neutral crew where the scenario
  doesn't need a specific specialist, `suppressRandomEvents`, and a
  new `forcedChallengeSequence` filled with a challenge id that
  matches nothing anywhere, which reliably suppresses Stage C/5's
  random location-challenge gate for scenarios this file isn't testing
  that against).

- `statistical-balance-sweep.js` — Stage G (expanded statistical
  testing): plays many complete, naturally-random Single Player games
  (1 human team walked through only safe default choices, against 1
  automated opponent) across all six locations, in both Strategy and
  Moral Mode, and checks the structural invariants that must hold no
  matter how the day's random crises, events, and NPC initiative rolls
  land — every game actually reaches a real outcome screen (none
  stalls), zero page errors, every team's final health stays within
  [0,10], every score parses as a real number, Moral Mode's council
  trust stays in a sane range. This is deliberately not a game-balance
  test: it never asserts a location should win at any particular rate
  (per-location win counts are logged as `INFO`, not asserted on) —
  only that nothing crashes, stalls, or produces an out-of-bounds value,
  regardless of which of the many possible random paths a game takes.
- `run-all.js` — Stage G: the suite's own committed runner (see
  "Running the whole suite" above), not a test of the engine itself.

Add new scenarios here as new systems are built, per the project's
"no committed regression suite = incomplete" standard. Do not let these
scripts go back to living only in a scratch/tmp directory.
