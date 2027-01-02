/* 자판 화살표와 게임패드로 모든 화면을 다룸. 지도에서는 칸 커서를, 창에서는 단추 사이를 옮김 */
window.PAD = function (M) {
  const { $, E, S } = M, vis = el => el && !el.classList.contains('hidden'); let used = false, kind = '';
  const shown = el => { if (el.disabled || el.hidden) return false; const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2 && getComputedStyle(el).visibility !== 'hidden'; };
  const click = el => el && el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  function layer() {
    const lg = document.querySelector('.logv'); if (lg) return { k: 'log', root: lg };
    const du = $('duel'); if (du && vis(du) && du.isConnected && du.offsetWidth) return { k: 'duel', root: du };
    if (vis($('modal'))) return { k: 'modal', root: $('modal') }; if (vis($('card'))) return { k: 'card', root: $('card') }; if (vis($('dialog'))) return { k: 'talk' };
    if ($('title').classList.contains('on')) return { k: 'title', root: $('title') };
    if ($('battle').classList.contains('on') && M.B()) { if (vis($('cmdMenu'))) return { k: 'menu', root: $('cmdMenu') }; if (M.ui().bar && vis($('deployBar'))) return { k: 'bar', root: $('deployBar') }; return { k: 'map' }; } return { k: 'none' };
  }
  const items = root => [...root.querySelectorAll('button,input[type=range],input[type=radio],tr.pick,[tabindex="0"]')].filter(shown);
  function near(root, dx, dy) {
    const L = items(root); if (!L.length) return; const cur = L.includes(document.activeElement) ? document.activeElement : null; if (!cur) return focus(root.id === 'title' ? L[0] : first(root) || L[0]);
    if (cur.type === 'range' && dx) { cur.value = +cur.value + dx * 5; cur.dispatchEvent(new Event('input')); cur.dispatchEvent(new Event('change')); return; }
    const mid = el => { const r = (el.type === 'radio' ? el.parentNode : el).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r]; }, [cx, cy, cr] = mid(cur); let best = null, bs = 1e9;
    for (const el of L) { if (el === cur) continue; const [x, y, r] = mid(el), ax = dx ? (x - cx) * dx : 0, ay = dy ? (y - cy) * dy : 0, f = ax + ay; if (f < 4) continue; const side = dx ? Math.max(0, r.top - cr.bottom, cr.top - r.bottom) : Math.max(0, r.left - cr.right, cr.left - r.right), s = f + side * 3 + (dx ? Math.abs(y - cy) : Math.abs(x - cx)) * .35; if (dx && side > 6) continue; if (s < bs) { bs = s; best = el; } }
    if (best) focus(best);
  }
  const first = root => { const q = x => [...root.querySelectorAll(x)].find(shown); return q('#chGo') || q('.quiz-a') || (q('.bk-b') || root.id === 'deployBar' ? null : q('.modal-btns button')) || [...(root.querySelector('.bk-b') || root).querySelectorAll('button,input,tr.pick')].find(shown) || items(root)[0]; };
  /* 창이 열리면 첫 단추에 초점을 둠 (마우스를 쓰는 동안에는 하지 않음) */
  const open = () => { if (kind) setTimeout(() => { const l = layer(); if (l.root && /modal|menu/.test(l.k) && !l.root.contains(document.activeElement)) { const el = first(l.root); if (el) { if (el.tagName === 'TR') el.tabIndex = 0; el.focus({ preventScroll: true }); } } }, 40); };
  { const mo = new MutationObserver(open); for (const id of ['modal', 'cmdMenu']) mo.observe($(id), { attributes: true, attributeFilter: ['class'], childList: true, subtree: id === 'modal' }); }
  function focus(el) { if (!el) return; if (!el.hasAttribute('tabindex') && el.tagName === 'TR') el.tabIndex = 0; el.focus({ preventScroll: true, focusVisible: true }); el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); S.play('cursor'); }
  function move(dx, dy) {
    const l = layer(); used = true; if (l.k === 'map') { const ui = M.ui(), B = M.B(); if (ui.busy && ui.mode !== 'enemyTurn') return; const h = ui.hover || (ui.sel || B.units.find(u => u.alive && u.side === 'player') || { x: 0, y: 0 }); M.hover({ x: Math.max(0, Math.min(B.map.w - 1, h.x + dx)), y: Math.max(0, Math.min(B.map.h - 1, h.y + dy)) }); return; }
    if (l.k === 'log') { l.root.querySelector('.lg-b').scrollTop += dy * 90; return; }
    if (l.root) { const sc = l.root.querySelector('.bk-b,.bl'); const before = document.activeElement; near(l.root, dx, dy); if (dy && document.activeElement === before) { const c = sc && sc.scrollHeight > sc.clientHeight ? sc : l.root.querySelector('.modal-card'); if (c) c.scrollTop += dy * 80; } }
  }
  function ok(fromKey) {
    const l = layer(), a = document.activeElement; used = true;
    if (l.k === 'map') { const ui = M.ui(); const tn = $('tutNext'); if (tn && shown(tn)) return click(tn); if (!ui.hover) return move(0, 0); M.tap(ui.hover); return; }
    if (l.k === 'talk') return click($('dialog')); if (l.k === 'card' || l.k === 'duel') return click(l.root); if (l.k === 'log') return l.root.close();
    if (!l.root) return; const L = items(l.root); if (L.includes(a)) { if (fromKey && a.tagName === 'BUTTON') return 'native'; if (a.type === 'radio') { a.checked = true; a.dispatchEvent(new Event('change', { bubbles: true })); return; } return click(a); } const b = l.root.querySelectorAll('.modal-btns button'); if (b.length === 1 && !l.root.querySelector('.bk-b,.node')) return click(b[0]); focus(first(l.root));
  }
  function back() {
    const l = layer(); used = true; if (l.k === 'log') return l.root.close(); if (l.k === 'duel') return click(l.root); if (l.k === 'bar') { M.ui().bar = false; document.activeElement.blur(); return; } if (l.k === 'map') { const ui = M.ui(); if (ui.busy) return; if (ui.mode === 'idle' && ui.hover) return M.menuAt(ui.hover); return M.cancel(); } if (l.k === 'menu') return M.menuBack();
    if (l.k === 'modal') { const b = [...l.root.querySelectorAll('.modal-btns button')].find(x => /^(닫기|취소|그만두기)$/.test(x.textContent.trim())); if (b) { S.play('cancel'); click(b); } }
  }
  function tab(d) { const l = layer(); if (l.k === 'modal') { const t = [...l.root.querySelectorAll('.bk-t button')]; if (t.length) { const i = t.findIndex(b => b.classList.contains('sel')); click(t[(i + d + t.length) % t.length]); return true; } } return false; }
  /* 글쇠 */
  const AR = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const l = layer().k;
    if (AR[e.key]) { e.preventDefault(); hint('key'); return move(...AR[e.key]); }
    if (e.key === 'Enter' || e.code === 'Space') { if (l === 'talk' || l === 'card' || l === 'duel') return; if (ok(true) !== 'native') e.preventDefault(); return; }
    if (e.key === 'Escape' && (l === 'modal' || l === 'menu' || l === 'log')) { e.stopImmediatePropagation(); return back(); }
    if (e.key === 'Tab' && tab(e.shiftKey ? -1 : 1)) return e.preventDefault();
    if (l === 'talk') { if (/^[lㅣ]$/i.test(e.key)) M.log(); if (/^[aㅁ]$/i.test(e.key)) M.auto(); }
  }, true);
  /* 게임패드 */
  const was = {}, rep = {}; let raf = 0;
  const press = (k, on, f, hold) => { const now = performance.now(); if (on && !was[k]) { was[k] = true; rep[k] = now + 340; f(); } else if (on && hold && now > rep[k]) { rep[k] = now + 105; f(); } else if (!on) was[k] = false; };
  function poll() {
    raf = 0; const g = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(Boolean); if (!g) return hint(''); raf = requestAnimationFrame(poll); if (document.hidden) return;
    const b = i => !!(g.buttons[i] && g.buttons[i].pressed), ax = g.axes[0] || 0, ay = g.axes[1] || 0, H = Math.abs(ax) > Math.abs(ay); const any = g.buttons.some(x => x.pressed) || Math.hypot(ax, ay) > .55; if (any) { S.arm(); hint('pad'); }
    press('l', b(14) || (H && ax < -.55), () => move(-1, 0), 1); press('r', b(15) || (H && ax > .55), () => move(1, 0), 1); press('u', b(12) || (!H && ay < -.55), () => move(0, -1), 1); press('d', b(13) || (!H && ay > .55), () => move(0, 1), 1);
    press('a', b(0), () => ok()); press('b', b(1), back); const l = layer().k, map = l === 'map';
    press('x', b(2), () => { if (l === 'talk') M.auto(); else if (map) M.danger(); }); press('y', b(3), () => { if (l === 'talk') M.log(); else if (map) M.info(); });
    press('lb', b(4), () => { if (!tab(-1) && (map || l === 'menu')) M.next(-1); }); press('rb', b(5), () => { if (!tab(1) && (map || l === 'menu')) M.next(1); }); press('lt', b(6), () => map && M.undo()); press('rt', b(7), () => map && M.end());
    press('st', b(9), () => { if (l === 'talk') click($('btnSkipStory')); else if (map) M.start(); else if (l === 'title') M.settings(); }); press('se', b(8), () => { if (map || l === 'title') M.settings(); });
    const ry = g.axes[3] || 0; if (Math.abs(ry) > .3) { const c = document.querySelector('.logv .lg-b') || (l === 'modal' && ([...document.querySelectorAll('#modal .cx-l,#modal .bk-b,#modal .bl,#modal .modal-card')].find(x => x.scrollHeight > x.clientHeight + 4))); if (c) c.scrollTop += ry * 12; }
    tips(l);
  }
  addEventListener('gamepadconnected', () => { if (!raf) raf = requestAnimationFrame(poll); M.toast('게임패드를 연결했습니다'); }); addEventListener('mousemove', () => hint(''), { passive: true });
  function hint(k) { if (kind === k) return; kind = k; document.body.classList.toggle('padmode', k === 'pad'); document.body.classList.toggle('keymode', k === 'key'); if (k !== 'pad') { const h = $('padHint'); if (h) h.remove(); } }
  let lastTip = ''; function tips(l) {
    if (kind !== 'pad') return; const ui = M.ui(); const T = l === 'map' ? (ui.mode === 'deploy' ? [['A', '자리 바꾸기'], ['☰', '출진 준비 단추']] : ui.mode === 'idle' ? [['A', '고르기'], ['B', '메뉴'], ['X', '위험'], ['Y', '상세'], ['R1', '다음 장수'], ['R2', '턴 종료']] : [['A', '결정'], ['B', '취소']]) : l === 'talk' ? [['A', '넘기기'], ['X', '저절로'], ['Y', '지난 대화'], ['☰', '건너뛰기']] : l === 'duel' ? [['A', '건너뛰기']] : [['A', '고르기'], ['B', '닫기']];
    let h = $('padHint'); if (!h) { h = document.createElement('div'); h.id = 'padHint'; $('app').appendChild(h); lastTip = ''; } const s = T.map(([a, b]) => `<i>${a}</i>${b}`).join(''); if (s !== lastTip) { h.innerHTML = s; lastTip = s; }
  }
  return { move, ok, back, layer, poll, get used() { return used; } };
};
