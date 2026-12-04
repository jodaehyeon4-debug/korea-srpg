/* 이순신전 — 소리: 장면별 배경 음악(교차 페이드) + 효과음(파일). 파일이 없으면 sound.js의 합성음으로 대신함. */
(function (G) {
  const A = {};
  const BGM = ['title', 'camp', 'battle', 'enemy', 'crisis', 'victory', 'defeat', 'diary', 'court'];
  const ONCE = { victory: true, defeat: true };
  const SFX = ['cannon', 'gun', 'arrow', 'splash', 'hit', 'ram', 'fire', 'sink', 'oars', 'drum', 'gong', 'heal', 'buff', 'crit', 'levelup', 'treasure', 'page', 'brush', 'miss', 'cheer'];
  const AMB = ['amb_sea', 'amb_rain'];
  let ctx = null, unlocked = false, cur = null, curName = null, volB = 0.55, volS = 0.8, muted = false;
  const buf = {};
  const synth = () => G.SFX;
  function ac() { return ctx || (ctx = new (G.AudioContext || G.webkitAudioContext)()); }
  /* 브라우저는 사람이 화면을 누른 뒤에야 소리를 냄 → 첫 입력 때 풀고, 기다리던 음악을 시작 */
  let pending = null;
  function unlock() {
    if (unlocked) return; unlocked = true;
    try { ac().resume(); } catch (e) { }
    if (pending) { const p = pending; pending = null; A.bgm(p); }
    if (ambWant) A.amb(ambWant);
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev => G.addEventListener(ev, unlock, { once: false, passive: true }));

  async function loadBuf(name) {
    if (buf[name] !== undefined) return buf[name];
    buf[name] = null;
    try {
      const r = await fetch(`assets/audio/sfx/${name}.mp3`); if (!r.ok) throw 0;
      buf[name] = await ac().decodeAudioData(await r.arrayBuffer());
    } catch (e) { buf[name] = null; }
    return buf[name];
  }
  A.preload = () => Promise.all(SFX.map(loadBuf));

  /* 효과음: 파일 → 없으면 합성음. o: {vol, rate} */
  const ALIAS = { board: 'crit', phase: 'drum', win: 'cheer', move: 'oars', select: null, cursor: null, cancel: null };
  const lastAt = {};
  A.sfx = function (name, o) {
    if (muted) return;
    o = o || {};
    let file = name in ALIAS ? ALIAS[name] : name;
    const now = performance.now();
    if (lastAt[name] && now - lastAt[name] < 40) return;   // 같은 소리 겹침 방지
    lastAt[name] = now;
    const b = file && buf[file];
    if (!b || !unlocked) { try { synth() && synth().play(name); } catch (e) { } return; }
    try {
      const c = ac(), s = c.createBufferSource(), gn = c.createGain();
      s.buffer = b; s.playbackRate.value = (o.rate || 1) * (0.96 + Math.random() * 0.08);
      gn.gain.value = volS * (o.vol ?? 1); s.connect(gn).connect(c.destination); s.start();
    } catch (e) { }
  };

  /* 배경 음악: <audio> 두 개로 1.2초 교차 페이드 */
  function fade(el, to, ms, done) {
    const from = el.volume, t0 = performance.now();
    (function step() {
      const k = Math.min(1, (performance.now() - t0) / ms); el.volume = Math.max(0, Math.min(1, from + (to - from) * k));
      if (k < 1) requestAnimationFrame(step); else done && done();
    })();
  }
  A.bgm = function (name) {
    if (!name || !BGM.includes(name)) return;
    if (!unlocked) { pending = name; return; }
    if (curName === name && cur && !cur.paused) return;
    const old = cur;
    const el = new Audio(`assets/audio/bgm/${name}.mp3`); el.loop = !ONCE[name]; el.volume = 0;
    el.play().then(() => fade(el, muted ? 0 : volB, 1200)).catch(() => { });
    cur = el; curName = name;
    if (old) fade(old, 0, 900, () => { old.pause(); old.src = ''; });
  };
  A.stopBgm = function () { if (cur) { const o = cur; fade(o, 0, 700, () => o.pause()); cur = null; curName = null; } };
  A.current = () => curName;

  /* 배경 소리(파도·비) */
  let amb = null, ambWant = null;
  A.amb = function (name) {
    ambWant = name;
    if (!unlocked) return;
    if (amb && amb.dataset.name === name) return;
    if (amb) { const o = amb; fade(o, 0, 800, () => o.pause()); amb = null; }
    if (!name || !AMB.includes(name)) return;
    const el = new Audio(`assets/audio/sfx/${name}.mp3`); el.loop = true; el.volume = 0; el.dataset.name = name;
    el.play().then(() => fade(el, muted ? 0 : volS * 0.35, 1500)).catch(() => { }); amb = el;
  };

  A.setMuted = function (v) {
    muted = !!v; try { synth() && synth().setMuted(muted); } catch (e) { }
    if (cur) cur.volume = muted ? 0 : volB; if (amb) amb.volume = muted ? 0 : volS * 0.35;
  };
  A.setVolume = function (b, s) { if (b != null) volB = b; if (s != null) volS = s; if (cur && !muted) cur.volume = volB; if (amb && !muted) amb.volume = volS * 0.35; };
  G.AUD = A;
})(window);
