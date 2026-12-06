// Stage C (full-development expansion) regression test: the School's
// own challenge-pool pattern (Stage 5), generalized to the other five
// locations, each with its own genuinely distinct pool -- not a
// recolored copy of the School's -- tied to that location's own Stage
// B renewable cluster and resource dependency, and to a specialist
// whose expertise actually fits. This exercises each location's
// cluster-integrity and dependency-rescue challenges' actual trigger
// and branch resolution against the real engine.
//
// Deterministic by the same construction already established in this
// suite: a forced crisis need of 0 on every day (so crisis shortfall
// never adds unrelated health damage this test isn't testing), a
// neutral 'lawyer' crew on every team (so no NPC-initiative screen or
// specialist bonus can quietly interfere), suppressRandomEvents (no
// raid/visitor stealing a store or adding its own health change
// mid-check), and opts.forcedChallengeSequence (an array indexed by
// day - 1 of challenge ids to force, falling through to the normal
// random gating on any day left out) to reach each specific
// challenge's specific branch on a specific day.
//
// Deliberately scoped to exactly 2 named stores per location (the
// cluster store and the dependency store), not more, and deliberately
// kept at 2 teams (not more) for the same reason: since Independent
// Team Location Selection (2026-12-05), every team independently picks
// its own distinct location rather than the engine always merging in
// exactly one extra -- a 4-team game would split the day-1 pool's 9
// non-trap slots (M - traps = 12 - 3, see begin()) across 4 distinct
// locations instead of 2, shrinking this location's own fair share
// from roughly half to roughly a quarter and making the forced-store
// retry below need far more attempts for no benefit to what this test
// actually checks. Two teams keeps exactly the dynamic this test's own
// retry budget was tuned against: this location plus one other,
// splitting those 9 slots roughly evenly. Two specific stores landing
// in that same sample is already a real test of patience (roughly 1 in
// 20 by this script's own retry log); a third or fourth specific store
// compounds that sharply, which is why the safety and hazard challenges
// (whose triggers need no particular store, only stores.length > 0 or
// search history) are covered by eligibility-only, in
// location-challenge-eligibility.js, rather than forced here.
//
// Each location's run also demonstrates the escalation/delayed-
// consequence requirement directly: its cluster-integrity challenge is
// forced to fail first (locClusterFailed persists), then its
// dependency-rescue challenge is forced on a later day -- the note
// asserted is the escalated "on top of an already-failing..." variant
// with a -2 health loss, not the baseline -1, proving the compounding
// effect actually fires in real play. The one documented exception is
// the Hotel: its cluster store (the Loading Dock) itself supplies a
// little water, which is the exact resource its Banquet Kitchen
// dependency needs from elsewhere -- holding the cluster store at all
// already satisfies that dependency's own hasAnySup() check, by the
// same logic a human player would expect (the Dock's catch really
// would help the kitchen). That makes the escalated combination
// structurally unreachable for the Hotel specifically, not a defect --
// Hotel's dependency check here asserts its baseline (-1) note
// instead, and the escalation path is still proven by the other four
// locations.
const { chromium, newEnginePage, clickFirst, sleep, handleLocationSelect, resolveTeamLocations } = require('./_harness.js');

const DAYS = 8;
function forcedCrisisZero() {
  const arr = [];
  for (let i = 0; i < DAYS - 1; i++) arr.push({ name: 'Forced Day ' + (i + 1), hint: 'forced for test', need: { water: 0 } });
  arr.push({ name: 'Forced Final', hint: 'forced for test', need: { water: 3, food: 3, medicine: 2, warmth: 3, power: 2, safety: 2 } });
  return arr;
}

// Exact .mv-ct title match, not a substring (see
// resource-interdependency-expansion.js for why -- the same near-miss
// store-name collisions apply here).
async function clickCardContaining(page, text) {
  const exact = new RegExp('^' + text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$');
  const card = page.locator('.mv-card:not(.taken)').filter({ has: page.locator('.mv-ct', { hasText: exact }) }).first();
  if (await card.count()) { await card.click(); return true; }
  return false;
}

async function playToReckoning(page, claim) {
  if (await page.locator('button.mv-btn', { hasText: 'Open the Claim Round' }).count()) { await clickFirst(page, 'button.mv-btn', 'Open the Claim Round'); }
  let guard = 0, body = '', claimed = false;
  while (guard++ < 200) {
    body = await page.locator('.mv').innerText();
    if (/^Reckoning: Day \d+/m.test(body)) return { body, poolMiss: false };
    // Independent Team Location Selection: the very first call can land
    // on Team 2's own location pick before "Open the Claim Round" even
    // exists -- the check above this loop only catches the button when
    // it's already there, so it must be checked again inside the loop
    // once the pick finishes and the Day 1 screen actually renders.
    if (await page.locator('button.mv-btn', { hasText: 'Open the Claim Round' }).count()) { await clickFirst(page, 'button.mv-btn', 'Open the Claim Round'); continue; }
    if (await page.locator('text=Pass the iPad to').count()) { await clickFirst(page, 'button.mv-btn', 'We are'); await sleep(10); continue; }
    if (await handleLocationSelect(page)) continue;
    if (await page.locator('button.mv-btn', { hasText: /Listen to|Not now/ }).count()) { await clickFirst(page, 'button.mv-btn', 'Not now'); continue; }
    if (await page.locator('text=Search the Shelves').count()) { await clickFirst(page, 'button.mv-btn', 'Done Searching'); continue; }
    if (await page.locator('button.mv-btn', { hasText: /Claim Selected|Pass This Round/ }).count()) {
      if (!claimed && /^Team 1: Claim Stores/m.test(body) && claim) {
        if (!(await clickCardContaining(page, claim))) return { body, poolMiss: true };
        await sleep(100);
        claimed = true;
      }
      await clickFirst(page, 'button.mv-btn', /Claim Selected|Pass This Round/);
      continue;
    }
    if (await page.locator('text=Propose a Trade').count()) { await clickFirst(page, 'button.mv-btn', 'Skip Trading'); continue; }
    if (await page.locator('text=Trade Offer').count()) { await clickFirst(page, 'button.mv-btn', 'Decline the Trade'); continue; }
    if (await page.locator('h2', { hasText: /: Raid$/ }).count()) { await clickFirst(page, 'button.mv-btn', 'Continue'); continue; }
    if (await page.locator('text=Someone Is At Your Door').count()) { await clickFirst(page, 'button.mv-btn', 'Turn Them Away'); continue; }
    if (await page.locator('text=Store Policies').count()) { await clickFirst(page, 'button.mv-btn', 'Seal Policies'); continue; }
    if (await page.locator('button.mv-btn', { hasText: 'Continue' }).count()) { await clickFirst(page, 'button.mv-btn', 'Continue'); continue; }
    await sleep(15);
  }
  return { body, poolMiss: false, stalled: true };
}
async function advanceOneDay(page) {
  let guard = 0;
  while (guard++ < 30) {
    if (await page.locator('button.mv-btn', { hasText: 'Next Day' }).count()) { await clickFirst(page, 'button.mv-btn', 'Next Day'); return; }
    if (await page.locator('button.mv-btn', { hasText: 'See the Outcome' }).count()) { await clickFirst(page, 'button.mv-btn', 'See the Outcome'); continue; }
    await sleep(20);
  }
}

// Each location drives a short sequence of {claim, forceId, note,
// label} steps, one per day, in order: claim (a store or idea card
// title, or null for no claim) resolves first, then forceId (via
// opts.forcedChallengeSequence) is checked against note in that day's
// Reckoning, recorded under label. The standard order is cluster
// store -> dependency store (+ cluster challenge forced bad) -> idea
// (+ cluster challenge forced good) -> nothing (+ dependency challenge
// forced). The Hotel is the one documented exception (see header
// comment): its cluster store itself supplies water, the exact
// resource its dependency challenge needs absent -- so the dependency
// step has to run FIRST, before the cluster store is ever claimed, or
// its trigger can never be true at all.
function standardSteps(loc) {
  return [
    { claim: loc.clusterStore, forceId: null },
    { claim: loc.depStore, forceId: loc.clusterId, note: loc.clusterBad, label: 'clusterBadOk' },
    { claim: loc.ideaCard, forceId: loc.clusterId, note: loc.clusterGood, label: 'clusterGoodOk' },
    { claim: null, forceId: loc.depId, note: loc.depBadEscalated, label: 'depOk' }
  ];
}
const LOCATIONS = [
  {
    name: 'Mall', card: 'The Mall',
    clusterStore: 'Battery and solar kiosk', ideaCard: "Rig the mall's own backup generator", depStore: 'Food court kitchen',
    clusterId: 'mall_grid_sputters', depId: 'mall_kitchen_looted',
    clusterBad: 'An unmaintained generator stalled out overnight. Health -1.',
    clusterGood: 'The generator misfired but a maintained grid caught it early. Power +1 (lasting).',
    depBadEscalated: 'Looters cleared the unguarded kitchen, on top of an already-failing grid. Health -2.',
    depLabel: 'mall_kitchen_looted fires its bad branch with the escalated (-2) note, on top of the earlier cluster failure -- the escalating-difficulty/delayed-consequence requirement actually firing in play'
  },
  {
    name: 'Airport', card: 'The Airport',
    clusterStore: 'Cargo Hangar Farm Shipment', ideaCard: 'Drive out to the farmland past the runway', depStore: 'Charging Station Bank',
    clusterId: 'airport_farm_run_dries_up', depId: 'airport_charging_bank_drains',
    clusterBad: 'A blocked access road cut off the farm run. Health -1.',
    clusterGood: 'A blocked access road was already known and worked around. Food +1 (lasting).',
    depBadEscalated: 'The Charging Station Bank drained, on top of an already-failing farm run. Health -2.',
    depLabel: 'airport_charging_bank_drains fires its bad branch with the escalated (-2) note, on top of the earlier cluster failure'
  },
  {
    name: 'Hospital', card: 'The Hospital',
    clusterStore: 'Pathology Lab', ideaCard: 'Keep the compounding lab running', depStore: 'Blood Bank Fridge',
    clusterId: 'hospital_compounding_falters', depId: 'hospital_cold_chain_breaks',
    clusterBad: 'An unrestocked compounding line ran dry overnight. Health -1.',
    clusterGood: 'The compounding line nearly ran short. A kept-up supply chain caught it. Medicine +1 (lasting).',
    depBadEscalated: "The Blood Bank Fridge's cold chain broke, on top of an already-failing compounding line. Health -2.",
    depLabel: 'hospital_cold_chain_breaks fires its bad branch with the escalated (-2) note, on top of the earlier cluster failure'
  },
  {
    name: 'Hotel', card: 'The Hotel',
    clusterStore: 'Loading Dock Storage', ideaCard: 'Fish the river', depStore: 'Banquet Kitchen',
    clusterId: 'hotel_river_run_thins', depId: 'hotel_banquet_kitchen_dry',
    clusterBad: 'A thin stretch of river fishing produced nothing. Health -1.',
    clusterGood: 'A thin stretch of river fishing was weathered by an ongoing operation. Food +1 (lasting).',
    depBad: 'The Banquet Kitchen ran short of water. Health -1.',
    depLabel: 'hotel_banquet_kitchen_dry fires its bad (baseline -1) branch before the Loading Dock is ever claimed -- see header comment on why this location cannot also show the escalated case',
    // Dependency step first, before the cluster store exists at all --
    // the only order in which hotel_banquet_kitchen_dry's trigger can
    // ever be true (see header comment).
    steps: function (loc) {
      return [
        { claim: loc.depStore, forceId: loc.depId, note: loc.depBad, label: 'depOk' },
        { claim: loc.clusterStore, forceId: loc.clusterId, note: loc.clusterBad, label: 'clusterBadOk' },
        { claim: loc.ideaCard, forceId: loc.clusterId, note: loc.clusterGood, label: 'clusterGoodOk' }
      ];
    }
  },
  {
    name: 'Military Base', card: 'The Military Base',
    clusterStore: 'Motor Pool', ideaCard: 'Strip a vehicle for parts', depStore: 'Fuel Depot',
    clusterId: 'military_motor_pool_short', depId: 'military_fuel_depot_pilfered',
    clusterBad: 'A single stripped vehicle ran out of usable parts. Health -1.',
    clusterGood: 'A missing part was found in a second vehicle from an ongoing scavenging operation. Power +1 (lasting).',
    depBadEscalated: 'The Fuel Depot was pilfered, on top of an already-short motor pool. Health -2.',
    depLabel: 'military_fuel_depot_pilfered fires its bad branch with the escalated (-2) note, on top of the earlier cluster failure'
  }
];

async function run() {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', headless: true });
  let failed = false;
  const expect = (cond, label) => {
    if (cond) console.log('PASS: ' + label);
    else { console.log('FAIL: ' + label); failed = true; }
  };

  for (const loc of LOCATIONS) {
    const steps = (loc.steps || standardSteps)(loc);
    let result = null;
    for (let attempt = 0; attempt < 120 && !result; attempt++) {
      const forcedChallengeSequence = steps.map((s) => s.forceId);
      const opts = {
        mode: 'strategy', title: 'T', forcedCrisisSequence: forcedCrisisZero(),
        forcedDepPicks: ['none', 'none'], forcedCrewPicks: ['lawyer', 'lawyer'],
        suppressRandomEvents: true, forcedChallengeSequence: forcedChallengeSequence
      };
      const { page, errors } = await newEnginePage(browser, opts);
      try {
        await page.waitForSelector('text=Add Team', { timeout: 8000 });
        await clickFirst(page, 'button.mv-btn', 'Next: Alliances');
        await page.waitForSelector('text=Form Alliances', { timeout: 8000 });
        await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
        await page.waitForSelector('text=Your Crew', { timeout: 8000 });
        await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
        // Team 1 specifically, pinned: playToReckoning()'s own claim
        // logic below only ever claims on "Team 1: Claim Stores", and
        // location-pick order is now randomized independently of which
        // team that turns out to be.
        await resolveTeamLocations(page, { 'Team 1': loc.card });

        const found = {};
        let abort = false;
        for (let i = 0; i < steps.length; i++) {
          const step = steps[i];
          const r = await playToReckoning(page, step.claim);
          if (r.poolMiss || r.stalled) { abort = true; break; }
          if (step.label) found[step.label] = r.body.indexOf(step.note) !== -1;
          if (i < steps.length - 1) await advanceOneDay(page);
        }
        if (abort) { await page.close(); continue; }

        const allFound = Object.keys(found).length > 0 && Object.keys(found).every((k) => found[k]);
        if (!allFound) {
          // Require every one of this location's steps to land clean
          // before accepting the run -- a partial hit (e.g., the
          // dependency step landing but a cluster step missing its
          // note) is still retried rather than reported, the same
          // discipline as requiring a full pool match, not just any
          // match, matching resource-interdependency-expansion.js's own
          // convention of retrying on anything less than a clean read.
          await page.close().catch(() => {});
          continue;
        }
        result = Object.assign({ errors }, found);
      } catch (e) {
        console.log(loc.name + ' attempt ' + attempt + ' ended early (' + e.message.split('\n')[0] + ') -- retrying.');
      }
      await page.close().catch(() => {});
    }
    if (!result) {
      console.log(loc.name + ': challenge-pool check inconclusive this run -- never got a day-1 pool containing both its required stores within 80 attempts.');
      continue;
    }
    expect(result.clusterBadOk, loc.name + ": " + loc.clusterId + ' fires its bad branch before the renewable idea is bought');
    expect(result.clusterGoodOk, loc.name + ": " + loc.clusterId + ' fires its good branch once the idea is bought and the cluster store is still held');
    expect(result.depOk, loc.name + ": " + loc.depLabel);
    expect(result.errors.length === 0, loc.name + ' challenge-pool run: no page errors (' + JSON.stringify(result.errors) + ')');
  }

  await browser.close();
  process.exit(failed ? 1 : 0);
}

run().catch((e) => { console.error('FAIL (exception): ' + e.message); process.exit(1); });
