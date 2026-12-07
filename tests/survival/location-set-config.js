// Plan Section 2 & 3: "Three location-set configurations (Single /
// Multiple / Random)". Verifies, against the real running engine:
// Multiple (the default) lets the host narrow the 6 real locations
// down to a chosen subset of at least 2, and the per-team pick only
// ever offers cards from within that subset; Single puts every team
// at the same one host-picked location, sharing its one store catalog,
// with nothing left to explore; Random narrows the set itself the same
// way Multiple's host-narrowed set does, and every pick still comes
// from within that narrowed set.
const { chromium, newEnginePage, clickFirst, sleep } = require('./_harness.js');

async function toSetup(page) {
  await page.waitForSelector('text=Add Team', { timeout: 8000 });
}

async function toDayScreen(page) {
  let guard = 0;
  while (guard++ < 40) {
    if (await page.locator('button.mv-btn', { hasText: 'Open the Claim Round' }).count()) return;
    if (await page.locator('text=Pass the iPad to').count()) { await clickFirst(page, 'button.mv-btn', 'We are'); await sleep(10); continue; }
    if (await page.locator('text=Choose Your Location').count()) {
      const card = page.locator('.mv-card:not(.taken)').first();
      if (await card.count()) { await card.click(); await sleep(20); continue; }
    }
    if (await page.locator('button.mv-btn', { hasText: 'Start the Shelter' }).count()) { await clickFirst(page, 'button.mv-btn', 'Start the Shelter'); await sleep(15); continue; }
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

  // --- Part 1: Multiple mode is the default; unchecking locations
  // narrows the pool; the minimum of 2 is enforced (the last two
  // checked locations cannot be unchecked). ---
  {
    const { page, errors } = await newEnginePage(browser, { mode: 'strategy', title: 'T' });
    await toSetup(page);
    const modeBtns = await page.locator('button.mv-btn', { hasText: /^Single Location$|^Multiple Locations$|^Random Locations$/ }).allInnerTexts();
    expect(modeBtns.length === 3, 'Part 1: all three location-set mode buttons present');
    expect((await page.locator('button.mv-btn', { hasText: /^✓ The/ }).count()) === 6, 'Part 1: Multiple mode defaults to all 6 locations checked');

    for (const name of ['✓ The Boarding School', '✓ The Mall', '✓ The Airport', '✓ The Hospital']) {
      await clickFirst(page, 'button.mv-btn', name);
      await sleep(15);
    }
    const bodyAt2 = await page.locator('.mv').innerText();
    expect(/✓ The Hotel/.test(bodyAt2) && /✓ The Military Base/.test(bodyAt2), 'Part 1: exactly the 2 un-clicked locations remain checked');
    expect((await page.locator('button.mv-btn', { hasText: /^✓ The/ }).count()) === 2, 'Part 1: only 2 locations checked after unchecking 4');

    const hotelBtn = page.locator('button.mv-btn', { hasText: '✓ The Hotel' });
    expect(await hotelBtn.isDisabled(), 'Part 1: a checked location is disabled (cannot uncheck) once only 2 remain');

    await clickFirst(page, 'button.mv-btn', 'Next: Alliances');
    await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
    await page.waitForSelector('text=Your Crew', { timeout: 8000 });
    await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
    let guard = 0, sawOtherLocation = false;
    while (guard++ < 40) {
      if (await page.locator('button.mv-btn', { hasText: 'Open the Claim Round' }).count()) break;
      if (await page.locator('text=Pass the iPad to').count()) { await clickFirst(page, 'button.mv-btn', 'We are'); await sleep(10); continue; }
      if (await page.locator('text=Choose Your Location').count()) {
        const cardTexts = (await page.locator('.mv-card:not(.taken) .mv-ct').allInnerTexts());
        if (cardTexts.some((t) => t !== 'The Hotel' && t !== 'The Military Base')) sawOtherLocation = true;
        const card = page.locator('.mv-card:not(.taken)').first();
        if (await card.count()) { await card.click(); await sleep(20); continue; }
      }
      await sleep(15);
    }
    expect(!sawOtherLocation, 'Part 1: the per-team pick screen only ever offered the 2 locations left checked');
    const dayBody = await page.locator('.mv').innerText();
    expect(/The Hotel/.test(dayBody) || /The Military Base/.test(dayBody), 'Part 1: Day 1 header names one of the 2 configured locations');
    expect(errors.length === 0, 'Part 1: no page errors (' + JSON.stringify(errors) + ')');
    await page.close();
  }

  // --- Part 2: Single mode puts every team at the same location and
  // leaves nothing to explore. ---
  {
    const { page, errors } = await newEnginePage(browser, { mode: 'strategy', title: 'T' });
    await toSetup(page);
    await clickFirst(page, 'button.mv-btn', 'Single Location');
    await sleep(15);
    expect(await page.locator('select[aria-label="Shared location"]').count() === 1, 'Part 2: a shared-location selector appears in Single mode');
    await clickFirst(page, 'button.mv-btn', 'Next: Alliances');
    await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
    await page.waitForSelector('text=Your Crew', { timeout: 8000 });
    await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
    let guard = 0, sawAnyLocationPickScreen = false;
    while (guard++ < 40) {
      if (await page.locator('button.mv-btn', { hasText: 'Open the Claim Round' }).count()) break;
      if (await page.locator('text=Pass the iPad to').count()) { await clickFirst(page, 'button.mv-btn', 'We are'); await sleep(10); continue; }
      if (await page.locator('text=Choose Your Location').count()) { sawAnyLocationPickScreen = true; }
      await sleep(15);
    }
    expect(!sawAnyLocationPickScreen, 'Part 2: Single mode skips the per-team location pick screen entirely');
    const dayBody = await page.locator('.mv').innerText();
    expect(/^Day 1 of 8 - The Mall$/m.test(dayBody), 'Part 2: Day 1 header names exactly one shared location (default: The Mall), no "and"');
    expect((dayBody.match(/Team \d+ - The Mall/g) || []).length === 2, 'Part 2: both teams are shown at the same shared location');
    await clickFirst(page, 'button.mv-btn', 'Open the Claim Round');
    await page.waitForSelector('text=Pass the iPad to', { timeout: 8000 });
    await clickFirst(page, 'button.mv-btn', 'We are');
    let claimGuard = 0;
    while (claimGuard++ < 10 && await page.locator('button.mv-btn', { hasText: /Listen to|Not now/ }).count()) {
      await clickFirst(page, 'button.mv-btn', 'Not now');
    }
    await page.waitForSelector('text=Claim Stores', { timeout: 8000 });
    const claimBody = await page.locator('.mv').innerText();
    expect(!/Explore/i.test(claimBody), 'Part 2: no "Explore" option is offered -- nothing is left unclaimed in Single mode');
    expect(errors.length === 0, 'Part 2: no page errors (' + JSON.stringify(errors) + ')');
    await page.close();
  }

  // --- Part 3: Random mode narrows the set itself (2-6 locations),
  // and the per-team pick only ever offers cards from that narrowed
  // set. ---
  {
    const { page, errors } = await newEnginePage(browser, { mode: 'strategy', title: 'T' });
    await toSetup(page);
    await clickFirst(page, 'button.mv-btn', 'Random Locations');
    await sleep(15);
    await clickFirst(page, 'button.mv-btn', 'Next: Alliances');
    await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
    await page.waitForSelector('text=Your Crew', { timeout: 8000 });
    await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
    let guard = 0, firstPoolSeen = null, consistentPool = true;
    while (guard++ < 40) {
      if (await page.locator('button.mv-btn', { hasText: 'Open the Claim Round' }).count()) break;
      if (await page.locator('text=Pass the iPad to').count()) { await clickFirst(page, 'button.mv-btn', 'We are'); await sleep(10); continue; }
      if (await page.locator('text=Choose Your Location').count()) {
        const taken = (await page.locator('.mv-card.taken .mv-ct').allInnerTexts());
        const available = (await page.locator('.mv-card:not(.taken) .mv-ct').allInnerTexts());
        const poolNow = taken.concat(available).sort();
        if (!firstPoolSeen) firstPoolSeen = poolNow;
        else if (JSON.stringify(poolNow) !== JSON.stringify(firstPoolSeen)) consistentPool = false;
        const card = page.locator('.mv-card:not(.taken)').first();
        if (await card.count()) { await card.click(); await sleep(20); continue; }
      }
      await sleep(15);
    }
    expect(!!firstPoolSeen && firstPoolSeen.length >= 2 && firstPoolSeen.length <= 6, 'Part 3: Random mode narrowed to a pool of 2-6 locations (' + (firstPoolSeen ? firstPoolSeen.length : 'none') + ')');
    expect(consistentPool, 'Part 3: the same narrowed pool is shown to every team’s own pick screen');
    const dayBody = await page.locator('.mv').innerText();
    expect(/^Day 1 of 8 - /m.test(dayBody), 'Part 3: Day 1 is reached normally after Random mode’s picks');
    expect(errors.length === 0, 'Part 3: no page errors (' + JSON.stringify(errors) + ')');
    await page.close();
  }

  // --- Part 4: Single Player with Single mode -- the human and every
  // automated opponent all land on the same shared location, and the
  // game completes a normal day without error. ---
  {
    const { page, errors } = await newEnginePage(browser, { mode: 'strategy', title: 'T' });
    await toSetup(page);
    await clickFirst(page, 'button.mv-btn', 'Single Location');
    await sleep(15);
    await clickFirst(page, 'button.mv-btn', 'Single Player');
    await toDayScreen(page);
    const dayBody = await page.locator('.mv').innerText();
    expect(/^Day 1 of 8 - The Mall$/m.test(dayBody), 'Part 4: Single Player + Single mode -- Day 1 header names exactly one shared location');
    expect(/Team 1 - The Mall/.test(dayBody) && /Automated Opponent - The Mall/.test(dayBody), 'Part 4: human and automated opponent are both shown at the same shared location');
    expect(errors.length === 0, 'Part 4: no page errors (' + JSON.stringify(errors) + ')');
    await page.close();
  }

  await browser.close();
  process.exit(failed ? 1 : 0);
}
run().catch((e) => { console.error(e.stack); process.exit(1); });
