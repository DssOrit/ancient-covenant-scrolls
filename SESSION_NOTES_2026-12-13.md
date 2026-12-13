# Session Notes — 2026-12-13

## Current state
- Branch: `main`, HEAD `d60bd1fa` (merge of PR #1317).
- Working tree clean, nothing uncommitted.
- `sw.js` cache: `acr-v142`.
- Backup: `backup/2026-12-13-acr-v142`, SHA `d60bd1fa` (verified matching `origin/main`).

## Built today
- **PR #1310** (merged): added critical notes reconciling Bereshit 15:13 (400 years) and Shemot 12:40-41 (430 years) as nested spans, not a contradiction.
- **PR #1311** (merged, ACR Solar): replaced the Pecan & Raisin Cream Cheese Pound Cake recipe with the user-supplied recipe.
- **PR #1312** (merged, ACR Solar): added the recipe's branded graphic image alongside the recipe (new `cardImg` field, `.recipe-card-graphic` CSS class).
- **PR #1313** (merged): fixed a grammar error in the Yehoshua 16 critical note (added quote marks around "they did not drive out").
- **PR #1314** (merged): removed niqqud-adjacent/drafting-process jargon (VERIFIED/PROBABLE/UNVERIFIED-OPEN labels, "this session," Translator Decision Log, Divine Name Policy self-justification) from Shemot critical notes (`data/file_5.json`, `file_6.json`); fixed 9 dangling empty "COMPARATIVE MANUSCRIPT NOTES" headers left by the cleanup.
- **PR #1315** (merged): same jargon cleanup applied to Shemot's title-page "PRIMARY MANUSCRIPT AUTHORITIES" summary lists.
- **PR #1316** (merged): extended the same cleanup to the rest of the Torah — Bereshit (`file_1`-`file_4`), Vayikra (`file_7`-`file_8`), Bamidbar (`file_9`-`file_10`), Devarim (`file_11`-`file_12`). Also applied Rule 18 (Divine Name — only YHWH/Creator) fixes: Bereshit 9:26, Shemot 3:6, and Devarim 32:8 capitalization.
- **PR #1317** (merged): follow-up correcting an over-application of the Divine Name rule — reverted two notes (Bereshit 3:5/3:22, Devarim 32:8) that had wrongly stripped "god(s)" wording where the reference was genuinely to other divine beings, not the Creator; kept the one correct fix (Bereshit 31:53, Lavan's oath — "the god of Avraham" to "the Creator of Avraham," since Avraham's own deity is YHWH regardless of who invokes it); also fixed a self-contradictory Bereshit 6 note that had been left rendering the disputed בני האלהים crux as "sons of the Creator" while disclaiming any adopted reading.

## Outstanding / blocking
None. User confirmed PR #1317 merged and asked for a full accuracy check, which was performed and reported clean (see below).

## Pending / parked
None newly parked this session.

## Capability gaps in this session
- `gh pr`/`gh issue` porcelain commands are refused in this environment (GitHub GraphQL blocked); `gh api` REST calls work and were used throughout for PR creation, merge-status checks, and PR body updates.

## Verification performed (full corpus audit, requested by user after PR #1317 merge)
Audited all 111+ `data/file_N.json` content files on merged `main`:
- **Torah (files 1-12, this session's edit scope):** zero niqqud (true vowel points, re-checked with a precise regex excluding cantillation/maqaf punctuation), zero drafting jargon, zero dangling headers, zero capital-G "God," zero "YHWH is a character" framing. All remaining lowercase "god"/"gods" instances (11 total) confirmed correctly in-scope as stays-as-is: named foreign deities, a polytheistic speaker's own words, a quoted ancient artifact (Deir 'Alla inscription), Torah's own idolatry-warning text, and Lavan's teraphim/Nachor's own non-covenant deity. The 4 remaining "Lord"/"Adonai" instances and 1 "actor" instance are legitimate keep-list cases (documenting the read-aloud convention, documenting a prior correction, quoting an external translation by name, and a grammatical term unrelated to YHWH).
- **Rest of the corpus (files 13 and up, ~99 files, Nevi'im/Ketuvim):** scanned for the same jargon markers, niqqud, dangling headers, capital-G "God," and "character" framing. Found clean — the drafting-jargon problem was isolated to the Torah files edited in earlier sessions; the rest of the corpus never had it. One capital-G "God" instance (`file_93.json`, "Son of God" — a DSS scroll-designation/title-phrase being analyzed) is a confirmed Rule 18 keep-list case, not a violation. 94 "character" instances are all legitimate ("covenant character of YHWH" = moral attribute; "no character in the story knows" = human narrative figures) — none frame YHWH as a fictional/narrative character.

## Backups
- `backup/2026-12-13-acr-v142` — SHA `d60bd1fa` (= PR #1317's merge commit), verified matching `origin/main`.

## Today's commit log (merges only)
```
255faf6b Merge pull request #1319 from DssOrit/claude/acr-reader-remove-unused-file113-cache
d60bd1fa Merge pull request #1317 from DssOrit/claude/acr-divine-name-followup-fixes
10d09688 Merge pull request #1316 from DssOrit/claude/acr-reader-torah-cleanup-all-volumes
9aa093a2 Merge pull request #1315 from DssOrit/claude/shemot-authorities-cleanup
3e325c72 Merge pull request #1314 from DssOrit/claude/shemot-critical-notes-cleanup
5cd44341 Merge pull request #1313 from DssOrit/claude/acr-reader-yehoshua16-grammar
```
(PRs #1310-#1312, ACR Solar recipe work, merged earlier in this session — see prior commit history for exact SHAs.)

## Eyeball audit of remaining Nevi'im/Ketuvim files (post-PR #1317)

User asked for a full by-eye read (not just regex) of every remaining ACR
Reader content file, after "Never ever assume" pushback on an earlier
7-file sample. Scope: 73 true ACR Reader files (18 of the originally
assumed "remaining" files — `file_93`, `file_95`-`file_111` — turned out
to belong to ACR2, not ACR Reader, confirmed via `ACR2/index.html`'s own
NAVIDS/LABELS, and were excluded).

6 parallel read-only audit agents covered all 73 files. Every real finding
they reported was independently re-verified against the actual file content
before being trusted (one sub-agent miscount caught: file_89's repeated
MT-primacy phrase occurs 7 times, not 8, as the sub-agent's prose claimed).

**Findings, reviewed one at a time with the user and fixed in PR #1318
(still open, not yet merged):**
- `file_62.json` (Mikhah 5): Christian-claim note reworded to drop "cites...
  as proof," which conceded evidentiary weight to the NT claim.
- `file_75.json` (Mishlei): title-block wording fixed to match the file's
  own chapter notes (MT is a comparative witness, not a "primary manuscript
  witness").
- `file_89.json` (1 Chronicles): same MT-primacy correction applied to the
  title block + 7 chapter notes, plus removed a stray aside speculating
  about "the Apostle Sha'ul" in a Masoretic Variant note.

**Deferred by explicit user instruction ("The Almighty is fine for now"):**
the pervasive "the Almighty" substitute-divine-name usage (52 instances in
Iyov, 3 in Ruth, scattered single instances elsewhere) — not touched, not
in scope for this round.

**`file_113.json` ("Raz Nihyeh," mislabeled "Vol 48" internally despite its
own title block saying "Volume Forty-Seven"):** confirmed via direct grep
of `index.html`/`app.js` to have zero reachability in the live app — no
NAVIDS/LABELS/TOC entry, and in-app search only scans the currently open
page. User decided: do NOT wire it into navigation; remove it from
`sw.js`'s cache list only. User also decided NOT to delete the underlying
`data/file_113.json` file — it stays in the repo, unreachable but intact,
in case it's wired up as a real volume later.

## Built today (continued)
- **PR #1319** (merged, merge commit `255faf6b`): removed the single
  `arr.push('data/file_113.json')` line from `sw.js`'s DATA_FILES list;
  bumped cache `acr-v142` -> `acr-v143`. File itself untouched, still in repo.

## Backups (continued)
- `backup/2026-12-13-acr-v142-pre-nevi-im-fixes` — SHA `a2da7614`.
- `backup/2026-12-13-acr-v142-pre-sw-cache-fix` — SHA `a2da7614`.

## Outstanding / blocking (updated)
None. PR #1318 merged by user instruction (merge commit `565906d8`).

## Built today (continued, 2)
- **PR #1318** (merged, merge commit `565906d8`): the 3 file_62/75/89
  Nevi'im/Ketuvim text fixes described above.
