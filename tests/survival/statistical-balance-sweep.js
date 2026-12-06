// Stage G: expanded statistical/regression testing. Prior tests each
// check one specific mechanic once, often at one location. This file
// instead plays many complete, naturally-random Single Player games
// (1 human team walked through only safe default choices, against 1
// automated opponent) across every one of the six locations, in both
// Strategy and Moral Mode, and checks the structural invariants that
// must hold no matter how the random day-to-day events, crises, and
// NPC initiative rolls land -- not a game-balance judgment (this file
// never asserts a location should win at any particular rate), but
// hard invariants: every game actually finishes, health and score
// never go out of bounds, nothing crashes, nothing stalls.
const { chromium, newEnginePage, clickFirst, sleep } = require('./_harness.js');

const LOCATIONS = ['The Boarding School', 'The Mall', 'The Airport', 'The Hospital', 'The Hotel', 'The Military Base'];
const LOCATION_ID = { 'The Boarding School': 'school', 'The Mall': 'mall', 'The Airport': 'airport', 'The Hospital': 'hospital', 'The Hotel': 'hotel', 'The Military Base': 'military' };
const STRATEGY_RUNS_PER_LOCATION = 2;
const MORAL_RUNS = 2;
const DAYS = 8; // matches the engine's own DAYS constant

async function playOneGame(browser, locationName, mode) {
  // Independent Team Location Selection now puts the human team's own
  // location pick through the same real, interactive, randomized-order
  // screen as every other team (including a Single Player automated
  // opponent, who might otherwise randomly land on this exact location
  // first and make the human's pick unreliable). This file's own point
  // is the human's STARTING location, not exercising that picker screen
  // (already covered elsewhere), so it uses the test-only
  // forcedLocationPicks hook for a deterministic, non-flaky assignment:
  // the human (index 0) gets locationName; the automated opponent
  // (index 1) gets a different fixed location, just so the two teams
  // are not oddly stacked on the same one.
  const humanId = LOCATION_ID[locationName];
  const opponentId = humanId === 'mall' ? 'airport' : 'mall';
  const { page, errors } = await newEnginePage(browser, { mode, title: 'T', forcedLocationPicks: [humanId, opponentId] });
  await page.waitForSelector('text=Single Player', { timeout: 8000 });
  await clickFirst(page, 'button.mv-btn', 'Single Player');
  await page.waitForSelector('text=Your Crew', { timeout: 8000 });
  await clickFirst(page, 'button.mv-btn', 'Start the Shelter');

  let guard = 0, body = '', stalled = false, unrecognized = false;
  while (guard++ < 500) {
    body = await page.locator('.mv').innerText();
    if (/Survives and Wins|No Survivors|The Shelter Falls/m.test(body)) break;
    if (await page.locator('button.mv-btn', { hasText: 'Open the Claim Round' }).count()) { await clickFirst(page, 'button.mv-btn', 'Open the Claim Round'); continue; }
    if (await page.locator('text=Pass the iPad to').count()) { await clickFirst(page, 'button.mv-btn', 'We are'); await sleep(10); continue; }
    if (await page.locator('button.mv-btn', { hasText: /Listen to|Not now/ }).count()) { await clickFirst(page, 'button.mv-btn', 'Not now'); continue; }
    if (await page.locator('text=Search the Shelves').count()) { await clickFirst(page, 'button.mv-btn', 'Done Searching'); continue; }
    if (await page.locator('button.mv-btn', { hasText: /Claim Selected|Pass This Round/ }).count()) {
      // Claim the first available real store, same as the vertical-slice
      // and core-loop tests: exercises the search/booby-trap path on a
      // real pool rather than always passing with nothing claimed.
      const card = page.locator('.mv-card:not(.taken)').filter({ hasNotText: 'Costs' }).first();
      if (await card.count()) { await card.click(); }
      await clickFirst(page, 'button.mv-btn', /Claim Selected|Pass This Round/);
      continue;
    }
    if (await page.locator('text=Propose a Trade').count()) { await clickFirst(page, 'button.mv-btn', 'Skip Trading'); continue; }
    if (await page.locator('text=Trade Offer').count()) { await clickFirst(page, 'button.mv-btn', 'Decline the Trade'); continue; }
    // The visitor event's own h2 ("{team}: Someone Is At Your Door") is
    // reused, unchanged, for its OWN result screen after a choice is
    // made -- which has only a "Continue" button, not "Turn Them Away".
    // Checking the button itself exists (not just the heading text)
    // before clicking it avoids a real timeout this caused on the first
    // run of this file.
    if (await page.locator('button.mv-btn', { hasText: 'Turn Them Away' }).count()) { await clickFirst(page, 'button.mv-btn', 'Turn Them Away'); continue; }
    // The Reckoning screen's own advance button, and the generic
    // "Continue" used by both the Raid event and the visitor event's
    // result screen -- without this, every game stalls out forever at
    // the end of day 1 or the first event (caught by running this file
    // for real before trusting it, not assumed from reading the
    // engine's btn() call).
    if (await page.locator('button.mv-btn', { hasText: /Next Day|See the Outcome|Continue/ }).count()) { await clickFirst(page, 'button.mv-btn', /Next Day|See the Outcome|Continue/); continue; }
    // Moral Mode: store policies (every store already defaults to
    // 'trade' -- confirmed from the engine's own policyPhase -- so
    // sealing immediately is a valid, deterministic default, not a
    // skipped mechanic) and night decisions (the two choices are
    // rendered as a pair of .mv-card options whose own label text is
    // the decision's dynamic give/keep wording, not a fixed "Keep"
    // button -- picking the first option is the safe, deterministic
    // default here, same philosophy as every other choice in this
    // sweep).
    if (await page.locator('button.mv-btn', { hasText: 'Seal Policies' }).count()) { await clickFirst(page, 'button.mv-btn', 'Seal Policies'); continue; }
    // The night-decision screen's own h2 is the decision's own dynamic
    // title (e.g. "The lost child"), not a fixed string -- the fixed
    // string this screen always carries, confirmed from the engine's
    // own decisionPhase, is this sealed-choice sentence.
    if (/Your choice is sealed the moment you tap it/.test(body) && await page.locator('.mv-card').count()) {
      await (page.locator('.mv-card').first()).click(); continue;
    }
    await sleep(10);
  }
  if (guard >= 500 && !/Survives and Wins|No Survivors|The Shelter Falls/m.test(body)) stalled = true;

  const finalBody = body;
  await page.close();
  return { finalBody, stalled, errors };
}

function parseOutcome(body) {
  const outcomeMatch = body.match(/^(.+ Survives and Wins|No Survivors|The Shelter Falls)$/m);
  const outcome = outcomeMatch ? outcomeMatch[1] : null;
  const teamBoxes = [];
  const re = /(\d+)\.\s([^\n-]+?)\s-\sscore\s(-?\d+)[^\n]*\nHealth\s(-?\d+)(?:, council trust (-?\d+))?/g;
  let m;
  while ((m = re.exec(body))) {
    teamBoxes.push({ rank: parseInt(m[1], 10), name: m[2].trim(), score: parseInt(m[3], 10), health: parseInt(m[4], 10), trust: m[5] != null ? parseInt(m[5], 10) : null });
  }
  return { outcome, teamBoxes };
}

async function run() {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', headless: true });
  let failed = false;
  const expect = (cond, label) => {
    if (cond) console.log('PASS: ' + label);
    else { console.log('FAIL: ' + label); failed = true; }
  };

  const allResults = [];
  const perLocationWins = {};
  LOCATIONS.forEach((l) => { perLocationWins[l] = 0; });
  let totalErrors = 0;

  for (const loc of LOCATIONS) {
    for (let i = 0; i < STRATEGY_RUNS_PER_LOCATION; i++) {
      const r = await playOneGame(browser, loc, 'strategy');
      allResults.push({ loc, mode: 'strategy', ...r });
      totalErrors += r.errors.length;
    }
  }
  for (let i = 0; i < MORAL_RUNS; i++) {
    const loc = LOCATIONS[i % LOCATIONS.length];
    const r = await playOneGame(browser, loc, 'moral');
    allResults.push({ loc, mode: 'moral', ...r });
    totalErrors += r.errors.length;
  }

  const totalGames = allResults.length;
  const stalledGames = allResults.filter((r) => r.stalled);
  expect(stalledGames.length === 0, 'every one of ' + totalGames + ' games (across all 6 locations and both modes) reached a real outcome screen, none stalled (stalled: ' + stalledGames.map((r) => r.loc + '/' + r.mode).join(', ') + ')');
  expect(totalErrors === 0, 'zero page errors across all ' + totalGames + ' games (got ' + totalErrors + ')');

  let healthBoundsOk = true, scoreTypeOk = true, trustBoundsOk = true;
  const boundsViolations = [];
  allResults.forEach((r) => {
    if (r.stalled) return;
    const { outcome, teamBoxes } = parseOutcome(r.finalBody);
    if (!outcome) { boundsViolations.push(r.loc + '/' + r.mode + ': no recognizable outcome heading'); return; }
    if (/Survives and Wins/.test(outcome)) {
      perLocationWins[r.loc] = (perLocationWins[r.loc] || 0) + 1;
    }
    teamBoxes.forEach((t) => {
      if (t.health < 0 || t.health > 10) { healthBoundsOk = false; boundsViolations.push(r.loc + '/' + r.mode + ': ' + t.name + ' health ' + t.health + ' out of [0,10]'); }
      if (!Number.isFinite(t.score)) { scoreTypeOk = false; boundsViolations.push(r.loc + '/' + r.mode + ': ' + t.name + ' score is not a finite number'); }
      if (t.trust != null && (t.trust < 0 || t.trust > 20)) { trustBoundsOk = false; boundsViolations.push(r.loc + '/' + r.mode + ': ' + t.name + ' council trust ' + t.trust + ' out of a sane [0,20] range'); }
    });
    if (teamBoxes.length === 0 && !/No Survivors|The Shelter Falls/.test(outcome)) {
      boundsViolations.push(r.loc + '/' + r.mode + ': a win outcome produced zero parsed team boxes -- parsing or rendering gap');
    }
  });
  expect(healthBoundsOk, 'every team\'s final health stayed within [0,10] across all games (violations: ' + JSON.stringify(boundsViolations.filter((v) => v.indexOf('health') !== -1)) + ')');
  expect(scoreTypeOk, 'every team\'s final score parsed as a real number across all games');
  expect(trustBoundsOk, 'every team\'s final council trust stayed within a sane range in Moral Mode games');
  expect(boundsViolations.filter((v) => v.indexOf('zero parsed team boxes') !== -1).length === 0, 'every win outcome produced at least one parsed team box (' + boundsViolations.filter((v) => v.indexOf('zero parsed team boxes') !== -1).join('; ') + ')');

  console.log('INFO: games played = ' + totalGames + ' (' + (STRATEGY_RUNS_PER_LOCATION * LOCATIONS.length) + ' strategy across all locations, ' + MORAL_RUNS + ' moral mode)');
  console.log('INFO: per-location win counts this run (informational only, not a balance assertion -- small-sample RNG, not a target): ' + JSON.stringify(perLocationWins));

  await browser.close();
  process.exit(failed ? 1 : 0);
}

run().catch((e) => { console.error('FAIL (exception): ' + e.message + '\n' + e.stack); process.exit(1); });
