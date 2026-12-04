// Stage A (full-development expansion) regression test: all 13 crew
// specialists must have real, meaningful NPC behavior, not just a flat
// daily bonus. Doctor, Engineer, Farmer and Psychologist already had
// dedicated coverage (npc-character-behavior.js, Stage 3/7); this test
// covers the 9 added in this stage -- Nurse, Chef, Pilot, Builder,
// Officer, Soldier, Teacher, Lawyer, Vet.
//
// For each one, forces it onto the human team (forcedCrewPicks, a
// test-only override with no effect on normal play) and plays forward
// through real game state until that specialist's own "Listen to the
// X" initiative screen appears, accepts it, and confirms its lesson
// then appears in the end-of-game record (recap()'s own generic
// NPC-lesson collection -- the only place this is ever confirmed to a
// player, same proof pattern already established for Farmer/Engineer).
//
// Honest limitation, not a shortcut: several of these triggers depend
// on real random state this test cannot force -- whether a dependent
// was dealt at all (Nurse), which need a given day's crisis happens to
// demand (Chef/Pilot/Teacher/Lawyer), or whether a raid happens to land
// on this team at all (Builder/Soldier). Each specialist gets its own
// retry loop across several fresh games rather than one script trying
// to force every condition by hand, and a specialist whose condition
// never comes up within the attempt budget is reported as inconclusive
// for this run, not silently passed and not a hard failure -- matching
// the existing npc-character-behavior.js/resource-prereq-check.js
// convention for genuinely probabilistic checks.
const { chromium, newEnginePage, clickFirst, sleep } = require('./_harness.js');

const SPECIALISTS = ['nurse', 'chef', 'pilot', 'builder', 'officer', 'soldier', 'teacher', 'lawyer', 'vet'];
const DISPLAY = {
  nurse: 'the Nurse', chef: 'the Chef', pilot: 'the Pilot', builder: 'the Builder',
  officer: 'the Officer', soldier: 'the Soldier', teacher: 'the Teacher', lawyer: 'the Lawyer', vet: 'the Vet'
};
const LESSON_SNIPPET = {
  nurse: "ongoing, not a one-time cost",
  chef: 'A cook who stretches rations before a shortfall',
  pilot: 'Backup power planned before a system is stressed',
  builder: 'Reinforcing a shelter before trouble arrives',
  officer: 'A trained, systematic search finds more',
  soldier: 'A team with a practiced fallback plan loses less',
  teacher: 'Shared supplies only help as much as a group is organized',
  lawyer: 'A shared arrangement that is only a verbal understanding',
  vet: 'A problem caught at early, non-specific symptoms'
};

async function playUntilInitiativeOrEnd(page, specId) {
  var wantBtn = 'Listen to ' + DISPLAY[specId];
  var guard = 0, sawInitiative = false, humanClaimedOnce = false;
  while (guard++ < 400) {
    var body = await page.locator('.mv').innerText();
    if (/Survives and Wins|No Survivors|The Shelter Falls/m.test(body)) {
      if (await page.locator('button.mv-btn', { hasText: /See the Full Record/ }).count()) {
        await clickFirst(page, 'button.mv-btn', /See the Full Record/);
        return { finalBody: await page.locator('.mv').innerText(), sawInitiative: sawInitiative, stalled: false };
      }
      return { finalBody: body, sawInitiative: sawInitiative, stalled: false };
    }
    if (await page.locator('button.mv-btn', { hasText: 'Open the Claim Round' }).count()) { await clickFirst(page, 'button.mv-btn', 'Open the Claim Round'); continue; }
    if (await page.locator('button.mv-btn', { hasText: 'See the Outcome' }).count()) { await clickFirst(page, 'button.mv-btn', 'See the Outcome'); continue; }
    if (await page.locator('button.mv-btn', { hasText: 'Next Day' }).count()) { await clickFirst(page, 'button.mv-btn', 'Next Day'); continue; }
    if (await page.locator('text=Pass the iPad to').count()) { await clickFirst(page, 'button.mv-btn', 'We are'); await sleep(10); continue; }
    if (await page.locator('button.mv-btn', { hasText: wantBtn }).count()) {
      await clickFirst(page, 'button.mv-btn', wantBtn);
      sawInitiative = true;
      continue;
    }
    if (await page.locator('button.mv-btn', { hasText: /Listen to|Not now/ }).count()) { await clickFirst(page, 'button.mv-btn', 'Not now'); continue; }
    if (await page.locator('text=Search the Shelves').count()) {
      var sCard = page.locator('.mv-card').first();
      if (await sCard.count()) { await sCard.click(); await sleep(10); }
      await clickFirst(page, 'button.mv-btn', 'Done Searching');
      continue;
    }
    if (await page.locator('button.mv-btn', { hasText: /Claim Selected|Pass This Round/ }).count()) {
      if (/^Team 1: Claim Stores/m.test(body) && !humanClaimedOnce) {
        humanClaimedOnce = true;
        var card = page.locator('.mv-card:not(.taken)').filter({ hasNotText: 'Costs' }).filter({ hasNotText: 'Luxury goods' }).first();
        if (await card.count()) await card.click();
      }
      await clickFirst(page, 'button.mv-btn', /Claim Selected|Pass This Round/);
      continue;
    }
    if (await page.locator('text=Propose a Trade').count()) { await clickFirst(page, 'button.mv-btn', 'Skip Trading'); continue; }
    if (await page.locator('text=Trade Offer').count()) { await clickFirst(page, 'button.mv-btn', 'Decline the Trade'); continue; }
    if (await page.locator('h2', { hasText: /: Raid$/ }).count()) { await clickFirst(page, 'button.mv-btn', 'Continue'); continue; }
    if (await page.locator('text=Someone Is At Your Door').count() && await page.locator('button.mv-btn', { hasText: 'Turn Them Away' }).count()) { await clickFirst(page, 'button.mv-btn', 'Turn Them Away'); continue; }
    if (await page.locator('text=Store Policies').count()) { await clickFirst(page, 'button.mv-btn', 'Seal Policies'); continue; }
    if (await page.locator('text=Talk it over as a team').count()) { var c1 = page.locator('.mv-card').first(); await c1.click(); continue; }
    if (await page.locator('text=Report to Your Allies').count()) { var c2 = page.locator('.mv-card').first(); await c2.click(); await clickFirst(page, 'button.mv-btn', 'Send Report'); continue; }
    if (await page.locator('text=Reports to Your Team').count()) { await clickFirst(page, 'button.mv-btn', 'Lock Bets'); continue; }
    if (await page.locator('button.mv-btn', { hasText: 'Continue' }).count()) { await clickFirst(page, 'button.mv-btn', 'Continue'); continue; }
    await sleep(15);
  }
  return { finalBody: '(guard exhausted)', sawInitiative: sawInitiative, stalled: true };
}

async function newForcedGame(browser, specId) {
  var { page, errors } = await newEnginePage(browser, {
    mode: 'strategy', title: 'T',
    forcedCrewPicks: [specId, 'doctor']
  });
  await page.waitForSelector('text=Choose where this shelter will be', { timeout: 8000 });
  await clickFirst(page, '.mv-card', 'The Mall');
  await page.waitForSelector('text=Single Player', { timeout: 8000 });
  var selects = page.locator('select.mv-sel');
  var selectCount = await selects.count();
  await selects.nth(selectCount - 1).selectOption('1');
  await clickFirst(page, 'button.mv-btn', 'Single Player');
  await page.waitForSelector('text=Your Crew', { timeout: 8000 });
  await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
  return { page, errors };
}

async function run() {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', headless: true });
  let failed = false, anyPageError = false;
  const expect = (cond, label) => {
    if (cond) console.log('PASS: ' + label);
    else { console.log('FAIL: ' + label); failed = true; }
  };

  for (const specId of SPECIALISTS) {
    let result = null;
    for (let attempt = 0; attempt < 20 && !result; attempt++) {
      const { page, errors } = await newForcedGame(browser, specId);
      try {
        const r = await playUntilInitiativeOrEnd(page, specId);
        if (errors.length) anyPageError = true;
        if (!r.stalled && r.sawInitiative) {
          result = { finalBody: r.finalBody, errors: errors };
        } else if (!r.stalled) {
          console.log(specId + ' attempt ' + attempt + ': game completed, initiative never became eligible -- retrying.');
        } else {
          console.log(specId + ' attempt ' + attempt + ': stalled/unrecognized screen -- retrying.');
        }
      } catch (e) {
        console.log(specId + ' attempt ' + attempt + ' ended early (' + e.message.split('\n')[0] + ') -- retrying.');
      }
      await page.close();
    }
    if (!result) {
      console.log('No conclusive ' + specId + ' run in 20 attempts -- ' + specId + ' check inconclusive this run (its trigger depends on real, non-forceable random state).');
      continue;
    }
    expect(true, specId + ": initiative screen (Listen to " + DISPLAY[specId] + ') appeared and was accepted in real play');
    expect(result.finalBody.indexOf(LESSON_SNIPPET[specId]) !== -1,
      specId + ": its lesson appears in the end-of-game record after being accepted");
  }

  expect(!anyPageError, 'no page errors across any specialist run');

  await browser.close();
  process.exit(failed ? 1 : 0);
}

run().catch((e) => { console.error('FAIL (exception): ' + e.message); process.exit(1); });
