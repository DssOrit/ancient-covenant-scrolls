// Regression test for DEF-001 (Survival audit, Dec 2026): a same-tick
// double click on the claim-confirm button used to duplicate the acting
// team's claim and silently skip the next team's entire claim turn.
// Fixed by tagging every act()-registered handler with the render
// generation it was built for, and rejecting a dispatch whose generation
// no longer matches the live screen (see mall-engine.js, R()/act()/h()).
const { chromium, newEnginePage, clickFirst, sleep, handleLocationSelect } = require('./_harness.js');

async function run() {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', headless: true });
  const { page, errors } = await newEnginePage(browser, { mode: 'strategy', title: 'T' });
  let failed = false;

  await page.waitForSelector('text=Choose where this shelter will be', { timeout: 8000 });
  await clickFirst(page, '.mv-card', 'The Mall');
  await clickFirst(page, 'button.mv-btn', 'Next: Alliances');
  await page.waitForSelector('text=Form Alliances', { timeout: 8000 });
  await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
  await page.waitForSelector('text=Your Crew', { timeout: 8000 });
  await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
  // Independent Team Location Selection: resolve Team 2's own pick
  // before the claim round can open.
  for (let g = 0; g < 5 && !(await page.locator('button.mv-btn', { hasText: 'Open the Claim Round' }).count()); g++) {
    if (await page.locator('text=Pass the iPad to').count()) { await clickFirst(page, 'button.mv-btn', 'We are'); await sleep(15); continue; }
    if (await handleLocationSelect(page)) continue;
  }
  await clickFirst(page, 'button.mv-btn', 'Open the Claim Round');
  await page.waitForSelector('text=Pass the iPad to', { timeout: 8000 });
  // Day-1 turn order is shuffled, so the team acting first is not
  // reliably "Team 1" -- capture its real name instead of assuming one.
  const firstTeamName = (await page.locator('.mv').innerText()).split('\n')[1];
  await clickFirst(page, 'button.mv-btn', 'We are');
  // The acting team's own specialist may have an unprompted NPC
  // initiative eligible before Claim Stores even renders -- decline it
  // generically so this double-click regression check (unrelated to
  // NPC behavior) is not at the mercy of which of the 13 specialists
  // random crew assignment happened to deal this team.
  for (let g = 0; g < 10 && await page.locator('button.mv-btn', { hasText: /Listen to|Not now/ }).count(); g++) {
    await clickFirst(page, 'button.mv-btn', 'Not now');
  }
  await page.waitForSelector('text=Claim Stores', { timeout: 8000 });

  const storeCard = page.locator('.mv-card:not(.taken)').filter({ hasNotText: 'Costs' }).first();
  const storeName = (await storeCard.innerText()).split('\n')[0];
  await storeCard.click();

  const confirmBtn = page.locator('button.mv-btn', { hasText: /Claim Selected|Pass This Round/ }).first();
  const handle = await confirmBtn.elementHandle();
  // Fire two click events back-to-back in the same tick, before any
  // await lets the DOM react to the first one -- this is what a fast
  // double-tap on a shared iPad can produce.
  await page.evaluate((el) => {
    el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  }, handle);
  await sleep(150);

  // Walk forward using only the normal flow handlers (no more raw
  // double-dispatch) until team 2 either gets, or fails to get, its own
  // Claim Stores screen.
  let guard = 0, sawTeam2Claim = false, claimedCount = 0;
  while (guard++ < 100 && !sawTeam2Claim) {
    const body = await page.locator('.mv').innerText();
    const claimHeading = body.match(/^(.+): Claim Stores/m);
    if (claimHeading && claimHeading[1] !== firstTeamName) {
      sawTeam2Claim = true;
      claimedCount = (body.match(new RegExp(storeName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length;
      break;
    }
    if (await page.locator('button.mv-btn', { hasText: /Listen to|Not now/ }).count()) { await clickFirst(page, 'button.mv-btn', 'Not now'); continue; }
    if (await page.locator('text=Search the Shelves').count()) { await clickFirst(page, 'button.mv-btn', 'Done Searching'); continue; }
    if (await page.locator('text=Pass the iPad to').count()) { await clickFirst(page, 'button.mv-btn', 'We are'); continue; }
    if (await handleLocationSelect(page)) continue;
    if (await page.locator('button.mv-btn', { hasText: /Claim Selected|Pass This Round/ }).count()) {
      await clickFirst(page, 'button.mv-btn', /Claim Selected|Pass This Round/); continue;
    }
    await sleep(20);
  }

  if (!sawTeam2Claim) {
    console.log('FAIL: the next team (not ' + firstTeamName + ') never reached its own Claim Stores screen (turn was skipped)');
    failed = true;
  } else {
    console.log('PASS: the next team reached its own Claim Stores screen (turn not skipped)');
  }
  if (claimedCount > 1) {
    console.log('FAIL: "' + storeName + '" appears claimed ' + claimedCount + ' times (expected 1 -- duplicate claim)');
    failed = true;
  } else if (sawTeam2Claim) {
    console.log('PASS: "' + storeName + '" claimed exactly once');
  }
  if (errors.length) {
    console.log('FAIL: page errors: ' + JSON.stringify(errors));
    failed = true;
  }

  await browser.close();
  process.exit(failed ? 1 : 0);
}

run().catch((e) => { console.error('FAIL (exception): ' + e.message); process.exit(1); });
