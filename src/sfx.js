export const SFX = (() => {
  let ac = null;
  function ctx() {
    if (!ac) ac = new AudioContext();
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function tone(freq, type, dur, vol, freqEnd) {
    try {
      const c = ctx();
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.connect(gain); gain.connect(c.destination);
      osc.type = type;
      osc.frequency.setValueAtTime(freq, c.currentTime);
      if (freqEnd) osc.frequency.exponentialRampToValueAtTime(freqEnd, c.currentTime + dur);
      gain.gain.setValueAtTime(vol, c.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
      osc.start(); osc.stop(c.currentTime + dur);
    } catch(_) {}
  }
  function noise(dur, vol, freq) {
    try {
      const c = ctx();
      const n = Math.ceil(c.sampleRate * dur);
      const buf = c.createBuffer(1, n, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const src = c.createBufferSource();
      src.buffer = buf;
      const filt = c.createBiquadFilter();
      filt.type = 'lowpass'; filt.frequency.value = freq;
      const gain = c.createGain();
      src.connect(filt); filt.connect(gain); gain.connect(c.destination);
      gain.gain.setValueAtTime(vol, c.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
      src.start(); src.stop(c.currentTime + dur);
    } catch(_) {}
  }
  return {
    jump()      { tone(220, 'square', 0.13, 0.12, 440); },
    wallJump()  { tone(180, 'square', 0.13, 0.12, 360); },
    land()      { noise(0.07, 0.25, 300); },
    hardLand()  { noise(0.28, 0.45, 120); tone(80, 'sine', 0.22, 0.35, 40); },
    netThrow()  { tone(500, 'sine',   0.18, 0.08, 180); },
    netAttach() { tone(320, 'square', 0.08, 0.18, 640); noise(0.06, 0.10, 600); },
    poleBoost() { tone(260, 'sine',   0.22, 0.18, 1040); },
    death()     { tone(300, 'sawtooth', 0.30, 0.20, 50); noise(0.15, 0.12, 400); },
    goal()      { [523,659,784,1047].forEach((f,i) => setTimeout(() => tone(f,'square',0.14,0.10), i*100)); },
    coin()      { tone(880, 'sine', 0.10, 0.12, 1320); },
    bigCoin()   { tone(660, 'sine', 0.18, 0.15, 1320); },
    crumble()   { noise(0.22, 0.40, 180); tone(110, 'sawtooth', 0.12, 0.18, 55); },
    hurt()      { tone(220, 'sawtooth', 0.20, 0.12, 180); noise(0.08, 0.06, 150); },
    shopEnter() {
      tone(190, 'sawtooth', 0.42, 0.09, 52);
      noise(0.38, 0.13, 210);
      setTimeout(() => {
        noise(0.16, 0.30, 120);
        tone(72, 'sine', 0.18, 0.20, 42);
      }, 330);
    },
    shopExit() {
      tone(95, 'sawtooth', 0.22, 0.08, 175);
      noise(0.20, 0.11, 190);
      setTimeout(() => {
        noise(0.20, 0.34, 105);
        tone(62, 'sine', 0.22, 0.26, 36);
      }, 165);
    },
    caveEnter() {
      noise(0.32, 0.28, 280);
      tone(85, 'sine', 0.20, 0.30, 48);
    },
    caveExit() {
      noise(0.22, 0.20, 220);
      tone(110, 'sine', 0.14, 0.24, 55);
    },
  };
})();
