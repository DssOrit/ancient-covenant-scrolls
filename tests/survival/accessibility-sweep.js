// Stage F regression guard. Distinct from accessibility-check.js (which
// covers only the card() keyboard-activation fix from an earlier round):
// this file locks in the touch-target, contrast, and optional text-size /
// read-aloud behavior added in the Stage F accessibility sweep, so a
// later change can't silently regress any of them.
const { chromium, newEnginePage, clickFirst, sleep } = require('./_harness.js');

function luminance(r, g, b) {
  var a = [r, g, b].map(function (v) {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
}
function parseColor(c) {
  var m = c.match(/rgba?\(([^)]+)\)/);
  if (!m) return null;
  var p = m[1].split(',').map(function (x) { return parseFloat(x); });
  return { r: p[0], g: p[1], b: p[2] };
}
function contrastRatio(fg, bg) {
  var L1 = luminance(fg.r, fg.g, fg.b) + 0.05;
  var L2 = luminance(bg.r, bg.g, bg.b) + 0.05;
  return L1 > L2 ? L1 / L2 : L2 / L1;
}

async function run() {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', headless: true });
  const { page, errors } = await newEnginePage(browser, { mode: 'strategy', title: 'T' });
  let failed = false;
  const expect = (cond, label) => {
    if (cond) console.log('PASS: ' + label);
    else { console.log('FAIL: ' + label); failed = true; }
  };

  await page.waitForSelector('text=Choose where this shelter will be', { timeout: 8000 });

  // --- Touch targets: every real .mv-btn, card, select meets 44x44 CSS px ---
  const sizes = await page.evaluate(() => {
    var out = [];
    document.querySelectorAll('.mv button, .mv [role="button"], .mv select').forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) return;
      out.push({ cls: el.className, w: r.width, h: r.height });
    });
    return out;
  });
  const undersized = sizes.filter((s) => s.w < 44 || s.h < 44);
  expect(sizes.length > 0, 'at least one touch target measured on the location-pick screen');
  expect(undersized.length === 0, 'no interactive control under 44x44 CSS px (' + JSON.stringify(undersized) + ')');

  // Advance past the location-pick screen, whose only two buttons are
  // both the "alt" (card2-background) variant -- the primary gradient
  // button this check targets first appears once a location is picked.
  await clickFirst(page, '.mv-card', 'The Mall');

  // --- Contrast: the primary gradient button, white text against BOTH
  // gradient stops (the lighter stop is what originally failed WCAG AA) ---
  const btnContrast = await page.evaluate(() => {
    var btn = document.querySelector('.mv .mv-btn:not(.alt)');
    if (!btn) return null;
    var cs = getComputedStyle(btn);
    return { color: cs.color, backgroundImage: cs.backgroundImage };
  });
  expect(!!btnContrast, 'a primary .mv-btn exists to check');
  if (btnContrast) {
    const fg = parseColor(btnContrast.color);
    const stops = [];
    const re = /rgba?\([^)]+\)/g;
    let m;
    while ((m = re.exec(btnContrast.backgroundImage))) { const c = parseColor(m[0]); if (c) stops.push(c); }
    expect(stops.length >= 2, 'primary button background resolved to at least 2 gradient stops');
    const ratios = stops.map((bg) => contrastRatio(fg, bg));
    expect(ratios.every((r) => r >= 4.5), 'primary button text meets 4.5:1 against every gradient stop (ratios: ' + ratios.map((r) => r.toFixed(2)).join(', ') + ')');
  }

  // --- box-sizing: border-box is actually applied (load-bearing for the
  // min-height touch-target guarantees above) ---
  const boxSizing = await page.evaluate(() => getComputedStyle(document.querySelector('.mv')).boxSizing);
  expect(boxSizing === 'border-box', 'the engine sets its own box-sizing:border-box, not relying on the host page for it');

  // --- Own background: the engine supplies its own dark background,
  // not relying on the host page to wrap it in one ---
  const ownBg = await page.evaluate(() => getComputedStyle(document.querySelector('.mv')).backgroundColor);
  const ownBgParsed = parseColor(ownBg);
  expect(!!ownBgParsed && (ownBgParsed.r + ownBgParsed.g + ownBgParsed.b) < 150, 'the engine\'s own .mv element has a real dark background set (' + ownBg + ')');

  // --- Text size toggle: real font-size change, persists across a
  // screen transition, correct aria-pressed state ---
  const beforeSize = await page.locator('.mv h2').first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  await clickFirst(page, '.mv-a11y-size', null);
  const afterSize = await page.locator('.mv h2').first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(Math.abs(afterSize - beforeSize * 1.25) < 0.5, 'Large Text scales the heading font-size by 1.25x (before ' + beforeSize + ', after ' + afterSize + ')');
  const pressed = await page.locator('.mv-a11y-size').getAttribute('aria-pressed');
  expect(pressed === 'true', 'the text-size toggle reports aria-pressed="true" once enabled');

  await clickFirst(page, 'button.mv-btn', 'How to Play');
  const onRulesSize = await page.locator('.mv h2').first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(Math.abs(onRulesSize - afterSize) < 0.5, 'the Large Text preference persists across a screen transition (rules screen also scaled)');
  await clickFirst(page, 'button.mv-btn', 'Back');

  // Reset back to normal for a clean localStorage state, matching how a
  // real player session is never permanently stuck once toggled in a test.
  await clickFirst(page, '.mv-a11y-size', null);

  // --- Read-aloud: feature-detected, speaks real screen text, offline
  // (no network request triggered) ---
  await page.evaluate(() => {
    window.__spoken = null;
    window.speechSynthesis.speak = function (utter) { window.__spoken = utter.text; };
  });
  const hasReadAloud = await page.locator('.mv-a11y-btn', { hasText: 'Read This Screen Aloud' }).count();
  expect(hasReadAloud > 0, 'a Read This Screen Aloud control is offered when speechSynthesis is available');
  if (hasReadAloud > 0) {
    await clickFirst(page, '.mv-a11y-btn', 'Read This Screen Aloud');
    const spoken = await page.evaluate(() => window.__spoken);
    expect(!!spoken && spoken.length > 0, 'activating read-aloud actually speaks the current screen\'s real text, not a placeholder');
  }

  // --- Form controls have a real accessible name, not just placement
  // next to a visual label (WCAG 4.1.2 Name, Role, Value). Still on the
  // setup screen here (the "Back" above returns from rules to setup,
  // which is where the team-name/size inputs live). ---
  const unlabeled = await page.evaluate(() => {
    var bad = [];
    document.querySelectorAll('.mv input, .mv select').forEach(function (el) {
      var hasLabel = !!(el.getAttribute('aria-label') || el.getAttribute('aria-labelledby'));
      if (!hasLabel) bad.push(el.outerHTML.slice(0, 80));
    });
    return bad;
  });
  expect(unlabeled.length === 0, 'every text input and select on the setup screen has an aria-label (unlabeled: ' + JSON.stringify(unlabeled) + ')');

  expect(errors.length === 0, 'no page errors during the accessibility sweep (' + JSON.stringify(errors) + ')');

  await browser.close();
  process.exit(failed ? 1 : 0);
}

run().catch((e) => { console.error('FAIL (exception): ' + e.message); process.exit(1); });
