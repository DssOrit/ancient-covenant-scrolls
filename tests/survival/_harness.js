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

// Independent Team Location Selection (2026-12-05): every test that walks
// through "Start the Shelter" on the Crew screen can now land on a
// "<Team>: Choose Your Location" card screen for each team after the
// first (human teams only -- automated teams resolve silently, so a
// Single Player game against automated opponents never shows this). The
// "Pass the iPad to <Team>" transition in front of it already matches
// every existing test's own generic "Pass the iPad to" + "We are"
// handler unchanged -- only the card screen itself is new. Call this
// inside any test's existing per-screen loop, right alongside its other
// generic handlers, to resolve it. Returns true if it handled the
// screen (so a caller's loop can `continue`), false otherwise.
async function handleLocationSelect(page) {
  if (await page.locator('text=Choose Your Location').count()) {
    const card = page.locator('.mv-card:not(.taken)').first();
    if (await card.count()) { await card.click(); await sleep(20); return true; }
  }
  return false;
}

module.exports = { chromium, newEnginePage, clickFirst, sleep, handleLocationSelect };
