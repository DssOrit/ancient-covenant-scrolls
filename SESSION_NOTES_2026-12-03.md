# Session Notes — 2026-12-03

## Current state
- `main` HEAD `cfd863b0329133c17725421457455a9330e8d52b` (PR #1277 merge commit), confirmed via `gh api .../pulls/1277` (`merged: true`, `merged_by: DssOrit`).
- `Solar/sw.js` cache: `acr-solar-v105`. `LoadPlay/sw.js` cache: `loadplay-v67`.
- Working tree clean, `main` up to date with `origin/main`.
- This file starts fresh — no `SESSION_NOTES_2026-12-02.md` exists; the most recent prior notes are `SESSION_NOTES_2026-11-27.md`.

## Built today (chronological, PRs #1275–#1277, all merged)
- User asked to extend the "Mall Survival"/"The Mall Shelter" game (built by a different session on 2026-12-01, shared engine `Solar/mall-engine.js` / `LoadPlay/mall-engine.js`) with multiple shelter locations, each with hidden resources, clever ideas, and bargaining, instead of just the mall.
- **PR #1275 (merged)** — Added 4 locations (Mall, Airport, Hospital, Boarding School), a location-pick screen before setup, per-location hidden resources (search a claimed store for 1 point), one-time clever ideas, direct team-to-team bargaining (offer a store for points or another store), and a "How to Play" screen. Verified with headless Playwright playthroughs of both modes through every location, plus an integration check against the real Solar/LoadPlay entry points.
- User asked for a 5th location (Hotel, beside a river), ocean flavor on the Boarding School, and then — in the same round — asked to deepen the game into something that actually teaches survive/thrive/negotiate/adapt skills.
- **PR #1276 (merged)** — Added The Hotel (5th location). Added a real, short survival/negotiation lesson to every hidden resource and clever idea, collected into a "What You Learned This Game" summary at the end. Made searching a hidden resource genuinely risky: ~30% chance of a booby trap (1 health lost) instead of a find. Added one round of counter-offer to bargaining. Added "Adapt" tips in the daily reckoning naming the need that hurt most. Added 12 randomly-assigned crew specialists (Doctor, Nurse, Chef, Pilot, Engineer, Builder, Officer, Soldier, Teacher, Lawyer, Psychologist, Vet) and 5 randomly-assigned dependent types (child, elderly, pregnant, disabled, infant) that raise specific needs every day — both assigned at random (not picked) so no team can always grab the strongest specialist, after the user explicitly asked for "fair" random assignment. Verified with headless playthroughs covering every new mechanic, plus a deterministic test that forced `Math.random` to hit both the booby-trap and successful-find branches.
- User asked (across several messages, with some back-and-forth to pin down exact placement) to: rename the game from "Mall Survival" to "Survival" since it no longer fits just a mall; add random "raid" and "someone at the door" events as further teaching scenarios; add a 6th location (Military Base); give the Boarding School a farm and a shipping port (user confirmed port stays on the School, not moved); keep the Hotel river-only but add fishing/raft ideas to it; and scale small games (4 or fewer teams) to pull in a second location's stores so a single pack isn't under-used.
- **PR #1277 (merged)** — Renamed "Mall Survival"/"The Mall Shelter" → "Survival"/"The Survival Shelter" everywhere (title strings, LoadPlay sidebar link and top-bar label, Solar's Game Night menu card) — confirmed via grep that no old name remained anywhere in either site. Added random Raid and "Someone Is At Your Door" visitor events (one random eligible team per day, after trading) with their own lessons feeding the same "What You Learned" summary. Added The Military Base (6th location: mess hall, armory, fuel depot, medical bay, motor pool, hidden reserve fuel, a field med kit, ideas to strip a vehicle for parts or ration by need). Added a port warehouse + sealed shipping container + farm stand/silo + two new ideas (fish the coastline, harvest the farmland) to the Boarding School, on top of its existing ocean. Added two river-themed ideas to the Hotel (fish the river, build a raft from hotel furniture). Added small-group multi-location merging in `begin()`: with 4 or fewer teams, a second randomly-chosen location's stores/hidden resources/ideas are folded into the same game.
  - Verified: all 6 locations list and are selectable; a 2-team game actually merges two locations' stores into one pool (observed directly); a 6-team game correctly stays single-location; the new Hotel/School stores and ideas render on their claim screens; the visitor event fired and resolved correctly across multiple natural playthroughs; the raid event did not fire naturally at first because a test-script bug (never actually claiming any store) made every team ineligible for events — caught and fixed, after which a batch of 10 short games caught the raid event 3 times, each rendering the defense/strength comparison and the correct repel/break-through outcome. Zero page errors across every check, on both the isolated test harness and the real `Solar/index.html` / `LoadPlay/mall-rush.html` entry points.
  - Process note: mid-round, PR #1276 merged while this round's work was still uncommitted on the now-superseded branch. Recovered cleanly via `git stash` → `git checkout main` (fast-forward) → fresh branch from the new `main` → `git stash pop` (confirmed the stash's base tree was byte-identical to the merged tree first, so nothing was lost or silently rewritten) before committing and opening PR #1277.
- All three PRs this window followed the backup-first → verify → fix → merge-link flow: a fresh unlock phrase every round, a pre-change backup branch verified against the exact `origin/main` SHA before each push, and every change checked with `node --check`, headless-browser (Playwright) functional tests actually playing through the real mechanics (never just code-reading), before pushing. The user merged all three PRs themselves on GitHub each time; this session never called a merge tool.

## Outstanding / blocking
None on the code side. All three PRs (#1275–#1277) are merged and confirmed via `gh api`.
- A game-design idea is still open and unactioned, not yet built: extending the Mall Survival engine's "survival challenge" concept further (raised earlier, before this window's location work took priority) — no unlock phrase has been given for it and no file has been touched.

## Pending / parked
- None newly parked this window.

## Capability gaps in this session
- The built-in GitHub MCP server is retired for this organization (per a system reminder mid-session); all PR creation and merge-status checks this window used `gh api` directly via Bash instead of `mcp__github__*` tools. No other gaps.

## Backups
- `backup/2026-12-03-acr-solar-v101_loadplay-v63` — pre-change backup before PR #1275, SHA `958404dcf15cb9c5fcb39cfded2f2ba86e680936`.
- `backup/2026-12-03-acr-solar-v102_loadplay-v64` — stable-state backup after PR #1275 merged, SHA `ad463d67aeeeb09ca336ff2c3d3caacc4ffe1f92`.
- `backup/2026-12-03-acr-solar-v104_loadplay-v66` — pre-change backup before PR #1277 (also covers the state after PR #1276 merged), SHA `bfe39197d775d67eba0eebd740c13e8d15b133d6`.
- `backup/2026-12-03-acr-solar-v105_loadplay-v67` — stable-state backup after PR #1277 merged (current `main` HEAD), SHA `cfd863b0329133c17725421457455a9330e8d52b`. Recovery: `git checkout backup/2026-12-03-acr-solar-v105_loadplay-v67`.

## Today's commit log (this window's PRs only)
```
cfd863b Merge pull request #1277 from DssOrit/claude/mall-survival-events-military-2026-12-03
e7d2718 Survival: rename from Mall Survival, add raid/visitor events, Military Base, and farm/port/river depth
bfe3919 Merge pull request #1276 from DssOrit/claude/mall-survival-hotel-lessons-2026-12-03
db53479 Mall Survival: randomly assign crew specialists and dependents, not picked
b470604 Mall Survival: add Hotel location, crew/dependent NPCs, booby traps, teaching lessons
ad463d6 Merge pull request #1275 from DssOrit/claude/mall-survival-locations-2026-12-03
ebf6e66 Mall Survival: add 4 shelter locations, hidden resources, clever ideas, bargaining
```
