// Stage 2 (Two-Layer NPC Engine) regression test: MallEngine.npcDecide
// must be deterministic -- the same actions, weights, and seed always
// produce the same chosen action -- so automated-opponent behavior and
// NPC initiative are reproducible for testing and for play.
const { chromium, newEnginePage, sleep } = require('./_harness.js');

async function run() {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', headless: true });
  const { page, errors } = await newEnginePage(browser, { mode: 'strategy', title: 'T' });
  let failed = false;
  const expect = (cond, label) => {
    if (cond) console.log('PASS: ' + label);
    else { console.log('FAIL: ' + label); failed = true; }
  };

  const result = await page.evaluate(() => {
    // Three candidate actions, deliberately close in score so a tie or
    // near-tie is likely and the deterministic tie-break actually gets
    // exercised, not just the obvious top scorer.
    const actions = [
      { id: 'a', urgency: 0.6, objectiveFit: 0.5, expertiseFit: 0.5, personalityFit: 0.5, cost: 0.3, risk: 0.2, relationshipObligation: 0.3, priorOutcome: 0.2, informationConfidence: 0.4 },
      { id: 'b', urgency: 0.6, objectiveFit: 0.5, expertiseFit: 0.5, personalityFit: 0.5, cost: 0.3, risk: 0.2, relationshipObligation: 0.3, priorOutcome: 0.2, informationConfidence: 0.4 },
      { id: 'c', urgency: 0.1, objectiveFit: 0.1, expertiseFit: 0.1, personalityFit: 0.1, cost: 0.9, risk: 0.9, relationshipObligation: 0.1, priorOutcome: 0.1, informationConfidence: 0.1 }
    ];
    const runs = [];
    for (let i = 0; i < 5; i++) {
      const choice = window.MallEngine.npcDecide(actions, null, 42);
      runs.push(choice ? choice.id : null);
    }
    // A different seed is allowed to pick differently among a genuine
    // tie, but must still be internally consistent (deterministic for
    // that seed) -- checked separately below.
    const seed1 = window.MallEngine.npcDecide(actions, null, 1).id;
    const seed1Again = window.MallEngine.npcDecide(actions, null, 1).id;
    const seed999 = window.MallEngine.npcDecide(actions, null, 999).id;
    const seed999Again = window.MallEngine.npcDecide(actions, null, 999).id;
    return { runs, seed1, seed1Again, seed999, seed999Again };
  });

  console.log('Five runs with seed 42: ' + JSON.stringify(result.runs));
  expect(new Set(result.runs).size === 1, 'the same actions + weights + seed produce the same choice every time');
  expect(result.seed1 === result.seed1Again, 'seed 1 is internally reproducible');
  expect(result.seed999 === result.seed999Again, 'seed 999 is internally reproducible');
  expect(['a', 'b'].includes(result.runs[0]), 'the clearly weaker action (c) never wins the tie (got ' + result.runs[0] + ')');

  expect(errors.length === 0, 'no page errors (' + JSON.stringify(errors) + ')');
  await browser.close();
  process.exit(failed ? 1 : 0);
}

run().catch((e) => { console.error('FAIL (exception): ' + e.message); process.exit(1); });
