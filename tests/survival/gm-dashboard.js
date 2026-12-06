// Plan Section 4 (Independent Game Master Dashboard), Shared-Device half.
// Verifies, against the real running engine: the toggle defaults off and is
// Multiplayer-setup only; when on, a read-only dashboard button appears on
// the day-intro screen and shows every team's public status (health,
// points, holdings, roles, claimed-today) plus speakable announcements;
// the dashboard never leaks a team's secret store policy (Moral Mode) or
// an in-progress trade offer; "Back" returns to the day screen without
// mutating any state; and Single Player always resets the toggle off even
// if it was left on in Multiplayer setup moments earlier.
const { chromium, newEnginePage, clickFirst, sleep, handleLocationSelect, resolveTeamLocations } = require('./_harness.js');

async function toSetup(page) {
  await page.waitForSelector('text=Add Team', { timeout: 8000 });
}

async function toDayScreen(page) {
  let guard = 0;
  while (guard++ < 40) {
    if (await page.locator('button.mv-btn', { hasText: 'Open the Claim Round' }).count()) return;
    if (await page.locator('text=Pass the iPad to').count()) { await clickFirst(page, 'button.mv-btn', 'We are'); await sleep(10); continue; }
    if (await handleLocationSelect(page)) continue;
    if (await page.locator('button.mv-btn', { hasText: /Listen to|Not now/ }).count()) { await clickFirst(page, 'button.mv-btn', 'Not now'); continue; }
    if (await page.locator('button.mv-btn', { hasText: 'Start the Shelter' }).count()) { await clickFirst(page, 'button.mv-btn', 'Start the Shelter'); continue; }
    if (await page.locator('button.mv-btn', { hasText: 'Next: Alliances' }).count()) { await clickFirst(page, 'button.mv-btn', 'Next: Alliances'); continue; }
    await sleep(15);
  }
}

async function playToClaim(page, claimCardText) {
  let guard = 0;
  while (guard++ < 40) {
    const body = await page.locator('.mv').innerText();
    if (/Set a secret policy/.test(body)) return;
    if (await page.locator('button.mv-btn', { hasText: 'Open the Claim Round' }).count()) { await clickFirst(page, 'button.mv-btn', 'Open the Claim Round'); continue; }
    if (await page.locator('text=Pass the iPad to').count()) { await clickFirst(page, 'button.mv-btn', 'We are'); await sleep(10); continue; }
    if (await page.locator('button.mv-btn', { hasText: /Listen to|Not now/ }).count()) { await clickFirst(page, 'button.mv-btn', 'Not now'); continue; }
    if (claimCardText && /^Team 1: Claim Stores/m.test(body)) {
      const exact = new RegExp('^' + claimCardText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$');
      const card = page.locator('.mv-card:not(.taken)').filter({ has: page.locator('.mv-ct', { hasText: exact }) }).first();
      if (await card.count()) { await card.click(); await sleep(50); claimCardText = null; }
    }
    if (await page.locator('button.mv-btn', { hasText: /Claim Selected|Pass This Round/ }).count()) { await clickFirst(page, 'button.mv-btn', /Claim Selected|Pass This Round/); continue; }
    if (await page.locator('text=Propose a Trade').count()) { await clickFirst(page, 'button.mv-btn', 'Skip Trading'); continue; }
    if (await page.locator('text=Trade Offer').count()) { await clickFirst(page, 'button.mv-btn', 'Decline the Trade'); continue; }
    await sleep(15);
  }
}

function baseOpts(extra) {
  return Object.assign({ mode: 'strategy', title: 'T', forcedCrewPicks: ['lawyer', 'lawyer'], forcedDepPicks: ['none', 'none'], suppressRandomEvents: true }, extra || {});
}

async function run() {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', headless: true });
  let failed = false;
  const expect = (cond, label) => {
    if (cond) console.log('PASS: ' + label);
    else { console.log('FAIL: ' + label); failed = true; }
  };

  // --- Part 1: default off, toggle on/off, button presence follows it ---
  {
    const { page, errors } = await newEnginePage(browser, baseOpts());
    await toSetup(page);
    const toggleBtn = page.locator('button.mv-btn', { hasText: 'Game Master Mode' });
    expect(await toggleBtn.count() === 1, 'Part 1: Game Master Mode toggle present on Multiplayer setup');
    expect((await toggleBtn.innerText()).indexOf('Off') !== -1, 'Part 1: toggle defaults to Off');
    await clickFirst(page, 'button.mv-btn', 'Game Master Mode: Off');
    await sleep(30);
    expect((await toggleBtn.innerText()).indexOf('On') !== -1, 'Part 1: toggle reads On after one click');
    await clickFirst(page, 'button.mv-btn', 'Next: Alliances');
    await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
    await toDayScreen(page);
    expect(await page.locator('button.mv-btn', { hasText: 'Game Master Dashboard' }).count() === 1,
      'Part 1: Dashboard button appears on the day screen when the toggle is On');
    expect(errors.length === 0, 'Part 1: no page errors (' + JSON.stringify(errors) + ')');
    await page.close();
  }

  // --- Part 2: toggle left Off -> no dashboard button on the day screen ---
  {
    const { page, errors } = await newEnginePage(browser, baseOpts());
    await toSetup(page);
    await clickFirst(page, 'button.mv-btn', 'Next: Alliances');
    await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
    await toDayScreen(page);
    expect(await page.locator('button.mv-btn', { hasText: 'Game Master Dashboard' }).count() === 0,
      'Part 2: no Dashboard button on the day screen when the toggle was left Off');
    expect(errors.length === 0, 'Part 2: no page errors (' + JSON.stringify(errors) + ')');
    await page.close();
  }

  // --- Part 3: Moral Mode, a team sets a Hoard policy, dashboard shows
  // public status but never the policy word or any trade-offer text; Back
  // returns without mutating state. ---
  {
    const { page, errors } = await newEnginePage(browser, baseOpts({ mode: 'moral' }));
    await toSetup(page);
    await clickFirst(page, 'button.mv-btn', 'Game Master Mode: Off');
    await sleep(30);
    await clickFirst(page, 'button.mv-btn', 'Next: Alliances');
    await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
    await page.waitForSelector('text=Your Crew', { timeout: 8000 });
    await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
    // playToClaim below only acts on "Team 1: Claim Stores" and needs the
    // Food Court Kitchen to actually be offered there, so Team 1
    // specifically must land at The Mall -- resolveTeamLocations pins
    // that regardless of where the randomized per-team order puts it.
    await resolveTeamLocations(page, { 'Team 1': 'The Mall' });
    await clickFirst(page, 'button.mv-btn', 'Open the Claim Round');
    await playToClaim(page, 'Food court kitchen');
    // On the secret-policy screen now: set this store's policy to Hoard.
    const bodyBeforePolicy = await page.locator('.mv').innerText();
    expect(/Set a secret policy/.test(bodyBeforePolicy), 'Part 3: reached the secret-policy screen after claiming');
    await clickFirst(page, 'button', 'Hoard');
    await sleep(20);
    const healthBefore = (await page.locator('.mv').innerText()).match(/Health (\d+)/);

    // Navigate on to the day screen (skip the rest of day-1 resolution) by
    // continuing the generic loop -- but we only need the dashboard, which
    // is reachable from the NEXT day's intro screen, so advance through
    // the reckoning first.
    let guard = 0;
    while (guard++ < 60) {
      const body = await page.locator('.mv').innerText();
      if (await page.locator('button.mv-btn', { hasText: 'Open the Claim Round' }).count() && /Day 2/.test(body)) break;
      if (await page.locator('button.mv-btn', { hasText: 'Open the Claim Round' }).count()) break;
      if (await page.locator('button.mv-btn', { hasText: 'Claim Selected' }).count() || await page.locator('button.mv-btn', { hasText: 'Pass This Round' }).count()) { await clickFirst(page, 'button.mv-btn', /Claim Selected|Pass This Round/); continue; }
      if (await page.locator('text=Pass the iPad to').count()) { await clickFirst(page, 'button.mv-btn', 'We are'); await sleep(10); continue; }
      if (/Set a secret policy/.test(body)) { await clickFirst(page, 'button.mv-btn', 'Seal Policies'); continue; }
      if (await page.locator('text=Talk it over as a team').count()) { await page.locator('.mv-card').first().click(); await sleep(20); continue; }
      if (await page.locator('button.mv-btn', { hasText: /Listen to|Not now/ }).count()) { await clickFirst(page, 'button.mv-btn', 'Not now'); continue; }
      if (await page.locator('text=Propose a Trade').count()) { await clickFirst(page, 'button.mv-btn', 'Skip Trading'); continue; }
      if (await page.locator('text=Trade Offer').count()) { await clickFirst(page, 'button.mv-btn', 'Decline the Trade'); continue; }
      if (await page.locator('button.mv-btn', { hasText: 'Turn Them Away' }).count()) { await clickFirst(page, 'button.mv-btn', 'Turn Them Away'); continue; }
      if (await page.locator('button.mv-btn', { hasText: /Next Day|See the Outcome|Continue/ }).count()) { await clickFirst(page, 'button.mv-btn', /Next Day|See the Outcome|Continue/); continue; }
      await sleep(15);
    }

    const dayBodyBefore = await page.locator('.mv').innerText();
    expect(await page.locator('button.mv-btn', { hasText: 'Game Master Dashboard' }).count() === 1, 'Part 3: Dashboard button present on the day screen');
    await clickFirst(page, 'button.mv-btn', 'Game Master Dashboard');
    await sleep(30);
    const dashBody = await page.locator('.mv').innerText();
    // Strip the dashboard's own fixed disclaimer sentence before checking
    // for leaked content -- it legitimately names "policies" and "trade
    // offer" while describing the feature, not while revealing anyone's.
    const dashBodyMinusDisclaimer = dashBody.replace(
      /Read-only\. Never shows a team.s secret store policies or an in-progress trade offer, and nothing here can be changed from this screen\./, '');
    expect(/Team 1/.test(dashBody) && /Health \d+/.test(dashBody) && /pts/.test(dashBody),
      'Part 3: dashboard shows per-team public status (name, health, points)');
    expect(/council trust/i.test(dashBody), 'Part 3: dashboard shows council trust in Moral Mode');
    expect(!/hoard/i.test(dashBodyMinusDisclaimer), 'Part 3: dashboard never names the Hoard policy this team actually set');
    expect(!/open door|secret polic|\btrade\b|trade offer/i.test(dashBodyMinusDisclaimer),
      'Part 3: dashboard never names any store-policy option or trade-offer text outside its own disclaimer');
    await clickFirst(page, 'button.mv-btn', 'Back');
    await sleep(30);
    const dayBodyAfter = await page.locator('.mv').innerText();
    expect(dayBodyAfter === dayBodyBefore, 'Part 3: Back returns to an identical day screen (no state mutated by viewing the dashboard)');
    expect(errors.length === 0, 'Part 3: no page errors (' + JSON.stringify(errors) + ')');
    await page.close();
  }

  // --- Part 4: toggling Game Master Mode on in setup, then choosing Single
  // Player instead of Multiplayer, resets the toggle -- no dashboard button
  // ever appears in the Single Player game that follows. ---
  {
    const { page, errors } = await newEnginePage(browser, baseOpts());
    await toSetup(page);
    await clickFirst(page, 'button.mv-btn', 'Game Master Mode: Off');
    await sleep(30);
    await clickFirst(page, 'button.mv-btn', 'Single Player');
    let guard = 0;
    while (guard++ < 40) {
      if (await page.locator('button.mv-btn', { hasText: 'Open the Claim Round' }).count()) break;
      if (await page.locator('text=Pass the iPad to').count()) { await clickFirst(page, 'button.mv-btn', 'We are'); await sleep(10); continue; }
      if (await handleLocationSelect(page)) continue;
      if (await page.locator('button.mv-btn', { hasText: /Listen to|Not now/ }).count()) { await clickFirst(page, 'button.mv-btn', 'Not now'); continue; }
      if (await page.locator('button.mv-btn', { hasText: 'Start the Shelter' }).count()) { await clickFirst(page, 'button.mv-btn', 'Start the Shelter'); continue; }
      await sleep(15);
    }
    expect(await page.locator('button.mv-btn', { hasText: 'Game Master Dashboard' }).count() === 0,
      'Part 4: Single Player carries no Game Master Dashboard button even though the toggle was left On in setup');
    expect(errors.length === 0, 'Part 4: no page errors (' + JSON.stringify(errors) + ')');
    await page.close();
  }

  await browser.close();
  process.exit(failed ? 1 : 0);
}
run().catch((e) => { console.error(e.stack); process.exit(1); });
