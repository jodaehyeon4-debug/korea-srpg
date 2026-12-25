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

/* ── 배경 음악: 파일 없이 그 자리에서 합성 (이 게임을 위해 새로 지은 가락, 레 계면조 다섯 음) ── */
(function (G) {
  const S = G.SFX; let c = null, out = null, wet = null, want = null, cur = null, timer = null, step = 0, nextT = 0, level = 'on', armed = false;
  const VOL = { on: 0.5, low: 0.2, off: 0 };
  const SC = [0, 3, 5, 7, 10], hz = n => { const o = Math.floor(n / 5), k = ((n % 5) + 5) % 5; return 146.83 * Math.pow(2, o + SC[k] / 12); }; // 0 = 레, 다섯 음 계단
  const _ = null;
  /* 가락: 한 칸 = 한 박의 1/3(자진모리 느낌) 또는 1/2. 숫자는 음계 계단, null 은 쉼 */
  const T = {
    title: { bpm: 60, div: 2, bars: 16, lead: [5, _, _, 7, 8, _, 7, _, 5, _, _, _, 4, 5, _, _, 7, _, _, 8, 10, _, 8, 7, 8, _, _, _, _, _, _, _], pluck: [0, 5, 7, 5, -2, 3, 5, 3, 0, 5, 7, 8, 2, 4, 7, 4], bass: [-5, _, _, _, -7, _, _, _, -5, _, _, _, -3, _, _, _], drum: [1, _, _, _, _, _, _, _, 2, _, _, _, _, _, _, _], v: { lead: .5, pluck: .4 } },
    story: { bpm: 72, div: 2, lead: [_, _, _, _, 5, _, 4, 3, 4, _, _, _, _, _, _, _, _, _, _, _, 7, _, 5, 4, 5, _, _, _, _, _, _, _], pluck: [0, _, 5, 3, 4, _, 5, _, -1, _, 4, 2, 3, _, 5, _, -2, _, 3, 5, 7, _, 5, _, 0, _, 4, 5, 3, _, _, _], bass: [-5, _, _, _, _, _, _, _, -6, _, _, _, _, _, _, _, -7, _, _, _, _, _, _, _, -5, _, _, _, _, _, _, _], drum: [_], v: { lead: .26, pluck: .42 } },
    sad: { bpm: 52, div: 2, lead: [5, _, _, 4, 3, _, _, _, 2, 3, _, 5, 4, _, _, _, 7, _, _, 5, 4, _, 3, _, 2, _, 0, _, _, _, _, _], pluck: [_, _, 0, _, _, _, 3, _, _, _, -2, _, _, _, 2, _], bass: [-5, _, _, _, _, _, _, _, -7, _, _, _, _, _, _, _], drum: [_], v: { lead: .42, pluck: .25 } },
    battle: { bpm: 112, div: 3, lead: [5, _, _, 7, _, 8, 10, _, 8, 7, _, _, 8, _, 7, 5, _, 4, 5, _, _, _, _, _, 5, _, _, 7, _, 8, 10, _, 12, 10, _, _, 8, _, 10, 8, _, 7, 5, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _], pluck: [0, _, 0, 3, _, 2, 0, _, 0, 4, _, 3, 0, _, 0, 5, _, 4, 3, _, 2, 0, _, _], bass: [-5, _, _, -5, _, _, -5, _, -5, -3, _, _, -7, _, _, -7, _, _, -6, _, -6, -5, _, _], drum: [1, _, 3, 2, _, 3, 1, _, 1, 2, _, 3], v: { lead: .3, pluck: .4 } },
    land: { bpm: 96, div: 3, lead: [0, _, _, 3, _, _, 5, _, 4, 3, _, _, 5, _, _, 7, _, 5, 4, _, 3, 5, _, _, 8, _, _, 7, _, 5, 7, _, _, 5, _, _, 4, _, 3, 2, _, 3, 0, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _], pluck: [-5, _, _, 0, _, 0, -5, _, _, 2, _, 0, -7, _, _, -2, _, -2, -6, _, _, -1, _, 0], bass: [-10, _, _, _, _, _, -10, _, -10, _, _, _, -12, _, _, _, _, _, -11, _, -11, _, _, _], drum: [1, _, _, 1, _, 3, 2, _, 1, 1, _, 2], v: { lead: .3, pluck: .4 } },
    tense: { bpm: 84, div: 3, lead: [5, _, _, _, _, _, 4, _, _, 3, _, _, 2, _, _, _, _, _, _, _, _, _, _, _, 7, _, _, _, _, 5, 4, _, _, _, _, _, 3, _, _, 2, _, _, 0, _, _, _, _, _], pluck: [-5, _, -5, _, _, _, -5, _, -4, _, _, _, -5, _, -5, _, _, _, -7, _, -6, _, _, _], bass: [-10, _, _, _, _, _, _, _, _, _, _, _], drum: [1, _, 1, _, _, _, _, _, 3, _, _, _], v: { lead: .24, pluck: .35 } },
  };
  function init() {
    c = new (G.AudioContext || G.webkitAudioContext)(); out = c.createGain(); out.gain.value = 0;
    const comp = c.createDynamicsCompressor(); out.connect(comp).connect(c.destination);
    // 짧은 울림(빈 방 소리)
    const n = c.sampleRate * 1.8, b = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
    const cv = c.createConvolver(); cv.buffer = b; wet = c.createGain(); wet.gain.value = .35; wet.connect(cv).connect(out);
  }
  const send = g => { g.connect(out); g.connect(wet); };
  function pluck(t, f, v, len) { // 가야금처럼 뜯는 소리
    const o = c.createOscillator(), o2 = c.createOscillator(), l = c.createBiquadFilter(), g = c.createGain(), d = len || 1.1; o.type = 'triangle'; o2.type = 'sawtooth'; o2.detune.value = 4;
    o.frequency.setValueAtTime(f * 1.012, t); o.frequency.exponentialRampToValueAtTime(f, t + .07); o2.frequency.value = f; const g2 = c.createGain(); g2.gain.value = .22;
    l.type = 'lowpass'; l.frequency.setValueAtTime(Math.min(5200, f * 9), t); l.frequency.exponentialRampToValueAtTime(Math.max(220, f * 1.6), t + d * .5);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * .32, t + .006); g.gain.exponentialRampToValueAtTime(.0004, t + d); o.connect(l); o2.connect(g2).connect(l); l.connect(g); send(g); o.start(t); o2.start(t); o.stop(t + d); o2.stop(t + d);
  }
  function wind(t, f, v, len) { // 대금처럼 떠는 소리
    const o = c.createOscillator(), h = c.createOscillator(), g = c.createGain(), hg = c.createGain(), vb = c.createOscillator(), vg = c.createGain(); o.type = 'sine'; h.type = 'triangle'; hg.gain.value = .3; o.frequency.setValueAtTime(f * .965, t); o.frequency.exponentialRampToValueAtTime(f, t + .1); h.frequency.value = f * 2; h.detune.value = 3;
    vb.frequency.value = 5.2; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * .013, t + Math.min(len * .7, .8)); vb.connect(vg); vg.connect(o.frequency);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * .2, t + .09); g.gain.setValueAtTime(v * .2, t + Math.max(.1, len - .12)); g.gain.linearRampToValueAtTime(0, t + len + .12); o.connect(g); h.connect(hg).connect(g); send(g); for (const x of [o, h, vb]) { x.start(t); x.stop(t + len + .15); }
  }
  function drum(t, k) { // 1 큰북, 2 장구 채편, 3 가벼운 채
    const g = c.createGain(); if (k === 1) { const o = c.createOscillator(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(48, t + .16); g.gain.setValueAtTime(.5, t); g.gain.exponentialRampToValueAtTime(.001, t + .42); o.connect(g); send(g); o.start(t); o.stop(t + .45); return; }
    const n = c.sampleRate * .09 | 0, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 4); const s = c.createBufferSource(), f = c.createBiquadFilter(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = k === 2 ? 900 : 2300; f.Q.value = 1.3; g.gain.value = k === 2 ? .5 : .2; s.connect(f).connect(g); send(g); s.start(t);
  }
  function tick() {
    if (!cur || !c) return; const m = T[cur], dt = 60 / m.bpm / m.div;
    if (nextT < c.currentTime - .5) nextT = c.currentTime + .05;   // 화면이 가려졌다 돌아왔을 때 몰아치지 않게
    while (nextT < c.currentTime + .25) {
      const at = a => a[step % a.length]; let n;
      if ((n = at(m.pluck)) != null) pluck(nextT, hz(n), m.v.pluck);
      if ((n = at(m.bass)) != null) pluck(nextT, hz(n), .8, 2);
      if ((n = at(m.drum))) drum(nextT, n);
      if ((n = at(m.lead)) != null && (Math.floor(step / m.lead.length) % 3 !== 2)) { let len = 1; while (len < 8 && m.lead[(step + len) % m.lead.length] == null) len++; wind(nextT, hz(n), m.v.lead, len * dt * .96); }
      step++; nextT += dt;
    }
  }
  const fade = (v, s) => { out.gain.cancelScheduledValues(c.currentTime); out.gain.setTargetAtTime(v, c.currentTime, s); };
  function apply() {
    if (!armed) return; const go = level === 'off' || document.hidden ? null : want; if (go && !c) { try { init(); } catch (e) { return; } } if (!c) return; if (c.state === 'suspended') c.resume();
    if (go === cur) { if (cur) fade(VOL[level], .2); return; }
    clearInterval(timer); timer = null; clearTimeout(apply.t);
    const begin = () => { cur = go; if (!go) return; step = 0; nextT = c.currentTime + .08; fade(VOL[level], .3); timer = setInterval(tick, 60); };
    if (cur) { fade(0, .18); cur = null; apply.t = setTimeout(begin, 620); } else begin();
  }
  S.music = n => { want = n; apply(); }; S.setMusic = v => { level = VOL[v] == null ? 'on' : v; apply(); };
  const arm = () => { armed = true; apply(); removeEventListener('pointerdown', arm, true); removeEventListener('keydown', arm, true); };   // 브라우저는 첫 누름 뒤에만 소리를 허락함
  addEventListener('pointerdown', arm, true); addEventListener('keydown', arm, true); document.addEventListener('visibilitychange', apply);
  S._music = () => ({ want, cur, level });
})(window);
