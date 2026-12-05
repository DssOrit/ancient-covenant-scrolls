// Stage G: a single, committed entry point for the whole regression
// suite, replacing the ad hoc shell loop every prior round rebuilt by
// hand. Run this (not a hand-written loop) before shipping any Survival
// change. Requires the local test server from README.md to already be
// running on port 8123.
//
// Usage: node run-all.js [--runs=N] [--filter=substring] [--timeout=ms]
//   --runs=N        run the whole suite N times back to back (default 1).
//                    Catches the same kind of transient, probabilistic
//                    failure this project's own session notes have
//                    repeatedly had to track down by hand.
//   --filter=text   only run files whose name contains this substring.
//   --timeout=ms    default per-file timeout (default 180000 = 3 minutes).
//                    A handful of files have their own internal retry
//                    budget for a low-probability game state (see each
//                    file's own comments) and can legitimately take
//                    several minutes on a slow run -- those get a longer
//                    timeout from SLOW_FILE_TIMEOUTS below instead of
//                    raising the default for every file. This split was
//                    added after a single global 180000ms timeout was
//                    caught cutting stage-d-rewards-progression.js off
//                    mid-retry and misreporting it as a failure --
//                    confirmed by timing a standalone run with no
//                    timeout at all: it passed clean in 450 seconds.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const DIR = __dirname;
const SELF = path.basename(__filename);
const EXCLUDE = new Set(['_harness.js', SELF]);
// Files confirmed (by timing a standalone, no-timeout run) to legitimately
// need longer than the default -- not a guess, each entry's number is a
// real measured duration with headroom, not an arbitrary round figure.
const SLOW_FILE_TIMEOUTS = {
  'stage-d-rewards-progression.js': 600000 // measured 450s standalone
};

function parseArgs(argv) {
  const out = { runs: 1, filter: null, timeout: 180000 };
  argv.forEach((a) => {
    const m1 = a.match(/^--runs=(\d+)$/);
    const m2 = a.match(/^--filter=(.+)$/);
    const m3 = a.match(/^--timeout=(\d+)$/);
    if (m1) out.runs = parseInt(m1[1], 10);
    if (m2) out.filter = m2[1];
    if (m3) out.timeout = parseInt(m3[1], 10);
  });
  return out;
}

function listTestFiles(filter) {
  return fs.readdirSync(DIR)
    .filter((f) => f.endsWith('.js') && !EXCLUDE.has(f))
    .filter((f) => !filter || f.indexOf(filter) !== -1)
    .sort();
}

function runOne(file, timeout) {
  const start = Date.now();
  try {
    const out = execFileSync(process.execPath, [path.join(DIR, file)], { encoding: 'utf8', timeout });
    return { file, ok: true, ms: Date.now() - start, out };
  } catch (e) {
    const timedOut = e.signal === 'SIGTERM' && e.status == null;
    return { file, ok: false, ms: Date.now() - start, out: (e.stdout || '') + (e.stderr || ''), code: e.status, timedOut };
  }
}

function main() {
  const { runs, filter, timeout } = parseArgs(process.argv.slice(2));
  const files = listTestFiles(filter);
  if (!files.length) {
    console.error('No test files matched' + (filter ? (' filter "' + filter + '"') : '') + '.');
    process.exit(1);
  }

  let totalFail = 0;
  const perFileFailCount = {};
  files.forEach((f) => { perFileFailCount[f] = 0; });

  for (let r = 1; r <= runs; r++) {
    console.log('########## RUN ' + r + ' of ' + runs + ' (' + files.length + ' files) ##########');
    let runFail = 0;
    files.forEach((file) => {
      const result = runOne(file, SLOW_FILE_TIMEOUTS[file] || timeout);
      const secs = (result.ms / 1000).toFixed(1);
      if (result.ok) {
        console.log('pass: ' + file + ' (' + secs + 's)');
      } else if (result.timedOut) {
        console.log('TIMEOUT: ' + file + ' (' + secs + 's, exceeded --timeout=' + timeout + 'ms -- not a confirmed failure, re-run standalone or with a higher --timeout before treating as a regression)');
        runFail++;
        perFileFailCount[file]++;
      } else {
        console.log('FAIL: ' + file + ' (' + secs + 's, exit ' + result.code + ')');
        console.log(result.out.split('\n').filter((l) => l.indexOf('FAIL') === 0 || l.indexOf('Error') !== -1).join('\n'));
        runFail++;
        perFileFailCount[file]++;
      }
    });
    console.log('run ' + r + ' fail_count=' + runFail);
    totalFail += runFail;
  }

  console.log('########## SUMMARY ##########');
  console.log('files=' + files.length + ' runs=' + runs + ' total_fail=' + totalFail);
  const flaky = Object.keys(perFileFailCount).filter((f) => perFileFailCount[f] > 0 && perFileFailCount[f] < runs);
  if (flaky.length) {
    console.log('Failed on SOME but not all runs (possible flake, not a deterministic break): ' + flaky.join(', '));
  }
  const alwaysFailed = Object.keys(perFileFailCount).filter((f) => perFileFailCount[f] === runs);
  if (alwaysFailed.length) {
    console.log('Failed on EVERY run (treat as a real regression, not flake): ' + alwaysFailed.join(', '));
  }

  process.exit(totalFail > 0 ? 1 : 0);
}

main();
