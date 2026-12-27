const assert = require('node:assert/strict');
const { performance } = require('node:perf_hooks');
const { start, advance, choices, countPaths } = require('../src/engine/core');
const { solve, hintMessage, analyzeCounterfactual, findRecoveryTurn } = require('../src/engine/solver');
const { dailyChart } = require('../src/engine/daily');

// 1. Input-latency & solver budget verification (< 100 ms threshold per PLAYTEST_PROTOCOL.md)
const maps = ['20120120', '20100102', '20112102', dailyChart('2026-12-27').map];
let maxStepMs = 0;

for (let iter = 0; iter < 250; iter++) {
  const map = maps[iter % maps.length];
  let s = start(map);
  const hist = [s];
  for (let turn = 0; turn < 8; turn++) {
    const t0 = performance.now();
    const h = hintMessage(s, 'splice');
    const cf = analyzeCounterfactual(s, h.move.route, 'splice');
    const next = advance(s, h.move.route, h.move.jam, 'splice');
    const dt = performance.now() - t0;
    if (dt > maxStepMs) maxStepMs = dt;
    assert.equal(h.solvable, true);
    assert(cf.explanation.length > 0);
    s = next;
    hist.push(s);
  }
  assert.equal(s.dead, false);
  assert.equal(s.i, 8);
}

assert(maxStepMs < 100, `Expected max solver+transition latency < 100ms, got ${maxStepMs.toFixed(2)}ms`);

// 2. State immutability & safe tape-replay guarantee
const init = start('20120120');
const beforeJson = JSON.stringify(init);
const s1 = advance(init, 0);
assert.equal(JSON.stringify(init), beforeJson, 'advance() must not mutate prior state');
const s1Json = JSON.stringify(s1);
hintMessage(s1);
analyzeCounterfactual(s1, 1);
analyzeCounterfactual(s1, 2);
findRecoveryTurn([init, s1, advance(s1, 1, false)]);
assert.equal(JSON.stringify(s1), s1Json, 'Solver & counterfactual checks must not mutate state');

// 3. Counterbalanced A/B condition parity (splice vs replay on all curated charts)
for (const map of ['20120120', '20100102', '20112102']) {
  for (const mode of ['splice', 'replay', 'off']) {
    const path = solve(start(map), mode);
    assert(path && path.length === 8, `Chart ${map} must be solvable in mode=${mode}`);
    assert(choices(start(map)).length === 2);
  }
  assert(countPaths(start(map)) > 0);
}

console.log(
  `Phase 4 QA stress, immutability & A/B parity passed! (1,000 turns; max step latency=${maxStepMs.toFixed(2)}ms < 100ms)`
);
