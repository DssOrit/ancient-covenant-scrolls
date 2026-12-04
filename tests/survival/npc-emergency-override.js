// Stage 2 (Two-Layer NPC Engine) regression test: an emergency-override
// action must always preempt weighted scoring, even when an ordinary
// action would score far higher on every normal factor.
const { chromium, newEnginePage } = require('./_harness.js');

async function run() {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', headless: true });
  const { page, errors } = await newEnginePage(browser, { mode: 'strategy', title: 'T' });
  let failed = false;
  const expect = (cond, label) => {
    if (cond) console.log('PASS: ' + label);
    else { console.log('FAIL: ' + label); failed = true; }
  };

  const result = await page.evaluate(() => {
    const actions = [
      // A deliberately excellent ordinary action -- high on every
      // positive factor, low cost and risk. If scoring ran, this wins.
      { id: 'excellent-ordinary', urgency: 1, objectiveFit: 1, expertiseFit: 1, personalityFit: 1, cost: 0, risk: 0, relationshipObligation: 1, priorOutcome: 1, informationConfidence: 1 },
      // A low-urgency emergency override. Even though its own urgency
      // is modest, it must still win outright over the excellent
      // ordinary action above, because overrides preempt scoring.
      { id: 'low-urgency-emergency', emergencyOverride: true, urgency: 0.2 }
    ];
    const choice = window.MallEngine.npcDecide(actions, null, 1);

    // Two competing overrides: the higher-urgency one must win between them.
    const twoOverrides = [
      { id: 'weak-emergency', emergencyOverride: true, urgency: 0.3 },
      { id: 'strong-emergency', emergencyOverride: true, urgency: 0.9 },
      { id: 'ordinary', urgency: 1, objectiveFit: 1, expertiseFit: 1, personalityFit: 1, cost: 0, risk: 0, relationshipObligation: 1, priorOutcome: 1, informationConfidence: 1 }
    ];
    const choice2 = window.MallEngine.npcDecide(twoOverrides, null, 1);

    // An ineligible override must not win -- eligibility is checked
    // before the override layer, not after.
    const withIneligibleOverride = [
      { id: 'ineligible-emergency', emergencyOverride: true, urgency: 1, eligible: false },
      { id: 'eligible-ordinary', urgency: 0.5, objectiveFit: 0.5, expertiseFit: 0.5, personalityFit: 0.5, cost: 0.1, risk: 0.1, relationshipObligation: 0.5, priorOutcome: 0.5, informationConfidence: 0.5 }
    ];
    const choice3 = window.MallEngine.npcDecide(withIneligibleOverride, null, 1);

    return { choice: choice ? choice.id : null, choice2: choice2 ? choice2.id : null, choice3: choice3 ? choice3.id : null };
  });

  expect(result.choice === 'low-urgency-emergency', 'a low-urgency emergency override still beats an excellent ordinary action (got ' + result.choice + ')');
  expect(result.choice2 === 'strong-emergency', 'between two overrides, the higher-urgency one wins (got ' + result.choice2 + ')');
  expect(result.choice3 === 'eligible-ordinary', 'an ineligible override does not win just because it is flagged emergencyOverride (got ' + result.choice3 + ')');

  expect(errors.length === 0, 'no page errors (' + JSON.stringify(errors) + ')');
  await browser.close();
  process.exit(failed ? 1 : 0);
}

run().catch((e) => { console.error('FAIL (exception): ' + e.message); process.exit(1); });
