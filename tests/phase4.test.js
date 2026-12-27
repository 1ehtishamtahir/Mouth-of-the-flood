const assert = require('node:assert/strict');
const { start, advance, countPaths } = require('../src/engine/core');
const { findRecoveryTurn } = require('../src/engine/solver');
const { dailyChart } = require('../src/engine/daily');

// 1. Daily seed determinism & solvability across 30 dates
const d1 = dailyChart('2026-12-27');
const d1Again = dailyChart('2026-12-27');
assert.deepEqual(d1, d1Again, 'Daily chart must be deterministic for the same date');
assert.equal(d1.date, '2026-12-27');
assert.match(d1.map, /^[0-2]{8}$/);
assert(d1.paths > 0 && d1.paths === countPaths(start(d1.map)));

const seen = new Set();
for (let day = 1; day <= 30; day++) {
  const key = `2027-01-${String(day).padStart(2, '0')}`;
  const c = dailyChart(key);
  assert(c.paths > 0, `Daily chart ${key} must be solvable`);
  seen.add(c.map);
}
assert(seen.size >= 20, `Expected high daily chart variety, got ${seen.size} unique charts`);

// 2. Counterfactual post-mortem recovery after deliberate Turn 2 loss on First Light
const s0 = start('20120120');
const s1 = advance(s0, 0); // Noor -> Bell
const s2Dead = advance(s1, 1, false); // Pip -> Mill (sinks Noor)
assert.equal(s2Dead.dead, true);

const rec = findRecoveryTurn([s0, s1, s2Dead], 'splice');
assert(rec !== null, 'Expected counterfactual recovery suggestion');
assert.equal(rec.callNumber, 2);
assert.equal(rec.boat, 'Pip');
assert.equal(rec.routeWord, 'Jetty');
assert.equal(rec.jam, false);
assert(rec.text.includes('#2'));
assert(rec.text.includes('Jetty'));

console.log('Phase 4 daily seed & counterfactual post-mortem tests passed!');
