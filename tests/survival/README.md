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
- `npc-specialist-coverage.js` — Stage A (full-development expansion):
  the 9 specialists added this stage (Nurse, Chef, Pilot, Builder,
  Officer, Soldier, Teacher, Lawyer, Vet) each get a real, triggerable
  initiative distinct from their existing flat daily bonus. Forces each
  one onto the human team in turn and plays forward until its own
  "Listen to the X" screen becomes eligible under real game state,
  accepts it, and confirms its lesson then appears in the end-of-game
  record. Several triggers depend on real random state this test
  cannot force (a dealt dependent, a given day's crisis need, whether a
  raid lands on this team at all) -- each specialist gets its own retry
  loop and is reported inconclusive, not failed, if its condition never
  comes up within the attempt budget.

Add new scenarios here as new systems are built, per the project's
"no committed regression suite = incomplete" standard. Do not let these
scripts go back to living only in a scratch/tmp directory.
