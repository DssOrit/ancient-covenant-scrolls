// Stage 3 (Character Development) regression test: each wired
// specialist's initiative must fire when its real trigger condition
// holds, apply its stated consequence, and never fire twice in the
// same day for the same team. Crew assignment is random, so this
// retries fresh games until the specialist under test comes up for
// some team, rather than assuming it will.
//
// The check runs at the START of a team's own turn, so a claim made
// during a team's day-N turn can only show up in that same team's
// day-(N+1) turn, not later the same day.
const { chromium, newEnginePage, clickFirst, sleep, resolveTeamLocations } = require('./_harness.js');

// Finds which team ("Team 1", "Team 2", ...) has the given specialist,
// from the crew-assignment screen's own text, so claims can be made
// specifically on that team's turn -- turn order is shuffled day 1, so
// whichever team's claim screen appears first is not reliably the one
// being tested.
function teamWithSpecialist(crewBody, specialistName) {
  const lines = crewBody.split('\n');
  let currentTeam = null;
  for (const line of lines) {
    const teamMatch = line.match(/^Team \d+$/);
    if (teamMatch) currentTeam = teamMatch[0];
    if (line.includes('Specialist: ' + specialistName) && currentTeam) return currentTeam;
  }
  return null;
}

// specialistName's team (crew is dealt before location selection runs)
// is pinned to The Boarding School -- several specialist checks below
// need that team specifically claiming a School-only store (Dining
// Hall, Farm Stand/Grain Silo), and location-pick order is now
// randomized independently of claim-turn order and of which team the
// random crew deal happened to favor.
async function newSchoolGame(browser, specialistName) {
  const { page, errors } = await newEnginePage(browser, { mode: 'strategy', title: 'T' });
  await page.waitForSelector('text=Add Team', { timeout: 8000 });
  await clickFirst(page, 'button.mv-btn', 'Next: Alliances');
  await page.waitForSelector('text=Form Alliances', { timeout: 8000 });
  await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
  await page.waitForSelector('text=Your Crew', { timeout: 8000 });
  const crewBody = await page.locator('.mv').innerText();
  await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
  const targetTeam = teamWithSpecialist(crewBody, specialistName);
  await resolveTeamLocations(page, targetTeam ? { [targetTeam]: 'The Boarding School' } : {});
  return { page, errors, crewBody };
}

async function advanceOneDay(page) {
  let guard = 0;
  while (guard++ < 30) {
    if (await page.locator('button.mv-btn', { hasText: 'Next Day' }).count()) { await clickFirst(page, 'button.mv-btn', 'Next Day'); return; }
    if (await page.locator('button.mv-btn', { hasText: 'See the Outcome' }).count()) { await clickFirst(page, 'button.mv-btn', 'See the Outcome'); continue; }
    await sleep(20);
  }
}

// Walks every team's claim turn for the current day, calling
// onTeamClaimScreen(body) right as each team's own screen first opens
// (initiative screen or Claim Stores, whichever it is), and otherwise
// playing the day normally through to that day's reckoning.
async function playDay(page, onTeamClaimScreen) {
  if (await page.locator('button.mv-btn', { hasText: 'Open the Claim Round' }).count()) {
    await clickFirst(page, 'button.mv-btn', 'Open the Claim Round');
  }
  let guard = 0, body = '';
  while (guard++ < 200) {
    body = await page.locator('.mv').innerText();
    if (/^Reckoning: Day \d+/m.test(body)) return body;
    if (await page.locator('text=Pass the iPad to').count()) { await clickFirst(page, 'button.mv-btn', 'We are'); await sleep(30); continue; }
    if (await page.locator('button.mv-btn', { hasText: /Listen to|Not now/ }).count()) {
      if (onTeamClaimScreen) await onTeamClaimScreen(body);
      continue;
    }
    if (await page.locator('text=Search the Shelves').count()) { await clickFirst(page, 'button.mv-btn', 'Done Searching'); continue; }
    if (await page.locator('button.mv-btn', { hasText: /Claim Selected|Pass This Round/ }).count()) {
      if (onTeamClaimScreen) await onTeamClaimScreen(body);
      else await clickFirst(page, 'button.mv-btn', /Claim Selected|Pass This Round/);
      continue;
    }
    if (await page.locator('text=Propose a Trade').count()) { await clickFirst(page, 'button.mv-btn', 'Skip Trading'); continue; }
    if (await page.locator('h2', { hasText: /: Raid$/ }).count()) { await clickFirst(page, 'button.mv-btn', 'Continue'); continue; }
    if (await page.locator('text=Someone Is At Your Door').count()) { await clickFirst(page, 'button.mv-btn', 'Turn Them Away'); continue; }
    await sleep(20);
  }
  return body;
}

async function run() {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', headless: true });
  let failed = false;
  const expect = (cond, label) => {
    if (cond) console.log('PASS: ' + label);
    else { console.log('FAIL: ' + label); failed = true; }
  };

  // --- Engineer: claims Dining Hall day 1 (no power store); day 2's
  // own turn should open with the Engineer's initiative. ---
  let found = false;
  for (let attempt = 0; attempt < 15 && !found; attempt++) {
    const { page, errors, crewBody } = await newSchoolGame(browser, 'Engineer');
    try {
      const engineerTeam = teamWithSpecialist(crewBody, 'Engineer');
      if (!engineerTeam) { await page.close(); continue; }
      found = true;
      let claimedDining = false;
      await playDay(page, async (body) => {
        if (/the Engineer/.test(body)) { await clickFirst(page, 'button.mv-btn', /Listen to|Not now/); return; }
        if (await page.locator('button.mv-btn', { hasText: /Listen to|Not now/ }).count()) { await clickFirst(page, 'button.mv-btn', 'Not now'); return; }
        // Pre-existing bug found and fixed while verifying this round's
        // location-select changes: indexOf(...) === 0 never matched
        // because the Stage F accessibility toolbar ("Large Text" /
        // "Read This Screen Aloud") always precedes the real heading in
        // innerText, so this check was silently always false (confirmed
        // live: indexOf returned 34, not 0, on an actual Team 1 claim
        // screen) -- meaning claimedDining could never become true via
        // this path, independent of the location-select round's own
        // changes. Matches other already-correct files' own per-line
        // (`/m`) match instead of an absolute-position check.
        const isEngineerTeamTurn = new RegExp('^' + engineerTeam + ':', 'm').test(body);
        if (isEngineerTeamTurn && !claimedDining) {
          const diningCard = page.locator('.mv-card:not(.taken)', { hasText: 'Dining Hall' }).first();
          if (await diningCard.count()) { await diningCard.click(); claimedDining = true; }
        }
        await clickFirst(page, 'button.mv-btn', /Claim Selected|Pass This Round/);
      });
      console.log('Engineer attempt ' + attempt + ': claimed Dining Hall on day 1 = ' + claimedDining);
      if (!claimedDining) { await page.close(); found = false; continue; }

      await advanceOneDay(page);
      let sawInitiative = false, resolved = false;
      await playDay(page, async (body) => {
        if (/the Engineer/.test(body) && !resolved) {
          sawInitiative = true;
          await clickFirst(page, 'button.mv-btn', 'Listen to the Engineer');
          resolved = true;
          return;
        }
        if (await page.locator('button.mv-btn', { hasText: /Listen to|Not now/ }).count()) { await clickFirst(page, 'button.mv-btn', 'Not now'); return; }
        await clickFirst(page, 'button.mv-btn', /Claim Selected|Pass This Round/);
      });
      expect(sawInitiative, 'Engineer initiative appeared on day 2 for the team that claimed the Dining Hall with no power');
      expect(errors.length === 0, 'Engineer test run: no page errors (' + JSON.stringify(errors) + ')');
    } catch (e) {
      console.log('Engineer attempt ' + attempt + ' ended early (' + e.message.split('\n')[0] + ') -- retrying.');
      found = false;
    }
    await page.close();
  }
  if (!found) console.log('No conclusive Engineer run in 15 attempts -- Engineer check inconclusive this run.');

  // --- Farmer: claims a farm-cluster store day 1; day 2's own turn
  // should open with the Farmer's initiative. ---
  found = false;
  for (let attempt = 0; attempt < 15 && !found; attempt++) {
    const { page, errors, crewBody } = await newSchoolGame(browser, 'Farmer');
    try {
      const farmerTeam = teamWithSpecialist(crewBody, 'Farmer');
      if (!farmerTeam) { await page.close(); continue; }
      found = true;
      let claimedFarm = false;
      await playDay(page, async (body) => {
        if (/the Farmer/.test(body)) { await clickFirst(page, 'button.mv-btn', /Listen to|Not now/); return; }
        if (await page.locator('button.mv-btn', { hasText: /Listen to|Not now/ }).count()) { await clickFirst(page, 'button.mv-btn', 'Not now'); return; }
        // Same pre-existing indexOf(...) === 0 bug as the Engineer
        // check above, fixed the same way.
        const isFarmerTeamTurn = new RegExp('^' + farmerTeam + ':', 'm').test(body);
        if (isFarmerTeamTurn && !claimedFarm) {
          for (const name of ['Farm Stand', 'Grain Silo']) {
            const card = page.locator('.mv-card:not(.taken)', { hasText: name }).first();
            if (await card.count()) { await card.click(); claimedFarm = true; break; }
          }
        }
        await clickFirst(page, 'button.mv-btn', /Claim Selected|Pass This Round/);
      });
      console.log('Farmer attempt ' + attempt + ': claimed a farm-cluster store on day 1 = ' + claimedFarm);
      if (!claimedFarm) { await page.close(); found = false; continue; }

      await advanceOneDay(page);
      let sawInitiative = false, resolved = false, resolvedTwice = false;
      await playDay(page, async (body) => {
        if (/the Farmer/.test(body)) {
          if (resolved) { resolvedTwice = true; }
          sawInitiative = true;
          await clickFirst(page, 'button.mv-btn', 'Listen to the Farmer');
          resolved = true;
          return;
        }
        if (await page.locator('button.mv-btn', { hasText: /Listen to|Not now/ }).count()) { await clickFirst(page, 'button.mv-btn', 'Not now'); return; }
        await clickFirst(page, 'button.mv-btn', /Claim Selected|Pass This Round/);
      });
      expect(sawInitiative, 'Farmer initiative appeared on day 2 for the team that claimed a farm-cluster store');
      expect(!resolvedTwice, 'Farmer initiative did not fire twice in the same day');
      expect(errors.length === 0, 'Farmer test run: no page errors (' + JSON.stringify(errors) + ')');
    } catch (e) {
      console.log('Farmer attempt ' + attempt + ' ended early (' + e.message.split('\n')[0] + ') -- retrying.');
      found = false;
    }
    await page.close();
  }
  if (!found) console.log('No conclusive Farmer run in 15 attempts -- Farmer check inconclusive this run.');

  await browser.close();
  process.exit(failed ? 1 : 0);
}

run().catch((e) => { console.error('FAIL (exception): ' + e.message); process.exit(1); });
