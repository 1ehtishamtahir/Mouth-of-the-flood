// Lightweight runtime FPS, input latency, and Playtest.csv row telemetry (active on ?qa=1).

export function createTelemetry({ mode, qaEnabled }) {
  let frames = 0;
  let lastFpsSample = performance.now();
  let currentFps = 0;
  let lastInputMs = 0;
  let maxInputMs = 0;
  let sessionStart = performance.now();
  let firstChoiceSec = null;
  let rewinds = 0;
  let hints = 0;
  let chartsStarted = 0;
  let hudEl = null;

  if (qaEnabled && typeof document !== 'undefined') {
    hudEl = document.createElement('div');
    hudEl.className = 'qa-hud';
    hudEl.setAttribute('aria-live', 'off');
    document.body.appendChild(hudEl);

    const tick = (now) => {
      frames++;
      if (now - lastFpsSample >= 500) {
        currentFps = Math.round((frames * 1000) / (now - lastFpsSample));
        frames = 0;
        lastFpsSample = now;
        renderHud();
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  function renderHud() {
    if (!hudEl) return;
    hudEl.textContent = `QA · ${currentFps} fps · input ${lastInputMs.toFixed(1)}ms (max ${maxInputMs.toFixed(1)}ms) · mode=${mode}`;
  }

  function measureInput(fn) {
    const t0 = performance.now();
    const res = fn();
    lastInputMs = performance.now() - t0;
    if (lastInputMs > maxInputMs) maxInputMs = lastInputMs;
    renderHud();
    return res;
  }

  function recordChartStart() {
    chartsStarted++;
    sessionStart = performance.now();
    firstChoiceSec = null;
    rewinds = 0;
    hints = 0;
  }

  function recordFirstChoice() {
    if (firstChoiceSec === null) {
      firstChoiceSec = Number(((performance.now() - sessionStart) / 1000).toFixed(1));
    }
  }

  function recordRewind() {
    rewinds++;
  }

  function recordHint() {
    hints++;
  }

  /**
   * Formats a 16-column CSV row matching data/Playtest.csv schema.
   */
  function exportCsvRow({ anonId = 'P01', chart, soundEnabled, won }) {
    const elapsedMin = (performance.now() - sessionStart) / 60000;
    const finishedIn5 = won && elapsedMin <= 5 ? 'Yes' : 'No';
    const voluntaryNext = chartsStarted > 1 ? 'Yes' : 'No';
    const cols = [
      anonId,
      mode,
      chart,
      soundEnabled ? 'Yes' : 'No',
      firstChoiceSec ?? '',
      '', // Identified both sources by turn 3 (observer-recorded)
      finishedIn5,
      rewinds,
      hints,
      voluntaryNext,
      '', // Enjoyment 1-5
      '', // Clarity 1-5
      '', // Fairness 1-5
      '', // Surprise 1-5
      '', // What felt unfair
      '', // Memorable moment
    ];
    return cols.join(',');
  }

  return {
    measureInput,
    recordChartStart,
    recordFirstChoice,
    recordRewind,
    recordHint,
    exportCsvRow,
    getStats: () => ({ currentFps, lastInputMs, maxInputMs, firstChoiceSec, rewinds, hints, chartsStarted }),
  };
}
