// Stage 5 (Advanced Gameplay) safeguard, as named in the plan: every
// new School challenge's eligibility check must be tested for the
// FALSE case (it does not fire when its prerequisite is absent), not
// only the true case -- the same DEF-001-class discipline eventPhase
// already follows for raids/visitors. Both teams here own nothing at
// all, ever, across several days, so none of SCHOOL_CHALLENGES'
// triggers (each keyed to owning a specific store or stores) can be
// true -- if a school-challenge title ever appears anyway, that is
// exactly the false-positive-eligibility bug this safeguard exists to
// catch.
const { chromium, newEnginePage, clickFirst, sleep, handleLocationSelect } = require('./_harness.js');

const SCHOOL_CHALLENGE_TITLES = ['A Late Freeze', 'The Boiler Falters', 'A Contamination Scare', 'Beyond the Fence'];

async function run() {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', headless: true });
  let failed = false;
  const expect = (cond, label) => {
    if (cond) console.log('PASS: ' + label);
    else { console.log('FAIL: ' + label); failed = true; }
  };

  const { page, errors } = await newEnginePage(browser, { mode: 'strategy', title: 'T' });
  await page.waitForSelector('text=Choose where this shelter will be', { timeout: 8000 });
  await clickFirst(page, '.mv-card', 'The Boarding School');
  await clickFirst(page, 'button.mv-btn', 'Next: Alliances');
  await page.waitForSelector('text=Form Alliances', { timeout: 8000 });
  await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
  await page.waitForSelector('text=Your Crew', { timeout: 8000 });
  await clickFirst(page, 'button.mv-btn', 'Start the Shelter');

  let sawChallenge = false, sawExpectedTitle = null, guard = 0, daysSeen = 0;
  while (guard++ < 400 && daysSeen < 4) {
    const body = await page.locator('.mv').innerText();
    if (/Survives and Wins|No Survivors|The Shelter Falls/m.test(body)) break;
    for (const title of SCHOOL_CHALLENGE_TITLES) {
      if (body.indexOf(title) !== -1 || body.toUpperCase().indexOf(title.toUpperCase()) !== -1) {
        sawChallenge = true; sawExpectedTitle = title;
      }
    }
    if (await page.locator('button.mv-btn', { hasText: 'Open the Claim Round' }).count()) {
      daysSeen++;
      await clickFirst(page, 'button.mv-btn', 'Open the Claim Round'); continue;
    }
    if (await page.locator('button.mv-btn', { hasText: 'See the Outcome' }).count()) { await clickFirst(page, 'button.mv-btn', 'See the Outcome'); continue; }
    if (await page.locator('button.mv-btn', { hasText: 'Next Day' }).count()) { await clickFirst(page, 'button.mv-btn', 'Next Day'); continue; }
    if (await page.locator('text=Pass the iPad to').count()) { await clickFirst(page, 'button.mv-btn', 'We are'); await sleep(15); continue; }
    if (await handleLocationSelect(page)) continue;
    if (await page.locator('button.mv-btn', { hasText: /Listen to|Not now/ }).count()) {
      await clickFirst(page, 'button.mv-btn', 'Not now'); continue;
    }
    // Both teams claim nothing at all, every day, on purpose.
    if (await page.locator('button.mv-btn', { hasText: /Claim Selected|Pass This Round/ }).count()) {
      await clickFirst(page, 'button.mv-btn', /Claim Selected|Pass This Round/); continue;
    }
    if (await page.locator('text=Search the Shelves').count()) { await clickFirst(page, 'button.mv-btn', 'Done Searching'); continue; }
    if (await page.locator('text=Propose a Trade').count()) { await clickFirst(page, 'button.mv-btn', 'Skip Trading'); continue; }
    if (await page.locator('text=Trade Offer').count()) { await clickFirst(page, 'button.mv-btn', 'Decline the Trade'); continue; }
    if (await page.locator('text=Someone Is At Your Door').count() && await page.locator('button.mv-btn', { hasText: 'Turn Them Away' }).count()) {
      await clickFirst(page, 'button.mv-btn', 'Turn Them Away'); continue;
    }
    if (await page.locator('button.mv-btn', { hasText: 'Continue' }).count()) { await clickFirst(page, 'button.mv-btn', 'Continue'); continue; }
    break;
  }

  // Both teams own nothing, so they typically fall within a day or two
  // (no pool sharing in strategy mode without any claimed supply) --
  // the safeguard only needs the challenge-phase code to actually run
  // at least once with the false case live, not a long survival.
  expect(daysSeen >= 1, 'the run actually opened at least one claim round with nobody owning anything (' + daysSeen + ' day(s) seen)');
  expect(!sawChallenge, 'no School challenge fired for a team that owns nothing at all -- the false case holds' + (sawExpectedTitle ? ' (saw "' + sawExpectedTitle + '" incorrectly)' : ''));
  expect(errors.length === 0, 'no page errors (' + JSON.stringify(errors) + ')');

  await page.close();
  await browser.close();
  process.exit(failed ? 1 : 0);
}

run().catch((e) => { console.error('FAIL (exception): ' + e.message); process.exit(1); });
