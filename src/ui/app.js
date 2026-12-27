import { start, advance, countPaths, nextChart, words, names } from '../engine/core.js';
import { hintMessage, analyzeCounterfactual, findRecoveryTurn } from '../engine/solver.js';
import { dailyChart } from '../engine/daily.js';
import { serializeReplay } from '../engine/replay.js';
import { createAudioPlayer } from '../audio/player.js';
import { createDeltaScene } from '../scene/deltaScene.js';
import { skipperSilhouette } from './visuals.js';
import { createTelemetry } from './telemetry.js';
import { createOscilloscope } from './oscilloscope.js';

const $ = (id) => document.getElementById(id);

const CURATED_MAPS = ['20120120', '20100102', '20112102'];
const maps = [...CURATED_MAPS];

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
      scene3d.triggerJam();
      scope.pulse('jam');
      lastJammedFake = `${names[1 - (s.i % 2)]}, ${words[Number(s.map[s.i + 1])]}`;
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
  if (el) el.textContent = `Replay JSON copied (${moves.length} moves).`;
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

function renderDots(done) {
  return '●'.repeat(done) + '○'.repeat(Math.max(0, 4 - done));
}

function renderTapeStrip(tape, attack) {
  const nameTurn = attack ? attack[0] : -1;
  const routeTurn = attack ? attack[1] : -1;
  const slots = [0, 1, 2].map((idx) => {
    const c = tape[idx];
    if (!c) {
      return `<div class="tape-slot"><span>TAPE ${idx + 1}</span><span>empty</span></div>`;
    }
    const isName = c.i === nameTurn;
    const isRoute = c.i === routeTurn;
    const cls = isName ? 'stolen-name' : isRoute ? 'stolen-route' : '';
    const boatTxt = isName ? `<span class="hi-name">${names[c.i % 2]}</span>` : names[c.i % 2];
    const routeTxt = isRoute ? `<span class="hi-route">${words[c.route]}</span>` : words[c.route];
    return `<button type="button" class="tape-slot filled ${cls}" data-replay-boat="${c.i % 2}" data-replay-route="${c.route + 2}" title="Tap to replay call #${c.i + 1}">
      <span>#${c.i + 1}</span>
      <span>${boatTxt} · ${routeTxt}</span>
    </button>`;
  });
  return `<div class="tape-strip">${slots.join('')}</div>`;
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

  // Update Top Bar progress pills
  const completedTurns = i - Number(Boolean(s.dead));
  const noorDone = Math.min(4, Math.ceil(completedTurns / 2));
  const pipDone = Math.min(4, Math.floor(completedTurns / 2));
  $('progress-pills').innerHTML = `
    <span class="pill pill-amber">NOOR ${renderDots(noorDone)}</span>
    <span class="pill pill-mint">PIP ${renderDots(pipDone)}</span>
    <span class="pill ${s.fuse ? 'pill-mint' : 'pill-spent'}">⚡ ${s.fuse ? 'JAMMER READY' : 'JAMMER SPENT'}</span>
  `;

  // Sync 3D Delta & Oscilloscope
  scene3d.sync({
    hist,
    previewRoute: pick,
    isCounterfeit: Boolean(danger),
  });
  scope.setMode(s.dead || danger ? 'fake' : pick !== null ? 'voice' : 'idle');

  // Show the live 3-slot tape (previewing incoming call when a route is selected)
  const visibleTape = previewNext ? previewNext.tape : s.tape;
  const activeAttack = s.dead ? s.attack : danger;
  let panel = renderTapeStrip(visibleTape, activeAttack);

  if (end) {
    const endingBadge = s.dead
      ? '<span class="badge badge-loss">BOAT LOST</span>'
      : s.fuse
        ? '<span class="badge badge-perfect">PERFECT RADIO SILENCE</span>'
        : '<span class="badge badge-jammed">RESCUE COMPLETE</span>';
    const title = s.dead ? `${names[activeBoat]} followed the fake order.` : 'Both boats reached the lighthouse!';
    const totalPaths = countPaths(start(s.map));
    const detail = s.dead
      ? `The flood spliced <b>${names[activeBoat]}</b> (#${s.attack[0] + 1}) + <b>${words[Number(s.map[i])]}</b> (#${s.attack[1] + 1}) into a deadly order.`
      : `${s.fuse ? 'Zero jammers used.' : 'Single jammer well spent.'} ${assists} assist${assists === 1 ? '' : 's'} · ${totalPaths}/256 winning routes on chart ${s.map}.`;
    const recovery = s.dead ? findRecoveryTurn(hist, gameMode) : null;

    panel += `
      ${endingBadge}
      <div class="deck-head">
        <div class="turn-title">${skipperSilhouette(activeBoat)}<h2>${title}</h2></div>
      </div>
      <div class="status-banner ${s.dead ? 'danger' : ''}">${detail}</div>
      ${recovery ? `<div class="recovery-note">${recovery.text}</div>` : ''}
      <div class="actions">
        ${
          s.dead
            ? `<button type="button" class="btn-primary" data-action="rewind" data-focus-id="rewind-cta">↶ Rewind & Try Again</button>`
            : `<button type="button" class="btn-primary" data-action="next-stage" data-focus-id="next-stage">Next Mission →</button>
               <button type="button" data-action="adapt" data-focus-id="adapt">Adaptive Chart</button>`
        }
        <button type="button" data-action="copy-replay">Copy Replay</button>
        ${qaEnabled ? '<button type="button" data-action="copy-csv">Copy QA CSV</button>' : ''}
      </div>
      <div id="help"></div>
    `;
  } else {
    const watchOut =
      i < 7
        ? `<span class="watch-out">Watch out: ${names[idleBoat]}'s next closure is ${words[Number(s.map[i + 1])]}</span>`
        : `<span class="pill pill-mint">Noor is safe at the lighthouse!</span>`;

    // Guided 2-turn onboarding tip on First Light only
    let coachTip = '';
    if ($('stage').selectedIndex === 0 && i === 0) {
      coachTip = `<p class="coach-tip"><b>Step 1:</b> Send <b>Noor</b> through <b>Bell</b> (or click the glowing 3D Bell buoy). Jetty is flooded.</p>`;
    } else if ($('stage').selectedIndex === 0 && i === 1) {
      coachTip = `<p class="coach-tip"><b>Step 2:</b> Tap <b>Mill</b> to see the flood steal <b>Noor</b> (#1) + <b>Mill</b> (#2) from the tape — then switch to <b>Jetty</b> to dodge it!</p>`;
    }

    const routeCards = words
      .map((w, r) => {
        const blocked = r === Number(s.map[i]);
        const sel = pick === r;
        return `<button type="button" data-route="${r}" data-focus-id="route-${r}" class="route-card ${sel ? 'sel' : ''} ${blocked ? 'blocked' : ''}" ${blocked ? 'disabled' : ''}>
          <span class="r-name">${r + 1} · ${w}</span>
          <span class="r-sub">${blocked ? '✕ FLOODED' : sel ? 'SELECTED' : 'SAFE'}</span>
        </button>`;
      })
      .join('');

    let bannerClass = '';
    let bannerText;
    if (cf) {
      if (cf.isAttack) {
        bannerClass = 'danger';
        bannerText = `<b>⚠ FLOOD WILL FAKE: “${names[idleBoat]}, ${cf.forgedRouteWord}!”</b> — stolen from #${cf.nameSource.callNumber} &amp; #${cf.routeSource.callNumber}. ${
          cf.safeAlternativeWord
            ? `Switch to <b>${cf.safeAlternativeWord}</b> to dodge it${s.fuse ? ', or use Jammer.' : '.'}`
            : s.fuse
              ? 'Use your Jammer or Rewind.'
              : 'Jammer spent — Rewind an earlier call.'
        }`;
      } else {
        bannerText = `<b>✓ SAFE ORDER: “${names[activeBoat]}, ${words[pick]}”</b> — No fake triggered. Click Transmit!`;
      }
    } else if (lastJammedFake) {
      bannerClass = 'jammed';
      bannerText = `<b>⚡ JAMMED!</b> Blocked fake <span class="struck">“${lastJammedFake}”</span>. Choose the next safe channel.`;
    } else {
      bannerText = `Pick a safe channel below — or click a glowing <b>3D buoy</b> directly in the water.`;
    }

    panel += `
      <div class="deck-head">
        <div class="turn-title">${skipperSilhouette(activeBoat)}<h2>Move ${names[activeBoat]} · Crossing ${Math.floor(i / 2) + 1}/4</h2></div>
        ${watchOut}
      </div>
      ${coachTip}
      <div class="command-row">
        ${routeCards}
        <div class="actions">
          <button type="button" data-action="send" data-focus-id="send" class="${danger ? 'btn-danger' : 'btn-primary'}" ${!previewNext ? 'disabled' : ''}>${
            danger ? `Send (loses ${names[idleBoat]})` : 'Transmit →'
          }</button>
          ${
            danger && s.fuse
              ? `<button type="button" class="btn-jam" data-action="jam" data-focus-id="jam">⚡ Jam</button>`
              : ''
          }
          <button type="button" data-action="hint" data-focus-id="hint">Hint</button>
        </div>
      </div>
      <div class="status-banner ${bannerClass}">${bannerText}</div>
      <div id="help"></div>
    `;
  }

  $('game').innerHTML = panel;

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

  if (prevFocusId) {
    const nextFocus = $('game').querySelector(`[data-focus-id="${prevFocusId}"]`);
    if (nextFocus && !nextFocus.disabled) nextFocus.focus();
  }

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
            ? `${base} · LOST fake ${fakeDesc}`
            : `${base} · <span class="struck">fake ${fakeDesc}</span> JAMMED`;
        }
        return n.i === 7 ? `${base} · Noor docked!` : base;
      })
      .join('<br>') || 'No transmissions yet.';
}

// Top bar & modal wiring
$('mute').onclick = () => {
  const on = audio.toggle();
  $('mute').textContent = on ? '🔊' : '🔇';
};
$('reset').onclick = fresh;
$('stage').onchange = fresh;
$('daily').onclick = loadDaily;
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

const modal = $('rules-modal');
$('rules-btn').onclick = () => modal.showModal();
$('close-modal').onclick = () => modal.close();
modal.addEventListener('click', (e) => {
  if (e.target === modal) modal.close();
});

$('vol-voice').oninput = (e) => audio.setVoiceVolume(e.target.value);
$('vol-fake').oninput = (e) => audio.setFakeVolume(e.target.value);
$('motion-toggle').onchange = (e) => {
  scene3d.setReducedMotion(e.target.checked);
  scope.setReducedMotion(e.target.checked);
};

// Keyboard shortcuts
window.addEventListener('keydown', (e) => {
  if (modal.open) return;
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
