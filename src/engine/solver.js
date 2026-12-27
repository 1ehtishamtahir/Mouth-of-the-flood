// Pure zero-DOM counterfactual DFS solver and explanation helper.
import { advance, choices, words, names } from './core.js';

/**
 * Exhaustive DFS over the remaining binary decision tree (<= 256 leaves).
 * Uses minimal jamming: jams only when a move triggers a fatal counterfeit
 * and the single jammer fuse is still available.
 * @returns {Array<[number, boolean]> | null}
 */
export function solve(state, mode = 'splice') {
  if (state.dead) return null;
  if (state.i === 8) return [];
  for (const r of choices(state)) {
    const v = advance(state, r, false, mode);
    const jam = Boolean(v.dead && state.fuse);
    const next = jam ? advance(state, r, true, mode) : v;
    const suffix = solve(next, mode);
    if (suffix) return [[r, jam], ...suffix];
  }
  return null;
}

/**
 * Returns structured hint output for the UI.
 */
export function hintMessage(state, mode = 'splice') {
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
    text: `Try ${words[route]}${jam ? ' with the jammer.' : ' without jamming.'}`,
  };
}

/**
 * Explains why a candidate route triggers (or avoids) a counterfeit and
 * checks whether the alternate legal route eliminates the forgery.
 */
export function analyzeCounterfactual(state, route, mode = 'splice') {
  const next = advance(state, route, false, mode);
  const activeBoat = state.i % 2;
  const idleBoat = 1 - activeBoat;
  const altRoute = choices(state).find((r) => r !== route);
  const altNext = altRoute !== undefined ? advance(state, altRoute, false, mode) : null;

  if (!next.attack) {
    return {
      isAttack: false,
      activeBoat: names[activeBoat],
      idleBoat: names[idleBoat],
      routeWord: words[route],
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
    actionHint = `Switch to ${words[safeAlternative]} to break the splice${state.fuse ? ', or jam.' : '.'}`;
  } else if (state.fuse) {
    actionHint = 'Both legal routes trigger a fake. Jam or rewind an earlier call.';
  } else {
    actionHint = 'Jammer spent and no safe route here. Rewind an earlier call.';
  }

  return {
    isAttack: true,
    activeBoat: names[activeBoat],
    idleBoat: names[idleBoat],
    routeWord: words[route],
    forgedRoute,
    forgedRouteWord: words[forgedRoute],
    attack: [nameTurn, routeTurn],
    nameSource: { turn: nameTurn, callNumber: nameTurn + 1, word: names[idleBoat] },
    routeSource: { turn: routeTurn, callNumber: routeTurn + 1, word: words[forgedRoute] },
    safeAlternative,
    safeAlternativeWord: safeAlternative !== null ? words[safeAlternative] : null,
    canJam: Boolean(state.fuse),
    explanation: `Fake · ${names[idleBoat]} (#${nameTurn + 1}), ${words[forgedRoute]} (#${routeTurn + 1}). ${actionHint}`,
  };
}

/**
 * Walks backwards through a run's state history after a loss to find the
 * latest turn where an alternate route (or jamming) opens a guaranteed win.
 */
export function findRecoveryTurn(hist, mode = 'splice') {
  if (!Array.isArray(hist) || hist.length < 2) return null;
  for (let idx = hist.length - 2; idx >= 0; idx--) {
    const s = hist[idx];
    const nextTaken = hist[idx + 1];
    const takenCall = nextTaken?.tape?.[nextTaken.tape.length - 1];
    const takenRoute = takenCall ? takenCall.route : -1;

    // Pass 1: Prefer a non-jammed alternate route that opens a guaranteed win
    for (const r of choices(s)) {
      const v = advance(s, r, false, mode);
      if (!v.dead && r !== takenRoute && solve(v, mode)) {
        return {
          turn: s.i,
          callNumber: s.i + 1,
          boat: names[s.i % 2],
          route: r,
          routeWord: words[r],
          jam: false,
          text: `Counterfactual: Rewind to #${s.i + 1} (${names[s.i % 2]}) and send ${words[r]} instead for a guaranteed rescue.`,
        };
      }
    }

    // Pass 2: Otherwise check if jamming a route at this turn opens a win
    if (s.fuse) {
      for (const r of choices(s)) {
        const v = advance(s, r, false, mode);
        if (v.dead) {
          const jammed = advance(s, r, true, mode);
          if (solve(jammed, mode)) {
            return {
              turn: s.i,
              callNumber: s.i + 1,
              boat: names[s.i % 2],
              route: r,
              routeWord: words[r],
              jam: true,
              text: `Counterfactual: Rewind to #${s.i + 1} (${names[s.i % 2]}) and Jam + send ${words[r]} for a guaranteed rescue.`,
            };
          }
        }
      }
    }
  }
  return null;
}
