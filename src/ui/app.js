import { start, advance, choices, countPaths, nextChart, words, names } from '../engine/core.js';
import { hintMessage, analyzeCounterfactual, findRecoveryTurn } from '../engine/solver.js';
import { dailyChart } from '../engine/daily.js';
import { serializeReplay } from '../engine/replay.js';
import { createAudioPlayer } from '../audio/player.js';
import { createDeltaScene } from '../scene/deltaScene.js';
import { skipperSilhouette, renderSpliceConnectors } from './visuals.js';
import { createTelemetry } from './telemetry.js';
import { createOscilloscope } from './oscilloscope.js';

const $ = (id) => document.getElementById(id);

const CURATED_MAPS = ['20120120', '20100102', '20112102'];
const maps = [...CURATED_MAPS];

// Hidden A/B playtest mode hook (?mode=replay or ?mode=off; default 'splice')
const params = new URLSearchParams(window.location.search);
const rawMode = params.get('mode');
const gameMode = ['splice', 'replay', 'off'].includes(rawMode) ? rawMode : 'splice';
const qaEnabled = params.get('qa') === '1';

const audio = createAudioPlayer();
const scope = createOscilloscope($('radio-scope'));
const scene3d = createDeltaScene($('delta-canvas'), {
  onSelectRoute(route) {
    const s = hist[hist.length - 1];
    if (!s || s.dead || s.i >= 8) return;
    if (route !== Number(s.map[s.i])) choose(route);
  },
});
const telemetry = createTelemetry({ mode: gameMode, qaEnabled });

let assists = 0;
let hist = [];
let moves = [];
let pick = null;
let lastJammedFake = null;

function fresh() {
  audio.stop();
  assists = 0;
  hist = [start(maps[$('stage').selectedIndex])];
  moves = [];
  pick = null;
  lastJammedFake = null;
  telemetry.recordChartStart();
  draw();
}

function choose(route) {
  telemetry.measureInput(() => {
    telemetry.recordFirstChoice();
    pick = route;
    lastJammedFake = null;
    const s = hist[hist.length - 1];
    const clips = [s.i % 2, route + 2];
    const next = advance(s, route, false, gameMode);
    if (next.attack) {
      clips.push(11 - (s.i % 2), 12 + Number(s.map[s.i + 1]));
      scope.pulse('fake');
    } else {
      scope.pulse('voice');
    }
    audio.say(clips);
    draw();
  });
}

function send(jam) {
  if (pick === null) return;
  const s = hist[hist.length - 1];
  const n = advance(s, pick, jam, gameMode);
  const clips = [s.i % 2, pick + 2];

  if (n.attack) {
    if (jam) {
      // Jam abruptly suppresses the forged echo and fires 3D shockwave
      scene3d.triggerJam();
      scope.pulse('jam');
      lastJammedFake = {
        tape: n.tape,
        attack: n.attack,
        idleBoatIdx: 1 - (s.i % 2),
        forgedRouteIdx: Number(s.map[s.i + 1]),
      };
    } else {
      clips.push(10 + (1 - (s.i % 2)), 12 + Number(s.map[s.i + 1]));
      scope.pulse('fake');
      lastJammedFake = null;
    }
  } else {
    scope.pulse('voice');
    lastJammedFake = null;
  }

  if (n.dead) clips.push(8);
  else if (n.i === 8) clips.push(6);
  else if (n.attack) clips.push(7);
  else if (n.i === 7) clips.push(5);

  audio.say(clips, { jamBurst: Boolean(jam && n.attack) });
  hist.push(n);
  moves.push([pick, Boolean(jam)]);
  pick = null;
  draw();
}

function requestHint() {
  assists++;
  telemetry.recordHint();
  const h = telemetry.measureInput(() => hintMessage(hist[hist.length - 1], gameMode));
  const el = $('help');
  if (el) el.textContent = h.text;
}

function adaptChart() {
  const current = hist[hist.length - 1];
  const c = nextChart(current.map, assists);
  maps[3] = c.map;
  $('stage').options[3] = new Option(`${c.level} · ${c.map}`, 3);
  $('stage').selectedIndex = 3;
  fresh();
}

function loadDaily() {
  const d = dailyChart();
  maps[3] = d.map;
  $('stage').options[3] = new Option(`Daily ${d.date} · ${d.map}`, 3);
  $('stage').selectedIndex = 3;
  fresh();
}

function copyReplay() {
  const current = hist[hist.length - 1];
  const json = serializeReplay(current.map, moves, gameMode);
  navigator.clipboard?.writeText(json).catch(() => {});
  const el = $('help');
  if (el) el.textContent = `Replay copied (${moves.length} moves).`;
}

function copyPlaytestRow() {
  const current = hist[hist.length - 1];
  const row = telemetry.exportCsvRow({
    chart: current.map,
    soundEnabled: audio.isEnabled(),
    won: !current.dead && current.i === 8,
  });
  navigator.clipboard?.writeText(row).catch(() => {});
  const el = $('help');
  if (el) el.textContent = 'Playtest CSV row copied.';
}

function draw() {
  const prevFocusId = document.activeElement?.dataset?.focusId || null;
  const s = hist[hist.length - 1];
  const i = s.i;
  const activeBoat = i % 2;
  const idleBoat = 1 - activeBoat;
  const end = Boolean(s.dead || i === 8);
  const previewNext = pick === null ? null : advance(s, pick, false, gameMode);
  const cf = pick === null ? null : analyzeCounterfactual(s, pick, gameMode);
  const danger = previewNext?.attack || null;

  $('undo').disabled = i === 0;

  // Sync Three.js 3D delta scene & oscilloscope
  scene3d.sync({
    hist,
    previewRoute: pick,
    isCounterfeit: Boolean(danger),
  });
  scope.setMode(s.dead || danger ? 'fake' : pick !== null ? 'voice' : 'idle');

  // 8-column crossing rail
  const rail = [...s.map]
    .map(
      (x, k) =>
        `<div class="${k < i ? 'past' : k === i ? 'now' : ''}">${names[k % 2]}<br>×${words[x]}</div>`
    )
    .join('');

  // 3-call tape replay buttons
  const tapeHtml = s.tape.length
    ? s.tape
        .map(
          (c) =>
            `<button type="button" data-replay-boat="${c.i % 2}" data-replay-route="${c.route + 2}">#${c.i + 1} ${names[c.i % 2]} / ${words[c.route]}</button>`
        )
        .join('')
    : '<span class="mint">No recordings yet.</span>';

  let panel = `
    <div class="row"><small>× Flooded routes</small><small>Crossings ${i - Number(Boolean(s.dead))} / 8</small></div>
    <div class="rail">${rail}</div>
    <div class="row"><small>Last three calls (tap to hear)</small><small>Jammer ${s.fuse ? '1 / 1' : 'spent'}</small></div>
    <div class="tape-list">${tapeHtml}</div>
  `;

  if (end) {
    const endingBadge = s.dead
      ? '<span class="badge badge-loss">SIGNAL LOST</span>'
      : s.fuse
        ? '<span class="badge badge-perfect">PERFECT RADIO SILENCE</span>'
        : '<span class="badge badge-jammed">ONE FUSE WELL SPENT</span>';
    const title = s.dead ? `${names[activeBoat]} followed the fake.` : 'Both boats made it home.';
    const totalPaths = countPaths(start(s.map));
    const detail = s.dead
      ? `“You sent me into the flood.” The flood joined ${names[activeBoat]} from #${s.attack[0] + 1} to ${words[Number(s.map[i])]} from #${s.attack[1] + 1}.`
      : `“We made it. Both of us.” ${s.fuse ? 'Zero jammers spent.' : 'Jammer spent cleanly.'} (${assists} assist${assists === 1 ? '' : 's'} · ${totalPaths}/256 winning routes on chart ${s.map}).`;
    const connector = s.dead
      ? renderSpliceConnectors(s.tape, s.attack, names, words, activeBoat, Number(s.map[i]), false)
      : '';
    const recovery = s.dead ? findRecoveryTurn(hist, gameMode) : null;
    const recoveryHtml = recovery ? `<div class="recovery-note">${recovery.text}</div>` : '';
    panel += `
      ${endingBadge}
      <div class="turn-head">${skipperSilhouette(activeBoat)}<h2>${title}</h2></div>
      <p>${detail}</p>
      ${connector}
      ${recoveryHtml}
      <div class="row">
        ${
          s.dead
            ? `<button type="button" class="go" data-action="rewind" data-focus-id="rewind-cta">Rewind last call</button>`
            : `<button type="button" class="go" data-action="next-stage" data-focus-id="next-stage">Next rescue →</button>
               <button type="button" data-action="adapt" data-focus-id="adapt">New adaptive chart</button>`
        }
        <button type="button" data-action="copy-replay">Copy replay</button>
        ${qaEnabled ? '<button type="button" data-action="copy-csv">Copy QA CSV</button>' : ''}
      </div>
      <div id="help"></div>
    `;
  } else {
    const subtitle =
      i < 7
        ? `Keep <b>${names[idleBoat]}</b> away from <b>${words[Number(s.map[i + 1])]}</b>. The flood splices two different calls.`
        : 'Noor is docked on dry shoreline. Bring Pip home.';

    const routeButtons = words
      .map((w, r) => {
        const blocked = r === Number(s.map[i]);
        return `<button type="button" data-route="${r}" data-focus-id="route-${r}" class="${pick === r ? 'sel' : ''}" ${blocked ? 'disabled' : ''}>${blocked ? '× ' : ''}${w}</button>`;
      })
      .join('');

    let previewHtml;
    if (cf) {
      const connector = cf.isAttack
        ? renderSpliceConnectors(previewNext.tape, cf.attack, names, words, idleBoat, cf.forgedRoute, false)
        : '';
      previewHtml = `<b>You · ${names[activeBoat]}, ${words[pick]}</b><br>${
        cf.isAttack ? `<span class="red">${cf.explanation}</span>${connector}` : `<span class="mint">${cf.explanation}</span>`
      }`;
    } else if (lastJammedFake) {
      previewHtml = `<span class="mint">Jammer fired. Counterfeit suppressed.</span>${renderSpliceConnectors(
        lastJammedFake.tape,
        lastJammedFake.attack,
        names,
        words,
        lastJammedFake.idleBoatIdx,
        lastJammedFake.forgedRouteIdx,
        true
      )}`;
    } else {
      previewHtml = `Choose a route to preview both signals. ${
        i === 0 && $('stage').selectedIndex === 0
          ? 'Try Bell first, then preview Mill for Pip.'
          : 'The jammer blocks one fake order.'
      }`;
    }

    panel += `
      <div class="turn-head">${skipperSilhouette(activeBoat)}<h2>Guide ${names[activeBoat]} · Crossing ${Math.floor(i / 2) + 1}</h2></div>
      <p>${subtitle}</p>
      <div class="routes">${routeButtons}</div>
      <div class="box">${previewHtml}</div>
      <div class="row">
        <button type="button" data-action="send" data-focus-id="send" class="go ${danger ? 'risk' : ''}" ${!previewNext ? 'disabled' : ''}>${
          danger ? `Send · lose ${names[idleBoat]}` : 'Transmit →'
        }</button>
        <button type="button" data-action="jam" data-focus-id="jam" ${!danger || !s.fuse ? 'disabled' : ''}>Jam + send</button>
        <button type="button" data-action="hint" data-focus-id="hint">Hint</button>
      </div>
      <div id="help"></div>
    `;
  }

  $('game').innerHTML = panel;

  // Bind delegated interactions inside #game
  $('game').querySelectorAll('[data-route]').forEach((btn) => {
    btn.onclick = () => choose(Number(btn.dataset.route));
  });
  $('game').querySelectorAll('[data-replay-boat]').forEach((btn) => {
    btn.onclick = () => audio.say([Number(btn.dataset.replayBoat), Number(btn.dataset.replayRoute)]);
  });
  const bind = (action, fn) => {
    const el = $('game').querySelector(`[data-action="${action}"]`);
    if (el) el.onclick = fn;
  };
  bind('send', () => send(false));
  bind('jam', () => send(true));
  bind('hint', requestHint);
  bind('rewind', () => $('undo').click());
  bind('adapt', adaptChart);
  bind('copy-replay', copyReplay);
  bind('copy-csv', copyPlaytestRow);
  bind('next-stage', () => {
    $('stage').selectedIndex = ($('stage').selectedIndex + 1) % 3;
    fresh();
  });

  // Restore keyboard focus predictably
  if (prevFocusId) {
    const nextFocus = $('game').querySelector(`[data-focus-id="${prevFocusId}"]`);
    if (nextFocus && !nextFocus.disabled) nextFocus.focus();
  }

  // Station log (latest first)
  $('log').innerHTML =
    hist
      .slice(1)
      .reverse()
      .map((n) => {
        const c = n.tape[n.tape.length - 1];
        const base = `#${n.i} ${names[c.i % 2]} → ${words[c.route]}`;
        if (n.attack) {
          const fakeDesc = `${names[n.i % 2]} → ${words[Number(n.map[n.i])]}`;
          return n.dead
            ? `${base} · <span class="red">LOST fake ${fakeDesc}</span>`
            : `${base} · <span class="struck">fake ${fakeDesc}</span> <span class="mint">JAMMED</span> · “Did you say that twice?”`;
        }
        return n.i === 7 ? `${base} · <span class="mint">“I can see the lighthouse.”</span>` : base;
      })
      .join('<br>') || 'Bring both boats home in eight calls.';
}

// Top navigation & audio settings
$('mute').onclick = () => {
  const on = audio.toggle();
  $('mute').textContent = on ? 'Sound on' : 'Muted';
};
$('reset').onclick = fresh;
$('stage').onchange = fresh;
if ($('daily')) $('daily').onclick = loadDaily;
$('undo').onclick = () => {
  audio.stop();
  if (hist.length > 1) {
    assists++;
    telemetry.recordRewind();
    hist.pop();
    moves.pop();
  }
  pick = null;
  lastJammedFake = null;
  draw();
};
$('vol-voice').oninput = (e) => audio.setVoiceVolume(e.target.value);
$('vol-fake').oninput = (e) => audio.setFakeVolume(e.target.value);
$('motion-toggle').onchange = (e) => {
  scene3d.setReducedMotion(e.target.checked);
  scope.setReducedMotion(e.target.checked);
};

// Keyboard shortcuts: 1/2/3 preview route, Enter transmit, J jam, Z rewind, H hint, R restart, M mute
window.addEventListener('keydown', (e) => {
  if (e.target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const key = e.key.toLowerCase();
  const s = hist[hist.length - 1];
  const active = s && !s.dead && s.i < 8;

  if (active && (key === '1' || key === '2' || key === '3')) {
    const r = Number(key) - 1;
    if (r !== Number(s.map[s.i])) choose(r);
  } else if (active && key === 'enter' && pick !== null) {
    e.preventDefault();
    send(false);
  } else if (active && key === 'j' && pick !== null) {
    const next = advance(s, pick, false, gameMode);
    if (next.attack && s.fuse) send(true);
  } else if (key === 'z' || key === 'backspace') {
    if (!$('undo').disabled) $('undo').click();
  } else if (active && key === 'h') {
    requestHint();
  } else if (key === 'r') {
    fresh();
  } else if (key === 'm') {
    $('mute').click();
  }
});

fresh();
