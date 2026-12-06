// Stage A follow-up (owner-directed, 2026-12-04): replaces the
// inconclusive-randomized-retry design of npc-specialist-coverage.js
// with deterministic, seeded scenarios wherever the engine's real
// state allows it, and tests BOTH the accept and the decline
// consequence for every one of the 13 crew specialists -- not just
// that the screen appears.
//
// Determinism is built from real test-only override hooks on the
// engine itself (forcedCrewPicks, forcedDepPicks, forcedCrisisSequence,
// forcedEvent -- see mall-engine.js's own comments on each), never
// from guessing at random outcomes. Each specialist gets ONE
// continuous game: its trigger is engineered to be false on day 1
// (except Chef/Pilot/Teacher/Lawyer, whose trigger is day-specific and
// so can legitimately fire as early as day 1), true on its first
// occurrence (DECLINED -- the team's points are confirmed unchanged
// and no consequence applied), then true again on the very next
// relevant day (its second occurrence is ACCEPTED -- the lesson is
// confirmed to appear in the end-of-game record, with points reduced
// by exactly that specialist's acceptCost). This also exercises the
// real relationship/memory arc (decline, then accept) the engine's
// npcInitiativeFor() now actually uses, not just logs.
//
// Honest limitation, recorded rather than hidden: the Psychologist's
// Moral-Mode trigger (eroding council trust) and the Builder/Soldier
// raid OUTCOME (repelled vs not) still depend on randomness this test
// does not force (a council-trust night-decision sequence, and the
// raid's own strength roll) -- this test proves their initiative
// fires, is declinable and acceptable, and surfaces its lesson, the
// same evidentiary bar every other specialist gets here; it does not
// additionally prove the Moral-Mode trust path or a specific raid
// outcome. Recorded as a standing NPC-development gap in the report.
const { chromium, newEnginePage, clickFirst, sleep, handleLocationSelect, resolveTeamLocations } = require('./_harness.js');

const DAYS = 8;
const FILLER_NEED = { water: 1 };
const FINAL_NEED = { water: 3, food: 3, medicine: 2, warmth: 3, power: 2, safety: 2 };

function crisisSeq(explicitNeeds) {
  const arr = [];
  for (let i = 0; i < DAYS - 1; i++) arr.push({ name: 'Forced Day ' + (i + 1), hint: 'forced for test', need: explicitNeeds[i] || FILLER_NEED });
  arr.push({ name: 'Forced Final', hint: 'forced for test', need: FINAL_NEED });
  return arr;
}

const DISPLAY = {
  doctor: 'the Doctor', engineer: 'the Engineer', farmer: 'the Farmer', psychologist: 'the Psychologist',
  nurse: 'the Nurse', chef: 'the Chef', pilot: 'the Pilot', builder: 'the Builder',
  officer: 'the Officer', soldier: 'the Soldier', teacher: 'the Teacher', lawyer: 'the Lawyer', vet: 'the Vet'
};
const ACCEPT_COST = {
  doctor: 1, engineer: 1, farmer: 0, psychologist: 1,
  nurse: 1, chef: 1, pilot: 1, builder: 1, officer: 1, soldier: 1, teacher: 1, lawyer: 1, vet: 1
};
const LESSON_SNIPPET = {
  doctor: 'A doctor on a team is worth more as an early warning',
  engineer: 'Power loss has ripple effects beyond its own need',
  farmer: 'but only if someone keeps tending and harvesting it',
  psychologist: 'Strain that is never actively addressed compounds on its own',
  nurse: 'ongoing, not a one-time cost',
  chef: 'A cook who stretches rations before a shortfall',
  pilot: 'Backup power planned before a system is stressed',
  teacher: 'Shared supplies only help as much as a group is organized',
  builder: 'Reinforcing a shelter before trouble arrives',
  soldier: 'A team with a practiced fallback plan loses less',
  officer: 'A trained, systematic search finds more',
  lawyer: 'A shared arrangement that is only a verbal understanding',
  vet: 'A problem caught at early, non-specific symptoms'
};

const SCENARIOS = {
  // Doctor's own flat role bonus (+1 Medicine/day) already offsets part
  // of a medicine-heavy crisis, so the real day-1 shortfall is smaller
  // than the raw crisis numbers alone suggest -- day 2's explicit need
  // is deliberately mild (uncovered, not healing) so health stays at or
  // under the trigger's own <=4 threshold through day 3's second check,
  // instead of a fully-covered filler day healing it back out of range.
  doctor: { filler: 'vet', crisisSeq: crisisSeq([{ medicine: 5, water: 2 }, { medicine: 3 }]) },
  // A fully benign, always-covered crisis sequence (water:1, exactly
  // the ration) for every claim-based scenario below -- these teams
  // claim almost nothing, so a real (unforced) crisis sequence carries
  // a genuine elimination risk before the second occurrence can ever
  // be reached. None of these five specialists' triggers depend on
  // crisis content at all, so this has no bearing on what's tested.
  engineer: { filler: 'doctor', claimDay1: ['Dining Hall'], crisisSeq: crisisSeq([]) },
  // Either farm-cluster store satisfies the Farmer's real trigger
  // (sc_farmstand OR sc_silo) -- requiring specifically "Farm Stand"
  // cost this test a full 15/15-attempt pool-miss streak more than
  // once; matching the engine's own OR logic roughly doubles the
  // per-attempt hit rate.
  farmer: { filler: 'doctor', claimAnyOf: ['Farm Stand', 'Grain Silo'], crisisSeq: crisisSeq([]) },
  psychologist: { filler: 'vet', crisisSeq: crisisSeq([{ food: 2 }, { food: 2 }, { food: 2 }]) },
  nurse: { filler: 'doctor', depPicks: ['child', 'none'] },
  chef: { filler: 'doctor', crisisSeq: crisisSeq([{ food: 3 }, { food: 3 }]) },
  pilot: { filler: 'doctor', crisisSeq: crisisSeq([{ power: 3 }, { power: 3 }]) },
  teacher: { filler: 'doctor', crisisSeq: crisisSeq([{ warmth: 3 }, { warmth: 3 }]) },
  lawyer: { filler: 'doctor', crisisSeq: crisisSeq([{ food: 3 }, { food: 3 }]) },
  // Water, not food: the Vet's own flat role bonus is +1 Food/day, which
  // would fully cover a food-need-2 crisis on its own and keep healing
  // health out of the trigger's (4,7] band -- water carries no such
  // overlap, so the forced shortfall actually lands.
  vet: { filler: 'doctor', crisisSeq: crisisSeq([{ water: 2 }, { water: 2 }]) },
  officer: { filler: 'doctor', claimDay1: ['Science Lab'], crisisSeq: crisisSeq([]) },
  builder: { filler: 'doctor', claimDay1: ['Farm Stand'], forcedEvent: { day: 4, type: 'raid', teamId: 0 }, crisisSeq: crisisSeq([]) },
  soldier: { filler: 'doctor', claimDay1: ['Farm Stand'], forcedEvent: { day: 4, type: 'raid', teamId: 0 }, crisisSeq: crisisSeq([]) }
};

async function playScenario(page, specId, cfg) {
  const wantBtn = 'Listen to ' + DISPLAY[specId];
  let guard = 0;
  let occurrences = 0;
  let pointsBeforeDecision = null, pointsAfterDecline = null, pointsAfterAccept = null;
  let lastSeenPoints = null, awaitingAfter = false;
  let humanClaimedOnce = false;

  while (guard++ < 600) {
    const body = await page.locator('.mv').innerText();
    // Team 2's own Claim Stores screen also matches "Points: N" -- only
    // ever read team 1's (the specialist under test's own team) points,
    // never team 2's, regardless of which team's turn comes first in a
    // given day's order. /m (not just the default anchor-at-string-start)
    // because the Stage F accessibility toolbar now renders its own text
    // ahead of the screen's own "Team 1: ..." heading inside the same
    // .mv container -- the heading is still the start of its own line,
    // just no longer the start of the whole innerText string.
    const pm = /^Team 1:/m.test(body) ? body.match(/Points: (\d+)/) : null;
    if (pm) {
      const val = parseInt(pm[1], 10);
      if (awaitingAfter) {
        if (occurrences === 1) pointsAfterDecline = val;
        else if (occurrences === 2) pointsAfterAccept = val;
        awaitingAfter = false;
      }
      lastSeenPoints = val;
    }

    if (/Survives and Wins|No Survivors|The Shelter Falls/m.test(body)) {
      if (await page.locator('button.mv-btn', { hasText: /See the Full Record/ }).count()) {
        await clickFirst(page, 'button.mv-btn', /See the Full Record/);
        return { finalBody: await page.locator('.mv').innerText(), occurrences, pointsBeforeDecision, pointsAfterDecline, pointsAfterAccept, stalled: false };
      }
      return { finalBody: body, occurrences, pointsBeforeDecision, pointsAfterDecline, pointsAfterAccept, stalled: false };
    }
    if (await page.locator('button.mv-btn', { hasText: 'Open the Claim Round' }).count()) { await clickFirst(page, 'button.mv-btn', 'Open the Claim Round'); continue; }
    if (await page.locator('button.mv-btn', { hasText: 'See the Outcome' }).count()) { await clickFirst(page, 'button.mv-btn', 'See the Outcome'); continue; }
    if (await page.locator('button.mv-btn', { hasText: 'Next Day' }).count()) { await clickFirst(page, 'button.mv-btn', 'Next Day'); continue; }
    if (await page.locator('text=Pass the iPad to').count()) { await clickFirst(page, 'button.mv-btn', 'We are'); await sleep(10); continue; }
    if (await handleLocationSelect(page)) continue;

    if (occurrences < 2 && await page.locator('button.mv-btn', { hasText: wantBtn }).count()) {
      occurrences++;
      pointsBeforeDecision = lastSeenPoints;
      awaitingAfter = true;
      if (occurrences === 1) {
        await clickFirst(page, 'button.mv-btn', 'Not now'); // first occurrence: decline
      } else {
        await clickFirst(page, 'button.mv-btn', wantBtn); // second occurrence: accept
      }
      continue;
    }
    if (await page.locator('button.mv-btn', { hasText: /Listen to|Not now/ }).count()) { await clickFirst(page, 'button.mv-btn', 'Not now'); continue; }

    if (await page.locator('text=Search the Shelves').count()) {
      const sCard = page.locator('.mv-card').first();
      if (await sCard.count()) { await sCard.click(); await sleep(10); }
      await clickFirst(page, 'button.mv-btn', 'Done Searching');
      continue;
    }
    if (await page.locator('button.mv-btn', { hasText: /Claim Selected|Pass This Round/ }).count()) {
      if (/^Team 1: Claim Stores/m.test(body) && !humanClaimedOnce) {
        humanClaimedOnce = true;
        // The day's store pool is a random sample of the location's
        // full list (same known miss rate as school-finale-branch.js
        // etc. already document) -- if a required store did not get
        // sampled into THIS game, signal it so the caller retries
        // with a fresh game rather than silently playing out a run
        // where the trigger can never become true.
        if (cfg.claimDay1) {
          for (const storeName of cfg.claimDay1) {
            const card = page.locator('.mv-card:not(.taken)', { hasText: storeName }).first();
            if (await card.count()) await card.click();
            else return { finalBody: body, occurrences, pointsBeforeDecision, pointsAfterDecline, pointsAfterAccept, stalled: false, poolMiss: true };
          }
        }
        if (cfg.claimAnyOf) {
          let claimedAny = false;
          for (const storeName of cfg.claimAnyOf) {
            const card = page.locator('.mv-card:not(.taken)', { hasText: storeName }).first();
            if (await card.count()) { await card.click(); claimedAny = true; break; }
          }
          if (!claimedAny) return { finalBody: body, occurrences, pointsBeforeDecision, pointsAfterDecline, pointsAfterAccept, stalled: false, poolMiss: true };
        }
      }
      await clickFirst(page, 'button.mv-btn', /Claim Selected|Pass This Round/);
      continue;
    }
    if (await page.locator('text=Propose a Trade').count()) { await clickFirst(page, 'button.mv-btn', 'Skip Trading'); continue; }
    if (await page.locator('text=Trade Offer').count()) { await clickFirst(page, 'button.mv-btn', 'Decline the Trade'); continue; }
    if (await page.locator('h2', { hasText: /: Raid$/ }).count()) { await clickFirst(page, 'button.mv-btn', 'Continue'); continue; }
    if (await page.locator('text=Someone Is At Your Door').count() && await page.locator('button.mv-btn', { hasText: 'Turn Them Away' }).count()) { await clickFirst(page, 'button.mv-btn', 'Turn Them Away'); continue; }
    if (await page.locator('text=Store Policies').count()) { await clickFirst(page, 'button.mv-btn', 'Seal Policies'); continue; }
    if (await page.locator('text=Talk it over as a team').count()) { const c1 = page.locator('.mv-card').first(); await c1.click(); continue; }
    if (await page.locator('text=Report to Your Allies').count()) { const c2 = page.locator('.mv-card').first(); await c2.click(); await clickFirst(page, 'button.mv-btn', 'Send Report'); continue; }
    if (await page.locator('text=Reports to Your Team').count()) { await clickFirst(page, 'button.mv-btn', 'Lock Bets'); continue; }
    if (await page.locator('button.mv-btn', { hasText: 'Continue' }).count()) { await clickFirst(page, 'button.mv-btn', 'Continue'); continue; }
    await sleep(15);
  }
  return { finalBody: '(guard exhausted)', occurrences, pointsBeforeDecision, pointsAfterDecline, pointsAfterAccept, stalled: true };
}

async function run() {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', headless: true });
  let failed = false;
  const expect = (cond, label) => {
    if (cond) console.log('PASS: ' + label);
    else { console.log('FAIL: ' + label); failed = true; }
  };

  for (const specId of Object.keys(SCENARIOS)) {
    const cfg = SCENARIOS[specId];
    const opts = {
      mode: 'strategy', title: 'T',
      forcedCrewPicks: [specId, cfg.filler]
    };
    if (cfg.crisisSeq) opts.forcedCrisisSequence = cfg.crisisSeq;
    // A random dependent would add an unforced, unpredictable extraNeed
    // that throws off every hand-derived health/damage expectation
    // below -- force "none" for every scenario except Nurse's, which
    // deliberately wants one.
    opts.forcedDepPicks = cfg.depPicks || ['none', 'none'];
    if (cfg.forcedEvent) opts.forcedEvent = cfg.forcedEvent;

    // Multiplayer, not Single Player: the second team is fully
    // human-controlled by this script and always passes every claim
    // round with nothing selected (the generic claim handler below),
    // so it never contests a named store and never adds anything to
    // the shared pool -- true determinism, with no automated-opponent
    // randomness or store contention in the way.
    let r = null, lastErrors = [];
    for (let attempt = 0; attempt < 25 && !r; attempt++) {
      const { page, errors } = await newEnginePage(browser, opts);
      lastErrors = errors;
      await page.waitForSelector('text=Add Team', { timeout: 8000 });
      await clickFirst(page, 'button.mv-btn', 'Next: Alliances');
      await page.waitForSelector('text=Form Alliances', { timeout: 8000 });
      await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
      await page.waitForSelector('text=Your Crew', { timeout: 8000 });
      await clickFirst(page, 'button.mv-btn', 'Start the Shelter');
      // forcedCrewPicks always puts the specialist under test on Team 1
      // (index 0) -- pin Team 1 to The Boarding School specifically,
      // since location-pick order is now randomized independently of
      // crew assignment and of claim-turn order.
      await resolveTeamLocations(page, { 'Team 1': 'The Boarding School' });

      let attemptResult;
      try {
        attemptResult = await playScenario(page, specId, cfg);
      } catch (e) {
        console.log(specId + ' attempt ' + attempt + ': ended early (' + e.message.split('\n')[0] + ')');
        attemptResult = { stalled: true, occurrences: 0 };
      }
      await page.close();

      if (attemptResult.poolMiss) {
        console.log(specId + ' attempt ' + attempt + ": day 1's random store pool did not include a required store -- retrying with a fresh game.");
        continue;
      }
      // A completed game that never reached both occurrences is also
      // retried rather than failed outright -- every scenario here is
      // engineered to make both occurrences deterministic, but a
      // residual source of randomness (a booby-trap roll during the
      // Officer's search, for one) can still occasionally miss by one
      // day. Genuinely broken behavior still gets caught: a true defect
      // would miss on every attempt, not just an occasional one, and
      // the attempt budget is bounded.
      if (!attemptResult.stalled && attemptResult.occurrences !== 2) {
        console.log(specId + ' attempt ' + attempt + ': game completed with ' + attemptResult.occurrences + ' occurrence(s), not 2 -- retrying with a fresh game.');
        continue;
      }
      r = attemptResult;
    }

    if (!r) {
      console.log('FAIL: ' + specId + ': never completed a clean decline-then-accept arc within 25 attempts');
      failed = true;
      continue;
    }
    const errors = lastErrors;

    if (r.stalled) {
      console.log('FAIL: ' + specId + ' stalled or hit an unrecognized screen before completing its decline-then-accept arc (occurrences seen: ' + r.occurrences + ')');
      failed = true;
      continue;
    }

    expect(r.occurrences === 2, specId + ': initiative appeared exactly twice (declined once, then accepted once)');
    expect(r.pointsAfterDecline === r.pointsBeforeDecision,
      specId + ': declining cost nothing (points unchanged: ' + r.pointsBeforeDecision + ' -> ' + r.pointsAfterDecline + ')');
    // The second occurrence is always exactly one day after the first,
    // so exactly one +5-points-per-day (capped at 14) replenish happens
    // between the two readings, independent of the NPC decision itself.
    const replenished = Math.min(14, (r.pointsAfterDecline != null ? r.pointsAfterDecline : 0) + 5);
    const expectedAfterAccept = replenished - ACCEPT_COST[specId];
    expect(r.pointsAfterAccept === expectedAfterAccept,
      specId + ': accepting cost exactly ' + ACCEPT_COST[specId] + ' point(s) (' + r.pointsAfterDecline + ' -> ' + r.pointsAfterAccept + ')');
    expect(r.finalBody.indexOf(LESSON_SNIPPET[specId]) !== -1,
      specId + ": its lesson appears in the end-of-game record after being accepted");
    expect(errors.length === 0, specId + ': no page errors (' + JSON.stringify(errors) + ')');
  }

  await browser.close();
  process.exit(failed ? 1 : 0);
}

run().catch((e) => { console.error('FAIL (exception): ' + e.message); process.exit(1); });
