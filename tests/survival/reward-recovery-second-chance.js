// Section 8 (Immediate Excitement, Momentum, and the Reward/Punishment
// System) -- "Fairness and recovery": every delayed punishment needs a
// real way back, not a one-way ratchet. Verifies, against the real
// running engine, that the Mall's new "A Second Chance at the Kitchen"
// challenge actually claws back part of a prior permanent resource
// loss once the team has since claimed real security of its own --
// and does NOT recover anything for a team that never does.
const { chromium, newEnginePage, clickFirst, sleep, handleLocationSelect, resolveTeamLocations } = require('./_harness.js');

const DAYS = 8;
function noLocationChallenges() { const a = []; for (let i = 0; i < DAYS; i++) a.push('__none__'); return a; }
// Needs food: 0 explicitly listed (not just water) so the Reckoning
// screen actually prints a "Food: need ..." line every day -- the
// engine only lists a need at all when it's a key of that day's own
// crisis.need object, regardless of its value.
function forcedCrisisZero() {
  const arr = [];
  for (let i = 0; i < DAYS - 1; i++) arr.push({ name: 'Forced Day ' + (i + 1), hint: 'forced for test', need: { water: 0, food: 0 } });
  arr.push({ name: 'Forced Final', hint: 'forced for test', need: { water: 0, food: 0 } });
  return arr;
}

// Plays through one day's full cycle for a 2-team game, optionally
// claiming one specific store by name on Team 1's own claim screen
// (used on day 1 to claim the Food Court Kitchen so the forced
// mall_kitchen_looted challenge has an eligible target, and later to
// claim the Security Office so the forced Second Chance challenge's
// recovery condition is actually met).
async function playOneDay(page, claimCardText) {
  let guard = 0, body = '', claimed = false;
  while (guard++ < 300) {
    body = await page.locator('.mv').innerText();
    if (/^Reckoning: Day \d+/m.test(body)) return body;
    if (await page.locator('button.mv-btn', { hasText: 'Open the Claim Round' }).count()) { await clickFirst(page, 'button.mv-btn', 'Open the Claim Round'); continue; }
    if (await page.locator('text=Pass the iPad to').count()) { await clickFirst(page, 'button.mv-btn', 'We are'); await sleep(10); continue; }
    if (await handleLocationSelect(page)) continue;
    if (await page.locator('button.mv-btn', { hasText: /Listen to|Not now/ }).count()) { await clickFirst(page, 'button.mv-btn', 'Not now'); continue; }
    if (await page.locator('text=Search the Shelves').count()) { await clickFirst(page, 'button.mv-btn', 'Done Searching'); continue; }
    if (await page.locator('button.mv-btn', { hasText: /Claim Selected|Pass This Round/ }).count()) {
      if (!claimed && claimCardText && /^Team 1: Claim Stores/m.test(body)) {
        const exact = new RegExp('^' + claimCardText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$');
        const card = page.locator('.mv-card:not(.taken)').filter({ has: page.locator('.mv-ct', { hasText: exact }) }).first();
        if (await card.count()) { await card.click(); await sleep(50); claimed = true; }
      }
      await clickFirst(page, 'button.mv-btn', /Claim Selected|Pass This Round/);
      continue;
    }
    if (await page.locator('text=Propose a Trade').count()) { await clickFirst(page, 'button.mv-btn', 'Skip Trading'); continue; }
    if (await page.locator('text=Trade Offer').count()) { await clickFirst(page, 'button.mv-btn', 'Decline the Trade'); continue; }
    if (await page.locator('button.mv-btn', { hasText: 'Turn Them Away' }).count()) { await clickFirst(page, 'button.mv-btn', 'Turn Them Away'); continue; }
    if (await page.locator('button.mv-btn', { hasText: /Next Day|See the Outcome|Continue/ }).count()) { await clickFirst(page, 'button.mv-btn', /Next Day|See the Outcome|Continue/); continue; }
    await sleep(15);
  }
  return body;
}
// Independent Team Location Selection now runs for every team, Team 1
// included, in a freshly randomized order -- this test needs Team 1
// specifically at The Mall (its claim/supply assertions below read
// "Team 1" by name), so _harness.js's resolveTeamLocations() resolves
// every team's own "Choose Your Location" screen explicitly: Team 1
// gets the named pick, every other team gets whatever is still
// available (never a location reserved for a team not yet at its turn).
async function advanceOneDay(page) {
  let guard = 0;
  while (guard++ < 30) {
    if (await page.locator('button.mv-btn', { hasText: 'Next Day' }).count()) { await clickFirst(page, 'button.mv-btn', 'Next Day'); return; }
    if (await page.locator('button.mv-btn', { hasText: 'See the Outcome' }).count()) { await clickFirst(page, 'button.mv-btn', 'See the Outcome'); continue; }
    await sleep(20);
  }
}
function supplyFor(body, teamName, needLabel) {
  const safeTeam = teamName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = body.match(new RegExp(safeTeam + '[\\s\\S]*?' + needLabel + ': need [0-9.]+, supply (-?[0-9.]+)'));
  return m ? parseFloat(m[1]) : null;
}

function baseOpts() {
  return {
    mode: 'strategy', title: 'T', forcedCrisisSequence: forcedCrisisZero(),
    // 'lawyer' deliberately, not 'builder' -- the Builder's own
    // baseline role bonus (Safety +1, every day) would satisfy the
    // kitchen dependency's own safety check on its own, making the
    // original loss this test needs un-triggerable in the first place.
    forcedCrewPicks: ['lawyer', 'lawyer'], forcedDepPicks: ['none', 'none'],
    suppressRandomEvents: true,
    forcedChallengeSequence: ['__none__', 'mall_kitchen_looted', '__none__', 'mall_second_chance_kitchen'].concat(noLocationChallenges().slice(4))
  };
}

async function run() {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', headless: true });
  let failed = false;
  const expect = (cond, label) => {
    if (cond) console.log('PASS: ' + label);
    else { console.log('FAIL: ' + label); failed = true; }
  };

  // --- Part 1: the loss happens, then the team claims real security
  // of its own, then the Second Chance challenge recovers part of it.
  {
    const { page, errors } = await newEnginePage(browser, baseOpts());
    await page.waitForSelector('text=Add Team', { timeout: 8000 });
    await clickFirst(page, 'button.mv-btn', 'Next: Alliances');
    await page.waitForSelector('text=Form Alliances', { timeout: 8000 });
    await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
    await page.waitForSelector('text=Your Crew', { timeout: 8000 });
    await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
    await resolveTeamLocations(page, { 'Team 1': 'The Mall' });

    // Day 1: claim the Food Court Kitchen only, so the team has no
    // safety source at all -- the forced mall_kitchen_looted challenge
    // on day 2 needs an eligible target (dependencyFailing() requires
    // the team to hold the store AND lack a safety source).
    await playOneDay(page, 'Food court kitchen');
    await advanceOneDay(page);
    const day2Body = await playOneDay(page);
    expect(day2Body.indexOf('Looters cleared the unguarded kitchen') !== -1, 'Part 1: the kitchen-looted bad branch fired on day 2 (no safety source yet)');
    const beforeFood = supplyFor(day2Body, 'Team 1', 'Food');
    await advanceOneDay(page);
    // Day 3: claim the Security Office -- a real safety source, the
    // reachable recovery condition this challenge actually checks for.
    await playOneDay(page, 'Security office');
    await advanceOneDay(page);
    // Day 4: the forced Second Chance challenge should now recover
    // part of the loss, since the team has real security in place.
    const day4Body = await playOneDay(page);
    expect(day4Body.indexOf('A security presence helped recover some of what the kitchen looting cost') !== -1,
      'Part 1: the Second Chance challenge’s recovery branch fired on day 4 (Security Office now claimed)');
    const afterFood = supplyFor(day4Body, 'Team 1', 'Food');
    expect(beforeFood !== null && afterFood !== null && afterFood > beforeFood,
      'Part 1: Food supply is measurably higher after the recovery than right after the original loss (' + beforeFood + ' -> ' + afterFood + ')');
    expect(errors.length === 0, 'Part 1: no page errors (' + JSON.stringify(errors) + ')');
    await page.close();
  }

  // --- Part 2: control case -- a team that never claims any security
  // of its own gets no recovery; the loss still stands. ---
  {
    const { page, errors } = await newEnginePage(browser, baseOpts());
    await page.waitForSelector('text=Add Team', { timeout: 8000 });
    await clickFirst(page, 'button.mv-btn', 'Next: Alliances');
    await page.waitForSelector('text=Form Alliances', { timeout: 8000 });
    await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
    await page.waitForSelector('text=Your Crew', { timeout: 8000 });
    await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
    await resolveTeamLocations(page, { 'Team 1': 'The Mall' });

    await playOneDay(page, 'Food court kitchen');
    await advanceOneDay(page);
    await playOneDay(page); // day 2 -- loss applies, no security claimed
    await advanceOneDay(page);
    await playOneDay(page); // day 3 -- still no security claimed
    await advanceOneDay(page);
    const day4Body = await playOneDay(page);
    expect(day4Body.indexOf('The kitchen looting loss still stands. No recovery yet.') !== -1,
      'Part 2 (control): with no security ever claimed, the Second Chance challenge’s no-recovery branch fired instead');
    expect(errors.length === 0, 'Part 2: no page errors (' + JSON.stringify(errors) + ')');
    await page.close();
  }

  await browser.close();
  process.exit(failed ? 1 : 0);
}
run().catch((e) => { console.error(e.stack); process.exit(1); });
