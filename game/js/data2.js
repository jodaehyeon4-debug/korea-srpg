/* 이순신전 — 제3장~제6장 (부산포 · 칠천량 · 명량 · 노량) + 사이 이야기 + 엔딩
   2026-12-14 추가. 사건은 사료대로, 대사·속마음은 각색. 각 장면 카드에 사료/각색을 표시한다. */
(function (G) {
  const D = G.DATA;

  /* ── 이벤트 맵 위 걷는 인물(스프라이트) 종류 ── */
  const SP = {
    yi_sunsin: 'admiral', yi_eokgi: 'admiral', won_gyun: 'admiral', bae_seol: 'admiral',
    eo_yeongdam: 'officer', jeong_un: 'officer', gwon_jun: 'officer', yi_eonryang: 'officer', song_hurip: 'officer', na_daeyong: 'officer',
    yi_unryong: 'officer', yi_yeongnam: 'officer', an_wi: 'officer', yi_wan: 'officer',
    seonjo: 'king', yu_seongryong: 'minister', jeong_tak: 'minister', mother: 'oldwoman', refugee: 'peasant',
    wakisaka: 'samurai', kuki: 'samurai', kato: 'samurai', kurushima: 'samurai', todo: 'samurai', shimazu: 'samurai', chen_lin: 'ming', deng: 'ming',
  };

  /* ── 새 인물 ── */
  Object.assign(D.officers, {
    bae_seol: { name: '배설', cls: 'suggun', lv: 10, st: [62, 62, 66, 72, 58], portrait: 'p_bae_seol', note: '경상우수사. 칠천량에서 전선 12척을 이끌고 물러나 배를 지켰다. 이 배들이 명량의 밑천이 되었다. 뒤에 병을 이유로 진을 떠났다.' },
    an_wi: { name: '안위', cls: 'suggun', lv: 11, st: [80, 58, 74, 70, 74], portrait: 'p_an_wi', note: '거제현령. 명량에서 처음엔 머뭇거렸으나 이순신의 꾸짖음을 듣고 적진에 뛰어들었다(『난중일기』).' },
    yi_wan: { name: '이완', cls: 'suggun', lv: 12, st: [76, 66, 74, 72, 80], portrait: 'p_yi_wan', note: '이순신의 조카. 노량에서 숨을 거둔 숙부를 대신해 북을 울리며 싸움을 이끌었다고 전한다.' },
    jeong_tak: { name: '정탁', portrait: 'p_jeong_tak', note: '판중추부사. 1597년 옥에 갇힌 이순신을 살려 달라는 글(신구차)을 올렸다.' },
    chen_lin: { name: '진린', cls: 'suggun', lv: 13, st: [78, 70, 80, 66, 72], portrait: 'p_chen_lin', note: '명나라 수군 도독. 1598년 고금도에서 이순신과 연합했다. 처음엔 거만했으나 이순신을 깊이 존경하게 되었다.' },
    deng: { name: '등자룡', cls: 'suggun', lv: 12, st: [80, 60, 72, 66, 70], portrait: null, generic: true, note: '명나라 장수. 일흔이 넘은 나이로 노량에서 싸우다 전사했다.' },
    kurushima: { name: '구루시마 미치후사', cls: 'jp_big', lv: 14, st: [86, 60, 80, 72, 76], portrait: 'p_kurushima', note: '일본 수군 장수. 『난중일기』의 「마다시」로 보는 견해가 많다. 명량에서 전사했다.', boss: true, role: 'boss' },
    todo: { name: '도도 다카토라', cls: 'jp_big', lv: 15, st: [80, 84, 84, 66, 72], portrait: 'p_todo', note: '일본 수군 장수. 칠천량에서 조선 수군을 기습했다.', boss: true, role: 'boss' },
    todo_o: { name: '도도 다카토라', cls: 'jp_big', lv: 14, st: [80, 84, 84, 66, 72], portrait: 'p_todo', note: '일본 수군 장수. 명량에도 나왔다.', role: 'officer' },
    shimazu: { name: '시마즈 요시히로', cls: 'jp_big', lv: 16, st: [88, 80, 88, 66, 80], portrait: 'p_shimazu', note: '사천에 있던 일본 장수. 순천에 갇힌 고니시를 구하러 노량으로 왔다가 크게 지고 달아났다.', boss: true, role: 'boss' },
    kato_o: { name: '가토 요시아키', cls: 'jp_big', lv: 13, st: [84, 66, 78, 70, 72], portrait: 'p_kato', role: 'officer', note: '일본 수군 장수. 칠천량 기습에 나섰다.' },
    waki_o: { name: '와키자카 야스하루', cls: 'jp_big', lv: 14, st: [86, 72, 84, 70, 74], portrait: 'p_wakisaka', role: 'officer', note: '한산도에서 진 뒤 조선 수군을 깊이 연구했다. 칠천량 기습에 나섰다.' },
    jp_moored_big: { name: '정박한 큰 배', cls: 'jp_big', lv: 10, role: 'grunt', st: [70, 40, 66, 50, 56], portrait: 'p_ashigaru', note: '선창에 매어 둔 일본 배. 움직이지 못하지만 가까이 오면 조총을 쏜다.' },
    jp_moored_mid: { name: '정박한 배', cls: 'jp_mid', lv: 10, role: 'grunt', st: [66, 40, 60, 56, 56], portrait: 'p_ashigaru', note: '선창에 매어 둔 일본 배.' },
    joseon_fleet: { name: '조선 판옥선대', cls: 'suggun', lv: 10, st: [70, 56, 70, 64, 64], portrait: null, generic: true, note: '이름이 전하지 않는 조선 수군 장수들의 배.' },
    chungcheong: { name: '최호(충청 수군)', cls: 'suggun', lv: 10, st: [68, 56, 68, 62, 62], portrait: null, generic: true, note: '충청수사 최호. 칠천량에서 전사했다.' },
    ming_fleet: { name: '명 수군', cls: 'suggun', lv: 11, st: [70, 56, 70, 62, 64], portrait: null, generic: true, note: '진린이 이끈 명나라 배들.' },
    refugee_boat: { name: '피란선', cls: 'cheokhu', lv: 5, st: [20, 20, 30, 30, 40], portrait: null, generic: true, note: '피란민들의 배. 뒤쪽에 늘어서서 수군처럼 보이게 했다고 전한다.' },
  });
  for (const [id, s] of Object.entries(SP)) if (D.officers[id]) D.officers[id].sp = s;
  D.spriteKinds = ['admiral', 'officer', 'soldier', 'king', 'minister', 'oldwoman', 'peasant', 'samurai', 'ashigaru', 'ming'];

  D.items['녹도 깃발'] = { kind: 'acc', bonus: { def: 4, mor: 10 }, desc: '✦보물(장신구). 정운이 앞세우던 녹도의 깃발. 방어 +4, 사기 +10. 부산포를 마치면 얻는다.' };
  D.items['현자총통 묶음'] = { kind: 'acc', bonus: { atk: 5, spi: 3 }, desc: '✦보물(장신구). 칠천량에서 건져 낸 화포. 공격 +5, 정신 +3.' };

  Object.assign(D.glossary, {
    '선창': '배를 대어 짐을 싣고 내리는 곳.',
    '삼도수군통제사': '경상·전라·충청 세 도의 수군을 모두 거느리는 으뜸 장수. 1593년 이순신이 처음 맡았다.',
    '통제영': '삼도수군통제사가 머무르며 수군을 다스리던 본부. 처음엔 한산도에 두었다.',
    '강화': '싸움을 멈추고 화해하는 일. 1593~1596년 명과 일본이 강화를 의논했다.',
    '정유재란': '1597년(정유년) 일본이 다시 쳐들어온 전쟁.',
    '의금부': '임금의 명령으로 죄인을 다스리던 관청.',
    '백의종군': '벼슬 없이 흰옷 차림의 병사로 군대를 따라 싸우는 일.',
    '신구차': '죄인을 풀어 달라고 임금께 올리는 글. 정탁이 이순신을 위해 올렸다.',
    '울돌목': '명량의 우리말 이름. 바닷물이 울면서 돈다고 하여 붙은 이름. 물살이 매우 빠르다.',
    '사리': '한 달 가운데 밀물과 썰물의 차이가 가장 큰 때. 물살이 가장 빠르다.',
    '군법': '군대의 법. 싸움에서 물러나는 장수는 군법에 따라 벌을 받았다.',
    '도독': '명나라 수군을 이끄는 높은 장수.',
    '왜교성': '순천에 일본군이 쌓은 성(순천왜성). 고니시가 이곳에 갇혀 있었다.',
    '관음포': '남해도 북쪽의 포구. 노량에서 쫓겨난 일본 배들이 이곳으로 몰렸다.',
  });

  /* ══════════ 제3장 부산포 해전 ══════════ */
  D.maps.busan = {
    title: '부산포 해전', date: '1592년(선조 25) 음력 9월 1일',
    autoLevel: true, defaultLvBonus: 2, scaleFresh: 2, enemyBoost: { easy: 1.05, normal: 1.08, hard: 1.0 },
    image: 'assets/maps/busan.png', w: 21, h: 14,
    grid: ['DDLLLLLLLLLLLLLLLLLLL', 'DDLLLLLLLLLLLLLLLLLLL', 'DDDSSLLLLLLLLLLLLLLLL', 'DDDDDSLLLLLLLLLLLLLLL', 'DDDDDLLLLLSSSLLLLLLLL', 'DDDDSLLLLSSSSSSLLLLLL', 'DDDDDDDDSLSSSSSLLLLLL', 'DDDDDDDDDDDDDSSSLLLLL', 'DDDDDDDDDDDDSSSLLLLLL', 'DDDDDDDDDDDDDLLLLLLLL', 'DDDDDDDDDDDDDDLLLLLLL', 'DDDDDDDDLLDDDDSLSSLLL', 'DDDDDDDDLLDDDDDDDDSLD', 'DDDDDDDDDDDDDDDDDDDDD'],
    turnLimit: 15, earlyTurn: 9, winCount: 6, weather: '맑음', noLure: true,
    planMods: { line: { vsAnchored: 1.15, label: '장사진 돌격 +15%' }, guns: { vsLand: 1.3, label: '조총대 먼저 +30%' } },
    win: '일본 배 부대를 깨뜨려 6부대 이하로 줄이기(뭍의 조총대는 세지 않음)', lose: '이순신 퇴각 / 15턴 초과',
    bonus: ['9턴 안에 승리', '해안 조총대 모두 잠재우기', '숨은 보물 찾기'],
    deploy: {
      max: 6, required: ['yi_sunsin', 'jeong_un'],
      pool: ['yi_sunsin', 'jeong_un', 'yi_eokgi', 'eo_yeongdam', 'gwon_jun', 'yi_eonryang', 'song_hurip', 'na_daeyong'],
      cells: [{ x: 3, y: 9 }, { x: 2, y: 8 }, { x: 4, y: 10 }, { x: 2, y: 10 }, { x: 3, y: 11 }, { x: 1, y: 9 }, { x: 5, y: 11 }, { x: 1, y: 11 }],
    },
    units: [
      { id: 'won_gyun', side: 'ally', x: 4, y: 13 },
      { id: 'joseon_ally', side: 'ally', x: 6, y: 12, uid: 'ally2' },
      // 선창에 매어 둔 배(움직이지 않음)
      ...[[10, 4], [11, 4], [12, 4], [10, 5], [12, 5], [14, 5], [11, 6], [13, 6], [14, 7], [13, 8]].map(([x, y], i) => ({ id: 'jp_moored_mid', side: 'enemy', x, y, uid: 'm' + i, anchored: true })),
      ...[[11, 5], [13, 5], [12, 6], [14, 6]].map(([x, y], i) => ({ id: 'jp_moored_big', side: 'enemy', x, y, uid: 'mb' + i, anchored: true })),
      // 움직이는 배
      { id: 'jp_cmd_mid', side: 'enemy', x: 12, y: 7, uid: 'b1' },
      { id: 'jp_cmd_small', side: 'enemy', x: 11, y: 8, uid: 'b2' },
      { id: 'jp_cmd_small', side: 'enemy', x: 9, y: 9, uid: 'b3' },
      { id: 'jp_cmd_big', side: 'enemy', x: 16, y: 12, uid: 'b4' },
      // 산 위 조총대
      ...[[9, 6], [13, 4], [15, 6], [16, 7], [15, 8]].map(([x, y], i) => ({ id: 'jp_gunner', side: 'enemy', x, y, uid: 'g' + i })),
    ],
    treasures: [{ x: 20, y: 12, item: '군량', hint: '절영도 동쪽 바다에 군량을 실은 배가 버려져 있다는 소문' }, { x: 0, y: 13, item: '인삼차', hint: '다대포 앞 남서쪽 끝 바다에 무언가 떠다닌다는 소문' }],
    events: [{ id: 'jeongun', turn: 4, scene: 'bJeongUn', act: [['fall', 'jeong_un']] }],
    diesAfter: ['jeong_un'],
    awards: ['녹도 깃발'],
    scenes: { start: 'bBattleStart', victory: 'bVictory' },
  };

  /* ══════════ 제4장 칠천량 (진 싸움: 배를 지켜 빠져나가기) ══════════ */
  D.maps.chilcheon = {
    title: '칠천량 해전', date: '1597년(선조 30) 음력 7월 15일 밤 ~ 16일 새벽',
    autoLevel: true, scaleFresh: 2, enemyBoost: { easy: 0.88, normal: 0.93, hard: 0.88 },
    image: 'assets/maps/chilcheon.png', w: 21, h: 14, night: true,
    grid: ['LLLLLLLLLLLLLLDDDDDDD', 'LLLLLLLLLLLLLDDLLLRDL', 'LLLLLLLLLRDRDDLLLLLLL', 'LLLLLLLLLLDDDLLLLLLLL', 'DRLLLLLLLLDDDLLLLLLLL', 'DDDLLLLLLLLDDLLLLLLLL', 'DDDDDRLLLLLDDLLLLLLLL', 'DDDDDDDDLLDDDLLLLLLLL', 'DDDDDDDDDDDDDDLLLLLLL', 'DDDDDDDDDDDDDDLLLLLLL', 'DDDDDDDDDDLLLLLLLLLLL', 'DDDDDDDDDDLLLLLLLLLLL', 'DDDDDDDRDLLLLLLLLLLLL', 'DDDDDDDDRLLLLLLLLLLLL'],
    turnLimit: 12, earlyTurn: 6, weather: '밤', noLure: true,
    leader: 'bae_seol', escape: { need: 'bae_seol' },
    exits: [...[4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map(y => ({ x: 0, y })), ...[1, 2, 3, 4, 5, 6].map(x => ({ x, y: 13 }))],
    win: '배설의 배를 남서쪽 바다 끝(초록 칸)으로 빼내기', lose: '배설의 배 격침 / 12턴 초과',
    bonus: ['배를 되도록 많이 빼내기(빼낸 배마다 명량 때 군량)', '6턴 안에 빠져나가기'],
    units: [
      { id: 'won_gyun', side: 'player', x: 11, y: 4, noEscape: true },
      { id: 'yi_eokgi', side: 'player', x: 12, y: 4, noEscape: true },
      { id: 'chungcheong', side: 'player', x: 11, y: 3, uid: 'choi', noEscape: true, portrait: 'p_choi_ho' },
      { id: 'joseon_fleet', side: 'player', x: 12, y: 5, uid: 'cf1' },
      { id: 'joseon_fleet', side: 'player', x: 11, y: 6, uid: 'cf2' },
      { id: 'bae_seol', side: 'player', x: 11, y: 7 },
      { id: 'todo', side: 'enemy', x: 15, y: 0 },
      { id: 'waki_o', side: 'enemy', x: 13, y: 1 },
      { id: 'jp_cmd_big', side: 'enemy', x: 14, y: 1, uid: 'c1' },
      { id: 'jp_cmd_mid', side: 'enemy', x: 16, y: 0, uid: 'c2' },
      { id: 'jp_cmd_small', side: 'enemy', x: 12, y: 2, uid: 'c3' },
      { id: 'kato_o', side: 'enemy', x: 3, y: 7 },
      { id: 'jp_cmd_mid', side: 'enemy', x: 2, y: 6, uid: 'c4' },
      { id: 'jp_cmd_small', side: 'enemy', x: 5, y: 8, uid: 'c5' },
      { id: 'jp_cmd_mid', side: 'enemy', x: 14, y: 0, spawnTurn: 2, uid: 'c6' },
      { id: 'jp_cmd_small', side: 'enemy', x: 17, y: 0, spawnTurn: 2, uid: 'c7' },
      { id: 'jp_cmd_big', side: 'enemy', x: 0, y: 9, spawnTurn: 3, uid: 'c8', scene: 'cWest' },
      { id: 'jp_cmd_small', side: 'enemy', x: 0, y: 11, spawnTurn: 3, uid: 'c9' },
      { id: 'jp_cmd_mid', side: 'enemy', x: 15, y: 0, spawnTurn: 4, uid: 'c10' },
      { id: 'jp_cmd_mid', side: 'enemy', x: 13, y: 8, spawnTurn: 5, uid: 'c11' },
    ],
    treasures: [{ x: 9, y: 9, item: '현자총통 묶음', hint: '물살에 떠밀린 조선 배 한 척이 가운데 바다에 화포를 떨군 채 가라앉고 있다' }],
    diesAfter: ['won_gyun', 'yi_eokgi'],
    scenes: { start: 'cBattleStart', victory: 'cVictory' },
  };

  /* ══════════ 제5장 명량 해전 ══════════ */
  D.maps.myeongnyang = {
    title: '명량 해전', date: '1597년(선조 30) 음력 9월 16일',
    autoLevel: true, scaleFresh: 2, enemyBoost: { easy: 0.85, normal: 0.9, hard: 0.85 },
    image: 'assets/maps/myeongnyang.png', w: 21, h: 14,
    grid: ['LLLLLLLLLLLLLLLLLLLLD', 'LLLLLLLLLLLLLLLLLLLDD', 'LLLLLLLLLLLLLLLLLLDDD', 'LLLDDSLLLLLLLLLLLLDDD', 'DLDDDDDLLLLLLSDDLDDDD', 'DDDDDDDDDLLLLLDDDDDDD', 'DDDDDDDDSLLLDDDDDDDDD', 'DDDDDDDDDSSDDDDDDDDDD', 'DDDDDDDDLLLLDDDDDDDDD', 'DDDDDDDSLLLLLDDDDDDDD', 'DDLDDDDLLLLLLLDDLLDDD', 'DDLLLLLLLLLLLLLLLLLDD', 'DDLLLLLLLLLLLLLLLLLDD', 'DLLLLLLLLLLLLLLLLLLDD'],
    current: { x0: 5, y0: 4, x1: 15, y1: 9, phases: [
      { until: 4, dx: -1, dy: 0, only: 'enemy', favor: 'enemy', bonus: 1.1, label: '물살이 서쪽(조선 쪽)으로 흐름 — 적이 밀려온다' },
      { until: 5, dx: 0, dy: 0, label: '물살이 잦아듦' },
      { until: 99, dx: 0, dy: 0, favor: 'player', bonus: 1.25, label: '물살이 동쪽(일본 쪽)으로 바뀜 — 물목 안 아군 공격 +25%' },
    ] },
    turnLimit: 16, earlyTurn: 10, weather: '맑음', noLure: true, bossBold: true,   // 구루시마는 선봉장: 뒤로 빼지 않음
    win: '적 선봉장 구루시마 격파', lose: '이순신 퇴각 / 16턴 초과',
    bonus: ['10턴 안에 승리', '피란선 지키기', '숨은 보물 찾기'],
    units: [
      { id: 'yi_sunsin', side: 'player', x: 7, y: 7 },
      { id: 'an_wi', side: 'player', x: 4, y: 7, hesitate: 3 },
      { id: 'joseon_fleet', side: 'player', x: 3, y: 6, uid: 'mf1', hesitate: 3, name: '김응함(중군장)', portrait: 'p_kim_eungham', note: '명량 해전의 중군장. 처음에는 머뭇거리다 이순신의 꾸짖음을 듣고 싸움에 뛰어들었다.' },
      { id: 'joseon_fleet', side: 'player', x: 3, y: 8, uid: 'mf2', hesitate: 3 },
      { id: 'joseon_fleet', side: 'player', x: 2, y: 7, uid: 'mf3', hesitate: 3 },
      { id: 'joseon_fleet', side: 'player', x: 4, y: 5, uid: 'mf4', hesitate: 3 },
      { id: 'refugee_boat', side: 'ally', x: 0, y: 5, uid: 'rb1', dummy: true, anchored: true },
      { id: 'refugee_boat', side: 'ally', x: 0, y: 9, uid: 'rb2', dummy: true, anchored: true },
      { id: 'todo_o', side: 'enemy', x: 17, y: 7 },
      ...[[14, 5], [15, 6], [14, 8], [15, 4], [15, 9], [18, 6]].map(([x, y], i) => ({ id: ['jp_cmd_mid', 'jp_cmd_small', 'jp_cmd_mid', 'jp_cmd_small', 'jp_cmd_big', 'jp_cmd_mid'][i], side: 'enemy', x, y, uid: 'n' + i })),
      ...[[20, 6], [20, 7], [20, 8], [19, 5]].map(([x, y], i) => ({ id: i % 2 ? 'jp_cmd_small' : 'jp_cmd_mid', side: 'enemy', x, y, uid: 'w2_' + i, spawnTurn: 2 })),
      { id: 'kurushima', side: 'enemy', x: 20, y: 7, spawnTurn: 3, scene: 'mKurushima' },
      ...[[20, 5], [20, 9]].map(([x, y], i) => ({ id: 'jp_cmd_big', side: 'enemy', x, y, uid: 'w3_' + i, spawnTurn: 3 })),
      ...[[20, 6], [20, 8], [19, 4]].map(([x, y], i) => ({ id: 'jp_cmd_small', side: 'enemy', x, y, uid: 'w4_' + i, spawnTurn: 4 })),
    ],
    treasures: [{ x: 5, y: 3, item: '인삼차', hint: '벽파진 쪽 북서쪽 작은 만에 백성들이 무언가를 숨겨 두었다는 소문' }],
    events: [
      { id: 'resolve', turn: 3, scene: 'mResolve', act: [['resolve']] },
      { id: 'tide', turn: 6, scene: 'mTide' },
    ],
    scenes: { start: 'mBattleStart', victory: 'mVictory', bossLow: 'mBossLow' },
  };

  /* ══════════ 제6장 노량 해전 ══════════ */
  D.maps.noryang = {
    title: '노량 해전', date: '1598년(선조 31) 음력 11월 19일 새벽',
    autoLevel: true, scaleFresh: 2, enemyBoost: { easy: 0.95, normal: 1.0, hard: 0.93 },
    image: 'assets/maps/noryang.png', w: 21, h: 14,
    grid: ['LLLLLLLLLLLLLLLLLLLLL', 'LLLLLLLLLLLLLLLLLLLLL', 'DDLLLLLLLLLLLLLLLLLLL', 'DDDDDDDLLLLLLLLLLLLLL', 'DDDDDDDDDDDDDDLLLLLLL', 'DDDDDDDDDDDDDDLLLLLDD', 'DDDDDDDDDDDDDDDLLLLDD', 'DDDDDDDDDDDDDDDDDDDDD', 'DDLDDLDDDDDDDLLLLDDDD', 'DDDLLLLDDDLDDLLLLDDDD', 'DDLLLLDDLLLLLLLLLLLDD', 'LLLLLDDDLLLLLLLLLLLDD', 'LLLLLDDLLLLLLLLLLLDDD', 'LLLLLLLLLLLLLLLLLLLDD'],
    turnLimit: 16, earlyTurn: 10, winCount: 4, bossFlee: true, weather: '새벽', noLure: true,
    win: '시마즈 함대를 무너뜨리기(시마즈가 달아나거나 남은 적 배 부대 4개 이하)', lose: '대장선 퇴각 / 16턴 초과',
    bonus: ['10턴 안에 승리', '진린 지키기', '숨은 보물 찾기'],
    deploy: {
      max: 5, required: ['yi_sunsin'],
      pool: ['yi_sunsin', 'song_hurip', 'an_wi', 'na_daeyong', 'gwon_jun'],
      cells: [{ x: 4, y: 6 }, { x: 3, y: 5 }, { x: 3, y: 7 }, { x: 5, y: 5 }, { x: 5, y: 7 }, { x: 2, y: 6 }, { x: 4, y: 4 }],
    },
    units: [
      { id: 'joseon_fleet', side: 'player', x: 2, y: 4, uid: 'nf1' },
      { id: 'joseon_fleet', side: 'player', x: 1, y: 7, uid: 'nf2', name: '이영남(가리포첨사)', portrait: 'p_yi_yeongnam_adm', note: '1592년에 원균의 전갈을 들고 왔던 그 장수. 가리포첨사로 노량에서 싸우다 전사했다.' },
      { id: 'chen_lin', side: 'ally', x: 8, y: 5 },
      { id: 'deng', side: 'ally', x: 9, y: 7 },
      { id: 'ming_fleet', side: 'ally', x: 7, y: 4, uid: 'mg1' },
      { id: 'ming_fleet', side: 'ally', x: 6, y: 3, uid: 'mg2' },
      { id: 'shimazu', side: 'enemy', x: 19, y: 9 },
      ...[[18, 7], [19, 6], [20, 5], [17, 8], [19, 10], [20, 11], [19, 12]].map(([x, y], i) => ({ id: ['jp_cmd_big', 'jp_cmd_mid', 'jp_cmd_small', 'jp_cmd_mid', 'jp_cmd_mid', 'jp_cmd_small', 'jp_cmd_big'][i], side: 'enemy', x, y, uid: 's' + i })),
      ...[[20, 7], [20, 6], [20, 8]].map(([x, y], i) => ({ id: i ? 'jp_cmd_mid' : 'jp_cmd_big', side: 'enemy', x, y, uid: 'z2_' + i, spawnTurn: 2 })),
      ...[[20, 9], [20, 10], [20, 12]].map(([x, y], i) => ({ id: i === 1 ? 'jp_cmd_small' : 'jp_cmd_mid', side: 'enemy', x, y, uid: 'z3_' + i, spawnTurn: 3 })),
      ...[[20, 7], [20, 5], [19, 11]].map(([x, y], i) => ({ id: 'jp_cmd_mid', side: 'enemy', x, y, uid: 'z4_' + i, spawnTurn: 4 })),
    ],
    treasures: [{ x: 6, y: 12, item: '군량', hint: '관음포 깊숙한 곳에 일본 배가 군량을 버리고 갔다는 소문' }],
    events: [
      { id: 'chen', turn: 3, scene: 'nChen' },
      { id: 'shot', turn: 6, when: 'bossHalf', beforeWin: true, scene: 'nShot', act: [['become', 'yi_sunsin', 'yi_wan'], ['fall', 'deng'], ['fall', 'nf2'], ['flag', 'yiFallen']] },
    ],
    scenes: { start: 'nBattleStart', victory: 'nVictory', bossLow: 'nBossLow' },
  };

  /* ══════════ 대본 ══════════ */
  Object.assign(D.scenes, {
    /* ── 제3장 부산포 ── */
    bPrologue: [
      { card: '1592년 8월 · 여수 전라좌수영', bg: 'base', tag: '사건: 사료 · 대사: 각색' },
      { who: 'narr', text: '한산도와 안골포에서 진 뒤, 일본 수군은 바다로 나오지 않았다. 대신 부산포에 배를 모아 두고 육지의 군사에게 군량을 날랐다.' },
      { who: 'yi_sunsin', side: 'L', text: '적의 뿌리는 부산이다. 뿌리를 그대로 두면 가지는 다시 자란다.' },
      { who: 'eo_yeongdam', side: 'R', text: '허나 사또, 부산은 적의 [소굴]입니다. 배가 수백 척이고, 산마다 진지를 쌓아 조총을 겨누고 있습니다.' },
      { who: 'jeong_un', side: 'R', text: '그래서 더 가야 합니다! 적이 겁을 먹은 지금이 아니면, 다시는 이런 때가 오지 않습니다.' },
      { who: 'yi_sunsin', side: 'L', text: '(속마음) ……정 만호. 그 말이 오늘따라 왜 이리 마음에 걸리는가.' },
      { who: 'yi_eokgi', side: 'R', text: '전라우수영도 함께 가겠습니다. 경상우수사 원 영감께도 기별을 넣었습니다.' },
      { who: 'yi_sunsin', side: 'L', text: '좋소. 8월 24일에 떠난다. 모두 배와 화살과 군량을 다시 세어 두시오.' },
      { card: '1592년 8월 23일 밤 · 녹도만호의 배', bg: 'camp_night', tag: '각색' },
      { who: 'jeong_un', side: 'L', text: '(속마음) 부산포… 우리 고을 사람들이 끌려간 곳이다. 이번에는 반드시 앞장서리라.' },
      { who: 'song_hurip', side: 'R', text: '만호 영감, 아직 안 주무십니까?' },
      { who: 'jeong_un', side: 'L', text: '송 군관. 만약 내가 돌아오지 못하면… 사또께 전해 주게. 녹도의 깃발은 끝까지 앞에 있었다고.' },
      { who: 'song_hurip', side: 'R', text: '무슨 말씀을 하십니까. 같이 돌아오셔야지요.' },
      { who: 'jeong_un', side: 'L', text: '허허, 그렇지. 그래야지.' },
      { card: '1592년 9월 1일 아침 · 부산 앞바다로 가는 길', bg: 'deck', tag: '사건: 사료 · 대사: 각색' },
      { who: 'narr', text: '조선 수군은 160여 척. 가는 길에 화준구미·다대포·서평포·절영도에서 일본 배 24척을 불태웠다.' },
      { who: 'song_hurip', side: 'R', text: '사또! 척후가 돌아왔습니다. 부산포 동쪽 [선창]에 일본 배가… 470여 척이 늘어서 있다 합니다!' },
      { who: 'won_gyun', side: 'R', text: '470척이라고? ……그래도 왔으니 쳐야지. 내 배들이 오른쪽을 맡겠소.' },
      { who: 'yi_sunsin', side: 'L', text: '(어떻게 칠 것인가…)' },
    ],
    bPlanLine: [
      { who: 'yi_sunsin', side: 'L', text: '배를 한 줄로 길게 벌려 차례로 포구에 들어가 포를 쏘고 빠진다. 뭍에는 오르지 않는다.' },
      { who: 'eo_yeongdam', side: 'R', text: '산 위 조총대의 사거리 밖에서 쏘면 우리 피해가 적을 것입니다.' },
      { who: 'narr', text: '【사료】 이순신은 「장사진(긴 뱀처럼 늘어선 진)」으로 포구에 돌진했다고 장계에 적었다.' },
    ],
    bPlanGuns: [
      { who: 'yi_sunsin', side: 'L', text: '먼저 산 위의 조총대부터 잠재운다. 그다음에 선창의 배를 친다.' },
      { who: 'jeong_un', side: 'R', text: '그러면 시간이 걸립니다. 그사이 적이 배를 띄울 수도 있습니다.' },
      { who: 'narr', text: '【가상】 실제로는 뭍의 적을 칠 군사가 없어 배를 깨뜨리는 데 힘을 모았다. 이 길은 더 오래 걸리지만 아군 피해가 줄어든다.' },
    ],
    bBattleStart: [
      { who: 'yi_sunsin', side: 'L', text: '선창에 매인 배는 움직이지 못한다. 허나 산 위의 조총을 조심하라. 배를 깨뜨리는 것이 오늘의 목표다!' },
      { who: 'jeong_un', side: 'R', text: '녹도 수군, 나를 따르라! 맨 앞이다!' },
      { who: 'narr', text: '【작전】 닻을 내린 배(⚓)는 움직이지 않지만 가까이 가면 맞받아 쏩니다. 뭍 위 조총대는 바다 두 칸까지 쏩니다. 남은 일본 배를 6부대 이하로 줄이면 이깁니다(뭍의 조총대는 세지 않습니다).' },
    ],
    bJeongUn: [
      { who: 'narr', text: '싸움이 한창일 때, 적이 쏜 큰 철환(포탄) 하나가 녹도만호의 배로 날아들었다.' },
      { who: 'jeong_un', side: 'R', text: '윽…! ……깃발을… 내리지 마라… 녹도의 깃발은… 맨 앞에…' },
      { who: 'song_hurip', side: 'L', text: '만호 영감! 정 만호께서 큰 철환에 맞으셨습니다!' },
      { who: 'yi_sunsin', side: 'L', text: '……!' },
      { who: 'yi_sunsin', side: 'L', text: '(속마음) 늦추면 후회한다던 사람. 늘 맨 앞에 있던 사람. ……지금은 울 때가 아니다. 싸움을 끝내야 한다.' },
      { who: 'narr', text: '【사료】 녹도만호 정운은 부산포 해전에서 앞장서 싸우다 적의 큰 철환에 맞아 전사했다. (정운의 배가 싸움터에서 물러납니다)' },
    ],
    bVictory: [
      { who: 'narr', text: '해가 기울 무렵, 부산포 선창의 일본 배 100여 척이 불타거나 부서졌다. 일본군은 배를 버리고 산 위로 올라가 조총만 쏘아 댔다.' },
      { who: 'yi_eokgi', side: 'R', text: '영감, 뭍으로 올라 적을 칠까요?' },
      { who: 'yi_sunsin', side: 'L', text: '아니오. 뭍에서 싸울 군사도, 말도 없소. 배를 깨뜨린 것으로 오늘 일은 다 했소. 물러납시다.' },
    ],
    bAfter: [
      { card: '1592년 9월 · 여수 전라좌수영', bg: 'base', tag: '사건: 사료 · 제문: 「제정운문」 바탕 각색' },
      { who: 'narr', text: '여수로 돌아온 이순신은 정운의 제사를 지내며 직접 제문(죽은 이에게 올리는 글)을 지었다.' },
      { who: 'yi_sunsin', side: 'L', text: '(제문) 아아, 인생은 반드시 죽음이 있고, 삶과 죽음에는 반드시 명이 있으니, 사람으로서 한 번 죽는 것은 아까울 것이 없으나, 오직 그대의 죽음에 마음이 아픈 것이오.' },
      { who: 'yi_sunsin', side: 'L', text: '(제문) 나라가 불행하여 적이 쳐들어왔을 때, 그대는 늦추면 뒷날 후회한다고 말했소. ……그 말을, 나는 잊지 않겠소.' },
      { who: 'song_hurip', side: 'R', text: '사또. 정 만호께서 마지막 밤에 하신 말씀이 있습니다. 녹도의 깃발은 끝까지 앞에 있었다고… 사또께 전해 달라 하셨습니다.' },
      { who: 'song_hurip', side: 'R', text: '(깃발을 내밀며) 이 깃발을… 사또께서 지니셔야 할 것 같습니다.' },
      { who: 'yi_sunsin', side: 'L', text: '……고맙네. 이 깃발과 함께 끝까지 가겠네.' },
      { who: 'narr', text: '【✦게임 보물】 「녹도 깃발」을 얻었습니다. 출진 준비 화면이 있는 장(노량)에서 장착할 수 있습니다.' },
      { who: 'narr', text: '1592년의 싸움은 이렇게 끝났다. 남쪽 바다는 지켜졌고, 일본은 바닷길로 군량을 나르지 못했다. 그러나 전쟁은 아직 끝나지 않았다.' },
    ],

    /* ── 사이 이야기 1593~1597 + 제4장 칠천량 ── */
    cPrologue: [
      { card: '1593년 8월 · 한산도 통제영', bg: 'tongje', tag: '사건: 사료 · 대사: 각색' },
      { who: 'narr', text: '1593년 8월, 이순신은 경상·전라·충청 세 도의 수군을 모두 거느리는 첫 [삼도수군통제사]가 되었다. 본부인 [통제영]은 한산도에 두었다.' },
      { who: 'won_gyun', side: 'R', text: '(속마음) 내가 먼저 바다에서 싸웠고, 내가 먼저 구원을 청했다. 그런데 이제는 그 사람의 명령을 받으라고…?' },
      { who: 'yi_eokgi', side: 'R', text: '원 영감, 축하의 술 한잔 하시지요. 누가 위에 서든 우리는 같은 바다를 지키는 사람들입니다.' },
      { who: 'won_gyun', side: 'L', text: '……이 수사는 늘 그렇게 말하는구려. 그 말이 맞는 줄 알면서도, 가슴이 편치가 않소.' },
      { card: '1594년 봄 · 한산도', bg: 'tongje', tag: '사건: 사료 · 대사: 각색' },
      { who: 'narr', text: '전쟁은 멈춘 듯했다. 명나라와 일본이 [강화]를 의논하는 사이, 한산도에는 굶주림과 전염병이 번졌다.' },
      { who: 'eo_yeongdam', side: 'R', text: '사또… 이번 병은 저도 이기지 못할 것 같습니다. 남해의 물길은… 송 군관에게 다 일러 두었습니다.' },
      { who: 'yi_sunsin', side: 'L', text: '영감, 그런 말 마시오. 바다를 아는 사람이 없으면 내가 어찌 싸우겠소.' },
      { who: 'eo_yeongdam', side: 'R', text: '사또는… 물길보다 사람을 더 잘 아십니다. 그거면 됐습니다.' },
      { who: 'narr', text: '【사료】 길잡이 어영담은 1594년 4월 전염병으로 세상을 떠났다. 이순신은 그해 일기에 수많은 군사가 병으로 죽어 간다고 적었다.' },
      { card: '1597년 1월 · 한산도 통제영', bg: 'tongje', tag: '사건: 사료 · 대사: 각색' },
      { who: 'narr', text: '강화가 깨지고 일본이 다시 쳐들어올 채비를 했다. 일본 쪽 사람 요시라가 "일본 육군 장수 가토 기요마사가 곧 바다를 건너온다"는 정보를 흘렸고, 조정은 이순신에게 나가서 막으라고 명했다.' },
      { who: 'song_hurip', side: 'R', text: '사또, 조정의 명입니다. 부산 앞바다로 나가 가토 기요마사의 배를 막으라 합니다.' },
      { who: 'yi_sunsin', side: 'L', text: '적이 스스로 길을 알려 주는 법은 없다. 이것은 미끼일 수 있다. 큰 배들을 끌고 적의 소굴 앞에 나갔다가 둘러싸이면, 바다를 통째로 잃는다.' },
      { who: 'narr', text: '이순신이 머뭇거리는 사이, 가토 기요마사는 이미 바다를 건너 상륙해 있었다. 조정에서는 "이순신이 명을 따르지 않았다"는 말이 쏟아졌다.' },
      { card: '1597년 2월 · 한양 궁궐', bg: 'court', tag: '사건: 사료 · 임금의 속마음: 각색' },
      { who: 'seonjo', side: 'L', text: '명을 받고도 나가지 않았다니. 이것이 임금을 업신여기는 것이 아니고 무엇인가.' },
      { who: 'yu_seongryong', side: 'R', text: '전하, 바다의 일은 바다에 있는 장수가 가장 잘 압니다. 함부로 나갔다가 수군을 잃으면…' },
      { who: 'seonjo', side: 'L', text: '경은 늘 그 사람 편이구려. 전쟁 중에 장수가 명을 따르지 않으면 나라의 [기강]이 무너지오.' },
      { who: 'seonjo', side: 'L', text: '(속마음) ……백성들은 짐이 아니라 그 사람을 우러른다. 그것이 두렵지 않다면 거짓이겠지.' },
      { who: 'yu_seongryong', side: 'R', text: '(속마음) 아, 내가 천거한 사람이… 내가 지켜야 할 사람이, 이렇게 무너지는구나.' },
      { who: 'narr', text: '【참고】 이때의 가토 기요마사는 육군 장수로, 안골포·칠천량에서 싸운 수군 장수 가토 요시아키와 다른 사람이다.' },
      { who: 'narr', text: '【사료】 1597년 2월 26일, 이순신은 한산도에서 붙잡혀 한양으로 끌려갔다. 원균이 삼도수군통제사가 되었다.' },
      { card: '1597년 3월 · 한양 의금부', bg: 'prison', tag: '사건: 사료 · 대사: 각색' },
      { who: 'yi_sunsin', side: 'L', face: 'white', text: '(속마음) 죄가 있다면 벌을 받겠다. 허나 남쪽 바다는… 누가 지키는가.' },
      { who: 'jeong_tak', side: 'R', text: '전하, 늙은 신이 감히 아룁니다. 이순신은 참으로 장수의 재목입니다. 그를 죽이면 적이 기뻐할 것입니다. 부디 목숨을 살려 공을 세우게 하소서.' },
      { who: 'seonjo', side: 'L', text: '……벼슬을 빼앗고, [백의종군]하게 하라.' },
      { who: 'narr', text: '【사료】 판중추부사 정탁이 [신구차]를 올려 이순신을 살려 달라고 청했다. 4월 1일 이순신은 옥에서 풀려나 [도원수] 권율 밑에서 백의종군하게 되었다.' },
      { card: '1597년 4월 · 아산으로 가는 길', bg: 'road', tag: '사건: 『난중일기』 · 대사: 각색' },
      { who: 'yi_sunsin', side: 'L', face: 'white', text: '(일기) 전쟁 중 여수 가까이 모셔 두었던 어머님이, 옥에서 풀려난 나를 보러 배를 타고 올라오신다 한다.' },
      { who: 'refugee', side: 'R', text: '나리… 나리… 배에 계시던 마님께서… 길에서… 숨을 거두셨습니다.' },
      { who: 'yi_sunsin', side: 'L', face: 'sad', text: '…………' },
      { who: 'mother', side: 'R', text: '(회상) 부끄럽지 않게만 싸우거라. 너는 나라의 장수다.' },
      { who: 'yi_sunsin', side: 'L', face: 'white', text: '(일기) 달려가 가슴을 치고 뛰며 울부짖으니, 하늘의 해조차 캄캄하다. 세상에 나 같은 사람이 또 어디 있겠는가.' },
      { who: 'narr', text: '【사료】 어머니는 아들을 보러 오던 뱃길에서 4월 11일 세상을 떠났고, 이순신은 13일에 그 소식을 들었다. 죄인의 몸이던 이순신은 장례도 다 치르지 못하고 남쪽으로 떠나야 했다.' },
      { card: '1597년 7월 · 한산도 통제영', bg: 'tongje', tag: '사건: 사료 · 대사: 각색' },
      { who: 'narr', text: '한편 원균도 괴로웠다. 그는 통제사가 되기 전, 부산 앞바다로 나가 적을 쳐야 한다고 말해 왔다. 그러나 막상 자리에 앉아 보니 바다는 생각과 달랐다.' },
      { who: 'won_gyun', side: 'L', text: '(속마음) 적의 소굴 앞으로 큰 배를 몰고 나가라… 이 수사가 왜 머뭇거렸는지, 이제야 알겠구나.' },
      { who: 'narr', text: '【사료】 도원수 권율은 출전을 미룬다며 원균을 불러 [곤장]을 쳤다. 원균은 다시 바다로 나가야 했다.' },
      { who: 'won_gyun', side: 'L', text: '두고 보라. 이번엔 내가… 내 손으로 끝을 내겠다.' },
      { who: 'yi_eokgi', side: 'R', text: '영감, 군사들이 지쳤습니다. 며칠이라도 쉬게 하시면…' },
      { who: 'won_gyun', side: 'L', text: '쉴 틈이 어디 있는가! ……미안하오, 이 수사. 나도 무섭소. 그래도 가야 하오.' },
      { who: 'bae_seol', side: 'R', text: '(속마음) 이 싸움은 이길 수 없다. 배를… 배라도 지켜야 한다.' },
      { card: '1597년 7월 15일 밤 · 칠천량', bg: 'deck', tag: '사건: 사료 · 대사: 각색' },
      { who: 'narr', text: '부산 앞바다에서 지치도록 끌려다니고, 가덕도에서 [복병]을 만나 군사 400여 명을 잃은 조선 수군은 거제도 북쪽 칠천량에 닻을 내렸다.' },
      { who: 'narr', text: '그 밤, 도도·와키자카·가토의 일본 수군이 어둠 속에서 다가오고 있었다.' },
      { who: 'waki_o', side: 'R', text: '한산도에서 진 뒤, 나는 조선 배를 매일 생각했다. 넓은 바다에서는 못 이긴다. 그러니 밤에, 좁은 곳에서, 쉬고 있을 때 친다.' },
    ],
    cBattleStart: [
      { who: 'narr', text: '【이 장은 진 싸움입니다】 칠천량 해전은 조선 수군이 크게 진 싸움입니다. 역사를 바꿀 수는 없지만, 무엇을 지킬지는 고를 수 있습니다.' },
      { who: 'won_gyun', side: 'L', text: '적이다! 사방에서 온다! 배를 돌려라, 맞서 싸워라!' },
      { who: 'bae_seol', side: 'R', text: '(속마음) ……이대로면 배가 한 척도 남지 않는다. 뒤쪽 배들이라도 이끌고 빠져나가야 한다. 비겁하다는 말을 들어도.' },
      { who: 'narr', text: '【사료·해석】 배설은 싸움이 기울자 판옥선 12척을 이끌고 먼저 물러났다. "싸우지 않고 도망쳤다"는 비판과 "배를 지켜 냈다"는 평가가 엇갈린다. 원균이 물러나라고 명령했다는 기록은 없다.' },
      { who: 'narr', text: '【작전】 배설의 배를 왼쪽 아래 초록 칸(탈출 칸)으로 빼내면 이깁니다. 다른 배도 초록 칸에서 행동을 마치면 빠져나갑니다. 빼낸 배가 많을수록 다음 장에 군량이 늘어납니다. 원균·이억기·최호의 배는 끝까지 남아 싸우므로 빠져나갈 수 없습니다. 이들이 물러나도 지지 않습니다.' },
    ],
    cWest: [
      { who: 'kato_o', side: 'R', text: '서쪽 물길도 막았다! 한 척도 놓치지 마라!' },
      { who: 'yi_eokgi', side: 'L', text: '길이 막히고 있습니다! 서두르십시오!' },
    ],
    cVictory: [
      { who: 'bae_seol', side: 'L', text: '……빠져나왔다. 뒤를 돌아보지 마라. 노를 저어라!' },
      { who: 'narr', text: '뒤쪽 바다에서 불길이 하늘을 덮었다. 조선 수군의 판옥선들이 하나둘 불타고 있었다.' },
    ],
    cAfter: [
      { card: '1597년 7월 16일 새벽 · 칠천량', bg: 'after', tag: '사건: 사료 · 대사: 각색' },
      { who: 'yi_eokgi', side: 'R', text: '(불타는 배 위에서) 원 영감… 이순신 영감… 먼저 갑니다. 이 바다를… 부탁합니다.' },
      { who: 'narr', text: '【사료】 전라우수사 이억기와 충청수사 최호가 이 싸움에서 전사했다. 이억기는 끝까지 싸우다 바다에서 목숨을 잃었다.' },
      { who: 'won_gyun', side: 'L', text: '(뭍에 오른 뒤) 하하… 결국 이렇게 되는구나. 이 수사, 그대는 알았던 거요? 이 바다가 이렇게 무섭다는 걸.' },
      { who: 'won_gyun', side: 'L', text: '(속마음) 나는 용감했다. 정말 용감했다. ……그것만으로는 모자랐을 뿐이다.' },
      { who: 'narr', text: '【사료】 원균은 배를 버리고 뭍으로 올랐다가 뒤쫓아 온 적에게 목숨을 잃었다. 조선 수군의 배는 거의 모두 사라졌다. 배설이 이끌고 빠져나온 판옥선 12척만이 남았다.' },
      { card: '1597년 7~8월 · 한양 궁궐', bg: 'court', tag: '사건: 사료 · 임금의 속마음: 각색' },
      { who: 'seonjo', side: 'L', text: '수군이… 다 없어졌다고? ……그 사람을 다시 불러라.' },
      { who: 'yu_seongryong', side: 'R', text: '전하……' },
      { who: 'seonjo', side: 'L', text: '(작게) 짐이 그대에게 무슨 낯으로 다시 부탁하겠는가. 허나… 지금 이 나라에 바다를 아는 사람은 그대뿐이다.' },
      { who: 'narr', text: '【사료】 조정은 백의종군 중이던 이순신을 다시 삼도수군통제사로 삼았다. [교서]에는 임금이 스스로를 탓하는 말이 담겼다.' },
      { card: '1597년 8월 · 남쪽 바닷가', bg: 'byeokpa', tag: '사건: 사료(장계) · 대사: 각색' },
      { who: 'narr', text: '이순신이 돌아와 본 수군에는 배 12척과 지친 군사들뿐이었다. 조정은 "수군을 없애고 육지에서 싸우라"고 했다.' },
      { who: 'yi_sunsin', side: 'L', text: '지금 신에게는 아직 전선 열두 척이 있습니다. 죽을힘을 다해 막아 싸우면 오히려 할 수 있는 일이 있습니다.' },
      { who: 'yi_sunsin', side: 'L', text: '수군을 없애면 적이 바라는 대로 서해를 지나 한강까지 곧장 올라갈 것입니다. 신이 죽지 않는 한, 적이 감히 우리를 업신여기지 못할 것입니다.' },
      { who: 'narr', text: '【사료】 「今臣戰船 尙有十二(금신전선 상유십이)」 — 지금 신에게는 아직 열두 척의 배가 있습니다. 이순신이 조정에 올린 장계의 한 구절이다.' },
    ],

    /* ── 제5장 명량 ── */
    mPrologue: [
      { card: '1597년 9월 15일 밤 · 벽파진 → 전라우수영', bg: 'byeokpa', tag: '사건: 『난중일기』 · 대사: 각색' },
      { who: 'narr', text: '【사료】 칠천량에서 배 12척을 지켜 낸 배설은 8월 30일 병 치료를 이유로 뭍에 올랐다가 9월 2일 진을 떠났다. 남은 배들은 이순신이 이끌었다.' },
      { who: 'narr', text: '일본 수군 130여 척이 어란포를 떠나 서쪽으로 오고 있었다. 이순신은 배를 [울돌목] 뒤쪽 전라우수영 앞바다로 옮겼다.' },
      { who: 'an_wi', side: 'R', text: '통제사 영감, 열두 척으로 백삼십 척을 어찌 막습니까. 군사들이 겁에 질려 있습니다.' },
      { who: 'yi_sunsin', side: 'L', text: '그래서 울돌목이오. 물길이 좁아 적이 한꺼번에 들어오지 못하오. 우리는 그 길목을 막고 선다.' },
      { who: 'yi_sunsin', side: 'L', face: 'fierce', text: '병법에 이르기를 「죽고자 하면 살고, 살고자 하면 죽는다」 하였다. 또 「한 사람이 길목을 지키면 천 사람도 두렵게 할 수 있다」 하였다. 바로 지금 우리를 두고 한 말이다!' },
      { who: 'refugee', side: 'R', text: '나리, 저희 피란선들도 뒤에 줄지어 서겠습니다. 멀리서 보면 수군처럼 보이지 않겠습니까.' },
      { who: 'yi_sunsin', side: 'L', text: '……고맙소. 허나 싸움이 시작되면 절대 앞으로 나오지 마시오.' },
      { who: 'narr', text: '【사료】 9월 15일 이순신은 장수들을 모아 「必死則生 必生則死(필사즉생 필생즉사)」를 말했다(『난중일기』). 피란선을 뒤에 벌여 세워 수군처럼 보이게 했다는 이야기도 전한다.' },
      { card: '1597년 9월 16일 아침 · 울돌목', bg: 'deck', tag: '사건: 사료 · 대사: 각색' },
      { who: 'song_hurip', side: 'R', text: '적이 옵니다! 셀 수가 없습니다…!' },
      { who: 'narr', text: '【사료】 이날은 [사리] 때라 물살이 아주 빨랐다. 처음에는 물살이 적에게 유리하게 흘렀다.' },
    ],
    mBattleStart: [
      { who: 'yi_sunsin', side: 'L', face: 'fierce', text: '닻을 내려라! 대장선은 물러서지 않는다!' },
      { who: 'an_wi', side: 'R', text: '(속마음) 저 많은 배를… 어떻게… 몸이, 움직이지 않는다…' },
      { who: 'narr', text: '【작전】 처음 두 턴 동안 다른 장수들은 겁에 질려 움직이지 못합니다(망설임). 이순신의 배 혼자 좁은 물목을 막아야 합니다. 3턴에는 적 선봉장 구루시마가 나타납니다. 물살은 처음엔 적 쪽에 유리하지만, 6턴쯤 바뀝니다. 적 선봉장 구루시마를 쓰러뜨리면 이깁니다.' },
    ],
    mKurushima: [
      { who: 'kurushima', side: 'R', text: '조선 수군이 고작 열두 척이라고? 형님의 원수를 갚을 때가 왔다! 내가 맨 앞에 선다!' },
      { who: 'narr', text: '【사료】 구루시마 미치후사의 형은 1592년 당포 해전에서 전사했다고 전한다.' },
    ],
    mResolve: [
      { who: 'yi_sunsin', side: 'L', face: 'fierce', text: '안위야! 네가 [군법]에 죽고 싶으냐? 물러가면 살 것 같으냐!' },
      { who: 'yi_sunsin', side: 'L', face: 'fierce', text: '김응함! 너는 [중군장]으로서 멀리 피해 대장을 구하지 않으니 죄를 어찌 면하랴. 당장 처형할 것이로되, 싸움이 급하니 먼저 공을 세우게 하리라!' },
      { who: 'an_wi', side: 'R', text: '……예! 어찌 감히 죽기를 아끼겠습니까! 모두 노를 저어라! 적진으로 간다!' },
      { who: 'narr', text: '【사료】 『난중일기』 9월 16일. 머뭇거리던 장수들이 이순신의 꾸짖음을 듣고 적진으로 뛰어들었다. (이제 모든 장수가 움직일 수 있습니다)' },
    ],
    mTide: [
      { who: 'an_wi', side: 'R', text: '통제사 영감! 물살이… 물살이 바뀌었습니다! 이제 적 쪽으로 흐릅니다!' },
      { who: 'yi_sunsin', side: 'L', face: 'fierce', text: '하늘이 돕는다. 지금이다, 모두 쳐라!' },
      { who: 'narr', text: '【사료】 처음 북서쪽으로 흐르던 물살이 점차 남동쪽으로 바뀌어 조선 수군에게 유리해졌다. (이제 물살 구역 안에서 아군 공격 +25%)' },
    ],
    mBossLow: [
      { who: 'kurushima', side: 'R', text: '이, 이럴 수가… 열두 척에… 우리 배가…!' },
    ],
    mVictory: [
      { who: 'narr', text: '【사료】 바다에 떠다니던 무늬 옷의 적장을 김돌손이 갈고리로 끌어올렸다. 항복한 왜인 준사가 "저것이 안골포(일본군 진지)에 있던 적장 마다시다"라고 외쳤다.' },
      { who: 'narr', text: '이순신은 적장이 쓰러졌음을 일본군에게 똑똑히 보였다. 선봉장을 잃은 것을 안 일본군의 기세가 크게 꺾였다.' },
      { who: 'narr', text: '결국 일본 함대는 31척을 잃고 물러났다. 조선 수군은 한 척도 잃지 않았다.' },
    ],
    mAfter: [
      { card: '1597년 9월 16일 밤 · 당사도', bg: 'camp_night', tag: '일기: 『난중일기』 9월 16일 · 대사: 각색' },
      { who: 'yi_sunsin', side: 'L', text: '(일기) 이것은 참으로 하늘이 도운 일이다(此實天幸 · 차실천행).' },
      { who: 'an_wi', side: 'R', text: '영감… 오늘 저는 처음에 물러서려 했습니다. 부끄럽습니다.' },
      { who: 'yi_sunsin', side: 'L', text: '두려움을 모르는 사람은 없소. 그대는 두려움을 이기고 돌아왔소. 그것이 용기요.' },
      { card: '1597년 10월 · 서해 바닷가', bg: 'camp_night', tag: '사건: 『난중일기』 · 대사: 각색' },
      { who: 'narr', text: '명량의 승리 한 달 뒤. 고향 아산에서 편지가 왔다. 겉봉에 「통곡」 두 글자가 적혀 있었다.' },
      { who: 'yi_sunsin', side: 'L', face: 'sad', text: '(일기) 막내아들 면이 적과 싸우다 죽었다 한다. ……하늘이 어찌 이리도 어질지 못한가. 내가 죽고 네가 살았어야 이치에 맞거늘.' },
      { who: 'yi_sunsin', side: 'L', face: 'sad', text: '(일기) 남들이 볼까 하여 소리 내어 울지도 못하고, 소금 굽는 사람의 집에 가서 울었다.' },
      { who: 'narr', text: '【사료】 [정유재란] 중 일본군이 아산에 쳐들어왔을 때 셋째 아들 이면이 싸우다 목숨을 잃었다. 이순신은 10월 14일 그 소식을 들었다(『난중일기』).' },
    ],

    /* ── 제6장 노량 ── */
    nPrologue: [
      { card: '1598년 7월 · 고금도 통제영', bg: 'tongje', tag: '사건: 사료 · 대사: 각색' },
      { who: 'narr', text: '1598년, 이순신은 고금도에 진을 치고 수군을 다시 일으켰다. 7월, 명나라 수군 [도독] 진린이 군사를 이끌고 왔다.' },
      { who: 'chen_lin', side: 'R', text: '조선의 장수가 바다에서 이겼다는 소문은 들었소. 허나 이제부터는 대명의 수군이 앞장설 것이오.' },
      { who: 'yi_sunsin', side: 'L', text: '도독께서 오시니 든든합니다. 싸움에서 세운 공은 모두 도독께 돌리겠습니다.' },
      { who: 'chen_lin', side: 'R', text: '……? (속마음) 공을 다투지 않는 장수라니. 이 사람, 보통 사람이 아니구나.' },
      { who: 'narr', text: '【사료】 진린은 처음에 조선 군사를 거칠게 대했지만, 이순신이 공을 양보하고 예를 다하자 마음을 열고 「이야(李爺, 이 어르신)」라 부르며 따랐다고 전한다.' },
      { card: '1598년 11월 · 순천 앞바다', bg: 'deck', tag: '사건: 사료 · 대사: 각색' },
      { who: 'narr', text: '8월, 일본의 도요토미 히데요시가 죽었다. 일본군은 조선에서 물러나려 했다. 순천 [왜교성]의 [고니시]는 바닷길이 막혀 빠져나가지 못하고 있었다.' },
      { who: 'chen_lin', side: 'R', text: '이 공, 고니시가 길만 열어 주면 조용히 물러가겠다고 하오. 어차피 떠날 적이오. 피를 더 흘릴 까닭이 있소?' },
      { who: 'yi_sunsin', side: 'L', text: '도독. 저들은 칠 년 동안 이 땅의 백성을 죽이고 끌고 갔습니다. 그냥 보내면, 또 올 것입니다. 저는 한 척도 그냥 보낼 수 없습니다.' },
      { who: 'narr', text: '【배경】 그 무렵 명나라 조정은 전쟁을 빨리 끝내고 자기 군사를 아끼려 했다. 진린도 그 뜻을 따라 싸움을 피하고 싶어 했다.' },
      { who: 'narr', text: '【사료】 고니시는 진린에게 뇌물을 보내 길을 열어 달라고 했고, 진린은 연락선 한 척을 내보냈다. 이순신이 이를 꾸짖었다. 연락을 받은 사천의 시마즈 요시히로가 500여 척을 이끌고 노량으로 향했다.' },
      { card: '1598년 11월 18일 밤 · 대장선 갑판', bg: 'noryang_deck', tag: '전하는 이야기 · 각색' },
      { who: 'yi_sunsin', side: 'L', text: '(하늘에 빌며) 이 원수를 갚을 수만 있다면, 죽어도 [여한]이 없겠습니다.' },
      { who: 'yi_wan', side: 'R', text: '숙부님, 바람이 찹니다. 조금이라도 쉬십시오.' },
      { who: 'yi_sunsin', side: 'L', text: '완아. 면이가 살아 있었다면 너와 비슷한 나이였겠구나. ……오늘 밤은 내 곁에 있거라.' },
      { who: 'yi_wan', side: 'R', text: '예, 숙부님. 끝까지 곁에 있겠습니다.' },
      { who: 'narr', text: '【전하는 이야기】 이순신이 싸움 전날 밤 배 위에서 하늘에 빌었다는 이야기가 『이충무공전서』 등에 전한다.' },
    ],
    nBattleStart: [
      { who: 'yi_sunsin', side: 'L', face: 'fierce', text: '적이 노량으로 들어온다! 북을 울려라! 한 척도 그냥 보내지 마라!' },
      { who: 'chen_lin', side: 'R', text: '명 수군도 나간다! 이야를 따르라!' },
      { who: 'narr', text: '【작전】 동쪽 좁은 물목(노량)에서 시마즈의 배가 계속 몰려옵니다. 진린의 배가 앞으로 나가 둘러싸이기 쉬우니 지켜 주세요. 시마즈가 크게 다치면 달아나고, 그러면 이깁니다.' },
    ],
    nChen: [
      { who: 'chen_lin', side: 'R', text: '으음, 적이 사방에서 붙는다! 누구 없느냐!' },
      { who: 'yi_sunsin', side: 'L', text: '도독이 둘러싸였다! 가서 구하라!' },
      { who: 'narr', text: '【사료】 싸움 중에 진린의 배가 적에게 둘러싸이자 이순신이 달려가 구해 냈다고 전한다.' },
    ],
    nShot: [
      { who: 'narr', text: '날이 밝아 올 무렵, [관음포] 쪽으로 달아나는 적을 뒤쫓던 대장선. 적의 총탄 하나가 이순신의 몸에 날아들었다.' },
      { who: 'yi_wan', side: 'R', text: '숙부님!!' },
      { who: 'yi_sunsin', side: 'L', face: 'sad', text: '싸움이 한창 급하다… 내가 죽었다는 말을… 하지 마라.' },
      { who: 'narr', text: '【사료】 「戰方急 愼勿言我死(전방급 신물언아사)」 — 싸움이 급하니 내가 죽었다는 말을 하지 말라.' },
      { who: 'yi_wan', side: 'R', text: '(눈물을 삼키며) ……북을 울려라! 더 크게! 통제사 영감께서 싸우고 계신다! 앞으로 나가라!' },
      { who: 'narr', text: '【전하는 이야기】 조카 이완이 숨진 숙부를 방패로 가리고, 대신 북을 치며 싸움을 이끌었다고 전한다. 명나라 장수 등자룡, 가리포첨사 이영남도 이 싸움에서 전사했다. (대장선은 이제 이완이 지휘합니다)' },
    ],
    nBossLow: [
      { who: 'shimazu', side: 'R', text: '조선 수군의 북소리가 그치지 않는다… 물러나라! 남은 배만이라도 살려야 한다!' },
    ],
    nVictory: [
      { who: 'narr', text: '해가 높이 떴을 때, 노량 바다에는 불타고 부서진 일본 배가 가득했다. 시마즈는 남은 배들을 이끌고 겨우 빠져나갔다.' },
      { who: 'chen_lin', side: 'R', text: '이겼다! 이야! 이야는 어디 계시오? 함께 이 승리를 기뻐합시다!' },
      { who: 'yi_wan', side: 'L', text: '……도독. 숙부께서는… 숙부께서는 이미…' },
      { who: 'chen_lin', side: 'R', text: '……!! (배 위에 주저앉으며) 이야… 죽은 뒤에도 나를 구했구려…' },
      { who: 'narr', text: '【사료】 진린은 이순신의 죽음을 듣고 배 위에 몸을 던지며 세 번이나 쓰러져 울었다고 전한다.' },
    ],
    nAfter: [
      { card: '1598년 11월 · 한양', bg: 'court', tag: '사건: 사료 · 속마음: 각색' },
      { who: 'narr', text: '【사료】 노량 해전이 있던 바로 그날(11월 19일), 유성룡은 반대파의 [탄핵]을 받아 벼슬에서 물러났다.' },
      { who: 'yu_seongryong', side: 'R', text: '(속마음, 며칠 뒤) 남쪽에서 소식이 왔다. 이겼다는 소식과… 그가 죽었다는 소식이 함께.' },
      { who: 'yu_seongryong', side: 'R', text: '(속마음) 일곱 단계를 뛰어넘게 한 것이 나였다. 그 사람을 지켜 주지 못한 것도 나였다. ……이제 남은 일은, 이 모든 것을 적어 남기는 것뿐이다.' },
      { who: 'narr', text: '【사료】 유성룡은 고향 안동으로 내려가 『징비록』을 썼다. "지난 잘못을 뉘우쳐 뒷날을 조심한다"는 뜻의 책이다.' },
      { card: '1598년 겨울 · 남쪽 바닷길', bg: 'road', tag: '사건: 사료 · 대사: 각색' },
      { who: 'narr', text: '이순신의 [상여]가 고향 아산으로 올라갈 때, 길가의 백성들이 수레를 붙잡고 울었다.' },
      { who: 'refugee', side: 'R', text: '나리가 계셔서… 우리가 살았습니다. 나리가 계셔서…' },
      { who: 'seonjo', side: 'L', text: '(속마음) ……짐은 끝내 그대에게 고맙다는 말 한마디를 바로 하지 못했구나.' },
      { who: 'narr', text: '【사료】 1604년 이순신은 권율·원균과 함께 [선무공신] 1등에 올랐다. 뒷날 「충무(忠武)」라는 [시호]를 받았다.' },
      { card: '그리고 오늘 · 남해 바닷가', bg: 'memorial', tag: '맺음' },
      { who: 'narr', text: '임진왜란 7년. 조선 수군은 바다를 지켰고, 그 바다 덕분에 나라는 버텼다.' },
      { who: 'narr', text: '남의 나라를 쳐들어온 전쟁은 잘못이었다. 그러나 그 전쟁 속 사람들은 한 가지 얼굴만 가진 악당이 아니었다. 두려움에 떤 임금, 공을 바란 장수, 지켜 주지 못한 벗, 끝까지 앞에 선 사람들. 모두 한 시대를 살아 낸 사람들이었다.' },
      { who: 'yi_sunsin', side: 'L', text: '(회상) 바다에 가을빛 저물었는데, 추위에 놀란 기러기 높이 떠가네. 근심스러운 마음에 잠 못 드는 밤, 새벽달만 활과 칼을 비추네.' },
      { who: 'narr', text: '【사료】 이순신의 시 「한산도야음(한산섬의 밤에 읊다)」.' },
      { who: 'narr', text: '— 이순신전 끝 — 함께 바다를 건너 주셔서 고맙습니다.' },
    ],
  });

  /* ── 사료 카드 ── */
  Object.assign(D.sourceCards, {
    busan: {
      title: '실제 역사는? — 부산포 해전',
      lines: [
        '때: 1592년(선조 25) 음력 9월 1일, 곳: 부산포(일본 수군의 본거지)',
        '조선: 이순신·이억기·원균의 수군 160여 척. 8월 24일 출전, 가는 길에 화준구미·다대포·서평포·절영도에서 적선 24척을 불태움',
        '일본: 부산포 선창 동쪽에 470여 척이 늘어서 있었음. 군사들은 배에서 내려 산 위에서 조총을 쏨',
        '결과: 적선 100여 척을 불태우고 부숨. 조선은 전사 6명, 부상 25명',
        '녹도만호 정운이 앞장서 싸우다 전사했다. 이순신은 제문을 지어 슬퍼했다.',
        '뭍의 적을 칠 육군이 없어 배를 깨뜨린 뒤 물러났다.',
      ],
      game: '게임 속 각색: 정박한 배·조총대 배치, 「녹도 깃발」 보물, 정운과 송희립의 밤 대화는 게임을 위해 만든 것입니다.',
      source: '출처: 한국민족문화대백과사전 「부산포해전」, 이순신 「부산파왜병장」·「제정운문」 요약.',
    },
    chilcheon: {
      title: '실제 역사는? — 칠천량 해전',
      lines: [
        '때: 1597년(선조 30) 음력 7월 15일, 곳: 거제도 북쪽 칠천량',
        '배경: 일본의 이간책으로 이순신이 붙잡히고 원균이 통제사가 됨. 도원수 권율은 출전을 미룬 원균에게 곤장을 침',
        '경과: 원균의 삼도 수군 160여 척이 부산 근해에서 시달리고, 가덕도에서 400여 명을 잃은 뒤 칠천량에서 쉬다가 도도·와키자카·가토의 기습을 받음',
        '결과: 원균은 뭍에 올랐다가 전사, 이억기·최호도 전사. 배설이 판옥선 12척을 이끌고 물러남',
        '의의: 임진왜란에서 조선 수군이 크게 진 유일한 해전. 일본이 남해 바닷길을 차지했다.',
        '조정은 7월 하순 백의종군하던 이순신을 다시 삼도수군통제사로 삼았다(이순신은 8월 3일 교서를 받음).',
      ],
      game: '게임 속 각색: 탈출 칸, 배설의 속마음, 인물의 마지막 말은 각색입니다. 실제 배설이 어떻게 물러났는지에 대해서는 평가가 엇갈립니다.',
      source: '출처: 한국민족문화대백과사전 「칠천량해전」 요약. 인물의 대사와 속마음은 각색입니다.',
    },
    myeongnyang: {
      title: '실제 역사는? — 명량 해전',
      lines: [
        '때: 1597년(선조 30) 음력 9월 16일, 곳: 진도와 해남 사이 울돌목(명량)',
        '조선: 전선 12척(뒤에 1척이 더해져 13척이라고도 함), 일본: 어란포를 떠난 133척',
        '울돌목: 가장 좁은 곳 폭 약 293m, 사리 때 물살이 매우 빠름. 처음엔 적에게, 나중엔 조선에 유리하게 물살이 바뀜',
        '머뭇거리던 안위·김응함을 이순신이 꾸짖자 적진으로 뛰어듦(『난중일기』)',
        '결과: 적선 31척 격파, 적 선봉장 마다시(구루시마 미치후사로 봄) 전사. 일본 함대 물러남',
        '의의: 서해를 거쳐 한강으로 올라가려던 일본군의 길목을 막음',
      ],
      game: '게임 속 각색: 망설임 2턴, 물살 바뀌는 턴, 피란선 배치, 장수 능력치는 게임을 위해 만든 것입니다.',
      source: '출처: 한국민족문화대백과사전 「명량대첩」, 이순신 『난중일기』 1597년 9월 15·16일 요약.',
    },
    noryang: {
      title: '실제 역사는? — 노량 해전',
      lines: [
        '때: 1598년(선조 31) 음력 11월 18~19일, 곳: 남해도와 하동 사이 노량',
        '조·명 연합 수군 200여 척(이순신·진린) ↔ 순천의 고니시를 구하러 온 시마즈 등의 일본 배 500여 척',
        '결과: 일본 배 200여 척이 불타거나 부서지고 100여 척이 붙잡힘. 남은 배는 막다른 관음포로 몰려 큰 피해를 입고, 일부만 바깥 바다로 빠져나감',
        '이순신은 달아나는 적을 쫓다 총탄에 맞아 전사: "싸움이 급하니 내가 죽었다는 말을 하지 말라"',
        '명 장수 등자룡, 가리포첨사 이영남, 낙안군수 방덕룡도 전사',
        '의의: 7년 전쟁(임진왜란·정유재란)의 마지막 큰 싸움',
      ],
      game: '게임 속 각색: 노량에 나간 조선 장수 구성, 이완이 대장선을 지휘하는 방식, 진린 구출 시점은 게임에 맞춰 바꾼 것입니다. 이완의 이야기와 전날 밤 기도는 『이충무공전서』 등에 전하는 이야기입니다.',
      source: '출처: 한국민족문화대백과사전 「노량해전」, 『선조실록』, 『이충무공전서』 요약.',
    },
  });

  /* ── 퀴즈 ── */
  Object.assign(D.quiz, {
    busan: [
      { q: '부산포 해전 때 일본 배들은 어디에 있었나요?', a: ['넓은 바다 한가운데', '부산포 선창에 줄지어 매여 있었다', '서해 바다'], ok: 1, reward: '군량', why: '부산포 선창 동쪽에 470여 척이 늘어서 있었고, 군사들은 산 위에서 조총을 쏘았습니다.' },
      { q: '부산포 해전에서 앞장서 싸우다 전사한 녹도만호는?', a: ['정운', '권준', '이억기'], ok: 0, reward: '인삼차', why: '정운은 1592년 출전을 강하게 주장했고, 부산포에서 전사했습니다.' },
      { q: '이순신이 부산포에서 배를 깨뜨린 뒤 뭍으로 오르지 않은 까닭은?', a: ['비가 와서', '뭍의 적을 칠 육군이 없었기 때문에', '일본이 항복해서'], ok: 1, reward: '군량', why: '수군만으로는 산 위 진지의 적을 칠 수 없었습니다.' },
      { q: '1592년 조선 수군의 승리가 중요한 까닭은?', a: ['일본이 바닷길로 군량을 나르지 못하게 되었다', '일본 본토를 차지했다', '전쟁이 바로 끝났다'], ok: 0, reward: '인삼차', why: '바다를 지킨 덕분에 일본의 수륙병진 계획이 무너졌습니다.' },
    ],
    chilcheon: [
      { q: '1597년 이순신이 붙잡혀 간 뒤 삼도수군통제사가 된 사람은?', a: ['원균', '배설', '권율'], ok: 0, reward: '군량', why: '원균이 통제사가 되었고, 칠천량에서 전사했습니다.' },
      { q: '옥에 갇힌 이순신을 살려 달라는 글(신구차)을 올린 신하는?', a: ['정탁', '유성룡', '이항복'], ok: 0, reward: '인삼차', why: '판중추부사 정탁이 신구차를 올렸고, 이순신은 백의종군하게 되었습니다.' },
      { q: '칠천량에서 판옥선 12척을 이끌고 물러난 장수는?', a: ['이억기', '배설', '최호'], ok: 1, reward: '군량', why: '경상우수사 배설이 12척을 이끌고 물러났고, 이 배들이 명량의 밑천이 되었습니다.' },
      { q: '"지금 신에게는 아직 열두 척의 배가 있습니다"는 무엇에 대한 대답이었나요?', a: ['수군을 없애고 육지에서 싸우라는 조정의 말', '일본의 항복 요구', '명나라의 도움 제안'], ok: 0, reward: '인삼차', why: '이순신은 수군을 없애면 적이 서해로 올라온다며 반대했습니다.' },
    ],
    myeongnyang: [
      { q: '명량 해전이 벌어진 좁은 물길의 우리말 이름은?', a: ['견내량', '울돌목', '노량'], ok: 1, reward: '군량', why: '바닷물이 울면서 돈다고 해서 울돌목이라 합니다.' },
      { q: '명량에서 조선 수군의 배는 몇 척이었나요?', a: ['약 12~13척', '약 55척', '약 160척'], ok: 0, reward: '인삼차', why: '칠천량에서 남은 12척(뒤에 1척 더)으로 133척과 싸웠습니다.' },
      { q: '"살고자 하면 죽고, 죽고자 하면 산다"는 말과 관계 깊은 것은?', a: ['명량 해전 전날 이순신의 말', '한산도 대첩 뒤 선조의 말', '노량에서 진린의 말'], ok: 0, reward: '군량', why: '9월 15일 이순신이 장수들에게 한 말로 『난중일기』에 적혀 있습니다.' },
      { q: '명량에서 조선 수군에게 유리하게 작용한 자연 조건은?', a: ['짙은 안개', '물살의 방향이 바뀐 것', '큰 눈'], ok: 1, reward: '인삼차', why: '처음엔 적에게 유리하던 물살이 남동쪽으로 바뀌며 조선에 유리해졌습니다.' },
    ],
    noryang: [
      { q: '노량 해전에서 이순신과 함께 싸운 명나라 수군 도독은?', a: ['진린', '이여송', '등자룡'], ok: 0, reward: '군량', why: '진린은 1598년 고금도에서 합류했습니다. 등자룡은 그 밑의 장수였습니다.' },
      { q: '이순신이 남긴 마지막 말로 알맞은 것은?', a: ['"싸움이 급하니 내가 죽었다는 말을 하지 말라"', '"이제 집으로 돌아가자"', '"명나라에 알려라"'], ok: 0, reward: '인삼차', why: '戰方急 愼勿言我死 — 싸움이 끝날 때까지 군사들이 흔들리지 않게 하려 했습니다.' },
      { q: '노량 해전이 있던 날 벼슬에서 물러난 사람으로, 『징비록』을 쓴 사람은?', a: ['유성룡', '원균', '정탁'], ok: 0, reward: '군량', why: '유성룡은 같은 날 파직되어 고향에서 『징비록』을 썼습니다.' },
      { q: '노량 해전의 의미로 알맞은 것은?', a: ['임진왜란의 첫 싸움', '7년 전쟁의 마지막 큰 싸움', '조선 수군이 진 싸움'], ok: 1, reward: '인삼차', why: '노량 해전으로 정유재란이 끝났습니다.' },
    ],
  });

  /* ── 장(章) 목록: 진행 순서 ── */
  D.chapters = [
    { id: 'hansan', title: '제1장 한산도 대첩', date: '1592년 7월 8일' },
    { id: 'angolpo', title: '제2장 안골포 해전', date: '1592년 7월 10일', map: 'angolpo', prologue: 'aPrologue', bg0: 'jp_camp', after: 'aAfter',
      council: { q: '안골포 포구 안의 적을 어떻게 칠까?', opts: [{ label: '한산도처럼 판옥선 몇 척으로 꾀어낸다', v: 'lure', scene: 'aPlanLure', note: '먼저 꾀어내 보기 → 교대 공격 (실제 이순신이 한 순서)' }, { label: '처음부터 장수들이 번갈아 포구에 들어가 친다', v: 'rotate', scene: 'aPlanRotate', note: '처음부터 교대 공격' }] },
      choice: { title: '남은 적선을 어떻게 할까?', text: '포구 안에 일본 배 몇 척이 남았다. 배를 버린 왜병들은 산속에 숨어 있다.', opts: [{ label: '남은 배까지 모두 불태운다', v: 'burn', scene: 'aBurn', note: '모두 불태움 (실제와 다름)' }, { label: '몇 척을 남겨 두고 포구 밖으로 물러난다', v: 'leave', scene: 'aLeave', note: '배 몇 척을 남기고 물러남 (실제와 같음)' }] } },
    { id: 'busan', title: '제3장 부산포 해전', date: '1592년 9월 1일', map: 'busan', prologue: 'bPrologue', bg0: 'base', after: 'bAfter',
      council: { q: '산 위 조총대와 선창의 배, 무엇부터 칠까?', opts: [{ label: '긴 줄로 들어가 선창의 배부터 깨뜨린다', v: 'line', scene: 'bPlanLine', note: '선창의 배부터 (실제 이순신의 선택)' }, { label: '산 위 조총대부터 잠재운다', v: 'guns', scene: 'bPlanGuns', note: '조총대부터 (실제와 다른 선택)' }] } },
    { id: 'chilcheon', title: '제4장 칠천량 해전', date: '1597년 7월 15일', map: 'chilcheon', prologue: 'cPrologue', bg0: 'tongje', after: 'cAfter', fixed: true },
    { id: 'myeongnyang', title: '제5장 명량 해전', date: '1597년 9월 16일', map: 'myeongnyang', prologue: 'mPrologue', bg0: 'byeokpa', after: 'mAfter', fixed: true },
    { id: 'noryang', title: '제6장 노량 해전 (마지막 장)', date: '1598년 11월 19일', map: 'noryang', prologue: 'nPrologue', bg0: 'tongje', after: 'nAfter', final: true },
  ];

  /* ── 이벤트 맵 무대: 인물이 설 자리(그림 너비·높이에 대한 비율) ── */
  // x, y: 인물이 서는 자리(그림 너비·높이의 비율), ex: 곁에 선 병사의 자리
  D.stage = {
    court: { x: 0.5, y: 0.66, ex: [] }, base: { x: 0.42, y: 0.58, ex: [[0.25, 0.47], [0.6, 0.47]] }, base_night: { x: 0.42, y: 0.58, ex: [[0.25, 0.47], [0.6, 0.47]] },
    deck: { x: 0.5, y: 0.55, ex: [[0.36, 0.45], [0.83, 0.4]] }, camp_night: { x: 0.5, y: 0.62 }, flee: { x: 0.5, y: 0.8 }, uiju: { x: 0.5, y: 0.62 },
    jp_camp: { x: 0.42, y: 0.52, extra: 'ashigaru', ex: [[0.26, 0.54], [0.565, 0.54]] }, after: { x: 0.5, y: 0.55, ex: [] },
    prison: { x: 0.45, y: 0.6, extra: 'soldier', ex: [[0.24, 0.63], [0.68, 0.52]] }, road: { x: 0.43, y: 0.62 }, tongje: { x: 0.56, y: 0.55, extra: 'soldier', ex: [[0.47, 0.42]] },
    byeokpa: { x: 0.42, y: 0.5, extra: 'soldier' }, noryang_deck: { x: 0.47, y: 0.58 }, memorial: { x: 0.52, y: 0.67 },
  };
})(typeof window !== 'undefined' ? window : globalThis);
