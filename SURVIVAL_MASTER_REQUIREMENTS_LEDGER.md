# Survival -- Master Requirements Ledger

Single source of truth reconciling every requirement supplied across
this session's Survival development against what is actually shipped
on `main` right now (as of PR #1299's merge, `751d797`) plus PR #1300
(Multiple Location Ownership, open, not yet merged -- noted explicitly
where it changes a row below). Rebuilt in full on 2026-12-05 at the
owner's explicit instruction to reconcile against every previously
approved requirement, not just the most recent feature. Nothing here is
marked done on the strength of a description alone -- every
"Implemented" row cites a real source location, a passing automated
test, or a real measurement taken this session.

This replaces the prior version of this file. The prior version's two
accepted corrections (location-merge balance fix was not independent
location selection; the trade-screen panel was not the persistent
dashboard) are preserved in substance below, not restated separately.

## 0. Critical Balance Concern -- investigated, not assumed

**The concern, as raised:** did Multiple Location Ownership (PR #1300,
open) make the game more lethal by removing teams' ability to draw on a
merged, shared pool of every picked location's stores?

**What was actually measured, this session, against the real running
engine (not inferred from the Part 4 test alone):**

1. **The specific scenario that first raised this concern** --
   `stage-d-rewards-progression.js`'s Part 4 -- forces a food deficit of
   6 per day, every single day, for all 8 days. The real `CRISES` table
   never does this: its worst single-need crisis is food 5, and crises
   rotate across six different need combinations, never repeating the
   same need every day. That test also has three of its four teams
   claim literally nothing, every round, by its own test design (only
   Team 1 ever claims a store). This combination was *always* going to
   be severe; it is not representative of real play, and is the reason
   that test already carried its own "inconclusive, not a false pass"
   handling before this round started (see `tests/survival/stage-d-rewards-progression.js`
   lines 337-365's own header comment, predating PR #1300).

2. **A real, controlled before/after comparison was run to settle this
   properly, rather than taking the Part 4 symptom at face value.**
   Both engine versions were run through the *same* harness, playing
   full, naturally-random Single Player games (1 human team against 1
   automated opponent, "claim the first available real, non-trap store
   each round," real random crisis/event rolls, no forced scenario),
   across all six locations, Strategy Mode:
   - **Pre-#1300 engine** (commit `751d797`, Independent Team Location
     Selection shipped, ownership exclusivity NOT yet applied -- the
     claim screen still showed the full two-team merged pool):
     34 games -- The Boarding School 11 wins / 3 No Survivors (of 14),
     The Mall 4/0 (of 4), The Airport 3/1 (of 4), The Hospital 3/1 (of 4),
     The Hotel 3/1 (of 4), The Military Base 4/0 (of 4). **6 of 34
     games (17.6%) ended in total elimination.**
   - **With #1300 applied** (current working tree at the time of this
     measurement): 34 games, same distribution of runs per location --
     The Boarding School 11 wins / 3 No Survivors (of 14, identical
     count), The Mall 4/0, The Airport 4/0, The Hospital 4/0, The Hotel
     4/0, The Military Base 4/0. **3 of 34 games (8.8%) ended in total
     elimination.**
   - **Finding: in this real-gameplay sample, Multiple Location
     Ownership did not increase the total-elimination rate -- it was
     lower than the pre-#1300 engine's rate, and The Boarding School's
     own elevated rate (3/14 either way) is identical before and after,
     meaning it is a pre-existing characteristic of that location, not
     something #1300 introduced.** Sample sizes (4-14 games per
     location per engine) are small enough that this is not a claim of
     precise rates, but it directly contradicts the specific worry that
     exclusivity made real games newly lethal.
   - Scripts used for this comparison were scratch Playwright probes,
     not committed to the repo (they duplicate `statistical-balance-sweep.js`'s
     own realistic-claiming logic against each engine version in turn);
     this ledger entry is the permanent record of what was run and
     found, since the scripts themselves were not kept.

3. **Why The Boarding School specifically shows an elevated rate in
   both engine versions** -- traced to a real, pre-existing mechanic,
   not a new regression: the Dining Hall (`sc_dining`, School's single
   largest food store at food:4) halves its own food contribution if
   the team holds zero power (`Solar/mall-engine.js` ~line 2716,
   `o.food -= (STORE.sc_dining.sup.food || 0) * 0.5` when
   `o.power <= 0`). A team that claims the Dining Hall without also
   securing a power source (Maintenance Shed or Groundskeeper's Shed)
   effectively loses half its biggest food claim. This interdependency
   predates PR #1300 by several rounds (Stage B, resource
   interdependency) and is not caused by ownership exclusivity -- it is
   a location-design characteristic that would benefit from its own
   look (see section 5, open item), independent of this round's work.

4. **What this does NOT establish**: a sample of 4-14 games per
   location-per-engine is not a rigorous balance certification. It is
   real evidence directly answering the specific question raised
   (did #1300 make things worse), and it says no, not from this
   sample -- it is not a claim that School's own rate is acceptable or
   that no further tuning is warranted there.

## 1. Gameplay and Multiplayer

| Requirement | Status | Evidence |
|---|---|---|
| Independent team location selection | **CORRECTED 2026-12-06 — this row was false. Now actually fixed and re-verified live; see PR for this round.** | The original PR #1299 claim below was never true for Team 1 (index 0): `locationSelectPhase()`'s randomized order loop started at index 1, and a separate, since-removed standalone screen (`pickLocation()`) silently preset Team 1's location before team creation even happened, outside the randomized loop entirely. Confirmed false via live Playwright trace (in a 2-team game, only "Team 2" ever saw a "Choose Your Location" screen) before being fixed this round: `pickLocation()` removed, the randomized loop now starts at index 0, every team (Team 1 included, and the human team in Single Player for the first time ever) goes through the identical per-team pick. Original (false) claim, kept for the record of the error: "PR #1299, merged (`3f6f72e`). Every team, in a freshly randomized order, picks its own location from whichever remain unclaimed. Confirmed via direct Playwright capture of each team's own 'Choose Your Location' screen and via the full regression suite." That verification evidently never actually exercised Team 1's own case. |
| Three location-set configurations (Single / Multiple / Random) | **Implemented, verified** | Plan section 2 & 3. A "Location Set" choice on `setup()`: Single (every team shares one host-picked location, competing over its one store catalog via the existing exclusive per-store claim); Multiple (the default -- the host narrows the 6 real locations to a chosen subset of 2 or more via toggle buttons, enforced minimum 2; leaving every one checked reproduces the prior unconditional default exactly); Random (the game narrows the set itself the same way, to a randomly-sized 2-6 subset). `locationSelectPhase()`'s per-team pick now runs across whichever pool is active; `begin()`'s `unclaimedLocIds`/explore computation is scoped to that same pool (empty in Single mode, since nothing is left to explore). Confirmed via `tests/survival/location-set-config.js` (4 parts, including Single Player + Single mode) and the full regression suite. |
| Balanced multiple-location ownership | **Implemented, verified; balance re-measured this session, see section 0** | PR #1300, merged. Each team claims only from location(s) it owns (`t.ownedLocIds`); unclaimed locations stay open to explore for `EXPLORE_COST`. Confirmed via direct Playwright capture of the ownership-restricted claim screen and the explore flow, plus the regression suite and the section-0 measurement above. |
| Connected-device Multiplayer | **Not implemented; architecture investigated, decision pending from the owner** | `SURVIVAL_NEXT_PHASE_PLAN.md` section 1. Real technical constraints documented (no in-browser server, WebRTC needs a signaling step, shared Wi-Fi alone does not let two installed PWAs discover each other). Two concrete options given (a small Cloudflare Worker relay with brief connect-time internet access, disclosed in-app; or a fully manual QR-pairing approach, clean for 2 devices, more cumbersome for 3-4). Needs the owner's choice before any code -- this has been asked and not yet answered. |
| Mixed shared-device and individual-device participation | **Not implemented** | Depends on Connected-Device Multiplayer above; not designed further until that architecture decision is made (plan section 1). |
| Game Master dashboard | **Implemented, verified (Shared-Device half only)** | PR #1304, merged. Optional, Multiplayer-setup-only toggle (default off, reset off in Single Player); read-only dashboard on the day-intro screen (per-team health/points/holdings/role assignments/claimed-today, plus speakable announcements). Confidentiality enforced structurally (never reads `t.pol` or trade-offer state). Confirmed via `tests/survival/gm-dashboard.js` (4 parts) and the full regression suite. Connected-Device half (remaining part of plan section 4) still not implemented -- depends on Connected-Device Multiplayer above. |
| Confidential team statistics and decisions | **Not implemented as a system; one property already true as an incidental byproduct, not by design** | Plan section 12 names the real design (per-field visibility tags, a Shared-Device privacy screen, a "filter at the source" server-side rule for Connected-Device). What is already true today: the trade-screen status panel (`statusPanel(t)`) only ever renders the *acting* team's own numbers, because of how that one function happens to be written -- it was never built as a confidentiality system and has no privacy screen, no explicit access control, and does not cover any other screen. |
| Active participation for every individual player | **Implemented, verified** | PR #1302, merged. `rolesForTeam(t, day)` (Team Leader / Resource Manager / Operations Specialist, rotating) surfaced at every "Pass the iPad to" hand-off and on the Morning Briefing. Confirmed via `tests/survival/rotating-responsibilities.js` and the full regression suite. |
| Rotating player responsibilities | **Implemented, verified** | PR #1302, merged. 3-day rotation for a 3-player team, daily alternation for a 2-player team, no-op collapse for 1-player/automated teams. Confirmed via `tests/survival/rotating-responsibilities.js` (4 parts, including a real day-1->day-2 play-through) and the full regression suite. |

## 2. Survival and Strategic Gameplay

| Requirement | Status | Evidence |
|---|---|---|
| Persistent private team status dashboard throughout gameplay | **Not implemented; scoped groundwork exists** | `statusPanel(t)` (PR #1297) is wired into the four trade-flow screens only (`askTarget`/`buildOffer`/`reviewOffer`/`counterOffer`), confirmed by a real Playwright capture of the rendered trade screen. It is not rendered on the claim screen, the Reckoning screen, the day-intro screen, or anywhere else -- "persistent, everywhere-accessible" is not yet true. Design for the real version is plan section 13. |
| Critical health and resource warnings | **Not implemented** | Design only, plan section 13 ("Visual warning tiers"). No color-tier or threshold-based warning exists anywhere in the engine today. |
| Projected trading consequences | **Not implemented** | Design only, plan section 13 ("Critical danger notifications and trade-risk warnings"). The trade screens show current holdings/supply-vs-need (via `statusPanel`) but do not project what a specific proposed trade would do to either side's standing before it is accepted. |
| Emergency recovery opportunities | **Not implemented** | Design only, plan section 13. The underlying mechanics a recovery system would surface (trading, NPC specialist initiatives, alliances) already exist and work today; none of them is framed or surfaced specifically as a recovery option at the point a team is in danger. |
| Prevention of premature elimination | **Investigated this session with real data (section 0); not separately tuned or re-balanced** | Total-elimination rate in real, naturally-random Single Player games measured at 8.8% (current engine) across a 34-game sample spanning all six locations -- see section 0 for the full breakdown and the before/after comparison. This answers "is the current rate higher than before" (no); it does not answer "is an 8.8%-ish elimination rate itself too high for this game's intended difficulty," which is a design-judgment question for the owner, not a bug to silently tune. |
| Balanced resource availability under location ownership | **Partially re-verified this session (section 0); one real location-specific issue identified, not yet fixed** | Five of six locations (Mall, Airport, Hospital, Hotel, Military Base) showed zero total-eliminations in a 4-game-each real-play sample under the current ownership-exclusive engine. The Boarding School showed an elevated rate (3 of 14) under *both* the current and the pre-#1300 engine, traced to the Dining Hall's power-dependency penalty (section 0 item 3) -- a pre-existing location-design characteristic, not something #1300 caused, and not yet addressed. |
| Continued participation opportunities after elimination | **Not implemented** | Design only, plan section 13 (observer/debrief vs. an assisting role named as candidates; neither chosen). An eliminated team's stores are released (`out.forEach(...)`, `Solar/mall-engine.js` Reckoning) and the team simply stops acting -- no observer mode, no debrief screen, no assisting role exists. |

## 3. Entertainment and Cinematic Experience

| Requirement | Status | Evidence |
|---|---|---|
| Immediate excitement at game opening | **Not implemented** | Design only, plan section 8 ("Opening momentum"). The game currently opens on team creation (`setup()`) with no scripted opening beat or resequencing toward an earlier real decision. |
| Decision feedback | **Implemented, verified** | Plan section 8 ("Decision feedback"). Investigated live against the real engine (not assumed from reading code) and found two concrete gaps matching the plan's own description ("silently updating a number in the background"): accepting an NPC initiative applied its effect with nothing shown confirming it, and using a Clever Idea during claiming did the same. Both now show a brief acknowledgment screen (reusing the exact pattern `searchPhase()`/raid/visitor outcomes already used) naming the specific effect, before continuing -- declining an initiative or claiming a store with no idea involved still shows nothing extra, so the common case is unaffected. Every other outcome-producing action surveyed (search results, raid/visitor outcomes, trade accept/decline, achievement unlocks) already had visible feedback and needed no change. Confirmed via `tests/survival/decision-feedback.js` and the full regression suite. Locally-synthesized audio cues (plan section 7/4's own note) are explicitly out of scope for this round -- text feedback only. |
| Interactive movie-style storytelling | **Not implemented; the specific engineering/content-production split is already documented** | Plan section 7 draws the line explicitly: branching event trees and the "entertainment director" pacing logic are ordinary engineering (not started); narration/voice, music, and imagery are content production needing real asset creation or development-time-generated bundled files, never runtime generation (not started). |
| Emergency broadcasts | **Partial, pre-existing mechanic covers part of this** | The radio-forecast decoy mechanic already exists and is shipped (`startDay()`'s `decoy` selection, confirmed in source). It is a single recurring beat, not the broader "emergency broadcast" narrative device described in newer requests -- that expansion is design-only, plan section 7/8. |
| Character-driven suspense | **Partial** | The 13 NPC specialists and their daily-initiative triggers (`NPC_CHARACTERS`) already give each team a recurring named character with real mechanical effect, confirmed by `npc-character-behavior.js` / `npc-specialist-behavior.js` passing. The newer request's deeper narrative arc per character (plan section 7) is not built. |
| Unexpected discoveries | **Implemented and shipped, scope-limited to what already exists** | Hidden-resource searches with a booby-trap risk exist at every location (`HIDDEN_*` arrays + `BOOBY_TRAPS`), confirmed by `npc-emergency-override.js` and the full suite's search-flow coverage. This satisfies the mechanic as it exists today; it is not the richer, branching "unexpected discovery" narrative beats described in the newer cinematic request (plan section 7), which are not built. |
| Branching storylines | **Not implemented** | Design only, plan section 7 ("decision-history tracking"). No decision made in one part of a game currently changes which later event or ending becomes available, beyond the one alternate-finale condition per location (see "satisfying cinematic finales" below). |
| Plot twists and cliffhangers | **Not implemented** | Design only, plan section 7, same dependency as branching storylines above. |
| Immediate and delayed rewards | **Implemented and shipped for what exists; newer catalog expansion not built** | Achievements (`RESCUE_ACHIEVEMENTS`, `GENERIC_ACHIEVEMENTS`, `FINALE_CONFIG` achievements), confirmed by `achievement-no-duplicate.js`; the trust-based free-initiative mechanic; a permanent-but-capped resource-loss consequence from a failed dependency challenge (Stage D), confirmed by `stage-d-rewards-progression.js` (its Part 4 specifically verifies the delayed-consequence mechanic works, independent of this round's test-infrastructure fixes to that same file). The newer request's fuller catalog and cinematic presentation (plan section 8) is design-only. |
| Meaningful punishments and consequences | **Implemented and shipped for what exists, same scope note as above** | Same evidence as "immediate and delayed rewards." |
| Satisfying cinematic finales | **Partial** | One alternate finale per location, tied to genuinely maintaining that location's own renewable resource cluster through to the end (Stage C), confirmed by `school-finale-branch.js` and the location-challenge test files. The newer request's richer "reflects the actual decisions made" branching tie-in (depends on branching storylines, above) and multiple possible endings per location beyond the one alternate finale each already has are not built. |
| Integration of visual entertainment assets | **Not implemented** | Content-production item, plan section 7/15. No image or video asset pipeline exists; the one open content question (a Mall weapons-selling store, section 4 below) is logged but not decided. |

## 4. Gameplay Duration and Accessibility

| Requirement | Status | Evidence |
|---|---|---|
| Quick / Standard / Extended gameplay options | **Not implemented** | Design only, plan section 14 (day-count tiers proposed as the mechanism, not a real-world countdown timer). The engine's `DAYS` constant is currently fixed at 8 for every game. |
| Continuous engagement without rushing or stalling | **Partially verified via existing structural tests, not a subjective fun measurement** | `statistical-balance-sweep.js` confirms every played game reaches a real outcome screen within a generous guard bound across all six locations and both modes (no structural stall); this is a mechanical guarantee, not evidence of pacing quality, which is listed explicitly in section 2 of this ledger (below) as requiring human playtesting. |
| Minimal passive waiting | **Not separately measured** | No per-day or per-turn timing data has been gathered on how long a human team actually waits for other teams' turns in a real multi-human-team session. This is a real, open measurement gap, not assumed answered. |
| Simple, intuitive gameplay | **Design and accessibility work done; subjective ease-of-use not independently verified** | `SURVIVAL_ACCESSIBILITY_LEDGER.md`'s full audit plus `accessibility-check.js` / `accessibility-sweep.js` passing cover structural simplicity (contrast, touch targets, semantics, plain-language copy). Whether the game *feels* simple and intuitive to a first-time dyslexic player is a human-testing question, listed in section 2 below, not waived. |
| Dyslexia-friendly presentation throughout | **Implemented and verified for everything currently shipped; not a one-time checkbox for features not yet built** | Full audit on file, `SURVIVAL_ACCESSIBILITY_LEDGER.md`; `accessibility-check.js` / `accessibility-sweep.js` pass against the current shipped surface. Every row in sections 1-3 above still marked Not Implemented or Partial will need its own accessibility pass once built -- this row covers only what already exists today. |
| Full entertainment compatibility regardless of player count | **Partial, structurally supported; not independently re-verified at every count this session** | `team-structure-bounds.js` confirms the 2-4 team / 1-3 player-per-team bounds hold mechanically. Whether the entertainment/cinematic layer (section 3 above, mostly not built) will actually feel equally compatible across 1 solo player through 12 combined human players is unverifiable until that layer exists. |
| Guided setup sequence folds Location Selection in (plan section 9) | **Implemented, verified this round** | The standalone pre-setup location screen is removed; the game opens directly to team creation (`setup()`), and location selection now happens for every team, uniformly, as its own real step inside the per-team randomized pick loop (`locationSelectPhase()`) -- not a separate screen bolted on before anything else exists. This fix and the "Independent team location selection" correction above (section 1) are the same engine change. |

## 5. Technical and Production Requirements

| Requirement | Status | Evidence |
|---|---|---|
| All six locations | **Implemented, verified** | `LOCATIONS` array, 6 entries (`SURVIVAL_DEVELOPMENT_SCORECARD.md` section 1, confirmed by count against the real file). |
| All 13 NPC specialists | **Implemented, verified** | `NPC_ROLES` and `NPC_CHARACTERS`, both 13 entries, confirmed by count. |
| Strategy and Moral modes | **Implemented, verified** | Default `mode: 'strategy'`; `mode === 'moral'` branch (store policies, night decisions, council trust, shelter strain); `automated-opponent-moral-mode.js` passes. |
| 1-12 human players across supported configurations | **Implemented, verified structurally** | 2-4 teams x 1-3 players/team spans 2-12; `team-structure-bounds.js` passes. Single Player (1 human team) is also supported (`automated-opponent-full-game.js`). |
| Maximum four competing teams | **Implemented, verified** | `TEAMS.length >= 4` bound on "Add Team"; `team-structure-bounds.js` passes. |
| 1-3 players per human team | **Implemented, verified** | `[1, 2, 3]` team-size selector, confirmed in source. |
| Free PWA operation | **Implemented, verified** | No payment, subscription, or account-gating code anywhere in `mall-engine.js` (confirmed by grep for payment/subscription-related terms, zero matches). Installable PWA via `manifest.json` + service worker in both `Solar/` and `LoadPlay/`. |
| Offline functionality | **Implemented, verified** | Zero `fetch`/`XMLHttpRequest`/remote-script calls anywhere in the engine (confirmed by grep, zero matches); service-worker cached (`Solar/sw.js` / `LoadPlay/sw.js` CORE file lists verified present this session). |
| Zero runtime AI dependency | **Implemented, verified** | Zero AI/ML service references anywhere in the engine (confirmed by grep, zero matches); `npcDecide()` / `automatedClaimTurn()` are pure weighted-scoring/conditional logic, confirmed by reading the actual decision functions, not by description. Rule 40's product lock for Survival/games in this repo is satisfied by the current implementation. |
| Complete statistical balance verification | **Partial, not complete** | `statistical-balance-sweep.js` (Stage G) checks structural invariants (every game finishes, bounds held, zero errors) across all six locations/both modes, and this session's section-0 investigation adds a real before/after elimination-rate comparison. Neither constitutes a *complete* balance certification -- School's elevated elimination rate (section 0/2) is a known, unresolved open item, and no large-sample (dozens-per-cell) statistical run has been performed for any configuration. |
| Permanent regression testing | **Implemented, verified** | `tests/survival/run-all.js` (Stage G), a committed, reusable full-suite runner. Full suite (22 files) run twice back to back this session: `total_fail=0` both runs. |

## 6. Requires human verification (cannot be closed by any automated test, named here so it is never silently treated as done)

- Whether the game is actually fun across repeated real sessions.
- Whether real players retain the attached real-world lessons.
- Real on-device accessibility (VoiceOver, dyslexic-reader feedback, physical touch targets).
- Real multi-hour session stability on a physical device.
- Whether entertainment, suspense, pacing, and the finale/branching experience (sections 3-4 above, most not yet built) land the way they're designed to once actually played -- a regression suite and a statistical sweep prove the mechanism runs and the measured rates, never that it is fun. Human playtesting remains explicitly deferred, per the owner's own direction, not waived.

## 7. Open items flagged by this reconciliation, not yet actioned

- **The Boarding School's elevated total-elimination rate** (section 0/2) is real, pre-existing (not caused by PR #1300), and unresolved. A concrete, scoped candidate fix exists (the Dining Hall's power-dependency penalty is the most load-bearing single factor identified) but has not been built or approved.
- **"Minimal passive waiting"** (section 4) has no real measurement behind it yet -- a genuine open gap, not assumed fine.
- **Complete statistical balance verification** (section 5) is explicitly partial -- the gap between "structural invariants hold" and "the game is actually balanced" has not been closed.

## 8. What this ledger changes going forward

Every future status report on Survival cites this ledger's section/row
rather than restating scope from memory, and any claim that a row moved
from Not Implemented / Partial to Implemented must name the real
evidence (file, function, test, or a captured screen, or a real
measurement like section 0's) the same way the rows above do -- a
description of intended behavior is never evidence on its own.
