# Print production pipeline — ACR Reader (6 volumes) + ACR2

Saved 2026-12-30 so this work survives container resets and can be
re-run once real printer specs come in. This folder does NOT touch any
live site — it's build tooling and source cover art for physical print
only. None of Rule 8's site-unlock phrases apply here.

## What this is

Two printers are being quoted:
- **FIG Indústrias Gráficas** (Coimbra, Portugal) — paperback only
  (no hardcover below 750 copies), 178×254mm trim confirmed, 6% VAT.
  Their original quote (`ORÇAMENTO Nº 20261248`) was priced on page
  counts that predate both a Torah content cleanup and the new
  "Qumran Sectarian Texts" volume — needs a revised quote with real
  numbers below.
- **Printgroup.pt** — sewn hardcover with gold foil. Audited only via
  another AI's documents, never contacted directly yet.

User wants ONE set of interior PDFs usable for either vendor, plus
vendor-specific covers.

## STILL MISSING — blocks final files

**Neither printer has given exact bleed / gutter (inner binding
margin) / outer margin / safe-text-zone specs for the interior
pages.** The current build uses placeholder values:
- Trim: 178mm × 254mm (this part IS confirmed, by FIG)
- Margins: uniform 20mm top/bottom, 22mm left/right (NOT confirmed —
  a guess, and not gutter-aware: a real print book needs a wider
  inner margin near the spine than outer margin near the trim edge)
- Cover bleed: 3mm (NOT confirmed)
- Spine width formula: 0.05mm per page (NOT confirmed — ask the
  printer for their actual paper caliper)

**When real specs arrive**, update the constants at the top of
`build_html.py` and `build_acr2.py` (`MARGIN_TOP_BOTTOM_MM`,
`MARGIN_LEFT_RIGHT_MM`, add gutter logic if the printer wants
different inner/outer margins), and `build_wraps.py`
(`BLEED_MM`, `PAGE_CALIPER_MM`), then rerun. Don't need to re-derive
anything else — the NAVIDS lists, volume-boundary split, and content
source are already verified current (see below).

## Verified current page counts (as of 2026-12-30, placeholder margins)

| Volume | Pages |
|---|---|
| I — Torah | 504 |
| II — Chanokh & Yovelim | 185 |
| III — Nevi'im Rishonim | 467 |
| IV — Nevi'im Acharonim | 575 |
| V — Ketuvim Pt.1 | 397 |
| VI — Ketuvim Pt.2 (includes War Scroll + Book of Giants) | 419 |
| ACR2 — Auxiliary Archive | 406 |

Total 2,953 pages. These WILL change once real margins are applied —
don't send these exact numbers to a printer as final, they're from
the placeholder margins above.

## Content source verification already done — don't redo it

On 2026-12-30, every file used in the build (92 for the main Reader,
31 for ACR2 — the exact lists `build_html.py`'s `NAVIDS` and
`build_acr2.py`'s `NAVIDS` use) was freshly fetched straight from
`raw.githubusercontent.com/DssOrit/ancient-covenant-scrolls/main` and
diffed byte-for-byte against the local checkout used to build these
PDFs: **zero differences across all 123 files.** GitHub Pages serves
this repo's `main` branch directly with no build step, so this
confirms the interior content matches what's actually live, em-dash
fix included. No need to re-verify this unless `main` has since
changed — just diff again if in doubt.

## How to rebuild

```
cd print-production
python3 build_html.py        # writes book1_torah.html ... book6_ketuvim_pt2.html
python3 build_acr2.py        # writes acr2.html
```
Then render each `.html` to PDF via Playwright/Chromium at the trim
size set in the script (see the `page.pdf()` call pattern used this
session — width/height/margin must match the `@page` rule in the
HTML, or page breaks won't align). Pre-installed Chromium is at
`/opt/pw-browsers/chromium`.

For covers:
```
python3 build_wraps.py
```
Builds `WRAP_brown_torah.pdf`, `WRAP_navy_torah.pdf`,
`WRAP_brown_acr2.pdf`, `WRAP_navy_acr2.pdf` from the images in
`cover-art/`. The spine compositor (`fit_spine`/`autocrop_spine` in
`build_wraps.py`) auto-trims background padding around the spine
art before fitting — needed because the source spine images have a
lot of dead space around the actual spine graphic; skipping that step
clips the spine text (hit and fixed once already this session).

**Cover art for the other 5 physical volumes (Chanokh & Yovelim,
Nevi'im Rishonim, Nevi'im Acharonim, Ketuvim Pt.1, Ketuvim Pt.2)
does not exist yet** — only spine art for all 7 books (brown, in
`seven_spines_brown.png`, the 7-panel composite — crop panel N of 7
for volume N). No front/back art for those 5. This session had no
image-generation tool available to create new "AI-glossy" art
matching the Torah/ACR2 style — that gap is unresolved, not solved
with a workaround.

## Cover art file mapping (cover-art/)

| File | Role |
|---|---|
| brown_torah_front.png | Brown Torah front cover |
| brown_torah_back.png | Brown Torah back cover |
| brown_torah_spine.png | Brown Torah spine (cropped from seven_spines_brown.png, panel 1 of 7) |
| navy_torah_front.jpg | Navy Torah front cover |
| navy_torah_back.jpg | Navy Torah back cover (generic design, reused across navy back covers) |
| navy_torah_spine.png | Navy Torah spine |
| brown_acr2_front.png | Brown ACR2 front cover |
| brown_acr2_back.png | Brown ACR2 back cover (generic design) |
| brown_acr2_spine.png | Brown ACR2 spine |
| navy_acr2_front.jpg | Navy ACR2 front cover |
| navy_acr2_back.jpg | Navy ACR2 back cover (generic design) |
| navy_acr2_spine.png | Navy ACR2 spine |
| seven_spines_brown.png | All 7 brown spines in one composite (Torah, Chanokh & Yovelim, Nevi'im Rishonim, Nevi'im Acharonim, Ketuvim Pt.1, Ketuvim Pt.2, ACR2), left to right |

These were originally uploaded by the user earlier in this
conversation and confirmed as the final raster "AI-glossy" cover art
(superseding an earlier vector corner-ornament design effort). They're
copied here because the original uploads only persist with this
specific conversation's session — copying them into the repo makes
them available to any future session working on this task.

## Open decisions, not blocking print prep

- 3 genuinely orphaned manuscript files in `data/` (not reachable from
  either site): `file_19` (Visions of Amram/4QAmram), `file_93`
  (Aramaic Apocalypse/4Q246), `file_106` (Songs of the Sabbath
  Sacrifice/4QShirShabb). Not yet presented to user for a
  reject/include/quarantine decision per CLAUDE.md Rule 11/30.
- Whether to actually add War Scroll to ACR2 (currently only in the
  main Reader) — deferred by user.
