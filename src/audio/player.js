// Serial-cancelled HTML5 Audio queue with 0.79x pitch-shift for spliced counterfeits.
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

  function stop() {
    serial++;
    if (playing) {
      playing.pause();
      playing = null;
    }
  }

  function say(ids) {
    stop();
    const tag = serial;
    if (!enabled) return;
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
