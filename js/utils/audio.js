(function (root) {
  const ET = (root.ExpressoTriagem = root.ExpressoTriagem || {});

  let ctx = null;
  let enabled = true;

  function ensureContext() {
    if (!enabled) return null;
    if (!ctx && (window.AudioContext || window.webkitAudioContext)) {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    }
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function beep(freq, duration, type, gainVal, delay) {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime + (delay || 0);
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(gainVal || 0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  ET.audio = {
    setEnabled(val) {
      enabled = Boolean(val);
    },
    isEnabled() {
      return enabled;
    },
    pop() {
      beep(520, 0.07, "triangle", 0.05);
    },
    step() {
      beep(380, 0.05, "sine", 0.035);
    },
    ok() {
      beep(660, 0.09, "triangle", 0.06);
      beep(880, 0.11, "triangle", 0.05, 0.07);
    },
    err() {
      beep(210, 0.14, "sawtooth", 0.05);
      beep(165, 0.16, "sawtooth", 0.045, 0.09);
    },
    win() {
      beep(523.25, 0.12, "triangle", 0.06, 0);
      beep(659.25, 0.12, "triangle", 0.06, 0.1);
      beep(783.99, 0.16, "triangle", 0.06, 0.2);
      beep(1046.5, 0.28, "triangle", 0.07, 0.32);
    }
  };
})(window);
