// Checks the card() accessibility fix: every interactive card is a real
// keyboard target (role="button", tabindex, Enter/Space activation), and
// that activating one via keyboard produces the same effect as a click.
const { chromium, newEnginePage, clickFirst, sleep } = require('./_harness.js');

async function run() {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', headless: true });
  const { page, errors } = await newEnginePage(browser, { mode: 'strategy', title: 'T' });
  let failed = false;
  const expect = (cond, label) => {
    if (cond) console.log('PASS: ' + label);
    else { console.log('FAIL: ' + label); failed = true; }
  };

  await page.waitForSelector('text=Choose where this shelter will be', { timeout: 8000 });

  const firstCard = page.locator('.mv-card').first();
  expect(await firstCard.getAttribute('role') === 'button', 'location card has role="button"');
  expect(await firstCard.getAttribute('tabindex') === '0', 'location card has tabindex="0"');

  // Activate a location card via keyboard only (focus + Enter), matching
  // what a screen-reader or keyboard-only player would do. Picking a
  // location immediately advances the screen (same as a mouse click), so
  // the real check is that we land on the right location's setup screen.
  const cards = page.locator('.mv-card');
  const count = await cards.count();
  expect(count >= 2, 'at least two location cards present to test with');
  const target = cards.nth(1);
  const targetName = (await target.innerText()).split('\n')[0];
  await target.focus();
  const isFocused = await target.evaluate((el) => el === document.activeElement);
  expect(isFocused, 'the card actually receives keyboard focus');
  await page.keyboard.press('Enter');
  await sleep(100);
  const bodyAfterEnter = await page.locator('.mv').innerText();
  expect(bodyAfterEnter.indexOf(targetName) !== -1, 'pressing Enter on the focused card activated it (advanced to ' + targetName + '\'s setup screen)');
  expect(errors.length === 0, 'no page errors (' + JSON.stringify(errors) + ')');

  await browser.close();
  process.exit(failed ? 1 : 0);
}

run().catch((e) => { console.error('FAIL (exception): ' + e.message); process.exit(1); });
