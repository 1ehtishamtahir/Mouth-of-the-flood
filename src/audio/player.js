// Serial-cancelled HTML5 Audio queue with 0.79x pitch-shift for spliced counterfeits
// plus lightweight procedural Web Audio radio squelch & jammer static FX.
const CLIPS = [
  new URL('./clips/0.wav', import.meta.url).href,
  new URL('./clips/1.wav', import.meta.url).href,
  new URL('./clips/2.wav', import.meta.url).href,
  new URL('./clips/3.wav', import.meta.url).href,
  new URL('./clips/4.wav', import.meta.url).href,
  new URL('./clips/5.wav', import.meta.url).href,
  new URL('./clips/6.wav', import.meta.url).href,
  new URL('./clips/7.wav', import.meta.url).href,
  new URL('./clips/8.wav', import.meta.url).href,
];

export function createAudioPlayer() {
  let enabled = true;
  let playing = null;
  let serial = 0;
  let voiceVol = 0.95;
  let fakeVol = 0.95;
  let audioCtx = null;

  function ensureCtx() {
    if (!audioCtx && typeof window !== 'undefined') {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  /**
   * Procedural bandpass-filtered noise burst for radio squelch or jammer cut.
   */
  function playRadioBurst(type = 'squelch') {
    if (!enabled) return;
    const ctx = ensureCtx();
    if (!ctx) return;
    try {
      const duration = type === 'jam' ? 0.28 : 0.09;
      const sampleRate = ctx.sampleRate;
      const buffer = ctx.createBuffer(1, Math.floor(sampleRate * duration), sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        const env = 1 - i / data.length;
        data[i] = (Math.random() * 2 - 1) * env;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = type === 'jam' ? 920 : 1850;
      filter.Q.value = type === 'jam' ? 1.8 : 3.2;

      const gain = ctx.createGain();
      gain.gain.value = (type === 'jam' ? 0.24 : 0.08) * fakeVol;

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start();
    } catch {
      // Never block gameplay if Web Audio is unavailable
    }
  }

  function stop() {
    serial++;
    if (playing) {
      playing.pause();
      playing = null;
    }
  }

  function say(ids, options = {}) {
    stop();
    const tag = serial;
    if (!enabled) return;
    if (options.jamBurst) {
      playRadioBurst('jam');
    } else if (ids.length) {
      playRadioBurst('squelch');
    }
    const queue = [...ids];

    function next() {
      if (!queue.length || tag !== serial) return;
      const k = queue.shift();
      const isFake = k >= 10;
      const audio = new Audio(CLIPS[k % 10]);
      audio.volume = isFake ? fakeVol : voiceVol;
      if (isFake) {
        audio.preservesPitch = false;
        audio.playbackRate = 0.79;
      }
      playing = audio;
      audio.onended = next;
      audio.onerror = next;
      audio.play().catch(() => {});
    }

    next();
  }

  return {
    say,
    stop,
    playRadioBurst,
    isEnabled: () => enabled,
    toggle() {
      stop();
      enabled = !enabled;
      return enabled;
    },
    setVoiceVolume(v) {
      voiceVol = Math.max(0, Math.min(1, Number(v)));
    },
    setFakeVolume(v) {
      fakeVol = Math.max(0, Math.min(1, Number(v)));
    },
  };
}
