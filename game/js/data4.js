/* 이순신전 — 막간 「행주대첩」 (2026-12-22 추가)
   이순신이 바다를 지키는 동안 육지에서 벌어진 싸움. 게임의 첫 육전.
   7대로 나뉜 공격 순서·이중 목책·재 주머니·화살 실은 배는 사료, 대사와 턴 배치는 각색. */
(function (G) {
  const D = G.DATA;

  /* ── 육지 지형 ── */
  const land = (name, foot, horse, cart, o) => ({ name, land: true, cost: { big: 99, small: 99, land: 99, foot, horse, cart }, ...(o || {}) });
  Object.assign(D.terrain, {
    F: land('들판', 1, 1, 1),
    T: land('솔숲', 2, 3, 99),
    H: land('산비탈', 2, 2, 3),
    E: land('성안 언덕', 1, 1, 1),
    C: land('벼랑', 99, 99, 99),
    W: land('한강', 99, 99, 99),
    K: land('목책', 99, 99, 99),
    G: land('목책 문', 1, 2, 1),
    A: land('무너진 목책', 2, 2, 2),
    M: land('군막', 1, 1, 1, { recover: 15 }),
    B: land('본진 깃발', 1, 1, 1, { recover: 10 }),
  });
  const JF = { E: 110, G: 110, M: 110, B: 115, H: 100, F: 95, T: 100, A: 100 }, NF = { F: 100, H: 90, T: 105, E: 100, G: 90, A: 90, M: 100, B: 100 };
  Object.assign(D.terrainFit, { j_foot: JF, j_monk: { ...JF, H: 110, T: 110 }, j_bow: JF, j_cart: { ...JF, H: 85, T: 85 }, n_foot: NF, n_gun: NF, n_horse: { ...NF, F: 110, H: 80, T: 80, E: 90 } });

  /* ── 육지 병과 ── */
  Object.assign(D.classes, {
    sunchalsa: { name: '순찰사', line: ['순찰사', '도원수'], family: 'j_foot', size: 'foot', move: 4, range: [1, 1], atkType: 'blade', hp: [112, 5], grade: 'ABACA', weapon: '환도', armor: '두정갑', mod: { atk: 1.05, def: 1.1, spi: 1.0, agi: 0.9, mor: 1.15 }, strat: ['사기진작', '물 끼얹기'] },
    seungbyeong: { name: '승병장', line: ['승병장'], family: 'j_monk', size: 'foot', move: 5, range: [1, 1], atkType: 'blade', hp: [104, 5], grade: 'ABBBA', weapon: '언월도', armor: '승복', mod: { atk: 1.1, def: 1.0, spi: 1.0, agi: 1.05, mor: 1.1 }, strat: ['재 뿌리기', '사기진작'] },
    pocha: { name: '화포장', line: ['화포장'], family: 'j_cart', size: 'cart', move: 3, range: [2, 4], atkType: 'pao', sprite: 'j_pao', hp: [88, 4.2], grade: 'ABBCB', weapon: '현자총통', armor: '방패수레', mod: { atk: 1.0, def: 0.9, spi: 1.1, agi: 0.8, mor: 1.0 }, strat: ['진천뢰'] },
    hwacha: { name: '화차대', line: ['화차대'], family: 'j_cart', size: 'cart', move: 3, range: [2, 3], atkType: 'volley', hp: [84, 4], grade: 'ACBCB', weapon: '화차', armor: '방패수레', mod: { atk: 1.0, def: 0.85, spi: 0.8, agi: 0.9, mor: 1.0 }, strat: [] },
    gungsu: { name: '궁수대', line: ['궁수대'], family: 'j_bow', size: 'foot', move: 4, range: [2, 3], atkType: 'arrow', hp: [82, 4], grade: 'BCBAB', weapon: '각궁', armor: '피갑', mod: { atk: 1.0, def: 0.85, spi: 0.8, agi: 1.1, mor: 1.0 }, strat: [] },
    n_yari: { name: '창 부대', line: ['창 부대'], family: 'n_foot', size: 'foot', move: 4, range: [1, 1], atkType: 'blade', hp: [84, 4], grade: 'BCBBB', weapon: '장창', armor: '동환갑', mod: { atk: 1.0, def: 0.95, spi: 0.7, agi: 1.0, mor: 1.0 }, strat: [] },
    n_teppo: { name: '조총 부대', line: ['조총 부대'], family: 'n_gun', size: 'foot', move: 4, range: [1, 2], atkType: 'gun', hp: [74, 3.6], grade: 'BCCBB', weapon: '조총', armor: '동환갑', mod: { atk: 0.95, def: 0.8, spi: 0.7, agi: 1.0, mor: 1.0 }, strat: [] },
    n_kiba: { name: '기마대', line: ['기마대'], family: 'n_horse', size: 'horse', move: 6, range: [1, 1], atkType: 'blade', hp: [82, 4], grade: 'BCBAB', weapon: '왜도', armor: '동환갑', mod: { atk: 1.05, def: 0.85, spi: 0.7, agi: 1.15, mor: 1.0 }, strat: [] },
    n_taisho: { name: '무장', line: ['무장'], family: 'n_horse', size: 'horse', move: 4, range: [1, 2], atkType: 'gun', hp: [98, 4.8], grade: 'ABABA', weapon: '조총', armor: '당세구족', mod: { atk: 1.0, def: 1.0, spi: 0.9, agi: 0.9, mor: 1.05 }, strat: [] },
  });
  const AF = D.affinity;
  AF.blade = { j_foot: 1, j_monk: 0.95, j_bow: 1.25, j_cart: 1.35, n_foot: 1, n_gun: 1.25, n_horse: 0.95 };
  AF.volley = { n_foot: 1.4, n_gun: 1.25, n_horse: 1.2 };
  AF.pao = { n_foot: 1.15, n_gun: 1.2, n_horse: 1.1 };
  Object.assign(AF.arrow, { n_foot: 1.0, n_gun: 1.15, n_horse: 1.3 });
  Object.assign(AF.gun, { j_foot: 0.95, j_monk: 1.1, j_bow: 0.95, j_cart: 0.8 });
  Object.assign(D.atkTypeName, { blade: '백병전', volley: '화차 일제 사격', pao: '포격' });

  Object.assign(D.strategies, {
    '재 뿌리기': { mp: 6, range: 2, target: 'enemy', kind: 'smoke', desc: '허리에 찬 재 주머니를 던져 적의 눈을 가린다. 그 적과 둘레 1칸 적의 명중률이 떨어진다(2턴). 실제 행주산성에서 쓴 방법이다.' },
    '진천뢰': { mp: 8, range: 4, target: 'enemy', kind: 'damage', power: 0.75, alpha: 1.0, vs: { n_foot: 1.15, n_gun: 1.15 }, desc: '날아가 땅에 떨어진 뒤 터지는 포탄. 뭉쳐 있는 적에게 강하다.' },
    '물 끼얹기': { mp: 5, range: 2, target: 'ally', kind: 'heal', power: 0.8, desc: '길어 둔 물로 불을 끄고 다친 이를 돌본다. 병력을 회복한다.' },
  });
  for (const [k, b] of Object.entries({ '환도': 4, '언월도': 4, '화차': 4, '장창': 3 })) D.items[k] = { kind: 'gear', base: b, per: 4 };
  for (const [k, b] of Object.entries({ '두정갑': 5, '승복': 3, '방패수레': 4, '피갑': 3, '동환갑': 3, '당세구족': 4 })) D.items[k] = { kind: 'gear', base: b, per: 4 };
  D.items['화차 도면'] = { kind: 'acc', bonus: { atk: 5, spi: 5 }, desc: '✦보물(장신구). 행주산성에서 쓴 화차의 도면. 공격 +5, 정신 +5. 행주대첩을 마치면 얻는다.' };

  /* ── 사람들 ── */
  const taisho = (name, lv, st, portrait, note) => ({ name, cls: 'n_taisho', lv, role: 'officer', st, portrait, note, sp: 'samurai' });
  Object.assign(D.officers, {
    gwon_yul: { name: '권율', cls: 'sunchalsa', lv: 13, st: [84, 82, 94, 68, 84], portrait: 'p_gwon_yul', sp: 'general', note: '전라도 순찰사. 이치에서 일본군을 막아 전라도를 지켰고, 행주산성에서 크게 이긴 뒤 도원수가 되었다.', strat: [] },
    jo_gyeong: { name: '조경', cls: 'pocha', lv: 12, st: [76, 80, 80, 62, 70], portrait: 'p_jo_gyeong', sp: 'officer', note: '조방장. 행주산성에 자리를 잡고 이중 목책을 세우자고 한 장수. 화포로 구로다 부대의 누대를 부쉈다.' },
    cheoyeong: { name: '처영', cls: 'seungbyeong', lv: 12, st: [84, 74, 76, 78, 80], portrait: 'p_cheoyeong', sp: 'monk', note: '승병을 이끈 스님. 서산대사 휴정의 제자로, 행주산성에서 승병 1,000명과 함께 서북쪽을 지켰다.' },
    jeong_geol: { name: '정걸', portrait: 'p_jeong_geol', sp: 'oldadmiral', note: '충청수사. 여든 가까운 나이의 노장. 전쟁 초에는 전라좌수영 조방장으로 이순신을 도왔고, 행주산성에 배로 화살을 실어 왔다.' },
    haengju_woman: { name: '행주 아낙', portrait: 'p_haengju_woman', sp: 'woman', note: '✦게임 각색: 돌을 나른 백성들을 대표하는 인물. 이름은 전하지 않는다.' },
    hwacha_unit: { name: '화차대', cls: 'hwacha', lv: 11, st: [76, 50, 66, 62, 66], portrait: null, generic: true, note: '여러 총통을 한꺼번에 쏘는 수레. 변이중이 만든 화차가 행주산성에서 쓰였다고 전한다.' },
    bow_unit: { name: '전라도 궁수대', cls: 'gungsu', lv: 11, st: [74, 50, 66, 76, 66], portrait: null, generic: true, note: '권율을 따라 전라도에서 올라온 활 부대.' },
    monk_unit: { name: '승병대', cls: 'seungbyeong', lv: 11, st: [76, 56, 70, 72, 72], portrait: null, generic: true, note: '처영이 이끄는 스님 부대.' },
    konishi: taisho('고니시 유키나가', 13, [80, 80, 78, 74, 70], 'p_konishi', '일본군 제1대를 이끈 장수. 평양까지 올라갔다가 명·조선 연합군에게 져 한양으로 물러나 있었다.'),
    ishida: taisho('이시다 미쓰나리', 12, [66, 88, 72, 66, 62], 'p_ishida', '제2대를 이끈 장수. 싸움보다 군량과 행정 일에 뛰어났다.'),
    kuroda: taisho('구로다 나가마사', 13, [84, 76, 82, 72, 72], 'p_kuroda', '제3대를 이끈 장수. 높은 누대를 세워 성안으로 조총을 쏘게 했다.'),
    ukita: taisho('우키타 히데이에', 14, [82, 72, 82, 72, 78], 'p_ukita', '행주산성을 공격한 일본군의 총대장. 스무 살 남짓한 젊은 나이였고, 앞장서 싸우다 크게 다쳤다.'),
    kikkawa: taisho('깃카와 히로이에', 13, [80, 74, 78, 70, 70], 'p_kikkawa', '제5대를 이끈 장수. 불로 목책을 태우려 했다.'),
    motoyasu: taisho('모리 모토야스', 13, [78, 66, 76, 72, 70], 'p_motoyasu', '제6대를 이끈 장수.'),
    kobayakawa: taisho('고바야카와 다카카게', 14, [78, 88, 86, 64, 80], 'p_kobayakawa', '제7대를 이끈 예순 살 노장. 벽제관에서 명나라 군대를 물리친 장수로, 마지막에 서북쪽을 뚫고 들어왔다.'),
    n_yari: { name: '일본 창 부대', cls: 'n_yari', lv: 11, role: 'grunt', st: [70, 40, 62, 64, 58], portrait: 'p_ashigaru' },
    n_teppo: { name: '일본 조총 부대', cls: 'n_teppo', lv: 11, role: 'grunt', st: [70, 42, 58, 66, 58], portrait: 'p_ashigaru' },
    n_kiba: { name: '일본 기마 선봉', cls: 'n_kiba', lv: 11, role: 'grunt', st: [74, 40, 60, 72, 62], portrait: 'p_ashigaru' },
  });

  Object.assign(D.glossary, {
    '행주산성': '한강 북쪽 덕양산에 있는 산성. 지금의 경기도 고양시에 있다.',
    '목책': '통나무를 박아 만든 울타리. 행주산성에는 안팎 두 겹으로 세웠다.',
    '화차': '수레 위에 총통이나 신기전을 여러 개 얹어 한꺼번에 쏘는 무기.',
    '비격진천뢰': '속에 화약과 쇳조각을 넣어, 날아가 떨어진 뒤 터지는 포탄.',
    '수차석포': '바퀴를 돌려 돌을 잇따라 날리는 무기.',
    '승병': '나라를 지키려고 싸움에 나선 스님들.',
    '조방장': '으뜸 장수를 도와 싸우는 장수.',
    '순찰사': '전쟁 때 한 도의 군사 일을 맡아 살피던 벼슬.',
    '배수진': '강이나 바다를 등지고 치는 진. 물러날 곳이 없어 죽기로 싸우게 된다.',
    '벽제관': '한양 북쪽에 있던 역관. 1593년 1월 27일, 이곳에서 명나라 군대가 일본군에게 졌다.',
    '누대': '적진을 내려다보며 쏘려고 높이 세운 대.',
    '웅포': '지금의 경상남도 창원시 진해구에 있는 포구. 1593년 2~3월 이순신이 여러 번 공격했다.',
    '백병전': '창과 칼로 바로 맞붙어 싸우는 것.',
  });

  /* ── 맵 ── */
  D.maps.haengju = {
    title: '행주대첩', date: '1593년(선조 26) 음력 2월 12일',
    land: true, guest: true, autoLevel: true, defaultLvBonus: 1, scaleFresh: 2, enemyBoost: { easy: 0.8, normal: 0.85, hard: 0.8 },
    image: 'assets/maps/haengju.png', w: 21, h: 14,
    grid: ['TTTTTTTTTTFFFFTTTTTTT', 'TTTFFTFTTFFFFFFTTTTTT', 'TTHHFFFFFFFFFFFFFFTTT', 'TTFTTFFFFFFFFFFFFFFTT', 'TFFFFFHHHFFFHHHFFFFFT', 'FFHKKKKKKKGKKKKKKKKFT', 'FFHKEEMEEEEEEEEMEEKHF', 'FFHKEEEEEEEEEEEEEEGHF', 'FFHGEEEKKKKGKKKEEEKHF', 'TTHKEEEKEMEEMEKEEEKTT', 'TTHKEEEKEEBEEEKEEEKTT', 'CCCCCCCCCCCCCCCCCCCCC', 'WWWWWWWWWWWWWWWWWWWWW', 'WWWWWWWWWWWWWWWWWWWWW'],
    turnLimit: 12, hold_turns: 12, earlyTurn: 12, weather: '새벽', noLure: true,
    leader: 'gwon_yul', guard: 'gwon_yul', base: { x: 10, y: 10 },
    win: '12턴이 끝날 때까지 행주산성 지키기 (또는 몰려온 적을 모두 물리치기)', lose: '권율이 물러남 / 적이 본진 깃발을 차지함',
    bonus: ['화차대·궁수대·승병대 한 부대도 잃지 않기', '적 장수 5명 이상 물리치기'],
    units: [
      { id: 'gwon_yul', side: 'player', x: 10, y: 7 },
      { id: 'jo_gyeong', side: 'player', x: 11, y: 7 },
      { id: 'cheoyeong', side: 'player', x: 4, y: 8 },
      { id: 'monk_unit', side: 'player', x: 5, y: 7, uid: 'jm1' },
      { id: 'hwacha_unit', side: 'player', x: 9, y: 6, uid: 'jh1' },
      { id: 'hwacha_unit', side: 'player', x: 16, y: 7, uid: 'jh2' },
      { id: 'bow_unit', side: 'player', x: 12, y: 6, uid: 'jb1' },
      { id: 'bow_unit', side: 'player', x: 7, y: 6, uid: 'jb2' },
      // 제1대
      { id: 'konishi', side: 'enemy', x: 10, y: 1 },
      { id: 'n_kiba', side: 'enemy', x: 9, y: 2, uid: 'n1a' },
      { id: 'n_kiba', side: 'enemy', x: 11, y: 2, uid: 'n1b' },
      { id: 'n_yari', side: 'enemy', x: 8, y: 1, uid: 'n1c' },
      { id: 'n_teppo', side: 'enemy', x: 12, y: 1, uid: 'n1d' },
      // 제2대
      { id: 'ishida', side: 'enemy', x: 18, y: 2, spawnTurn: 3, scene: 'hWave2' },
      { id: 'n_yari', side: 'enemy', x: 17, y: 3, spawnTurn: 3, uid: 'n2a' },
      { id: 'n_teppo', side: 'enemy', x: 19, y: 3, spawnTurn: 3, uid: 'n2b' },
      // 제3대
      { id: 'kuroda', side: 'enemy', x: 7, y: 1, spawnTurn: 4, scene: 'hWave3' },
      { id: 'n_teppo', side: 'enemy', x: 6, y: 2, spawnTurn: 4, uid: 'n3a' },
      { id: 'n_teppo', side: 'enemy', x: 8, y: 2, spawnTurn: 4, uid: 'n3b' },
      // 제4대
      { id: 'ukita', side: 'enemy', x: 10, y: 0, spawnTurn: 6, scene: 'hWave4' },
      { id: 'n_yari', side: 'enemy', x: 9, y: 1, spawnTurn: 6, uid: 'n4a' },
      { id: 'n_yari', side: 'enemy', x: 11, y: 1, spawnTurn: 6, uid: 'n4b' },
      // 제5대
      { id: 'kikkawa', side: 'enemy', x: 15, y: 2, spawnTurn: 7 },
      { id: 'n_yari', side: 'enemy', x: 14, y: 2, spawnTurn: 7, uid: 'n5a' },
      { id: 'n_teppo', side: 'enemy', x: 16, y: 3, spawnTurn: 7, uid: 'n5b' },
      // 제6대
      { id: 'motoyasu', side: 'enemy', x: 1, y: 5, spawnTurn: 9, scene: 'hWave6' },
      { id: 'n_yari', side: 'enemy', x: 1, y: 6, spawnTurn: 9, uid: 'n6a' },
      { id: 'n_yari', side: 'enemy', x: 1, y: 7, spawnTurn: 9, uid: 'n6b' },
      // 제7대
      { id: 'kobayakawa', side: 'enemy', x: 1, y: 3, spawnTurn: 10 },
      { id: 'n_yari', side: 'enemy', x: 2, y: 4, spawnTurn: 10, uid: 'n7a' },
      { id: 'n_kiba', side: 'enemy', x: 2, y: 3, spawnTurn: 10, uid: 'n7b' },
      { id: 'n_teppo', side: 'enemy', x: 3, y: 3, spawnTurn: 10, uid: 'n7c' },
    ],
    treasures: [{ x: 17, y: 10, item: '인삼차', hint: '성안 동남쪽 구석에 약초 꾸러미를 두었다는 소문' }],
    events: [
      { id: 'fire', turn: 7, scene: 'hFire', act: [['tile', '13,5', 'A'], ['tile', '14,5', 'A']] },
      { id: 'breach', turn: 10, scene: 'hBreach', act: [['tile', '3,6', 'A'], ['tile', '7,9', 'A']] },
      { id: 'stones', turn: 11, scene: 'hStones', act: [['supply', null, 0.2]] },
      { id: 'ships', turn: 12, scene: 'hShips', act: [['supply', null, 0.3], ['morale']] },
    ],
    awards: ['화차 도면'],
    scenes: { start: 'hBattleStart', victory: 'hVictory', bossLow: 'hNone' },
  };

  /* ── 대본 ── */
  Object.assign(D.scenes, {
    hNone: [],
    hPrologue: [
      { card: '막간 · 육지의 싸움', bg: 'deck', tag: '1593년 2월 · 웅포 앞바다' },
      { who: 'narr', text: '해가 바뀌어 1593년 2월. 이순신은 [웅포]에 숨은 왜선을 치려고 다시 바다로 나와 있었다.' },
      { who: 'song_hurip', side: 'R', text: '사또, 명나라 군대가 평양을 되찾았으나 [벽제관]에서 져 물러났다 합니다. 한양에는 왜군이 구름처럼 모여 있습니다.' },
      { who: 'yi_sunsin', side: 'L', text: '육지에서는 전라도 순찰사 권율 영감이 한양 가까이 올라가 계시오. 우리가 바닷길을 막는 동안, 그분은 땅에서 버티고 계시오.' },
      { who: 'yi_sunsin', side: 'L', text: '(속마음) 전라도에서 함께 떠난 군사들이다. 부디 무사하기를.' },
      { who: 'narr', text: '【안내】 이번 장에서는 바다를 떠나, 같은 때 육지에서 벌어진 싸움을 권율이 되어 치른다.' },
      { card: '1593년 2월 · 한강가 행주산성', bg: 'haengju', tag: '사건: 사료 · 대사: 각색' },
      { who: 'narr', text: '권율은 군사를 이끌고 한강을 건너 [행주산성]에 들어갔다. 뒤는 깎아지른 벼랑과 강, 앞은 한양에서 오는 길이었다.' },
      { who: 'gwon_yul', side: 'L', text: '한양을 되찾으려면 이곳에 버티고 서야 하오. 허나 성벽이라 할 것이 거의 없구려.' },
      { who: 'jo_gyeong', side: 'R', text: '순찰사 어른, [목책]을 두 겹으로 세우십시오. 하룻밤 사이에라도 해내겠습니다. 바깥 울타리가 뚫려도 안쪽이 있어야 합니다.' },
      { who: 'gwon_yul', side: 'L', text: '강을 등진 [배수진]이오. 물러날 곳이 없다는 것을 군사들도 알 것이오. ……나무를 베시오. 흙둑도 쌓아 조총을 막읍시다.' },
      { who: 'cheoyeong', side: 'R', text: '소승은 [승병] 천 명과 함께 서북쪽을 맡겠습니다. 살생을 멀리해야 할 몸이나, 백성이 죽어 가는데 염불만 욀 수는 없었습니다.' },
      { who: 'gwon_yul', side: 'L', text: '스님, 무거운 짐을 지셨소. 그 마음, 잊지 않겠소.' },
      { who: 'cheoyeong', side: 'R', text: '군사들 허리에 재를 담은 주머니를 채워 주십시오. 바싹 다가온 적의 눈에 뿌리면 잠깐이라도 막을 수 있습니다.' },
      { card: '같은 때 · 한양의 일본군 진영', bg: 'jp_camp', tag: '사건: 사료 · 대사: 각색' },
      { who: 'ukita', side: 'L', text: '조선군이 한양 코앞에 자리를 잡았다고? 그대로 두면 우리가 돌아갈 길이 끊긴다.' },
      { who: 'kobayakawa', side: 'R', text: '젊은 대장, 서두르지 마시오. 물러날 곳 없는 군사는 무섭소. 작은 산이라고 얕보면 많이 다칠 것이오.' },
      { who: 'ukita', side: 'L', text: '그래서 모두 함께 가는 것이오. 일곱 부대로 나누어 쉬지 않고 치면, 화살도 힘도 먼저 다하는 쪽은 저들일 터.' },
      { card: '1593년 2월 12일 새벽 · 행주산성', bg: 'haengju', tag: '사건: 사료 · 대사: 각색' },
      { who: 'narr', text: '먼동이 트기 전, 붉고 흰 깃발을 든 군사들이 들판을 메웠다. 3만여 명. 성안의 군사는 그 10분의 1도 되지 않았다.' },
      { who: 'haengju_woman', side: 'R', text: '나리, 저희도 돕게 해 주세요. 활은 못 쏘아도 돌은 나를 수 있습니다.' },
      { who: 'gwon_yul', side: 'L', text: '……고맙소. 허나 앞으로는 나서지 마시오. 그대들을 지키려고 여기 선 것이니.' },
    ],
    hBattleStart: [
      { who: 'gwon_yul', side: 'L', text: '밥은 든든히 먹었느냐. 오늘은 다시 먹을 틈이 없을지도 모른다. 북이 울릴 때까지 쏘지 말라!' },
      { who: 'narr', text: '【육전】 이번 싸움은 땅 위에서 한다. 목책은 누구도 지나갈 수 없지만, 활·총통·화차는 목책 너머로 쏠 수 있다.' },
      { who: 'narr', text: '【작전】 문은 세 곳이다(가운데 위, 오른쪽, 왼쪽). 문을 막고 그 뒤에서 화차와 활로 쏘면 적이 좁은 곳에 몰린다. 안쪽 깃발을 빼앗기면 진다.' },
      { who: 'narr', text: '【도움말】 화차는 여럿이 뭉친 창 부대에 강하고, 활은 말 탄 적에게 강하다. 화차와 궁수는 바로 옆에 붙은 적을 칠 수 없으니 앞을 막아 줄 것.' },
    ],
    hWave2: [{ who: 'ishida', side: 'R', text: '제1대가 막혔다. 제2대, 동쪽 문으로 돌아 들어간다!' }],
    hWave3: [
      { who: 'kuroda', side: 'R', text: '무턱대고 오르지 마라. [누대]를 세우고 위에서 조총으로 내려 쏘아라!' },
      { who: 'jo_gyeong', side: 'L', text: '저 누대부터 부수어야 합니다. 총통을 이쪽으로 돌려라!' },
      { who: 'narr', text: '【사료】 구로다 부대가 누대를 세우자, 조경이 화포를 쏘아 무너뜨렸다고 전한다.' },
    ],
    hWave4: [
      { who: 'ukita', side: 'R', text: '총대장인 내가 앞장선다! 나를 따르라!' },
      { who: 'gwon_yul', side: 'L', text: '총대장의 깃발이 나왔다. 화차를 저 깃발에 겨누어라!' },
    ],
    hFire: [
      { who: 'kikkawa', side: 'R', text: '울타리는 나무다. 마른풀에 불을 붙여 던져라!' },
      { who: 'narr', text: '바깥 [목책]에 불이 붙었다. 군사들이 길어 둔 물을 끼얹었지만, 울타리 한쪽이 무너져 내렸다!' },
      { who: 'gwon_yul', side: 'L', text: '무너진 곳을 몸으로라도 막아라! 안쪽 울타리는 아직 멀쩡하다!' },
      { who: 'narr', text: '【전황】 북쪽 목책 두 칸이 무너져 적이 지나올 수 있게 되었다.' },
    ],
    hWave6: [
      { who: 'motoyasu', side: 'R', text: '앞이 막혔으면 옆으로 돌면 된다. 서쪽 산비탈로 올라라!' },
      { who: 'cheoyeong', side: 'L', text: '올 것이 왔구나. 재 주머니를 풀어라! 눈을 뜨지 못하게 하라!' },
    ],
    hBreach: [
      { who: 'kobayakawa', side: 'R', text: '종일 두드려 지치지 않는 군사는 없다. 이제 내가 간다. 서북쪽이 가장 얇다.' },
      { who: 'narr', text: '해가 기울 무렵, 마지막 제7대가 서북쪽을 뚫고 들어왔다. 안쪽 울타리까지 한 곳이 무너졌다!' },
      { who: 'gwon_yul', side: 'L', text: '(칼을 뽑으며) 물러서는 자는 내가 벤다! 아니다… 나를 보고 따르라. 내가 맨 앞에 서겠다!' },
      { who: 'narr', text: '【사료】 서북쪽이 뚫리자 권율이 직접 칼을 빼어 들고 [백병전]을 지휘해 위기를 넘겼다고 전한다.' },
    ],
    hStones: [
      { who: 'jo_gyeong', side: 'R', text: '어른, 화살이 다 떨어졌습니다!' },
      { who: 'haengju_woman', side: 'R', text: '여기 돌이 있습니다! 치마에 싸서라도 나를게요. 모두 이리로!' },
      { who: 'gwon_yul', side: 'L', text: '……돌을 던져라! 백성들이 나른 돌이다. 한 개도 헛되이 하지 마라!' },
      { who: 'narr', text: '【각색과 전설】 백성들이 돌을 날라 싸움을 도왔다고 전한다. 「행주치마」가 여기서 나왔다는 이야기는 널리 알려졌지만, 이 말은 전쟁 전의 책에도 나온다. (모든 부대의 병력·책략 회복)' },
    ],
    hShips: [
      { who: 'narr', text: '그때, 한강을 거슬러 배 두 척이 나타났다. 화살을 가득 실은 배였다!' },
      { who: 'jeong_geol', side: 'R', text: '늙은이가 늦지는 않았는가! 화살이 여기 있네! 마음껏 쏘게!' },
      { who: 'gwon_yul', side: 'L', text: '정 수사 영감…! 살았다. 모두 들어라, 화살이 왔다! 이번 한 번만 더 버티면 이긴다!' },
      { who: 'narr', text: '【사료】 화살을 실어 온 사람을 『선조실록』의 보고는 충청수사 정걸이라 하고, 경기수사 이빈이라고 적은 기록도 있다. 정걸은 전쟁 초 이순신을 도왔던 노장이다. (병력·책략 회복, 공격 +20%)' },
    ],
    hVictory: [
      { who: 'narr', text: '뒤쪽 강에 조선 배가 나타나자 일본군은 돌아갈 길이 끊길까 두려워 물러나기 시작했다. 하루 내내 이어진 싸움이 끝났다.' },
      { who: 'cheoyeong', side: 'R', text: '……끝났습니까. 산비탈이 온통 사람입니다. 우리 편도, 저들도.' },
      { who: 'gwon_yul', side: 'L', text: '이겼소. 허나 소리 높여 웃을 수가 없구려. 먼저 다친 이들을 돌봅시다.' },
    ],
    hAfter: [
      { card: '1593년 2월 12일 밤 · 행주산성', bg: 'haengju', tag: '사건: 사료 · 대사: 각색' },
      { who: 'narr', text: '【사료】 일본군은 아홉 번을 공격하고도 산성을 빼앗지 못했다. 우키타, 이시다, 깃카와 같은 장수들이 다쳤다고 전한다.' },
      { who: 'haengju_woman', side: 'R', text: '나리… 앞치마가 다 해졌어요. 그래도 버리지 않으렵니다. 오늘 일을 잊지 않게요.' },
      { who: 'gwon_yul', side: 'L', text: '오늘 이긴 것은 내가 아니오. 울타리를 세운 손, 돌을 나른 손, 화살을 싣고 온 손이 이긴 것이오.' },
      { card: '같은 날 밤 · 한양의 일본군 진영', bg: 'jp_camp', tag: '각색' },
      { who: 'kobayakawa', side: 'R', text: '몸은 어떠시오. ……젊은 대장, 오늘 앞장선 것은 용감했소. 허나 남의 땅에서 이렇게 많은 군사를 잃고, 우리는 무엇을 얻었소.' },
      { who: 'ukita', side: 'L', text: '(상처를 누르며) ……돌아가고 싶어 하는 얼굴들을 보았소. 나도 그랬소.' },
      { card: '1593년 2월 말 · 웅포 앞바다', bg: 'deck', tag: '사건: 사료 · 대사: 각색' },
      { who: 'song_hurip', side: 'R', text: '사또! 권율 영감이 행주에서 왜적 3만을 물리쳤다 합니다! 정걸 영감이 배로 화살을 날랐답니다!' },
      { who: 'yi_sunsin', side: 'L', text: '정걸 영감이…! 그 연세에 한강까지 가셨단 말이오. (오래 북쪽을 바라보다가) 육지에도 바다에도, 같은 마음으로 버티는 이들이 있었구려.' },
      { who: 'yi_sunsin', side: 'L', text: '화차의 도면을 보내왔다 하니, 우리 배에도 쓸 길을 찾아봅시다.' },
      { who: 'narr', text: '【사료】 두 달 뒤인 4월, 일본군은 한양에서 물러나 남쪽 바닷가로 내려갔다. 권율은 이 공으로 도원수가 되었고, 이순신은 그해 8월 삼도수군통제사가 되었다. (화차 도면을 보냈다는 이야기는 ✦각색이다.)' },
    ],
  });

  D.sourceCards.haengju = {
    title: '실제 역사는? — 행주대첩',
    lines: [
      '때: 1593년(선조 26) 음력 2월 12일, 곳: 한강 북쪽 행주산성(지금의 경기도 고양시)',
      '조선: 권율이 이끈 군사. 성안의 군사를 약 2,300명으로 보기도 하고, 승병을 합쳐 1만 명에 못 미쳤다고 적기도 함',
      '일본: 우키타 히데이에를 총대장으로 한 3만여 명. 일곱 부대로 나누어 번갈아 공격',
      '이중 목책, 화차, 수차석포, 비격진천뢰, 재 주머니로 맞섰고, 화살이 떨어지자 돌을 던져 싸움',
      '화살을 실은 배가 한강으로 올라오자 일본군이 물러남. 한산도·진주대첩과 함께 임진왜란 3대첩으로 꼽힘',
    ],
    game: '게임 속 각색: 공격 순서는 기록을 따랐지만 턴과 부대 수, 문의 위치, 「행주 아낙」의 말, 「화차 도면」 보물은 게임을 위해 만든 것입니다. 「행주치마」가 이 싸움에서 나왔다는 이야기는 뒤에 붙은 설명으로 보는 학자가 많습니다.',
    source: '출처: 한국민족문화대백과사전 「행주대첩」, 조선왕조실록사전 「행주승첩」, 서울신문 「임진왜란 열전」 정걸 편(『선조실록』 신경희 보고) 요약.',
  };
  D.quiz.haengju = [
    { q: '행주산성에서 조선군을 이끈 장수는?', a: ['권율', '원균', '정운'], ok: 0, why: '전라도 순찰사 권율이에요. 이 공으로 도원수가 되었어요.' },
    { q: '조경이 행주산성에 목책을 두 겹으로 세우자고 한 까닭은?', a: ['바깥 울타리가 뚫려도 안쪽에서 다시 막으려고', '나무가 많이 남아서', '적이 산성을 찾지 못하게 하려고'], ok: 0, why: '실제로 바깥 목책이 뚫린 뒤에도 안쪽에서 버텨 냈어요.' },
    { q: '싸움이 끝날 무렵, 성안의 군사들에게 큰 힘이 된 것은?', a: ['화살을 싣고 한강을 올라온 배', '하늘에서 내린 큰 눈', '일본군이 보낸 편지'], ok: 0, why: '화살을 실은 배가 나타나자 일본군은 뒤가 막힐까 걱정해 물러났어요.' },
    { q: '처영이 이끈 군사들은 어떤 사람들이었나요?', a: ['나라를 지키려고 나선 스님들', '명나라에서 온 군사', '배를 만들던 목수들'], ok: 0, why: '승병 1,000명이 서북쪽을 맡아 끝까지 지켰어요.' },
  ];
  D.quiz.haengju.forEach((q, i) => { const s = [0, 2, 1, 2][i], n = q.a.length; q.a = q.a.map((_, k) => q.a[((k - s) % n + n) % n]); q.ok = (q.ok + s) % n; });

  /* ── 남해 지도(장 고르기) ── [x%, y%, 이름표 쪽] ── */
  D.places = {
    okpo: [81.9, 47, 'r'], sacheon: [61.5, 42.5, 'r'], hansan: [73.6, 53.2, 'b'], angolpo: [84, 31.6, 't'], busan: [91.8, 32, 'b'],
    haengju: [30, 9, 'r'], chilcheon: [78.6, 37.4, 'l'], myeongnyang: [7.9, 68.6, 'r'], noryang: [55.6, 43.4, 'l'],
  };
  D.blurb = {
    okpo: '전쟁이 난 지 한 달. 전라좌수영의 배 85척이 처음으로 경상도 바다에 나선다.',
    sacheon: '썰물로 얕아진 포구, 벼랑 위의 조총. 거북선이 처음으로 싸움에 나선다.',
    hansan: '좁은 견내량의 적을 넓은 바다로 꾀어내, 학이 날개를 펴듯 에워싼다.',
    angolpo: '한산도에서 진 적은 포구 안에 틀어박혔다. 나오지 않는 적을 어떻게 칠까.',
    busan: '일본군의 본거지로 곧장 들어간다. 이기고도 가장 아끼던 장수를 잃는 싸움.',
    haengju: '같은 때 육지에서는. 강을 등진 산성에서 권율이 3만 대군을 하루 동안 막아 낸다. (북쪽, 한강가)',
    chilcheon: '이순신이 없는 바다. 원균의 함대가 무너지는 밤, 한 척이라도 더 살려 내야 한다.',
    myeongnyang: '남은 배는 열세 척. 울돌목의 거센 물살 앞에 다시 선다.',
    noryang: '7년 전쟁의 마지막 밤바다. 끝까지 바다를 지킨 사람의 이야기가 맺어진다.',
  };

  D.stage.haengju = { x: 0.5, y: 0.55 };
  const at = D.chapters.findIndex(c => c.id === 'chilcheon');
  D.chapters.splice(at, 0, { id: 'haengju', title: '막간 행주대첩 (육지의 싸움)', date: '1593년 2월 12일', map: 'haengju', prologue: 'hPrologue', bg0: 'deck', after: 'hAfter', fixed: true });
  /* 같은 옷을 입은 장수가 나란히 서지 않도록 저마다의 옷빛 (assets/sprites/이름.png) */
  for (const id of ['yi_eokgi', 'won_gyun', 'bae_seol', 'eo_yeongdam', 'jeong_un', 'gwon_jun', 'yi_eonryang', 'song_hurip', 'na_daeyong', 'yi_unryong', 'an_wi', 'yi_yeongnam', 'wakisaka', 'kuki', 'kato', 'kurushima', 'todo', 'ukita', 'kobayakawa', 'kikkawa', 'kuroda', 'ishida', 'konishi', 'jeong_tak']) if (D.officers[id]) D.officers[id].sp = id;
})(typeof window !== 'undefined' ? window : globalThis);
