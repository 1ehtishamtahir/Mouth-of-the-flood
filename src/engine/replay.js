// Pure zero-DOM versioned replay serializer & strict transition validator.
const core = typeof require !== 'undefined' ? require('./core') : null;

const REPLAY_VERSION = 1;
const VALID_MODES = ['splice', 'replay', 'off'];
const MAP_REGEX = /^[0-2]{8}$/;

function getCore() {
  if (core) return core;
  return { start, advance };
}

/**
 * Validates a replay object by checking schema constraints and stepping
 * every [route, jam] pair through advance().
 */
function validateReplay(payload) {
  const { start: init, advance: adv } = getCore();
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { ok: false, error: 'Replay payload must be an object.' };
  }
  if (payload.version !== REPLAY_VERSION) {
    return { ok: false, error: `Unsupported replay version: ${payload.version}` };
  }
  if (typeof payload.map !== 'string' || !MAP_REGEX.test(payload.map)) {
    return { ok: false, error: 'Chart map must be an 8-digit string of 0, 1, 2.' };
  }
  const mode = payload.mode === undefined ? 'splice' : payload.mode;
  if (!VALID_MODES.includes(mode)) {
    return { ok: false, error: `Invalid mode: ${mode}` };
  }
  if (!Array.isArray(payload.moves) || payload.moves.length > 8) {
    return { ok: false, error: 'Moves must be an array of at most 8 [route, jam] pairs.' };
  }

  let state = init(payload.map);
  const states = [state];

  for (let idx = 0; idx < payload.moves.length; idx++) {
    const entry = payload.moves[idx];
    if (!Array.isArray(entry) || entry.length !== 2) {
      return { ok: false, error: `Move #${idx + 1} must be a [route, jam] pair.` };
    }
    const [route, jam] = entry;
    if (!Number.isInteger(route) || route < 0 || route > 2 || typeof jam !== 'boolean') {
      return { ok: false, error: `Move #${idx + 1} has invalid route or jam type.` };
    }
    try {
      state = adv(state, route, jam, mode);
      states.push(state);
    } catch (err) {
      return { ok: false, error: `Illegal move at #${idx + 1}: ${err.message}` };
    }
  }

  return {
    ok: true,
    version: REPLAY_VERSION,
    map: payload.map,
    mode,
    states,
    finalState: state,
    won: !state.dead && state.i === 8,
    lost: Boolean(state.dead),
  };
}

/**
 * Serializes a validated replay into compact JSON.
 */
function serializeReplay(map, moves, mode = 'splice') {
  const payload = { version: REPLAY_VERSION, map, mode, moves };
  const check = validateReplay(payload);
  if (!check.ok) {
    throw new Error(check.error);
  }
  return JSON.stringify(payload);
}

/**
 * Parses and validates a JSON replay string.
 */
function parseReplay(jsonString) {
  if (typeof jsonString !== 'string') {
    return { ok: false, error: 'Replay input must be a JSON string.' };
  }
  try {
    return validateReplay(JSON.parse(jsonString));
  } catch (err) {
    return { ok: false, error: `Invalid JSON: ${err.message}` };
  }
}

if (typeof module !== 'undefined') {
  module.exports = {
    REPLAY_VERSION,
    VALID_MODES,
    validateReplay,
    serializeReplay,
    parseReplay,
  };
}
