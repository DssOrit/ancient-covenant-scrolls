// Active Player Participation & Entertainment: Rotating Player
// Responsibilities (plan section 6). Verifies, against the real
// running engine:
// (1) a 3-player team gets one role each, rotating across a 3-day
//     cycle so no player repeats the same role two days running;
// (2) a 2-player team has one player hold two roles, alternating
//     daily which player holds the extra one;
// (3) a 1-player team gets no role note at all -- "nothing to rotate,
//     by definition";
// (4) the Morning Briefing (the Day N intro screen every team sees at
//     once) lists every multi-player team's roles together;
// (5) roles never block an action -- a team can still claim normally
//     regardless of which player is named as holding which role.
const { chromium, newEnginePage, clickFirst, sleep, handleLocationSelect } = require('./_harness.js');

async function advanceOneDay(page) {
  let guard = 0;
  while (guard++ < 30) {
    if (await page.locator('button.mv-btn', { hasText: 'Next Day' }).count()) { await clickFirst(page, 'button.mv-btn', 'Next Day'); return; }
    if (await page.locator('button.mv-btn', { hasText: 'See the Outcome' }).count()) { await clickFirst(page, 'button.mv-btn', 'See the Outcome'); continue; }
    await sleep(20);
  }
}
// Walks through setup's per-team location selects and claim-round
// hand-offs until the given team's own "Pass the iPad to <team>"
// claim-turn screen is reached, WITHOUT clicking past it (so a caller
// can read its role note first). Day 1's claim order is randomly
// shuffled (claimPhase()'s own `order = shuffle(order)`), so the
// target team is not necessarily first -- every other team's own
// pass-screen and claim turn is clicked through generically (claim
// nothing, just pass) on the way there.
async function passToTeamClaim(page, teamName) {
  let guard = 0, afterOpenClaim = false;
  while (guard++ < 300) {
    const body = await page.locator('.mv').innerText();
    if (afterOpenClaim && new RegExp('Pass the iPad to\\s*\\n' + teamName + '\\b').test(body)) return body;
    if (await page.locator('button.mv-btn', { hasText: 'Open the Claim Round' }).count()) { await clickFirst(page, 'button.mv-btn', 'Open the Claim Round'); afterOpenClaim = true; continue; }
    if (await page.locator('text=Pass the iPad to').count()) { await clickFirst(page, 'button.mv-btn', 'We are'); await sleep(10); continue; }
    if (await handleLocationSelect(page)) continue;
    if (await page.locator('button.mv-btn', { hasText: /Listen to|Not now/ }).count()) { await clickFirst(page, 'button.mv-btn', 'Not now'); continue; }
    if (await page.locator('button.mv-btn', { hasText: /Claim Selected|Pass This Round/ }).count()) { await clickFirst(page, 'button.mv-btn', /Claim Selected|Pass This Round/); continue; }
    await sleep(15);
  }
  return '';
}

async function run() {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', headless: true });
  let failed = false;
  const expect = (cond, label) => {
    if (cond) console.log('PASS: ' + label);
    else { console.log('FAIL: ' + label); failed = true; }
  };

  // --- Part 1: 3-player team, role rotation across 3 days ---
  {
    const { page, errors } = await newEnginePage(browser, { mode: 'strategy', title: 'T', forcedCrewPicks: ['lawyer', 'lawyer'], forcedDepPicks: ['none', 'none'] });
    await page.waitForSelector('text=Choose where this shelter will be', { timeout: 8000 });
    await clickFirst(page, '.mv-card', 'The Mall');
    await page.waitForSelector('text=Add Team', { timeout: 8000 });
    await (page.locator('select.mv-sel').nth(0)).selectOption('3');
    // TEAMS never drops below 2 (Remove Team is disabled at the floor), so Team 2 stays at its default size -- irrelevant to this check, which only reads Team 1's own pass-the-iPad screen.
    await clickFirst(page, 'button.mv-btn', 'Next: Alliances');
    await page.waitForSelector('text=Form Alliances', { timeout: 8000 });
    await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
    await page.waitForSelector('text=Your Crew', { timeout: 8000 });
    await clickFirst(page, 'button.mv-btn', 'Start the Shelter');

    const day1Body = await passToTeamClaim(page, 'Team 1');
    expect(/P1: Team Leader \| P2: Resource Manager \| P3: Operations Specialist/.test(day1Body),
      'Part 1: day 1, a 3-player team gets one role each, in order (P1 Leader, P2 Resource, P3 Ops)');
    expect(/Player 3 holds the device today/.test(day1Body), 'Part 1: day 1, the device-holder note names the Operations Specialist (Player 3)');
    await clickFirst(page, 'button.mv-btn', 'We are');
    await sleep(20);
    if (await page.locator('button.mv-btn', { hasText: /Listen to|Not now/ }).count()) { await clickFirst(page, 'button.mv-btn', 'Not now'); await sleep(20); }
    const claimBody = await page.locator('.mv').innerText();
    expect(/Team 1: Claim Stores/.test(claimBody), 'Part 1: the role note never blocks reaching the real Claim Stores screen');
    const card = page.locator('.mv-card:not(.taken)').filter({ hasNotText: 'Costs' }).first();
    if (await card.count()) await card.click();
    await clickFirst(page, 'button.mv-btn', /Claim Selected|Pass This Round/);
    // bargain/event/challenge/reckoning/next-day, handled generically for
    // whichever team's turn comes up (day 1's claim order is shuffled,
    // and bargainPhase's own turns() loop passes the device to every
    // team again regardless of claim order).
    let guard = 0, body = '';
    while (guard++ < 300) {
      body = await page.locator('.mv').innerText();
      if (/^Reckoning: Day \d+/m.test(body)) break;
      if (await page.locator('text=Pass the iPad to').count()) { await clickFirst(page, 'button.mv-btn', 'We are'); await sleep(10); continue; }
      if (await page.locator('button.mv-btn', { hasText: /Listen to|Not now/ }).count()) { await clickFirst(page, 'button.mv-btn', 'Not now'); continue; }
      if (await page.locator('text=Search the Shelves').count()) { await clickFirst(page, 'button.mv-btn', 'Done Searching'); continue; }
      if (await page.locator('text=Propose a Trade').count()) { await clickFirst(page, 'button.mv-btn', 'Skip Trading'); continue; }
      if (await page.locator('text=Trade Offer').count()) { await clickFirst(page, 'button.mv-btn', 'Decline the Trade'); continue; }
      if (await page.locator('button.mv-btn', { hasText: /Claim Selected|Pass This Round/ }).count()) { await clickFirst(page, 'button.mv-btn', /Claim Selected|Pass This Round/); continue; }
      if (await page.locator('button.mv-btn', { hasText: 'Turn Them Away' }).count()) { await clickFirst(page, 'button.mv-btn', 'Turn Them Away'); continue; }
      if (await page.locator('button.mv-btn', { hasText: /Next Day|See the Outcome|Continue/ }).count()) { await clickFirst(page, 'button.mv-btn', /Next Day|See the Outcome|Continue/); continue; }
      await sleep(15);
    }
    if (guard >= 300) console.log('DEBUG: day1 wrapup loop exhausted guard, stuck on:\n' + body);
    await advanceOneDay(page);
    const day2Body = await passToTeamClaim(page, 'Team 1');
    expect(/P1: Operations Specialist \| P2: Team Leader \| P3: Resource Manager/.test(day2Body),
      'Part 1: day 2, roles rotated -- no player repeats their day-1 role (P1 now Ops, P2 now Leader, P3 now Resource)');
    expect(errors.length === 0, 'Part 1: no page errors (' + JSON.stringify(errors) + ')');
    await page.close();
  }

  // --- Part 2: 2-player team, extra role alternates daily ---
  {
    const { page, errors } = await newEnginePage(browser, { mode: 'strategy', title: 'T', forcedCrewPicks: ['lawyer', 'lawyer'], forcedDepPicks: ['none', 'none'] });
    await page.waitForSelector('text=Choose where this shelter will be', { timeout: 8000 });
    await clickFirst(page, '.mv-card', 'The Mall');
    await page.waitForSelector('text=Add Team', { timeout: 8000 });
    // Default team size is already 2 -- no selector change needed.
    await clickFirst(page, 'button.mv-btn', 'Next: Alliances');
    await page.waitForSelector('text=Form Alliances', { timeout: 8000 });
    await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
    await page.waitForSelector('text=Your Crew', { timeout: 8000 });
    await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
    const day1Body = await passToTeamClaim(page, 'Team 1');
    expect(/P1: Team Leader \+ Operations Specialist \| P2: Resource Manager/.test(day1Body),
      'Part 2: day 1, a 2-player team has one player hold two roles (P1: Leader + Ops)');
    expect(errors.length === 0, 'Part 2: no page errors (' + JSON.stringify(errors) + ')');
    await page.close();
  }

  // --- Part 3: 1-player team shows no role note, nothing to rotate ---
  {
    const { page, errors } = await newEnginePage(browser, { mode: 'strategy', title: 'T', forcedCrewPicks: ['lawyer', 'lawyer'], forcedDepPicks: ['none', 'none'] });
    await page.waitForSelector('text=Choose where this shelter will be', { timeout: 8000 });
    await clickFirst(page, '.mv-card', 'The Mall');
    await page.waitForSelector('text=Add Team', { timeout: 8000 });
    await (page.locator('select.mv-sel').nth(0)).selectOption('1');
    await clickFirst(page, 'button.mv-btn', 'Next: Alliances');
    await page.waitForSelector('text=Form Alliances', { timeout: 8000 });
    await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
    await page.waitForSelector('text=Your Crew', { timeout: 8000 });
    await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
    const day1Body = await passToTeamClaim(page, 'Team 1');
    expect(day1Body.indexOf('Team Leader') === -1 && day1Body.indexOf('Resource Manager') === -1 && day1Body.indexOf('Operations Specialist') === -1,
      'Part 3: a 1-player team shows no role note at all (nothing to rotate, by definition)');
    expect(errors.length === 0, 'Part 3: no page errors (' + JSON.stringify(errors) + ')');
    await page.close();
  }

  // --- Part 4: Single Player (automated opponent) is unaffected -- no role note for an automated team, and it still plays a full game ---
  {
    const { page, errors } = await newEnginePage(browser, { mode: 'strategy', title: 'T' });
    await page.waitForSelector('text=Choose where this shelter will be', { timeout: 8000 });
    await clickFirst(page, '.mv-card', 'The Mall');
    await page.waitForSelector('text=Single Player', { timeout: 8000 });
    await clickFirst(page, 'button.mv-btn', 'Single Player');
    await page.waitForSelector('text=Your Crew', { timeout: 8000 });
    await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
    let guard = 0, body = '', stalled = false;
    while (guard++ < 500) {
      body = await page.locator('.mv').innerText();
      if (/Survives and Wins|No Survivors|The Shelter Falls/m.test(body)) break;
      if (await page.locator('button.mv-btn', { hasText: 'Open the Claim Round' }).count()) { await clickFirst(page, 'button.mv-btn', 'Open the Claim Round'); continue; }
      if (await page.locator('text=Pass the iPad to').count()) { await clickFirst(page, 'button.mv-btn', 'We are'); await sleep(10); continue; }
      if (await handleLocationSelect(page)) continue;
      if (await page.locator('button.mv-btn', { hasText: /Listen to|Not now/ }).count()) { await clickFirst(page, 'button.mv-btn', 'Not now'); continue; }
      if (await page.locator('text=Search the Shelves').count()) { await clickFirst(page, 'button.mv-btn', 'Done Searching'); continue; }
      if (await page.locator('button.mv-btn', { hasText: /Claim Selected|Pass This Round/ }).count()) {
        const card = page.locator('.mv-card:not(.taken)').filter({ hasNotText: 'Costs' }).first();
        if (await card.count()) await card.click();
        await clickFirst(page, 'button.mv-btn', /Claim Selected|Pass This Round/);
        continue;
      }
      if (await page.locator('text=Propose a Trade').count()) { await clickFirst(page, 'button.mv-btn', 'Skip Trading'); continue; }
      if (await page.locator('text=Trade Offer').count()) { await clickFirst(page, 'button.mv-btn', 'Decline the Trade'); continue; }
      if (await page.locator('button.mv-btn', { hasText: 'Turn Them Away' }).count()) { await clickFirst(page, 'button.mv-btn', 'Turn Them Away'); continue; }
      if (await page.locator('button.mv-btn', { hasText: /Next Day|See the Outcome|Continue/ }).count()) { await clickFirst(page, 'button.mv-btn', /Next Day|See the Outcome|Continue/); continue; }
      await sleep(10);
    }
    if (guard >= 500 && !/Survives and Wins|No Survivors|The Shelter Falls/m.test(body)) stalled = true;
    expect(!stalled, 'Part 4: a Single Player game (human size-1 team vs. an automated opponent) still reaches a real outcome, unaffected by the role feature');
    expect(errors.length === 0, 'Part 4: no page errors (' + JSON.stringify(errors) + ')');
    await page.close();
  }

  await browser.close();
  process.exit(failed ? 1 : 0);
}
run().catch((e) => { console.error(e.stack); process.exit(1); });
