// Pure zero-DOM counterfactual DFS solver and explanation helper.
const core = typeof require !== 'undefined' ? require('./core') : null;

function getCore() {
  if (core) return core;
  return { advance, choices, words, names };
}

/**
 * Exhaustive DFS over the remaining binary decision tree (<= 256 leaves).
 * Uses minimal jamming: jams only when a move triggers a fatal counterfeit
 * and the single jammer fuse is still available.
 * @returns {Array<[number, boolean]> | null}
 */
function solve(state, mode = 'splice') {
  const { advance: adv, choices: ch } = getCore();
  if (state.dead) return null;
  if (state.i === 8) return [];
  for (const r of ch(state)) {
    const v = adv(state, r, false, mode);
    const jam = Boolean(v.dead && state.fuse);
    const next = jam ? adv(state, r, true, mode) : v;
    const suffix = solve(next, mode);
    if (suffix) return [[r, jam], ...suffix];
  }
  return null;
}

/**
 * Returns structured hint output for the UI.
 */
function hintMessage(state, mode = 'splice') {
  const { words: w } = getCore();
  const path = solve(state, mode);
  if (!path || path.length === 0) {
    return {
      solvable: false,
      move: null,
      text: 'No safe ending from here. Rewind one or more calls.',
    };
  }
  const [route, jam] = path[0];
  return {
    solvable: true,
    move: { route, jam },
    text: `Try ${w[route]}${jam ? ' with the jammer.' : ' without jamming.'}`,
  };
}

/**
 * Explains why a candidate route triggers (or avoids) a counterfeit and
 * checks whether the alternate legal route eliminates the forgery.
 */
function analyzeCounterfactual(state, route, mode = 'splice') {
  const { advance: adv, choices: ch, words: w, names: n } = getCore();
  const next = adv(state, route, false, mode);
  const activeBoat = state.i % 2;
  const idleBoat = 1 - activeBoat;
  const altRoute = ch(state).find((r) => r !== route);
  const altNext = altRoute !== undefined ? adv(state, altRoute, false, mode) : null;

  if (!next.attack) {
    return {
      isAttack: false,
      activeBoat: n[activeBoat],
      idleBoat: n[idleBoat],
      routeWord: w[route],
      attack: null,
      safeAlternative: altNext && !altNext.attack ? altRoute : null,
      canJam: false,
      explanation: 'No fake this turn. Check the next flooded route.',
    };
  }

  const [nameTurn, routeTurn] = next.attack;
  const forgedRoute = Number(state.map[state.i + 1]);
  const safeAlternative = altNext && !altNext.attack ? altRoute : null;

  let actionHint;
  if (safeAlternative !== null) {
    actionHint = `Switch to ${w[safeAlternative]} to break the splice${state.fuse ? ', or jam.' : '.'}`;
  } else if (state.fuse) {
    actionHint = 'Both legal routes trigger a fake. Jam or rewind an earlier call.';
  } else {
    actionHint = 'Jammer spent and no safe route here. Rewind an earlier call.';
  }

  return {
    isAttack: true,
    activeBoat: n[activeBoat],
    idleBoat: n[idleBoat],
    routeWord: w[route],
    forgedRoute,
    forgedRouteWord: w[forgedRoute],
    attack: [nameTurn, routeTurn],
    nameSource: { turn: nameTurn, callNumber: nameTurn + 1, word: n[idleBoat] },
    routeSource: { turn: routeTurn, callNumber: routeTurn + 1, word: w[forgedRoute] },
    safeAlternative,
    safeAlternativeWord: safeAlternative !== null ? w[safeAlternative] : null,
    canJam: Boolean(state.fuse),
    explanation: `Fake · ${n[idleBoat]} (#${nameTurn + 1}), ${w[forgedRoute]} (#${routeTurn + 1}). ${actionHint}`,
  };
}

if (typeof module !== 'undefined') {
  module.exports = { solve, hintMessage, analyzeCounterfactual };
}
