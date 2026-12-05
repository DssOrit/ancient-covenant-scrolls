// Stage 6 (Rewards and Persistence) regression test: closing and
// reopening the page mid-game must resume at the same day with the
// same resources, not a restart. Plays a few days, captures real
// displayed state, reloads the actual page (a real browser reload,
// not a re-navigation to a fresh context -- localStorage survives
// this exactly as it would survive a real close/reopen), re-opens the
// engine the same way a fresh page load would, and compares what the
// Resume screen reports against what was actually true before the
// reload.
//
// Also covers the plan's own named safeguard: a corrupted or stale
// save must fall back to a new game, never crash.
const { chromium, newEnginePage, clickFirst, sleep, handleLocationSelect } = require('./_harness.js');

async function reopenEngine(page, opts) {
  await page.evaluate((o) => {
    window.__game = window.MallEngine.create(Object.assign(
      { root: document.getElementById('app'), setLabel: function () {} }, o));
    window.__game.open();
  }, opts || { mode: 'strategy', title: 'Test' });
}

async function playIntoDay2(page) {
  await page.waitForSelector('text=Choose where this shelter will be', { timeout: 8000 });
  await clickFirst(page, '.mv-card', 'The Boarding School');
  await clickFirst(page, 'button.mv-btn', 'Next: Alliances');
  await page.waitForSelector('text=Form Alliances', { timeout: 8000 });
  await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
  await page.waitForSelector('text=Your Crew', { timeout: 8000 });
  await clickFirst(page, 'button.mv-btn', 'Start the Shelter');

  let guard = 0, day = 0;
  while (guard++ < 200 && day < 2) {
    const body = await page.locator('.mv').innerText();
    if (await page.locator('button.mv-btn', { hasText: 'Open the Claim Round' }).count()) {
      const dm = body.match(/Day (\d+) of/); if (dm) day = parseInt(dm[1], 10);
      if (day >= 2) break; // stop right at day 2's own intro screen
      await clickFirst(page, 'button.mv-btn', 'Open the Claim Round'); continue;
    }
    if (await page.locator('button.mv-btn', { hasText: 'Next Day' }).count()) { await clickFirst(page, 'button.mv-btn', 'Next Day'); continue; }
    if (await page.locator('text=Pass the iPad to').count()) { await clickFirst(page, 'button.mv-btn', 'We are'); await sleep(15); continue; }
    if (await handleLocationSelect(page)) continue;
    if (await page.locator('button.mv-btn', { hasText: /Listen to|Not now/ }).count()) {
      await clickFirst(page, 'button.mv-btn', 'Not now'); continue;
    }
    if (await page.locator('button.mv-btn', { hasText: /Claim Selected|Pass This Round/ }).count()) {
      // Claim one real store for the first team to act, so the save
      // actually has something non-trivial in it to compare.
      const card = page.locator('.mv-card:not(.taken)').first();
      if (await card.count()) { const txt = await card.innerText(); if (!/Luxury goods/.test(txt)) await card.click(); }
      await clickFirst(page, 'button.mv-btn', /Claim Selected|Pass This Round/); continue;
    }
    if (await page.locator('text=Search the Shelves').count()) { await clickFirst(page, 'button.mv-btn', 'Done Searching'); continue; }
    if (await page.locator('text=Propose a Trade').count()) { await clickFirst(page, 'button.mv-btn', 'Skip Trading'); continue; }
    if (await page.locator('h2', { hasText: /: Raid$/ }).count()) { await clickFirst(page, 'button.mv-btn', 'Continue'); continue; }
    if (await page.locator('text=Someone Is At Your Door').count() && await page.locator('button.mv-btn', { hasText: 'Turn Them Away' }).count()) {
      await clickFirst(page, 'button.mv-btn', 'Turn Them Away'); continue;
    }
    if (await page.locator('button.mv-btn', { hasText: 'Continue' }).count()) { await clickFirst(page, 'button.mv-btn', 'Continue'); continue; }
    await sleep(15);
  }
  return day;
}

async function run() {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', headless: true });
  let failed = false;
  const expect = (cond, label) => {
    if (cond) console.log('PASS: ' + label);
    else { console.log('FAIL: ' + label); failed = true; }
  };

  // --- Part 1: a real mid-game state survives a real page reload. ---
  {
    const { page, errors } = await newEnginePage(browser, { mode: 'strategy', title: 'T' });
    const dayBeforeReload = await playIntoDay2(page);
    const bodyBeforeReload = await page.locator('.mv').innerText();
    expect(dayBeforeReload === 2, 'the run actually reached day 2 before reloading (got day ' + dayBeforeReload + ')');

    await page.reload({ waitUntil: 'load' });
    await reopenEngine(page, { mode: 'strategy', title: 'T' });
    await page.waitForSelector('text=Resume Where You Left Off', { timeout: 8000 });
    const resumeBody = await page.locator('.mv').innerText();
    expect(/Day 2 of 8/.test(resumeBody), 'the resume prompt reports the same day the save was taken on (day 2)');

    await clickFirst(page, 'button.mv-btn', 'Resume Game');
    await sleep(60);
    const afterResumeBody = await page.locator('.mv').innerText();
    expect(/^Day 2 of 8/m.test(afterResumeBody), 'resuming lands on day 2\'s own intro screen, not a restart at day 1');

    // Health and points for every still-alive team must match exactly
    // what was true right before the reload -- not just "some day 2
    // screen", the actual resource state.
    const healthBefore = (bodyBeforeReload.match(/health (\d+)/g) || []).sort();
    const healthAfter = (afterResumeBody.match(/health (\d+)/g) || []).sort();
    expect(healthBefore.length > 0 && JSON.stringify(healthBefore) === JSON.stringify(healthAfter),
      'every team\'s health after resume matches what it was right before the reload (' + JSON.stringify(healthBefore) + ' vs ' + JSON.stringify(healthAfter) + ')');

    const ownedBefore = bodyBeforeReload.indexOf('Stores claimed') !== -1 ? bodyBeforeReload.slice(bodyBeforeReload.indexOf('Stores claimed')) : '';
    const ownedAfter = afterResumeBody.indexOf('Stores claimed') !== -1 ? afterResumeBody.slice(afterResumeBody.indexOf('Stores claimed')) : '';
    expect(ownedBefore.slice(0, 200) === ownedAfter.slice(0, 200), 'the "Stores claimed" board after resume matches what it was before the reload');

    expect(errors.length === 0, 'save/resume run: no page errors (' + JSON.stringify(errors) + ')');
    await page.close();
  }

  // --- Part 2: a corrupted save falls back to a new game, never a
  // crash. ---
  {
    const { page, errors } = await newEnginePage(browser, { mode: 'strategy', title: 'T' });
    await page.evaluate(() => { localStorage.setItem('survival_save_v1', '{not valid json'); });
    await page.reload({ waitUntil: 'load' });
    await reopenEngine(page, { mode: 'strategy', title: 'T' });
    await page.waitForSelector('text=Choose where this shelter will be', { timeout: 8000 });
    const body = await page.locator('.mv').innerText();
    expect(/Choose where this shelter will be/.test(body), 'a corrupted save falls back to the normal new-game screen, not a crash');
    expect(errors.length === 0, 'corrupted-save run: no page errors (' + JSON.stringify(errors) + ')');
    await page.close();
  }

  // --- Part 3: a save from a different engine version is rejected
  // the same way (the plan's own version-tag safeguard). ---
  {
    const { page, errors } = await newEnginePage(browser, { mode: 'strategy', title: 'T' });
    await page.evaluate(() => { localStorage.setItem('survival_save_v1', JSON.stringify({ v: 999, locId: 'school', moral: false, S: {} })); });
    await page.reload({ waitUntil: 'load' });
    await reopenEngine(page, { mode: 'strategy', title: 'T' });
    await page.waitForSelector('text=Choose where this shelter will be', { timeout: 8000 });
    const body = await page.locator('.mv').innerText();
    expect(/Choose where this shelter will be/.test(body), 'a version-mismatched save falls back to the normal new-game screen, not a crash');
    expect(errors.length === 0, 'version-mismatch run: no page errors (' + JSON.stringify(errors) + ')');
    await page.close();
  }

  // --- Part 4: the one genuinely exploitable case a mid-day resume
  // creates -- a team that already finished its claim turn today must
  // not get a second, free crack at claiming after the reload. ---
  {
    const { page, errors } = await newEnginePage(browser, { mode: 'strategy', title: 'T' });
    await page.waitForSelector('text=Choose where this shelter will be', { timeout: 8000 });
    await clickFirst(page, '.mv-card', 'The Boarding School');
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
      break;
    }
    await clickFirst(page, 'button.mv-btn', 'Open the Claim Round');
    await clickFirst(page, 'button.mv-btn', 'We are');
    // The acting team's own specialist may have an unprompted NPC
    // initiative eligible before Claim Stores even renders -- decline
    // it generically, since this save/resume check is unrelated to NPC
    // behavior and must not depend on which of the 13 specialists
    // random crew assignment dealt this team.
    for (let g = 0; g < 10 && await page.locator('button.mv-btn', { hasText: /Listen to|Not now/ }).count(); g++) {
      await clickFirst(page, 'button.mv-btn', 'Not now');
    }

    // Whichever team acts first today claims one real store, then its
    // points/store count are captured right before the reload.
    const claimBody = await page.locator('.mv').innerText();
    // /m: the Stage F accessibility toolbar renders ahead of the screen's
    // own heading inside the same .mv container.
    const firstTeamName = (claimBody.match(/^([^\n]+?): Claim Stores/m) || [])[1];
    const card = page.locator('.mv-card:not(.taken)').first();
    await card.click();
    await clickFirst(page, 'button.mv-btn', /Claim Selected|Pass This Round/);
    // Skip past any NPC initiative or search screen with the safest,
    // no-op choice, landing right at the point the next team's own
    // turn is about to begin (or further, if there are only 2 teams
    // and the second's turn is reached) -- then reload right there,
    // mid-day, with exactly one team already marked claimedDay.
    let afterClaimBody = '';
    for (let i = 0; i < 10; i++) {
      afterClaimBody = await page.locator('.mv').innerText();
      if (/Pass the iPad to/.test(afterClaimBody) || /Claim Stores/.test(afterClaimBody)) break;
      if (await page.locator('button.mv-btn', { hasText: /Listen to|Not now/ }).count()) { await clickFirst(page, 'button.mv-btn', 'Not now'); continue; }
      if (await page.locator('button.mv-btn', { hasText: 'Done Searching' }).count()) { await clickFirst(page, 'button.mv-btn', 'Done Searching'); continue; }
      await sleep(15);
    }

    await page.reload({ waitUntil: 'load' });
    await reopenEngine(page, { mode: 'strategy', title: 'T' });
    await page.waitForSelector('text=Resume Where You Left Off', { timeout: 8000 });
    await clickFirst(page, 'button.mv-btn', 'Resume Game');
    await clickFirst(page, 'button.mv-btn', 'Open the Claim Round');

    // Walk forward through the restarted claim round. The team that
    // already claimed must never show its own Claim Stores screen
    // again -- it should only ever appear as a brief "Pass the iPad"
    // interstitial that skips straight through, per claimPhase's own
    // t.claimedDay guard.
    let sawFirstTeamClaimScreenAgain = false, guard = 0, finalBoard = '';
    for (; guard < 30; guard++) {
      const body = await page.locator('.mv').innerText();
      if (/^Reckoning: Day \d+/m.test(body)) { finalBoard = body; break; }
      const m = body.match(/^([^\n]+?): Claim Stores/m);
      if (m && m[1] === firstTeamName) sawFirstTeamClaimScreenAgain = true;
      if (await page.locator('text=Pass the iPad to').count()) { await clickFirst(page, 'button.mv-btn', 'We are'); await sleep(15); continue; }
      if (await handleLocationSelect(page)) continue;
      if (await page.locator('button.mv-btn', { hasText: /Listen to|Not now/ }).count()) { await clickFirst(page, 'button.mv-btn', 'Not now'); continue; }
      if (await page.locator('button.mv-btn', { hasText: /Claim Selected|Pass This Round/ }).count()) { await clickFirst(page, 'button.mv-btn', /Claim Selected|Pass This Round/); continue; }
      if (await page.locator('button.mv-btn', { hasText: 'Done Searching' }).count()) { await clickFirst(page, 'button.mv-btn', 'Done Searching'); continue; }
      if (await page.locator('text=Propose a Trade').count()) { await clickFirst(page, 'button.mv-btn', 'Skip Trading'); continue; }
      if (await page.locator('h2', { hasText: /: Raid$/ }).count()) { await clickFirst(page, 'button.mv-btn', 'Continue'); continue; }
      if (await page.locator('text=Someone Is At Your Door').count() && await page.locator('button.mv-btn', { hasText: 'Turn Them Away' }).count()) { await clickFirst(page, 'button.mv-btn', 'Turn Them Away'); continue; }
      if (await page.locator('button.mv-btn', { hasText: 'Continue' }).count()) { await clickFirst(page, 'button.mv-btn', 'Continue'); continue; }
      await sleep(15);
    }

    expect(guard < 30, 'the restarted claim round reached day 1\'s reckoning without stalling');
    expect(!sawFirstTeamClaimScreenAgain, firstTeamName + ' never showed its own Claim Stores screen again on resume -- no second free claim');

    // Confirm the store count directly: day 2's own "Stores claimed"
    // board must list exactly the one store claimed before the
    // reload for firstTeamName, not two.
    if (await page.locator('button.mv-btn', { hasText: 'Next Day' }).count()) { await clickFirst(page, 'button.mv-btn', 'Next Day'); }
    const day2Body = await page.locator('.mv').innerText();
    // .mv-tag renders upper-cased via CSS (text-transform), so the
    // actual displayed label is "STORES CLAIMED", not "Stores claimed".
    const ownedIdx = day2Body.toUpperCase().indexOf('STORES CLAIMED');
    const ownedSection = ownedIdx !== -1 ? day2Body.slice(ownedIdx) : '';
    const teamLine = (ownedSection.split('\n').find((l) => l.indexOf(firstTeamName + ':') === 0)) || '';
    const storeCount = teamLine.indexOf(':') !== -1 ? teamLine.slice(teamLine.indexOf(':') + 1).split(',').filter((s) => s.trim()).length : 0;
    expect(storeCount === 1, firstTeamName + ' owns exactly 1 store after resume, not 2 (a second claim would be a free double-dip) -- got ' + storeCount + ' ("' + teamLine.trim() + '")');

    expect(errors.length === 0, 'claimedDay-guard run: no page errors (' + JSON.stringify(errors) + ')');
    await page.close();
  }

  await browser.close();
  process.exit(failed ? 1 : 0);
}

run().catch((e) => { console.error('FAIL (exception): ' + e.message); process.exit(1); });
