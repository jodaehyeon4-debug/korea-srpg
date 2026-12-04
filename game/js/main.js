/* 이순신전 — 화면·조작·연출 */
(function () {
  const D = window.DATA, E = window.ENGINE, GX = window.GFX, AU = window.AUD;
  const S = { play: (n, o) => AU.sfx(n, o), setMuted: v => AU.setMuted(v) };
  const $ = id => document.getElementById(id);
  const CELL = 48;
  const cv = $('cv'), g = cv.getContext('2d');
  g.imageSmoothingEnabled = false;

  /* ── 그림 불러오기 ── */
  const IMG = {};
  function loadImg(key, src) { return new Promise(r => { const i = new Image(); i.onload = () => { IMG[key] = i; r(); }; i.onerror = () => r(); i.src = src; }); }
  const PORT_ALIAS = {};
  const portraitSrc = p => p ? `assets/portraits/${PORT_ALIAS[p] || p}.png` : '';
  const FAMS = ['panok', 'turtle', 'scout', 'jp_big', 'jp_mid', 'jp_small'];

  /* ── 상태 ── */
  let B = null;              // 전투 상태
  let ui = { mode: 'idle', sel: null, cells: [], atk: [], from: null, hover: null, danger: false, busy: false };
  const fx = [];             // 떠오르는 숫자·연기 등 효과
  const anim = new Map();    // uid → {x,y} 화면 좌표(이동 연출)
  let diff = 'hard';
  let CP = null;             // 캠페인 기록 (장 순서·장수 성장·보물·선택)
  const CP_KEY = 'isunsin_campaign2';
  const PLAYER_IDS = ['yi_sunsin', 'yi_eokgi', 'eo_yeongdam', 'jeong_un', 'gwon_jun', 'yi_eonryang', 'song_hurip'];
  const loadCP = () => { try { return JSON.parse(localStorage.getItem(CP_KEY) || 'null'); } catch (e) { return null; } };
  const saveCP = () => { try { localStorage.setItem(CP_KEY, JSON.stringify(CP)); } catch (e) { } };
  const newCP = d => ({ v: 2, diff: d, chapter: 0, stage: 'pre', roster: {}, items: {}, bags: {}, flags: {}, plan: null, sortie: null, cleared: [], score: {} });
  const addItem = (bag, name, n) => { bag[name] = (bag[name] || 0) + (n || 1); };
  const chapterOf = mapId => D.chapters.findIndex(c => c.map === mapId);

  /* ── 화면 전환 ── */
  function show(id) { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id)); }

  /* ── 대화창 ── */
  function glossify(t) { return t.replace(/\[([^\]]+)\]/g, (m, w) => `<span class="gl" data-w="${w}">${w}</span>`); }
  function say(lines) {
    const prevBusy = ui.busy; ui.busy = true;
    return new Promise(resolve0 => {
      const resolve = () => { ui.busy = prevBusy; resolve0(); };
      const dlg = $('dialog'); let i = 0;
      const pL = $('dlgPortL'), pR = $('dlgPortR');
      pL.className = 'dlg-port L'; pR.className = 'dlg-port R';
      let skipping = false;
      $('btnSkipStory').onclick = e => { e.stopPropagation(); skipping = true; $('card').classList.add('hidden'); i = lines.length; step(); };
      // 조건 대사: { if: { flag, eq } } — 지난 선택(캠페인 기록)에 맞는 줄만 보여 줌
      const okLine = l => !l.if || (CP && CP.flags && CP.flags[l.if.flag] === l.if.eq);
      function step() {
        while (i < lines.length && (!okLine(lines[i]) || ((lines[i].card || lines[i].bg) && !skipping))) {
          const c = lines[i];
          if (!okLine(c)) { i++; continue; }
          if (c.bg) setSceneBg(c.bg);
          if (c.card) { i++; dlg.querySelector('.dlg-box').style.visibility = 'hidden'; pL.classList.remove('on'); pR.classList.remove('on'); bubble(null); sceneBubble(null); showCard(c, step); return; }
          i++;
        }
        if (i >= lines.length) { bubble(null); sceneBubble(null); dlg.querySelector('.dlg-box').style.visibility = ''; dlg.classList.add('hidden'); document.removeEventListener('keydown', key); dlg.onclick = null; resolve(); return; }
        const l = lines[i++];
        const narr = l.who === 'narr';
        const onMap = B && $('battle').classList.contains('on') && !narr && B.units.find(u => u.alive && u.id === l.who);
        bubble(onMap ? { u: onMap, l } : null);
        const inScene = !onMap && !narr && $('scene').classList.contains('on') && !$('battle').classList.contains('on');
        sceneBubble(inScene ? l : null);
        dlg.querySelector('.dlg-box').style.visibility = (onMap || inScene) ? 'hidden' : '';
        if (onMap || inScene) { pL.classList.remove('on'); pR.classList.remove('on'); S.play('cursor'); return; }
        dlg.classList.toggle('narr', narr);
        $('dlgName').textContent = narr ? '' : D.officers[l.who].name;
        $('dlgText').innerHTML = /^\((속마음|일기|회상)\)/.test(l.text) ? `<span class="inner">${glossify(l.text)}</span>` : glossify(l.text);
        if (!narr) {
          const p = D.officers[l.who].portrait; const el = l.side === 'R' ? pR : pL, other = l.side === 'R' ? pL : pR;
          if (p) { el.src = portraitSrc(p); el.classList.add('on'); el.classList.remove('dim'); }
          else el.classList.remove('on');
          other.classList.add('dim');
        } else { pL.classList.remove('on'); pR.classList.remove('on'); }
        S.play('cursor');
      }
      function key(e) { if (!$('card').classList.contains('hidden')) return; if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); step(); } }
      $('bubble').onclick = e => { const gl = e.target.closest('.gl'); if (gl) { e.stopPropagation(); toast(`${gl.dataset.w}: ${D.glossary[gl.dataset.w] || ''}`, 4200); return; } step(); };
      dlg.onclick = e => {
        const gl = e.target.closest('.gl');
        if (gl) { e.stopPropagation(); toast(`${gl.dataset.w}: ${D.glossary[gl.dataset.w] || ''}`, 4200); return; }
        step();
      };
      document.addEventListener('keydown', key);
      dlg.classList.remove('hidden'); step();
    });
  }

  /* 장면 배경: 두 장을 겹쳐 천천히 바꿈(교차 페이드) + 장면에 맞는 음악·날씨 */
  const SCENE_BGM = { court: 'court', uiju: 'court', flee: 'diary', camp_night: 'diary', base_night: 'diary', jp_camp: 'enemy', deck: 'camp', base: 'camp', after: 'camp' };
  const SCENE_FX = { flee: 'rain', camp_night: 'lamp', base_night: 'lamp' };
  let bgLayer = 0, curBg = null;
  function setSceneBg(name) {
    if (!$('battle').classList.contains('on')) show('scene');
    if (curBg === name) return; curBg = name;
    const layers = $('scene').querySelectorAll('.scene-bg');
    const next = layers[bgLayer ^ 1], prev = layers[bgLayer]; bgLayer ^= 1;
    next.style.backgroundImage = `url(assets/ev/${name}.png)`;
    next.classList.remove('kb'); void next.offsetWidth; next.classList.add('kb', 'on'); prev.classList.remove('on');
    $('scene').dataset.fx = SCENE_FX[name] || '';
    if (!$('battle').classList.contains('on')) { AU.bgm(SCENE_BGM[name] || 'camp'); AU.amb(name === 'flee' ? 'amb_rain' : null); }
  }
  function showCard(c, next) {
    const el = $('card'); el.querySelector('.card-title').textContent = c.card; el.querySelector('.card-tag').textContent = c.tag || '';
    el.classList.remove('hidden'); S.play('page');
    const done = () => { el.classList.add('hidden'); el.onclick = null; document.removeEventListener('keydown', k2); next(); };
    const k2 = e => { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); done(); } };
    setTimeout(() => { el.onclick = done; document.addEventListener('keydown', k2); }, 250);
  }
  function bubble(o) {
    const el = $('bubble');
    if (!o) { el.classList.add('hidden'); return; }
    const { u, l } = o;
    el.innerHTML = `${u.portrait ? `<img src="${portraitSrc(u.portrait)}">` : ''}<div class="bb"><div class="bn">${u.name}</div><div class="bt">${glossify(l.text)}</div><div class="bnext">▼</div></div>`;
    el.classList.remove('hidden');
    const r = cv.getBoundingClientRect(), sr = $('stage').getBoundingClientRect(), k = r.width / cv.width;
    const ux = r.left - sr.left + (u.x + 1) * CELL * k, uy = r.top - sr.top + u.y * CELL * k;
    const w = el.offsetWidth, h = el.offsetHeight;
    let left = ux + 6; if (left + w > sr.width - 6) left = Math.max(6, ux - CELL * k - w - 6);
    let top = Math.max(6, Math.min(sr.height - h - 6, uy - h / 2 + CELL * k / 2));
    el.style.left = left + 'px'; el.style.top = top + 'px';
  }
  /* 조조전식 이벤트 장면: 초상 + 흰 말풍선을 맵 위에 띄움 (왼쪽 인물은 아래, 오른쪽 인물은 위) */
  function sceneBubble(l) {
    const el = $('sceneBubble');
    if (!l) { el.classList.add('hidden'); return; }
    const o = D.officers[l.who]; const R = l.side === 'R';
    const txt = /^\((속마음|일기|회상)\)/.test(l.text) ? `<span class="inner">${glossify(l.text)}</span>` : glossify(l.text);
    el.className = R ? 'R' : 'L';
    el.innerHTML = `${o.portrait ? `<img src="${portraitSrc(o.portrait)}">` : ''}<div class="bb"><div class="bn">${o.name}</div><div class="bt">${txt}</div><div class="bnext">▼</div></div>`;
    el.onclick = e => { const gl = e.target.closest('.gl'); if (gl) { e.stopPropagation(); toast(`${gl.dataset.w}: ${D.glossary[gl.dataset.w] || ''}`, 4200); return; } $('dialog').click(); };
  }
  function toast(t, ms) { const el = $('toast'); el.textContent = t; el.classList.remove('hidden'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.add('hidden'), ms || 1600); }
  function modal(html, buttons) {
    return new Promise(res => {
      $('modalBody').innerHTML = html; const bx = $('modalBtns'); bx.innerHTML = '';
      (buttons || [{ label: '닫기', v: true }]).forEach(b => { const btn = document.createElement('button'); btn.textContent = b.label; btn.onclick = () => { $('modal').classList.add('hidden'); res(b.v); }; bx.appendChild(btn); });
      $('modal').classList.remove('hidden');
    });
  }
  async function cutin(u, text) {
    if (SET.speed === 'skip' && B && B.phase !== 'player') return;
    const c = $('cutin'); c.querySelector('img').src = portraitSrc(u.portrait); c.querySelector('img').style.display = u.portrait ? '' : 'none';
    c.querySelector('.cut-text').textContent = text; c.classList.remove('hidden');
    await wait(900); c.classList.add('hidden');
  }
  const SET = Object.assign({ speed: 'normal', dangerAlways: false, confirmEnd: true, sound: true, bgmVol: 55, sfxVol: 80 }, (() => { try { return JSON.parse(localStorage.getItem('isunsin_settings') || '{}'); } catch (e) { return {}; } })());
  const saveSet = () => { try { localStorage.setItem('isunsin_settings', JSON.stringify(SET)); } catch (e) { } };
  const SPEED = { normal: 1, fast: 3, skip: 12 }, SPEED_NAME = { normal: '보통', fast: '빠름', skip: '생략' };
  const wait = ms => new Promise(r => setTimeout(r, B && B.phase !== 'player' ? ms / SPEED[SET.speed] : (SET.speed === 'normal' ? ms : ms / 1.6)));

  /* ── 그리기 ── */
  const SIDE_COL = { player: '#3d7bdc', ally: '#3fae4c', enemy: '#d84a3a' };
  /* 지도 위에 쌓아 그리는 순서: 지도 → 물결 빛 → 구역 표시 → 범위 칸 → 배 → 효과 → 포탄 → 숫자 → 커서 */
  let dangerCache = { key: '', cells: [] };
  function draw() {
    requestAnimationFrame(draw);
    if (!B) return;
    const now = performance.now();
    const [sx, sy] = GX.shakeOffset(now);
    g.setTransform(1, 0, 0, 1, sx, sy);
    g.clearRect(-20, -20, cv.width + 40, cv.height + 40);
    g.imageSmoothingEnabled = false;
    const mapImg = IMG['map_' + B.mapId];
    if (mapImg) g.drawImage(mapImg, 0, 0, cv.width, cv.height);
    else { for (let y = 0; y < B.map.h; y++) for (let x = 0; x < B.map.w; x++) { g.fillStyle = { D: '#1f4f8c', S: '#3f86c9', R: '#556', L: '#4f7a3a', P: '#a08050', H: '#5a9fc0' }[B.map.grid[y][x]]; g.fillRect(x * CELL, y * CELL, CELL, CELL); } }
    GX.drawGlints(g, now);
    // 좁은 물길·포구 안 표시: 점선 테두리 + 작은 이름표
    for (const [z, label] of [[B.map.narrow, B.map.narrow && `${B.map.narrow.name} · 좁은 물길`], [B.map.harbor, B.map.harbor && `${B.map.harbor.name} · 얕은 물`]]) {
      if (!z) continue;
      g.strokeStyle = 'rgba(255,226,150,.5)'; g.setLineDash([4, 6]); g.lineWidth = 2;
      g.strokeRect(z.x0 * CELL + 3, z.y0 * CELL + 3, (z.x1 - z.x0 + 1) * CELL - 6, (z.y1 - z.y0 + 1) * CELL - 6); g.setLineDash([]);
      g.font = 'bold 12px "Nanum Myeongjo","Batang",serif'; const tw = g.measureText(label).width;
      const lx = z.x0 * CELL + 6, ly = (z.y1 + 1) * CELL - 22;
      g.fillStyle = 'rgba(29,20,14,.78)'; g.fillRect(lx, ly, tw + 12, 17); g.fillStyle = '#ecd8a0'; g.fillText(label, lx + 6, ly + 13);
    }
    // 격자(아주 옅게)
    g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = 1;
    for (let x = 0; x <= B.map.w; x++) { g.beginPath(); g.moveTo(x * CELL + .5, 0); g.lineTo(x * CELL + .5, cv.height); g.stroke(); }
    for (let y = 0; y <= B.map.h; y++) { g.beginPath(); g.moveTo(0, y * CELL + .5); g.lineTo(cv.width, y * CELL + .5); g.stroke(); }
    const pulse = 0.78 + 0.22 * Math.sin(now / 260);
    const tile = (k, c, a) => { const im = GX.IMG['fx_' + k]; g.globalAlpha = a; if (im) g.drawImage(im, c.x * CELL, c.y * CELL); else { g.fillStyle = k === 'tile_atk' ? 'rgba(255,60,40,.38)' : 'rgba(60,130,255,.38)'; g.fillRect(c.x * CELL + 1, c.y * CELL + 1, CELL - 2, CELL - 2); } g.globalAlpha = 1; };
    if (ui.danger || SET.dangerAlways) for (const c of dangerCells()) tile('tile_danger', c, 1);
    if (ui.cells.length) {
      for (const c of ui.cells) tile('tile_move', c, pulse);
      if (ui.mode === 'move' && ui.sel && ui.sel.side === 'player') {   // 다음 적 차례에 공격받는 칸: 오른쪽 위 빨간 삼각
        const dz = ui.dangerSet || (ui.dangerSet = new Set(dangerCells().map(c => c.x + ',' + c.y)));
        g.fillStyle = 'rgba(255,70,50,.95)';
        for (const c of ui.cells) if (dz.has(c.x + ',' + c.y)) { g.beginPath(); g.moveTo(c.x * CELL + CELL - 13, c.y * CELL + 3); g.lineTo(c.x * CELL + CELL - 3, c.y * CELL + 3); g.lineTo(c.x * CELL + CELL - 3, c.y * CELL + 13); g.fill(); }
      }
    }
    $('btnCancelFloat').classList.toggle('hidden', !['move', 'command', 'target', 'strat', 'item'].includes(ui.mode) || ui.busy);
    if (ui.atk.length) for (const c of ui.atk) tile('tile_atk', c, pulse);
    if (ui.sel && ui.mode !== 'idle') tile('tile_sel', ui.sel, 1);
    // 배: 아래쪽(앞)에 있는 배를 나중에 그려 겹침이 자연스럽게
    const list = B.units.filter(u => u.alive || anim.has(u.uid + ':sink')).sort((a, b) => (anim.get(a.uid)?.y ?? a.y * CELL) - (anim.get(b.uid)?.y ?? b.y * CELL));
    for (const u of list) drawUnit(u, now);
    GX.drawParts(g, now);
    GX.drawShots(g, now);
    GX.drawNumbers(g, now);
    // 옛 효과(글자·원) — 경험치 글자 등
    for (let i = fx.length - 1; i >= 0; i--) {
      const f = fx[i]; const k = (now - f.t0) / f.dur; if (k < 0) continue; if (k >= 1) { fx.splice(i, 1); continue; }
      if (f.kind === 'num') { g.font = 'bold 15px "Nanum Myeongjo","Batang",serif'; g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.85)'; g.fillStyle = f.color; g.globalAlpha = k > .7 ? (1 - k) / .3 : 1; const y = f.y - k * 22; g.strokeText(f.text, f.x, y); g.fillText(f.text, f.x, y); g.globalAlpha = 1; }
      if (f.kind === 'ring') { g.strokeStyle = `rgba(255,226,140,${1 - k})`; g.lineWidth = 3; g.beginPath(); g.arc(f.x, f.y, k * f.r, 0, 7); g.stroke(); }
    }
    // 커서(금색 모서리, 깜박)
    if (ui.hover) {
      const im = GX.IMG.fx_cursor; const fr = Math.floor(now / 380) % 2;
      if (im) g.drawImage(im, fr * 48, 0, 48, 48, ui.hover.x * CELL, ui.hover.y * CELL, 48, 48);
      else { g.strokeStyle = 'rgba(255,240,160,.9)'; g.lineWidth = 3; g.strokeRect(ui.hover.x * CELL + 2, ui.hover.y * CELL + 2, CELL - 4, CELL - 4); }
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
  }
  /* 배 한 척: 시트 그림(방향·노 젓기 프레임) + 병력 막대 + 상태 표시 */
  function drawUnit(u, now) {
    const p = anim.get(u.uid) || { x: u.x * CELL, y: u.y * CELL };
    const sinkT = anim.get(u.uid + ':sink');
    let sink = 0; if (sinkT) { sink = Math.min(1, (now - sinkT) / 1100); if (sink >= 1) anim.delete(u.uid + ':sink'); }
    const moving = anim.has(u.uid);
    const myTurn = B.phase === u.side;
    const gray = u.acted && myTurn;
    // 노 젓기: 움직일 때 빠르게, 제 차례인 배는 천천히, 나머지는 멈춤에 가깝게
    const rate = moving ? 90 : (myTurn && !u.acted ? 240 : 520);
    const frame = gray ? 0 : Math.floor((now + u.x * 97 + u.y * 53) / rate);
    const bob = Math.sin(now / 520 + u.x * 1.3 + u.y) * 1.2;
    const flash = u._flash && now < u._flash ? (u._flash - now) / 260 : 0;
    const ok = GX.drawShip(g, u, p.x, p.y, { frame, gray, flash, sink, bob, moving });
    if (!ok) { g.fillStyle = SIDE_COL[u.side]; g.fillRect(p.x + 10, p.y + 14, 28, 20); }
    if (sink) return;
    // 진영 표시: 배 밑 작은 진영색 띠 + 병력 막대
    const hx = p.x + 8, hy = p.y + CELL - 6, hw = CELL - 16;
    g.fillStyle = 'rgba(0,0,0,.75)'; g.fillRect(hx - 1, hy - 1, hw + 2, 5);
    g.fillStyle = SIDE_COL[u.side]; g.fillRect(hx - 1, hy - 1, 3, 5);
    const r = u.hp / u.mhp;
    g.fillStyle = r > .5 ? '#8fe36b' : r > .25 ? '#f0c64a' : '#f0603a'; g.fillRect(hx + 2, hy, Math.max(0, (hw - 2) * r), 3);
    // 대장 표시(帥), 학익진(陣), 혼란(안개)
    if (u.boss || u.id === 'yi_sunsin') { g.fillStyle = 'rgba(29,20,14,.85)'; g.fillRect(p.x + 1, p.y + 1, 13, 13); g.strokeStyle = '#c9a24a'; g.lineWidth = 1; g.strokeRect(p.x + 1.5, p.y + 1.5, 12, 12); g.fillStyle = '#f0d890'; g.font = 'bold 10px serif'; g.fillText('帥', p.x + 2.5, p.y + 11.5); }
    if (u.buffs.some(b => b.kind === 'atk')) { g.fillStyle = 'rgba(122,34,22,.9)'; g.fillRect(p.x + CELL - 14, p.y + 1, 13, 13); g.fillStyle = '#ffe08a'; g.font = 'bold 10px serif'; g.fillText('陣', p.x + CELL - 13, p.y + 11.5); }
    if (u.buffs.some(b => b.kind === 'confuse')) { const im = GX.IMG.fx_fog; if (im) { g.globalAlpha = .75; g.drawImage(im, (Math.floor(now / 160) % 4) * 40, 0, 40, 32, p.x + 4, p.y + 6, 40, 32); g.globalAlpha = 1; } }
    if (u.buffs.some(b => b.kind === 'hit')) { g.globalAlpha = .5; const im = GX.IMG.fx_smoke; if (im) g.drawImage(im, 64, 0, 32, 32, p.x + 8, p.y + 4, 32, 32); g.globalAlpha = 1; }
  }
  function dangerCells() {
    const key = B.turn + B.phase + B.units.map(u => u.alive ? u.x + ',' + u.y : '-').join(';') + B.flags.lured;
    if (dangerCache.key === key) return dangerCache.cells;
    const set = new Map();
    for (const e of B.units) if (e.alive && e.side === 'enemy') {
      const cells = B.flags.lured ? E.reachable(B, e) : [{ x: e.x, y: e.y }];
      for (const c of cells) for (const a of E.attackCells(e, c)) set.set(a.x + ',' + a.y, a);
    }
    dangerCache = { key, cells: [...set.values()] };
    return dangerCache.cells;
  }

  /* ── 정보 창 ── */
  function showUnitInfo(u) {
    const el = $('unitStat');
    if (!u) { el.innerHTML = '<div class="us-empty">배에 커서를 올리면 정보가 보입니다<br><span>오른쪽 클릭(길게 누르기): 상세 정보·메뉴</span></div>'; return; }
    el.innerHTML = `${u.portrait ? `<img src="${portraitSrc(u.portrait)}">` : ''}
      <div class="us-main"><div class="nm side-${u.side}">${u.name} <span class="small">${E.className(u)} Lv${u.lv}${u.buffs.some(b => b.kind === 'confuse') ? ' · <b style="color:#f99">혼란</b>' : ''}${u.acted && u.side === B.phase ? ' · 행동 끝' : ''}</span></div>
      <div class="bars"><span>병력</span><div class="bar"><i style="width:${u.hp / u.mhp * 100}%"></i></div><span>${u.hp}/${u.mhp}</span>
      <span>책략</span><div class="bar mp"><i style="width:${u.mp / u.mmp * 100}%"></i></div><span>${u.mp}/${u.mmp}</span></div>
      <div class="us-stats"><span>공격<b>${u.atk}</b></span><span>방어<b>${u.def}</b></span><span>정신<b>${u.spi}</b></span><span>순발<b>${u.agi}</b></span><span>사기<b>${u.mor}</b></span><span>이동<b>${u.move}</b></span></div></div>`;
  }
  function showTerrain(x, y) {
    const el = $('terrStat'); const t = D.terrain[E.tile(B, x, y)];
    const who = ui.sel || E.unitAt(B, x, y);
    const pct = who ? (E.moveCost(B, who, x, y) >= 99 ? `${who.name}: 갈 수 없음` : `${who.name}: 능력 ${E.terrainPct(B, who, x, y)}%`) : '';
    el.innerHTML = `<div><b>${t.name}</b>${E.inNarrow(B, x, y) ? ` <span class="small">(${B.map.narrow.name})</span>` : ''}${t.recover ? ` <span class="small" style="color:#8f8">회복 ${t.recover}%</span>` : ''}</div><div class="small">${pct ? pct + ' · ' : ''}큰 배 ${t.cost.big >= 99 ? '못 감' : '이동 ' + t.cost.big} · 작은 배 ${t.cost.small >= 99 ? '못 감' : '이동 ' + t.cost.small}</div>`;
  }
  function updateTop() {
    const side = { player: '아군', ally: '우군', enemy: '적군' }[B.phase];
    $('turnInfo').innerHTML = `<b>제 ${B.turn} 턴</b><span class="lim">/ ${B.map.turnLimit}</span><em class="ph-${B.phase}">${side} 차례</em>`;
    $('btnDanger').classList.toggle('on', ui.danger || SET.dangerAlways);
    drawWeather(B.map.weather);
  }
  function drawWeather(w) {
    const c = $('weatherPic'), x = c.getContext('2d'); const W = c.width, H = c.height;
    const sky = x.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, w === '비' ? '#5a6470' : '#3d7fd0'); sky.addColorStop(1, w === '비' ? '#8a949e' : '#a8d4f4');
    x.fillStyle = sky; x.fillRect(0, 0, W, H);
    if (w === '맑음') { x.fillStyle = '#ffe680'; x.beginPath(); x.arc(W - 22, 12, 7, 0, 7); x.fill(); }
    x.fillStyle = '#2f6a3a'; x.beginPath(); x.moveTo(0, H); x.lineTo(18, 22); x.lineTo(40, 30); x.lineTo(62, 18); x.lineTo(84, H); x.fill();
    x.fillStyle = '#1f4f8c'; x.fillRect(0, H - 9, W, 9);
    x.fillStyle = '#fff'; x.font = 'bold 11px sans-serif'; x.fillText(w, 6, 12);
  }
  function showForecast(a, t, from) {
    const f = E.forecast(B, a, t, from); const el = $('forecast');
    const back = E.inRange(t, t, from) && !E.isConfused(t) ? E.forecast(B, t, a, t, true) : null;
    el.classList.remove('hidden');
    el.innerHTML = `<div class="fc"><div><b>${a.name}</b> ${D.atkTypeName[f.type]}<br>피해 약 ${f.dmg} · 명중 ${f.hit}% · 필살 ${f.crit}% · 쌍격 ${f.dbl}%</div><div class="vs">VS</div>
      <div style="text-align:right"><b>${t.name}</b> 병력 ${t.hp}<br>${back ? `반격 ${D.atkTypeName[back.type]} 약 ${back.dmg} · 명중 ${back.hit}%` : '반격 없음'}</div></div>
      ${f.notes.length ? `<div class="notes">${f.notes.join(' · ')}</div>` : ''}`;
  }
  const hideForecast = () => $('forecast').classList.add('hidden');

  /* ── 명령 메뉴 ── */
  function menu(items, at) {
    const m = $('cmdMenu'); m.innerHTML = ''; m.classList.remove('hidden');
    for (const it of items) {
      if (it.title) { const d = document.createElement('div'); d.className = 'mtitle'; d.textContent = it.title; m.appendChild(d); continue; }
      const b = document.createElement('button'); b.disabled = !!it.disabled; if (it.tip) b.title = it.tip;
      if (it.icon) { const im = document.createElement('img'); im.src = `assets/ui/ic_${it.icon}.png`; im.alt = ''; b.appendChild(im); }
      b.appendChild(document.createTextNode(it.label));
      b.onclick = e => { e.stopPropagation(); S.play('select'); it.fn(); }; m.appendChild(b);
    }
    const r = cv.getBoundingClientRect(), sr = $('stage').getBoundingClientRect(), k = r.width / cv.width;
    let left = r.left - sr.left + (at.x + 1) * CELL * k + 6, top = r.top - sr.top + at.y * CELL * k;
    if (left > sr.width - 140) left -= CELL * k + 150;
    m.style.left = left + 'px'; m.style.top = Math.min(top, sr.height - 260) + 'px';
  }
  const hideMenu = () => $('cmdMenu').classList.add('hidden');

  /* ── 입력 ── */
  function cellFromEvent(e) {
    const r = cv.getBoundingClientRect();
    return { x: Math.floor((e.clientX - r.left) / r.width * cv.width / CELL), y: Math.floor((e.clientY - r.top) / r.height * cv.height / CELL) };
  }
  cv.addEventListener('mousemove', e => {
    if (!B) return; const c = cellFromEvent(e);
    if (ui.hover && ui.hover.x === c.x && ui.hover.y === c.y) return;
    ui.hover = c; showTerrain(c.x, c.y);
    const u = E.unitAt(B, c.x, c.y);
    if (ui.mode === 'idle' || ui.mode === 'enemyTurn') showUnitInfo(u);
    if (ui.mode === 'target' && u && ui.atk.some(a => a.x === c.x && a.y === c.y) && E.foes(ui.sel, u)) showForecast(ui.sel, u, ui.from); else if (ui.mode === 'target') hideForecast();
  });
  cv.addEventListener('contextmenu', e => { e.preventDefault(); if (!B || ui.busy) return; rightClick(cellFromEvent(e)); });
  let pressT = null, pressed = false;
  cv.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; pressed = false; const c = cellFromEvent(e); pressT = setTimeout(() => { pressed = true; if (!ui.busy) rightClick(c); }, 550); });
  cv.addEventListener('pointerup', () => clearTimeout(pressT));
  cv.addEventListener('pointermove', () => clearTimeout(pressT));
  function rightClick(c) {
    if (ui.mode !== 'idle' && ui.mode !== 'enemyTurn') return cancel();
    const u = E.unitAt(B, c.x, c.y);
    if (u) return detail(u);
    sysMenu(c);
  }
  function sysMenu(at) {
    menu([{ title: '시스템 메뉴' },
      { label: '부대 일람', fn: () => { hideMenu(); roster(); } },
      { label: '승리 조건', fn: () => { hideMenu(); conditions(); } },
      { label: (ui.danger ? '위험 범위 끄기' : '위험 범위 보기'), fn: () => { hideMenu(); toggleDanger(); } },
      { label: '저장·불러오기', fn: () => { hideMenu(); saveMenu(); } },
      { label: '설정', fn: () => { hideMenu(); settings(); } },
      { label: '턴 종료', fn: () => { hideMenu(); endTurn(); } },
      { label: '닫기', fn: hideMenu }], at);
  }
  function detail(u) {
    const g2 = k => { const o = E.gradeOf(u, k); return `<sup>${o.g}${o.shift === 'up' ? '↑' : o.shift === 'down' ? '↓' : ''}</sup>`; };
    const st = E.strategiesOf(u);
    modal(`<h2>${u.name} <span class="small">${E.className(u)} · Lv ${u.lv}${u.side === 'player' ? ` · 경험 ${u.exp}/100` : ''}</span></h2>
      <div class="detail">${u.portrait ? `<img src="${portraitSrc(u.portrait)}">` : '<div></div>'}<div>
      <table><tr><td>병력</td><td>${u.hp}/${u.mhp}</td><td>책략력</td><td>${u.mp}/${u.mmp}</td></tr>
      <tr><td>공격력</td><td>${u.atk}${g2('atk')}</td><td>방어력</td><td>${u.def}${g2('def')}</td></tr>
      <tr><td>정신력</td><td>${u.spi}${g2('spi')}</td><td>순발력</td><td>${u.agi}${g2('agi')}</td></tr>
      <tr><td>사기</td><td>${u.mor}${g2('mor')}</td><td>이동·사거리</td><td>${u.move} · ${u.range[0]}~${u.range[1]}</td></tr>
      <tr><td>무력·지력·통솔·민첩·운</td><td colspan="3">${u.st.join(' · ')}</td></tr>
      <tr><td>무기</td><td colspan="3">${u.weapon.name} Lv${u.weapon.lv} (${u.weapon.exp}/100)</td></tr>
      <tr><td>방어구</td><td colspan="3">${u.armor.name} Lv${u.armor.lv} (${u.armor.exp}/100)</td></tr>
      <tr><td>보조</td><td colspan="3">${u.acc ? `${u.acc} <span class="small">${D.items[u.acc].desc}</span>` : '없음'}</td></tr>
      <tr><td>책략</td><td colspan="3">${st.length ? st.map(n => (D.strategies[n].fantasy ? '✦' : '') + n).join(', ') : '없음'}</td></tr>
      <tr><td>상태</td><td colspan="3">${u.buffs.length ? u.buffs.map(b => ({ atk: '학익진(공격+20%)', hit: '연기(명중−20%)', confuse: '혼란' })[b.kind] + ` ${b.turns}턴`).join(', ') : '보통'}</td></tr></table>
      ${D.officers[u.id].note ? `<p class="small">${D.officers[u.id].note}</p>` : ''}</div></div>`);
  }
  function conditions() {
    const m = B.map;
    modal(`<h2>${m.title} <span class="small">${m.date}</span></h2><h3>승리 조건</h3><p>${m.win}</p><h3>패배 조건</h3><p>${m.lose}</p><h3>추가 목표</h3><ul>${m.bonus.map(b => `<li>${b}</li>`).join('')}</ul><p class="small">지금 ${B.turn}턴${B.map.lureTrigger ? ` · 고른 작전: ${B.flags.plan === 'lure' ? '꾀어내기' : '곧장 돌입'}` : ''}${B.map.timeoutWin ? ` · 지금까지 적 부대 ${Math.round(E.killRatio(B) * 100)}% 격파` : ''}</p>`);
  }
  function toggleDanger() { ui.danger = !ui.danger; updateTop(); }
  async function saveMenu() {
    const has = (() => { try { return !!localStorage.getItem('isunsin_quick'); } catch (e) { return false; } })();
    const r = await modal(`<h2>저장·불러오기</h2><p>전투 중 1칸에 저장합니다(조조전처럼 전투 중 저장 가능).</p>`, [{ label: '지금 저장', v: 'save' }, ...(has ? [{ label: '불러오기', v: 'load' }] : []), { label: '닫기', v: null }]);
    if (r === 'save') { if (ui.busy || ui.mode !== 'idle') return toast('행동을 마친 뒤 저장할 수 있어요'); try { localStorage.setItem('isunsin_quick', E.serialize(B)); toast('저장했습니다'); } catch (e) { toast('저장 실패'); } }
    if (r === 'load') { try { startBattle(E.deserialize(localStorage.getItem('isunsin_quick'))); toast('불러왔습니다'); } catch (e) { toast('불러오기 실패'); } }
  }
  async function settings() {
    const row = (name, key, opts) => `<div class="setting-row"><b style="min-width:150px">${name}</b>${opts.map(([v, l]) => `<button data-k="${key}" data-v="${v}" class="${String(SET[key]) === String(v) ? 'sel' : ''}">${l}</button>`).join('')}</div>`;
    const html = `<h2>설정</h2>${row('적·우군 차례 연출', 'speed', [['normal', '보통'], ['fast', '빠름'], ['skip', '생략(결과만)']])}${row('적 위험 범위', 'dangerAlways', [[false, '필요할 때만'], [true, '늘 켜기']])}${row('턴 종료 확인', 'confirmEnd', [[true, '묻기'], [false, '바로 종료']])}${row('소리', 'sound', [[true, '켜기'], [false, '끄기']])}<div class="setting-row"><b style="min-width:150px">음악 크기</b><input type="range" min="0" max="100" value="${SET.bgmVol}" data-vol="bgmVol"></div><div class="setting-row"><b style="min-width:150px">효과음 크기</b><input type="range" min="0" max="100" value="${SET.sfxVol}" data-vol="sfxVol"></div>
      <h3>단축키</h3><table class="keys"><tr><td>왼쪽 클릭 · Enter</td><td>선택·결정</td></tr><tr><td>오른쪽 클릭 · Esc · 길게 누르기</td><td>취소 / 빈 칸: 시스템 메뉴 / 부대: 상세 정보</td></tr><tr><td>N</td><td>다음 장수</td></tr><tr><td>L</td><td>부대 일람</td></tr><tr><td>D</td><td>위험 범위</td></tr><tr><td>F</td><td>연출 속도 바꾸기</td></tr><tr><td>E</td><td>턴 종료</td></tr><tr><td>Space</td><td>대화 넘기기</td></tr></table>`;
    const p = modal(html);
    $('modalBody').querySelectorAll('input[data-vol]').forEach(r => r.oninput = () => { SET[r.dataset.vol] = +r.value; saveSet(); AU.setVolume(SET.bgmVol / 100, SET.sfxVol / 100); if (r.dataset.vol === 'sfxVol') S.play('hit', { vol: 0.6 }); });
    $('modalBody').querySelectorAll('button[data-k]').forEach(b => b.onclick = () => {
      const k = b.dataset.k; let v = b.dataset.v; if (v === 'true') v = true; if (v === 'false') v = false; SET[k] = v; saveSet();
      $('modalBody').querySelectorAll(`button[data-k="${k}"]`).forEach(x => x.classList.toggle('sel', x === b));
      if (k === 'sound') S.setMuted(!v);
      if (B) updateTop();
    });
    await p;
  }
  cv.addEventListener('click', e => { if (!B || ui.busy) return; onCell(cellFromEvent(e)); });
  document.addEventListener('keydown', e => {
    if (!B || ui.busy || !$('dialog').classList.contains('hidden') || !$('modal').classList.contains('hidden')) return;
    if (e.key === 'Escape') cancel();
    if (e.key === 'e' || e.key === 'E') endTurn();
    if (e.code === 'Space') e.preventDefault();
    if (e.key === 'n' || e.key === 'N') nextUnit();
    if (e.key === 'd' || e.key === 'D') toggleDanger();
    if (e.key === 'f' || e.key === 'F') cycleSpeed();
    if (e.key === 'l' || e.key === 'L') roster();
  });

  function cancel() {
    if (ui.busy) return; hideForecast();
    if (ui.mode === 'target' || ui.mode === 'strat' || ui.mode === 'item') { openCommand(); S.play('cancel'); return; }
    if (ui.mode === 'command') { // 이동 취소
      const u = ui.sel; u.x = ui.from0.x; u.y = ui.from0.y; anim.delete(u.uid); hideMenu(); S.play('cancel'); return selectUnit(u);
    }
    ui = { ...ui, mode: 'idle', sel: null, cells: [], atk: [] }; hideMenu();
  }

  function selectUnit(u) {
    ui.mode = 'move'; ui.sel = u; ui.from0 = { x: u.x, y: u.y };
    ui.cells = E.reachable(B, u); ui.dangerSet = null;
    ui.atk = [];
    showUnitInfo(u); S.play('select');
  }

  async function onCell(c) {
    if (B.phase !== 'player') return;
    const u = E.unitAt(B, c.x, c.y);
    if (ui.mode === 'idle') {
      if (u && u.side === 'player' && !u.acted) return selectUnit(u);
      if (u) { showUnitInfo(u); ui.cells = u.side === 'enemy' && !B.flags.lured ? [] : E.reachable(B, u); ui.atk = []; ui.peek = true; return; }
      ui.cells = []; return;
    }
    if (ui.mode === 'move') {
      if (ui.cells.some(k => k.x === c.x && k.y === c.y)) {
        const s = ui.sel; ui.cells = []; ui.busy = true;
        await animateMove(s, c); s.x = c.x; s.y = c.y; ui.from = { x: c.x, y: c.y }; ui.busy = false;
        if (E.inNarrow(B, c.x, c.y) && s.family !== 'scout' && !B.flags.narrowWarned && B.flags.lured) { B.flags.narrowWarned = true; await say(D.scenes.narrowWarn); }
        const sc = B.map.scenes || {};
        if (sc.enterHarbor && E.tile(B, c.x, c.y) === 'H' && !B.flags.enteredHarbor) { B.flags.enteredHarbor = true; await say(D.scenes[sc.enterHarbor]); }
        return openCommand();
      }
      if (u && u.side === 'player' && !u.acted && u !== ui.sel) return selectUnit(u);
      return cancel();
    }
    if (ui.mode === 'target') {
      if (!ui.atk.some(a => a.x === c.x && a.y === c.y)) return;
      const t = u; if (!t) return;
      hideForecast();
      if (ui.action === 'attack' && E.foes(ui.sel, t)) return doAttack(ui.sel, t);
      if (ui.action === 'strat') { const ok = E.stratTargets(B, ui.sel, ui.strat).includes(t); if (ok) return doStrategy(ui.sel, ui.strat, t); }
      if (ui.action === 'item' && !E.foes(ui.sel, t)) return doItem(ui.sel, ui.item, t);
    }
  }

  function openCommand() {
    const u = ui.sel; ui.mode = 'command'; ui.cells = []; ui.atk = E.attackCells(u, u);
    const foesIn = B.units.filter(t => t.alive && E.foes(u, t) && E.inRange(u, u, t));
    const strats = E.strategiesOf(u);
    const itemNames = Object.keys(u.items || {});
    menu([
      { label: '공격', icon: 'attack', disabled: !foesIn.length, fn: () => { ui.mode = 'target'; ui.action = 'attack'; ui.atk = E.attackCells(u, u); hideMenu(); } },
      { label: '책략', icon: 'strat', disabled: !strats.length, fn: () => stratMenu(u, strats) },
      { label: '도구', icon: 'item', disabled: !itemNames.length, fn: () => itemMenu(u, itemNames) },
      { label: '대기', icon: 'wait', fn: () => finishAction(u) },
      { label: '취소', icon: 'cancel', fn: cancel },
    ], u);
  }
  function stratMenu(u, strats) {
    ui.mode = 'strat';
    menu([{ title: `책략력 ${u.mp}` }, ...strats.map(n => {
      const s = D.strategies[n]; const tg = E.stratTargets(B, u, n);
      return { label: `${s.fantasy ? '✦' : ''}${n} (${s.mp})`, tip: s.desc, disabled: !tg.length, fn: () => {
        if (s.target === 'self') { hideMenu(); return doStrategy(u, n, u); }
        ui.mode = 'target'; ui.action = 'strat'; ui.strat = n; ui.atk = tg.map(t => ({ x: t.x, y: t.y })); hideMenu(); toast(s.desc, 2600);
      } };
    }), { label: '뒤로', fn: openCommand }], u);
  }
  function itemMenu(u, names) {
    ui.mode = 'item';
    menu([...names.map(n => ({ label: `${n} ×${u.items[n]}`, tip: D.items[n].desc, fn: () => {
      const it = D.items[n];
      if (it.kind === 'weapon') { if (!it.families.includes(u.family)) return toast('이 배에는 실을 수 없습니다'); return doItem(u, n, u); }
      ui.mode = 'target'; ui.action = 'item'; ui.item = n;
      ui.atk = B.units.filter(t => t.alive && !E.foes(u, t) && E.dist(u, t) <= 1).map(t => ({ x: t.x, y: t.y })); hideMenu();
    } })), { label: '뒤로', fn: openCommand }], u);
  }

  /* ── 연출 ── */
  const spd = () => (B && B.phase !== 'player') ? SPEED[SET.speed] : (SET.speed === 'normal' ? 1 : 1.6);
  const fast = () => SET.speed === 'skip' && B && B.phase !== 'player';
  /* 이동 경로(연출용): 지나갈 수 있는 칸으로 가장 짧은 길 */
  function pathTo(u, to) {
    const key = (x, y) => x + ',' + y, prev = new Map([[key(u.x, u.y), null]]), q = [{ x: u.x, y: u.y }];
    while (q.length) {
      const c = q.shift(); if (c.x === to.x && c.y === to.y) break;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = c.x + dx, ny = c.y + dy, k = key(nx, ny);
        if (prev.has(k) || E.moveCost(B, u, nx, ny) >= 99) continue;
        const o = E.unitAt(B, nx, ny); if (o && E.foes(o, u)) continue;
        prev.set(k, c); q.push({ x: nx, y: ny });
      }
    }
    const path = []; let c = prev.has(key(to.x, to.y)) ? { x: to.x, y: to.y } : null;
    while (c && !(c.x === u.x && c.y === u.y)) { path.unshift(c); c = prev.get(key(c.x, c.y)); }
    return path.length ? path : [to];
  }
  function animateMove(u, to) {
    return new Promise(res => {
      if (u.x === to.x && u.y === to.y) return res();
      const path = pathTo(u, to); S.play('move', { vol: 0.6 });
      const per = 105 / spd(); let i = 0, from = { x: u.x * CELL, y: u.y * CELL }, t0 = performance.now();
      (function step() {
        const c = path[i], dest = { x: c.x * CELL, y: c.y * CELL };
        u.dir = GX.dirOf(dest.x - from.x, dest.y - from.y);
        const k = Math.min(1, (performance.now() - t0) / per);
        anim.set(u.uid, { x: from.x + (dest.x - from.x) * k, y: from.y + (dest.y - from.y) * k });
        if (k < 1) return requestAnimationFrame(step);
        i++; from = dest; t0 = performance.now();
        if (i < path.length) return requestAnimationFrame(step);
        anim.delete(u.uid); res();
      })();
    });
  }
  function center(u) { return { x: u.x * CELL + CELL / 2, y: u.y * CELL + CELL / 2 }; }
  const face = (a, t) => { if (a.x !== t.x || a.y !== t.y) a.dir = GX.dirOf(t.x - a.x, t.y - a.y); };
  /* 들이받기(돌격·등선): 상대 쪽으로 튀어 나갔다 돌아옴 */
  async function lunge(a, t, far) {
    const p0 = { x: a.x * CELL, y: a.y * CELL }; const d = far ? 20 : 8;
    const dx = Math.sign(t.x - a.x) * d, dy = Math.sign(t.y - a.y) * d;
    anim.set(a.uid, { x: p0.x + dx, y: p0.y + dy }); await wait(far ? 140 : 90); anim.delete(a.uid);
  }
  function hpWin(a, t, before) {
    const el = $('hpWin');
    if (!a) { el.classList.add('hidden'); return; }
    const row = u => `<div class="row side-${u.side}">${u.portrait ? `<img src="${portraitSrc(u.portrait)}">` : '<i class="np"></i>'}<b>${u.name}</b><div class="bar"><i style="width:${(u === t ? before : u.hp) / u.mhp * 100}%" data-to="${u.hp / u.mhp * 100}"></i></div><span class="num" data-u="${u.uid}">${u === t ? before : u.hp}</span></div>`;
    el.innerHTML = row(a) + row(t);
    el.classList.remove('hidden');
    const r = cv.getBoundingClientRect(), sr = $('stage').getBoundingClientRect(), k = r.width / cv.width;
    const top = r.top - sr.top + Math.min(t.y, a.y) * CELL * k - el.offsetHeight - 10;
    el.style.left = Math.max(6, Math.min(sr.width - el.offsetWidth - 6, r.left - sr.left + (t.x + 0.5) * CELL * k - el.offsetWidth / 2)) + 'px';
    el.style.top = (top < 4 ? r.top - sr.top + (Math.max(t.y, a.y) + 1) * CELL * k + 10 : top) + 'px';
  }
  function hpWinUpdate(u) {
    const el = $('hpWin'); const sp = el.querySelector(`.num[data-u="${u.uid}"]`); if (!sp) return;
    const bar = sp.parentElement.querySelector('i[data-to]'); bar.style.width = (u.hp / u.mhp * 100) + '%';
    const from = +sp.textContent, to = u.hp, t0 = performance.now();
    (function tick() { const k = Math.min(1, (performance.now() - t0) / 450); sp.textContent = Math.round(from + (to - from) * k); if (k < 1) requestAnimationFrame(tick); })();
  }
  /* 한 번의 타격 연출: 방향 → (필살 컷인) → 발사(포탄·화살) 또는 들이받기 → 명중(폭발·흔들림·숫자) / 빗나감(물보라) → 격침 */
  async function playStrike(r) {
    const a = B.units.find(u => u.uid === r.attacker), t = B.units.find(u => u.uid === r.target);
    face(a, t); if (!r.counter) face(t, a);
    const hpBefore = t.hp + (r.dmg || 0);
    if (!fast()) hpWin(a, t, hpBefore);
    if (r.crit && !fast()) { S.play('crit'); await cutin(a, r.counter ? '반격 필살!' : '필살!'); }
    if (r.double && !fast()) await cutin(a, '쌍격!');
    const A = center(a), T = center(t), dist = E.dist(a, t);
    const ux = Math.sign(t.x - a.x), uy = Math.sign(t.y - a.y);
    const muzzle = { x: A.x + ux * 18, y: A.y + uy * 14 - 6 };
    const target = r.hit ? { x: T.x, y: T.y - 6 } : { x: T.x + (Math.random() < .5 ? -1 : 1) * (16 + Math.random() * 10), y: T.y + 6 + Math.random() * 8 };
    if (!fast()) {
      if (r.type === 'cannon' || r.type === 'gun') {
        const big = r.type === 'cannon';
        GX.spawn('muzzle', muzzle.x, muzzle.y, { scale: big ? 1 : 0.6, fps: 20 });
        GX.spawn('smoke', A.x - ux * 6, A.y - 10, { scale: big ? 1 : 0.7, vy: -10, fps: 9 });
        S.play(big ? 'cannon' : 'gun', { vol: big ? 1 : 0.8 });
        if (big) GX.shake(2, 160);
        await GX.shoot('ball', muzzle, target, (big ? 170 + 70 * dist : 120 + 40 * dist) / spd(), big ? 14 + 8 * dist : 6);
      } else if (r.type === 'arrow') {
        S.play('arrow'); await GX.shoot('arrow', muzzle, target, (150 + 60 * dist) / spd(), 10 + 8 * dist);
      } else {   // 돌격(거북선)·등선(일본 배가 붙어 올라탐)
        S.play(r.type === 'ram' ? 'ram' : 'board'); await lunge(a, t, true);
      }
    }
    if (!r.hit) {
      if (!fast()) { GX.spawn('splash', target.x, target.y - 10, { fps: 14 }); S.play('miss'); }
      fx.push({ kind: 'num', text: '빗나감', color: '#e8f2ff', x: T.x - 20, y: T.y - 16, t0: performance.now(), dur: 900 });
      await wait(fast() ? 60 : 420); hpWin(null); return;
    }
    if (!fast()) {
      GX.spawn('boom', T.x + (Math.random() * 8 - 4), T.y - 6, { fps: 16, scale: r.crit ? 1.3 : 1 });
      S.play('hit', { vol: r.crit ? 1 : 0.85 }); GX.shake(r.crit ? 8 : 3, r.crit ? 380 : 220);
    }
    t._flash = performance.now() + 260;
    GX.number('-' + r.dmg, T.x, T.y - 30, r.crit ? 'crit' : 'dmg');
    hpWinUpdate(t);
    await wait(fast() ? 80 : 520);
    if (r.kill) {
      anim.set(t.uid + ':sink', performance.now()); S.play('sink');
      if (!fast()) { GX.spawn('fire', T.x, T.y - 14, { loop: true, fps: 10, until: performance.now() + 900 }); GX.spawn('bubbles', T.x, T.y, { fps: 7, delay: 300 }); }
      await wait(fast() ? 200 : 900);
    }
    hpWin(null);
  }
  async function playExtras(list) {
    for (const ev of list) {
      if (ev.exp && ev.exp.gain) { const u = B.units.find(x => x.uid === ev.exp.uid); const c = center(u); fx.push({ kind: 'num', text: `경험 +${ev.exp.gain}`, color: '#9fd8ff', x: c.x - 28, y: c.y - 24, t0: performance.now(), dur: 900 }); }
      if (ev.levelUp) {
        const u = B.units.find(x => x.uid === ev.levelUp.uid); S.play('levelup');
        const b = ev.levelUp.before, a = ev.levelUp.after; const row = (k, n) => `<div>${n}</div><div>${b[k]}</div><div class="up">→ ${a[k]} (+${a[k] - b[k]})</div>`;
        const gr = k => { const o = E.gradeOf(u, k); return ` <span class="small">[${o.g}${o.shift === 'up' ? '↑' : o.shift === 'down' ? '↓' : ''}]</span>`; };
        const row2 = (k, n) => `<div>${n}${k === 'mhp' ? '' : gr(k)}</div><div>${b[k]}</div><div class="up">→ ${a[k]} (+${a[k] - b[k]})</div>`;
        await modal(`<h2>${u.name} 레벨 업! Lv ${ev.levelUp.lv}</h2><div class="stat-up">${row2('mhp', '병력')}${row2('atk', '공격')}${row2('def', '방어')}${row2('spi', '정신')}${row2('agi', '순발')}${row2('mor', '사기')}</div><p class="small">[등급] S=+4 A=+3 B=+2 C=+1 / ↑↓ = 기본 능력 덕에 병과 등급보다 오르거나 내려간 것</p>`);
      }
      if (ev.equipUp) {
        const u = B.units.find(x => x.uid === ev.equipUp.uid); S.play('treasure');
        toast(`${u.name}의 ${ev.equipUp.slot === 'weapon' ? '무기' : '방어구'} 「${ev.equipUp.name}」 Lv ${ev.equipUp.lv}!`, 1800); await wait(600);
      }
    }
  }

  /* ── 행동 처리 ── */
  async function doAttack(a, t) {
    ui.busy = true; hideMenu(); ui.atk = [];
    if (E.inNarrow(B, a.x, a.y) && a.side === 'player') B.flags.foughtInNarrow = true;
    const res = E.attack(B, a, t);
    for (const r of res) if (r.attacker) await playStrike(r);
    await playExtras(res.filter(r => !r.attacker));
    // 조건형 보물(조조전식): 맵의 awards 중 '특정 장수가 특정 배를 격파'
    for (const aw of (B.map.awards || []).filter(w => w.when === 'kill')) {
      if (a.id === aw.by && !t.alive && (!aw.family || t.family === aw.family) && !B.flags.awards.includes(aw.item)) {
        B.flags.awards.push(aw.item); S.play('treasure');
        await modal(`<h2>${aw.title}</h2><p>${aw.text}</p>${aw.note ? `<p class="small">${aw.note}</p>` : ''}`);
      }
    }
    await afterAction(a);
  }
  async function doStrategy(u, name, t) {
    ui.busy = true; hideMenu(); ui.atk = [];
    const s = D.strategies[name];
    if (name === '학익진') await say(D.scenes.hakik);
    const res = E.castStrategy(B, u, name, t);
    const c = center(t), U = center(u);
    if (t !== u) face(u, t);
    if (s.kind === 'damage') {   // 화공: 불화살 세 대 → 불길
      S.play('arrow');
      for (let i = 0; i < 3; i++) setTimeout(() => GX.shoot('fire', { x: U.x, y: U.y - 8 }, { x: c.x + (i - 1) * 8, y: c.y - 6 }, 380 / spd(), 26), i * 90);
      await wait(520); S.play('fire');
      GX.spawn('fire', c.x, c.y - 12, { loop: true, fps: 10, until: performance.now() + 1100 });
    }
    if (s.kind === 'heal') { S.play('heal'); GX.spawn('heal', c.x, c.y - 10, { fps: 10 }); GX.spawn('heal', c.x + 8, c.y - 4, { fps: 10, delay: 150 }); }
    if (s.kind === 'formation') {
      S.play('buff'); fx.push({ kind: 'ring', x: c.x, y: c.y, r: CELL * 4.5, t0: performance.now(), dur: 1100 });
      for (const e of res.effects) { const tu = B.units.find(x => x.uid === e.uid); if (tu) { const cc = center(tu); GX.spawn('heal', cc.x, cc.y - 8, { fps: 9, delay: 200 }); } }
      await cutin(u, '학익진!');
    }
    if (s.kind === 'confuse' || s.kind === 'smoke') {
      S.play('fire', { vol: 0.4, rate: 0.6 });
      for (let i = 0; i < 4; i++) GX.spawn('smoke', c.x + (Math.random() - .5) * 50, c.y + (Math.random() - .5) * 30, { delay: i * 90, fps: 7, scale: 1.4 });
    }
    await wait(600);
    for (const e of res.effects) {
      if (!e.uid) continue; const tu = B.units.find(x => x.uid === e.uid); const cc = center(tu);
      if (e.dmg) { GX.number('-' + e.dmg, cc.x, cc.y - 30, 'dmg'); tu._flash = performance.now() + 260; GX.shake(3, 200); }
      else if (e.heal) GX.number('+' + e.heal, cc.x, cc.y - 30, 'heal');
      else fx.push({ kind: 'num', text: e.miss ? '실패' : (e.buff || e.status), color: e.miss ? '#ddd' : '#ffe08a', x: cc.x - 22, y: cc.y - 14, t0: performance.now(), dur: 1000 });
      if (e.kill) { anim.set(tu.uid + ':sink', performance.now()); S.play('sink'); }
    }
    await wait(700);
    await playExtras(res.effects.filter(e => e.exp || e.levelUp));
    await afterAction(u);
  }
  async function doItem(u, name, t) {
    ui.busy = true; hideMenu(); ui.atk = [];
    E.useItem(B, u, name, t); S.play('heal'); toast(`${t.name}: ${name} 사용`);
    { const c = center(t); GX.spawn('heal', c.x, c.y - 10, { fps: 10 }); }
    await wait(500); await afterAction(u);
  }
  async function finishAction(u) { ui.busy = true; hideMenu(); await afterAction(u); }

  async function afterAction(u) {
    if (u.alive) {
      u.acted = true;
      const found = E.checkTreasure(B, u);
      if (found) { S.play('treasure'); await modal(`<h2>보물 발견!</h2><p>${u.name}이(가) 「${found}」을(를) 얻었습니다.</p><p class="small">${D.items[found].desc}</p>`); }
    }
    ui = { ...ui, mode: 'idle', sel: null, cells: [], atk: [], busy: false };
    await checkEvents();
    if (await checkOutcome()) return;
    if (!B.units.some(x => x.alive && x.side === 'player' && !x.acted)) { await wait(250); endTurn(true); }
  }

  async function checkEvents() {
    const lure = E.lureCheck(B);
    if (lure) { await say(D.scenes[lure]); }
    if (typeof B.flags.bossLow !== 'object') B.flags.bossLow = {};   // v0.2 저장 호환
    const yi = B.units.find(x => x.id === 'yi_sunsin');
    if (!B.flags.crisis && yi && yi.alive && yi.hp < yi.mhp * 0.35) { B.flags.crisis = true; AU.bgm('crisis'); }
    const bl = (B.map.scenes && B.map.scenes.bossLow) || {};
    for (const boss of B.units.filter(x => x.boss && x.alive)) {
      if (!B.flags.bossLow[boss.uid] && boss.hp < boss.mhp * 0.3 && bl[boss.id]) { B.flags.bossLow[boss.uid] = true; if (!B.flags.crisis) { B.flags.crisis = true; AU.bgm('crisis'); } await say(D.scenes[bl[boss.id]]); }
    }
  }
  async function checkOutcome() {
    const o = E.outcome(B); if (!o) return false;
    ui.busy = true;
    hideMenu(); hideForecast();
    const sc = B.map.scenes || {};
    if (o === 'win') { AU.bgm('victory'); AU.amb(null); S.play('win'); await say(D.scenes[B.flags.sunset && sc.sunset ? sc.sunset : sc.victory]); await chapterWin(); }
    else { AU.bgm('defeat'); AU.amb(null); await say(D.scenes.defeat); await resultScreen(false); }
    return true;
  }

  /* ── 턴 진행 ── */
  async function endTurn(skipAsk) {
    if (ui.busy || !B || B.phase !== 'player') return;
    const left = B.units.filter(u => u.alive && u.side === 'player' && !u.acted).length;
    if (left && skipAsk !== true && SET.confirmEnd) { const ok = await modal(`<h2>턴 종료</h2><p>아직 움직이지 않은 장수가 ${left}명 있습니다. 턴을 끝낼까요?</p>`, [{ label: '턴 종료', v: true }, { label: '취소', v: false }]); if (!ok) return; }
    ui = { ...ui, mode: 'enemyTurn', sel: null, cells: [], atk: [], busy: true }; hideMenu(); hideForecast();
    await phaseBanner('우군 차례', 'ally'); showHeals(E.startPhase(B, 'ally')); updateTop(); await runAI('ally');
    if (await checkOutcome()) return;
    const lure = E.lureCheck(B); if (lure) await say(D.scenes[lure]);
    await phaseBanner('적군 차례', 'enemy'); showHeals(E.startPhase(B, 'enemy')); updateTop(); await runAI('enemy');
    if (await checkOutcome()) return;
    B.turn++;
    if (await checkOutcome()) return;
    showHeals(E.startPhase(B, 'player')); updateTop(); await phaseBanner(`제 ${B.turn} 턴 · 아군 차례`, 'player');
    await doReinforce();
    ui = { ...ui, mode: 'idle', busy: false };
  }
  async function doReinforce() {
    const arr = E.reinforce(B); if (!arr.length) return;
    for (const u of arr) { const c = center(u); fx.push({ kind: 'ring', x: c.x, y: c.y, r: CELL * 1.5, t0: performance.now(), dur: 900 }); }
    S.play('phase'); await wait(500);
    if (arr.scene) await say(D.scenes[arr.scene]);
  }
  function showHeals(list) { for (const h of list || []) { const u = B.units.find(x => x.uid === h.uid); const c = center(u); fx.push({ kind: 'num', text: '+' + h.heal, color: '#8fff8f', x: c.x - 18, y: c.y - 8, t0: performance.now(), dur: 1100 }); } }
  async function phaseBanner(t, side) {
    if (side === 'enemy') AU.bgm(B && B.flags.crisis ? 'crisis' : 'enemy'); else AU.bgm(B && B.flags.crisis ? 'crisis' : 'battle');
    if (SET.speed === 'skip' && side !== 'player') return;
    S.play(side === 'enemy' ? 'gong' : 'drum'); const el = $('phaseBand'); el.innerHTML = `<span>${t}</span>`; el.className = side || ''; el.classList.remove('hidden');
    await wait(900); el.classList.add('hidden');
  }
  async function runAI(side) {
    const list = B.units.filter(u => u.alive && u.side === side && !u.acted);
    list.sort((a, b) => a.range[1] - b.range[1]);
    for (const u of list) {
      if (!u.alive || u.acted) continue;
      const plan = E.planAI(B, u);
      showUnitInfo(u); ui.hover = { x: u.x, y: u.y };
      if (plan.cell.x !== u.x || plan.cell.y !== u.y) { await animateMove(u, plan.cell); u.x = plan.cell.x; u.y = plan.cell.y; }
      if (plan.target && plan.target.alive) {
        const res = E.attack(B, u, plan.target);
        for (const r of res) if (r.attacker) await playStrike(r);
        await playExtras(res.filter(r => !r.attacker));
      } else await wait(80);
      u.acted = true;
      await checkEvents();
      if (E.outcome(B)) return;
    }
  }
  function nextUnit() {
    const list = B.units.filter(u => u.alive && u.side === 'player' && !u.acted); if (!list.length) return;
    const i = (list.indexOf(ui.sel) + 1) % list.length; selectUnit(list[i]);
  }

  /* ── 결과·사료 카드·퀴즈 ── */
  async function resultScreen(win) {
    const r = await modal('<h2>패배</h2><p>다시 도전하시겠습니까? (출진 장수·장비는 그대로입니다)</p>', [{ label: '다시 도전', v: 'retry' }, ...(curChapter().camp ? [{ label: '진중으로', v: 'camp' }] : []), { label: '타이틀로', v: 'title' }]);
    if (r === 'retry') return startBattle(null);
    if (r === 'camp') return runChapter(CP.chapter, { skipPre: true });
    return toTitle();
  }
  const curChapter = () => D.chapters[CP ? CP.chapter : 0];
  /* 추가 목표 판정 (맵의 bonusChecks) */
  const BONUS = {
    outsideNarrow: () => [!B.flags.foughtInNarrow, `${B.map.narrow ? B.map.narrow.name : '좁은 물길'} 밖에서 싸우기`],
    early: () => [B.turn <= B.map.earlyTurn && !B.flags.sunset, `${B.map.earlyTurn}턴 안에 승리 (${B.turn}턴${B.flags.sunset ? ', 해 질 녘' : ''})`],
    treasure: () => { const n = B.treasures.filter(t => t.found).length; return [n > 0, `숨은 보물 ${n}/${B.treasures.length}`]; },
    noRetreat: () => { const n = B.units.filter(u => u.side === 'player' && !u.alive).length; return [n === 0, `아군 퇴각 ${n}명`]; },
  };
  /* 장 승리: 뒷이야기 → 선택지 → 결과(보물·성장 기록) → 사료 카드 → 퀴즈 → 다음 장 */
  async function chapterWin() {
    const ch = curChapter();
    if (ch.post) {
      const C = D.choices[ch.post];
      const v = await modal(`<h2>선택</h2><p>${C.q}</p>`, C.options.map(o => ({ label: o.label, v: o.v })));
      CP.flags[ch.post] = v; saveCP();
      show('scene'); await say(D.scenes[C.options.find(o => o.v === v).scene]);
    }
    show('scene'); await say(D.scenes[ch.after]); show('battle');
    // 추가 목표·보물
    const checks = (B.map.bonusChecks || []).map(k => BONUS[k]());
    const okKeys = (B.map.bonusChecks || []).filter((k, i) => checks[i][0]);
    for (const aw of (B.map.awards || [])) if (aw.when !== 'kill' && okKeys.includes(aw.when) && !B.flags.awards.includes(aw.item)) B.flags.awards.push(aw.item);
    const loot = [...B.flags.awards];
    // 캠페인 기록: 장수 성장(레벨·경험·장비), 남은 도구는 보급 창고로, 보물도 창고로
    CP.roster = E.exportRoster(B, CP.roster);
    for (const u of B.units) if (u.side === 'player') for (const [n, c] of Object.entries(u.items || {})) addItem(CP.items, n, c);
    for (const n of loot) addItem(CP.items, n, 1);
    CP.bags = {};
    const sunk = B.units.filter(u => u.side === 'enemy' && !u.alive).length, total = B.units.filter(u => u.side === 'enemy').length;
    await modal(`<h2>승리! ${B.map.title}</h2><p>격파한 적 부대 ${sunk}/${total} · 걸린 턴 ${Math.min(B.turn, B.map.turnLimit)}</p><h3>추가 목표</h3><ul>${checks.map(c => `<li>${c[0] ? '✔' : '✘'} ${c[1]}</li>`).join('')}</ul>${loot.length ? `<h3>얻은 보물</h3><ul>${loot.map(n => `<li><b>${n}</b> — ${D.items[n].desc}</li>`).join('')}</ul><p class="small">보물은 진중의 「장비·보물」에서 장수에게 달 수 있습니다.</p>` : ''}${ch.plan ? `<p class="small">고른 작전: ${B.flags.plan === 'lure' ? '견내량 밖으로 꾀어내기 (실제 이순신의 선택)' : '곧장 견내량으로 쳐들어가기 (실제와 다른 선택)'}</p>` : ''}`, [{ label: '실제 역사는?', v: 1 }]);
    const sc = D.sourceCards[ch.source];
    await modal(`<h2>${sc.title}</h2><ul>${sc.lines.map(l => `<li>${l}</li>`).join('')}</ul><p class="small">${sc.game}</p><div class="src">${sc.source}</div>`, [{ label: '역사 퀴즈 풀기', v: 1 }]);
    const Q = D.quiz[ch.quiz]; let score = 0; const got = [];
    for (const q of Q) {
      const pick = await new Promise(res => {
        $('modalBody').innerHTML = `<h2>역사 퀴즈</h2><p style="font-size:17px">${glossify(q.q)}</p>` + q.a.map((a, i) => `<button class="quiz-a" data-i="${i}">${i + 1}. ${a}</button>`).join('');
        $('modalBtns').innerHTML = ''; $('modal').classList.remove('hidden');
        $('modalBody').querySelectorAll('.quiz-a').forEach(b => b.onclick = () => res(+b.dataset.i));
      });
      const btns = $('modalBody').querySelectorAll('.quiz-a'); btns[q.ok].classList.add('ok'); if (pick !== q.ok) btns[pick].classList.add('no'); else { score++; if (q.reward) { addItem(CP.items, q.reward, 1); got.push(q.reward); } }
      S.play(pick === q.ok ? 'treasure' : 'miss');
      await new Promise(res => { const p = document.createElement('p'); p.className = 'small'; p.style.fontSize = '15px'; p.innerHTML = `${pick === q.ok ? '⭕ 정답!' : '❌ 아쉬워요.'} ${q.why || ''}`; $('modalBody').appendChild(p); const bx = $('modalBtns'); bx.innerHTML = ''; const bt = document.createElement('button'); bt.textContent = '다음'; bt.onclick = res; bx.appendChild(bt); });
    }
    CP.score[ch.id] = score; CP.cleared = [...new Set([...CP.cleared, ch.id])];
    const nextIdx = CP.chapter + 1, hasNext = nextIdx < D.chapters.length;
    CP.chapter = hasNext ? nextIdx : CP.chapter; CP.stage = hasNext ? 'pre' : 'done'; CP.plan = null; saveCP();
    try { localStorage.removeItem('isunsin_quick'); } catch (e) { }
    const gotTxt = got.length ? `<p>정답 보상이 보급 창고에 들어갔습니다: ${Object.entries(got.reduce((m, n) => (m[n] = (m[n] || 0) + 1, m), {})).map(([n, c]) => `${n} ×${c}`).join(', ')}</p>` : '<p>사료 카드를 다시 읽어 보면 정답을 찾을 수 있어요.</p>';
    if (hasNext) {
      const go = await modal(`<h2>퀴즈 결과 ${score}/${Q.length}</h2>${gotTxt}<p class="small">기록을 저장했습니다. 다음 장: ${D.chapters[nextIdx].title}</p>`, [{ label: '다음 장으로', v: true }, { label: '타이틀로', v: false }]);
      return go ? runChapter(nextIdx) : toTitle();
    }
    await modal(`<h2>퀴즈 결과 ${score}/${Q.length}</h2>${gotTxt}<p class="small">체험판은 여기까지입니다. 다음 장: ${ch.next || '준비 중'}</p>`, [{ label: '타이틀로', v: 1 }]);
    toTitle();
  }

  /* ── 장수 목록 (조조전식 표) ── */
  function roster() {
    if (!B) return;
    setTimeout(() => $('modalBody').querySelectorAll('tr.pick').forEach(tr => tr.onclick = () => {
      const u = B.units.find(x => x.uid === tr.dataset.uid); $('modal').classList.add('hidden');
      ui.hover = { x: u.x, y: u.y }; showUnitInfo(u); showTerrain(u.x, u.y);
      if (u.side === 'player' && !u.acted && B.phase === 'player' && ui.mode === 'idle') selectUnit(u);
    }), 0);
    const rows = B.units.filter(u => u.side !== 'enemy').map(u => {
      const g = k => `${u[k]}<sup>${E.gradeOf(u, k).g}${E.gradeOf(u, k).shift === 'up' ? '↑' : E.gradeOf(u, k).shift === 'down' ? '↓' : ''}</sup>`;
      return `<tr class="${u.alive ? '' : 'dead'} ${u.alive ? 'pick' : ''}" data-uid="${u.uid}"><td>${u.name}${u.side === 'ally' ? ' <span class="small">(우군)</span>' : ''}</td><td>${E.className(u)}</td><td>${u.lv}</td><td>${u.exp}</td><td>${u.hp}/${u.mhp}</td><td>${u.mp}/${u.mmp}</td><td>${g('atk')}</td><td>${g('def')}</td><td>${g('spi')}</td><td>${g('agi')}</td><td>${g('mor')}</td><td>${u.weapon.name} ${u.weapon.lv}<span class="small">(${u.weapon.exp})</span></td><td>${u.armor.name} ${u.armor.lv}<span class="small">(${u.armor.exp})</span></td><td>${u.acc || '-'}</td></tr>`;
    }).join('');
    modal(`<h2>장수 목록</h2><table class="roster"><tr><th>이름</th><th>병과</th><th>Lv</th><th>경험</th><th>병력</th><th>책략</th><th>공격</th><th>방어</th><th>정신</th><th>순발</th><th>사기</th><th>무기</th><th>방어구</th><th>보조</th></tr>${rows}</table>
      <p class="small">줄을 누르면 그 장수로 이동합니다(아직 움직이지 않은 아군이면 바로 선택). 위 작은 글자 = 성장 등급(S+4·A+3·B+2·C+1). ↑↓는 기본 능력(무력·통솔·지력·민첩·운)이 높거나 낮아 병과 등급에서 오르내린 것. 장비는 쓸수록 경험(괄호)이 쌓여 100이면 레벨업(일반 최대 3, 보물 최대 9).</p>`);
  }

  /* ── 도감 ── */
  function codex() {
    const gl = Object.entries(D.glossary).map(([k, v]) => `<div class="gl-item"><b>${k}</b> — ${v}</div>`).join('');
    const ofs = [...PLAYER_IDS, 'won_gyun', 'wakisaka', 'kuki', 'kato'].map(k => `<div class="gl-item"><b>${D.officers[k].name}</b> — ${D.officers[k].note}</div>`).join('');
    const st = Object.entries(D.strategies).map(([k, v]) => `<div class="gl-item"><b>${v.fantasy ? '✦' : ''}${k}</b> — ${v.desc}</div>`).join('');
    modal(`<h2>도감</h2><h3>인물</h3>${ofs}<h3>낱말</h3>${gl}<h3>책략</h3>${st}<h3>상성 (받는 피해)</h3><p class="small">판옥선 포격은 일본 배에 강하고(×1.25~1.5), 일본 배는 가까이 붙어 '등선 공격'을 하면 판옥선에 강합니다(×1.3). 거북선은 덮개 덕분에 등선 공격을 거의 받지 않습니다(×0.6). 판옥선은 사거리 2~3이라 바로 붙은 적에게 반격하지 못하니 거리를 지키세요.</p><h3>전투 규칙 (조조전과 같은 구조)</h3><ul><li>피해 = (공격력 − 방어력)÷2 + 레벨 + 25 를 바탕으로, 상성·지형·학익진 등을 곱함</li><li>명중·쌍격은 순발력의 '비율', 필살은 사기의 '비율'로 정해짐(2배 이상 차이 나면 크게 오름)</li><li>반격은 피해 80%, 반격에는 쌍격 없음. 혼란에 빠진 적은 반격 못 하고 공격이 반드시 맞음</li><li>지형에 따라 능력이 90~110%로 바뀜. 포구에서는 매 턴 병력 15% 회복. 안골포의 「포구 안(얕은 물)」에서는 기슭에 기댄 일본 배가 110%, 판옥선이 95%</li><li>경험치: 공격 8(레벨 차 보정), 적을 쓰러뜨리면 ×4, 적 대장이면 다시 ×2 — 막타를 누구에게 줄지 생각하세요</li><li>장비는 쓸수록 경험이 쌓여 레벨업(무기: 맞히면 +3, 방어구: 맞으면 +4). 보물 무기는 최대 9레벨</li><li>장수는 장과 장 사이에 레벨·장비를 그대로 이어 갑니다. 퇴각한 장수도 다음 장에 다시 나옵니다</li></ul>`);
  }

  /* ── 진중(장 사이 거점): 출진 장수·장비·도구 ── */
  const rosterOf = id => (CP.roster[id] = CP.roster[id] || (() => { const eq = E.defaultEquip(D.officers[id].cls); return { lv: D.officers[id].lv, exp: 0, weapon: eq.weapon, armor: eq.armor, acc: null }; })());
  const campUnit = id => E.makeUnit({ id, side: 'player', x: 0, y: 0 }, diff, CP.roster[id]);
  const sortiePool = m => PLAYER_IDS.filter(id => !(m.sortieLocked || []).includes(id));
  function defaultSortie(m) { const fixed = m.sortieFixed || []; return [...fixed, ...sortiePool(m).filter(id => !fixed.includes(id))].slice(0, m.sortieMax || m.deploy.length); }
  const bagCount = id => Object.values(CP.bags[id] || {}).reduce((a, b) => a + b, 0);
  function campHtml(ch, m) {
    const names = CP.sortie.map(id => D.officers[id].name).join(', ');
    const locked = (m.sortieLocked || []).map(id => D.officers[id].name);
    const inv = Object.entries(CP.items).filter(([, c]) => c > 0).map(([n, c]) => `${n} ×${c}`).join(', ') || '비어 있음';
    return `<h2>진중 <span class="small">${ch.part} · 다음 싸움: ${ch.title}</span></h2>
      <p>출진 (${CP.sortie.length}/${m.sortieMax}): <b>${names}</b>${locked.length ? `<br><span class="small">증원으로 합류: ${locked.join(', ')}</span>` : ''}</p>
      <p>보급 창고: ${inv}</p>
      <p class="small">조조전처럼 싸움 전에 나갈 장수를 고르고, 보물을 달고, 도구를 나누어 줍니다. 모든 출진 장수는 군량 1개를 기본으로 받습니다.</p>`;
  }
  async function camp(ch) {
    const m = D.maps[ch.map];
    show('scene'); setSceneBg('camp_night'); AU.bgm('camp');
    PLAYER_IDS.forEach(rosterOf);
    const pool = sortiePool(m);
    if (!CP.sortie || CP.sortie.some(id => !pool.includes(id)) || CP.sortie.length > m.sortieMax) CP.sortie = defaultSortie(m);
    saveCP();
    while (true) {
      const r = await modal(campHtml(ch, m), [{ label: '출진 장수', v: 'sortie' }, { label: '장비·보물', v: 'equip' }, { label: '도구 나누기', v: 'bag' }, { label: '장수 목록', v: 'list' }, { label: '출진!', v: 'go' }, { label: '타이틀로', v: 'title' }]);
      if (r === 'go' || r === 'title') { saveCP(); return r; }
      if (r === 'sortie') await campSortie(m);
      if (r === 'equip') await campEquip();
      if (r === 'bag') await campBag();
      if (r === 'list') await campList();
      saveCP();
    }
  }
  async function campSortie(m) {
    const fixed = m.sortieFixed || [];
    const rows = sortiePool(m).map(id => { const u = campUnit(id); return `<label class="setting-row"><input type="checkbox" data-id="${id}" ${CP.sortie.includes(id) ? 'checked' : ''} ${fixed.includes(id) ? 'disabled' : ''}> <b style="min-width:70px">${u.name}</b> <span class="small">${E.className(u)} Lv${u.lv} · 병력 ${u.mhp} · 공 ${u.atk} 방 ${u.def}${fixed.includes(id) ? ' · 반드시 출진' : ''}</span></label>`; }).join('');
    const p = modal(`<h2>출진 장수 고르기 <span class="small">최대 ${m.sortieMax}명</span></h2>${rows}<p class="small">포구 안은 좁아 한꺼번에 많이 들어갈 수 없습니다. 치고 물러날 배, 회복을 맡을 배를 섞어 고르세요.</p>`, [{ label: '정하기', v: 1 }]);
    const boxes = [...$('modalBody').querySelectorAll('input[data-id]')];
    boxes.forEach(b => b.onchange = () => { const n = boxes.filter(x => x.checked).length; if (n > m.sortieMax) { b.checked = false; toast(`최대 ${m.sortieMax}명까지 나갈 수 있어요`); } });
    await p;
    CP.sortie = [...fixed, ...boxes.filter(b => b.checked && !fixed.includes(b.dataset.id)).map(b => b.dataset.id)];
  }
  async function campEquip() {
    CP.gearLv = CP.gearLv || {};
    const render = () => {
      const rows = PLAYER_IDS.map(id => {
        const r = rosterOf(id), u = campUnit(id), fam = D.classes[u.cls].family;
        const ws = [r.weapon.name, ...(r.stash ? [r.stash.name] : []), ...Object.keys(CP.items).filter(n => CP.items[n] > 0 && D.items[n].kind === 'weapon' && D.items[n].families.includes(fam))];
        const as = ['', ...(r.acc ? [r.acc] : []), ...Object.keys(CP.items).filter(n => CP.items[n] > 0 && D.items[n].kind === 'acc' && (!D.items[n].only || D.items[n].only.includes(id)))];
        const opt = (list, cur) => [...new Set(list)].map(n => `<option value="${n}" ${n === (cur || '') ? 'selected' : ''}>${n || '없음'}</option>`).join('');
        return `<tr><td>${u.name}</td><td>${E.className(u)} Lv${u.lv}</td><td><select data-w="${id}">${opt(ws, r.weapon.name)}</select> <span class="small">Lv${r.weapon.lv}</span></td><td><select data-a="${id}">${opt(as, r.acc)}</select></td><td class="small">공 ${u.atk} 방 ${u.def} 정 ${u.spi} 순 ${u.agi} 사 ${u.mor}</td></tr>`;
      }).join('');
      $('modalBody').innerHTML = `<h2>장비·보물</h2><table class="roster"><tr><th>장수</th><th>병과</th><th>무기</th><th>보조(보물)</th><th>능력</th></tr>${rows}</table><p class="small">보물 무기(총통)는 판옥선 계열만 실을 수 있습니다. 보물을 떼면 보급 창고로 돌아가고, 쌓인 레벨은 그대로 남습니다.</p>`;
      $('modalBody').querySelectorAll('select[data-w]').forEach(sel => sel.onchange = () => { setWeapon(sel.dataset.w, sel.value); render(); });
      $('modalBody').querySelectorAll('select[data-a]').forEach(sel => sel.onchange = () => { setAcc(sel.dataset.a, sel.value); render(); });
    };
    const p = modal('', [{ label: '닫기', v: 1 }]); render(); await p;
  }
  function setWeapon(id, name) {
    const r = rosterOf(id); if (r.weapon.name === name) return;
    const cur = r.weapon;
    if (D.items[cur.name] && D.items[cur.name].treasure) { CP.gearLv[cur.name] = { lv: cur.lv, exp: cur.exp }; addItem(CP.items, cur.name, 1); }
    else r.stash = cur;                                  // 원래 무기는 장수가 보관
    if (r.stash && r.stash.name === name) { r.weapon = r.stash; delete r.stash; }
    else { CP.items[name]--; r.weapon = { name, ...(CP.gearLv[name] || { lv: 1, exp: 0 }) }; }
  }
  function setAcc(id, name) {
    const r = rosterOf(id); if ((r.acc || '') === name) return;
    if (r.acc) addItem(CP.items, r.acc, 1);
    r.acc = name || null; if (name) CP.items[name]--;
  }
  async function campBag() {
    const uses = () => Object.keys(D.items).filter(n => D.items[n].kind === 'use');
    const render = () => {
      const head = uses().map(n => `<th>${n} <span class="small">(창고 ${CP.items[n] || 0})</span></th>`).join('');
      const rows = CP.sortie.map(id => `<tr><td>${D.officers[id].name} <span class="small">${bagCount(id)}/3</span></td>${uses().map(n => `<td><button data-m="${id}|${n}">−</button> ${(CP.bags[id] || {})[n] || 0} <button data-p="${id}|${n}">＋</button></td>`).join('')}</tr>`).join('');
      $('modalBody').innerHTML = `<h2>도구 나누기</h2><table class="roster"><tr><th>출진 장수</th>${head}</tr>${rows}</table><p class="small">한 장수가 더 가져갈 수 있는 도구는 3개까지(기본 군량 1개는 따로). 쓰지 않은 도구는 싸움이 끝나면 창고로 돌아옵니다.</p>`;
      $('modalBody').querySelectorAll('button[data-p]').forEach(b => b.onclick = () => { const [id, n] = b.dataset.p.split('|'); if (!(CP.items[n] > 0)) return toast('창고에 없습니다'); if (bagCount(id) >= 3) return toast('3개까지 가져갈 수 있어요'); CP.items[n]--; CP.bags[id] = CP.bags[id] || {}; addItem(CP.bags[id], n, 1); render(); });
      $('modalBody').querySelectorAll('button[data-m]').forEach(b => b.onclick = () => { const [id, n] = b.dataset.m.split('|'); const bg = CP.bags[id] || {}; if (!(bg[n] > 0)) return; bg[n]--; if (!bg[n]) delete bg[n]; addItem(CP.items, n, 1); render(); });
    };
    // 출진에서 빠진 장수의 짐은 창고로
    for (const id of Object.keys(CP.bags)) if (!CP.sortie.includes(id)) { for (const [n, c] of Object.entries(CP.bags[id])) addItem(CP.items, n, c); delete CP.bags[id]; }
    const p = modal('', [{ label: '닫기', v: 1 }]); render(); await p;
  }
  async function campList() {
    const rows = PLAYER_IDS.map(id => {
      const u = campUnit(id); const gd = k => `${u[k]}<sup>${E.gradeOf(u, k).g}</sup>`;
      return `<tr><td>${u.name}</td><td>${E.className(u)}</td><td>${u.lv}</td><td>${u.exp}</td><td>${u.mhp}</td><td>${u.mmp}</td><td>${gd('atk')}</td><td>${gd('def')}</td><td>${gd('spi')}</td><td>${gd('agi')}</td><td>${gd('mor')}</td><td>${u.weapon.name} ${u.weapon.lv}</td><td>${u.armor.name} ${u.armor.lv}</td><td>${u.acc || '-'}</td></tr>`;
    }).join('');
    await modal(`<h2>장수 목록</h2><table class="roster"><tr><th>이름</th><th>병과</th><th>Lv</th><th>경험</th><th>병력</th><th>책략</th><th>공격</th><th>방어</th><th>정신</th><th>순발</th><th>사기</th><th>무기</th><th>방어구</th><th>보조</th></tr>${rows}</table>`);
  }

  /* ── 장 흐름 ── 이야기 → (군의) → (진중) → 전투 전 화면 → 전투 */
  async function runChapter(i, opts) {
    opts = opts || {};
    CP.chapter = i; const ch = D.chapters[i]; diff = CP.diff || diff;
    if (!opts.skipPre) { CP.stage = 'pre'; saveCP(); show('scene'); setSceneBg('base'); await say(D.scenes[ch.pre]); }
    if (ch.plan && !(opts.skipPre && CP.plan)) {
      const P = D.plans[ch.plan];
      const v = await modal(`<h2>군의(작전 회의)</h2><p>${P.q}</p>`, P.options.map(o => ({ label: o.label, v: o.v })));
      CP.plan = v; await say(D.scenes[P.options.find(o => o.v === v).scene]);
    }
    CP.stage = 'camp'; saveCP();
    if (ch.camp && (await camp(ch)) === 'title') return toTitle();
    await briefing(ch);
    startBattle(null);
  }
  async function briefing(ch) {
    const m = D.maps[ch.map];
    await modal(`<h2>${m.title}</h2><p>${m.date}</p><h3>승리 조건</h3><p>${m.win}</p><h3>패배 조건</h3><p>${m.lose}</p><h3>추가 목표</h3><ul>${m.bonus.map(b => `<li>${b}</li>`).join('')}</ul>${(m.treasures || []).some(t => t.hint) ? `<h3>떠도는 소문</h3><ul>${m.treasures.filter(t => t.hint).map(t => `<li>${t.hint}</li>`).join('')}</ul>` : ''}<p class="small">난이도: ${E.DIFF[diff].label} · 숨은 보물은 그 칸에서 행동을 마치면 얻습니다.</p>`, [{ label: '출진', v: 1 }]);
  }

  /* ── 시작 ── */
  async function startBattle(saved) {
    if (saved) {
      diff = saved.diff; B = saved;
      if (!CP) CP = loadCP() || newCP(diff);
      const ci = chapterOf(B.mapId); if (ci >= 0) CP.chapter = ci;
    } else {
      const ch = curChapter(), m = D.maps[ch.map];
      const R = {};
      for (const id of PLAYER_IDS) { const items = { '군량': 1 }; for (const [n, c] of Object.entries((CP.bags || {})[id] || {})) addItem(items, n, c); R[id] = { ...(CP.roster[id] || {}), items }; }
      B = E.newBattle(ch.map, diff, { plan: CP.plan || 'lure', roster: R, sortie: m.deploy ? CP.sortie : null });
    }
    if (!IMG['map_' + B.mapId] && B.map.image) await loadImg('map_' + B.mapId, B.map.image);
    cv.width = B.map.w * CELL; cv.height = B.map.h * CELL; g.imageSmoothingEnabled = false;
    GX.initGlints(B.map, CELL); GX.clearParts(); curBg = null;
    AU.bgm(B.flags.crisis ? 'crisis' : 'battle'); AU.amb('amb_sea');
    show('battle'); updateTop(); ui = { mode: 'idle', sel: null, cells: [], atk: [], hover: null, danger: false, busy: false };
    if (!saved) { await say(D.scenes[(B.map.scenes || {}).start || 'battleStart']); E.startPhase(B, 'player'); }
  }
  async function newGame() {
    diff = document.querySelector('input[name=diff]:checked').value;
    const old = loadCP();
    if (old && (old.chapter > 0 || old.stage !== 'pre')) { const ok = await modal('<h2>새로 시작</h2><p>이어 하던 기록이 있습니다. 지우고 처음부터 시작할까요?</p>', [{ label: '처음부터', v: true }, { label: '취소', v: false }]); if (!ok) return; }
    try { localStorage.removeItem('isunsin_quick'); } catch (e) { }
    CP = newCP(diff); saveCP();
    runChapter(0);
  }
  async function continueGame() {
    const quick = (() => { try { return localStorage.getItem('isunsin_quick'); } catch (e) { return null; } })();
    const cp = loadCP();
    const canCamp = cp && cp.stage !== 'done' && (cp.chapter > 0 || cp.stage === 'camp');
    if (!quick && !canCamp) return toast(cp && cp.stage === 'done' ? '체험판을 모두 마쳤습니다. 「장 고르기」로 다시 해 보세요' : '저장된 기록이 없습니다');
    let pick = quick ? 'battle' : 'camp';
    if (quick && canCamp) pick = await modal(`<h2>이어 하기</h2><p>어디서부터 이어 할까요?</p>`, [{ label: '저장한 전투', v: 'battle' }, { label: `${D.chapters[cp.chapter].title} — 장 시작`, v: 'camp' }]);
    CP = cp || newCP(diff); diff = CP.diff || diff;
    if (pick === 'battle') { try { startBattle(E.deserialize(quick)); } catch (e) { toast('불러오기 실패'); } return; }
    runChapter(CP.chapter, { skipPre: CP.stage === 'camp' });
  }
  async function chooseChapter() {
    const cp = loadCP();
    const i = await modal(`<h2>장 고르기</h2><p class="small">수업에서 원하는 장부터 할 때 씁니다. 이어 하던 기록이 있으면 그 장수 성장을 쓰고, 없으면 기본 능력으로 시작합니다(적 레벨은 아군에 맞춰 조정).</p>`, [...D.chapters.map((c, k) => ({ label: `${c.part} · ${c.title}`, v: k })), { label: '취소', v: -1 }]);
    if (i < 0) return;
    diff = document.querySelector('input[name=diff]:checked').value;
    CP = cp || newCP(diff); CP.diff = diff; CP.plan = null; try { localStorage.removeItem('isunsin_quick'); } catch (e) { }
    runChapter(i);
  }
  function toTitle() { B = null; curBg = null; show('title'); AU.bgm('title'); AU.amb(null); }

  document.addEventListener('click', e => { if (e.target.tagName === 'BUTTON') e.target.blur(); }, true);
  const cycleSpeed = () => { SET.speed = { normal: 'fast', fast: 'skip', skip: 'normal' }[SET.speed]; saveSet(); toast(`연출 속도: ${SPEED_NAME[SET.speed]}`); $('btnFast').classList.toggle('on', SET.speed !== 'normal'); };
  $('btnFast').onclick = cycleSpeed; $('btnFast').classList.toggle('on', SET.speed !== 'normal');
  $('btnCond').onclick = () => B && conditions();
  $('btnSetting').onclick = settings;
  $('btnCancelFloat').onclick = () => cancel();
  S.setMuted(!SET.sound); AU.setVolume(SET.bgmVol / 100, SET.sfxVol / 100);
  // 아이콘 이름표 (조조전처럼 마우스를 올리면 이름)
  document.querySelectorAll('button.ico').forEach(b => {
    b.addEventListener('mouseenter', e => { const t = $('tip'); t.textContent = b.dataset.tip; t.classList.remove('hidden'); const r = b.getBoundingClientRect(); t.style.left = Math.min(r.left, innerWidth - t.offsetWidth - 8) + 'px'; t.style.top = (r.bottom + 30 > innerHeight ? r.top - t.offsetHeight - 6 : r.bottom + 4) + 'px'; });
    b.addEventListener('mouseleave', () => $('tip').classList.add('hidden'));
  });
  $('btnStart').onclick = () => { S.play('select'); newGame(); };
  $('btnLoad').onclick = () => { S.play('select'); continueGame(); };
  $('btnChapter').onclick = () => { S.play('select'); chooseChapter(); };
  $('btnCodex').onclick = codex; $('btnHelp').onclick = codex;
  $('btnEnd').onclick = () => endTurn();
  $('btnRoster').onclick = roster; $('btnNext').onclick = nextUnit;
  $('btnDanger').onclick = toggleDanger;
  $('btnSave').onclick = () => saveMenu();

  // 초상 그림이 아직 없는 인물은 일본 병사 초상으로 대신 (그림을 넣으면 자동으로 바뀜)
  const ports = [...new Set(Object.values(D.officers).map(o => o.portrait).filter(Boolean))];
  Promise.all([
    GX.loadAll(), AU.preload(),
    ...ports.map(p => loadImg('p:' + p, `assets/portraits/${p}.png`).then(() => { if (!IMG['p:' + p]) PORT_ALIAS[p] = 'p_ashigaru'; })),
  ]).then(() => { $('loading') && $('loading').remove(); show('title'); AU.bgm('title'); requestAnimationFrame(draw); });
  window.__game = { get B() { return B; }, E, say, show, doAttack: (a, t) => doAttack(a, t), doStrategy: (u, n, t) => doStrategy(u, n, t), get ui() { return ui; } };   // 시험용
})();
