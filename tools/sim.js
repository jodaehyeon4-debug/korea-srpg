// 자동 대전 시뮬: 아군도 AI(planAI)로 움직여 승패·턴·피해 분포를 본다.  node sim.js <map> <diff> <n> [lvBonus]
const path = require('path'); const G = path.join(__dirname, '../game/js/');
require(G + 'data.js'); require(G + 'engine.js');
const D = globalThis.DATA, E = globalThis.ENGINE;
const [mapId = 'angolpo', diff = 'hard', N = 200, lvb = 2] = process.argv.slice(2);
function roster() { const R = {}; for (const id of ['yi_sunsin','yi_eokgi','eo_yeongdam','jeong_un','gwon_jun','yi_eonryang','song_hurip']) R[id] = { lv: D.officers[id].lv + +lvb, exp: 0, weapon: null, armor: null }; for (const k in R) { delete R[k].weapon; delete R[k].armor; } return R; }
const SMART = process.argv[6] !== 'greedy';
// 사람처럼: 다음 적 차례에 받을 피해를 셈해 치고 빠지기, 다치면 물러나 회복
function threat(B, u, c) {
  let t = 0; const save = { x: u.x, y: u.y }; u.x = c.x; u.y = c.y;
  for (const e of B.units) if (e.alive && e.side === 'enemy') {
    const cells = E.reachable(B, e); if (!cells.some(k => E.inRange(e, k, u))) continue;
    const f = E.forecast(B, e, u, cells.find(k => E.inRange(e, k, u))); t += f.dmg * f.hit / 100;
  }
  u.x = save.x; u.y = save.y; return t;
}
function smartPlan(B, u) {
  const cells = E.reachable(B, u); let best = { score: -1e9, cell: { x: u.x, y: u.y }, target: null };
  const foes = B.units.filter(t => t.alive && t.side === 'enemy');
  const hurtAlly = E.strategiesOf(u).includes('사기진작') && u.mp >= 6 ? B.units.filter(a => a.alive && a.side !== 'enemy' && a.hp < a.mhp * 0.55 && E.dist(a, u) <= 2) : [];
  if (hurtAlly.length) return { cell: { x: u.x, y: u.y }, heal: hurtAlly.sort((a, b) => a.hp / a.mhp - b.hp / b.mhp)[0] };
  for (const c of cells) {
    const th = threat(B, u, c); const hpAfter = u.hp - th;
    const tile = E.tile(B, c.x, c.y); const rec = (D.terrain[tile].recover || 0) * u.mhp / 100;
    const nd = Math.min(...foes.map(t => E.dist(c, t)));
    const base = -th * (hpAfter < u.mhp * 0.3 ? 3 : 1) + rec - nd * 2;
    if (base > best.score) best = { score: base, cell: c, target: null };
    for (const t of foes) {
      if (!E.inRange(u, c, t)) continue;
      const f = E.forecast(B, u, t, c); const back = E.inRange(t, t, c) ? E.forecast(B, t, u, t, true).dmg * 0.9 : 0;
      let s = f.dmg * f.hit / 100 * (t.boss ? 1.4 : 1) + (f.dmg >= t.hp ? 150 : 0) - back + base + nd * 2;
      if (s > best.score) best = { score: s, cell: c, target: t };
    }
  }
  return best;
}
const res = { win: 0, lose: 0, turns: [], sunset: 0, retreat: 0, firstHit: [] };
for (let i = 0; i < N; i++) {
  E.setSeed(1000 + i);
  const B = E.newBattle(mapId, diff, { roster: roster(), sortie: ['yi_sunsin', 'jeong_un', 'gwon_jun', 'yi_eonryang', 'eo_yeongdam'] });
  E.startPhase(B, 'player');
  let o = null;
  while (!o) {
    E.reinforce(B);
    for (const side of ['player', 'ally', 'enemy']) {
      if (side !== 'player') E.startPhase(B, side);
      for (const u of B.units.filter(u => u.alive && u.side === side && !u.acted)) {
        if (!u.alive) continue;
        const p = side === 'player' && SMART ? smartPlan(B, u) : E.planAI(B, u); u.x = p.cell.x; u.y = p.cell.y;
        if (p.heal) { E.castStrategy(B, u, '사기진작', p.heal); u.acted = true; continue; }
        if (p.target && p.target.alive) { const r = E.attack(B, u, p.target); if (side === 'player' && i < 50) { const s = r.find(x => x.attacker === u.uid && x.hit); if (s) res.firstHit.push(s.dmg / p.target.mhp); } }
        u.acted = true; E.lureCheck(B);
        if ((o = E.outcome(B))) break;
      }
      if (o) break;
    }
    if (o) break;
    B.turn++; if ((o = E.outcome(B))) break; E.startPhase(B, 'player');
  }
  res[o]++; res.turns.push(B.turn); if (B.flags.sunset) res.sunset++;
  res.retreat += B.units.filter(u => u.side === 'player' && !u.alive).length;
}
const avg = a => (a.reduce((s, x) => s + x, 0) / a.length).toFixed(2);
console.log(`${mapId} ${diff} N=${N}: 승 ${res.win} 패 ${res.lose} (해질녘 승 ${res.sunset}) 평균 턴 ${avg(res.turns)} 판당 아군 퇴각 ${(res.retreat / N).toFixed(2)} 첫 타 피해비 ${avg(res.firstHit)}`);
