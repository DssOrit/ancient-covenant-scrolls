# Survival -- Educational Accuracy, Authenticity & Safety Audit (Stage E)

Audit date: 2026-12-04. Scope: every educational statement in the shared
Survival engine (`Solar/mall-engine.js` / `LoadPlay/mall-engine.js`, kept
byte-identical) across all six locations -- Boarding School, Mall, Airport,
Hospital, Hotel, Military Base -- including original content and every
lesson added in Stages A-D (NPC specialist behavior, resource
interdependency, location-specific challenges, achievements/finales).

Rows merge a challenge's "good branch" and "bad branch" into one entry
where (as is almost always the case in this engine) they carry the
identical `lesson:` text -- the two branches differ only in game outcome
(a bonus vs. a health/resource loss), not in the educational claim itself.
Line numbers below are from `Solar/mall-engine.js` as of this audit;
`LoadPlay/mall-engine.js` is byte-identical.

Legend for **Verification status**:
- **Fact-verified** -- an external, checkable real-world claim, checked
  against a named authoritative source below.
- **Logic-verified** -- an internal game-design or strategic-reasoning
  statement (sound cause-and-effect within the game's own fiction, or
  general tactical/organizational common sense), not an external factual
  claim. No citation is invented for these, per the standing rule against
  fabricating sources -- they are verified for internal logical
  consistency instead, which is what Stage E's "logical cause-and-effect
  relationships" item calls for them specifically.
- **Game-state description** -- describes what happened in that specific
  game (an achievement or finale tag), not a real-world claim at all.

---

## 1. Completion totals

| Metric | Count |
|---|---|
| Total educational statements identified (unique lesson/flavor texts, achievements and finales included) | 147 |
| Total reviewed and verified | 147 |
| Total corrected | 4 (8 call sites -- each corrected lesson appears in both a challenge's good and bad branch) |
| Total quarantined | 0 |
| Outstanding verification requirements | 2 items flagged below for optional future professional review (medical triage simplification; escalator-specific citation gap) -- neither is corrected because neither is inaccurate or dangerous as written, see notes |
| Solar / LoadPlay synchronization | Confirmed byte-identical (`diff -q` clean, both pass `node --check`) after this audit's edits |

Corrections applied (all four were overclaimed certainty -- "consistently,"
"measurably," "leading cause," "exists specifically because," "deter...
even without an armed presence" -- stated as a more specific or more
certain empirical finding than any source located actually supports; the
underlying teaching point in each case was sound and is preserved,
only the certainty of the wording was brought in line with what could
actually be verified):

1. School, `beyond_the_fence` (lines ~1493, ~1500) -- buddy-system lesson.
2. Mall, `mall_kitchen_looted` (lines ~1839, ~1846) -- physical-barrier lesson.
3. Mall, `mall_crowd_at_doors` (lines ~1860, ~1867) -- crowd-management lesson.
4. Hospital, `hospital_medication_mixup` (lines ~2053, ~2060) -- medication mix-up lesson.

Full before/after text for each is in section 3 (Hospital challenges) and
section 2 / Mall and School rows below, and in the PR diff.

---

## 2. Cross-location content (not tied to one of the six locations)

| ID | Trigger | Wording | Verification status | Source | Safety limitations / professional review |
|---|---|---|---|---|---|
| G-ADAPT-1..6 | `ADAPT_TIPS` (lines 39-44): which need is most urgent to claim first (water, food, medicine, warmth, power, safety) | Internal game-balance guidance ("losing power has ripple effects beyond its own need," etc.) | Logic-verified | -- | These describe *this game's own* crisis-cost curve, not a universal real-world ranking of needs -- read as in-game strategy advice, not survival doctrine. No change. |
| G-TRAP-1..4 | `BOOBY_TRAPS` (lines 48-51): rigged shelf, loose floor panel, jammed door, falling debris | General caution about unfamiliar/damaged structures | Logic-verified | -- | Generic caution, not a specific technical claim. No change. |
| G-RAID | `RAID_LESSON` (line 54): a stash nobody can defend will eventually be taken | Strategic/game-economy statement | Logic-verified | -- | No change. |
| G-VIS-1, G-VIS-2 | `VISITOR_HELP_LESSON` / `VISITOR_TURN_AWAY_LESSON` (lines 61-62): mutual aid | Social/ethical framing, not a factual claim | Logic-verified | -- | No change. |
| G-ROLE-1..13 | `NPC_ROLES` (lines 65-77): one-line description of what each of the 13 specialists mechanically does | Flavor text for a gameplay bonus (e.g. "Vet: a sense for nutrition and triage that reaches further than just animals") | Logic-verified | -- | The Vet line is a soft, hedged claim ("a sense... that reaches further," not "identical to human medicine") about partial skill transfer, consistent with disaster-medicine literature on veterinarians contributing to mass-casualty triage in a pinch. Framed as character flavor, not asserted fact. No change. |
| G-DEP-1..5 | `DEPENDENT_TYPES` (lines 81-85): one-line description of each dependent's added needs (child, elderly, pregnant, disabled, infant) | Describes *this game's own* mechanical need increase | Game-state description | -- | No change. |
| G-NPC-DOCTOR | `NPC_CHARACTERS.doctor` (line 2463): "worth more as an early warning than as a last resort" | Strategic reasoning (early intervention vs. crisis response) | Logic-verified | -- | No change. |
| G-NPC-ENGINEER | `NPC_CHARACTERS.engineer` (line 2472): power loss has ripple effects, refrigeration goes first | Infrastructure-interdependency reasoning | Logic-verified (consistent with general cascading-failure concepts in emergency management; no specific citation needed for this generality) | -- | No change. |
| G-NPC-FARMER | `NPC_CHARACTERS.farmer` (line 2483): farmland is renewable only if tended | Strategic/agricultural-economics reasoning | Logic-verified | -- | Also fact-verified at School/Airport rows below, where the same claim appears as a store-text lesson with fuller context. |
| G-NPC-PSYCH | `NPC_CHARACTERS.psychologist` (line 2507): unaddressed strain compounds | Strategic/organizational reasoning | Logic-verified | -- | No change. |
| G-NPC-NURSE | `NPC_CHARACTERS.nurse` (line 2530): a dependent's needs require ongoing care, not a one-time fix | Strategic/caregiving reasoning | Logic-verified | -- | No change. |
| G-NPC-CHEF | `NPC_CHARACTERS.chef` (line 2539): stretching rations before a shortfall beats doing it after | Strategic reasoning | Logic-verified | -- | No change. |
| G-NPC-PILOT | `NPC_CHARACTERS.pilot` (line 2548): backup power planned ahead holds up better than improvised | Strategic reasoning | Logic-verified | -- | No change. |
| G-NPC-BUILDER | `NPC_CHARACTERS.builder` (line 2557): reinforcing before trouble is cheaper than repairing after | Strategic reasoning | Logic-verified | -- | No change. |
| G-NPC-OFFICER | `NPC_CHARACTERS.officer` (line 2566): a trained, systematic search beats a random one | Strategic reasoning | Logic-verified | -- | No change. |
| G-NPC-SOLDIER | `NPC_CHARACTERS.soldier` (line 2575): a practiced fallback plan loses less than reacting in the moment | Strategic reasoning | Logic-verified | -- | No change. |
| G-NPC-TEACHER | `NPC_CHARACTERS.teacher` (line 2584): shared supplies only help if a group is organized to use them | Strategic/organizational reasoning | Logic-verified | -- | No change. |
| G-NPC-LAWYER | `NPC_CHARACTERS.lawyer` (line 2604): a verbal understanding fails exactly when scarce; settle it ahead of time | Strategic/negotiation reasoning | Logic-verified | -- | No change. |
| G-NPC-VET | `NPC_CHARACTERS.vet` (line 2613): catching a problem at early, non-specific symptoms is itself a form of triage | Strategic/medical-adjacent reasoning | Logic-verified | -- | **Flagged for optional professional review**: this is a defensible general principle (early intervention lowers cost/severity), but mass-casualty ("START") triage specifically can deprioritize the most critical patient if survival odds are low -- a nuance this one-line flavor text does not carry. Not corrected: the line does not claim to describe formal mass-casualty triage protocol, and the general early-intervention point it does make is sound. Worth a clinician's look if this area of the game expands. |
| G-FINALE-1..6 | `FINALE_CONFIG` (lines 2258-2299): one tag + text per location describing that game's own maintained-cluster outcome | Describes this game's own simulated state | Game-state description | -- | No change. |
| G-ACH-1..7 | `RESCUE_ACHIEVEMENTS` (6) and `GENERIC_ACHIEVEMENTS` + the `six_of_six` meta-achievement (Stage D) | Describes this game's own simulated state (what the player did) | Game-state description | -- | No change. |

---

## 3. Location-specific content

Each row's "Original -> Corrected" column is blank where no correction was
needed.

### Boarding School

| ID | Section / trigger | Lesson text (as shipped, after any correction) | Status | Source | Notes |
|---|---|---|---|---|---|
| SCH-H1 | `HIDDEN_SCHOOL`, Science Lab (line 262) | Purification tablets: stated treatment time assumes clear, room-temperature water; cold/cloudy water needs longer; not every tablet kills every parasite | Fact-verified | CDC Yellow Book, "Water Disinfection for Travelers" (cdc.gov/yellow-book); CDC backcountry water-treatment guide | Confirmed: chlorine/iodine tablets do not reliably kill Cryptosporidium (chlorine dioxide does, with a longer contact time); cold and cloudy water both require longer contact time per CDC guidance. No correction needed. |
| SCH-H2 | `HIDDEN_SCHOOL`, Kitchen Pantry freezer (line 264) | A closed, unpowered freezer protects food for hours; opening it wastes the cold | Logic-verified | -- | Standard, widely-repeated food-safety heuristic; no specific numeric claim made that needs a citation. |
| SCH-H3 | `HIDDEN_SCHOOL`, Groundskeeper's Shed (line 266) | Maintenance/groundskeeping sheds are often the richest source of fuel and tools | Logic-verified | -- | General claim, appropriately hedged ("often"). |
| SCH-H4 | `HIDDEN_SCHOOL`, Shipping Port (line 268) | Sealed shipping containers can sit for weeks unchecked | Logic-verified | -- | No change. |
| SCH-I1 | `IDEAS_SCHOOL` s1, boiler (line 272) | Extend a heat source's run time by feeding it steadily, not all at once | Logic-verified | -- | No change. |
| SCH-I2 | `IDEAS_SCHOOL` s2, lab distillation (line 274) | Distillation separates water from contaminants by evaporating/recondensing; never drink or distill an unidentified lab chemical | Fact-verified | General chemistry (distillation separates by boiling point; it does not detoxify an unknown compound that co-distills or decomposes) | The "never distill an unidentified chemical" caution is the safety-critical part and is correct -- distillation does not guarantee safety for an unknown substance. No correction needed. |
| SCH-I3 | `IDEAS_SCHOOL` s3, seawater distillation (line 276) | Seawater dehydrates faster than it hydrates if drunk directly; ordinary filtering does not desalinate; only distillation does | Fact-verified | NOAA Ocean Service, "Why can't you drink seawater?" (oceanservice.noaa.gov); USGS Water Science School, same question | Confirmed: drinking seawater causes net water loss because the kidneys need more fresh water than the salt load provides; ordinary filters do not remove dissolved salt (only reverse osmosis or distillation do). No correction needed. |
| SCH-I4 | `IDEAS_SCHOOL` s4, coastal fishing (line 278) | Fishing is reliable near a coastline but takes time and the right gear | Logic-verified | -- | No change. |
| SCH-I5 | `IDEAS_SCHOOL` s5, farmland harvest (line 280) | Farmland is a renewable food source only if tended and harvested, not just claimed | Logic-verified | -- | Basic agricultural-economics common sense (standing crop yields nothing until harvested). No change. |
| SCH-C1 | `late_freeze` (lines 1430, 1437) | A farm actively harvested ahead of a freeze has slack; an unharvested field has none / is a near-total loss | Logic-verified | -- | Consistent with general crop-frost-damage knowledge (an unharvested crop exposed to a freeze is lost; a harvested reserve is not). No change. |
| SCH-C2 | `boiler_strain` (lines 1451, 1458) | Boiler/furnace ignition and circulation depend on electricity, not just fuel, so they can fail in a power outage even with fuel available | Fact-verified | General HVAC/heating-system engineering: forced-air and hydronic furnaces/boilers use electrically powered igniters, blowers, and circulator pumps | Accurate and commonly cited as a reason home heating fails in a power outage even with a full fuel tank. No correction needed. |
| SCH-C3 | `contamination_scare` (lines 1472, 1479) | A water system that loses pressure is a contamination risk, which is why real boil-water advisories exist; restoring pressure isn't the same as making water safe | Fact-verified | EPA report to Congress on boil-water advisories (summarized via epa.gov/19january2025snapshot); Minnesota Dept. of Health / DC Water boil-water-advisory guidance | Confirmed: EPA's own review found the majority of boil-water advisories are issued for main breaks, repairs, or pressure-loss events specifically because pressure loss lets contaminants in at fittings/taps. No correction needed. |
| SCH-C4 (**corrected**) | `beyond_the_fence` (lines 1493, 1500) | **Before:** "Preparedness and security guidance consistently treats an isolated, unescorted supply run as one of the highest-risk activities a shelter undertakes -- an established watch and a buddy system measurably lower that risk, they do not just feel safer." **After:** "Preparedness guidance consistently recommends a buddy system for exactly this kind of errand -- going out with at least one other person, and leaving word with someone about where you went, is a real safety practice, not just a feeling of safety." | Fact-verified (corrected) | Maine Emergency Management Agency, "The power of two"; Delaware DPH preparedness-buddy template; ASPR (HHS) blog on emergency buddies | The buddy-system recommendation itself is real and well-documented. The removed wording ("consistently treats... as one of the highest-risk activities," "measurably lower") asserted a specific empirical ranking and effect size that no source located actually makes -- that was an overclaim, now removed. The corrected line keeps the accurate, supportable claim. |

### Mall

| ID | Section / trigger | Lesson text (as shipped, after any correction) | Status | Source | Notes |
|---|---|---|---|---|---|
| MAL-H1 | `HIDDEN_MALL`, Baby/pet supplies (line 131) | Pet food is not made or regulated for human nutrition, not a safe substitute even in an emergency | Fact-verified | FDA Federal Food, Drug & Cosmetic Act (pet food must be safe, sanitary, truthfully labeled -- but regulated for animal nutrition, not human); AAFCO consumer FAQ | Accurate as a practical safety message: pet food is held to an animal-nutrition standard, not a human one, and can legally contain ingredients/by-products not approved for human consumption. This is the safety-conservative framing (discourages eating it), which is the correct default. No correction needed. |
| MAL-H2 | `HIDDEN_MALL`, Hardware store (line 133) | A tool kit multiplies what a team can repair/barricade/build | Logic-verified | -- | No change. |
| MAL-H3 | `HIDDEN_MALL`, Electronics store (line 135) | Keep a backup power source separate from the main supply | Logic-verified | -- | Standard redundancy principle. No change. |
| MAL-I1 | `IDEAS_MALL` m1, clothing layers (line 139) | Layering clothing traps air between layers, insulating better than one thick layer of the same weight | Fact-verified | Wikipedia "Clothing insulation" (secondary, corroborating); Maine Emergency Management "Layer warmth"; general physics of trapped-air insulation | The trapped-air mechanism is correct physics. The precise "same total weight" comparison is a widely repeated outdoor/survival heuristic, not something found lab-tested in these sources -- not dangerous either way, so left as is, but flagged here as a claim resting on common survival-guidance consensus rather than a single controlled study. |
| MAL-I2 | `IDEAS_MALL` m2, generator (line 145) | A generator is a system to manage (fuel, maintenance, ventilation), not a switch to flip and forget | Fact-verified | Cummins generator-maintenance guidance; Penn State Extension "Generator checkup" | Confirmed: all located generator-maintenance guidance frames it as ongoing upkeep (fuel, oil/filters, ventilation for carbon monoxide), not a one-time start. No correction needed. |
| MAL-C1 | `mall_grid_sputters` (lines 1818, 1825) | A maintained generator fails in small, catchable ways; an unattended one fails all at once | Fact-verified | Cummins / Penn State Extension generator-maintenance guidance (small issues left unattended become larger, sudden failures) | No correction needed. |
| MAL-C2 (**corrected**) | `mall_kitchen_looted` (lines 1839, 1846) | **Before:** "...physical barriers deter opportunistic looting even without an armed presence." **After:** "...a physical barrier is a commonly recommended first layer against opportunistic looting, though it is not a guarantee without a security presence behind it." | Fact-verified (corrected) | Criminology review of disaster looting (UTS/opus.lib.uts.edu.au rapid evidence assessment); 2025 BMC Public Health systematic review on reducing looting | The located peer-reviewed research found barrier-only deterrence is *not* an established, tested finding -- one review states "little has been achieved in successfully preventing" disaster looting, and recommends planning/community response, not barriers alone. The original line asserted barriers work "even without an armed presence" as settled fact; that overclaimed certainty is removed. Physical barriers as a commonly *recommended* (not proven) first layer is the defensible, corrected claim. |
| MAL-C3 (**corrected**) | `mall_crowd_at_doors` (lines 1860, 1867) | **Before:** "Retail loss-prevention and crowd-management training exists specifically because an untrained presence cannot reliably tell a desperate crowd from a dangerous one until it is too late to act calmly." **After:** "Reading a crowd and de-escalating it safely is a trained skill, which is why retail security and crowd-management training exist -- an untrained presence is more likely to misjudge the moment, in either direction, until it is too late to act calmly." | Fact-verified (corrected) | Retail Council of Canada Crowd Management guidebook; DOJ COPS Office "Crowd Management -- The Retail Perspective" | Retail crowd-management training is real and documented. The specific causal claim in the original wording ("exists specifically because... cannot reliably tell a desperate crowd from a dangerous one") was not found stated this way in any source -- an invented specific rationale dressed as established fact. The corrected wording keeps the real, defensible point (de-escalation is a trained skill; an untrained presence is more likely to misjudge) without asserting that exact historical rationale. |
| MAL-C4 | `mall_escalator_jam` (lines 1881, 1888) | A stalled escalator climbed by hand is a genuine entrapment/fall hazard; the tread gaps weren't designed for manual climbing | Fact-verified | CPSC escalator safety guidance; National Academies Press review of escalator injury causes | **Flagged for optional professional review**: CPSC/National Academies sources confirm escalator entrapment (about 10% of injuries, mostly shoe/foot entrapment at tread/comb-plate gaps) and falls (the majority of injuries) are real, documented hazards, but no source located speaks specifically to climbing a *stalled* escalator by hand. The claim is a reasonable, safety-conservative extension of documented tread-gap entrapment risk, not a fabricated hazard -- kept as is since the direction of the caution (don't treat tread gaps as safe to climb on) is consistent with the documented mechanism, but the exact "never designed to be climbed manually" framing is this engine's own extrapolation rather than a directly cited guideline. |

### Airport

| ID | Section / trigger | Lesson text | Status | Source | Notes |
|---|---|---|---|---|---|
| AIR-H1 | `HIDDEN_AIRPORT`, Duty-Free (line 174) | Sealed, factory-bottled water is one of the safest crisis water sources | Fact-verified | CDC "How to Create an Emergency Water Supply"; FEMA emergency-water guidance | Both agencies rank unopened commercial bottled water as the most dependable/safest emergency water source. No correction needed. |
| AIR-H2 | `HIDDEN_AIRPORT`, Baggage Claim (line 176) | Checking what others already carried (lost luggage) can turn up supplies faster than making your own | Logic-verified | -- | No change. |
| AIR-H3 | `HIDDEN_AIRPORT`, Maintenance Closet (line 178) | Maintenance/utility rooms are usually the richest overlooked source of power and tools | Logic-verified | -- | No change. |
| AIR-I1 | `IDEAS_AIRPORT` a1, jet fuel (line 182) | Jet fuel will not run an ordinary generator; fuel has to match the engine | Fact-verified | General Aviation News, "Jet-A versus Diesel fuel"; aviation/diesel engineering discussion of Jet A's low cetane rating and poor lubricity in non-jet-fuel-rated engines | Accurate as a *conservative* safety default for "an ordinary generator": Jet A lacks a cetane rating, provides poor fuel-pump lubrication, and specially-outfitted engines are the documented exception, not the rule. A generator genuinely specced for multi-fuel/aviation-fuel use is a real but narrow exception the line correctly excludes by saying "ordinary." No correction needed. |
| AIR-I2 | `IDEAS_AIRPORT` a2, de-icing truck (line 184) | De-icing trucks run on specialized fluids/wiring for trained crews, not a quick hack | Logic-verified | -- | Consistent with general industrial-equipment-safety common sense; no specific technical claim requiring a citation beyond that. |
| AIR-I3 | `IDEAS_AIRPORT` a3, airport farmland (line 190) | Airports are often built next to open farmland, not cities, but the route must be run continuously | Logic-verified | -- | Appropriately hedged with "often" rather than universal. |
| AIR-C1 | `airport_farm_run_dries_up` (lines 1904, 1911) | A supply route only stays useful if kept open continuously; the knowledge of the route is part of what maintaining it produces | Logic-verified | -- | No change. |
| AIR-C2 | `airport_charging_bank_drains` (lines 1925, 1932) | A power system fed only when there's slack runs down exactly when needed most; contingency planning ahead holds up better than improvising | Logic-verified | -- | No change. |
| AIR-C3 | `airport_beyond_fence_line` (lines 1946, 1953) | Airport perimeter security relies on checkpoints and coordinated coverage, not a single guard | Fact-verified | U.S. Air Force / ASIS International material on layered base/airport perimeter defense | Confirmed: layered, coordinated perimeter defense (not single-point security) is standard doctrine in the sources located. No correction needed. |
| AIR-C4 | `airport_fumes_on_tarmac` (lines 1967, 1974) | Fuel vapors are flammable and, in still/enclosed air, heavier than surrounding air; real protocol is ventilation + ignition control | Fact-verified | OSHA flammable-liquids training material; National Park Service flammables/combustibles manual (29 CFR 1910.106 / NFPA 30 framework) | Confirmed on both points: heavier-than-air vapor pooling and ventilation/ignition-source control (not just containment) as the real safety protocol. No correction needed. |

### Hospital

| ID | Section / trigger | Lesson text | Status | Source | Notes |
|---|---|---|---|---|---|
| HOS-H1 | `HIDDEN_HOSPITAL`, Pharmacy (line 217) | Medical supplies are triaged by urgency, not by who finds them first | Fact-verified (simplified) | General clinical/field-triage principle (urgency- and survivability-based prioritization) | **Flagged for optional professional review**: standard clinical urgency-sorting matches this line, but formal mass-casualty ("START") triage specifically can deprioritize the single most critical patient if survival odds are very low, favoring those more likely to benefit -- a nuance this one-line text (correctly, for its simplicity) does not carry. Not corrected: the simplification does not mislead at this game's level of abstraction, and does not instruct the player to do anything unsafe. |
| HOS-H2 | `HIDDEN_HOSPITAL`, Blood Bank (line 219) | Anything that must stay cold (medicine, food) needs its own backup power, or the supply is lost | Fact-verified | CDC Vaccine Storage & Handling (Pink Book, Ch. 5); NIST/CDC cold-chain refrigeration study | Confirmed: cold-chain loss is a documented, large-scale source of medicine/vaccine waste (NIST/CDC: up to roughly a third of some shipments affected by thermal excursions). No correction needed. |
| HOS-H3 | `HIDDEN_HOSPITAL`, Morgue (line 221) | The most overlooked rooms are often the ones nobody wants to search | Logic-verified | -- | No change. |
| HOS-I1 | `IDEAS_HOSPITAL` h1, saline distillation (line 225) | Saline is salt water; boiling alone doesn't remove the salt; only true distillation (catching/recondensing the steam) does; saline is also a scarce medical supply | Fact-verified | General chemistry of distillation (salt does not evaporate with water at its boiling point; it concentrates in the remaining liquid) corroborated by Wikipedia's "Point of use" water-purification article on desalination methods | Confirmed, including the added caution that saline is itself a needed medical supply. No correction needed. |
| HOS-I2 | `IDEAS_HOSPITAL` h2, power rerouting (line 227) | Hospitals route power to life support first; rerouting elsewhere has a real cost to someone else | Logic-verified | -- | Consistent with standard hospital emergency-power prioritization (life-support/critical-care circuits first); no specific citation needed for this generality. |
| HOS-I3 | `IDEAS_HOSPITAL` h3, compounding lab (line 232) | A compounding lab is a production line, not a cabinet; it depends on equipment and raw-supply flow, day after day | Logic-verified | -- | No change. |
| HOS-C1 | `hospital_compounding_falters` (lines 1990, 1997) | A compounding operation is only as reliable as its raw-supply chain | Logic-verified | -- | No change. |
| HOS-C2 | `hospital_cold_chain_breaks` (lines 2011, 2018) | Blood products/medicines need a narrow refrigerated range; a broken cold chain is a loss of supply, so triage has to happen before assuming it's usable | Fact-verified | CDC Pink Book Ch. 5; state cold-chain-failure policies (e.g. Indiana, California) requiring triage/reporting rather than assuming spoiled product is still usable | Confirmed. No correction needed. |
| HOS-C3 | `hospital_ward_short_staffed` (lines 2032, 2039) | Clinical coverage is a staffing problem, not a supply problem | Fact-verified | Penn LDI research summary on nurse staffing and COVID-era mortality; UK nursing-staffing-and-outcomes study | Confirmed direction: research located attributes staffing shortfalls primarily to working conditions/deployment rather than overall supply, and ties inadequate staffing (independent of national RN supply) to worse patient outcomes. No correction needed. |
| HOS-C4 (**corrected**) | `hospital_medication_mixup` (lines 2053, 2060) | **Before:** "Medication mix-ups from look-alike packaging or names are a well-documented, leading cause of preventable harm..." **After:** "Medication mix-ups from look-alike packaging or names are a well-documented, serious source of preventable harm..." | Fact-verified (corrected) | Joint Commission Medication Management standard MM.01.02.01 (look-alike/sound-alike medication list requirement); Pennsylvania Patient Safety Advisory on confused drug names; Wolters Kluwer / Joint Commission Resources piece on medication-error harm | Look-alike/sound-alike medication mix-ups are real, documented, and institutionally regulated against (Joint Commission standard). No source located, however, ranks them as "the leading cause" of preventable harm specifically -- that superlative was an overclaim. "A well-documented, serious source" is the defensible, corrected version; the actual safety lesson (trained double-checking of labels) is unchanged and preserved. |

### Hotel

| ID | Section / trigger | Lesson text | Status | Source | Notes |
|---|---|---|---|---|---|
| HTL-H1 | `HIDDEN_HOTEL`, Pool (line 307) | A pool's filtration only strains particles; chlorinated pool water isn't for drinking; redirected river/rain water still needs real disinfection after filtering | Fact-verified | USGS Water Science School, "How does our swimming pool stay so clean?"; CDC Healthy Swimming guidance | Confirmed: filtration removes particles, chlorine (which needs active maintenance) handles microbes, and pool water is explicitly not held to drinking-water standards. No correction needed. |
| HTL-H2 | `HIDDEN_HOTEL`, Minibar (line 309) | Small, individually packaged supplies are easy to overlook but add up | Logic-verified | -- | No change. |
| HTL-H3 | `HIDDEN_HOTEL`, Maintenance (line 311) | A charged spare battery bridges the gap while main power is repaired | Logic-verified | -- | No change. |
| HTL-I1 | `IDEAS_HOTEL` ht1, river water (line 315) | Moving water is generally safer than standing water but still must be boiled/filtered | Fact-verified | General water-safety consensus (moving water has lower sediment/pathogen accumulation than stagnant water, but is not inherently potable) reflected across CDC emergency-water-treatment guidance | No correction needed. |
| HTL-I2 | `IDEAS_HOTEL` ht2, redirected intake (line 317) | Redirecting an intake only helps if you also filter/boil what comes through; a new source isn't automatically a clean one | Logic-verified | -- | No change. |
| HTL-I3 | `IDEAS_HOTEL` ht3, river fishing (line 323) | A river is a renewable food source with patience/technique, and "renewable" still means a daily limit | Logic-verified | -- | Consistent with basic fisheries-sustainability concept (a renewable resource is not an unlimited one). No change. |
| HTL-I4 | `IDEAS_HOTEL` ht4, raft (line 325) | Mobility (a raft/boat) is its own kind of resource, extending reach beyond walking distance | Logic-verified | -- | No change. |
| HTL-C1 | `hotel_river_run_thins` (lines 2076, 2083) | River fishing has natural seasonal/weather swings; an ongoing operation builds technique/knowledge a single catch doesn't | Fact-verified | General fisheries-science concept of seasonal catch variability (well-established, not claimed to a specific numeric degree here) | No correction needed; claim is appropriately general. |
| HTL-C2 | `hotel_banquet_kitchen_dry` (lines 2097, 2104) | Food prep at real scale depends on its own water source; a cook who knows how to stretch water-heavy steps covers more need than blind rationing | Logic-verified | -- | No change. |
| HTL-C3 | `hotel_trouble_at_riverbank` (lines 2118, 2125) | A hotel is an open-access site by design; its access points must be deliberately controlled after the fact | Logic-verified | -- | Consistent with general hospitality-security common sense (hotels are designed for free guest movement, unlike a built-for-security facility). No change. |
| HTL-C4 | `hotel_pool_turns_green` (lines 2139, 2146) | Standing pool water without ongoing chemical treatment breeds algae/bacteria within days; filtration alone doesn't disinfect | Fact-verified | USGS / CDC pool-chemistry guidance (as HTL-H1); general pool-maintenance consensus on the speed of algae bloom in untreated standing water | The "within days" timeframe is a qualitative, commonly observed claim (warm, untreated standing water visibly greens quickly) rather than one tied to a specific study, but is not contradicted by any source and is not a safety-critical precision point. No correction needed. |

### Military Base

| ID | Section / trigger | Lesson text | Status | Source | Notes |
|---|---|---|---|---|---|
| MIL-H1 | `HIDDEN_MILITARY`, Armory (line 352) | Military stockpiles are secured in layers; the outer layer is often easier to access than "the good stuff" | Logic-verified | -- | Consistent with general layered-security doctrine (see MIL-C3 source). No change. |
| MIL-H2 | `HIDDEN_MILITARY`, Fuel Depot (line 354) | Fuel depots keep a reserve separate from the main supply so one leak/raid can't take everything | Logic-verified | -- | No change. |
| MIL-H3 | `HIDDEN_MILITARY`, Medical Bay (line 356) | Field medical kits are built to be grabbed fast, so they're often stored in more than one place | Logic-verified | -- | No change. |
| MIL-I1 | `IDEAS_MILITARY` mb1, motor pool (line 363) | A vehicle is a rolling store of parts; a whole motor pool is renewable only if someone keeps working through it | Logic-verified | -- | No change. |
| MIL-I2 | `IDEAS_MILITARY` mb2, rationing (line 365) | Established rationing systems exist because ad hoc distribution under pressure reliably fails | Logic-verified | -- | No change. |
| MIL-C1 | `military_motor_pool_short` (lines 2162, 2169) | A motor pool is a renewable source of parts only if more than one vehicle is worked | Logic-verified | -- | No change. |
| MIL-C2 | `military_fuel_depot_pilfered` (lines 2183, 2190) | A fuel reserve without a real security presence is a predictable pilferage target; a practiced, drilled routine catches an attempt better than an improvised response | Logic-verified | -- | The underlying tactical-training point (a drilled response outperforms an improvised one) is sound, common security-training doctrine; no single study claim is made that would need external sourcing. No change. |
| MIL-C3 | `military_beyond_the_wire` (lines 2204, 2211) | A perimeter is only as secure as its actively maintained patrol coverage; the wire is a deterrent, not a barrier | Fact-verified | U.S. Air Force / ASIS International layered-base-defense material (same sources as AIR-C3) | Confirmed: perimeter fencing is consistently described as one layer within an actively monitored system, not a standalone barrier. No correction needed. |
| MIL-C4 | `military_old_ordnance` (lines 2225, 2232) | Never handle, move, or attempt to disarm unidentified ordnance; report its location and leave it alone | Fact-verified | U.S. Army "3Rs" (Recognize, Retreat, Report) program; DoD/DENIX explosives-safety guidance | Confirmed directly: this is the exact, standard guidance from the Army's own public safety program for exactly this scenario. No correction needed -- this is one of the strongest-sourced claims in the whole audit. |

---

## 4. Educational quality notes (Stage E item 4)

All of the above lessons fire as a one-line follow-up to something that
already happened in the game (a search result, a Clever Idea, a
challenge outcome, an NPC's own in-character line) -- education happens
through the consequence of a choice, not a quiz or an interstitial
lecture, consistent with the "naturally through gameplay, not a
classroom examination" requirement. Reading level is kept to short,
concrete sentences throughout (consistent with the project's standing
dyslexia-friendly plain-language rule); no change was needed to meet
that bar beyond the four corrections above, which if anything shortened
and simplified their sentences.

## 5. Six-month post-collapse resource availability

The game's own framing (an established shelter six months into a
long-term disruption, not day one of a sudden disaster) is reflected
consistently across the renewable-resource mechanics audited above:
farmland, river fishing, motor-pool scavenging, compounding-lab
production, and the airport farm-supply run are all modeled as ongoing,
capped, maintenance-dependent operations (Stage B's `RENEWABLE_CLUSTERS`
mechanic) rather than one-time finds -- which matches the real-world
expectation that six months in, anything still feeding a shelter has to
be an actively worked, renewable source, not a one-time windfall. No
inaccuracy was found in this framing during this audit.

## 6. What this audit does not cover

Per the standing project rule, this is a review of educational
*accuracy, authenticity, and safety*, not a human playtest and not a
claim that any lesson is pedagogically effective at teaching a real
player -- that remains deferred to human playtesting, unchanged.
