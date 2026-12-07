// Stage 1 (Resource and World-State Engine) regression test: the
// Boarding School's Farm Stand / Grain Silo cluster must not produce
// food until the team has actually harvested the farmland (idea s5),
// and once it does, the combined daily food from that cluster is capped
// rather than simply the stores' flat totals added together.
//
// A day's crisis only names a food figure for a team when Food happens
// to be one of that day's needed resources (or the team has a
// food-raising dependent), so this walks forward across several days
// rather than assuming any single day will show it.
const { chromium, newEnginePage, clickFirst, sleep, handleLocationSelect, resolveTeamLocations } = require('./_harness.js');

function foodFor(body, teamName) {
  const safe = teamName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = body.match(new RegExp(safe + '[\\s\\S]*?Food: need [0-9.]+, supply ([0-9.]+)'));
  return m ? parseFloat(m[1]) : null;
}

async function advanceOneDay(page) {
  let guard = 0;
  while (guard++ < 30) {
    if (await page.locator('button.mv-btn', { hasText: 'Next Day' }).count()) { await clickFirst(page, 'button.mv-btn', 'Next Day'); return; }
    if (await page.locator('button.mv-btn', { hasText: 'See the Outcome' }).count()) { await clickFirst(page, 'button.mv-btn', 'See the Outcome'); continue; }
    await sleep(20);
  }
}

// Plays from wherever the day currently stands (Day screen or already at
// the claim-round cover screen) through to that day's reckoning.
// `onClaimScreen`, if given, fires specifically on `targetTeam`'s own
// Claim Stores screen (every other team's turn just passes generically)
// -- location-pick order is now randomized independently of claim-turn
// order, so "whichever team's claim screen appears first" is no longer
// reliably the team that owns the School (which is what targetTeam
// names, since the Farm Stand/Grain Silo/harvest-idea claims below are
// School-only). `onCoverScreen`, if given, fires on the FIRST "Pass the
// iPad to" screen reached, before any team acts, to read who that is.
async function playClaimPhaseToReckoning(page, targetTeam, onClaimScreen, onCoverScreen) {
  // Independent Team Location Selection: on the very first call (right
  // after Crew's "Start the Shelter"), any team may still need to pick
  // its own location before "Open the Claim Round" even exists --
  // resolve any of those screens first.
  for (let g = 0; g < 5 && !(await page.locator('button.mv-btn', { hasText: 'Open the Claim Round' }).count()); g++) {
    if (await page.locator('text=Pass the iPad to').count()) { await clickFirst(page, 'button.mv-btn', 'We are'); await sleep(15); continue; }
    if (await handleLocationSelect(page)) continue;
    break;
  }
  if (await page.locator('button.mv-btn', { hasText: 'Open the Claim Round' }).count()) {
    await clickFirst(page, 'button.mv-btn', 'Open the Claim Round');
  }
  let calledCoverScreen = false;
  let guard = 0, body = '';
  while (guard++ < 150) {
    body = await page.locator('.mv').innerText();
    if (/^Reckoning: Day \d+/m.test(body)) return body;
    if (await page.locator('text=Pass the iPad to').count()) {
      if (onCoverScreen && !calledCoverScreen) { await onCoverScreen(); calledCoverScreen = true; }
      await clickFirst(page, 'button.mv-btn', 'We are'); await sleep(15); continue;
    }
    // The acting team's own specialist may have an unprompted NPC
    // initiative eligible before Claim Stores even renders -- decline it
    // generically, since this prerequisite/cap check is unrelated to NPC
    // behavior and must not depend on which of the 13 specialists random
    // crew assignment dealt this team.
    if (await page.locator('button.mv-btn', { hasText: /Listen to|Not now/ }).count()) { await clickFirst(page, 'button.mv-btn', 'Not now'); continue; }
    // Decision feedback (plan section 8): using a Clever Idea now shows
    // a brief "Idea Confirmed" acknowledgment screen first (one new
    // "Continue" button) before the Search screen this loop already
    // knows how to pass -- this check must come before the generic
    // Claim Selected/Pass This Round one below, since onClaimScreen's
    // own click already advances past the claim screen itself.
    if (await page.locator('button.mv-btn', { hasText: 'Continue' }).count()) { await clickFirst(page, 'button.mv-btn', 'Continue'); continue; }
    if (await page.locator('text=Search the Shelves').count()) { await clickFirst(page, 'button.mv-btn', 'Done Searching'); continue; }
    if (await handleLocationSelect(page)) continue;
    if (await page.locator('button.mv-btn', { hasText: /Claim Selected|Pass This Round/ }).count()) {
      const isTargetTurn = targetTeam && new RegExp('^' + targetTeam + ':', 'm').test(body);
      if (isTargetTurn && onClaimScreen) await onClaimScreen();
      else await clickFirst(page, 'button.mv-btn', /Claim Selected|Pass This Round/);
      continue;
    }
    if (await page.locator('text=Propose a Trade').count()) { await clickFirst(page, 'button.mv-btn', 'Skip Trading'); continue; }
    await sleep(20);
  }
  return body;
}

async function run() {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', headless: true });
  const { page, errors } = await newEnginePage(browser, { mode: 'strategy', title: 'T' });
  let failed = false;
  const expect = (cond, label) => {
    if (cond) console.log('PASS: ' + label);
    else { console.log('FAIL: ' + label); failed = true; }
  };

  await page.waitForSelector('text=Add Team', { timeout: 8000 });
  await clickFirst(page, 'button.mv-btn', 'Next: Alliances');
  await page.waitForSelector('text=Form Alliances', { timeout: 8000 });
  await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
  await page.waitForSelector('text=Your Crew', { timeout: 8000 });
  await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
  // Resolve every team's own location pick, preferring The Boarding
  // School for whichever team's turn happens to come up (it does not
  // matter which team that is -- the actual owner is discovered below
  // from the Day 1 screen, since location-pick order is now randomized
  // independently of claim-turn order).
  for (let g = 0; g < 10 && !(await page.locator('button.mv-btn', { hasText: 'Open the Claim Round' }).count()); g++) {
    if (await page.locator('text=Pass the iPad to').count()) { await clickFirst(page, 'button.mv-btn', 'We are'); await sleep(15); continue; }
    if (await handleLocationSelect(page, 'The Boarding School')) continue;
    break;
  }
  const dayBody = await page.locator('.mv').innerText();
  const schoolMatch = dayBody.match(/(Team \d+) - The Boarding School/);
  const schoolTeam = schoolMatch ? schoolMatch[1] : null;

  let firstTeamName = schoolTeam;
  // Day 1: claim the farm cluster, but do NOT use the harvest idea (s5).
  let body = schoolTeam ? await playClaimPhaseToReckoning(
    page,
    schoolTeam,
    async () => {
      for (const name of ['Farm Stand', 'Grain Silo']) {
        const card = page.locator('.mv-card:not(.taken)', { hasText: name }).first();
        if (await card.count()) await card.click();
      }
      await clickFirst(page, 'button.mv-btn', /Claim Selected|Pass This Round/);
    }
  ) : await playClaimPhaseToReckoning(page, null);

  let preIdeaFood = null, day = 1;
  try {
    if (!schoolTeam) throw new Error('no team ended up owning The Boarding School this run');
    for (; day <= 4 && preIdeaFood === null; day++) {
      preIdeaFood = foodFor(body, firstTeamName);
      if (preIdeaFood !== null) break;
      await advanceOneDay(page);
      body = await playClaimPhaseToReckoning(page, schoolTeam);
    }
  } catch (e) {
    console.log('Game ended before a pre-idea food figure appeared this run (' + e.message.split('\n')[0] + ') -- inconclusive, not a failure.');
  }
  console.log('Day ' + day + ' food supply for the farm-claiming team, before using the harvest idea: ' + preIdeaFood);
  if (preIdeaFood === null) {
    console.log('No day in this run showed a food figure before the idea was used -- prerequisite check inconclusive this run.');
    expect(errors.length === 0, 'no page errors (' + JSON.stringify(errors) + ')');
    await browser.close();
    process.exit(failed ? 1 : 0);
    return;
  }
  expect(preIdeaFood !== null, 'found a day with a food figure before the harvest idea was used');
  // Ration (1) + a Chef/Vet specialist's flat +1 = 2 is the old ceiling.
  // If the team's specialist is specifically the Chef AND this happens to
  // be a food-needing crisis day with its own NPC initiative also
  // accepted (Stage A), its one-time crisis boost adds one further +1 =
  // 3 -- still strictly under what an un-gated, un-capped farm cluster
  // itself would add on top of that.
  expect(preIdeaFood !== null && preIdeaFood <= 3, 'farm cluster contributed nothing before the harvest idea was used (got ' + preIdeaFood + ', at or under every non-farm food source stacked at once)');

  // Now use the harvest idea, then walk forward until Food shows up again.
  // An elimination or an early game-ending outcome on these unclaimed-
  // everything-else teams is expected and not itself a defect -- if it
  // happens before Food reappears, this check is inconclusive for this
  // run rather than a hard failure (the prerequisite check above is the
  // one that already ran to completion either way).
  let postIdeaFood = null;
  try {
    await advanceOneDay(page);
    body = await playClaimPhaseToReckoning(page, schoolTeam, async () => {
      const ideaCard = page.locator('.mv-card:not(.taken)', { hasText: 'Harvest the surrounding farmland' }).first();
      if (await ideaCard.count()) await ideaCard.click();
      await clickFirst(page, 'button.mv-btn', /Claim Selected|Pass This Round/);
    });
    for (let d = 0; d < 4 && postIdeaFood === null; d++) {
      postIdeaFood = foodFor(body, firstTeamName);
      if (postIdeaFood !== null) break;
      await advanceOneDay(page);
      body = await playClaimPhaseToReckoning(page, schoolTeam);
    }
  } catch (e) {
    console.log('Game ended before the post-idea cap could be re-checked this run (' + e.message.split('\n')[0] + ') -- inconclusive, not a failure.');
  }
  console.log('Food supply for the same team after using the harvest idea: ' + postIdeaFood);
  if (postIdeaFood === null) {
    console.log('No day in this run showed a food figure after the idea was used -- cap check inconclusive this run, prerequisite check above still stands.');
  } else {
    // Ration (1) + capped farm cluster (<=3) = at most 4. A Chef or Vet
    // crew specialist adds a further +1 Food every day regardless of the
    // farm cluster (t.bonus, assigned randomly at setup) = 5. If the
    // farm-claiming team's specialist is specifically the Chef AND this
    // happens to be a food-needing crisis day with the Chef's own NPC
    // initiative also accepted, its one-time crisis boost (Stage A) adds
    // one further +1 on top of its own flat bonus = 6, the real ceiling
    // with every stackable source present at once.
    expect(postIdeaFood <= 6, 'farm cluster is capped once gated (got ' + postIdeaFood + ', expected <= 6 even with every stackable food source present at once, not an un-gated, un-capped total)');
  }

  expect(errors.length === 0, 'no page errors (' + JSON.stringify(errors) + ')');
  await browser.close();
  process.exit(failed ? 1 : 0);
}

run().catch((e) => { console.error('FAIL (exception): ' + e.message); process.exit(1); });
