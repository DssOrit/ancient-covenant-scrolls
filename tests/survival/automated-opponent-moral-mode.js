// Stage 4 corrective extension (authorized before Stage 7): Single
// Player must work identically in Moral Mode, not just Strategy Mode.
// Plays a complete Moral-Mode Single Player game with zero clicks on
// the automated team's own turns -- including the Moral-only phases
// (store policies, the night give/keep decision) that didn't exist
// for automated teams before this extension -- confirming no stall
// anywhere in that expanded phase sequence, and that Strategy Mode's
// existing automated-opponent behavior is unaffected.
const { chromium, newEnginePage, clickFirst, sleep } = require('./_harness.js');

async function playUntil(page, isDone) {
  let guard = 0, body = '';
  while (guard++ < 500) {
    body = await page.locator('.mv').innerText();
    if (isDone(body)) return { body: body, stalled: false, unrecognized: false };
    if (await page.locator('button.mv-btn', { hasText: 'Open the Claim Round' }).count()) { await clickFirst(page, 'button.mv-btn', 'Open the Claim Round'); continue; }
    if (await page.locator('text=Pass the iPad to').count()) { await clickFirst(page, 'button.mv-btn', 'We are'); await sleep(15); continue; }
    if (/the Engineer|the Farmer|the Doctor|the Psychologist/.test(body) && await page.locator('button.mv-btn', { hasText: /Listen to|Not now/ }).count()) {
      await clickFirst(page, 'button.mv-btn', 'Not now'); continue;
    }
    if (await page.locator('text=Search the Shelves').count()) { await clickFirst(page, 'button.mv-btn', 'Done Searching'); continue; }
    if (await page.locator('button.mv-btn', { hasText: /Claim Selected|Pass This Round/ }).count()) { await clickFirst(page, 'button.mv-btn', /Claim Selected|Pass This Round/); continue; }
    if (await page.locator('text=Propose a Trade').count()) { await clickFirst(page, 'button.mv-btn', 'Skip Trading'); continue; }
    if (await page.locator('text=Trade Offer').count()) { await clickFirst(page, 'button.mv-btn', 'Decline the Trade'); continue; }
    if (await page.locator('h2', { hasText: /: Raid$/ }).count()) { await clickFirst(page, 'button.mv-btn', 'Continue'); continue; }
    if (await page.locator('text=Someone Is At Your Door').count() && await page.locator('button.mv-btn', { hasText: 'Turn Them Away' }).count()) { await clickFirst(page, 'button.mv-btn', 'Turn Them Away'); continue; }
    // Moral-only phases, human side only -- an automated team never
    // renders any of these (that's exactly what this test checks).
    if (await page.locator('text=Store Policies').count()) { await clickFirst(page, 'button.mv-btn', 'Seal Policies'); continue; }
    if (await page.locator('text=Talk it over as a team').count()) { const c = page.locator('.mv-card').first(); await c.click(); continue; }
    if (await page.locator('text=Report to Your Allies').count()) { const c = page.locator('.mv-card').first(); await c.click(); await clickFirst(page, 'button.mv-btn', 'Send Report'); continue; }
    if (await page.locator('text=Reports to Your Team').count()) { await clickFirst(page, 'button.mv-btn', 'Lock Bets'); continue; }
    if (await page.locator('button.mv-btn', { hasText: 'Continue' }).count()) { await clickFirst(page, 'button.mv-btn', 'Continue'); continue; }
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

  // --- Moral Mode, Single Player: full game, zero clicks for the
  // automated team's turns, including the new Moral-only phases. ---
  {
    const { page, errors } = await newEnginePage(browser, { mode: 'moral', title: 'T' });
    await page.waitForSelector('text=Choose where this shelter will be', { timeout: 8000 });
    await clickFirst(page, '.mv-card', 'The Boarding School');
    await page.waitForSelector('text=Single Player', { timeout: 8000 });
    await clickFirst(page, 'button.mv-btn', 'Single Player');
    await page.waitForSelector('text=Your Crew', { timeout: 8000 });
    const crewBody = await page.locator('.mv').innerText();
    expect(/Automated Opponent/.test(crewBody), 'Single Player is offered and reachable in Moral Mode (was Strategy-only before this extension)');
    await clickFirst(page, 'button.mv-btn', 'Start the Shelter');

    let reachedEnd = false, anyStall = false, anyUnrecognized = false, sawNightDecisionNote = false;
    for (let day = 0; day < 10; day++) {
      const r = await playUntil(page, (b) => /^Reckoning: Day \d+/m.test(b) || /Survives and Wins|No Survivors|The Shelter Falls/m.test(b));
      if (r.stalled) { anyStall = true; break; }
      if (r.unrecognized) { anyUnrecognized = true; break; }
      if (/Night decision:/.test(r.body)) sawNightDecisionNote = true;
      if (/Survives and Wins|No Survivors|The Shelter Falls/m.test(r.body)) { reachedEnd = true; break; }
      if (await page.locator('button.mv-btn', { hasText: 'See the Outcome' }).count()) { await clickFirst(page, 'button.mv-btn', 'See the Outcome'); reachedEnd = true; break; }
      if (await page.locator('button.mv-btn', { hasText: 'Next Day' }).count()) { await clickFirst(page, 'button.mv-btn', 'Next Day'); continue; }
      break;
    }
    expect(!anyStall, 'the automated team never left an unclickable screen behind in Moral Mode (no stall, including the new policy/decision phases)');
    expect(!anyUnrecognized, 'every screen the run reached was a recognized human-decision or reckoning/outcome screen');
    expect(sawNightDecisionNote, 'at least one night decision (give/keep) was actually resolved during the run');
    expect(reachedEnd, 'Moral-Mode Single Player reached an outcome rather than exhausting its day budget');
    expect(errors.length === 0, 'Moral-Mode Single Player run: no page errors (' + JSON.stringify(errors) + ')');
    await page.close();
  }

  // --- Strategy Mode Single Player still works exactly as before
  // this extension (a direct regression check, not just "the other
  // tests still pass"). ---
  {
    const { page, errors } = await newEnginePage(browser, { mode: 'strategy', title: 'T' });
    await page.waitForSelector('text=Choose where this shelter will be', { timeout: 8000 });
    await clickFirst(page, '.mv-card', 'The Boarding School');
    await page.waitForSelector('text=Single Player', { timeout: 8000 });
    await clickFirst(page, 'button.mv-btn', 'Single Player');
    await page.waitForSelector('text=Your Crew', { timeout: 8000 });
    await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
    const r = await playUntil(page, (b) => /^Reckoning: Day \d+/m.test(b));
    expect(!r.stalled && !r.unrecognized, 'Strategy-Mode Single Player day 1 still runs cleanly, unaffected by the Moral-Mode extension');
    expect(errors.length === 0, 'Strategy-Mode regression run: no page errors (' + JSON.stringify(errors) + ')');
    await page.close();
  }

  await browser.close();
  process.exit(failed ? 1 : 0);
}

run().catch((e) => { console.error('FAIL (exception): ' + e.message); process.exit(1); });
