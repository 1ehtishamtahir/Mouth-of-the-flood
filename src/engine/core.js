// Each digit is the submerged route for the active boat. The next digit
// is the submerged route for the idle boat. The new clip enters this tick.
export const words = ['Bell', 'Mill', 'Jetty'];
export const names = ['Noor', 'Pip'];

export function advance(s, route, jam = false, mode = 'splice') {
  if (s.dead || s.i >= 8 || !Number.isInteger(route) || route < 0 || route > 2 || route === +s.map[s.i] || (jam && !s.fuse)) {
    throw Error('illegal move');
  }
  const i = s.i;
  const tape = [...s.tape, { i, route }].slice(-3);
  const name = tape.find((c) => c.i % 2 !== i % 2);
  const clip =
    name &&
    i < 7 &&
    mode !== 'off' &&
    tape.find((c) => c.route === +s.map[i + 1] && (mode === 'replay' ? c.i === name.i : c.i !== name.i));
  const hit = !!clip;
  return { map: s.map, i: i + 1, tape, fuse: s.fuse && !jam, dead: hit && !jam, attack: hit ? [name.i, clip.i] : null };
}

export function start(map) {
  return { i: 0, tape: [], fuse: true, map };
}

export function choices(s) {
  return [0, 1, 2].filter((r) => r !== +s.map[s.i]);
}

// Count route paths with minimal jamming. A proactive jam cannot help.
export function countPaths(s) {
  if (s.dead) return 0;
  if (s.i === 8) return 1;
  return choices(s).reduce((total, r) => {
    const v = advance(s, r);
    return total + countPaths(v.dead && s.fuse ? advance(s, r, true) : v);
  }, 0);
}

export function nextChart(last, assists, rng = Math.random) {
  const level = assists > 2 ? 'Recovery' : assists ? 'Standard' : 'Expert';
  for (let k = 0; k < 80; k++) {
    const map = Array.from({ length: 8 }, () => Math.floor(3 * rng())).join('');
    if (map === last || map[1] === map[2]) continue;
    const n = countPaths(start(map));
    if (n > 0 && (level === 'Recovery' ? n >= 28 : level === 'Standard' ? n >= 10 && n < 28 : n < 10)) {
      return { map, level, n };
    }
  }
  const map = level === 'Recovery' ? '20120120' : level === 'Standard' ? '20100102' : '20112102';
  return { map, level, n: countPaths(start(map)) };
}
