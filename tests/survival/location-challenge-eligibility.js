// Stage C safeguard, the same discipline school-challenge-eligibility.js
// already established for the School: every one of the 20 new
// location challenges' eligibility checks must be tested for the
// FALSE case (none of them fire when its prerequisite is absent), not
// only the true case. Both teams here own nothing at all, ever, across
// several days, so none of any location's challenge triggers (each
// keyed to owning a specific store, a specific dependency being
// unmet, or stores.length > 0) can be true -- if any challenge title
// (from this game's own location OR the second location merged into
// it -- every 2-4 team game merges a second random location, see
// begin()) ever appears anyway, that is exactly the false-positive-
// eligibility bug this safeguard exists to catch.
//
// This also covers the safety and hazard challenges (Crowd at the
// Doors, The Escalators Give Out, Beyond the Fence Line, and so on)
// that location-challenge-pools.js deliberately does not force, since
// forcing those would need 3-4 specific named stores in the same
// day-1 pool at once rather than 2 -- the false case here needs no
// stores at all, so it is unaffected by that constraint.
const { chromium, newEnginePage, clickFirst, sleep, handleLocationSelect } = require('./_harness.js');

const ALL_LOCATION_TITLES = [
  // School (Stage 5, unchanged) -- included so a merged game that
  // folds the School in is covered too.
  'A Late Freeze', 'The Boiler Falters', 'A Contamination Scare', 'Beyond the Fence',
  // Mall
  'The Grid Sputters', 'Looters at the Kitchen', 'Crowd at the Doors', 'The Escalators Give Out',
  // Airport
  'The Farm Run Runs Dry', 'The Charging Bank Drains', 'Beyond the Fence Line', 'Fumes on the Tarmac',
  // Hospital
  'The Compounding Line Falters', 'The Cold Chain Breaks', 'A Ward Short-Staffed', 'A Medication Mix-Up',
  // Hotel
  'The River Run Thins Out', 'The Banquet Kitchen Runs Dry', 'Trouble at the Riverbank', 'The Pool Turns Green',
  // Military Base
  'The Motor Pool Runs Short on Parts', 'The Fuel Depot Is Pilfered', 'Beyond the Wire', 'Old Ordnance in Storage'
];

const LOCATIONS = ['The Mall', 'The Airport', 'The Hospital', 'The Hotel', 'The Military Base'];

async function run() {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', headless: true });
  let failed = false;
  const expect = (cond, label) => {
    if (cond) console.log('PASS: ' + label);
    else { console.log('FAIL: ' + label); failed = true; }
  };

  for (const card of LOCATIONS) {
    const { page, errors } = await newEnginePage(browser, { mode: 'strategy', title: 'T' });
    await page.waitForSelector('text=Choose where this shelter will be', { timeout: 8000 });
    await clickFirst(page, '.mv-card', card);
    await clickFirst(page, 'button.mv-btn', 'Next: Alliances');
    await page.waitForSelector('text=Form Alliances', { timeout: 8000 });
    await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
    await page.waitForSelector('text=Your Crew', { timeout: 8000 });
    await clickFirst(page, 'button.mv-btn', 'Start the Shelter');

    let sawChallenge = false, sawTitle = null, guard = 0, daysSeen = 0;
    while (guard++ < 400 && daysSeen < 4) {
      const body = await page.locator('.mv').innerText();
      if (/Survives and Wins|No Survivors|The Shelter Falls/m.test(body)) break;
      for (const title of ALL_LOCATION_TITLES) {
        if (body.indexOf(title) !== -1) { sawChallenge = true; sawTitle = title; }
      }
      if (await page.locator('button.mv-btn', { hasText: 'Open the Claim Round' }).count()) { daysSeen++; await clickFirst(page, 'button.mv-btn', 'Open the Claim Round'); continue; }
      if (await page.locator('button.mv-btn', { hasText: 'See the Outcome' }).count()) { await clickFirst(page, 'button.mv-btn', 'See the Outcome'); continue; }
      if (await page.locator('button.mv-btn', { hasText: 'Next Day' }).count()) { await clickFirst(page, 'button.mv-btn', 'Next Day'); continue; }
      if (await page.locator('text=Pass the iPad to').count()) { await clickFirst(page, 'button.mv-btn', 'We are'); await sleep(15); continue; }
      if (await handleLocationSelect(page)) continue;
      if (await page.locator('button.mv-btn', { hasText: /Listen to|Not now/ }).count()) { await clickFirst(page, 'button.mv-btn', 'Not now'); continue; }
      if (await page.locator('button.mv-btn', { hasText: /Claim Selected|Pass This Round/ }).count()) { await clickFirst(page, 'button.mv-btn', /Claim Selected|Pass This Round/); continue; }
      if (await page.locator('text=Search the Shelves').count()) { await clickFirst(page, 'button.mv-btn', 'Done Searching'); continue; }
      if (await page.locator('text=Propose a Trade').count()) { await clickFirst(page, 'button.mv-btn', 'Skip Trading'); continue; }
      if (await page.locator('text=Trade Offer').count()) { await clickFirst(page, 'button.mv-btn', 'Decline the Trade'); continue; }
      if (await page.locator('text=Someone Is At Your Door').count() && await page.locator('button.mv-btn', { hasText: 'Turn Them Away' }).count()) { await clickFirst(page, 'button.mv-btn', 'Turn Them Away'); continue; }
      if (await page.locator('button.mv-btn', { hasText: 'Continue' }).count()) { await clickFirst(page, 'button.mv-btn', 'Continue'); continue; }
      break;
    }

    expect(daysSeen >= 1, card + ': the run actually opened at least one claim round with nobody owning anything (' + daysSeen + ' day(s) seen)');
    expect(!sawChallenge, card + ': no location challenge fired for a team that owns nothing at all -- the false case holds' + (sawTitle ? ' (saw "' + sawTitle + '" incorrectly)' : ''));
    expect(errors.length === 0, card + ': no page errors (' + JSON.stringify(errors) + ')');
    await page.close();
  }

  await browser.close();
  process.exit(failed ? 1 : 0);
}

run().catch((e) => { console.error('FAIL (exception): ' + e.message); process.exit(1); });
