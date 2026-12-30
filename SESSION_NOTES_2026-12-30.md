# Session Notes — 2026-12-30

## Current state
- Latest commit: `de6e95a` on `main`
- ACR Reader cache: `acr-v152`
- ACR2 cache: `acr2-v38`
- Nothing uncommitted

## Backups created this session
- `backup/2026-12-30-acr2-v36` at `76f9329` — before PR #1340
- `backup/2026-12-30-acr2-v37` at `57c4075` — before PR #1342

## Built today (this session's PRs)

- **PR #1339** (MERGED) — ACR Reader passes `ch`/`v` in URL hash when opening ACR2; ACR2 reads hash and scrolls to verse after content loads. Cache: acr-v151→acr-v152, acr2-v35→acr2-v36.
- **PR #1340** (MERGED) — ACR2 verse scroll rewrite: `scrollIntoView({behavior:'smooth', block:'center'})` + 2.5s red highlight. Cache: acr2-v36→acr2-v37. (Highlight duration proved too short on cold tab load — superseded by #1342.)
- **PR #1342** (MERGED) — ACR2 verse scroll final fix: instant scroll (`block:'start'`) + `requestAnimationFrame` + `scrollBy(0,-80)` navbar clearance; hybrid verse finder (span first, textContent regex fallback); 7-second highlight hold then 1.2s fade. User confirmed working on iPad. Cache: acr2-v37→acr2-v38.

## Also from earlier this session (pre-compaction, confirmed merged)
- PR #1333 — ACR Reader verse em-dash → comma (4,496 replacements), acr-v147→acr-v148
- PR #1334 — ACR Reader note em-dash → comma (5,340 replacements), acr-v148→acr-v149
- PR #1335 — ACR2 em-dash fix both verse + note, acr2-v33→acr2-v34
- PR #1336 — ACR Reader red DSS Wisdom button for ACR2 volumes (introduced curly quote bug)
- PR #1337 — ACR2 URL hash handler + standalone gold randomizer button, acr2-v34→acr2-v35
- PR #1338 — Emergency fix curly/smart quote JS syntax error from #1336, acr-v150→acr-v151
- PR #1341 — ACR2 stale War Scroll "Vol 8" wording fix (wording only, no content moved)

## Outstanding / open decisions

- **3 orphaned manuscript files** in `data/` — reachable from neither Reader nor ACR2, not yet presented to user for reject/include/quarantine decision (Rules 11/30):
  - `file_19` — Visions of Amram / 4QAmram
  - `file_93` — Aramaic Apocalypse / 4Q246
  - `file_106` — Songs of the Sabbath Sacrifice / 4QShirShabb
- **War Scroll / Book of Giants in ACR2** — currently live only in Reader. Whether to add to ACR2 is an open user decision, deferred.

## Print-production — deferred

The prior session built a render pipeline and produced Book 1 (Torah, 504 pages). That container is gone; the pipeline scripts are in `print-production/` on main (PR #1344). Books 2–6 have not been rendered yet. User deferred this work to a future session.

6-volume manifest (verify NAVIDS slice boundaries before rendering):
- book1_torah: NAVIDS[0:12] — Vol 1-5, Bereshit–Devarim (504 pages confirmed)
- book2_chanokh_yovelim: NAVIDS[12:17] — Vol 6-7
- book3_neviim_rishonim: NAVIDS[17:39] — Vol 8-13
- book4_neviim_acharonim: NAVIDS[39:62] — Vol 14-17
- book5_ketuvim_pt1: NAVIDS[62:77] — Vol 18-20 (Tehillim, Mishlei, Iyov)
- book6_ketuvim_pt2: NAVIDS[77:92] — Vol 21-29 + War Scroll + Book of Giants

Render method: concatenate each book's `data/file_N.json` html fields in NAVIDS order, wrap in `@page { size: 178mm 254mm; margin: 20mm 22mm; }` + `body{font-family:Arial;font-size:10.5pt}`, print via Playwright/Chromium at `/opt/pw-browsers/chromium`.

Printers: FIG Indústrias Gráficas (Coimbra, paperback, 178×254mm, quote ORCAMENTO N° 20261248 needs revising with real page counts); Printgroup.pt (sewn hardcover, gold foil, not yet contacted with files).

## Network gap (permanent for this environment)
- `dssorit.github.io` and `acrscrolls.com` — blocked (HTTP 403 from proxy). Use `raw.githubusercontent.com/DssOrit/ancient-covenant-scrolls/main/` to verify live content.
- `data/file_1.json` confirmed byte-identical between raw.githubusercontent.com and local repo this session.

## Today's commit log
```
de6e95a Merge pull request #1344 from DssOrit/claude/print-production-pipeline
bb86461 Save print-production pipeline for 6 Reader volumes + ACR2
61473b2 Merge pull request #1342 from DssOrit/claude/acr2-scroll-highlight-v2
2e187a2 Merge pull request #1341 from DssOrit/claude/acr2-warscroll-wording-fix
4656ec9 fix: ACR2 verse scroll — instant position, hybrid finder, 7s highlight
57c4075 Merge pull request #1340 from DssOrit/claude/acr2-scroll-highlight
e2b0fdf fix: rewrite ACR2 verse scroll to use scrollIntoView + highlight flash
76f9329 Merge pull request #1339 from DssOrit/claude/acr-verse-scroll
9a2c6c8 fix: scroll to verse when opening ACR2 from DSS Wisdom red button
```
