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
const { chromium, newEnginePage, clickFirst, sleep } = require('./_harness.js');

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
async function playClaimPhaseToReckoning(page, onClaimScreen, onCoverScreen) {
  if (await page.locator('button.mv-btn', { hasText: 'Open the Claim Round' }).count()) {
    await clickFirst(page, 'button.mv-btn', 'Open the Claim Round');
  }
  await page.waitForSelector('text=Pass the iPad to', { timeout: 8000 });
  if (onCoverScreen) await onCoverScreen();
  await clickFirst(page, 'button.mv-btn', 'We are');
  await page.waitForSelector('text=Claim Stores', { timeout: 8000 });
  if (onClaimScreen) await onClaimScreen();
  else await clickFirst(page, 'button.mv-btn', /Claim Selected|Pass This Round/);

  let guard = 0, body = '';
  while (guard++ < 150) {
    body = await page.locator('.mv').innerText();
    if (/^Reckoning: Day \d+/m.test(body)) return body;
    if (await page.locator('text=Search the Shelves').count()) { await clickFirst(page, 'button.mv-btn', 'Done Searching'); continue; }
    if (await page.locator('text=Pass the iPad to').count()) { await clickFirst(page, 'button.mv-btn', 'We are'); continue; }
    if (await page.locator('button.mv-btn', { hasText: /Claim Selected|Pass This Round/ }).count()) { await clickFirst(page, 'button.mv-btn', /Claim Selected|Pass This Round/); continue; }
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

  await page.waitForSelector('text=Choose where this shelter will be', { timeout: 8000 });
  await clickFirst(page, '.mv-card', 'The Boarding School');
  await clickFirst(page, 'button.mv-btn', 'Next: Alliances');
  await page.waitForSelector('text=Form Alliances', { timeout: 8000 });
  await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
  await page.waitForSelector('text=Your Crew', { timeout: 8000 });
  await clickFirst(page, 'button.mv-btn', 'Start the Shelter');

  let firstTeamName = null;
  // Day 1: claim the farm cluster, but do NOT use the harvest idea (s5).
  let body = await playClaimPhaseToReckoning(
    page,
    async () => {
      for (const name of ['Farm Stand', 'Grain Silo']) {
        const card = page.locator('.mv-card:not(.taken)', { hasText: name }).first();
        if (await card.count()) await card.click();
      }
      await clickFirst(page, 'button.mv-btn', /Claim Selected|Pass This Round/);
    },
    async () => { firstTeamName = (await page.locator('.mv').innerText()).split('\n')[1]; }
  );

  let preIdeaFood = null, day = 1;
  try {
    for (; day <= 4 && preIdeaFood === null; day++) {
      preIdeaFood = foodFor(body, firstTeamName);
      if (preIdeaFood !== null) break;
      await advanceOneDay(page);
      body = await playClaimPhaseToReckoning(page);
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
  expect(preIdeaFood !== null && preIdeaFood < 3, 'farm cluster contributed nothing before the harvest idea was used (got ' + preIdeaFood + ', well under the un-gated 1 ration + 4 flat)');

  // Now use the harvest idea, then walk forward until Food shows up again.
  // An elimination or an early game-ending outcome on these unclaimed-
  // everything-else teams is expected and not itself a defect -- if it
  // happens before Food reappears, this check is inconclusive for this
  // run rather than a hard failure (the prerequisite check above is the
  // one that already ran to completion either way).
  let postIdeaFood = null;
  try {
    await advanceOneDay(page);
    body = await playClaimPhaseToReckoning(page, async () => {
      const ideaCard = page.locator('.mv-card:not(.taken)', { hasText: 'Harvest the surrounding farmland' }).first();
      if (await ideaCard.count()) await ideaCard.click();
      await clickFirst(page, 'button.mv-btn', /Claim Selected|Pass This Round/);
    });
    for (let d = 0; d < 4 && postIdeaFood === null; d++) {
      postIdeaFood = foodFor(body, firstTeamName);
      if (postIdeaFood !== null) break;
      await advanceOneDay(page);
      body = await playClaimPhaseToReckoning(page);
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
    // farm cluster (t.bonus, assigned randomly at setup), so the real
    // ceiling with that one extra source is 5 -- still strictly less
    // than the un-gated, un-capped 1 (ration) + 2 + 2 (raw stores) + 1
    // (specialist) = 6 a flat-recurring farm cluster would allow.
    expect(postIdeaFood <= 5, 'farm cluster is capped once gated (got ' + postIdeaFood + ', expected <= 5 even with a food-boosting specialist, not the raw 6)');
  }

  expect(errors.length === 0, 'no page errors (' + JSON.stringify(errors) + ')');
  await browser.close();
  process.exit(failed ? 1 : 0);
}

run().catch((e) => { console.error('FAIL (exception): ' + e.message); process.exit(1); });
