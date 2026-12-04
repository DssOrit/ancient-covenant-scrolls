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

Add new scenarios here as new systems are built, per the project's
"no committed regression suite = incomplete" standard. Do not let these
scripts go back to living only in a scratch/tmp directory.
