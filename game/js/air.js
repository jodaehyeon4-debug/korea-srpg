/* 살아 있는 이야기 장면: 물결·바람(sea.js) 위에 연기·불씨·비·눈·꽃잎·낙엽·안개·갈매기를 얹고, 천천히 다가가며, 장면이 바뀔 때 겹쳐 넘김 */
(function (G) {
  /* 자리는 그림에 대한 비율. fire=불, smoke=굴뚝 연기, lamp=등불. kind=하늘에서 내리는 것 */
  const SC = {
    base: { look: '장면낮', gull: 3, mote: 8 }, base_night: { look: '장면밤', fog: .5, lamp: [[.38, .2], [.5, .2], [.62, .2]], bug: 14 },
    deck: { look: '장면낮', gull: 4 }, tongje: { look: '장면낮', gull: 4, smoke: [[.48, .16], [.27, .3], [.64, .17]] },
    byeokpa: { look: '장면밤', fog: .7, fire: [[.683, .255], [.458, .49], [.588, .38], [.333, .587], [.267, .7], [.458, .726], [.35, .37], [.24, .45], [.119, .78], [.646, .726]], small: 1 },
    camp_night: { look: '장면밤', fog: .4, fire: [[.354, .425], [.646, .425], [.344, .583], [.66, .583]], small: 1 },
    after: { look: '장면노을', fire: [[.19, .5], [.21, .68], [.72, .73], [.85, .64], [.83, .78], [.31, .8], [.59, .69], [.77, .49]], black: 1 },
    noryang_deck: { look: '장면노을', fire: [[.125, .27], [.281, .225], [.767, .85], [.896, .77]], black: 1 },
    flee: { look: '장면밤', fall: 'rain', lamp: [[.42, .43], [.573, .43], [.406, .597], [.598, .597]] },
    prison: { look: '장면겨울', fall: 'snow', fire: [[.652, .55]], small: 1 }, haengju: { look: '장면겨울', fall: 'flurry', gull: 0 },
    road: { look: '장면낮', fall: 'petal', smoke: [[.573, .32], [.667, .52], [.39, .5]] }, uiju: { look: '장면겨울', fall: 'leaf' },
    memorial: { look: '장면노을', gull: 4, smoke: [[.36, .29]], thin: 1 }, jp_camp: { look: '장면낮', gull: 2, mote: 10, dust: 1 }, court: { look: '장면낮', mote: 26, shaft: 1 },
  };
  const LK = { '장면낮': { tint: [1, 1, 1], sun: [1, .97, .84], glit: .4, cloud: .15, fog: 0, wind: 1 }, '장면밤': { tint: [1, 1, 1], sun: [.75, .86, 1], glit: .7, cloud: .10, fog: 0, wind: .7 }, '장면노을': { tint: [1, 1, 1], sun: [1, .78, .45], glit: 1, cloud: .08, fog: 0, wind: .8 }, '장면겨울': { tint: [1, 1, 1], sun: [1, 1, 1], glit: .4, cloud: .14, fog: 0, wind: 1.2 } };
  for (const k in LK) LK[k].foam = .2; if (G.SEA) Object.assign(SEA.LOOK, LK);
  const R = Math.random, BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; let cv, x, fade, fx, name = null, W = 960, H = 720, ps = [], last = 0, on = false, soft = false, still = null; const puff = {};
  /* 도트 연기 덩이: 점 무늬로 흐려지는 동그라미 */
  function blob(r, col) { const k = r + col; if (puff[k]) return puff[k]; const c = document.createElement('canvas'), n = Math.ceil(r); c.width = c.height = n * 2; const q = c.getContext('2d'); q.fillStyle = col; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const d = Math.hypot(i - n / 2 + .5, j - n / 2 + .5) / (n / 2); if (d < 1 && (1 - d) * 1.5 > (BY[(i & 3) + (j & 3) * 4] + .5) / 16) q.fillRect(i * 2, j * 2, 2, 2); } return puff[k] = c; }
  const add = o => { if (ps.length < 420) ps.push(Object.assign({ a: 0, vx: 0, vy: 0, s: 2 }, o)); };
  function set(n, img) {
    if (n === name) return; if (cv && on && name) { fade.width = cv.width; fade.height = cv.height; fx.drawImage(cv, 0, 0); fade.style.transition = 'none'; fade.style.opacity = 1; void fade.offsetWidth; fade.style.transition = 'opacity .9s ease'; fade.style.opacity = 0; }
    document.getElementById('scene').dataset.look = ((SC[n] || {}).fall === 'rain' ? '비' : ((SC[n] || {}).look || '').slice(2)); name = n; still = img || null; ps = []; if (G.SEA) SEA.load('ev_' + n); const c = SC[n] || {}; if (img) { W = img.width; H = img.height; }
    if (cv) { cv.width = W; cv.height = H; x.imageSmoothingEnabled = false; }
    const F = { rain: 170, snow: 110, flurry: 46, petal: 34, leaf: 30 }[c.fall] || 0; for (let i = 0; i < F; i++) add({ k: c.fall, x: R() * W, y: R() * H, z: R(), p: R() * 7, r: 1 + R() });
    for (let i = 0; i < (c.gull || 0); i++) add({ k: 'gull', x: R() * W, y: R() * H * .7, z: .6 + R() * .7, p: R() * 7, vx: (14 + R() * 12) * (R() < .5 ? -1 : 1) });
    for (let i = 0; i < (c.mote || 0); i++) add({ k: 'mote', x: R() * W, y: R() * H, z: R(), p: R() * 7 }); for (let i = 0; i < (c.bug || 0); i++) add({ k: 'bug', x: (R() < .5 ? R() * .2 : .6 + R() * .2) * W, y: (.15 + R() * .8) * H, p: R() * 7 });
    for (let i = 0; i < 90; i++) step(.1, i * .1);
  }
  function step(dt, t) {
    const c = SC[name] || {}, wind = 9 + 6 * Math.sin(t * .31) + 4 * Math.sin(t * .83);
    for (const [a, b] of c.fire || []) { const s = c.small ? .5 : 1; if (R() < dt * 11) add({ k: 'flame', x: a * W + (R() - .5) * 9 * s, y: b * H, vy: -(16 + R() * 16) * (.5 + s * .5), l: .45 + R() * .3, s: R() < .4 ? 4 : 2 }); if (R() < dt * 1.3) add({ k: 'spark', x: a * W, y: b * H - 6, vx: wind * .8 + (R() - .5) * 16, vy: -26 - R() * 26, l: 1 + R() * 1.2 }); if (!c.small && R() < dt * 2.6) add({ k: 'smoke', x: a * W, y: b * H - 10, vx: wind * .7, vy: -18 - R() * 9, l: 3.6 + R() * 1.6, r: 5 + R() * 3, col: c.black ? '#2a2422' : '#b9b2a8', al: .5 }); }
    for (const [a, b] of c.smoke || []) if (R() < dt * (c.thin ? 1.6 : 2.2)) add({ k: 'smoke', x: a * W, y: b * H, vx: wind * .5, vy: -11 - R() * 5, l: 3.4 + R() * 1.4, r: c.thin ? 2 : 3.4, col: '#e9e4da', al: .5 });
    if (c.dust && R() < dt * .8) add({ k: 'smoke', x: (.3 + R() * .4) * W, y: (.3 + R() * .5) * H, vx: wind * 1.6, vy: -2, l: 2.2, r: 4, col: '#d8c08c', al: .3 });
    for (let i = ps.length - 1; i >= 0; i--) { const p = ps[i]; p.a += dt; if (p.l && p.a > p.l) { ps.splice(i, 1); continue; } const k = p.k;
      if (k === 'rain') { p.y += (520 + p.z * 200) * dt; p.x -= 70 * dt; if (p.y > H) { if (R() < .5) add({ k: 'drop', x: R() * W, y: H * (.45 + R() * .55), l: .28 }); p.y = -20; p.x = R() * (W + 80); } }
      else if (k === 'snow' || k === 'flurry') { p.y += (20 + p.z * 26) * dt; p.x += ((k === 'flurry' ? 46 : 7) + wind * .7 + Math.sin(t * 1.2 + p.p) * 9) * dt; }
      else if (k === 'petal' || k === 'leaf') { p.y += (15 + p.z * 14) * dt; p.x += (wind * 1.3 + Math.sin(t * 1.6 + p.p) * 20) * dt; }
      else if (k === 'gull') { p.x += p.vx * dt; p.y += Math.sin(t * .5 + p.p) * 5 * dt; if (p.x < -40) { p.x = W + 30; p.y = R() * H * .7; } if (p.x > W + 40) { p.x = -30; p.y = R() * H * .7; } }
      else if (k === 'mote') { p.x += (wind * .22 + Math.sin(t * .4 + p.p) * 3) * dt; p.y += Math.sin(t * .3 + p.p * 2) * 4 * dt; }
      else if (k !== 'bug') { p.x += p.vx * dt; p.y += p.vy * dt; if (k === 'smoke') { p.r += dt * 3.2; p.vy *= 1 - dt * .2; } }
      if (!p.l && k !== 'rain' && k !== 'gull') { if (p.y > H + 4) { p.y = -4; p.x = R() * W; } if (p.x > W + 6) p.x = -4; if (p.x < -6) p.x = W + 4; } }
  }
  function draw(T) {
    const c = SC[name] || {}, t = T / 1000, f = soft ? .3 : 1, fl = i => .8 + f * (.13 * Math.sin(t * 9 + i * 2.1) + .09 * Math.sin(t * 23 + i * 5));
    const li = [...(c.fire || []).map(([a, b], i) => [a * W, b * H, c.small ? 74 : 104, (c.small ? .62 : .5) * fl(i), [1, .58, .24]]), ...(c.lamp || []).map(([a, b], i) => [a * W, b * H, 92, .5 * fl(i + 3), [1, .72, .36]])];
    const s = G.SEA && SEA.ready('ev_' + name) && AIR.sea !== false ? SEA.draw({ id: 'ev_' + name, T, weather: c.look, ships: [], lights: li, force: true }) : null;
    if (s) x.drawImage(s, 0, 0); else if (still) x.drawImage(still, 0, 0); else return;
    x.globalAlpha = 1;
    if (c.shaft) { const g = x.createLinearGradient(0, 0, W, H); x.globalCompositeOperation = 'screen'; for (const [a, w, o] of [[.3, .09, .10], [.48, .13, .13], [.68, .07, .08]]) { g; x.fillStyle = `rgba(255,226,160,${o * (.8 + .2 * Math.sin(t * .5 + a * 9))})`; x.beginPath(); x.moveTo(a * W, 0); x.lineTo((a + w) * W, 0); x.lineTo((a + w - .24) * W, H); x.lineTo((a - .24 - w * .5) * W, H); x.fill(); } x.globalCompositeOperation = 'source-over'; }
    for (const p of ps) { const X = Math.round(p.x / 2) * 2, Y = Math.round(p.y / 2) * 2, q = p.l ? 1 - p.a / p.l : 1;
      switch (p.k) {
        case 'flame': x.globalAlpha = Math.min(1, q * 1.6); x.fillStyle = q > .7 ? '#fff0b0' : q > .4 ? '#ffb347' : '#e8561e'; x.fillRect(X, Y, p.s, p.s); break;
        case 'spark': x.globalAlpha = q * (.6 + .4 * Math.sin(p.a * 20)); x.fillStyle = '#ffc060'; x.fillRect(X, Y, 2, 2); break;
        case 'smoke': { const r = Math.min(22, Math.round(p.r)), b = blob(r, p.col); x.globalAlpha = p.al * Math.min(1, p.a * 3) * q; x.drawImage(b, X - r, Y - r); break; }
        case 'rain': x.globalAlpha = .2 + p.z * .22; x.fillStyle = '#bcd0ec'; for (let i = 0; i < 6; i++) x.fillRect(X + (i >> 1) * 2 * .7 | 0, Y - i * 4, 2, 4); break;
        case 'drop': x.globalAlpha = q * .6; x.fillStyle = '#c8dcf4'; { const w = 2 + (1 - q) * 9 | 0; x.fillRect(X - w, Y, 2, 2); x.fillRect(X + w, Y, 2, 2); x.fillRect(X - (w >> 1), Y + 2, w, 1); } break;
        case 'snow': case 'flurry': x.globalAlpha = .45 + p.z * .5; x.fillStyle = '#fff'; { const w = p.z > .72 ? 4 : 2; x.fillRect(X, Y, w, w); } break;
        case 'petal': x.globalAlpha = .9; x.fillStyle = p.z > .5 ? '#ffe4ea' : '#f5b9c8'; { const w = Math.sin(t * 3 + p.p) > 0 ? 4 : 2; x.fillRect(X, Y, w, 6 - w); } break;
        case 'leaf': x.globalAlpha = .95; x.fillStyle = ['#c8642a', '#d99a3a', '#a8431f'][p.p * 3 % 3 | 0]; { const w = Math.sin(t * 3 + p.p) > 0 ? 5 : 2; x.fillRect(X, Y, w, 7 - w); } break;
        case 'mote': x.globalAlpha = .25 + .3 * Math.sin(t * .9 + p.p) ** 2; x.fillStyle = '#fff3cf'; x.fillRect(X, Y, 2, 2); break;
        case 'bug': { const u = p.x + Math.sin(t * .7 + p.p) * 16, v = p.y + Math.cos(t * .9 + p.p * 2) * 11, a = Math.max(0, Math.sin(t * 1.3 + p.p * 3)); x.globalAlpha = a; x.fillStyle = '#e6ff9a'; x.fillRect(u | 0, v | 0, 2, 2); x.globalAlpha = a * .25; x.fillRect((u | 0) - 2, (v | 0) - 2, 6, 6); break; }
        case 'gull': { const w = Math.sin(t * 6 * p.z + p.p), gl = Math.sin(t * .4 + p.p) > .1 ? .6 : w, d = Math.round(4 * p.z), u = Math.round(gl * 2) * 2; x.globalAlpha = .22; x.fillStyle = '#10202c'; x.fillRect(X - d, Y + 34, d * 2, 2); x.globalAlpha = 1; x.fillStyle = '#f7f7f2'; x.fillRect(X - 2, Y, 4, 2); x.fillRect(X - 2 - d, Y - 2 - u / 2, d, 2); x.fillRect(X + 2, Y - 2 - u / 2, d, 2); x.fillStyle = '#5a6068'; x.fillRect(X - 4 - d, Y - 2 - u, 2, 2); x.fillRect(X + 2 + d, Y - 2 - u, 2, 2); } } }
    if (c.fog) { x.globalAlpha = 1; for (let i = 0; i < 5; i++) { const r = W * .3, a = ((i * .31 + t * .006 * (1 + i * .2)) % 1.4 - .2) * W, b = (.3 + .15 * i + .03 * Math.sin(t * .1 + i)) * H, g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, `rgba(170,190,220,${.10 * c.fog})`); g.addColorStop(1, 'rgba(170,190,220,0)'); x.save(); x.translate(a, b); x.scale(1, .28); x.fillStyle = g; x.fillRect(-r, -r, r * 2, r * 2); x.restore(); } }
    x.globalAlpha = 1;
  }
  /* 첫 화면: 햇살이 숨 쉬고, 빛 먼지와 먼 갈매기가 지나감 */
  let tc, tx, tp = null; function title(T) {
    const el = document.getElementById('title'); if (!el.classList.contains('on') || document.hidden) return; if (!tc) { tc = document.createElement('canvas'); tc.className = 'title-air'; el.querySelector('.title-bg').after(tc); tx = tc.getContext('2d'); }
    const w = el.clientWidth, h = el.clientHeight; if (tc.width !== w || tc.height !== h) { tc.width = w; tc.height = h; tp = null; } if (!tp) tp = Array.from({ length: 54 }, (_, i) => ({ x: R() * w, y: R() * h, z: R(), p: R() * 7, g: i < 6 }));
    const t = T / 1000; tx.clearRect(0, 0, w, h); tx.globalCompositeOperation = 'lighter';
    { const k = .10 + .05 * Math.sin(t * .35) + .03 * Math.sin(t * .83), g = tx.createRadialGradient(w * .6, h * .3, 0, w * .6, h * .3, h * .85); g.addColorStop(0, `rgba(255,222,150,${k})`); g.addColorStop(1, 'rgba(255,200,110,0)'); tx.fillStyle = g; tx.fillRect(0, 0, w, h); }
    for (const p of tp) { if (p.g) continue; p.x += (4 + p.z * 9) * .033; p.y -= (2 + p.z * 5) * .033; if (p.y < -4) { p.y = h + 4; p.x = R() * w; } if (p.x > w) p.x = 0; tx.globalAlpha = (.2 + .5 * Math.sin(t * (.6 + p.z) + p.p) ** 2) * (p.x < w * .35 ? .4 : 1); tx.fillStyle = '#ffdf9a'; const r = .8 + p.z * 1.6; tx.beginPath(); tx.arc(p.x, p.y, r, 0, 7); tx.fill(); } tx.globalAlpha = 1; tx.globalCompositeOperation = 'source-over';
    tx.strokeStyle = 'rgba(30,26,24,.75)'; tx.lineCap = 'round'; for (const p of tp) { if (!p.g) continue; const s = 4 + p.z * 6, X = ((p.p * 160 + t * (9 + p.z * 9)) % (w * .75)) + w * .34, Y = h * (.12 + p.z * .26) + Math.sin(t * .4 + p.p) * 10, f = Math.sin(t * (4 + p.z * 2) + p.p * 9) * (Math.sin(t * .5 + p.p) > -.2 ? 1 : .15) * s * .55; tx.lineWidth = 1 + p.z * .8; tx.beginPath(); tx.moveTo(X - s, Y - f); tx.quadraticCurveTo(X - s * .4, Y - s * .35 - f * .3, X, Y); tx.quadraticCurveTo(X + s * .4, Y - s * .35 - f * .3, X + s, Y - f); tx.stroke(); }
  }
  let tl = 0;
  function loop(T) { requestAnimationFrame(loop); if (T - tl > 32 && !soft) { tl = T; title(T); } const vis = document.getElementById('scene').classList.contains('on') && !document.hidden; if (!vis || !name) { on = false; return; } if (T - last < 31) return; if (G.SEA && SEA.gap && T - last < 62) return; const dt = Math.min(.06, (T - last) / 1000); last = T; on = true; step(dt, T / 1000); draw(T); }
  function mount() { const bg = document.querySelector('#scene .scene-bg'); cv = document.createElement('canvas'); fade = document.createElement('canvas'); fade.className = 'fade'; x = cv.getContext('2d'); fx = fade.getContext('2d'); bg.append(cv, fade); requestAnimationFrame(loop); }
  G.AIR = { mount, set, sea: true, SC, set soft(v) { soft = v; } };
})(window);
