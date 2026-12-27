const assert = require('node:assert/strict');
const { start, advance, words, names } = require('../src/engine/core');
const { solve, hintMessage, analyzeCounterfactual } = require('../src/engine/solver');
const {
  REPLAY_VERSION,
  validateReplay,
  serializeReplay,
  parseReplay,
} = require('../src/engine/replay');

// 1. core.js shared constants
assert.deepEqual(words, ['Bell', 'Mill', 'Jetty']);
assert.deepEqual(names, ['Noor', 'Pip']);

// 2. DFS solver & hintMessage on all 3 curated charts
for (const map of ['20120120', '20100102', '20112102']) {
  const path = solve(start(map));
  assert(Array.isArray(path) && path.length === 8, `Expected 8-move solution for ${map}`);
  let s = start(map);
  for (const [r, jam] of path) {
    s = advance(s, r, jam);
  }
  assert.equal(s.dead, false);
  assert.equal(s.i, 8);
}

const firstHint = hintMessage(start('20120120'));
assert.equal(firstHint.solvable, true);
assert.equal(firstHint.move.route, 0);
assert.equal(firstHint.move.jam, false);
assert.equal(firstHint.text, 'Try Bell without jamming.');

// Unsolvable state check (forced dead state)
const afterBell = advance(start('20120120'), 0);
const deadState = advance(afterBell, 1, false);
assert.equal(deadState.dead, true);
const deadHint = hintMessage(deadState);
assert.equal(deadHint.solvable, false);
assert(deadHint.text.includes('Rewind'));

// 3. Counterfactual analysis on First Light turn 2
const cfMill = analyzeCounterfactual(afterBell, 1);
assert.equal(cfMill.isAttack, true);
assert.deepEqual(cfMill.attack, [0, 1]);
assert.equal(cfMill.nameSource.callNumber, 1);
assert.equal(cfMill.routeSource.callNumber, 2);
assert.equal(cfMill.safeAlternative, 2);
assert.equal(cfMill.safeAlternativeWord, 'Jetty');
assert(cfMill.explanation.includes('Jetty'));

const cfJetty = analyzeCounterfactual(afterBell, 2);
assert.equal(cfJetty.isAttack, false);
assert.equal(cfJetty.attack, null);

// 4. Replay mode vs Splice mode difference check (A/B playtest mode)
const spliceHit = advance(afterBell, 1, false, 'splice');
const replaySafe = advance(afterBell, 1, false, 'replay');
assert.equal(spliceHit.dead, true);
assert.equal(replaySafe.dead, false);

// 5. Replay serialization & strict validation
const winningMoves = solve(start('20120120'));
const encoded = serializeReplay('20120120', winningMoves, 'splice');
const decoded = parseReplay(encoded);
assert.equal(decoded.ok, true);
assert.equal(decoded.version, REPLAY_VERSION);
assert.equal(decoded.won, true);
assert.equal(decoded.lost, false);
assert.equal(decoded.states.length, 9);

// Malformed replay rejection checks
assert.equal(validateReplay(null).ok, false);
assert.equal(validateReplay({ version: 2, map: '20120120', moves: [] }).ok, false);
assert.equal(validateReplay({ version: 1, map: '20120129', moves: [] }).ok, false);
assert.equal(validateReplay({ version: 1, map: '20120120', mode: 'bogus', moves: [] }).ok, false);
assert.equal(validateReplay({ version: 1, map: '20120120', moves: [[2, false]] }).ok, false); // route 2 is flooded on turn 0
assert.equal(validateReplay({ version: 1, map: '20120120', moves: [[0, true], [1, true]] }).ok, false); // double jam rejected
assert.equal(parseReplay('{not json').ok, false);

console.log('Phase 1 engine, solver, counterfactual, A/B mode & replay tests passed!');
