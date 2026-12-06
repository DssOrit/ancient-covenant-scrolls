// Stage 6 (Rewards and Persistence) required test: the achievement
// must fire exactly once per qualifying game, and never again on a
// repeat of an already-awarded condition. Plays two real, complete
// qualifying games back to back in the SAME browser storage (the
// "Play Again" flow, exactly as a real player would hit it) and reads
// the actual outcome screen each time -- not a reimplementation of the
// award logic, the real engine's own screens.
const { chromium, newEnginePage, clickFirst, sleep, handleLocationSelect, resolveTeamLocations } = require('./_harness.js');

async function clickCardContaining(page, text) {
  const card = page.locator('.mv-card:not(.taken)', { hasText: text }).first();
  if (await card.count()) { const full = await card.innerText(); await card.click(); return full; }
  return null;
}
const NEED_NAMES = ['Water', 'Food', 'Medicine', 'Warmth', 'Power', 'Safety'];
function needsSupplied(cardText) { return NEED_NAMES.filter((n) => new RegExp(n + ' \\d').test(cardText)); }
async function claimAnyDefensiveStore(page, alreadyPicked, covered) {
  const cards = page.locator('.mv-card:not(.taken)');
  const n = await cards.count();
  let best = null, bestNew = -1, bestTxt = null;
  for (let i = 0; i < n; i++) {
    const c = cards.nth(i);
    const txt = await c.innerText();
    if (/Luxury goods/.test(txt)) continue;
    if (/Costs \d+ pts, gains/.test(txt)) continue;
    if (alreadyPicked.has(txt)) continue;
    const newNeeds = needsSupplied(txt).filter((need) => !covered.has(need)).length;
    if (newNeeds > bestNew) { bestNew = newNeeds; best = c; bestTxt = txt; }
  }
  if (!best) return null;
  await best.click();
  const after = await page.locator('.mv').innerText();
  if (/Too expensive|Three stores at most/.test(after)) { await best.click(); alreadyPicked.add(bestTxt); return 'retry'; }
  alreadyPicked.add(bestTxt);
  needsSupplied(bestTxt).forEach((need) => covered.add(need));
  return bestTxt;
}
async function teamAClaim(page, day, covered) {
  const picked = new Set();
  let farmClaimed = false;
  if (day === 2) {
    let farmCard = await clickCardContaining(page, 'Farm Stand');
    if (!farmCard) farmCard = await clickCardContaining(page, 'Grain Silo');
    if (farmCard) { farmClaimed = true; picked.add(farmCard); covered.add('Food'); }
    await clickCardContaining(page, 'Harvest the surrounding farmland');
  }
  const cap = 3 - (farmClaimed ? 1 : 0);
  let picks = 0, guard = 0;
  while (picks < cap && guard++ < cap + 3) {
    const got = await claimAnyDefensiveStore(page, picked, covered);
    if (!got) break;
    if (got !== 'retry') picks++;
  }
  await clickFirst(page, 'button.mv-btn', /Claim Selected|Pass This Round/);
}

// A trimmed copy of school-finale-branch.js's maintained-path player:
// one team plays well and claims+harvests the farm cluster, the other
// deliberately claims nothing, so the farm-focused team reliably wins
// with the achievement's qualifying condition genuinely true. Starts
// from setup() (the entry screen for a fresh game, whether this is the
// very first game this page plays or a "Play Again" restart) rather
// than from the engine's own top-level open(), since a second game in
// the same page must go through setup() again, not re-trigger a resume
// prompt. Team 1 is pinned to The Boarding School explicitly (location
// pick order is now randomized independently of claim-turn order, so
// "whichever team's claim screen appears first" is no longer reliably
// the same team that owns the farm cluster -- Team 1 is always the
// farm-claiming team below instead of discovering it dynamically).
async function playQualifyingGameFromPickLocation(page) {
  await page.waitForSelector('text=Add Team', { timeout: 8000 });
  await clickFirst(page, 'button.mv-btn', 'Next: Alliances');
  await page.waitForSelector('text=Form Alliances', { timeout: 8000 });
  await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
  await page.waitForSelector('text=Your Crew', { timeout: 8000 });
  await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
  await resolveTeamLocations(page, { 'Team 1': 'The Boarding School' });

  const teamA = 'Team 1';
  let day = 0;
  const covered = new Set();
  for (let guard = 0; guard < 1500; guard++) {
    const body = await page.locator('.mv').innerText();
    if (/Survives and Wins|No Survivors|The Shelter Falls/m.test(body)) return { body: body, stalled: false };
    if (await page.locator('button.mv-btn', { hasText: 'Open the Claim Round' }).count()) {
      const dm = body.match(/Day (\d+) of/); if (dm) day = parseInt(dm[1], 10);
      await clickFirst(page, 'button.mv-btn', 'Open the Claim Round'); continue;
    }
    if (await page.locator('button.mv-btn', { hasText: 'See the Outcome' }).count()) { await clickFirst(page, 'button.mv-btn', 'See the Outcome'); continue; }
    if (await page.locator('button.mv-btn', { hasText: 'Next Day' }).count()) { await clickFirst(page, 'button.mv-btn', 'Next Day'); continue; }
    if (await page.locator('text=Pass the iPad to').count()) { await clickFirst(page, 'button.mv-btn', 'We are'); await sleep(15); continue; }
    if (await handleLocationSelect(page)) continue;
    if (await page.locator('button.mv-btn', { hasText: /Listen to|Not now/ }).count()) {
      await clickFirst(page, 'button.mv-btn', 'Not now'); continue;
    }
    if (await page.locator('button.mv-btn', { hasText: /Claim Selected|Pass This Round/ }).count()) {
      // /m: the Stage F accessibility toolbar now renders ahead of the
      // screen's own heading inside the same .mv container, so the
      // heading is the start of its own line, not of the whole string.
      const m = body.match(/^([^\n]+?): Claim Stores/m);
      const name = m ? m[1] : null;
      if (name === teamA) {
        // No early exit on a missing farm store this time -- the game
        // just plays out normally and won't qualify this attempt
        // (farmMaintained can never be true without the store), which
        // the retry loop below handles the same as any other
        // non-qualifying outcome, via the real Play Again flow.
        await teamAClaim(page, day, covered);
      } else { await clickFirst(page, 'button.mv-btn', /Claim Selected|Pass This Round/); }
      continue;
    }
    if (await page.locator('text=Search the Shelves').count()) { await clickFirst(page, 'button.mv-btn', 'Done Searching'); continue; }
    if (await page.locator('text=Propose a Trade').count()) { await clickFirst(page, 'button.mv-btn', 'Skip Trading'); continue; }
    if (await page.locator('text=Trade Offer').count()) { await clickFirst(page, 'button.mv-btn', 'Decline the Trade'); continue; }
    if (await page.locator('text=Someone Is At Your Door').count() && await page.locator('button.mv-btn', { hasText: 'Turn Them Away' }).count()) {
      await clickFirst(page, 'button.mv-btn', 'Turn Them Away'); continue;
    }
    if (await page.locator('button.mv-btn', { hasText: 'Continue' }).count()) { await clickFirst(page, 'button.mv-btn', 'Continue'); continue; }
    return { body: body, stalled: true };
  }
  return { body: '(guard exhausted)', stalled: true };
}

async function playOneQualifyingWin(page, maxAttempts) {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const r = await playQualifyingGameFromPickLocation(page);
    if (!r.stalled && /Survives and Wins/.test(r.body) && /The Farm Held/i.test(r.body)) return r.body;
    // Reset back to a fresh setup() for the next attempt via the same
    // "Play Again" path a real player would use, whatever screen this
    // attempt ended on.
    if (!r.stalled) {
      await clickFirst(page, 'button.mv-btn', /See the Full Record/).catch(() => {});
      await clickFirst(page, 'button.mv-btn', 'Play Again').catch(() => {});
    } else {
      return null; // a genuine stall is a real failure, not worth retrying blindly
    }
  }
  return null;
}

async function run() {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', headless: true });
  let failed = false;
  const expect = (cond, label) => {
    if (cond) console.log('PASS: ' + label);
    else { console.log('FAIL: ' + label); failed = true; }
  };

  const { page, errors } = await newEnginePage(browser, { mode: 'strategy', title: 'T' });
  await page.evaluate(() => { try { localStorage.removeItem('survival_achievements_v1'); } catch (e) {} });

  const firstOutcome = await playOneQualifyingWin(page, 20);
  expect(!!firstOutcome, 'the first qualifying game reached a Farm Held win within 20 attempts');
  if (firstOutcome) {
    expect(/Achievement Unlocked/i.test(firstOutcome), 'the achievement notice appears the first time the condition is met');
  }

  // Start a second game the same "Play Again" way and qualify again.
  await clickFirst(page, 'button.mv-btn', /See the Full Record/).catch(() => {});
  await clickFirst(page, 'button.mv-btn', 'Play Again').catch(() => {});
  const secondOutcome = await playOneQualifyingWin(page, 20);
  expect(!!secondOutcome, 'the second qualifying game also reached a Farm Held win within 20 attempts');
  if (secondOutcome) {
    expect(/The Farm Held/i.test(secondOutcome), 'the Farm Held finale text still shows on the second qualifying game (it is not the achievement)');
    expect(!/Achievement Unlocked/i.test(secondOutcome), 'the achievement notice does NOT appear again on the second qualifying game');
  }

  const storedAfter = await page.evaluate(() => {
    try { const raw = localStorage.getItem('survival_achievements_v1'); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
  });
  expect(!!(storedAfter && storedAfter.farm_held === true), 'the achievement is recorded in the persisted achievements store');

  expect(errors.length === 0, 'no page errors (' + JSON.stringify(errors) + ')');

  await page.close();
  await browser.close();
  process.exit(failed ? 1 : 0);
}

run().catch((e) => { console.error('FAIL (exception): ' + e.message); process.exit(1); });
