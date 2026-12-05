// Smoke test for the core day loop, so a broken screen transition is
// caught automatically instead of relying on manual play.
const { chromium, newEnginePage, clickFirst, sleep, handleLocationSelect } = require('./_harness.js');

async function run() {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', headless: true });
  const { page, errors } = await newEnginePage(browser, { mode: 'strategy', title: 'T' });
  let failed = false;
  const expect = (cond, label) => {
    if (cond) console.log('PASS: ' + label);
    else { console.log('FAIL: ' + label); failed = true; }
  };

  await page.waitForSelector('text=Choose where this shelter will be', { timeout: 8000 });
  await clickFirst(page, '.mv-card', 'The Mall');
  await clickFirst(page, 'button.mv-btn', 'Next: Alliances');
  expect(await page.locator('text=Form Alliances').count() > 0, 'alliances screen reached');

  await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
  expect(await page.locator('text=Your Crew').count() > 0, 'crew screen reached');

  await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
  // Independent Team Location Selection: Team 2 now gets its own real
  // pick before the claim round can open -- resolve any number of
  // "Pass the iPad to"/location-pick screens for it first.
  for (let g = 0; g < 5 && !(await page.locator('button.mv-btn', { hasText: 'Open the Claim Round' }).count()); g++) {
    if (await page.locator('text=Pass the iPad to').count()) { await clickFirst(page, 'button.mv-btn', 'We are'); await sleep(15); continue; }
    if (await handleLocationSelect(page)) continue;
  }
  await clickFirst(page, 'button.mv-btn', 'Open the Claim Round');
  await page.waitForSelector('text=Pass the iPad to', { timeout: 8000 });
  await clickFirst(page, 'button.mv-btn', 'We are');
  // Team 1's own specialist may have an unprompted NPC initiative
  // eligible before Claim Stores even renders -- decline it generically,
  // since this smoke test is unrelated to NPC behavior and must not
  // depend on which of the 13 specialists random crew assignment dealt.
  for (let g = 0; g < 10 && await page.locator('button.mv-btn', { hasText: /Listen to|Not now/ }).count(); g++) {
    await clickFirst(page, 'button.mv-btn', 'Not now');
  }
  expect(await page.locator('text=Claim Stores').count() > 0, 'team 1 claim screen reached');

  const storeCard = page.locator('.mv-card:not(.taken)').filter({ hasNotText: 'Costs' }).first();
  await storeCard.click();
  await clickFirst(page, 'button.mv-btn', /Claim Selected|Pass This Round/);

  // Walk the rest of day 1 through to the reckoning using only normal
  // flow handlers, same pattern as the prior sessions' exploratory scripts.
  let guard = 0, sawReckoning = false;
  while (guard++ < 150) {
    if (await page.locator('h2', { hasText: /^Reckoning: Day/ }).count()) { sawReckoning = true; break; }
    if (await page.locator('button.mv-btn', { hasText: /Listen to|Not now/ }).count()) { await clickFirst(page, 'button.mv-btn', 'Not now'); continue; }
    if (await page.locator('text=Search the Shelves').count()) { await clickFirst(page, 'button.mv-btn', 'Done Searching'); continue; }
    if (await page.locator('button.mv-btn', { hasText: /Claim Selected|Pass This Round/ }).count()) { await clickFirst(page, 'button.mv-btn', /Claim Selected|Pass This Round/); continue; }
    if (await page.locator('text=Pass the iPad to').count()) { await clickFirst(page, 'button.mv-btn', 'We are'); continue; }
    if (await handleLocationSelect(page)) continue;
    if (await page.locator('text=Propose a Trade').count()) { await clickFirst(page, 'button.mv-btn', 'Skip Trading'); continue; }
    if (await page.locator('h2', { hasText: /: Raid$/ }).count()) { await clickFirst(page, 'button.mv-btn', 'Continue'); continue; }
    if (await page.locator('text=Someone Is At Your Door').count()) { await clickFirst(page, 'button.mv-btn', 'Turn Them Away'); continue; }
    await sleep(20);
  }
  expect(sawReckoning, 'day 1 reached its reckoning without getting stuck');
  expect(errors.length === 0, 'no page errors during the run (' + JSON.stringify(errors) + ')');

  await browser.close();
  process.exit(failed ? 1 : 0);
}

run().catch((e) => { console.error('FAIL (exception): ' + e.message); process.exit(1); });
