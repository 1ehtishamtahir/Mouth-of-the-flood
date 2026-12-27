// Live Station 08 radio-frequency oscilloscope canvas reactive to voice, counterfeit & jam states.

export function createOscilloscope(canvas) {
  if (!canvas) {
    return { setMode() {}, pulse() {}, setReducedMotion() {} };
  }
  const ctx = canvas.getContext('2d');
  let mode = 'idle'; // 'idle' | 'voice' | 'fake' | 'jam'
  let energy = 0.2;
  let reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false;
  let phase = 0;

  function draw() {
    requestAnimationFrame(draw);
    const w = canvas.width;
    const h = canvas.height;
    const mid = h / 2;

    ctx.fillStyle = '#04191b';
    ctx.fillRect(0, 0, w, h);

    // Subtle center reticle line
    ctx.strokeStyle = 'rgba(134, 213, 191, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, mid);
    ctx.lineTo(w, mid);
    ctx.stroke();

    const color =
      mode === 'fake' ? '#ff9878' : mode === 'voice' ? '#ffae54' : mode === 'jam' ? '#ffd59e' : '#86d5bf';

    ctx.strokeStyle = color;
    ctx.lineWidth = mode === 'fake' ? 2.2 : 1.8;
    ctx.beginPath();

    const amp = (reducedMotion ? 0.25 : energy) * (h * 0.36);
    for (let x = 0; x < w; x += 2) {
      const u = x / w;
      const env = Math.sin(u * Math.PI);
      let y;
      if (mode === 'jam') {
        y = mid + (Math.random() * 2 - 1) * amp * 1.15 * env;
      } else if (mode === 'fake') {
        y =
          mid +
          (Math.sin(u * 26 + phase * 0.79) * 0.65 + Math.sin(u * 61 - phase * 1.9) * 0.35) *
            amp *
            env;
      } else {
        y =
          mid +
          (Math.sin(u * 18 + phase) * 0.72 + Math.cos(u * 33 + phase * 1.4) * 0.28) *
            amp *
            env;
      }
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    if (!reducedMotion) {
      phase += mode === 'fake' ? 0.14 : 0.09;
      const targetEnergy = mode === 'idle' ? 0.18 : mode === 'fake' ? 0.92 : 0.65;
      energy += (targetEnergy - energy) * 0.08;
    }
  }

  requestAnimationFrame(draw);

  return {
    setMode(nextMode) {
      mode = nextMode;
    },
    pulse(burstMode = 'voice') {
      mode = burstMode;
      energy = 1.0;
    },
    setReducedMotion(flag) {
      reducedMotion = Boolean(flag);
    },
  };
}
