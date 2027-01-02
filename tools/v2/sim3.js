// 밸런스 봇: '보통 어린이'(p0: 책략 안 씀, 눈앞의 적), '익숙한 사람'(p2: 책략·집중공격)
global.window = global; const [,, dir, maps, N0, who] = process.argv; const N = +N0 || 40;
for (const f of ['data', 'data2', 'data3', 'data4', 'data5', 'engine']) try { require(dir + '/js/' + f + '.js'); } catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; }
const E = ENGINE, D = DATA;
const LV = { okpo: [0, 0], sacheon: [12, 11], hansan: [13, 12], angolpo: [14, 13], busan: [15, 13], haengju: [0, 0], chilcheon: [16, 14], myeongnyang: [17, 14], noryang: [19, 16] };
function strat(B, u) { // 책략 쓸지
  const have = E.strategiesOf(u), tg = n => E.stratTargets(B, u, n);
  if (have.includes('사기진작')) { const t = tg('사기진작').filter(t => t.hp < t.mhp * 0.5).sort((a, b) => a.hp / a.mhp - b.hp / b.mhp)[0]; if (t) return ['사기진작', t]; }
  if (have.includes('학익진') && u.mp >= 14 && B.units.filter(a => a.alive && a.side === 'player' && E.dist(a, u) <= 4 && B.units.some(e => e.alive && e.side === 'enemy' && E.dist(a, e) <= 5)).length >= 4 && !u.buffs.some(b => b.kind === 'atk')) return ['학익진', u];
  if (have.includes('해무')) { const t = tg('해무').filter(t => t.hp > t.mhp * .5 && !E.isConfused(t)).sort((a, b) => b.atk - a.atk)[0]; if (t) return ['해무', t]; }
  if (have.includes('화공')) { const t = tg('화공').sort((a, b) => a.hp - b.hp)[0]; if (t) return ['화공', t]; }
  return null;
}
const R0 = E.reachable; E.reachable = (B, u) => { const r = R0(B, u); if (B.mapId !== 'haengju' || u.side !== 'player') return r; const q = r.filter(c => c.x > 3 && c.x < 18 && c.y > 5); return q.length ? q : r; };
function run(mapId, diff, seed, sk) {
  E.setSeed(seed); const m = D.maps[mapId], lv = LV[mapId]; let party = null, ids;
  if (m.deploy) { ids = [...m.deploy.required, ...['yi_eokgi', 'yi_eonryang', 'eo_yeongdam', 'jeong_un', 'gwon_jun', ...m.deploy.pool].filter(x => m.deploy.pool.includes(x) && !m.deploy.required.includes(x))]; ids = [...new Set(ids)].slice(0, m.deploy.max); party = ids.map((id, i) => ({ id, side: 'player', x: m.deploy.cells[i].x, y: m.deploy.cells[i].y })); }
  else ids = ['yi_sunsin'];
  const carry = {}; if (lv[0]) { for (const id of ids) carry[id] = { lv: id === 'yi_sunsin' ? lv[0] : lv[1] }; }
  const B = E.newBattle(mapId, diff, { plan: m.planMods ? 'line' : 'lure', party, carry }); E.startPhase(B, 'player'); if (mapId === 'haengju') B.units.find(u => u.id === 'gwon_yul').boss = true;
  const xd = c => Math.min(...m.exits.map(e => E.dist(e, c))); const done = o => ({ o, turn: B.turn, lost: B.units.filter(x => x.side === 'player' && !x.alive && !x.escaped && !x.fallen).length });
  for (let g = 0; g < 40; g++) {
    for (const side of ['player', 'ally', 'enemy']) {
      if (side !== 'player') E.startPhase(B, side);
      const list = B.units.filter(u => u.alive && u.side === side && !u.acted).sort((a, b) => side === 'player' && sk ? (E.strategiesOf(b).includes('학익진') - E.strategiesOf(a).includes('학익진')) || a.range[1] - b.range[1] : a.range[1] - b.range[1]);
      for (const u of list) {
        if (!u.alive || u.acted || u.dummy) continue; let p;
        if (m.escape && side === 'player') { let best = null; for (const c of E.reachable(B, u)) { const s = -xd(c) * 10 - B.units.filter(e => e.alive && e.side === 'enemy' && E.dist(e, c) <= 2).length * 3; if (!best || s > best.s) best = { s, c }; } p = { cell: best.c, target: B.units.find(e => e.alive && e.side === 'enemy' && E.inRange(u, best.c, e)) }; if (xd(best.c) === 0) p.target = null; }
        else p = E.planAI(B, u, side === 'player' ? sk : undefined);
        u.x = p.cell.x; u.y = p.cell.y;
        const st = side === 'player' && sk ? strat(B, u) : null; const kill = p.target && E.forecast(B, u, p.target, p.cell).dmg >= p.target.hp;
        if (st && !kill && (st[0] !== '화공' || !p.target || E.forecast(B, u, p.target, p.cell).hit < 80)) E.castStrategy(B, u, st[0], st[1]); else if (p.target && p.target.alive) E.attack(B, u, p.target);
        u.acted = true; E.afterAct(B, u); E.bossFlee(B); E.lureCheck(B); const o = E.outcome(B); if (o) return done(o);
      }
    }
    B.turn++; let o = E.outcome(B); if (o) return done(o); E.startPhase(B, 'player'); E.turnStart(B); for (const u of B.units) if (u.side === 'player' && u.hesitate && B.turn < u.hesitate && !B.flags.resolve) u.acted = true; o = E.outcome(B); if (o) return done(o);
  }
  return done('timeout');
}
for (const mapId of maps.split(',')) { let row = mapId.padEnd(12);
  for (const sk of who ? [+who] : [0, 2]) for (const diff of ['easy', 'normal', 'hard']) { let w = 0, t = 0, l = 0; for (let i = 0; i < N; i++) { const r = run(mapId, diff, 1000 + i * 7, sk); if (r.o === 'win') { w++; t += r.turn; } l += r.lost; } row += ` | p${sk} ${diff[0]} ${String(Math.round(w / N * 100)).padStart(3)}% ${(t / Math.max(1, w)).toFixed(1)}t -${(l / N).toFixed(1)}`; }
  console.log(row); }
