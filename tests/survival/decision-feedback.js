// Plan Section 8: "Decision feedback" -- a presentation-layer pass over
// existing mechanics, not new mechanics. Verifies, against the real
// running engine, the two concrete gaps found this round where an
// outcome was silently applied with nothing shown confirming it:
// accepting an NPC initiative, and using a Clever Idea during claiming.
// Also verifies the common case (claiming a store with no idea
// involved) still needs zero extra screens -- no regression for the
// overwhelming majority of claims.
const { chromium, newEnginePage, clickFirst, sleep } = require('./_harness.js');

async function toClaimScreen(page) {
  let guard = 0;
  while (guard++ < 30) {
    if (await page.locator('text=Claim Stores').count()) return;
    if (await page.locator('button.mv-btn', { hasText: 'Open the Claim Round' }).count()) { await clickFirst(page, 'button.mv-btn', 'Open the Claim Round'); await sleep(15); continue; }
    if (await page.locator('text=Pass the iPad to').count()) { await clickFirst(page, 'button.mv-btn', 'We are'); await sleep(15); continue; }
    if (await page.locator('button.mv-btn', { hasText: /Listen to|Not now/ }).count()) { await clickFirst(page, 'button.mv-btn', 'Not now'); continue; }
    await sleep(15);
  }
}

async function run() {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', headless: true });
  let failed = false;
  const expect = (cond, label) => {
    if (cond) console.log('PASS: ' + label);
    else { console.log('FAIL: ' + label); failed = true; }
  };

  // --- Part 1: accepting the Farmer's initiative, on its first offer,
  // shows its specific acceptNote before continuing. Declining, on its
  // first offer in a separate game, shows no such screen -- checked
  // separately rather than decline-then-accept in one game, since
  // declining raises how urgent the trigger must be to fire again
  // (intentional "stops nagging" behavior), making that combination
  // unreliable within a short run. ---
  async function playToFarmerOffer(page) {
    let guard = 0, claimedFarmStand = false;
    while (guard++ < 400) {
      const body = await page.locator('.mv').innerText();
      if (/the Farmer/.test(body) && await page.locator('button.mv-btn', { hasText: 'Listen to the Farmer' }).count()) return true;
      if (await page.locator('button.mv-btn', { hasText: 'Open the Claim Round' }).count()) { await clickFirst(page, 'button.mv-btn', 'Open the Claim Round'); await sleep(15); continue; }
      if (await page.locator('text=Search the Shelves').count()) { await clickFirst(page, 'button.mv-btn', 'Done Searching'); await sleep(15); continue; }
      if (await page.locator('button.mv-btn', { hasText: /Listen to|Not now/ }).count()) { await clickFirst(page, 'button.mv-btn', 'Not now'); await sleep(15); continue; }
      if (await page.locator('text=Pass the iPad to').count()) { await clickFirst(page, 'button.mv-btn', 'We are'); await sleep(15); continue; }
      if (/Team 1: Claim Stores/.test(body) && !claimedFarmStand) {
        const card = page.locator('.mv-card:not(.taken)', { hasText: 'Farm Stand' }).first();
        if (await card.count()) { await card.click(); await sleep(15); claimedFarmStand = true; }
      }
      if (await page.locator('button.mv-btn', { hasText: /Claim Selected|Pass This Round/ }).count()) { await clickFirst(page, 'button.mv-btn', /Claim Selected|Pass This Round/); await sleep(15); continue; }
      if (await page.locator('text=Propose a Trade').count()) { await clickFirst(page, 'button.mv-btn', 'Skip Trading'); await sleep(15); continue; }
      if (await page.locator('text=Trade Offer').count()) { await clickFirst(page, 'button.mv-btn', 'Decline the Trade'); await sleep(15); continue; }
      if (await page.locator('button.mv-btn', { hasText: 'Turn Them Away' }).count()) { await clickFirst(page, 'button.mv-btn', 'Turn Them Away'); await sleep(15); continue; }
      if (await page.locator('button.mv-btn', { hasText: /Next Day|See the Outcome|Continue/ }).count()) { await clickFirst(page, 'button.mv-btn', /Next Day|See the Outcome|Continue/); await sleep(15); continue; }
      await sleep(15);
    }
    return false;
  }
  async function freshFarmerGame() {
    const { page, errors } = await newEnginePage(browser, {
      mode: 'strategy', title: 'T',
      forcedCrewPicks: ['farmer', 'lawyer'], forcedDepPicks: ['none', 'none'],
      forcedLocationPicks: ['school', 'school'], suppressRandomEvents: true
    });
    await page.waitForSelector('text=Add Team', { timeout: 8000 });
    await clickFirst(page, 'button.mv-btn', 'Next: Alliances');
    await page.waitForSelector('text=Form Alliances', { timeout: 8000 });
    await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
    await page.waitForSelector('text=Your Crew', { timeout: 8000 });
    await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
    return { page, errors };
  }
  {
    const { page, errors } = await freshFarmerGame();
    const gotOffer = await playToFarmerOffer(page);
    expect(gotOffer, "Part 1a: the Farmer's initiative appeared");
    let sawConfirm = false;
    if (gotOffer) {
      await clickFirst(page, 'button.mv-btn', 'Listen to the Farmer');
      await sleep(30);
      const confirmBody = await page.locator('.mv').innerText();
      sawConfirm = /^Team 1: the Farmer$/m.test(confirmBody) && /Brought in the harvest at no cost\. The farmland idea is now in effect for the rest of the game\./.test(confirmBody)
        && (await page.locator('button.mv-btn', { hasText: 'Continue' }).count()) === 1;
      await clickFirst(page, 'button.mv-btn', 'Continue');
      await sleep(20);
      const afterBody = await page.locator('.mv').innerText();
      expect(!/^Team 1: the Farmer$/m.test(afterBody) || !/Brought in the harvest/.test(afterBody), 'Part 1a: Continue actually advances past the confirmation screen');
    }
    expect(sawConfirm, "Part 1a: accepting shows the Farmer's own specific acceptNote text, with exactly one Continue button");
    expect(errors.length === 0, 'Part 1a: no page errors (' + JSON.stringify(errors) + ')');
    await page.close();
  }
  {
    const { page, errors } = await freshFarmerGame();
    const gotOffer = await playToFarmerOffer(page);
    expect(gotOffer, "Part 1b: the Farmer's initiative appeared");
    let sawDeclineConfirm = true;
    if (gotOffer) {
      await clickFirst(page, 'button.mv-btn', 'Not now');
      await sleep(20);
      const afterBody = await page.locator('.mv').innerText();
      sawDeclineConfirm = /Brought in the harvest/.test(afterBody);
    }
    expect(gotOffer && !sawDeclineConfirm, 'Part 1b: declining shows no acknowledgment screen (nothing changed to confirm)');
    expect(errors.length === 0, 'Part 1b: no page errors (' + JSON.stringify(errors) + ')');
    await page.close();
  }

  // --- Part 2: using a Clever Idea during claiming shows an "Idea
  // Confirmed" screen naming the idea and its gain before continuing. ---
  {
    const { page, errors } = await newEnginePage(browser, {
      mode: 'strategy', title: 'T',
      forcedCrewPicks: ['lawyer', 'lawyer'], forcedDepPicks: ['none', 'none'],
      forcedLocationPicks: ['school', 'school'], suppressRandomEvents: true
    });
    await page.waitForSelector('text=Add Team', { timeout: 8000 });
    await clickFirst(page, 'button.mv-btn', 'Next: Alliances');
    await page.waitForSelector('text=Form Alliances', { timeout: 8000 });
    await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
    await page.waitForSelector('text=Your Crew', { timeout: 8000 });
    await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
    await toClaimScreen(page);

    const storeCard = page.locator('.mv-card:not(.taken)', { hasText: 'Farm Stand' }).first();
    expect(await storeCard.count() === 1, 'Part 2: Farm Stand is available to claim');
    await storeCard.click();
    await sleep(15);
    const ideaCard = page.locator('.mv-card:not(.taken)', { hasText: 'Harvest the surrounding farmland' }).first();
    expect(await ideaCard.count() === 1, 'Part 2: the Harvest idea is offered alongside the store');
    await ideaCard.click();
    await sleep(15);
    await clickFirst(page, 'button.mv-btn', /Claim Selected|Pass This Round/);
    await sleep(30);
    const confirmBody = await page.locator('.mv').innerText();
    expect(/Idea Confirmed/.test(confirmBody), 'Part 2: an "Idea Confirmed" screen appears after claiming with an idea selected');
    expect(/Harvest the surrounding farmland: Food 2, for the rest of the game\./.test(confirmBody), "Part 2: the confirmation names the idea and its actual gain");
    expect((await page.locator('button.mv-btn', { hasText: 'Continue' }).count()) === 1, 'Part 2: exactly one Continue button is offered');
    await clickFirst(page, 'button.mv-btn', 'Continue');
    await sleep(20);
    const afterBody = await page.locator('.mv').innerText();
    expect(!/Idea Confirmed/.test(afterBody), 'Part 2: Continue actually advances past the confirmation screen');
    expect(errors.length === 0, 'Part 2: no page errors (' + JSON.stringify(errors) + ')');
    await page.close();
  }

  // --- Part 3: claiming a store with no idea involved shows no extra
  // screen at all -- the common case is completely unaffected. ---
  {
    const { page, errors } = await newEnginePage(browser, {
      mode: 'strategy', title: 'T',
      forcedCrewPicks: ['lawyer', 'lawyer'], forcedDepPicks: ['none', 'none'],
      forcedLocationPicks: ['mall', 'mall'], suppressRandomEvents: true
    });
    await page.waitForSelector('text=Add Team', { timeout: 8000 });
    await clickFirst(page, 'button.mv-btn', 'Next: Alliances');
    await page.waitForSelector('text=Form Alliances', { timeout: 8000 });
    await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
    await page.waitForSelector('text=Your Crew', { timeout: 8000 });
    await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
    await toClaimScreen(page);

    const anyCard = page.locator('.mv-card:not(.taken)').first();
    await anyCard.click();
    await sleep(15);
    await clickFirst(page, 'button.mv-btn', /Claim Selected|Pass This Round/);
    await sleep(30);
    const afterBody = await page.locator('.mv').innerText();
    expect(!/Idea Confirmed/.test(afterBody), 'Part 3: claiming a store with no idea involved never shows the Idea Confirmed screen');
    expect(errors.length === 0, 'Part 3: no page errors (' + JSON.stringify(errors) + ')');
    await page.close();
  }

  await browser.close();
  process.exit(failed ? 1 : 0);
}
run().catch((e) => { console.error(e.stack); process.exit(1); });
