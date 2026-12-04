/* 효과음: 파일 없이 Web Audio로 직접 합성 (저작권 걱정 없음) */
(function (G) {
  let ctx = null, muted = false;
  const ac = () => (ctx = ctx || new (window.AudioContext || window.webkitAudioContext)());
  function noise(dur, freq, vol, decay) {
    const c = ac(), n = c.sampleRate * dur, buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay);
    const s = c.createBufferSource(); s.buffer = buf;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
    const g = c.createGain(); g.gain.value = vol; s.connect(f).connect(g).connect(c.destination); s.start();
  }
  function tone(freq, dur, type, vol, slide) {
    const c = ac(), o = c.createOscillator(), g = c.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(freq, c.currentTime);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, c.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.08, c.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + dur);
  }
  G.SFX = {
    toggle() { muted = !muted; return muted; },
    setMuted(v) { muted = !!v; },
    play(name) {
      if (muted) return; try {
        ({
          cursor: () => tone(880, 0.04, 'square', 0.03),
          select: () => { tone(660, 0.06, 'square', 0.05); setTimeout(() => tone(990, 0.08, 'square', 0.05), 50); },
          cancel: () => tone(330, 0.08, 'square', 0.05, 220),
          move: () => noise(0.25, 900, 0.12, 2),
          cannon: () => { noise(0.6, 420, 0.7, 3); tone(70, 0.4, 'sine', 0.4, 35); },
          ram: () => { noise(0.35, 1200, 0.5, 2); tone(140, 0.25, 'sawtooth', 0.15, 60); },
          arrow: () => { noise(0.12, 4000, 0.25, 1); tone(1400, 0.1, 'triangle', 0.05, 600); },
          board: () => { for (let i = 0; i < 4; i++) setTimeout(() => noise(0.08, 3000, 0.25, 1), i * 70); },
          gun: () => { noise(0.15, 2500, 0.45, 4); setTimeout(() => noise(0.12, 2500, 0.3, 4), 90); },
          miss: () => tone(500, 0.12, 'triangle', 0.06, 300),
          crit: () => { tone(1200, 0.08, 'square', 0.08); setTimeout(() => tone(1600, 0.15, 'square', 0.08), 80); },
          fire: () => noise(0.9, 1800, 0.35, 1.2),
          heal: () => [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.18, 'triangle', 0.06), i * 90)),
          buff: () => [392, 523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.2, 'square', 0.05), i * 80)),
          levelup: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'square', 0.06), i * 110)),
          sink: () => { noise(1.2, 300, 0.4, 1.5); tone(200, 1.0, 'sine', 0.15, 50); },
          phase: () => { tone(440, 0.15, 'sawtooth', 0.06); setTimeout(() => tone(587, 0.3, 'sawtooth', 0.06), 140); },
          win: () => [523, 659, 784, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.25, 'square', 0.06), i * 160)),
          treasure: () => [784, 988, 1175, 1568].forEach((f, i) => setTimeout(() => tone(f, 0.15, 'triangle', 0.07), i * 70)),
        })[name]?.();
      } catch (e) { }
    },
  };
})(window);
