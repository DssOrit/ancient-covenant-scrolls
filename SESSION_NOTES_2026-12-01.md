# Session Notes 2026-12-01

## Current state
- Branch: claude/dazzling-shannon-8w4g8q
- Backup branch (verified equal to origin/main at d0b547b): backup/2026-12-01-loadplay-v61-solar-v99
- Recovery: `git checkout backup/2026-12-01-loadplay-v61-solar-v99`

## Approvals this session
- User gave "fix LoadPlay" and "fix solar" for this round, with the order: backup, confirm no break, fix, send merge link.
- Scope approved: a game for each site. LoadPlay secular, Solar humanitarian and morale building with real eliminations and alliances.

## Built today
- LoadPlay: new `LoadPlay/mall-rush.html` (Mall Rush, secular elimination game, 2 to 12 players), sidebar link in `LoadPlay/index.html`, `sw.js` cache loadplay-v62 plus shell entry.
- Solar: new `Solar/mall-trials.js` (The Mall Trials, humanitarian elimination game with sealed choices, ally reports, trust bets, alliances, Grand Choice, recap), button in the Games hub in `Solar/index.html`, `sw.js` cache acr-solar-v100 plus file entry.

## Verification run
- node --check on all JS, SW file lists resolve to existing files.
- Headless browser full playthroughs: LoadPlay 2, 3, 5, 12 players; Solar 2, 4, 8, 12 players. All finished, zero page errors.

## Outstanding / blocking
- User to merge the PR on GitHub. Claude does not merge.
- Design points to tune after play: Solar elimination standing formula (money plus honesty record) can remove a generous player; scenario bank is 9 rounds.
- Not verified on a real iPad.

## Pending / parked
- Optional: add more scenarios, host mode, per-player private view of own consistency score.

## Capability gaps
- No live iPad access from this session.

## Round 2 (same day)
- Approved: "fix LoadPlay" and "fix Solar", backup first. Backup branch backup/2026-12-01-loadplay-v62-solar-v100 (c5e5e8c, equals main after PR 1272).
- Direction: games closer to the show (store ownership), survival theme for both, teams of 2 to 4 players, 2 to 12 teams, stores are survival essentials with trap stores, smarts-based. Solar adds moral coding (secret store policies Open Door / Trade / Hoard, night decisions, ally reports and bets, council trust, shelter strain). LoadPlay is strategy only.
- Built: shared engine mall-engine.js (identical copy in Solar and LoadPlay), Solar/mall-trials.js adapter (The Mall Shelter), LoadPlay/mall-rush.html shell (Mall Survival). Caches loadplay-v63, acr-solar-v101.
- Verified: node --check, SW file lists, headless browser playthroughs (LoadPlay 2,3,6,12 teams; Solar 2,4,7,12 teams) zero page errors; sensible-bot balance runs ended with a winner in 4 of 5.
- Open: random play often ends with no survivors; balance needs real-table play. Not checked on a real iPad.
