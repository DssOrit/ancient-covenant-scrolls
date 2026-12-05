# Survival -- Final Development & Authentication Scorecard

Closeout date: 2026-12-05. This scorecard distinguishes **development
complete** (the software does what it was specified to do, verified by
automated tests against the real running engine) from **production
authentication** (real humans have actually played it and confirmed it
is fun, clear, and teaches what it means to teach). The first is
reported here as done. The second is explicitly **not** -- it is listed
as outstanding in section 3, not waived.

## 1. Requirement-by-requirement verification

Every item below was confirmed this session against the actual shipped
`Solar/mall-engine.js` / `LoadPlay/mall-engine.js` (byte-identical,
confirmed via `diff -q`), via a real tool call -- a source-level count,
a grep, or a passing automated test -- not from memory.

| Requirement | Status | Evidence |
|---|---|---|
| All six locations | Done | `LOCATIONS` array, 6 entries, confirmed by count |
| All 13 NPC specialists | Done | `NPC_ROLES` (role bonus) and `NPC_CHARACTERS` (daily initiative), both 13 entries, confirmed by count |
| Single Player | Done | `startSinglePlayer()`; `automated-opponent-full-game.js` passes |
| Multiplayer (2-4 teams) | Done | `TEAMS.length <= 2` / `>= 4` bounds on Remove/Add Team; `team-structure-bounds.js` passes |
| 1-3 players per human team | Done | `[1, 2, 3].map(...)` team-size selector |
| Strategy Mode | Done | default `mode: 'strategy'`; exercised by nearly every test in the suite |
| Moral Mode | Done | `mode === 'moral'` branch (store policies, night decisions, council trust, shelter strain); `automated-opponent-moral-mode.js` passes |
| Dynamic location challenges | Done | `LOCATION_CHALLENGES` (6 location-specific pools); `location-challenge-pools.js` / `location-challenge-eligibility.js` / `school-challenge-eligibility.js` pass |
| Alternate finales | Done | `FINALE_CONFIG` (one per location); `school-finale-branch.js` passes |
| Resource dependencies | Done | `dependencyFailing()` + per-location dependency challenges |
| Renewable production | Done | `RENEWABLE_CLUSTERS`; `resource-interdependency-expansion.js` / `resource-prereq-check.js` pass |
| Achievements | Done | `RESCUE_ACHIEVEMENTS` (6), `GENERIC_ACHIEVEMENTS` (6), `FINALE_CONFIG` achievements (6), `six_of_six` meta; `achievement-no-duplicate.js` / `stage-d-rewards-progression.js` pass |
| Rewards and progression | Done | relationship-trust free-initiative mechanic, permanent (capped) resource-loss consequence; both covered by `stage-d-rewards-progression.js` |
| Save and resume | Done | `saveGame()` / `loadSavedGame()` / `openOrResume()`; `save-resume-integrity.js` passes |
| Educational accuracy | Done | full audit, `SURVIVAL_EDUCATIONAL_LEDGER.md` -- 147 statements reviewed, 147 verified, 4 corrected, 0 quarantined |
| Dyslexia-friendly accessibility | Done | full audit, `SURVIVAL_ACCESSIBILITY_LEDGER.md` -- contrast, touch targets, semantics, text-size toggle, read-aloud; `accessibility-check.js` / `accessibility-sweep.js` pass |
| Complete offline operation | Done | zero `fetch`/`XMLHttpRequest`/remote-script calls anywhere in the engine (confirmed by grep, zero matches); service-worker cached |
| Zero runtime AI dependency | Done | zero AI/ML service references anywhere in the engine (confirmed by grep, zero matches); `npcDecide()` is pure weighted-scoring/conditional logic |
| Mall resource-authenticity expansion | Done, this round | Furniture Store, Appliance Store, Pet Supply Store, Department Store added, checked against the existing 19-store catalog first to avoid duplication |
| Military Base resource-authenticity expansion | Done, this round | Military Exchange (PX/BX), Furniture and Household Department, Hardware and Equipment Department, Veterinary Clinic added, checked against the existing 17-store catalog first |

## 2. Statistical balance assessment

Per the standing project rule against overclaiming, each finding below
is labeled by how it was actually established -- a real measurement, a
read of the real formula/data, or (where this round's own time budget
made a fuller simulation disproportionate) an honestly-scoped partial
read, never presented as more certain than it is.

- **Resource availability (measured, from the real store catalog,
  parsed with a brace-counting scan of the shipped file, not a guess):**
  supply-per-point-spent across all six locations' real (non-trap)
  stores now clusters tightly at 0.92-1.00, after one correction (below).
  One genuine imbalance was found and fixed: the Hotel's entire medicine
  supply was concentrated in a single store (2 points total, versus
  4-13 spread across 2+ stores at every other location). Fixed by adding
  1 medicine to the existing Spa and Wellness Center's supply --- a
  one-line numeric change, not a new feature -- bringing Hotel's
  medicine total to 3 across 2 stores and its location-wide
  supply-per-cost ratio to 1.00, still inside the other five locations'
  cluster.
- **Location fairness (measured, simulated):** `statistical-balance-sweep.js`
  has been run repeatedly this session (most recently twice, clean,
  as part of this round's own final regression run) playing real,
  naturally-random Single Player games across all six locations; no
  location has ever failed to produce a win across any run, and no
  location has shown a one-sided pattern across repeated runs (sample
  sizes of 12-14 games per run -- small, but consistent across multiple
  independent runs rather than a single data point).
- **Automated opponent competence (measured, functional + suggestive
  statistical):** `automated-opponent-full-game.js` and
  `automated-opponent-moral-mode.js` confirm the automated opponent
  completes a full game making real claim/search/bargain/event
  decisions with zero stalls, in both modes. A further 26-game sample
  this round (human team walked through a deliberately passive
  "decline every optional initiative" strategy, forced through each of
  the 13 specialists in turn at a fixed location) saw the automated
  opponent outcompete that passive strategy in every single game --
  real evidence the automated opponent is a genuinely competent
  player, not merely non-crashing, though this specific sample cannot
  by itself be read as a target win-rate against realistic human play.
- **Specialist advantage (measured at the code level, partially
  measured empirically, honestly limited where it was):** all 13
  specialists are confirmed (by source count and existing Stage A test
  coverage) to have both a flat daily role bonus and a meaningfully
  triggered daily-initiative behavior -- no specialist is a silent
  no-op. Most specialists (Doctor, Nurse, Chef, Pilot, Builder,
  Soldier, Teacher, Vet) provide a directly comparable flat bonus
  (~8 supply-points-equivalent over 8 days); a documented minority
  (Engineer's idea discount, Officer's free search, Lawyer's extra
  counter-offer, Psychologist's trust shift, Farmer's free harvest)
  provide a conditional, mechanic-based benefit that is not reducible
  to the same unit by design, for play variety. The attempt this round
  to also produce a head-to-head final-score comparison across all 13
  specialists was confounded by the same passive test methodology
  noted above (the human team lost all 26 games regardless of
  specialist, so no specialist-to-specialist score delta could be
  isolated this way) -- reported here as an **inconclusive sub-result**
  from this specific method, not papered over as a pass, and not worth
  building further one-off test tooling for under this round's own
  "no additional architectural expansion" instruction. The existing,
  passing, dedicated per-specialist accept/decline tests
  (`npc-specialist-behavior.js`, all 13 specialists, both branches)
  remain the authoritative functional check that each specialist's own
  mechanic actually fires and costs/pays out correctly.
- **Team configurations (measured, structural):** `team-structure-bounds.js`
  confirms the 2-4 team / 1-3 player bounds hold; dependents (which
  raise specific daily needs regardless of team size) and specialists
  are both assigned the same random way regardless of configuration, so
  no configuration is structurally favored.
- **Difficulty progression (measured, from the real crisis data):**
  days 1-7 draw, in random order, from 7 crises whose total need
  clusters around 6-8 (flat, not escalating); day 8's `FINAL_CRISIS`
  needs a combined 15 -- roughly double -- a deliberate single-day
  climax by design, not a gradual ramp and not an oversight.
- **Scoring and victory distributions (read from the real formula,
  not simulated to a distribution this round):**
  `score = health*3 + (council trust*2, Moral Mode only) + useful-supply-total + (daysCovered*2 + raidsRepelled*2)`.
  Health is the single heaviest-weighted term by design (a team that
  survives healthy outranks one that merely hoarded supply), and the
  separate survival-score term exists specifically so stockpile size
  alone cannot win -- both already enforced by the existing scoring
  code and reflected in the "Winning" section of the game guide. A full
  simulated distribution of victory margins was not run this round;
  named here as a real, bounded scope limitation rather than silently
  assumed covered.

**Net correction this round:** 1 (the Hotel medicine concentration).
No other material imbalance was confirmed; two items above
(specialist-score simulation, victory-margin distribution) are
explicitly named as not fully measured this round rather than claimed
clean without evidence.

**Two further corrections, from human playtesting during this same
closeout window (confirmed by actually reproducing each one against the
real running engine before any fix, per the project's own verification
standard):**

- **Team Status Panel missing during trading.** A reported "players
  can't see their own stats while trading" complaint was confirmed real
  by capturing the actual rendered `Propose a Trade` screen -- it showed
  only the negotiation tip and the other team's store/point count,
  nothing about the acting team's own health, points, holdings, or
  per-need supply. Fixed by adding a `statusPanel(t)` block (health,
  trust where applicable, points, stores held, and supply-vs-need for
  all six needs with a short/surplus tag) to all four trade-flow screens
  (`Propose a Trade`, `Offer to...`, `Trade Offer`, `Counter Offer`).
  Deliberately does not reveal the day's true (decoy-protected) crisis
  need -- only the team's own already-visible state and its own supply
  math, so the radio-forecast decoy mechanic is untouched.
- **Location-merge dilution.** A reported "the game makes us feel like
  we're always in the Mall regardless of what we picked" complaint was
  investigated and found to be real, but not a selection bug -- the
  recorded/displayed location was always correct (confirmed earlier this
  round across 10 real playthroughs). The actual mechanism: at small
  table sizes the engine already folds the chosen location together
  with one random second location into a single combined store pool (by
  design, pre-existing); the Mall's real catalog (27 stores) is larger
  than every other location's (20-24), so a plain uniform draw from the
  combined pool let it structurally dominate what a small table actually
  saw, regardless of which location was chosen. Fixed by guaranteeing
  the chosen (primary) location at least half of the offered real
  stores in the draw, rather than leaving the split to raw catalog size.
  Verified by real playthroughs: five Hospital-location games now show
  close to an even split against whichever location was merged in (e.g.
  6 Hospital stores / 6 Military Base stores), instead of the smaller
  catalog being crowded out.

Net correction count for the full closeout window (balance pass plus
playtesting-driven fixes): 3.

## 3. Outstanding human-testing checklist

Development-complete is not the same claim as production-authenticated.
The following remain genuinely outstanding, deferred per the project's
standing rule, not waived by anything in this document:

- [ ] **Human entertainment testing** -- is the game actually fun across
  repeated real sessions, for real players, at the table?
- [ ] **Learning-effectiveness testing** -- do real players actually
  retain and recall the real-world lessons attached to searches, ideas,
  and events, beyond the content being independently verified accurate?
- [ ] **Physical-device accessibility verification** -- real on-device
  VoiceOver pass on iPad Safari; real dyslexic-reader feedback on the
  Large Text scale and the read-aloud voice; real thumb/touch-target
  testing on a physical iPad (the 44x44 CSS-pixel measurement is the
  correct proxy, not a substitute for a real hand).
- [ ] **Real multi-hour session stability** -- this session's own
  automated tests run single games end-to-end repeatedly; a real
  multi-hour, multi-game sitting on a single physical device (battery,
  thermal throttling, Safari memory behavior over time) has not been
  observed.
- [ ] **Real specialist-vs-specialist balance read** -- the simulated
  attempt this round was inconclusive (see section 2); a genuine read
  needs either real human play data across many sessions, or dedicated
  future tooling explicitly authorized as its own round, not assumed
  as part of this closeout.

## 4. Source, test, and merge record

- This round's work: branch to be opened as a PR against `main`, link
  provided in the chat message accompanying this scorecard.
- Prior rounds (all merged, each with its own PR and merge link already
  sent and confirmed): Stage A/B (NPC behavior, resource
  interdependency), Stage C (location challenges, alternate finales),
  Stage D (achievements, progression), Stage E (educational audit,
  `SURVIVAL_EDUCATIONAL_LEDGER.md`), Stage F (accessibility audit,
  `SURVIVAL_ACCESSIBILITY_LEDGER.md`), Stage G (expanded regression
  testing, `tests/survival/run-all.js`).
- Full regression suite (22 files, via `tests/survival/run-all.js`):
  actual results in the accompanying chat message, from a run against
  this exact closeout commit -- not a prior round's result reused.

## 5. Feature-freeze statement

Per explicit owner direction this round: feature development is frozen
as of this closeout. No further Survival stage, mechanic, location,
specialist, or architectural change should be made without the owner's
own explicit, in-the-moment direction for that specific change -- this
scorecard is not standing authorization for anything beyond what it
documents as already done.
