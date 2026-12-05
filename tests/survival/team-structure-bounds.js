// Team-structure correction (authorized before Stage 7): Multiplayer
// is now 2-4 human teams of 1-3 players (was 2-12 teams of 2-4
// players); Single Player is one human team against 1-3 automated
// teams (was fixed at exactly 1). Verifies the actual UI bounds and
// that every supported team count reaches its day-1 reckoning without
// stalling, for both play options and both modes.
const { chromium, newEnginePage, clickFirst, sleep, handleLocationSelect } = require('./_harness.js');

async function playDay1(page) {
  let guard = 0;
  while (guard++ < 400) {
    const body = await page.locator('.mv').innerText();
    if (/^Reckoning: Day 1/m.test(body)) return { body: body, stalled: false };
    if (await page.locator('button.mv-btn', { hasText: 'Open the Claim Round' }).count()) { await clickFirst(page, 'button.mv-btn', 'Open the Claim Round'); continue; }
    if (await page.locator('text=Pass the iPad to').count()) { await clickFirst(page, 'button.mv-btn', 'We are'); await sleep(10); continue; }
    if (await handleLocationSelect(page)) continue;
    if (await page.locator('button.mv-btn', { hasText: /Listen to|Not now/ }).count()) { await clickFirst(page, 'button.mv-btn', 'Not now'); continue; }
    if (await page.locator('text=Search the Shelves').count()) { await clickFirst(page, 'button.mv-btn', 'Done Searching'); continue; }
    if (await page.locator('button.mv-btn', { hasText: /Claim Selected|Pass This Round/ }).count()) { await clickFirst(page, 'button.mv-btn', /Claim Selected|Pass This Round/); continue; }
    if (await page.locator('text=Propose a Trade').count()) { await clickFirst(page, 'button.mv-btn', 'Skip Trading'); continue; }
    if (await page.locator('text=Trade Offer').count()) { await clickFirst(page, 'button.mv-btn', 'Decline the Trade'); continue; }
    if (await page.locator('h2', { hasText: /: Raid$/ }).count()) { await clickFirst(page, 'button.mv-btn', 'Continue'); continue; }
    if (await page.locator('text=Someone Is At Your Door').count() && await page.locator('button.mv-btn', { hasText: 'Turn Them Away' }).count()) { await clickFirst(page, 'button.mv-btn', 'Turn Them Away'); continue; }
    if (await page.locator('text=Store Policies').count()) { await clickFirst(page, 'button.mv-btn', 'Seal Policies'); continue; }
    if (await page.locator('text=Talk it over as a team').count()) { const c = page.locator('.mv-card').first(); await c.click(); continue; }
    if (await page.locator('text=Report to Your Allies').count()) { const c = page.locator('.mv-card').first(); await c.click(); await clickFirst(page, 'button.mv-btn', 'Send Report'); continue; }
    if (await page.locator('text=Reports to Your Team').count()) { await clickFirst(page, 'button.mv-btn', 'Lock Bets'); continue; }
    if (await page.locator('button.mv-btn', { hasText: 'Continue' }).count()) { await clickFirst(page, 'button.mv-btn', 'Continue'); continue; }
    return { body: body, stalled: true };
  }
  return { body: '(guard exhausted)', stalled: true };
}

async function run() {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', headless: true });
  let failed = false;
  const expect = (cond, label) => {
    if (cond) console.log('PASS: ' + label);
    else { console.log('FAIL: ' + label); failed = true; }
  };

  // --- UI bounds: setup() offers 1-3 players per team and caps teams
  // at 4, not the old 2-4/2-12. ---
  {
    const { page, errors } = await newEnginePage(browser, { mode: 'strategy', title: 'T' });
    await page.waitForSelector('text=Choose where this shelter will be', { timeout: 8000 });
    await clickFirst(page, '.mv-card', 'The Boarding School');
    await page.waitForSelector('text=Add Team', { timeout: 8000 });
    const optionTexts = await page.locator('select.mv-sel').first().locator('option').allInnerTexts();
    expect(JSON.stringify(optionTexts) === JSON.stringify(['1 player', '2 players', '3 players']),
      'the player-count selector offers exactly 1/2/3 players, not 2/3/4 (got ' + JSON.stringify(optionTexts) + ')');
    for (let i = 0; i < 3; i++) await clickFirst(page, 'button.mv-btn', 'Add Team').catch(() => {});
    const teamCountBody = await page.locator('.mv').innerText();
    const m = teamCountBody.match(/(\d+) teams,/);
    expect(!!m && parseInt(m[1], 10) === 4, 'adding teams repeatedly stops at 4, not 12 (got ' + (m ? m[1] : '?') + ')');
    expect(await page.locator('button.mv-btn', { hasText: 'Add Team' }).isDisabled(), 'the Add Team button is disabled once at the 4-team cap');
    expect(errors.length === 0, 'UI-bounds run: no page errors (' + JSON.stringify(errors) + ')');
    await page.close();
  }

  // --- Multiplayer at each of the 3 supported team counts (2, 3, 4),
  // each with a 1-player team (the new minimum), reaches day 1's
  // reckoning in both modes. ---
  for (const mode of ['strategy', 'moral']) {
    for (const teamCount of [2, 3, 4]) {
      const { page, errors } = await newEnginePage(browser, { mode: mode, title: 'T' });
      await page.waitForSelector('text=Choose where this shelter will be', { timeout: 8000 });
      await clickFirst(page, '.mv-card', 'The Boarding School');
      await page.waitForSelector('text=Add Team', { timeout: 8000 });
      for (let i = 2; i < teamCount; i++) await clickFirst(page, 'button.mv-btn', 'Add Team');
      // Set the first team to 1 player, exercising the new minimum.
      await page.locator('select.mv-sel').first().selectOption('1');
      await clickFirst(page, 'button.mv-btn', 'Next: Alliances');
      await page.waitForSelector('text=Form Alliances', { timeout: 8000 });
      await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
      await page.waitForSelector('text=Your Crew', { timeout: 8000 });
      await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
      await page.waitForSelector('button.mv-btn', { timeout: 8000 });
      // Independent Team Location Selection: every team past the first
      // now gets its own real pick before "Open the Claim Round" exists.
      for (let g = 0; g < 6 && !(await page.locator('button.mv-btn', { hasText: 'Open the Claim Round' }).count()); g++) {
        if (await page.locator('text=Pass the iPad to').count()) { await clickFirst(page, 'button.mv-btn', 'We are'); await sleep(15); continue; }
        if (await handleLocationSelect(page)) continue;
        break;
      }
      await clickFirst(page, 'button.mv-btn', 'Open the Claim Round');
      // The 1-player team's own "Pass the iPad" screen (whichever team
      // the day-1 shuffle puts first) should read "1 player", not "1
      // players", when it happens to be the team set to 1 player.
      await page.waitForSelector('text=Pass the iPad to', { timeout: 8000 });
      const passBody = await page.locator('.mv').innerText();
      if (/Pass the iPad to\s*\nTeam 1\b/.test(passBody) || passBody.indexOf('Team 1') !== -1) {
        expect(/\b1 player\b/.test(passBody) && !/\b1 players\b/.test(passBody),
          'a 1-player team\'s own screen reads "1 player", not "1 players" (' + teamCount + '-team ' + mode + ')');
      }
      const r = await playDay1(page);
      expect(!r.stalled, mode + ' Multiplayer with ' + teamCount + ' teams (one at 1 player) reaches day 1 reckoning without stalling');
      expect(errors.length === 0, mode + '/' + teamCount + '-team run: no page errors (' + JSON.stringify(errors) + ')');
      await page.close();
    }
  }

  // --- Single Player at each of 1, 2, and 3 automated opponents,
  // in both modes, reaches day 1's reckoning. ---
  for (const mode of ['strategy', 'moral']) {
    for (const opponents of [1, 2, 3]) {
      const { page, errors } = await newEnginePage(browser, { mode: mode, title: 'T' });
      await page.waitForSelector('text=Choose where this shelter will be', { timeout: 8000 });
      await clickFirst(page, '.mv-card', 'The Boarding School');
      await page.waitForSelector('text=Single Player', { timeout: 8000 });
      const selects = page.locator('select.mv-sel');
      const selectCount = await selects.count();
      await selects.nth(selectCount - 1).selectOption(String(opponents));
      await clickFirst(page, 'button.mv-btn', 'Single Player');
      await page.waitForSelector('text=Your Crew', { timeout: 8000 });
      const crewBody = await page.locator('.mv').innerText();
      const automatedCount = (crewBody.match(/\(automated\)/g) || []).length;
      expect(automatedCount === opponents, mode + ' Single Player with ' + opponents + ' requested opponent(s) actually dealt ' + opponents + ' automated team(s) (got ' + automatedCount + ')');
      await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
      const r = await playDay1(page);
      expect(!r.stalled, mode + ' Single Player with ' + opponents + ' automated opponent(s) reaches day 1 reckoning without stalling');
      expect(errors.length === 0, mode + '/single-' + opponents + ' run: no page errors (' + JSON.stringify(errors) + ')');
      await page.close();
    }
  }

  await browser.close();
  process.exit(failed ? 1 : 0);
}

run().catch((e) => { console.error('FAIL (exception): ' + e.message); process.exit(1); });
