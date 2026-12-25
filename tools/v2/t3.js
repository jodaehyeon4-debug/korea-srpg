const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async () => {
  const br = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const pg = await br.newPage({ viewport: { width: 1280, height: 860 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); pg.on('response', r => { if (r.status() >= 400) errs.push(r.url()); });
  await pg.goto('http://127.0.0.1:8765/index.html'); await pg.waitForTimeout(1200);
  await pg.evaluate(() => localStorage.setItem('isunsin_campaign', JSON.stringify({ cleared: ['hansan', 'angolpo'], treasures: ['쌍룡검', '노획 조총'], quizBonus: { hansan: true, angolpo: true }, quizPaid: true, roster: { yi_sunsin: { lv: 15, exp: 20, weapon: { name: '지자총통', lv: 2, exp: 10 }, armor: { name: '판옥', lv: 2, exp: 0 }, items: { '군량': 1 } }, jeong_un: { lv: 13 }, yi_eokgi: { lv: 13 }, gwon_jun: { lv: 13 } } })));
  const st = () => pg.evaluate(() => ({ dlg: !document.getElementById('dialog').classList.contains('hidden'), md: !document.getElementById('modal').classList.contains('hidden'), card: !document.getElementById('card').classList.contains('hidden'), body: document.getElementById('modalBody').innerText.slice(0, 60), title: document.getElementById('title').classList.contains('on'), btns: [...document.querySelectorAll('#modalBtns button')].map(b => b.innerText), deploy: !document.getElementById('deployBar').classList.contains('hidden'), ph: window.__game.B && window.__game.B.phase, busy: window.__game.ui.busy, battle: document.getElementById('battle').classList.contains('on') }));
  // advance until a battle is idle on player phase (handles story, council, deploy)
  async function toBattle(tag) {
    let shot = false;
    for (let i = 0; i < 600; i++) {
      await pg.waitForTimeout(120); const s = await st();
      if (s.deploy) { await pg.screenshot({ path: `/tmp/t3_${tag}_deploy.png` }); await pg.click('#dpGo'); continue; }
      if (s.card) { await pg.click('#card'); continue; }
      if (s.md) { await pg.click('#modalBtns button'); continue; }
      if (s.dlg) { if (!shot && !s.battle && i > 8) { const n = await pg.evaluate(() => document.querySelectorAll('#stage2 .actor').length); if (n) { await pg.waitForTimeout(1500); await pg.screenshot({ path: `/tmp/t3_${tag}_scene.png` }); shot = true; } } await pg.keyboard.press('Space'); continue; }
      if (s.battle && s.ph === 'player' && !s.busy) return;
    }
    throw new Error('toBattle stuck ' + tag);
  }
  async function pump() { for (let i = 0; i < 400; i++) { await pg.waitForTimeout(120); const s = await st(); if (s.dlg) { await pg.keyboard.press('Space'); continue; } if (s.md) { if (/레벨 업|장비|보물 발견/.test(s.body)) { await pg.click('#modalBtns button'); continue; } return 'modal'; } if (!s.busy && s.ph === 'player') return 'ok'; } return 'stuck'; }
  async function finish(tag) {
    for (let i = 0; i < 300; i++) {
      await pg.waitForTimeout(150); const s = await st();
      if (s.title) return 'title';
      if (s.card) { await pg.click('#card'); continue; }
      if (s.md) {
        if (s.body.includes('승리') || s.body.includes('빠져나왔다')) await pg.screenshot({ path: `/tmp/t3_${tag}_win.png` });
        const q = await pg.$('.quiz-a'); if (q) { await q.click(); await pg.waitForTimeout(100); await pg.click('#modalBtns button'); continue; }
        if (s.btns.some(b => b.includes('시작'))) { await pg.click('#modalBtns button:has-text("시작")'); return 'next'; }
        if (s.body.includes('이순신전 — 1592')) { await pg.screenshot({ path: `/tmp/t3_ending.png` }); }
        await pg.click('#modalBtns button'); continue;
      }
      if (s.dlg) await pg.keyboard.press('Space');
    }
    return 'stuck';
  }
  await pg.click('#btnChapter'); await pg.waitForTimeout(300);
  await pg.evaluate(t => { const c = DATA.chapters.find(c => c.title.includes(t)); document.querySelector('.node[data-ch=' + c.id + ']').click(); }, process.argv[2] || '제3장'); await pg.waitForTimeout(150); await pg.click('#chGo');
  const plan = { okpo: 3, sacheon: 5, hansan: 4, angolpo: 3, busan: 4, haengju: 5, chilcheon: 3, myeongnyang: 6, noryang: 6 }; const only = process.argv[3];
  for (const ch of (only ? only.split(',') : ['busan', 'chilcheon', 'myeongnyang', 'noryang'])) {
    await toBattle(ch);
    console.log(ch, 'battle start', await pg.evaluate(() => __game.B.mapId + ' units ' + __game.B.units.filter(u => u.side === 'player').map(u => u.name + 'Lv' + u.lv).join(',')));
    await pg.screenshot({ path: `/tmp/t3_${ch}_b1.png` });
    while (await pg.evaluate(() => __game.B.turn) < plan[ch]) {
      pg.evaluate(() => __game.endTurn(true)); await pg.waitForTimeout(300); const r = await pump(); if (r !== 'ok') { console.log(ch, 'pump', r, await pg.evaluate(() => __game.B && __game.B.turn)); break; }
    }
    console.log(ch, 'turn', await pg.evaluate(() => __game.B.turn + ' flags ' + JSON.stringify(__game.B.flags) + ' enemies ' + __game.B.units.filter(u => u.side === 'enemy' && u.alive).length));
    await pg.screenshot({ path: `/tmp/t3_${ch}_b2.png` });
    if ((await st()).md) { console.log(ch, 'ended early:', (await st()).body); }
    else await pg.evaluate((ch) => { const B = __game.B; if (ch === 'chilcheon') { const b = B.units.find(u => u.id === 'bae_seol'); b.alive = false; b.escaped = true; B.units.find(u => u.uid === 'cf1').escaped = true; B.units.find(u => u.uid === 'cf1').alive = false; } else for (const u of B.units) if (u.side === 'enemy') { u.alive = false; u.hp = 0; } if (ch === 'haengju') B.turn = 13; __game.checkOutcome(); }, ch);
    const r = await finish(ch); console.log(ch, 'finish', r);
    console.log('camp', await pg.evaluate(() => { const c = JSON.parse(localStorage.getItem('isunsin_campaign')); return JSON.stringify({ cleared: c.cleared, fallen: c.fallen, tr: c.treasures, yi: c.roster.yi_sunsin && c.roster.yi_sunsin.lv, items: c.roster.yi_sunsin && c.roster.yi_sunsin.items, roster: Object.keys(c.roster) }); }));
    if (r === 'title') break;
  }
  console.log('ERRORS', errs);
  await br.close();
})();
