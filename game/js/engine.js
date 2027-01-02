/* 이순신전 — 전투 규칙 엔진 (화면과 분리된 순수 로직: node에서도 돌아감)
   v0.2: 「조조전 완벽분석 v1.0」에 맞춰 공식 구조를 조조전식으로 교체(수치는 새로 조율)
   - 물리 피해 = [ (공′ − 방′)/2 + 레벨 + 25 ] × 상성 × 보정 × 병력배율(5)
   - 명중·필살·쌍격 = 능력 '비율' 구간 함수, 반격 80%·반격엔 쌍격 없음
   - 지형 = 이동 비용 + 병과별 능력 % + 회복 지형
   - 경험치 = 8 기준(레벨차 −1/+2), 격퇴 ×4, 대장 격퇴 ×2 / 책략 10 기준
   - 성장 = S4·A3·B2·C1, (병과 등급 + 기본 능력 등급) 평균 → 등급 상·하향
   - 무기·방어구 경험치(+3/+2/+1, +4/+3/+1) → 장비 레벨 */
(function (G) {
  const D = G.DATA;
  const E = {};

  /* 난수: 시드 고정 가능(밸런스 시뮬용) */
  let seed = Date.now() % 2147483647;
  E.setSeed = s => { seed = s % 2147483647 || 1; };
  E.rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  E.chance = p => E.rand() * 100 < p;

  E.DIFF = { easy: { enemy: 0.9, lv: -1, label: '쉬움' }, normal: { enemy: 1.0, lv: 1, label: '보통' }, hard: { enemy: 1.115, lv: 4, label: '어려움' } };
  const HP_SCALE = 5;           // 병력 숫자를 크게 보이게 하는 배율(조조전 HP × 5 개념)

  /* ── 등급·성장 ── */
  const KEYS = ['atk', 'spi', 'def', 'agi', 'mor'];          // 등급 문자열 순서: 공격·정신·방어·순발·사기
  const STAT_OF = { atk: 0, spi: 1, def: 2, agi: 3, mor: 4 }; // st 배열: [무력, 지력, 통솔, 민첩, 운]
  const ST_IDX = { atk: 0, spi: 1, def: 2, agi: 3, mor: 4 };
  const GV = { S: 4, A: 3, B: 2, C: 1 }, VG = { 4: 'S', 3: 'A', 2: 'B', 1: 'C' };
  const statGrade = v => v >= 90 ? 4 : v >= 70 ? 3 : v >= 50 ? 2 : 1;
  // st 배열 순서는 data.js 기준 [무력, 지력, 통솔, 민첩, 운]
  const statFor = (u, k) => u.st[{ atk: 0, spi: 1, def: 2, agi: 3, mor: 4 }[k]];
  E.gradeOf = function (u, k) {
    const cg = GV[D.classes[u.cls].grade[KEYS.indexOf(k)]];
    const sg = statGrade(statFor(u, k));
    const g = Math.max(1, Math.min(4, Math.round((cg + sg) / 2 + 0.001)));
    return { g: VG[g], cls: VG[cg], shift: g > cg ? 'up' : g < cg ? 'down' : '' };
  };

  /* ── 장비 ── */
  E.equipBonus = (eq) => eq ? (D.items[eq.name]?.base || 0) + eq.lv * (D.items[eq.name]?.per || 4) : 0;
  E.defaultEquip = function (cls) {
    const c = D.classes[cls];
    return { weapon: { name: c.weapon, lv: 1, exp: 0 }, armor: { name: c.armor, lv: 1, exp: 0 } };
  };

  /* ── 유닛 생성·능력치 계산 ── */
  E.makeUnit = function (spec, diff) {
    const o = D.officers[spec.id];
    const eq = E.defaultEquip(o.cls);
    const u = {
      uid: spec.uid || spec.id, id: spec.id, name: o.name, cls: o.cls, side: spec.side, role: o.role || 'officer',
      lv: spec.lv || o.lv, exp: 0, st: o.st.slice(), portrait: o.portrait, boss: !!o.boss,
      x: spec.x, y: spec.y, acted: false, alive: true, buffs: [], weapon: eq.weapon, armor: eq.armor,
      extraStrat: o.strat || [], items: spec.side === 'player' ? { '군량': 1 } : {},
    };
    u.mult = spec.mult ?? (spec.side === 'enemy' ? E.DIFF[diff || 'normal'].enemy : 1);
    if (spec.dummy) u.dummy = true;
    if (spec.anchored) u.anchored = true;
    if (spec.hesitate) u.hesitate = spec.hesitate;
    if (spec.noEscape) u.noEscape = true;
    if (spec.name) u.name = spec.name;
    if (spec.portrait) { u.portrait = spec.portrait; u.named = true; }
    if (spec.note) u.note = spec.note;
    if (spec.carry) E.applyCarry(u, spec.carry);
    E.recalc(u, true);
    return u;
  };
  /* 장(章) 사이 이어받기: 레벨·경험·장비·도구·보물 */
  E.applyCarry = function (u, c) {
    if (!c) return;
    if (c.lv) u.lv = c.lv; if (c.exp != null) u.exp = c.exp;
    if (c.weapon) u.weapon = { ...c.weapon }; if (c.armor) u.armor = { ...c.armor };
    if (c.items) u.items = { ...c.items }; u.acc = c.acc || null;
  };
  E.carryOut = function (B, prev) {
    const out = { ...(prev || {}) };
    for (const u of B.units) if (u.side === 'player' && u.fallen) delete out[u.id];
    for (const u of B.units) if (u.side === 'player' && D.officers[u.id] && !D.officers[u.id].generic && !u.fallen)
      out[u.id] = { lv: u.lv, exp: u.exp, weapon: { ...u.weapon }, armor: { ...u.armor }, items: { ...(u.items || {}) }, acc: u.acc || null };
    return out;
  };
  E.accBonus = (u, k) => (u.acc && D.items[u.acc] && D.items[u.acc].bonus && D.items[u.acc].bonus[k]) || 0;
  E.recalc = function (u, fill) {
    const c = D.classes[u.cls];
    const m = u.mult || 1;
    const val = k => {
      const base = statFor(u, k) * 0.6 * c.mod[k];
      return Math.round((base + (u.lv - 1) * GV[E.gradeOf(u, k).g]) * m);
    };
    u.atk = val('atk') + E.equipBonus(u.weapon) + E.accBonus(u, 'atk');
    u.def = val('def') + E.equipBonus(u.armor) + E.accBonus(u, 'def');
    u.spi = val('spi') + E.accBonus(u, 'spi'); u.agi = val('agi') + E.accBonus(u, 'agi'); u.mor = val('mor') + E.accBonus(u, 'mor');
    const mhp = Math.round((c.hp[0] + c.hp[1] * u.lv) * HP_SCALE * m);
    const mmp = Math.round(u.st[1] / 3 + u.lv * 1.5);
    if (fill) { u.hp = mhp; u.mp = mmp; }
    u.mhp = mhp; u.mmp = mmp;
    u.move = u.anchored ? 0 : c.move + (tr(u).move || 0) + (u.side === 'enemy' && u.lured ? 1 : 0); u.range = c.range; u.family = c.family; u.size = c.size;
  };
  /* 특기(data5.js): a가 t를 칠 때의 공격·방어·피해·명중 배율과 알림 글 */
  const tr = u => (D.traits || {})[u.id] || {};
  E.trait = u => (D.traits || {})[u.id] || null;
  const beside = (B, u, x, y) => B.units.some(p => p.alive && p !== u && p.uid !== u.uid && !p.escaped && (p.side === 'enemy') === (u.side === 'enemy') && Math.abs(p.x - x) + Math.abs(p.y - y) === 1);
  function auraOf(B, u, x, y, k) { let m = k === 'hit' ? 0 : 1, by = null; for (const p of B.units) { const a = tr(p).aura; if (!p.alive || !a || !a[k] || p.uid === u.uid || p.escaped || (p.side === 'enemy') !== (u.side === 'enemy') || Math.abs(p.x - x) + Math.abs(p.y - y) > a.r) continue; if (a[k] > m) { m = a[k]; by = p; } } return { m, by }; }
  E.traitMods = function (B, a, from, t, type, isCounter) {
    const o = { atk: 1, def: 1, dmg: 1, hit: 0, notes: [], noRing: !!tr(t).noRing }, A = tr(a), T = tr(t), pc = m => `${m > 1 ? '+' : '−'}${Math.round(Math.abs(m - 1) * 100)}%`, say = (x, w, m) => o.notes.push(`${x.n}: ${w} ${pc(m)}`);
    const atk = (x, m) => { o.atk *= m; say(x, '공격', m); }, def = (x, m) => { o.def *= m; say(x, '상대 방어', m); }, dmg = (x, m) => { o.dmg *= m; say(x, '피해', m); };
    if (A.self && A.self.atk) atk(A, A.self.atk); if (T.self && T.self.def) def(T, T.self.def);
    if (A.low && A.low.atk && a.hp < a.mhp * .5) atk(A, A.low.atk); if (T.low && T.low.def && t.hp < t.mhp * .5) def(T, T.low.def);
    if (T.near && beside(B, t, t.x, t.y)) def(T, T.near.def); if (A.tide && E.inCurrent(B, from.x, from.y)) atk(A, A.tide);
    if (!isCounter && A.fresh && t.hp >= t.mhp) dmg(A, A.fresh); if (!isCounter && A.follow && ((B.turnHits || {})[t.uid] || []).some(id => id !== a.uid)) dmg(A, A.follow);
    if (isCounter && T.counterCut) dmg(T, T.counterCut); if (T.vs && T.vs[type]) dmg(T, T.vs[type]);
    const x1 = auraOf(B, a, from.x, from.y, 'atk'), x2 = auraOf(B, t, t.x, t.y, 'def'), x3 = auraOf(B, a, from.x, from.y, 'hit');
    if (x1.by) atk(tr(x1.by), x1.m); if (x2.by) def(tr(x2.by), x2.m); if (x3.by) { o.hit += x3.m; o.notes.push(`${tr(x3.by).n}: 명중 +${x3.m}`); } return o;
  };
  E.strategiesOf = u => [...D.classes[u.cls].strat, ...(u.extraStrat || [])];
  E.className = u => D.classes[u.cls].line[0];

  /* 적 레벨 자동 조정 (조조전식): 잡병 = 아군 평균 −2, 장수 = +2, 대장 = +4 */
  E.scaleEnemyLevels = function (B) {
    const ps = B.units.filter(u => u.side === 'player');
    const avg = Math.round(ps.reduce((s, u) => s + u.lv, 0) / ps.length);
    for (const u of B.units) if (u.side === 'enemy') {
      u.lv = Math.max(1, Math.min(50, avg + ({ grunt: -2, officer: 2, boss: 4 }[u.role] ?? 0) + (E.DIFF[B.diff].lv || 0)));
      E.recalc(u, true);
    }
    return avg;
  };

  /* ── 전장 ── */
  E.newBattle = function (mapId, diff, opts) {
    const m = D.maps[mapId];
    opts = opts || {};
    const carry = opts.carry || {};
    const lead = Math.max(0, ...Object.values(carry).map(c => (c && c.lv) || 0));
    const lvBonus = id => {
      if (carry[id]) return null;
      let lv = D.officers[id].lv + (m.defaultLvBonus || 0);
      if (m.scaleFresh && lead) lv = Math.max(lv, lead - (m.scaleFresh || 2));
      return lv !== D.officers[id].lv ? { lv } : null;
    };
    const withCarry = s => s.side === 'player' ? { ...s, carry: carry[s.id] || lvBonus(s.id) } : s;
    const specs = [...m.units.filter(s => !s.spawnTurn), ...(opts.party || [])].map(withCarry);
    const B = {
      mapId, map: m, diff: diff || 'normal', turn: 1, phase: 'player',
      units: specs.map(s => E.makeUnit(s, diff)),
      carry, turnHits: {},
      treasures: m.treasures.map(t => ({ ...t, found: false })),
      flags: { lured: false, narrowWarned: false, hakik: false, bossLow: false, foughtInNarrow: false, plan: (opts && opts.plan) || 'lure', awards: [] },
      log: [],
    };
    if (m.enemyBoost) for (const u of B.units) if (u.side === 'enemy') { u.mult *= (m.enemyBoost[B.diff] || 1); E.recalc(u, true); }
    if (m.autoLevel) E.scaleEnemyLevels(B);
    if (m.tutorial || m.hold) B.flags.lured = true;   // 연습 전투·포구 농성: 꾀어내기 없음
    if (m.hold) B.flags.rotate = B.flags.plan === 'rotate';
    if (m.noLure) B.flags.lured = true;
    B.lead = lead;
    if (B.flags.plan === 'charge') { B.flags.lured = true; for (const e of B.units) if (e.side === 'enemy') { e.lured = true; E.recalc(e); } }
    return B;
  };
  E.tile = (B, x, y) => (x < 0 || y < 0 || x >= B.map.w || y >= B.map.h) ? 'L' : (B.tiles && B.tiles[x + ',' + y]) || B.map.grid[y][x];
  E.unitAt = (B, x, y) => B.units.find(u => u.alive && u.x === x && u.y === y);
  E.inHold = (B, x, y) => { const n = B.map.hold; return n && x >= n.x0 && x <= n.x1 && y >= n.y0 && y <= n.y1; };
  E.shipCount = B => B.units.filter(u => u.alive && u.side === 'enemy' && u.family !== 'jp_land').length;
  /* 증원: 정해진 턴의 아군 차례가 시작될 때 나타남 */
  E.spawnReinforce = function (B) {
    const out = [];
    for (const s of B.map.units) if (s.spawnTurn === B.turn && !B.units.some(u => u.uid === (s.uid || s.id))) {
      const fresh = () => { let lv = D.officers[s.id].lv + (B.map.defaultLvBonus || 0); if (B.map.scaleFresh && B.lead) lv = Math.max(lv, B.lead - B.map.scaleFresh); return { lv }; };
      const sp = s.side === 'player' ? { ...s, carry: B.carry[s.id] || fresh() } : s;
      const u = E.makeUnit(sp, B.diff);
      if (u.side === 'enemy') {
        if (B.map.enemyBoost) u.mult *= (B.map.enemyBoost[B.diff] || 1);
        if (B.map.autoLevel) { const ps = B.units.filter(x => x.side === 'player' && x.alive); const avg = Math.round(ps.reduce((a, x) => a + x.lv, 0) / Math.max(1, ps.length)); u.lv = Math.max(1, avg + ({ grunt: -2, officer: 2, boss: 4 }[u.role] ?? 0) + (E.DIFF[B.diff].lv || 0)); }
        if (B.flags.lured && B.map.lureTrigger) u.lured = true;
        E.recalc(u, true);
      }
      u.scene = s.scene;
      let best = null;
      for (let r = 0; r < 6 && !best; r++) for (let dx = -r; dx <= r && !best; dx++) for (let dy = -r; dy <= r; dy++) {
        const x = s.x + dx, y = s.y + dy; if (Math.abs(dx) + Math.abs(dy) !== r) continue;
        if (x >= 0 && y >= 0 && x < B.map.w && y < B.map.h && E.moveCost(B, u, x, y) < 99 && !E.unitAt(B, x, y)) { best = { x, y }; break; }
      }
      if (!best) continue;
      u.x = best.x; u.y = best.y; B.units.push(u); out.push(u);
    }
    return out;
  };
  E.inNarrow = (B, x, y) => { const n = B.map.narrow; return n && x >= n.x0 && x <= n.x1 && y >= n.y0 && y <= n.y1; };
  E.dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  E.foes = (a, b) => (a.side === 'enemy') !== (b.side === 'enemy');
  E.moveCost = (B, u, x, y) => D.terrain[E.tile(B, x, y)].cost[u.size] ?? 99;
  /* 지형 능력 보정(%) — 병과 계열별 */
  E.terrainPct = (B, u, x, y) => (D.terrainFit[u.family] || {})[E.tile(B, x, y)] ?? 100;

  /* 이동 가능 칸 (다익스트라, 적 유닛은 통과 불가, 적과 맞닿으면 멈춤) */
  E.reachable = function (B, u) {
    const best = new Map(); const key = (x, y) => x + ',' + y;
    const q = [{ x: u.x, y: u.y, c: 0 }]; best.set(key(u.x, u.y), 0);
    while (q.length) {
      q.sort((a, b) => a.c - b.c); const cur = q.shift();
      for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const nx = cur.x + dx, ny = cur.y + dy;
        const cost = E.moveCost(B, u, nx, ny); if (cost >= 99) continue;
        const o = E.unitAt(B, nx, ny); if (o && E.foes(o, u)) continue;
        let nc = cur.c + cost;
        if (nc > u.move) continue;
        if (B.units.some(e => e.alive && E.foes(e, u) && E.dist(e, { x: nx, y: ny }) === 1)) nc = Math.max(nc, u.move);
        const k = key(nx, ny);
        if (!best.has(k) || best.get(k) > nc) { best.set(k, nc); q.push({ x: nx, y: ny, c: nc }); }
      }
    }
    const out = [];
    for (const [k] of best) { const [x, y] = k.split(',').map(Number); const o = E.unitAt(B, x, y); if (!o || o === u) out.push({ x, y }); }
    return out;
  };
  /* 적 AI가 실제로 갈 수 있는 칸(포구 농성이면 포구 안만) */
  E.reachableAI = (B, u) => E.reachable(B, u).filter(c => !(B.map.hold && u.side === 'enemy') || E.inHold(B, c.x, c.y) || (c.x === u.x && c.y === u.y));
  E.inRange = (u, from, t) => { const d = Math.abs(from.x - t.x) + Math.abs(from.y - t.y); return d >= u.range[0] && d <= u.range[1]; };
  E.attackCells = function (u, from) {
    const out = [];
    for (let dx = -u.range[1]; dx <= u.range[1]; dx++) for (let dy = -u.range[1]; dy <= u.range[1]; dy++) {
      const d = Math.abs(dx) + Math.abs(dy); if (d >= u.range[0] && d <= u.range[1]) out.push({ x: from.x + dx, y: from.y + dy });
    }
    return out;
  };

  /* ── 조조전식 확률 함수 ── */
  E.hitCurve = x => x >= 2 ? 100 : x >= 1 ? 10 * x + 80 : x >= 0.5 ? 60 * x + 30 : x >= 1 / 3 ? 90 * x : 30;
  E.burstCurve = x => x >= 3 ? 100 : x >= 2 ? 80 * x - 140 : x >= 1 ? 18 * x - 16 : 1;

  /* ── 피해 계산 ── */
  E.atkTypeOf = function (a, from, t) {
    const c = D.classes[a.cls];
    if (c.atkType === 'jp') return E.dist(from, t) === 1 ? 'board' : 'gun';
    return c.atkType;
  };
  E.buffMult = (u, kind) => u.buffs.filter(b => b.kind === kind).reduce((m, b) => m * b.mult, 1);
  E.isConfused = u => u.buffs.some(b => b.kind === 'confuse');
  E.forecast = function (B, a, t, from, isCounter) {
    from = from || a;
    const type = E.atkTypeOf(a, from, t);
    const aff = (D.affinity[type] || {})[t.family] ?? 1;
    const notes = [];
    const pa = E.terrainPct(B, a, from.x, from.y), pd = E.terrainPct(B, t, t.x, t.y);
    const tm = E.traitMods(B, a, from, t, type, isCounter), atk = a.atk * pa / 100 * E.buffMult(a, 'atk') * tm.atk, def = t.def * pd / 100 * tm.def;
    let m = aff;
    if (aff > 1.05) notes.push('상성 유리 ×' + aff.toFixed(2)); else if (aff < 0.95) notes.push('상성 불리 ×' + aff.toFixed(2));
    if (pa !== 100) notes.push(`공격 지형 ${pa}%`);
    if (pd !== 100) notes.push(`방어 지형 ${pd}%`);
    if (E.buffMult(a, 'atk') > 1) notes.push('학익진 공격 +20%');
    if (type === 'cannon' && E.inNarrow(B, from.x, from.y)) { m *= 0.75; notes.push('좁은 물길 −25%'); }
    if ((type === 'cannon' || type === 'arrow') && a.side !== 'enemy') {
      const around = B.units.filter(u => u.alive && u.side !== 'enemy' && E.dist(u, t) <= 3 && u !== a).length + 1;
      if (around >= 3 && !tm.noRing) { m *= 1.25; notes.push('포위 사격 +25%'); }
    }
    if (!isCounter && a.side !== 'enemy' && B.map.hold && B.flags.rotate && E.inHold(B, t.x, t.y)) {
      const hb = (B.turnHits || {})[t.uid] || [];
      if (hb.some(id => id !== a.uid)) { m *= 1.15; notes.push('교대 사격 +15%'); }
    }
    const cur = E.currentNow(B);
    if (cur && E.inCurrent(B, from.x, from.y) && cur.favor) {
      if ((cur.favor === 'enemy') === (a.side === 'enemy')) { m *= cur.bonus || 1.15; notes.push(`물살 +${Math.round(((cur.bonus || 1.15) - 1) * 100)}%`); }
    }
    const pm = B.map.planMods && B.map.planMods[B.flags.plan];
    if (pm && a.side === 'player' && ((pm.vsAnchored && t.anchored) || (pm.vsLand && t.family === 'jp_land'))) { m *= (pm.vsAnchored && t.anchored) ? pm.vsAnchored : pm.vsLand; notes.push(pm.label); }
    m *= tm.dmg; notes.push(...tm.notes);
    if (isCounter) { m *= 0.8; notes.push('반격 80%'); }
    const base = Math.max(1, (atk - def) / 2 + a.lv + 25);
    const dmg = Math.max(1, Math.round(base * m * HP_SCALE));
    let hit = Math.round(E.hitCurve(a.agi / Math.max(1, t.agi)) * E.buffMult(a, 'hit')) + tm.hit;
    if (E.buffMult(a, 'hit') < 1) notes.push('연기: 명중 −20%');
    if (E.isConfused(t)) { hit = 100; notes.push('혼란: 명중 100%'); }
    hit = Math.max(1, Math.min(100, hit));
    const crit = Math.max(1, Math.min(100, Math.round(E.burstCurve(a.mor / Math.max(1, t.mor)))));
    const dbl = isCounter ? 0 : Math.max(1, Math.min(100, Math.round(E.burstCurve(a.agi / Math.max(1, t.agi)))));
    return { type, dmg, hit, crit, dbl, notes };
  };

  /* 한 번 치기 */
  E.strike = function (B, a, t, from, isCounter) {
    const f = E.forecast(B, a, t, from, isCounter);
    const r = { attacker: a.uid, target: t.uid, type: f.type, hit: false, crit: false, dmg: 0, aHp: a.hp, tBefore: t.hp, tAfter: t.hp };
    if (!E.chance(f.hit)) return r;
    r.hit = true;
    let d = f.dmg + (Math.floor(E.rand() * 7) - 2) * HP_SCALE;   // 조조전: 이론값 −2 ~ +4
    if (E.chance(f.crit)) { r.crit = true; d *= 1.5; }
    r.dmg = Math.min(t.hp, Math.max(1, Math.round(d)));
    t.hp -= r.dmg;
    if (f.notes.includes('포위 사격 +25%')) r.wing = true;
    if (t.hp <= 0) { t.hp = 0; t.alive = false; r.kill = true; }
    r.tAfter = t.hp;
    return r;
  };

  /* 공격 한 번(반격·쌍격 포함) → 연출용 결과 배열 */
  E.attack = function (B, a, t) {
    const res = [];
    E.markHit(B, a, t);
    res.push(E.strike(B, a, t));
    if (t.alive && !E.isConfused(t) && E.inRange(t, t, a)) { const c = E.strike(B, t, a, t, true); c.counter = true; res.push(c); }
    if (a.alive && t.alive && E.chance(E.forecast(B, a, t).dbl)) { const d2 = E.strike(B, a, t); d2.double = true; res.push(d2); }
    const extra = [];
    E.gainExp(B, a, t, res.filter(x => x.attacker === a.uid), extra);
    if (t.alive) E.gainExp(B, t, a, res.filter(x => x.attacker === t.uid), extra);
    E.equipExp(a, t, res, extra); E.equipExp(t, a, res, extra);
    return res.concat(extra);
  };

  E.markHit = function (B, a, t) {
    if (a.side === 'enemy') return; B.turnHits = B.turnHits || {};
    const l = B.turnHits[t.uid] = B.turnHits[t.uid] || []; if (!l.includes(a.uid)) l.push(a.uid);
  };
  /* 경험치 (조조전식) */
  E.physExp = function (u, foe, kill, B) {
    const d = foe.lv - u.lv;
    let e = d >= 0 ? 8 + d * 2 : Math.max(1, 8 + d);
    if (kill) { e *= 4; if (foe.boss) e *= 2; }
    return e;
  };
  E.stratExp = function (u, foe, kill) {
    const d = foe.lv - u.lv;
    let e = d > 0 ? 10 + d * 4 : Math.max(1, 10 - Math.floor(-d / 2));
    if (kill) { e *= 4; if (foe.boss) e *= 2; }
    return e;
  };
  E.gainExp = function (B, u, foe, strikes, out) {
    if (u.side !== 'player' || !u.alive || !strikes.length) return;
    // 한 번의 공격(쌍격 포함)에서 가장 큰 값 하나 (조조전: 여러 대상이면 최대값)
    const e = Math.max(...strikes.map(s => E.physExp(u, foe, s.kill, B)));
    E.addExp(u, e, out);
  };
  E.addExp = function (u, e, out) {
    if (u.side !== 'player') return;
    u.exp += e; const ev = { exp: { uid: u.uid, gain: e } };
    const before = { atk: u.atk, def: u.def, spi: u.spi, agi: u.agi, mor: u.mor, mhp: u.mhp };
    while (u.exp >= 100 && u.lv < 50) {
      u.exp -= 100; u.lv++;
      const mh0 = u.mhp; E.recalc(u); u.hp = Math.min(u.mhp, u.hp + (u.mhp - mh0)); u.mp = Math.min(u.mmp, u.mp + 2);
      ev.levelUp = { uid: u.uid, lv: u.lv, before, after: { atk: u.atk, def: u.def, spi: u.spi, agi: u.agi, mor: u.mor, mhp: u.mhp },
        grades: KEYS.map(k => E.gradeOf(u, k).g).join('') };
    }
    out && out.push(ev);
  };

  /* 장비 경험치 (조조전식) */
  E.equipExp = function (u, foe, res, out) {
    if (u.side !== 'player' || !u.alive) return;
    let w = 0, ar = 0;
    for (const r of res) {
      if (r.attacker === u.uid) w += !r.hit ? 1 : foe.lv >= u.lv ? 3 : 2;
      if (r.target === u.uid) ar += !r.hit ? 1 : foe.lv >= u.lv ? 4 : 3;
    }
    for (const [slot, gain] of [['weapon', w], ['armor', ar]]) {
      const eq = u[slot]; if (!eq || !gain) continue;
      const max = D.items[eq.name]?.treasure ? 9 : 3;
      if (eq.lv >= max) continue;
      eq.exp += gain;
      if (eq.exp >= 100) { eq.exp -= 100; eq.lv++; E.recalc(u); out.push({ equipUp: { uid: u.uid, slot, name: eq.name, lv: eq.lv } }); }
    }
  };

  /* ── 책략 ── */
  E.stratTargets = function (B, u, name) {
    const s = D.strategies[name];
    if (u.mp < s.mp) return [];
    if (s.target === 'self') return [u];
    return B.units.filter(t => t.alive && E.dist(u, t) <= s.range && (s.target === 'enemy' ? E.foes(u, t) : !E.foes(u, t)) && !(s.kind === 'confuse' && t.boss) && !(s.kind === 'heal' && t.hp >= t.mhp));
  };
  E.stratHit = function (u, t, alpha) {
    if (E.isConfused(t)) return 100;
    return Math.round(Math.min(100, alpha * E.hitCurve((u.spi + u.mor) / Math.max(1, t.spi + t.mor))));
  };
  E.castStrategy = function (B, u, name, t) {
    const s = D.strategies[name]; u.mp -= s.mp; const res = { name, caster: u.uid, effects: [] };
    if (s.kind === 'damage') {
      E.markHit(B, u, t);
      if (E.chance(E.stratHit(u, t, s.alpha || 1))) {
        const famMul = (s.vs || {})[t.family] ?? 1;
        let dmg = Math.round(((u.spi - t.spi) / 3 + u.lv + 25) * (s.power || 0.7) * famMul * HP_SCALE + (Math.floor(E.rand() * 7) - 2) * HP_SCALE);
        dmg = Math.max(1, Math.min(dmg, t.hp)); t.hp -= dmg; if (t.hp <= 0) { t.hp = 0; t.alive = false; }
        res.effects.push({ uid: t.uid, dmg, kill: !t.alive });
        E.addExp(u, E.stratExp(u, t, !t.alive), res.effects);
      } else { res.effects.push({ uid: t.uid, miss: true }); E.addExp(u, E.stratExp(u, t, false), res.effects); }
    } else if (s.kind === 'heal') {
      const h = Math.min(t.mhp - t.hp, Math.round((40 + u.spi / 2) * HP_SCALE));
      t.hp += h; res.effects.push({ uid: t.uid, heal: h }); E.addExp(u, 10, res.effects);
    } else if (s.kind === 'formation') {
      for (const a of B.units) if (a.alive && a.side !== 'enemy' && E.dist(a, u) <= 4) {
        a.buffs = a.buffs.filter(b => b.kind !== 'atk'); a.buffs.push({ kind: 'atk', mult: 1.2, turns: a.side === u.side ? 2 : 3 }); res.effects.push({ uid: a.uid, buff: '공격 +20%' });
      }
      B.flags.hakik = true; E.addExp(u, 15, res.effects);
    } else if (s.kind === 'confuse') {
      if (!t.boss && E.chance(E.stratHit(u, t, s.alpha || 0.8))) { t.buffs = t.buffs.filter(b => b.kind !== 'confuse'); t.buffs.push({ kind: 'confuse', turns: 2 }); res.effects.push({ uid: t.uid, status: '혼란' }); }
      else res.effects.push({ uid: t.uid, miss: true });
      E.addExp(u, E.stratExp(u, t, false), res.effects);
    } else if (s.kind === 'smoke') {
      for (const e of B.units) if (e.alive && E.foes(u, e) && E.dist(e, t) <= 1) { e.buffs = e.buffs.filter(b => !(b.kind === 'hit' && b.mult === 0.8)); e.buffs.push({ kind: 'hit', mult: 0.8, turns: 3 }); res.effects.push({ uid: e.uid, status: '명중 −20%' }); }
      E.addExp(u, E.stratExp(u, t, false), res.effects);
    }
    return res;
  };

  /* ── 보물 ── */
  E.checkTreasure = function (B, u) {
    const t = B.treasures.find(t => !t.found && t.x === u.x && t.y === u.y);
    if (!t || u.side !== 'player') return null;
    t.found = true; u.items[t.item] = (u.items[t.item] || 0) + 1; return t.item;
  };
  E.useItem = function (B, u, name, t) {
    const it = D.items[name]; t = t || u;
    if (it.kind === 'weapon') {
      if (!it.families.includes(t.family)) return null;
      t.weapon = { name, lv: 1, exp: 0 }; E.recalc(t);
    } else { if (it.heal) t.hp = Math.min(t.mhp, t.hp + it.heal); if (it.mp) t.mp = Math.min(t.mmp, t.mp + it.mp); }
    u.items[name]--; if (!u.items[name]) delete u.items[name];
    return true;
  };

  /* ── 턴 진행 ── */
  E.startPhase = function (B, side) {
    B.phase = side; const ev = [];
    if (side === 'player') B.turnHits = {};
    for (const u of B.units) if (u.side === side && u.alive) {
      u.acted = false;
      // 회복 지형 (조조전: 마을 15% 등)
      const rec = D.terrain[E.tile(B, u.x, u.y)].recover || 0;
      if (rec && u.hp < u.mhp) { const h = Math.min(u.mhp - u.hp, Math.floor(u.mhp * rec / 100)); u.hp += h; ev.push({ uid: u.uid, heal: h }); }
      // 상태이상: 혼란은 이번 차례 행동 불가
      if (E.isConfused(u)) u.acted = true;
      if (u.hesitate && B.turn < u.hesitate && !B.flags.resolve) u.acted = true;
      { const T = tr(u).turn; if (T) for (const p of B.units) if (p.alive && p !== u && !p.escaped && (p.side === 'enemy') === (u.side === 'enemy') && Math.abs(p.x - u.x) + Math.abs(p.y - u.y) === 1) { if (T.mp) p.mp = Math.min(p.mmp, p.mp + T.mp); if (T.hp && p.hp < p.mhp) { const h = Math.min(p.mhp - p.hp, Math.round(p.mhp * T.hp / 100)); p.hp += h; ev.push({ uid: p.uid, heal: h }); } } }
      u.buffs = u.buffs.map(b => ({ ...b, turns: b.turns - 1 })).filter(b => b.turns > 0);
    }
    return ev;
  };
  E.outcome = function (B) {
    const leaders = [].concat(B.map.leader || 'yi_sunsin');
    for (const id of leaders) { const L = B.units.find(u => u.id === id); if (L && !L.alive && !L.escaped) return 'lose'; }
    if (B.map.tutorial) return B.units.some(u => u.alive && u.side === 'enemy') ? null : 'win';
    if (B.map.escape) {
      const need = B.units.find(u => u.id === B.map.escape.need);
      if (need && need.escaped) return 'win';
      if (!need || !need.alive) return 'lose';
      if (B.turn > B.map.turnLimit) return 'lose';
      return null;
    }
    if (!B.units.some(u => u.alive && u.side === 'player')) return 'lose';
    if (B.map.hold_turns) {   // 정해진 턴까지 버티는 싸움(행주산성)
      const b = B.map.base; if (b && B.units.some(u => u.alive && u.side === 'enemy' && u.x === b.x && u.y === b.y)) return 'lose';
      if (B.turn > B.map.hold_turns) return 'win';
      const more = B.map.units.some(s => s.side === 'enemy' && s.spawnTurn && !B.units.some(u => u.uid === (s.uid || s.id)));
      return !more && !B.units.some(u => u.alive && u.side === 'enemy') ? 'win' : null;
    }
    const bosses = B.units.filter(u => u.boss);
    if ((bosses.length && bosses.every(b => !b.alive)) || !B.units.some(u => u.alive && u.side === 'enemy')) return 'win';
    if (B.map.winCount != null && E.shipCount(B) <= B.map.winCount) return 'win';
    if (B.turn > B.map.turnLimit) return 'lose';
    return null;
  };

  /* ── 적 AI (행동 점수) ── */
  E.lureCheck = function (B) {
    if (B.flags.lured || !B.map.lureTrigger) return null;
    const L = B.map.lureTrigger;
    const near = B.units.some(p => p.alive && p.side === 'player' && B.units.some(e => e.alive && e.side === 'enemy' && E.dist(p, e) <= L.dist));
    const wake = () => { B.flags.lured = true; for (const e of B.units) if (e.side === 'enemy') { e.lured = true; E.recalc(e); } };
    if (near) { wake(); return 'lured'; }
    if (B.turn >= L.autoTurn) { wake(); return 'lureAuto'; }
    return null;
  };
  /* 길 거리: 적(목표)에서 거꾸로 잰 실제 뱃길 거리. 섬·암초를 사이에 두고 헛도는 일을 막음 */
  E.pathField = function (B, u, goals) {
    const W = B.map.w, H = B.map.h, f = new Array(W * H).fill(99), q = [];
    for (const t of goals) { f[t.y * W + t.x] = 0; q.push([t.x, t.y]); }
    while (q.length) {
      const [x, y] = q.shift(), d = f[y * W + x];
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const c = E.moveCost(B, u, nx, ny); if (c >= 99) continue;
        if (f[ny * W + nx] > d + c) { f[ny * W + nx] = d + c; q.push([nx, ny]); }
      }
    }
    return f;
  };
  /* AI 솜씨: 쉬움 0(눈앞의 적만) · 보통 1(길 찾기·마무리) · 어려움 2(집중 공격·대장 호위·후퇴) */
  E.aiSkill = (B, u) => u.side !== 'enemy' ? 2 : ({ easy: 0, normal: 1, hard: 2 }[B.diff] ?? 1);
  E.planAI = function (B, u, skill) {
    const sk = skill ?? E.aiSkill(B, u);
    const wake = u.side === 'player' || B.flags.lured;
    const here = c => c.x === u.x && c.y === u.y;
    const cells = (wake && !u.anchored ? E.reachable(B, u) : [{ x: u.x, y: u.y }]).filter(c => u.side !== 'ally' || !E.inNarrow(B, c.x, c.y) || here(c))
      .filter(c => !(B.map.hold && u.side === 'enemy') || E.inHold(B, c.x, c.y) || here(c));
    const foes = B.units.filter(t => t.alive && E.foes(u, t)), pals = B.units.filter(p => p.alive && p !== u && p.side === u.side && !p.dummy);
    let best = { score: -1e9, cell: { x: u.x, y: u.y }, target: null };
    if (!foes.length) return best;
    const field = sk && E.moveCost(B, u, u.x, u.y) < 99 ? E.pathField(B, u, u.side === 'enemy' && B.map.base ? [...foes, B.map.base] : foes) : null;
    const base = u.side === 'enemy' && B.map.base;
    // 집중 공격: 아직 안 움직인 동료가 이번 차례에 함께 칠 수 있는 적일수록 먼저 노림
    const help = new Map();
    if (sk >= 2) for (const t of foes) help.set(t.uid, pals.filter(p => !p.acted && E.dist(p, t) <= p.move + p.range[1]).length);
    const hurt = u.hp < u.mhp * 0.35;
    for (const c of cells) {
      const nd = field ? Math.min(field[c.y * B.map.w + c.x], 40) : Math.min(...foes.map(t => E.dist(c, t)));
      let pos = (E.terrainPct(B, u, c.x, c.y) - 100) / 5;
      if (E.inNarrow(B, c.x, c.y) && u.side !== 'enemy') pos -= 6;
      const rec = D.terrain[E.tile(B, c.x, c.y)].recover;
      if (sk >= 2) {
        const danger = foes.filter(t => !t.dummy && E.dist(t, c) <= t.move + t.range[1]).length;
        if (hurt && !B.map.bossBold) pos -= danger * 5; else if (u.boss && !B.map.bossBold) pos -= danger;
        if (hurt && rec) pos += 14;
      }
      let wait = -nd * 3 + pos - (u.boss && u.hp < u.mhp * 0.5 ? -nd * 6 : 0);
      if (sk >= 2 && hurt && !u.boss && u.role !== 'grunt') wait += nd * 4;
      if (B.map.hold && u.side === 'enemy' && u.hp < u.mhp * 0.55 && rec) wait += 30;   // 포구 농성: 다치면 포구로
      if (base && c.x === base.x && c.y === base.y) wait += 500;   // 본진 깃발을 차지하면 이김
      if (wait > best.score) best = { score: wait, cell: c, target: null };
      for (const t of foes) {
        if (!E.inRange(u, c, t)) continue;
        const f = E.forecast(B, u, t, c), exp = f.dmg * f.hit / 100 * (1 + f.dbl / 100);
        let s = 40 + Math.min(1.2, exp / t.hp) * 100 + (sk ? pos : 0);
        if (f.dmg >= t.hp) s += 60 * f.hit / 100;
        if (sk && t.id === (B.map.guard || 'yi_sunsin')) s += sk === 2 ? 15 : 8;
        if (sk >= 2) s += Math.min(4, help.get(t.uid)) * 3 + (1 - t.hp / t.mhp) * 12;
        if (sk >= 2 && t.boss) s += 18;   // 대장을 쓰러뜨리면 이기는 싸움이 많음
        if (f.type === 'board') s += 8;
        if (E.inRange(t, t, c) && f.dmg < t.hp) s -= (E.forecast(B, t, { ...u, x: c.x, y: c.y }, t, true).dmg / u.hp) * 40;
        if (!sk) s += E.rand() * 40;
        if (s > best.score) best = { score: s, cell: c, target: t };
      }
    }
    return best;
  };

  /* ── 물살(명량 등): map.current = { x0,y0,x1,y1, phases:[{until, dx, dy, favor, bonus, label}] } ── */
  E.currentNow = B => { const c = B.map.current; if (!c) return null; return c.phases.find(p => B.turn <= p.until) || c.phases[c.phases.length - 1]; };
  E.inCurrent = (B, x, y) => { const c = B.map.current; return !!c && x >= c.x0 && x <= c.x1 && y >= c.y0 && y <= c.y1; };
  E.drift = function (B) {
    const cur = E.currentNow(B); const out = [];
    if (!cur || (!cur.dx && !cur.dy)) return out;
    const list = B.units.filter(u => u.alive && u.family !== 'jp_land' && !u.anchored && E.inCurrent(B, u.x, u.y));
    list.sort((a, b) => (b.x - a.x) * cur.dx + (b.y - a.y) * cur.dy);
    for (const u of list) {
      if (cur.only && cur.only !== u.side) continue;
      const nx = u.x + cur.dx, ny = u.y + cur.dy;
      if (E.moveCost(B, u, nx, ny) >= 99 || E.unitAt(B, nx, ny)) continue;
      out.push({ uid: u.uid, from: { x: u.x, y: u.y }, to: { x: nx, y: ny } }); u.x = nx; u.y = ny;
    }
    return out;
  };
  /* 탈출 칸(칠천량): 아군이 이 칸에서 행동을 마치면 싸움터를 빠져나감 */
  E.isExit = (B, x, y) => !!(B.map.exits || []).find(c => c.x === x && c.y === y);
  E.afterAct = function (B, u) {
    if (u.side === 'player' && u.alive && !u.noEscape && B.map.exits && E.isExit(B, u.x, u.y)) { u.alive = false; u.escaped = true; return { escaped: u }; }
    return null;
  };
  /* 아군 차례가 시작될 때(턴 2부터): 물살 → 증원 → 정해진 사건 */
  E.turnStart = function (B, opts) {
    const r = { drift: E.drift(B), spawned: E.spawnReinforce(B), events: E.dueEvents(B, opts && opts.defer) };
    return r;
  };
  /* 지금 일어날 사건: 정해진 턴이 되었거나(turn), 대장 병력이 60% 이하(bossHalf) — 둘 중 먼저 오는 때 */
  E.dueEvents = function (B, defer, onlyBoss) {
    const out = [];
    for (const ev of B.map.events || []) {
      if (B.flags['ev_' + ev.id]) continue;
      const turnHit = ev.turn != null && B.turn >= ev.turn;
      let ok = turnHit;
      if (ev.when === 'bossHalf' && B.units.some(b => b.boss && b.hp <= b.mhp * 0.6)) ok = true;
      if (onlyBoss && ev.when !== 'bossHalf') continue;
      if (!ok) continue;
      B.flags['ev_' + ev.id] = true; if (!defer) E.applyEvent(B, ev); out.push(ev);
    }
    return out;
  };
  /* 이기기 전에 꼭 보여야 하는 사건(노량의 총탄 등)이 아직이면 돌려줌 */
  E.pendingBeforeWin = B => (B.map.events || []).filter(ev => ev.beforeWin && !B.flags['ev_' + ev.id]);
  E.applyEvent = function (B, ev) {
    for (const a of ev.act || []) {
      const [k, id, v] = a; const u = id && B.units.find(x => x.id === id || x.uid === id);
      if (k === 'fall' && u) { u.alive = false; u.hp = 0; u.fallen = true; }
      if (k === 'resolve') { B.flags.resolve = true; for (const x of B.units) if (x.hesitate && x.alive && x.side === 'player') x.acted = false; }
      if (k === 'become' && u) { const o = D.officers[v]; u.name = v === 'yi_wan' ? '이완 (대장선)' : o.name; u.portrait = o.portrait; u.became = v; }
      if (k === 'flag') B.flags[id] = v ?? true;
      if (k === 'tile') B.tiles = { ...(B.tiles || {}), [id]: v };
      if (k === 'supply') for (const x of B.units) if (x.alive && x.side === 'player') { x.hp = Math.min(x.mhp, x.hp + Math.round(x.mhp * v)); x.mp = Math.min(x.mmp, x.mp + Math.round(x.mmp * 0.5)); }
      if (k === 'morale') for (const x of B.units) if (x.alive && x.side === 'player') { x.buffs = x.buffs.filter(b => b.kind !== 'atk'); x.buffs.push({ kind: 'atk', mult: 1.2, turns: 2 }); }
      if (k === 'hurt' && u && u.alive) u.hp = Math.max(1, u.hp - Math.round(u.mhp * v));
    }
  };
  E.bossFlee = function (B) {
    const b = B.map.bossFlee && B.units.find(u => u.boss && u.alive && u.hp < u.mhp * 0.3);
    if (b) { b.alive = false; b.fled = true; return b; }
    return null;
  };

  E.serialize = B => JSON.stringify({ ...B, map: undefined });
  E.deserialize = s => { const B = JSON.parse(s); B.map = D.maps[B.mapId]; return B; };

  G.ENGINE = E;
})(typeof window !== 'undefined' ? window : globalThis);
