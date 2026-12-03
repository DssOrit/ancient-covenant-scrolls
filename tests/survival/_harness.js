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

module.exports = { chromium, newEnginePage, clickFirst, sleep };
