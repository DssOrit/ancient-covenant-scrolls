# Survival — Stage 8: Authentication Scoring Addendum

Scores the completed Boarding School vertical slice (Stages 1-7, current
`main`) against the categories of the Master Game Authentication Protocol
that can actually be evaluated from this environment — no human
participants, no physical iPad. Every category that protocol requires
human participants for is listed as **UNVERIFIED** below, not scored, per
that protocol's own rule against redistributing unverified points onto
categories that can be measured. Nothing here substitutes a code-level
result for a human judgment it cannot answer.

Evidence base: the full `tests/survival/` suite (14 files, 0 new tests
written for this stage, per Section 21's own instruction), re-run in full
against `main` at commit `62be8a7` immediately before writing this
addendum. Every file exited 0. Where a specific sub-check reported
"inconclusive" (a documented, accepted outcome for a few probabilistic
checks — see each test's own comments), that is noted plainly below, not
smoothed into a pass.

## Scored categories (code-level, tool-call-backed)

### Functional gameplay integrity — 5/5

The core day loop (location pick -> crew/dependents -> claim -> search ->
trade -> events -> reckoning) and every mechanic layered onto it run
without stalling or crashing, confirmed by direct tool-call evidence, not
inference from the source:

- `core-loop-smoke.js`, `def001-regression.js` — the base loop and the
  stale-handler double-click defect's regression test both pass.
- `resource-prereq-check.js` — the farm cluster's prerequisite and daily
  cap (Stage 1) hold in direct play.
- `school-challenge-eligibility.js`, `school-finale-branch.js` — the
  School's challenge pool and branching finale (Stage 5) fire correctly
  and, critically, do NOT fire when their prerequisite is absent (the
  safeguard the plan named explicitly).
- `save-resume-integrity.js` — a real page reload mid-game resumes at the
  same day with matching resources; a corrupted or version-mismatched
  save falls back to a new game rather than crashing; a team cannot claim
  twice after a mid-day resume.
- `team-structure-bounds.js` — all 16 supported team-count/mode/opponent-
  count combinations (Multiplayer 2-4 teams, Single Player 1-3 automated
  opponents, both modes) reach day 1 without stalling.

### Automated opponent competence — 4/5, with an explicit caveat

Confirmed: the automated opponent makes real, weighted decisions through
`npcDecide` (not a scripted or random stand-in), never stalls on any
screen across claim/search/bargain/event/policy/night-decision phases in
either mode, and competes for the same stores a human team would:

- `automated-opponent-full-game.js`, `automated-opponent-moral-mode.js` —
  zero clicks on the automated team's own turns, in both modes, full
  games, no stalls.
- `npc-decision-determinism.js`, `npc-emergency-override.js` — the
  decision engine itself is deterministic and correctly prioritizes
  emergencies over ordinary scoring.
- `vertical-slice-integration.js` — three automated opponents competed
  for stores alongside a human team in one continuous four-team game.

**Not scored higher, because:** "competence" here means the automated
opponent follows real rules and never breaks, not that it has been
measured against any skill or win-rate bar. The design doc's own planned
statistical-balance pass (hundreds of automated games per location/
specialist combination, reporting actual win rates) was never reached in
this environment. No claim is made about how well the automated opponent
plays relative to a human or to another configuration.

### NPC character development — 4/5, with an explicit caveat

Confirmed: of the 13 crew specialists, 4 (Doctor, Engineer, Farmer,
Psychologist) have a full NPC_CHARACTERS record — trigger, urgency,
dialogue, accept/decline consequence, memory, and relationship tracking —
and this now works for an automated team exactly as it does for a human
team (`automatedNpcInitiative()`, added this stage after the vertical-
slice test surfaced that automated teams could never receive one before):

- `npc-character-behavior.js` — the Engineer's and Farmer's triggers fire
  correctly for a human team and apply their stated consequence.
- `vertical-slice-integration.js` — across repeated runs, the Farmer's
  initiative (forced, human-held) and the Doctor's and Psychologist's
  initiatives (automated-held, not forced) were all observed firing and
  being accepted in the same continuous game.

**Not scored higher, because:** the Engineer's automated-held initiative
was not observed firing in any run checked while building
`VERTICAL_SLICE_DEMONSTRATION.md` — the code path exists and is
structurally identical to the two that did fire, but has not itself been
directly confirmed. More materially: only 4 of 13 specialists have any
NPC behavior at all. The other 9 (Nurse, Chef, Pilot, Builder, Officer,
Soldier, Teacher, Lawyer, Vet) are flat daily bonuses with no character,
dialogue, or initiative. "All 13 specialists must eventually possess
meaningful NPC behavior" was named explicitly as a future goal when the
team-structure correction was authorized, not as something delivered in
this slice.

### Technical reliability — 5/5

- All 14 files in `tests/survival/` exit 0 against current `main`.
- `node --check` passes clean on `Solar/mall-engine.js`,
  `LoadPlay/mall-engine.js`, `Solar/sw.js`, `LoadPlay/sw.js`.
- `diff -q Solar/mall-engine.js LoadPlay/mall-engine.js` confirms the two
  copies remain byte-identical, as they must (Rule 7's own standing
  requirement, carried through every stage of this slice).
- `def001-regression.js` specifically confirms the render-generation
  guard (the mechanism every other screen transition in this engine
  depends on) still holds under a same-tick double click.

### Accessibility — 3/5, partial, as far as code-level checks reach

- `accessibility-check.js` confirms location cards carry `role="button"`,
  `tabindex="0"`, and respond to keyboard activation (Enter/Space) with
  the same render-generation guard a mouse click gets.

**Not scored higher, because:** this is one check on one element type
(location cards), not a sweep of every interactive element the engine
renders (store cards, claim buttons, selects, trade/bet controls). No
WCAG contrast measurement, no touch-target sizing check, and no
screen-reader testing has been done at any point in this build — this
was already named as a known, unclosed gap before this slice began, and
remains one.

## Explicitly UNVERIFIED (not scored, per the protocol's own rule)

These categories require human participants this environment does not
have — no playtesters, no physical iPad, no multi-session player
population. Assigning any number to them from code-level evidence alone
would be exactly the redistribution the protocol prohibits, so none is
assigned:

- **Entertainment / fun factor** — whether the game is actually enjoyable
  to play is a human judgment a passing test cannot stand in for.
- **Learning effectiveness** — whether players actually absorb and retain
  the survival/negotiation lessons the game is built to teach cannot be
  measured by an automated script clicking through screens.
- **Replayability, for the most part** — mechanical variety (randomized
  events, specialist/dependent assignment, store pool, crisis sequence)
  is confirmed present by the tests above, but whether that variety
  produces a game people actually want to play again is a human question,
  not a code one.
- **Human playtesting generally** — the explicit, named remaining gap.
  Nothing in this slice, however thoroughly tested at the code level,
  substitutes for a real person playing it.

## Summary

Five categories scored from direct tool-call evidence (3 x 5/5, 2 x 4/5
with caveat, 1 x 3/5 partial); three categories left explicitly
unverified, with human playtesting named as the specific, outstanding
approval condition the design doc has called for since before this slice
began. No score above substitutes for that gap, and none is intended to.
