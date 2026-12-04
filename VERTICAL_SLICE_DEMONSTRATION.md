# Survival — Boarding School Vertical Slice: What It Actually Demonstrates

Stage 7 completion note, per Section 21 of the design doc. Factual only —
this is not a pitch for the feature, it is a record of what the single
continuous integration test (`tests/survival/vertical-slice-integration.js`)
actually proves, run against current `main`, and what it does not.

## What is proven, every time the test passes

One continuous School game, Moral Mode, four teams (one human, three
automated), run start to finish:

1. **The Farmer's renewable-food mechanic fires through its own NPC
   initiative, not a workaround.** The human-controlled team claims the
   farm cluster (Farm Stand/Grain Silo) and never buys the "Harvest the
   surrounding farmland" idea directly. The idea only gets marked used when
   the Farmer NPC's own initiative screen is offered and accepted. The
   test asserts the Farmer's lesson text appears in the end-of-game record,
   which only happens if that initiative was actually accepted — not
   inferred from game state, read from the one place this fact is ever
   surfaced to a player.
2. **The automated opponents compete for stores in the same game.** All
   three automated teams are confirmed present (dealt a crew specialist,
   flagged `(automated)` on the crew screen) and the game runs to
   completion with them acting on their own claim/search/bargain/event/
   policy/night-decision logic — no human click on any of their turns.
3. **An interconnected consequence, not just a flag.** The test reads a
   real reckoning screen, after the Farmer's initiative was accepted, and
   confirms the farm cluster's capped daily production (Stage 1) is
   reflected in that team's actual food-supply number for a food-relevant
   crisis — the number a human player would see affecting whether they
   take damage that day.
4. **All four NPC specialists (Doctor, Engineer, Farmer, Psychologist) are
   assigned, one per team, in this one game**, via a test-only
   `forcedCrewPicks` override that has no effect on normal play (every real
   game still shuffles specialists at random).

## What is not guaranteed, and why

The test also reports, without failing, which of the Engineer's, Doctor's,
and Psychologist's automated initiatives fired and were accepted during
that specific run. Across the runs checked while building this note, the
Doctor and Psychologist fired in most runs; the Engineer did not fire in
any of them. This is expected, not a bug:

- Those three roles are held by **automated** teams in this configuration.
  Automated teams act on their own cautious, need-driven decision logic
  (`npcDecide`), not scripted test clicks — the test cannot force a
  specific automated team to claim a specific store (Engineer's trigger
  needs Dining Hall claimed with no power source) or to take a specific
  amount of reckoning damage (Doctor's trigger) or to lose council trust
  in a specific pattern (Psychologist's moral trigger).
- Only the human-held role (the Farmer, in this configuration) can be
  forced deterministically, because the test drives that team's choices
  directly.
- This is a structural property of Single Player's "1 human, N automated"
  design, not something the test works around or a limitation hidden from
  this record.

A fix completed as part of this same corrective extension — automated
teams previously never checked for an NPC initiative at all, so none of
Doctor/Engineer/Psychologist could ever fire for an automated team,
regardless of how long a game ran. That gap is closed (`automatedNpcInitiative()`
in `mall-engine.js`, wired into `claimPhase`'s automated branch, using the
same accept-if-affordable rule the rest of the automated opponent already
follows); what remains unresolved is only the *scheduling* — which day, if
any, a given automated team's trigger condition happens to be true.

## What this does not claim

- It does not claim all four NPCs fire in every run, or in any specific
  run chosen in advance.
- It does not claim this demonstrates "fairness" or "balance" across team
  configurations in any statistical sense — `team-structure-bounds.js`
  checks structural correctness (no stalls, no crashes) across every
  supported team/opponent count, not game-design balance, which is not
  something an automated test can honestly assert.
- It does not claim the Engineer's automated initiative has been observed
  firing in any completed run so far. The code path exists, is covered by
  `node --check` and the broader regression suite's absence of crashes,
  and is structurally identical to the Doctor's and Psychologist's paths
  that have fired — but it has not itself been directly observed firing
  for an automated team as of this note.
