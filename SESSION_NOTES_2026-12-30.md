# Session Notes — 2026-12-30

## Current state
- Branch: `main`, HEAD `2e187a2a` (merge of PR #1341).
- Working tree clean, nothing uncommitted.
- `ACR2/sw.js` cache: `acr2-v37`.
- Backup: `backup/2026-12-30-acr2-v37`, SHA `2e187a2a` (verified matching `origin/main`).
- Earlier same-day backup `backup/2026-12-30-acr2-v32` (pre-fix state, SHA `76f9329a`) also exists — not the current stable point, kept for history.

## Built today
- **PR #1341** (merged by DssOrit): fixed a false cross-reference in ACR2. Two Temple Scroll comparative notes (`ACR2/data/file_30.json`, `file_32.json`) cited the War Scroll (1QM) as "Vol 8 of this collection," implying it was one of ACR2's own volumes — it isn't (ACR2's real Vol 8 is "Birth of Noah"; War Scroll only exists in the main ACR Reader). Removed the false volume claim; bumped ACR2 cache `v36`→`v37` so the fix reaches users. Full backup→verify→fix→PR-link order followed per the user's standing instruction; a stale local branch base was caught and corrected before anything was pushed.

## Outstanding / blocking
- **Missing-manuscripts audit (requested this session, partially complete):** confirmed via direct file/nav inspection that the main Reader's `data/` folder has **111** `file_N.json` files but only **92** are wired into `index.html`'s `NAVIDS`. 19 are orphaned (unreachable through navigation). Of those, **16 are confirmed stale leftover duplicates** of content now properly renumbered inside `ACR2/data/` (pre-migration copies — `file_95`-`105`, `107`, `109`-`111`, `113`; safe to clean up later). **3 are genuinely orphaned with no live home anywhere**: `file_19` (Visions of Amram / 4QAmram), `file_93` (Aramaic Apocalypse / 4Q246), and `file_106` (Songs of the Sabbath Sacrifice / 4QShirShabb) — none linked from either the main Reader or ACR2. Not yet formally reported to the user for a reject/include/quarantine decision (Rule 11) — **next session should re-confirm this exact list, then surface it**.
- **War Scroll / Book of Giants placement (Option B, deferred):** today's fix (PR #1341) only corrected the false wording. The user has not yet decided whether to actually move War Scroll into ACR2 (making the "Vol 8" reference true) or leave both texts where they are (main Reader, end of Ketuvim-area content). Audit also found: the already-built print interior (`book6_ketuvim_pt2_INTERIOR.pdf`, from an earlier session, pages ~384-427) already contains both texts in full, with an editorial note at the Book of Giants' start calling it "Companion Text to Chanokh — Same Watcher Tradition." No action taken on this — reported only.
- **Print-production interior PDF regeneration:** user confirmed the ACR Reader em-dash fix is live and wants all volumes regenerated. The original rendering pipeline/script is not recoverable (confirmed via session-transcript search last session); this session identified that the live site's content lives in `data/file_N.json` + `index.html`'s `NAVIDS`/`LABELS`/`TOC` (92 files, 31 volumes, grouped under TORAH / SECOND CANON / NEVI'IM FORMER/LATTER / KETUVIM / QUMRAN SECTARIAN TEXTS), and that the "QUMRAN SECTARIAN TEXTS" section (War Scroll, Book of Giants) didn't exist when the original 6-volume print split (570/59/476/598/405/398 pages) was planned. **Not started**: no interior PDFs have been regenerated yet. Open question for user: should the new Qumran Sectarian Texts section be folded into an existing print volume, start a 7th, or wait.
- Printer coordination (FIG Indústrias Gráficas confirmed terms; Printgroup.pt audited but not yet contacted directly) is paused pending the above.

## Pending / parked
- Nothing newly parked this session.

## Capability gaps in this session
- `gh pr`/`gh issue` porcelain refused (GitHub GraphQL blocked this org); `gh api` REST used throughout (PR creation at `pulls`, merge-status check at `pulls/1341`) and works fine.
- This session's cloud container was reset earlier in the conversation (before today's work) — all unpushed print-production scratch work from the prior container (cover wrap PDFs, design-lock docs, v6 vector assets) was lost; user-re-uploaded copies of some of those docs were used to reconstruct context. Git-tracked state was unaffected.

## Backups
- `backup/2026-12-30-acr2-v32` — SHA `76f9329a`, pre-fix snapshot (superseded).
- `backup/2026-12-30-acr2-v37` — SHA `2e187a2a` (= PR #1341's merge), current stable point.

## Today's commit log (merges only)
```
2e187a2a Merge pull request #1341 from DssOrit/claude/acr2-warscroll-wording-fix
```
