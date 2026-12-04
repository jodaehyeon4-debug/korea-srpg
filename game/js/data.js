/* 이순신전 — 데이터 (수치·대사 모두 새로 만든 것. 조조전 원작 데이터 사용 안 함) */
(function (G) {
  const D = {};

  /* ── 지형 ───────────────────────────── */
  // D 깊은 바다, S 얕은 바다, R 암초·여울, L 육지, P 포구
  D.terrain = {
    D: { name: '깊은 바다', cost: { big: 1, small: 1 } },
    S: { name: '얕은 바다', cost: { big: 2, small: 1 } },
    R: { name: '암초 지대', cost: { big: 99, small: 2 } },
    L: { name: '육지',     cost: { big: 99, small: 99 } },
    P: { name: '포구',     cost: { big: 2, small: 1 }, recover: 15 },   // 조조전 '마을'처럼 매 턴 병력 15% 회복
    H: { name: '포구 안 (얕은 물)', cost: { big: 2, small: 1 } },        // 안골포: 얕고 좁아 큰 배가 드나들기 어려움, 기슭에 기댄 적은 단단함
  };
  /* 지형 능력 보정(%) — 조조전처럼 공격력·방어력에 곱함 */
  D.terrainFit = {
    panok:    { D: 110, S: 100, P: 100, H: 95 },
    turtle:   { D: 110, S: 100, P: 100, H: 100 },
    scout:    { D: 100, S: 110, R: 110, P: 110, H: 105 },
    jp_big:   { D: 100, S: 90,  P: 100, H: 110 },
    jp_mid:   { D: 100, S: 100, P: 100, H: 110 },
    jp_small: { D: 90,  S: 110, R: 110, P: 110, H: 110 },
  };

  /* ── 병과 (3단계 승급 계열) ─────────── */
  // size: big/small(지형 비용), atkType: 공격 방식, range [최소,최대]
  // grade: 병과 성장 등급(공격·정신·방어·순발·사기). 실제 등급 = (병과 등급 + 기본 능력 등급) 평균 → 상·하향
  // hp: [기본, 레벨당] (화면 병력 = ×5)
  D.classes = {
    suggun:   { name: '수군장', line: ['수군장','수군대장','통제사'], family: 'panok', size: 'big', move: 4, range: [2,3], atkType: 'cannon', hp: [110,5], grade: 'BBACA', weapon: '현자총통', armor: '판옥', mod: { atk:1.0, def:1.1, spi:1.0, agi:0.8, mor:1.1 }, strat: ['화공','사기진작'] },
    gungwan:  { name: '군관',   line: ['군관','참모','모사'],       family: 'panok', size: 'big', move: 4, range: [2,3], atkType: 'cannon', hp: [96,4.5], grade: 'CSBBB', weapon: '황자총통', armor: '판옥', mod: { atk:0.8, def:1.0, spi:1.3, agi:0.9, mor:1.0 }, strat: ['화공','사기진작','해무'] },
    dolgyeok: { name: '돌격선장', line: ['돌격선장','귀선장','귀선대장'], family: 'turtle', size: 'big', move: 5, range: [1,1], atkType: 'ram', hp: [104,5], grade: 'ACSBB', weapon: '용머리 총통', armor: '귀갑', mod: { atk:1.15, def:1.25, spi:0.8, agi:0.9, mor:1.0 }, strat: ['용머리연기'] },
    cheokhu:  { name: '척후장', line: ['척후장','탐망장','유격장'], family: 'scout', size: 'small', move: 6, range: [1,2], atkType: 'arrow', hp: [80,4], grade: 'BBCSB', weapon: '각궁', armor: '협선', mod: { atk:0.95, def:0.8, spi:0.9, agi:1.25, mor:1.0 }, strat: [] },
    jp_big:   { name: '안택선', line: ['안택선'], family: 'jp_big',  size: 'big',   move: 3, range: [1,2], atkType: 'jp', hp: [116,5.5], grade: 'ACABB', weapon: '대철포', armor: '망루', mod: { atk:1.1, def:1.1, spi:0.8, agi:0.7, mor:1.0 }, strat: [] },
    jp_mid:   { name: '세키부네', line: ['세키부네'], family: 'jp_mid', size: 'big', move: 4, range: [1,2], atkType: 'jp', hp: [96,4.5], grade: 'BCBBB', weapon: '조총', armor: '방패판', mod: { atk:1.0, def:0.95, spi:0.8, agi:1.0, mor:1.0 }, strat: [] },
    jp_small: { name: '고바야', line: ['고바야'], family: 'jp_small', size: 'small', move: 6, range: [1,1], atkType: 'jp', hp: [70,3.5], grade: 'BCCAB', weapon: '왜도', armor: '대나무 방패', mod: { atk:0.95, def:0.75, spi:0.7, agi:1.3, mor:1.0 }, strat: [] },
  };

  /* ── 상성: 공격 방식 → 받는 쪽 계열 (받는 피해 배율) ── */
  // 일본 수군의 jp 공격은 거리 1이면 '등선(배에 올라타 싸움)', 거리 2면 '조총'
  D.affinity = {
    cannon: { panok:1.0, turtle:0.9, scout:1.2, jp_big:1.25, jp_mid:1.35, jp_small:1.5 },
    ram:    { panok:1.0, turtle:1.0, scout:1.4, jp_big:1.3,  jp_mid:1.45, jp_small:1.5 },
    arrow:  { panok:0.8, turtle:0.6, scout:1.0, jp_big:0.85, jp_mid:1.0,  jp_small:1.15 },
    board:  { panok:1.3, turtle:0.6, scout:1.5 },
    gun:    { panok:0.75, turtle:0.5, scout:1.0 },
  };
  D.atkTypeName = { cannon:'포격', ram:'돌격', arrow:'활', board:'등선 공격', gun:'조총' };

  /* ── 책략 ── */
  D.strategies = {
    '화공':     { mp: 8,  range: 3, target: 'enemy', kind: 'damage', power: 0.7, alpha: 0.9, vs: { turtle: 0.5, jp_big: 1.1, jp_mid: 1.1, jp_small: 1.1 }, desc: '불화살·불덩이로 나무배를 태운다. 지력이 높을수록 강하다.' },
    '사기진작': { mp: 6,  range: 2, target: 'ally',  kind: 'heal', power: 1.0, desc: '북을 울려 기운을 북돋아 병력을 회복한다.' },
    '학익진':   { mp: 14, range: 0, target: 'self',  kind: 'formation', desc: '주변 4칸 아군 공격력 +20%(2턴). 핵심은 포위: 적 둘레 3칸 안에 아군 3척 이상이면 포격·활 +25%(포위 사격).' },
    '해무':     { mp: 10, range: 3, target: 'enemy', kind: 'confuse', alpha: 0.8, fantasy: true, desc: '✦게임 각색: 바다 안개로 적 한 부대를 「혼란」에 빠뜨린다(다음 차례 행동 불가, 그동안 받는 공격 명중 100%). 적 대장에게는 통하지 않는다.' },
    '용머리연기': { mp: 6, range: 1, target: 'enemy', kind: 'smoke', fantasy: true, desc: '✦게임 각색: 거북선 용머리에서 연기를 뿜어 적과 그 주변의 명중률을 떨어뜨린다(2턴).' },
  };

  /* ── 도구·장비 ── */
  // 장비: base + lv × per (조조전처럼 쓸수록 레벨업, 일반 최대 3레벨·보물 최대 9레벨)
  D.items = {
    '군량':     { kind: 'use', heal: 350, desc: '병력 350 회복' },
    '인삼차':   { kind: 'use', mp: 15, desc: '책략력 15 회복' },
    '현자총통': { kind: 'gear', base: 4, per: 4 }, '황자총통': { kind: 'gear', base: 2, per: 4 }, '용머리 총통': { kind: 'gear', base: 4, per: 4 },
    '각궁': { kind: 'gear', base: 2, per: 4 }, '대철포': { kind: 'gear', base: 4, per: 4 }, '조총': { kind: 'gear', base: 3, per: 4 }, '왜도': { kind: 'gear', base: 3, per: 4 },
    '판옥': { kind: 'gear', base: 4, per: 4 }, '귀갑': { kind: 'gear', base: 6, per: 4 }, '협선': { kind: 'gear', base: 2, per: 4 },
    '망루': { kind: 'gear', base: 4, per: 4 }, '방패판': { kind: 'gear', base: 3, per: 4 }, '대나무 방패': { kind: 'gear', base: 2, per: 4 },
    '지자총통': { kind: 'weapon', treasure: true, families: ['panok'], base: 12, per: 3, desc: '보물(최대 9레벨). 판옥선 계열 무기로 장착. 조선의 대형 화포.' },
    '천자총통': { kind: 'weapon', treasure: true, families: ['panok'], base: 16, per: 3, desc: '보물(최대 9레벨). 판옥선 계열 무기. 조선 화포 가운데 가장 크다.' },
    // 보조 장비(조조전의 보물 칸): 진중에서 장수에게 단다
    '쌍룡검':   { kind: 'acc', only: ['yi_sunsin'], bonus: { atk: 6, mor: 10 }, desc: '보물·보조 장비. 이순신 전용. 공격 +6, 사기 +10 (필살이 잘 나옴). 한산도에서 12턴 안에 이기면 얻는다.' },
    '노획 조총': { kind: 'acc', bonus: { agi: 10 }, desc: '보물·보조 장비. 권준이 적의 큰 배를 사로잡아 얻은 조총. 순발 +10 (명중·쌍격이 오름).' },
    '구키의 군선도': { kind: 'acc', bonus: { spi: 10, def: 4 }, desc: '보물·보조 장비. 일본 수군의 배 배치를 그린 그림. 정신 +10, 방어 +4 (책략에 강해짐). 안골포에서 아군이 한 명도 퇴각하지 않고 이기면 얻는다.' },
  };

  /* ── 장수 ── (능력치는 사료 속 활약을 바탕으로 만든 게임용 수치) */
  D.officers = {
    yi_sunsin:   { name: '이순신', cls: 'suggun',  lv: 12, st: [85,93,98,74,80], portrait: 'p_yi_sunsin', note: '전라좌수사. 이 전투의 총지휘관.' , strat: ['학익진'] },
    yi_eokgi:    { name: '이억기', cls: 'suggun',  lv: 10, st: [78,70,80,72,72], portrait: 'p_yi_eokgi', note: '전라우수사. 이순신과 함께 출전.' },
    eo_yeongdam: { name: '어영담', cls: 'gungwan', lv: 11, st: [60,88,74,66,75], portrait: 'p_eo_yeongdam', note: '광양현감. 남해 물길을 잘 알아 길잡이 역할을 했다.' },
    jeong_un:    { name: '정운',   cls: 'suggun',  lv: 10, st: [86,64,80,70,70], portrait: 'p_jeong_un', note: '녹도만호. 용맹하여 늘 앞장섰다.' },
    gwon_jun:    { name: '권준',   cls: 'suggun',  lv: 10, st: [74,80,76,70,74], portrait: 'p_gwon_jun', note: '순천부사. 한산도에서 적의 층각대선을 사로잡았다.' },
    yi_eonryang: { name: '이언량', cls: 'dolgyeok', lv: 10, st: [84,52,78,74,68], portrait: 'p_yi_eonryang', note: '거북선 돌격장.' },
    song_hurip:  { name: '송희립', cls: 'cheokhu', lv: 9,  st: [72,66,68,86,76], portrait: 'p_song_hurip', note: '군관. 날랜 배로 적을 살폈다(척후).' },
    won_gyun:    { name: '원균',   cls: 'suggun',  lv: 11, st: [82,58,72,66,60], portrait: 'p_won_gyun', note: '경상우수사. 배 7척으로 합류했다.' },
    // 이야기 전용 인물
    seonjo:        { name: '선조',   portrait: 'p_seonjo', note: '조선의 임금. 1592년 4월 한양을 떠나 의주까지 피란했다.' },
    yu_seongryong: { name: '유성룡', portrait: 'p_yu_seongryong', note: '좌의정. 1591년 이순신을 전라좌수사로 천거했다. 『징비록』을 남겼다.' },
    yi_yeongnam:   { name: '이영남', portrait: 'p_yi_yeongnam', note: '원균의 군관. 구원을 청하러 여수에 왔다.' },
    yi_unryong:    { name: '이운룡', portrait: 'p_yi_unryong', note: '옥포만호. 원균이 뭍으로 피하려 할 때 막아섰다.' },
    mother:        { name: '어머니', portrait: 'p_mother', note: '이순신의 어머니 초계 변씨.' },
    refugee:       { name: '피란민 노인', portrait: 'p_refugee' },
    joseon_ally: { name: '경상 수군', cls: 'suggun', lv: 9, st: [66,50,66,60,60], portrait: null },
    wakisaka:    { name: '와키자카', cls: 'jp_big', lv: 14, st: [86,72,84,70,74], portrait: 'p_wakisaka', note: '일본 수군 장수. 용인 전투에서 크게 이긴 뒤 조선 수군을 꺾으러 왔다.', boss: true, role: 'boss' },
    kuki:        { name: '구키', cls: 'jp_big', lv: 14, st: [80,82,86,62,76], portrait: 'p_kuki', note: '구키 요시타카. 일본 수군에서 이름난 장수. 3층 대장선을 이끌고 안골포에 들어왔다.', boss: true, role: 'boss' },
    kato:        { name: '가토', cls: 'jp_big', lv: 14, st: [88,60,80,70,70], portrait: 'p_kato', note: '가토 요시아키. 용맹한 장수로 이름났다. 2층 대장선을 이끌었다.', boss: true, role: 'boss' },
    jp_cmd_big:  { name: '일본 수군 대장', cls: 'jp_big', lv: 12, role: 'officer', st: [76,50,72,60,60], portrait: 'p_ashigaru' },
    jp_cmd_mid:  { name: '일본 수군 부장', cls: 'jp_mid', lv: 11, role: 'grunt', st: [72,48,64,66,60], portrait: 'p_ashigaru' },
    jp_cmd_small:{ name: '일본 소선대', cls: 'jp_small', lv: 10, role: 'grunt', st: [68,40,56,72,58], portrait: 'p_ashigaru' },
  };

  /* ── 한산도 맵 ── */
  D.maps = {
    hansan: {
      title: '한산도 대첩',
      autoLevel: true,   // 조조전식: 적 레벨 = 아군 평균 −2(잡병)/+2(장수)/+4(대장)
      date: '1592년(선조 25) 음력 7월 8일',
      image: 'assets/maps/hansan.png',
      w: 18, h: 18,
      grid: ["LLLLLLLLLDDDDDDDDD", "LLLLLLLLSDRDDLLLDD", "LLLLLLLLSSDSLLLLLD", "LLLLLLLLRSSLLLLLLD", "LLLLLLLSSSSSLLLLLD", "LLLLLLSSRSSRLLLLLD", "LLLLLRDRSRDLLLLLRD", "LLLRPDDSSSDDSLLRDD", "LDDDDDDDDDRDDDDDDD", "DDDDDDDDDDDDDRDDDD", "DDDDDDDDDDDDDDDDDD", "DDDDRRDDLDDDDDDDDD", "DDRRLLLDDDDDDDDDDD", "DLLLLLLLDDDDDDDDDD", "DLLLLLLLDDDDDDDDDD", "DLLLLLLDDDDDDDDDDD", "DLLLLLRDDDDDDDDDDD", "DDDRDDDDDDDDDDDDDD"],
      // 견내량: 좁고 암초 많은 물길
      narrow: { x0: 6, y0: 0, x1: 12, y1: 7, name: '견내량' },
      turnLimit: 18, earlyTurn: 12,
      weather: '맑음',
      units: [
        // 아군
        { id: 'yi_sunsin',   side: 'player', x: 10, y: 14 },
        { id: 'yi_eokgi',    side: 'player', x: 12, y: 14 },
        { id: 'eo_yeongdam', side: 'player', x: 9,  y: 15 },
        { id: 'jeong_un',    side: 'player', x: 10, y: 12 },
        { id: 'gwon_jun',    side: 'player', x: 13, y: 15 },
        { id: 'yi_eonryang', side: 'player', x: 11, y: 13 },
        { id: 'song_hurip',  side: 'player', x: 9,  y: 11 },
        // 우군
        { id: 'won_gyun',    side: 'ally',   x: 7,  y: 10 },
        { id: 'joseon_ally', side: 'ally',   x: 6,  y: 10, uid: 'ally2' },
        // 적군 (한 부대 = 배 여러 척)
        { id: 'wakisaka',    side: 'enemy',  x: 11, y: 1 },
        { id: 'jp_cmd_big',  side: 'enemy',  x: 12, y: 0, uid: 'e1' },
        { id: 'jp_cmd_big',  side: 'enemy',  x: 10, y: 3, uid: 'e2' },
        { id: 'jp_cmd_big',  side: 'enemy',  x: 14, y: 0, uid: 'e3' },
        { id: 'jp_cmd_mid',  side: 'enemy',  x: 9,  y: 1, uid: 'e4' },
        { id: 'jp_cmd_mid',  side: 'enemy',  x: 9,  y: 5, uid: 'e5' },
        { id: 'jp_cmd_mid',  side: 'enemy',  x: 10, y: 0, uid: 'e6' },
        { id: 'jp_cmd_mid',  side: 'enemy',  x: 12, y: 1, uid: 'e7' },
        { id: 'jp_cmd_small',side: 'enemy',  x: 8,  y: 6, uid: 'e8' },
        { id: 'jp_cmd_small',side: 'enemy',  x: 10, y: 6, uid: 'e9' },
        { id: 'jp_cmd_small',side: 'enemy',  x: 16, y: 0, uid: 'e10' },
        { id: 'jp_cmd_small',side: 'enemy',  x: 17, y: 1, uid: 'e11' },
      ],
      treasures: [
        { x: 15, y: 10, item: '지자총통', hint: '동쪽 바위섬 아래 바다에 무언가 가라앉아 있다는 소문' },
        { x: 3,  y: 17, item: '인삼차', hint: '한산섬 남쪽 여울에 어부가 무언가를 숨겼다는 소문' },
      ],
      lureTrigger: { dist: 3, autoTurn: 6 },
      win: '와키자카 부대 격파(또는 적 전멸)',
      lose: '이순신 퇴각 / 18턴 초과',
      bonus: ['견내량 밖 넓은 바다로 적을 끌어내기', '12턴 안에 승리', '숨은 보물 찾기'],
      bonusChecks: ['outsideNarrow', 'early', 'treasure'],
      scenes: { start: 'battleStart', victory: 'victory', bossLow: { wakisaka: 'bossLow' } },
      awards: [
        { when: 'kill', by: 'gwon_jun', family: 'jp_big', item: '노획 조총', title: '적의 큰 배를 사로잡았다!', text: '권준이 일본 수군의 큰 배를 나포하고 「노획 조총」을 얻었습니다.', note: '실제로도 한산도 대첩에서 순천부사 권준이 적의 층각대선 한 척을 사로잡았습니다.' },
        { when: 'early', item: '쌍룡검' },
      ],
    },

    /* ── 안골포 (1592.7.10) ──
       사료: 포구가 얕아 큰 배가 드나들기 어렵고, 적은 한산도의 패배를 듣고 꾀어내도 나오지 않았다.
       → 조선 장수들이 번갈아 포구 안으로 들어가 총통과 화살로 치고 나왔다(교대 공격). 이억기는 밖에서 기다리다 합류.
       게임: 적 대선·중선은 닻을 내리고(움직이지 않음) 기슭에 기대 단단하다(포구 안 지형 110%). 좁은 어귀라
       한 번에 들어갈 수 있는 배가 적으니, 치고 물러나 포구(회복 15%)에서 쉬고 다시 들어가는 '교대'가 정답. */
    angolpo: {
      title: '안골포 해전',
      autoLevel: true,
      date: '1592년(선조 25) 음력 7월 10일',
      image: 'assets/maps/angolpo.png',
      w: 18, h: 18,
      // 격자는 지도 그림(Higgsfield, 2026-12-04)에 맞춤: 포구는 1~6행, 어귀(목)는 6~7행, 8행부터 바깥 바다
      grid: [
        'LLLLLLLLLLLLLLLLLL',
        'LLLLLLLLHHLLLLLLLL',
        'LLLLLLLHHHLLLLLLLL',
        'LLLLLLHHHHHLLLLLLL',
        'LLLLLHHHHHHHLLLLLL',
        'LLLLLLHHHHHLLLLLLL',
        'LLLLLLLLHHLLLLLLLL',
        'LLLLLLLRSSLLLLLLLL',
        'LLLLLLSSSSSSLLLLLL',
        'LLSPSSDDDDDDSSPSLL',
        'SSDDDDDDDDDDDDDDSS',
        'DDDDDDDDDDDDDDDDDD',
        'DDDDDDDDDDDDDDDDDD',
        'DDDDDDDDDDDDDDDSSS',
        'DDDDDDDDDDDDSLLLLL',
        'DDDDDDDDDDDDLLLLLL',
        'DDDDDDDDDDSLLLLLLL',
        'DDDDDDDDDSLLLLLLLL',
      ],
      harbor: { x0: 5, y0: 1, x1: 11, y1: 6, name: '안골포 안' },
      allyAvoid: ['H'],           // 원균(우군)은 포구 안으로 들어가지 않고 어귀 밖에서 싸움
      turnLimit: 15, earlyTurn: 12, timeoutWin: 0.6,
      weather: '맑음',
      sortieMax: 5, sortieFixed: ['yi_sunsin'], sortieLocked: ['yi_eokgi'],
      deploy: [{ x: 7, y: 14 }, { x: 6, y: 15 }, { x: 8, y: 15 }, { x: 5, y: 13 }, { x: 9, y: 13 }],
      units: [
        { id: 'won_gyun',    side: 'ally', x: 3, y: 13 },
        { id: 'joseon_ally', side: 'ally', x: 2, y: 14, uid: 'ally2' },
        // 적: 닻을 내린 대장선·대선·중선, 포구 안팎을 오가는 소선
        { id: 'kato',        side: 'enemy', x: 8, y: 6, anchored: true, role: 'officer' },
        { id: 'kuki',        side: 'enemy', x: 8, y: 3, anchored: true },
        { id: 'jp_cmd_big',  side: 'enemy', x: 6, y: 4, uid: 'a1', anchored: true, role: 'grunt' },
        { id: 'jp_cmd_big',  side: 'enemy', x: 10, y: 4, uid: 'a2', anchored: true, role: 'grunt' },
        { id: 'jp_cmd_big',  side: 'enemy', x: 8, y: 5, uid: 'a3', anchored: true, role: 'grunt' },
        { id: 'jp_cmd_mid',  side: 'enemy', x: 7, y: 3, uid: 'a4', anchored: true, role: 'grunt' },
        { id: 'jp_cmd_mid',  side: 'enemy', x: 9, y: 3, uid: 'a5', anchored: true, role: 'grunt' },
        { id: 'jp_cmd_mid',  side: 'enemy', x: 8, y: 2, uid: 'a6', anchored: true, role: 'grunt' },
        { id: 'jp_cmd_mid',  side: 'enemy', x: 8, y: 1, uid: 'a7', anchored: true, role: 'grunt' },
        { id: 'jp_cmd_small',side: 'enemy', x: 5, y: 4, uid: 'a8',  leash: { x0: 5, y0: 1, x1: 11, y1: 8 } },
        { id: 'jp_cmd_small',side: 'enemy', x: 11, y: 4, uid: 'a9', leash: { x0: 5, y0: 1, x1: 11, y1: 8 } },
        { id: 'jp_cmd_small',side: 'enemy', x: 7, y: 5, uid: 'a10', leash: { x0: 5, y0: 1, x1: 11, y1: 8 } },
      ],
      reinforce: [{ turn: 3, scene: 'angolEokgi', units: [{ id: 'yi_eokgi', side: 'player', x: 16, y: 13 }] }],
      treasures: [
        { x: 0, y: 10, item: '인삼차', hint: '서쪽 기슭 여울에 피란 간 어부가 짐을 묻어 두었다는 소문' },
        { x: 15, y: 13, item: '군량', hint: '가덕도 북쪽 물가에 군량 섬이 떠밀려 왔다는 소문' },
      ],
      win: '구키·가토의 대장선 격파 (또는 15턴이 끝날 때 적 부대 60% 이상 격파)',
      lose: '이순신 퇴각 / 15턴이 끝날 때 적 부대 격파 60% 미만',
      bonus: ['12턴 안에 두 대장선 격파', '아군 장수 한 명도 퇴각하지 않기', '숨은 보물 찾기'],
      bonusChecks: ['early', 'noRetreat', 'treasure'],
      scenes: { start: 'angolStart', victory: 'angolVictory', sunset: 'angolSunset', bossLow: { kato: 'angolKatoLow', kuki: 'angolKukiLow' }, enterHarbor: 'angolEnter' },
      awards: [
        { when: 'early', item: '천자총통' },
        { when: 'noRetreat', item: '구키의 군선도' },
      ],
    },
  };

  /* ── 장(章) 순서 ── 체험판: 3부 1592의 두 장 */
  D.chapters = [
    { id: 'hansan', part: '제3부 1592', title: '한산도 대첩', pre: 'prologue', plan: 'hansanPlan', map: 'hansan', after: 'after', source: 'hansan', quiz: 'hansan' },
    { id: 'angolpo', part: '제3부 1592', title: '안골포 해전', pre: 'angolPre', camp: true, map: 'angolpo', post: 'angolChoice', after: 'angolAfter', source: 'angolpo', quiz: 'angolpo', next: '부산포 해전 — 정운의 마지막 바다' },
  ];
  /* 전투 전 군의(작전 회의) 선택지 */
  D.plans = {
    hansanPlan: { q: '견내량의 적을 어떻게 칠까?', options: [
      { v: 'lure', label: '어영담의 말대로 넓은 바다로 꾀어낸다', scene: 'planLure' },
      { v: 'charge', label: '원균의 말대로 곧장 견내량으로 쳐들어간다', scene: 'planCharge' },
    ] },
  };
  /* 전투 뒤 선택지 (조조전처럼 대화 선택 → 기록·다음 장 대사에 반영. 승패·역사는 바꾸지 않음) */
  D.choices = {
    angolChoice: { q: '해가 진다. 포구 안에는 부서진 적선 몇 척이 남았고, 살아남은 적은 뭍으로 올라갔다. 남은 배를 어떻게 할까?', options: [
      { v: 'leave', label: '몇 척은 남겨 두고 포구 밖으로 물러난다', scene: 'angolLeave' },
      { v: 'burn', label: '남은 배까지 모두 불태운다', scene: 'angolBurn' },
    ] },
  };

  /* ── 낱말 뜻 (대사 속 [낱말]을 누르면 보임) ── */
  D.glossary = {
    '판옥선': '조선 수군의 주력 전투선. 갑판 위에 한 층을 더 올려 크고 튼튼하며, 여러 문의 화포를 실었다.',
    '거북선': '판옥선에 둥근 덮개를 씌우고 쇠못을 박은 돌격선. 적이 배에 올라타지 못하게 막았다.',
    '견내량': '거제도와 통영 사이의 좁은 바닷길. 물살이 세고 암초가 많다.',
    '학익진': '학이 날개를 편 것처럼 반원으로 벌려 적을 감싸고 한꺼번에 포를 쏘는 진형.',
    '총통': '조선의 화포. 크기에 따라 천자·지자·현자·황자총통 등이 있었다.',
    '수륙병진': '육군과 수군이 함께 나아가는 작전. 일본은 바닷길로 군량을 날라 육군과 함께 북쪽으로 올라가려 했다.',
    '안택선': '일본 수군의 큰 배(아타케부네). 병사를 많이 싣고 가까이 붙어 싸웠다.',
    '등선육박': '적의 배에 올라타 칼과 창으로 싸우는 방식. 일본 수군이 잘하던 전술.',
    '전라좌수사': '전라도 왼쪽(동쪽) 바다를 지키는 수군의 으뜸 장수. 본영은 여수에 있었다.',
    '장계': '지방의 신하가 임금에게 올리는 보고서. 이순신은 전투마다 장계를 올렸다.',
    '제해권': '바다를 마음대로 오가며 다스릴 수 있는 힘.',
    '척후': '적의 움직임을 미리 살피는 일. 또는 그 일을 하는 사람이나 배.',
    '대간': '임금과 관리의 잘못을 따지고 바로잡는 벼슬아치(사헌부·사간원).',
    '관할': '맡아서 다스리는 범위. 전라좌수사는 전라도 동쪽 바다를 맡았다.',
    '행재소': '임금이 궁궐을 떠나 머무는 임시 거처.',
    '정헌대부': '정2품 벼슬의 품계. 한산도의 공으로 이순신이 오른 자리.',
    '천거': '어떤 사람을 쓸 만하다고 윗사람에게 추천하는 일.',
    '탐망선': '적의 움직임을 살피러 먼저 보내는 배.',
    '복병': '숨어 있다가 적을 갑자기 치는 군사.',
    '어귀': '드나드는 길목의 첫머리. 포구 어귀는 바다에서 포구로 들어가는 입구.',
    '닻': '배를 한곳에 머물게 하려고 줄에 매어 물 밑에 가라앉히는 쇠갈고리.',
  };

  /* ── 대본 ── who: 장수 id 또는 'narr'(해설), side: L/R ── */
  D.scenes = {
    // ── 3부 1592 · 한산도 장 (스토리 바이블 v1.0 장면 1~7) ──
    prologue: [
      { card: '1591년(선조 24) 2월 · 한양 궁궐', bg: 'court', tag: '사건: 사료 · 대사: 각색' },
      { who: 'narr', text: '일본의 움직임이 수상하다는 보고가 잇따르던 때. 조정은 남쪽 바다를 맡길 장수를 찾고 있었다.' },
      { who: 'yu_seongryong', side: 'R', text: '전하, 정읍현감 이순신을 전라좌수사로 삼으소서.' },
      { who: 'seonjo', side: 'L', text: '정읍현감을 수사로? 일곱 단계를 건너뛰는 일이오. [대간]들이 가만있지 않을 것이오.' },
      { who: 'yu_seongryong', side: 'R', text: '반대하는 말이 많은 줄 압니다. 허나 신이 그에게서 본 것은 벼슬의 높낮이가 아니라 사람됨이었습니다.' },
      { who: 'seonjo', side: 'L', text: '……경이 그토록 믿는다면. 허나 일이 잘못되면, 그 허물은 경의 몫이오.' },
      { who: 'yu_seongryong', side: 'R', text: '(속마음) 부디… 내 눈이 틀리지 않았기를.' },
      { who: 'narr', text: '【사료】 이순신은 1591년 2월, 일곱 단계를 뛰어넘어 전라좌수사가 되었다. 반대하는 신하가 많았다.' },

      { card: '1592년 4월 · 여수 전라좌수영, 밤', bg: 'base_night', tag: '사건: 사료 · 일기: 각색' },
      { who: 'narr', text: '4월 13일, 일본군이 부산에 상륙했다. 며칠 뒤 부산진과 동래성이 무너졌다는 공문이 여수에 닿았다.' },
      { who: 'yi_sunsin', side: 'L', text: '(일기) 부산이 함락되었다 한다. 분하고 원통한 마음을 이길 수 없다.' },
      { who: 'yi_sunsin', side: 'L', text: '(일기) 쓸 만한 배가 몇 척인가. 화살은, 군량은… 셈을 하고 또 해도 잠이 오지 않는다.' },
      { who: 'yi_sunsin', side: 'L', text: '(일기) 아산의 어머님은 무사하실까. 이 소식을 들으시면 얼마나 마음을 졸이실지.' },
      { who: 'mother', side: 'R', text: '(회상) 얘야, 나랏일을 맡았으면 집 걱정은 접어 두거라. 그것이 이 어미를 위하는 길이다.' },

      { card: '1592년 4월 말 · 여수 전라좌수영', bg: 'base', tag: '사건: 사료 · 대사: 각색' },
      { who: 'narr', text: '경상우수사 원균이 보낸 군관 이영남이 흙투성이가 되어 달려왔다.' },
      { who: 'yi_yeongnam', side: 'R', text: '영감! 적이 너무 많아… 경상우수영은 배를 스스로 가라앉혔습니다. 남은 배는 몇 척뿐입니다. 부디 구해 주십시오!' },
      { who: 'yi_sunsin', side: 'L', text: '……배를, 가라앉혔다고?' },
      { who: 'eo_yeongdam', side: 'R', text: '사또, 경상도 바다는 우리 [관할]이 아닙니다. 조정의 명 없이 경계를 넘으면 죄가 될 수 있습니다. 우리가 비운 사이 전라도 바다는 누가 지킵니까.' },
      { who: 'song_hurip', side: 'R', text: '적은 경계를 가리지 않습니다! 경상도가 무너지면 다음은 전라도입니다!' },
      { who: 'jeong_un', side: 'R', text: '사또. 적을 치는 데 이 도, 저 도가 어디 있습니까. 지금 때를 늦추면, 뒷날 후회해도 소용없습니다!' },
      { who: 'yi_sunsin', side: 'L', text: '……정 만호의 말이 옳소. 허나 무턱대고 나가지는 않겠소. 배와 군량과 물길을 다 갖춘 뒤에 나간다.' },
      { who: 'yi_sunsin', side: 'L', text: '모두 들으시오. 우리는 남의 바다를 구하러 가는 것이 아니오. 이 나라의 바다를 지키러 가는 것이오.' },
      { who: 'yi_yeongnam', side: 'R', text: '(고개를 숙이며) ……고맙습니다, 영감. 이 은혜는 잊지 않겠습니다.' },
      { who: 'narr', text: '【사료】 원균은 배를 가라앉히고 이순신에게 구원을 청했다. 정운과 송희립 등이 출전을 강하게 주장했고, 이순신은 5월 4일 함대를 이끌고 나아갔다.' },

      { card: '1592년 4월 30일 새벽 · 비 내리는 한양', bg: 'flee', tag: '사건: 사료 · 대사: 각색' },
      { who: 'narr', text: '같은 무렵, 북쪽에서는 일본군이 충주를 지나 한양으로 다가오고 있었다. 임금은 비 내리는 새벽에 궁궐을 떠났다.' },
      { who: 'refugee', side: 'R', text: '임금님이 우리를 두고 가신다! 우리는 어찌하란 말이오!' },
      { who: 'seonjo', side: 'L', text: '(속마음) ……들린다. 저 원망이. 허나 임금이 사로잡히면 나라가 끝난다. 끝나는 것이다…' },
      { who: 'yu_seongryong', side: 'R', text: '전하, 지금은 옥체를 보전하시는 것이 나라를 지키는 길입니다.' },
      { who: 'yu_seongryong', side: 'R', text: '(속마음) 허나 저 울음소리를… 나는 평생 잊지 못하리라.' },
      { who: 'narr', text: '【사료】 선조는 4월 30일 한양을 떠나 평양을 거쳐 압록강 가 의주까지 피란했다. 이 무렵 한양의 궁궐들이 불탔다.' },

      { card: '1592년 6월 · 당항포 해전 뒤', bg: 'deck', tag: '사건: 사료 · 대사: 각색' },
      { who: 'narr', text: '5월 7일 옥포에서 조선 수군은 첫 승리를 거두었다. 6월에는 전라우수사 이억기도 합류해 당포·당항포에서 잇따라 이겼다.' },
      { who: 'narr', text: '그러나 첫 승리 때부터, 원균과 이순신 사이에는 [장계]를 둘러싼 앙금이 쌓이고 있었다.' },
      { who: 'yi_unryong', side: 'R', text: '수사 영감, 오늘의 승리는 끝까지 바다를 버리지 않은 우리 경상 수군의 것이기도 합니다.' },
      { who: 'won_gyun', side: 'R', text: '그렇지! 배는 적었어도 누구보다 먼저 적진에 뛰어들었다. 이 수사, 이번 장계는 함께 올립시다.' },
      { who: 'yi_sunsin', side: 'L', text: '본 대로, 센 대로 올리겠소. 누가 몇 척을 깨뜨렸는지 거짓 없이.' },
      { who: 'won_gyun', side: 'R', text: '……무슨 뜻이오? 내 공을 깎겠다는 말이오?' },
      { who: 'yi_sunsin', side: 'L', text: '공을 깎자는 것이 아니오. 임금께 올리는 글에는 한 치의 틀림도 있어서는 안 된다는 것이오.' },
      { who: 'yi_eokgi', side: 'R', text: '두 분 영감. 적은 저 바다에 있습니다. 우리끼리 날을 세울 때가 아닙니다.' },
      { who: 'won_gyun', side: 'R', text: '(돌아서며) 흥. 두고 보시오. 이 바다에서 누가 더 큰 공을 세우는지.' },
      { who: 'narr', text: '【사료】 장계(임금께 올리는 보고)를 둘러싸고 두 사람 사이에 공로 다툼이 생겼다고 전한다. 그러나 원균도 1592년의 여러 해전에 함께 나가 싸웠다.' },

      { card: '1592년 6월 · 압록강 가, 의주 행재소', bg: 'uiju', tag: '사건: 사료 · 임금의 속마음: 각색' },
      { who: 'narr', text: '의주의 [행재소]. 임금은 명나라에 구원을 청하며 하루하루를 버티고 있었다. 그때 남쪽 바다에서 장계가 올라왔다.' },
      { who: 'seonjo', side: 'L', text: '옥포… 당포… 당항포… 왜선을 수십 척씩 불태웠다고? 하하… 하늘이 아직 조선을 버리지 않았구나!' },
      { who: 'yu_seongryong', side: 'R', text: '이순신입니다, 전하. 남쪽 바다가 지켜지는 한, 적은 바닷길로 군량을 나르지 못합니다.' },
      { who: 'seonjo', side: 'L', text: '……그렇군. 그렇지. (잠시 말이 없다) 짐이 버리고 떠난 땅을, 이름도 없던 현감이 지키고 있구나.' },
      { who: 'seonjo', side: 'L', text: '백성들은 이제 무어라 하겠는가. 도망친 임금과… 바다를 지킨 장수를.' },
      { who: 'yu_seongryong', side: 'R', text: '전하……?' },
      { who: 'seonjo', side: 'L', text: '아니다. 상을 내리라. 크게. (작게) ……크게.' },
      { who: 'narr', text: '【각색】 선조의 속마음은 사료에 그대로 적혀 있지 않다. 훗날 선조가 이순신을 의심하게 되는 과정을 이해하기 위해 상상해 본 장면이다.' },

      { card: '1592년 7월 · 일본 수군 진영', bg: 'jp_camp', tag: '적의 시선 · 각색' },
      { who: 'wakisaka', side: 'R', text: '용인에서는 조선군 수만을 흩었다. 바다라고 다를 것 없다. 조선 수군이 몇 번 이겼다지만, 운이 좋았을 뿐이다.' },
      { who: 'wakisaka', side: 'R', text: '내가 끝을 내겠다. 그래야 육지의 군사들이 굶지 않는다.' },

      { card: '1592년 7월 7일 저녁 · 당포', bg: 'deck', tag: '사건: 사료 · 대사: 각색' },
      { who: 'narr', text: '섬의 목동 김천손이 달려와 알렸다. "견내량에 왜선 70여 척이 머물러 있습니다!"' },
      { who: 'yi_sunsin', side: 'L', text: '견내량이라… 모두 모여 주시오. 내일 싸움을 의논합시다.' },
      { who: 'won_gyun', side: 'R', text: '적이 코앞에 있소! 날이 밝는 대로 쳐들어갑시다. 이번에는 내가 앞장서겠소. 공을 혼자 차지하려 들지 마시오.' },
      { who: 'yi_eokgi', side: 'R', text: '원 영감, 앞장서는 것은 좋습니다만… 먼저 물길을 아는 분의 말씀을 들어 보시지요.' },
      { who: 'eo_yeongdam', side: 'R', text: '[견내량]은 물길이 좁고 암초가 많습니다. 큰 [판옥선]끼리 부딪히기 쉽고, 마음대로 돌 수도 없습니다.' },
      { who: 'eo_yeongdam', side: 'R', text: '게다가 적이 불리해지면 곧장 뭍으로 올라 달아날 겁니다.' },
      { who: 'yi_sunsin', side: 'L', text: '(어떻게 싸울 것인가…)' },
    ],
    planLure: [
      { who: 'yi_sunsin', side: 'L', text: '좁은 곳에서는 우리 포가 힘을 못 쓰오. 판옥선 몇 척으로 적을 꾀어, 넓은 한산도 앞바다로 끌어냅시다.' },
      { who: 'yi_sunsin', side: 'L', text: '적이 따라 나오면, 모든 배가 [학익진]을 펼쳐 한꺼번에 친다.' },
      { who: 'yi_eokgi', side: 'R', text: '좋습니다. 전라우수영 배들도 날개 한쪽을 맡겠습니다.' },
      { who: 'narr', text: '【사료】 실제로 이순신은 이 작전을 골랐습니다. (「견내량파왜병장」)' },
      { who: 'narr', text: '1592년 7월 8일 아침. 한산도 앞바다.' },
    ],
    planCharge: [
      { who: 'yi_sunsin', side: 'L', text: '좋소. 날이 밝는 대로 곧장 견내량으로 들어가 적을 친다.' },
      { who: 'eo_yeongdam', side: 'R', text: '…사또, 배들이 서로 부딪히지 않게 조심하셔야 합니다. 적도 이미 우리를 눈치챘을 겁니다.' },
      { who: 'narr', text: '【가상】 실제 이순신은 이 길을 고르지 않았습니다. 이번 전투는 적이 처음부터 경계하며 움직입니다. 그래도 넓은 바다로 물러나 싸우면 이길 수 있습니다.' },
      { who: 'narr', text: '1592년 7월 8일 아침. 한산도 앞바다.' },
    ],
    battleStart: [
      { who: 'yi_sunsin', side: 'L', text: '적은 북쪽 견내량에 숨어 있다. 판옥선 몇 척이 앞으로 나가 적을 꾀어 오라. 송희립은 척후로 적의 움직임을 살펴라.' },
      { who: 'jeong_un', side: 'R', text: '제가 앞장서겠습니다. 적이 따라 나오면 곧장 물러나겠습니다!' },
      { who: 'narr', text: '【작전】 아군이 적에게 3칸 안으로 다가가면 적이 쫓아 나옵니다. 판옥선은 사거리 2~3칸이라 바로 붙은 적에게는 반격하지 못합니다. 거리를 두고, 넓은 바다에서 적을 여러 척이 둘러싸세요(포위 사격 +25%).' },
      { who: 'narr', text: '【도움말】 아군을 누르면 갈 수 있는 칸(파랑)이 보입니다. 칸을 고르면 명령(공격·책략·도구·대기)을 고를 수 있어요. 오른쪽 클릭 또는 [취소]로 되돌립니다.' },
    ],
    lured: [
      { who: 'wakisaka', side: 'R', text: '조선 배가 몇 척 안 된다! 모두 쫓아라! 바다 위에서 짓밟아 주마!' },
      { who: 'eo_yeongdam', side: 'L', text: '적이 미끼를 물었습니다! 물러나면서 넓은 바다로 끌어내십시오!' },
    ],
    lureAuto: [
      { who: 'wakisaka', side: 'R', text: '언제까지 기다릴 셈이냐. 우리가 먼저 나가 쓸어버린다!' },
    ],
    narrowWarn: [
      { who: 'eo_yeongdam', side: 'R', text: '사또, 좁은 물길 안에서는 포를 제대로 쏠 수 없습니다(포격 −25%). 넓은 바다로 나가 싸우시지요.' },
    ],
    hakik: [
      { who: 'yi_sunsin', side: 'L', text: '지금이다! 학익진을 펼쳐라!' },
      { who: 'narr', text: '【학익진】 배들이 학의 날개처럼 반원으로 벌려 적을 감싼다. 둘러싸인 적에게 여러 배가 한꺼번에 포를 쏠 수 있다. (적 둘레 3칸 안에 아군 3척 이상이면 「포위 사격」 +25%)' },
    ],
    bossLow: [
      { who: 'wakisaka', side: 'R', text: '이, 이런 싸움은 처음이다… 물러나라! 살아남은 배는 김해로 돌아간다!' },
    ],
    victory: [
      { who: 'narr', text: '와키자카는 겨우 빠져나가 김해 쪽으로 물러났다. 배를 잃은 일본 병사 400여 명은 가까운 뭍으로 올라가 달아났다. 일본 함대는 크게 무너졌다.' },
      { who: 'gwon_jun', side: 'R', text: '적의 층각대선을 한 척 사로잡았습니다!' },
      { who: 'jeong_un', side: 'R', text: '바다가 우리 것이 되었습니다, 사또!' },
      { who: 'yi_sunsin', side: 'L', text: '아직 끝이 아니다. 안골포에 적이 또 있다 하니, 쉬지 말고 채비하라.' },
    ],
    // ── 장면 8~10 (승리 뒤) ──
    after: [
      { card: '1592년 7월 8일 해 질 녘 · 한산섬 앞바다', bg: 'after', tag: '사건: 사료 · 대사: 각색' },
      { who: 'narr', text: '해가 지도록 한산섬 앞바다에는 불타는 왜선의 연기가 남아 있었다.' },
      { who: 'song_hurip', side: 'R', text: '사또! 적선 마흔일곱 척을 깨뜨리고 열두 척을 사로잡았습니다! 대승입니다!' },
      { who: 'yi_sunsin', side: 'L', text: '……우리 쪽은.' },
      { who: 'song_hurip', side: 'R', text: '(머뭇거리며) 전사한 군사와 다친 군사가… 있습니다. 배는 한 척도 잃지 않았습니다.' },
      { who: 'yi_sunsin', side: 'L', text: '이름을 하나도 빠짐없이 적어 오너라. 장계에 올릴 것이다. 그 집에 쌀과 베를 보내도록 하라.' },
      { who: 'jeong_un', side: 'R', text: '사또, 이 기세라면 부산에 웅크린 적의 본진까지 칠 수 있습니다. 그때도 제가 맨 앞에 서겠습니다.' },
      { who: 'yi_sunsin', side: 'L', text: '정 만호는 늘 맨 앞이구려. ……몸을 아끼시오. 그대 같은 사람은 다시 얻기 어렵소.' },
      { who: 'won_gyun', side: 'R', text: '(다가와서) 이 수사. ……오늘은 그대 계책이 옳았소. 좁은 데서 싸웠다면 우리 배도 성치 못했겠지.' },
      { who: 'yi_sunsin', side: 'L', text: '경상 수군이 날개 한쪽을 맡아 준 덕이오.' },
      { who: 'won_gyun', side: 'R', text: '흥, 말은 잘하는구려. 허나 이번 장계에는 내 배가 깨뜨린 수도 똑바로 적으시오.' },
      { who: 'yi_sunsin', side: 'L', text: '늘 그래 왔듯, 본 대로 적겠소.' },
      { who: 'narr', text: '두 사람 사이의 골은, 승리로도 메워지지 않았다.' },

      { card: '1592년 가을 · 의주 행재소', bg: 'uiju', tag: '사건: 사료 · 임금의 속마음: 각색' },
      { who: 'narr', text: '한산도와 안골포의 장계가 의주에 닿았다. 임금은 이순신을 [정헌대부]로 올렸다.' },
      { who: 'seonjo', side: 'L', text: '정헌대부… 정2품이다. 이만하면 충분하겠지.' },
      { who: 'seonjo', side: 'L', text: '유 정승, 솔직히 말해 보라. 이순신이… 그리 대단한 자인가?' },
      { who: 'yu_seongryong', side: 'R', text: '전하. 그는 자신의 공을 내세우는 사람이 아닙니다. 그저 바다를 지킬 뿐입니다.' },
      { who: 'seonjo', side: 'L', text: '공을 내세우지 않는 자가 가장 큰 공을 세운다라… (작게) 그래서 더 두려운 것이다.' },
      { who: 'yu_seongryong', side: 'R', text: '(속마음) 전하의 눈빛이… 기쁨 뒤에 다른 것이 있다. 이 사람을, 내가 지켜야 한다.' },
      { who: 'narr', text: '【사료】 한산도·안골포의 공으로 이순신은 정헌대부(정2품), 이억기와 원균은 가의대부(종2품)에 올랐다.' },

      { card: '1592년 7월 8일 밤 · 진중', bg: 'camp_night', tag: '『난중일기』의 분위기를 바탕으로 한 각색' },
      { who: 'yi_sunsin', side: 'L', text: '(일기) 한산 바다에서 크게 이겼다. 몸은 고단한데 잠이 오지 않는다.' },
      { who: 'yi_sunsin', side: 'L', text: '(일기) 오늘 바다에 잠든 군사들의 얼굴이 하나하나 떠오른다. 이긴 날에도 잃는 것이 있다.' },
      { who: 'yi_sunsin', side: 'L', text: '(일기) 어머님께 편지를 써야겠다. 이겼다는 말보다, 평안하시냐는 말을 먼저 쓰리라.' },
      { who: 'mother', side: 'R', text: '(회상) 내 걱정은 말거라. 너는 나라의 장수다. 부끄럽지 않게만 싸우거라.' },
      { who: 'yi_sunsin', side: 'L', text: '……예, 어머님.' },
      { who: 'narr', text: '그해 9월 부산포. 정운은 늘 그랬듯 맨 앞에서 싸우다 적의 총탄에 쓰러진다. 이순신의 바다는, 아직 길었다.' },
    ],
    defeat: [
      { who: 'narr', text: '조선 수군이 물러났다… 다시 도전해 보자.' },
    ],

    // ── 3부 1592 · 안골포 장 ──
    angolPre: [
      { card: '1592년 7월 9일 · 가덕 앞바다', bg: 'deck', tag: '사건: 사료 · 대사: 각색' },
      { who: 'narr', text: '한산도에서 이긴 이튿날, 조선 수군은 남은 적을 찾아 가덕 쪽으로 나아갔다.' },
      { who: 'song_hurip', side: 'R', text: '사또, [탐망선]이 돌아왔습니다! 안골포에 왜선 마흔 척 남짓이 [닻]을 내리고 있답니다.' },
      { who: 'yi_sunsin', side: 'L', text: '마흔 척이라… 한산도에서 달아난 무리요?' },
      { who: 'eo_yeongdam', side: 'R', text: '깃발이 다릅니다. 부산에서 뒤따라온 수군인 듯합니다. 큰 배 두 척이 포구 [어귀]에 떠서 바깥을 노려보고 있다 합니다.' },
      { who: 'eo_yeongdam', side: 'R', text: '안골포는 물이 얕고 어귀가 좁습니다. 우리 판옥선이 마음대로 드나들기 어려운 곳입니다.' },

      { card: '같은 날 · 안골포, 일본 수군 진영', bg: 'jp_camp', tag: '적의 시선 · 각색' },
      { who: 'kuki', side: 'R', text: '와키자카가 졌다. 넓은 바다로 끌려 나갔다가 사방에서 둘러싸였다더군.' },
      { who: 'kato', side: 'L', text: '그렇다면 우리는 나가지 않으면 되오. 이 포구는 얕고 좁소. 조선의 큰 배는 마음대로 들어오지 못하오.' },
      { who: 'kuki', side: 'R', text: '배를 기슭에 붙이고 버틴다. 저들이 들어오면, 들어오는 족족 부숴 주마.' },

      { card: '7월 10일 새벽 · 안골포 앞바다', bg: 'deck', tag: '사건: 사료 · 대사: 각색' },
      { who: 'yi_sunsin', side: 'L', text: '이 수사는 포구 밖에 머물며 [복병]을 두었다가, 싸움이 붙으면 들어와 주시오.' },
      { who: 'yi_eokgi', side: 'R', text: '알겠습니다. 적이 바다로 빠져나올 길목을 막아 두고 곧 뒤따르겠습니다.' },
      { who: 'yi_sunsin', side: 'L', text: '우리 배는 학익진을 펴고 앞장선다. 원 수사는 뒤를 받쳐 주시오.' },
      { who: 'won_gyun', side: 'R', text: '또 뒤란 말이오? ……좋소. 허나 적이 눈앞에 보이면 나도 가만있지는 않겠소.' },
      { who: 'narr', text: '【사료】 이억기의 함대는 포구 밖에서 기다리다 합류하기로 했다. 이순신의 함대가 앞장서고 원균의 함대가 뒤따랐다.' },
    ],
    angolStart: [
      { who: 'narr', text: '조선 수군은 여러 번 적을 꾀어 보았다. 그러나 적은 포구 깊숙이 웅크린 채 나오지 않았다.' },
      { who: 'jeong_un', side: 'R', text: '사또, 한산도처럼 끌려 나오지 않습니다. 저놈들도 한 번 지더니 배운 모양입니다.' },
      { who: 'yi_sunsin', side: 'L', text: '그렇다면 우리가 들어간다. 허나 한꺼번에는 못 들어가오. 어귀가 좁소.' },
      { who: 'yi_sunsin', side: 'L', text: '장수들이 번갈아 들어가 총통을 쏘고, 물러나 숨을 고른 뒤 다시 들어간다.' },
      { who: 'narr', text: '【작전】 포구 안(얕은 물)에서는 기슭에 기댄 적이 단단하고(110%) 우리 판옥선은 둔합니다(95%). 큰 배는 한 칸에 이동력 2가 듭니다.' },
      { who: 'narr', text: '【작전】 닻을 내린 적은 움직이지 않지만, 가까이 온 배에는 여러 척이 함께 쏩니다. 치고 물러나 「포구」 칸(매 턴 15% 회복)이나 사기진작으로 병력을 채운 뒤 다시 들어가세요. 3턴째에 이억기가 합류합니다.' },
    ],
    angolEnter: [
      { who: 'eo_yeongdam', side: 'R', text: '사또, 물이 얕습니다! 배 밑이 닿지 않게 천천히… 오래 머물면 사방에서 총알이 날아옵니다.' },
    ],
    angolEokgi: [
      { who: 'yi_eokgi', side: 'R', text: '전라우수영 배들, 지금이다! 길목에는 복병을 두었습니다. 뒤는 걱정 마십시오!' },
      { who: 'yi_sunsin', side: 'L', text: '이 수사, 마침 잘 오셨소. 함께 번갈아 칩시다.' },
      { who: 'narr', text: '【사료】 이억기의 함대가 합류하면서 싸움은 가장 치열해졌다.' },
    ],
    angolKatoLow: [
      { who: 'kato', side: 'R', text: '배가 기운다… 다친 자들을 작은 배로 옮겨라! 아직 싸울 수 있다!' },
      { who: 'narr', text: '【사료】 일본군은 죽거나 다친 군사를 작은 배로 실어 내고, 흩어진 군사를 큰 배로 옮기며 하루 종일 맞섰다.' },
    ],
    angolKukiLow: [
      { who: 'kuki', side: 'R', text: '이 좁은 데까지 번갈아 들어와 칠 줄이야… 배를 버린다! 모두 뭍으로 올라라!' },
    ],
    angolVictory: [
      { who: 'narr', text: '해가 기울 무렵, 포구 안의 적선은 대부분 부서지거나 불탔다. 살아남은 적은 배를 버리고 뭍으로 달아났다.' },
      { who: 'jeong_un', side: 'R', text: '이겼습니다, 사또! 한산도에 이어 또 한 번입니다!' },
      { who: 'yi_eokgi', side: 'R', text: '번갈아 치는 법이 맞았습니다. 한꺼번에 몰려 들어갔다면 우리 배끼리 부딪혔을 겁니다.' },
    ],
    angolSunset: [
      { who: 'narr', text: '해가 졌다. 어둠 속에서는 더 싸울 수 없었다. 포구 안의 적은 크게 꺾였고, 살아남은 적은 뭍으로 올라갔다.' },
      { who: 'eo_yeongdam', side: 'R', text: '사또, 대장선까지는 부수지 못했으나 적의 기세는 꺾였습니다.' },
    ],
    angolLeave: [
      { card: '7월 10일 해 질 녘 · 안골포 어귀', bg: 'after', tag: '사건: 사료 · 이순신의 말: 각색' },
      { who: 'yi_sunsin', side: 'L', text: '남은 배 몇 척은 그대로 두어라. 우리는 포구 밖으로 물러난다.' },
      { who: 'won_gyun', side: 'R', text: '무슨 소리요! 다 태워 버려야지. 남겨 주면 놈들이 그걸 타고 달아날 것 아니오!' },
      { who: 'yi_sunsin', side: 'L', text: '그렇소. 탈 배가 있어야 놈들이 바다로 나오오. 배가 한 척도 없으면 뭍에 갇힌 적은 어디로 가겠소.' },
      { who: 'yi_eokgi', side: 'R', text: '……산 너머 마을 쪽이겠지요.' },
      { who: 'yi_sunsin', side: 'L', text: '바다로 나오면 바다에서 맞으면 되오. 그것이 우리 일이오.' },
      { who: 'narr', text: '【사료】 이순신은 남은 적이 밤에 바다로 나올 것을 내다보고, 일부 배를 남겨 둔 채 함대를 포구 밖으로 옮겼다. (그 까닭을 말하는 대사는 각색)' },
    ],
    angolBurn: [
      { card: '7월 10일 밤 · 안골포', bg: 'after', tag: '가상: 실제와 다른 선택' },
      { who: 'yi_sunsin', side: 'L', text: '남은 배도 모두 태워라. 한 척도 남기지 마라.' },
      { who: 'won_gyun', side: 'R', text: '그렇지! 이제야 속이 시원하구려!' },
      { who: 'narr', text: '포구는 밤새 붉게 탔다. 이튿날, 뭍으로 올라간 적들이 갈 곳을 잃고 산을 넘어 마을 쪽으로 내려갔다는 소문이 들려왔다.' },
      { who: 'yi_sunsin', side: 'L', text: '(일기) 바다의 적은 없앴으나, 뭍의 백성은 지키지 못했는지도 모른다. 이긴 날인데 마음이 무겁다.' },
      { who: 'narr', text: '【가상】 실제 이순신은 일부 배를 남겨 두고 물러났습니다. 왜 그랬을지 사료 카드에서 확인해 보세요.' },
    ],
    angolAfter: [
      { card: '1592년 7월 · 의주 행재소', bg: 'uiju', tag: '사건: 사료 · 임금의 속마음: 각색' },
      { who: 'seonjo', side: 'L', text: '한산도에 이어 안골포라… 이제 남쪽 바다는 조선의 것이로구나.' },
      { who: 'yu_seongryong', side: 'R', text: '전하, 평양의 적은 바닷길로 오는 군량과 원군을 기다렸습니다. 이제 그 길이 끊겼습니다.' },
      { who: 'seonjo', side: 'L', text: '(속마음) 짐은 압록강 가에 웅크리고 있는데, 그는 남쪽 바다를 손에 쥐었다…' },
      { who: 'narr', text: '【사료】 안골포 해전 뒤, 평양성의 고니시 유키나가 부대는 바다로 오는 지원을 받지 못하고 고립되었다.' },

      { card: '7월 밤 · 진중', bg: 'camp_night', tag: '『난중일기』의 분위기를 바탕으로 한 각색' },
      { who: 'yi_sunsin', side: 'L', if: { flag: 'angolChoice', eq: 'leave' }, text: '(일기) 남겨 둔 배를 타고 적이 밤사이 빠져나갔다 한다. 산 너머 마을이 무사하기를 바랄 뿐이다.' },
      { who: 'yi_sunsin', side: 'L', if: { flag: 'angolChoice', eq: 'burn' }, text: '(일기) 포구를 태운 불빛이 아직 눈에 남아 있다. 다음 바다에서는 뭍의 백성까지 헤아리리라.' },
      { who: 'jeong_un', side: 'R', text: '사또, 이제는 부산입니다. 적의 본진이 거기 웅크리고 있습니다. 그때도 제가 맨 앞에 서겠습니다.' },
      { who: 'yi_sunsin', side: 'L', text: '……정 만호는 늘 맨 앞이구려.' },
      { who: 'yi_sunsin', side: 'L', text: '(일기) 정운의 눈빛이 등잔불보다 밝다. 그 불이 꺼지지 않기를.' },
      { who: 'narr', text: '그해 9월, 조선 수군은 적의 본진이 있는 부산포로 향한다.' },
    ],
  };

  /* ── 사료 카드 ── */
  D.sourceCards = {
    hansan: {
      title: '실제 역사는? — 한산도 대첩',
      lines: [
        '때: 1592년(선조 25) 음력 7월 8일(양력 8월 14일), 곳: 한산섬 앞바다',
        '조선: 이순신·이억기의 전라도 수군 48척에 원균의 배 7척이 합류해 55척(56척이라는 기록도 있음)',
        '일본: 와키자카가 이끈 73척(큰 배 36, 중간 배 24, 작은 배 13)',
        '작전: 판옥선 5~6척으로 견내량의 적을 꾀어내고, 넓은 바다에서 학익진으로 포위해 화포로 공격',
        '결과: 적선 47척 격파, 12척 나포. 조선은 전사자·부상자가 있었지만 잃은 배는 없었다. 와키자카는 김해 쪽으로 물러났다.',
        '의의: 일본의 수륙병진 계획이 무너지고 조선이 남해 바닷길을 지켰다. 진주성·행주 싸움과 함께 임진왜란 3대첩으로 꼽힌다.',
        '이틀 뒤(7월 10일) 안골포에서도 구키·가토의 수군을 물리쳤다.',
      '이 장에서 알 수 있는 것: 임금이 한양을 떠난 뒤에도 남쪽 바다를 지킨 수군이 나라를 버티게 했다. 함께 싸운 장수들 사이에도 공로와 보고(장계)를 둘러싼 갈등이 있었다.',
      ],
      game: '게임 속 각색: 한 부대는 배 여러 척을 뜻합니다. 장수 능력치, 숨은 보물, ✦표시 책략(해무·용머리연기)은 게임을 위해 만든 것입니다. 실제로 적을 꾀어낸 것은 판옥선 5~6척이었습니다.',
      source: '출처: 한국민족문화대백과사전 「한산도대첩」「이순신」「송희립」, 이순신 「견내량파왜병장」(장계) 요약. 인물의 대사와 속마음은 각색입니다.',
    },
    angolpo: {
      title: '실제 역사는? — 안골포 해전',
      lines: [
        '때: 1592년(선조 25) 음력 7월 10일(양력 8월 16일), 한산도 대첩 이틀 뒤. 곳: 안골포(지금의 창원 진해 안골동 앞바다)',
        '조선: 이순신·이억기·원균의 연합 수군. 이억기의 함대는 포구 밖에서 기다리다 합류했고, 원균의 함대는 이순신의 함대 뒤를 따랐다.',
        '일본: 구키 요시타카·가토 요시아키가 이끈 42척. 3층과 2층으로 된 큰 배 두 척이 포구에서 밖을 향해 떠 있었다.',
        '전개: 포구가 얕아 큰 배가 드나들기 어려웠고, 적은 여러 번 꾀어내도 나오지 않았다. 그래서 조선 장수들이 번갈아 포구 안으로 들어가 총통과 화살로 공격했다.',
        '결과: 일본군은 다친 군사를 작은 배로 옮기며 하루 종일 맞섰지만 배 대부분을 잃었고, 남은 군사는 뭍으로 달아났다.',
        '이순신은 남은 적이 밤에 바다로 나올 것을 내다보고, 일부 배를 남겨 둔 채 함대를 포구 밖으로 옮겼다.',
        '의의: 한산도 해전과 함께 일본 수군의 주력을 꺾었다. 평양의 고니시 부대는 바다로 오는 지원을 받지 못하고 고립되었다.',
        '이 장에서 알 수 있는 것: 한 번 진 적은 싸우는 법을 바꾼다. 이순신도 꾀어내기가 통하지 않자 번갈아 들어가 치는 작전으로 바꾸었다.',
      ],
      game: '게임 속 각색: 구키·가토의 대장선 「격파」, 숨은 보물, ✦책략, 남은 배를 두고 고르는 선택지와 그 뒤의 대사는 게임을 위해 만든 것입니다. 실제 구키와 가토는 살아서 물러났습니다.',
      source: '출처: 한국민족문화대백과사전 「안골포해전」「한산도대첩」 요약. 인물의 대사와 속마음은 각색입니다.',
    },
  };

  /* ── 퀴즈 ── */
  D.quiz = {
    hansan: [
      { q: '1591년, 정읍현감이던 이순신을 전라좌수사로 [천거]한 재상은?', a: ['원균', '유성룡', '권율'], ok: 1, reward: '인삼차', why: '좌의정 유성룡이 추천했고, 이순신은 일곱 단계를 뛰어넘어 전라좌수사가 되었습니다. 반대하는 신하가 많았습니다.' },
      { q: '1592년 7월 7일, 견내량에 일본 배가 머문다는 소식을 이순신에게 알린 사람은?', a: ['유성룡', '목동 김천손', '원균'], ok: 1, reward: '군량', why: '당포에 머물던 조선 수군에게 섬 목동 김천손이 와서 알렸다고 장계에 적혀 있습니다.' },
      { q: '이순신이 견내량에서 곧바로 싸우지 않은 까닭으로 가장 알맞은 것은?', a: ['일본 배가 너무 빨라서 따라잡을 수 없어서', '물길이 좁고 암초가 많아 판옥선이 움직이기 어렵고, 불리해진 적이 뭍으로 달아날 수 있어서', '조선 수군의 화포가 모두 젖어서'], ok: 1, reward: '인삼차', why: '좁은 곳에서는 큰 판옥선이 서로 부딪히고 포를 제대로 쏘기 어려웠습니다. 그래서 판옥선 5~6척으로 적을 넓은 바다로 꾀어냈습니다.' },
      { q: '학익진이 강한 까닭은?', a: ['배를 한 줄로 세워 적의 길을 막기 때문에', '반원으로 적을 감싸 여러 배가 한꺼번에 한 곳에 포를 쏠 수 있기 때문에', '적의 배에 올라타 싸우기 쉽기 때문에'], ok: 1, reward: '군량', why: '학의 날개처럼 벌려 둘러싸면, 가운데 갇힌 적에게 여러 방향에서 동시에 포를 쏠 수 있습니다. 게임의 「포위 사격」이 이것입니다.' },
      { q: '한산도 대첩의 결과로 알맞은 것은?', a: ['조선 수군 55척 가운데 절반을 잃었다', '일본의 수륙병진 계획이 무너지고 조선이 남해 바닷길을 지켰다', '일본 수군이 서해까지 올라가 한양에 군량을 날랐다'], ok: 1, reward: '군량', why: '적선 47척을 격파하고 12척을 사로잡아, 바닷길로 군량을 나르려던 일본의 계획이 무너졌습니다.' },
    ],
    angolpo: [
      { q: '안골포의 일본 수군이 한산도 때와 달리 넓은 바다로 나오지 않은 까닭으로 알맞은 것은?', a: ['조선 수군과 싸우지 말라는 명령을 받아서', '와키자카가 넓은 바다로 끌려 나가 진 것을 알고 얕은 포구에 기대 버티려고', '배에 실은 화약과 조총이 모두 젖어 버려서'], ok: 1, reward: '군량', why: '한산도에서 와키자카가 꾀임에 넘어가 넓은 바다에서 둘러싸여 졌습니다. 안골포의 적은 얕고 좁은 포구 안에서 버티는 쪽을 골랐습니다.' },
      { q: '포구 안에서 나오지 않는 적을 이순신은 어떻게 쳤나?', a: ['모든 배가 한꺼번에 포구 안으로 몰려 들어갔다', '배에서 내려 뭍으로 돌아가 성을 공격했다', '여러 장수가 번갈아 포구 안으로 들어가 총통과 화살로 쳤다'], ok: 2, reward: '인삼차', why: '어귀가 좁아 한꺼번에 들어가면 배끼리 부딪힙니다. 그래서 여러 장수가 차례로 들어가 공격했습니다.' },
      { q: '안골포 해전에서 전라우수사 이억기가 맡은 일은?', a: ['포구 밖에서 기다리다가 싸움이 붙자 합류했다', '장계를 가지고 의주의 임금에게 갔다', '거북선을 이끌고 맨 앞에서 돌격했다'], ok: 0, reward: '군량', why: '이억기의 함대는 포구 밖에 머물다가 전투가 시작되자 들어와 합류했고, 그 뒤 싸움이 가장 치열해졌습니다.' },
      { q: '싸움이 끝날 무렵 이순신이 적선 몇 척을 남겨 두고 포구 밖으로 물러난 것과 관계있는 것은?', a: ['화살과 화약이 모두 떨어졌다', '임금이 싸움을 멈추라고 명령했다', '남은 적이 밤에 배를 타고 바다로 나올 것이라고 내다보았다'], ok: 2, reward: '인삼차', why: '이순신은 뭍에 오른 적이 밤에 남은 배를 타고 바다로 나올 것을 내다보고 함대를 포구 밖으로 옮겼습니다.' },
      { q: '한산도·안골포 해전 뒤 평양에 있던 고니시의 일본군은 어떻게 되었나?', a: ['바닷길로 군량과 원군을 받아 더 강해졌다', '바다로 오는 지원을 받지 못하고 고립되었다', '곧바로 압록강을 건너 명나라로 쳐들어갔다'], ok: 1, reward: '군량', why: '조선 수군이 남해를 지키자 일본은 바닷길로 군량과 군사를 보낼 수 없게 되었고, 평양의 고니시 부대는 고립되었습니다.' },
    ],
  };

  G.DATA = D;
})(typeof window !== 'undefined' ? window : globalThis);
