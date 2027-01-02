/* 소리: 효과음(assets/snd/sfx.js 에 글로 담은 묶음 → Web Audio), 배경 음악과 둘레 소리(mp3 → audio 요소).
   모두 이 게임을 위해 수식으로 새로 만든 소리 (만드는 법: tools/v2/snd.py, music.py, sfx.py) */
(function (G) {
  const VAR = { cannon: 3, gun: 3, hit: 3, blade: 3, splash: 2 }, ALIAS = { board: 'blade', win: null }, GAIN = { cannon: .9, hit: .8, gun: .6, blade: .7, splash: .6, cursor: .8 };
  let c = null, bus = null, armed = false; const buf = {}, vol = { sfx: .8, music: .6, amb: .6 }, last = {};
  function init() {
    if (c) return c; c = new (G.AudioContext || G.webkitAudioContext)(); const k = c.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 5; k.attack.value = .003; k.release.value = .18; bus = c.createGain(); bus.gain.value = vol.sfx; bus.connect(k).connect(c.destination); return c;
  }
  const bytes = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
  function get(n) { if (buf[n]) return buf[n]; const p = G.SFXPACK && G.SFXPACK[n]; if (!p) return null; return buf[n] = new Promise(r => c.decodeAudioData(bytes(p), b => { buf[n].b = b; r(b); }, () => r(null))); }
  /* name, 높낮이 흔들기(-.3~.3), 좌우(-1~1) */
  function play(name, det, pan) {
    if (!armed || vol.sfx <= 0 || document.hidden) return; let n = name in ALIAS ? ALIAS[name] : name; if (!n) return;
    try {
      init(); const now = performance.now(); if (now - (last[n] || 0) < 24) return; last[n] = now; if (VAR[n]) n += Math.random() * VAR[n] | 0; const p = get(n); if (!p) return;
      const go = b => { if (!b) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = 1 + (det || 0) + (VAR[name] || name === 'board' ? (Math.random() - .5) * .12 : 0); g.gain.value = GAIN[name] || 1; s.connect(g); if (pan && c.createStereoPanner) { const q = c.createStereoPanner(); q.pan.value = Math.max(-.7, Math.min(.7, pan)); g.connect(q).connect(bus); } else g.connect(bus); s.start(); };
      p.b ? go(p.b) : p.then(go);
    } catch (e) { }
  }
  /* 배경 음악·둘레 소리: 앞 곡을 줄이면서 다음 곡을 키움 */
  const MG = { title: .9, story: .62, sad: .8, tense: .8, battle: .74, land: .74, boss: .78, ending: .9, win: .9, lose: .9 };
  function channel(kind, gain) {
    let want = null, cur = null; const old = new Set(); let tm = null;
    const top = n => vol[kind] * (gain[n] || .8);
    function tick() {
      let busy = false; for (const a of [...old]) { a.volume = Math.max(0, a.volume - .035); if (a.volume <= .002) { a.pause(); a.removeAttribute('src'); a.load(); old.delete(a); } else busy = true; }
      if (cur) { const t = document.hidden ? 0 : top(cur.n), d = t - cur.a.volume; if (Math.abs(d) > .004) { cur.a.volume = Math.max(0, Math.min(1, cur.a.volume + Math.sign(d) * Math.min(Math.abs(d), document.hidden ? 1 : .02))); busy = true; } if (document.hidden && !cur.a.paused) cur.a.pause(); else if (!document.hidden && cur.a.paused && !cur.a.ended && vol[kind] > 0) cur.a.play().catch(() => { }); }
      if (!busy) { clearInterval(tm); tm = null; }
    }
    const run = () => { if (!tm) tm = setInterval(tick, 40); };
    function apply() {
      if (!armed) return; const go = vol[kind] > 0 ? want : null; if ((cur && cur.n) === go) return run(); if (cur) { old.add(cur.a); cur = null; }
      if (go) { const a = new Audio(`assets/snd/${go}.mp3`), once = go === 'win' || go === 'lose'; a.loop = !once; a.volume = once ? top(go) : 0; a.play().catch(() => { }); cur = { n: go, a }; } run();
    }
    document.addEventListener('visibilitychange', run); return { set(n) { want = n; apply(); }, apply, run, get s() { return { want, cur: cur && cur.n, v: cur && cur.a.volume }; } };
  }
  const mus = channel('music', MG), amb = channel('amb', { a_sea: .8, a_night: .7, a_wind: .6, a_fire: .9, a_rain: .6, a_field: .7 });
  const arm = () => { if (armed) return; armed = true; try { init(); if (c.state === 'suspended') c.resume(); for (const n of ['cursor', 'select', 'page']) get(n); } catch (e) { } mus.apply(); amb.apply(); };   // 브라우저는 첫 누름 뒤에만 소리를 허락함
  for (const k of ['pointerdown', 'keydown', 'gamepadconnected']) addEventListener(k, arm, true);
  G.SFX = { play, arm, music: n => mus.set(n), ambient: n => amb.set(n), setVol(k, v) { vol[k] = Math.max(0, Math.min(1, v)); if (k === 'sfx') { if (bus) bus.gain.value = vol.sfx; } else (k === 'music' ? mus : amb).apply(); }, _s: () => ({ music: mus.s, amb: amb.s, armed, vol }) };
})(window);
