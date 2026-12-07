// Shared harness: load the real Solar copy of the Survival engine into a
// blank page (not the Solar app's own UI), so these tests exercise the
// actual shipped engine file rather than a copy. Run an http.server from
// the repo root on port 8123 first (see README.md).
const { chromium } = require('playwright');

async function newEnginePage(browser, opts) {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('http://localhost:8123/tests/survival/harness.html', { waitUntil: 'load' });
  await page.evaluate((o) => {
    window.__game = window.MallEngine.create(Object.assign(
      { root: document.getElementById('app'), setLabel: function () {} }, o));
    window.__game.open();
  }, opts || { mode: 'strategy', title: 'Test' });
  return { page, errors };
}

async function clickFirst(page, selector, text) {
  const el = page.locator(selector, { hasText: text }).first();
  await el.waitFor({ timeout: 8000 });
  await el.click();
}

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

// Independent Team Location Selection (2026-12-05, extended 2026-12-06
// to cover every team including Team 1 -- see the engine's own
// locationSelectPhase() comment): every test that walks through "Start
// the Shelter" on the Crew screen now lands on a "<Team>: Choose Your
// Location" card screen for EVERY human team, Team 1 included, in a
// freshly randomized order (automated teams resolve silently, so a
// Single Player game against automated opponents only shows this to
// its one human team). The "Pass the iPad to <Team>" transition in
// front of it already matches every existing test's own generic "Pass
// the iPad to" + "We are" handler unchanged -- only the card screen
// itself needs this helper. Call it inside any test's existing
// per-screen loop, right alongside its other generic handlers, to
// resolve it. Returns true if it handled the screen (so a caller's
// loop can `continue`), false otherwise.
//
// Pass `wantName` when a test needs a SPECIFIC location claimed by
// *some* team (team order is randomized, so which team ends up there
// is no longer pinned to "whichever team goes first"): tries the
// named card first, falling back to the first available card once
// that location has already been claimed (by this call or any
// earlier one), so every other team's turn still resolves normally.
// Omit it to keep the original "first available, don't care which"
// behavior every existing caller already relies on.
async function handleLocationSelect(page, wantName) {
  if (await page.locator('text=Choose Your Location').count()) {
    var card = null;
    if (wantName) {
      var exact = new RegExp('^' + wantName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$');
      var named = page.locator('.mv-card:not(.taken)').filter({ has: page.locator('.mv-ct', { hasText: exact }) }).first();
      if (await named.count()) card = named;
    }
    if (!card) card = page.locator('.mv-card:not(.taken)').first();
    if (await card.count()) { await card.click(); await sleep(20); return true; }
  }
  return false;
}

// For a test that needs a SPECIFIC named team at a SPECIFIC location
// (not just "some team, don't care which" -- handleLocationSelect's
// own `wantName` already covers that simpler case safely): resolves
// every team's own "Choose Your Location" screen as the randomized
// per-team loop reaches it. `picks` maps team name -> wanted location
// name. A team not named in `picks` never grabs a location reserved
// for a team whose own turn hasn't come up yet -- otherwise, whichever
// team's turn happens to come first could grab a reserved location via
// a naive "first available" fallback before the team it was meant for
// ever gets a turn (confirmed as a real, reproducible flake this way
// before this reservation check was added).
async function resolveTeamLocations(page, picks) {
  const reserved = new Set(Object.values(picks));
  let guard = 0;
  while (guard++ < 30) {
    if (await page.locator('button.mv-btn', { hasText: 'Open the Claim Round' }).count()) return;
    if (await page.locator('text=Pass the iPad to').count()) { await clickFirst(page, 'button.mv-btn', 'We are'); await sleep(10); continue; }
    if (await page.locator('text=Choose Your Location').count()) {
      const body = await page.locator('.mv').innerText();
      const m = body.match(/^(.+): Choose Your Location/m);
      const want = m && picks[m[1]];
      let card = null;
      if (want) {
        const exact = new RegExp('^' + want.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$');
        const named = page.locator('.mv-card:not(.taken)').filter({ has: page.locator('.mv-ct', { hasText: exact }) }).first();
        if (await named.count()) card = named;
      }
      if (!card) {
        const cards = page.locator('.mv-card:not(.taken)');
        const n = await cards.count();
        for (let i = 0; i < n; i++) {
          const txt = (await cards.nth(i).locator('.mv-ct').innerText()).trim();
          if (!reserved.has(txt) || txt === want) { card = cards.nth(i); break; }
        }
        if (!card && n) card = cards.first(); // safety only: every location reserved
      }
      if (card && (await card.count())) { await card.click(); await sleep(20); continue; }
    }
    await sleep(15);
  }
}

module.exports = { chromium, newEnginePage, clickFirst, sleep, handleLocationSelect, resolveTeamLocations };
