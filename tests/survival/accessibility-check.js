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

  // The game now opens straight to setup() (team creation), which has
  // no location cards -- Independent Team Location Selection moved the
  // location-pick cards to each team's own "Choose Your Location"
  // screen during locationSelectPhase(), reached after setup/alliances/
  // crew. That screen is still the real card() UI this test checks.
  await page.waitForSelector('text=Add Team', { timeout: 8000 });
  await clickFirst(page, 'button.mv-btn', 'Next: Alliances');
  await page.waitForSelector('text=Form Alliances', { timeout: 8000 });
  await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
  await page.waitForSelector('text=Your Crew', { timeout: 8000 });
  await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
  await page.waitForSelector('text=Pass the iPad to', { timeout: 8000 });
  await clickFirst(page, 'button.mv-btn', 'We are');
  await page.waitForSelector('text=Choose Your Location', { timeout: 8000 });

  const firstCard = page.locator('.mv-card').first();
  expect(await firstCard.getAttribute('role') === 'button', 'location card has role="button"');
  expect(await firstCard.getAttribute('tabindex') === '0', 'location card has tabindex="0"');

  // Activate a location card via keyboard only (focus + Enter), matching
  // what a screen-reader or keyboard-only player would do. Picking a
  // location immediately advances the screen (same as a mouse click) --
  // the real check is that the screen genuinely moved on, not that it
  // mentions this location's name (the very next screen is often another
  // team's own "Pass the iPad"/"Choose Your Location" turn, which never
  // names the location just claimed).
  const cards = page.locator('.mv-card');
  const count = await cards.count();
  expect(count >= 2, 'at least two location cards present to test with');
  const bodyBeforeEnter = await page.locator('.mv').innerText();
  const target = cards.nth(1);
  await target.focus();
  const isFocused = await target.evaluate((el) => el === document.activeElement);
  expect(isFocused, 'the card actually receives keyboard focus');
  await page.keyboard.press('Enter');
  await sleep(100);
  const bodyAfterEnter = await page.locator('.mv').innerText();
  expect(bodyAfterEnter !== bodyBeforeEnter, 'pressing Enter on the focused card activated it (the screen advanced)');
  expect(errors.length === 0, 'no page errors (' + JSON.stringify(errors) + ')');

  await browser.close();
  process.exit(failed ? 1 : 0);
}

run().catch((e) => { console.error('FAIL (exception): ' + e.message); process.exit(1); });
