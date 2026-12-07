# Survival -- Stage F: Accessibility & Dyslexia-Friendly Design Audit

Audit date: 2026-12-04. Scope: every interactive screen, control, and
gameplay phase in the shared Survival engine
(`Solar/mall-engine.js` / `LoadPlay/mall-engine.js`, kept byte-identical)
across all six locations, Single Player, Multiplayer, Strategy Mode, and
Moral Mode.

Method, per the standing project rule that a behavioral claim must be
checked against the real running system, not a code read: every finding
below was measured against the actual rendered engine in a real headless
browser (Playwright/Chromium), not inferred from the CSS source. The
measurement scripts are not part of the shipped product; they were used
to produce the numbers in this ledger and to validate the fixes, and the
durable regression coverage they informed now lives in
`tests/survival/accessibility-sweep.js`.

---

## 1. Findings and corrections

### 1.1 Primary action button failed WCAG 2.2 AA color contrast (fixed)

**Finding.** `.mv-btn` (the primary button used for "Next: Alliances",
"Claim Selected", "Start the Shelter," and nearly every other primary
action in the game) rendered white text on a
`linear-gradient(135deg,#4f8cff,#9b6bff)` background. Measuring actual
contrast against both resolved gradient stops (not a single-color guess,
since a gradient has no one "background color"):
- `#4f8cff`: white-on-this-stop contrast ratio **3.22:1**
- `#9b6bff`: white-on-this-stop contrast ratio **3.53:1**

Both are below the WCAG 2.2 AA minimum of **4.5:1** for normal-size text
(16px bold does not qualify as "large text," which needs 18.66px bold or
24px regular). This was the single highest-impact finding: the button
style this touches is used dozens of times across the entire game.

**Fix.** Deepened the gradient to `linear-gradient(135deg,#2563eb,#7c3aed)`
-- the same blue-to-purple hue family, just a richer, darker version.
Re-measured against both new stops:
- `#2563eb`: **5.17:1**
- `#7c3aed`: **5.70:1**

Both now clear 4.5:1 with headroom. Locked in by
`accessibility-sweep.js`, which checks both gradient stops directly
(computed from `getComputedStyle`, not hand-picked colors) so a future
color change can't silently regress this.

### 1.2 The engine had no background or box-sizing of its own (fixed)

**Finding.** `.mv`'s stylesheet defined a `--bg` custom property
(`#0d1128`) but never actually applied it as a `background` anywhere.
The dark backdrop every screenshot and every contrast calculation in this
game has ever depended on came entirely from the *host page* (Solar's
`#feast-games-overlay` and LoadPlay's `body`), never from the engine
itself. Likewise, `box-sizing: border-box` was never set by the engine,
relying entirely on the host page's own global reset. Measured directly:
loading the engine in a bare page with neither of these host-supplied
rules renders light-gray text on a plain white background -- an
accidental, undocumented dependency, not a guarantee. See the before/after
screenshots in section 4 for what this looked like in practice.

**Fix.** `.mv` now sets its own `background: var(--bg)` and
`box-sizing: border-box` (and `.mv *{box-sizing:border-box}`), so the
contrast and touch-target guarantees elsewhere in this ledger hold
regardless of what page the engine is ever embedded in next, not just the
two pages it happens to live in today. Verified by
`accessibility-sweep.js` reading both computed values directly off the
live `.mv` element.

### 1.3 Two controls fell short of the 44x44 CSS px touch-target target (fixed)

**Finding.** Measuring actual rendered `getBoundingClientRect()` sizes
(not CSS source padding math) for every button, card, and form control on
ten real screens:
- The team-size `<select>` on the setup screen measured **43px tall**
  (1px under 44, from `padding:11px`).
- The segmented-choice buttons (`.mv-seg button`, used for store policies,
  trade stakes, and trust responses in Moral Mode) measured well under
  44px tall (from `padding:10px 4px` with a 13px font).

Everything else measured (`.mv-btn`, `.mv-card`, the team-name `<input>`)
already met 44x44.

**Fix.** Bumped `.mv-in`/`.mv-sel` padding to 13px and `.mv-seg button`
padding to `13px 4px`, and added explicit `min-height: 44px` to
`.mv-btn`, `.mv-card`, `.mv-in`/`.mv-sel`, and `.mv-seg button` so the
guarantee doesn't depend on padding-plus-line-height arithmetic holding
up under a future font change. Re-measured: zero controls under 44x44
across every screen checked (see section 3).

### 1.4 Three form controls had no accessible name (fixed)

**Finding.** WCAG 2.2 4.1.2 (Name, Role, Value) requires every form
control to have a programmatic name a screen reader can announce --
adjacent visible text is not enough unless it is actually associated
with the control. Three controls had only adjacent text, no
`aria-label`/`aria-labelledby`/`<label>`:
- The team-name `<input>` on the setup screen (relied on its own current
  value as the only hint of its purpose).
- The team-size `<select>` on the setup screen.
- The automated-opponent-count `<select>` (Single Player setup).
- The per-team alliance `<select>` (Alliances screen).

**Fix.** Added a specific `aria-label` to each (e.g. `"Team 2 name"`,
`"Team 2 player count"`, `"Number of automated opponents"`,
`"{team name} alliance"`). Verified by `accessibility-sweep.js`, which
checks every `input`/`select` on the setup screen has a real
`aria-label`.

### 1.5 Already passing, verified rather than assumed

- **Keyboard activation of cards** (`role="button"`, `tabindex="0"`,
  Enter/Space handling) -- already fixed in an earlier round (DEF-001
  era) and still covered by the pre-existing `accessibility-check.js`;
  re-confirmed still working this round.
- **Tab order** -- only `tabindex="0"` is used anywhere in the engine, so
  natural DOM order governs focus order; no custom positive tabindex
  values create a confusing jump.
- **Non-color-dependent indicators** -- every `.mv-box.good`/`.mv-box.bad`
  (color-coded outcome boxes) always carries its own explicit outcome
  text ("No loss," "Health -1," a specific achievement name, a specific
  score), confirmed by reading every call site that sets these classes;
  color is never the only signal.
- **Semantic markup** -- every element with an `onclick` handler is
  either a real `<button>` or carries `role="button"` + `tabindex` +
  keyboard handling; checked programmatically across every screen
  visited, zero violations found.
- **No niqqud/no emoji/etc.** -- not applicable to this file; this audit
  is scoped to Survival's own engine, not ACR content rules.

### 1.6 Already correct, honest nuance recorded rather than invented

- **Reduced motion (WCAG 2.3.3)** -- not applicable. The engine contains
  **zero** CSS `transition`, `animation`, or `@keyframes` rules (checked
  by grep across the whole file); there is nothing to gate behind
  `prefers-reduced-motion`, so no such rule was added. Adding one with
  nothing for it to suppress would be a no-op change, not a real fix.
- **VoiceOver compatibility** -- this environment cannot run real
  VoiceOver (it requires physical Apple hardware/Safari). What was
  verified instead, directly, is every building block VoiceOver depends
  on: real `<button>`/`<select>`/`<input>` elements (not a `<div>` with a
  click handler and nothing else), a real `<h2>` heading on every screen,
  `aria-pressed` state on every toggle-like control, and now a real
  `aria-label` on every form control (section 1.4). This is reported as
  what it is -- strong supporting evidence, not a substitute for an
  actual on-device VoiceOver pass. See section 5.

---

## 2. New accessibility features added

Per the Stage F requirements for adjustable text size and optional
offline read-aloud, a small, consistent toolbar (`mv-a11y-bar`) now
renders at the top of every single screen -- in the same place every
time (WCAG 2.2 3.2.3, Consistent Navigation), rather than scattered
per-screen controls that would add a new navigation path to learn on top
of the game itself.

- **Large Text / Normal Text toggle.** Every font-size in the stylesheet
  now reads `calc(Npx * var(--scale))`; the toggle sets `--scale` to
  `1.25` (persisted in `localStorage`, carried across every screen for
  the rest of that device's sessions) or back to `1`. Verified directly:
  toggling moved the heading from 20px to exactly 25px (1.25x, matching
  the design), and the new size held after navigating to a different
  screen without re-toggling.
- **Read This Screen Aloud.** Feature-detected (`'speechSynthesis' in
  window`); only shown when available, never a broken button on a
  platform without it. Uses the device's own built-in
  `SpeechSynthesis` API -- the same offline, on-device text-to-speech
  iPad Safari already ships -- never a network call and never an AI/ML
  service, consistent with the project's standing no-runtime-AI-dependency
  rule. Verified directly: activating it actually speaks the current
  screen's real visible text (confirmed via a speech-API spy in the
  test), not a canned placeholder.
- Both toolbar buttons themselves measure a real 44x44 (confirmed in the
  same sweep that checked every other control), and both are included in
  the contrast sampling in section 3.

These two controls, together, are this round's answer to requirement #2's
"adjustable text sizes" and "optional offline read-aloud functionality,"
and requirement #4's "difficult to master, easy to navigate" --
neither changes a single gameplay number, mechanic, or piece of
educational content.

---

## 3. Measured results (real numbers, not estimates)

Screens measured directly, each on an iPad-sized viewport
(1024x768 landscape or 768x1024 portrait, matching real iPad dimensions):
location pick, How to Play (rules), Achievements and Field Notes,
Alliances, Crew reveal, "Pass the iPad" interstitial, Claim Stores,
Search the Shelves, Propose a Trade, the daily Reckoning, a forced Raid
event, and (Moral Mode) the location-pick/setup flow on a portrait
viewport.

| Check | Result |
|---|---|
| Touch targets under 44x44 CSS px | **0** (out of every button, card, select, and the two new toolbar controls measured across all screens above) |
| Color-contrast combinations sampled (unique foreground/background/class pairs) | **18**, all measured against the real computed background -- including both stops of every gradient background found |
| Color-contrast failures (below 4.5:1 normal text / 3:1 large text) | **0** (1 before the section 1.1 fix) |
| Horizontal overflow (`scrollWidth > innerWidth`) at any measured viewport | **0** |
| Elements with an `onclick` handler that are not a real button or a fully keyboard-accessible `role="button"` | **0** |
| Form controls without an accessible name | **0** (4 before the section 1.4 fix) |

Two screens -- the "Someone Is At Your Door" visitor event and Moral
Mode's "Store Policies" screen -- were not independently captured in this
measurement pass (a test-script timing issue, not an engine issue: both
use only CSS classes -- `mv-box`, `mv-seg`, `mv-sm`, `mv-ct` -- already
measured clean on other screens, confirmed by reading their own render
functions directly rather than assuming). Reported honestly rather than
silently dropped: no new, unmeasured class is introduced on either
screen.

---

## 4. Before / after

A visual comparison, iPad portrait (834x1194), the Mall's setup screen,
served from the real engine file before and after this round's fixes
(the "before" copy is the exact file content from
`backup/2026-12-04-solar-v121-loadplay-v83-stage-f-start`, not a
recreation):

- **Before**: no engine-supplied background (section 1.2) -- light text
  on a plain white page -- and the primary button's lighter gradient
  stop failing contrast (section 1.1).
- **After**: the engine's own dark background applies regardless of
  host page, the primary button's deeper gradient clears 4.5:1 at both
  stops, and the new accessibility toolbar is visible at the top.
- **After, Large Text enabled**: every heading and label scaled 1.25x,
  toggle button showing its pressed state.

(Screenshots sent alongside this report.)

---

## 5. Outstanding physical-device and human accessibility testing

Per the standing project rule, none of the above substitutes for actual
human and physical-device testing. Specifically still outstanding,
unchanged by this round:

- **Real on-device VoiceOver pass on iPad Safari.** This audit verified
  every structural building block VoiceOver needs (section 1.6), but
  only a real device run confirms the actual spoken experience, reading
  order, and any VoiceOver-specific quirk this environment cannot
  reproduce.
- **Real dyslexic-reader feedback** on the Large Text toggle's actual
  usefulness and the read-aloud voice's clarity -- this audit confirmed
  both *work*, not that they are the right tuning (1.25x scale, the
  device's default voice) for a real reader.
- **Physical touch-target testing on an actual iPad** (finger, not a
  mouse or a headless browser's synthetic pointer) -- the 44x44
  CSS-pixel measurement is the correct proxy per Apple's own Human
  Interface Guidelines, but only a real thumb confirms it in practice.
- **Real VoiceOver/Switch Control users' experience of the toolbar's
  placement** -- is being first on every screen (by design, for
  discoverability) ever an annoyance for someone swiping through every
  element on a familiar screen repeatedly? Worth a real user's opinion,
  not assumed either way here.

Human playtesting generally remains deferred, not waived, per the
project's standing rule -- this section names what is specific to
accessibility on top of that general deferral.
