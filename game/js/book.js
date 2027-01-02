/* 설정 · 도감 · 기록과 공훈 · 지난 대화 · 전투 기록 (main.js 가 필요한 것을 넘겨줌) */
window.BOOK = function (M) {
  const { D, E, S, $, modal, toast, SET, saveSet, campRead, campWrite, portraitSrc } = M;
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const body = () => $('modalBody'), each = (q, f) => body().querySelectorAll(q).forEach(f);
  /* 갈피 달린 책 모양 창 */
  function book(title, tabs, start, kind) {
    const p = modal(`<div class="bk-h"><h2>${title}</h2><div class="bk-t" role="tablist">${tabs.map(([k, l]) => `<button role="tab" data-t="${k}">${l}</button>`).join('')}</div></div><div class="bk-b"></div>`, null, 'book ' + (kind || ''));
    const open = k => { each('.bk-t button', b => b.classList.toggle('sel', b.dataset.t === k)); const el = body().querySelector('.bk-b'); el.innerHTML = ''; el.scrollTop = 0; el.className = 'bk-b t-' + k; tabs.find(t => t[0] === k)[2](el); };
    each('.bk-t button', b => b.onclick = () => { S.play('page'); open(b.dataset.t); }); open(start || tabs[0][0]); return p;
  }

  /* ── 설정 ── */
  function apply() { const c = document.body.classList; c.toggle('soft', !!SET.soft); c.toggle('bigtext', SET.text === 'big'); c.toggle('hugetext', SET.text === 'huge'); AIR.sea = SET.sea !== false; AIR.soft = !!SET.soft; for (const k of ['sfx', 'music', 'amb']) S.setVol(k, SET['v_' + k] / 100); }
  function settings() {
    const row = (n, key, opts, tip) => `<div class="setting-row"><b>${n}</b><div class="sr-o">${opts.map(([v, l]) => `<button data-k="${key}" data-v="${v}" class="${String(SET[key]) === String(v) ? 'sel' : ''}">${l}</button>`).join('')}</div>${tip ? `<p class="small">${tip}</p>` : ''}</div>`;
    const bar = (n, key, t) => `<div class="setting-row"><b><label for="r_${key}">${n}</label></b><input type="range" id="r_${key}" data-r="${key}" data-s="${t}" min="0" max="100" step="5" value="${SET[key]}"><output>${SET[key]}</output></div>`;
    const wire = el => {
      el.querySelectorAll('button[data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k, v = b.dataset.v; SET[k] = v === 'true' ? true : v === 'false' ? false : v; saveSet(); apply(); S.play('cursor'); el.querySelectorAll(`button[data-k="${k}"]`).forEach(x => x.classList.toggle('sel', x === b)); M.changed(k); });
      el.querySelectorAll('input[type=range]').forEach(r => { const f = () => { SET[r.dataset.r] = +r.value; r.nextElementSibling.textContent = r.value; r.style.setProperty('--v', r.value + '%'); apply(); }; r.oninput = f; r.onchange = () => { f(); saveSet(); if (r.dataset.s) S.play(r.dataset.s); }; r.style.setProperty('--v', r.value + '%'); });
    };
    return book('설정', [
      ['sound', '소리', el => { el.innerHTML = bar('음악', 'v_music', '') + bar('효과음', 'v_sfx', 'cannon') + bar('둘레 소리', 'v_amb', '') + '<p class="small">둘레 소리는 파도, 바람, 모닥불, 빗소리입니다.</p>'; wire(el); }],
      ['view', '화면', el => { el.innerHTML = row('가까이 보는 전투', 'duel', [['all', '늘'], ['mine', '내 차례와 결정적인 순간'], ['off', '끄기']]) + row('싸울 때 화면 당기기', 'zoom', [[true, '켜기'], [false, '끄기']]) + row('물결과 바람', 'sea', [[true, '켜기'], [false, '끄기']], '컴퓨터가 느리면 끄세요. 멈춘 그림으로 바뀝니다.') + row('번쩍임과 흔들림', 'soft', [[false, '보통'], [true, '줄이기']]) + row('글자 크기', 'text', [['normal', '보통'], ['big', '크게'], ['huge', '아주 크게']]) + `<div class="setting-row"><b>전체 화면</b><div class="sr-o"><button id="setFull">${document.fullscreenElement ? '창으로 돌아가기' : '전체 화면으로'}</button></div></div>`; wire(el); $('setFull').onclick = () => { full(); setTimeout(() => { const b = $('setFull'); if (b) b.textContent = document.fullscreenElement ? '창으로 돌아가기' : '전체 화면으로'; }, 300); }; }],
      ['play', '진행', el => { el.innerHTML = row('적과 우군 차례', 'speed', [['normal', '보통'], ['fast', '빠르게'], ['skip', '결과만']]) + row('글 나오는 빠르기', 'tspd', [['slow', '천천히'], ['normal', '보통'], ['fast', '빠르게'], ['now', '한 번에']]) + row('적 위험 범위', 'dangerAlways', [[false, '필요할 때만'], [true, '늘 보기']]) + row('턴 종료 확인', 'confirmEnd', [[true, '묻기'], [false, '바로 종료']]); wire(el); }],
      ['keys', '조작', el => { const t = (a, b, c) => `<tr><td>${a}</td><td>${b}</td><td>${c}</td></tr>`; el.innerHTML = `<table class="keys"><tr><th>하는 일</th><th>마우스·자판</th><th>게임패드</th></tr>${t('칸·메뉴 옮기기', '마우스 · 화살표', '십자 단추 · 왼쪽 막대')}${t('고르기·대화 넘기기', '왼쪽 클릭 · Enter · Space', 'A (✕)')}${t('취소 · 시스템 메뉴', '오른쪽 클릭 · Esc · 길게 누르기', 'B (○)')}${t('다음 장수 / 앞 장수', 'N / Shift+N', 'R1 / L1')}${t('위험 범위', 'D', 'X (□)')}${t('부대 상세 정보', '부대에서 오른쪽 클릭 · I', 'Y (△)')}${t('부대 일람 · 전투 기록', 'L · H', '메뉴 단추로 열기')}${t('한 수 무르기', 'Z', 'L2')}${t('턴 종료', 'E', 'R2')}${t('연출 속도', 'F', '메뉴 단추로 열기')}${t('지난 대화 · 저절로 넘기기', '대화 중 L · A', '대화 중 Y · X')}${t('전체 화면', 'F11 · Alt+Enter', '—')}</table><p class="small">무르기는 쉬움에서 제한이 없고, 보통에서는 세 번, 어려움에서는 쓸 수 없습니다.</p>`; }],
      ['save', '저장 옮기기', el => { el.innerHTML = `<p>이 게임의 기록은 지금 쓰는 기기 안에만 있습니다. 다른 컴퓨터에서 이어 하려면 파일로 꺼내 옮기세요.</p><div class="setting-row"><b>기록 꺼내기</b><div class="sr-o"><button id="svOut">파일로 저장</button></div></div><div class="setting-row"><b>기록 가져오기</b><div class="sr-o"><button id="svIn">파일 고르기</button><input id="svFile" type="file" accept=".json,application/json" hidden></div></div><div class="setting-row"><b>모두 지우기</b><div class="sr-o"><button id="svDel" class="danger">기록과 설정 지우기</button></div></div>`; saves(); }]], null, 'set');
  }
  function full() { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => toast('이 브라우저에서는 전체 화면을 쓸 수 없습니다')); }
  const mine = () => Object.keys(localStorage).filter(k => k.startsWith('isunsin_'));
  function saves() {
    $('svOut').onclick = () => { const o = {}; for (const k of mine()) o[k] = localStorage.getItem(k); const a = document.createElement('a'), d = new Date(); a.href = URL.createObjectURL(new Blob([JSON.stringify({ game: 'isunsin', v: 1, data: o })], { type: 'application/json' })); a.download = `isunsin_save_${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}.json`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); S.play('page'); toast('기록 파일을 저장했습니다'); };
    $('svIn').onclick = () => $('svFile').click();
    $('svFile').onchange = async e => {
      const f = e.target.files[0]; if (!f) return; let d = null; try { if (f.size < 3e6) d = JSON.parse(await f.text()); } catch (x) { }
      const ok = d && d.game === 'isunsin' && d.data && Object.entries(d.data).every(([k, v]) => { if (!/^isunsin_[a-z0-9_]+$/i.test(k) || typeof v !== 'string') return false; if (k === 'isunsin_tutorial_done') return true; try { JSON.parse(v); return true; } catch (x) { return false; } });
      if (!ok) return toast('이순신전 기록 파일이 아니거나 파일이 상했습니다', 2600);
      if (!await modal('<h2>이 기록으로 바꿀까요?</h2><p>지금 기기에 있는 기록은 사라지고 파일의 기록이 들어옵니다.</p>', [{ label: '바꾸기', v: true }, { label: '그만두기', v: false }])) return;
      for (const k of mine()) localStorage.removeItem(k); for (const k in d.data) localStorage.setItem(k, d.data[k]); location.reload();
    };
    $('svDel').onclick = async () => { if (await modal('<h2>모두 지울까요?</h2><p>저장, 기록, 공훈, 설정이 모두 사라지고 되돌릴 수 없습니다.</p>', [{ label: '모두 지우기', v: true }, { label: '그만두기', v: false }])) { for (const k of mine()) localStorage.removeItem(k); location.reload(); } };
  }

  /* ── 도감 ── */
  const PEOPLE = [['조선 수군', ['yi_sunsin', 'yi_eokgi', 'eo_yeongdam', 'jeong_un', 'gwon_jun', 'yi_eonryang', 'song_hurip', 'na_daeyong', 'won_gyun', 'bae_seol', 'an_wi', 'yi_wan', 'jeong_geol']], ['육지에서 싸운 사람들', ['gwon_yul', 'jo_gyeong', 'cheoyeong']], ['조정', ['seonjo', 'yu_seongryong', 'jeong_tak']], ['명나라 수군', ['chen_lin']], ['일본군', ['wakisaka', 'kuki', 'kato', 'todo', 'kurushima', 'shimazu', 'konishi', 'ukita', 'kobayakawa', 'kuroda']]];
  const SONGS = [['title', '남해의 아침', '첫 화면'], ['story', '군영의 하루', '이야기'], ['sad', '떠나는 길', '슬픈 이야기'], ['battle', '판옥선 나아가다', '바다 싸움'], ['tense', '안개 낀 물목', '밤 싸움'], ['land', '산성의 북소리', '행주 싸움'], ['boss', '물러설 곳 없는', '싸움의 고비'], ['ending', '고요한 바다', '마치며']];
  const SHIPTXT = { panok: '노 젓는 사람은 아래층에, 싸우는 사람은 위층에 탑니다. 바닥이 평평해서 제자리에서 돌기 좋고, 높은 갑판에서 대포를 쏩니다.', turtle: '판옥선에 덮개를 씌우고 쇠못을 꽂아 적이 올라타지 못하게 한 배입니다. 앞장서서 적의 줄을 흩뜨립니다.', scout: '작고 빠른 배입니다. 적이 어디에 얼마나 있는지 먼저 살핍니다.', jp_big: '일본 수군의 큰 배입니다. 지휘하는 장수가 탔고, 갑판 위에 누각을 올렸습니다.', jp_mid: '일본 수군의 중심이 된 중간 크기 배입니다. 빠르게 다가와 올라타 싸우려 합니다.', jp_small: '가장 작고 빠른 일본 배입니다. 연락과 추격에 썼습니다.', jp_land: '바닷가에 흙성을 쌓고 배를 향해 조총을 쏘는 부대입니다.' };
  const AN = { panok: 'suggun', turtle: 'dolgyeok', scout: 'cheokhu', jp_big: 'jp_big', jp_mid: 'jp_mid', jp_small: 'jp_small', jp_land: 'jp_gun' };
  function codex(start) {
    const list = (el, o) => { el.innerHTML = `<div class="cx-l">${o.list}</div><div class="cx-d"></div>`; };
    return book('도감', [
      ['people', '인물', el => {
        list(el, { list: PEOPLE.map(([h, a]) => `<h3>${h}</h3><div class="cx-g">${a.filter(k => D.officers[k]).map(k => `<button data-o="${k}"><img src="${portraitSrc(D.officers[k].portrait)}" alt="" loading="lazy"><span>${D.officers[k].name}</span></button>`).join('')}</div>`).join('') });
        const pick = k => { const o = D.officers[k], ch = D.chapters.filter(c => { const m = D.maps[c.map]; return JSON.stringify([m.units || m.player || [], m]).includes(`"${k}"`); }).map(c => D.maps[c.map].title.replace(/ (해전|대첩)$/, '')); el.querySelectorAll('.cx-g button').forEach(b => b.classList.toggle('sel', b.dataset.o === k)); const v = ['무력', '지력', '통솔', '민첩'];
          el.querySelector('.cx-d').innerHTML = `<img src="${portraitSrc(o.portrait)}" alt=""><h3>${o.name}</h3><p>${o.note}</p>${(D.traits || {})[k] ? `<div class="cx-tr"><b>특기 「${D.traits[k].n}」</b><p>${D.traits[k].d}</p><p class="small">${D.traits[k].w}</p></div>` : ''}${o.st ? `<div class="cx-st">${o.st.slice(0, 4).map((n, i) => `<span>${v[i]}</span><div class="bar"><i style="width:${n}%"></i></div><b>${n}</b>`).join('')}</div><p class="small">능력치는 기록을 참고해 게임에 맞게 지어낸 숫자입니다.</p>` : ''}${ch.length ? `<p class="small">나오는 싸움: ${ch.join(', ')}</p>` : ''}`; };
        el.querySelectorAll('.cx-g button').forEach(b => b.onclick = () => { S.play('cursor'); pick(b.dataset.o); }); pick('yi_sunsin'); }],
      ['ships', '배와 부대', el => {
        const ks = Object.keys(AN); list(el, { list: `<div class="cx-g ship">${ks.map(k => `<button data-o="${k}"><i style="background-image:url(assets/units/${k}_a.png)"></i><span>${D.classes[AN[k]].family === 'panok' ? '판옥선' : k === 'turtle' ? '거북선' : k === 'scout' ? '협선' : D.classes[AN[k]].name}</span></button>`).join('')}</div>` });
        const pick = k => { const c = D.classes[AN[k]], nm = k === 'panok' ? '판옥선' : k === 'turtle' ? '거북선' : k === 'scout' ? '협선' : c.name, strong = [], weak = []; for (const [t, r] of Object.entries(D.affinity)) { if (r[k] == null) continue; if (r[k] >= 1.25) weak.push(D.atkTypeName[t]); if (r[k] <= .8) strong.push(D.atkTypeName[t]); }
          el.querySelectorAll('.cx-g button').forEach(b => b.classList.toggle('sel', b.dataset.o === k));
          el.querySelector('.cx-d').innerHTML = `<i class="cx-ship" style="background-image:url(assets/units/${k}_a.png)"></i><h3>${nm}</h3><p>${SHIPTXT[k]}</p><table class="keys"><tr><td>움직임</td><td>${c.move}칸</td></tr><tr><td>사거리</td><td>${c.range[0] === c.range[1] ? c.range[0] : c.range.join('~')}칸</td></tr>${strong.length ? `<tr><td>잘 버팀</td><td>${strong.join(', ')}</td></tr>` : ''}${weak.length ? `<tr><td>약함</td><td>${weak.join(', ')}</td></tr>` : ''}</table>`; };
        el.querySelectorAll('.cx-g button').forEach(b => b.onclick = () => { S.play('cursor'); pick(b.dataset.o); }); pick('panok'); }],
      ['words', '낱말', el => { el.innerHTML = '<div class="cx-w">' + Object.entries(D.glossary).map(([k, v]) => `<div class="gl-item"><b>${k}</b><span>${v}</span></div>`).join('') + '</div>'; }],
      ['strat', '책략과 도구', el => { el.innerHTML = `<h3>책략</h3><div class="cx-w">${Object.entries(D.strategies).map(([k, v]) => `<div class="gl-item"><b>${v.fantasy ? '✦' : ''}${k}</b><span>${v.desc.replace(/^✦/, '')}</span></div>`).join('')}</div><h3>도구와 보물</h3><div class="cx-w">${Object.entries(D.items).filter(([, v]) => v.desc).map(([k, v]) => `<div class="gl-item"><b>${k}</b><span>${v.desc}</span></div>`).join('')}</div>`; }],
      ['rule', '싸우는 법', el => { el.innerHTML = M.rules; }],
      ['song', '노래', el => { el.innerHTML = `<p class="small">북, 장구, 징, 대금, 해금, 가야금, 아쟁 소리를 수식으로 새로 만들어 쓴 곡입니다.</p><div class="cx-s">${SONGS.map(([k, n, w]) => `<button data-s="${k}"><b>${n}</b><span>${w}</span></button>`).join('')}</div>`; const was = S._s().music.want; el.querySelectorAll('.cx-s button').forEach(b => b.onclick = () => { const on = b.classList.toggle('sel'); el.querySelectorAll('.cx-s button').forEach(x => x !== b && x.classList.remove('sel')); S.music(on ? b.dataset.s : was); if (SET.v_music === 0) toast('설정에서 음악 소리를 켜야 들립니다'); }); book.back = was; }]], start, 'codex').then(r => { if (book.back !== undefined) { S.music(book.back); delete book.back; } return r; });
  }

  /* ── 공훈: 이 기기에만 쌓이고, 능력치에는 아무 영향이 없음 ── */
  const nCh = D.chapters.length, MED = [
    ['first', '첫 승리', '싸움에서 처음으로 이긴다.', c => (c.cleared || []).length], ['all', '남해의 일곱 해', '아홉 장을 모두 마친다.', c => (c.cleared || []).length >= nCh, c => [(c.cleared || []).length, nCh]],
    ['safe', '한 사람도 잃지 않고', '아군 장수가 한 명도 물러나지 않고 이긴다.', c => Object.values(c.rec || {}).some(r => r.lost === 0)], ['star', '빈틈없이', '한 장의 추가 목표를 모두 이룬다.', c => Object.values(c.stars || {}).some(s => s[0] >= s[1])],
    ['stars', '유비무환', '여섯 장의 추가 목표를 모두 이룬다.', c => Object.values(c.stars || {}).filter(s => s[0] >= s[1]).length >= 6, c => [Object.values(c.stars || {}).filter(s => s[0] >= s[1]).length, 6]],
    ['wing', '학의 날개', '포위 사격으로 적 부대 열을 물리친다.', c => (c.cnt || {}).wing >= 10, c => [(c.cnt || {}).wing || 0, 10]], ['ram', '앞장선 거북선', '거북선의 돌격으로 적 부대 열을 물리친다.', c => (c.cnt || {}).ram >= 10, c => [(c.cnt || {}).ram || 0, 10]],
    ['fire', '불바람', '화공으로 적 부대 다섯을 물리친다.', c => (c.cnt || {}).fire >= 5, c => [(c.cnt || {}).fire || 0, 5]], ['hund', '백 척의 바다', '적 부대 백을 물리친다.', c => (c.cnt || {}).sink >= 100, c => [(c.cnt || {}).sink || 0, 100]],
    ['quiz', '난중일기를 읽은 사람', '역사 퀴즈 여섯 장에서 만점을 받는다.', c => Object.keys(c.quizBonus || {}).length >= 6, c => [Object.keys(c.quizBonus || {}).length, 6]], ['loot', '보물을 찾는 눈', '보물 다섯 가지를 모은다.', c => (c.treasures || []).length >= 5, c => [(c.treasures || []).length, 5]],
    ['save', '한 척이라도 더', '칠천량에서 배 다섯 척 넘게 빼낸다.', c => (c.cnt || {}).saved >= 5, c => [(c.cnt || {}).saved || 0, 5]], ['folk', '바다에 사는 사람들', '명량에서 피란선을 지킨다.', c => (c.cnt || {}).folk], ['ally', '함께 싸운 벗', '노량에서 진린을 지킨다.', c => (c.cnt || {}).ally],
    ['two', '다른 길도 가 보기', '같은 싸움을 두 가지 작전으로 이긴다.', c => Object.values(c.planSet || {}).some(a => a.length > 1)], ['hard', '신에게는 아직', '명량을 어려움으로 이긴다.', c => ((c.rec || {}).myeongnyang || {}).hard]];
  const MEDIMG = { first: '勝', all: '海', safe: '全', star: '完', stars: '備', wing: '鶴', ram: '龜', fire: '火', hund: '百', quiz: '記', loot: '寶', save: '活', folk: '民', ally: '友', two: '路', hard: '臣' };
  function check(quiet) { const c = campRead(), had = c.medals || [], now = MED.filter(m => !had.includes(m[0]) && m[3](c)); if (!now.length) return []; c.medals = [...had, ...now.map(m => m[0])]; campWrite(c); if (!quiet) medalShow(now); return now; }
  function medalShow(list) { list.forEach((m, i) => setTimeout(() => { const el = document.createElement('div'); el.className = 'medal-pop'; el.innerHTML = `<i>${MEDIMG[m[0]]}</i><div><small>공훈을 세웠습니다</small><b>${m[1]}</b></div>`; $('app').appendChild(el); S.play('medal'); setTimeout(() => el.remove(), 4200); }, 500 + i * 1500)); }
  function count(k, n, max) { const c = campRead(); c.cnt = c.cnt || {}; c.cnt[k] = max ? Math.max(c.cnt[k] || 0, n) : (c.cnt[k] || 0) + n; campWrite(c); check(); }
  const RANKS = ['갑', '을', '병', '정'];
  function rank(o) { let p = 0; p += o.goals ? 50 * o.got / o.goals : 50; p += o.early ? 25 : o.limit ? Math.max(0, 25 * (1 - (o.turn - o.fast) / Math.max(1, o.limit - o.fast))) : 20; p += Math.max(0, 25 - o.lost * 7); return { p: Math.round(p), r: RANKS[p >= 88 ? 0 : p >= 68 ? 1 : p >= 45 ? 2 : 3] }; }
  function records(start) {
    return book('기록과 공훈', [
      ['rec', '싸움 기록', el => { const c = campRead(), dl = E.DIFF; el.innerHTML = `<div class="rc">${D.chapters.map(ch => { const m = D.maps[ch.map], r = (c.rec || {})[ch.id], s = (c.stars || {})[ch.id], done = (c.cleared || []).includes(ch.id); return `<div class="rc-i${done ? '' : ' no'}"><img src="${m.image}" alt="" loading="lazy"><div><b>${ch.title}</b><span>${m.date}</span>${!done ? '<em>아직 해 보지 않았습니다</em>' : `<em>${r ? `${r.turn}턴 · 물러난 장수 ${r.lost}명 · ${(dl[r.diff] || {}).label || ''}` : '마침'}${s ? ` · 추가 목표 ${s[0]}/${s[1]}` : ''}${(c.quizBonus || {})[ch.id] ? ' · 퀴즈 만점' : ''}</em>`}</div>${r && r.r ? `<i class="seal">${r.r}</i>` : ''}</div>`; }).join('')}</div>`; }],
      ['med', '공훈', el => { const c = campRead(), h = c.medals || []; el.innerHTML = `<p class="small">${h.length} / ${MED.length} · 공훈은 이 기기에만 쌓이며, 장수의 힘에는 영향을 주지 않습니다.</p><div class="md">${MED.map(m => { const ok = h.includes(m[0]), pr = !ok && m[4] && m[4](c); return `<div class="md-i${ok ? ' ok' : ''}"><i>${ok ? MEDIMG[m[0]] : ''}</i><div><b>${m[1]}</b><span>${m[2]}</span>${pr ? `<u><s style="width:${Math.min(100, pr[0] / pr[1] * 100)}%"></s></u><small>${pr[0]} / ${pr[1]}</small>` : ''}</div></div>`; }).join('')}</div>`; }]], start, 'records');
  }

  /* ── 지난 대화와 전투 기록 ── */
  const LOG = [], BL = [];
  function log(l) { LOG.push(l); if (LOG.length > 160) LOG.shift(); }
  function showLog() { if (document.querySelector('.logv')) return; const el = document.createElement('div'); el.className = 'logv'; el.innerHTML = `<div class="lg-in"><h2>지난 대화</h2><div class="lg-b">${LOG.map(l => l.card ? `<h3>${esc(l.card)}</h3>` : `<div class="lg-i${l.who === 'narr' ? ' n' : ''}">${l.who === 'narr' ? '' : `<b>${esc((D.officers[l.who] || {}).name || '')}</b>`}<p>${esc(l.text.replace(/^【([^】]+)】\s*/, '[$1] ').replace(/\[([^\]]+)\]/g, (m, w) => D.glossary[w] ? w : m))}</p></div>`).join('') || '<p>아직 나눈 대화가 없습니다.</p>'}</div><button>닫기</button></div>`; const off = e => { if (e) { e.stopPropagation(); } el.remove(); }; el.onclick = e => { e.stopPropagation(); if (e.target === el || e.target.tagName === 'BUTTON') off(); }; el.close = off; $('app').appendChild(el); const b = el.querySelector('.lg-b'); b.scrollTop = b.scrollHeight; S.play('page'); }
  function blog(t, k) { BL.push([t, k || '']); if (BL.length > 300) BL.shift(); }
  function battleLog() { const p = modal(`<h2>전투 기록</h2><div class="bl">${BL.map(([t, k]) => `<div class="${k}">${t}</div>`).join('') || '<div>아직 싸움이 없었습니다.</div>'}</div>`, null, 'blog'); const b = body().querySelector('.bl'); b.scrollTop = b.scrollHeight; return p; }
  addEventListener('keydown', e => { if (e.key === 'F11' || (e.altKey && e.key === 'Enter')) { e.preventDefault(); full(); } });
  return { settings, apply, codex, records, check, count, rank, log, showLog, blog, battleLog, clearBL: () => { BL.length = 0; }, MED, medalShow };
};
