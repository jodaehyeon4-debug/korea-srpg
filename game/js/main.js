/* 이순신전 — 화면·조작·연출 */
(function () {
  const D = window.DATA, E = window.ENGINE, S = window.SFX;
  const $ = id => document.getElementById(id);
  const CELL = 48;
  const cv = $('cv'), g = cv.getContext('2d');
  g.imageSmoothingEnabled = false;

  /* ── 그림 불러오기 ── */
  const IMG = {};
  function loadImg(key, src) { return new Promise(r => { const i = new Image(); i.onload = () => { IMG[key] = i; r(); }; i.onerror = () => r(); i.src = src; }); }
  const portraitSrc = p => p ? `assets/portraits/${p}.png` : '';
  const FACES = { yi_sunsin: ['sad', 'white', 'fierce'] };
  const facePort = l => { const o = D.officers[l.who]; if (!o || !o.portrait) return null; return l.face && (FACES[l.who] || []).includes(l.face) ? o.portrait + '_' + l.face : o.portrait; };
  const FAMS = ['panok', 'turtle', 'scout', 'jp_big', 'jp_mid', 'jp_small', 'jp_land', 'j_foot', 'j_monk', 'j_bow', 'j_cart', 'j_pao', 'n_foot', 'n_gun', 'n_horse'];

  /* ── 상태 ── */
  let B = null;              // 전투 상태
  let ui = { mode: 'idle', sel: null, cells: [], atk: [], from: null, hover: null, danger: false, busy: false };
  const fx = [];             // 떠오르는 숫자·연기 등 효과
  const anim = new Map();    // uid → {x,y} 화면 좌표(이동 연출)
  let diff = 'hard', chosenPlan = 'lure';
  let TUT = null;            // 전투 연습 진행 상태 { i, thenStory }

  /* ── 화면 전환 ── */
  function show(id) { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id)); }

  /* ── 대화창 ── */
  /* ── 저장: 자동 저장 1칸 + 직접 저장 3칸 ── */
  const SAVE_AUTO = 'isunsin_auto', slotKey = n => 'isunsin_slot' + n;
  function saveRead(k) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function saveWrite(k, d) { try { d.t = Date.now(); d.v = 2; localStorage.setItem(k, JSON.stringify(d)); return true; } catch (e) { return false; } }
  function autoSave(d) { if (B && B.map && B.map.tutorial) return; saveWrite(SAVE_AUTO, { diff, plan: chosenPlan, ...d }); }
  function autoSaveBattle() { if (!B || B.map.tutorial) return; autoSave({ kind: 'battle', b: E.serialize(B) }); }
  (function migrate() { try { const q = localStorage.getItem('isunsin_quick'); if (q && !localStorage.getItem(slotKey(1))) { saveWrite(slotKey(1), { kind: 'battle', b: q, diff: JSON.parse(q).diff }); } localStorage.removeItem('isunsin_quick'); } catch (e) { } })();
  const CHAP = id => D.chapters.find(c => c.id === id);
  function saveDesc(d) {
    if (!d) return '비어 있음';
    const t = new Date(d.t), when = `${t.getMonth() + 1}/${t.getDate()} ${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`;
    const dl = (E.DIFF[d.diff] || {}).label || '';
    if (d.kind === 'story') { const seq = (d.ch && CHAP(d.ch) && CHAP(d.ch).prologue) || 'prologue'; const c = d.seq === 'prologue' ? (D.scenes[seq].slice(0, (d.i || 0) + 1).filter(x => x.card).pop() || {}).card : null; return `이야기 · ${c || (d.seq === 'deploy' ? '출진 준비' : d.seq === 'prologue' ? '시작 이야기' : '작전 회의')} · ${dl} · ${when}`; }
    if (d.kind === 'ending') return `엔딩 · ${when}`;
    if (d.kind === 'battle') { let turn = '?', t = '한산도'; try { const b = JSON.parse(d.b); turn = b.turn; t = D.maps[b.mapId].title.replace(/ (대첩|해전)$/, ''); } catch (e) { } return `전투 · ${t} ${turn}턴 · ${dl} · ${when}`; }
    if (d.kind === 'after') { let t = ''; try { t = D.maps[JSON.parse(d.b).mapId].title + ' '; } catch (e) { } return `${t}승리 뒤 이야기 · ${dl} · ${when}`; }
    return when;
  }
  function allSaves() { return [{ k: SAVE_AUTO, name: '자동 저장', d: saveRead(SAVE_AUTO) }, ...[1, 2, 3].map(n => ({ k: slotKey(n), name: `${n}번 칸`, d: saveRead(slotKey(n)) }))]; }
  function refreshContinue() {
    const list = allSaves().filter(x => x.d).sort((a, b) => b.d.t - a.d.t);
    $('btnLoad').disabled = !list.length;
    $('loadInfo').textContent = list.length ? `마지막: ${saveDesc(list[0].d)}` : '저장된 기록이 없습니다';
  }
  function clearBattleUI() { try { hideMenu(); hideForecast(); hpWin(null); } catch (e) { } anim.clear(); fx.length = 0; dangerCache = { key: '', cells: [] }; }
  async function resumeSave(d) {
    if (!d) return; clearBattleUI();
    BK.clearBL(); diff = d.diff || diff; chosenPlan = d.plan || chosenPlan; TUT = null; $('deployBar').classList.add('hidden'); if (ui) ui.mode = 'idle';
    if (d.kind === 'story') return runStory(d);
    if (d.kind === 'battle') { await startBattle(E.deserialize(d.b)); toast('이어서 합니다'); return; }
    if (d.kind === 'after') { B = E.deserialize(d.b); prepView(); return runAfter(d.i || 0); }
  }
  async function loadMenu(fromTitle) {
    const list = allSaves();
    const r = await modal(`<h2>불러오기</h2><table class="saves">${list.map(x => `<tr><td>${x.name}</td><td>${saveDesc(x.d)}</td></tr>`).join('')}</table><p class="small">자동 저장은 이야기 장면이 바뀔 때, 전투에서 행동할 때마다 저절로 됩니다.</p>`,
      [...list.filter(x => x.d).map(x => ({ label: x.name, v: x.k })), { label: '닫기', v: null }]);
    if (!r) return;
    if (!fromTitle && B && !(await modal('<h2>불러올까요?</h2><p>지금 진행 중인 전투는 저장하지 않으면 사라집니다.</p>', [{ label: '불러오기', v: true }, { label: '취소', v: false }]))) return;
    resumeSave(saveRead(r));
  }
  let typing = null;
  /* 저절로 넘기기: 글이 다 나온 뒤 글 길이만큼 기다렸다가 다음으로 */
  let autoOn = false, autoT = null;
  function autoPlan(el) { clearTimeout(autoT); if (!autoOn || !el) return; const n = el.textContent.length, go = () => { if (!autoOn || $('dialog').classList.contains('hidden')) return; if (typing || document.querySelector('.logv') || !$('modal').classList.contains('hidden')) { autoT = setTimeout(go, 300); return; } $('dialog').click(); }; autoT = setTimeout(go, 900 + n * ({ slow: 105, normal: 84, fast: 66, now: 60 }[SET.tspd] || 84)); }
  function autoToggle() { autoOn = !autoOn; $('btnAuto').classList.toggle('sel', autoOn); $('btnAuto').textContent = autoOn ? '저절로 넘기는 중' : '저절로 넘기기'; clearTimeout(autoT); if (autoOn) autoPlan($('dlgText').offsetParent && getComputedStyle($('dlgText')).visibility !== 'hidden' ? $('dlgText') : document.querySelector('#sceneBubble:not(.hidden) .bt,#bubble:not(.hidden) .bt')); }
  function typeOut(el) {
    if (typing) { clearInterval(typing.id); typing = null; }
    autoPlan(el); if (!el || SET.tspd === 'now') return;
    const nodes = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); while (w.nextNode()) nodes.push([w.currentNode, w.currentNode.data]);
    const total = nodes.reduce((a, n) => a + n[1].length, 0); let k = 0;
    el.style.minHeight = el.offsetHeight + 'px'; el.style.minWidth = Math.min(el.offsetWidth, 700) + 'px';
    const put = () => { let left = k; for (const [n, t] of nodes) { n.data = t.slice(0, Math.max(0, left)); left -= t.length; } };
    const end = () => { k = total; put(); clearInterval(typing && typing.id); typing = null; el.style.minHeight = el.style.minWidth = ''; };
    put(); typing = { end, id: setInterval(() => { k += 1; if (k >= total) return end(); put(); }, { slow: 42, normal: 24, fast: 12 }[SET.tspd] || 24) };
  }
  function glossify(t) { return t.replace(/^【([^】]+)】\s*/, (m, k) => `<b class="stag${/각색|상상/.test(k) ? ' g' : /이야기|작전/.test(k) ? ' t' : ''}">${k}</b>`).replace(/\[([^\]]+)\]/g, (m, w) => `<span class="gl" data-w="${w}">${w}</span>`); }
  function say(lines, onCard) {
    if (lines && B && B.flags && lines.some(l => l.plan)) lines = lines.filter(l => !l.plan || l.plan === B.flags.plan);
    if (!lines || !lines.length) return Promise.resolve();
    const prevBusy = ui.busy; ui.busy = true;
    return new Promise(resolve0 => {
      const resolve = () => { ui.busy = prevBusy; resolve0(); };
      const dlg = $('dialog'); let i = 0;
      const pL = $('dlgPortL'), pR = $('dlgPortR');
      pL.className = 'dlg-port L'; pR.className = 'dlg-port R';
      let skipping = false;
      $('btnSkipStory').onclick = e => { e.stopPropagation(); skipping = true; if (cardCancel) cardCancel(); $('card').classList.add('hidden'); i = lines.length; step(); };
      function step() {
        if (typing && !skipping) return typing.end();
        if (typing) typing.end();
        while (i < lines.length && (lines[i].card || lines[i].bg) && !skipping) {
          const c = lines[i];
          if (c.bg) setSceneBg(c.bg);
          if (c.card) { stageCast(lines, i + 1); if (onCard && !skipping) onCard(i); BK.log(c); i++; showCard(c, step); return; }
          i++;
        }
        if (i >= lines.length) { bubble(null); sceneBubble(null); stageClear(); dlg.querySelector('.dlg-box').style.visibility = ''; dlg.classList.add('hidden'); document.removeEventListener('keydown', key); dlg.onclick = null; resolve(); return; }
        const l = lines[i++]; BK.log(l);
        const narr = l.who === 'narr';
        const onMap = B && $('battle').classList.contains('on') && !narr && B.units.find(u => u.alive && u.id === l.who);
        bubble(onMap ? { u: onMap, l } : null);
        const inScene = !onMap && !narr && $('scene').classList.contains('on') && !$('battle').classList.contains('on');
        sceneBubble(inScene ? l : null);
        dlg.querySelector('.dlg-box').style.visibility = (onMap || inScene) ? 'hidden' : '';
        if (onMap || inScene) { pL.classList.remove('on'); pR.classList.remove('on'); S.play('cursor'); typeOut($(onMap ? 'bubble' : 'sceneBubble').querySelector('.bt')); return; }
        dlg.classList.toggle('narr', narr);
        $('dlgName').textContent = narr ? '' : D.officers[l.who].name;
        $('dlgText').innerHTML = /^\((속마음|일기|회상)\)/.test(l.text) ? `<span class="inner">${glossify(l.text)}</span>` : glossify(l.text);
        if (!narr) {
          const p = facePort(l); const el = l.side === 'R' ? pR : pL, other = l.side === 'R' ? pL : pR;
          if (p) { el.src = portraitSrc(p); el.classList.add('on'); el.classList.remove('dim'); }
          else el.classList.remove('on');
          other.classList.add('dim');
        } else { pL.classList.remove('on'); pR.classList.remove('on'); }
        S.play('cursor'); typeOut($('dlgText'));
      }
      function key(e) { if (document.querySelector('.logv') || !$('modal').classList.contains('hidden')) return; if (!$('card').classList.contains('hidden')) return; if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); step(); } }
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

  AIR.mount();
  const AMB = { camp_night: 'a_fire', uiju: 'a_field', flee: 'a_rain', court: null, prison: 'a_wind', road: 'a_wind', memorial: 'a_wind', haengju: 'a_field', jp_camp: 'a_sea', base_night: 'a_night', byeokpa: 'a_night', noryang_deck: 'a_night' };
  const SAD = ['flee', 'prison', 'memorial', 'road', 'camp_night', 'base_night', 'uiju'];
  function setSceneBg(name) {
    stageBox.bg = name; if (!IMG['ev_' + name]) loadImg('ev_' + name, `assets/ev/${name}.png`).then(() => { stageBox(); AIR.set(name, IMG['ev_' + name]); }); else AIR.set(name, IMG['ev_' + name]);
    const sc = $('scene'), url = `url(assets/ev/${name}.png)`; sc.querySelector('.scene-bg').style.backgroundImage = url; sc.querySelector('.scene-fill').style.backgroundImage = url;
    if (!$('battle').classList.contains('on')) { show('scene'); S.music(SAD.includes(name) ? 'sad' : 'story'); S.ambient(AMB[name] || 'a_sea'); }
    stageBox();
  }
  /* ── 조조전식 이벤트 맵: 장면 속 인물(작은 도트)이 걸어 들어와 서고, 말하는 사람이 들썩임 ── */
  function stageBox() {   // 그림으로 화면을 가득 채우고, 인물이 서는 자리가 가운데 오도록 위아래·옆을 맞춤
    const sc = $('scene'), im = IMG['ev_' + stageBox.bg], W = sc.clientWidth, H = sc.clientHeight; if (!W) return { w: 1, h: 1 };
    const ar = im ? im.width / im.height : 4 / 3, w = Math.max(W, H * ar), h = w / ar, c = D.stage[stageBox.bg] || { x: .5, y: .6 };
    const left = Math.min(0, Math.max(W - w, W / 2 - c.x * w)), top = Math.min(0, Math.max(H - h, H * .53 - (c.y - .05) * h));
    for (const el of [$('stage2'), sc.querySelector('.scene-bg')]) { el.style.width = w + 'px'; el.style.height = h + 'px'; el.style.left = left + 'px'; el.style.top = top + 'px'; }
    return { w, h };
  }
  function stageClear() { const st = $('stage2'); if (st) st.innerHTML = ''; }
  function stageCast(lines, from) {
    stageClear(); if (!$('scene').classList.contains('on') || $('battle').classList.contains('on')) return;
    const L = [], R = [];
    for (let k = from; k < lines.length && !lines[k].card; k++) { const l = lines[k]; if (!l.who || l.who === 'narr' || !D.officers[l.who] || !D.officers[l.who].sp) continue; const arr = l.side === 'R' ? R : L; if (!L.includes(l.who) && !R.includes(l.who)) arr.push(l.who); }
    if (!L.length && !R.length) return;
    const bg = stageBox.bg, cfg = D.stage[bg] || { x: 0.5, y: 0.6 }; const box = stageBox();
    const st = $('stage2'); const unit = box.h / 7.4;
    const place = (id, kind, x, y, fromSide, delay) => {
      const d = document.createElement('div'); d.className = 'actor walk'; d.dataset.who = id || '';
      d.style.height = unit + 'px'; d.style.backgroundImage = `url(assets/sprites/${kind}.png)`;
      d.style.left = (fromSide < 0 ? -0.08 : 1.02) * 100 + '%'; d.style.top = (y * 100) + '%';
      if (fromSide > 0) d.classList.add('flip');
      st.appendChild(d);
      setTimeout(() => { d.style.transition = `left ${1.1 + delay}s linear`; d.style.left = (x * 100) + '%'; }, 30 + delay * 300);
      setTimeout(() => { d.classList.remove('walk'); }, 1200 + delay * 1300);
    };
    const gap = 0.075;
    L.forEach((id, i) => place(id, D.officers[id].sp, cfg.x - gap * (i + 1), cfg.y + (i % 2) * 0.05, -1, i * 0.15));
    R.forEach((id, i) => place(id, D.officers[id].sp, cfg.x + gap * (i + 0.6), cfg.y + (i % 2) * 0.05, 1, i * 0.15));
    const ex = cfg.extra || (['deck', 'base', 'base_night', 'court', 'uiju', 'after'].includes(bg) ? 'soldier' : null);
    if (ex && cfg.ex) cfg.ex.forEach(([x, y], i) => place(null, ex, x, y, x < cfg.x ? -1 : 1, 0.5 + i * .1));
    else if (ex) { place(null, ex, cfg.x - gap * (L.length + 1.4), cfg.y - 0.12, -1, 0.5); place(null, ex, cfg.x + gap * (R.length + 1.2), cfg.y - 0.1, 1, 0.6); }
  }
  function stageSpeak(l) { document.querySelectorAll('#stage2 .actor').forEach(a => a.classList.toggle('talk', !!l && a.dataset.who === l.who)); }
  window.addEventListener('resize', () => { if ($('scene').classList.contains('on')) stageBox(); });
  let cardCancel = null;
  function showCard(c, next) {
    const el = $('card'); el.querySelector('.card-title').textContent = c.card; el.querySelector('.card-tag').textContent = c.tag || '';
    el.classList.remove('hidden'); $('app').classList.add('carding'); S.play('card');
    const off = () => { clearTimeout(tm); el.onclick = null; document.removeEventListener('keydown', k2); cardCancel = null; $('app').classList.remove('carding'); };
    const done = () => { el.classList.add('hidden'); off(); next(); };
    const k2 = e => { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); done(); } };
    const tm = setTimeout(() => { el.onclick = done; document.addEventListener('keydown', k2); if (autoOn) setTimeout(() => { if (cardCancel === off && autoOn) done(); }, 2600); }, 250);
    cardCancel = off;
  }
  /* 이어하기: 건너뛴 앞부분의 마지막 배경을 먼저 깔아 둠 */
  function bgBefore(lines, i0) { for (let k = Math.min(i0, lines.length) - 1; k >= 0; k--) if (lines[k] && lines[k].bg) return setSceneBg(lines[k].bg); }
  function bubble(o) {
    const el = $('bubble');
    if (!o) { el.classList.add('hidden'); return; }
    const { u, l } = o;
    el.innerHTML = `${u.portrait ? `<img src="${portraitSrc(u.portrait)}">` : ''}<div class="bb"><div class="bn">${u.name}</div><div class="bt">${glossify(l.text)}</div><div class="bnext">▼</div></div>`;
    el.classList.remove('hidden');
    const r = cv.getBoundingClientRect(), sr = $('stage').getBoundingClientRect(), k = r.width / MW();
    const ux = r.left - sr.left + (u.x + 1) * CELL * k, uy = r.top - sr.top + u.y * CELL * k;
    const w = el.offsetWidth, h = el.offsetHeight;
    let left = ux + 6; if (left + w > sr.width - 6) left = Math.max(6, ux - CELL * k - w - 6);
    let top = Math.max(6, Math.min(sr.height - h - 6, uy - h / 2 + CELL * k / 2));
    el.style.left = left + 'px'; el.style.top = top + 'px';
  }
  /* 조조전식 이벤트 장면: 초상 + 흰 말풍선을 맵 위에 띄움 (왼쪽 인물은 아래, 오른쪽 인물은 위) */
  function sceneBubble(l) {
    const el = $('sceneBubble');
    if (!l) { el.classList.add('hidden'); stageSpeak(null); return; }
    const o = D.officers[l.who]; const R = l.side === 'R';
    const txt = /^\((속마음|일기|회상)\)/.test(l.text) ? `<span class="inner">${glossify(l.text)}</span>` : glossify(l.text);
    el.className = R ? 'R' : 'L';
    const fp = facePort(l);
    el.innerHTML = `${fp ? `<img src="${portraitSrc(fp)}">` : ''}<div class="bb"><div class="bn">${o.name}</div><div class="bt">${txt}</div><div class="bnext">▼</div></div>`;
    stageSpeak(l);
    el.onclick = e => { const gl = e.target.closest('.gl'); if (gl) { e.stopPropagation(); toast(`${gl.dataset.w}: ${D.glossary[gl.dataset.w] || ''}`, 4200); return; } $('dialog').click(); };
  }
  function toast(t, ms) { const el = $('toast'); el.textContent = t; el.classList.remove('hidden'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.add('hidden'), ms || 1600); }
  function modal(html, buttons, kind) {
    return new Promise(res => {
      $('modal').className = kind || '';
      $('modalBody').innerHTML = html; const bx = $('modalBtns'); bx.innerHTML = '';
      (buttons || [{ label: '닫기', v: true }]).forEach(b => { const btn = document.createElement('button'); if (b.html) btn.innerHTML = b.html; else btn.textContent = b.label; btn.onclick = () => { $('modal').classList.add('hidden'); res(b.v); }; bx.appendChild(btn); });
      $('modal').classList.remove('hidden');
    });
  }
  async function cutin(u, text) {
    if (SET.speed === 'skip' && B && B.phase !== 'player') return;
    const c = $('cutin'); c.querySelector('img').src = portraitSrc(u.portrait); c.querySelector('img').style.display = u.portrait ? '' : 'none';
    c.querySelector('.cut-text').textContent = text; c.classList.remove('hidden');
    await wait(900); c.classList.add('hidden');
  }
  const SET = Object.assign({ speed: 'normal', zoom: true, dangerAlways: false, confirmEnd: true, v_sfx: 80, v_music: 60, v_amb: 60, duel: 'mine', sea: true, soft: false, text: 'normal', tspd: 'normal' }, (() => { try { return JSON.parse(localStorage.getItem('isunsin_settings') || '{}'); } catch (e) { return {}; } })());
  if (SET.sound === false) SET.v_sfx = 0; if (SET.music === 'low') SET.v_music = 25; if (SET.music === 'off') SET.v_music = 0; delete SET.sound; delete SET.music;   // 예전 설정 옮기기
  const saveSet = () => { try { localStorage.setItem('isunsin_settings', JSON.stringify(SET)); } catch (e) { } };
  const BK = BOOK({ D, E, S, $, modal, toast, SET, saveSet, campRead: () => campRead(), campWrite: c => campWrite(c), portraitSrc, rules: `<h3>상성 (받는 피해)</h3><p class="small">판옥선 포격은 일본 배에 강하고(×1.25~1.5), 일본 배는 가까이 붙어 '등선 공격'을 하면 판옥선에 강합니다(×1.3). 거북선은 덮개 덕분에 등선 공격을 거의 받지 않습니다(×0.6). 판옥선은 사거리 2~3이라 바로 붙은 적에게 반격하지 못하니 거리를 지키세요.</p><h3>전투 규칙</h3><ul><li>피해 = (공격력 − 방어력)÷2 + 레벨 + 25 를 바탕으로, 상성·지형·학익진 등을 곱함</li><li>명중·쌍격은 순발력의 '비율', 필살은 사기의 '비율'로 정해짐(2배 이상 차이 나면 크게 오름)</li><li>반격은 피해 80%, 반격에는 쌍격 없음. 혼란에 빠진 적은 반격 못 하고 공격이 반드시 맞음</li><li>이름난 장수는 저마다 특기가 하나씩 있음. 부대를 고르면 왼쪽에 보임</li><li>옮길 칸에 커서를 올리면 다음 차례에 그 칸을 칠 수 있는 적이 몇 부대인지 알려 줌</li><li>지형에 따라 능력이 90~110%로 바뀜. 포구에서는 매 턴 병력 15% 회복</li><li>경험치: 공격 8(레벨 차 보정), 적을 쓰러뜨리면 ×4, 적 대장이면 다시 ×2 — 막타를 누구에게 줄지 생각하세요</li><li>장비는 쓸수록 경험이 쌓여 레벨업(무기: 맞히면 +3, 방어구: 맞으면 +4)</li></ul>`, changed: k => { if (B) { updateTop(); dangerCache.key = ''; } if (k === 'speed') $('btnFast').classList.toggle('on', SET.speed !== 'normal'); } });
  const SPEED = { normal: 1, fast: 3, skip: 12 }, SPEED_NAME = { normal: '보통', fast: '빠름', skip: '생략' };
  const wait = ms => new Promise(r => setTimeout(r, B && B.phase !== 'player' ? ms / SPEED[SET.speed] : (SET.speed === 'normal' ? ms : ms / 1.6)));

  /* ── 그리기 ── */
  const SIDE_COL = { player: '#3d7bdc', ally: '#3fae4c', enemy: '#d84a3a' }, SIDE_LIT = { player: '#6fb4ff', ally: '#74e07f', enemy: '#ff6a55' };
  let RS = 1, mapCache = null, shakeT = 0, shakeA = 0; const shipCache = new Map();
  const MW = () => B.map.w * CELL, MH = () => B.map.h * CELL;
  /* 공격 순간에만 싸우는 두 부대 쪽으로 화면을 당겨 보여 줌 (연출 속도 '보통'일 때) */
  const cam = { z: 1, x: 0, y: 0, tz: 1, tx: 0, ty: 0, t: 0 };
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const camOn = () => SET.zoom && !calm && SET.speed === 'normal';
  async function camTo(a, b) {
    if (!camOn()) return;
    const p = center(a), q = center(b), far = Math.max(Math.abs(p.x - q.x) / MW(), Math.abs(p.y - q.y) / MH());
    const z = Math.min(1.7, Math.max(1.15, .45 / Math.max(far, .01))), first = cam.tz === 1;
    if (first && cam.z < 1.02) { cam.x = (p.x + q.x) / 2; cam.y = (p.y + q.y) / 2; }
    cam.tz = z; cam.tx = (p.x + q.x) / 2; cam.ty = (p.y + q.y) / 2; if (first) await wait(260);
  }
  const camOff = () => { cam.tz = 1; };
  function camStep(T) {
    const k = 1 - Math.exp(-Math.min(80, T - cam.t) / 85); cam.t = T;
    cam.z += (cam.tz - cam.z) * k; cam.x += (cam.tx - cam.x) * k; cam.y += (cam.ty - cam.y) * k; if (Math.abs(cam.z - cam.tz) < .004) cam.z = cam.tz;
  }
  // 맵 좌표 → 화면에 그려지는 맵 좌표 (맵 밖이 보이지 않게 가장자리에서 멈춤)
  const camAt = (z, x, y) => ({ z, ox: Math.min(0, Math.max(MW() * (1 - z), MW() / 2 - x * z)), oy: Math.min(0, Math.max(MH() * (1 - z), MH() / 2 - y * z)) });
  const shake = (a, ms) => { shakeA = a; shakeT = performance.now() + (ms || 260); };
  /* 살아 있는 바다(sea.js)에 넘길 것: 배 자리, 불빛 */
  const seaOn = () => SET.sea !== false && window.SEA && SEA.ready(B.mapId);
  const lights = [];   // 포화·불빛: { x, y, r, a, c, t0, dur }
  const glow = (x, y, r, a, c, dur, delay) => lights.push({ x, y, r, a, c: c || [1, .62, .25], t0: performance.now() + (delay || 0), dur });
  function seaFrame(T) {
    const ships = [], li = [], dark = { '밤': 1, '새벽': .5 }[B.map.weather] || 0;
    for (const u of B.units) { const sink = anim.has(u.uid + ':sink'); if (!u.alive && !sink) continue; const mv = anim.get(u.uid), x = (mv ? mv.x : u.x * CELL) + 24, y = (mv ? mv.y : u.y * CELL) + 32;
      const land = B.map.land || u.family === 'jp_land'; if (!land) ships.push([x, y, mv ? 1 : .12, u.x * 2.1 + u.y * 1.3]);
      if (dark && !sink) li.push([x + (u.side === 'enemy' ? -6 : 6), y - 14, 58, dark * (.34 + .05 * Math.sin(T / 130 + u.x * 3) + .03 * Math.sin(T / 47 + u.y)), u.side === 'enemy' ? [1, .55, .28] : [1, .74, .38]]);
      if (!land && u.alive && u.hp < u.mhp * .35) li.push([x, y - 10, 62, .42 + .12 * Math.sin(T / 60 + u.x), [1, .5, .16]]); }
    for (const k in B.tiles || {}) { const [a, b] = k.split(',').map(Number); li.push([a * CELL + 24, b * CELL + 28, 96, .6 + .12 * Math.sin(T / 70 + a), [1, .5, .16]]); }
    for (const f of fx) if (f.kind === 'boom' || f.kind === 'fire') { const k = (T - f.t0) / f.dur; if (k >= 0 && k < 1 && li.length < 23) li.push([f.x, f.y, (f.r || 12) * 6, (f.kind === 'boom' ? 1 : .25) * (1 - k), [1, .62, .28]]); }
    for (let i = lights.length - 1; i >= 0; i--) { const q = lights[i], k = (T - q.t0) / q.dur; if (k >= 1) { lights.splice(i, 1); continue; } if (k >= 0) li.push([q.x, q.y, q.r, q.a * (1 - k) * (1 - k), q.c]); }
    const c = B.map.current, n = c && E.currentNow(B);
    return SEA.draw({ id: B.mapId, T, weather: B.map.weather, ships, lights: li, flow: n ? [n.dx || 0, n.dy || 0] : null, zone: c ? [c.x0 * CELL, c.y0 * CELL, (c.x1 + 1) * CELL, (c.y1 + 1) * CELL] : null });
  }
  function mapLayer() {
    const MI = IMG['map_' + B.mapId]; if (!MI) return null;
    const tk = B.mapId + seaOn() + JSON.stringify(B.tiles || 0);
    if (mapCache && mapCache.id === tk && mapCache.width === cv.width) return mapCache;
    const c = document.createElement('canvas'), live = seaOn(); c.width = cv.width; c.height = cv.height; c.id = tk; c.live = live;
    const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    if (!live) { x.drawImage(MI, 0, 0, c.width, c.height); x.fillStyle = 'rgba(8,20,40,.10)'; x.fillRect(0, 0, c.width, c.height); }   // 배가 도드라지게 바탕을 살짝 가라앉힘
    if (B.map.land) fortLayer(x);
    return mapCache = c;
  }
  /* 산성 시설(목책·문·군막·본진 깃발)은 칸 정보에 맞춰 그 자리에 그림 → 불타 무너지면 그림도 바뀜 */
  function fortLayer(x) {
    x.save(); x.scale(RS, RS); const at = (a, b) => E.tile(B, a, b), wall = t => t === 'K' || t === 'G' || t === 'A';
    const rnd = (a, b, k) => { const v = Math.sin(a * 12.9 + b * 78.2 + k * 37.7) * 43758.5; return v - Math.floor(v); };
    const log = (px, py, h, w, burnt) => { // 끝을 깎은 통나무 한 개 (px,py = 밑동 가운데)
      x.fillStyle = 'rgba(20,12,6,.35)'; x.beginPath(); x.ellipse(px + 2, py, w * .7, 2.4, 0, 0, 7); x.fill();
      x.beginPath(); x.moveTo(px - w / 2, py); x.lineTo(px - w / 2, py - h + 5); x.lineTo(px, py - h); x.lineTo(px + w / 2, py - h + 5); x.lineTo(px + w / 2, py); x.closePath();
      x.fillStyle = burnt ? '#2b2320' : '#8a5c33'; x.fill(); x.lineWidth = 1.3; x.strokeStyle = '#1e120a'; x.stroke();
      x.fillStyle = burnt ? '#4a3d38' : '#b98350'; x.fillRect(px - w / 2 + 1, py - h + 6, w * .3, h - 7); if (!burnt) { x.fillStyle = '#e0b981'; x.beginPath(); x.moveTo(px - w / 2 + 1, py - h + 5); x.lineTo(px, py - h + 1); x.lineTo(px, py - h + 5); x.fill(); }
    };
    const rope = (x0, x1, y) => { x.fillStyle = '#3a2413'; x.fillRect(x0, y, x1 - x0, 3.6); x.fillStyle = '#c79a5e'; x.fillRect(x0, y + .6, x1 - x0, 1.3); };
    for (let b = 0; b < B.map.h; b++) for (let a = 0; a < B.map.w; a++) {
      const t = at(a, b), X = a * CELL, Y = b * CELL; if (!'KGAMB'.includes(t)) continue;
      const hz = wall(at(a - 1, b)) || wall(at(a + 1, b)), vt = wall(at(a, b - 1)) || wall(at(a, b + 1));
      if (t === 'K') {
        if (hz) { const x0 = wall(at(a - 1, b)) ? 0 : 18, x1 = wall(at(a + 1, b)) ? CELL : 31; for (let i = 0; i * 8 + 4 < CELL; i++) { const lx = i * 8 + 4; if (lx < x0 || lx > x1) continue; log(X + lx, Y + 40 + rnd(a, b, i), 33 + rnd(a, b, i + 9) * 4, 7.6); } rope(X + x0, X + x1, Y + 20); rope(X + x0, X + x1, Y + 32); }
        if (vt && wall(at(a, b + 1))) for (let i = hz ? 5 : 0; i < 6; i++) log(X + 24 + (rnd(a, b, i) - .5) * 2, Y + 8 + i * 8, 27, 8.4);
        else if (vt && !hz) for (let i = 0; i < 5; i++) log(X + 24 + (rnd(a, b, i) - .5) * 2, Y + 8 + i * 8, 27, 8.4);
      } else if (t === 'G') {
        const side = vt && !hz; if (!side) { x.fillStyle = 'rgba(214,178,116,.3)'; x.fillRect(X + 9, Y + 8, 30, 36); }
        if (side) { log(X + 24, Y + 11, 30, 10); log(X + 24, Y + 47, 30, 10); }
        else { log(X + 4, Y + 42, 44, 10); log(X + 44, Y + 42, 44, 10); x.fillStyle = '#1e120a'; x.fillRect(X - 1, Y + 5, 50, 8); x.fillStyle = '#8a5c33'; x.fillRect(X, Y + 6, 48, 6); x.fillStyle = '#b98350'; x.fillRect(X, Y + 6, 48, 2); }
      } else if (t === 'A') {
        x.fillStyle = 'rgba(20,14,12,.5)'; x.beginPath(); x.ellipse(X + 24, Y + 30, 23, 12, 0, 0, 7); x.fill();
        for (let i = 0; i < 6; i++) log(X + 5 + i * 7.6, Y + 38 + rnd(a, b, i) * 6, 6 + rnd(a, b, i + 3) * 10, 7, true);
        x.fillStyle = '#ff8a3a'; for (let i = 0; i < 7; i++) x.fillRect(X + 4 + rnd(a, b, i + 20) * 40, Y + 26 + rnd(a, b, i + 30) * 16, 2, 2);
      } else if (t === 'M') { // 군막
        x.fillStyle = 'rgba(20,12,6,.35)'; x.beginPath(); x.ellipse(X + 25, Y + 41, 22, 5, 0, 0, 7); x.fill(); x.lineWidth = 1.4; x.strokeStyle = '#3a2a18';
        x.fillStyle = '#d9c9a0'; x.beginPath(); x.moveTo(X + 4, Y + 41); x.lineTo(X + 15, Y + 9); x.lineTo(X + 33, Y + 9); x.lineTo(X + 45, Y + 41); x.closePath(); x.fill(); x.stroke();
        x.fillStyle = '#efe3c2'; x.beginPath(); x.moveTo(X + 4, Y + 41); x.lineTo(X + 15, Y + 9); x.lineTo(X + 24, Y + 41); x.closePath(); x.fill(); x.stroke();
        x.fillStyle = '#4a3a28'; x.beginPath(); x.moveTo(X + 10, Y + 41); x.lineTo(X + 15, Y + 22); x.lineTo(X + 19, Y + 41); x.closePath(); x.fill(); x.fillStyle = '#2f62a8'; x.fillRect(X + 24, Y + 2, 9, 6); x.fillStyle = '#241a10'; x.fillRect(X + 23, Y + 2, 1.6, 9);
      } else if (t === 'B') { // 본진
        x.strokeStyle = '#ffd65a'; x.lineWidth = 2; x.setLineDash([5, 4]); x.strokeRect(X + 2, Y + 2, CELL - 4, CELL - 4); x.setLineDash([]);
        x.fillStyle = '#241a10'; x.fillRect(X + 9, Y - 22, 3, 62); x.fillStyle = '#2f62a8'; x.fillRect(X + 12, Y - 20, 30, 26); x.strokeStyle = '#0a0d14'; x.lineWidth = 1.4; x.strokeRect(X + 12, Y - 20, 30, 26); x.fillStyle = '#ffe9a0'; x.font = 'bold 19px "GameTitle","Batang",serif'; x.textAlign = 'center'; x.fillText('帥', X + 27, Y); x.textAlign = 'left';
      }
    }
    x.restore();
  }
  /* 배 그림: 진영색 테두리를 두른 그림을 한 번만 만들어 두고 다시 씀 */
  const FRN = 6, FRP = 6;   // 여섯 장면, 사방 여백
  const faceOf = u => u.face || (u.side === 'enemy' ? -1 : 1);
  function shipSprite(u, done, fr) {
    const art = D.classes[u.cls].sprite || u.family, flip = faceOf(u) < 0 && u.family !== 'jp_land', key = art + '|' + u.side + '|' + done + '|' + fr + flip; if (shipCache.has(key)) return shipCache.get(key);
    const im = IMG['u_' + art]; if (!im) return null; const iw = im.width / FRN, ih = im.height;
    const k = Math.min(0.56, 53 / (ih - FRP * 2), 57 / (iw - FRP * 2)) * RS, w = iw * k, h = ih * k, pad = Math.ceil(4 * RS);
    const mk = () => { const c = document.createElement('canvas'); c.width = Math.ceil(w) + pad * 2; c.height = Math.ceil(h) + pad * 2; return c; };
    const base = mk(), bx = base.getContext('2d'); bx.imageSmoothingQuality = 'high';
    if (flip) { bx.translate(base.width, 0); bx.scale(-1, 1); }
    bx.drawImage(im, fr * iw, 0, iw, ih, pad, pad, w, h);
    const sil = col => { const c = mk(), x = c.getContext('2d'); x.drawImage(base, 0, 0); x.drawImage(base, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return c; };
    const out = mk(), o = out.getContext('2d'), ring = (c, rad) => { for (let i = 0; i < 12; i++) o.drawImage(c, Math.cos(i * Math.PI / 6) * rad, Math.sin(i * Math.PI / 6) * rad); };
    ring(sil(done ? '#70767e' : SIDE_LIT[u.side]), 2.1 * RS); ring(sil('#0a0d14'), 1 * RS);
    if (done) o.filter = 'grayscale(.85) brightness(.72)'; o.drawImage(base, 0, 0);
    out.kw = out.width / RS; out.kh = out.height / RS; shipCache.set(key, out); return out;
  }
  function glint(now) { // 물결 반짝임
    g.fillStyle = 'rgba(215,240,255,.5)';
    for (let i = 0; i < 26; i++) { const p = (now / 2600 + i * .137) % 1, n = Math.floor(now / 2600 + i * .137) * 31 + i * 17; const x = (n * 7 + i) % B.map.w, y = (n * 5 + i * 3) % B.map.h, t = E.tile(B, x, y); if (t !== 'D' && t !== 'S' && t !== 'W') continue; const a = Math.sin(p * Math.PI); g.globalAlpha = a * .7; const px = x * CELL + 6 + (n * 13) % 34, py = y * CELL + 6 + (n * 11) % 34; g.fillRect(px - 5 * a, py, 10 * a, 1.6); g.fillRect(px - 2 * a, py + 3, 5 * a, 1.2); }
    g.globalAlpha = 1;
  }
  function tag(t, x, y, col, size, align) { g.font = `bold ${size || 11}px "UI","Malgun Gothic",sans-serif`; g.textAlign = align || 'left'; g.lineWidth = 3.2; g.lineJoin = 'round'; g.strokeStyle = 'rgba(6,8,14,.92)'; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); g.textAlign = 'left'; }
  /* 느린 컴퓨터: 화면이 오래 버벅이면 물결을 드물게 그리고, 그래도 느리면 멈춘 지도로 바꿈 */
  const perf = { last: 0, slow: 0, n: 0 };
  function pace(T) {
    const d = T - perf.last; perf.last = T; if (!seaOn() || d > 400 || document.hidden) return; perf.slow = perf.slow * .97 + d * .03; if (++perf.n < 150 || perf.slow < 46) return;
    perf.n = 0; if (!SEA.gap || SEA.gap < 60) { SEA.gap = 95; perf.slow = 30; } else { SET.sea = false; saveSet(); BK.apply(); toast('컴퓨터가 힘들어해서 물결을 멈췄습니다. 설정에서 다시 켤 수 있어요.', 3600); }
  }
  function draw() {
    requestAnimationFrame(draw);
    if (!B || !$('battle').classList.contains('on')) return;
    const T = performance.now(); pace(T); let sx = 0, sy = 0; if (T < shakeT) { const k = (shakeT - T) / 260; sx = Math.sin(T / 17) * shakeA * k; sy = Math.cos(T / 13) * shakeA * k; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
    camStep(T); const C = camAt(cam.z, cam.x, cam.y);
    const ML = mapLayer(); if (ML) { g.setTransform(C.z, 0, 0, C.z, (C.ox + sx) * RS, (C.oy + sy) * RS); if (ML.live) { const q = seaFrame(T); if (q) { g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(q, 0, 0, cv.width, cv.height); } } if (!ML.live || B.map.land) g.drawImage(ML, 0, 0); }
    g.setTransform(RS * C.z, 0, 0, RS * C.z, (C.ox + sx) * RS, (C.oy + sy) * RS);
    if (ML && !ML.live) glint(T); if (B.tiles) { for (const k in B.tiles) { const [a, b] = k.split(',').map(Number); for (let i = 0; i < 3; i++) { const q = (T / 900 + i / 3 + a * .3) % 1; g.fillStyle = `rgba(${200 - q * 120 | 0},${120 - q * 40 | 0},${60 + q * 20 | 0},${.5 * (1 - q)})`; g.beginPath(); g.arc(a * CELL + 14 + i * 9 + Math.sin(T / 300 + i) * 3, b * CELL + 26 - q * 30, 4 + q * 9, 0, 7); g.fill(); } } }
    if (ML) { }
    else { for (let y = 0; y < B.map.h; y++) for (let x = 0; x < B.map.w; x++) { g.fillStyle = { D: '#1f4f8c', S: '#3f86c9', R: '#556', L: '#4f7a3a', P: '#a08050' }[B.map.grid[y][x]]; g.fillRect(x * CELL, y * CELL, CELL, CELL); } }
    // 이름 붙은 구역
    if (B.map.narrow) zone(B.map.narrow, '견내량 좁은 물길', '#f3dfae');
    if (B.map.hold) zone(B.map.hold, '안골포 · 적은 이 안에서만 움직임', '#ffcdb4');
    if (B.map.exits) { const t = performance.now() / 400; for (const c of B.map.exits) { g.fillStyle = `rgba(80,255,140,${.16 + .08 * Math.sin(t)})`; g.fillRect(c.x * CELL + 1, c.y * CELL + 1, CELL - 2, CELL - 2); }
      g.font = 'bold 12px serif'; g.fillStyle = 'rgba(190,255,210,.9)'; for (const c of B.map.exits) g.fillText('出', c.x * CELL + CELL - 15, c.y * CELL + 14); }
    const cz = B.map.current, cn = cz && E.currentNow(B); if (cn) {
      const dir = cn.dx < 0 ? '◀ ' : cn.dx > 0 ? '▶ ' : cn.dy < 0 ? '▲ ' : cn.dy > 0 ? '▼ ' : ''; zone(cz, dir + cn.label, cn.favor === 'player' ? '#bfe9f5' : cn.favor === 'enemy' ? '#ffcfa4' : '#eee6d2', true); }
    if (B.map.night) { g.fillStyle = 'rgba(10,20,60,.18)'; g.fillRect(0, 0, MW(), MH()); }
    if (ui.mode === 'deploy' && B.map.deploy) { const t = performance.now() / 300; for (const c of B.map.deploy.cells) { g.fillStyle = `rgba(255,210,80,${.18 + .1 * Math.sin(t)})`; g.fillRect(c.x * CELL + 1, c.y * CELL + 1, CELL - 2, CELL - 2); g.strokeStyle = 'rgba(255,210,80,.9)'; g.lineWidth = 2; g.strokeRect(c.x * CELL + 2, c.y * CELL + 2, CELL - 4, CELL - 4); }
      if (ui.sel) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(ui.sel.x * CELL + 1, ui.sel.y * CELL + 1, CELL - 2, CELL - 2); } }
    // 격자
    g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 1;
    for (let x = 0; x <= B.map.w; x++) { g.beginPath(); g.moveTo(x * CELL + .5, 0); g.lineTo(x * CELL + .5, MH()); g.stroke(); }
    for (let y = 0; y <= B.map.h; y++) { g.beginPath(); g.moveTo(0, y * CELL + .5); g.lineTo(MW(), y * CELL + .5); g.stroke(); }
    // 위험 범위
    if (ui.danger || SET.dangerAlways) { area(dangerCells(), 'rgba(214,58,34,.17)', 'rgba(255,128,96,.6)'); }
    // 이동·공격 범위
    if (ui.cells.length) {
      area(ui.cells, 'rgba(150,210,240,.24)', 'rgba(214,240,250,.85)');
      // 편의: 다음 적 차례에 공격받을 수 있는 칸에 작은 빨간 표시
      if (ui.mode === 'move' && ui.sel && ui.sel.side === 'player') {
        const dz = ui.dangerSet || (ui.dangerSet = new Set(dangerCells().map(c => c.x + ',' + c.y)));
        g.fillStyle = 'rgba(255,70,50,.9)'; for (const c of ui.cells) if (dz.has(c.x + ',' + c.y)) { g.beginPath(); g.moveTo(c.x * CELL + CELL - 12, c.y * CELL + 3); g.lineTo(c.x * CELL + CELL - 3, c.y * CELL + 3); g.lineTo(c.x * CELL + CELL - 3, c.y * CELL + 12); g.fill(); }
      }
    }
    // 터치용 취소 버튼
    $('btnCancelFloat').classList.toggle('hidden', !['move', 'command', 'target', 'strat', 'item'].includes(ui.mode) || ui.busy || tutGuided());
    if (ui.atk.length) { area(ui.atk, 'rgba(206,48,28,.32)', 'rgba(255,150,120,.85)'); }
    // 유닛
    const vis = B.units.filter(u => u.alive || anim.has(u.uid + ':sink')).sort((a, b) => a.y - b.y); for (const u of vis) drawUnit(u);
    if (ui.mode === 'move' && ui.reach) for (const r of ui.reach) mark(r.t, '#ff5a48', T);
    if (ui.mode === 'target' || ui.mode === 'command') for (const u of vis) if (u.alive && ui.atk.some(a => a.x === u.x && a.y === u.y) && (ui.mode === 'command' || ui.action === 'attack' ? E.foes(ui.sel, u) : true)) mark(u, ui.action === 'attack' || ui.mode === 'command' ? '#ff5a48' : '#ffd84a', T);
    if (ui.sel && ui.mode !== 'deploy' && cam.tz === 1) { const p = anim.get(ui.sel.uid) || { x: ui.sel.x * CELL, y: ui.sel.y * CELL }; g.strokeStyle = '#fff'; g.lineWidth = 2; g.setLineDash([7, 5]); g.lineDashOffset = -T / 40; g.strokeRect(p.x + 2, p.y + 2, CELL - 4, CELL - 4); g.setLineDash([]); }
    // 전투 연습: 다음에 누를 곳 표시
    const tc = tutCell();
    if (tc) { const t = performance.now() / 220, a = .55 + .45 * Math.sin(t); g.strokeStyle = `rgba(255,215,60,${a})`; g.lineWidth = 4; g.strokeRect(tc.x * CELL + 3, tc.y * CELL + 3, CELL - 6, CELL - 6); g.font = 'bold 18px sans-serif'; g.lineWidth = 3; g.strokeStyle = '#000'; g.fillStyle = '#ffd83c'; g.strokeText('★', tc.x * CELL + 3, tc.y * CELL + 17); g.fillText('★', tc.x * CELL + 3, tc.y * CELL + 17); }
    // 커서
    if (ui.hover && cam.tz === 1) { const t = performance.now() / 300; g.strokeStyle = `rgba(255,240,160,${.6 + .4 * Math.sin(t)})`; g.lineWidth = 3; g.strokeRect(ui.hover.x * CELL + 2, ui.hover.y * CELL + 2, CELL - 4, CELL - 4); }
    // 효과
    const now = performance.now();
    for (let i = fx.length - 1; i >= 0; i--) {
      const f = fx[i]; const k = (now - f.t0) / f.dur; if (k >= 1) { fx.splice(i, 1); continue; } if (k < 0) continue;
      if (f.kind === 'wake') { const e = 1 - (1 - k) * (1 - k), w = 7 + e * 15; g.globalAlpha = .75 * (1 - k); g.strokeStyle = '#e6f5f8'; g.lineWidth = 1.8 * (1 - k) + .5; for (const s of [-1, 1]) { g.beginPath(); if (f.dx) { g.moveTo(f.x - f.dx * 5, f.y + s * w * .42); g.lineTo(f.x + f.dx * 6, f.y + s * w * .30); } else { g.moveTo(f.x + s * w, f.y - f.dy * 5); g.lineTo(f.x + s * w * .75, f.y + f.dy * 5); } g.stroke(); } g.globalAlpha = 1; continue; }
      if (f.kind === 'dust') { const e = 1 - (1 - k) * (1 - k); g.fillStyle = `rgba(214,190,146,${.45 * (1 - k)})`; g.beginPath(); g.arc(f.x, f.y - e * 8, 3 + e * 7, 0, 7); g.fill(); continue; }
      if (f.kind === 'num') { const pop = k < .12 ? .6 + k * 5 : 1.2 - Math.min(.2, (k - .12) * 1.5), sz = (f.big ? 28 : 21) * pop; g.globalAlpha = k > .75 ? (1 - k) * 4 : 1; g.font = `900 ${sz}px "UI","Malgun Gothic",sans-serif`; g.lineWidth = 5; g.lineJoin = 'round'; g.strokeStyle = '#0a0608'; g.fillStyle = f.color; g.textAlign = 'center'; const y = f.y - Math.min(1, k * 2.2) * 22; g.strokeText(f.text, f.x, y); g.fillText(f.text, f.x, y); g.textAlign = 'left'; g.globalAlpha = 1; }
      if (f.kind === 'smoke') { const e = 1 - (1 - k) * (1 - k), x = f.x + (f.vx || 0) * e, y = f.y + (f.vy == null ? -10 : f.vy) * e, R = 4 + e * 13, c = f.dark ? '62,56,54' : '226,226,222', a = .5 * (1 - k); const q = g.createRadialGradient(x - R * .25, y - R * .3, R * .1, x, y, R); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(.6, `rgba(${c},${a * .7})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); }
      if (f.kind === 'boom') { const R = f.r * (.35 + .65 * Math.sqrt(k)), a = 1 - k * k; g.save(); g.globalCompositeOperation = 'lighter'; const q = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, R); q.addColorStop(0, `rgba(255,250,215,${a})`); q.addColorStop(.35, `rgba(255,196,84,${a * .9})`); q.addColorStop(.72, `rgba(226,82,24,${a * .6})`); q.addColorStop(1, 'rgba(120,30,10,0)'); g.fillStyle = q; g.beginPath(); g.arc(f.x, f.y, R, 0, 7); g.fill(); g.strokeStyle = `rgba(255,232,170,${a * .7})`; g.lineWidth = 1.4; for (let i = 0; i < 8; i++) { const w = i * .785 + f.x, r0 = R * (.5 + k * .5), r1 = R * (.8 + k * .8); g.beginPath(); g.moveTo(f.x + Math.cos(w) * r0, f.y + Math.sin(w) * r0); g.lineTo(f.x + Math.cos(w) * r1, f.y + Math.sin(w) * r1); g.stroke(); } g.restore(); }
      if (f.kind === 'flash') { g.fillStyle = `rgba(255,220,120,${.8 * (1 - k)})`; g.beginPath(); g.arc(f.x, f.y, 6 + k * 14, 0, 7); g.fill(); }
      if (f.kind === 'fire') { g.fillStyle = `rgba(255,${120 + 100 * Math.random() | 0},30,${.8 * (1 - k)})`; g.beginPath(); g.arc(f.x + (Math.random() - .5) * 20, f.y - k * 20, 5 + Math.random() * 8, 0, 7); g.fill(); }
      if (f.kind === 'ball') { const x = f.x + (f.x2 - f.x) * k, y = f.y + (f.y2 - f.y) * k - Math.sin(k * Math.PI) * f.h; g.fillStyle = 'rgba(210,210,210,.35)'; for (let q = 1; q < 4; q++) { const kk = Math.max(0, k - q * .05); g.beginPath(); g.arc(f.x + (f.x2 - f.x) * kk, f.y + (f.y2 - f.y) * kk - Math.sin(kk * Math.PI) * f.h, 3.4 - q * .6, 0, 7); g.fill(); } g.fillStyle = f.hot ? '#ff9b3a' : '#15161a'; g.beginPath(); g.arc(x, y, f.hot ? 4 : 3.6, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(x - 1.6, y - 1.8, 1.4, 1.4); }
      if (f.kind === 'arrow') { const at = q => [f.x + (f.x2 - f.x) * q, f.y + (f.y2 - f.y) * q - Math.sin(q * Math.PI) * f.h]; const [x, y] = at(k), [px, py] = at(Math.max(0, k - .1)); g.strokeStyle = '#201508'; g.lineWidth = 3; g.beginPath(); g.moveTo(px, py); g.lineTo(x, y); g.stroke(); g.strokeStyle = '#f6e6b8'; g.lineWidth = 1.4; g.stroke(); }
      if (f.kind === 'tracer') { const a = Math.max(0, k - .35); g.strokeStyle = `rgba(255,226,140,${1 - k * .5})`; g.lineWidth = 1.8; g.beginPath(); g.moveTo(f.x + (f.x2 - f.x) * a, f.y + (f.y2 - f.y) * a); g.lineTo(f.x + (f.x2 - f.x) * k, f.y + (f.y2 - f.y) * k); g.stroke(); }
      if (f.kind === 'splash') { g.fillStyle = `rgba(228,244,255,${.9 * (1 - k)})`; const h = Math.sin(Math.min(1, k * 1.25) * Math.PI) * 24; g.beginPath(); g.moveTo(f.x - 7, f.y); g.quadraticCurveTo(f.x - 2, f.y - h, f.x, f.y - h * 1.15); g.quadraticCurveTo(f.x + 2, f.y - h, f.x + 7, f.y); g.fill(); g.strokeStyle = `rgba(228,244,255,${.8 * (1 - k)})`; g.lineWidth = 1.6; g.beginPath(); g.ellipse(f.x, f.y, 5 + k * 14, 2 + k * 5, 0, 0, 7); g.stroke(); }
      if (f.kind === 'chip') { const x = f.x + f.vx * k, y = f.y + f.vy * k + 46 * k * k; g.save(); g.translate(x, y); g.rotate(k * f.vr); g.fillStyle = f.color; g.globalAlpha = 1 - k * k; g.fillRect(-f.s, -1.2, f.s * 2, 2.6); g.restore(); }
      if (f.kind === 'ring') { g.strokeStyle = `rgba(140,220,255,${1 - k})`; g.lineWidth = 3; g.beginPath(); g.arc(f.x, f.y, k * f.r, 0, 7); g.stroke(); }
    }
  }
  function zone(z, text, col, top) { // 옛 지도처럼 네 귀만 긋고 이름을 적음
    const x = z.x0 * CELL + 3, y = z.y0 * CELL + 3, x1 = (z.x1 + 1) * CELL - 3, y1 = (z.y1 + 1) * CELL - 3, L = 20;
    g.save(); g.lineCap = 'round'; for (const [c, w] of [['rgba(16,10,6,.6)', 4], [col, 1.8]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (const [a, b, dx, dy] of [[x, y, 1, 1], [x1, y, -1, 1], [x, y1, 1, -1], [x1, y1, -1, -1]]) { g.moveTo(a + dx * L, b); g.lineTo(a, b); g.lineTo(a, b + dy * L); } g.stroke(); }
    g.font = '17px "GameTitle","Batang",serif'; try { g.letterSpacing = '2px'; } catch (e) { } g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = 'rgba(16,10,6,.75)'; g.fillStyle = col; const ty = top ? y + 21 : y1 - 10; g.strokeText(text, x + 9, ty); g.fillText(text, x + 9, ty); g.restore();
  }
  function area(cells, fill, line) { // 이어진 칸을 한 덩어리로 칠하고 바깥 테두리만 그음
    const on = new Set(cells.map(c => c.x + ',' + c.y)); g.fillStyle = fill; for (const c of cells) g.fillRect(c.x * CELL, c.y * CELL, CELL, CELL);
    const p = new Path2D(); for (const c of cells) { const x = c.x * CELL, y = c.y * CELL; if (!on.has(c.x + ',' + (c.y - 1))) { p.moveTo(x, y); p.lineTo(x + CELL, y); } if (!on.has(c.x + ',' + (c.y + 1))) { p.moveTo(x, y + CELL); p.lineTo(x + CELL, y + CELL); } if (!on.has((c.x - 1) + ',' + c.y)) { p.moveTo(x, y); p.lineTo(x, y + CELL); } if (!on.has((c.x + 1) + ',' + c.y)) { p.moveTo(x + CELL, y); p.lineTo(x + CELL, y + CELL); } }
    g.strokeStyle = line; g.lineWidth = 2; g.lineCap = 'square'; g.stroke(p); g.lineCap = 'butt';
  }
  function mark(u, col, T) { // 칠 수 있는 적: 네 귀 꺾쇠
    const x = u.x * CELL, y = u.y * CELL, k = 3 + Math.sin(T / 160) * 1.6, L = 11; g.lineWidth = 3; g.lineCap = 'round';
    for (const [c, w] of [['#14060a', 5], [col, 2.6]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (const [cx, cy, dx, dy] of [[x + k, y + k, 1, 1], [x + CELL - k, y + k, -1, 1], [x + k, y + CELL - k, 1, -1], [x + CELL - k, y + CELL - k, -1, -1]]) { g.moveTo(cx + dx * L, cy); g.lineTo(cx, cy); g.lineTo(cx, cy + dy * L); } g.stroke(); }
    g.lineCap = 'butt';
  }
  function drawUnit(u) {
    const T = performance.now(), mv = anim.get(u.uid), p = mv || { x: u.x * CELL, y: u.y * CELL };
    const sink = anim.get(u.uid + ':sink'); let alpha = 1, dy = 0, rot = 0;
    if (sink) { const k = Math.min(1, (T - sink) / 1100); alpha = 1 - k * k; dy = k * 15; rot = (u.side === 'enemy' ? 1 : -1) * k * .5; if (k >= 1) anim.delete(u.uid + ':sink'); }
    const done = !!(u.acted && B.phase === u.side && !sink), land = E.tile(B, u.x, u.y) === 'L' || D.terrain[E.tile(B, u.x, u.y)].land;
    const kick = anim.get(u.uid + ':kick'), hitT = anim.get(u.uid + ':hit'); let jx = 0, jy = 0;
    if (kick) { const k = (T - kick.t) / 320; if (k >= 1) anim.delete(u.uid + ':kick'); else { const q = Math.sin(k * Math.PI) * 5; jx = kick.x * q; jy = kick.y * q; } }
    if (hitT) jx += Math.sin((T - hitT) / 16) * 3 * Math.max(0, 1 - (T - hitT) / 260);
    const cx = p.x + CELL / 2 + jx, cy = p.y + CELL / 2 + dy + jy, lead = u.boss || u.id === 'yi_sunsin' || (B.map.leader && [].concat(B.map.leader).includes(u.id));
    g.save(); g.globalAlpha = alpha;
    // 바닥 표시: 진영색 고리 (대장은 금빛 고리)
    g.fillStyle = SIDE_COL[u.side]; g.globalAlpha = alpha * (done ? .35 : .6); g.beginPath(); g.ellipse(cx, cy + 13, 22, 8.5, 0, 0, 7); g.fill();
    g.globalAlpha = alpha * (done ? .5 : 1); g.strokeStyle = lead ? '#ffd65a' : SIDE_LIT[u.side]; g.lineWidth = lead ? 2.4 : 1.4; g.stroke();
    if (mv && !land && !B.map.land && !seaOn()) { g.strokeStyle = 'rgba(235,248,255,.75)'; g.lineWidth = 2; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(cx, cy + 15, 20 + i * 5 + (T / 60 % 5), 7 + i * 2, 0, .3, Math.PI - .3); g.stroke(); } }
    g.globalAlpha = alpha;
    const wob = u.x * 1.7 + u.y, onLand = land || B.map.land, bob = u.dummy ? 0 : onLand ? (mv ? -Math.abs(Math.sin(T / 75 + wob)) * 4 : 0) : Math.sin(T / 520 + wob) * 1.3, fr = calm || done && !mv ? 0 : Math.floor(T / (mv ? 85 : u.anchored ? 320 : 190) + wob * 2) % FRN, im = shipSprite(u, done, fr);
    if (!onLand && !sink && !u.dummy && !calm) rot = Math.sin(T / 760 + wob) * (mv ? .05 : .028);
    if (im) { g.save(); g.translate(cx, cy - 3 + bob); if (rot) g.rotate(rot); if (onLand && !mv && !done) g.scale(1, 1 + Math.sin(T / 420 + wob) * .018); g.imageSmoothingEnabled = true; g.drawImage(im, -im.kw / 2, -im.kh / 2, im.kw, im.kh); if (anim.has(u.uid + ':hit')) { const k = (T - anim.get(u.uid + ':hit')) / 260; if (k >= 1) anim.delete(u.uid + ':hit'); else { g.globalCompositeOperation = 'lighter'; g.globalAlpha = (1 - k) * .9; g.drawImage(im, -im.kw / 2, -im.kh / 2, im.kw, im.kh); } } g.restore(); }
    else { g.fillStyle = SIDE_COL[u.side]; g.fillRect(cx - 14, cy - 10 + bob, 28, 20); }
    if (!sink && !u.dummy && u.hp < u.mhp * .35) for (let i = 0; i < 3; i++) { const q = (T / 1500 + i / 3 + u.x * .37) % 1, a = .5 * Math.sin(q * Math.PI); if (!B.map.land && u.family !== 'jp_land') { g.fillStyle = `rgba(255,${130 + 60 * Math.sin(T / 70 + i) | 0},40,${a})`; g.beginPath(); g.arc(cx - 7 + i * 6, cy - 5 + Math.sin(T / 90 + i) * 1.5, 2.6, 0, 7); g.fill(); } g.fillStyle = `rgba(52,48,48,${a})`; g.beginPath(); g.arc(cx - 4 + i * 3 + q * 9, cy - 9 - q * 22, 2.5 + q * 6, 0, 7); g.fill(); }
    if (!sink) {
      // 진영 깃발
      const R = u.side === 'enemy', fx0 = R ? p.x + CELL - 9 : p.x + 5, fy0 = p.y + 1 + bob, wv = Math.sin(T / 210 + u.x) * 1.4;
      g.fillStyle = '#241a10'; g.fillRect(fx0, fy0, 2, 17); g.fillStyle = done ? '#7d838b' : SIDE_COL[u.side]; g.strokeStyle = '#0a0d14'; g.lineWidth = 1;
      const d = R ? -1 : 1, x0 = fx0 + (R ? 0 : 2), L = lead ? 17 : 12, hh = lead ? 11 : 8; g.beginPath(); g.moveTo(x0, fy0); g.quadraticCurveTo(x0 + d * L * .5, fy0 + wv, x0 + d * L, fy0 + (lead ? 1 : hh / 2) + wv); if (lead) g.lineTo(x0 + d * L, fy0 + hh + wv); g.quadraticCurveTo(x0 + d * L * .5, fy0 + hh + wv, x0, fy0 + hh); g.closePath(); g.fill(); g.stroke();
      if (lead) { g.fillStyle = '#ffe9a0'; g.font = 'bold 9px "Batang",serif'; g.textAlign = 'center'; g.fillText('帥', x0 + d * L / 2, fy0 + 9 + wv * .6); g.textAlign = 'left'; }
      // 병력 막대 + 이름(이름난 장수만)
      const bw = CELL - 8, bx = p.x + 4, by = p.y + CELL - 6, r = u.hp / u.mhp; g.fillStyle = '#05070c'; g.fillRect(bx - 1, by - 1, bw + 2, 6);
      g.fillStyle = r > .5 ? '#9ccb5e' : r > .25 ? '#f5c542' : '#ff5238'; g.fillRect(bx, by, Math.max(1, bw * r), 4); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(bx, by, Math.max(1, bw * r), 1.3);
      if (u.portrait && !u.dummy && u.role !== 'grunt' && (u.named || !(D.officers[u.id] || {}).generic) && u.id !== 'jp_cmd_big') { const nm = (D.officers[u.id] || {}).tag || u.name.replace(/\(.*\)/, '').trim().split(' ')[0]; if (nm.length <= 5) tag(nm, cx, by - 3, done ? '#b9bec5' : u.side === 'enemy' ? '#ffd0c6' : '#eaf4ff', 10.5, 'center'); }
      let ty = p.y + 11; const badge = (t, c) => { tag(t, R ? p.x + 2 : p.x + CELL - 2, ty, c, 10.5, R ? 'left' : 'right'); ty += 11; };
      if (u.hesitate && B.turn < u.hesitate && !B.flags.resolve) badge(R ? '허둥' : '망설임', '#ffdc7a');
      if (u.anchored && R && u.family !== 'jp_land') badge('⚓', '#e8eef8');
      if (u.buffs.some(b => b.kind === 'atk')) badge('공↑', '#ffd24a');
      if (u.buffs.some(b => b.kind === 'hit')) badge('연기', '#d8dde6');
      if (u.buffs.some(b => b.kind === 'confuse')) badge('혼란', '#ff9ccf');
    }
    g.restore();
  }
  let dangerCache = { key: '', cells: [] };
  function dangerCells() {
    const key = B.mapId + '|' + B.turn + '|' + B.flags.lured + '|' + B.flags.resolve + '|' + B.units.map(u => u.alive ? u.uid + u.x + ',' + u.y + (u.acted ? 'a' : '') + (u.buffs.some(b => b.kind === 'confuse') ? 'c' : '') : '').join(';');
    if (dangerCache.key === key) return dangerCache.cells;
    const set = new Map();
    for (const e of B.units) if (e.alive && e.side === 'enemy' && !e.dummy && !(e.hesitate && B.turn < e.hesitate && !B.flags.resolve) && !e.buffs.some(b => b.kind === 'confuse')) {
      const cells = B.flags.lured ? E.reachableAI(B, e) : [{ x: e.x, y: e.y }];
      for (const c of cells) for (const a of E.attackCells(e, c)) set.set(a.x + ',' + a.y, a);
    }
    dangerCache = { key, cells: [...set.values()] };
    return dangerCache.cells;
  }

  /* ── 정보 창 ── */
  const isWide = () => $('battle').classList.contains('wide');
  const WEAK = { panok: '등선 공격에 약하고 조총에 강함', turtle: '등선·조총 모두에 강함', scout: '빠르지만 어떤 공격에도 약함', jp_big: '포격·돌격에 약함', jp_mid: '포격·돌격에 약함', jp_small: '포격·돌격에 아주 약함', jp_land: '움직이지 않음', j_foot: '맨 앞에서 길을 막기에 좋음', j_monk: '백병전에 강하고 재로 적의 눈을 가림', j_bow: '멀리 쏘지만 붙으면 약함 · 말 탄 적에 강함', j_cart: '멀리서 아주 강하지만 붙으면 매우 약함', n_foot: '화차에 약함', n_gun: '백병전에 약함', n_horse: '활에 약함' };
  function showUnitInfo(u) {
    const el = $('unitStat');
    if (!u) {
      if (!isWide() || !B) { el.innerHTML = '<div class="us-empty">부대에 커서를 올리면 정보가 보입니다 · 오른쪽 클릭: 상세/메뉴</div>'; return; }
      const list = B.units.filter(x => x.side === 'player');
      el.innerHTML = `<div class="pl-h">우리 부대</div><div class="pl">${list.map(x => `<button class="pl-r${!x.alive ? ' out' : x.acted && B.phase === 'player' ? ' done' : ''}" data-u="${x.uid}">${x.portrait ? `<img src="${portraitSrc(x.portrait)}" alt="">` : `<i class="noimg" style="background-image:url(assets/units/${D.classes[x.cls].sprite || x.family}.png)"></i>`}<span><b>${x.name.replace(/ ?\(.*\)/, '')}</b><small>${!x.alive ? (x.escaped ? '빠져나감' : '물러남') : x.acted && B.phase === 'player' ? '행동 끝' : 'Lv' + x.lv}</small><span class="bar"><i style="width:${x.alive ? x.hp / x.mhp * 100 : 0}%"></i></span></span></button>`).join('')}</div>`;
      el.querySelectorAll('.pl-r').forEach(b => b.onclick = () => { const x = B.units.find(q => q.uid === b.dataset.u); if (!x || !x.alive || ui.busy || B.phase !== 'player' || tutGuided()) return; ui.hover = { x: x.x, y: x.y }; if (!['idle', 'move'].includes(ui.mode)) return; if (x.acted) return detail(x); selectUnit(x); });
      return;
    }
    const st = E.strategiesOf(u), rg = u.range[0] === u.range[1] ? u.range[0] : u.range[0] + '~' + u.range[1];
    el.innerHTML = `${u.portrait ? `<img src="${portraitSrc(u.portrait)}">` : `<i class="noimg big" style="background-image:url(assets/units/${D.classes[u.cls].sprite || u.family}.png)"></i>`}
      <div class="us-main"><div class="nm side-${u.side}">${u.name} <span class="small">${E.className(u)} Lv${u.lv}${u.buffs.some(b => b.kind === 'confuse') ? ' · <b style="color:#f99">혼란</b>' : ''}${u.acted && u.side === B.phase ? ' · 행동 끝' : ''}</span></div>
      <div class="bars"><span>병력</span><div class="bar"><i style="width:${u.hp / u.mhp * 100}%"></i></div><span>${u.hp}/${u.mhp}</span>
      <span>책략</span><div class="bar mp"><i style="width:${u.mp / u.mmp * 100}%"></i></div><span>${u.mp}/${u.mmp}</span></div>
      <div class="us-more"><dl><dt>공격</dt><dd>${u.atk}</dd><dt>방어</dt><dd>${u.def}</dd><dt>정신</dt><dd>${u.spi}</dd><dt>순발</dt><dd>${u.agi}</dd><dt>이동</dt><dd>${u.move}칸</dd><dt>사거리</dt><dd>${rg}칸</dd></dl>${E.trait(u) ? `<p class="tr"><b>${E.trait(u).n}</b>${E.trait(u).d}</p>` : ''}<p>${WEAK[u.family] || ''}</p>${u.side !== 'enemy' && st.length ? `<p class="st">책략 ${st.join(' · ')}</p>` : ''}</div></div>`;
  }
  /* 옮길 칸에서 다음 적 차례에 몇 부대의 공격이 닿는지 */
  function risk(x, y) {
    if (!ui.sel || !['move', 'command', 'target'].includes(ui.mode) || ui.sel.side !== 'player' || B.map.tutorial || !ui.cells.some(c => c.x === x && c.y === y)) return '';
    const key = ui.sel.uid + B.turn + B.units.filter(u => u.alive).length; if (risk.key !== key) { risk.key = key; risk.m = B.units.filter(u => u.alive && u.side === 'enemy' && !E.isConfused(u)).map(u => { const q = new Set(), still = u.anchored || !B.flags.lured; for (const c of (still ? [{ x: u.x, y: u.y }] : E.reachable(B, u))) for (const a of E.attackCells(u, c)) q.add(a.x + ',' + a.y); return q; }); }
    const n = risk.m.filter(q => q.has(x + ',' + y)).length; return `<div class="rk r${Math.min(3, n)}">${n ? `여기 서면 적 ${n}부대의 공격이 닿음` : '여기는 적의 공격이 닿지 않음'}</div>`;
  }
  function showTerrain(x, y) {
    const el = $('terrStat'), t = D.terrain[E.tile(B, x, y)]; if (!t) return;
    const who = ui.sel || E.unitAt(B, x, y);
    const zone = [E.inNarrow(B, x, y) && '견내량', E.inHold(B, x, y) && '안골포 포구', E.inCurrent(B, x, y) && '물살', E.isExit(B, x, y) && '탈출 칸'].filter(Boolean).join(' · ');
    el.innerHTML = `<div><b>${t.name}</b>${zone ? ` <span class="small" style="color:#aef">${zone}</span>` : ''}${t.recover ? ` <span class="small" style="color:#8f8">매 턴 +${t.recover}%</span>` : ''}</div><div class="small">${who ? `${who.name.split(' ')[0]}: ${(n => n >= 99 ? '지나갈 수 없음' : `이동 ${n} · 능력 ${E.terrainPct(B, who, x, y)}%`)(E.moveCost(B, who, x, y))}` : B.map.land ? (n => n >= 99 ? '지나갈 수 없음' : `걷는 부대 이동 ${n}`)(t.cost.foot ?? 99) : `큰 배 ${t.cost.big >= 99 ? '못 감' : '이동 ' + t.cost.big} · 작은 배 ${t.cost.small >= 99 ? '못 감' : '이동 ' + t.cost.small}`}</div>${risk(x, y)}`;
  }
  /* 지금 해야 할 일 한 줄과 진행 막대 */
  function goalNow() {
    const m = B.map, foes = B.units.filter(u => u.side === 'enemy');
    if (m.hold_turns) return { t: `${m.hold_turns}턴까지 버티기`, v: Math.min(1, (B.turn - 1) / m.hold_turns), s: (() => { const n = m.units.filter(u => u.side === 'enemy' && u.spawnTurn > B.turn).map(u => u.spawnTurn).sort((a, b) => a - b)[0]; return `${Math.max(0, m.hold_turns - B.turn + 1)}턴 남음${n ? ` · 새 적 ${n - B.turn}턴 뒤` : ''}`; })() };
    if (m.escape) { const x = B.units.find(u => u.id === m.escape.need); return { t: `${x ? x.name : ''} 탈출시키기`, v: null, s: `빠져나간 배 ${B.units.filter(u => u.escaped).length}척` }; }
    if (m.winCount != null) { const all = foes.filter(u => u.family !== 'jp_land').length, now = E.shipCount(B); return { t: `적 배 ${m.winCount}부대 이하로`, v: Math.min(1, (all - now) / Math.max(1, all - m.winCount)), s: `${now}부대 남음` }; }
    const b = foes.find(u => u.boss);
    if (b) return { t: `${/대장/.test(b.name) ? '' : '대장 '}${b.name} 격파`, v: 1 - b.hp / b.mhp, s: `병력 ${b.hp}` };
    if (/격파/.test(m.win) && m.units.some(u => u.side === 'enemy' && u.spawnTurn && D.officers[u.id].boss)) return { t: m.win.replace(/\(.*\)/, ''), v: 0, s: '아직 나타나지 않음' };
    const a = foes.filter(u => u.alive).length; return { t: '적 모두 물리치기', v: foes.length ? 1 - a / foes.length : 0, s: `${a}부대 남음` };
  }
  /* 음악도 싸움을 따라감: 대장이 몰리거나, 우리 대장이 위태롭거나, 턴이 얼마 안 남으면 몰아치는 곡으로 */
  function battleMusic(first) {
    if (!B || ui.mode === 'deploy') return; const lead = [].concat(B.map.leader || 'yi_sunsin').map(id => B.units.find(u => u.id === id)).filter(Boolean), bs = B.units.filter(u => u.boss && u.alive);
    const hot = !first && !B.map.tutorial && (bs.some(b => b.hp < b.mhp * .5) || lead.some(u => u.alive && u.hp < u.mhp * .4) || B.map.turnLimit - B.turn <= 2 || (B.map.winCount != null && E.shipCount(B) <= B.map.winCount + 2));
    S.music(hot ? 'boss' : B.map.night ? 'tense' : B.map.land ? 'land' : 'battle');
  }
  function updateTop() {
    const side = ui.mode === 'deploy' ? '출진 준비' : { player: '아군', ally: '우군', enemy: '적군' }[B.phase];
    const foes = B.units.filter(u => u.alive && u.side === 'enemy').length, left = B.units.filter(u => u.alive && u.side === 'player' && !u.acted).length;
const go = goalNow(), T = $('turnInfo');
    if (isWide()) T.innerHTML = `<div class="ti-t">${B.map.title}</div><div class="ti-n">${ui.mode === 'deploy' ? '<b>출진 준비</b>' : `<b>${B.turn}</b><span>/ ${B.map.turnLimit}턴</span><em class="ph-${B.phase}">${side} 차례</em>`}</div>
      <div class="ti-g"><span>목표</span>${go.t}</div>${go.v == null ? '' : `<div class="bar"><i style="width:${go.v * 100}%"></i></div>`}<div class="ti-s"><span>${go.s}</span><span>${ui.mode === 'deploy' ? `적 ${foes}부대` : `움직일 부대 ${left}`}</span></div>`;
    else T.textContent = ui.mode === 'deploy' ? `${B.map.title} · 출진 준비 · 적 ${foes}부대` : `제 ${B.turn} 턴 / ${B.map.turnLimit} · ${side} 차례 · ${go.t} (${go.s}) · 움직일 부대 ${left}`;
    $('btnEnd').classList.toggle('ready', ui.mode !== 'deploy' && B.phase === 'player' && left === 0);
    if (!ui.sel && ui.mode !== 'enemyTurn' && !(ui.hover && E.unitAt(B, ui.hover.x, ui.hover.y))) showUnitInfo(null);
    const lim = undoLimit(); $('btnUndo').disabled = !lim || !(ui.undo && ui.undo.length) || B.phase !== 'player';
    $('btnUndo').dataset.tip = lim === Infinity ? '한 수 무르기 (Z) · 쉬움: 무제한' : lim ? `한 수 무르기 (Z) · 남은 ${Math.max(0, lim - (B.flags.undoUsed || 0))}번` : '어려움에서는 무르기 없음';
    $('btnDanger').classList.toggle('on', ui.danger || SET.dangerAlways);
    drawWeather(B.map.weather); $('battle').classList.toggle('deploying', ui.mode === 'deploy');
  }
  const SKY = { '맑음': 'clear', '새벽': 'dawn', '밤': 'night', '썰물': 'ebb' };
  function drawWeather(w) {
    const c = $('weatherPic'); if (c.dataset.w === w) return;
    c.dataset.w = w; c.style.backgroundImage = `url(assets/bg/w_${SKY[w] || 'clear'}.jpg)`; c.innerHTML = `<span>${w}</span>`;
  }
  function showForecast(a, t, from) {
    const f = E.forecast(B, a, t, from); const el = $('forecast');
    const back = E.inRange(t, t, from) && !E.isConfused(t) ? E.forecast(B, t, a, t, true) : null;
    const col = (u, o, tail) => { const lost = o ? Math.min(u.hp, o.dmg) : 0, kill = lost >= u.hp;
      return `<div class="fu"><div class="fn side-${u.side}">${u.name}</div><div class="bar"><i style="width:${u.hp / u.mhp * 100}%"></i><u style="left:${(u.hp - lost) / u.mhp * 100}%;width:${lost / u.mhp * 100}%"></u></div><div class="fh">${u.hp} <b>→ ${u.hp - lost}</b>${kill ? '<em>격파!</em>' : ''}</div><div class="fd">${tail}</div></div>`; };
    el.classList.remove('hidden');
    el.innerHTML = `<div class="fc">${col(a, back, back ? `반격 받음 ${D.atkTypeName[back.type]} ${back.dmg}<br>맞을 확률 ${back.hit}%` : '<span class="ok">반격 받지 않음</span>')}<div class="vs">▶</div>${col(t, f, `${D.atkTypeName[f.type]} <b>${f.dmg}</b> · 명중 <b>${f.hit}%</b><br>필살 ${f.crit}% · 두 번 치기 ${f.dbl}%`)}</div>
      ${f.notes.length ? `<div class="notes">${f.notes.map(n => `<span>${n}</span>`).join('')}</div>` : ''}<div class="fgo">${lastPointer === 'mouse' ? '누르면' : '한 번 더 누르면'} 공격 · 취소는 오른쪽 클릭</div>`;
    const r = cv.getBoundingClientRect(), sr = $('stage').getBoundingClientRect(), k = r.width / MW(), ox = r.left - sr.left, oy = r.top - sr.top;
    const w = el.offsetWidth, h = el.offsetHeight, y0 = Math.min(a.y, t.y) * CELL * k + oy, y1 = (Math.max(a.y, t.y) + 1) * CELL * k + oy;
    el.style.left = Math.max(6, Math.min(sr.width - w - 6, ox + (t.x + .5) * CELL * k - w / 2)) + 'px';
    el.style.top = (y0 - h - 12 > 4 ? y0 - h - 12 : Math.min(sr.height - h - 6, y1 + 12)) + 'px';
  }
  const hideForecast = () => $('forecast').classList.add('hidden');

  /* ── 명령 메뉴 ── */
  function menu(items, at) {
    const m = $('cmdMenu'); m.innerHTML = ''; m.classList.remove('hidden');
    for (const it of items) {
      if (it.title) { const d = document.createElement('div'); d.className = 'mtitle'; d.textContent = it.title; m.appendChild(d); continue; }
      const b = document.createElement('button'); b.textContent = it.label; b.disabled = !!it.disabled || !tutAllowMenu(it.key); if (it.tip) b.title = it.tip;
      if (tutMenuKey() && it.key === tutMenuKey()) b.classList.add('tut-glow');
      b.onclick = e => { e.stopPropagation(); S.play('select'); tutHitMenu(it.key); it.fn(); }; m.appendChild(b);
    }
    const r = cv.getBoundingClientRect(), sr = $('stage').getBoundingClientRect(), k = r.width / MW();
    let left = r.left - sr.left + (at.x + 1) * CELL * k + 6, top = r.top - sr.top + at.y * CELL * k;
    if (left > sr.width - 140) left -= CELL * k + 150;
    m.style.left = left + 'px'; m.style.top = Math.max(6, Math.min(top, sr.height - m.offsetHeight - 8)) + 'px';
  }
  const hideMenu = () => $('cmdMenu').classList.add('hidden');

  /* ── 입력 ── */
  function cellFromEvent(e) {
    const r = cv.getBoundingClientRect();
    return { x: Math.floor((e.clientX - r.left) / r.width * B.map.w), y: Math.floor((e.clientY - r.top) / r.height * B.map.h) };
  }
  cv.addEventListener('mousemove', e => {
    if (B) hoverCell(cellFromEvent(e));
  });
  function hoverCell(c) {
    if (ui.hover && ui.hover.x === c.x && ui.hover.y === c.y) return;
    ui.hover = c; showTerrain(c.x, c.y);
    const u = E.unitAt(B, c.x, c.y);
    if (ui.mode === 'idle' || ui.mode === 'enemyTurn' || ui.mode === 'deploy') showUnitInfo(u);
    if (ui.mode === 'target' && u && ui.atk.some(a => a.x === c.x && a.y === c.y) && E.foes(ui.sel, u)) showForecast(ui.sel, u, ui.from); else if (ui.mode === 'target') hideForecast();
  }
  const padInfo = () => { const u = B && ui.hover && E.unitAt(B, ui.hover.x, ui.hover.y); if (u && !ui.busy) detail(u); };
  cv.addEventListener('contextmenu', e => { e.preventDefault(); if (!B || ui.busy) return; rightClick(cellFromEvent(e)); });
  let pressT = null, pressed = false;
  cv.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; pressed = false; const c = cellFromEvent(e); pressT = setTimeout(() => { pressed = true; if (!ui.busy) rightClick(c); }, 550); });
  let pressXY = null;
  cv.addEventListener('pointerdown', e => { pressXY = { x: e.clientX, y: e.clientY }; }, true);
  const pressEnd = () => { clearTimeout(pressT); if (pressed) setTimeout(() => { pressed = false; }, 400); };
  cv.addEventListener('pointerup', pressEnd);
  cv.addEventListener('pointercancel', pressEnd);
  cv.addEventListener('pointermove', e => { if (!pressXY || Math.hypot(e.clientX - pressXY.x, e.clientY - pressXY.y) > 10) clearTimeout(pressT); });
  function rightClick(c) {
    if (ui.mode === 'deploy') { const u = E.unitAt(B, c.x, c.y); if (u) return detail(u); ui.sel = null; return; }
    if (ui.mode !== 'idle' && ui.mode !== 'enemyTurn') return cancel();
    const u = E.unitAt(B, c.x, c.y);
    if (u) return detail(u);
    sysMenu(c);
  }
  function sysMenu(at) {
    menu([{ title: '시스템 메뉴' },
      { label: '부대 일람', fn: () => { hideMenu(); roster(); } },
      { label: '승리 조건', fn: () => { hideMenu(); conditions(); } },
      { label: '전투 기록', fn: () => { hideMenu(); BK.battleLog(); } },
      { label: '도감', fn: () => { hideMenu(); codex(); } },
      { label: (ui.danger ? '위험 범위 끄기' : '위험 범위 보기'), fn: () => { hideMenu(); toggleDanger(); } },
      { label: '저장·불러오기', fn: () => { hideMenu(); saveMenu(); } },
      { label: '설정', fn: () => { hideMenu(); settings(); } },
      { label: '턴 종료', fn: () => { hideMenu(); endTurn(); } },
      { label: '타이틀로', fn: async () => { hideMenu(); if (await modal('<h2>타이틀로 갈까요?</h2><p>마지막 자동 저장부터 「이어 하기」로 다시 할 수 있습니다.</p>', [{ label: '타이틀로', v: true }, { label: '취소', v: false }])) toTitle(); } },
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
      ${u.acc ? `<tr><td>보물</td><td colspan="3">${u.acc} — ${D.items[u.acc].desc}</td></tr>` : ''}
      <tr><td>책략</td><td colspan="3">${st.length ? st.map(n => (D.strategies[n].fantasy ? '✦' : '') + n).join(', ') : '없음'}</td></tr>
      <tr><td>상태</td><td colspan="3">${u.buffs.length ? u.buffs.map(b => ({ atk: '학익진(공격+20%)', hit: '연기(명중−20%)', confuse: '혼란' })[b.kind] + ` ${b.turns}턴`).join(', ') : '보통'}</td></tr></table>
      ${E.trait(u) ? `<p class="tr"><b>특기 「${E.trait(u).n}」</b> ${E.trait(u).d}</p>` : ''}${(u.note || D.officers[u.id].note) ? `<p class="small">${(u.note || D.officers[u.id].note)}</p>` : ''}</div></div>`);
  }
  function conditions() {
    const m = B.map;
    modal(`<h2>${m.title} <span class="small">${m.date}</span></h2><h3>승리 조건</h3><p>${m.win}</p><h3>패배 조건</h3><p>${m.lose}</p><h3>추가 목표</h3><ul>${m.bonus.map(b => `<li>${b}</li>`).join('')}</ul><p class="small">지금 ${B.turn}턴 · 고른 작전: ${((CHAP(B.mapId) || {}).council ? ((CHAP(B.mapId).council.opts.find(o => o.v === B.flags.plan) || {}).note || '-') : '정해진 작전')}${B.map.hold ? ` · 교대 사격 ${B.flags.rotate ? '켜짐' : '아직 아님'}` : ''}</p>`);
  }
  function undoLimit() { if (!B || B.map.tutorial) return 0; return { easy: Infinity, normal: 3, hard: 0 }[diff] ?? 0; }
  function undo() {
    if (!B || ui.busy || B.phase !== 'player' || !['idle', 'move'].includes(ui.mode)) return;
    const lim = undoLimit(), used = B.flags.undoUsed || 0;
    if (!lim) return toast(B.map.tutorial ? '전투 연습에서는 무르기를 쓰지 않습니다' : '어려움 난이도에서는 무르기를 쓸 수 없습니다');
    if (!ui.undo || !ui.undo.length) return toast('이번 턴에 무를 행동이 없습니다');
    if (used >= lim) return toast(`무르기는 한 전투에 ${lim}번까지입니다`);
    const stack = ui.undo.slice(0, -1), snap = ui.undo[ui.undo.length - 1];
    B = E.deserialize(snap); B.flags.undoUsed = used + 1; anim.clear(); hideMenu(); hideForecast();
    ui = { mode: 'idle', sel: null, cells: [], atk: [], hover: null, danger: ui.danger, busy: false, undo: stack };
    S.play('cancel'); autoSaveBattle(); updateTop();
    toast(lim === Infinity ? '한 수 물렀습니다' : `한 수 물렀습니다 (남은 ${lim - used - 1}번)`);
  }
  function toggleDanger() { ui.danger = !ui.danger; updateTop(); tutHit('button', 'btnDanger'); }
  async function saveMenu() {
    if (B && B.map.tutorial) return toast('전투 연습은 저장하지 않습니다');
    const list = allSaves();
    const r = await modal(`<h2>저장·불러오기</h2><table class="saves">${list.map(x => `<tr><td>${x.name}</td><td>${saveDesc(x.d)}</td></tr>`).join('')}</table><p class="small">전투 중 아무 때나 저장할 수 있어요. 자동 저장은 행동할 때마다 덮어씁니다.</p>`,
      [{ label: '1번에 저장', v: 1 }, { label: '2번에 저장', v: 2 }, { label: '3번에 저장', v: 3 }, { label: '불러오기', v: 'load' }, { label: '닫기', v: null }]);
    if (typeof r === 'number') {
      if (ui.busy || ui.mode !== 'idle' || B.phase !== 'player') return toast('행동을 마친 뒤 저장할 수 있어요');
      const old = saveRead(slotKey(r));
      if (old && !(await modal(`<h2>${r}번 칸 덮어쓰기</h2><p>${saveDesc(old)}</p>`, [{ label: '덮어쓰기', v: true }, { label: '취소', v: false }]))) return;
      toast(saveWrite(slotKey(r), { kind: 'battle', b: E.serialize(B), diff, plan: chosenPlan }) ? `${r}번 칸에 저장했습니다` : '저장 실패(브라우저 저장 공간을 확인하세요)');
    }
    if (r === 'load') { if (ui && (ui.busy || !['idle', 'deploy'].includes(ui.mode))) return toast('행동을 마친 뒤 불러올 수 있어요'); loadMenu(false); }
  }
  const settings = () => BK.settings();
  cv.addEventListener('click', e => { if (pressed) { pressed = false; return; } if (!B || ui.busy) return; if (ui.mode === 'deploy') return deployClick(cellFromEvent(e)); onCell(cellFromEvent(e)); });
  document.addEventListener('keydown', e => {
    if (!B || ui.busy || ui.mode === 'deploy' || !$('dialog').classList.contains('hidden') || !$('modal').classList.contains('hidden')) return;
    if (e.key === 'Escape') cancel();
    if (e.key === 'e' || e.key === 'E') endTurn();
    if (e.code === 'Space') e.preventDefault();
    if (e.key === 'n' || e.key === 'N') nextUnit(e.shiftKey ? -1 : 1);
    if (e.key === 'h' || e.key === 'H') BK.battleLog();
    if (e.key === 'i' || e.key === 'I') padInfo();
    if (e.key === 'd' || e.key === 'D') toggleDanger();
    if (e.key === 'f' || e.key === 'F') cycleSpeed();
    if (e.key === 'l' || e.key === 'L') roster();
    if (e.key === 'z' || e.key === 'Z') undo();
  });

  function cancel() {
    if (ui.busy) return; if (tutGuided()) return tutNudge(); hideForecast();
    if (ui.mode === 'target' || ui.mode === 'strat' || ui.mode === 'item') { openCommand(); S.play('cancel'); return; }
    if (ui.mode === 'command') { // 이동 취소
      const u = ui.sel; u.x = ui.from0.x; u.y = ui.from0.y; anim.delete(u.uid); hideMenu(); S.play('cancel'); return selectUnit(u);
    }
    ui = { ...ui, mode: 'idle', sel: null, cells: [], atk: [] }; hideMenu();
  }

  function selectUnit(u) {
    ui.mode = 'move'; ui.sel = u; ui.from0 = { x: u.x, y: u.y }; ui.pending = E.serialize(B);
    ui.cells = E.reachable(B, u); ui.dangerSet = null;
    ui.atk = []; ui.reach = reachFoes(u);
    showUnitInfo(u); S.play('select');
    tutHit('select', u.uid);
  }

  /* 이동해서 칠 수 있는 적과, 그때 가장 좋은 자리(반격 없는 곳 → 덜 위험한 곳 → 가까운 곳) */
  function reachFoes(u) {
    const cells = E.reachable(B, u), dz = new Set(dangerCells().map(c => c.x + ',' + c.y)), out = [];
    for (const t of B.units) { if (!t.alive || !E.foes(u, t)) continue; let best = null;
      for (const c of cells) if (E.inRange(u, c, t)) { const s = (E.inRange(t, t, c) && !E.isConfused(t) ? -50 : 0) - (dz.has(c.x + ',' + c.y) ? 20 : 0) + (E.terrainPct(B, u, c.x, c.y) - 100) - (E.inNarrow(B, c.x, c.y) ? 30 : 0) - E.dist(u, c); if (!best || s > best.s) best = { s, c }; }
      if (best) out.push({ t, c: best.c }); }
    return out;
  }
  /* 손가락으로 할 때는 마우스를 올려 볼 수 없으니, 첫 번째 누름은 예상 피해를 보여 주고 두 번째에 공격 */
  let lastPointer = 'mouse'; cv.addEventListener('pointerdown', e => { lastPointer = e.pointerType; }, true);
  function confirmTap(t) {
    if (lastPointer === 'mouse' || ui.aim === t.uid) return true;
    ui.aim = t.uid; showForecast(ui.sel, t, ui.from); toast('한 번 더 누르면 공격합니다', 1400); return false;
  }
  async function onCell(c) {
    if (B.phase !== 'player') return;
    { const ts = tutCur(); if (ts && (ts.type === 'info' || ts.type === 'button')) return tutNudge(); }
    const u = E.unitAt(B, c.x, c.y);
    if (ui.mode === 'idle') {
      if (u && u.side === 'player' && !u.acted) { if (!tutAllow('select', u.uid)) return tutNudge(); return selectUnit(u); }
      if (u) {
        showUnitInfo(u); ui.peek = true;
        const still = u.side === 'enemy' && !B.flags.lured;
        ui.cells = still ? [] : E.reachableAI(B, u);
        const seen = new Map(); for (const c of (still ? [{ x: u.x, y: u.y }] : ui.cells)) for (const a of E.attackCells(u, c)) seen.set(a.x + ',' + a.y, a);
        ui.atk = [...seen.values()].filter(a => !ui.cells.some(c => c.x === a.x && c.y === a.y));
        if (still) toast(`${u.name}: 아직 자리를 지키고 있습니다. 빨간 칸은 지금 자리에서 닿는 사거리`, 2200);
        return;
      }
      ui.cells = []; ui.atk = []; return;
    }
    if (ui.mode === 'move') {
      if (ui.cells.some(k => k.x === c.x && k.y === c.y)) {
        if (!tutAllow('move', c)) return tutNudge();
        const s = ui.sel; ui.cells = []; ui.busy = true;
        await animateMove(s, c); s.x = c.x; s.y = c.y; ui.from = { x: c.x, y: c.y }; ui.busy = false;
        if (E.inNarrow(B, c.x, c.y) && s.family !== 'scout' && !B.flags.narrowWarned && B.flags.lured) { B.flags.narrowWarned = true; await say(D.scenes.narrowWarn); }
        openCommand(); tutHit('move', c); return;
      }
      if (tutGuided()) return tutNudge();
      const rf = u && (ui.reach || []).find(r => r.t === u);
      if (rf) { // 적을 바로 누르면: 좋은 자리로 옮긴 뒤 예상 피해를 보여 줌
        const s = ui.sel; ui.cells = []; ui.busy = true; await animateMove(s, rf.c); s.x = rf.c.x; s.y = rf.c.y; ui.from = { x: s.x, y: s.y }; ui.busy = false;
        ui.mode = 'target'; ui.action = 'attack'; ui.atk = E.attackCells(s, s); ui.aim = u.uid; showForecast(s, u, ui.from); return;
      }
      if (u && u.side === 'player' && !u.acted && u !== ui.sel) return selectUnit(u);
      return cancel();
    }
    if (ui.mode === 'command' && u && E.foes(ui.sel, u) && E.inRange(ui.sel, ui.sel, u) && !tutGuided()) { hideMenu(); ui.mode = 'target'; ui.action = 'attack'; ui.atk = E.attackCells(ui.sel, ui.sel); ui.aim = u.uid; showForecast(ui.sel, u, ui.from); return; }
    if (ui.mode === 'target') {
      if (!ui.atk.some(a => a.x === c.x && a.y === c.y)) return;
      const t = u; if (!t) return;
      if (!tutAllow('target', t.uid)) return tutNudge();
      if (ui.action === 'attack' && E.foes(ui.sel, t) && !confirmTap(t)) return;
      hideForecast(); ui.aim = null;
      if (ui.action === 'attack' && E.foes(ui.sel, t)) return doAttack(ui.sel, t);
      if (ui.action === 'strat') { const ok = E.stratTargets(B, ui.sel, ui.strat).includes(t); if (ok) return doStrategy(ui.sel, ui.strat, t); }
      if (ui.action === 'item' && !E.foes(ui.sel, t)) return doItem(ui.sel, ui.item, t);
    }
  }

  function openCommand() {
    const u = ui.sel; ui.mode = 'command'; ui.cells = []; ui.atk = E.attackCells(u, u);
    const foesIn = B.units.filter(t => t.alive && E.foes(u, t) && E.inRange(u, u, t));
    const strats = E.strategiesOf(u);
    const itemNames = Object.keys(u.items || {}).filter(n => D.items[n] && D.items[n].kind !== 'acc' && D.items[n].kind !== 'treasure');
    menu([
      { label: '공격', key: '공격', disabled: !foesIn.length, fn: () => { ui.mode = 'target'; ui.action = 'attack'; ui.aim = null; ui.atk = E.attackCells(u, u); hideMenu(); } },
      { label: '책략', key: '책략', disabled: !strats.length, fn: () => stratMenu(u, strats) },
      { label: '도구', key: '도구', disabled: !itemNames.length, fn: () => itemMenu(u, itemNames) },
      { label: '대기', key: '대기', fn: () => finishAction(u) },
      { label: '취소', key: '취소', fn: cancel },
    ], u);
  }
  function stratMenu(u, strats) {
    ui.mode = 'strat';
    menu([{ title: `책략력 ${u.mp}` }, ...strats.map(n => {
      const s = D.strategies[n]; const tg = E.stratTargets(B, u, n);
      return { key: n, label: `${s.fantasy ? '✦' : ''}${n} (${s.mp})`, tip: s.desc, disabled: !tg.length, fn: () => {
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
  /* 지나가는 길: 섬을 가로지르지 않고 갈 수 있는 칸으로만 이어 감 */
  function pathTo(u, to) {
    const W = B.map.w, k = (x, y) => y * W + x, best = new Map([[k(u.x, u.y), 0]]), from = new Map(), q = [[u.x, u.y, 0]];
    while (q.length) { q.sort((a, b) => a[2] - b[2]); const [x, y, c] = q.shift(); if (x === to.x && y === to.y) break; if (c > best.get(k(x, y))) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= B.map.h) continue; const m = E.moveCost(B, u, nx, ny); if (m >= 99) continue; const o = E.unitAt(B, nx, ny); if (o && E.foes(o, u)) continue; const c2 = c + m; if (!best.has(k(nx, ny)) || best.get(k(nx, ny)) > c2) { best.set(k(nx, ny), c2); from.set(k(nx, ny), [x, y]); q.push([nx, ny, c2]); } } }
    const out = [[to.x, to.y]]; let c = [to.x, to.y]; while (from.has(k(c[0], c[1]))) { c = from.get(k(c[0], c[1])); out.unshift(c); } return c[0] === u.x && c[1] === u.y ? out : [[u.x, u.y], [to.x, to.y]];
  }
  function animateMove(u, to, silent, drift) {
    return new Promise(res => {
      if (u.x === to.x && u.y === to.y) return res();
      const way = drift ? [[u.x, u.y], [to.x, to.y]] : pathTo(u, to), n = way.length - 1, per = (drift ? 420 : n > 4 ? 105 : 130) / (B.phase !== 'player' ? SPEED[SET.speed] : SET.speed === 'normal' ? 1 : 1.6), t0 = performance.now(), dur = per * n + 60; let wakeT = 0;
      const sea = !B.map.land && u.family !== 'jp_land'; if (!silent) S.play(sea ? 'move' : 'march');
      (function step() { const T = performance.now(), k = Math.min(1, (T - t0) / dur), e = k < .5 ? k + (k * k - k * .5) * .5 : k - ((1 - k) * (1 - k) - (1 - k) * .5) * .5, s = Math.min(n - .0001, Math.max(0, e) * n), i = Math.floor(s), f = s - i, a = way[i], b = way[i + 1], x = (a[0] + (b[0] - a[0]) * f) * CELL, y = (a[1] + (b[1] - a[1]) * f) * CELL;
        if (b[0] !== a[0] && !drift) u.face = b[0] > a[0] ? 1 : -1; anim.set(u.uid, { x, y });
        if (T - wakeT > 55) { wakeT = T; const dx = b[0] - a[0], dy = b[1] - a[1]; fx.push(sea ? { kind: 'wake', x: x + 24 - dx * 16, y: y + 34 - dy * 10, dx, dy, t0: T, dur: 950 } : { kind: 'dust', x: x + 24 - dx * 14 + (Math.random() - .5) * 12, y: y + 40, t0: T, dur: 620 }); }
        if (k < 1) requestAnimationFrame(step); else { anim.delete(u.uid); res(); } })();
    });
  }
  function center(u) { return { x: u.x * CELL + CELL / 2, y: u.y * CELL + CELL / 2 }; }
  async function lunge(a, t) {
    const p0 = { x: a.x * CELL, y: a.y * CELL }; const dx = Math.sign(t.x - a.x) * 10, dy = Math.sign(t.y - a.y) * 10;
    anim.set(a.uid, { x: p0.x + dx, y: p0.y + dy }); await wait(120); anim.delete(a.uid);
  }
  function hpWin(a, t, before, snap) {
    const el = $('hpWin');
    if (!a) { el.classList.add('hidden'); return; }
    const row = (u, hp0, hp1) => `<div class="row"><b style="color:${SIDE_LIT[u.side]}">${(D.officers[u.id] || {}).tag || u.name.replace(/\(.*\)/, '').trim()}</b><div class="bar"><i style="width:${hp0 / u.mhp * 100}%" data-to="${hp1 / u.mhp * 100}"></i></div><span>${hp1}</span></div>`;
    const aHp = snap && snap.aHp != null ? snap.aHp : a.hp, tTo = snap && snap.tAfter != null ? snap.tAfter : t.hp;
    el.innerHTML = row(a, aHp, aHp) + row(t, before, tTo);
    el.classList.remove('hidden');
    const r = cv.getBoundingClientRect(), sr = $('stage').getBoundingClientRect(), k = r.width / MW(), C = camAt(cam.tz, cam.tx, cam.ty);
    const X = x => r.left - sr.left + (x * CELL * C.z + C.ox) * k, Y = y => r.top - sr.top + (y * CELL * C.z + C.oy) * k;
    const top = Y(Math.min(t.y, a.y)) - el.offsetHeight - 34 * C.z * k;
    el.style.left = Math.max(6, Math.min(sr.width - el.offsetWidth - 6, X(t.x + .5) - el.offsetWidth / 2)) + 'px';
    el.style.top = Math.min(sr.height - el.offsetHeight - 6, top < 4 ? Y(Math.max(t.y, a.y) + 1) + 10 : top) + 'px';
    requestAnimationFrame(() => el.querySelectorAll('i[data-to]').forEach(i => i.style.width = i.dataset.to + '%'));
  }
  const chips = (c, n, cols) => { const t0 = performance.now(); for (let i = 0; i < n; i++) fx.push({ kind: 'chip', x: c.x, y: c.y, vx: (Math.random() - .5) * 74, vy: -26 - Math.random() * 34, vr: (Math.random() - .5) * 16, s: 2 + Math.random() * 4, color: cols[i % cols.length], t0: t0 + Math.random() * 60, dur: 620 + Math.random() * 300 }); };
  /* 쏘는 장면: 포탄·화살·총탄이 실제로 날아가 닿은 뒤 피해가 뜸 */
  async function shoot(a, t, r) {
    const A = center(a), C = center(t), now = performance.now(), slow = B.phase !== 'player' ? SPEED[SET.speed] : SET.speed === 'normal' ? 1 : 1.6;
    const off = i => r.hit ? [(Math.random() - .5) * 14, (Math.random() - .5) * 10] : [(i % 2 ? 1 : -1) * (20 + Math.random() * 8), 8 + Math.random() * 14];
    const dist = Math.hypot(C.x - A.x, C.y - A.y), ux = (C.x - A.x) / (dist || 1), uy = (C.y - A.y) / (dist || 1), mx = A.x + ux * 20, my = A.y - 4 + uy * 16;
    if (/cannon|pao|gun|volley/.test(r.type)) anim.set(a.uid + ':kick', { t: now, x: -ux, y: -uy });
    if (r.type === 'volley') {
      for (let i = 0; i < 22; i++) { const [ox, oy] = [(Math.random() - .5) * 40, (Math.random() - .5) * 30], d = i * 24 / slow; fx.push({ kind: i % 2 ? 'arrow' : 'tracer', x: A.x + (Math.random() - .5) * 10, y: A.y - 8, x2: C.x + ox, y2: C.y + oy, h: 12, t0: now + d, dur: 240 / slow }); if (i % 3 === 0) fx.push({ kind: 'smoke', x: mx, y: my, vx: ux * 26 + (Math.random() - .5) * 16, vy: uy * 26 - 8, t0: now + d, dur: 900 }, { kind: 'boom', x: mx, y: my, r: 10, t0: now + d, dur: 130 }); }
      S.play('gun'); setTimeout(() => S.play('gun'), 180); setTimeout(() => S.play('gun'), 340); shake(1.6, 420); await wait(760);
    } else if (r.type === 'cannon' || r.type === 'pao') {
      const n = 3, dur = (240 + dist * 1.5) / slow;
      for (let i = 0; i < n; i++) { const [ox, oy] = off(i), d = i * 90 / slow; fx.push({ kind: 'boom', x: mx, y: my, r: 13, t0: now + d, dur: 170 }); for (let q = 0; q < 3; q++) fx.push({ kind: 'smoke', x: mx, y: my, vx: ux * (16 + q * 9) + (Math.random() - .5) * 12, vy: uy * (16 + q * 9) - 6, t0: now + d + q * 25, dur: 850 }); if (r.hit) fx.push({ kind: 'boom', x: C.x + ox, y: C.y + oy, r: 17, t0: now + d + dur, dur: 330 }, { kind: B.map.land ? 'smoke' : 'splash', x: C.x + ox * 2.2, y: C.y + 15, t0: now + d + dur + 40, dur: 560 }); fx.push({ kind: 'ball', x: mx, y: my, x2: C.x + ox, y2: C.y + oy, h: 22 + dist * .12, t0: now + d, dur }); if (!r.hit) fx.push({ kind: B.map.land ? 'smoke' : 'splash', x: C.x + ox, y: C.y + oy, t0: now + d + dur, dur: 620 }); }
      S.play('cannon'); await wait((dur + 150) * slow);
    } else if (r.type === 'arrow') {
      const dur = (200 + dist * 1.2) / slow; for (let i = 0; i < 8; i++) { const [ox, oy] = off(i); fx.push({ kind: 'arrow', x: A.x + (Math.random() - .5) * 18, y: A.y - 8, x2: C.x + ox, y2: C.y + oy, h: 18 + dist * .2, t0: now + i * 28, dur }); }
      S.play('arrow'); await wait((dur + 200) * slow);
    } else if (r.type === 'gun') {
      for (let i = 0; i < 6; i++) { const [ox, oy] = off(i), d = i * 45; fx.push({ kind: 'tracer', x: A.x + (Math.random() - .5) * 22, y: A.y - 6, x2: C.x + ox, y2: C.y + oy, t0: now + d, dur: 170 }); fx.push({ kind: 'smoke', x: mx + (Math.random() - .5) * 18, y: my - 2, vx: ux * 20, vy: uy * 20 - 8, t0: now + d, dur: 700 }, { kind: 'flash', x: mx + (Math.random() - .5) * 16, y: my, t0: now + d, dur: 90 }); }
      S.play('gun'); await wait(420);
    } else { await lunge(a, t); S.play(r.type === 'blade' ? 'board' : r.type); }
  }
  async function playStrike(r) {
    const a = B.units.find(u => u.uid === r.attacker), t = B.units.find(u => u.uid === r.target);
    const c = center(t);
    await camTo(a, t);
    if (r.crit) { S.play('crit'); await cutin(a, r.counter ? '반격 필살!' : '필살!'); }
    if (r.double) await cutin(a, '쌍격!');
    await shoot(a, t, r);
    if (SET.speed !== 'skip' || B.phase === 'player') hpWin(a, t, r.tBefore != null ? r.tBefore : t.hp + (r.dmg || 0), r);
    const now = performance.now();
    if (!r.hit) { fx.push({ kind: 'num', text: '빗나감', color: '#dfe6ee', x: c.x, y: c.y - 10, t0: now, dur: 900 }); S.play('miss'); await wait(450); hpWin(null); return; }
    S.play(r.type === 'arrow' ? 'thud' : 'hit'); anim.set(t.uid + ':hit', now); fx.push({ kind: r.crit ? 'boom' : 'flash', x: c.x, y: c.y, r: 34, t0: now, dur: r.crit ? 460 : 300 }); chips(c, r.crit ? 16 : 9, ['#8a5a2c', '#5c3a1c', '#c89455']); if (B.phase === 'player' || SET.speed !== 'skip') shake(r.crit ? 6 : r.type === 'gun' || r.type === 'arrow' ? 1.2 : 2.6);
    fx.push({ kind: 'num', text: '-' + r.dmg, big: r.crit, color: r.crit ? '#ffcf4a' : '#fff', x: c.x, y: c.y - 8, t0: now, dur: 1000 });
    await wait(620);
    if (r.kill) { anim.set(t.uid + ':sink', performance.now()); S.play('sink'); chips(c, 14, ['#8a5a2c', '#3a2816', '#e8d9b0']); for (let i = 0; i < 4; i++) fx.push({ kind: B.map.land || t.family === 'jp_land' ? 'smoke' : 'splash', x: c.x + (Math.random() - .5) * 34, y: c.y + 8 + Math.random() * 8, t0: performance.now() + i * 120, dur: 700 }); await wait(760); }
    hpWin(null);
  }
  /* 가까이 보는 전투 장면. 쓰지 않는 때에는 지도 위에서 바로 싸움 */
  const face2 = (a, t) => { if (t.x !== a.x) { if (!a.anchored) a.face = t.x > a.x ? 1 : -1; if (!t.anchored) t.face = t.x > a.x ? -1 : 1; } };
  function duelOn(a, t, res) { if (!window.DUEL || SET.duel === 'off' || calm) return false; if (B.phase === 'player') return SET.speed !== 'skip'; if (SET.speed !== 'normal') return false; return SET.duel === 'all' || res.some(r => r.kill) && (a.portrait || t.portrait) && (a.named || t.named || !(D.officers[t.id] || {}).generic); }
  const duelUnit = (u, hp0) => ({ uid: u.uid, side: u.side, art: D.classes[u.cls].sprite || u.family, name: (D.officers[u.id] || {}).tag || u.name.replace(/ ?\(.*\)/, ''), portrait: portraitSrc(u.portrait), hp0, mhp: u.mhp, u });
  async function playStrikes(res, a, t) {
    const list = res.filter(r => r.attacker); face2(a, t); logStrikes(list);
    if (list.length && duelOn(a, t, list)) {
      const r0 = list[0]; await camTo(a, t); hideForecast();
      const ok = await DUEL.play({ a: duelUnit(a, r0.aHp), t: duelUnit(t, r0.tBefore), strikes: list, weather: B.map.weather, land: !!B.map.land, fast: SET.speed === 'normal' ? 1 : 1.9, still: SET.soft, host: $('battle'), play: (n, d) => S.play(n, d), cutin: (u, tx) => cutin(u.u, tx), img: k => IMG['u_' + k], typeName: k => D.atkTypeName[k] });
      if (ok) { const now = performance.now(); for (const u of [a, t]) { const sum = list.filter(r => r.target === u.uid).reduce((x, r) => x + (r.dmg || 0), 0), c = center(u); if (sum) fx.push({ kind: 'num', text: '-' + sum, color: '#fff', x: c.x, y: c.y - 8, t0: now, dur: 900 }); if (!u.alive) { anim.set(u.uid + ':sink', now); S.play('sink'); chips(c, 14, ['#8a5a2c', '#3a2816', '#e8d9b0']); for (let i = 0; i < 4; i++) fx.push({ kind: B.map.land || u.family === 'jp_land' ? 'smoke' : 'splash', x: c.x + (Math.random() - .5) * 34, y: c.y + 8 + Math.random() * 8, t0: now + i * 120, dur: 700 }); } } await wait(list.some(r => r.kill) ? 700 : 260); return; }
    }
    for (const r of list) await playStrike(r);
  }
  const nm = u => `<b class="side-${u.side}">${u.name}</b>`, who = id => B.units.find(u => u.uid === id);
  const tally = (k, n) => { const c = B.flags.cnt = B.flags.cnt || {}; c[k] = (c[k] || 0) + (n || 1); };
  function logStrikes(list) { for (const r of list) { const a = who(r.attacker), t = who(r.target); BK.blog(`${nm(a)} ${r.counter ? '반격' : r.double ? '쌍격' : D.atkTypeName[r.type] || '공격'} → ${nm(t)} ${r.hit ? `${r.crit ? '필살 ' : ''}피해 ${r.dmg}` : '빗나감'}${r.kill ? ` · ${B.map.land || t.family === 'jp_land' ? '물러남' : '배를 잃음'}` : ''}`, r.kill ? 'k' : ''); if (r.kill && t.side === 'enemy' && a.side === 'player') { if (r.wing) tally('wing'); if (r.type === 'ram') tally('ram'); } } }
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
    await playStrikes(res, a, t);
    camOff(); await playExtras(res.filter(r => !r.attacker));
    await checkCapture(a, t);
    await afterAction(a);
  }
  // 조건형 보물(조조전식): 권준이 일본 큰 배를 격파(공격·반격·책략) → 층각대선 나포
  async function checkCapture(a, t) {
    if (B.mapId === 'hansan' && a && t && a.id === 'gwon_jun' && !t.alive && t.family === 'jp_big' && !B.flags.awards.includes('노획 조총')) {
      B.flags.awards.push('노획 조총'); S.play('treasure');
      await modal(`<h2>적의 큰 배를 사로잡았다!</h2><p>권준이 일본 수군의 큰 배를 나포하고 「노획 조총」을 얻었습니다.</p><p class="small">실제로도 한산도 대첩에서 순천부사 권준이 적의 층각대선 한 척을 사로잡았습니다.</p>`);
    }
  }
  async function doStrategy(u, name, t) {
    ui.busy = true; hideMenu(); ui.atk = [];
    const s = D.strategies[name];
    if (name === '학익진') await say(D.scenes.hakik);
    if (E.inNarrow(B, u.x, u.y) && u.side === 'player') B.flags.foughtInNarrow = true;
    const res = E.castStrategy(B, u, name, t);
    if (s.kind === 'damage') await camTo(u, t);
    const c = center(t), now = performance.now();
    if (s.kind === 'damage') { S.play('fire'); shake(2, 500); for (let i = 0; i < 3; i++) fx.push({ kind: 'boom', x: c.x + (i - 1) * 13, y: c.y + 6 - i % 2 * 10, r: 22, t0: now + i * 110, dur: 520 }); for (let i = 0; i < 34; i++) fx.push({ kind: 'fire', x: c.x + (Math.random() - .5) * 26, y: c.y + 8, t0: now + i * 28, dur: 760 }); for (let i = 0; i < 6; i++) fx.push({ kind: 'smoke', x: c.x + (Math.random() - .5) * 24, y: c.y - 14, vx: 10, vy: -34, dark: true, t0: now + 260 + i * 90, dur: 1200 }); }
    if (s.kind === 'heal') { S.play('heal'); fx.push({ kind: 'ring', x: c.x, y: c.y, r: 30, t0: now, dur: 700 }); }
    if (s.kind === 'formation') { S.play('buff'); fx.push({ kind: 'ring', x: c.x, y: c.y, r: CELL * 4.5, t0: now, dur: 1100 }); await cutin(u, '학익진!'); }
    if (s.kind === 'confuse' || s.kind === 'smoke') { for (let i = 0; i < 10; i++) fx.push({ kind: 'smoke', x: c.x + (Math.random() - .5) * 60, y: c.y + (Math.random() - .5) * 40, t0: now + i * 50, dur: 1200 }); }
    await wait(600);
    BK.blog(`${nm(u)} 책략 「${name}」`);
    for (const e of res.effects) {
      if (!e.uid) continue; const tu = B.units.find(x => x.uid === e.uid); const cc = center(tu);
      const txt = e.miss ? '실패' : e.dmg ? '-' + e.dmg : e.heal != null ? '+' + e.heal : e.buff || e.status || '';
      fx.push({ kind: 'num', text: txt, color: e.heal ? '#8fff8f' : e.miss ? '#ddd' : '#fff', x: cc.x, y: cc.y - 8, t0: performance.now(), dur: 1000 });
      if (e.dmg || e.miss) BK.blog(`　${nm(tu)} ${e.miss ? '통하지 않음' : '피해 ' + e.dmg}${e.kill ? ' · 물리침' : ''}`, e.kill ? 'k' : ''); if (e.kill && tu.side === 'enemy' && s.kind === 'damage') tally('fire');
      if (e.kill) { anim.set(tu.uid + ':sink', performance.now()); S.play('sink'); }
    }
    await wait(700); camOff();
    await playExtras(res.effects.filter(e => e.exp || e.levelUp));
    if (s.kind === 'damage') await checkCapture(u, t);
    await afterAction(u);
  }
  async function doItem(u, name, t) {
    ui.busy = true; hideMenu(); ui.atk = [];
    E.useItem(B, u, name, t); S.play('heal'); toast(`${t.name}: ${name} 사용`);
    await wait(500); await afterAction(u);
  }
  async function finishAction(u) { ui.busy = true; hideMenu(); await afterAction(u); }

  async function afterAction(u) {
    { const ts = tutCur(); if (ts && ts.type === 'target') setTimeout(tutAdvance, 300); }
    if (u.alive) {
      u.acted = true;
      const found = E.checkTreasure(B, u);
      if (found) { S.play('treasure'); await modal(`<h2>보물 발견!</h2><p>${u.name}이(가) 「${found}」을(를) 얻었습니다.</p><p class="small">${D.items[found].desc}</p>`); }
      let leave = true;
      if (B.map.escape && u.id === B.map.escape.need && E.isExit(B, u.x, u.y)) {
        const rest = B.units.filter(x => x !== u && x.alive && x.side === 'player' && !x.escaped && !x.noEscape).length;
        if (rest) leave = await modal(`<h2>${u.name}이(가) 빠져나갈까요?</h2><p>${u.name}이(가) 빠져나가면 싸움이 바로 끝납니다. 아직 남은 배 ${rest}척은 함께 빠져나가지 못합니다.</p><p class="small">기다리면 이 칸에 머물렀다가 다음 턴에 다시 정할 수 있습니다.</p>`, [{ label: '지금 빠져나간다', v: true }, { label: '남은 배를 기다린다', v: false }]);
      }
      if (B.map.escape && u.noEscape && E.isExit(B, u.x, u.y)) toast(`${u.name}은(는) 끝까지 남아 싸웠던 장수라 빠져나가지 않습니다(실제 역사).`, 2600);
      const ex = leave ? E.afterAct(B, u) : null;
      if (ex) { S.play('phase'); fx.push({ kind: 'ring', x: center(u).x, y: center(u).y, r: 40, t0: performance.now(), dur: 900 }); toast(`${u.name}의 배가 싸움터를 빠져나갔습니다 (${B.units.filter(x => x.escaped).length}척)`, 2200); }
    }
    if (ui.pending) { ui.undo = [...(ui.undo || []), ui.pending].slice(-20); ui.pending = null; }
    ui = { ...ui, mode: 'idle', sel: null, cells: [], atk: [], busy: true };
    await checkEvents();
    if (await checkOutcome()) return;
    ui.busy = false; autoSaveBattle(); updateTop(); battleMusic();
    if (!B.units.some(x => x.alive && x.side === 'player' && !x.acted) && !B.map.tutorial) { ui.busy = true; await wait(250); ui.busy = false; endTurn(true); }
  }

  const SC = k => D.scenes[(B.map.scenes || {})[k] || k];
  /* 정해진 사건: 대사를 먼저 보여 주고 나서 일이 일어남 */
  async function playEvent(ev) {
    if (ev.scene) await say(D.scenes[ev.scene]);
    const falling = (ev.act || []).filter(a => a[0] === 'fall').map(a => B.units.find(x => (x.id === a[1] || x.uid === a[1]) && x.alive)).filter(Boolean);
    for (const u of falling) { anim.set(u.uid + ':sink', performance.now()); S.play('sink'); }
    if (falling.length) await wait(700);
    E.applyEvent(B, ev); updateTop(); dangerCache.key = '';
    const burnt = (ev.act || []).filter(a => a[0] === 'tile'); if (burnt.length) { S.play('fire'); shake(4, 500); for (const a of burnt) { const [x, y] = a[1].split(',').map(Number); for (let i = 0; i < 26; i++) fx.push({ kind: 'fire', x: x * CELL + 24, y: y * CELL + 28, t0: performance.now() + i * 45, dur: 800 }); } await wait(1300); }
    if ((ev.act || []).some(a => a[0] === 'supply')) { S.play('heal'); for (const u of B.units) if (u.alive && u.side === 'player') fx.push({ kind: 'ring', ...center(u), r: 28, t0: performance.now(), dur: 800 }); await wait(500); }
  }
  async function checkEvents() {
    const lure = E.lureCheck(B);
    if (lure) { await say(SC(lure)); }
    // 안골포: 꾀어내기를 골랐으면, 처음 가까이 갔을 때 적이 나오지 않음을 보여 주고 교대 사격으로 바꿈
    if (B.map.hold && !B.flags.holdNoticed && B.units.some(p => p.alive && p.side === 'player' && B.units.some(e => e.alive && e.side === 'enemy' && E.dist(p, e) <= 4))) {
      B.flags.holdNoticed = true;
      if (!B.flags.rotate) { B.flags.rotate = true; await say(D.scenes.aHoldNotice); }
    }
    for (const ev of E.dueEvents(B, true, true)) await playEvent(ev);
    const boss = B.units.find(x => x.boss && x.alive && x.hp < x.mhp * 0.3);
    if (boss && !B.flags.bossLow) { B.flags.bossLow = true; if (SC('bossLow')) await say(SC('bossLow')); }
    const fled = E.bossFlee(B); if (fled) { toast(`${fled.name}이(가) 달아났습니다!`, 2200); }
  }
  async function checkOutcome() {
    const o = E.outcome(B); if (!o) return false;
    ui.busy = true; S.music(null);
    if (o === 'win' && B.map.tutorial) { S.music('win'); await tutorialFinish(); return true; }
    if (o === 'win') {
      for (const ev of E.pendingBeforeWin(B)) { B.flags['ev_' + ev.id] = true; await playEvent(ev); }
      S.music(B.map.escape || B.mapId === 'noryang' ? 'sad' : 'win'); await say(SC('victory'));
      const chc = (CHAP(B.mapId) || {}).choice;
      if (chc) {
        const c = await modal(`<h2>${chc.title}</h2><p>${chc.text}</p>`, chc.opts.map(o => ({ label: o.label, v: o.v })));
        B.flags.ending = c; await say(D.scenes[chc.opts.find(o => o.v === c).scene]);
      }
      autoSave({ kind: 'after', i: 0, b: E.serialize(B) }); await runAfter(0);
    }
    else { S.music('lose'); await say(D.scenes.defeat); await resultScreen(false); }
    return true;
  }

  /* ── 턴 진행 ── */
  async function endTurn(skipAsk) {
    if (ui.busy || !B || B.phase !== 'player' || !['idle', 'move'].includes(ui.mode)) return;
    if (!tutAllow('endTurn')) return tutNudge();
    const left = B.units.filter(u => u.alive && u.side === 'player' && !u.acted).length;
    if (left && skipAsk !== true && SET.confirmEnd) { const ok = await modal(`<h2>턴 종료</h2><p>아직 움직이지 않은 장수가 ${left}명 있습니다. 턴을 끝낼까요?</p>`, [{ label: '턴 종료', v: true }, { label: '취소', v: false }]); if (!ok) return; }
    ui = { ...ui, mode: 'enemyTurn', sel: null, cells: [], atk: [], busy: true }; hideMenu(); hideForecast();
    if (B.units.some(u => u.alive && u.side === 'ally' && !u.dummy)) { await phaseBanner('우군 차례', 'ally'); showHeals(E.startPhase(B, 'ally')); updateTop(); await runAI('ally'); } else E.startPhase(B, 'ally');
    if (await checkOutcome()) return;
    const lure = E.lureCheck(B); if (lure) await say(SC(lure));
    await phaseBanner('적군 차례', 'enemy'); showHeals(E.startPhase(B, 'enemy')); updateTop(); await runAI('enemy');
    if (await checkOutcome()) return;
    B.turn++;
    if (await checkOutcome()) return;
    showHeals(E.startPhase(B, 'player')); updateTop(); await phaseBanner(`제 ${B.turn} 턴 · 아군 차례`, 'player');
    const ts = E.turnStart(B, { defer: true });
    if (ts.drift.length) { const cur = E.currentNow(B); toast(`물살: ${cur.label}`, 2200); await Promise.all(ts.drift.map((d, k) => { const u = B.units.find(x => x.uid === d.uid); if (d.from) { u.x = d.from.x; u.y = d.from.y; } return animateMove(u, d.to, k > 0, true).then(() => { u.x = d.to.x; u.y = d.to.y; }); })); }
    const arrived = ts.spawned;
    if (arrived.length) { S.play('phase'); for (const u of arrived) fx.push({ kind: 'ring', x: center(u).x, y: center(u).y, r: 40, t0: performance.now(), dur: 900 });
      let eokgiNow = false; if (B.mapId === 'angolpo' && !B.flags.eokgiSaid && arrived.some(u => u.id === 'yi_eokgi')) { B.flags.eokgiSaid = true; eokgiNow = true; await say(D.scenes.aEokgi); }
      for (const k of [...new Set(arrived.map(u => u.scene).filter(Boolean))]) await say(D.scenes[k]);
      if (!eokgiNow && !arrived.some(u => u.scene)) { const en = arrived.filter(u => u.side === 'enemy').length; toast(B.map.land ? `적 ${en}부대가 새로 몰려옵니다` : en ? `적의 배 ${en}척이 새로 나타났습니다` : `우리 편 배 ${arrived.length}척이 합류했습니다`, 1800); } }
    for (const ev of ts.events) await playEvent(ev);
    if (ts.events.length) { if (await checkOutcome()) return; }
    { const lw = E.lureCheck(B); if (lw) await say(SC(lw)); }   // 정해진 턴에 적이 깨어나면 차례 시작에 바로 알림
    const cur = E.currentNow(B); if (cur && cur.label && B.flags.curLabel !== cur.label) { B.flags.curLabel = cur.label; if (!ts.drift.length) toast(`물살: ${cur.label}`, 2400); }
    ui = { ...ui, mode: 'idle', busy: false, undo: [] };
    autoSaveBattle(); updateTop(); battleMusic();
    tutHit('turn');
  }
  function showHeals(list) { for (const h of list || []) { const u = B.units.find(x => x.uid === h.uid); const c = center(u); fx.push({ kind: 'num', text: '+' + h.heal, color: '#8fff8f', x: c.x, y: c.y - 8, t0: performance.now(), dur: 1100 }); } }
  async function phaseBanner(t, side) {
    BK.blog(t, 'h'); if (SET.speed === 'skip' && side !== 'player') return;
    S.play(side === 'enemy' ? 'enemy' : 'phase'); const el = $('phaseBand'); el.textContent = t; el.className = side || ''; el.classList.remove('hidden');
    await wait(900); el.classList.add('hidden');
  }
  async function runAI(side) {
    const list = B.units.filter(u => u.alive && u.side === side && !u.acted);
    list.sort((a, b) => a.range[1] - b.range[1]);
    for (const u of list) {
      if (!u.alive || u.acted) continue;
      if (u.dummy) { u.acted = true; continue; }   // 과녁배는 움직이지 않음
      const plan = E.planAI(B, u);
      showUnitInfo(u); ui.hover = { x: u.x, y: u.y };
      if (plan.cell.x !== u.x || plan.cell.y !== u.y) { await animateMove(u, plan.cell); u.x = plan.cell.x; u.y = plan.cell.y; }
      if (plan.target && plan.target.alive) {
        const tg = plan.target, res = E.attack(B, u, tg);
        await playStrikes(res, u, tg);
        camOff(); await playExtras(res.filter(r => !r.attacker));
        if (tg.side === 'player' && tg.alive && E.inNarrow(B, tg.x, tg.y) && res.some(r => r.attacker === tg.uid)) B.flags.foughtInNarrow = true;
        await checkCapture(tg, u);
      } else await wait(80);
      u.acted = true;
      await checkEvents();
      if (E.outcome(B)) return;
    }
  }
  function nextUnit(d) {
    if (!B || ui.busy || B.phase !== 'player' || !['idle', 'move'].includes(ui.mode)) return;
    const list = B.units.filter(u => u.alive && u.side === 'player' && !u.acted); if (!list.length) return;
    const k = list.indexOf(ui.sel), i = d === -1 ? (k < 0 ? list.length - 1 : (k - 1 + list.length) % list.length) : (k + 1) % list.length; if (!tutAllow('select', list[i].uid)) return tutNudge(); selectUnit(list[i]); ui.hover = { x: list[i].x, y: list[i].y };
  }

  /* ── 결과·사료 카드·퀴즈 ── */
  async function resultScreen(win) {
    if (!win) { const late = B.map.turnLimit && B.turn > B.map.turnLimit;
      const tips = B.map.land ? ['목책 안쪽에서 싸우면 적이 한꺼번에 몰려오지 못합니다.', '승병대를 앞에, 화차대와 궁수대를 뒤에 세워 보세요.'] : late ? ['적이 오기를 기다리기보다 두세 부대로 한 적을 몰아쳐 보세요.', '숨은 보물은 여유가 있을 때만 찾으러 가세요.'] : ['「위험」 단추를 누르면 적이 공격할 수 있는 칸이 보입니다.', '병력이 줄어든 부대는 뒤로 빼고 군량이나 사기진작으로 회복하세요.'];
      const r = await modal(`<div class="rs-top lose" style="--bg:url(../${B.map.image})"><div class="rs-word">패배</div><div class="rs-sub">${B.map.title} · ${late ? '정해진 턴을 넘겼습니다' : B.turn + '턴째'}</div></div><h3>이렇게 해 보세요</h3><ul>${tips.map(t => `<li>${t}</li>`).join('')}${diff !== 'easy' ? '<li>많이 어렵다면 첫 화면에서 난이도를 바꿀 수 있습니다.</li>' : ''}</ul>`, [{ label: '다시 도전', v: 'retry' }, { label: '타이틀로', v: 'title' }], 'result'); if (r === 'retry') { if (B.map.tutorial) { TUT = { i: 0, thenStory: TUT ? TUT.thenStory : false }; return startBattle(null, 'drill'); } if (B.map.deploy) return deployPhase(B.mapId); const cpr = campRead(); return startBattle(null, B.mapId, E.newBattle(B.mapId, diff, { plan: B.flags.plan, carry: cpr.roster || {} })); } return toTitle(); }
    const bonus = [], M = B.mapId, sc = D.sourceCards[M], quiz = D.quiz[M], CH = D.chapters.findIndex(c => c.id === M), nextCh = D.chapters[CH + 1];
    if (M === 'hansan') { const outside = !B.flags.foughtInNarrow; bonus.push(`${outside ? '✔' : '✘'} 견내량 밖에서 싸우기`); }
    if (M === 'angolpo' || M === 'okpo') { const lost = B.units.filter(u => u.side === 'player' && !u.alive).length; bonus.push(`${lost ? '✘' : '✔'} 아군 장수 아무도 물러나지 않기${lost ? ` (${lost}명 퇴각)` : ''}`); }
    if (M === 'busan') { const g = B.units.filter(u => u.side === 'enemy' && u.family === 'jp_land' && u.alive).length; bonus.push(`${g ? '✘' : '✔'} 해안 조총대 모두 잠재우기${g ? ` (${g}부대 남음)` : ''}`); }
    let escN = 0;
    if (M === 'chilcheon') { escN = B.units.filter(u => u.escaped).length; bonus.push(`✔ 빼낸 배 ${escN}척 → 다음 장 이순신에게 군량 ${escN}개`); }
    if (M === 'myeongnyang') { const ok = B.units.filter(u => u.id === 'refugee_boat').every(u => u.alive); bonus.push(`${ok ? '✔' : '✘'} 피란선 지키기`); }
    if (M === 'noryang') { const ok = (B.units.find(u => u.id === 'chen_lin') || {}).alive; bonus.push(`${ok ? '✔' : '✘'} 진린 지키기`); }
    if (M === 'haengju') { const lost = B.units.filter(u => u.side === 'player' && (D.officers[u.id] || {}).generic && !u.alive).length, gen = B.units.filter(u => u.side === 'enemy' && u.role === 'officer' && !u.alive).length; bonus.push(`${lost ? '✘' : '✔'} 화차대·궁수대·승병대 모두 지키기${lost ? ` (${lost}부대 잃음)` : ''}`, `${gen >= 5 ? '✔' : '✘'} 적 장수 5명 이상 물리치기 (${gen}명)`); }
    const early = B.turn <= B.map.earlyTurn; if (!B.map.hold_turns) bonus.push(`${early ? '✔' : '✘'} ${B.map.earlyTurn}턴 안에 ${B.map.escape ? '빠져나가기' : '승리'} (${B.turn}턴)`);
    const tr = B.treasures.filter(t => t.found).length; if (B.treasures.length) bonus.push(`${tr ? '✔' : '✘'} 숨은 보물 ${tr}/${B.treasures.length}`);
    for (const a of B.map.awards || []) if (!B.flags.awards.includes(a)) B.flags.awards.push(a);
    for (const u of B.units) if (u.side === 'player' && u.items) for (const n of Object.keys(u.items)) if (D.items[n] && D.items[n].kind === 'acc' && !B.flags.awards.includes(n)) { B.flags.awards.push(n); delete u.items[n]; }
    if (M === 'hansan' && early && !B.flags.awards.includes('쌍룡검')) B.flags.awards.push('쌍룡검');
    const loot = [...B.flags.awards];
    const cp = campRead(); cp.treasures = [...new Set([...(cp.treasures || []), ...loot])]; cp.cleared = [...new Set([...(cp.cleared || []), M])]; cp.plans = { ...(cp.plans || {}), [M]: B.flags.plan };
    cp.roster = E.carryOut(B, cp.roster);
    const dies = [...(B.map.diesAfter || []), ...B.units.filter(u => u.fallen).map(u => u.id)];
    if (cp.roster.yi_sunsin) cp.yiLv = cp.roster.yi_sunsin.lv; cp.fallen = [...new Set([...(cp.fallen || []), ...dies])]; cp.fallenAt = { ...(cp.fallenAt || {}) }; for (const id of dies) { delete cp.roster[id]; cp.fallenAt[id] = M; }
    if (escN) { const r = cp.roster.yi_sunsin = cp.roster.yi_sunsin || { lv: D.officers.yi_sunsin.lv + 4 }; r.items = { ...(r.items || {}) }; r.items['군량'] = (r.items['군량'] || 0) + escN; }
    campWrite(cp);
    const sunk = B.units.filter(u => u.side === 'enemy' && !u.alive).length, total = B.units.filter(u => u.side === 'enemy').length;
    const chx = CHAP(M) || {};
    const planTxt = M === 'hansan' ? (B.flags.plan === 'lure' ? '견내량 밖으로 꾀어내기 (실제 이순신의 선택)' : '곧장 견내량으로 쳐들어가기 (실제와 다른 선택)')
      : ((chx.council ? (chx.council.opts.find(o => o.v === B.flags.plan) || {}).note : '') || '정해진 작전') + (B.flags.ending && chx.choice ? ` · 끝맺음: ${(chx.choice.opts.find(o => o.v === B.flags.ending) || {}).note}` : '');
    const goals = bonus.filter(b => !/빼낸 배/.test(b)), got = goals.filter(b => b[0] === '✔').length, chief = M === 'haengju' ? 'p_gwon_yul' : B.map.escape || dies.includes('yi_sunsin') || M === 'noryang' ? '' : 'p_yi_sunsin';
    { const c3 = campRead(), old = (c3.stars || {})[M]; if (!old || got > old[0]) { c3.stars = { ...(c3.stars || {}), [M]: [got, goals.length] }; campWrite(c3); } }
    const lostN = B.units.filter(u => u.side === 'player' && !u.alive && !u.escaped && !(B.map.diesAfter || []).includes(u.id) && !u.fallen).length, sadEnd = B.map.escape || M === 'noryang';
    const rk = BK.rank({ goals: goals.length, got, early, turn: B.turn, fast: B.map.earlyTurn || B.map.turnLimit, limit: B.map.hold_turns ? 0 : B.map.turnLimit, lost: lostN });
    { const c = campRead(), old = (c.rec || {})[M]; const n = { turn: Math.min(B.turn, B.map.turnLimit), lost: lostN, diff, p: rk.p, r: sadEnd ? '' : rk.r, hard: diff === 'hard' || (old || {}).hard || false }; c.rec = { ...(c.rec || {}), [M]: !old || n.p >= old.p ? n : { ...old, hard: n.hard } };
      const ps = new Set(((c.planSet || {})[M]) || []); if (B.flags.plan) ps.add(B.flags.plan); c.planSet = { ...(c.planSet || {}), [M]: [...ps] };
      const k = c.cnt = c.cnt || {}, f = B.flags.cnt || {}; for (const q of ['wing', 'ram', 'fire']) k[q] = (k[q] || 0) + (f[q] || 0); k.sink = (k.sink || 0) + sunk; if (escN) k.saved = Math.max(k.saved || 0, escN); if (M === 'myeongnyang' && bonus.some(b => /^✔ 피란선/.test(b))) k.folk = 1; if (M === 'noryang' && bonus.some(b => /^✔ 진린/.test(b))) k.ally = 1; campWrite(c); }
    if (!sadEnd) setTimeout(() => { const e = document.querySelector('#modal.result .rs-seal'); if (e) { e.classList.add('on'); S.play('seal'); } }, 900);
    BK.check();
    await modal(`<div class="rs-top${B.map.escape || M === 'noryang' ? ' sad' : ''}" style="--bg:url(../${B.map.image})">${chief ? `<img src="${portraitSrc(chief)}" alt="">` : ''}<div class="rs-word">${B.map.escape ? '빠져나왔다' : '승리'}</div><div class="rs-sub">${B.map.title} · ${B.map.date || ''}</div>${sadEnd ? '' : `<div class="rs-seal" title="전과 ${rk.r}등">${rk.r}</div>`}</div>
      <div class="rs-num"><div><b>${sunk}<i>/${total}</i></b>물리친 적 부대</div><div><b>${Math.min(B.turn, B.map.turnLimit)}<i>턴</i></b>걸린 시간</div><div><b>${got}<i>/${goals.length}</i></b>추가 목표</div></div>
      <ul class="rs-goal">${bonus.map(b => `<li class="${b[0] === '✔' ? 'ok' : 'no'}">${b.slice(2)}</li>`).join('')}</ul>${loot.length ? `<h3>얻은 보물</h3>${loot.map(n => `<div class="rs-loot"><b>${n}</b><span>${D.items[n].desc}</span></div>`).join('')}` : ''}<p class="small">고른 작전: ${planTxt}</p><p class="small">${chx.final ? '마지막 장입니다.' : '장수들의 레벨·장비·도구는 다음 장으로 이어집니다.'}${(B.map.diesAfter || []).length ? ` 이 장에서 ${B.map.diesAfter.map(id => D.officers[id].name).join('·')}이(가) 세상을 떠났습니다.` : ''}</p>`, [{ label: '실제 역사는?', v: 1 }], 'result');
    await modal(`<h2>${sc.title}</h2><ul>${sc.lines.map(l => `<li>${l}</li>`).join('')}</ul><p class="small">${sc.game}</p><div class="src">${sc.source}</div>`, [{ label: '역사 퀴즈 풀기', v: 1 }]);
    let score = 0;
    for (const q of quiz) {
      const pick = await new Promise(res => {
        $('modalBody').innerHTML = `<h2>역사 퀴즈</h2><p style="font-size:17px">${q.q}</p>` + q.a.map((a, i) => `<button class="quiz-a" data-i="${i}">${i + 1}. ${a}</button>`).join('');
        $('modalBtns').innerHTML = ''; $('modal').className = 'quiz';
        $('modalBody').querySelectorAll('.quiz-a').forEach(b => b.onclick = () => res(+b.dataset.i));
      });
      const btns = $('modalBody').querySelectorAll('.quiz-a'); btns[q.ok].classList.add('ok'); if (pick !== q.ok) btns[pick].classList.add('no'); else score++;
      S.play(pick === q.ok ? 'treasure' : 'miss');
      await new Promise(res => { const p = document.createElement('p'); p.className = 'small'; p.style.fontSize = '15px'; p.innerHTML = `${pick === q.ok ? '⭕ 정답!' : '❌ 아쉬워요.'} ${q.why || ''}`; $('modalBody').appendChild(p); const bx = $('modalBtns'); bx.innerHTML = ''; const bt = document.createElement('button'); bt.textContent = '다음'; bt.onclick = res; bx.appendChild(bt); });
    }
    if (score === quiz.length) { const cp2 = campRead(); cp2.quizBonus = { ...(cp2.quizBonus || {}), [M]: true }; campWrite(cp2); BK.check(); }
    const go = await modal(`<h2>퀴즈 결과 ${score}/${quiz.length}</h2><p>${score === quiz.length ? (nextCh ? '훌륭합니다! 다음 장 출진 때 보상(군량·인삼차)을 받습니다.' : '훌륭합니다! 마지막 장까지 모두 맞혔어요.') : '사료 카드를 다시 읽어 보면 정답을 찾을 수 있어요.'}</p><p class="small">${nextCh ? `다음 장: ${nextCh.title}` : '모든 장을 마쳤습니다.'}</p>`, nextCh ? [{ label: `${nextCh.title} 시작`, v: 'next' }, { label: '타이틀로', v: 'title' }] : [{ label: '마치며', v: 'end' }]);
    if (go === 'end') { try { localStorage.removeItem(SAVE_AUTO); } catch (e) { } return endingScreen(); }
    try { localStorage.removeItem(SAVE_AUTO); } catch (e) { }
    if (go === 'next') { B = null; return runStory({ ch: nextCh.id, seq: 'prologue', i: 0 }); }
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
      return `<tr class="${u.alive ? '' : 'dead'} ${u.alive ? 'pick' : ''}" data-uid="${u.uid}"><td>${u.name}${u.side === 'ally' ? ' <span class="small">(우군)</span>' : ''}</td><td>${E.className(u)}</td><td>${u.lv}</td><td>${u.exp}</td><td>${u.hp}/${u.mhp}</td><td>${u.mp}/${u.mmp}</td><td>${g('atk')}</td><td>${g('def')}</td><td>${g('spi')}</td><td>${g('agi')}</td><td>${g('mor')}</td><td>${u.weapon.name} ${u.weapon.lv}<span class="small">(${u.weapon.exp})</span></td><td>${u.armor.name} ${u.armor.lv}<span class="small">(${u.armor.exp})</span></td></tr>`;
    }).join('');
    modal(`<h2>장수 목록</h2><table class="roster"><tr><th>이름</th><th>병과</th><th>Lv</th><th>경험</th><th>병력</th><th>책략</th><th>공격</th><th>방어</th><th>정신</th><th>순발</th><th>사기</th><th>무기</th><th>방어구</th></tr>${rows}</table>
      <p class="small">줄을 누르면 그 장수로 이동합니다(아직 움직이지 않은 아군이면 바로 선택). 위 작은 글자 = 성장 등급(S+4·A+3·B+2·C+1). ↑↓는 기본 능력(무력·통솔·지력·민첩·운)이 높거나 낮아 병과 등급에서 오르내린 것. 장비는 쓸수록 경험(괄호)이 쌓여 100이면 레벨업(일반 최대 3, 보물 최대 9).</p>`);
  }

  /* ── 도감 ── */
  const codex = k => BK.codex(typeof k === 'string' ? k : null);

  /* ── 시작 ── */
  async function startBattle(saved, mapId, pre) {
    if (saved) diff = saved.diff;
    if (mapId !== 'drill') TUT = null;
    B = saved || pre || E.newBattle(mapId || 'hansan', diff, { plan: chosenPlan });
    clearBattleUI(); prepView(); battleMusic(true); S.ambient(B.map.land ? 'a_field' : B.map.weather === '밤' || B.map.weather === '새벽' ? 'a_night' : 'a_sea'); ui = { mode: 'idle', sel: null, cells: [], atk: [], hover: null, danger: false, busy: false, undo: [] };
    if (!saved) { if (B.mapId === 'hansan') await say(D.scenes.battleStart); else if (B.map.scenes && B.map.scenes.start) await say(D.scenes[B.map.scenes.start]); E.startPhase(B, 'player'); }
    autoSaveBattle(); updateTop();
    tutRender();
  }
  async function newGame(skipAsk) {
    diff = document.querySelector('input[name=diff]:checked').value;
    let done = false; try { done = !!localStorage.getItem('isunsin_tutorial_done'); } catch (e) { }
    if (!done && !skipAsk) {
      const r = await modal(`<h2>처음 하시나요?</h2><p>이런 전투가 처음이라면 <b>전투 연습</b>(약 5분)을 먼저 해 보세요. 송희립이 고르기·이동·공격·반격·책략·지형을 하나씩 알려 줍니다.</p><p class="small">전투 연습은 타이틀의 「전투 연습」 단추로 언제든 다시 할 수 있어요.</p>`, [{ label: '전투 연습부터', v: 'tut' }, { label: '바로 본편', v: 'story' }]);
      if (r === 'tut') return startTutorial(true);
    }
    try { localStorage.removeItem(SAVE_AUTO); } catch (e) { }
    // 처음부터: 이어받던 장수·보물·전사 기록을 비움(깬 장 표시는 남김)
    const cp0 = campRead(); campWrite({ cleared: cp0.cleared || [] });
    return runStory({ ch: 'okpo', seq: 'prologue', i: 0 });
  }
  function prepView() { if (window.SEA) SEA.load(B.mapId); show('battle'); layoutBattle(); updateTop(); showUnitInfo(null); }
  /* 넓은 화면(웨일북·모니터)은 맵을 세로로 꽉 채우고 정보는 양옆에, 좁은 화면은 위쪽 막대에 둠 */
  function layoutBattle() {
    if (!B) return; const W = innerWidth, H = innerHeight, mw = B.map.w, mh = B.map.h, SIDE = W >= 1500 ? 250 : 206;
    const cTop = Math.min((W - 14) / mw, (H - 80) / mh), cWide = Math.min((W - SIDE * 2 - 22) / mw, (H - 14) / mh);
    const wide = W >= 1000 && cWide >= cTop * 0.93; const cell = Math.max(18, wide ? cWide : cTop);
    const el = $('battle'); el.classList.toggle('wide', wide); el.style.setProperty('--side', (wide ? Math.round(Math.max(SIDE, Math.min(300, (W - cell * mw) / 2 - 16))) : SIDE) + 'px');
    const cw = Math.round(cell * mw), ch = Math.round(cell * mh); cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
    const dpr = Math.min(2, Math.max(1, devicePixelRatio || 1)); cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
    RS = cv.width / MW(); mapCache = null; shipCache.clear(); cam.z = cam.tz = 1;
  }
  window.addEventListener('resize', () => { if (B && $('battle').classList.contains('on')) layoutBattle(); });
  async function runStory(from) {
    if (from.ch) return runChapter(from);
    // 예전 저장(장 표시 없음): 처음 이야기는 옥포부터, 작전 회의는 한산도
    if (from.seq === 'prologue') return runChapter({ ch: 'okpo', seq: 'prologue', i: 0 });
    return runChapter({ ...from, ch: 'hansan' });
  }
  async function runAfter(i0) {
    ui.busy = true; const bs = E.serialize(B);
    show('scene'); setSceneBg('deck'); bgBefore(D.scenes[(CHAP(B.mapId) || {}).after || 'after'], i0);
    await say(D.scenes[(CHAP(B.mapId) || {}).after || 'after'].slice(i0), k => autoSave({ kind: 'after', i: i0 + k, b: bs }));
    show('battle'); await resultScreen(true);
  }
  /* ── 장(章) 이어가기 ── */
  function campRead() { try { return JSON.parse(localStorage.getItem('isunsin_campaign') || '{}'); } catch (e) { return {}; } }
  function campWrite(cp) { try { localStorage.setItem('isunsin_campaign', JSON.stringify(cp)); } catch (e) { } }
  async function runChapter(from) {
    TUT = null; B = null;
    const ch = CHAP(from.ch), m = D.maps[ch.map];
    if (from.seq === 'prologue') {
      show('scene'); setSceneBg(ch.bg0 || 'deck');
      const i0 = from.i || 0; bgBefore(D.scenes[ch.prologue], i0);
      await say(D.scenes[ch.prologue].slice(i0), k => autoSave({ kind: 'story', ch: ch.id, seq: 'prologue', i: i0 + k }));
    }
    if (from.seq !== 'deploy' && ch.council) {
      autoSave({ kind: 'story', ch: ch.id, seq: 'council' });
      show('scene'); setSceneBg('deck');
      const plan = await modal(`<h2>군의(작전 회의)</h2><p>${ch.council.q}</p>`, ch.council.opts.map(o => { const by = Object.keys(D.officers).find(k => D.officers[k].portrait && o.label.includes(D.officers[k].name)), l = by ? { who: by } : (D.scenes[o.scene] || []).find(x => D.officers[x.who] && D.officers[x.who].portrait); return { v: o.v, html: `${l ? `<img src="${portraitSrc(D.officers[l.who].portrait)}" alt="">` : ''}<span>${o.label}</span>` }; }), 'council');
      await say(D.scenes[ch.council.opts.find(o => o.v === plan).scene]);
      chosenPlan = plan;
    } else if (!ch.council) chosenPlan = 'lure';
    autoSave({ kind: 'story', ch: ch.id, seq: 'deploy' });
    await modal(`<img class="mis-map" src="${m.image}" alt=""><h2>${m.title}</h2><p class="mis-date">${m.date}</p><h3>승리 조건</h3><p>${m.win}</p><h3>패배 조건</h3><p>${m.lose}</p><h3>추가 목표</h3><ul>${m.bonus.map(b => `<li>${b}</li>`).join('')}</ul>${m.treasures.length ? `<h3>떠도는 소문</h3><ul>${m.treasures.map(t => `<li>${t.hint}</li>`).join('')}</ul>` : ''}<p class="small">난이도: ${E.DIFF[diff].label} · ${m.deploy ? `다음 화면에서 출진할 장수 ${m.deploy.max}명을 고르고 자리를 정합니다.` : '이 장은 나갈 장수가 정해져 있습니다.'}</p>`, [{ label: m.deploy ? '출진 준비' : '출진', v: 1 }], 'mission');
    if (m.deploy) return deployPhase(ch.map);
    const cp = campRead(); payQuizBonus(cp, m);
    const nb = E.newBattle(ch.map, diff, { plan: chosenPlan, carry: cp.roster || {} });
    await startBattle(null, ch.map, nb);
  }
  /* 퀴즈 만점 보상: 다음 출진 때 이순신(없으면 첫 장수)에게 군량·인삼차 */
  function payQuizBonus(cp, m) {
    if (m.guest) return;   // 다른 사람이 주인공인 막간에서는 미루었다가 다음 장에서 줌
    const due = Object.keys(cp.quizBonus || {}).filter(k => !(cp.quizPaidFor || []).includes(k) && !(k === 'hansan' && cp.quizPaid));
    if (!due.length) return;
    const carry = cp.roster = cp.roster || {};
    const here = m.deploy ? m.deploy.pool : m.units.filter(u => u.side === 'player' && !D.officers[u.id].generic).map(u => u.id);
    const who = here.includes('yi_sunsin') ? 'yi_sunsin' : here[0] || 'yi_sunsin';
    const r = carry[who] = carry[who] || { lv: D.officers[who].lv + (m.defaultLvBonus || 0) };
    r.items = { ...(r.items || { '군량': 1 }) }; r.items['군량'] = (r.items['군량'] || 0) + due.length; r.items['인삼차'] = (r.items['인삼차'] || 0) + due.length;
    cp.quizPaidFor = [...(cp.quizPaidFor || []), ...due]; campWrite(cp);
    toast(`퀴즈 만점 보상: ${D.officers[who].name}에게 군량·인삼차 ${due.length}개씩`, 2600);
  }

  /* ── 출진 준비: 장수 고르기 · 배치 · 보물 장착 (조조전식) ── */
  async function deployPhase(mapId) {
    const m = D.maps[mapId], dp = m.deploy, cp = campRead();
    const carry = cp.roster || {};
    // 퀴즈 만점 보상: 이순신에게 군량·인삼차
    payQuizBonus(cp, m); Object.assign(carry, cp.roster || {});
    const chIdx = id => D.chapters.findIndex(c => c.id === id), here = chIdx(mapId);
    const fallen = (cp.fallen || []).filter(id => !(cp.fallenAt && cp.fallenAt[id]) || chIdx(cp.fallenAt[id]) < here); dp.poolNow = dp.pool.filter(id => !fallen.includes(id));
    let picked = dp.poolNow.filter(id => dp.required.includes(id));
    const prefer = ['yi_eokgi', 'yi_eonryang', 'eo_yeongdam', 'jeong_un', 'gwon_jun', 'song_hurip', 'an_wi', 'na_daeyong'];
    for (const id of [...prefer, ...dp.poolNow]) if (picked.length < dp.max && dp.poolNow.includes(id) && !picked.includes(id)) picked.push(id);
    const build = () => {
      const party = picked.map((id, i) => ({ id, side: 'player', x: dp.cells[i].x, y: dp.cells[i].y }));
      const nb = E.newBattle(mapId, diff, { plan: chosenPlan, party, carry });
      return nb;
    };
    ui = { mode: 'deploy', sel: null, cells: [], atk: [], hover: null, danger: false, busy: false, undo: [] };
    clearBattleUI(); B = build(); prepView(); S.music('story');
    const owned = (cp.treasures || []).filter(n => D.items[n] && D.items[n].kind === 'acc');
    const bar = $('deployBar');
    const render = () => {
      const ps = B.units.filter(u => u.side === 'player');
      bar.innerHTML = `<b>출진 준비</b> <span class="small">장수 ${ps.length}/${dp.max} · 배를 누르고 노란 칸을 누르면 자리가 바뀝니다</span>
        <button id="dpPick">장수 고르기</button><button id="dpGear"${owned.length || weaponTreasures().length ? '' : ' disabled title="얻은 보물이 없습니다"'}>보물 장착</button><button id="dpList">부대 일람</button><button id="dpGo" class="go">출진!</button>`;
      $('dpPick').onclick = pickOfficers; $('dpGear').onclick = equipTreasure; $('dpList').onclick = roster;
      $('dpGo').onclick = () => { if (resolveGo) resolveGo(); };
    };
    let resolveGo = null;
    const keepPos = () => { const pos = {}; for (const u of B.units) if (u.side === 'player') pos[u.id] = { x: u.x, y: u.y, acc: u.acc }; return pos; };
    const rebuild = () => {
      const pos = keepPos(), used = new Set();
      B = build();
      for (const u of B.units) if (u.side === 'player' && pos[u.id]) { u.x = pos[u.id].x; u.y = pos[u.id].y; used.add(u.x + ',' + u.y); if (pos[u.id].acc !== undefined) { u.acc = pos[u.id].acc; E.recalc(u, true); } }
      for (const u of B.units) if (u.side === 'player' && !pos[u.id]) { const c = dp.cells.find(c => !used.has(c.x + ',' + c.y)); u.x = c.x; u.y = c.y; used.add(c.x + ',' + c.y); }
      const worn = new Set(); for (const u of B.units) if (u.side === 'player' && pos[u.id] && u.acc) worn.add(u.acc);
      for (const u of B.units) if (u.side === 'player' && !pos[u.id] && u.acc) { if (worn.has(u.acc)) { u.acc = null; if (carry[u.id]) carry[u.id].acc = null; E.recalc(u, true); } else worn.add(u.acc); }
      ui.sel = null; render(); updateTop();
    };
    async function pickOfficers() {
      const sel = new Set(picked);
      const row = id => { const o = D.officers[id], c = carry[id]; return `<label class="dp-row"><input type="checkbox" value="${id}" ${sel.has(id) ? 'checked' : ''} ${dp.required.includes(id) ? 'disabled' : ''}><img src="${portraitSrc(o.portrait)}"><span><b>${o.name}</b> ${D.classes[o.cls].line[0]} Lv${(c && c.lv) || o.lv + (m.defaultLvBonus || 0)}${dp.required.includes(id) ? ' <span class="small">(꼭 나감)</span>' : ''}<br><span class="small">${o.note || ''}</span></span></label>`; };
      const p = modal(`<h2>출진 장수 고르기 <span class="small">최대 ${dp.max}명</span></h2><div class="dp-list">${dp.poolNow.map(row).join('')}</div><p class="small">${mapId === 'angolpo' ? '이억기는 3턴째에 따로 합류합니다. ' : ''}${mapId === 'hansan' ? '권준이 적의 큰 배를 격파하면 특별한 일이 생깁니다. ' : ''}거북선(이언량)은 등선 공격에 강하고, 군관(어영담·나대용)은 책략이 많습니다.</p>`, [{ label: '정하기', v: true }]);
      $('modalBody').querySelectorAll('input[type=checkbox]').forEach(cb => cb.onchange = () => {
        if (cb.checked && sel.size >= dp.max) { cb.checked = false; return toast(`최대 ${dp.max}명까지 나갈 수 있습니다`); }
        cb.checked ? sel.add(cb.value) : sel.delete(cb.value);
      });
      await p; picked = dp.poolNow.filter(id => sel.has(id)); rebuild();
    }
    const rec = id => carry[id] = carry[id] || { lv: B.units.find(u => u.id === id).lv };
    const weaponTreasures = () => { const out = new Map(); for (const [id, c] of Object.entries(carry)) { if (!c || !D.officers[id]) continue; if (c.weapon && D.items[c.weapon.name] && D.items[c.weapon.name].treasure) out.set(c.weapon.name, { n: c.weapon.name, lv: c.weapon.lv }); for (const n of Object.keys(c.items || {})) if (D.items[n] && D.items[n].kind === 'weapon' && !out.has(n)) out.set(n, { n, lv: 1 }); } return [...out.values()]; };
    function giveWeapon(n, to) {
      let w = { name: n, lv: 1, exp: 0 };
      for (const [id, c] of Object.entries(carry)) { if (!c || !D.officers[id]) continue;
        if (c.weapon && c.weapon.name === n) { w = { ...c.weapon }; c.weapon = { ...E.defaultEquip(D.officers[id].cls).weapon }; }
        else if (c.items && c.items[n]) { c.items = { ...c.items }; if (!--c.items[n]) delete c.items[n]; } }
      const c = rec(to.id); if (c.weapon && D.items[c.weapon.name] && D.items[c.weapon.name].treasure) c.items = { ...(c.items || {}), [c.weapon.name]: 1 }; c.weapon = w;
      for (const u of B.units) if (u.side === 'player' && carry[u.id]) { u.weapon = { ...(carry[u.id].weapon || u.weapon) }; if (carry[u.id].items) u.items = { ...carry[u.id].items }; E.recalc(u, true); }
      const cs = campRead(); cs.roster = { ...(cs.roster || {}), ...carry }; campWrite(cs);
    }
    async function equipTreasure() {
      const ps = B.units.filter(u => u.side === 'player');
      const html = owned.map(n => { const it = D.items[n]; const holder = ps.find(u => u.acc === n);
        const opts = ps.filter(u => !it.only || it.only.includes(u.id));
        return `<div class="dp-gear"><b>${n}</b> <span class="small">${it.desc}</span><br>${opts.map(u => `<button data-n="${n}" data-u="${u.uid}" class="${holder === u ? 'sel' : ''}">${u.name}</button>`).join('')}<button data-n="${n}" data-u="" class="${holder ? '' : 'sel'}">장착 안 함</button></div>`; }).join('');
      // 무기 보물(지자총통·천자총통): 가진 사람을 찾아 다른 판옥선 장수에게 옮겨 달 수 있음
      const guns = weaponTreasures(), whtml = guns.map((w, i) => `<div class="dp-gear"><b>${w.n}</b> <span class="small">${D.items[w.n].desc} 지금: ${w.lv}레벨</span><br>${ps.filter(u => D.items[w.n].families.includes(u.family)).map(u => `<button data-g="${i}" data-u="${u.uid}" class="${u.weapon.name === w.n ? 'sel' : ''}">${u.name}</button>`).join('')}</div>`).join('');
      const p = modal(`<h2>보물 장착</h2>${html}${whtml}<p class="small">장신구와 무기 보물은 한 사람이 하나씩 찰 수 있습니다. 무기 보물을 옮기면 먼저 쓰던 사람은 처음 무기로 돌아갑니다.</p>`);
      $('modalBody').querySelectorAll('button[data-g]').forEach(b => b.onclick = () => {
        const n = guns[+b.dataset.g].n, to = ps.find(x => x.uid === b.dataset.u); if (!to || to.weapon.name === n) return;
        giveWeapon(n, to); S.play('treasure'); $('modalBody').querySelectorAll('button[data-g]').forEach(x => { const q = ps.find(y => y.uid === x.dataset.u); x.classList.toggle('sel', q.weapon.name === guns[+x.dataset.g].n); });
      });
      $('modalBody').querySelectorAll('button[data-n]').forEach(b => b.onclick = () => {
        const n = b.dataset.n; for (const u of ps) if (u.acc === n) { u.acc = null; E.recalc(u, true); }
        for (const r of Object.values(carry)) if (r && r.acc === n) r.acc = null; // 대기·증원 장수 기록에서도 빼기(복제 막기)
        const u = ps.find(x => x.uid === b.dataset.u); if (u) { if (u.acc) toast(`${u.name}의 ${u.acc}을(를) 뺐습니다`); u.acc = n; E.recalc(u, true); }
        for (const x of ps) if (carry[x.id]) carry[x.id].acc = x.acc || null;
        $('modalBody').querySelectorAll('button[data-n]').forEach(x => { const h = ps.find(q => q.acc === x.dataset.n); x.classList.toggle('sel', x.dataset.u ? (h && h.uid === x.dataset.u) : !h); });
      });
      await p; render();
    }
    render(); bar.classList.remove('hidden');
    await new Promise(r => { resolveGo = r; });
    bar.classList.add('hidden');
    // 보물(장신구)을 이어받기 기록에도 반영
    const cp3 = campRead(); cp3.roster = cp3.roster || {}; const worn = new Set(B.units.filter(u => u.side === 'player' && u.acc).map(u => u.acc)); for (const [id, r] of Object.entries(cp3.roster)) if (r.acc && worn.has(r.acc) && !B.units.some(u => u.side === 'player' && u.id === id)) r.acc = null; for (const u of B.units) if (u.side === 'player' && cp3.roster[u.id]) cp3.roster[u.id].acc = u.acc || null; campWrite(cp3);
    ui.mode = 'idle'; ui.sel = null;
    await startBattle(null, mapId, B);
  }
  function deployClick(c) {
    const dp = B.map.deploy; const isCell = dp.cells.some(k => k.x === c.x && k.y === c.y);
    const u = E.unitAt(B, c.x, c.y);
    if (!ui.sel) { if (u && u.side === 'player') { ui.sel = u; showUnitInfo(u); S.play('select'); } return; }
    if (!isCell) { ui.sel = null; return; }
    const a = ui.sel;
    if (u && u.side === 'player' && u !== a) { const ox = a.x, oy = a.y; a.x = u.x; a.y = u.y; u.x = ox; u.y = oy; }
    else if (!u) { a.x = c.x; a.y = c.y; }
    ui.sel = null; S.play('cursor');
  }
  async function chapterMenu() {
    const cp = campRead(), cleared = cp.cleared || [];
    const next = (D.chapters.find(c => !cleared.includes(c.id)) || D.chapters[0]).id;
    const p = modal(`<div class="cm"><img class="cm-bg" src="assets/bg/namhae.jpg" alt="남해 지도">
      <div class="cm-head"><b>어느 싸움으로 갈까?</b><span>마친 장 ${cleared.length} / ${D.chapters.length}</span></div>
      ${D.chapters.map(c => { const [x, y, side] = D.places[c.id]; const n = (c.title.match(/제(\d)장/) || [])[1] || '막간'; return `<button class="node s-${side}${cleared.includes(c.id) ? ' done' : ''}${c.id === next ? ' next' : ''}" data-ch="${c.id}" style="left:${x}%;top:${y}%"><i>${n}</i><span>${D.maps[c.map].title.replace(/ (해전|대첩)$/, '')}</span></button>`; }).join('')}
      <div class="cm-info"></div><div class="cm-src">오늘날의 해안선으로 그린 지도 · 산줄기는 실제 높낮이(SRTM·USGS, AWS Terrain Tiles) · 해안선 자료: 통계청(2013)</div></div>`, [{ label: '닫기', v: null }], 'chapmap');
    let pick = null; const mb = $('modalBody');
    const choose = id => { pick = id; const c = CHAP(id), m = D.maps[c.map]; S.play('cursor'); mb.querySelectorAll('.node').forEach(b => b.classList.toggle('sel', b.dataset.ch === id));
      mb.querySelector('.cm-info').innerHTML = `<img src="${m.image}" alt=""><div><h3>${c.title}</h3><p class="d">${m.date}</p><p>${D.blurb[id]}</p>${(cp.stars || {})[id] ? `<p class="d">지금까지 가장 좋은 기록: 추가 목표 ${cp.stars[id][0]}/${cp.stars[id][1]}</p>` : ''}<button id="chGo">${cleared.includes(id) ? '다시 하기' : '이 장 시작'}</button></div>`;
      $('chGo').onclick = () => { $('modal').classList.add('hidden'); done(id); }; };
    mb.querySelectorAll('.node').forEach(b => b.onclick = () => choose(b.dataset.ch)); choose(next);
    let done; const r = await Promise.race([p, new Promise(res => { done = res; })]);
    if (!r) return;
    diff = document.querySelector('input[name=diff]:checked').value;
    try { localStorage.removeItem(SAVE_AUTO); } catch (e) { }
    return runStory({ ch: r, seq: 'prologue', i: 0 });
  }
  async function endingScreen() { S.music('ending');
    const cp = campRead(); const yi = (cp.roster || {}).yi_sunsin || {};
    const qs = Object.keys(cp.quizBonus || {}).length;
    const st = cp.stars || {};
    await modal(`<div class="ed-in"><h2>남해의 일곱 해</h2><p>바다를 지킨 사람들의 이야기를 끝까지 함께해 주셔서 고맙습니다.</p>
      <ol class="ed-line">${D.chapters.map(c => { const ok = (cp.cleared || []).includes(c.id), m = /^(\d+년)\s*(.*)$/.exec(c.date) || [0, c.date, '']; return `<li class="${ok ? 'ok' : ''}"><time>${m[1]}</time><b>${c.title.replace(/^제\d+장\s*|^막간\s*|\s*\(.*\)$/g, '')}</b><span>${!ok ? '아직 해 보지 않음' : st[c.id] ? `추가 목표 ${st[c.id][0]}/${st[c.id][1]}` : '마침'}${(cp.quizBonus || {})[c.id] ? ' · 퀴즈 만점' : ''}</span></li>`; }).join('')}</ol>
      <p>이순신 레벨 ${cp.yiLv || yi.lv || '-'} · 퀴즈 만점 ${qs}장 · 모은 보물 ${(cp.treasures || []).length}개</p></div>`, [{ label: '함께 생각해 보기', v: 1 }], 'ending');
    await modal(`<div class="ed-in"><h2>함께 생각해 보기</h2><ul class="ed-ask"><li>선조, 원균, 유성룡, 배설… 이 이야기의 누구에게 가장 마음이 갔나요? 왜 그랬을까요?</li><li>1597년 이순신이 「부산으로 나가 적을 치라」는 명령 앞에서 신중했던 것과, 명량에서 물러서지 않은 것은 어떻게 다를까요?</li><li>남해 지도에서 다른 작전을 골라 실제 역사와 비교해 보세요.</li></ul>
      <p class="small">만든 곳: 선생님 반 · 그림: 나노바나나 3 · 음악과 소리: 국악기 소리를 수식으로 새로 만듦 · 사료: 한국민족문화대백과사전, 『난중일기』, 『징비록』, 『선조실록』, 『이충무공전서』. 대사와 속마음은 각색이며, ✦ 표시는 게임을 위한 상상입니다.</p></div>`, [{ label: '첫 화면으로', v: 1 }], 'ending');
    toTitle();
  }
  function toTitle() { S.music('title'); S.ambient('a_sea'); clearBattleUI(); B = null; TUT = null; tutRender(); show('title'); refreshContinue(); }

  /* ── 전투 연습(튜토리얼) ── */
  function tutCur() { return TUT && B && B.map.tutorial ? D.tutorial[TUT.i] : null; }
  function tutGuided() { const s = tutCur(); return !!s && s.type !== 'free'; }
  function tutCell() {
    const s = tutCur(); if (!s) return null;
    if (s.type === 'select' || s.type === 'target') { const u = B.units.find(x => x.uid === s.uid && x.alive); return u ? { x: u.x, y: u.y } : null; }
    if (s.type === 'move') return s.cell;
    return null;
  }
  function tutAllow(type, v) {
    const s = tutCur(); if (!s || s.type === 'free') return true;
    if (type === 'select') return s.type === 'select' && s.uid === v;
    if (type === 'move') return s.type === 'move' && (!!s.anyMove || (s.cell.x === v.x && s.cell.y === v.y));
    if (type === 'target') return s.type === 'target' && s.uid === v;
    if (type === 'endTurn') return s.type === 'turn';
    return false;
  }
  function tutMenuKey() { const s = tutCur(); if (!s) return null; if (s.type === 'cmd') return s.label; if (s.type === 'strat') return s.name; return null; }
  function tutAllowMenu(key) { const s = tutCur(); if (!s || s.type === 'free') return true; if (s.type !== 'cmd' && s.type !== 'strat') return true; return key === tutMenuKey(); }
  function tutHitMenu(key) { const s = tutCur(); if (s && (s.type === 'cmd' || s.type === 'strat') && key === tutMenuKey()) tutAdvance(); }
  function tutHit(type, v) {
    const s = tutCur(); if (!s || s.type !== type) return;
    if (type === 'select' && s.uid !== v) return;
    if (type === 'move' && !s.anyMove && (s.cell.x !== v.x || s.cell.y !== v.y)) return;
    if (type === 'button' && s.id !== v) return;
    tutAdvance();
  }
  function tutAdvance() { if (!TUT) return; TUT.i = Math.min(TUT.i + 1, D.tutorial.length - 1); S.play('cursor'); tutRender(); }
  function tutNudge() { const el = $('tutBox'); if (!el || el.classList.contains('hidden')) return; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); S.play('cancel'); }
  function tutRender() {
    const el = $('tutBox'); document.querySelectorAll('.tut-glow').forEach(b => b.classList.remove('tut-glow'));
    const s = tutCur(); if (!s) { el.classList.add('hidden'); return; }
    el.classList.remove('hidden', 'mini');
    el.innerHTML = `<img src="${portraitSrc('p_song_hurip')}"><div class="tb"><div class="tn">송희립 <span class="tstep">조련 안내 ${TUT.i + 1} / ${D.tutorial.length}</span></div><div class="tt">${glossify(s.text)}</div>${s.type === 'info' ? '<button id="tutNext">다음 ▶</button>' : ''}${s.type === 'free' ? '<button id="tutHide">접기</button>' : ''}</div>`;
    if (s.type === 'info') $('tutNext').onclick = e => { e.stopPropagation(); tutAdvance(); };
    if (s.type === 'free') $('tutHide').onclick = e => { e.stopPropagation(); el.classList.add('mini'); };
    el.onclick = e => { const gl = e.target.closest && e.target.closest('.gl'); if (gl) { e.stopPropagation(); return toast(`${gl.dataset.w}: ${D.glossary[gl.dataset.w] || ''}`, 3200); } if (el.classList.contains('mini')) el.classList.remove('mini'); };
    if (s.type === 'button') $(s.id).classList.add('tut-glow');
    if (s.type === 'turn') $('btnEnd').classList.add('tut-glow');
  }
  async function startTutorial(thenStory) {
    diff = document.querySelector('input[name=diff]:checked').value;
    TUT = { i: 0, thenStory: !!thenStory };
    show('scene'); setSceneBg('base');
    await say(D.tutorialIntro);
    await startBattle(null, 'drill');
  }
  async function tutorialFinish() {
    ui.busy = true; TUT = null; tutRender();
    await say(D.tutorialEnd);
    try { localStorage.setItem('isunsin_tutorial_done', '1'); } catch (e) { }
    const sc = D.sourceCards.drill;
    await modal(`<h2>조련 완료!</h2><p>고르기 → 이동 → 명령(공격·책략·대기) → 적 차례. 이렇게 한 턴이 흘러갑니다.</p><h3>${sc.title}</h3><ul>${sc.lines.map(l => `<li>${l}</li>`).join('')}</ul><p class="small">${sc.game}</p><div class="src">${sc.source}</div>`, [{ label: '다음', v: 1 }]);
    const r = await modal(`<h2>이제 실전입니다</h2><p>다음 날 전쟁이 시작됩니다. 한 달 뒤, 옥포 앞바다에서 첫 실전을 치릅니다.</p>`, [{ label: '옥포 이야기 시작', v: 'story' }, { label: '타이틀로', v: 'title' }]);
    B = null; ui = { ...ui, busy: false };
    if (r === 'story') { const cp = campRead(); if (Object.keys(cp.roster || {}).length) return runStory({ ch: 'okpo', seq: 'prologue', i: 0 }); return newGame(true); }
    toTitle();
  }

  document.addEventListener('click', e => { if (e.target.tagName === 'BUTTON') e.target.blur(); }, true);
  const cycleSpeed = () => { SET.speed = { normal: 'fast', fast: 'skip', skip: 'normal' }[SET.speed]; saveSet(); toast(`연출 속도: ${SPEED_NAME[SET.speed]}`); $('btnFast').classList.toggle('on', SET.speed !== 'normal'); };
  $('btnFast').onclick = cycleSpeed; $('btnFast').classList.toggle('on', SET.speed !== 'normal');
  const idleOnly = f => () => { if (B && (ui.busy || ui.mode === 'enemyTurn')) return; f(); };
  $('btnCond').onclick = idleOnly(() => B && conditions());
  $('btnSetting').onclick = idleOnly(settings);
  $('btnCancelFloat').onclick = () => cancel();
  BK.apply(); S.music('title'); S.ambient('a_sea');
  // 아이콘 이름표 (조조전처럼 마우스를 올리면 이름)
  document.querySelectorAll('button.ico').forEach(b => {
    b.addEventListener('mouseenter', e => { const t = $('tip'); t.textContent = b.dataset.tip; t.classList.remove('hidden'); const r = b.getBoundingClientRect(); t.style.left = r.left + 'px'; t.style.top = (r.bottom + 4) + 'px'; });
    b.addEventListener('mouseleave', () => $('tip').classList.add('hidden'));
  });
  $('btnStart').onclick = () => { S.play('select'); newGame(); };
  $('btnTutorial').onclick = () => { S.play('select'); startTutorial(false); };
  $('btnLoad').onclick = () => {
    S.play('select');
    const list = allSaves().filter(x => x.d);
    if (!list.length) return toast('저장된 기록이 없습니다');
    if (list.length === 1) return resumeSave(list[0].d).catch(e => { console.error(e); toast('불러오기 실패'); });
    loadMenu(true);
  };
  $('btnChapter').onclick = () => { S.play('select'); chapterMenu(); };
  $('btnCodex').onclick = () => codex(); $('btnRecord').onclick = () => { S.play('page'); BK.records(); }; $('btnSet2').onclick = () => { S.play('page'); settings(); };
  $('btnLog').onclick = e => { e.stopPropagation(); BK.showLog(); }; $('btnAuto').onclick = e => { e.stopPropagation(); autoToggle(); };
  $('btnHelp').onclick = idleOnly(() => codex());
  $('btnEnd').onclick = () => endTurn();
  $('btnUndo').onclick = () => undo();
  $('btnRoster').onclick = idleOnly(roster); $('btnNext').onclick = () => nextUnit(1);
  $('btnDanger').onclick = toggleDanger;
  $('btnSave').onclick = idleOnly(() => { if (ui.mode === 'deploy') return toast('출진한 뒤에 저장할 수 있습니다'); saveMenu(); });

  const PD = PAD({ $, E, S, toast, B: () => B, ui: () => ui, hover: hoverCell, tap: c => { lastPointer = 'mouse'; if (ui.busy) return; ui.mode === 'deploy' ? deployClick(c) : onCell(c); }, cancel, menuAt: rightClick, menuBack: () => { if (ui.mode === 'command' || ui.mode === 'strat' || ui.mode === 'item') cancel(); else { hideMenu(); S.play('cancel'); } }, log: () => BK.showLog(), auto: autoToggle, danger: () => toggleDanger(), info: padInfo, next: nextUnit, undo: () => undo(), end: () => endTurn(), start: () => { if (ui.mode === 'deploy') { ui.bar = true; PD.move(0, 0); } else if (!ui.busy) sysMenu(ui.hover || { x: 2, y: 2 }); }, settings: () => { if (!ui.busy) settings(); } });
  /* 처음 불러오기: 얼마나 왔는지 보여 줌 */
  { const jobs = [...Object.entries(D.maps).map(([k, m]) => loadImg('map_' + k, m.image)), ...Object.keys(D.stage).map(k => loadImg('ev_' + k, `assets/ev/${k}.png`)), ...FAMS.map(f => loadImg('u_' + f, `assets/units/${f}_a.png`)), loadImg('title', 'assets/bg/title.jpg'), document.fonts ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 4000))]) : 0]; let n = 0; const ld = $('loading'), bar = ld.querySelector('i');
    for (const j of jobs) Promise.resolve(j).then(() => { bar.style.width = ++n / jobs.length * 100 + '%'; });
    Promise.all(jobs).then(() => { show('title'); refreshContinue(); requestAnimationFrame(draw); ld.classList.add('off'); setTimeout(() => ld.remove(), 700); }); }
  window.__game = { bg: setSceneBg, BK, PD, SET, testDuel(a, t) { const u = B.units.find(x => x.uid === a), v = B.units.find(x => x.uid === t); return playStrikes(E.attack(B, u, v), u, v); }, campRead, deployClick, checkOutcome, endTurn, get B() { return B; }, get tut() { return TUT ? { i: TUT.i, s: D.tutorial[TUT.i] } : null; }, get ui() { return ui; }, E, say, show };
})();
