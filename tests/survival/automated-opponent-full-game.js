// Stage 4 (Play Options) regression test: Single Player's automated
// opponent must be able to play a complete game -- claim, search,
// bargain, and any raid/visitor event on its own turn -- without ever
// requiring a click from the test, and without ever landing on a screen
// nothing can click (a stall). Because cover() resolves an automated
// team's turn immediately rather than rendering a "Pass the iPad"
// screen for it (there is no one to pass the iPad to), the automated
// team's turns are simply invisible to this test: only screens for the
// human team, or a reckoning/outcome screen, should ever appear. If an
// automated turn ever left an unclickable screen behind, this loop
// would see an unrecognized screen and flag it, or exhaust its guard
// and never reach a reckoning -- both checked below.
//
// A second run confirms ordinary Multiplayer (no automated team at
// all) is completely unaffected by any of this.
const { chromium, newEnginePage, clickFirst, sleep, handleLocationSelect } = require('./_harness.js');

async function playUntil(page, isDone) {
  let guard = 0, body = '';
  while (guard++ < 400) {
    body = await page.locator('.mv').innerText();
    if (isDone(body)) return { body: body, stalled: false, unrecognized: false };
    if (await page.locator('button.mv-btn', { hasText: 'Open the Claim Round' }).count()) { await clickFirst(page, 'button.mv-btn', 'Open the Claim Round'); continue; }
    if (await page.locator('text=Pass the iPad to').count()) { await clickFirst(page, 'button.mv-btn', 'We are'); await sleep(15); continue; }
    if (await handleLocationSelect(page)) continue;
    if (await page.locator('button.mv-btn', { hasText: /Listen to|Not now/ }).count()) {
      await clickFirst(page, 'button.mv-btn', 'Not now'); continue;
    }
    if (await page.locator('text=Search the Shelves').count()) { await clickFirst(page, 'button.mv-btn', 'Done Searching'); continue; }
    if (await page.locator('button.mv-btn', { hasText: /Claim Selected|Pass This Round/ }).count()) { await clickFirst(page, 'button.mv-btn', /Claim Selected|Pass This Round/); continue; }
    if (await page.locator('text=Propose a Trade').count()) { await clickFirst(page, 'button.mv-btn', 'Skip Trading'); continue; }
    if (await page.locator('text=Trade Offer').count()) { await clickFirst(page, 'button.mv-btn', 'Decline the Trade'); continue; }
    if (await page.locator('h2', { hasText: /: Raid$/ }).count()) { await clickFirst(page, 'button.mv-btn', 'Continue'); continue; }
    if (await page.locator('text=Someone Is At Your Door').count()) { await clickFirst(page, 'button.mv-btn', 'Turn Them Away'); continue; }
    return { body: body, stalled: false, unrecognized: true };
  }
  return { body: body, stalled: true, unrecognized: false };
}

async function run() {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', headless: true });
  let failed = false;
  const expect = (cond, label) => {
    if (cond) console.log('PASS: ' + label);
    else { console.log('FAIL: ' + label); failed = true; }
  };

  // --- Part 1: Single Player, full game, zero clicks for the
  // automated team's own turns. ---
  {
    const { page, errors } = await newEnginePage(browser, { mode: 'strategy', title: 'T' });
    await page.waitForSelector('text=Choose where this shelter will be', { timeout: 8000 });
    await clickFirst(page, '.mv-card', 'The Boarding School');
    await page.waitForSelector('text=Single Player', { timeout: 8000 });
    await clickFirst(page, 'button.mv-btn', 'Single Player');
    await page.waitForSelector('text=Your Crew', { timeout: 8000 });
    const crewBody = await page.locator('.mv').innerText();
    expect(/Automated Opponent/.test(crewBody), 'the automated opponent was dealt a crew specialist alongside the human team');
    await clickFirst(page, 'button.mv-btn', 'Start the Shelter');

    let sawAutomatedClaim = false, reachedEnd = false, anyStall = false, anyUnrecognized = false;
    for (let day = 0; day < 10; day++) {
      const r = await playUntil(page, (b) => /^Reckoning: Day \d+/m.test(b) || /Survives and Wins|No Survivors|The Shelter Falls/m.test(b));
      if (r.stalled) { anyStall = true; break; }
      if (r.unrecognized) { anyUnrecognized = true; break; }
      if (/Survives and Wins|No Survivors|The Shelter Falls/m.test(r.body)) { reachedEnd = true; break; }
      if (await page.locator('button.mv-btn', { hasText: 'See the Outcome' }).count()) {
        await clickFirst(page, 'button.mv-btn', 'See the Outcome');
        reachedEnd = true;
        break;
      }
      if (await page.locator('button.mv-btn', { hasText: 'Next Day' }).count()) {
        await clickFirst(page, 'button.mv-btn', 'Next Day');
        // The next Day-N screen's own "Stores claimed" board (ownedBoard)
        // is the one place the automated team's claims are listed by
        // name -- the Reckoning screen just walked past doesn't show it.
        await sleep(30);
        const dayBody = await page.locator('.mv').innerText();
        if (/Automated Opponent:/.test(dayBody)) sawAutomatedClaim = true;
        continue;
      }
      break;
    }
    expect(!anyStall, 'the automated team never left an unclickable screen behind (no stall)');
    expect(!anyUnrecognized, 'every screen the run reached was a recognized human-decision or reckoning/outcome screen');
    expect(sawAutomatedClaim, 'the automated opponent actually claimed at least one store during the game');
    expect(reachedEnd, 'Single Player reached an outcome/reckoning rather than exhausting its day budget');
    expect(errors.length === 0, 'Single Player full-game run: no page errors (' + JSON.stringify(errors) + ')');
    await page.close();
  }

  // --- Part 2: ordinary Multiplayer (no automated team) is unaffected. ---
  {
    const { page, errors } = await newEnginePage(browser, { mode: 'strategy', title: 'T' });
    await page.waitForSelector('text=Choose where this shelter will be', { timeout: 8000 });
    await clickFirst(page, '.mv-card', 'The Boarding School');
    await clickFirst(page, 'button.mv-btn', 'Next: Alliances');
    await page.waitForSelector('text=Form Alliances', { timeout: 8000 });
    await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
    await page.waitForSelector('text=Your Crew', { timeout: 8000 });
    const crewBody = await page.locator('.mv').innerText();
    expect(!/Automated Opponent/.test(crewBody) && !/\(automated\)/.test(crewBody), 'an ordinary Multiplayer game has no automated team');
    await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
    const r = await playUntil(page, (b) => /^Reckoning: Day \d+/m.test(b));
    expect(!r.stalled && !r.unrecognized, 'ordinary Multiplayer runs its normal day-1 loop without any new stall or unrecognized screen');
    expect(/^Reckoning: Day 1/m.test(r.body), 'ordinary Multiplayer still reaches day 1 reckoning, unaffected by the Single Player addition');
    expect(errors.length === 0, 'Multiplayer regression run: no page errors (' + JSON.stringify(errors) + ')');
    await page.close();
  }

  await browser.close();
  process.exit(failed ? 1 : 0);
}

run().catch((e) => { console.error('FAIL (exception): ' + e.message); process.exit(1); });
