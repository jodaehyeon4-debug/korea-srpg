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

  E.DIFF = { easy: { enemy: 0.9, lv: -1, label: '쉬움' }, normal: { enemy: 1.0, lv: 1, label: '보통' }, hard: { enemy: 1.1, lv: 4, label: '어려움' } };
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
  /* saved: 지난 장에서 이어받은 장수 상태 {lv, exp, weapon, armor, acc, items} (캠페인) */
  E.makeUnit = function (spec, diff, saved) {
    const o = D.officers[spec.id];
    const eq = E.defaultEquip(o.cls);
    const sv = saved || {};
    const u = {
      uid: spec.uid || spec.id, id: spec.id, name: o.name, cls: o.cls, side: spec.side, role: spec.role || o.role || 'officer',
      lv: sv.lv || spec.lv || o.lv, exp: sv.exp || 0, st: o.st.slice(), portrait: o.portrait, boss: !!o.boss,
      x: spec.x, y: spec.y, acted: false, alive: true, buffs: [],
      weapon: sv.weapon ? { ...sv.weapon } : eq.weapon, armor: sv.armor ? { ...sv.armor } : eq.armor, acc: sv.acc || null,
      extraStrat: o.strat || [], items: sv.items ? { ...sv.items } : spec.side === 'player' ? { '군량': 1 } : {},
      anchored: !!spec.anchored, leash: spec.leash || null,
    };
    u.mult = spec.side === 'enemy' ? E.DIFF[diff || 'normal'].enemy : 1;
    E.recalc(u, true);
    return u;
  };
  /* 장 끝: 아군 장수 상태를 캠페인 명부로 (조조전: 퇴각해도 다음 장에 다시 나옴, 병력은 가득) */
  E.exportRoster = function (B, prev) {
    const R = JSON.parse(JSON.stringify(prev || {}));
    for (const u of B.units) if (u.side === 'player') {
      R[u.id] = { lv: u.lv, exp: u.exp, weapon: { ...u.weapon }, armor: { ...u.armor }, acc: u.acc || null };
    }
    return R;
  };
  E.recalc = function (u, fill) {
    const c = D.classes[u.cls];
    const m = u.mult || 1;
    const val = k => {
      const base = statFor(u, k) * 0.6 * c.mod[k];
      return Math.round((base + (u.lv - 1) * GV[E.gradeOf(u, k).g]) * m);
    };
    const ab = (u.acc && D.items[u.acc]?.bonus) || {};   // 보조 장비(보물): 능력 + 고정값
    u.atk = val('atk') + E.equipBonus(u.weapon) + (ab.atk || 0);
    u.def = val('def') + E.equipBonus(u.armor) + (ab.def || 0);
    u.spi = val('spi') + (ab.spi || 0); u.agi = val('agi') + (ab.agi || 0); u.mor = val('mor') + (ab.mor || 0);
    const mhp = Math.round((c.hp[0] + c.hp[1] * u.lv) * HP_SCALE * m);
    const mmp = Math.round(u.st[1] / 3 + u.lv * 1.5);
    if (fill) { u.hp = mhp; u.mp = mmp; }
    u.mhp = mhp; u.mmp = mmp;
    u.move = u.anchored ? 0 : c.move + (u.side === 'enemy' && u.lured ? 1 : 0); u.range = c.range; u.family = c.family; u.size = c.size;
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
  /* opts: { plan, roster(이어받은 장수 상태), sortie(출진 장수 id 목록 — 맵에 deploy가 있을 때) } */
  E.newBattle = function (mapId, diff, opts) {
    opts = opts || {};
    const m = D.maps[mapId], R = opts.roster || {};
    let specs = m.units.slice();
    if (m.deploy && opts.sortie) {   // 출진 선택: 고른 장수를 배치 칸에 차례로
      specs = specs.filter(s => s.side !== 'player');
      opts.sortie.slice(0, m.deploy.length).forEach((id, i) => specs.push({ id, side: 'player', x: m.deploy[i].x, y: m.deploy[i].y }));
    }
    const B = {
      mapId, map: m, diff: diff || 'normal', turn: 1, phase: 'player',
      units: specs.map(s => E.makeUnit(s, diff, s.side === 'player' ? R[s.id] : null)),
      treasures: (m.treasures || []).map(t => ({ ...t, found: false })),
      pending: (m.reinforce || []).map(r => ({ ...r, done: false })),
      roster: R,
      flags: { lured: !m.lureTrigger, narrowWarned: false, hakik: false, bossLow: {}, foughtInNarrow: false, retreated: [], plan: opts.plan || 'lure', awards: [] },
      log: [],
    };
    if (m.autoLevel) E.scaleEnemyLevels(B);
    if (B.flags.plan === 'charge' && m.lureTrigger) { B.flags.lured = true; for (const e of B.units) if (e.side === 'enemy') { e.lured = true; E.recalc(e); } }
    return B;
  };
  /* 증원: 정해진 턴의 아군 차례 시작에 나타남. 자리가 막혀 있으면 가까운 빈 바다 칸 */
  E.reinforce = function (B) {
    const out = [];
    for (const r of B.pending) if (!r.done && B.turn >= r.turn) {
      r.done = true;
      for (const s of r.units) {
        let spot = { x: s.x, y: s.y };
        if (E.unitAt(B, spot.x, spot.y)) {
          let best = null;
          for (let y = 0; y < B.map.h; y++) for (let x = 0; x < B.map.w; x++) {
            if (E.tile(B, x, y) === 'L' || E.unitAt(B, x, y)) continue;
            const d = Math.abs(x - s.x) + Math.abs(y - s.y); if (!best || d < best.d) best = { x, y, d };
          }
          spot = best || spot;
        }
        const u = E.makeUnit({ ...s, x: spot.x, y: spot.y }, B.diff, s.side === 'player' ? B.roster[s.id] : null);
        if (u.side === 'enemy' && B.map.autoLevel) { /* 증원 적도 같은 기준으로 */
          const ps = B.units.filter(p => p.side === 'player'); const avg = Math.round(ps.reduce((a, p) => a + p.lv, 0) / ps.length);
          u.lv = Math.max(1, avg + ({ grunt: -2, officer: 2, boss: 4 }[u.role] ?? 0) + (E.DIFF[B.diff].lv || 0)); E.recalc(u, true);
        }
        B.units.push(u); out.push(u);
      }
      if (r.scene) out.scene = r.scene;
    }
    return out;
  };
  /* 아군 AI가 들어가지 않을 칸: 견내량 같은 좁은 물길, 맵이 정한 지형(포구 안 등) */
  E.allyAvoid = (B, x, y) => E.inNarrow(B, x, y) || (B.map.allyAvoid || []).includes(E.tile(B, x, y));
  E.inLeash = (u, c) => !u.leash || (c.x >= u.leash.x0 && c.x <= u.leash.x1 && c.y >= u.leash.y0 && c.y <= u.leash.y1);
  E.tile = (B, x, y) => (x < 0 || y < 0 || x >= B.map.w || y >= B.map.h) ? 'L' : B.map.grid[y][x];
  E.unitAt = (B, x, y) => B.units.find(u => u.alive && u.x === x && u.y === y);
  E.inNarrow = (B, x, y) => { const n = B.map.narrow; return n && x >= n.x0 && x <= n.x1 && y >= n.y0 && y <= n.y1; };
  E.dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  E.foes = (a, b) => (a.side === 'enemy') !== (b.side === 'enemy');
  E.moveCost = (B, u, x, y) => D.terrain[E.tile(B, x, y)].cost[u.size];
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
    const atk = a.atk * pa / 100 * E.buffMult(a, 'atk'), def = t.def * pd / 100;
    let m = aff;
    if (aff > 1.05) notes.push('상성 유리 ×' + aff.toFixed(2)); else if (aff < 0.95) notes.push('상성 불리 ×' + aff.toFixed(2));
    if (pa !== 100) notes.push(`공격 지형 ${pa}%`);
    if (pd !== 100) notes.push(`방어 지형 ${pd}%`);
    if (E.buffMult(a, 'atk') > 1) notes.push('학익진 공격 +20%');
    if (type === 'cannon' && E.inNarrow(B, from.x, from.y)) { m *= 0.75; notes.push('좁은 물길 −25%'); }
    if ((type === 'cannon' || type === 'arrow') && a.side !== 'enemy') {
      const around = B.units.filter(u => u.alive && u.side !== 'enemy' && E.dist(u, t) <= 3 && u !== a).length + 1;
      if (around >= 3) { m *= 1.25; notes.push('포위 사격 +25%'); }
    }
    if (isCounter) { m *= 0.8; notes.push('반격 80%'); }
    const base = Math.max(1, (atk - def) / 2 + a.lv + 25);
    const dmg = Math.max(1, Math.round(base * m * HP_SCALE));
    let hit = Math.round(E.hitCurve(a.agi / Math.max(1, t.agi)) * E.buffMult(a, 'hit'));
    if (E.isConfused(t)) { hit = 100; notes.push('혼란: 명중 100%'); }
    hit = Math.max(1, Math.min(100, hit));
    const crit = Math.max(1, Math.min(100, Math.round(E.burstCurve(a.mor / Math.max(1, t.mor)))));
    const dbl = isCounter ? 0 : Math.max(1, Math.min(100, Math.round(E.burstCurve(a.agi / Math.max(1, t.agi)))));
    return { type, dmg, hit, crit, dbl, notes };
  };

  /* 한 번 치기 */
  E.strike = function (B, a, t, from, isCounter) {
    const f = E.forecast(B, a, t, from, isCounter);
    const r = { attacker: a.uid, target: t.uid, type: f.type, hit: false, crit: false, dmg: 0 };
    if (!E.chance(f.hit)) return r;
    r.hit = true;
    let d = f.dmg + (Math.floor(E.rand() * 7) - 2) * HP_SCALE;   // 조조전: 이론값 −2 ~ +4
    if (E.chance(f.crit)) { r.crit = true; d *= 1.5; }
    r.dmg = Math.min(t.hp, Math.max(1, Math.round(d)));
    t.hp -= r.dmg;
    if (t.hp <= 0) { t.hp = 0; t.alive = false; r.kill = true; }
    return r;
  };

  /* 공격 한 번(반격·쌍격 포함) → 연출용 결과 배열 */
  E.attack = function (B, a, t) {
    const res = [];
    res.push(E.strike(B, a, t));
    if (t.alive && !E.isConfused(t) && E.inRange(t, t, a)) { const c = E.strike(B, t, a, t, true); c.counter = true; res.push(c); }
    if (a.alive && t.alive && E.chance(E.forecast(B, a, t).dbl)) { const d2 = E.strike(B, a, t); d2.double = true; res.push(d2); }
    const extra = [];
    E.gainExp(B, a, t, res.filter(x => x.attacker === a.uid), extra);
    if (a.alive) E.gainExp(B, t, a, res.filter(x => x.attacker === t.uid), extra);
    E.equipExp(a, t, res, extra); E.equipExp(t, a, res, extra);
    return res.concat(extra);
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
    if (u.side === 'enemy' || !u.alive || !strikes.length) return;
    // 한 번의 공격(쌍격 포함)에서 가장 큰 값 하나 (조조전: 여러 대상이면 최대값)
    const e = Math.max(...strikes.map(s => E.physExp(u, foe, s.kill, B)));
    E.addExp(u, e, out);
  };
  E.addExp = function (u, e, out) {
    if (u.side === 'enemy') return;
    u.exp += e; const ev = { exp: { uid: u.uid, gain: e } };
    while (u.exp >= 100 && u.lv < 50) {
      u.exp -= 100; u.lv++;
      const before = { atk: u.atk, def: u.def, spi: u.spi, agi: u.agi, mor: u.mor, mhp: u.mhp };
      E.recalc(u); u.hp = Math.min(u.mhp, u.hp + (u.mhp - before.mhp)); u.mp = Math.min(u.mmp, u.mp + 2);
      ev.levelUp = { uid: u.uid, lv: u.lv, before, after: { atk: u.atk, def: u.def, spi: u.spi, agi: u.agi, mor: u.mor, mhp: u.mhp },
        grades: KEYS.map(k => E.gradeOf(u, k).g).join('') };
    }
    out && out.push(ev);
  };

  /* 장비 경험치 (조조전식) */
  E.equipExp = function (u, foe, res, out) {
    if (u.side === 'enemy' || !u.alive) return;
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
    return B.units.filter(t => t.alive && E.dist(u, t) <= s.range && (s.target === 'enemy' ? E.foes(u, t) : !E.foes(u, t)));
  };
  E.stratHit = function (u, t, alpha) {
    if (E.isConfused(t)) return 100;
    return Math.round(Math.min(100, alpha * E.hitCurve((u.spi + u.mor) / Math.max(1, t.spi + t.mor))));
  };
  E.castStrategy = function (B, u, name, t) {
    const s = D.strategies[name]; u.mp -= s.mp; const res = { name, caster: u.uid, effects: [] };
    if (s.kind === 'damage') {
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
        a.buffs = a.buffs.filter(b => b.kind !== 'atk'); a.buffs.push({ kind: 'atk', mult: 1.2, turns: 2 }); res.effects.push({ uid: a.uid, buff: '공격 +20%' });
      }
      B.flags.hakik = true; E.addExp(u, 15, res.effects);
    } else if (s.kind === 'confuse') {
      if (!t.boss && E.chance(E.stratHit(u, t, s.alpha || 0.8))) { t.buffs.push({ kind: 'confuse', turns: 2 }); res.effects.push({ uid: t.uid, status: '혼란' }); }
      else res.effects.push({ uid: t.uid, miss: true });
      E.addExp(u, E.stratExp(u, t, false), res.effects);
    } else if (s.kind === 'smoke') {
      for (const e of B.units) if (e.alive && E.foes(u, e) && E.dist(e, t) <= 1) { e.buffs.push({ kind: 'hit', mult: 0.8, turns: 2 }); res.effects.push({ uid: e.uid, status: '명중 −20%' }); }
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
    for (const u of B.units) if (u.side === side && u.alive) {
      u.acted = false;
      // 회복 지형 (조조전: 마을 15% 등)
      const rec = D.terrain[E.tile(B, u.x, u.y)].recover || 0;
      if (rec && u.hp < u.mhp) { const h = Math.min(u.mhp - u.hp, Math.floor(u.mhp * rec / 100)); u.hp += h; ev.push({ uid: u.uid, heal: h }); }
      // 상태이상: 혼란은 이번 차례 행동 불가
      if (E.isConfused(u)) u.acted = true;
      u.buffs = u.buffs.map(b => ({ ...b, turns: b.turns - 1 })).filter(b => b.turns > 0);
    }
    return ev;
  };
  /* 승패: 이순신 퇴각 = 패배 / 대장(여럿이면 모두) 격파 또는 적 전멸 = 승리
     맵에 timeoutWin이 있으면 제한 턴이 끝날 때 적 부대를 그 비율 이상 격파했으면 승리(해 질 녘 남은 적이 달아남) */
  E.killRatio = B => { const es = B.units.filter(u => u.side === 'enemy'); return es.filter(u => !u.alive).length / Math.max(1, es.length); };
  E.outcome = function (B) {
    const yi = B.units.find(u => u.id === 'yi_sunsin');
    if (!yi.alive) return 'lose';
    const bosses = B.units.filter(u => u.boss);
    if ((bosses.length && bosses.every(b => !b.alive)) || !B.units.some(u => u.alive && u.side === 'enemy')) return 'win';
    if (B.turn > B.map.turnLimit) {
      if (B.map.timeoutWin && E.killRatio(B) >= B.map.timeoutWin) { B.flags.sunset = true; return 'win'; }
      return 'lose';
    }
    return null;
  };

  /* ── 적 AI (행동 점수) ── */
  E.lureCheck = function (B) {
    const L = B.map.lureTrigger;
    if (B.flags.lured || !L) return null;
    const near = B.units.some(p => p.alive && p.side === 'player' && B.units.some(e => e.alive && e.side === 'enemy' && E.dist(p, e) <= L.dist));
    const wake = () => { B.flags.lured = true; for (const e of B.units) if (e.side === 'enemy') { e.lured = true; E.recalc(e); } };
    if (near) { wake(); return 'lured'; }
    if (B.turn >= L.autoTurn) { wake(); return 'lureAuto'; }
    return null;
  };
  E.planAI = function (B, u) {
    const wake = u.side === 'player' || B.flags.lured;
    const here = c => c.x === u.x && c.y === u.y;
    const cells = (wake ? E.reachable(B, u) : [{ x: u.x, y: u.y }])
      .filter(c => u.side !== 'ally' || !E.allyAvoid(B, c.x, c.y) || here(c))
      .filter(c => E.inLeash(u, c) || here(c));
    let best = { score: -1e9, cell: { x: u.x, y: u.y }, target: null };
    const foes = B.units.filter(t => t.alive && E.foes(u, t));
    for (const c of cells) {
      const nd = Math.min(...foes.map(t => E.dist(c, t)));
      let waitScore = -nd * 3 - (u.boss && u.hp < u.mhp * 0.5 ? -nd * 6 : 0) + (E.terrainPct(B, u, c.x, c.y) - 100) / 5;
      if (E.allyAvoid(B, c.x, c.y) && u.side !== 'enemy') waitScore -= 6;
      if (waitScore > best.score) best = { score: waitScore, cell: c, target: null };
      for (const t of foes) {
        if (!E.inRange(u, c, t)) continue;
        const f = E.forecast(B, u, t, c);
        let s = 40 + (f.dmg * f.hit / 100) / t.hp * 100;
        if (f.dmg >= t.hp) s += 60;
        if (t.id === 'yi_sunsin') s += 15;
        if (f.type === 'board') s += 8;
        if (E.inRange(t, t, c)) s -= (E.forecast(B, t, u, t, true).dmg / u.hp) * 40;
        if (s > best.score) best = { score: s, cell: c, target: t };
      }
    }
    return best;
  };

  E.serialize = B => JSON.stringify({ ...B, map: undefined });
  E.deserialize = s => { const B = JSON.parse(s); B.map = D.maps[B.mapId]; return B; };

  G.ENGINE = E;
})(typeof window !== 'undefined' ? window : globalThis);
