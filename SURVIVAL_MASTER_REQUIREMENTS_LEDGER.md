# Survival -- Master Requirements Ledger

Single source of truth reconciling every requirement supplied across this
session's Survival development against what is actually shipped on
`main` right now (as of PR #1297, merge commit `80b9b18`). Built from
this conversation's own record -- nothing here was re-requested from the
owner. Every "Implemented" row cites a real source location or test;
nothing is marked done on the strength of a description alone.

**Two corrections accepted as stated, not contested:**
- The location-merge balance fix (PR #1297) is **not** the same thing as
  independent team location selection. It makes the existing auto-merge
  proportionally fairer; it does not give every team its own pick. Row 7
  below reflects this precisely.
- The Team Status Panel (PR #1297) is scoped to the four trade-flow
  screens only. It is **not** the persistent, everywhere-accessible
  dashboard the later requests describe. Row 4/5/6 below reflect this.

## 1. Status table

| # | Requirement | Status | Evidence |
|---|---|---|---|
| 1 | Mall and Military Base expansion | **Implemented, verified** | `Solar/mall-engine.js` `STORES_MALL`: 23 real stores + 4 traps (was 19+4 before PR #1297's 4 additions: Furniture Store, Appliance Store, Pet Supply Store, Department Store). `STORES_MILITARY`: 21 real + 3 traps (was 17+3 before PR #1297's 4 additions: Military Exchange, Furniture and Household Department, Hardware and Equipment Department, Veterinary Clinic). Zero duplicate ids across 228 scanned. Merged `80b9b18`. |
| 2 | Statistical game balancing | **Partial** | One real imbalance found and fixed by measurement (Hotel's medicine concentration, `SURVIVAL_DEVELOPMENT_SCORECARD.md` section 2). Specialist-score head-to-head simulation: run, confounded, disclosed as inconclusive, not re-attempted. Victory-margin distribution: never simulated, named as a scope gap. Location fairness: measured across multiple runs, not a large sample. |
| 3 | Trading statistics on trade screens | **Implemented, verified, scope-limited** | `statusPanel(t)` in `Solar/mall-engine.js`, wired into `askTarget`/`buildOffer`/`reviewOffer`/`counterOffer`. Confirmed via a real Playwright capture of the rendered `Propose a Trade` screen showing health/points/holdings/supply-vs-need. Scope: these four screens only -- see row 4. |
| 4 | Persistent private survival dashboard (everywhere, not just trading) | **Not implemented** | Design only, `SURVIVAL_NEXT_PHASE_PLAN.md` section 13. The trade-screen panel (row 3) is the one piece of groundwork toward it (the same render function is reusable), not the dashboard itself. |
| 5 | Critical health/shortage color-tier warnings | **Not implemented** | Design only, plan section 13 ("Visual warning tiers"). |
| 6 | Emergency recovery opportunities (endangered-team options) | **Not implemented** | Design only, plan section 13. The underlying mechanics it would reuse (trading, NPC initiatives, alliances) already exist and work; surfacing them specifically as recovery options at the point of danger is not built. |
| 7 | Independent team location selection (every team picks, not just the first) | **Not implemented** | What shipped in PR #1297 is a different, narrower fix: the existing *automatic* merge-partner draw now gives the chosen location a guaranteed fair share of the offered stores instead of being diluted by a larger catalog. It does not let team 2, 3, or 4 make their own pick -- the first click still silently determines the base location, and the second (merge) location is still chosen by the engine, not a team. Design for the real fix is in plan section 2. |
| 8 | Multiple-location ownership (teams hold 2+ distinct locations) | **Not implemented** | Design only, plan section 3. Requires the harder per-team (not per-game) location/store-pool data model the plan names explicitly. |
| 9 | Connected-device Multiplayer | **Not implemented; architecture already investigated, decision pending** | Plan section 1 gives the real technical findings (browsers can't run servers, WebRTC needs a signaling step, a shared Wi-Fi network alone does not let two installed PWAs find each other) and a recommendation (a small Cloudflare Worker relay, brief real internet access needed at connect time, vs. a fully manual QR-pairing alternative with a practical two-device limit). Needs the owner's choice between those two before any code. |
| 10 | Mixed shared-device / individual-device participation | **Not implemented** | Depends on row 9; not designed further until that architecture is chosen. |
| 11 | Game Master dashboard | **Not implemented** | Design only, plan section 4 (monitoring fields, controls, confidentiality rule, audio-announcement note). |
| 12 | Confidential team statistics and decisions | **Not implemented as a system; one property already true as a side effect** | Plan section 12 names the design (per-field visibility tags, Shared-Device privacy screen, "filter at the source" rule for Connected-Device). Already true today, incidentally: the trade-screen status panel (row 3) only ever shows the *acting* team's own numbers -- it was never built to expose an opponent's -- but that is a byproduct of how one function was written, not a confidentiality system. |
| 13 | Individual player participation (no passive teammates) | **Not implemented** | Design only, plan section 6. |
| 14 | Rotating player responsibilities (Team Leader / Resource Manager / Operations Specialist) | **Not implemented** | Design only, plan section 6. |
| 15 | Cinematic interactive storytelling | **Not implemented; real asset-production dependency flagged** | Design only, plan section 7, which draws its own explicit line: branching event trees and the "entertainment director" pacing logic are ordinary engineering; narration/voice, music, and imagery are content production needing either real asset creation or AI-generated bundled files produced once at development time, never at runtime. Neither has started. |
| 16 | Immediate suspense and discoveries throughout each day | **Partial** | The shipped game already has real discovery/suspense moments (hidden-resource searches with a booby-trap risk, the radio-forecast decoy, random raid/visitor events) -- these are not nothing. What's missing is the newer request's specific asks: excitement inside the first 30-60 seconds, and a steady drip of smaller moments rather than concentrating payoff at day-end reckoning. Design only, plan section 8. |
| 17 | Dynamic rewards and punishments | **Partial** | Shipped and working: achievements (`RESCUE_ACHIEVEMENTS`, `GENERIC_ACHIEVEMENTS`, `FINALE_CONFIG` achievements, confirmed by `achievement-no-duplicate.js`), the trust-based free-initiative mechanic, and a permanent-but-capped resource-loss consequence from a failed dependency challenge (Stage D, confirmed by `stage-d-rewards-progression.js`). Not built: the newer request's fuller catalog (more reward/punishment variety, explicit "this recovers a shortage" trade-risk framing) and its cinematic presentation. Design only for the gap, plan section 8. |
| 18 | Branching storylines and plot twists tied to earlier decisions | **Not implemented** | Design only, plan section 7 ("decision-history tracking"). |
| 19 | Quick / Standard / Extended session-length options | **Not implemented** | Design only, plan section 14 (day-count tiers proposed as the mechanism, not a real-world countdown timer). |
| 20 | Gameplay pacing / premature-elimination correction | **Requires investigation, not yet performed** | No measurement has actually been run to check whether current consumption, damage, starting resources, or crisis frequency cause unfairly early elimination -- this is a real, specific, unanswered question, not something I can mark Partial or Not-Implemented without data. Needs its own dedicated balance pass before any tuning change, not assumed from the playtesting reports alone. |
| 21 | Continued participation for eliminated players | **Not implemented** | Design only, plan section 13 (observer/debrief vs. assisting-role candidates named, neither chosen). |
| 22 | Dyslexia-friendly accessibility, complete | **Implemented and verified for everything currently shipped; not a one-time checkbox for what isn't built yet** | Full audit on file, `SURVIVAL_ACCESSIBILITY_LEDGER.md`; `accessibility-check.js` / `accessibility-sweep.js` pass. Every row above still marked Not Implemented or Partial will need its own accessibility pass once built -- this row covers the current shipped surface only, not features 4-21. |
| 23 | Satisfying cinematic finales reflecting actual decisions | **Partial** | Shipped and working: one alternate finale per location tied to genuinely maintaining that location's own renewable resource to the end (Stage C, confirmed by `school-finale-branch.js` and the location-challenge test files). Not built: the newer request's richer "reflects the actual decisions made" branching/plot-twist tie-in (depends on row 18) and multiple possible endings per location beyond the one alternate finale each already has. |

## 2. Requires human verification (cannot be closed by any automated test, named here so it is never silently treated as done)

- Whether the game is actually fun across repeated real sessions.
- Whether real players retain the attached real-world lessons.
- Real on-device accessibility (VoiceOver, dyslexic-reader feedback, physical touch targets).
- Real multi-hour session stability on a physical device.
- Whether entertainment, suspense, and pacing (rows 15-19, 23) land the way they're designed to once actually played, however carefully each one is engineered -- a regression suite proves the mechanism runs, never that it is fun. This is the point the owner's own correction makes explicitly, and it's accepted as stated.

## 3. What this ledger changes going forward

Every future status report on Survival cites this ledger's row numbers
rather than restating scope from memory, and any claim that a row moved
from Not Implemented / Partial to Implemented must name the real
evidence (file, function, test, or a captured screen) the same way the
rows above do -- a description of intended behavior is not evidence.
