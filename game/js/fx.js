/* 이순신전 — 전투 연출 (배 스프라이트·효과·포탄·흔들림·숫자). 화면에만 관여하고 규칙은 건드리지 않음. */
(function (G) {
  const X = {};
  const IMG = {};
  const load = (k, src) => new Promise(r => { const i = new Image(); i.onload = () => { IMG[k] = i; r(i); }; i.onerror = () => r(null); i.src = src; });
  X.IMG = IMG;

  /* ── 그림 목록 ── */
  const SHIPS = { panok: ['blue', 'green'], turtle: ['blue', 'green'], scout: ['blue', 'green'], jp_big: ['red'], jp_mid: ['red'], jp_small: ['red'] };
  // 효과 시트: [가로 한 칸 폭, 프레임 수]
  const FX = { muzzle: [32, 4], smoke: [32, 6], splash: [32, 6], boom: [48, 7], fire: [32, 4], heal: [32, 6], fog: [40, 4], cursor: [48, 2], bubbles: [32, 5], firearrow: [20, 3] };
  X.loadAll = function () {
    const jobs = [];
    for (const [f, ts] of Object.entries(SHIPS)) for (const t of ts) jobs.push(load(`ship_${f}_${t}`, `assets/units/ship_${f}_${t}.png`));
    for (const k of Object.keys(FX)) jobs.push(load('fx_' + k, `assets/fx/${k}.png`));
    for (const k of ['ball', 'arrow', 'tile_move', 'tile_atk', 'tile_danger', 'tile_sel']) jobs.push(load('fx_' + k, `assets/fx/${k}.png`));
    for (const k of ['num_dmg', 'num_crit', 'num_heal']) jobs.push(load(k, `assets/ui/${k}.png`));
    return Promise.all(jobs);
  };

  /* ── 배 ── */
  const TEAM = { player: 'blue', ally: 'green', enemy: 'red' };
  const DIRS = ['e', 'n', 'w', 's'];          // 시트의 줄 순서
  X.dirOf = (dx, dy) => Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 'e' : 'w') : (dy >= 0 ? 's' : 'n');
  X.shipSheet = u => {
    const ts = SHIPS[u.family] || SHIPS.panok; const t = ts.includes(TEAM[u.side]) ? TEAM[u.side] : ts[0];
    return IMG[`ship_${u.family}_${t}`];
  };
  /* 회색(행동 끝)·흰색(맞았을 때 번쩍) 시트를 한 번만 만들어 둠 — 매 프레임 필터를 쓰면 웨일북에서 느려짐 */
  const VAR = new Map();
  function variant(im, kind) {
    const key = im.src + '|' + kind; if (VAR.has(key)) return VAR.get(key);
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
    const x = c.getContext('2d'); x.drawImage(im, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height), p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      if (kind === 'gray') { const v = (p[i] * .3 + p[i + 1] * .55 + p[i + 2] * .15) * .8; p[i] = v; p[i + 1] = v; p[i + 2] = v * 1.04; }
      else { p[i] = 255; p[i + 1] = 250; p[i + 2] = 235; }
    }
    x.putImageData(d, 0, 0); VAR.set(key, c); return c;
  }
  /* 배 한 척 그리기. st: { frame, gray, flash(0~1), sink(0~1), alpha, bob } */
  X.drawShip = function (g, u, px, py, st) {
    const sh = X.shipSheet(u); if (!sh) return false;
    const row = DIRS.indexOf(u.dir || (u.side === 'enemy' ? 's' : 'n'));
    const f = st.frame & 3; const S = 64;
    const cx = px + 24, cy = py + 24 + (st.bob || 0);
    g.save();
    g.globalAlpha = st.alpha ?? 1;
    // 물 그림자·물결 (배 밑)
    g.fillStyle = 'rgba(5,20,40,.35)'; g.beginPath(); g.ellipse(cx, cy + 10, 21, 8, 0, 0, 7); g.fill();
    if (st.moving) { g.strokeStyle = 'rgba(230,245,255,.55)'; g.lineWidth = 1.5; for (let k = 0; k < 2; k++) { g.beginPath(); g.ellipse(cx, cy + 10, 16 + k * 6, 5 + k * 2, 0, 0.2, Math.PI - 0.2); g.stroke(); } }
    if (st.sink) { // 기울며 가라앉음: 아래부터 잘라 냄
      g.translate(cx, cy); g.rotate((u.side === 'enemy' ? -1 : 1) * st.sink * 0.35); g.translate(-cx, -cy);
      g.beginPath(); g.rect(cx - 40, cy - 40, 80, 40 + 18 * (1 - st.sink)); g.clip();
      g.translate(0, st.sink * 14); g.globalAlpha *= 1 - st.sink * 0.6;
    }
    g.imageSmoothingEnabled = false;
    const dx = Math.round(cx - S / 2), dy = Math.round(cy - S / 2 - 6);
    g.drawImage(st.gray ? variant(sh, 'gray') : sh, f * S, row * S, S, S, dx, dy, S, S);
    if (st.flash) { g.globalAlpha *= Math.min(1, st.flash); g.drawImage(variant(sh, 'white'), f * S, row * S, S, S, dx, dy, S, S); }
    g.restore();
    return true;
  };

  /* ── 효과 입자 ── */
  const parts = [];
  X.spawn = function (kind, x, y, o) {
    o = o || {}; const [w, n] = FX[kind];
    const p = { kind, x, y, t0: performance.now() + (o.delay || 0), fps: o.fps || 14, loop: !!o.loop, dur: o.dur || (n / (o.fps || 14)) * 1000, scale: o.scale || 1, w, n, flip: !!o.flip, vy: o.vy || 0, until: o.until || 0 };
    parts.push(p); return p;
  };
  X.kill = p => { const i = parts.indexOf(p); if (i >= 0) parts.splice(i, 1); };
  X.drawParts = function (g, now, layer) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; if (now < p.t0) continue;
      const el = now - p.t0;
      if (!p.loop && el > p.dur) { parts.splice(i, 1); continue; }
      if (p.loop && p.until && now > p.until) { parts.splice(i, 1); continue; }
      const im = IMG['fx_' + p.kind]; if (!im) continue;
      const fr = p.loop ? Math.floor(el / 1000 * p.fps) % p.n : Math.min(p.n - 1, Math.floor(el / p.dur * p.n));
      const h = im.height, w = p.w, s = p.scale;
      g.save(); g.imageSmoothingEnabled = false;
      if (p.flip) { g.translate(p.x, 0); g.scale(-1, 1); g.translate(-p.x, 0); }
      g.drawImage(im, fr * w, 0, w, h, Math.round(p.x - w * s / 2), Math.round(p.y - h * s / 2 + p.vy * el / 1000), w * s, h * s);
      g.restore();
    }
  };
  X.clearParts = () => { parts.length = 0; };

  /* ── 포탄·화살 ── */
  const shots = [];
  X.shoot = function (kind, from, to, dur, arc) {
    return new Promise(res => shots.push({ kind, from, to, t0: performance.now(), dur, arc: arc ?? 30, res }));
  };
  X.drawShots = function (g, now) {
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i]; const k = (now - s.t0) / s.dur;
      if (k >= 1) { shots.splice(i, 1); s.res(); continue; }
      const x = s.from.x + (s.to.x - s.from.x) * k, y = s.from.y + (s.to.y - s.from.y) * k - Math.sin(k * Math.PI) * s.arc;
      g.save(); g.imageSmoothingEnabled = false;
      if (s.kind === 'ball') {
        g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(s.from.x + (s.to.x - s.from.x) * k, s.from.y + (s.to.y - s.from.y) * k + 6, 3, 1.5, 0, 0, 7); g.fill();
        const im = IMG.fx_ball; if (im) g.drawImage(im, Math.round(x - 4), Math.round(y - 4));
      } else {
        const ang = Math.atan2((s.to.y - s.from.y) - Math.cos(k * Math.PI) * s.arc * Math.PI * 0, s.to.x - s.from.x) - Math.cos(k * Math.PI) * (s.arc / 60);
        g.translate(x, y); g.rotate(ang);
        const im = s.kind === 'fire' ? IMG.fx_firearrow : IMG.fx_arrow;
        if (im) { const fw = s.kind === 'fire' ? 20 : 16; const fr = s.kind === 'fire' ? Math.floor(now / 70) % 3 : 0; g.drawImage(im, fr * fw, 0, fw, im.height, -fw / 2, -im.height / 2, fw, im.height); }
      }
      g.restore();
    }
  };
  X.busyShots = () => shots.length > 0;

  /* ── 화면 흔들림 ── */
  let shake = null;
  X.shake = (mag, dur) => { shake = { mag, dur, t0: performance.now() }; };
  X.shakeOffset = now => {
    if (!shake) return [0, 0];
    const k = (now - shake.t0) / shake.dur; if (k >= 1) { shake = null; return [0, 0]; }
    const m = shake.mag * (1 - k); return [Math.round((Math.random() * 2 - 1) * m), Math.round((Math.random() * 2 - 1) * m)];
  };

  /* ── 비트맵 숫자 (피해·회복) ── */
  const nums = [];
  X.number = (text, x, y, kind) => nums.push({ text: String(text), x, y, kind: kind || 'dmg', t0: performance.now() });
  X.drawNumbers = function (g, now) {
    for (let i = nums.length - 1; i >= 0; i--) {
      const n = nums[i]; const el = now - n.t0; if (el > 1100) { nums.splice(i, 1); continue; }
      const im = IMG['num_' + n.kind]; if (!im) continue;
      const sc = n.kind === 'crit' ? 3 : 2; const cw = 7, ch = 9, chars = '0123456789-+';
      // 튀어 오르기: 처음 0.25초에 위로 튀고 내려앉음
      const b = el < 250 ? -Math.sin(el / 250 * Math.PI) * 12 : 0; const up = el > 700 ? (el - 700) / 400 * 10 : 0;
      const w = n.text.length * (cw - 1) * sc; let x = Math.round(n.x - w / 2);
      g.save(); g.imageSmoothingEnabled = false; g.globalAlpha = el > 800 ? 1 - (el - 800) / 300 : 1;
      for (const c of n.text) { const k = chars.indexOf(c); if (k >= 0) g.drawImage(im, k * cw, 0, cw, ch, x, Math.round(n.y + b - up), cw * sc, ch * sc); x += (cw - 1) * sc; }
      g.restore();
    }
  };

  /* ── 물결 반짝임: 바다 칸 위에 잔물결 빛 ── */
  let glints = null;
  X.initGlints = function (map, cell) {
    glints = [];
    let seed = 1;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
      const t = map.grid[y][x]; if (!'DSH'.includes(t)) continue;
      for (let k = 0; k < (t === 'D' ? 2 : 1); k++) glints.push({ x: x * cell + rnd() * cell, y: y * cell + rnd() * cell, p: rnd() * 6.28, sp: 0.6 + rnd() * 0.8, w: 3 + Math.floor(rnd() * 4) });
    }
  };
  X.drawGlints = function (g, now) {
    if (!glints) return;
    g.save();
    for (const s of glints) {
      const v = Math.sin(now / 1000 * s.sp + s.p); if (v < 0.55) continue;
      g.globalAlpha = (v - 0.55) * 1.6 * 0.55; g.fillStyle = '#e8f6ff';
      g.fillRect(Math.round(s.x + Math.sin(now / 2000 + s.p) * 3), Math.round(s.y), s.w, 1);
    }
    g.restore();
  };

  G.GFX = X;
})(window);
